// "The AI engineer interview" lesson: the <mock-desk> with two whiteboard rounds, and the flow "attention-row".
// The vectors and the eight versions are copied from code/_lib/mock_loop.py. If that file changes, change this copy too.
// Everything is arithmetic on the reader's numbers. No model runs.

export const WORDS = ['the', 'cat', 'sat'];
const Q = [[2, 0, 0, 0], [0, 2, 2, 0], [0, 2, 0, 2]];
const K = [[1, 0, 1, 0], [0, 2, 0, 0], [1, 1, 0, 1]];
const V = [[10, 0], [0, 10], [10, 10]];
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);

function softmax(scores) {
  const top = Math.max(...scores);
  const exps = scores.map((s) => Math.exp(s - top));
  const total = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / total);
}
const sorted = (probs) => probs.map((_, i) => i).sort((a, b) => probs[b] - probs[a]);
const scaled = (probs, keep, running) => probs.map((q, i) => (keep.includes(i) ? q / running : 0));

function walk(probs, p, order, before) {
  const keep = [];
  let running = 0;
  for (const i of order) {
    if (before && running + probs[i] > p) break;
    keep.push(i);
    running += probs[i];
    if (!before && running >= p) break;
  }
  return scaled(probs, keep, running);
}
export const TOP_P = [
  (probs, p) => walk(probs, p, sorted(probs), true),
  (probs, p) => walk(probs, p, probs.map((_, i) => i), false),
  (probs, p) => walk(probs, p, sorted(probs), false),
  (probs, p) => walk(probs, p, sorted(probs), false).map((k, i) => (k > 0 ? probs[i] : 0)),
];

/** The rows of attention weights, with every query multiplied by `size`. */
function weights(size, { scale = true, mask = 'before' } = {}) {
  const root = scale ? Math.sqrt(K[0].length) : 1;
  return Q.map((q, t) => {
    let scores = K.map((k) => (size * dot(q, k)) / root);
    if (mask === 'before') scores = scores.map((s, i) => (i <= t ? s : -Infinity));
    const row = softmax(scores);
    return mask === 'after' ? row.map((w, i) => (i <= t ? w : 0)) : row;
  });
}
export const WEIGHTS = [
  (size) => weights(size, { mask: null }),
  (size) => weights(size),
  (size) => weights(size, { mask: 'after' }),
  (size) => weights(size, { scale: false }),
];

const ROUNDS = {
  topp: { name: 'Top-p', right: 2, verdicts: [
    'No. It stops before the token that crosses p. When the first token alone is above p, nothing is left at all.',
    'No. It takes tokens in the order of the list. Put the largest probability last to see it.',
    'Yes. It sorts, keeps the token that crosses p, and scales what is left up to 1.',
    'No. It cuts the right tokens and leaves them as they were, so they add up to less than 1.'] },
  attention: { name: 'Attention', right: 1, verdicts: [
    'No. "the" gives weight to words that come after it. While training, the model could read the answer.',
    'Yes. Divide by √4 = 2, hide the future, then softmax. "cat": scores 2 and 4 become 1 and 2, and those give 0.269 and 0.731 at size 1.',
    'No. It hides the future after softmax, so the rows of "the" and "cat" add up to less than 1.',
    'No. It looks healthy: rows add up to 1, and no future. But it did not divide by √4. Only a value worked out by hand shows it.'] },
};

/* ---------- small helpers ---------- */

function make(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...kids.filter((x) => x != null));
  return node;
}
const num = (x) => (Number.isFinite(x) ? x.toFixed(3) : '–');

const CSS = `
.part > mock-desk { max-width: var(--wide); clear: right; }
mock-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
mock-desk section { padding: var(--box); }
mock-desk section + section { border-top: 1px solid var(--line); }
mock-desk p { margin: 0; line-height: 1.6; }
mock-desk .md-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
mock-desk .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 0 0 1px var(--text); }
mock-desk .md-field { display: block; margin-top: 1rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
mock-desk input[type=text] { display: block; width: 100%; margin-top: .3rem; padding: .55rem .7rem; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); color: var(--text); font: 1rem var(--mono); }
mock-desk input[type=range] { display: block; width: 100%; min-height: 2rem; accent-color: var(--accent); }
mock-desk .md-four { display: grid; grid-template-columns: 1fr 1fr; gap: 1.25rem 2rem; }
mock-desk table { width: 100%; margin: .3rem 0 0; border-collapse: collapse; font: .875rem/1.7 var(--mono); }
mock-desk th, mock-desk td { padding: .1rem .5rem .1rem 0; border: 0; text-align: right; font-weight: 400; }
mock-desk th:first-child { text-align: left; }
mock-desk thead th, mock-desk .md-sum { color: var(--muted); }
mock-desk .md-zero { color: var(--muted); }
mock-desk .md-say { margin: 1rem 0 0; }
mock-desk .md-verdict { margin-top: .9rem; min-height: 3.2em; }
mock-desk .md-bad { color: var(--bad); }
@media (max-width: 640px) { mock-desk .md-four { grid-template-columns: 1fr; } }
.md-f-bar { fill: var(--muted); } .md-f-bar.on { fill: var(--accent); }`;
if (!document.getElementById('mock-desk-css')) document.head.append(make('style', { id: 'mock-desk-css' }, CSS));

