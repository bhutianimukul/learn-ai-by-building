// "Choosing an embedding model" lesson: the <model-race> box and the flow "shorten-a-vector".
// The vectors are the recording in code/_lib/three_models.py. Every score is computed here, as in code/_lib/embed_lab.py.
import { cut as short, h, jsonBlock } from './handbook-search.js';

export const MODELS = [
  { id: 'minilm', name: 'MiniLM', size: 384 },
  { id: 'e5', name: 'E5 small', size: 384, prefix: 'query: ' },
  { id: 'nomic', name: 'Nomic', size: 768, prefix: 'search_query: ' },
];
const SIZES = [768, 512, 256, 128, 64];
const START = 'he1';

/* ---------- the arithmetic, as in embed_lab.py ---------- */

const flat = (s) => s.trim().split(/\s+/).join(' ');
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const lengthOf = (v) => Math.sqrt(dot(v, v));
const unit = (v) => { const n = lengthOf(v); return Float64Array.from(v, (x) => x / n); };
export const cutTo = (v, size) => unit(v.subarray(0, size));

export function prepare(piecesText, modelsText) {
  const ids = jsonBlock(modelsText, 'IDS');
  const packed = jsonBlock(modelsText, 'PACKED');
  const extraTexts = jsonBlock(modelsText, 'TEXTS');
  const open = (key, names) => new Map(packed[key].map((s, i) => [names[i], unit(Int8Array.from(atob(s), (c) => c.charCodeAt(0)))]));
  const vectors = {};
  for (const { id, prefix } of MODELS) {
    vectors[id] = { pieces: open(`${id} pieces`, ids.pieces), questions: open(`${id} questions`, ids.questions) };
    if (prefix) vectors[id].bare = open(`${id} bare questions`, ids.questions);
  }
  const flats = ids.pieces.map((id) => [id, flat(extraTexts[id])]);
  const asks = jsonBlock(piecesText, 'ASKS').map((q) => ({
    ...q, right: new Set(q.needs.flatMap((need) => flats.filter(([, t]) => need.some((f) => t.includes(flat(f)))).map(([id]) => id))),
  }));
  return { asks, vectors, texts: extraTexts };
}

