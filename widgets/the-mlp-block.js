// "The feed-forward block": the <fact-bench> and the flow "one-word-through".
// The words, the two neurons and the arithmetic are a copy of code/_lib/feed_forward.py: change both together.
// Everything is computed from the reader's weights. No model runs.
import { addStyle, dot, h, list, num, svg } from './attention-logic.js';

const WORDS = ['the', 'tired', 'cat', 'slept'];
const FACTS = ['thing', 'alive', 'describes', 'described thing'];
const ROWS = [[0, 0, 0, 0], [0, 0, 3, 0], [2.04, 1.02, 1.93, 0], [1.62, 1.92, 0.08, 0]];
const KEY2 = [-2, 0, 1, 0];
const VALUES = [[0, 0, 0, 1], [0, 0, -0.5, 0]];
const BIAS2 = -1;

/** The error function by its series; 60 terms are exact to about 12 digits for |x| up to 4. */
function erf(x) {
  if (Math.abs(x) > 4) return Math.sign(x);
  let [term, sum] = [x, x];
  for (let n = 1; n < 60; n += 1) { term *= (-x * x) / n; sum += term / (2 * n + 1); }
  return (2 / Math.sqrt(Math.PI)) * sum;
}
export const ACTS = {
  relu: ['ReLU', (z) => Math.max(0, z)],
  gelu: ['GELU', (z) => z * 0.5 * (1 + erf(z / Math.SQRT2))],
  silu: ['SiLU', (z) => z / (1 + Math.exp(-z))],
  none: ['No bend', (z) => z],
};
const START = { t: 2, thing: 1, describes: 1, bias: -3, act: 'relu' };

export function through({ t, thing, describes, bias, act }) {
  const x = ROWS[t];
  const keys = [[thing, 0, describes, 0], KEY2];
  const scores = [dot(keys[0], x) + bias, dot(KEY2, x) + BIAS2];
  const hidden = scores.map(ACTS[act][1]);
  const change = x.map((_, i) => hidden[0] * VALUES[0][i] + hidden[1] * VALUES[1][i]);
  return { x, keys, scores, hidden, change, after: x.map((v, i) => v + change[i]) };
}

class FactBench extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = { ...START };
    this.classList.add('al-board');
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const pick = (key, value, label) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.setup[key] = value; this.changed(); } }, label);
      this.syncs.push(() => b.setAttribute('aria-pressed', String(this.setup[key] === value)));
      return b;
    };
    const slider = (key, label, min, max) => {
      const out = h('output', {});
      const input = h('input', { type: 'range', min, max, step: 0.5, 'aria-label': label, oninput: () => { this.setup[key] = Number(input.value); this.changed(); } });
      this.syncs.push(() => { input.value = this.setup[key]; out.textContent = num(this.setup[key]); });
      return h('label', { class: 'nb-slider' }, h('span', {}, `${label} `, out), input);
    };
    this.paper = svg('svg', { role: 'img', class: 'al-paper', viewBox: '0 0 360 200' });
    this.facts = h('ul', { class: 'al-facts', role: 'status' });
    this.append(
      h('p', { class: 'al-label' }, 'Which word goes through?'),
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'The word' }, ...WORDS.map((w, t) => pick('t', t, w))),
      h('p', { class: 'al-label' }, 'Neuron 1'),
      h('div', { class: 'nb-sliders' }, slider('thing', 'weight for “names a thing”', -3, 3), slider('describes', 'weight for “describes”', -3, 3), slider('bias', 'bias', -6, 3)),
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'Activation' }, ...Object.entries(ACTS).map(([id, [label]]) => pick('act', id, label))),
      this.paper,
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
    const { t, act } = this.setup;
    const { scores, hidden, change, after } = through(this.setup);
    const [label, f] = ACTS[act];
    // Scores from -6 to 6 across, answers from -3 to 6 up. The dot stays at the edge when it would leave the picture.
    const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
    const px = (z) => 180 + clamp(z, -6, 6) * 27;
    const py = (a) => 130 - clamp(a, -3, 6) * 19;
    const points = [];
    for (let z = -6; z <= 6.001; z += 0.1) if (f(z) >= -3 && f(z) <= 6) points.push(`${px(z).toFixed(1)},${py(f(z)).toFixed(1)}`);
    this.paper.setAttribute('aria-label', `${label}. The score ${num(scores[0])} becomes ${num(hidden[0])}.`);
    this.paper.replaceChildren(
      svg('path', { d: 'M 18 130 H 342 M 180 12 V 190', class: 'nb-axis' }),
      svg('text', { x: 342, y: 148, 'text-anchor': 'end', class: 'nb-tick' }, 'score'),
      svg('text', { x: 188, y: 22, class: 'nb-tick' }, 'answer'),
      svg('polyline', { points: points.join(' '), class: 'nb-curve' }),
      svg('circle', { cx: px(scores[0]), cy: py(hidden[0]), r: 7, class: 'nb-dot' }),
    );
    this.facts.replaceChildren(
      h('li', {}, `Neuron 1 on “${WORDS[t]}”: score ${num(scores[0])}, answer ${num(hidden[0])}`),
      h('li', {}, `Neuron 2 (describes, but no thing): score ${num(scores[1])}, answer ${num(hidden[1])}`),
      h('li', {}, `The block adds ${list(change)}`),
      h('li', {}, `“${WORDS[t]}” is now ${list(after)}`),
      h('li', { class: 'nb-key' }, `Positions: ${FACTS.join(', ')}`),
    );
  }
}

