// "Multiple heads" lesson: the <heads-board> and the flow "split-attend-join".
// The words, matrices, softmax and mask are in attention-logic.js. Every head divides by √d. No model runs.
import { WK, WORDS, WQ, WV, X, addStyle, drawLooks, h, hideFuture, list, matmul, num, softmax, svg, transpose } from './attention-logic.js';

const QUESTIONS = {
  who: { label: 'Who?', wq: WQ },
  how: { label: 'How?', wq: [[0, 0, 0], [0, 2, 0]] },
  both: { label: 'Both at once', wq: [[-1, 1, 1], [1, 2, 0]] },
  nothing: { label: 'Nothing', wq: [[0, 0, 0], [0, 0, 0]] },
  off: { label: 'Off' },
};
const START = { t: 3, asks: ['who', 'how'] };
const active = ({ asks }) => asks.filter((name) => name !== 'off');

/* Used by the comparison with the Python. */
export const matricesOf = (setup) => active(setup).map((name) => [QUESTIONS[name].wq, WK, WV]);
export function runHeads(setup) {
  return matricesOf(setup).map(([wq, wk, wv]) => {
    const [Q, K, V] = [wq, wk, wv].map((W) => matmul(X, transpose(W)));
    const scores = matmul(Q, transpose(K)).map((row) => row.map((s) => s / Math.sqrt(K[0].length)));
    const shares = hideFuture(scores).map(softmax);
    return { Q, shares, out: matmul(shares, V) };
  });
}
export function allSetups() {
  const names = Object.keys(QUESTIONS);
  return [0, 1, 2, 3].flatMap((t) => names.slice(0, 4).flatMap((a) => names.map((b) => ({ t, asks: [a, b] }))));
}

class HeadsBoard extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = structuredClone(START);
    this.classList.add('al-board');
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const button = (label, pressed, act) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { act(); this.changed(); } }, label);
      this.syncs.push(() => b.setAttribute('aria-pressed', String(pressed())));
      return b;
    };
    const group = (label, buttons) => [h('p', { class: 'al-label' }, label), h('div', { class: 'al-buttons', role: 'group', 'aria-label': label }, ...buttons)];
    this.papers = [0, 1].map(() => svg('svg', { role: 'img', class: 'al-paper' }));
    this.facts = h('ul', { class: 'al-facts', role: 'status' });
    const panel = (i) => h('div', {}, ...group(`Head ${i + 1} asks`, Object.entries(QUESTIONS)
      .filter(([name]) => i === 1 || name !== 'off')
      .map(([name, { label }]) => button(label, () => this.setup.asks[i] === name, () => { this.setup.asks[i] = name; }))), this.papers[i]);
    this.append(
      ...group('Which word?', WORDS.map((word, t) => button(word, () => this.setup.t === t, () => { this.setup.t = t; }))),
      h('div', { class: 'mb-heads' }, panel(0), panel(1)),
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
    const heads = runHeads(this.setup);
    this.papers.forEach((paper, i) => {
      paper.style.display = heads[i] ? '' : 'none';
      if (heads[i]) drawLooks(paper, WORDS, t, heads[i].shares[t]);
    });
    this.facts.replaceChildren(
      ...heads.map(({ out }, i) => h('li', {}, `Head ${i + 1} collects [a thing, a description] = ${list(out[t])}`)),
      h('li', {}, `Joined: ${list(heads.flatMap(({ out }) => out[t]))}`),
    );
  }
}

/* ---------- flow: split-attend-join ---------- */

