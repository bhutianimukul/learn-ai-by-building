// "Learning-rate schedules" lesson: <rate-lab> and the flow "one-run-five-stops".
// The data, the network and the training are a copy of code/_lib/rate_plan.py. If that file changes, change this copy
// too. Everything drawn here is a real training run on the reader's settings.

/* ---------- the port (copied from rate_plan.py) ---------- */

const HIDDEN = 24;
const STEPS = 2000;
const BATCH = 4;

function dice(seed) {
  let state = seed * 7919 + 1;
  return () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
}
const bell = (roll) => { const a = roll(); const b = roll(); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b); };
const trueLoad = (t) => Math.sin(2 * Math.PI * t) + 0.5 * t;
const DAY = (() => {
  const roll = dice(3);
  return Array.from({ length: 200 }, () => { const t = 2 * roll() - 1; return [t, trueLoad(t) + 0.4 * bell(roll)]; });
})();
const CLOCK = Array.from({ length: 101 }, (_, i) => i / 50 - 1);

function newNet(seed) {
  const roll = dice(seed + 50);
  roll(); roll(); roll();
  const list = (f) => Array.from({ length: HIDDEN }, f);
  const w = list(() => 3 * bell(roll));
  const b = list(() => 2 * bell(roll));
  const v = list(() => bell(roll) / Math.sqrt(HIDDEN));
  return { w, b, v, c: 0 };
}
function guess(net, t) {
  let sum = net.c;
  for (let j = 0; j < HIDDEN; j += 1) sum += net.v[j] * Math.tanh(net.w[j] * t + net.b[j]);
  return sum;
}
const off = (net) => CLOCK.reduce((sum, t) => sum + (guess(net, t) - trueLoad(t)) ** 2, 0) / CLOCK.length;

function oneStep(net, part, rate) {
  const [gw, gb, gv] = [0, 1, 2].map(() => new Float64Array(HIDDEN));
  const h = new Float64Array(HIDDEN);
  let gc = 0;
  for (const [t, y] of part) {
    let out = net.c;
    for (let j = 0; j < HIDDEN; j += 1) { h[j] = Math.tanh(net.w[j] * t + net.b[j]); out += net.v[j] * h[j]; }
    const e = (2 * (out - y)) / part.length;
    gc += e;
    for (let j = 0; j < HIDDEN; j += 1) {
      gv[j] += e * h[j];
      const m = e * net.v[j] * (1 - h[j] * h[j]);
      gb[j] += m;
      gw[j] += m * t;
    }
  }
  let largest = 0;
  for (let j = 0; j < HIDDEN; j += 1) {
    net.w[j] -= rate * gw[j];
    net.b[j] -= rate * gb[j];
    net.v[j] -= rate * gv[j];
    largest = Math.max(largest, Math.abs(net.w[j]), Math.abs(net.b[j]), Math.abs(net.v[j]));
  }
  net.c -= rate * gc;
  return Math.max(largest, Math.abs(net.c));
}

/* ---------- the plan, as the reader builds it in step 1 ---------- */

export function rateAt(step, { shape, peak, warmup, total }) {
  const floor = peak / 100;
  if (step < warmup) return (peak * (step + 1)) / warmup;
  if (shape === 'constant') return peak;
  if (step >= total) return floor;
  return floor + 0.5 * (1 + Math.cos((Math.PI * (step - warmup)) / (total - warmup))) * (peak - floor);
}

