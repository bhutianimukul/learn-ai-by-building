// "A neuron" lesson: the <neuron-bench> and the flow "neuron-pass".
// The arithmetic is a copy of code/_lib/one_neuron.py. If that file changes, change this copy too.

/* ---------- the neuron (copied) ---------- */

export const CASES = [[0, 0], [0, 1], [1, 0], [1, 1]];
export const GATES = { AND: [0, 0, 0, 1], OR: [0, 1, 1, 1], XOR: [0, 1, 1, 0] };

export const sigmoid = (z) => (z < 0 ? Math.exp(z) / (1 + Math.exp(z)) : 1 / (1 + Math.exp(-z)));
export const score = (x, w, b) => x.reduce((sum, xi, i) => sum + xi * w[i], 0) + b;
export const neuron = (x, w, b) => sigmoid(score(x, w, b));
export const loss = (w, b, targets) => CASES.reduce((sum, x, i) => sum + (neuron(x, w, b) - targets[i]) ** 2, 0) / CASES.length;
export function slopes(w, b, targets, nudge = 1e-4) {
  const numbers = [...w, b];
  const at = (list) => loss(list.slice(0, -1), list.at(-1), targets);
  return numbers.map((_, i) => {
    const [up, down] = [[...numbers], [...numbers]];
    up[i] += nudge;
    down[i] -= nudge;
    return (at(up) - at(down)) / (2 * nudge);
  });
}
export function train(targets, w, b, steps, rate = 2) {
  let numbers = [...w, b];
  for (let s = 0; s < steps; s += 1) {
    const d = slopes(numbers.slice(0, -1), numbers.at(-1), targets);
    numbers = numbers.map((n, i) => n - rate * d[i]);
  }
  return { w: numbers.slice(0, -1), b: numbers.at(-1) };
}
export const right = (w, b, targets) => CASES.filter((x, i) => (score(x, w, b) > 0) === Boolean(targets[i])).length;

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
const s = (tag, attrs = {}, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};
/** A number with `d` decimals, a real minus sign, and never "-0". */
const num = (x, d = 2) => {
  const t = x.toFixed(d);
  return (Number(t) === 0 ? (0).toFixed(d) : t).replace('-', '−');
};
const NAMES = ['w1', 'w2', 'b'];
const LONG = { w1: 'w1, weight of the first input', w2: 'w2, weight of the second input', b: 'b, the bias' };
const START = { gate: 'AND', w: [1, 1], b: -0.5, at: 3, steps: 0 };

const CSS = `
.part > neuron-bench { max-width: var(--wide); clear: right; }
neuron-bench { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
neuron-bench p { margin: 0; }
neuron-bench section { padding: var(--box); }
neuron-bench section + section { border-top: 1px solid var(--line); }
neuron-bench .nb-two { display: grid; grid-template-columns: minmax(0, 1fr) 17rem; gap: 1.5rem; align-items: start; }
neuron-bench .nb-label { display: block; margin: 0 0 .4rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
neuron-bench .nb-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
neuron-bench .btn[aria-pressed=true] { border-color: var(--text); background: var(--line); }
neuron-bench .nb-knob { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 .75rem; margin-top: .8rem; font-size: .9375rem; line-height: 1.4; }
neuron-bench .nb-knob output { font-family: var(--mono); }
neuron-bench .nb-knob input { grid-column: 1 / -1; width: 100%; min-height: 2rem; margin: 0; }
neuron-bench svg.nb-plot { display: block; width: 100%; max-width: 17rem; height: auto; }
neuron-bench table { width: 100%; margin: 0; border-collapse: collapse; font-size: .9375rem; }
neuron-bench :is(th, td) { padding: .35rem .5rem; border-bottom: 1px solid var(--line); text-align: right; font-variant-numeric: tabular-nums; }
neuron-bench :is(th, td):first-child { text-align: left; }
neuron-bench th { color: var(--muted); font-weight: 500; }
neuron-bench .nb-sum { margin-top: .9rem; font-weight: 600; line-height: 1.5; }
neuron-bench .nb-train { margin-top: 1.1rem; }
.nb-side { fill: var(--line); } .nb-frame { fill: none; stroke: var(--control); } .nb-line { stroke: var(--text); stroke-width: 1.5; }
.nb-dot { stroke: var(--text); stroke-width: 2; } .nb-dot.one { fill: var(--text); } .nb-dot.zero { fill: var(--bg); }
.nb-ring { fill: none; stroke: var(--bad); stroke-width: 2.5; } .nb-axis { fill: var(--muted); font: 400 12px var(--mono); }
@container (max-width: 620px) { neuron-bench .nb-two { grid-template-columns: minmax(0, 1fr); } }`;

