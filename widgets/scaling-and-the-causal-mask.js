// "Scaling by √d and the causal mask" lesson: the <scale-board> and the flow "scale-then-hide".
// Random queries and keys, as before training. Softmax and the mask are in attention-logic.js. No model runs.
import { WORDS, addStyle, dot, drawLooks, flowTable, h, hideFuture, num, softmax, svg } from './attention-logic.js';

const SIZES = [4, 16, 64, 256, 1024];
const START = { t: 3, d: 64, seed: 1, divide: true, mask: true };

/** A small seeded generator, so that the board and its flow draw the same numbers. */
function gaussian(seed) {
  let a = seed * 7919;
  const uniform = () => {
    a = (a + 0x6d2b79f5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
  return () => Math.sqrt(-2 * Math.log(1 - uniform())) * Math.cos(2 * Math.PI * uniform());
}
const vectors = (n, d, next) => Array.from({ length: n }, () => Array.from({ length: d }, next));

/** The table of raw scores: four random queries on four random keys. */
export function rawScores({ d, seed }) {
  const next = gaussian(seed * 100 + SIZES.indexOf(d));
  const [Q, K] = [vectors(4, d, next), vectors(4, d, next)];
  return Q.map((q) => K.map((k) => dot(q, k)));
}
export function sharesOf(scores, { d, divide, mask }) {
  const sized = divide ? scores.map((row) => row.map((s) => s / Math.sqrt(d))) : scores;
  return (mask ? hideFuture(sized) : sized).map(softmax);
}

const averages = new Map();
/** The largest of four shares, averaged over 200 random rows. */
function averageLargest(d, divide) {
  const name = `${d} ${divide}`;
  if (!averages.has(name)) {
    const next = gaussian(12345);
    let total = 0;
    for (let i = 0; i < 200; i += 1) {
      const [q, ...keys] = vectors(5, d, next);
      total += Math.max(...softmax(keys.map((k) => dot(q, k) / (divide ? Math.sqrt(d) : 1))));
    }
    averages.set(name, total / 200);
  }
  return averages.get(name);
}

class ScaleBoard extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = { ...START };
    this.classList.add('al-board');
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const button = (label, pressed, act) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { act(); this.changed(); } }, label);
      if (pressed) this.syncs.push(() => b.setAttribute('aria-pressed', String(pressed())));
      return b;
    };
    const group = (label, ...buttons) => [h('p', { class: 'al-label' }, label), h('div', { class: 'al-buttons', role: 'group', 'aria-label': label }, ...buttons)];
    this.paper = svg('svg', { role: 'img', class: 'al-paper' });
    this.rows = h('tbody', {});
    this.facts = h('ul', { class: 'al-facts', role: 'status' });
    this.append(
      ...group('Numbers in each query and key', ...SIZES.map((d) => button(d.toLocaleString('en-US'), () => this.setup.d === d, () => { this.setup.d = d; }))),
      ...group('The two pieces',
        button('Divide by √d', () => this.setup.divide, () => { this.setup.divide = !this.setup.divide; }),
        button('Hide the future', () => this.setup.mask, () => { this.setup.mask = !this.setup.mask; }),
        button('New random numbers', null, () => { this.setup.seed += 1; })),
      ...group('Who asks?', ...WORDS.map((word, t) => button(word, () => this.setup.t === t, () => { this.setup.t = t; }))),
      this.paper,
      this.facts,
      h('table', { class: 'sb-table' }, h('caption', {}, 'All shares. Row: who asks.'),
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, ''), ...WORDS.map((w) => h('th', { scope: 'col' }, w)))), this.rows),
    );
    this.draw();
  }

  get value() { return this.setup ? JSON.stringify(this.setup) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((f) => f());
    const { t, d, divide, mask } = this.setup;
    const shares = sharesOf(rawScores(this.setup), this.setup);
    drawLooks(this.paper, WORDS, t, shares[t]);
    this.facts.replaceChildren(
      h('li', {}, `Typical size of a score: ${divide ? `√${d} / √${d} = 1` : `√${d} = ${num(Math.sqrt(d))}`}`),
      h('li', {}, `Largest of 4 shares, average of 200 random rows: ${num(averageLargest(d, divide))}`),
    );
    this.rows.replaceChildren(...WORDS.map((word, i) => h('tr', {}, h('th', { scope: 'row' }, word),
      ...shares[i].map((s, j) => h('td', { style: `--share:${Math.round(55 * s)}%` }, mask && j > i ? '–' : num(s, 2))))));
  }
}

/* ---------- flow: scale-then-hide ---------- */

