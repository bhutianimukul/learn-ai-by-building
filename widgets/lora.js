// "LoRA" lesson: <lora-bench> and the flow "lora-one-input".
// The layer, the tasks and the training are a copy of code/_lib/adapter_lab.py. If that file changes, change this copy too.
// Everything drawn here is trained in the page from the reader's settings.

/* ---------- the port (copied from adapter_lab.py) ---------- */

const [IN, OUT, COUNT] = [16, 12, 40];
const [ALPHA, STEPS] = [2, 150];
const [RATE_FULL, RATE] = [2.4, 0.6];

export function randomTable(rows, cols, size, seed) {
  let state = seed;
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => {
    let total = 0;
    for (let i = 0; i < 12; i += 1) {
      state = (state * 48271) % 2147483647;
      total += state;
    }
    return (total / 2147483647 - 6) * size;
  }));
}
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const apply = (M, x) => M.map((row) => dot(row, x));
const flip = (M) => M[0].map((_, j) => M.map((row) => row[j]));
const times = (P, Q) => { const cols = flip(Q); return P.map((row) => cols.map((c) => dot(row, c))); };
const plus = (P, Q, k) => P.map((row, i) => row.map((v, j) => v + k * Q[i][j]));

const INPUTS = randomTable(COUNT, IN, 1, 11);
const FOLDED = times(flip(INPUTS), INPUTS).map((row) => row.map((v) => v / COUNT));
const TASK_1 = randomTable(OUT, IN, 0.5, 22);
const [LEFT, RIGHT] = [randomTable(OUT, 8, 1, 33), randomTable(8, IN, 1, 44)];

export function taskWith(parts) {
  return TASK_1.map((row, i) => row.map((v, j) => {
    let sum = v;
    for (let k = 0; k < parts; k += 1) sum += 0.3 * 0.7 ** k * LEFT[i][k] * RIGHT[k][j];
    return sum;
  }));
}
export function loss(M, task) {
  const gap = plus(M, task, -1);
  const folded = times(gap, FOLDED);
  return gap.reduce((sum, row, i) => sum + dot(row, folded[i]), 0) / OUT;
}
const layerSlopes = (M, task) => times(plus(M, task, -1), FOLDED).map((row) => row.map((v) => (2 * v) / OUT));

let baseLayer;
export function base() {
  if (!baseLayer) {
    baseLayer = TASK_1.map((row) => row.map(() => 0));
    for (let i = 0; i < STEPS; i += 1) baseLayer = plus(baseLayer, layerSlopes(baseLayer, TASK_1), -RATE_FULL);
  }
  return baseLayer;
}

const kept = new Map();
/** Trains an adapter, and the whole layer beside it. Keeps A and B after every step. */
export function adapt(rank, parts) {
  const key = `${rank}|${parts}`;
  if (kept.has(key)) return kept.get(key);
  const [W, task, scale] = [base(), taskWith(parts), ALPHA / rank];
  let A = randomTable(rank, IN, 0.25, 55);
  let B = Array.from({ length: OUT }, () => new Array(rank).fill(0));
  let full = W;
  const log = [];
  for (let step = 0; step <= STEPS; step += 1) {
    const M = plus(W, times(B, A), scale);
    log.push({ A, B, loss: loss(M, task), full: loss(full, task) });
    const G = layerSlopes(M, task);
    [B, A] = [plus(B, times(G, flip(A)), -RATE * scale), plus(A, times(flip(B), G), -RATE * scale)];
    full = plus(full, layerSlopes(full, task), -RATE_FULL);
  }
  const run = { task, scale, log };
  kept.set(key, run);
  return run;
}

/* ---------- small helpers ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null) n.setAttribute(k, v);
  }
  n.append(...kids);
  return n;
};
const svg = (tag, attrs = {}, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};
const FIRST = { rank: 1, parts: 2, step: 0 };
const say = (v) => v.toFixed(4);
const two = (v) => (Object.is(Number(v.toFixed(2)), -0) ? '0.00' : v.toFixed(2).replace('-', '−'));

const CSS = `
.part > lora-bench { max-width: var(--wide); clear: right; }
lora-bench { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: var(--box); }
lora-bench p { margin: 0; }
lora-bench .lb-set { display: flex; flex-wrap: wrap; gap: .75rem 1.25rem; margin-bottom: 1rem; }
lora-bench label { display: block; color: var(--muted); font-size: .875rem; line-height: 1.5; }
lora-bench label.lb-slide { flex: 1 1 12rem; }
lora-bench input[type=range] { display: block; width: 100%; margin-top: .7rem; }
lora-bench select { display: block; margin-top: .2rem; min-width: 6.5rem; }
lora-bench svg { display: block; width: 100%; height: auto; }
lora-bench svg text { fill: var(--muted); font: 13px var(--sans); }
lora-bench .lb-up { fill: var(--accent); }
lora-bench .lb-down { fill: var(--text); }
lora-bench .lb-axis { stroke: var(--line); fill: none; }
lora-bench .lb-run { fill: none; stroke: var(--accent); stroke-width: 2.25; stroke-linejoin: round; }
lora-bench .lb-full { fill: none; stroke: var(--text); stroke-width: 1.75; stroke-dasharray: 6 4; }
lora-bench .lb-now { fill: var(--accent); stroke: var(--surface); stroke-width: 1.5; }
lora-bench .lb-read { margin-top: .75rem; line-height: 1.65; }`;

/* ---------- <lora-bench> ---------- */

