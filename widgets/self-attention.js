// "Self-attention" lesson: the <head-board> and the flow "one-word-asks".
// The arithmetic is in attention-logic.js, a copy of code/_lib/attention.py. Everything is computed from the reader's
// query matrix. No model runs.
import { WK, WORDS, WQ, WV, X, addStyle, drawLooks, flowTable, h, head, list, num, svg } from './attention-logic.js';

const PRESETS = {
  'Our queries': WQ,
  'Ask with the keys': WK,
  'Ask nothing': [[0, 0, 0], [0, 0, 0]],
};
const START = { t: 3, wq: WQ };
const same = (A, B) => JSON.stringify(A) === JSON.stringify(B);

class HeadBoard extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = structuredClone(START);
    this.classList.add('al-board');
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const pick = (word, t) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.setup.t = t; this.changed(); } }, word);
      this.syncs.push(() => b.setAttribute('aria-pressed', String(this.setup.t === t)));
      return b;
    };
    const preset = ([label, wq]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.setup.wq = structuredClone(wq); this.changed(); } }, label);
      this.syncs.push(() => b.setAttribute('aria-pressed', String(same(this.setup.wq, wq))));
      return b;
    };
    const cell = (i, j) => {
      const out = h('output', {});
      const input = h('input', { type: 'range', min: -3, max: 3, step: 1, 'aria-label': `W_Q, row ${i + 1}, column ${j + 1}`, oninput: () => { this.setup.wq[i][j] = Number(input.value); this.changed(); } });
      this.syncs.push(() => { input.value = this.setup.wq[i][j]; out.textContent = num(this.setup.wq[i][j]); });
      return h('div', { class: 'hb-cell' }, out, input);
    };
    this.paper = svg('svg', { role: 'img', class: 'al-paper' });
    this.rows = h('tbody', {});
    this.facts = h('ul', { class: 'al-facts', role: 'status' });
    this.append(
      h('p', { class: 'al-label' }, 'Who asks?'),
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'The word that asks' }, ...WORDS.map(pick)),
      this.paper,
      h('p', { class: 'al-label' }, 'W_Q, the matrix that makes the queries'),
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'Ready-made query matrices' }, ...Object.entries(PRESETS).map(preset)),
      h('div', { class: 'hb-grid' }, ...[0, 1].flatMap((i) => [0, 1, 2].map((j) => cell(i, j)))),
      this.facts,
      h('table', { class: 'hb-table' }, h('thead', {}, h('tr', {}, ...['word', 'key', 'score', 'share', 'value'].map((s) => h('th', { scope: 'col' }, s)))), this.rows),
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
    const { t, wq } = this.setup;
    const { Q, K, V, scores, shares, out } = head(X, wq, WK, WV);
    drawLooks(this.paper, WORDS, t, shares[t]);
    this.facts.replaceChildren(
      h('li', {}, `“${WORDS[t]}” asks ${list(Q[t])}`),
      h('li', {}, `and collects ${list(out[t])}`),
    );
    this.rows.replaceChildren(...WORDS.map((word, j) => h('tr', j > t ? { class: 'hb-off' } : {},
      ...[word, list(K[j]), j > t ? '−∞' : num(scores[t][j]), num(shares[t][j], 2), list(V[j])].map((s) => h('td', {}, s)))));
  }
}

/* ---------- flow: one-word-asks ---------- */

function oneWordAsks(input) {
  const { t, wq } = input ? JSON.parse(input) : START;
  const { Q, K, V, scores, shares, out } = head(X, wq, WK, WV);
  const word = WORDS[t];
  const seen = scores[t].map((s, j) => (j <= t ? s : -Infinity));
  const best = seen.lastIndexOf(Math.max(...seen));
  const cols = [
    { id: 'word', head: 'word', w: 66 }, { id: 'key', head: 'key', w: 66 }, { id: 'score', head: 'score', w: 64 },
    { id: 'share', head: 'share', w: 68 }, { id: 'value', head: 'value', w: 66 },
  ];
  const draw = (upTo, { masked = true, last } = {}) => (layer, api) => {
    const x = api.narrow ? 8 : 42;
    const w = api.narrow ? 340 : 580;
    api.box('q', x, 6, w, 40, `${word} asks: ${list(Q[t])}`, { mono: true, size: 14, on: upTo === 1, k: null });
    const shown = cols.slice(0, upTo);
    const rows = WORDS.map((name, j) => ({
      word: name, key: K[j].map((v) => num(v)).join(', '), score: num(masked ? seen[j] : scores[t][j]), share: num(shares[t][j], 3),
      value: V[j].map((v) => num(v)).join(', '), dim: masked && j > t,
    }));
    const y = flowTable(api, { cols: shown, rows, on: upTo === 1 ? null : shown.at(-1).id, y: 88 });
    if (last) api.box('out', x, y + 8, w, 42, `${word} collects ${list(out[t])}`, { on: true, mono: true, size: 14, k: null });
  };
  return {
    height: 320,
    steps: [
      { caption: `“${word}” makes its query: ${list(Q[t])}.`, why: `W_Q times its own vector ${list(X[t])}. No other word is involved.`, render: draw(1, { masked: false }), data: { vector: X[t], W_Q: wq, query: Q[t] } },
      { caption: 'Every word shows its key.', why: 'W_K times its own vector. The key says: this is what I am good for.', render: draw(2, { masked: false }), data: { keys: K } },
      { caption: 'Query · key gives a score.', why: 'A high score means: what you offer is what I look for.', render: draw(3, { masked: false }), data: { scores: scores[t] },
        ask: { q: `The query is ${list(Q[t])}, the key of “${WORDS[best]}” is ${list(K[best])}. What is the score?`, kind: 'number', accept: scores[t][best], tolerance: 0.001, reveal: `${num(Q[t][0])} × ${num(K[best][0])} + ${num(Q[t][1])} × ${num(K[best][1])} = ${num(scores[t][best])}.` } },
      { caption: t < 3 ? 'Later words are hidden.' : 'It is the last word, so nothing is hidden.', why: 'The mask of the last lesson, unchanged.', render: draw(3), data: { scores: seen.map((s) => num(s)) } },
      { caption: 'Softmax turns the scores into shares.', render: draw(4), data: { shares: shares[t].map((s) => num(s, 3)) } },
      { caption: 'Now the values come in.', why: 'W_V times each word\'s own vector. The keys have done their job and are not used again.', render: draw(5), data: { values: V } },
      { caption: `Shares times values: ${list(out[t])}.`, why: 'This is what the head hands to the word.', render: draw(5, { last: true }), data: { collected: out[t].map((v) => num(v)) } },
    ],
  };
}

addStyle();
if (!document.getElementById('head-board-css')) {
  document.head.append(h('style', { id: 'head-board-css' }, `
.part > head-board { max-width: var(--wide); clear: right; }
head-board .hb-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .5rem 1rem; margin-bottom: 1rem; }
head-board .hb-cell { display: grid; gap: .1rem; text-align: center; }
head-board .hb-table { width: 100%; margin: .75rem 0 0; border-collapse: collapse; font: .875rem/1.5 var(--mono); }
head-board .hb-table th, head-board .hb-table td { padding: .35rem .25rem; border-bottom: 1px solid var(--line); text-align: left; font-weight: 400; }
head-board .hb-table th, head-board .hb-off td { color: var(--muted); }`));
}
if (!customElements.get('head-board')) customElements.define('head-board', HeadBoard);
window.LA.flows.register('one-word-asks', oneWordAsks);
