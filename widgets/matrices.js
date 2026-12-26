// "Matrices" lesson: the <matrix-board> and the flow "matrix-two-readings".
// apply() and matmul() do what they do in code/_lib/mat_ops.py. If that file changes, change this too.
// Everything is computed from the reader's numbers. No model runs.

/* ---------- the arithmetic ---------- */

const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
export const transpose = (M) => M[0].map((_, j) => M.map((row) => row[j]));
export const apply = (M, v) => M.map((row) => dot(row, v));
/** The one matrix that does B first and then A. */
export const matmul = (A, B) => transpose(transpose(B).map((column) => apply(A, column)));

const PRESETS = {
  Nothing: [[1, 0], [0, 1]],
  Stretch: [[2, 0], [0, 1]],
  Turn: [[0, -1], [1, 0]],
  Mirror: [[-1, 0], [0, 1]],
  Slant: [[1, 1], [0, 1]],
  Flatten: [[1, 1], [0.5, 0.5]],
};
const START = { m: PRESETS.Stretch, v: [3, 1],second: '', order: 'after' };

/* ---------- small helpers ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const svg = (tag, attrs = {}, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};
const num = (x) => String(Math.round(x * 100) / 100 + 0).replace('-', '−');
const inner = (x) => (x < 0 ? `(${num(x)})` : num(x));
const list = (v) => `[${v.map(num).join(', ')}]`;
const same = (A, B) => JSON.stringify(A) === JSON.stringify(B);

/** The one matrix behind the reader's choices. */
export function whole({ m, second, order }) {
  if (!second) return m;
  const other = PRESETS[second];
  return order === 'after' ? matmul(other, m) : matmul(m, other);
}

const CSS = `
.part > matrix-board { max-width: var(--wide); clear: right; }
matrix-board { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; padding: var(--box); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
matrix-board p { margin: 0; }
matrix-board .mb-two { display: grid; grid-template-columns: minmax(0, 22rem) minmax(0, 1fr); gap: 1.5rem; align-items: start; }
matrix-board svg { display: block; width: 100%; max-width: 22rem; margin: 0 auto; background: var(--bg); border: 1px solid var(--line); border-radius: 8px; }
matrix-board .mb-label { margin: 0 0 .35rem; color: var(--muted); font-size: .875rem; }
matrix-board .mb-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .5rem 1rem; margin-bottom: 1rem; }
matrix-board .mb-cell { display: grid; gap: .1rem; }
matrix-board output { font: 600 1.0625rem/1.4 var(--mono); text-align: center; }
matrix-board .mb-c1 { color: var(--accent); } matrix-board .mb-c2 { color: var(--ok); }
matrix-board input[type=range] { width: 100%; min-height: 2.25rem; margin: 0; }
matrix-board .mb-buttons { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: 1rem; }
matrix-board .btn { min-height: 2.75rem; }
matrix-board .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
matrix-board select { min-height: 2.75rem; max-width: 100%; }
matrix-board .mb-second { display: flex; flex-wrap: wrap; gap: .5rem .75rem; align-items: center; margin-bottom: 1rem; }
matrix-board .mb-facts { padding: 0; margin: 0; list-style: none; line-height: 1.7; font-variant-numeric: tabular-nums; }
matrix-board .mb-facts li { margin: 0; }
.mb-old { stroke: var(--line); stroke-width: 1; }
.mb-new { stroke: var(--muted); stroke-width: 1; opacity: .55; }
.mb-e1, .mb-e2, .mb-v { stroke-width: 3; } .mb-e1 { stroke: var(--accent); } .mb-e2 { stroke: var(--ok); } .mb-v { stroke: var(--text); }
.mb-e1h { fill: var(--accent); } .mb-e2h { fill: var(--ok); } .mb-vh { fill: var(--text); }
.ft.mb-t1 { fill: var(--accent); } .ft.mb-t2 { fill: var(--ok); }
@container (max-width: 620px) { matrix-board .mb-two { grid-template-columns: minmax(0, 1fr); } }`;

/* ---------- <matrix-board> ---------- */

const [SIZE, UNIT, REACH] = [330, 27, 6];
const at = ([x, y]) => [SIZE / 2 + x * UNIT, SIZE / 2 - y * UNIT];

