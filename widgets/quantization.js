// "Quantization" lesson: <round-board> and the flow "weight-to-code".
// WEIGHTS, quantize and restore are a copy of code/_lib/round_weights.py: change both together.
import { addStyle, h, svg } from './attention-logic.js';

const WEIGHTS = [0.82, -0.35, 0.12, -1.4, 0.52, -0.91, 0.27, 0.06];           // invented by hand
const LOUD = 3;                                                              // the largest one, which the reader can drag
const START = { bits: 4, loud: 1.4, group: 8 };

/* Exported for the comparison with the Python. */
export function quantize(values, bits, group = values.length) {
  const top = 2 ** (bits - 1) - 1;
  const codes = [];
  const scales = [];
  for (let start = 0; start < values.length; start += group) {
    const part = values.slice(start, start + group);
    const scale = Math.max(...part.map(Math.abs)) / top || 1;
    scales.push(scale);
    codes.push(...part.map((v) => Math.floor(v / scale + 0.5)));
  }
  return { codes, scales };
}
export const restore = (codes, scales, group = codes.length) => codes.map((code, i) => code * scales[Math.floor(i / group)]);

const weightsOf = (loud) => WEIGHTS.map((w, i) => (i === LOUD ? -loud : w));
const show = (x, digits = 2) => (Math.abs(x) < 0.5 * 10 ** -digits ? 0 : x).toFixed(digits).replace('-', '−');
const whole = (n) => String(n + 0).replace('-', '−');

function results({ bits, loud, group }) {
  const weights = weightsOf(loud);
  const { codes, scales } = quantize(weights, bits, group);
  const back = restore(codes, scales, group);
  return { weights, codes, scales, back, errors: weights.map((w, i) => Math.abs(w - back[i])) };
}

/** One line per group: ticks for the possible values, a hollow mark for each weight and a filled one where it lands. */
function drawRulers(paper, { bits, loud, group }) {
  const { weights, scales, back } = results({ bits, loud, group });
  const reach = Math.max(1.4, loud);
  const x = (v) => 180 + (v / reach) * 160;
  const top = 2 ** (bits - 1) - 1;
  const parts = [];
  scales.forEach((scale, g) => {
    const y = 48 + g * 86;
    const last = Math.min(weights.length, (g + 1) * group);
    parts.push(svg('text', { x: 12, y: y - 32, class: 'rw-small' }, scales.length === 1 ? 'all eight weights' : `weights ${g * group + 1} to ${last}`));
    parts.push(svg('path', { d: `M ${x(-top * scale)} ${y} L ${x(top * scale)} ${y}`, class: 'rw-line' }));
    for (let code = -top; code <= top; code++) parts.push(svg('path', { d: `M ${x(code * scale).toFixed(2)} ${y - 5} v 10`, class: 'rw-line' }));
    for (let i = g * group; i < last; i++) {
      const [from, to] = [x(weights[i]), x(back[i])];
      parts.push(svg('path', { d: `M ${from} ${y - 18} L ${to} ${y - 2}`, class: 'rw-move' }));
      parts.push(svg('circle', { cx: from, cy: y - 20, r: 3.5, class: 'rw-weight' }));
      parts.push(svg('circle', { cx: to, cy: y, r: 4, class: back[i] === 0 ? 'rw-zero' : 'rw-back' }));
    }
    for (const [v, anchor] of [[-reach, 'start'], [0, 'middle'], [reach, 'end']]) parts.push(svg('text', { x: x(v), y: y + 24, 'text-anchor': anchor, class: 'rw-small' }, show(v, 1)));
  });
  paper.setAttribute('viewBox', `0 0 360 ${20 + scales.length * 86}`);
  paper.replaceChildren(...parts);
}

class RoundBoard extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = { ...START };
    this.classList.add('al-board');
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const slider = (key, label, min, max, step, say) => {
      const out = h('output', {});
      const input = h('input', { type: 'range', min, max, step, 'aria-label': label });
      input.addEventListener('input', () => { this.setup[key] = Number(input.value); this.changed(); });
      this.syncs.push(() => {
        input.value = this.setup[key];
        out.textContent = say(this.setup[key]);
        input.setAttribute('aria-valuetext', out.textContent);
      });
      return h('label', { class: 'rw-slider' }, h('span', { class: 'al-label' }, `${label}: `), out, input);
    };
    const buttons = [[8, 'One scale for all 8'], [4, 'One scale for each 4']].map(([group, label]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.setup.group = group; this.changed(); } }, label);
      this.syncs.push(() => b.setAttribute('aria-pressed', String(this.setup.group === group)));
      return b;
    });
    this.paper = svg('svg', { class: 'rw-paper', role: 'img' });
    this.rows = h('tbody', {});
    this.facts = h('p', { role: 'status' });
    this.append(
      slider('bits', 'Bits', 2, 8, 1, (n) => `${n} bits`),
      slider('loud', 'The largest weight', 1.4, 14, 0.2, (v) => show(-v, 1)),
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'Scales' }, ...buttons),
      this.paper,
      h('p', { class: 'al-label' }, 'Hollow: the weight. Filled: what comes back. Red: it became 0.'),
      this.facts,
      h('table', {}, h('thead', {}, h('tr', {}, ...['Weight', 'Code', 'Comes back as'].map((t) => h('th', { scope: 'col' }, t)))), this.rows),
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
    drawRulers(this.paper, this.setup);
    const { weights, codes, scales, back, errors } = results(this.setup);
    const lost = codes.filter((c) => c === 0).length;
    const sum = `${scales.length === 1 ? 'Scale' : 'Scales'} ${scales.map((s) => show(s, 3)).join(' and ')}. Worst error ${show(Math.max(...errors), 3)}. ${lost} of 8 weights became 0.`;
    this.facts.textContent = sum;
    this.paper.setAttribute('aria-label', `Eight weights on a ruler. ${sum}`);
    this.rows.replaceChildren(...weights.map((w, i) => h('tr', {}, h('td', {}, show(w)), h('td', {}, whole(codes[i])), h('td', {}, show(back[i], 3)))));
  }
}

