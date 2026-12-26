// "Product quantization" lesson: the <pq-lab> box and the flow "pq-lookup".
// A port of code/_lib/small_codes.py, with Python's random numbers, so the page and the cells use the same 500 vectors.
import { h } from './handbook-search.js';

/* ---------- Python's random.Random(seed), as far as small_codes.py needs it ---------- */

class PyRandom {
  constructor(seed) {
    const s = new Uint32Array(624);
    s[0] = 19650218;
    for (let i = 1; i < 624; i++) s[i] = Math.imul(1812433253, s[i - 1] ^ (s[i - 1] >>> 30)) + i;
    let i = 1;
    const next = () => { if (++i >= 624) { s[0] = s[623]; i = 1; } };
    for (let k = 0; k < 624; k++) { s[i] = (s[i] ^ Math.imul(s[i - 1] ^ (s[i - 1] >>> 30), 1664525)) + seed; next(); }
    for (let k = 0; k < 623; k++) { s[i] = (s[i] ^ Math.imul(s[i - 1] ^ (s[i - 1] >>> 30), 1566083941)) - i; next(); }
    s[0] = 0x80000000;
    this.s = s;
    this.at = 624;
    this.spare = null;
  }

  word() {
    const { s } = this;
    if (this.at >= 624) {
      for (let k = 0; k < 624; k++) {
        const y = (s[k] & 0x80000000) | (s[(k + 1) % 624] & 0x7fffffff);
        s[k] = s[(k + 397) % 624] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0);
      }
      this.at = 0;
    }
    let y = s[this.at++];
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    return (y ^ (y >>> 18)) >>> 0;
  }

  random() { const a = this.word() >>> 5; const b = this.word() >>> 6; return (a * 67108864 + b) / 9007199254740992; }

  gauss(mu, sigma) {
    let z = this.spare;
    this.spare = null;
    if (z === null) {
      const turn = this.random() * 2 * Math.PI;
      const far = Math.sqrt(-2 * Math.log(1 - this.random()));
      z = Math.cos(turn) * far;
      this.spare = Math.sin(turn) * far;
    }
    return mu + z * sigma;
  }

  below(n) { const bits = 32 - Math.clz32(n); let r; do r = this.word() >>> (32 - bits); while (r >= n); return r; }

  /** random.sample(list, k) for k = 16: a pool for short lists, a set for longer ones, as Python does it. */
  sample(list, k) {
    const limit = 21 + (k > 5 ? 4 ** Math.ceil(Math.log(k * 3) / Math.log(4)) : 0);
    if (list.length <= limit) {
      const pool = [...list];
      return Array.from({ length: k }, (_, i) => { const j = this.below(pool.length - i); const x = pool[j]; pool[j] = pool[pool.length - i - 1]; return x; });
    }
    const seen = new Set();
    return Array.from({ length: k }, () => { let j; do j = this.below(list.length); while (seen.has(j)); seen.add(j); return list[j]; });
  }
}

/* ---------- small_codes.py ---------- */

export const DIM = 32;
const unit = (v) => { const size = Math.sqrt(v.reduce((s, x) => s + x * x, 0)); return v.map((x) => x / size); };

