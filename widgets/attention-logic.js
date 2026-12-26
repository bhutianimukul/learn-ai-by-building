// Shared by the attention widgets of module 3: the arithmetic of code/_lib/attention.py, and a few drawing helpers.
// If the Python file changes, change this copy too. It defines no element and registers no flow.

/* ---------- the toy sentence (invented by hand, copied from code/_lib/attention.py) ---------- */

export const NAMES = ['names a thing', 'is alive', 'describes'];
export const WORDS = ['the', 'tired', 'cat', 'slept'];
export const X = [[0, 0, 0], [0, 0, 2], [2, 1, 0], [0, 1, 0]];
export const WQ = [[-1, 1, 1], [1, 0, 0]];
export const WK = [[1, 1, 0], [0, 0, 1]];
export const WV = [[2, 0, 0], [0, 0, 2]];

/* ---------- the arithmetic ---------- */

export const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
export const transpose = (M) => M[0].map((_, j) => M.map((row) => row[j]));
export const matmul = (A, B) => { const columns = transpose(B); return A.map((row) => columns.map((c) => dot(row, c))); };
export function softmax(scores) {
  const top = Math.max(...scores);
  const powers = scores.map((s) => Math.exp(s - top));
  const total = powers.reduce((a, b) => a + b, 0);
  return powers.map((p) => p / total);
}
/** Row t keeps the scores of the words 0..t. Every later word gets -Infinity. */
export const hideFuture = (scores) => scores.map((row, t) => row.map((s, j) => (j <= t ? s : -Infinity)));
export function head(x, wq, wk, wv, { mask = true } = {}) {
  const [Q, K, V] = [wq, wk, wv].map((W) => matmul(x, transpose(W)));
  const scores = matmul(Q, transpose(K));
  const shares = (mask ? hideFuture(scores) : scores).map(softmax);
  return { Q, K, V, scores, shares, out: matmul(shares, V) };
}

/* ---------- text ---------- */

export const num = (x, digits = 2) => {
  if (x === -Infinity) return '−∞';
  const f = 10 ** digits;
  return String(Math.round(x * f) / f + 0).replace('-', '−');
};
export const list = (v, digits = 2) => `[${v.map((x) => num(x, digits)).join(', ')}]`;
export const inner = (x) => (x < 0 ? `(${num(x)})` : num(x));

/* ---------- elements ---------- */

export const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
export const svg = (tag, attrs = {}, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};

/** The sentence, with one curve from the asking word to each word it can see. The thicker the curve, the larger the share. */
export function drawLooks(paper, words, t, shares) {
  const [W, y] = [360, 112];
  const x = (j) => (W * (j + 0.5)) / words.length;
  const parts = [];
  words.forEach((word, j) => {
    const hidden = shares[j] === 0 && j > t;
    if (!hidden && j !== t) {
      const lift = 34 + 24 * Math.abs(t - j);
      parts.push(svg('path', { d: `M ${x(t)} ${y - 22} Q ${(x(t) + x(j)) / 2} ${y - 22 - lift} ${x(j)} ${y - 22}`, class: 'al-look', 'stroke-width': (1 + 11 * shares[j]).toFixed(1) }));
    }
    if (j === t) parts.push(svg('path', { d: `M ${x(t) - 24} ${y + 10} L ${x(t) + 24} ${y + 10}`, class: 'al-self' }));
    parts.push(svg('text', { x: x(j), y, 'text-anchor': 'middle', class: `al-word${hidden ? ' al-off' : ''}` }, word));
    parts.push(svg('text', { x: x(j), y: y + 32, 'text-anchor': 'middle', class: 'al-share' }, hidden ? 'not yet' : `${num(100 * shares[j], 1)}%`));
  });
  paper.setAttribute('viewBox', `0 0 ${W} 156`);
  paper.setAttribute('aria-label', `${words[t]} looks at: ${words.map((w, j) => (j > t && shares[j] === 0 ? `${w} not yet` : `${w} ${num(100 * shares[j], 1)}%`)).join(', ')}.`);
  paper.replaceChildren(...parts);
}

const CSS = `
.al-board { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; padding: var(--box); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
.al-board p { margin: 0 0 .5rem; }
.al-board .al-paper { display: block; width: 100%; max-width: 30rem; margin: 0 auto 1rem; }
.al-board .al-label { color: var(--muted); font-size: .875rem; }
.al-board .al-buttons { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: 1rem; }
.al-board .btn { min-height: 2.75rem; }
.al-board .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
.al-board input[type=range] { width: 100%; min-height: 2.25rem; margin: 0; }
.al-board output { font: 600 1rem/1.4 var(--mono); }
.al-board .al-facts { padding: 0; margin: 0; list-style: none; line-height: 1.7; font-variant-numeric: tabular-nums; }
.al-board .al-facts li { margin: 0; }
.al-look { fill: none; stroke: var(--accent); stroke-linecap: round; opacity: .8; }
.al-self { stroke: var(--text); stroke-width: 2; }
.al-word { fill: var(--text); font: 600 18px var(--sans); } .al-word.al-off { fill: var(--muted); }
.al-share { fill: var(--muted); font: 14px var(--mono); }`;
export const addStyle = () => { if (!document.getElementById('al-css')) document.head.append(h('style', { id: 'al-css' }, CSS)); };

/* ---------- flows ---------- */

/**
 * A table for a flow: one row per word. cols: [{id, head, w}], widths for the 360 layout. rows: [{word, dim, <col id>: text}].
 * `on` is the id of the column that is new in this step. Returns the y below the table.
 */
export function flowTable(api, { cols, rows, on, y = 44 }) {
  const scale = api.narrow ? 1 : 1.75;
  let x = api.narrow ? 6 : 40;
  for (const c of cols) {
    const w = c.w * scale;
    api.text(`h-${c.id}`, x + w / 2 - 2, y - 12, c.head, { anchor: 'middle', muted: true, size: 14 });
    rows.forEach((r, i) => {
      if (r[c.id] == null) return;
      api.box(`${c.id}-${i}`, x, y + i * 42, w - 5, 36, r[c.id], { mono: c.id !== 'word', k: null, on: on === c.id && !r.dim, dim: r.dim, size: 14 });
    });
    x += w;
  }
  return y + rows.length * 42;
}