/* ---------- flow: weight-to-code ---------- */

function weightToCode(input) {
  const state = input ? JSON.parse(input) : START;
  const { bits, group } = state;
  const { weights, codes, scales, back } = results(state);
  const top = 2 ** (bits - 1) - 1;
  const chosen = [0, 1, 7];                                  // three weights are enough to see the pattern
  const seen = [...weights.keys()].filter((i) => Math.floor(i / group) === 0);
  const largest = Math.max(...seen.map((i) => Math.abs(weights[i])));

  // stage 1: the weight. 2: divided. 3: the code. 4: back.
  const draw = (i, stage) => (layer, api) => {
    const g = Math.floor(i / group);
    const s = api.narrow ? 1 : 1.9;
    const left = api.narrow ? 6 : 24;
    const wide = 78 * s;
    const at = (n) => left + n * 90 * s;
    api.text('t-w', left, 20, `weight ${i + 1} of 8`, { size: 14, muted: true });
    const cells = [['weight', show(weights[i])], ['÷ scale', show(weights[i] / scales[g])], ['code', whole(codes[i])], ['× scale', show(back[i], 3)]];
    cells.slice(0, stage).forEach(([head, value], n) => {
      api.text(`h${n}`, at(n) + wide / 2, 52, head, { anchor: 'middle', size: 14, muted: true });
      api.box(`c${n}`, at(n), 62, wide, 44, value, { mono: true, size: 14, on: n === stage - 1, k: null });
      if (n) api.arrow(`a${n}`, at(n) - 11 * s, 84, at(n) - 1, 84, {});
    });
    api.text('t-s', left, 142, `scale ${show(scales[g], 3)}`, { size: 15, mono: true });
    api.text('t-e', left, 170, stage === 4 ? `error ${show(Math.abs(weights[i] - back[i]), 3)}, at most ${show(scales[g] / 2, 3)}` : '', { size: 15, mono: true });
  };
  const steps = [{
    caption: `The ruler: the largest code is ${top}, the largest weight has the size ${show(largest, 1)}.`,
    why: `So the scale is ${show(largest, 1)} / ${top} = ${show(scales[0], 3)}${scales.length > 1 ? `. The other four weights have their own: ${show(scales[1], 3)}` : ''}.`,
    render: draw(0, 1), data: { bits, 'largest code': top, scales: scales.map((s) => Number(s.toFixed(4))) },
  }];
  chosen.forEach((i, n) => {
    const scale = scales[Math.floor(i / group)];
    steps.push({ caption: `${show(weights[i])} divided by the scale is ${show(weights[i] / scale)}.`, why: 'That is its place on the ruler, counted in marks.', render: draw(i, 2), data: { weight: weights[i], scale: Number(scale.toFixed(4)) } });
    steps.push({
      caption: `The nearest mark is ${whole(codes[i])}. That is stored.`, why: `It fits into ${bits} bits.`, render: draw(i, 3), data: { code: codes[i] },
      ask: n === 0 ? { q: `${show(weights[i])} is at ${show(weights[i] / scale)} on the ruler. Which code is stored?`, kind: 'number', accept: codes[i], reveal: `${whole(codes[i])}, the nearest whole number.` } : undefined,
    });
    steps.push({ caption: `Back: ${whole(codes[i])} × ${show(scale, 3)} = ${show(back[i], 3)}.`, why: codes[i] === 0 ? 'The weight is gone. It was smaller than half a mark.' : 'Close to the original, not equal.', render: draw(i, 4), data: { 'comes back as': Number(back[i].toFixed(4)), 'was': weights[i] } });
  });
  return { height: 220, steps };
}

addStyle();
if (!document.getElementById('round-board-css')) {
  document.head.append(h('style', { id: 'round-board-css' }, `
round-board .rw-slider { display: block; margin-bottom: .75rem; }
round-board .rw-paper { display: block; width: 100%; max-width: 36rem; margin: 0 0 .5rem; }
round-board .rw-line { stroke: var(--muted); stroke-width: 1; fill: none; }
round-board .rw-move { stroke: var(--muted); stroke-width: 1; stroke-dasharray: 2 2; }
round-board .rw-weight { fill: none; stroke: var(--text); stroke-width: 1.5; }
round-board .rw-back { fill: var(--accent); }
round-board .rw-zero { fill: var(--bad); }
round-board .rw-small { fill: var(--muted); font-size: 13px; }
round-board td, round-board th { text-align: left; padding: .2rem 1.25rem .2rem 0; font-variant-numeric: tabular-nums; }`));
}
if (!customElements.get('round-board')) customElements.define('round-board', RoundBoard);
window.LA.flows.register('weight-to-code', weightToCode);