const EVERY = 10;
const kept = new Map();
/** One run. marks holds the error against the true curve after every 10 steps; end is the last one. */
export function rateRun(plan, seed = 1) {
  const key = JSON.stringify([plan, seed]);
  if (kept.has(key)) return kept.get(key);
  const net = newNet(seed);
  const roll = dice(seed + 900);
  const marks = [{ step: 0, error: off(net) }];
  let exploded = null;
  for (let step = 0; step < STEPS; step += 1) {
    const part = Array.from({ length: BATCH }, () => DAY[Math.floor(roll() * DAY.length)]);
    const largest = oneStep(net, part, rateAt(step, plan));
    if (!(largest <= 1e6)) { exploded = step + 1; marks.push({ step: step + 1, error: off(net) }); break; }
    if ((step + 1) % EVERY === 0) marks.push({ step: step + 1, error: off(net) });
  }
  const out = { marks, exploded, end: marks.at(-1).error };
  kept.set(key, out);
  return out;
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
const START = { shape: 'constant', peak: 0.06, warmup: 0, total: 2000 };
const short = (rate) => String(Number(rate.toPrecision(2)));
const [LOW, HIGH] = [0.01, 10];                       // the error axis
const inside = (error) => Math.min(HIGH, Math.max(LOW, Number.isFinite(error) ? error : HIGH));

const CSS = `
.part > rate-lab { max-width: var(--wide); clear: right; }
rate-lab { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: var(--box); }
rate-lab p { margin: 0; }
rate-lab .rl-set { display: flex; flex-wrap: wrap; gap: .75rem 1.25rem; margin-bottom: 1rem; }
rate-lab label { display: block; color: var(--muted); font-size: .875rem; line-height: 1.5; }
rate-lab select { display: block; margin-top: .2rem; min-width: 7.5rem; }
rate-lab svg { display: block; width: 100%; height: auto; }
rate-lab svg text { fill: var(--muted); font: 13px var(--sans); }
rate-lab .rl-rate { fill: none; stroke: var(--accent); stroke-width: 2.5; }
rate-lab .rl-error { fill: none; stroke: var(--text); stroke-width: 1.75; stroke-linejoin: round; }
rate-lab .rl-axis { stroke: var(--line); fill: none; }
rate-lab .rl-read { margin-top: .75rem; line-height: 1.65; }
.rl-bar { fill: var(--muted); } .rl-bar.rate { fill: var(--accent); }`;

/* ---------- <rate-lab> ---------- */

const Base = globalThis.HTMLElement ?? class {};
class RateLab extends Base {
  connectedCallback() {
    if (this.plan) return;
    this.plan = { ...START };
    // The flow listens to this element's own events, not to those of the fields inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const pick = (field, label, options, show = String) => {
      const box = el('select', { onchange: () => { this.plan[field] = field === 'shape' ? box.value : Number(box.value); this.changed(); } },
        ...options.map((v) => el('option', { value: v }, show(v))));
      box.value = String(this.plan[field]);
      return [box, el('label', {}, label, box)];
    };
    const steps = (v) => (v ? `${v.toLocaleString('en')} steps` : 'none');
    const [, shape] = pick('shape', 'Shape', ['constant', 'cosine']);
    const [, peak] = pick('peak', 'Highest rate', [0.003, 0.01, 0.03, 0.06, 0.1]);
    const [, warmup] = pick('warmup', 'Warmup', [0, 200], steps);
    const [total, length] = pick('total', 'Planned length', [500, 2000, 8000], steps);
    this.lengthBox = total;
    this.chart = el('div');
    this.read = el('p', { class: 'rl-read', role: 'status' });
    this.append(el('div', { class: 'rl-set' }, shape, peak, warmup, length), this.chart, this.read);
    this.wide = this.clientWidth >= 560;
    new ResizeObserver(() => {
      const wide = this.clientWidth >= 560;
      if (wide !== this.wide) { this.wide = wide; this.draw(); }
    }).observe(this);
    this.draw();
  }

  get value() { return this.plan ? JSON.stringify(this.plan) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { plan } = this;
    this.lengthBox.disabled = plan.shape === 'constant';
    const run = rateRun(plan);
    const W = this.wide ? 680 : 350;
    const [top1, bottom1, top2, bottom2] = [24, 104, 148, 308];
    const X = (step) => 44 + (step / STEPS) * (W - 60);
    const R = (rate) => bottom1 - (rate / 0.1) * (bottom1 - top1);
    const E = (error) => bottom2 - (Math.log10(inside(error) / LOW) / Math.log10(HIGH / LOW)) * (bottom2 - top2);
    const line = (points) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
    const rates = Array.from({ length: 401 }, (_, i) => Math.min(STEPS - 1, i * 5)).map((s) => [X(s), R(rateAt(s, plan))]);
    const last = rateAt(STEPS - 1, plan);
    const verdict = run.exploded ? `The run exploded at step ${run.exploded}.` : `The error ends at ${run.end.toFixed(3)}.`;
    const s = svg('svg', { viewBox: `0 0 ${W} 336`, role: 'img', 'aria-label': `Two charts over ${STEPS} steps. The rate reaches ${plan.peak} and ends at ${short(last)}. ${verdict}` });
    s.append(
      svg('text', { x: 4, y: 14 }, 'learning rate'), svg('text', { x: 4, y: 138 }, 'error against the true curve'),
      svg('path', { class: 'rl-axis', d: `M44 ${top1}V${bottom1}H${W - 16}M44 ${top1}H${W - 16}` }),
      svg('text', { x: 38, y: top1 + 5, 'text-anchor': 'end' }, '0.1'), svg('text', { x: 38, y: bottom1 + 4, 'text-anchor': 'end' }, '0'),
      svg('path', { class: 'rl-axis', d: `M44 ${top2}V${bottom2}` }));
    for (const v of [0.01, 0.1, 1, 10]) s.append(svg('path', { class: 'rl-axis', d: `M44 ${E(v)}H${W - 16}` }), svg('text', { x: 38, y: E(v) + 4, 'text-anchor': 'end' }, String(v)));
    s.append(
      svg('path', { class: 'rl-rate', d: line(rates) }),
      svg('path', { class: 'rl-error', d: line(run.marks.map((m) => [X(m.step), E(m.error)])) }),
      svg('text', { x: 44, y: 328 }, 'step 0'), svg('text', { x: W - 16, y: 328, 'text-anchor': 'end' }, '2,000'));
    if (run.exploded) s.append(svg('text', { x: Math.min(X(run.exploded) + 8, W - 90), y: top2 + 18 }, 'exploded'));
    this.chart.replaceChildren(s);
    this.read.textContent = `${verdict} The last rate ${run.exploded ? 'would have been' : 'was'} ${short(last)}.`
      + `${plan.shape === 'constant' ? ' A constant rate has no planned length.' : ''}`;
  }
}

