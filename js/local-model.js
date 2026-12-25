// Small models that run in the reader's browser: real logits, sampling, a plain generate loop, embeddings.
// Nothing is downloaded until load() is called. Also available as LA.model.
import { cdn as pinned } from './versions.js';

const LA = (window.LA = window.LA || {});
const cdn = () => LA.cdn || pinned;

// `bytes` is what the progress bar counts: weights plus tokenizer, uncompressed.
// `mb` is what a first visit transfers: weights, compressed tokenizer, and 5.7 MB of runtime. Measured 2026-12-25.
// The tiny model uses the q8 file on both backends, so every reader downloads the same 17 MB and sees nearly the same numbers (67.5% and 66.7% in one test).
const Q8 = 'model_quantized.onnx';
const KINDS = {
  tiny: {
    key: 'tinyLm', label: 'TinyStories 3M', plans: [
      // WASM first: for a model this small it measured faster than WebGPU, and it gives
      // every reader the same numbers, so a lesson can quote a probability.
      { device: 'wasm', dtype: 'q8', file: Q8, mb: 23, bytes: 20576000 },
      { device: 'webgpu', dtype: 'q8', file: Q8, mb: 23, bytes: 20576000 }],
  },
  small: {
    key: 'smallLm', label: 'SmolLM2 135M', plans: [
      { device: 'webgpu', dtype: 'q4f16', file: 'model_q4f16.onnx', mb: 124, bytes: 119797000 },
      { device: 'wasm', dtype: 'q8', file: Q8, mb: 144, bytes: 140030000 }],
  },
  embed: {
    key: 'embed', label: 'MiniLM L6 (sentence embeddings)', plans: [
      { device: 'wasm', dtype: 'q8', file: Q8, mb: 29, bytes: 23685000 }],
  },
};
const MAX_CONTEXT = 256; // tokens per pass; every position returns a score for the whole vocabulary
const STALL_MS = 60000;
const START_MS = 180000;

const modelId = (kind) => cdn().models[KINDS[kind].key];
const known = (kind) => {
  if (!KINDS[kind]) throw new Error(`There is no local model called "${kind}". Use tiny, small or embed.`);
  return KINDS[kind];
};

/* ---------- which backend ---------- */

let gpu = null; // {ok, f16} once probed
let gpuPromise = null;
/** Looks at the graphics card. Downloads nothing. */
function probe() {
  gpuPromise ||= (async () => {
    try {
      const adapter = await navigator.gpu?.requestAdapter();
      gpu = { ok: !!adapter, f16: !!adapter?.features.has('shader-f16') };
    } catch { gpu = { ok: false, f16: false }; }
    return gpu;
  })();
  return gpuPromise;
}
const usable = (p) => p.device !== 'webgpu' || (gpu ? gpu.ok && (p.dtype !== 'q4f16' || gpu.f16) : 'gpu' in navigator);

function info(kind = 'tiny') {
  const k = known(kind);
  return { id: modelId(kind), sizeMB: k.plans.find(usable).mb, label: k.label };
}

/** True when the weights are already in the browser's cache, so loading needs no big download. */
async function cached(kind = 'tiny') {
  const k = known(kind);
  await probe();
  try {
    const url = `https://huggingface.co/${modelId(kind)}/resolve/main/onnx/${k.plans.find(usable).file}`;
    return (await caches.has('transformers-cache')) && !!(await (await caches.open('transformers-cache')).match(url));
  } catch { return false; }
}

/* ---------- errors in plain words ---------- */