/* ---------- <neuron-bench> ---------- */

const [LOW, HIGH, SIZE] = [-0.5, 1.5, 240];
const px = (v) => ((v - LOW) / (HIGH - LOW)) * SIZE;
const py = (v) => SIZE - px(v);

/** The corners of the part of the square where the score is above zero. */
export function yesSide(w, b) {
  const corners = [[LOW, LOW], [HIGH, LOW], [HIGH, HIGH], [LOW, HIGH]];
  const out = [];
  corners.forEach((p, i) => {
    const q = corners[(i + 1) % 4];
    const [sp, sq] = [score(p, w, b), score(q, w, b)];
    if (sp > 0) out.push(p);
    if ((sp > 0) !== (sq > 0)) { const t = sp / (sp - sq); out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]); }
  });
  return out;
}

const Base = globalThis.HTMLElement ?? class {};
class NeuronBench extends Base {
  connectedCallback() {
    if (this.state) return;
    const uid = `nb-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = structuredClone(START);
    const button = (label, onclick, cls = 'btn') => h('button', { type: 'button', class: cls, onclick }, label);

    this.gateButtons = Object.keys(GATES).map((gate) => {
      const b = button(gate, () => { this.state.gate = gate; this.state.steps = 0; this.changed(); });
      b.gate = gate;
      return b;
    });
    this.caseButtons = CASES.map(([a, b], i) => button(`${a}, ${b}`, () => { this.state.at = i; this.changed(); }));
    this.knobs = NAMES.map((name, i) => {
      const slider = h('input', { id: `${uid}-${name}`, type: 'range', min: -12, max: 12, step: 0.5,
        oninput: () => {
          if (i < 2) this.state.w[i] = Number(slider.value); else this.state.b = Number(slider.value);
          this.state.steps = 0;
          this.changed();
        } });
      const shown = h('output', { for: slider.id });
      return { slider, shown, row: h('div', { class: 'nb-knob' }, h('label', { for: slider.id }, LONG[name]), shown, slider) };
    });
    this.plot = s('svg', { class: 'nb-plot', viewBox: `0 0 ${SIZE} ${SIZE}`, role: 'img' });
    this.body = h('tbody');
    this.sum = h('p', { class: 'nb-sum', role: 'status' });

    this.append(
      h('section', { 'aria-label': 'The neuron' },
        h('span', { class: 'nb-label' }, 'Which rule should it follow?'),
        h('div', { class: 'nb-buttons', role: 'group', 'aria-label': 'Rule' }, ...this.gateButtons),
        h('div', { class: 'nb-two', style: 'margin-top:1rem' },
          h('div', {}, ...this.knobs.map((k) => k.row),
            h('div', { class: 'nb-buttons nb-train' },
              button('Train 100 steps', () => this.learn(100), 'btn primary'),
              button('Reset', () => { this.state = structuredClone(START); this.changed(); }, 'btn ghost'))),
          h('div', {}, this.plot,
            h('p', { class: 'nb-label', style: 'margin-top:.5rem' }, 'Across: first input. Up: second input. Grey side: the neuron says 1. Filled dot: 1 is wanted. Red ring: wrong.')))),
      h('section', { 'aria-label': 'All four cases' },
        h('table', {}, h('thead', {}, h('tr', {}, ...['inputs', 'wanted', 'score', 'output'].map((t) => h('th', { scope: 'col' }, t)))), this.body),
        this.sum),
      h('section', { 'aria-label': 'The case for the player' },
        h('span', { class: 'nb-label' }, 'Which case should the player below follow?'),
        h('div', { class: 'nb-buttons', role: 'group', 'aria-label': 'Case to follow' }, ...this.caseButtons)));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  learn(steps) {
    const { gate, w, b } = this.state;
    Object.assign(this.state, train(GATES[gate], w, b, steps), { steps: this.state.steps + steps });
    this.changed();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { gate, w, b, at, steps } = this.state;
    const targets = GATES[gate];
    this.gateButtons.forEach((x) => x.setAttribute('aria-pressed', String(x.gate === gate)));
    this.caseButtons.forEach((x, i) => x.setAttribute('aria-pressed', String(i === at)));
    [...w, b].forEach((v, i) => { this.knobs[i].slider.value = v; this.knobs[i].shown.textContent = num(v); });
    const good = CASES.map((x, i) => (score(x, w, b) > 0) === Boolean(targets[i]));
    this.body.replaceChildren(...CASES.map((x, i) => h('tr', {},
      h('td', {}, x.join(', ')), h('td', {}, String(targets[i])), h('td', {}, num(score(x, w, b))),
      h('td', {}, num(neuron(x, w, b)), ' ', h('span', { class: good[i] ? 'ok' : 'bad', role: 'img', 'aria-label': good[i] ? 'right' : 'wrong' }, good[i] ? '✓' : '✗')))));
    const n = good.filter(Boolean).length;
    this.sum.textContent = `${n} of 4 right. Loss ${num(loss(w, b, targets), 3)}${steps ? `, after ${steps} training steps` : ''}.`;

    const corners = yesSide(w, b);
    const edge = corners.filter((p) => Math.abs(score(p, w, b)) < 1e-9);
    this.plot.setAttribute('aria-label', `The four cases on a square. The neuron says 1 on one side of a straight line. ${n} of 4 cases are on the side they should be.`);
    this.plot.replaceChildren(
      s('polygon', { class: 'nb-side', points: corners.map(([a, c]) => `${px(a)},${py(c)}`).join(' ') }),
      s('rect', { class: 'nb-frame', x: 0.5, y: 0.5, width: SIZE - 1, height: SIZE - 1 }),
      ...(edge.length === 2 ? [s('line', { class: 'nb-line', x1: px(edge[0][0]), y1: py(edge[0][1]), x2: px(edge[1][0]), y2: py(edge[1][1]) })] : []),
      ...CASES.flatMap(([a, c], i) => [
        s('circle', { class: `nb-dot ${targets[i] ? 'one' : 'zero'}`, cx: px(a), cy: py(c), r: 8 }),
        ...(good[i] ? [] : [s('circle', { class: 'nb-ring', cx: px(a), cy: py(c), r: 14 })]),
        s('text', { class: 'nb-axis', x: px(a), y: py(c) + 30, 'text-anchor': 'middle' }, `${a},${c}`)]));
  }
}

/* ---------- flow: neuron-pass ---------- */

export function neuronPass(input) {
  const { gate, w, b, at } = input ? JSON.parse(input) : START;
  const targets = GATES[gate];
  const [x, want] = [CASES[at], targets[at]];
  const products = x.map((xi, i) => xi * w[i]);
  const total = score(x, w, b);
  const out = sigmoid(total);
  const d = slopes(w, b, targets);
  const old = [...w, b];
  const next = old.map((v, i) => v - 2 * d[i]);
  const [before, after] = [loss(w, b, targets), loss(next.slice(0, -1), next.at(-1), targets)];

  /** Where the parts sit. Wide: left to right. Narrow: top to bottom. */
  const place = (api) => (api.narrow
    ? { x: [[8, 8], [126, 8]], p: [[8, 92], [126, 92]], b: [244, 92], w: 108, sum: [90, 176], out: [90, 260], bw: 180 }
    : { x: [[10, 20], [10, 90]], p: [[170, 20], [170, 90]], b: [170, 160], w: 130, sum: [370, 90], out: [560, 90], bw: 150 });
  const upTo = (stage) => (layer, api) => {
    const P = place(api);
    const down = api.narrow;
    x.forEach((xi, i) => {
      api.box(`x${i}`, ...P.x[i], P.w, 48, `x${i + 1} = ${xi}`, { on: stage === 1, k: 'inputs' });
      if (stage < 2) return;
      const [[ax, ay], [bx, by]] = [P.x[i], P.p[i]];
      if (down) api.arrow(`m${i}`, ax + P.w / 2, ay + 50, bx + P.w / 2, by - 3, {});
      else api.arrow(`m${i}`, ax + P.w + 2, ay + 24, bx - 3, by + 24, {});
      api.box(`p${i}`, bx, by, P.w, 48, num(products[i]), { sub: `${xi} × ${num(w[i])}`, on: stage === 2, k: 'products' });
    });
    if (stage < 3) return;
    api.box('b', ...P.b, P.w, 48, num(b), { sub: 'bias', on: stage === 3, k: 'bias' });
    const [sx, sy] = P.sum;
    [...P.p, P.b].forEach(([bx, by], i) => {
      if (down) api.arrow(`a${i}`, bx + P.w / 2, by + 50, sx + 50 + i * 40, sy - 3, {});
      else api.arrow(`a${i}`, bx + P.w + 2, by + 24, sx - 3, sy + 14 + i * 10, {});
    });
    api.box('sum', sx, sy, P.bw, 48, num(total), { sub: 'score', on: stage === 3, k: 'score' });
    if (stage < 4) return;
    const [ox, oy] = P.out;
    if (down) api.arrow('go', sx + P.bw / 2, sy + 50, ox + P.bw / 2, oy - 3, { label: 'sigmoid', lx: 12, ly: 4, anchor: 'start' });
    else api.arrow('go', sx + P.bw + 2, sy + 24, ox - 3, oy + 24, { });
    if (!down) api.text('go-name', 545, 80, 'sigmoid', { anchor: 'middle', muted: true });
    api.box('out', ox, oy, P.bw, 48, num(out), { sub: 'output', on: stage === 4, k: 'output' });
    if (stage < 5) return;
    const [tx, ty] = down ? [180, 336] : [635, 168];
    api.text('want', tx, ty, `wanted ${want}`, { anchor: 'middle', k: 'wanted' });
    api.text('miss', tx, ty + 24, `miss² = ${num((out - want) ** 2, 3)}`, { anchor: 'middle', on: true, k: 'miss' });
  };
  const table = (moved) => (layer, api) => {
    const [x0, cw, gap] = api.narrow ? [8, 108, 10] : [120, 150, 15];
    NAMES.forEach((name, i) => {
      const cx = x0 + i * (cw + gap);
      api.text(`n${i}`, cx + cw / 2, 24, name, { anchor: 'middle', muted: true });
      api.box(`o${i}`, cx, 36, cw, 46, num(moved ? next[i] : old[i], 3), { on: moved, k: 'numbers' });
      api.text(`s${i}`, cx + cw / 2, 112, `slope ${num(d[i], 3)}`, { anchor: 'middle', k: 'slopes' });
      api.text(`d${i}`, cx + cw / 2, 136, Math.abs(d[i]) < 0.0005 ? 'stay' : d[i] > 0 ? 'move down' : 'move up', { anchor: 'middle', on: true });
    });
    const mid = api.narrow ? 180 : 360;
    api.text('loss', mid, 180, moved ? `loss ${num(before, 4)} → ${num(after, 4)}` : `loss ${num(before, 4)}`, { anchor: 'middle', on: moved, k: 'loss' });
  };
  const shown = (list, p = 4) => list.map((v) => Number(v.toFixed(p)));
  return {
    height: 230,
    steps: [
      { caption: `One case: ${x[0]} and ${x[1]}. The ${gate} rule wants ${want}.`, render: upTo(1), data: { inputs: x } },
      { caption: 'Multiply each input by its own weight.', why: 'An input of 0 adds nothing, whatever its weight.', render: upTo(2), data: { inputs: x, products: shown(products) } },
      { caption: 'Add the products and the bias. This is the score.', render: upTo(3), data: { bias: b, score: Number(total.toFixed(4)) },
        ask: { q: `The products are ${num(products[0])} and ${num(products[1])}. The bias is ${num(b)}. What is the score?`, kind: 'number', accept: Number(total.toFixed(2)), tolerance: 0.011, reveal: `${num(products[0])} + ${num(products[1])} + ${num(b)} = ${num(total)}.` } },
      { caption: `The activation squashes the score into 0 to 1: ${num(out)}.`, why: `The score is ${total > 0 ? 'above zero, so the output is above 0.5' : 'not above zero, so the output is not above 0.5'}.`, render: upTo(4), data: { score: Number(total.toFixed(4)), output: Number(out.toFixed(4)) } },
      { caption: 'Compare with the wanted answer, and square the miss.', why: 'The loss is the average of this over all four cases.', render: upTo(5), data: { wanted: want, output: Number(out.toFixed(4)), miss: Number(((out - want) ** 2).toFixed(4)) } },
      { caption: 'Training looks at all four cases: nudge each number and see how the loss moves.', why: 'A positive slope means: more of this number, more loss.', render: table(false), data: { numbers: shown(old), slopes: shown(d), loss: Number(before.toFixed(4)) } },
      { caption: 'Move each number against its slope. That is one training step.', why: before - after < 0.00005 ? 'The loss hardly changes: there is almost no slope to follow here.' : 'Do this many times and the neuron has learned what it can.', render: table(true), data: { numbers: shown(next), slopes: shown(d), loss: `${before.toFixed(4)} → ${after.toFixed(4)}` } },
    ],
  };
}

if (globalThis.document) {
  if (!document.getElementById('neuron-bench-css')) document.head.append(h('style', { id: 'neuron-bench-css' }, CSS));
  if (!customElements.get('neuron-bench')) customElements.define('neuron-bench', NeuronBench);
  window.LA.flows.register('neuron-pass', neuronPass);
}