/* ---------- flow: one-run-five-stops ---------- */

export function fiveStops(input) {
  const plan = input ? JSON.parse(input) : START;
  const run = rateRun(plan);
  const cosine = plan.shape === 'cosine';
  const last = STEPS - 1;
  const middle = Math.round((plan.warmup + Math.min(plan.total, STEPS)) / 2);
  const stops = [0, plan.warmup ? plan.warmup / 2 : 100, plan.warmup || 200, cosine ? middle : 1000, last];
  const errorAt = (step) => {
    const mark = run.marks.filter((m) => m.step <= step).at(-1);
    return run.exploded && step >= run.exploded ? null : mark.error;
  };
  const why = (step) => {
    if (step < plan.warmup) return `Warmup: ${plan.peak} × ${step + 1} / ${plan.warmup}.`;
    if (!cosine) return 'A constant rate: the step number does not matter.';
    if (step >= plan.total) return `The plan ended at step ${plan.total.toLocaleString('en')}. The rate sits on its floor.`;
    const share = 0.5 * (1 + Math.cos((Math.PI * (step - plan.warmup)) / (plan.total - plan.warmup)));
    return `Progress ${((step - plan.warmup) / (plan.total - plan.warmup)).toFixed(2)}, so the share of the way from floor to peak is ${share.toFixed(2)}.`;
  };
  const picture = (step) => (layer, api) => {
    const [left, room] = api.narrow ? [16, 250] : [150, 440];
    const rate = rateAt(step, plan);
    const error = errorAt(step);
    const row = (id, name, y, share, label) => {
      api.text(`${id}-name`, 16, api.narrow ? y - 10 : y + 20, name, { muted: true });
      const width = Math.max(2, share * room);
      api.h('rect', { 'data-id': `${id}-bar`, 'data-k': id, class: `rl-bar ${id}`, x: left, y, width, height: 28, rx: 4 });
      api.text(`${id}-value`, left + width + 8, y + 20, label, { k: id });
    };
    api.text('step', 16, 28, `Step ${step.toLocaleString('en')} of ${STEPS.toLocaleString('en')}`, { size: 17 });
    row('rate', 'learning rate', 70, rate / 0.1, short(rate));
    row('error', 'error', 140, error === null ? 1 : Math.log10(inside(error) / LOW) / Math.log10(HIGH / LOW), error === null ? 'lost' : error.toFixed(3));
    api.text('scale', 16, 200, 'The error bar is logarithmic.', { muted: true, size: 12 });
  };
  const steps = stops.map((step, i) => {
    const error = errorAt(step);
    const rate = rateAt(step, plan);
    const out = {
      caption: `Step ${step.toLocaleString('en')}: rate ${short(rate)}, ${error === null ? `but the run exploded at step ${run.exploded}` : `error ${error.toFixed(3)}`}.`,
      why: why(step), render: picture(step),
      data: { rate: Number(rate.toPrecision(4)), error: error === null ? 'exploded' : Number(error.toFixed(4)) },
    };
    if (i === 3) {
      out.ask = { q: `The highest rate is ${plan.peak}${cosine ? ` and the floor ${plan.peak / 100}` : ', and the shape is constant'}. About what is the rate at step ${step.toLocaleString('en')}?`,
        kind: 'number', accept: Number(rate.toPrecision(3)), tolerance: Math.max(rate * 0.06, 1e-6), reveal: `${short(rate)}. ${why(step)}` };
    }
    return out;
  });
  return { height: 220, steps };
}

if (globalThis.document) {
  if (!document.getElementById('rate-lab-css')) document.head.append(el('style', { id: 'rate-lab-css' }, CSS));
  if (!customElements.get('rate-lab')) customElements.define('rate-lab', RateLab);
  window.LA.flows.register('one-run-five-stops', fiveStops);
}
