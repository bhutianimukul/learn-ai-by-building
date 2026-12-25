// Small models that run in the reader's browser: real logits, sampling, a plain generate loop, embeddings.
// Nothing is downloaded until load() is called. Also available as LA.model.
// Each model runs in its own web worker (js/model-worker.js), so the page never freezes and a stuck model can be stopped.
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
  // The two SmolLM2 models use one file for both backends. Their q8 file is faster on WASM, but larger, and its answers
  // are different and worse: the chat model did not stop after "The capital of France is Paris."
  small: {
    key: 'smallLm', label: 'SmolLM2 135M', plans: [
      { device: 'webgpu', dtype: 'q4f16', file: 'model_q4f16.onnx', mb: 124, bytes: 119797000 },
      { device: 'wasm', dtype: 'q4f16', file: 'model_q4f16.onnx', mb: 124, bytes: 119797000 }],
  },
  chat: {
    key: 'chatLm', label: 'SmolLM2 135M Instruct', plans: [
      { device: 'webgpu', dtype: 'q4f16', file: 'model_q4f16.onnx', mb: 124, bytes: 119796000 },
      { device: 'wasm', dtype: 'q4f16', file: 'model_q4f16.onnx', mb: 124, bytes: 119796000 }],
  },
  // The model recorded in code/_lib/prompt_runs.py. Only offered behind a button that says its size, and only with WebGPU.
  large: {
    key: 'largeLm', label: 'SmolLM2 1.7B Instruct', plans: [
      { device: 'webgpu', dtype: 'q4f16', file: 'model_q4f16.onnx', mb: 1115, bytes: 1110840000, startMs: 180000 }],
  },
  embed: {
    key: 'embed', label: 'MiniLM L6 (sentence embeddings)', plans: [
      { device: 'wasm', dtype: 'q8', file: Q8, mb: 29, bytes: 23685000 }],
  },
};
const MAX_CONTEXT = 256; // tokens per pass; every position returns a score for the whole vocabulary
const STALL_MS = 60000; // no news from the download
const START_MS = { webgpu: 60000, wasm: 180000 }; // the first pass; after WebGPU gives up, WASM is tried
const PASS_MS = 60000; // any later pass

const modelId = (kind) => cdn().models[KINDS[kind].key];
const revision = (kind) => cdn().modelRevisions[modelId(kind)];
const known = (kind) => {
  if (!KINDS[kind]) throw new Error(`There is no local model called "${kind}". Use tiny, small, chat, large or embed.`);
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
    const url = `https://huggingface.co/${modelId(kind)}/resolve/${revision(kind)}/onnx/${k.plans.find(usable).file}`;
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
  if (!plans.length) throw new Plain('This model needs WebGPU, which this browser does not offer.');
  let switched = false;
  for (const [i, plan] of plans.entries()) {
    try {
      return await attempt(kind, plan, switched ? plan.file === plans[i - 1].file : fromCache, switched, tell);
    } catch (e) {
      const err = plain(e);
      if (i === plans.length - 1 || !err.retryOther) throw err;
      console.warn(`${plan.device} failed, trying ${plans[i + 1].device}`, e);
      switched = true;
    }
  }
}

const mega = (n) => (n / 1e6).toFixed(1);
/** What to show the reader while a model loads. */
function progressText({ status, loaded, total, cached: fromCache, backend, seconds, switched }) {
  const why = switched ? 'The graphics card could not run it, so the processor will. ' : '';
  if (status === 'downloading') return `${why}${fromCache ? 'Reading from this browser’s cache' : 'Downloading'}: ${mega(loaded)} of ${mega(total)} MB`;
  if (status === 'ready') return 'Ready.';
  const wait = seconds < 5 ? '' : ` ${seconds} seconds so far.${backend === 'wasm' ? ' The first start is slow on some computers and phones.' : ''}`;
  return `${why}Starting the model…${wait}`;
}

function attempt(kind, plan, fromCache, switched, tell) {
  return new Promise((resolve, reject) => {
    const files = new Map();
    const m = connect(kind, plan);
    let timer; // gives up when nothing happens
    let clock; // counts the seconds of the start
    let status;
    let since;
    let over = false;
    const settle = (fn) => (v) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      clearInterval(clock);
      if (fn === reject) m.stop(v);
      fn(v);
    };
    const say = () => {
      let loaded = 0;
      let total = 0;
      for (const f of files.values()) { loaded += f.loaded; total += f.total; }
      total = Math.max(total, plan.bytes, loaded);
      if (status !== 'downloading') loaded = total;
      const p = { status, loaded, total, fraction: loaded / total, cached: fromCache, backend: plan.device, switched, seconds: Math.round((performance.now() - since) / 1000) };
      tell({ ...p, text: progressText(p) });
    };
    const report = (now) => {
      if (over || (status === 'starting' && now === 'downloading')) return;
      const fresh = now !== status;
      if (fresh) { status = now; since = performance.now(); }
      say();
      if (now === 'starting' && !fresh) return; // its time limit runs from the first moment
      clearTimeout(timer);
      if (now === 'ready') return;
      if (now === 'starting') clock = setInterval(say, 1000);
      timer = setTimeout(() => {
        const e = new Plain(now === 'starting'
          ? 'The model took too long to start on this device, so it was stopped. Everything else on this page still works.'
          : 'The download stopped. Check your connection and try again.');
        e.retryOther = now === 'starting';
        settle(reject)(e);
      }, now === 'starting' ? plan.startMs ?? START_MS[plan.device] : STALL_MS);
    };
    m.onFile = (e) => {
      if (e.status === 'progress') files.set(e.file, { loaded: e.loaded || 0, total: Math.max(e.total || 0, e.loaded || 0) });
      const weights = [...files].filter(([f]) => f.includes('.onnx'));
      const all = weights.reduce((n, [, f]) => n + f.loaded, 0);
      report(all > plan.bytes * 0.8 && weights.every(([, f]) => f.loaded >= f.total) ? 'starting' : 'downloading');
    };
    report('downloading');
    (async () => {
      const { eos } = await m.ask('load', { lib: cdn().transformers, id: modelId(kind), device: plan.device, dtype: plan.dtype, embedding: kind === 'embed', revision: revision(kind) });
      m.eos = eos;
      if (kind !== 'embed') await forward(m, await encode(m, 'Once upon a time')); // compiles the shaders and proves that this backend gives real numbers
      report('ready');
      return m;
    })().then(settle(resolve), settle(reject));
  });
}

