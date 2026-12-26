// "Residual connections and normalisation": the <block-tower> and the flow "there-and-back".
// The arithmetic is in residual-logic.js, a copy of code/_lib/residual_stack.py. Every bar is computed from the
// reader's settings, on random weights with a fixed seed. No model runs.
import { addStyle, h, svg } from './attention-logic.js';
import { likeness, makeLayers, sample, thereAndBack } from './residual-logic.js';

const WIRINGS = [
  ['plain', 'Nothing', 'x = layer(x)'],
  ['add', 'Add', 'x = x + layer(x)'],
  ['norm', 'Normalise only', 'x = layer(norm(x))'],
  ['post', 'Add, then normalise', 'x = norm(x + layer(x))'],
  ['pre', 'Normalise, then add', 'x = x + layer(norm(x))'],
];
const START = { wiring: 'plain', depth: 12, size: 0.5 };
const formula = (wiring) => WIRINGS.find((w) => w[0] === wiring)[2];

/** Two useful digits, also for very small numbers. */
const short = (v) => {
  if (v === 0) return '0';
  if (v < 1e-6) return 'under 0.000001';
  if (v >= 100) return Math.round(v).toLocaleString('en-US');
  if (v >= 0.1) return v.toFixed(2);
  return v.toFixed(1 - Math.floor(Math.log10(v)));
};
const measure = ({ wiring, depth, size }) => {
  const x = sample();
  const result = thereAndBack(makeLayers(depth, 16, size, 1), x, sample(16, 60), wiring);
  return { ...result, like: likeness(x, result.out) };
};

class BlockTower extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = { ...START };
    this.classList.add('al-board');
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const pick = ([wiring, label]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.setup.wiring = wiring; this.changed(); } }, label);
      this.syncs.push(() => b.setAttribute('aria-pressed', String(this.setup.wiring === wiring)));
      return b;
    };
    const slider = (key, label, min, max, step) => {
      const out = h('output', {});
      const input = h('input', { type: 'range', min, max, step, 'aria-label': label, oninput: () => { this.setup[key] = Number(input.value); this.changed(); } });
      this.syncs.push(() => { input.value = this.setup[key]; out.textContent = String(this.setup[key]); });
      return h('label', { class: 'bt-slider' }, h('span', {}, `${label} `, out), input);
    };
    this.code = h('code', {});
    this.paper = svg('svg', { role: 'img', class: 'al-paper' });
    this.facts = h('ul', { class: 'al-facts', role: 'status' });
    this.append(
      h('p', { class: 'al-label' }, 'How are the layers wired?'),
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'Wiring' }, ...WIRINGS.map(pick)),
      h('p', {}, this.code),
      h('div', { class: 'bt-sliders' }, slider('depth', 'Layers', 2, 24, 1), slider('size', 'Weight size (1 = Xavier)', 0.2, 3, 0.1)),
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
    const { signal, blame, like } = measure(this.setup);
    const { depth, wiring } = this.setup;
    this.code.textContent = formula(wiring);
    const [rowH, top] = [15, 44];
    const unit = 15;                                              // pixels per factor of 10
    const length = (v) => unit * (Math.min(3, Math.max(-6, Math.log10(v || 1e-9))) + 6);
    const [left, right] = [44, 206];
    const parts = [
      svg('text', { x: left, y: 16, class: 'bt-head' }, 'signal, going up'),
      svg('text', { x: right, y: 16, class: 'bt-head' }, 'blame, going down'),
    ];
    for (const x of [left, right]) {
      parts.push(svg('path', { d: `M ${x + 6 * unit} ${top - 8} V ${top + depth * rowH}`, class: 'bt-one' }));
      parts.push(svg('text', { x: x + 6 * unit, y: top - 12, 'text-anchor': 'middle', class: 'bt-tick' }, '1'));
    }
    for (let i = depth; i >= 1; i -= 1) {
      const y = top + (depth - i) * rowH;
      if (i === 1 || i === depth || i % 4 === 0) parts.push(svg('text', { x: left - 8, y: y + 10, 'text-anchor': 'end', class: 'bt-tick' }, String(i)));
      // The signal that leaves layer i, and the blame that arrives at its entrance.
      parts.push(svg('rect', { x: left, y: y + 1, width: length(signal[i]), height: rowH - 4, rx: 2, class: 'bt-up' }));
      parts.push(svg('rect', { x: right, y: y + 1, width: length(blame[i - 1]), height: rowH - 4, rx: 2, class: 'bt-down' }));
    }
    this.paper.setAttribute('viewBox', `0 0 360 ${top + depth * rowH + 6}`);
    this.paper.setAttribute('aria-label', `${depth} layers. The signal leaves the top with size ${short(signal.at(-1))}. The blame reaches the first layer with size ${short(blame[0])}.`);
    this.paper.replaceChildren(...parts);
    this.facts.replaceChildren(
      h('li', {}, `Signal: 1 goes in, ${short(signal.at(-1))} comes out at the top`),
      h('li', {}, `Blame: 1 at the top, ${short(blame[0])} at the first layer`),
      h('li', {}, `Output like input: ${like.toFixed(2)} (1 = same direction, 0 = nothing in common)`),
    );
  }
}

