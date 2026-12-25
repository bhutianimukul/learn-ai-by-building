// Fetching and caching of content files, plus the lookups that connect lessons.
const cache = new Map();

export function fetchText(path) {
  if (!cache.has(path)) {
    // The host lets browsers reuse a file for 10 minutes; 'no-cache' asks if it changed (a small 304 when it has not).
    const p = fetch(path, { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw Object.assign(new Error(`${path}: ${r.status}`), { status: r.status });
      return r.text();
    });
    p.catch(() => cache.delete(path)); // let a later visit retry
    cache.set(path, p);
  }
  return cache.get(path);
}

const json = new Map();
export function fetchJson(path, fallback) {
  if (!json.has(path)) {
    const p = fetchText(path).then(JSON.parse).catch((e) => {
      console.warn('Could not load', path, e);
      json.delete(path);
      return fallback;
    });
    json.set(path, p);
  }
  return json.get(path);
}

export const curriculum = () => fetchJson('content/curriculum.json', { modules: [], order: [] });
export const glossary = () => fetchJson('content/glossary.json', []);
export const wild = () => fetchJson('content/wild.json', []);
export const resources = () => fetchJson('content/resources.json', []);
export const whatsnew = () => fetchJson('content/whatsnew.json', []);
export const coverage = () => fetchJson('content/coverage.json', []);

/* `key: value`, one-line JSON arrays, true/false, and `sources:` as "- label | url | date" lines. */
export function parseFrontMatter(text) {
  const m = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text);
  if (!m) return { meta: {}, body: text };
  const meta = {};
  let list = null;
  for (const line of m[1].split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const item = /^\s*-\s+(.*)$/.exec(line);
    if (item && list) {
      const [label, url = '', date = ''] = item[1].split(' | ').map((s) => s.trim());
      meta[list].push({ label, url, date });
      continue;
    }
    const kv = /^([\w-]+):\s*(.*)$/.exec(line);
    if (!kv) { console.warn('Front matter line ignored:', line); continue; }
    const [, k, raw] = kv;
    const v = raw.trim();
    list = null;
    if (v === '') { if (k === 'sources') { meta[k] = []; list = k; } else meta[k] = ''; }
    else if (v.startsWith('[')) {
      try { meta[k] = JSON.parse(v); } catch { console.warn('Bad JSON array in front matter:', line); meta[k] = []; }
    }
    else if (v === 'true' || v === 'false') meta[k] = v === 'true';
    else if (k === 'minutes') meta[k] = Number(v);
    else meta[k] = v.replace(/^"(.*)"$/, '$1');
  }
  return { meta, body: text.slice(m[0].length) };
}

/* Modules in job-first order, then lessons in order. */
export async function orderedModules() {
  const c = await curriculum();
  const byId = new Map(c.modules.map((m) => [m.id, m]));
  const order = (c.order || []).filter((id) => byId.has(id));
  return [...order, ...c.modules.map((m) => m.id).filter((id) => !order.includes(id))].map((id) => byId.get(id));
}
export async function orderedLessons() {
  return (await orderedModules()).flatMap((m) => (m.lessons || []).map((l) => ({ ...l, module: m })));
}

export async function loadCatchup(id) {
  const { meta, body } = parseFrontMatter(await fetchText(`content/catchups/${id}.md`));
  return { id, title: id, lesson: '', check: '', answer: '', ...meta, body };
}

/* Title and target lesson of every catch-up. tools/index.py writes this into curriculum.json;
   anything missing there is read from the catch-up file itself. */
export async function catchupInfo(id) {
  const c = await curriculum();
  if (c.catchups?.[id]) return { id, ...c.catchups[id] };
  try { return await loadCatchup(id); } catch { return { id, title: id.replaceAll('-', ' '), lesson: '', missing: true }; }
}
export const lessonOf = (target) => (target || '').split('~')[0];

/* lesson id -> lessons that need it (through their catch-ups) */
export async function usedBy() {
  const lessons = await orderedLessons();
  const ids = [...new Set(lessons.flatMap((l) => l.needs || []))];
  const target = new Map(await Promise.all(ids.map(async (id) => [id, lessonOf((await catchupInfo(id)).lesson)])));
  const out = new Map();
  for (const l of lessons) {
    for (const base of new Set((l.needs || []).map((n) => target.get(n)))) {
      if (!base || base === l.id) continue;
      if (!out.has(base)) out.set(base, []);
      out.get(base).push(l);
    }
  }
  return out;
}

export function sameAnswer(given, accept) {
  const norm = (s) => String(s).trim().toLowerCase().replace(/[\s,]+/g, ' ').replace(/[.!?]+$/, '');
  const a = norm(given);
  if (!a) return false;
  return String(accept).split('|').some((x) => {
    const b = norm(x);
    return a === b || (a !== '' && b !== '' && !Number.isNaN(Number(a)) && Number(a) === Number(b));
  });
}

/* Tiny DOM helper: h('a', {href, class}, 'text', node, …). Text is always escaped. */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}
