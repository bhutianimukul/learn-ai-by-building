// One local model in its own web worker. js/local-model.js starts one worker for every attempt to load a model.
// Why a worker: Transformers.js 4.3 queues all session starts, and all runs, on one promise each. After one failure or
// one pass that never ends, every later model on the page fails or waits for ever. A worker has its own copy, can be
// stopped, and keeps the page alive while WASM computes.
let T;
let tok;
let model;
let pipe;

const ops = {
  async load({ lib, id, device, dtype, embedding, revision }) {
    T = await import(lib);
    const progress_callback = ({ status, file, loaded, total }) => {
      if (status === 'progress' || status === 'done') postMessage({ progress: { status, file, loaded, total } });
    };
    if (embedding) {
      pipe = await T.pipeline('feature-extraction', id, { device, dtype, progress_callback, revision });
      tok = pipe.tokenizer;
      return { eos: -1 };
    }
    [tok, model] = await Promise.all([
      T.AutoTokenizer.from_pretrained(id, { progress_callback, revision }),
      T.AutoModelForCausalLM.from_pretrained(id, { device, dtype, progress_callback, revision }),
    ]);
    return { eos: Number(tok.eos_token_id ?? model.config?.eos_token_id ?? -1) };
  },

  encode: ({ text }) => Array.from(tok(text).input_ids.data, Number),

  /** A list of token lists in, a list of texts out. */
  decode: ({ lists }) => lists.map((ids) => (ids.length ? tok.decode(ids, { skip_special_tokens: false, clean_up_tokenization_spaces: false }) : '')),

  /** The model's own chat template, as text. */
  chat({ messages }) {
    if (!tok.chat_template) throw new Error('This model has no chat template.');
    return tok.apply_chat_template(messages, { tokenize: false, add_generation_prompt: true });
  },

  /** One forward pass: the scores after the last token. */
  async forward({ ids }) {
    const dims = [1, ids.length];
    const t = performance.now();
    const out = await model({
      input_ids: new T.Tensor('int64', BigInt64Array.from(ids, BigInt), dims),
      attention_mask: new T.Tensor('int64', new BigInt64Array(ids.length).fill(1n), dims),
    });
    try {
      const [, seq, vocab] = out.logits.dims;
      const { data } = out.logits;
      if (data instanceof Uint16Array) throw new Error('could not run: raw half-precision output');
      const logits = Float32Array.from(data.subarray((seq - 1) * vocab, seq * vocab));
      if (!logits.every(Number.isFinite)) throw new Error('could not run: the scores are not numbers');
      return { logits, ms: performance.now() - t };
    } finally {
      for (const x of Object.values(out)) x?.dispose?.(); // the attention cache lives in GPU memory
    }
  },

  // One text per pass: in a batch, padding changes the quantised model's numbers, so a sentence would not always get the same vector.
  async embed({ text }) { return Float32Array.from((await pipe(text, { pooling: 'mean', normalize: true })).data); },
};

onmessage = async ({ data: { n, op, args } }) => {
  try {
    postMessage({ n, value: await ops[op](args) });
  } catch (e) {
    postMessage({ n, error: { name: e?.name, message: String(e?.message || e) } });
  }
};