/* ---------- flow: there-and-back ---------- */

function thereAndBackFlow(input) {
  const setup = input ? JSON.parse(input) : START;
  const { signal, blame, like } = measure(setup);
  const { depth } = setup;
  const stops = [...new Set([1, Math.round(depth / 3), Math.round((2 * depth) / 3), depth])].filter((i) => i >= 1);
  // up: how many stops the signal has passed. down: how many stops the blame has passed, from the top. -1: no loss yet.
  const draw = (up, down) => (layer, api) => {
    const s = api.narrow ? 1 : 1.9;
    const x0 = api.narrow ? 6 : 18;
    const place = (row) => 34 + row * 52;
    const last = stops.length;
    api.text('h-up', x0 + 50 * s, 18, 'signal ↑', { anchor: 'middle', muted: true, size: 14 });
    api.text('h-down', x0 + 298 * s, 18, 'blame ↓', { anchor: 'middle', muted: true, size: 14 });
    stops.forEach((n, i) => {
      const y = place(last - 1 - i);
      const [seen, back] = [i < up, down >= 0 && i >= last - down];
      api.box(`layer-${i}`, x0 + 106 * s, y, 136 * s, 40, `layer ${n}`, { on: i === up - 1 && down < 0 || back && i === last - down, dim: !seen, size: 15, k: null });
      if (seen) api.box(`up-${i}`, x0, y, 100 * s, 40, size(signal[n]), { mono: true, size: 13, k: null });
      if (back) api.box(`down-${i}`, x0 + 248 * s, y, 100 * s, 40, size(blame[n - 1]), { mono: true, size: 13, on: i === last - down, k: null });
    });
    api.box('in', x0, place(last), 100 * s, 40, 'in: 1.00', { mono: true, size: 13, on: up === 0, k: null });
    if (down >= 0) api.text('loss', x0 + 174 * s, place(last) + 25, 'loss sent back 1.00', { anchor: 'middle', muted: true, size: 13 });
  };
  const size = (v) => (v < 1e-6 ? '< 0.000001' : short(v));
  const n = stops.length;
  const first = blame[0];
  const steps = [
    { caption: 'A random row of 16 numbers goes in.', why: `Its typical size is 1. The wiring is ${formula(setup.wiring)}.`, render: draw(0, -1), data: { setup } },
    ...stops.map((k, i) => ({ caption: `The signal leaves layer ${k} with size ${size(signal[k])}.`, render: draw(i + 1, -1), data: { signal: signal.slice(0, k + 1).map(short) } })),
    { caption: 'Now the way back. The loss hands a blame of size 1 to the top.', why: 'Blame: how much the loss moves if this number moves.', render: draw(n, 0), data: { blame: 1 } },
    ...stops.slice().reverse().map((k, i) => {
      const step = { caption: `At the entrance of layer ${k} the blame has size ${size(blame[k - 1])}.`, render: draw(n, i + 1), data: { blame: blame.slice(k - 1).map(short) } };
      if (k === 1 && n > 1) {
        const choices = ['less than a tenth', 'between a tenth and 1', '1 or more'];
        step.ask = { q: 'How much of the blame of 1 reaches the first layer?', choices, accept: choices[first < 0.1 ? 0 : first < 0.995 ? 1 : 2], reveal: `It is ${size(first)}.` };
      }
      return step;
    }),
    { caption: `The first layer learns from a blame of ${size(first)}.`, why: `Output like input: ${like.toFixed(2)}. Change the wiring above and play again.`, render: draw(n, n), data: { blame: blame.map(short) } },
  ];
  return { height: 34 + (n + 1) * 52 + 6, steps };
}

addStyle();
if (!document.getElementById('block-tower-css')) {
  document.head.append(h('style', { id: 'block-tower-css' }, `
.part > block-tower { max-width: var(--wide); clear: right; }
block-tower .bt-sliders { display: grid; grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr)); gap: .5rem 1.5rem; margin-bottom: 1rem; }
block-tower .bt-slider { display: block; color: var(--muted); font-size: .875rem; }
block-tower .bt-slider output { color: var(--text); }
block-tower .bt-head { fill: var(--text); font: 600 14px var(--sans); }
block-tower .bt-tick { fill: var(--muted); font: 12px var(--mono); }
block-tower .bt-one { stroke: var(--muted); stroke-width: 1; stroke-dasharray: 3 3; }
block-tower .bt-up { fill: var(--muted); }
block-tower .bt-down { fill: var(--accent); }`));
}
if (!customElements.get('block-tower')) customElements.define('block-tower', BlockTower);
window.LA.flows.register('there-and-back', thereAndBackFlow);
