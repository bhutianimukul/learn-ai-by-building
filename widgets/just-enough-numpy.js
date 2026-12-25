// Just enough NumPy: the <np-shapes> box and the flows "np-broadcast" and "np-axis".
// The rules follow NumPy 2.4: broadcasting for + and *, numpy.matmul for @. Error texts are NumPy's own.

/* ---------- shapes ---------- */

const MAX_AXES = 6;
const MAX_SIZE = 99;
const MAX_GRID = 6;
const HOW = 'Write a shape like (3, 1) or (4,).';

const show = (s) => (s.length === 1 ? `(${s[0]},)` : `(${s.join(', ')})`);
const showNumpy = (s) => show(s).replaceAll(' ', ''); // NumPy's messages have no space after the comma

/** "(3, 1)", "3,1", "3 1", "(4,)", "4" or "()" -> {shape} or {error}. */
export function parseShape(text) {
  const m = /^(\(?)\s*([\d\s,]*?)\s*(\)?)$/.exec(String(text ?? '').trim());
  if (!m || Boolean(m[1]) !== Boolean(m[3])) return { error: HOW };
  if (!m[2]) return m[1] ? { shape: [] } : { error: HOW };
  if (!/^\d+(?:(?:\s*,\s*|\s+)\d+)*(?:\s*,)?$/.test(m[2])) return { error: HOW };
  const shape = m[2].match(/\d+/g).map(Number);
  if (shape.length > MAX_AXES || shape.some((n) => n < 1 || n > MAX_SIZE)) {
    return { error: `${HOW} This box takes up to ${MAX_AXES} axes, with sizes from 1 to ${MAX_SIZE}.` };
  }
  return { shape };
}

/** One column per axis position, lined up on the right. `badAt` is the first position from the right that does not fit. */
export function broadcast(A, B) {
  const n = Math.max(A.length, B.length);
  let badAt = -1;
  const cols = Array.from({ length: n }, (_, i) => {
    const ai = i - (n - A.length);
    const bi = i - (n - B.length);
    const a = ai < 0 ? 1 : A[ai];
    const b = bi < 0 ? 1 : B[bi];
    const fits = a === b || a === 1 || b === 1;
    if (!fits) badAt = i; // the walk goes left to right, so the last one kept is the first from the right
    return { a, b, noA: ai < 0, noB: bi < 0, fits, out: fits ? Math.max(a, b) : null };
  });
  return { cols, badAt, shape: badAt < 0 ? cols.map((c) => c.out) : null };
}

const SIGNATURE = '(n?,k),(k,m?)->(n?,m?)';

/**
 * What NumPy does with two shapes: {ok, shape, reason, numpy, rows}.
 * `rows` is what a picture needs: for A, B and the result, one entry (or null) per column.
 */
export function evaluate(A, op, B) {
  if (op !== '@') {
    const { cols, badAt, shape } = broadcast(A, B);
    const side = (size, gone) => cols.map((c, i) => ({
      v: c[size], missing: c[gone], to: i > badAt && c.out !== c[size] ? c.out : null, bad: i === badAt, // nothing left of a failure is compared
    }));
    const rows = {
      a: side('a', 'noA'), b: side('b', 'noB'),
      r: cols.map((c, i) => (i > badAt ? { v: c.out } : i === badAt ? { v: '✕', bad: true } : null)),
    };
    const bad = cols[badAt];
    return {
      ok: badAt < 0, shape, cols, badAt, rows,
      reason: bad ? `Axis sizes ${bad.a} and ${bad.b} do not fit: they are not equal and neither is 1.` : '',
      numpy: bad ? `ValueError: operands could not be broadcast together with shapes ${showNumpy(A)} ${showNumpy(B)}` : '',
    };
  }

  const none = !A.length ? 0 : !B.length ? 1 : -1;
  if (none >= 0) {
    return {
      ok: false, shape: null, scalar: true, reason: '`@` does not accept a single number. Use `*`.',
      numpy: `ValueError: matmul: Input operand ${none} does not have enough dimensions (has 0, gufunc core with signature ${SIGNATURE} requires 1)`,
    };
  }
  const oneA = A.length === 1;
  const oneB = B.length === 1;
  const fullA = oneA ? [1, ...A] : A;
  const fullB = oneB ? [...B, 1] : B;
  const inner = [fullA.at(-1), fullB.at(-2)];
  const match = inner[0] === inner[1];
  const frontA = fullA.slice(0, -2);
  const frontB = fullB.slice(0, -2);
  const front = broadcast(frontA, frontB);
  // NumPy compares the inner sizes before it looks at the axes in front.
  const ok = match && Boolean(front.shape);
  const shape = ok ? [...front.shape, ...(oneA ? [] : [fullA.at(-2)]), ...(oneB ? [] : [fullB.at(-1)])] : null;
  const lead = (size, gone) => front.cols.map((c, i) => ({
    v: c[size], missing: c[gone], to: match && i > front.badAt && c.out !== c[size] ? c.out : null, bad: match && i === front.badAt,
  }));
  const core = { inner: true, struck: match, bad: !match };
  const rows = {
    a: [...lead('a', 'noA'), { v: fullA.at(-2), missing: oneA }, { v: inner[0], ...core }],
    b: [...lead('b', 'noB'), { v: inner[1], ...core }, { v: fullB.at(-1), missing: oneB }],
    r: match ? [
      ...front.cols.map((c, i) => (i > front.badAt ? { v: c.out } : i === front.badAt ? { v: '✕', bad: true } : null)),
      ok && !oneA ? { v: fullA.at(-2) } : null, ok && !oneB ? { v: fullB.at(-1) } : null,
    ] : [],
  };
  return {
    ok, shape, rows, inner, match, front, frontA, frontB, oneA, oneB,
    reason: !match ? `Inner sizes ${inner[0]} and ${inner[1]} do not match.`
      : !ok ? `The axes in front, ${show(frontA)} and ${show(frontB)}, do not broadcast.` : '',
    numpy: match ? '' : `ValueError: matmul: Input operand 1 has a mismatch in its core dimension 0, with gufunc signature ${SIGNATURE} (size ${inner[1]} is different from ${inner[0]})`,
  };
}

/* ---------- small arrays with real numbers ---------- */

const small = (s) => s.length <= 2 && s.every((n) => n <= MAX_GRID);
const asTable = (s) => (s.length === 2 ? s : [1, s[0] ?? 1]);
const SIGN = { '+': '+', '*': '×', '@': '@' };

