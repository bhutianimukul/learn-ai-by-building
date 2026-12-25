// "Trusting the number 1: sample size and confidence intervals": the <interval-lab> and the flow "try-every-truth".
// standardError, plain, wilson and middle95 are ports of code/_lib/eval_stats.py. If that file changes, change this copy.
// Everything is computed from the reader's numbers. Evals in the lower part are simulated. No model runs. The random
// numbers come from another generator than Python's, so a bootstrap end can differ from a cell's by one or two examples.

/* ---------- the arithmetic ---------- */

const Z = 1.96;
export const standardError = (p, n) => Math.sqrt((p * (1 - p)) / n);
export function plain(passed, n) {
  const p = passed / n;
  const half = Z * standardError(p, n);
  return [p - half, p + half];
}
export function wilson(passed, n) {
  const p = passed / n;
  const shrink = 1 + (Z * Z) / n;
  const middle = (p + (Z * Z) / (2 * n)) / shrink;
  const half = (Z * Math.sqrt((p * (1 - p)) / n + (Z * Z) / (4 * n * n))) / shrink;
  return [middle - half, middle + half];
}
/** Cut 2.5% off each end of a list of numbers. */
export function middle95(values) {
  const ordered = [...values].sort((a, b) => a - b);
  const cut = Math.round(0.025 * ordered.length);
  return [ordered[cut], ordered[ordered.length - cut - 1]];
}
/** mulberry32: a small seeded generator of numbers from 0 up to 1. */
export function generator(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const drawPasses = (p, n, next) => { let k = 0; for (let i = 0; i < n; i++) if (next() < p) k++; return k; };
/** 2,000 redraws of a sample with `passed` ones in `n`: each draw from it is a pass with chance passed / n. */
export function bootstrap(passed, n) {
  const next = generator(passed * 7919 + n);
  return middle95(Array.from({ length: 2000 }, () => drawPasses(passed / n, n, next) / n));
}
const holds = ([low, high], truth) => low - 1e-12 <= truth && truth <= high + 1e-12;

/* ---------- small helpers ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v === true) node.setAttribute(k, '');
    else if (v != null && v !== false) node.setAttribute(k, v);
  }
  node.append(...kids.filter((x) => x != null));
  return node;
};
const s = (tag, attrs, text) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text != null) node.textContent = text;
  return node;
};
const whole = (x) => `${Math.round(100 * x)}%`;
const tenth = (x) => `${(100 * x).toFixed(1)}%`;
const between = ([a, b]) => `${tenth(a)} to ${tenth(b)}`;
const clip = (x) => Math.max(0, Math.min(1, x));

/* ---------- <interval-lab> ---------- */

const LARGEST = 1000;
const MOST = 2000;
const METHODS = [['plain', 'Rate ± 1.96 standard errors'], ['bootstrap', 'Bootstrap, 2,000 redraws'], ['wilson', 'Wilson']];

const CSS = `
.part > interval-lab { max-width: var(--wide); clear: right; }
interval-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
interval-lab section { padding: var(--box); }
interval-lab section + section { border-top: 1px solid var(--line); }
.part interval-lab h4 { margin: 0 0 .8rem; }
interval-lab p { margin: 0; }
interval-lab .il-row { display: flex; flex-wrap: wrap; gap: .75rem 1.5rem; align-items: end; }
interval-lab .il-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
interval-lab .il-label b { color: var(--text); }
interval-lab input[type=number] { width: 6.5rem; }
interval-lab input[type=range] { display: block; width: 100%; height: 2.5rem; margin: 0; accent-color: var(--accent); }
interval-lab .il-rate { flex: 1 1 14rem; max-width: 22rem; }
interval-lab .il-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
interval-lab .il-wrong { min-height: 1.5em; margin-top: .4rem; color: var(--bad); font-size: .875rem; line-height: 1.5; }
interval-lab svg { display: block; width: 100%; height: auto; }
interval-lab svg text { fill: var(--muted); font: 400 13px/1 var(--sans); }
interval-lab svg .name { fill: var(--text); font-size: 14px; }
interval-lab svg .num { fill: var(--text); font: 400 13px/1 var(--mono); }
interval-lab svg .t { fill: var(--accent); }
interval-lab svg .axis { stroke: var(--line); }
interval-lab svg .bar { fill: var(--text); opacity: .75; }
interval-lab svg .point { stroke: var(--accent); stroke-width: 1.5; stroke-dasharray: 5 4; }
interval-lab svg .in { stroke: var(--muted); stroke-width: 1.4; }
interval-lab svg .out { stroke: var(--bad); stroke-width: 2.6; }
interval-lab svg .cross { fill: var(--bad); font-size: 11px; }
interval-lab .il-say { margin: .9rem 0 .5rem; min-height: 1.6em; line-height: 1.6; }
interval-lab .il-name { margin: .9rem 0 .2rem; font-size: .9375rem; }
interval-lab .il-name b { font-family: var(--mono); font-weight: 400; }
interval-lab .il-note { margin-top: .75rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
.te-axis { stroke: var(--line); } .te-me { stroke: var(--accent); stroke-width: 1.5; stroke-dasharray: 5 4; } .te-band { fill: var(--text); opacity: .16; } .te-band.no { fill: var(--bad); opacity: .3; }
.te-try { fill: var(--text); } .te-try.no { fill: var(--bad); } .te-kept { fill: var(--ok); opacity: .55; } .te-plain { fill: var(--muted); opacity: .6; } .ft.te-t { fill: var(--accent); } .ft.te-no { fill: var(--bad); } .ft.te-yes { fill: var(--ok); }`;
if (!document.getElementById('interval-lab-css')) document.head.append(h('style', { id: 'interval-lab-css' }, CSS));

class IntervalLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { passed: 14, n: 20 };
    this.truth = 0.8;
    this.seed = 1;
    this.evals = [];
    const id = `il-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });

    this.wrong = h('p', { class: 'il-wrong', id: `${id}-w`, role: 'status' });
    const field = (name, label, value) => {
      const input = h('input', { type: 'number', id: `${id}-${name}`, min: name === 'n' ? 1 : 0, max: LARGEST, step: 1, value, inputmode: 'numeric', 'aria-describedby': this.wrong.id, oninput: () => this.read() });
      this[`${name}Field`] = input;
      return h('div', {}, h('label', { class: 'il-label', for: input.id ?? `${id}-${name}` }, label), input);
    };
    const preset = (passed, n) => h('button', { type: 'button', class: 'btn', onclick: () => { this.passedField.value = String(passed); this.nField.value = String(n); this.read(); } }, `${passed} of ${n}`);
    this.top = h('div');
    this.say = h('p', { class: 'il-say', role: 'status' });

    this.shown = h('b');
    this.size = h('b');
    const slider = h('input', { type: 'range', id: `${id}-t`, min: 5, max: 99, step: 1, value: 80,
      oninput: () => { this.truth = Number(slider.value) / 100; slider.setAttribute('aria-valuetext', whole(this.truth)); this.evals = []; this.drawBelow(); } });
    slider.setAttribute('aria-valuetext', '80%');
    this.tally = h('p', { class: 'il-say', role: 'status' });
    this.plots = h('div');

    this.append(
      h('section', { 'aria-label': 'One result, three ranges' },
        h('h4', {}, 'One result, three ranges'),
        h('div', { class: 'il-row' }, field('passed', 'Passed', 14), field('n', 'Examples', 20),
          h('div', { class: 'il-buttons', role: 'group', 'aria-label': 'Ready-made results' }, preset(14, 20), preset(20, 20), preset(24, 100), preset(280, 400))),
        this.wrong, this.top, this.say),
      h('section', { 'aria-label': 'Does the range catch the truth?' },
        h('h4', {}, 'Does the range catch the truth?'),
        h('div', { class: 'il-row' },
          h('div', { class: 'il-rate' }, h('label', { class: 'il-label', for: `${id}-t` }, 'True rate: ', this.shown, ', examples: ', this.size), slider),
          h('div', { class: 'il-buttons' },
            h('button', { type: 'button', class: 'btn primary', onclick: () => this.more() }, 'Draw 100 evals'),
            h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.seed += 1; this.evals = []; this.drawBelow(); } }, 'Clear'))),
        this.tally, this.plots,
        h('p', { class: 'il-note' }, 'A simulation: random numbers decide each pass, and both methods read the same evals. Each upright line is one range, and a red line with a cross misses the truth. The picture shows the last 100. No model runs.')));
    this.drawTop();
    this.drawBelow();
    if (window.ResizeObserver) {
      this.watch = new ResizeObserver(() => { if (this.top.clientWidth !== this.drawnAt) { this.drawTop(); this.drawBelow(); } });
      this.watch.observe(this.top);
    }
  }

  disconnectedCallback() { this.watch?.disconnect(); }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  read() {
    const [passed, n] = [this.passedField.value, this.nField.value].map((v) => (String(v).trim() === '' ? NaN : Number(v)));
    const bad = !Number.isInteger(n) || n < 1 || n > LARGEST ? `Examples must be a whole number from 1 to ${LARGEST}.`
      : !Number.isInteger(passed) || passed < 0 || passed > n ? `Passed must be a whole number from 0 to ${n}.` : '';
    this.wrong.textContent = bad;
    this.passedField.setAttribute('aria-invalid', String(bad.startsWith('Passed')));
    this.nField.setAttribute('aria-invalid', String(bad.startsWith('Examples')));
    if (bad || (passed === this.state.passed && n === this.state.n)) return;
    const resized = n !== this.state.n;
    this.state = { passed, n };
    this.drawTop();
    if (resized) { this.evals = []; this.drawBelow(); }
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  drawTop() {
    const { passed, n } = this.state;
    this.drawnAt = this.top.clientWidth;
    const W = Math.max(280, this.drawnAt || 640);
    const [left, right] = [8, W - 8];
    const x = (v) => left + clip(v) * (right - left);
    const ranges = { plain: plain(passed, n), bootstrap: bootstrap(passed, n), wilson: wilson(passed, n).map(clip) };
    const row = 50;
    const H = 24 + row * METHODS.length + 26;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${passed} of ${n} is ${tenth(passed / n)}. ${METHODS.map(([key, name]) => `${name}: ${between(ranges[key])}`).join('. ')}.` });
    METHODS.forEach(([key, name], i) => {
      const y = 24 + i * row;
      const [a, b] = ranges[key];
      svg.append(s('text', { class: 'name', x: left, y: y + 14 }, name), s('text', { class: 'num', x: right, y: y + 14, 'text-anchor': 'end' }, between(ranges[key])),
        s('line', { class: 'axis', x1: left, x2: right, y1: y + 29, y2: y + 29 }),
        s('rect', { class: 'bar', x: Math.min(x(a), right - 3), y: y + 24, width: Math.max(3, x(b) - x(a)), height: 10, rx: 2 }));
    });
    const at = x(passed / n);
    svg.append(s('text', { class: 't', x: Math.min(right - 45, Math.max(left + 45, at)), y: 13, 'text-anchor': 'middle' }, `measured ${tenth(passed / n)}`));
    METHODS.forEach((_, i) => svg.append(s('line', { class: 'point', x1: at, x2: at, y1: 24 + i * row + 20, y2: 24 + i * row + 38 })));
    [0, 0.5, 1].forEach((v) => svg.append(s('text', { x: x(v), y: H - 5, 'text-anchor': v === 0 ? 'start' : v === 1 ? 'end' : 'middle' }, whole(v))));
    this.top.replaceChildren(svg);
    const [a, b] = ranges.wilson;
    const out = ranges.plain[0] < -1e-9 || ranges.plain[1] > 1 + 1e-9;
    this.say.textContent = `Wilson keeps every true rate from ${tenth(a)} to ${tenth(b)}, ${(100 * (b - a)).toFixed(0)} points wide.${passed === n || passed === 0 ? ' The other two have no width.' : out ? ' The first range runs past the end of the scale.' : ''}`;
  }

  more() {
    const { n } = this.state;
    for (let i = 0; i < 100 && this.evals.length < MOST; i++) {
      const next = generator(Math.imul(this.seed * 10007 + this.evals.length + 1, 2654435761));
      this.evals.push(drawPasses(this.truth, n, next));
    }
    this.drawBelow();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  drawBelow() {
    const { n } = this.state;
    const { truth, evals } = this;
    this.shown.textContent = whole(truth);
    this.size.textContent = String(n);
    const two = [['plain', 'Rate ± 1.96 standard errors', plain], ['wilson', 'Wilson', wilson]];
    if (!evals.length) {
      this.tally.textContent = 'No evals drawn yet.';
      this.plots.replaceChildren();
      return;
    }
    const caught = (method) => evals.filter((k) => holds(method(k, n), truth)).length;
    const said = two.map(([, , method]) => caught(method));
    this.tally.textContent = `${evals.length} evals. The truth was inside ${said[0]} plain ranges (${tenth(said[0] / evals.length)}) and ${said[1]} Wilson ranges (${tenth(said[1] / evals.length)}).${evals.length >= MOST ? ` That is the most this box draws: ${MOST}.` : ''}`;
    const last = evals.slice(-100);
    this.plots.replaceChildren(...two.flatMap(([, name, method]) => {
      const W = Math.max(280, this.drawnAt || 640);
      const H = 124;
      const [top, base] = [8, H - 20];
      const y = (v) => base - clip(v) * (base - top);
      const step = (W - 52) / 100;
      const missed = last.filter((k) => !holds(method(k, n), truth)).length;
      const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${name}: ${missed} of the last ${last.length} ranges miss the truth, ${whole(truth)}.` });
      [0, 1].forEach((v) => svg.append(s('text', { x: 0, y: y(v) + 4 }, whole(v)), s('line', { class: 'axis', x1: 42, x2: W - 4, y1: y(v), y2: y(v) })));
      last.forEach((k, i) => {
        const range = method(k, n);
        const good = holds(range, truth);
        const at = 46 + (i + 0.5) * step;
        const [low, high] = range.map(y);
        svg.append(s('line', { class: good ? 'in' : 'out', x1: at, x2: at, y1: Math.max(low, high + 2), y2: high }));
        if (!good) svg.append(s('text', { class: 'cross', x: at, y: H - 5, 'text-anchor': 'middle' }, '×'));
      });
      svg.append(s('line', { class: 'point', x1: 42, x2: W - 4, y1: y(truth), y2: y(truth) }));
      return [h('p', { class: 'il-name' }, `${name}: `, h('b', {}, `${missed} of the last ${last.length} miss`)), svg];
    }));
  }
}

/* ---------- flow: try-every-truth ---------- */

export function tryEveryTruth(input) {
  const { passed, n } = input ? JSON.parse(input) : { passed: 14, n: 20 };
  const mine = passed / n;
  const [low, high] = wilson(passed, n).map(clip);
  const band = (truth) => [truth - Z * standardError(truth, n), truth + Z * standardError(truth, n)];
  // Search below the result, or above it when nothing lies below.
  const down = passed > 0;
  const edge = down ? low : high;
  const near = mine + (edge - mine) * 0.6;
  const step = Math.max(0.01, Math.abs(edge - mine) * 0.35);
  const far = down ? Math.max(edge / 2, edge - step) : Math.min((1 + edge) / 2, edge + step);
  const other = down ? high : low;
  const lone = passed === n || passed === 0;
  const simple = plain(passed, n);

  const scene = ({ truth = null, kept = null, ends = false, compare = false }) => (layer, api) => {
    const [left, right, y] = [24, api.W - 24, api.narrow ? 170 : 160];
    const x = (v) => left + clip(v) * (right - left);
    const inside = (at, room) => Math.min(right - room, Math.max(left + room, at));
    api.h('line', { 'data-id': 'axis', class: 'te-axis', x1: left, x2: right, y1: y, y2: y });
    [0, 0.5, 1].forEach((v) => api.text(`tick-${v}`, x(v), y + 24, whole(v), { muted: true, anchor: v === 0 ? 'start' : v === 1 ? 'end' : 'middle' }));
    if (kept) api.h('rect', { 'data-id': 'kept', class: 'te-kept', x: Math.min(x(kept[0]), right - 4), y: y - 7, width: Math.max(4, x(kept[1]) - x(kept[0])), height: 14, rx: 3 });
    api.h('line', { 'data-id': 'me', class: 'te-me', x1: x(mine), x2: x(mine), y1: 40, y2: y + 6 });
    api.text('me-name', inside(x(mine), 62), 30, `my result ${tenth(mine)}`, { anchor: 'middle', cls: 'te-t' });
    if (truth != null) {
      const [a, b] = band(truth);
      const good = mine >= a - 1e-9 && mine <= b + 1e-9;
      api.h('rect', { 'data-id': 'band', class: `te-band${good ? '' : ' no'}`, x: x(a), y: y - 66, width: Math.max(2, x(b) - x(a)), height: 26, rx: 4 });
      api.h('circle', { 'data-id': 'try', class: `te-try${good ? '' : ' no'}`, cx: x(truth), cy: y - 53, r: 6 });
      api.text('try-name', inside(x(truth), api.narrow ? 100 : 110), y - 78, `if the truth were ${tenth(truth)}`, { anchor: 'middle' });
      api.text('verdict', left, y + 58, good ? `ordinary results: ${whole(clip(a))} to ${whole(clip(b))}. mine fits` : `ordinary results: ${whole(clip(a))} to ${whole(clip(b))}. mine does not`, { cls: good ? 'te-yes' : 'te-no' });
    }
    if (ends) api.text('ends', left, y + 58, `kept: ${tenth(kept[0])} to ${tenth(kept[1])}`, { cls: 'te-yes' });
    if (compare) {
      api.h('rect', { 'data-id': 'plain', class: 'te-plain', x: Math.min(x(simple[0]), right - 4), y: y - 36, width: Math.max(4, x(simple[1]) - x(simple[0])), height: 14, rx: 3 });
      api.text('plain-name', left, y + 82, `rate ± 1.96 errors: ${tenth(simple[0])} to ${tenth(simple[1])}`, { muted: true });
    }
  };
  const info = (truth) => ({ truth: +truth.toFixed(4), ordinaryFrom: +clip(band(truth)[0]).toFixed(4), ordinaryTo: +clip(band(truth)[1]).toFixed(4), mine });
  const side = down ? 'lowest' : 'highest';

  return {
    height: 250,
    steps: [
      { caption: `My result: ${passed} of ${n}. Which true rates could have made it?`, render: scene({}), data: { passed, examples: n } },
      { caption: `Try ${tenth(near)}. My result is ordinary there, so it stays.`, why: 'The band holds about 95 in 100 results of a system with that true rate.', render: scene({ truth: near }), data: info(near) },
      { caption: `Try ${tenth(far)}. My result falls outside, so it is crossed out.`, render: scene({ truth: far }), data: info(far),
        ask: { q: `If the truth were ${tenth(far)}, ordinary results would run from ${tenth(clip(band(far)[0]))} to ${tenth(clip(band(far)[1]))}. My result is ${tenth(mine)}. Does ${tenth(far)} stay on the list?`, choices: ['It stays', 'It is crossed out'], accept: 'It is crossed out', reveal: `${tenth(mine)} is outside that band.` } },
      { caption: `The ${side} rate that still fits: ${tenth(edge)}.`, why: 'Here my result sits exactly on the edge of the band.', render: scene({ truth: edge }), data: info(edge) },
      ...(lone ? [{ caption: `On the other side nothing is left to cross out: ${whole(other)} fits.`, render: scene({ truth: other }), data: info(other) }]
        : [{ caption: `The same search on the other side ends at ${tenth(other)}.`, why: 'This band has another width, because each truth has its own spread.', render: scene({ truth: other }), data: info(other) }]),
      { caption: `Everything between is kept: ${tenth(low)} to ${tenth(high)}.`, why: 'This is the Wilson interval. The formula gives the same two numbers.', render: scene({ kept: [low, high], ends: true }), data: { low: +low.toFixed(4), high: +high.toFixed(4) } },
      { caption: lone ? 'The simple range uses the spread at my own result, which is zero.' : 'The simple range uses one spread for both sides: the one at my result.',
        why: simple[0] < -1e-9 || simple[1] > 1 + 1e-9 ? 'It also runs past the end of the scale, to rates that cannot exist.' : '',
        render: scene({ kept: [low, high], ends: true, compare: true }), data: { wilson: [+low.toFixed(4), +high.toFixed(4)], plain: simple.map((v) => +v.toFixed(4)) } },
    ],
  };
}

if (!customElements.get('interval-lab')) customElements.define('interval-lab', IntervalLab);
window.LA.flows.register('try-every-truth', tryEveryTruth);