class Plain extends Error {}
function plain(e) {
  if (e instanceof Plain) return e;
  const s = String(e?.message || e);
  let m = 'This browser could not run the model. Try a recent version of Chrome, Edge, Safari or Firefox.';
  if (navigator.onLine === false) m = 'You seem to be offline. Connect to the internet and try again.';
  else if (/unauthori[sz]ed|forbidden|not found|could not locate|\b40[134]\b/i.test(s)) m = 'The model files could not be found on the download server. The page itself still works; try again later.';
  else if (/fetch|network|load failed|import|\b(429|5\d\d)\b/i.test(s)) m = 'The download failed. Check your connection and try again.';
  else if (/memory|allocat|out of bounds|RangeError|bad_alloc/i.test(`${e?.name} ${s}`)) m = 'The browser ran out of memory. Close some tabs and try again, or use the smaller model.';
  const err = new Plain(m, { cause: e });
  err.retryOther = /could not run|memory/.test(m); // another backend might work
  return err;
}

/* ---------- loading ---------- */

let libPromise = null;
const lib = () => (libPromise ||= import(cdn().transformers).catch((e) => { libPromise = null; throw e; }));

const loads = new Map(); // kind -> {promise, listeners, last}
const ready = new Map(); // kind -> loaded model

function load(kind = 'tiny', { onProgress } = {}) {
  try { known(kind); } catch (e) { return Promise.reject(e); }
  let job = loads.get(kind);
  if (!job) {
    job = { listeners: new Set(), last: null };
    loads.set(kind, job);
    if (onProgress) job.listeners.add(onProgress);
    job.promise = start(kind, job).then((m) => { ready.set(kind, m); return m; }, (e) => { loads.delete(kind); throw plain(e); })
      .finally(() => job.listeners.clear());
  } else if (onProgress && job.last) {
    if (!ready.has(kind)) job.listeners.add(onProgress);
    onProgress(job.last);
  }
  return job.promise.then(({ backend }) => ({ kind, backend, id: modelId(kind) }));
}

async function start(kind, job) {
  const fromCache = await cached(kind);
  const tell = (p) => { job.last = p; for (const fn of job.listeners) fn(p); };
  const plans = KINDS[kind].plans.filter(usable);
  for (const [i, plan] of plans.entries()) {
    try {
      return await attempt(kind, plan, fromCache, tell);
    } catch (e) {
      const err = plain(e);
      if (i === plans.length - 1 || !err.retryOther) throw err;
      console.warn(`${plan.device} failed, trying ${plans[i + 1].device}`, e);
    }
  }
}

function attempt(kind, plan, fromCache, tell) {
  return new Promise((resolve, reject) => {
    const files = new Map();
    let timer;
    let over = false;
    const settle = (fn) => (v) => { over = true; clearTimeout(timer); fn(v); };
    const report = (status, extra) => {
      if (over) return;
      let loaded = 0;
      let total = 0;
      for (const f of files.values()) { loaded += f.loaded; total += f.total; }
      total = Math.max(total, plan.bytes, loaded);
      if (status !== 'downloading') loaded = total;
      tell({ status, loaded, total, fraction: loaded / total, cached: fromCache, backend: plan.device, ...extra });
      clearTimeout(timer);
      if (status === 'ready') return;
      timer = setTimeout(() => settle(reject)(new Plain(status === 'starting'
        ? 'The model took too long to start. Reload the page and try again.'
        : 'The download stopped. Check your connection and try again.')), status === 'starting' ? START_MS : STALL_MS);
    };
    const onFile = (e) => {
      if (e.status === 'progress') files.set(e.file, { loaded: e.loaded || 0, total: Math.max(e.total || 0, e.loaded || 0) });
      else if (e.status !== 'done') return;
      const weights = [...files].filter(([f]) => f.includes('.onnx'));
      const all = weights.reduce((n, [, f]) => n + f.loaded, 0);
      report(all > plan.bytes * 0.8 && weights.every(([, f]) => f.loaded >= f.total) ? 'starting' : 'downloading');
    };
    report('downloading');
    build(kind, plan, onFile).then((m) => { report('ready'); settle(resolve)(m); }, settle(reject));
  });
}