/** Real numbers for A, B and the result as lists of rows, or null when the arrays are too big to draw. */
export function makeGrids(A, op, B, res = evaluate(A, op, B)) {
  if (!res.ok || ![A, B, res.shape].every(small)) return null;
  const fill = ([rows, cols], step) => Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => (i * cols + j) * step));
  const place = (i, j) => (res.shape.length === 2 ? { name: `(${i}, ${j})`, key: `row ${i}, column ${j}` }
    : res.shape.length ? { name: String(Math.max(i, j)), key: `position ${Math.max(i, j)}` } : { name: '', key: 'result' });

  if (op !== '@') {
    const a = fill(asTable(A), 10);
    const b = fill(asTable(B), 1);
    const [rows, cols] = asTable(res.shape);
    const stretch = (m) => Array.from({ length: rows }, (_, i) => Array.from({ length: cols }, (_, j) => ({
      v: m[i % m.length][j % m[0].length], copy: i >= m.length || j >= m[0].length, i, j,
    })));
    const [sa, sb] = [stretch(a), stretch(b)];
    const r = sa.map((row, i) => row.map((c, j) => {
      const y = sb[i][j].v;
      const v = op === '+' ? c.v + y : c.v * y;
      return { v, i, j, how: `${c.v} ${SIGN[op]} ${y} = ${v}`, ...place(i, j) };
    }));
    return { a: sa, b: sb, r, own: { a: [a.length, a[0].length], b: [b.length, b[0].length] } };
  }

  const a = fill(asTable(A), 1);
  const b = fill(B.length === 1 ? [B[0], 1] : B, 1);
  const wrap = (m) => m.map((row, i) => row.map((v, j) => ({ v, i, j })));
  let r = a.map((row, i) => b[0].map((_, j) => {
    const v = row.reduce((sum, x, k) => sum + x * b[k][j], 0);
    return { v, i, j, how: `${row.map((x, k) => `${x}·${b[k][j]}`).join(' + ')} = ${v}`, ...place(i, j) };
  }));
  if (res.oneB && !res.oneA) r = [r.flat()]; // shape (n,) is a flat list
  return { a: wrap(a), b: wrap(b), r, own: null };
}

const stretchedTo = (own, table) => own && (own[0] !== table.length || own[1] !== table[0].length);

/* ---------- <np-shapes> ---------- */

const CSS = `
.part > np-shapes { max-width: var(--wide); clear: right; }
np-shapes { display: block; margin: 0 0 1.75rem; padding: var(--box); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
np-shapes [hidden] { display: none !important; }
np-shapes p { margin: 0; }
np-shapes .nx-in { display: flex; flex-wrap: wrap; align-items: end; gap: .75rem; }
np-shapes .nx-field { flex: 0 1 11rem; min-width: 0; }
np-shapes .nx-field label { display: block; margin-bottom: .35rem; color: var(--muted); font-size: .875rem; }
np-shapes .nx-field input { width: 100%; min-height: 2.75rem; font-family: var(--mono); }
np-shapes .nx-field input[aria-invalid="true"] { border-color: var(--bad); }
np-shapes .nx-ops { display: flex; gap: .35rem; }
np-shapes .nx-ops .btn { min-width: 2.75rem; min-height: 2.75rem; padding-inline: .5rem; font-family: var(--mono); font-size: 1.0625rem; }
np-shapes .nx-ops .btn[aria-pressed="true"] { border-color: var(--text); background: var(--text); color: var(--bg); }
np-shapes .nx-swap { min-height: 2.75rem; }
np-shapes .nx-verdict { margin-top: 1.25rem; font-size: 1.125rem; line-height: 1.5; }
np-shapes .nx-verdict b { font-weight: 620; }
np-shapes .is-ok { color: var(--ok); }
np-shapes .is-bad { color: var(--bad); }
np-shapes .nx-out { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 1rem 2rem; margin-top: .85rem; }
np-shapes .nx-svg { display: block; max-width: 100%; height: auto; }
np-shapes .nx-svg text { fill: var(--text); font: 400 15px var(--mono); }
np-shapes .nx-svg .nx-cap { fill: var(--muted); font: 400 14px var(--sans); }
np-shapes .nx-svg rect { fill: #1c1c1e; stroke: var(--control); stroke-width: 1.25; }
np-shapes .nx-svg .missing rect { fill: none; stroke-dasharray: 4 4; }
np-shapes .nx-svg .missing text { fill: var(--muted); }
np-shapes .nx-svg .hot rect { stroke: var(--accent); stroke-width: 2; }
np-shapes .nx-svg .hot text { fill: var(--accent); }
np-shapes .nx-svg .bad rect { stroke: var(--bad); stroke-width: 2; }
np-shapes .nx-svg .bad text { fill: var(--bad); }
np-shapes .nx-svg path { fill: none; stroke: var(--accent); stroke-width: 2; stroke-linecap: round; }
np-shapes .nx-svg path.bad { stroke: var(--bad); }
np-shapes .nx-say { display: grid; gap: .6rem; min-width: 0; line-height: 1.55; }
np-shapes .nx-say p:empty { display: none; }
np-shapes .nx-numpy { padding: .7rem .85rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: .8125rem/1.55 var(--mono); overflow-wrap: anywhere; }
np-shapes .nx-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
np-shapes .nx-numbers { margin-top: 1.25rem; padding-top: 1.1rem; border-top: 1px solid var(--line); }
np-shapes .nx-grids { display: flex; flex-wrap: wrap; align-items: center; gap: .75rem 1rem; }
np-shapes .nx-sign { padding-top: 1.6rem; color: var(--muted); font: 1.125rem var(--mono); }
np-shapes figure { min-width: 0; max-width: 100%; margin: 0; overflow-x: auto; padding: 2px; }
np-shapes figcaption { margin: 0 0 .4rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
np-shapes .nx-grid { display: grid; gap: 3px; width: max-content; font: .875rem/1 var(--mono); font-variant-numeric: tabular-nums; }
np-shapes .nx-cell { display: grid; place-items: center; min-width: 2.6rem; min-height: 2.25rem; margin: 0; padding: 0 .2rem; border: 1px solid var(--control); border-radius: 5px; background: #1c1c1e; color: var(--text); font: inherit; }
np-shapes .nx-cell.copy { border-color: var(--line); background: none; color: var(--muted); }
np-shapes .nx-cell.src { border-color: var(--accent); color: var(--accent); }
np-shapes button.nx-cell { cursor: pointer; }
np-shapes button.nx-cell:hover { background: #2c2c30; }
np-shapes button.nx-cell[aria-pressed="true"] { border-color: var(--accent); background: #2c2a1f; }
np-shapes .nx-how { min-height: 1.5rem; margin-top: .85rem; overflow-wrap: anywhere; }
np-shapes .nx-how.on { font-family: var(--mono); font-size: .9375rem; }
#np-grid { width: 26rem; max-width: 100%; min-height: 2.75rem; margin-left: .35rem; font-family: var(--mono); font-size: .9375rem; }
@container (max-width: 620px) {
  np-shapes .nx-in { display: grid; grid-template-columns: minmax(0, 1fr) auto; }
  np-shapes :is(.nx-field, .nx-swap) { grid-column: 1 / -1; }
  np-shapes .nx-ops .btn { min-width: 3.25rem; }
  np-shapes .nx-out { grid-template-columns: minmax(0, 1fr); }
  np-shapes .nx-grids { flex-direction: column; align-items: flex-start; }
  np-shapes .nx-sign { padding: 0 0 0 1rem; }
}
@media (max-width: 640px) { #np-grid { display: block; width: 100%; margin: .35rem 0 0; } }
.fp .fb.np-dash { fill: none; stroke-dasharray: 4 4; }
.fp .fb.np-dash ~ .ft { fill: var(--muted); }
.fp .fb.np-bad { stroke: var(--bad); stroke-width: 2; }
.fp .fb.np-bad ~ .ft { fill: var(--bad); }
.fp .fa.np-bad { stroke: var(--bad); }
.fp .fb.on ~ .ft { fill: var(--accent); }`;
if (!document.getElementById('np-shapes-css')) {
  const style = document.createElement('style');
  style.id = 'np-shapes-css';
  style.textContent = CSS;
  document.head.append(style);
}

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null && v !== false) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
const s = (tag, attrs = {}, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};
/** `code` marks inside a sentence. */
const coded = (text) => text.split('`').map((t, i) => (i % 2 ? h('code', {}, t) : t));

