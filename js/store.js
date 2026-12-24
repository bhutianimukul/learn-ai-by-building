// Reader state in localStorage, and the core of window.LA.
// API keys are deliberately not here in storage: they live in a Map and die with the tab.
import { cdn } from './versions.js';

const PREFIX = 'la:';
const memory = new Map(); // used when localStorage is blocked or full

function read(key) {
  if (memory.has(key)) return memory.get(key);
  try { return localStorage.getItem(PREFIX + key); } catch { return null; }
}

export const store = {
  get(key, fallback = null) {
    const raw = read(key);
    if (raw === null) return fallback;
    try { return JSON.parse(raw); } catch { return fallback; }
  },
  set(key, value) {
    if (value === undefined) return store.remove(key);
    const raw = JSON.stringify(value);
    try {
      localStorage.setItem(PREFIX + key, raw);
      memory.delete(key);
    } catch {
      memory.set(key, raw);
      console.warn(`Could not save "${key}". It is kept only until this tab closes.`);
    }
  },
  remove(key) {
    memory.delete(key);
    try { localStorage.removeItem(PREFIX + key); } catch { /* blocked storage */ }
  },
  keys() {
    const found = new Set(memory.keys());
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k.startsWith(PREFIX)) found.add(k.slice(PREFIX.length));
      }
    } catch { /* blocked storage */ }
    return [...found].sort();
  },
  // Returns a JSON string holding everything saved on this device.
  export() {
    const data = {};
    for (const k of store.keys()) data[k] = store.get(k);
    return JSON.stringify({ format: 'learn-ai-progress', version: 1, exported: new Date().toISOString(), data }, null, 2);
  },
  // Accepts that string (or the parsed object). Keys in the file replace the same keys here.
  import(json) {
    const file = typeof json === 'string' ? JSON.parse(json) : json;
    if (file?.format !== 'learn-ai-progress' || !file.data || typeof file.data !== 'object' || Array.isArray(file.data)) {
      throw new Error('This is not a progress file exported from this site.');
    }
    const entries = Object.entries(file.data);
    for (const [k, v] of entries) store.set(k, v);
    document.dispatchEvent(new CustomEvent('la:import'));
    document.dispatchEvent(new CustomEvent('la:progress', { detail: {} }));
    return entries.length;
  },
};

/* Dates are plain local days (YYYY-MM-DD), so "due tomorrow" means tomorrow morning. */
export function today(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/* Part names are the slugs of the section headings. Short names are accepted too. */
export const PARTS = [
  ['predict', 'Predict'], ['play', 'Play'], ['the-idea', 'The idea'], ['code-along', 'Code along'],
  ['break-it', 'Break it'], ['in-real-models', 'In real models'], ['go-deeper', 'Go deeper'],
  ['summary-note', 'Summary note'], ['recall', 'Recall'],
];
const ALIAS = { idea: 'the-idea', code: 'code-along', codealong: 'code-along', break: 'break-it', breakit: 'break-it',
  real: 'in-real-models', deeper: 'go-deeper', note: 'summary-note', summary: 'summary-note' };

const progress = {
  get(lessonId) {
    const all = store.get('progress', {}) || {};
    return { state: 'new', at: null, ...all[lessonId], parts: { ...all[lessonId]?.parts } };
  },
  all() { return store.get('progress', {}) || {}; },
  set(lessonId, patch) {
    if (!lessonId) return null;
    const all = progress.all();
    const before = progress.get(lessonId);
    const next = { ...before, ...patch, parts: { ...before.parts, ...patch.parts }, at: new Date().toISOString() };
    all[lessonId] = next;
    store.set('progress', all);
    document.dispatchEvent(new CustomEvent('la:progress', { detail: { lessonId, ...next } }));
    return next;
  },
  mark(lessonId, part) {
    if (!lessonId || !part) return null;
    const name = ALIAS[part] || part;
    const now = progress.get(lessonId);
    if (now.parts[name]) return now;
    return progress.set(lessonId, { state: now.state === 'new' ? 'started' : now.state, parts: { [name]: true } });
  },
  /* Forgets state, answers and recall dates for one lesson. The reader's code and design notes stay. */
  reset(lessonId) {
    const all = progress.all();
    delete all[lessonId];
    store.set('progress', all);
    const mine = [`predict:${lessonId}:`, `break:${lessonId}:`, `passed:${lessonId}:`, `recall-mark:${lessonId}#`];
    for (const k of store.keys()) if (mine.some((p) => k.startsWith(p))) store.remove(k);
    const queue = store.get('recall', {}) || {};
    store.set('recall', Object.fromEntries(Object.entries(queue).filter(([, r]) => r.lessonId !== lessonId)));
    document.dispatchEvent(new CustomEvent('la:progress', { detail: { lessonId } }));
  },
};

/* Recall: a missed question comes back after 1 day, then 3, 7 and 21 as it is answered right.
   A question answered right the first time never enters the queue. */
const DAYS = [1, 3, 7, 21];

const recall = {
  schedule(qid, correct, lessonId) {
    const queue = store.get('recall', {}) || {};
    const owner = lessonId || LA.lesson?.id
      || Object.values(queue).find((r) => r.qid === qid)?.lessonId || '';
    const key = `${owner}::${qid}`; // question ids repeat between lessons
    const old = queue[key];
    if (!correct) queue[key] = { qid, lessonId: owner, step: 0, due: today(DAYS[0]) };
    else if (!old) return null;
    else if (old.due > today()) return { qid, lessonId: owner, due: old.due }; // early practice does not skip ahead
    else if (old.step + 1 >= DAYS.length) delete queue[key];
    else queue[key] = { ...old, step: old.step + 1, due: today(DAYS[old.step + 1]) };
    store.set('recall', queue);
    document.dispatchEvent(new CustomEvent('la:recall', { detail: { qid, lessonId: owner } }));
    return queue[key] ? { qid, lessonId: owner, due: queue[key].due } : null;
  },
  /* Everything scheduled, soonest first. */
  all() {
    return Object.values(store.get('recall', {}) || {})
      .map(({ qid, lessonId, due }) => ({ qid, lessonId, due }))
      .sort((a, b) => a.due.localeCompare(b.due));
  },
  due() {
    const now = today();
    return recall.all().filter((r) => r.due <= now);
  },
};

/* Another tab saved progress: redraw here too. */
addEventListener('storage', (e) => {
  if (e.key === `${PREFIX}progress`) document.dispatchEvent(new CustomEvent('la:progress', { detail: {} }));
});

const keys = new Map();
const key = {
  get: (provider) => keys.get(provider) ?? null,
  set(provider, value) {
    if (value) keys.set(provider, value); else keys.delete(provider);
    document.dispatchEvent(new CustomEvent('la:key', { detail: { provider, present: Boolean(value) } }));
  },
};

const registry = new Map();
const flows = {
  register(name, fn) {
    registry.set(name, fn);
    document.dispatchEvent(new CustomEvent('la:flow', { detail: { name } }));
  },
  get: (name) => registry.get(name) ?? null,
};

export const LA = Object.assign(window.LA || {}, { store, progress, recall, key, flows, cdn, lesson: null });
window.LA = LA;

let ready;
if (!window.LAReady) window.LAReady = new Promise((resolve) => { ready = resolve; });
export const markReady = () => ready?.(LA);
