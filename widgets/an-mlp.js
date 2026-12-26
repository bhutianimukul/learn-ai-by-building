// "A multi-layer perceptron" lesson: the <mlp-bench> and the flow "mlp-pass".
// The arithmetic is a copy of code/_lib/small_mlp.py. If that file changes, change this copy too.

/* ---------- the network (copied) ---------- */

export function* randoms(seed) {
  let state = seed * 7919 + 1;
  for (;;) { state = (state * 16807) % 2147483647; yield state / 2147483647; }
}
export function moons(n = 100, noise = 0.15, seed = 1) {
  const r = randoms(seed);
  const next = () => r.next().value;
  const points = [];
  const labels = [];
  for (let i = 0; i < n; i += 1) {
    const angle = Math.PI * next();
    const [x, y] = i % 2 === 0 ? [Math.cos(angle), Math.sin(angle)] : [1 - Math.cos(angle), 0.5 - Math.sin(angle)];
    points.push([x + noise * (2 * next() - 1), y + noise * (2 * next() - 1)]);
    labels.push(i % 2);
  }
  return [points, labels];
}
const relu = (z) => (z > 0 ? z : 0);
const same = (z) => z;
export const sigmoid = (z) => (z < 0 ? Math.exp(z) / (1 + Math.exp(z)) : 1 / (1 + Math.exp(-z)));
const score = (x, w, b) => x.reduce((sum, xi, i) => sum + xi * w[i], 0) + b;
const layer = (x, W, B, f) => W.map((w, j) => f(score(x, w, B[j])));
export function newNet(hidden, seed = 1) {
  const r = randoms(seed);
  const next = () => 2 * r.next().value - 1;
  return { W: Array.from({ length: hidden }, () => [next(), next()]), B: Array(hidden).fill(0), v: Array.from({ length: hidden }, next), c: 0 };
}
export const predict = (net, x, bend = true) => sigmoid(score(layer(x, net.W, net.B, bend ? relu : same), net.v, net.c));
export const loss = (net, points, labels, bend = true) => points.reduce((sum, x, i) => sum + (predict(net, x, bend) - labels[i]) ** 2, 0) / points.length;
export const correct = (net, points, labels, bend = true) => points.filter((x, i) => (predict(net, x, bend) > 0.5) === Boolean(labels[i])).length;
export function backward(net, points, labels, bend = true) {
  const n = net.v.length;
  const g = { W: net.W.map(() => [0, 0]), B: Array(n).fill(0), v: Array(n).fill(0), c: 0 };
  points.forEach((x, k) => {
    const z = layer(x, net.W, net.B, same);
    const hid = bend ? z.map(relu) : z;
    const out = sigmoid(score(hid, net.v, net.c));
    const blame = (2 * (out - labels[k]) * out * (1 - out)) / points.length;
    g.c += blame;
    for (let j = 0; j < n; j += 1) {
      g.v[j] += blame * hid[j];
      const mine = blame * net.v[j] * (z[j] > 0 || !bend ? 1 : 0);
      g.B[j] += mine;
      g.W[j][0] += mine * x[0];
      g.W[j][1] += mine * x[1];
    }
  });
  return g;
}
export function train(net, points, labels, steps, rate, bend = true) {
  let now = net;
  for (let i = 0; i < steps; i += 1) {
    const g = backward(now, points, labels, bend);
    now = {
      W: now.W.map((ws, j) => ws.map((w, k) => w - rate * g.W[j][k])),
      B: now.B.map((b, j) => b - rate * g.B[j]),
      v: now.v.map((v, j) => v - rate * g.v[j]),
      c: now.c - rate * g.c,
    };
  }
  return now;
}

/* ---------- the two data sets ---------- */