class NpShapes extends HTMLElement {
  connectedCallback() {
    if (this.a) return;
    const uid = `nx-${Math.random().toString(36).slice(2, 8)}`;
    // start="(2, 3) @ (3, 4)" sets what the widget opens with; without it, (3, 1) + (4,).
    if (!this.first && this.hasAttribute('start')) this.value = this.getAttribute('start');
    this.op ||= '+';
    const field = (key, label, value) => {
      this[key] = h('input', {
        id: `${uid}-${key}`, type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-describedby': `${uid}-verdict`,
        oninput: (e) => { e.stopPropagation(); this.changed(); },
      });
      this[key].value = value;
      return h('div', { class: 'nx-field' }, h('label', { for: `${uid}-${key}` }, label), this[key]);
    };
    const first = this.first || ['(3, 1)', '(4,)'];
    this.ops = Object.entries({ '+': 'add', '*': 'multiply cell by cell', '@': 'matrix multiplication' }).map(([op, name]) => h('button', {
      type: 'button', class: 'btn', 'data-op': op, 'aria-label': `${op} ${name}`, onclick: () => { this.op = op; this.changed(); },
    }, op));
    this.verdict = h('p', { class: 'nx-verdict', id: `${uid}-verdict`, 'aria-live': 'polite' });
    this.picture = h('div');
    this.reason = h('p');
    this.numpy = h('p', { class: 'nx-numpy' });
    this.note = h('p', { class: 'nx-note' });
    this.out = h('div', { class: 'nx-out' }, this.picture, h('div', { class: 'nx-say' }, this.reason, this.numpy, this.note));
    this.gridBox = h('div', { class: 'nx-grids' });
    this.how = h('p', { class: 'nx-how nx-note', 'aria-live': 'polite' });
    this.numbers = h('div', { class: 'nx-numbers' }, this.gridBox, this.how);
    this.append(
      h('div', { class: 'nx-in' },
        field('a', 'Shape A', first[0]),
        h('div', { class: 'nx-ops', role: 'group', 'aria-label': 'Operation' }, ...this.ops),
        field('b', 'Shape B', first[1]),
        h('button', { type: 'button', class: 'btn nx-swap', onclick: () => { [this.a.value, this.b.value] = [this.b.value, this.a.value]; this.changed(); } }, 'Swap A and B')),
      this.verdict, this.out, this.numbers);
    this.render();
  }

  get value() {
    const [a, b] = this.a ? [this.a.value, this.b.value] : this.first || ['(3, 1)', '(4,)'];
    const text = (t) => { const p = parseShape(t); return p.shape ? show(p.shape) : t.trim(); };
    return `${text(a)} ${this.op || '+'} ${text(b)}`;
  }
  set value(v) {
    const m = /^(.*?)([+*@])(.*)$/s.exec(String(v));
    if (!m) return;
    this.op = m[2];
    this.first = [m[1].trim(), m[3].trim()];
    if (this.a) { [this.a.value, this.b.value] = this.first; this.render(); }
  }

