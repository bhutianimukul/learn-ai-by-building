// LA.py: runs Python in a worker, one run at a time.
//
// LA.py.run(code, {onStdout, onStatus, files, packages, setup, check, trace, signal, keys})
//   -> Promise<{ok, error, stdout, trace, stopped}>
//   setup: [{label, code}] runs silently first; check: code that runs after; signal: AbortSignal for this run only.
//   keys: {anthropic, openai}: API keys for code/_lib/llm.py. Python has them during this run only, and output that shows one is redacted.
//   error: {type, message, line, where:'code'|'setup'|'check'|'load', label, phase, check, traceback}
// LA.py.stop()  terminates the worker and drops queued runs; the next run starts a new worker.
// LA.py.ready   true once Python has started.

// Used only when js/versions.js (LA.cdn.pyodideIndex) is not on the page. Keep the two equal.
const PYODIDE_INDEX = 'https://cdn.jsdelivr.net/pyodide/v314.0.8/full/';

let laPromise;
/** The site API. On a page without the shell (dev/py.html) this makes a small stand-in. */
export function getLA() {
  laPromise ??= (async () => {
    // The shell may import this file before it creates LAReady, so wait for every module to have run.
    if (!window.LAReady && document.readyState !== 'complete') {
      await new Promise((done) => {
        document.addEventListener('DOMContentLoaded', done, { once: true });
        window.addEventListener('load', done, { once: true });
      });
    }
    if (window.LAReady) await window.LAReady;
    const LA = (window.LA = window.LA || {});
    LA.store ??= {
      get(key, fallback = null) {
        try { return JSON.parse(localStorage.getItem('la:' + key)) ?? fallback; } catch { return fallback; }
      },
      set(key, value) {
        try {
          if (value === undefined) localStorage.removeItem('la:' + key);
          else localStorage.setItem('la:' + key, JSON.stringify(value));
        } catch { /* storage full or blocked */ }
      },
    };
    LA.progress ??= { mark() {} };
    LA.py ??= py;
    return LA;
  })();
  return laPromise;
}

let worker = null;
let ready = false;
let loadedOnce = false; // the files are in the browser cache after that
let nextId = 1;
let current = null;
const queue = [];

const STOPPED = { type: 'Stopped', message: 'Stopped.', line: null, where: 'load', traceback: '' };

function kill() {
  worker?.terminate();
  worker = null;
  ready = false;
}

function finish(result) {
  const job = current;
  current = null;
  job.resolve({ stdout: job.stdout, ...result });
  pump();
}

async function pump() {
  if (current || !queue.length) return;
  const job = (current = queue.shift());
  const LA = await getLA();
  if (current !== job) return; // stopped while waiting
  if (!worker) {
    const made = (worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }));
    made.onmessage = ({ data }) => { if (made === worker) receive(data); };
    made.onerror = (e) => {
      if (made !== worker) return;
      kill();
      if (current) {
        finish({ ok: false, error: { ...STOPPED, type: 'LoadError', message: `Python could not be started (${e.message || 'the worker failed to load'}). Press Run to try again.` } });
      }
    };
    made.postMessage({ type: 'init', index: LA.cdn?.pyodideIndex || PYODIDE_INDEX, cached: loadedOnce });
  }
  worker.postMessage({ type: 'run', id: job.id, ...job.payload });
  delete job.payload; // it may hold an API key
}

function receive(msg) {
  if (!current || msg.id !== current.id) return;
  if (msg.type === 'status') {
    if (msg.text === 'Running…') ready = loadedOnce = true;
    current.onStatus?.(msg.text);
  } else if (msg.type === 'stdout') {
    current.stdout += msg.text;
    current.onStdout?.(msg.text);
  } else if (msg.type === 'result') {
    if (msg.fatal) kill();
    finish({ ok: msg.ok, error: msg.error, trace: msg.trace });
  }
}

function stopJob(job) {
  if (job === current) {
    kill();
    finish({ ok: false, stopped: true, error: STOPPED });
  } else {
    const i = queue.indexOf(job);
    if (i < 0) return;
    queue.splice(i, 1);
    job.resolve({ ok: false, stopped: true, error: STOPPED, stdout: '' });
  }
}

const py = {
  run(code, { onStdout, onStatus, files, packages, setup, check, trace, signal, keys } = {}) {
    return new Promise((resolve) => {
      const job = {
        id: nextId++, resolve, onStdout, onStatus, stdout: '',
        payload: { code, setup, check, files, packages, trace: !!trace, keys },
      };
      if (current) onStatus?.('Waiting for another cell to finish…');
      queue.push(job);
      signal?.addEventListener('abort', () => stopJob(job), { once: true });
      if (signal?.aborted) stopJob(job);
      else pump();
    });
  },
  stop() {
    while (queue.length) stopJob(queue[0]);
    if (current) stopJob(current);
    else kill();
  },
  get ready() { return ready; },
};

getLA();