function splitAttendJoin(input) {
  const setup = input ? JSON.parse(input) : START;
  const { t } = setup;
  const heads = runHeads(setup);
  const word = WORDS[t];
  const two = heads.length === 2;
  const long = heads.flatMap(({ Q }) => Q[t]);
  const joined = heads.flatMap(({ out }) => out[t]);
  // stage: 1 long query, 2 cut, 3 shares of head 1, 4 shares of head 2, 5 collected, 6 joined
  const draw = (stage) => (layer, api) => {
    const scale = api.narrow ? 1 : 1.9;
    const left = api.narrow ? 6 : 24;
    const cell = 40 * scale;
    api.text('label', left, 20, stage === 1 || !two ? `${word}: ${two ? 'one long query' : 'its query'}` : `${word}: one query per head`, { size: 15 });
    long.forEach((v, i) => {
      const gap = stage > 1 && i > 1 ? 18 * scale : 0;
      api.box(`q${i}`, left + i * cell + gap, 30, cell - 4, 34, num(v), { mono: true, on: stage < 3, size: 14, k: null });
    });
    if (stage > 2) heads.forEach(({ shares, out }, i) => {
      if (stage === 3 && i === 1) return;
      const y = 98 + i * 86;
      api.text(`n${i}`, left, y, `head ${i + 1}: shares${stage > 4 ? `, collects ${list(out[t])}` : ''}`, { size: 14, on: stage > 4 });
      WORDS.forEach((name, j) => {
        const w = 86 * scale;
        const top = shares[t][j] === Math.max(...shares[t]) && shares[t][j] > 0.3;
        api.box(`s${i}${j}`, left + j * w, y + 10, w - 5, 48, `${name}\n${j > t ? 'hidden' : num(shares[t][j], 3)}`, { mono: true, size: 13, on: top && stage < 6, dim: j > t, k: null });
      });
    });
    if (stage > 5) joined.forEach((v, i) => api.box(`j${i}`, left + i * 62 * scale, 98 + heads.length * 86, 62 * scale - 4, 38, num(v), { mono: true, size: 14, on: true, k: null }));
  };
  const steps = [
    { caption: `“${word}” makes ${two ? 'one long query' : 'its query'}: ${list(long)}.`, why: two ? 'The W_Q of both heads, stacked into one matrix.' : 'Only one head is switched on.', render: draw(1), data: { query: long } },
  ];
  if (two) steps.push({ caption: 'Cut it: the first half for head 1, the second for head 2.', why: 'Keys and values are cut in the same way.', render: draw(2), data: { 'head 1': heads[0].Q[t], 'head 2': heads[1].Q[t] } });
  heads.forEach(({ shares, out }, i) => {
    const best = shares[t].indexOf(Math.max(...shares[t]));
    steps.push({
      caption: `Head ${i + 1} looks${shares[t][best] < 0.4 ? ' a little everywhere' : ` most at “${WORDS[best]}”`}.`,
      why: i ? 'It knows nothing of head 1. Its shares add up to 1 again.' : 'Scores, divide, hide, softmax. The shares add up to 1.',
      render: draw(3 + i), data: { shares: shares[t].map((s) => num(s, 3)), collects: out[t].map((v) => num(v)) },
    });
  });
  steps.push(
    { caption: 'Shares times values: what each head collects.', why: 'First number: a thing. Second: a description.', render: draw(5), data: Object.fromEntries(heads.map(({ out }, i) => [`head ${i + 1}`, out[t].map((v) => num(v))])) },
    { caption: `${two ? 'Joined' : 'Nothing to join'}: ${list(joined)}.`, why: two ? 'Nothing is added up. W_O comes next and mixes these numbers.' : 'One head: the two numbers add up to 4 at most.', render: draw(6), data: { joined: joined.map((v) => num(v)) },
      ask: { q: `Each head hands over 2 numbers. How many numbers does “${word}” have after joining ${heads.length === 2 ? 'two heads' : 'one head'}?`, kind: 'number', accept: joined.length, reveal: `${heads.length} × 2 = ${joined.length}.` } },
  );
  return { height: 320, steps };
}

addStyle();
if (!document.getElementById('heads-board-css')) {
  document.head.append(h('style', { id: 'heads-board-css' }, `
.part > heads-board { max-width: var(--wide); clear: right; }
heads-board .mb-heads { display: grid; gap: 1rem 2rem; }
@container (min-width: 44rem) { heads-board .mb-heads { grid-template-columns: 1fr 1fr; } }`));
}
if (!customElements.get('heads-board')) customElements.define('heads-board', HeadsBoard);
window.LA.flows.register('split-attend-join', splitAttendJoin);