  changed() {
    this.render();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  render() {
    const [A, B] = [parseShape(this.a.value), parseShape(this.b.value)];
    this.a.setAttribute('aria-invalid', String(Boolean(A.error)));
    this.b.setAttribute('aria-invalid', String(Boolean(B.error)));
    this.ops.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.op === this.op)));
    const error = A.error || B.error;
    this.out.hidden = Boolean(error);
    this.numbers.hidden = true;
    if (error) { this.verdict.replaceChildren(`${A.error && B.error ? '' : `Shape ${A.error ? 'A' : 'B'}: `}${error}`); return; }

    const res = evaluate(A.shape, this.op, B.shape);
    const single = res.ok && !res.shape.length;
    this.verdict.replaceChildren(...(res.ok
      ? [h('span', { class: 'is-ok' }, 'Works.'), ' ', ...(single && this.op === '@' ? ['The result is ', h('b', {}, 'a single number')]
        : ['Result shape ', h('b', {}, show(res.shape)), single ? ', a single number' : ''])]
      : [h('span', { class: 'is-bad' }, 'Fails')]));
    this.picture.replaceChildren(...(res.rows?.a.length ? [this.draw(res, show(A.shape), show(B.shape))] : []));
    this.picture.hidden = !this.picture.firstChild;
    this.reason.replaceChildren(...coded(res.reason));
    this.numpy.textContent = res.numpy;

    const notes = [];
    if (this.op === '@' && !res.scalar) {
      if (res.match) notes.push(`The inner sizes, ${res.inner[0]} and ${res.inner[1]}, match, so they vanish.`);
      if (res.oneA) notes.push(`A has one axis, so it acts as (1, ${A.shape[0]})${res.ok ? ', and that 1 is dropped from the result' : ''}.`);
      if (res.oneB) notes.push(`B has one axis, so it acts as (${B.shape[0]}, 1)${res.ok ? ', and that 1 is dropped from the result' : ''}.`);
      if (res.ok && res.front.cols.length) notes.push(`The axes in front, ${show(res.frontA)} and ${show(res.frontB)}, follow the broadcasting rule.`);
    } else if (res.ok && res.rows.a.length) {
      const side = (name, row) => {
        const n = row.filter((c) => c.to).length;
        return n ? [`${name} is stretched along ${n} ${n === 1 ? 'axis' : 'axes'}.`] : [];
      };
      notes.push(...side('A', res.rows.a), ...side('B', res.rows.b));
      if (!notes.length) notes.push(A.shape.length === B.shape.length ? 'The shapes are equal, so nothing is stretched.' : 'A missing size counts as 1. Nothing had to be stretched.');
      else if (A.shape.length !== B.shape.length) notes.push('A dashed box is a missing size, which counts as 1.');
    }
    const grids = makeGrids(A.shape, this.op, B.shape, res);
    if (res.ok && !grids) notes.push(`The numbers are drawn when there are at most 2 axes and every size is at most ${MAX_GRID}.`);
    this.note.textContent = notes.join(' ');
    if (grids) this.showGrids(grids, A.shape, B.shape, res.shape);
  }

  /** Three rows of boxes; every axis position is a column. */
  draw({ rows, ok, shape, inner, match }, a, b) {
    const n = rows.a.length;
    const [w, gap, bh, rh] = [n > 4 ? 48 : 60, 6, 38, 76];
    const W = Math.max(n * (w + gap) - gap, 110) + 4;
    const x = (i) => W - 2 - (n - i) * (w + gap) + gap;
    const y = (row) => 24 + row * rh;
    const svg = s('svg', {
      class: 'nx-svg', width: W, height: y(2) + bh + 3, viewBox: `0 0 ${W} ${y(2) + bh + 3}`, role: 'img',
      'aria-label': `Shape A ${a} above shape B ${b}, lined up on the right. ${ok ? `Result ${show(shape)}.` : 'They do not fit.'}`,
    });
    [[rows.a, 'A'], [rows.b, 'B'], [rows.r, 'Result']].forEach(([cells, label], row) => {
      svg.append(s('text', { class: 'nx-cap', x: 2, y: y(row) - 8 }, label));
      cells.forEach((c, i) => {
        if (!c) return;
        const g = s('g', { class: [c.missing && 'missing', (c.to || c.struck) && 'hot', c.bad && 'bad'].filter(Boolean).join(' ') });
        const text = c.to ? `${c.v} → ${c.to}` : String(c.v);
        g.append(s('rect', { x: x(i), y: y(row), width: w, height: bh, rx: 7 }),
          s('text', { x: x(i) + w / 2, y: y(row) + bh / 2, 'text-anchor': 'middle', 'dominant-baseline': 'central', style: text.length > 5 && w < 60 ? 'font-size:12px' : null }, text));
        if (c.struck) g.append(s('path', { d: `M ${x(i) + 12} ${y(row) + bh - 7} L ${x(i) + w - 12} ${y(row) + 7}` }));
        svg.append(g);
      });
    });
    if (inner) {
      const [x1, x2] = [x(n - 1) + w / 2, x(n - 2) + w / 2];
      const [y1, y2] = [y(0) + bh + 2, y(1) - 2];
      svg.append(s('path', { class: match ? '' : 'bad', d: `M ${x1} ${y1} C ${x1} ${y1 + 24} ${x2} ${y2 - 24} ${x2} ${y2}` }));
    }
    if (ok && !shape.length) svg.append(s('text', { class: 'nx-cap', x: 2, y: y(2) + bh / 2, 'dominant-baseline': 'central' }, 'a single number'));
    return svg;
  }

  showGrids(grids, A, B, out) {
    this.numbers.hidden = false;
    const table = (cells, make) => h('div', { class: 'nx-grid', style: `grid-template-columns: repeat(${cells[0].length}, 1fr)` }, ...cells.flat().map(make));
    const nodes = { a: new Map(), b: new Map() };
    const operand = (key, shape) => {
      const wide = stretchedTo(grids.own?.[key], grids[key]);
      return h('figure', {}, h('figcaption', {}, `${key.toUpperCase()} ${show(shape)}${wide ? ', stretched' : ''}`),
        table(grids[key], (c) => { const n = h('span', { class: c.copy ? 'nx-cell copy' : 'nx-cell' }, String(c.v)); nodes[key].set(`${c.i},${c.j}`, n); return n; }));
    };
    const pick = (button, cell) => {
      this.numbers.querySelectorAll('.src').forEach((n) => n.classList.remove('src'));
      this.numbers.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      if (this.op === '@') {
        nodes.a.forEach((n, k) => n.classList.toggle('src', k.startsWith(`${cell.i},`)));
        nodes.b.forEach((n, k) => n.classList.toggle('src', k.endsWith(`,${cell.j}`)));
      } else { nodes.a.get(`${cell.i},${cell.j}`).classList.add('src'); nodes.b.get(`${cell.i},${cell.j}`).classList.add('src'); }
      this.how.textContent = cell.how;
      this.how.classList.add('on');
      this.how.classList.remove('nx-note');
    };
    const buttons = [];
    const result = table(grids.r, (c) => {
      const b = h('button', { type: 'button', class: 'nx-cell', tabindex: buttons.length ? -1 : 0, 'aria-pressed': 'false', 'aria-label': `${c.key}: ${c.v}`, onclick: () => pick(b, c) }, String(c.v));
      buttons.push(b);
      return b;
    });
    result.setAttribute('role', 'group');
    result.setAttribute('aria-label', 'Result cells. Arrow keys move between them.');
    result.addEventListener('focusin', (e) => buttons.forEach((b) => b.setAttribute('tabindex', b === e.target ? '0' : '-1')));
    result.addEventListener('keydown', (e) => {
      const at = buttons.indexOf(e.target);
      const cols = grids.r[0].length;
      const to = { ArrowRight: at + 1, ArrowLeft: at - 1, ArrowDown: at + cols, ArrowUp: at - cols, Home: 0, End: buttons.length - 1 }[e.key];
      if (at < 0 || to === undefined) return;
      e.preventDefault();
      buttons[to]?.focus();
    });
    this.gridBox.replaceChildren(operand('a', A), h('span', { class: 'nx-sign' }, this.op), operand('b', B), h('span', { class: 'nx-sign' }, '='),
      h('figure', {}, h('figcaption', {}, `Result ${out.length ? show(out) : ''}`), result));
    this.how.className = 'nx-how nx-note';
    this.how.textContent = 'Select a cell of the result to see which numbers made it.';
  }
}
if (!customElements.get('np-shapes')) customElements.define('np-shapes', NpShapes);

/* ---------- shared by the flows ---------- */

/** A font size that keeps `text` inside a box of width w; undefined means the player's own size. */
const fitted = (text, w) => { const need = String(text).length * 0.62 * 17; return need > w - 6 ? Math.max(8, (w - 6) / (String(text).length * 0.62)) : undefined; };
const cellBox = (api, id, x, y, w, bh, label, o = {}) => api.box(id, x, y, w, bh, label, { rx: 6, k: null, size: fitted(label, w), ...o });
const COUNT = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const countWord = (n) => COUNT[n] ?? String(n);
const spellings = (shape) => (shape.length ? [show(shape), showNumpy(shape), shape.join(', '), shape.join(' ')] : ['()', 'a single number', 'single number', 'one number', 'a number', 'scalar', 'a scalar']);

/* ---------- flow: np-broadcast ---------- */

const HOW_FLOW = 'Write two shapes and an operation, for example (3, 1) + (4,).';

/** Where the A, B and result tables go: side by side when wide, one under the other when narrow. */
function tableSpots(grids, narrow) {
  const order = [grids.a, grids.b, grids.r];
  const digits = Math.max(...order.flat(2).map((c) => String(c.v).length));
  if (narrow) {
    const w = Math.min(50, Math.max(34, digits * 11 + 8));
    let y = 24;
    return { w, bh: 30, spots: order.map((t) => { const spot = { x: 34, y, label: [2, y + 20] }; y += t.length * 34 + 34; return spot; }) };
  }
  const cols = order.reduce((n, t) => n + t[0].length, 0);
  const w = Math.min(54, Math.floor((720 - 2 * 44) / cols) - 4);
  const tall = Math.max(...order.map((t) => t.length)) * 40;
  let x = (720 - cols * (w + 4) - 2 * 40) / 2;
  return { w, bh: 36, spots: order.map((t) => { const spot = { x, y: 30, label: [x, 18], sign: [x - 22, 30 + tall / 2] }; x += t[0].length * (w + 4) + 40; return spot; }) };
}

function broadcastFlow(input) {
  const m = /^(.*?)([+*@])(.*)$/s.exec(String(input ?? '(3, 1) + (4,)'));
  const [pa, pb] = m ? [parseShape(m[1]), parseShape(m[3])] : [{}, {}];
  if (!pa.shape || !pb.shape) throw new Error(HOW_FLOW);
  const [A, op, B] = [pa.shape, m[2], pb.shape];
  const res = evaluate(A, op, B);
  const grids = makeGrids(A, op, B, res);
  const steps = op === '@' ? matmulSteps(A, B, res) : elementwiseSteps(A, op, B, res);
  if (grids) steps.push(...(op === '@' ? matmulNumbers(A, B, res, grids) : elementwiseNumbers(A, op, B, res, grids)));
  return { steps };
}