/** "5 3 1.5 0.5" as probabilities. Any positive numbers will do: they are scaled to add up to 1. */
export function readProbs(words) {
  const parts = words.split(/[\s,;]+/).filter(Boolean).map(Number);
  if (parts.length < 2 || parts.length > 6 || parts.some((x) => !Number.isFinite(x) || x <= 0)) throw new Error('Write 2 to 6 numbers above 0, for example 50 30 15 5.');
  const total = parts.reduce((a, b) => a + b, 0);
  return parts.map((x) => x / total);
}

class MockDesk extends HTMLElement {
  connectedCallback() { if (!this.now) this.build(); }

  get value() { return this.now ? JSON.stringify({ size: this.now.size }) : undefined; }

  build() {
    this.now = { round: 'topp', probs: '50 30 20', p: 0.8, size: 1, claim: null };
    this.tabs = Object.entries(ROUNDS).map(([key, r]) => {
      const b = make('button', { type: 'button', class: 'btn', onclick: () => { this.now.round = key; this.now.claim = null; this.changed(); } }, r.name);
      b.sync = () => b.setAttribute('aria-pressed', String(this.now.round === key));
      return b;
    });
    this.numbers = make('input', { type: 'text', value: this.now.probs, inputmode: 'text', autocomplete: 'off', oninput: () => { this.now.probs = this.numbers.value; this.changed(); } });
    this.pName = make('span');
    this.pDial = make('input', { type: 'range', min: 0.05, max: 1, step: 0.05, value: this.now.p, 'aria-label': 'p', oninput: () => { this.now.p = Number(this.pDial.value); this.changed(); } });
    this.sizeName = make('span');
    this.sizeDial = make('input', { type: 'range', min: 0, max: 4, step: 0.5, value: 1, 'aria-label': 'Size of the queries', oninput: () => { this.now.size = Number(this.sizeDial.value); this.changed(); } });
    this.forTopp = make('div', {}, make('label', { class: 'md-field' }, 'Your test: the scores of the tokens, as percentages or any positive numbers', this.numbers), make('div', { class: 'md-field' }, this.pName, this.pDial));
    this.forAttention = make('div', {}, make('p', { class: 'md-say' }, 'Three tokens: the, cat, sat. A row says how much one token takes from each of the three.'), make('div', { class: 'md-field' }, this.sizeName, this.sizeDial));
    this.four = make('div', { class: 'md-four' });
    this.groups = make('p', { class: 'md-say', role: 'status' });
    this.claims = [0, 1, 2, 3].map((i) => {
      const b = make('button', { type: 'button', class: 'btn', onclick: () => { this.now.claim = i; this.changed(); } }, `version ${i + 1}`);
      b.sync = () => b.setAttribute('aria-pressed', String(this.now.claim === i));
      return b;
    });
    this.verdict = make('p', { class: 'md-verdict', role: 'status' });
    this.append(
      make('section', { 'aria-label': 'The round' }, make('div', { class: 'md-buttons', role: 'group', 'aria-label': 'Round' }, ...this.tabs), this.forTopp, this.forAttention),
      make('section', { 'aria-label': 'Four versions' }, this.four, this.groups),
      make('section', { 'aria-label': 'Your verdict' }, make('p', { class: 'md-field', style: 'margin:0 0 .5rem' }, 'Which version is right for every input?'),
        make('div', { class: 'md-buttons', role: 'group', 'aria-label': 'Which version is right?' }, ...this.claims), this.verdict));
    this.draw();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { round, p, size, claim } = this.now;
    const topp = round === 'topp';
    [...this.tabs, ...this.claims].forEach((b) => b.sync());
    this.forTopp.style.display = topp ? '' : 'none';
    this.forAttention.style.display = topp ? 'none' : '';
    this.pName.textContent = `p = ${p.toFixed(2)}`;
    this.sizeName.textContent = `All queries × ${size}: larger numbers give larger scores`;
    let results;
    let probs;
    try {
      if (topp) { probs = readProbs(this.now.probs); results = TOP_P.map((f) => [f(probs, p)]); } else results = WEIGHTS.map((f) => f(size));
    } catch (e) {
      this.four.replaceChildren();
      this.groups.className = 'md-say md-bad';
      this.groups.textContent = e.message;
      this.verdict.textContent = '';
      return;
    }
    this.groups.className = 'md-say';
    const heads = topp ? probs.map((_, i) => String.fromCharCode(97 + i)) : WORDS;
    const row = (label, values, quiet) => {
      const sum = values.reduce((a, b) => a + b, 0);
      return make('tr', {}, make('th', { scope: 'row' }, label), ...values.map((x) => make('td', { class: x === 0 ? 'md-zero' : null }, x === 0 ? '0' : num(x))), make('td', { class: 'md-sum' }, quiet ? '' : num(sum)));
    };
    this.four.replaceChildren(...results.map((rows, i) => make('div', {}, make('strong', {}, `Version ${i + 1}`),
      make('table', {}, make('thead', {}, make('tr', {}, make('th', { scope: 'col' }, topp ? 'token' : 'row'), ...heads.map((h) => make('th', { scope: 'col' }, h)), make('th', { scope: 'col' }, 'sum'))),
        make('tbody', {}, ...(topp ? [row('before', probs), row('after', rows[0])] : rows.map((r, t) => row(WORDS[t], r))))))));
    const same = new Map();
    results.forEach((rows, i) => {
      const key = rows.flat().map((x) => x.toFixed(9)).join();
      same.set(key, [...(same.get(key) ?? []), i + 1]);
    });
    const sets = [...same.values()];
    this.groups.textContent = sets.length === 1 ? 'All four give the same result here. This test finds nothing.'
      : `This test separates them into ${sets.length} groups: ${sets.map((s) => s.join(' = ')).join('  |  ')}.`;
    this.verdict.textContent = claim === null ? '' : ROUNDS[round].verdicts[claim];
  }
}