class MatrixBoard extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = structuredClone(START);
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const slider = (label, attrs, read, write, cls = '') => {
      const out = h('output', { class: cls });
      const input = h('input', { type: 'range', ...attrs, 'aria-label': label, oninput: () => { write(Number(input.value)); this.changed(); } });
      this.syncs.push(() => { input.value = read(); out.textContent = num(read()); });
      return h('div', { class: 'mb-cell' }, out, input);
    };
    const cell = (i, j) => slider(`Matrix, row ${i + 1}, column ${j + 1}`, { min: -2, max: 2, step: 0.5 }, () => this.setup.m[i][j], (x) => { this.setup.m[i][j] = x; }, `mb-c${j + 1}`);
    const part = (i) => slider(`Your vector, number ${i + 1}`, { min: -3, max: 3, step: 1 }, () => this.setup.v[i], (x) => { this.setup.v[i] = x; });
    const preset = (name) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.setup.m = structuredClone(PRESETS[name]); this.changed(); } }, name);
      this.syncs.push(() => b.setAttribute('aria-pressed', String(same(this.setup.m, PRESETS[name]))));
      return b;
    };
    const select = h('select', { 'aria-label': 'Second matrix', onchange: () => { this.setup.second = select.value; this.changed(); } },
      h('option', { value: '' }, 'none'), ...Object.keys(PRESETS).filter((n) => n !== 'Nothing').map((n) => h('option', { value: n }, n)));
    const swap = h('button', { type: 'button', class: 'btn', onclick: () => { this.setup.order = this.setup.order === 'after' ? 'before' : 'after'; this.changed(); } });
    this.syncs.push(() => {
      const { second, order } = this.setup;
      select.value = second;
      swap.disabled = !second;
      swap.textContent = order === 'after' ? 'It runs second. Change' : 'It runs first. Change';
    });
    this.paper = svg('svg', { viewBox: `0 0 ${SIZE} ${SIZE}`, role: 'img' });
    this.facts = h('ul', { class: 'mb-facts', role: 'status' });
    this.append(h('div', { class: 'mb-two' }, this.paper, h('div', {},
      h('div', { class: 'mb-buttons', role: 'group', 'aria-label': 'Ready-made matrices' }, ...Object.keys(PRESETS).map(preset)),
      h('p', { class: 'mb-label' }, 'Your matrix'),
      h('div', { class: 'mb-grid' }, cell(0, 0), cell(0, 1), cell(1, 0), cell(1, 1)),
      h('p', { class: 'mb-label' }, 'Your vector'),
      h('div', { class: 'mb-grid' }, part(0), part(1)),
      h('div', { class: 'mb-second' }, h('span', { class: 'mb-label', style: 'margin:0' }, 'Second matrix'), select, swap),
      this.facts)));
    this.draw();
  }

  get value() { return this.setup ? JSON.stringify(this.setup) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { setup } = this;
    const M = whole(setup);
    this.syncs.forEach((f) => f());
    const shapes = [];
    const line = (p, q, cls) => { const [[x1, y1], [x2, y2]] = [at(p), at(q)]; shapes.push(svg('line', { x1, y1, x2, y2, class: cls })); };
    for (let i = -REACH; i <= REACH; i++) for (const [p, q] of [[[i, -REACH], [i, REACH]], [[-REACH, i], [REACH, i]]]) line(p, q, 'mb-old');
    for (let i = -REACH; i <= REACH; i++) for (const [p, q] of [[[i, -REACH], [i, REACH]], [[-REACH, i], [REACH, i]]]) line(apply(M, p), apply(M, q), 'mb-new');
    const arrow = (v, cls) => {
      const len = Math.hypot(...v);
      line([0, 0], v, cls);
      const [x, y] = at(v);
      if (!len) return;
      const [ux, uy] = [v[0] / len, -v[1] / len];
      const p = (s) => `${x - 10 * ux + s * 5 * uy},${y - 10 * uy - s * 5 * ux}`;
      shapes.push(svg('polygon', { points: `${x},${y} ${p(1)} ${p(-1)}`, class: `${cls}h` }));
    };
    const [c1, c2] = transpose(M);
    const result = apply(M, setup.v);
    arrow(result, 'mb-v');
    arrow(c1, 'mb-e1');
    arrow(c2, 'mb-e2');
    this.paper.replaceChildren(...shapes);
    this.paper.setAttribute('aria-label', `[1, 0] lands on ${list(c1)}, [0, 1] lands on ${list(c2)}, your vector lands on ${list(result)}.`);
    const flat = Math.abs(M[0][0] * M[1][1] - M[0][1] * M[1][0]) < 1e-9;
    const outside = result.some((x) => Math.abs(x) > REACH);
    this.facts.replaceChildren(...[
      setup.second && h('li', {}, `Both as one matrix: [${M.map(list).join(', ')}]`),
      h('li', {}, h('span', { class: 'mb-c1' }, `[1, 0] lands on ${list(c1)}`)),
      h('li', {}, h('span', { class: 'mb-c2' }, `[0, 1] lands on ${list(c2)}`)),
      h('li', {}, `${list(setup.v)} lands on ${list(result)}${outside ? ', outside the picture' : ''}`),
      flat && h('li', {}, 'The sheet is flat: different points land on the same place.'),
    ].filter(Boolean));
  }
}