const sizesData = (A, B) => ({
  ...Object.fromEntries(A.map((v, i) => [`A axis ${i}`, `A has size ${v} on axis ${i}.`])),
  ...Object.fromEntries(B.map((v, i) => [`B axis ${i}`, `B has size ${v} on axis ${i}.`])),
});

function elementwiseSteps(A, op, B, res) {
  const n = res.cols.length;
  const data = sizesData(A, B);
  const lay = (api) => {
    const pitch = api.narrow ? Math.min(66, Math.floor(334 / Math.max(n, 1))) : 76;
    const x0 = Math.max(api.narrow ? 26 : 90, (api.W - n * pitch) / 2);
    return { x0, pitch, w: pitch - (api.narrow ? 6 : 12), y: [8, 84, 176], x: (i) => x0 + i * pitch };
  };
  /** `aligned`: lined up on the right. `done`: how many positions, from the right, have been compared. */
  const draw = (aligned, done, finished) => (svg, api) => {
    const L = lay(api);
    ['A', 'B'].forEach((name, row) => api.text(`name${name}`, L.x0 - 14, L.y[row] + 32, name, { muted: true, anchor: 'end' }));
    [A, B].forEach((shape, row) => {
      const name = 'AB'[row];
      const pad = n - shape.length;
      if (!shape.length && !aligned) api.text(`none${name}`, L.x0, L.y[row] + 32, '()', { mono: true });
      for (let i = 0; i < n; i++) {
        const c = res.cols[i];
        const seen = i >= n - done;
        const now = i === n - done && !finished;
        const missing = i < pad;
        if (missing && !aligned) continue;
        const v = missing ? 1 : shape[i - pad];
        const to = seen && c.fits && c.out !== v ? c.out : null;
        const label = to ? `${v} → ${to}` : String(v);
        cellBox(api, `${name}${n - i}`, L.x(aligned ? i : i - pad), L.y[row], L.w, 52, label, {
          rx: 8, on: now && c.fits, k: missing ? null : `${name} axis ${i - pad}`,
          cls: [missing && 'np-dash', now && !c.fits && 'np-bad'].filter(Boolean).join(' '),
        });
      }
    });
    if (!done) return;
    api.text('nameR', L.x0 - 14, L.y[2] + 32, api.narrow ? '=' : 'Result', { muted: true, anchor: 'end' });
    api.h('path', { 'data-id': 'rule', class: 'fa', d: `M ${L.x0} ${L.y[2] - 20} H ${L.x(n - 1) + L.w}` });
    for (let i = n - done; i < n; i++) {
      const { fits, out } = res.cols[i];
      cellBox(api, `R${n - i}`, L.x(i), L.y[2], L.w, 52, fits ? String(out) : '✕', { rx: 8, on: finished, cls: fits ? '' : 'np-bad' });
    }
  };

  const steps = [{ caption: `Two shapes: ${show(A)} and ${show(B)}.`, why: `The operation is ${op}, so matching cells are combined.`, data, render: draw(false, 0) }];
  if (!n) {
    steps.push({ caption: 'Result: ().', why: 'Two single numbers have no axes, so there is nothing to line up.', render: draw(true, 0) });
    return steps;
  }
  const gap = Math.abs(A.length - B.length);
  steps.push({
    caption: 'Line them up on the right.',
    why: gap ? 'A missing size counts as 1.' : 'Both shapes have the same number of axes, so nothing is missing.',
    data, render: draw(true, 0),
  });
  for (let done = 1; done <= n; done++) {
    const i = n - done;
    const { a, b, noA, noB, fits, out } = res.cols[i];
    const where = done === 1 ? 'Last axis' : 'Next axis';
    const missing = noA || noB;
    const pair = `${noA ? 'a missing 1' : a} and ${noB ? 'a missing 1' : b}`;
    if (!fits) {
      steps.push({
        caption: `${where}: ${a} and ${b}. Not equal, and neither is 1. NumPy stops here.`, why: res.numpy, data, render: draw(true, done),
        ask: { q: `Do ${a} and ${b} fit?`, choices: ['Yes', 'No'], accept: 'No', reveal: `${a} and ${b} are not equal, and neither is 1.` },
      });
      return steps;
    }
    steps.push({
      caption: `${where}: ${pair}${a === b ? (missing ? `. Keep ${out}.` : ` are equal. Keep ${out}.`) : missing ? `. It stretches to ${out}.` : `. One of them is 1, so it stretches to ${out}.`}`,
      why: a === b ? 'Equal sizes always fit.' : 'A size of 1 can be stretched to any size.',
      data, render: draw(true, done),
      // Asked while only the two lined-up shapes are on screen, so it is a prediction and not a reading exercise.
      ...(done === 1 && res.shape ? { ask: {
        q: 'Both shapes are lined up. What shape will the result have? Write it like (2, 3).', kind: 'text', accept: spellings(res.shape),
        reveal: `Take the larger size at each position: ${show(res.shape)}. The next steps check it one axis at a time.`,
      } } : {}),
    });
  }
  steps.push({ caption: `Result: ${show(res.shape)}.`, why: 'Every position fits, so the operation works.', data, render: draw(true, n, true) });
  return steps;
}

/** Draws one table. `cells` entries may carry {copy, hide, from:[i, j], on, dim, k}. */
function drawTable(api, id, cells, spot, w, bh, title) {
  api.text(`${id}-title`, ...spot.label, title, { muted: true });
  cells.flat().forEach((c) => {
    const [i, j] = c.at;
    const box = cellBox(api, `${id}${c.i},${c.j}`, spot.x + j * (w + 4), spot.y + i * (bh + 4), w, bh, c.hide ? '' : String(c.v), { on: c.on, dim: c.dim && !c.hide, k: c.k ?? null, mono: true });
    if (c.hide) box.setAttribute('opacity', 0);
  });
}
const signs = (api, spots, op, upto) => {
  if (api.narrow) return;
  [op, '='].slice(0, upto).forEach((t, i) => api.text(`sign${i}`, ...spots[i + 1].sign, t, { muted: true, mono: true, anchor: 'middle' }));
};
const tableName = (api, letter, shape) => (api.narrow ? letter : `${letter} ${show(shape)}`);
const located = (table, extra = () => ({})) => table.map((row, i) => row.map((c, j) => ({ ...c, at: [i, j], ...extra(c) })));