/* ---------- flow: attention-row ---------- */

function attentionRow(input) {
  const { size } = input ? JSON.parse(input) : { size: 1 };
  const t = 1;                                          // the row of "cat": one word before it, itself, one after it
  const raw = K.map((k) => size * dot(Q[t], k));
  const half = raw.map((s) => s / 2);
  const w = WEIGHTS[1](size)[t];
  const out = V[0].map((_, j) => w.reduce((sum, x, i) => sum + x * V[i][j], 0));
  const tidy = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(2));
  const cells = (words, label, on) => (layer, api) => {
    const [x0, step, wide] = api.narrow ? [14, 114, 104] : [120, 180, 160];
    if (!api.narrow) api.text('row', 24, 90, '"cat"', { size: 18 });
    WORDS.forEach((word, i) => {
      api.text(`w-${i}`, x0 + i * step + wide / 2, 40, word, { anchor: 'middle', muted: true });
      api.box(`c-${i}`, x0 + i * step, 58, wide, 56, words[i], { mono: true, on: on?.includes(i), dim: words[i] === '−∞' || words[i] === '0', size: api.narrow ? 13 : 16, k: null });
    });
    api.text('label', x0, 150, label, { muted: true, size: api.narrow ? 13 : 15 });
  };
  const mixed = (layer, api) => {
    cells(w.map((x) => (x === 0 ? '0' : x.toFixed(3))), 'weight × what each token hands over', null)(layer, api);
    const [x0, step, wide] = api.narrow ? [14, 114, 104] : [120, 180, 160];
    V.forEach((v, i) => api.text(`v-${i}`, x0 + i * step + wide / 2, 180, `[${v.join(', ')}]`, { anchor: 'middle', mono: true, size: 13, dim: w[i] === 0 }));
    api.box('out', x0 + step, 206, wide, 44, `[${out.map((x) => x.toFixed(2)).join(', ')}]`, { on: true, mono: true, size: api.narrow ? 11 : 15, k: null });
  };
  return {
    height: 260,
    steps: [
      { caption: 'Score every token for "cat": multiply number by number, and add.', why: `The query of "cat" is [${Q[t].map((x) => x * size).join(', ')}]. The key of "cat" is [${K[t].join(', ')}], so its score is ${tidy(raw[1])}.`, render: cells(raw.map(tidy), 'query of "cat" · key of each token'), data: { scores: raw } },
      { caption: 'Divide by √4 = 2.', why: 'The vectors have 4 numbers. Longer vectors give larger scores, and this keeps them in range.', render: cells(half.map(tidy), 'score ÷ √length'), data: { scaled: half } },
      { caption: 'Hide the future: "sat" gets −∞.', why: 'It comes after "cat". The model must predict it, so it may not look at it.', render: cells([tidy(half[0]), tidy(half[1]), '−∞'], 'before softmax, not after'), data: { masked: [half[0], half[1], '−∞'] } },
      { caption: 'Softmax: three weights that add up to 1.', why: 'exp(−∞) is 0, and the others share the whole.', render: cells(w.map((x) => (x === 0 ? '0' : x.toFixed(3))), 'weights', [1]), data: { weights: w.map((x) => Number(x.toFixed(3))) },
        ask: { q: 'What weight does "sat" get?', kind: 'number', accept: '0', reveal: 'Exactly 0. And because the mask came first, the other two still add up to 1.' } },
      { caption: 'Mix what the tokens hand over.', why: 'This is the output for "cat". Nothing of "sat" is in it.', render: mixed, data: { output: out.map((x) => Number(x.toFixed(2))) } },
    ],
  };
}

if (!customElements.get('mock-desk')) customElements.define('mock-desk', MockDesk);
window.LA.flows.register('attention-row', attentionRow);
