// "Project: a classifier, trained and debugged" lesson: the <digit-desk> and the flow "one-picture-step".
// The logic is a copy of code/_lib/digit_lab.py: change both together. The network is trained here, on every change.

/* ---------- logic: start ---------- */

const STROKES = {
  0: [[[0.5, 0.06], [0.28, 0.16], [0.2, 0.5], [0.28, 0.84], [0.5, 0.94], [0.72, 0.84], [0.8, 0.5], [0.72, 0.16], [0.5, 0.06]]],
  1: [[[0.34, 0.26], [0.56, 0.07], [0.56, 0.94]]],
  2: [[[0.22, 0.27], [0.4, 0.07], [0.66, 0.1], [0.75, 0.31], [0.55, 0.58], [0.22, 0.93], [0.8, 0.93]]],
  3: [[[0.25, 0.12], [0.55, 0.06], [0.74, 0.25], [0.48, 0.47], [0.76, 0.69], [0.55, 0.94], [0.22, 0.86]]],
  4: [[[0.6, 0.95], [0.6, 0.07], [0.2, 0.65], [0.82, 0.65]]],
  5: [[[0.75, 0.08], [0.31, 0.08], [0.27, 0.45], [0.6, 0.42], [0.77, 0.67], [0.58, 0.93], [0.23, 0.87]]],
  6: [[[0.66, 0.07], [0.36, 0.35], [0.25, 0.7], [0.48, 0.94], [0.74, 0.74], [0.55, 0.52], [0.28, 0.66]]],
  7: [[[0.22, 0.09], [0.78, 0.09], [0.45, 0.95]]],
  8: [[[0.5, 0.48], [0.28, 0.28], [0.5, 0.06], [0.72, 0.28], [0.5, 0.48], [0.24, 0.73], [0.5, 0.95], [0.76, 0.73], [0.5, 0.48]]],
  9: [[[0.72, 0.3], [0.5, 0.07], [0.27, 0.28], [0.48, 0.5], [0.72, 0.3], [0.66, 0.95]]],
};
const HABITS = {
  1: [[[0.52, 0.07], [0.5, 0.94]]],
  4: [[[0.27, 0.08], [0.23, 0.56], [0.8, 0.56]], [[0.66, 0.08], [0.63, 0.95]]],
  7: [[[0.22, 0.09], [0.78, 0.09], [0.45, 0.95]], [[0.36, 0.5], [0.74, 0.5]]],
};
function dice(seed) {
  let state = seed;
  return () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
}
function far(x, y, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy + 1e-12)));
  return Math.sqrt((x - a[0] - t * dx) ** 2 + (y - a[1] - t * dy) ** 2);
}
function paint(strokes, pen) {
  const pieces = strokes.flatMap((stroke) => stroke.slice(1).map((b, i) => [stroke[i], b]));
  return Array.from({ length: 64 }, (_, at) => {
    const ink = 1 + pen - Math.min(...pieces.map(([a, b]) => far((at % 8) + 0.5, Math.floor(at / 8) + 0.5, a, b)));
    return Math.floor(9 * Math.max(0, Math.min(1, ink)) + 0.5) / 9;
  });
}
function writeDigits(writer, times = 2) {
  const roll = dice(writer * 7919 + 13);
  for (let i = 0; i < 3; i += 1) roll();
  const slant = 0.5 * roll() - 0.25;
  const width = 0.72 + 0.36 * roll();
  const tall = 0.82 + 0.22 * roll();
  const pen = 0.1 + 0.4 * roll();
  const wobble = 0.02 + 0.07 * roll();
  const habit = {};
  for (const digit of [1, 4, 7]) habit[digit] = roll() < 0.4;
  const made = [];
  for (let n = 0; n < times; n += 1) {
    for (let digit = 0; digit < 10; digit += 1) {
      const turn = 0.3 * roll() - 0.15;
      const right = 1.4 * roll() - 0.7;
      const down = 1.2 * roll() - 0.6;
      const c = Math.cos(turn);
      const s = Math.sin(turn);
      const strokes = (habit[digit] ? HABITS : STROKES)[digit].map((stroke) => stroke.map(([px, py]) => {
        let x = (px - 0.5 + wobble * (2 * roll() - 1)) * width;
        const y = (py - 0.5 + wobble * (2 * roll() - 1)) * tall;
        x -= slant * y;
        return [4 + 7 * (c * x - s * y) + right, 4 + 7 * (s * x + c * y) + down];
      }));
      made.push({ image: paint(strokes, pen), digit, writer });
    }
  }
  return made;
}
const many = (from, to) => Array.from({ length: to - from }, (_, i) => writeDigits(from + i)).flat();