/** Starts a worker for one model. `ask` sends it one job; `stop` ends it and fails whatever still waits. */
function connect(kind, plan) {
  const worker = new Worker(new URL('./model-worker.js', import.meta.url), { type: 'module' });
  const waiting = new Map();
  let n = 0;
  let dead = null;
  const m = {
    kind, backend: plan.device, queue: Promise.resolve(), pieces: new Map(), eos: -1, onFile: () => {},
    ask(op, args) {
      if (dead) return Promise.reject(dead);
      return new Promise((resolve, reject) => {
        waiting.set(++n, { resolve, reject });
        worker.postMessage({ n, op, args });
      });
    },
    stop(e) {
      if (dead) return;
      dead = e;
      worker.terminate();
      for (const w of waiting.values()) w.reject(e);
      waiting.clear();
      if (ready.get(kind) === m) { ready.delete(kind); loads.delete(kind); } // the next load() starts afresh
    },
  };
  worker.onmessage = ({ data }) => {
    if (data.progress) { m.onFile(data.progress); return; }
    const w = waiting.get(data.n);
    waiting.delete(data.n);
    if (data.error) w?.reject(Object.assign(new Error(data.error.message), { name: data.error.name })); else w?.resolve(data.value);
  };
  worker.onerror = (e) => { e.preventDefault?.(); m.stop(plain(new Error(`could not run: ${e.message || 'the worker stopped'}`))); };
  workers.set(kind, m);
  return m;
}
const workers = new Map(); // kind -> the last one started, also while it loads

/** Ends a model, or its download, and frees its memory. The next load() starts afresh. */
function release(kind) { workers.get(kind)?.stop(new Plain('Stopped.')); }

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

const encode = async (m, text) => (text ? m.ask('encode', { text }) : []);
const decode = async (m, ids) => (ids.length ? (await m.ask('decode', { lists: [ids] }))[0] : '');
/** The text of each id, in order. */
async function piecesOf(m, ids) {
  const fresh = [...new Set(ids)].filter((id) => !m.pieces.has(id));
  if (fresh.length) (await m.ask('decode', { lists: fresh.map((id) => [id]) })).forEach((s, i) => m.pieces.set(fresh[i], s));
  return ids.map((id) => m.pieces.get(id));
}

async function tokenize(kind, text) {
  const m = await need(kind);
  const ids = await encode(m, String(text));
  return { ids, pieces: await piecesOf(m, ids) };
}

/** The text of one token id, as it is: a space stays a space. No forward pass. */
async function piece(kind, id) { return (await piecesOf(await need(kind), [Number(id)]))[0]; }

/** The exact text a chat model receives for a list of {role, content}: the model's own template, with the assistant's turn opened. */
async function chatText(kind, messages) { return (await need(kind)).ask('chat', { messages }); }

/** One forward pass. Returns the scores after the last token and the time it took. */
async function forward(m, ids) {
  const limit = ready.get(m.kind) === m && setTimeout(() => m.stop(new Plain('The model stopped answering, so it was closed. Reload the page to load it again.')), PASS_MS);
  try { return await m.ask('forward', { ids }); } finally { clearTimeout(limit); }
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
  if (kind === 'embed') throw new Plain('This model makes embeddings. It does not predict tokens.');
  const all = Array.isArray(textOrIds) || ArrayBuffer.isView(textOrIds) ? Array.from(textOrIds, Number) : await encode(m, String(textOrIds));
  if (!all.length) throw new Plain('Type at least one word, so that the model has something to continue.');
  const ids = all.slice(-MAX_CONTEXT);
  const { logits, ms } = await enqueue(m, () => forward(m, ids));
  const probs = softmax(logits);
  const best = Array.from(byScore(logits).subarray(0, topN));
  const names = await piecesOf(m, [...ids, ...best]);
  const top = best.map((id, i) => ({ id, piece: names[ids.length + i], logit: logits[id], prob: probs[id] }));
  return { ids, pieces: names.slice(0, ids.length), logits, probs, top, ms, truncated: all.length > ids.length };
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
  const ids = await encode(m, String(text));
  const made = [];
  const result = async (stoppedBy) => ({ text: text + await decode(m, made), ids: made, stoppedBy });
  while (made.length < maxNewTokens) {
    if (signal?.aborted) return result('signal');
    const step = await next(kind, [...ids, ...made]);
    if (signal?.aborted) return result('signal');
    await onNext?.(step);
    const { id, probs } = sample(step.logits, { temperature, topK, topP, rng: random });
    made.push(id);
    await onToken?.({ id, piece: (await piecesOf(m, [id]))[0], prob: probs[id], top: step.top, text: text + await decode(m, made) });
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
    const vectors = []; // one text per pass: see js/model-worker.js
    for (const text of list) vectors.push(await m.ask('embed', { text }));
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
  info, probe, cached, load, release, isReady: (kind = 'tiny') => ready.has(kind),
  tokenize, piece, chatText, next, softmax, sample, rng, generate, embed, cosine,
};
LA.model = localModel;
