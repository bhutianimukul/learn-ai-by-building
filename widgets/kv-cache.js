// "The KV cache" lesson: <notes-board> and the flow "ask-the-store".
// The words, matrices and arithmetic are in attention-logic.js (a copy of code/_lib/attention.py). No model runs.
import { WK, WORDS, WQ, WV, X, addStyle, dot, flowTable, h, list, matmul, num, softmax, transpose } from './attention-logic.js';

const START = { t: 3, cached: true };
const row = (x, W) => matmul([x], transpose(W))[0];

/** One word after the other, as with a cache. Returns what word t needed and collected. Used by the comparison too. */
export function ask(t) {
  const store = { K: [], V: [] };
  let last;
  for (let i = 0; i <= t; i++) {
    const [q, k, v] = [WQ, WK, WV].map((W) => row(X[i], W));
    store.K.push(k);
    store.V.push(v);
    const scores = store.K.map((key) => dot(q, key) / Math.sqrt(k.length));
    const shares = softmax(scores);
    last = { q, k, v, scores, shares, out: matmul([shares], store.V)[0] };
  }
  return { ...last, store };
}
/** Rows of keys and values computed: in this pass, and in all passes so far. */
export const rowsComputed = (t, cached) => (cached ? [1, t + 1] : [t + 1, ((t + 1) * (t + 2)) / 2]);

class NotesBoard extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = { ...START };
    this.classList.add('al-board');
    this.syncs = [];
    const button = (label, pressed, act) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { act(); this.changed(); } }, label);
      this.syncs.push(() => b.setAttribute('aria-pressed', String(pressed())));
      return b;
    };
    const group = (label, buttons) => [h('p', { class: 'al-label' }, label), h('div', { class: 'al-buttons', role: 'group', 'aria-label': label }, ...buttons)];
    this.rows = h('tbody', {});
    this.facts = h('ul', { class: 'al-facts', role: 'status' });
    this.append(
      ...group('Which word arrives now?', WORDS.map((word, t) => button(word, () => this.setup.t === t, () => { this.setup.t = t; }))),
      ...group('The cache', [true, false].map((on) => button(on ? 'On' : 'Off', () => this.setup.cached === on, () => { this.setup.cached = on; }))),
      h('table', {}, h('thead', {}, h('tr', {}, ...['Word', 'Key', 'Value', 'In this pass'].map((t) => h('th', { scope: 'col' }, t)))), this.rows),
      this.facts,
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
    const { t, cached } = this.setup;
    const { out, store } = ask(t);
    this.rows.replaceChildren(...WORDS.map((word, j) => {
      const fresh = j === t || (!cached && j < t);
      const state = j > t ? 'not here yet' : !fresh ? 'from the store' : j < t ? 'computed again' : 'computed';
      return h('tr', { class: j > t ? 'nb-later' : fresh ? 'nb-fresh' : null },
        h('th', { scope: 'row' }, word), h('td', {}, j > t ? '–' : list(store.K[j])), h('td', {}, j > t ? '–' : list(store.V[j])), h('td', {}, state));
    }));
    const [now, total] = rowsComputed(t, cached);
    this.facts.replaceChildren(
      h('li', {}, `Rows computed in this pass: ${now}`),
      h('li', {}, `Rows computed since the first word: ${total}`),
      h('li', {}, `“${WORDS[t]}” collects [a thing, a description] = ${list(out)}`),
    );
  }
}

/* ---------- flow: ask-the-store ---------- */

function askTheStore(input) {
  const { t, cached } = input ? JSON.parse(input) : START;
  const { q, k, v, scores, shares, out, store } = ask(t);
  const word = WORDS[t];
  const cols = [{ id: 'word', head: 'word', w: 62 }, { id: 'k', head: 'key', w: 68 }, { id: 'v', head: 'value', w: 68 }, { id: 'score', head: 'score', w: 70 }, { id: 'share', head: 'share', w: 74 }];
  // stage 1: the store before. 2: q, k, v of the new word. 3: k and v are stored. 4: scores. 5: shares. 6: collected
  const draw = (stage) => (layer, api) => {
    const last = stage < 3 ? t - 1 : t;
    const rows = WORDS.slice(0, last + 1).map((name, j) => ({
      word: name, k: list(store.K[j]), v: list(store.V[j]), score: stage > 3 ? num(scores[j]) : null, share: stage > 4 ? num(shares[j], 3) : null,
    }));
    const on = { 4: 'score', 5: 'share', 6: 'v' }[stage];
    let y = 44;
    if (rows.length) y = flowTable(api, { cols: cols.slice(0, stage > 4 ? 5 : stage > 3 ? 4 : 3), rows, on });
    else api.text('empty', api.narrow ? 6 : 40, 40, 'the store is empty', { muted: true, size: 15 });
    const s = api.narrow ? 1 : 1.75;
    const left = api.narrow ? 6 : 40;
    if (stage === 2) [['q', q], ['k', k], ['v', v]].forEach(([name, values], i) => api.box(`new-${name}`, left + i * 114 * s, y + 14, 108 * s, 40, `${name} ${list(values)}`, { mono: true, on: true, size: 14, k: null }));
    if (stage > 2 && stage < 6) api.box('new-q', left, y + 14, 150 * s, 40, `${word}: q ${list(q)}`, { mono: true, on: stage === 4, size: 13, k: null });
    if (stage === 6) api.box('out', left, y + 14, 220 * s, 40, `collects ${list(out)}`, { mono: true, on: true, size: 14, k: null });
  };
  const steps = [
    { caption: t ? `The store before “${word}”: ${t} ${t === 1 ? 'row' : 'rows'}.` : `The store before “${word}” is empty.`, why: cached ? 'Written in earlier passes.' : `You switched the cache off. Then ${t ? 'these rows are computed again first' : 'nothing differs yet: there are no old words'}.`, render: draw(1), data: { rows: t } },
    { caption: `“${word}” makes a query, a key and a value.`, why: 'Three small products, for one word.', render: draw(2), data: { q, k, v } },
    { caption: 'Its key and its value go into the store.', why: 'The query is not stored. It is needed only now.', render: draw(3), data: { 'rows now': t + 1 },
      ask: { q: 'How many rows will the store have now?', kind: 'number', accept: t + 1, reveal: `${t} + 1 = ${t + 1}.` } },
    { caption: 'The query meets every key. Divided by √2, that gives the scores.', why: 'No mask is needed: later words are not in the store.', render: draw(4), data: { scores: scores.map((s) => num(s)) } },
    { caption: 'Softmax turns the scores into shares.', why: 'They add up to 1.', render: draw(5), data: { shares: shares.map((s) => num(s, 3)) } },
    { caption: `Shares times stored values: ${list(out)}.`, why: 'The same numbers as in the full table.', render: draw(6), data: { collects: out.map((x) => num(x)) } },
  ];
  return { height: 280, steps };
}

addStyle();
if (!document.getElementById('notes-board-css')) {
  document.head.append(h('style', { id: 'notes-board-css' }, `
notes-board table { width: 100%; margin: 0 0 1rem; font-variant-numeric: tabular-nums; }
notes-board th, notes-board td { text-align: left; padding: .35rem .5rem .35rem 0; font-size: .9375rem; }
notes-board .nb-fresh td:last-child { color: var(--accent); }
notes-board .nb-later { color: var(--muted); }`));
}
if (!customElements.get('notes-board')) customElements.define('notes-board', NotesBoard);
window.LA.flows.register('ask-the-store', askTheStore);
