// "AdamW" lesson: <optimiser-parts> and the flow "adamw-one-step".
// The valley and the update are a copy of code/_lib/valley.py. If that file changes, change this copy too.
// Everything drawn here is a real training run on the reader's settings.

/* ---------- the port (copied from valley.py) ---------- */

const [STEEP, FLAT] = [100, 0.1];
const STEPS = 100;
const [KEEP1, KEEP2, TINY] = [0.9, 0.999, 1e-8];

export const lossAt = (w) => (STEEP * (w[0] - 1) ** 2 + FLAT * (w[1] - 1) ** 2) / 2;
export const slopes = (w) => [STEEP * (w[0] - 1), FLAT * (w[1] - 1)];

/** One row per step: the weights before it, and every number that the step was made of. The last row is the end. */
export function descend({ momentum, scale, correct, decay, rate, start }) {
  let w = [...start];
  const mean = [0, 0];
  const square = [0, 0];
  const log = [];
  for (let t = 1; t <= STEPS; t += 1) {
    const g = slopes(w);
    const row = { w, g, raw: [], usualRaw: [], mean: [], usual: [], move: [], pull: [], next: [] };
    for (const i of [0, 1]) {
      mean[i] = KEEP1 * mean[i] + (1 - KEEP1) * g[i];
      square[i] = KEEP2 * square[i] + (1 - KEEP2) * g[i] * g[i];
      row.raw[i] = momentum ? mean[i] : g[i];
      row.usualRaw[i] = scale ? Math.sqrt(square[i]) : 1;
      row.mean[i] = momentum ? mean[i] / (correct ? 1 - KEEP1 ** t : 1) : g[i];
      row.usual[i] = scale ? Math.sqrt(square[i] / (correct ? 1 - KEEP2 ** t : 1)) : 1;
      row.move[i] = (-rate * row.mean[i]) / (row.usual[i] + (scale ? TINY : 0));
      row.pull[i] = -rate * decay * w[i];
      row.next[i] = w[i] + row.move[i] + row.pull[i];
    }
    log.push(row);
    w = row.next;
    if (Math.max(...w.map(Math.abs)) > 1e6) break;
  }
  log.push({ w });
  return log;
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
/** A number that fits into a small box. */
export const say = (v) => {
  const a = Math.abs(v);
  const s = a === 0 ? '0' : a >= 1e5 ? a.toExponential(1).replace('e+', 'e') : a >= 100 ? a.toFixed(0) : a >= 1 ? a.toFixed(2) : a >= 0.001 ? a.toFixed(4) : a.toExponential(1);
  return v < 0 ? `−${s}` : s;
};
const FIRST = { momentum: false, scale: false, correct: true, decay: 0, rate: 0.019, start: [0, 0], at: 1 };
const STARTS = [[0, 0], [2, 0], [0.5, -0.5]];

const CSS = `
.part > optimiser-parts { max-width: var(--wide); clear: right; }
optimiser-parts { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: var(--box); }
optimiser-parts p { margin: 0; }
optimiser-parts .op-set { display: flex; flex-wrap: wrap; gap: .75rem 1.25rem; margin-bottom: 1rem; }
optimiser-parts label { display: block; color: var(--muted); font-size: .875rem; line-height: 1.5; }
optimiser-parts label.op-tick { display: flex; align-items: center; gap: .5rem; min-height: 2.25rem; color: var(--text); }
optimiser-parts input[type=checkbox] { width: 1.1rem; height: 1.1rem; margin: 0; accent-color: var(--accent); }
optimiser-parts select { display: block; margin-top: .2rem; min-width: 6.5rem; }
optimiser-parts svg { display: block; width: 100%; height: auto; }
optimiser-parts svg text { fill: var(--muted); font: 13px var(--sans); }
optimiser-parts svg text.op-strong { fill: var(--text); paint-order: stroke; stroke: var(--surface); stroke-width: 4px; }
optimiser-parts .op-ring { fill: none; stroke: var(--muted); stroke-opacity: .45; }
optimiser-parts .op-run { fill: none; stroke: var(--accent); stroke-width: 2.25; stroke-linejoin: round; }
optimiser-parts .op-flat { fill: none; stroke: var(--text); stroke-width: 1.75; stroke-dasharray: 6 4; }
optimiser-parts .op-axis { stroke: var(--line); fill: none; }
optimiser-parts .op-mark { fill: var(--surface); stroke: var(--accent); stroke-width: 2.25; }
optimiser-parts .op-end { fill: var(--accent); stroke: var(--surface); stroke-width: 1.5; }
optimiser-parts .op-best { stroke: var(--text); stroke-width: 2; }
optimiser-parts .op-read { margin-top: .75rem; line-height: 1.65; }`;

/* ---------- <optimiser-parts> ---------- */

const [A0, A1, B0, B1] = [-0.5, 2.5, -0.8, 1.8];          // the part of the ground on the map
const [LOW, HIGH] = [-5, 1];                              // powers of ten in the chart of step lengths

const Base = globalThis.HTMLElement ?? class {};
class OptimiserParts extends Base {
  connectedCallback() {
    if (this.setting) return;
    this.setting = { ...FIRST };
    // The flow listens to this element's own events, not to those of the fields inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const tick = (field, label) => {
      const box = el('input', { type: 'checkbox', onchange: () => { this.setting[field] = box.checked; this.changed(); } });
      box.checked = this.setting[field];
      return el('label', { class: 'op-tick' }, box, label);
    };
    const pick = (field, label, options) => {
      const box = el('select', { onchange: () => { this.setting[field] = options[box.selectedIndex][0]; this.changed(); } },
        ...options.map(([, text]) => el('option', {}, text)));
      box.selectedIndex = options.findIndex(([v]) => String(v) === String(this.setting[field]));
      return el('label', {}, label, box);
    };
    this.chart = el('div');
    this.read = el('p', { class: 'op-read', role: 'status' });
    this.append(
      el('div', { class: 'op-set' }, tick('momentum', 'running mean'), tick('scale', 'divide by usual size'), tick('correct', 'correction')),
      el('div', { class: 'op-set' },
        pick('rate', 'Rate', [0.01, 0.019, 0.03, 0.1, 0.3].map((r) => [r, String(r)])),
        pick('decay', 'Weight decay', [[0, 'none'], [0.01, '0.01'], [0.1, '0.1']]),
        pick('start', 'Start', STARTS.map((s) => [s, `(${s.join(', ').replace('-', '−')})`])),
        pick('at', 'Step for the player', [1, 2, 10, 50].map((n) => [n, String(n)]))),
      this.chart, this.read);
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
    const log = descend(this.setting);
    const done = log.length - 1;
    const end = log[done].w;
    const ranAway = Math.max(...end.map(Math.abs)) > 1e6;
    const W = this.wide ? 680 : 350;
    const mapH = this.wide ? 300 : 260;
    const [left, right, up] = [44, W - 12, 24];
    const low = up + mapH;
    const X = (a) => left + ((a - A0) / (A1 - A0)) * (right - left);
    const Y = (b) => low - ((b - B0) / (B1 - B0)) * mapH;
    const inside = (w) => w[0] >= A0 && w[0] <= A1 && w[1] >= B0 && w[1] <= B1;
    const lost = log.findIndex((r) => !inside(r.w));
    const verdict = ranAway ? `The steep weight ran away: beyond a million after ${done} steps.`
      : `After ${done} steps the loss is ${say(lossAt(end))}, at (${end.map((x) => (Math.abs(x) > 99 ? say(x) : x.toFixed(3).replace('-', '−'))).join(', ')}).`;
    const first = log[0].move.map(Math.abs);
    const lengths = `The first step moved the steep weight by ${say(first[0])} and the flat one by ${say(first[1])}.`;
    const s = svg('svg', { viewBox: `0 0 ${W} ${low + 206}`, role: 'img', 'aria-label': `A map of the valley and the path of the run. ${verdict} ${lengths}` });

    // Lines of equal loss. The valley is so flat along its floor that they look like upright lines.
    const clip = `op-${Math.round(Math.random() * 1e9)}`;
    const defs = svg('defs');
    const box = svg('clipPath', { id: clip });
    box.append(svg('rect', { x: left, y: up, width: right - left, height: mapH }));
    defs.append(box);
    const ground = svg('g', { 'clip-path': `url(#${clip})` });
    for (const level of [0.02, 0.1, 1, 5, 15, 30, 60]) {
      ground.append(svg('ellipse', { class: 'op-ring', cx: X(1), cy: Y(1), rx: X(1 + Math.sqrt((2 * level) / STEEP)) - X(1), ry: Y(1) - Y(1 + Math.sqrt((2 * level) / FLAT)) }));
    }
    s.append(defs, ground, svg('rect', { class: 'op-axis', x: left, y: up, width: right - left, height: mapH }),
      svg('text', { x: 4, y: 14 }, 'flat weight'), svg('text', { x: right, y: low + 34, 'text-anchor': 'end' }, 'steep weight'));
    for (const a of [0, 1, 2]) s.append(svg('text', { x: X(a), y: low + 18, 'text-anchor': 'middle' }, String(a)));
    for (const b of [0, 1]) s.append(svg('text', { x: 36, y: Y(b) + 4, 'text-anchor': 'end' }, String(b)));

    const shown = (lost > 0 ? log.slice(0, lost + 1) : log).map((r) => [Math.max(-20, Math.min(20, r.w[0])), r.w[1]]);
    ground.append(svg('path', { class: 'op-run', d: shown.map((w, i) => `${i ? 'L' : 'M'}${X(w[0]).toFixed(1)} ${Y(w[1]).toFixed(1)}`).join('') }));
    s.append(svg('path', { class: 'op-best', d: `M${X(1) - 6} ${Y(1)}h12M${X(1)} ${Y(1) - 6}v12` }), svg('text', { class: 'op-strong', x: X(1) + 10, y: Y(1) - 10 }, 'best'));
    s.append(svg('circle', { class: 'op-mark', cx: X(log[0].w[0]), cy: Y(log[0].w[1]), r: 5 }), svg('text', { class: 'op-strong', x: X(log[0].w[0]) - 4, y: Y(log[0].w[1]) + 22 }, 'start'));
    if (inside(end)) s.append(svg('circle', { class: 'op-end', cx: X(end[0]), cy: Y(end[1]), r: 5 }));
    if (lost > 0) s.append(svg('text', { class: 'op-strong', x: right - 6, y: up + 18, 'text-anchor': 'end' }, `off the map at step ${lost}`));

    // How far each weight moves, step by step, on a scale of powers of ten.
    const [t2, b2] = [low + 72, low + 178];
    const X2 = (step) => left + (step / STEPS) * (right - left);
    const Y2 = (v) => b2 - ((Math.log10(Math.min(10 ** HIGH, Math.max(10 ** LOW, Math.abs(v)))) - LOW) / (HIGH - LOW)) * (b2 - t2);
    s.append(svg('text', { x: 4, y: low + 60 }, 'length of each step: steep (line), flat (dashes)'));
    for (const [v, name] of [[1e-5, '1e-5'], [1e-3, '0.001'], [0.1, '0.1'], [10, '10']]) {
      s.append(svg('path', { class: 'op-axis', d: `M${left} ${Y2(v)}H${right}` }), svg('text', { x: 40, y: Y2(v) + 4, 'text-anchor': 'end' }, name));
    }
    const rows = log.slice(0, done);
    const line = (i) => rows.map((r, n) => `${n ? 'L' : 'M'}${X2(n).toFixed(1)} ${Y2(r.move[i]).toFixed(1)}`).join('');
    s.append(svg('path', { class: 'op-run', d: line(0) }), svg('path', { class: 'op-flat', d: line(1) }));
    s.append(svg('text', { x: left, y: b2 + 20 }, 'step 1'), svg('text', { x: right, y: b2 + 20, 'text-anchor': 'end' }, '100'));
    this.chart.replaceChildren(s);
    this.read.textContent = `${verdict} ${lengths}`;
  }
}