async function build(kind, plan, onFile) {
  const T = await lib();
  const id = modelId(kind);
  const opts = { device: plan.device, dtype: plan.dtype, progress_callback: onFile };
  if (kind === 'embed') {
    const pipe = await T.pipeline('feature-extraction', id, opts);
    return { backend: plan.device, tok: pipe.tokenizer, pipe, queue: Promise.resolve() };
  }
  const [tok, model] = await Promise.all([
    T.AutoTokenizer.from_pretrained(id, { progress_callback: onFile }),
    T.AutoModelForCausalLM.from_pretrained(id, opts),
  ]);
  const m = { backend: plan.device, T, tok, model, queue: Promise.resolve(), pieces: new Map(), eos: Number(tok.eos_token_id ?? model.config?.eos_token_id ?? -1) };
  await forward(m, encode(m, 'Once upon a time')); // compiles the shaders and proves that this backend gives real numbers
  return m;
}

async function need(kind) {
  known(kind);
  const job = loads.get(kind);
  if (!job) throw new Plain('Load the model first.');
  return job.promise;
}

/** One model runs one job at a time. */
function enqueue(m, fn) {
  const p = m.queue.then(fn);
  m.queue = p.catch(() => {});
  return p.catch((e) => { throw plain(e); });
}

/* ---------- tokens and logits ---------- */

const encode = (m, text) => (text ? Array.from(m.tok(text).input_ids.data, Number) : []);
const decode = (m, ids) => (ids.length ? m.tok.decode(ids, { skip_special_tokens: false, clean_up_tokenization_spaces: false }) : '');
function pieceOf(m, id) {
  if (!m.pieces) return decode(m, [id]);
  if (!m.pieces.has(id)) m.pieces.set(id, decode(m, [id]));
  return m.pieces.get(id);
}

async function tokenize(kind, text) {
  const m = await need(kind);
  const ids = encode(m, String(text));
  return { ids, pieces: ids.map((id) => pieceOf(m, id)) };
}

/** The text of one token id, as it is: a space stays a space. No forward pass. */
async function piece(kind, id) { return pieceOf(await need(kind), Number(id)); }

/** One forward pass. Returns the scores after the last token. */
async function forward(m, ids) {
  const { Tensor } = m.T;
  const dims = [1, ids.length];
  const out = await m.model({
    input_ids: new Tensor('int64', BigInt64Array.from(ids, BigInt), dims),
    attention_mask: new Tensor('int64', new BigInt64Array(ids.length).fill(1n), dims),
  });
  try {
    const [, seq, vocab] = out.logits.dims;
    const { data } = out.logits;
    if (data instanceof Uint16Array) throw new Error('could not run: raw half-precision output');
    const logits = Float32Array.from(data.subarray((seq - 1) * vocab, seq * vocab));
    if (!logits.every(Number.isFinite)) throw new Error('could not run: the scores are not numbers');
    return logits;
  } finally {
    for (const t of Object.values(out)) t?.dispose?.(); // the attention cache lives in GPU memory
  }
}

/** probs[i] = e^(logits[i] / T) / sum of the same over the vocabulary. */
function softmax(logits, temperature = 1) {
  let max = -Infinity;
  for (const x of logits) if (x > max) max = x;
  const probs = new Float32Array(logits.length);
  let sum = 0;
  for (let i = 0; i < logits.length; i++) sum += probs[i] = Math.exp((logits[i] - max) / temperature);
  for (let i = 0; i < probs.length; i++) probs[i] /= sum;
  return probs;
}
const byScore = (xs) => Uint32Array.from(xs, (_, i) => i).sort((a, b) => xs[b] - xs[a] || a - b);