const DATA = {
  xor: { button: 'XOR', set: [[[0, 0], [0, 1], [1, 0], [1, 1]], [0, 1, 1, 0]], rate: 1, x: [-0.5, 1.5], y: [-0.5, 1.5] },
  moons: { button: 'Two moons', set: moons(), rate: 3, x: [-1.5, 2.5], y: [-1.2, 1.7] },
};
const WIDTHS = [1, 2, 4, 8, 16];
const START = { data: 'xor', hidden: 4, seed: 1, bend: true, steps: 0, at: 1 };
const fresh = (over = {}) => { const st = { ...START, ...over }; return { ...st, net: newNet(st.hidden, st.seed) }; };

/* ---------- small helpers ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const s = (tag, attrs = {}) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};
/** A number with `d` decimals, a real minus sign, and never "-0". */
const num = (x, d = 2) => {
  const t = x.toFixed(d);
  return (Number(t) === 0 ? (0).toFixed(d) : t).replace('-', '−');
};
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const CSS = `
.part > mlp-bench { max-width: var(--wide); clear: right; }
mlp-bench { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
mlp-bench p { margin: 0; }
mlp-bench section { padding: var(--box); }
mlp-bench section + section { border-top: 1px solid var(--line); }
mlp-bench .mb-two { display: grid; grid-template-columns: minmax(0, 1fr) 20rem; gap: 1.5rem; align-items: start; }
mlp-bench .mb-label { display: block; margin: 0 0 .4rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
mlp-bench .mb-group { margin-bottom: 1.1rem; }
mlp-bench .mb-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
mlp-bench .btn[aria-pressed=true] { border-color: var(--text); background: var(--line); }
mlp-bench .mb-check { display: flex; align-items: center; gap: .6rem; min-height: 2.5rem; margin-bottom: 1.1rem; line-height: 1.4; }
mlp-bench .mb-check input { width: 1.15rem; height: 1.15rem; margin: 0; flex: none; }
mlp-bench .mb-sum { margin-top: 1rem; font-weight: 600; line-height: 1.5; }
mlp-bench input[type=range] { display: block; width: 100%; min-height: 2rem; margin: 0; }
mlp-bench svg { display: block; width: 100%; max-width: 20rem; height: auto; }
.mb-side { fill: var(--line); } .mb-frame { fill: none; stroke: var(--control); }
.mb-dot { stroke: var(--text); stroke-width: 1.5; } .mb-dot.one { fill: var(--text); } .mb-dot.zero { fill: var(--bg); } .mb-dot.wrong { stroke: var(--bad); stroke-width: 2.5; }
.mb-at { fill: none; stroke: var(--accent); stroke-width: 2.5; }
@container (max-width: 660px) { mlp-bench .mb-two { grid-template-columns: minmax(0, 1fr); } }`;

/* ---------- <mlp-bench> ---------- */

const [SIZE, CELLS] = [300, 60];

/** One path that covers every grid cell where the network says 1, row by row. */
export function yesArea(net, bend, { x, y }) {
  const cell = SIZE / CELLS;
  let d = '';
  for (let r = 0; r < CELLS; r += 1) {
    const yy = y[1] - ((r + 0.5) / CELLS) * (y[1] - y[0]);
    let from = -1;
    for (let c = 0; c <= CELLS; c += 1) {
      const yes = c < CELLS && predict(net, [x[0] + ((c + 0.5) / CELLS) * (x[1] - x[0]), yy], bend) > 0.5;
      if (yes && from < 0) from = c;
      if (!yes && from >= 0) { d += `M${from * cell} ${r * cell}H${c * cell}V${(r + 1) * cell}H${from * cell}Z`; from = -1; }
    }
  }
  return d;
}