function elementwiseNumbers(A, op, B, res, grids) {
  const { own } = grids;
  /** Copies not made yet wait, invisible, on the cell they are copied from, so they slide out. */
  const operand = (key, stretched) => located(grids[key], (c) => (!c.copy ? {} : stretched ? { dim: true } : { hide: true, at: [c.i % own[key][0], c.j % own[key][1]] }));
  const draw = (sa, sb, result) => (svg, api) => {
    const { w, bh, spots } = tableSpots(grids, api.narrow);
    // Copies go first so the original stays on top of them.
    const back = (t) => [t.flat().sort((x, y) => Number(Boolean(y.copy)) - Number(Boolean(x.copy)))];
    drawTable(api, 'na', back(operand('a', sa)), spots[0], w, bh, tableName(api, 'A', A));
    drawTable(api, 'nb', back(operand('b', sb)), spots[1], w, bh, tableName(api, 'B', B));
    signs(api, spots, op, result ? 2 : 1);
    if (result) drawTable(api, 'nr', located(grids.r, (c) => ({ k: c.key })), spots[2], w, bh, api.narrow ? '=' : 'Result');
  };
  const steps = [{ caption: 'The same with numbers.', why: 'A counts up in tens and B counts up in ones, so you can see where each number came from.', render: draw(false, false) }];
  const [rows, cols] = [grids.r.length, grids.r[0].length];
  const copied = (name, [r, c]) => {
    const [down, across] = [r !== rows, c !== cols];
    if (down && across) return `${name}'s one number is copied to all ${rows * cols} cells.`;
    return down ? `${name}'s one ${c === 1 ? 'number' : 'row'} is copied down ${rows} rows.` : `${name}'s one ${r === 1 ? 'number' : 'column'} is copied across ${cols} columns.`;
  };
  const [ga, gb] = [stretchedTo(own.a, grids.a), stretchedTo(own.b, grids.b)];
  if (ga) steps.push({ caption: copied('A', own.a), why: 'The copies are only for the picture. NumPy reads the same number again and stores no copy.', render: draw(true, false) });
  if (gb) steps.push({ caption: copied('B', own.b), why: 'Now both have the shape of the result, and cells pair up.', render: draw(true, true) });
  const last = grids.r.at(-1).at(-1);
  const verb = op === '+' ? 'added to' : 'multiplied by';
  steps.push({
    caption: rows * cols === 1 ? `The result: ${last.how}.` : `Each cell of A is ${verb} the cell of B in the same place.`,
    why: 'Select a cell of the result to see its numbers.',
    data: Object.fromEntries(grids.r.flat().map((c) => [c.key, c.how])),
    ask: { q: rows > 1 ? 'What goes in the bottom-right cell?' : cols > 1 ? 'What goes in the last cell?' : 'What is the result?', kind: 'number', accept: last.v, reveal: `${last.how}.` },
    render: draw(true, true, true),
  });
  return steps;
}

function matmulSteps(A, B, res) {
  const data = sizesData(A, B);
  if (res.scalar) {
    const draw = (bad) => (svg, api) => {
      const y = 40;
      [A, B].forEach((shape, i) => cellBox(api, 'AB'[i], api.narrow ? 20 + i * 170 : 200 + i * 180, y, 130, 52, show(shape), { rx: 8, cls: bad && !shape.length ? 'np-bad' : '' }));
      api.text('at', api.narrow ? 170 : 355, y + 32, '@', { mono: true, muted: true, anchor: 'middle' });
    };
    return [
      { caption: `Two shapes: ${show(A)} and ${show(B)}.`, render: draw(false) },
      { caption: '@ does not accept a single number. Use *. NumPy stops here.', why: res.numpy, render: draw(true) },
    ];
  }
  const { oneA, oneB, inner, match, front } = res;
  const ends = { a: res.oneA ? 2 : A.length, b: oneB ? 2 : B.length };
  /** stage 0: as written. 1: inner sizes joined. 2: struck through, or marked bad. 3: axes in front. 4: result. */
  const draw = (stage) => (svg, api) => {
    const count = ends.a + ends.b;
    const pitch = Math.min(api.narrow ? 58 : 72, Math.floor((api.W - (api.narrow ? 34 : 50)) / count));
    const w = pitch - (count > 8 && api.narrow ? 3 : 8);
    const opW = api.narrow ? 30 : 44;
    const x0 = (api.W - count * pitch - opW) / 2;
    const y = 70;
    const boxes = (name, shape, start, extraFront, extraBack) => {
      const all = [...(extraFront ? [null] : []), ...shape, ...(extraBack ? [null] : [])];
      const core = all.length - 2;
      all.forEach((v, i) => {
        if (v == null && !stage) return;
        const isInner = i === (name === 'A' ? all.length - 1 : core);
        const inFront = i < core;
        // Positions are counted from the right, as broadcasting does.
        const col = inFront ? front.cols[front.cols.length - core + i] : null;
        const badFront = stage === 3 && inFront && !front.shape && front.cols.length - core + i === front.badAt;
        const to = stage >= 3 && col?.fits && front.shape && col.out !== v ? col.out : null;
        cellBox(api, `m${name}${i}`, start + i * pitch, y, w, 52, v == null ? '1' : to ? `${v} → ${to}` : String(v), {
          rx: 8, on: (isInner && stage >= 1 && (match || stage === 1)) || (stage === 3 && inFront && !badFront),
          cls: [v == null && 'np-dash', ((isInner && stage === 2 && !match) || badFront) && 'np-bad'].filter(Boolean).join(' '),
          k: v == null ? null : `${name} axis ${extraFront ? i - 1 : i}`,
        });
      });
      return { inner: start + (name === 'A' ? all.length - 1 : core) * pitch + w / 2 };
    };
    const a = boxes('A', A, x0, oneA, false);
    const xb = x0 + ends.a * pitch + opW;
    const b = boxes('B', B, xb, false, oneB);
    api.text('at', xb - opW / 2 - (pitch - w) / 2, y + 32, '@', { mono: true, muted: true, anchor: 'middle' });
    if (stage >= 1) {
      const bad = stage === 2 && !match ? 'np-bad' : 'on';
      api.h('path', { 'data-id': 'arc', class: `fa ${bad}`, d: `M ${a.inner} ${y - 5} C ${a.inner} ${y - 46} ${b.inner} ${y - 46} ${b.inner} ${y - 5}` });
    }
    if (stage >= 2 && match) [a, b].forEach((t, i) => api.h('path', { 'data-id': `strike${i}`, class: 'fa on', d: `M ${t.inner - 13} ${y + 44} L ${t.inner + 13} ${y + 8}` }));
    if (stage < 4) return;
    api.text('nameR', api.W / 2, y + 88, 'Result', { muted: true, anchor: 'middle' });
    const out = res.shape;
    if (!out.length) { api.text('single', api.W / 2, y + 122, 'a single number', { anchor: 'middle' }); return; }
    const left = (api.W - out.length * pitch) / 2;
    out.forEach((v, i) => cellBox(api, `mR${i}`, left + i * pitch, y + 102, w, 52, String(v), { rx: 8 }));
  };

  const acts = [oneA && `A has one axis, so it acts as (1, ${A[0]}).`, oneB && `B has one axis, so it acts as (${B[0]}, 1).`].filter(Boolean).join(' ');
  const [nameA, nameB] = [oneA ? 'the only size of A' : 'the last of A', oneB ? 'the only size of B' : B.length === 2 ? 'the first of B' : 'the second-to-last of B'];
  const steps = [
    { caption: `Two shapes: ${show(A)} and ${show(B)}.`, why: 'The operation is @, so rows of A meet columns of B.', data, render: draw(0) },
    { caption: `Look at the inner sizes: ${nameA} and ${nameB}.`, why: acts || 'They have to be equal, because the numbers are paired up one by one.', data, render: draw(1) },
    match
      ? { caption: `${inner[0]} and ${inner[1]} match, so they vanish.`, why: 'Those numbers are multiplied in pairs and added into one.', data, render: draw(2) }
      : { caption: `Inner sizes ${inner[0]} and ${inner[1]} do not match. NumPy stops here.`, why: res.numpy, data, render: draw(2) },
  ];
  if (!match) return steps;
  if (front.cols.length) {
    const pair = `The axes in front, ${show(res.frontA)} and ${show(res.frontB)},`;
    steps.push(front.shape
      ? { caption: `${pair} broadcast to ${show(front.shape)}.`, why: 'Every axis before the last two follows the broadcasting rule.', data, render: draw(3) }
      : { caption: `${pair} do not broadcast. NumPy stops here.`, why: 'Every axis before the last two follows the broadcasting rule.', data, render: draw(3) });
    if (!front.shape) return steps;
  }
  const single = !res.shape.length;
  const dropped = oneA || oneB ? ' The 1 that was added is dropped.' : '';
  steps.push({
    caption: single ? 'Result: a single number.' : `Result: ${show(res.shape)}.`,
    why: single ? 'Both sizes vanished, so no axis is left.' : `The outer sizes stay.${dropped}`,
    data, render: draw(4),
    ask: { q: 'What shape is left?', kind: 'text', accept: spellings(res.shape), reveal: single ? 'Nothing is left: a single number, with shape ().' : `Cross out the inner sizes: ${show(res.shape)}.` },
  });
  return steps;
}