function scaleThenHide(input) {
  const setup = input ? JSON.parse(input) : START;
  const { t, d, divide, mask } = setup;
  const raw = rawScores(setup)[t];
  const root = Math.sqrt(d);
  const sized = raw.map((s) => (divide ? s / root : s));
  const seen = sized.map((s, j) => (mask && j > t ? -Infinity : s));
  const share = softmax(seen);
  const other = softmax(raw.map((s, j) => (mask && j > t ? -Infinity : s / (divide ? 1 : root))));
  const top = share.indexOf(Math.max(...share));
  const cols = [
    { id: 'word', head: 'word', w: 66 }, { id: 'raw', head: 'score', w: 68 }, { id: 'sized', head: divide ? '÷ √d' : 'as it is', w: 68 },
    { id: 'seen', head: mask ? 'hide' : 'all seen', w: 68 }, { id: 'share', head: 'share', w: 68 },
  ];
  const draw = (upTo, foot) => (layer, api) => {
    const x = api.narrow ? 8 : 42;
    const w = api.narrow ? 340 : 580;
    api.text('who', x, 22, `${WORDS[t]} asks. d = ${d}${upTo > 2 ? `, √d = ${root}` : ''}`, { size: 15 });
    const rows = WORDS.map((word, j) => ({
      word, raw: num(raw[j], 1), sized: num(sized[j], 1), seen: num(seen[j], 1), share: num(share[j], 3), dim: upTo > 3 && seen[j] === -Infinity,
    }));
    const y = flowTable(api, { cols: cols.slice(0, upTo), rows, on: cols[upTo - 1].id, y: 68 });
    if (foot) api.box('foot', x, y + 8, w, 58, foot, { on: true, mono: true, size: 13, k: null });
  };
  const line = (label, row) => `${label} ${row.map((s) => num(s, 2)).join('  ')}`;
  const [here, there] = divide ? ['÷ √d:   ', 'without:'] : ['as it is:', '÷ √d:    '];
  return {
    height: 310,
    steps: [
      { caption: `“${WORDS[t]}” scores every word.`, why: `Each score adds ${d} products of random numbers. No word deserves to win.`, render: draw(2), data: { scores: raw.map((s) => num(s, 2)) } },
      divide
        ? { caption: `Divide each score by ${root}.`, why: 'The order stays. The differences get smaller.', render: draw(3), data: { divided: sized.map((s) => num(s, 2)) },
          ask: { q: `Each key has ${d} numbers. By what is each score divided?`, kind: 'number', accept: root, tolerance: 0.001, reveal: `√${d} = ${root}.` } }
        : { caption: 'The division is switched off.', why: 'The scores go on as large as they are.', render: draw(3), data: { scores: sized.map((s) => num(s, 2)) } },
      mask
        ? { caption: t < 3 ? 'Later words get −∞.' : 'It is the last word, so nothing is hidden.', why: 'This happens before softmax.', render: draw(4), data: { scores: seen.map((s) => num(s, 2)) } }
        : { caption: 'The mask is switched off.', why: t < 3 ? `“${WORDS[t]}” can now read the words that come after it.` : 'For the last word it makes no difference.', render: draw(4), data: { scores: seen.map((s) => num(s, 2)) } },
      { caption: `Softmax: the largest share is ${num(share[top], 2)}.`, why: `Its slope is share × (1 − share) = ${(share[top] * (1 - share[top])).toPrecision(2)}. Near 0 means: training can hardly move it.`, render: draw(5), data: { shares: share.map((s) => num(s, 4)) } },
      { caption: `The same scores ${divide ? 'without' : 'with'} the division.`, why: 'Only one line of code is different.', render: draw(5, `${line(here, share)}\n${line(there, other)}`), data: { [divide ? 'without' : 'divided']: other.map((s) => num(s, 4)) } },
    ],
  };
}

addStyle();
if (!document.getElementById('scale-board-css')) {
  document.head.append(h('style', { id: 'scale-board-css' }, `
.part > scale-board { max-width: var(--wide); clear: right; }
scale-board .sb-table { width: 100%; margin: 1rem 0 0; border-collapse: collapse; font: .875rem/1.5 var(--mono); table-layout: fixed; }
scale-board .sb-table caption { text-align: left; color: var(--muted); font: .875rem/1.5 var(--sans); }
scale-board .sb-table th, scale-board .sb-table td { padding: .4rem .25rem; border: 1px solid var(--line); text-align: center; font-weight: 400; }
scale-board .sb-table th { color: var(--muted); }
scale-board .sb-table td { background: color-mix(in srgb, var(--accent) var(--share), transparent); }`));
}
if (!customElements.get('scale-board')) customElements.define('scale-board', ScaleBoard);
window.LA.flows.register('scale-then-hide', scaleThenHide);