export function makeVectors(count, seed = 7, groups = 25, hidden = 10) {
  const r = new PyRandom(seed);
  const row = () => Array.from({ length: hidden }, () => r.gauss(0, 1));
  const mix = Array.from({ length: DIM }, row);
  const middles = Array.from({ length: groups }, row);
  return Array.from({ length: count }, () => {
    const z = middles[r.below(groups)].map((m) => m + r.gauss(0, 0.6));
    return unit(mix.map((line) => line.reduce((s, a, i) => s + a * z[i], 0) + r.gauss(0, 0.6)));
  });
}
export const distance2 = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += (a[i] - b[i]) ** 2; return s; };
export function nearest(piece, centroids) {
  let [at, least] = [0, Infinity];
  centroids.forEach((c, i) => { const d = distance2(piece, c); if (d < least) { least = d; at = i; } });
  return at;
}
function kmeans(points, seed, k = 16, rounds = 5) {
  let centroids = new PyRandom(seed).sample(points, k);
  for (let n = 0; n < rounds; n++) {
    const near = centroids.map(() => []);
    for (const p of points) near[nearest(p, centroids)].push(p);
    centroids = near.map((group, i) => (group.length ? group[0].map((_, j) => group.reduce((s, p) => s + p[j], 0) / group.length) : centroids[i]));
  }
  return centroids;
}
export const split = (v, pieces) => Array.from({ length: pieces }, (_, j) => v.slice((j * v.length) / pieces, ((j + 1) * v.length) / pieces));
export const train = (vectors, pieces) => { const cut = vectors.map((v) => split(v, pieces)); return Array.from({ length: pieces }, (_, j) => kmeans(cut.map((row) => row[j]), j)); };
export const encode = (v, books) => split(v, books.length).map((piece, j) => nearest(piece, books[j]));
export const decode = (code, books) => code.flatMap((number, j) => books[j][number]);
export const makeTable = (query, books) => split(query, books.length).map((piece, j) => books[j].map((c) => distance2(piece, c)));
export const lookUp = (code, table) => code.reduce((s, number, j) => s + table[j][number], 0);
export const best = (distances, k = 10) => distances.map((d, i) => [d, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, k).map((x) => x[1]);
export const recall = (truth, found) => truth.reduce((s, t, i) => s + t.filter((x) => found[i].includes(x)).length, 0) / truth.reduce((s, t) => s + t.length, 0);

let made;
/** The 500 vectors, 20 queries and their true neighbours. Made once, when first needed. */
export function world() {
  if (!made) {
    const rows = makeVectors(520);
    const vectors = rows.slice(0, 500);
    const queries = rows.slice(500);
    const exact = queries.map((q) => vectors.map((v) => distance2(q, v)));
    made = { vectors, queries, exact, truth: exact.map((d) => best(d)), indexes: new Map() };
  }
  return made;
}
export function indexFor(pieces) {
  const w = world();
  if (!w.indexes.has(pieces)) {
    const books = train(w.vectors.slice(0, 300), pieces);
    const codes = w.vectors.map((v) => encode(v, books));
    w.indexes.set(pieces, { books, codes, estimates: w.queries.map((q) => { const t = makeTable(q, books); return codes.map((c) => lookUp(c, t)); }) });
  }
  return w.indexes.get(pieces);
}
/** The ten results of every query. `again`: how many originals are read afterwards, 0 for none. */
export function results(pieces, again) {
  const { exact } = world();
  return indexFor(pieces).estimates.map((e, q) => (again ? best(e, again).sort((a, b) => exact[q][a] - exact[q][b] || a - b).slice(0, 10) : best(e)));
}

/* ---------- <pq-lab> ---------- */

const PIECES = [1, 2, 4, 8, 16, 32];
const AGAIN = [0, 20, 50, 100];
const minus = (x, n = 2) => x.toFixed(n).replace('-', '−');

const CSS = `
.part > pq-lab { max-width: var(--wide); clear: right; }
pq-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
pq-lab :is(p, fieldset, dl, dd) { margin: 0; padding: 0; border: 0; }
pq-lab section { padding: var(--box); }
pq-lab section + section { border-top: 1px solid var(--line); }
.part pq-lab h4 { margin: 0 0 .5rem; }
pq-lab .pq-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
pq-lab .pq-set { display: grid; gap: .5rem; }
pq-lab fieldset { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.1rem; }
pq-lab legend { padding: 0; font-weight: 600; }
pq-lab fieldset label { display: inline-flex; align-items: center; gap: .4rem; min-height: 2.75rem; font-variant-numeric: tabular-nums; }
pq-lab dl { display: grid; grid-template-columns: repeat(4, 1fr); gap: .8rem 1.2rem; }
pq-lab dt { color: var(--muted); font-size: .875rem; }
pq-lab dd { font-size: 1.25rem; font-weight: 600; font-variant-numeric: tabular-nums; }
pq-lab .pq-row { display: grid; grid-template-columns: 5.5rem 1fr; align-items: center; gap: .6rem; margin-top: .5rem; font-size: .875rem; }
pq-lab svg { display: block; width: 100%; height: 72px; }
pq-lab rect { fill: var(--muted); }
pq-lab .pq-made rect { fill: var(--accent); }
pq-lab line { stroke: var(--line); vector-effect: non-scaling-stroke; }
pq-lab .pq-code { font-family: var(--mono); font-size: .875rem; overflow-wrap: anywhere; }
@container (max-width: 560px) { pq-lab dl { grid-template-columns: 1fr 1fr; } pq-lab .pq-row { grid-template-columns: 1fr; gap: .1rem; } }`;
if (!document.getElementById('pq-lab-css')) document.head.append(h('style', { id: 'pq-lab-css' }, CSS));

let last = null;

class PqLab extends HTMLElement {
  connectedCallback() {
    if (this.figures) return;
    const uid = `pq-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.pieces = 8;
    this.again = 0;
    const choice = (legend, key, values, label) => h('fieldset', {}, h('legend', {}, legend), ...values.map((v) => h('label', {},
      h('input', { type: 'radio', name: `${uid}-${key}`, value: v, checked: v === this[key], onchange: () => { this[key] = v; this.draw(); } }), label(v))));
    this.figures = h('dl', { role: 'status' });
    this.bars = h('div', {});
    this.codeLine = h('p', { class: 'pq-code' });
    this.append(
      h('section', { 'aria-label': 'Settings' }, h('div', { class: 'pq-set' }, choice('Pieces', 'pieces', PIECES, String), choice('Read originals again', 'again', AGAIN, (v) => (v ? String(v) : 'none')))),
      h('section', { 'aria-label': 'Bytes and recall' }, this.figures),
      h('section', { 'aria-label': 'One vector' }, h('h4', {}, 'Vector 0, original and rebuilt from its code'), this.bars, h('p', { class: 'pq-note', style: 'margin-top:.7rem' }, 'Its code:'), this.codeLine),
      h('section', {}, h('p', { class: 'pq-note' }, '500 invented vectors of 32 numbers, 20 queries, 16 centroids for each piece. The codebooks are trained on your device, on 300 of the vectors.')));
    this.draw();
  }

  get value() { return `${this.pieces},${this.again}`; }

  draw() {
    const { vectors, queries, exact, truth } = world();
    const { pieces, again } = this;
    const { books, codes, estimates } = indexFor(pieces);
    const size = pieces / 2;
    const rebuilt = decode(codes[0], books);
    const figure = (name, value) => h('div', {}, h('dt', {}, name), h('dd', {}, value));
    this.figures.replaceChildren(figure('Bytes a vector', `${size} of 128`), figure('Smaller by', `${128 / size}×`), figure('Recall@10', recall(truth, results(pieces, again)).toFixed(3)), figure('Error of vector 0', distance2(vectors[0], rebuilt).toFixed(3)));
    this.bars.replaceChildren(this.row('original', vectors[0], pieces, ''), this.row('rebuilt', rebuilt, pieces, 'pq-made'));
    this.codeLine.textContent = `[${codes[0].join(', ')}]`;
    // The flow follows query 0 and its true nearest neighbour.
    const at = truth[0][0];
    const place = (list) => best(list, list.length).indexOf(at) + 1;
    last = { pieces, at, code: codes[at], table: makeTable(queries[0], books), estimate: estimates[0][at], exact: exact[0][at], place: place(estimates[0]), piece: split(vectors[at], pieces)[0], centroid: books[0][codes[at][0]] };
    this.dispatchEvent(new CustomEvent('flow:input', { detail: last, bubbles: true }));
  }

  row(name, v, pieces, cls) {
    const NS = 'http://www.w3.org/2000/svg';
    const make = (tag, attrs) => { const n = document.createElementNS(NS, tag); for (const [k, x] of Object.entries(attrs)) n.setAttribute(k, x); return n; };
    const svg = make('svg', { viewBox: '0 0 320 72', preserveAspectRatio: 'none', role: 'img', class: cls, 'aria-label': `${name}: ${v.map((x) => minus(x)).join(', ')}` });
    for (let j = 1; j < pieces; j++) svg.append(make('line', { x1: (j * 320) / pieces, x2: (j * 320) / pieces, y1: 0, y2: 72 }));
    v.forEach((x, i) => { const tall = Math.min(35, Math.abs(x) * 70); svg.append(make('rect', { x: i * 10 + 2, width: 6, y: x < 0 ? 36 : 36 - tall, height: Math.max(0.6, tall) })); });
    return h('div', { class: 'pq-row' }, h('span', {}, name), svg);
  }
}

/* ---------- flow: pq-lookup ---------- */

export function pqLookup(input) {
  const run = input?.table ? input : last;
  if (!run) throw Object.assign(new Error('Choose the number of pieces in the box above first.'), { notReady: true });
  const { pieces, at, code, table, estimate, exact, place, piece, centroid } = run;
  const shown = Math.min(4, pieces); // rows that are drawn; the rest is one line of text
  const picks = code.map((number, j) => table[j][number]);
  const rest = picks.slice(shown).reduce((s, x) => s + x, 0);
  const few = (v) => `${v.slice(0, 4).map((x) => minus(x)).join(', ')}${v.length > 4 ? ', …' : ''}`;
  const encodeStep = (layer, api) => {
    const w = api.W - 20;
    api.text('t1', 10, 20, `piece 1 of vector ${at}`, { muted: true, size: 13 });
    api.box('piece', 10, 30, w, 46, few(piece), { mono: true, size: 14, k: 'piece' });
    api.arrow('a', api.W / 2, 80, api.W / 2, 106, { label: 'nearest of 16', lx: api.W / 2 + 12, ly: 98, anchor: 'start' });
    api.box('centroid', 10, 112, w, 46, few(centroid), { mono: true, size: 14, k: 'centroid' });
    api.text('t2', 10, 184, `stored for this piece: ${code[0]}`, { on: true, size: 15 });
  };
  const grid = (lit) => (layer, api) => {
    const x0 = api.narrow ? 34 : 90;
    const cell = (api.W - x0 - 10) / 16;
    api.text('head', x0, 18, 'centroid 0 to 15', { muted: true, size: 13 });
    for (let j = 0; j < shown; j++) {
      const y = 28 + j * 38;
      api.text(`r-${j}`, 10, y + 20, api.narrow ? String(j + 1) : `piece ${j + 1}`, { size: 13 });
      const most = Math.max(...table[j]);
      table[j].forEach((d, c) => {
        const on = lit && c === code[j];
        api.h('rect', { 'data-id': `c-${j}-${c}`, 'data-k': 'table', x: x0 + c * cell + 1, y, width: cell - 2, height: 28, rx: 3, fill: on ? 'var(--accent)' : 'var(--muted)', opacity: on ? 1 : 0.15 + 0.6 * (d / most) });
      });
    }
    const y = 28 + shown * 38 + 14;
    if (pieces > shown) api.text('more', 10, y, `and ${pieces - shown} more rows`, { muted: true, size: 13 });
    api.text('hint', 10, y + 24, lit ? 'the code picks one box in each row' : 'brighter box: farther from the query', { muted: true, size: 13 });
  };
  const sum = (layer, api) => {
    const w = (api.W - 20 - (shown - 1) * 10) / shown;
    picks.slice(0, shown).forEach((x, j) => api.box(`s-${j}`, 10 + j * (w + 10), 20, w, 54, x.toFixed(3), { mono: true, size: 14, sub: `piece ${j + 1}`, k: 'picks' }));
    if (pieces > shown) api.text('rest', 10, 100, `+ ${rest.toFixed(3)} from ${pieces - shown} more`, { size: 14 });
    api.box('total', 10, 120, api.W - 20, 58, estimate.toFixed(3), { on: true, mono: true, size: 18, sub: 'the estimate', k: 'estimate' });
  };
  const compare = (layer, api) => {
    const w = (api.W - 34) / 2;
    api.box('total', 10, 20, w, 70, estimate.toFixed(3), { on: true, mono: true, size: 18, sub: 'from the code', k: 'estimate' });
    api.box('exact', 24 + w, 20, w, 70, exact.toFixed(3), { mono: true, size: 18, sub: 'exact', k: 'exact' });
    api.text('place', 10, 126, 'exact place: 1', { size: 15 });
    api.text('place2', 10, 154, `place by code: ${place} of 500`, { size: 15, on: true });
  };
  return {
    height: 250,
    steps: [
      { caption: `Before the search: a piece becomes the number ${code[0]}.`, why: `Vector ${at} is the true nearest neighbour of query 0. It has ${pieces} piece${pieces > 1 ? 's' : ''}.`, render: encodeStep, data: { piece: piece.map((x) => Number(x.toFixed(3))), centroid: centroid.map((x) => Number(x.toFixed(3))), code } },
      { caption: 'A query arrives. Fill the table once.', why: `${pieces} × 16 = ${pieces * 16} distances, from query pieces to centroids.`, render: grid(false), data: { table: table.slice(0, shown).map((r) => r.map((x) => Number(x.toFixed(3)))) } },
      { caption: 'The stored code picks one entry per row.', why: 'The vector itself is not read.', render: grid(true), data: { table: table.slice(0, shown).map((r) => r.map((x) => Number(x.toFixed(3)))), code },
        ask: { q: `How many table entries are added up for one stored vector with ${pieces} piece${pieces > 1 ? 's' : ''}?`, kind: 'number', accept: pieces, reveal: `${pieces}: one entry for each piece.` } },
      { caption: `Add them: ${estimate.toFixed(3)}.`, why: 'This is the squared distance to the rebuilt vector.', render: sum, data: { picks: picks.map((x) => Number(x.toFixed(3))), estimate: Number(estimate.toFixed(3)) } },
      { caption: place === 1 ? 'The estimate is off, and the place is still 1.' : `The true nearest neighbour lands at place ${place}.`, why: place <= 10 ? 'It is still among the first ten.' : 'It is outside the first ten. Reading more originals would find it again.', render: compare, data: { estimate: Number(estimate.toFixed(3)), exact: Number(exact.toFixed(3)), place } },
    ],
  };
}

if (!customElements.get('pq-lab')) customElements.define('pq-lab', PqLab);
window.LA.flows.register('pq-lookup', pqLookup);