export function ranking(data, model, q, { size, bare } = {}) {
  const v = data.vectors[model];
  const shorten = (x) => (size && size < x.length ? cutTo(x, size) : x);
  const question = shorten((bare && v.bare ? v.bare : v.questions).get(q.id));
  return [...v.pieces].map(([id, x]) => [id, dot(question, shorten(x))]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
}
export const placeOf = (ranked, q) => ranked.findIndex(([id]) => q.right.has(id)) + 1;
export const mrr = (places) => places.reduce((s, p) => s + 1 / p, 0) / places.length;

let loading;
function load() {
  const get = async (file) => {
    const r = await fetch(new URL(`../code/_lib/${file}`, import.meta.url));
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  };
  loading ??= Promise.all(['pieces.py', 'three_models.py'].map(get)).then((t) => prepare(...t)).catch((e) => { loading = undefined; throw e; });
  return loading;
}

/** "incident-runbook#7" -> its last heading. A short document -> its title. */
export function nameOf(texts, id) {
  const text = texts[id];
  const title = id.includes('#') ? text.split('\n')[0].split(' > ').at(-1) : text.split('. ')[0];
  return /-202[45]$/.test(id) ? `${title} (old)` : title;
}

/* ---------- <model-race> ---------- */

const CSS = `
.part > model-race { max-width: var(--wide); clear: right; }
model-race { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
model-race :is(p, ol, fieldset) { margin: 0; padding: 0; border: 0; list-style: none; }
model-race li { margin: 0; }
model-race [hidden] { display: none !important; }
model-race section { padding: var(--box); }
model-race section + section { border-top: 1px solid var(--line); }
.part model-race h4 { margin: 0 0 .5rem; }
model-race .mr-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
model-race .mr-error { color: var(--bad); }
model-race .mr-label { display: block; margin-bottom: .4rem; font-weight: 600; }
model-race select { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
model-race fieldset { display: flex; flex-wrap: wrap; align-items: center; gap: .1rem 1rem; }
model-race fieldset > span { color: var(--muted); font-size: .875rem; flex-basis: 100%; }
model-race label.mr-pick { display: inline-flex; align-items: center; gap: .45rem; min-height: 2.75rem; }
model-race .mr-row { padding: .7rem 0; border-top: 1px solid var(--line); }
model-race .mr-row:first-child { border-top: 0; padding-top: 0; }
model-race .mr-head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .1rem 1rem; font-variant-numeric: tabular-nums; }
model-race .mr-head b { font-weight: 600; }
model-race .mr-strip { display: grid; grid-template-columns: repeat(32, 1fr); gap: 3px; margin-top: .45rem; }
model-race .mr-strip i { display: block; height: 1.35rem; box-sizing: border-box; border: 1px solid var(--muted); border-radius: 3px; }
model-race .mr-strip .p1 { background: var(--ok); border-color: var(--ok); }
model-race .mr-strip .p5 { background: linear-gradient(to top, var(--ok) 45%, transparent 45%); border-color: var(--ok); }
model-race .mr-strip .on { outline: 2px solid var(--accent); outline-offset: 1px; }
model-race .mr-lists { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.2rem; margin-top: .9rem; }
model-race .mr-lists > div { min-width: 0; }
model-race .mr-lists li { padding: .4rem 0; border-top: 1px solid var(--line); font-size: .9375rem; line-height: 1.4; overflow-wrap: anywhere; }
model-race .mr-lists small { display: block; color: var(--muted); font-size: .8125rem; font-weight: 400; font-variant-numeric: tabular-nums; }
model-race .mr-lists .right { color: var(--accent); font-weight: 600; }
@container (max-width: 560px) { model-race .mr-strip { grid-template-columns: repeat(16, 1fr); } model-race .mr-lists { grid-template-columns: 1fr; } }`;
if (!document.getElementById('model-race-css')) document.head.append(h('style', { id: 'model-race-css' }, CSS));

let last = null; // what the box shows now: {q, size, data}

class ModelRace extends HTMLElement {
  connectedCallback() {
    if (this.picker) return;
    const id = this.id || 'model-race';
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.split = 'practice';
    this.cutSize = 768;
    this.bare = false;
    this.state = h('p', { class: 'mr-note' }, 'Reading the recorded vectors…');
    this.rows = h('div');
    this.said = h('p', { class: 'mr-note', role: 'status' });
    this.picker = h('select', { id: `${id}-q`, onchange: () => this.draw() });
    this.lists = h('div', { class: 'mr-lists' });
    const radio = (group, value, text, on, set) => h('label', { class: 'mr-pick' }, h('input', { type: 'radio', name: `${id}-${group}`, value, checked: on, onchange: set }), text);
    this.main = h('div', { hidden: true },
      h('section', { 'aria-label': 'Settings' },
        h('fieldset', {}, h('span', {}, 'Questions'),
          radio('split', 'practice', '32 practice', true, () => { this.split = 'practice'; this.fill(); }),
          radio('split', 'held', '32 held out', false, () => { this.split = 'held'; this.fill(); })),
        h('fieldset', {}, h('span', {}, 'Numbers kept of each Nomic vector'),
          ...SIZES.map((n) => radio('size', n, String(n), n === 768, () => { this.cutSize = n; this.draw(); }))),
        h('label', { class: 'mr-pick' }, h('input', { type: 'checkbox', onchange: (e) => { this.bare = e.target.checked; this.draw(); } }), 'Forget the prefix on the questions')),
      h('section', { 'aria-label': 'Three models, all questions' }, this.rows,
        h('p', { class: 'mr-note' }, 'One square is one question. Full: a right piece is first. Half: it is in the first five. Empty: it is lower.'), this.said),
      h('section', { 'aria-label': 'One question' }, h('label', { class: 'mr-label', for: `${id}-q` }, 'One question'), this.picker, this.lists));
    this.append(h('section', {}, this.state), this.main);
    this.start();
  }

  get value() { return last ?? undefined; }

  async start() {
    try {
      this.data = await load();
    } catch {
      this.state.className = 'mr-error';
      this.state.setAttribute('role', 'alert');
      this.state.textContent = 'The recorded vectors could not be read. Reload the page to try again.';
      return;
    }
    this.state.textContent = 'The vectors of all three models are a recording. The search and every score run on your device.';
    this.main.hidden = false;
    this.fill();
  }

  fill() {
    this.asked = this.data.asks.filter((q) => q.split === this.split);
    this.picker.replaceChildren(...this.asked.map((q) => h('option', { value: q.id, selected: q.id === START }, q.text)));
    this.draw();
  }

  draw() {
    const { data, asked } = this;
    const q = asked.find((x) => x.id === this.picker.value) ?? asked[0];
    const now = MODELS.map((m) => {
      const opts = { size: m.id === 'nomic' ? this.cutSize : undefined, bare: this.bare };
      const all = asked.map((x) => ranking(data, m.id, x, opts));
      return { ...m, kept: opts.size ?? m.size, one: all[asked.indexOf(q)], places: all.map((r, i) => placeOf(r, asked[i])) };
    });
    this.rows.replaceChildren(...now.map((m) => {
      const first = m.places.filter((p) => p === 1).length;
      const five = m.places.filter((p) => p <= 5).length;
      return h('div', { class: 'mr-row' },
        h('div', { class: 'mr-head' }, h('b', {}, `${m.name} · MRR ${mrr(m.places).toFixed(3)}`), h('span', {}, `first ${first} · in five ${five} · ${(m.kept * 4).toLocaleString('en')} bytes a vector`)),
        h('div', { class: 'mr-strip', 'aria-hidden': 'true' }, ...m.places.map((p, i) => h('i', { class: `${p === 1 ? 'p1' : p <= 5 ? 'p5' : ''}${asked[i] === q ? ' on' : ''}` }))));
    }));
    this.said.textContent = now.slice(1).map((m) => {
      const better = m.places.filter((p, i) => p < now[0].places[i]).length;
      const worse = m.places.filter((p, i) => p > now[0].places[i]).length;
      return `${m.name} against MiniLM: ${better} questions better, ${worse} worse, ${asked.length - better - worse} the same.`;
    }).join(' ');
    this.lists.replaceChildren(...now.map((m) => h('div', {}, h('h4', {}, m.name), h('p', { class: 'mr-note' }, `First right piece: place ${placeOf(m.one, q)}`),
      h('ol', {}, ...m.one.slice(0, 3).map(([id, s], i) => h('li', { class: q.right.has(id) ? 'right' : null }, `${i + 1}. ${nameOf(data.texts, id)}${q.right.has(id) ? ' ✓' : ''}`, h('small', {}, `cosine ${s.toFixed(3)}`)))))));
    last = { q, size: this.cutSize, data };
    this.dispatchEvent(new CustomEvent('flow:input', { detail: last, bubbles: true }));
  }
}

/* ---------- flow: shorten-a-vector ---------- */

export function shortenAVector(input) {
  const run = input?.q ? input : last;
  if (!run) throw Object.assign(new Error('Wait for the box above to load its vectors.'), { notReady: true });
  const { q, data } = run;
  const size = run.size < 768 ? run.size : 64;
  const whole = data.vectors.nomic.questions.get(q.id);
  const kept = whole.subarray(0, size);
  const keptLength = lengthOf(kept);
  const scaled = cutTo(whole, size);
  const before = ranking(data, 'nomic', q);
  const after = ranking(data, 'nomic', q, { size });
  const was = placeOf(before, q);
  const is = placeOf(after, q);
  const BARS = 8;
  const peak = Math.max(...scaled.slice(0, BARS).map(Math.abs));

  // The first 8 numbers as bars, and one long strip that stands for the whole vector.
  const vector = (values, part, note, lit) => (layer, api) => {
    const w = api.W - 20;
    const step = w / BARS;
    api.text('t', 10, 24, 'the question, as Nomic sees it', { size: 14, muted: true });
    for (let i = 0; i < BARS; i++) {
      const tall = Math.max(2, (Math.abs(values[i]) / peak) * 48);
      const g = api.g({ 'data-id': `b${i}` });
      g.append(api.h('rect', { x: 10 + i * step + step * 0.2, y: values[i] >= 0 ? 90 - tall : 90, width: step * 0.6, height: tall, rx: 2, fill: lit ? 'var(--accent)' : 'var(--muted)' }));
      layer.append(g);
      api.text(`n${i}`, 10 + (i + 0.5) * step, 158, values[i].toFixed(2), { anchor: 'middle', mono: true, size: api.narrow ? 11 : 13, k: 'numbers' });
    }
    api.text('first', 10, 184, 'the first 8 numbers', { size: 13, muted: true });
    api.box('all', 10, 200, w, 34, part < 768 ? '' : 'all 768 numbers', { size: 13, dim: part < 768, k: null });
    if (part < 768) {
      api.box('kept', 10, 200, Math.max(26, (w * part) / 768), 34, '', { on: true, k: null });
      api.text('keptn', 10, 254, `kept: ${part} of 768`, { size: 13 });
    }
    api.text('note', 10, 280, note, { size: 14 });
  };
  const list = (ranked, title) => (layer, api) => {
    const show = ranked.slice(0, 3).map(([id]) => id);
    const at = placeOf(ranked, q);
    api.text('t', 10, 24, title, { size: 14, muted: true });
    if (at > 3) show.push(ranked[at - 1][0]);
    show.forEach((id, i) => {
      const n = ranked.findIndex(([x]) => x === id) + 1;
      const good = q.right.has(id);
      api.box(`p-${id}`, 10, 40 + i * 48 + (n > 3 ? 14 : 0), api.W - 20, 40, `${n}.  ${short(nameOf(data.texts, id), api.narrow ? 30 : 60)}${good ? ' ✓' : ''}`, { on: good, size: api.narrow ? 13 : 14, k: 'cosines' });
    });
  };
  const cosines = (ranked) => Object.fromEntries(ranked.slice(0, 3).map(([id, s]) => [nameOf(data.texts, id), +s.toFixed(3)]));
  const show = (v) => Array.from(v.slice(0, BARS), (x) => +x.toFixed(3));
  const bytes = size * 4;
  return {
    height: 300,
    steps: [
      { caption: 'One question, 768 numbers, length 1.', why: `“${q.text}”`, render: vector(whole, 768, 'length 1.00 · 3,072 bytes'), data: { question: q.text, numbers: show(whole) } },
      { caption: `With all 768 numbers, the first right piece (✓) is at place ${was}.`, why: 'Every piece was compared with the question by a dot product.', render: list(before, 'ranked with 768 numbers'), data: { cosines: cosines(before) } },
      { caption: `Keep the first ${size} numbers. Throw the rest away.`, why: `What is left has length ${keptLength.toFixed(2)}, not 1.`, render: vector(kept, size, `length ${keptLength.toFixed(2)} · ${bytes.toLocaleString('en')} bytes`), data: { numbers: show(kept) },
        ask: { q: `A stored number takes 4 bytes. How many bytes is a vector of ${size} numbers?`, kind: 'number', accept: bytes, reveal: `${size} × 4 = ${bytes}. The full vector takes 3,072.` } },
      { caption: 'Divide every number by that length. The length is 1 again.', why: 'Without this step a dot product is no longer a cosine.', render: vector(scaled, size, `length 1.00 · ${bytes.toLocaleString('en')} bytes`, true), data: { numbers: show(scaled) } },
      { caption: `With ${size} numbers, the first right piece is at place ${is}. It was at ${was}.`, why: 'The stored pieces were cut in the same way. This is one question: the box above counts all 32.', render: list(after, `ranked with ${size} numbers`), data: { cosines: cosines(after) } },
    ],
  };
}

if (!customElements.get('model-race')) customElements.define('model-race', ModelRace);
window.LA.flows.register('shorten-a-vector', shortenAVector);