function matmulNumbers(A, B, res, grids) {
  const all = grids.r.flat();
  /** upto: how many result cells are filled. focus: the one being computed. */
  const draw = (upto, focus) => (svg, api) => {
    const { w, bh, spots } = tableSpots(grids, api.narrow);
    drawTable(api, 'pa', located(grids.a, (c) => ({ on: focus && c.i === focus.i, dim: focus && c.i !== focus.i })), spots[0], w, bh, tableName(api, 'A', A));
    drawTable(api, 'pb', located(grids.b, (c) => ({ on: focus && c.j === focus.j, dim: focus && c.j !== focus.j })), spots[1], w, bh, tableName(api, 'B', B));
    signs(api, spots, '@', upto ? 2 : 1);
    if (upto) {
      const shown = new Set(all.slice(0, upto));
      const table = located(grids.r).map((row, i) => row.filter((c, j) => shown.has(grids.r[i][j])).map((c) => ({ ...c, on: focus && c.i === focus.i && c.j === focus.j, k: c.key })));
      drawTable(api, 'pr', table, spots[2], w, bh, api.narrow ? '=' : 'Result');
    }
  };
  const last = (key) => grids[key].flat().at(-1).v;
  const steps = [{ caption: 'The same with numbers.', why: `A holds 0 to ${last('a')} and B holds 0 to ${last('b')}, in reading order.`, render: draw(0) }];
  const dataFor = (cells) => Object.fromEntries(cells.map((c) => [c.key, c.how]));
  const against = (c) => `${res.oneA ? 'A' : `row ${c.i} of A`} against ${res.oneB ? 'B' : `column ${c.j} of B`}`;
  all.slice(0, 2).forEach((c, i) => {
    const text = against(c);
    steps.push({
      caption: c.name ? `Cell ${c.name}: ${i ? '' : `${text}: `}${c.how}.` : `${text}: ${c.how}.`,
      why: i ? `Now ${text}.` : 'Multiply the numbers in matching positions, then add.',
      data: dataFor(all.slice(0, i + 1)), render: draw(i + 1, c),
    });
  });
  if (all.length > 2) {
    steps.push({ caption: `All ${countWord(all.length)} cells.`, why: 'Select a cell of the result to see its numbers.', data: dataFor(all), render: draw(all.length) });
  }
  return steps;
}

/* ---------- flow: np-axis ---------- */

const AXIS_CODE = `x.sum(axis=0)
x.sum(axis=1)
t = x.sum(axis=1, keepdims=True)
x / t`;

/** Decimal sums without binary noise: 0.1 + 0.2 shows as 0.3. */
const clean = (v) => Number(v.toFixed(9));
const fmt = (v) => (Math.abs(v) >= 1e7 ? v.toExponential(1) : String(Number(v.toFixed(2))));
const exact = (v) => String(clean(v));
const plus = (list) => list.map((v, i) => (i && v < 0 ? `(${exact(v)})` : exact(v))).join(' + ');
const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

export function parseTable(text) {
  const rows = String(text ?? '').replace(/\u2212/g, '-').split(';').map((r) => r.trim());
  while (rows.length > 1 && !rows.at(-1)) rows.pop(); // a ; at the very end
  const table = rows.map((r) => r.split(/[\s,]+/).filter(Boolean));
  if (table.flat().some((t) => !/^[-+]?(\d+\.?\d*|\.\d+)$/.test(t)) || !table.flat().length) throw new Error('Write rows of numbers, for example 1 2 3; 4 5 6.');
  if (table.some((r) => r.length !== table[0].length)) throw new Error('Every row needs the same number of numbers. Separate rows with ;');
  if (table.length > MAX_GRID || table[0].length > MAX_GRID) throw new Error(`Use at most ${MAX_GRID} rows and ${MAX_GRID} columns.`);
  return table.map((r) => r.map(Number));
}

