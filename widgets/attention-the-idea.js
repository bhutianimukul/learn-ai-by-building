// "Attention: the idea" lesson: the <look-back-board> and the flow "look-back-row".
// The arithmetic is in attention-logic.js, a copy of code/_lib/attention.py. Everything is computed from the reader's
// scores. No model runs.
import { NAMES, WORDS, X, addStyle, drawLooks, flowTable, h, hideFuture, list, matmul, num, softmax, svg } from './attention-logic.js';

const START = { t: 3, scores: [0, 0, 0, 0] };
const BY_HAND = [0, 0, 3, 1];

/** The shares of word t, and what it collects. */
export function look({ t, scores }) {
  const seen = hideFuture(WORDS.map(() => scores))[t];
  const shares = softmax(seen);
  return { seen, shares, out: matmul([shares], X)[0] };
}

class LookBackBoard extends HTMLElement {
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
    const slider = (word, j) => {
      const out = h('output', {});
      const input = h('input', { type: 'range', min: -4, max: 8, step: 1, 'aria-label': `Score for ${word}`, oninput: () => { this.setup.scores[j] = Number(input.value); this.changed(); } });
      this.syncs.push(() => {
        const hidden = j > this.setup.t;
        input.value = this.setup.scores[j];
        input.disabled = hidden;
        out.textContent = hidden ? '−∞' : num(this.setup.scores[j]);
      });
      return h('div', { class: 'lb-cell' }, h('span', {}, word), out, input);
    };
    const preset = (label, scores) => h('button', { type: 'button', class: 'btn', onclick: () => { this.setup.scores = [...scores]; this.changed(); } }, label);
    this.paper = svg('svg', { role: 'img', class: 'al-paper' });
    this.facts = h('ul', { class: 'al-facts', role: 'status' });
    this.append(
      h('p', { class: 'al-label' }, 'Who looks back?'),
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'The word that looks back' }, ...WORDS.map(pick)),
      this.paper,
      h('p', { class: 'al-label' }, 'Scores: how much does it care about each word?'),
      h('div', { class: 'lb-grid' }, ...WORDS.map(slider)),
      h('div', { class: 'al-buttons' }, preset('All the same', START.scores), preset('0, 0, 3, 1', BY_HAND)),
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
    const { t } = this.setup;
    const { shares, out } = look(this.setup);
    drawLooks(this.paper, WORDS, t, shares);
    const plain = look({ t, scores: START.scores }).out;
    this.facts.replaceChildren(
      h('li', {}, `“${WORDS[t]}” collects ${list(out)}`),
      h('li', { class: 'al-label' }, NAMES.map((name, i) => `${name}: ${num(out[i])}`).join(' · ')),
      h('li', { class: 'al-label' }, `The plain average would be ${list(plain)}`),
    );
  }
}

/* ---------- flow: look-back-row ---------- */

function lookBackRow(input) {
  const setup = input ? JSON.parse(input) : { t: 3, scores: BY_HAND };
  const { t, scores } = setup;
  const { seen, shares, out } = look(setup);
  const powers = seen.map(Math.exp);
  const total = powers.reduce((a, b) => a + b, 0);
  const cols = [
    { id: 'word', head: 'word', w: 62 }, { id: 'score', head: 'score', w: 52 }, { id: 'exp', head: 'exp', w: 82 },
    { id: 'share', head: 'share', w: 62 }, { id: 'vec', head: 'vector', w: 88 },
  ];
  const draw = (upTo, { masked = true, last } = {}) => (layer, api) => {
    const shown = cols.slice(0, upTo);
    const rows = WORDS.map((word, j) => ({
      word, score: num(masked ? seen[j] : scores[j]), exp: num(powers[j]), share: num(shares[j], 3), vec: X[j].join(', '), dim: masked && j > t,
    }));
    const y = flowTable(api, { cols: shown, rows, on: shown.at(-1).id });
    const x = api.narrow ? 8 : 42;
    if (upTo === 3) api.text('sum', x, y + 24, `total of exp: ${num(total)}`, { mono: true, size: 14 });
    if (last) api.box('out', x, y + 10, api.narrow ? 340 : 590, 44, `${WORDS[t]} collects ${list(out)}`, { on: true, mono: true, size: 14, k: null });
  };
  // The most interesting word it can see: the largest score, the latest of equals.
  const best = seen.lastIndexOf(Math.max(...seen));
  return {
    height: 290,
    steps: [
      { caption: `“${WORDS[t]}” looks back. These are your scores.`, why: 'A score can be any number. Higher means: I care more about this word.', render: draw(2, { masked: false }), data: { scores } },
      { caption: t < 3 ? 'Hide the words that have not come yet: −∞.' : 'It is the last word, so nothing has to be hidden.', why: 'When a model writes, later words do not exist. So they must not count.', render: draw(2), data: { scores: seen.map((s) => num(s)) } },
      { caption: 'Take exp of each score.', why: 'exp makes every number positive. For −∞ it gives exactly 0.', render: draw(3), data: { exp: powers.map((p) => num(p)), total: num(total) } },
      { caption: 'Divide by the total. Now they are shares.', why: 'The shares add up to 1.', render: draw(4), data: { shares: shares.map((s) => num(s, 3)) },
        ask: { q: `exp of “${WORDS[best]}” is ${num(powers[best])} and the total is ${num(total)}. What is its share, to two decimals?`, kind: 'number', accept: Number(shares[best].toFixed(2)), tolerance: 0.011, reveal: `${num(powers[best])} / ${num(total)} = ${num(shares[best], 3)}.` } },
      { caption: 'Put the vector of each word beside its share.', why: 'The share says how much of this vector is taken.', render: draw(5), data: { vectors: X } },
      { caption: `Multiply and add: ${list(out)}.`, why: 'One row of shares times the table of vectors. All four rows at once is one matrix product.', render: draw(5, { last: true }), data: { collected: out.map((x) => num(x)) } },
    ],
  };
}

addStyle();
if (!document.getElementById('look-back-css')) {
  document.head.append(h('style', { id: 'look-back-css' }, `
.part > look-back-board { max-width: var(--wide); clear: right; }
look-back-board .lb-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .5rem 1rem; margin-bottom: 1rem; }
look-back-board .lb-cell { display: grid; grid-template-columns: 1fr auto; gap: .1rem .5rem; align-items: baseline; }
look-back-board .lb-cell input { grid-column: 1 / -1; }
@container (max-width: 480px) { look-back-board .lb-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }`));
}
if (!customElements.get('look-back-board')) customElements.define('look-back-board', LookBackBoard);
window.LA.flows.register('look-back-row', lookBackRow);