function newNet(hidden, seed = 1) {
  const roll = dice(seed * 7919 + 1);
  const size = 1 / Math.sqrt(64);
  const some = (rows, n) => Array.from({ length: rows }, () => Array.from({ length: n }, () => size * (2 * roll() - 1)));
  return { W: some(hidden, 64), B: Array(hidden).fill(0), V: some(10, hidden), C: Array(10).fill(0) };
}
function forward(net, image) {
  const hidden = net.W.map((w, j) => {
    let z = net.B[j];
    for (let i = 0; i < 64; i += 1) if (image[i]) z += w[i] * image[i];
    return z > 0 ? z : 0;
  });
  const scores = net.V.map((row, k) => { let t = 0; for (let j = 0; j < hidden.length; j += 1) t += row[j] * hidden[j]; return t + net.C[k]; });
  const top = Math.max(...scores);
  const powers = scores.map((s) => Math.exp(s - top));
  const total = powers.reduce((a, b) => a + b, 0);
  return { hidden, p: powers.map((v) => v / total) };
}
function learnOne(net, image, digit, rate) {
  const { hidden, p } = forward(net, image);
  const back = hidden.map(() => 0);
  p.forEach((q, k) => {
    const d = q - (k === digit ? 1 : 0);
    const row = net.V[k];
    hidden.forEach((v, j) => { if (v) { back[j] += d * row[j]; row[j] -= rate * d * v; } });
    net.C[k] -= rate * d;
  });
  hidden.forEach((v, j) => {
    if (!v) return;
    const d = rate * back[j];
    for (let i = 0; i < 64; i += 1) if (image[i]) net.W[j][i] -= d * image[i];
    net.B[j] -= d;
  });
}
function train(net, examples, rounds, rate = 0.1, seed = 1) {
  const roll = dice(seed * 104729 + 7);
  for (let k = 0; k < rounds; k += 1) {
    const items = [...examples];
    for (let i = items.length - 1; i > 0; i -= 1) {
      const j = Math.floor(roll() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    for (const e of items) learnOne(net, e.image, e.digit, rate * (1 - k / rounds));
  }
  return net;
}
const best = (p) => p.indexOf(Math.max(...p));
const share = (net, examples) => examples.filter((e) => best(forward(net, e.image).p) === e.digit).length / examples.length;

/* ---------- logic: end ---------- */

const WRITERS = [5, 10, 20, 40, 80, 120];
const NEURONS = [2, 4, 8, 16, 32];
const ROUNDS = [1, 2, 4, 8, 12];
let held = null;
const heldOut = () => (held ??= many(31, 51));
const nets = new Map();
/** The network for these settings, trained once and kept. */
function netFor({ writers, neurons, rounds }) {
  const key = `${writers}/${neurons}/${rounds}`;
  if (!nets.has(key)) {
    const examples = many(101, 101 + WRITERS[writers]);
    const net = train(newNet(NEURONS[neurons]), examples, ROUNDS[rounds]);
    nets.set(key, { net, own: share(net, examples), other: share(net, heldOut()), count: examples.length });
  }
  return nets.get(key);
}
const pack = (image) => image.map((v) => Math.round(9 * v)).join('');
const unpack = (text) => [...text].map((c) => Number(c) / 9);
const fresh = () => ({ writers: 2, neurons: 3, rounds: 3, at: 22, picture: pack(heldOut()[22].image), truth: 2 });   // a 2 that is taken for a 3
const pct = (x) => `${(100 * x).toFixed(1)}%`;

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const s = (tag, attrs = {}, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};

const CSS = `
.part > digit-desk { max-width: var(--wide); clear: right; }
digit-desk { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
digit-desk p { margin: 0; }
digit-desk .dd-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1.5rem; padding: var(--box); }
digit-desk .dd-side { display: grid; gap: 1rem; align-content: start; min-width: 0; }
digit-desk .dd-label { display: block; color: var(--muted); font-size: .875rem; line-height: 1.45; }
digit-desk .dd-buttons { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
digit-desk input[type=range] { width: 100%; }
digit-desk svg { display: block; width: 100%; height: auto; }
digit-desk .dd-pad { max-width: 260px; touch-action: none; cursor: crosshair; border-radius: 6px; }
digit-desk .dd-pad:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
digit-desk .dd-paper { fill: var(--bg); stroke: var(--line); }
digit-desk .dd-ink { fill: var(--text); pointer-events: none; }
digit-desk .dd-here { fill: none; stroke: none; pointer-events: none; }
digit-desk .dd-pad:focus-visible .dd-here { stroke: var(--accent); stroke-width: 2; }
digit-desk .dd-bars text { fill: var(--muted); font: 400 13px var(--mono); }
digit-desk .dd-bars .on { fill: var(--text); }
digit-desk .dd-bars rect { fill: var(--muted); }
digit-desk .dd-bars rect.on { fill: var(--accent); }
digit-desk .dd-read { padding: .8rem .9rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .9375rem/1.7 var(--mono); }
digit-desk select { font: inherit; color: inherit; background: var(--bg); border: 1px solid var(--line); border-radius: 6px; padding: .3rem .4rem; }
@container (max-width: 640px) { digit-desk .dd-body { grid-template-columns: minmax(0, 1fr); } }`;

const CELL = 32;

class DigitDesk extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('digit-desk-css')) document.head.append(h('style', { id: 'digit-desk-css' }, CSS));
    const uid = `dd-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = fresh();
    this.cursor = 27;

    this.sliders = [['writers', 'Writers to learn from:', WRITERS], ['neurons', 'Hidden neurons:', NEURONS], ['rounds', 'Rounds:', ROUNDS]].map(([key, text, values]) => {
      const input = h('input', { id: `${uid}-${key}`, type: 'range', min: 0, max: values.length - 1, step: 1,
        oninput: () => { shown.textContent = String(values[input.value]); },
        onchange: () => { this.state[key] = Number(input.value); this.changed(); } });
      const shown = h('output', { for: input.id });
      return { key, values, input, shown, row: h('div', {}, h('label', { class: 'dd-label', for: input.id }, text, ' ', shown), input) };
    });
    this.scores = h('div', { class: 'dd-read', role: 'status' });

    this.pad = s('svg', { class: 'dd-pad', viewBox: `0 0 ${8 * CELL} ${8 * CELL}`, tabindex: 0, role: 'application', 'aria-label': 'Picture of 8 by 8 pixels. Draw with the pointer, or move with the arrow keys and press Space to add or remove ink.' });
    this.inks = Array.from({ length: 64 }, (_, i) => {
      const at = { x: (i % 8) * CELL, y: Math.floor(i / 8) * CELL, width: CELL, height: CELL };
      this.pad.append(s('rect', { class: 'dd-paper', ...at }));
      return s('rect', { class: 'dd-ink', ...at });
    });
    this.here = s('rect', { class: 'dd-here', width: CELL - 2, height: CELL - 2 });
    this.pad.append(...this.inks, this.here);
    this.pad.addEventListener('pointerdown', (e) => { this.drawing = true; this.pad.setPointerCapture(e.pointerId); this.ink(e); });
    this.pad.addEventListener('pointermove', (e) => { if (this.drawing) this.ink(e); });
    const stop = () => { if (this.drawing) { this.drawing = false; this.changed(); } };
    this.pad.addEventListener('pointerup', stop);
    this.pad.addEventListener('pointercancel', stop);
    this.pad.addEventListener('keydown', (e) => this.key(e));

    this.truth = h('select', { id: `${uid}-truth`, onchange: () => { this.state.truth = Number(this.truth.value); this.changed(); } },
      ...Array.from({ length: 10 }, (_, d) => h('option', { value: d }, String(d))));
    this.bars = s('svg', { class: 'dd-bars', viewBox: '0 0 300 232', role: 'img' });
    this.said = h('p', { role: 'status' });
    const button = (text, act) => h('button', { type: 'button', class: 'btn', onclick: () => { act(); this.changed(); } }, text);
    this.append(h('div', { class: 'dd-body' },
      h('div', { class: 'dd-side' }, ...this.sliders.map((x) => x.row), this.scores,
        h('p', { class: 'dd-label' }, 'Each writer gives 20 pictures. The 400 held-out pictures are by 20 other writers.'),
        this.bars, this.said),
      h('div', { class: 'dd-side' }, this.pad,
        h('div', { class: 'dd-buttons' },
          button('Next picture', () => this.load((this.state.at + 1) % 400)),
          button('Next mistake', () => this.nextMistake()),
          button('Clear', () => { this.state.picture = '0'.repeat(64); })),
        h('div', { class: 'dd-buttons', role: 'group', 'aria-label': 'Move the picture by one pixel' },
          ...[['← Left', -1, 0], ['Right →', 1, 0], ['↑ Up', 0, -1], ['↓ Down', 0, 1]].map(([t, x, y]) => button(t, () => this.move(x, y)))),
        h('div', { class: 'dd-buttons' }, h('label', { class: 'dd-label', for: `${uid}-truth` }, 'The picture shows a'), this.truth))));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  load(at) {
    const e = heldOut()[at];
    Object.assign(this.state, { at, picture: pack(e.image), truth: e.digit });
  }

  nextMistake() {
    const { net } = netFor(this.state);
    for (let i = 1; i <= 400; i += 1) {
      const at = (this.state.at + i) % 400;
      const e = heldOut()[at];
      if (best(forward(net, e.image).p) !== e.digit) { this.load(at); return; }
    }
  }

  move(right, down) {
    const old = this.state.picture;
    this.state.picture = Array.from({ length: 64 }, (_, i) => {
      const x = (i % 8) - right;
      const y = Math.floor(i / 8) - down;
      return x >= 0 && x < 8 && y >= 0 && y < 8 ? old[8 * y + x] : '0';
    }).join('');
  }

  setInk(i, v) { this.state.picture = this.state.picture.slice(0, i) + v + this.state.picture.slice(i + 1); }

  ink(e) {
    const box = this.pad.getBoundingClientRect();
    const x = Math.floor((8 * (e.clientX - box.left)) / box.width);
    const y = Math.floor((8 * (e.clientY - box.top)) / box.height);
    if (x < 0 || x > 7 || y < 0 || y > 7) return;
    this.cursor = 8 * y + x;
    this.setInk(this.cursor, '9');
    this.drawPicture();
  }

  key(e) {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (step) {
      const x = Math.min(7, Math.max(0, (this.cursor % 8) + step[0]));
      const y = Math.min(7, Math.max(0, Math.floor(this.cursor / 8) + step[1]));
      this.cursor = 8 * y + x;
      this.drawPicture();
    } else if (e.key === ' ') {
      this.setInk(this.cursor, this.state.picture[this.cursor] === '0' ? '9' : '0');
      this.changed();
    } else return;
    e.preventDefault();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  drawPicture() {
    this.inks.forEach((r, i) => r.setAttribute('fill-opacity', (Number(this.state.picture[i]) / 9).toFixed(3)));
    this.here.setAttribute('x', (this.cursor % 8) * CELL + 1);
    this.here.setAttribute('y', Math.floor(this.cursor / 8) * CELL + 1);
  }

  draw() {
    const { state } = this;
    for (const { key, values, input, shown } of this.sliders) {
      input.value = state[key];
      shown.textContent = String(values[state[key]]);
      input.setAttribute('aria-valuetext', shown.textContent);
    }
    this.truth.value = String(state.truth);
    this.drawPicture();
    const { net, own, other, count } = netFor(state);
    this.scores.replaceChildren(h('div', {}, `own ${count} pictures: ${pct(own)}`), h('div', {}, `400 held-out pictures: ${pct(other)}`));
    const { p } = forward(net, unpack(state.picture));
    const top = best(p);
    this.bars.replaceChildren(...p.flatMap((q, d) => [
      s('text', { x: 4, y: 17 + d * 23, class: d === top ? 'on' : '' }, String(d)),
      s('rect', { x: 24, y: 5 + d * 23, width: Math.max(1, 200 * q).toFixed(1), height: 15, rx: 2, class: d === top ? 'on' : '' }),
      s('text', { x: 296, y: 17 + d * 23, 'text-anchor': 'end', class: d === top ? 'on' : '' }, pct(q)),
    ]));
    this.bars.setAttribute('aria-label', `The network gives ${top} the most: ${pct(p[top])}.`);
    this.said.textContent = `It says ${top}. ${top === state.truth ? 'Right.' : `Wrong: it is a ${state.truth}.`}`;
  }
}

/* ---------- flow: one-picture-step ---------- */

function onePictureStep(input) {
  const state = input ? JSON.parse(input) : fresh();
  const { net } = netFor(state);
  const image = unpack(state.picture);
  const { truth } = state;
  const { hidden, p } = forward(net, image);
  const after = JSON.parse(JSON.stringify(net));
  learnOne(after, image, truth, 0.01);
  const q = forward(after, image).p;
  const live = hidden.filter((v) => v > 0).length;
  const inked = image.filter((v) => v > 0).length;
  const loss = -Math.log(Math.max(p[truth], 1e-12));
  const two = (v) => v.toFixed(2).replace('-', '−');
  const signed = (v) => (v >= 0 ? `+${two(v)}` : two(v));

  // stage 0 picture, 1 hidden neurons, 2 probabilities, 3 blame, 4 after the step
  const draw = (stage) => (layer, api) => {
    const left = api.narrow ? 6 : 40;
    const cell = api.narrow ? 12 : 16;
    const pic = api.g({ 'data-id': 'pic' });
    image.forEach((v, i) => pic.append(s('rect', { x: left + (i % 8) * cell, y: 34 + Math.floor(i / 8) * cell, width: cell, height: cell, fill: 'var(--text)', 'fill-opacity': (0.06 + 0.94 * v).toFixed(3) })));
    api.text('tp', left, 22, `it is a ${truth}`, { size: 14, muted: true });
    if (stage < 1) return;
    const dot = api.narrow ? 12 : 16;
    const y0 = 34 + 8 * cell + 34;
    api.text('th', left, y0 - 12, `${live} of ${hidden.length} answer`, { size: 14, muted: true });
    const most = Math.max(...hidden, 1e-9);
    hidden.forEach((v, j) => layer.append(s('rect', { 'data-id': `n${j}`, x: left + (j % 8) * dot, y: y0 + Math.floor(j / 8) * dot, width: dot - 2, height: dot - 2, rx: 3, fill: 'var(--accent)', 'fill-opacity': (0.1 + (0.9 * v) / most).toFixed(3) })));
    if (stage < 2) return;
    const x0 = api.narrow ? 128 : 330;
    const wide = api.narrow ? 100 : 210;
    const now = stage === 4 ? q : p;
    api.text('tb', x0, 22, stage === 4 ? 'shares after the step' : stage === 3 ? 'share, and push' : 'shares', { size: 14, muted: true });
    now.forEach((v, d) => {
      const y = 34 + d * 25;
      api.text(`d${d}`, x0, y + 13, String(d), { mono: true, size: 14, on: d === truth });
      layer.append(s('rect', { 'data-id': `b${d}`, x: x0 + 16, y, width: Math.max(1, wide * v).toFixed(1), height: 16, rx: 2, fill: d === truth ? 'var(--accent)' : 'var(--muted)' }));
      const t = stage === 3 ? signed((d === truth ? 1 : 0) - v) : two(v);
      api.text(`v${d}`, api.narrow ? 354 : x0 + 320, y + 13, stage === 3 ? `${two(v)}  ${t}` : t, { mono: true, size: 13, anchor: 'end', on: d === truth });
    });
  };
  const shares = Object.fromEntries(p.map((v, d) => [d, Number(v.toFixed(4))]));
  return {
    height: 300,
    steps: [
      { caption: `The picture is 64 numbers, ${inked} of them above 0.`, why: 'Paper is 0 and adds nothing to any sum.', render: draw(0), data: { numbers: 64, 'with ink': inked } },
      { caption: `${hidden.length} hidden neurons look at it. ${live} of them answer.`, why: 'The others have a sum below 0, so ReLU makes them 0. They will not learn from this picture.', render: draw(1), data: { answering: live } },
      { caption: `Ten scores, made into shares by softmax. The largest: ${best(p)}.`, why: `The right digit, ${truth}, has ${two(p[truth])}. The loss is −ln ${p[truth].toFixed(4)} = ${two(loss)}.`, render: draw(2), data: { shares } },
      {
        caption: 'The push for each score: what it should be, minus what it is.', why: `The score of ${truth} is pushed up, all others down. The pushes add up to 0.`, render: draw(3), data: { shares },
        ask: { q: `The share of ${truth} is ${two(p[truth])} and should be 1. How hard is its score pushed up (1 − share)?`, kind: 'number', accept: Number((1 - p[truth]).toFixed(2)), tolerance: 0.011, reveal: `1 − ${two(p[truth])} = ${two(1 - p[truth])}. The surer the network already is, the less it learns.` },
      },
      { caption: `One step at rate 0.01: the share of ${truth} goes from ${two(p[truth])} to ${two(q[truth])}.`, why: 'Training is this step, thousands of times, on one picture after another.', render: draw(4), data: { before: Number(p[truth].toFixed(4)), after: Number(q[truth].toFixed(4)) } },
    ],
  };
}

if (!customElements.get('digit-desk')) customElements.define('digit-desk', DigitDesk);
window.LA.flows.register('one-picture-step', onePictureStep);