/* ---------- flow: matrix-two-readings ---------- */

function twoReadings(input) {
  const { m: M, v } = input ? JSON.parse(input) : { m: PRESETS.Stretch, v: [3, 1] };
  const result = apply(M, v);
  const columns = transpose(M);
  const scaled = columns.map((c, j) => c.map((x) => v[j] * x));

  /** The matrix on the left (or on top), the vector beside it. `row` or `column` marks what is being read. */
  const grid = (api, { row, column }) => {
    const [x, y, w] = api.narrow ? [14, 40, 74] : [40, 60, 84];
    api.text('nm', x, y - 14, 'matrix', { muted: true });
    api.text('nv', x + 2 * w + 40, y - 14, 'vector', { muted: true });
    M.forEach((r, i) => r.forEach((value, j) => api.box(`m${i}${j}`, x + j * (w + 6), y + i * 52, w, 46, num(value), { mono: true, k: null, on: row === i || column === j })));
    v.forEach((value, j) => api.box(`v${j}`, x + 2 * w + 40, y + j * 52, w, 46, num(value), { mono: true, k: null, on: row !== undefined || column === j }));
  };
  const lines = (api, texts) => {
    const [x, y] = api.narrow ? [14, 186] : [370, 88];
    texts.forEach(([text, cls], i) => api.text(`t${i}`, x, y + i * 34, text, { mono: true, size: 14, cls }));
  };
  const asRow = (i) => `row ${i + 1}: ${num(M[i][0])}×${inner(v[0])} + ${inner(M[i][1])}×${inner(v[1])} = ${num(result[i])}`;
  const asColumn = (j) => `${inner(v[j])} × ${list(columns[j])} = ${list(scaled[j])}`;
  return {
    height: 230,
    steps: [
      { caption: 'Your matrix, and your vector.', why: 'A second matrix, if you chose one, is left out here.', render: (layer, api) => grid(api, {}), data: { matrix: M, vector: v } },
      { caption: 'By rows: row 1 is dotted with the vector.', why: 'One row, one question, one number.', render: (layer, api) => { grid(api, { row: 0 }); lines(api, [[asRow(0)]]); }, data: { 'first number': result[0] } },
      { caption: 'Then row 2.', render: (layer, api) => { grid(api, { row: 1 }); lines(api, [[asRow(0)], [asRow(1)]]); }, data: { result },
        ask: { q: `Row 2 is ${list(M[1])} and the vector is ${list(v)}. What is the second number?`, kind: 'number', accept: result[1], tolerance: 0.001, reveal: `${num(M[1][0])}×${inner(v[0])} + ${inner(M[1][1])}×${inner(v[1])} = ${num(result[1])}.` } },
      { caption: `By columns: take ${num(v[0])} of column 1.`, why: 'Column 1 is where [1, 0] lands. Your vector starts with that many of it.', render: (layer, api) => { grid(api, { column: 0 }); lines(api, [[asColumn(0), 'mb-t1']]); }, data: { 'first part': scaled[0] } },
      { caption: `Add ${num(v[1])} of column 2.`, render: (layer, api) => { grid(api, { column: 1 }); lines(api, [[asColumn(0), 'mb-t1'], [asColumn(1), 'mb-t2']]); }, data: { 'second part': scaled[1] } },
      { caption: `Both readings give ${list(result)}.`, why: 'They are the same four products, added in a different order.', render: (layer, api) => { grid(api, {}); lines(api, [[`by rows:    ${list(result)}`], [`by columns: ${list(scaled[0].map((x, i) => x + scaled[1][i]))}`]]); }, data: { result } },
    ],
  };
}

if (!document.getElementById('matrix-board-css')) document.head.append(h('style', { id: 'matrix-board-css' }, CSS));
if (!customElements.get('matrix-board')) customElements.define('matrix-board', MatrixBoard);
window.LA.flows.register('matrix-two-readings', twoReadings);