const Base = globalThis.HTMLElement ?? class {};
class MlpBench extends Base {
  connectedCallback() {
    if (this.state) return;
    const uid = `mb-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = fresh();
    const button = (label, onclick, cls = 'btn') => h('button', { type: 'button', class: cls, onclick }, label);
    const restart = (over) => { const { data, hidden, seed, bend, at } = this.state; this.state = fresh({ data, hidden, seed, bend, at, ...over }); this.changed(); };

    this.dataButtons = Object.entries(DATA).map(([key, { button: label }]) => {
      const b = button(label, () => restart({ data: key, at: key === 'xor' ? 1 : 0 }));
      b.key = key;
      return b;
    });
    this.widthButtons = WIDTHS.map((n) => {
      const b = button(String(n), () => restart({ hidden: n }));
      b.n = n;
      return b;
    });
    this.bend = h('input', { type: 'checkbox', id: `${uid}-bend`, onchange: () => restart({ bend: this.bend.checked }) });
    this.pick = h('input', { type: 'range', id: `${uid}-at`, min: 0, step: 1, oninput: () => { this.state.at = Number(this.pick.value); this.changed(false); } });
    this.picked = h('span', { class: 'mb-label', role: 'status' });
    this.plot = s('svg', { viewBox: `0 0 ${SIZE} ${SIZE}`, role: 'img' });
    this.area = s('path', { class: 'mb-side' });
    this.dots = s('g');
    this.plot.append(this.area, s('rect', { class: 'mb-frame', x: 0.5, y: 0.5, width: SIZE - 1, height: SIZE - 1 }), this.dots);
    this.sum = h('p', { class: 'mb-sum', role: 'status' });

    this.append(
      h('section', { 'aria-label': 'The network' },
        h('div', { class: 'mb-two' },
          h('div', {},
            h('div', { class: 'mb-group' }, h('span', { class: 'mb-label' }, 'Data'), h('div', { class: 'mb-buttons', role: 'group', 'aria-label': 'Data' }, ...this.dataButtons)),
            h('div', { class: 'mb-group' }, h('span', { class: 'mb-label' }, 'Hidden neurons'), h('div', { class: 'mb-buttons', role: 'group', 'aria-label': 'Hidden neurons' }, ...this.widthButtons)),
            h('div', { class: 'mb-check' }, this.bend, h('label', { for: this.bend.id }, 'Activation (ReLU) in the hidden layer')),
            h('div', { class: 'mb-buttons' },
              button('Train 100 steps', () => this.learn(100), 'btn primary'),
              button('New random start', () => restart({ seed: this.state.seed + 1 })),
              button('Reset', () => { this.state = fresh(); this.changed(); }, 'btn ghost')),
            this.sum),
          h('div', {}, this.plot, h('p', { class: 'mb-label', style: 'margin-top:.5rem' }, 'Grey: the network says 1. Filled dot: 1 is wanted. Red edge: wrong. Yellow ring: the point the player follows.')))),
      h('section', { 'aria-label': 'The point for the player' },
        h('label', { class: 'mb-label', for: this.pick.id }, 'Which point should the player below follow?'), this.pick, this.picked));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  learn(steps) {
    const { data, net, bend } = this.state;
    this.state.net = train(net, ...DATA[data].set, steps, DATA[data].rate, bend);
    this.state.steps += steps;
    this.changed();
  }

  changed(area = true) {
    this.draw(area);
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw(area = true) {
    const { data, hidden, seed, bend, steps, at, net } = this.state;
    const { set: [points, labels], x, y } = DATA[data];
    this.dataButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.key === data)));
    this.widthButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.n === hidden)));
    this.bend.checked = bend;
    this.pick.max = points.length - 1;
    this.pick.value = at;
    this.picked.textContent = `Point ${at + 1} of ${points.length}: (${points[at].map((v) => num(v)).join(', ')}), wanted ${labels[at]}.`;
    if (area) this.area.setAttribute('d', yesArea(net, bend, DATA[data]));
    const px = (v) => ((v - x[0]) / (x[1] - x[0])) * SIZE;
    const py = (v) => ((y[1] - v) / (y[1] - y[0])) * SIZE;
    const r = data === 'xor' ? 9 : 4.5;
    this.dots.replaceChildren(
      ...points.map((p, i) => s('circle', { class: `mb-dot ${labels[i] ? 'one' : 'zero'}${(predict(net, p, bend) > 0.5) === Boolean(labels[i]) ? '' : ' wrong'}`, cx: px(p[0]), cy: py(p[1]), r })),
      s('circle', { class: 'mb-at', cx: px(points[at][0]), cy: py(points[at][1]), r: r + 5 }));
    const good = correct(net, points, labels, bend);
    this.sum.textContent = `${good} of ${points.length} right. Loss ${num(loss(net, points, labels, bend), 3)}. ${steps} training steps from random start ${seed}. ${4 * hidden + 1} numbers to learn.`;
    this.plot.setAttribute('aria-label', `${plural(points.length, 'point')} and the area where the network says 1. ${good} are on the side they should be.`);
  }
}

/* ---------- flow: mlp-pass ---------- */

export function mlpPass(input) {
  const { data, hidden, bend, at, net } = input ? JSON.parse(input) : fresh();
  const { set: [points, labels] } = DATA[data];
  const [x, want] = [points[at], labels[at]];
  const z = layer(x, net.W, net.B, same);
  const hid = bend ? z.map(relu) : z;
  const parts = hid.map((a, j) => a * net.v[j]);
  const total = score(hid, net.v, net.c);
  const out = sigmoid(total);
  const blame = 2 * (out - want) * out * (1 - out);
  const mine = z.map((zj, j) => blame * net.v[j] * (zj > 0 || !bend ? 1 : 0));

  // With many hidden neurons, draw the four that move the score most. The rest are added up in one line.
  const show = hidden <= 4 ? net.v.map((_, j) => j) : parts.map((p, j) => [Math.abs(p), j]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, 4).map(([, j]) => j).sort((a, b) => a - b);
  const others = hidden - show.length;
  const rest = parts.reduce((sum, p, j) => (show.includes(j) ? sum : sum + p), 0);
  const first = show[0];

  const place = (api) => {
    const n = show.length;
    if (api.narrow) {
      const w = 80;
      const gap = 8;
      const left = (360 - n * w - (n - 1) * gap) / 2;
      return { x: [[70, 8], [190, 8]], xw: 100, hid: show.map((_, i) => [left + i * (w + gap), 108]), hw: w, sum: [90, 230], out: [90, 310], bw: 180 };
    }
    const top = (250 - n * 56) / 2;
    return { x: [[10, 60], [10, 140]], xw: 110, hid: show.map((_, i) => [220, top + i * 56]), hw: 110, sum: [430, 100], out: [590, 100], bw: 120 };
  };
  const draw = (stage, { back = false } = {}) => (group, api) => {
    const P = place(api);
    const down = api.narrow;
    x.forEach((v, i) => api.box(`x${i}`, ...P.x[i], P.xw, 44, num(v), { sub: `input ${i + 1}`, on: stage === 1, k: 'inputs' }));
    if (stage < 2) return;
    show.forEach((j, i) => {
      const [bx, by] = P.hid[i];
      P.x.forEach(([ax, ay], k) => {
        if (down) api.arrow(`i${k}-${i}`, ax + P.xw / 2, ay + 46, bx + P.hw / 2 + (k ? 8 : -8), by - 3, { dim: back });
        else api.arrow(`i${k}-${i}`, ax + P.xw + 2, ay + 22, bx - 3, by + 16 + k * 12, { dim: back });
      });
      const value = back ? num(mine[j], 3) : num(stage === 2 ? z[j] : hid[j]);
      const quiet = stage > 2 && bend && z[j] <= 0;
      api.box(`h${i}`, bx, by, P.hw, 46, value, { sub: back ? 'slope' : `neuron ${j + 1}`, on: (stage === 2 || stage === 3 || back) && !quiet, dim: quiet, k: back ? 'slopes' : 'hidden' });
    });
    if (others) {
      const at2 = down ? [180, 180, 'middle'] : [275, 246, 'middle'];
      api.text('others', at2[0], at2[1], stage < 4 || back ? `and ${others} more` : `and ${others} more, adding ${num(rest)}`, { anchor: at2[2], muted: true });
    }
    if (stage < 4) return;
    const [sx, sy] = P.sum;
    show.forEach((j, i) => {
      const [bx, by] = P.hid[i];
      if (down) api.arrow(`o${i}`, bx + P.hw / 2, by + 48, sx + P.bw / 2 + (i - (show.length - 1) / 2) * 30, sy - 3, { dim: back });
      else api.arrow(`o${i}`, bx + P.hw + 2, by + 23, sx - 3, sy + 24 + (i - (show.length - 1) / 2) * 9, { dim: back });
    });
    api.box('sum', sx, sy, P.bw, 48, back ? num(blame, 3) : num(total), { sub: back ? 'slope' : 'output score', on: stage === 4 || back, k: back ? 'slopes' : 'score' });
    if (stage < 5) return;
    const [ox, oy] = P.out;
    if (down) api.arrow('go', sx + P.bw / 2, sy + 50, ox + P.bw / 2, oy - 3, { dim: back });
    else api.arrow('go', sx + P.bw + 2, sy + 24, ox - 3, oy + 24, { dim: back });
    api.box('out', ox, oy, P.bw, 48, num(out), { sub: `wanted ${want}`, on: stage === 5, k: 'output' });
  };
  const list = (values, d = 3) => values.map((v) => Number(v.toFixed(d)));
  const alive = z.filter((v) => v > 0).length;
  return {
    height: 270,
    steps: [
      { caption: `One point: (${num(x[0])}, ${num(x[1])}). The wanted answer is ${want}.`, render: draw(1), data: { inputs: list(x) } },
      { caption: `Each of the ${plural(hidden, 'hidden neuron')} computes its own score from both inputs.`, why: 'Same inputs, different weights, so different scores.', render: draw(2), data: { inputs: list(x), hidden: list(z) } },
      bend
        ? { caption: 'ReLU: a score below zero becomes 0. The others pass.', why: `${alive} of ${hidden} are above zero for this point.`, render: draw(3), data: { hidden: list(hid) },
          ask: { q: `Neuron ${first + 1} has the score ${num(z[first])}. What does ReLU turn it into?`, kind: 'number', accept: Number(relu(z[first]).toFixed(2)), tolerance: 0.011, reveal: `ReLU keeps the larger of 0 and the score: ${num(relu(z[first]))}.` } }
        : { caption: 'No activation: the scores pass unchanged.', why: 'With this step gone, two layers can only draw one straight line.', render: draw(3), data: { hidden: list(hid) } },
      { caption: 'The output neuron weighs those answers and adds its bias.', why: `Its inputs are the ${plural(hidden, 'number')} from the hidden layer. It never sees the point itself.`, render: draw(4), data: { hidden: list(hid), outputWeights: list(net.v), bias: Number(net.c.toFixed(3)), score: Number(total.toFixed(3)) } },
      { caption: `Sigmoid turns the score into ${num(out)}. Wanted: ${want}.`, why: (out > 0.5) === Boolean(want) ? 'On the right side of 0.5.' : 'On the wrong side of 0.5.', render: draw(5), data: { score: Number(total.toFixed(3)), output: Number(out.toFixed(4)) } },
      { caption: 'Now backwards: how much would this point\'s loss change if each score rose?', why: bend ? 'A neuron that gave 0 gets a slope of 0. For this point it does not learn.' : 'Every neuron gets a share.', render: draw(6, { back: true }), data: { slopes: { output: Number(blame.toFixed(4)), hidden: list(mine, 4) } } },
    ],
  };
}

if (globalThis.document) {
  if (!document.getElementById('mlp-bench-css')) document.head.append(h('style', { id: 'mlp-bench-css' }, CSS));
  if (!customElements.get('mlp-bench')) customElements.define('mlp-bench', MlpBench);
  window.LA.flows.register('mlp-pass', mlpPass);
}