/* ---------- flow: adamw-one-step ---------- */

export function oneStep(input) {
  const set = input ? JSON.parse(input) : FIRST;
  const log = descend(set);
  const at = Math.min(set.at, log.length - 1);
  const r = log[at - 1];
  const { momentum, scale, correct, decay, rate } = set;
  const all = [
    ['g', 'slope', r.g],
    ['raw', momentum ? 'running mean' : 'mean: off', r.raw],
    ['size', scale ? 'usual size' : 'size: off', r.usualRaw],
    ['mean', 'mean, fair', r.mean],
    ['usual', 'size, fair', r.usual],
    ['move', 'move', r.move],
    ['pull', 'decay', r.pull],
    ['next', 'new weight', r.next],
  ];
  const draw = (ids, on) => (layer, api) => {
    const [x1, x2, wide] = api.narrow ? [126, 242, 110] : [240, 430, 170];
    api.text('head0', x1 + wide / 2, 22, 'steep weight', { anchor: 'middle', muted: true });
    api.text('head1', x2 + wide / 2, 22, 'flat weight', { anchor: 'middle', muted: true });
    ids.forEach((id, n) => {
      const [, name, values] = all.find((a) => a[0] === id);
      const y = 36 + n * 50;
      api.text(`${id}-n`, 8, y + 24, name, { size: 14 });
      api.box(`${id}0`, x1, y, wide, 38, say(values[0]), { on: on.includes(id), size: 15, k: id });
      api.box(`${id}1`, x2, y, wide, 38, say(values[1]), { on: on.includes(id), size: 15, k: id });
    });
  };
  const pack = (...ids) => Object.fromEntries(ids.map((id) => [id, all.find((a) => a[0] === id)[2].map((v) => Number(v.toPrecision(5)))]));
  const ratio = Math.abs(r.g[1]) > 0 ? Math.abs(r.g[0] / r.g[1]) : 0;
  const far = Math.abs(r.move[0]);
  return {
    height: 290,
    steps: [
      { caption: `Step ${at}: the two slopes.`, why: ratio ? `The first is about ${ratio >= 10 ? Math.round(ratio).toLocaleString('en') : ratio.toFixed(2)} times the second.` : 'The flat weight has slope 0.', render: draw(['g'], ['g']), data: pack('g') },
      { caption: momentum ? 'Running mean: 0.9 × the old mean + 0.1 × this slope.' : 'The running mean is switched off: the bare slope goes on.',
        why: momentum ? 'It keeps what the slopes agree on. What flips from step to step cancels.' : 'Tick “running mean” above to add it.', render: draw(['g', 'raw'], ['raw']), data: pack('g', 'raw') },
      { caption: scale ? 'Usual size: the root of a running mean of the squared slopes.' : 'The usual size is switched off: we divide by 1.',
        why: scale ? '0.999 × the old mean of squares + 0.001 × this square, then the root.' : 'Tick “divide by usual size” above to add it.', render: draw(['g', 'raw', 'size'], ['size']), data: pack('g', 'raw', 'size') },
      { caption: correct && (momentum || scale) ? `The correction: divide by 1 − 0.9^${at} and 1 − 0.999^${at}.` : 'No correction here: both numbers pass unchanged.',
        why: correct ? 'The averages started at 0, so they are too small in the first steps.' : 'The averages started at 0, and nobody makes up for it.', render: draw(['raw', 'size', 'mean', 'usual'], ['mean', 'usual']), data: pack('raw', 'size', 'mean', 'usual') },
      { caption: `Move: −${rate} × mean ÷ usual size.`, why: scale ? `The unit of the slope has cancelled. A ratio is left: here ${say(Math.abs(r.mean[0]) / (r.usual[0] + TINY))} and ${say(Math.abs(r.mean[1]) / (r.usual[1] + TINY))}.` : 'Without the division, a steep weight takes a long step and a flat one a short step.',
        render: draw(['mean', 'usual', 'move'], ['move']), data: pack('mean', 'usual', 'move'),
        ask: { q: `The rate is ${rate}. How far does the steep weight move? (without the sign)`, kind: 'number', accept: Number(far.toPrecision(4)), tolerance: far * 0.03 + 1e-9,
          reveal: `${rate} × ${say(Math.abs(r.mean[0]))} ÷ ${say(r.usual[0])} = ${say(far)}. The flat weight moves by ${say(Math.abs(r.move[1]))}.` } },
      { caption: decay ? `Decay: −${rate} × ${decay} × the weight itself.` : 'Weight decay is off.', why: decay ? 'It is not divided by the usual size. That is the W in AdamW.' : 'Choose a decay above to see the last term.',
        render: draw(['move', 'pull', 'next'], ['pull', 'next']), data: pack('move', 'pull', 'next') },
    ],
  };
}

if (globalThis.document) {
  if (!document.getElementById('optimiser-parts-css')) document.head.append(el('style', { id: 'optimiser-parts-css' }, CSS));
  if (!customElements.get('optimiser-parts')) customElements.define('optimiser-parts', OptimiserParts);
  window.LA.flows.register('adamw-one-step', oneStep);
}