const Base = globalThis.HTMLElement ?? class {};
class LoraBench extends Base {
  connectedCallback() {
    if (this.setting) return;
    this.setting = { ...FIRST };
    // The flow listens to this element's own events, not to those of the fields inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const pick = (field, label, options) => {
      const box = el('select', { onchange: () => { this.setting[field] = Number(box.value); this.changed(); } },
        ...options.map((v) => el('option', { value: v }, String(v))));
      box.value = String(this.setting[field]);
      return el('label', {}, label, box);
    };
    const slide = el('input', { type: 'range', min: 0, max: STEPS, step: 1, value: 0 });
    slide.addEventListener('input', () => { this.setting.step = Number(slide.value); this.changed(); });
    this.stepName = el('span', {}, 'Training step: 0');
    this.chart = el('div');
    this.read = el('p', { class: 'lb-read', role: 'status' });
    this.append(el('div', { class: 'lb-set' },
      pick('rank', 'Rank of the pair', [1, 2, 3, 4, 8]),
      pick('parts', 'Independent changes', [1, 2, 4, 8]),
      el('label', { class: 'lb-slide' }, this.stepName, slide)), this.chart, this.read);
    this.wide = this.clientWidth >= 560;
    new ResizeObserver(() => {
      const wide = this.clientWidth >= 560;
      if (wide !== this.wide) { this.wide = wide; this.draw(); }
    }).observe(this);
    this.draw();
  }

  get value() { return this.setting ? JSON.stringify(this.setting) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { rank, parts, step } = this.setting;
    const { task, scale, log } = adapt(rank, parts);
    const now = log[step];
    const needed = plus(task, base(), -1);
    const made = plus(needed.map((r) => r.map(() => 0)), times(now.B, now.A), scale);
    const c = this.wide ? 15 : 9;
    const W = this.wide ? 680 : 350;
    const [x1, x2] = this.wide ? [30, 390] : [12, 192];
    const top = Math.max(...needed.flat().map(Math.abs));
    const count = rank * (IN + OUT);
    const text = `Rank ${rank}: ${count} of ${IN * OUT} numbers train (${Math.round((100 * count) / (IN * OUT))}%). At step ${step} the loss on task 2 is ${say(now.loss)}. `
      + `The frozen layer alone has ${say(log[0].loss)}, and training all ${IN * OUT} numbers gives ${say(now.full)}.`;
    const y1 = 30;
    const y2 = y1 + OUT * c + 40;
    const y3 = y2 + OUT * c + 40;
    const plot = 110;
    const s = svg('svg', { viewBox: `0 0 ${W} ${y3 + plot + 26}`, role: 'img', 'aria-label': `The change that task 2 needs, the change that the pair makes, the two thin matrices, and the loss. ${text}` });
    const grid = (M, x, y, most, name) => {
      s.append(svg('text', { x, y: y - 9 }, name));
      M.forEach((row, i) => row.forEach((v, j) => s.append(svg('rect', { class: v < 0 ? 'lb-down' : 'lb-up', x: x + j * c, y: y + i * c, width: c - 1, height: c - 1, 'fill-opacity': Math.min(1, 0.04 + 0.96 * Math.abs(v) / most).toFixed(2) }))));
    };
    const biggest = (M) => Math.max(1e-6, ...M.flat().map(Math.abs));
    grid(needed, x1, y1, top, this.wide ? 'the change that task 2 needs' : 'needed change');
    grid(made, x2, y1, top, this.wide ? 'the change that the pair makes' : 'what the pair makes');
    grid(now.B, x1, y2, biggest(now.B), `B: ${OUT} × ${rank}`);
    grid(now.A, x2, y2, biggest(now.A), `A: ${rank} × ${IN}`);

    const [left, right] = [44, W - 12];
    const most = log[0].loss * 1.05;
    const X = (i) => left + (i / STEPS) * (right - left);
    const Y = (v) => y3 + plot - (Math.min(most, v) / most) * plot;
    s.append(svg('text', { x: 4, y: y3 - 10 }, 'loss: the pair (line), all numbers (dashes)'));
    for (const v of [0, 0.5, 1, 1.5, 2].filter((n) => n < most)) s.append(svg('path', { class: 'lb-axis', d: `M${left} ${Y(v)}H${right}` }), svg('text', { x: 36, y: Y(v) + 4, 'text-anchor': 'end' }, String(v)));
    const line = (f) => log.map((r, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(r[f]).toFixed(1)}`).join('');
    s.append(svg('path', { class: 'lb-full', d: line('full') }), svg('path', { class: 'lb-run', d: line('loss') }), svg('circle', { class: 'lb-now', cx: X(step), cy: Y(now.loss), r: 5 }));
    s.append(svg('text', { x: left, y: y3 + plot + 20 }, 'step 0'), svg('text', { x: right, y: y3 + plot + 20, 'text-anchor': 'end' }, String(STEPS)));
    this.chart.replaceChildren(s);
    this.stepName.textContent = `Training step: ${step}`;
    this.read.textContent = text;
  }
}

/* ---------- flow: lora-one-input ---------- */

export function oneInput(input) {
  const { rank, parts, step } = input ? JSON.parse(input) : FIRST;
  const { task, scale, log } = adapt(rank, parts);
  const { A, B } = log[step];
  const W = base();
  const x = INPUTS[0];
  const middle = apply(A, x);
  const added = apply(B, middle).map((v) => v * scale);
  const frozen = apply(W, x);
  const out = frozen.map((v, i) => v + added[i]);
  const merged = apply(plus(W, times(B, A), scale), x);
  const right = apply(task, x);
  const all = { x: ['input', x], frozen: ['W · x', frozen], middle: ['A · x', middle], added: ['pair adds', added], out: ['output', out], right: ['right', right], merged: ['merged', merged] };
  const count = rank * (IN + OUT);
  const draw = (ids, on) => (layer, api) => {
    const [x0, w, gap] = api.narrow ? [92, 60, 6] : [150, 110, 14];
    ids.forEach((id, n) => {
      const [name, values] = all[id];
      const y = 12 + n * 50;
      api.text(`${id}-n`, 8, y + 25, name, { size: 14 });
      const cells = values.length > 4 ? [...values.slice(0, 3).map(two), `+${values.length - 3}`] : values.map(two);
      cells.forEach((v, i) => api.box(`${id}${i}`, x0 + i * (w + gap), y, w, 38, v, { on: on.includes(id), dim: values.length > 4 && i === 3, size: 14, k: id }));
    });
  };
  const pack = (...ids) => Object.fromEntries(ids.map((id) => [id, all[id][1].map((v) => Number(v.toFixed(3)))]));
  const wrong = Math.max(...out.map((v, i) => Math.abs(v - right[i])));
  return {
    height: 290,
    steps: [
      { caption: 'One input goes through the frozen layer.', why: `${IN} numbers in, ${OUT} out. W has ${IN * OUT} numbers, and none of them will change.`, render: draw(['x', 'frozen'], ['frozen']), data: pack('x', 'frozen') },
      { caption: `The same input goes through A: ${IN} numbers become ${rank}.`, why: 'This is the narrow middle. The pair can react only to what gets through here.', render: draw(['x', 'frozen', 'middle'], ['middle']), data: pack('x', 'frozen', 'middle') },
      { caption: `B makes ${OUT} numbers of them, times the scale ${two(scale)}.`, why: step ? `This is the pair after ${step} training steps.` : 'B starts at zero, so an untrained pair adds nothing. Move the slider above.', render: draw(['middle', 'added'], ['added']), data: pack('middle', 'added') },
      { caption: 'Output = frozen part + what the pair adds.', why: `The largest gap to the right answer for task 2 is ${wrong.toFixed(2)}.`, render: draw(['frozen', 'added', 'out', 'right'], ['out']), data: pack('frozen', 'added', 'out', 'right') },
      { caption: `Trained numbers: ${rank} × (${IN} + ${OUT}) = ${count}.`, why: `The whole layer has ${IN} × ${OUT} = ${IN * OUT}.`,
        render: (layer, api) => {
          const mid = api.narrow ? 180 : 360;
          api.text('t1', mid, 40, `A: ${rank} × ${IN} = ${rank * IN}`, { anchor: 'middle', size: 17 });
          api.text('t2', mid, 80, `B: ${OUT} × ${rank} = ${OUT * rank}`, { anchor: 'middle', size: 17 });
          api.box('t3', mid - 90, 110, 180, 48, `${count} of ${IN * OUT}`, { on: true, k: 'trained' });
        }, data: { trained: count, whole: IN * OUT },
        ask: { q: `The rank is ${rank}, with ${IN} inputs and ${OUT} outputs. How many numbers does the pair have?`, kind: 'number', accept: count, reveal: `A has ${rank * IN} and B has ${OUT * rank}: ${count} together.` } },
      { caption: 'Merged: W + scale × B × A, computed once.', why: 'One matrix of the old shape, and the same output. Serving costs nothing extra.', render: draw(['x', 'merged', 'out'], ['merged']), data: pack('x', 'merged', 'out') },
    ],
  };
}

if (globalThis.document) {
  if (!document.getElementById('lora-bench-css')) document.head.append(el('style', { id: 'lora-bench-css' }, CSS));
  if (!customElements.get('lora-bench')) customElements.define('lora-bench', LoraBench);
  window.LA.flows.register('lora-one-input', oneInput);
}