async function next(kind, textOrIds, { topN = 50 } = {}) {
  const m = await need(kind);
  if (!m.model) throw new Plain('This model makes embeddings. It does not predict tokens.');
  const all = Array.isArray(textOrIds) || ArrayBuffer.isView(textOrIds) ? Array.from(textOrIds, Number) : encode(m, String(textOrIds));
  if (!all.length) throw new Plain('Type at least one word, so that the model has something to continue.');
  const ids = all.slice(-MAX_CONTEXT);
  let ms = 0;
  const logits = await enqueue(m, async () => {
    const t = performance.now();
    const r = await forward(m, ids);
    ms = performance.now() - t;
    return r;
  });
  const probs = softmax(logits);
  const top = Array.from(byScore(logits).subarray(0, topN), (id) => ({ id, piece: pieceOf(m, id), logit: logits[id], prob: probs[id] }));
  return { ids, pieces: ids.map((id) => pieceOf(m, id)), logits, probs, top, ms, truncated: all.length > ids.length };
}

/* ---------- sampling ---------- */

/** mulberry32: a small seeded random number generator, 0 <= x < 1. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Temperature, then top-k, then top-p, then one weighted draw. */
function sample(logits, { temperature = 1, topK = 0, topP = 1, rng: random = Math.random } = {}) {
  const order = byScore(logits);
  const probs = new Float32Array(logits.length);
  if (!(temperature > 0)) {
    probs[order[0]] = 1;
    return { id: order[0], probs, kept: 1 };
  }
  const full = softmax(logits, temperature);
  let kept = topK > 0 ? Math.min(topK, order.length) : order.length;
  let sum = 0;
  for (let i = 0; i < kept; i++) sum += full[order[i]];
  if (topP < 1) { // the smallest set whose share of what is left reaches top-p; never empty
    let run = 0;
    let n = 0;
    while (n < kept && (n === 0 || run < topP * sum)) run += full[order[n++]];
    kept = n;
    sum = run;
  }
  for (let i = 0; i < kept; i++) probs[order[i]] = full[order[i]] / sum;
  let r = random();
  let id = order[0];
  for (let i = 0; i < kept; i++) {
    if (!probs[order[i]]) break;
    id = order[i];
    r -= probs[id];
    if (r < 0) break;
  }
  return { id, probs, kept };
}

/** The whole loop: predict, pick, append, repeat. It reads the full text again for every token (no cache). */
async function generate(kind, text, { maxNewTokens = 20, temperature = 1, topK = 0, topP = 1, seed, onNext, onToken, signal } = {}) {
  const m = await need(kind);
  const random = seed == null ? Math.random : rng(seed);
  const ids = encode(m, String(text));
  const made = [];
  const result = (stoppedBy) => ({ text: text + decode(m, made), ids: made, stoppedBy });
  while (made.length < maxNewTokens) {
    if (signal?.aborted) return result('signal');
    const step = await next(kind, [...ids, ...made]);
    if (signal?.aborted) return result('signal');
    await onNext?.(step);
    const { id, probs } = sample(step.logits, { temperature, topK, topP, rng: random });
    made.push(id);
    await onToken?.({ id, piece: pieceOf(m, id), prob: probs[id], top: step.top, text: text + decode(m, made) });
    if (id === m.eos) return result('end');
    await new Promise((r) => setTimeout(r)); // lets the page paint and react
  }
  return result('length');
}

/* ---------- embeddings ---------- */

async function embed(texts) {
  const m = await need('embed');
  const list = Array.isArray(texts) ? texts.map(String) : [String(texts)];
  if (!list.length) return [];
  return enqueue(m, async () => {
    // One text per pass: in a batch, padding changes the quantised model's numbers, so a sentence would not always get the same vector.
    const vectors = [];
    for (const text of list) vectors.push(Float32Array.from((await m.pipe(text, { pooling: 'mean', normalize: true })).data));
    return vectors;
  });
}

function cosine(a, b) {
  let dot = 0;
  let aa = 0;
  let bb = 0;
  for (let i = 0; i < a.length; i++) { dot += a[i] * b[i]; aa += a[i] * a[i]; bb += b[i] * b[i]; }
  return dot / (Math.sqrt(aa * bb) || 1);
}

export const localModel = {
  info, probe, cached, load, isReady: (kind = 'tiny') => ready.has(kind),
  tokenize, piece, next, softmax, sample, rng, generate, embed, cosine,
};
LA.model = localModel;