function axisFlow(input) {
  const x = parseTable(input ?? '1 2 3; 4 5 6; 7 8 9; 10 11 12');
  const [R, C] = [x.length, x[0].length];
  const column = (j) => x.map((row) => row[j]);
  const add = (list) => clean(list.reduce((p, q) => p + q, 0));
  const down = x[0].map((_, j) => add(column(j)));
  const across = x.map(add);
  const share = x.map((row, i) => row.map((v) => (across[i] ? v / across[i] : null)));

  const lay = (api) => {
    const pitch = api.narrow ? Math.min(58, Math.floor(358 / Math.max(C + 1.3, R))) : Math.min(64, Math.floor(668 / Math.max(2 * C, C + R)));
    const [w, bh, vp] = [pitch - 4, api.narrow ? 34 : 38, api.narrow ? 38 : 42];
    const bottom = 28 + R * vp;
    const side = C * pitch + (api.narrow ? 14 : 44);
    return {
      w, bh, side, bottom,
      cell: (i, j) => [1 + j * pitch, 28 + i * vp],
      downTotal: (j) => [1 + j * pitch, bottom + 16],
      flat: (i) => (api.narrow ? [1 + i * pitch, bottom + 34] : [side + i * pitch, 28 + ((R - 1) * vp) / 2]),
      upright: (i) => [side, 28 + i * vp],
      copied: (i, j) => (api.narrow ? [1 + j * pitch, bottom + 34 + i * vp] : [side + j * pitch, 28 + i * vp]),
    };
  };
  const title = (api, text) => api.text('x', 1, 16, text, { mono: true, muted: true });
  /** The numbers of x. `gone(i, j)` gives where a cell has slid to, or null when it is still in place. */
  const drawX = (api, L, gone = () => null) => x.forEach((row, i) => row.forEach((v, j) => {
    const to = gone(i, j);
    if (to) cellBox(api, `g${i},${j}`, ...L.cell(i, j), L.w, L.bh, fmt(v), { dim: true });
    const b = cellBox(api, `c${i},${j}`, ...(to || L.cell(i, j)), L.w, L.bh, fmt(v));
    if (to) b.setAttribute('opacity', 0);
  }));

  const grid = (svg, api) => { title(api, `x  (${R}, ${C})`); drawX(api, lay(api)); };
  const collapse = (n) => (svg, api) => {
    const L = lay(api);
    title(api, `x  (${R}, ${C})`);
    drawX(api, L, (i, j) => (j < n ? L.downTotal(j) : null));
    for (let j = 0; j < n; j++) cellBox(api, `s${j}`, ...L.downTotal(j), L.w, L.bh, fmt(down[j]), { on: true, k: `column ${j}` });
    const under = L.downTotal(0)[1] + L.bh;
    api.hand(...(api.narrow ? [60, under + 26] : [L.cell(0, C)[0] + 12, under - 13]), 'axis=0: down', { id: 'note' });
    if (n === C) api.text('sum-shape', 1, under + 22, `(${C},)`, { mono: true, muted: true });
  };
  const sumOf = (list) => (list.length > 1 ? `${plus(list)} = ${exact(add(list))}` : exact(list[0]));
  const downData = (n) => Object.fromEntries(down.slice(0, n).map((_, j) => [`column ${j}`, sumOf(column(j))]));
  const acrossData = Object.fromEntries(x.map((row, i) => [`row ${i}`, sumOf(row)]));

  const steps = [
    { caption: `A table of shape (${R}, ${C}): ${plural(R, 'row')}, ${plural(C, 'column')}.`, why: 'Rows are axis 0. Columns are axis 1.', render: grid },
    { caption: `sum(axis=0) goes down the rows. Column 0 becomes one number: ${sumOf(column(0))}.`, line: 1, data: downData(1), render: collapse(1) },
  ];
  if (C > 1) {
    steps.push({
      caption: `Column 1 becomes one number: ${sumOf(column(1))}.`, line: 1, data: downData(2), render: collapse(2),
      ask: { q: 'What is the total of the second column?', kind: 'number', accept: exact(down[1]), reveal: `${sumOf(column(1))}.` },
    });
  }
  steps.push({
    caption: `The ${plural(R, 'row')} ${R === 1 ? 'is' : 'are'} gone: (${R}, ${C}) became (${C},).`,
    why: `One total per column: [${down.map(exact).join(', ')}].`, line: 1, data: downData(C), render: collapse(C),
  });
  steps.push({ caption: 'Back to the full table. Now name the other axis.', why: 'axis=1 is the second size in the shape: the columns.', line: 2, render: grid });

  const choices = [...new Set([`(${R},)`, `(${C},)`, `(${R}, 1)`, `(1, ${C})`, `(${R}, ${C})`])].slice(0, 4);
  const turn = (R + C) % choices.length; // so the right one is not always first
  steps.push({
    caption: `sum(axis=1) goes across the columns: one total per row, shape (${R},).`,
    why: `A flat list of ${plural(R, 'number')}: neither a row nor a column.`, line: 2, data: acrossData,
    ask: { q: 'What shape does x.sum(axis=1) have?', choices: [...choices.slice(turn), ...choices.slice(0, turn)], accept: [`(${R},)`], reveal: `The axis you name disappears: (${R}, ${C}) becomes (${R},).` },
    render: (svg, api) => {
      const L = lay(api);
      title(api, `x  (${R}, ${C})`);
      drawX(api, L, (i) => L.flat(i));
      const [fx, fy] = L.flat(0);
      across.forEach((v, i) => cellBox(api, `t${i}`, ...L.flat(i), L.w, L.bh, fmt(v), { on: true, k: `row ${i}` }));
      api.text('t-shape', fx, fy - 12, `(${R},)`, { mono: true, muted: true });
      api.hand(fx, fy + L.bh + 30, 'axis=1: across', { id: 'note' });
    },
  });
  steps.push({
    caption: `keepdims=True keeps the axis, with size 1: shape (${R}, 1).`, why: 'The same totals, now standing as a column. Each one is beside its own row.', line: 3, data: acrossData,
    render: (svg, api) => {
      const L = lay(api);
      title(api, `x  (${R}, ${C})`);
      drawX(api, L);
      api.text('t-shape', api.narrow ? L.side + L.w : L.side, 16, `(${R}, 1)`, { mono: true, muted: true, anchor: api.narrow ? 'end' : null });
      // The copies wait behind their total, so the next step can slide them out.
      across.forEach((v, i) => { for (let j = 1; j < C; j++) cellBox(api, `t${i},${j}`, ...L.upright(i), L.w, L.bh, fmt(v)).setAttribute('opacity', 0); });
      across.forEach((v, i) => cellBox(api, `t${i}`, ...L.upright(i), L.w, L.bh, fmt(v), { on: true, k: `row ${i}` }));
    },
  });
  steps.push({
    caption: C > 1 ? `(${R}, ${C}) / (${R}, 1): the column of totals is copied across ${C} columns.` : `(${R}, 1) / (${R}, 1): the shapes are equal, so nothing is copied.`,
    why: C > 1 ? `Lined up on the right: 1 stretches to ${C}, and ${R} fits ${R}.` : 'There is only one column to divide.', line: 4, data: acrossData,
    render: (svg, api) => {
      const L = lay(api);
      title(api, `x  (${R}, ${C})`);
      drawX(api, L);
      const [tx, ty] = L.copied(0, 0);
      api.text('t-shape', tx, ty - 12, api.narrow ? '÷ t' : 't', { mono: true, muted: true });
      if (!api.narrow) api.text('div', L.side - 24, L.flat(0)[1] + 24, '/', { mono: true, muted: true, anchor: 'middle' });
      across.forEach((v, i) => {
        for (let j = C - 1; j > 0; j--) cellBox(api, `t${i},${j}`, ...L.copied(i, j), L.w, L.bh, fmt(v), { dim: true });
        cellBox(api, `t${i}`, ...L.copied(i, 0), L.w, L.bh, fmt(v), { on: true, k: `row ${i}` });
      });
    },
  });
  const zero = across.some((v) => !v);
  steps.push({
    caption: `Every cell is divided by its own row's total. ${zero ? 'A row that adds up to 0 cannot be divided.' : 'Each row now adds up to 1.'}`,
    why: 'Select a cell to see its division.', line: 4,
    data: Object.fromEntries(x.flatMap((row, i) => row.map((v, j) => [`row ${i}, column ${j}`,
      across[i] ? `${exact(v)} / ${exact(across[i])} = ${share[i][j].toFixed(4)}` : `${exact(v)} / 0: NumPy prints a warning and gives ${v ? `${v < 0 ? '-' : ''}inf` : 'nan'}.`]))),
    render: (svg, api) => {
      const L = lay(api);
      title(api, `x / t  (${R}, ${C})`);
      x.forEach((row, i) => {
        row.forEach((_, j) => cellBox(api, `c${i},${j}`, ...L.cell(i, j), L.w, L.bh, share[i][j] == null ? '÷ 0' : share[i][j].toFixed(2), { k: `row ${i}, column ${j}`, cls: share[i][j] == null ? 'np-bad' : '' }));
        if (across[i]) api.text(`one${i}`, L.cell(i, C)[0] + 8, L.cell(i, C)[1] + L.bh / 2 + 5, api.narrow ? '= 1' : 'adds up to 1', { muted: true });
      });
    },
  });
  return { code: AXIS_CODE, steps };
}

window.LA.flows.register('np-broadcast', broadcastFlow);
window.LA.flows.register('np-axis', axisFlow);
