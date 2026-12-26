// "Position 1" lesson: the <order-board> and the flow "position-hands".
// The arithmetic is in attention-logic.js and positions-logic.js, copies of the Python files. Everything is computed
// from the reader's word order. No model runs.
import { WK, WORDS, WQ, WV, X, addStyle, drawLooks, flowTable, h, head, list, num, svg } from './attention-logic.js';
import { WK_HAND, WQ_BACK, WV5, X5, addPositions, arrowParts, quarterHand } from './positions-logic.js';

const START = { order: [0, 1, 2, 3], placed: false };
const ROWS = [0, 1, 2, 3].map((p) => [0, 0, 0, ...quarterHand(p)]);

/** What the head does with this order: without positions the head of the self-attention lesson, with them "look one back". */
export function readOrder(order, placed) {
  return placed
    ? head(addPositions(order.map((i) => X5[i]), ROWS), WQ_BACK, WK_HAND, WV5)
    : head(order.map((i) => X[i]), WQ, WK, WV);
}

class OrderBoard extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = structuredClone(START);
    this.classList.add('al-board');
    this.syncs = [];
    const button = (label, act, pressed) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { act(); this.changed(); } }, label);
      if (pressed) this.syncs.push(() => b.setAttribute('aria-pressed', String(pressed())));
      return b;
    };
    const swap = (a) => {
      const b = button('', () => { const o = this.setup.order; [o[a], o[a + 1]] = [o[a + 1], o[a]]; });
      this.syncs.push(() => { b.textContent = `${WORDS[this.setup.order[a]]} ⇄ ${WORDS[this.setup.order[a + 1]]}`; b.setAttribute('aria-label', `Swap ${WORDS[this.setup.order[a]]} and ${WORDS[this.setup.order[a + 1]]}`); });
      return b;
    };
    this.paper = svg('svg', { role: 'img', class: 'al-paper' });
    this.clocks = svg('svg', { role: 'img', class: 'al-paper', viewBox: '0 0 360 92' });
    this.facts = h('ul', { class: 'al-facts', role: 'status' });
    this.append(
      h('p', { class: 'al-label' }, 'What does the head read?'),
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'Positions' },
        button('No positions', () => { this.setup.placed = false; }, () => !this.setup.placed),
        button('With positions', () => { this.setup.placed = true; }, () => this.setup.placed)),
      h('p', { class: 'al-label' }, 'Swap two neighbours'),
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'Swap words' }, swap(0), swap(1)),
      this.paper, this.clocks, this.facts,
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
    const { order, placed } = this.setup;
    const words = order.map((i) => WORDS[i]);
    const { scores, shares, out } = readOrder(order, placed);
    drawLooks(this.paper, words, 3, shares[3]);
    this.clocks.toggleAttribute('hidden', !placed);
    this.clocks.style.display = placed ? '' : 'none';
    this.clocks.setAttribute('aria-label', 'A clock hand for each position: up, right, down, left.');
    this.clocks.replaceChildren(...words.flatMap((_, p) => {
      const cx = 45 + 90 * p;
      return [svg('circle', { cx, cy: 34, r: 28, class: 'ob-face' }), ...arrowParts(cx, 34, quarterHand(p), 24, 'ob-hand'),
        svg('text', { x: cx, y: 84, 'text-anchor': 'middle', class: 'al-share' }, list(quarterHand(p)))];
    }));
    this.facts.replaceChildren(
      h('li', {}, `Scores of “slept”: ${list(scores[3])}`),
      h('li', {}, `“slept” collects ${list(out[3])}, as [a thing, a description]`),
    );
  }
}

/* ---------- flow: position-hands ---------- */

function positionHands(input) {
  // The flow always shows the head WITH positions: it is the new part. Only the order comes from the board.
  const { order } = input ? JSON.parse(input) : START;
  const words = order.map((i) => WORDS[i]);
  const { Q, K, V, scores, shares, out } = readOrder(order, true);
  const cols = [
    { id: 'word', head: 'word', w: 66 }, { id: 'hand', head: 'hand', w: 66 }, { id: 'score', head: 'score', w: 64 },
    { id: 'share', head: 'share', w: 68 }, { id: 'value', head: 'value', w: 66 },
  ];
  const draw = (upTo, { top, last } = {}) => (layer, api) => {
    const x = api.narrow ? 8 : 42;
    const w = api.narrow ? 340 : 580;
    if (top) api.box('q', x, 6, w, 40, top, { mono: true, size: 14, on: upTo === 2, k: null });
    const rows = words.map((name, j) => ({
      word: name, hand: K[j].map((v) => num(v)).join(', '), score: num(scores[3][j]), share: num(shares[3][j], 3), value: V[j].map((v) => num(v)).join(', '),
    }));
    const y = flowTable(api, { cols: cols.slice(0, upTo), rows, on: upTo === 1 || (upTo === 2 && top) ? null : cols[upTo - 1].id, y: 88 });
    if (last) api.box('out', x, y + 8, w, 42, `slept collects ${list(out[3])}`, { on: true, mono: true, size: 14, k: null });
  };
  const own = `slept is at 3: hand ${list(quarterHand(3))}`;
  const asks = `slept asks: 5 × ${list(quarterHand(2))}`;
  return {
    height: 320,
    steps: [
      { caption: `Your order: ${words.join(' ')}.`, why: 'The head sees four vectors. Nothing in them says who came first.', render: draw(1), data: { words } },
      { caption: 'Every place adds its clock hand.', why: 'The hand belongs to the place and not to the word. Swap two words, and the hands stay where they are.', render: draw(2), data: { hands: [0, 1, 2, 3].map(quarterHand) } },
      { caption: 'slept takes its own hand and turns it a quarter back.', why: 'W_Q does this: [right, up] becomes [−up, right].', render: draw(2, { top: own }), data: { own: quarterHand(3) },
        ask: { q: 'The hand is [−1, 0]. Turned back it is [−up, right]. What is the second number?', kind: 'number', accept: -1, reveal: 'The second number is the old “right”: −1. So the query points down, like the hand at position 2.' } },
      { caption: `The query points where position 2 points: ${list(Q[3])}.`, why: 'It is made 5 times longer, so that the best score clearly wins.', render: draw(2, { top: asks }), data: { query: Q[3] } },
      { caption: 'Query · hand gives a score.', why: 'Same direction: 5. A right angle: 0. Opposite: −5.', render: draw(3, { top: asks }), data: { scores: scores[3].map((s) => num(s)) } },
      { caption: `Softmax: “${words[2]}” gets ${num(shares[3][2], 3)}.`, why: 'Not because of what it means, but because of where it stands.', render: draw(4, { top: asks }), data: { shares: shares[3].map((s) => num(s, 3)) } },
      { caption: `slept collects ${list(out[3])}.`, why: 'Almost only the value of the word before it, [a thing, a description].', render: draw(5, { top: asks, last: true }), data: { collected: out[3].map((v) => num(v)) } },
    ],
  };
}

addStyle();
if (!document.getElementById('order-board-css')) {
  document.head.append(h('style', { id: 'order-board-css' }, `
.part > order-board { max-width: var(--wide); clear: right; }
.ob-face { fill: none; stroke: var(--line); stroke-width: 2; }
.ob-hand { fill: none; stroke: var(--accent); stroke-width: 3; stroke-linecap: round; }`));
}
if (!customElements.get('order-board')) customElements.define('order-board', OrderBoard);
window.LA.flows.register('position-hands', positionHands);