/* ---------- flow: one-word-through ---------- */

function oneWordThrough(input) {
  const setup = input ? JSON.parse(input) : START;
  const { x, keys, scores, hidden, change, after } = through(setup);
  const word = WORDS[setup.t];
  const label = ACTS[setup.act][0];
  const bias = [setup.bias, BIAS2];
  const draw = (stage) => (layer, api) => {
    const [x0, w] = api.narrow ? [6, 348] : [80, 560];
    const half = (w - 12) / 2;
    api.box('word', x0, 8, w, 42, `${word} ${list(x)}`, { mono: true, size: 14, on: stage === 0, k: null });
    [0, 1].forEach((j) => {
      const nx = x0 + j * (half + 12);
      if (stage >= 1) {
        api.arrow(`read-${j}`, nx + half / 2, 52, nx + half / 2, 78, { on: stage === 1, k: null });
        api.box(`key-${j}`, nx, 80, half, 54, `key ${j + 1}\n${list(keys[j])}`, { mono: true, size: 13, on: stage === 1, k: null });
      }
      if (stage >= 2) api.box(`score-${j}`, nx, 142, half, 40, `score ${num(scores[j])}`, { mono: true, size: 14, on: stage === 2, k: null });
      if (stage >= 3) api.box(`hidden-${j}`, nx, 190, half, 40, `answer ${num(hidden[j])}`, { mono: true, size: 14, on: stage === 3, dim: hidden[j] === 0, k: null });
      if (stage >= 4) api.box(`value-${j}`, nx, 238, half, 54, `× value ${j + 1}\n${list(VALUES[j])}`, { mono: true, size: 13, on: stage === 4, dim: hidden[j] === 0, k: null });
    });
    if (stage >= 5) api.box('change', x0, 302, w, 42, `change ${list(change)}`, { mono: true, size: 14, on: stage === 5, k: null });
    if (stage >= 6) api.box('after', x0, 354, w, 42, `${word} ${list(after)}`, { mono: true, size: 14, on: true, k: null });
  };
  const [z, a] = [scores[0], hidden[0]];
  return {
    height: 404,
    steps: [
      { caption: `“${word}” comes in alone.`, why: `Its four numbers: ${FACTS.join(', ')}. No other word is in the picture, now or later.`, render: draw(0), data: { word: x } },
      { caption: 'Two neurons read it, each with its own key.', render: draw(1), data: { keys, bias } },
      { caption: 'Key · word, plus the bias, is the score.', why: `Biases: ${num(bias[0])} and ${num(bias[1])}.`, render: draw(2), data: { scores: scores.map((v) => num(v)) },
        ask: { q: `Neuron 1: ${num(keys[0][0])} × ${num(x[0])} + ${num(keys[0][2])} × ${num(x[2])}, and the bias ${num(bias[0])}. The score?`, kind: 'number', accept: Math.round(z * 100) / 100, tolerance: 0.011, reveal: `It is ${num(z)}.` } },
      { caption: `${label}: ${num(z)} becomes ${num(a)}.`, why: a === 0 ? 'Neuron 1 stays silent for this word.' : 'Neuron 1 is on.', render: draw(3), data: { answers: hidden.map((v) => num(v)) } },
      { caption: 'Each neuron has a value: what it writes.', why: 'A silent neuron multiplies its value by 0, so it writes nothing.', render: draw(4), data: { values: VALUES } },
      { caption: `Answers times values, added up: ${list(change)}.`, render: draw(5), data: { change: change.map((v) => num(v)) } },
      { caption: `The plus: “${word}” is now ${list(after)}.`, why: 'The word stays, and the change is added.', render: draw(6), data: { after: after.map((v) => num(v)) } },
    ],
  };
}

addStyle();
if (!document.getElementById('fact-bench-css')) {
  document.head.append(h('style', { id: 'fact-bench-css' }, `
.part > fact-bench { max-width: var(--wide); clear: right; }
fact-bench .nb-sliders { display: grid; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); gap: .5rem 1.5rem; margin-bottom: 1rem; }
fact-bench .nb-slider { display: block; color: var(--muted); font-size: .875rem; }
fact-bench .nb-slider output { color: var(--text); }
fact-bench .nb-axis { stroke: var(--line); stroke-width: 1.5; fill: none; }
fact-bench .nb-tick { fill: var(--muted); font: 13px var(--sans); }
fact-bench .nb-curve { fill: none; stroke: var(--text); stroke-width: 2.5; }
fact-bench .nb-dot { fill: var(--accent); }
fact-bench .nb-key { color: var(--muted); font-size: .875rem; }`));
}
if (!customElements.get('fact-bench')) customElements.define('fact-bench', FactBench);
window.LA.flows.register('one-word-through', oneWordThrough);
