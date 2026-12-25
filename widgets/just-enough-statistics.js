// "Just enough statistics for evals": the <score-spread> and the flow "eval-scatter".
// A simulation: the reader picks a true pass rate and random numbers decide every grade. No model runs.
// mean, sd and standardError are ports of code/_lib/eval_stats.py. If that file changes, change this copy too.
// The random numbers come from another generator than Python's, so single scores differ from the cells on the page.

/* ---------- the arithmetic ---------- */

export const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
export const sd = (values) => { const m = mean(values); return Math.sqrt(values.reduce((a, v) => a + (v - m) ** 2, 0) / values.length); };
export const standardError = (p, n) => Math.sqrt((p * (1 - p)) / n);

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
/** The grades of eval number `i`. Each eval has its own seed, so the box and the player draw the same ones. */
export function gradesOf({ p, n, seed }, i) {
  const next = generator(Math.imul(seed * 10007 + i + 1, 2654435761));
  return Array.from({ length: n }, () => (next() < p ? 1 : 0));
}
const passesOf = (state, i) => gradesOf(state, i).reduce((a, b) => a + b, 0);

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
const percent = (x, digits = 0) => `${(100 * x).toFixed(digits)}%`;
const short = (x) => `${+(100 * x).toFixed(1)}%`;
const points = (x) => `${(100 * x).toFixed(1)} points`;

/* ---------- <score-spread> ---------- */

const SIZES = [20, 100, 400];
const MOST = 4000;

const CSS = `
.part > score-spread { max-width: var(--wide); clear: right; }
score-spread { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; padding: var(--box); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
score-spread p { margin: 0; }
score-spread .ss-set { display: flex; flex-wrap: wrap; gap: 1rem 2.5rem; align-items: end; margin-bottom: 1.1rem; }
score-spread .ss-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
score-spread .ss-label b { color: var(--text); }
score-spread .ss-rate { flex: 1 1 15rem; max-width: 24rem; }
score-spread input[type=range] { display: block; width: 100%; height: 2.5rem; margin: 0; accent-color: var(--accent); }
score-spread .ss-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
score-spread .btn[aria-pressed=true] { border-color: var(--text); background: var(--line); }
score-spread .ss-last { margin-top: 1rem; min-height: 1.6em; font-weight: 600; }
score-spread .ss-chart { margin-top: .4rem; }
score-spread .ss-chart svg { display: block; width: 100%; height: auto; }
score-spread .ss-chart text { fill: var(--muted); font: 400 13px/1 var(--sans); }
score-spread .ss-chart .t { fill: var(--accent); }
score-spread .ss-chart .bar { fill: var(--text); opacity: .75; }
score-spread .ss-chart .last { fill: var(--accent); opacity: 1; }
score-spread .ss-chart .band { fill: var(--text); opacity: .07; }
score-spread .ss-chart .axis { stroke: var(--line); }
score-spread .ss-chart .truth { stroke: var(--accent); stroke-width: 1.5; stroke-dasharray: 5 4; }
score-spread table { width: 100%; margin: .8rem 0 0; border-collapse: collapse; font-size: .9375rem; }
score-spread th { padding: .4rem .75rem .4rem 0; border-top: 1px solid var(--line); font-weight: 400; text-align: left; color: var(--muted); }
score-spread td { padding: .4rem 0; border-top: 1px solid var(--line); text-align: right; font: 400 .9375rem/1.5 var(--mono); white-space: nowrap; }
score-spread .ss-note { margin-top: .75rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
.es-off { fill: none; stroke: var(--muted); } .es-on { fill: var(--text); opacity: .8; } .es-axis { stroke: var(--line); } .es-truth { stroke: var(--accent); stroke-dasharray: 5 4; }
.es-mark { fill: var(--text); } .es-now { fill: var(--accent); } .es-band { fill: var(--text); opacity: .1; } .ft.es-t { fill: var(--accent); }`;
if (!document.getElementById('score-spread-css')) document.head.append(h('style', { id: 'score-spread-css' }, CSS));

class ScoreSpread extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { p: 0.8, n: 20, seed: 8, runs: 0 };   // a seed whose first five scores differ, so the first presses show the point
    this.counts = [];
    const id = `ss-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });

    this.shown = h('b');
    const slider = h('input', { type: 'range', id, min: 50, max: 99, step: 1, value: 80,
      oninput: () => { this.state.p = Number(slider.value) / 100; slider.setAttribute('aria-valuetext', percent(this.state.p)); this.restart(); } });
    slider.setAttribute('aria-valuetext', '80%');
    this.sizes = SIZES.map((n) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { if (this.state.n !== n) { this.state.n = n; this.restart(); } } }, String(n));
      b.n = n;
      return b;
    });
    this.last = h('p', { class: 'ss-last', role: 'status' });
    this.chart = h('div', { class: 'ss-chart' });
    this.body = h('tbody');
    this.append(
      h('div', { class: 'ss-set' },
        h('div', { class: 'ss-rate' }, h('label', { class: 'ss-label', for: id }, 'True pass rate: ', this.shown), slider),
        h('div', {}, h('span', { class: 'ss-label' }, 'Examples per eval'), h('div', { class: 'ss-buttons', role: 'group', 'aria-label': 'Examples per eval' }, ...this.sizes))),
      h('div', { class: 'ss-buttons' },
        h('button', { type: 'button', class: 'btn primary', onclick: () => this.run(1) }, 'Run one eval'),
        h('button', { type: 'button', class: 'btn', onclick: () => this.run(200) }, 'Run 200 more'),
        h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state.seed += 1; this.restart(); } }, 'Clear')),
      this.last, this.chart, h('table', {}, this.body),
      h('p', { class: 'ss-note' }, 'A simulation. Random numbers decide each pass, and no model runs. The shaded band is two standard errors either side of the true rate.'));
    this.draw();
    if (window.ResizeObserver) {
      this.watch = new ResizeObserver(() => { if (this.chart.clientWidth !== this.drawnAt) this.drawChart(); });
      this.watch.observe(this.chart);
    }
  }

  disconnectedCallback() { this.watch?.disconnect(); }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  restart() { this.counts = []; this.state.runs = 0; this.changed(); }

  run(times) {
    for (let i = 0; i < times && this.counts.length < MOST; i++) this.counts.push(passesOf(this.state, this.counts.length));
    this.state.runs = this.counts.length;
    this.changed();
  }

  changed() { this.draw(); this.dispatchEvent(new Event('input', { bubbles: true })); }

  draw() {
    const { p, n } = this.state;
    const { counts } = this;
    this.shown.textContent = percent(p);
    this.sizes.forEach((b) => b.setAttribute('aria-pressed', String(b.n === n)));
    const now = counts.at(-1);
    this.last.textContent = !counts.length ? 'No eval has run yet.'
      : `Eval ${counts.length}: ${now} of ${n} passed, a score of ${short(now / n)}.${counts.length >= MOST ? ` That is the most this box runs: ${MOST}.` : ''}`;
    const scores = counts.map((k) => k / n);
    const se = standardError(p, n);
    const inside = scores.filter((x) => Math.abs(x - p) <= 2 * se + 1e-9).length;
    const few = scores.length < 2;
    const lines = [
      ['Lowest and highest score', few ? '–' : `${short(Math.min(...scores))} to ${short(Math.max(...scores))}`],
      ['Average of the scores', few ? '–' : percent(mean(scores), 1)],
      ['Typical distance, counted', few ? '–' : points(sd(scores))],
      ['Standard error, by formula', points(se)],
      ['Scores inside the band', few ? '–' : `${inside} of ${scores.length}`],
    ];
    this.body.replaceChildren(...lines.map(([name, value]) => h('tr', {}, h('th', { scope: 'row' }, name), h('td', {}, value))));
    this.drawChart();
  }

  drawChart() {
    const { p, n } = this.state;
    const { counts } = this;
    this.drawnAt = this.chart.clientWidth;
    const W = Math.max(280, this.drawnAt || 640);
    const H = 190;
    const [left, right, base, top] = [8, W - 8, H - 26, 26];
    const x = (share) => left + share * (right - left);
    // One bar per possible score, but never narrower than one point.
    const per = Math.max(1, n / 100);
    const bins = new Map();
    counts.forEach((k) => { const b = Math.floor(k / per); bins.set(b, (bins.get(b) ?? 0) + 1); });
    const most = Math.max(10, ...bins.values());
    const step = ((right - left) * per) / n;
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img',
      'aria-label': counts.length ? `Histogram of ${counts.length} scores between ${short(Math.min(...counts) / n)} and ${short(Math.max(...counts) / n)}. The true rate is ${percent(p)}.` : `An empty axis from 0% to 100%. The true rate is ${percent(p)}.` });
    const se = standardError(p, n);
    const [from, to] = [Math.max(0, p - 2 * se), Math.min(1, p + 2 * se)];
    svg.append(s('rect', { class: 'band', x: x(from), y: top, width: x(to) - x(from), height: base - top }));
    const lastBin = counts.length ? Math.floor(counts.at(-1) / per) : null;
    for (const [b, times] of bins) {
      const tall = ((base - top) * times) / most;
      const w = Math.max(1.5, step - 1);
      const middle = Math.min(right - w / 2, Math.max(left + w / 2, x((b * per + (per - 1) / 2) / n)));
      svg.append(s('rect', { class: b === lastBin ? 'bar last' : 'bar', x: middle - w / 2, y: base - tall, width: w, height: tall }));
    }
    svg.append(s('line', { class: 'axis', x1: left, x2: right, y1: base, y2: base }), s('line', { class: 'truth', x1: x(p), x2: x(p), y1: top - 6, y2: base }));
    svg.append(s('text', { class: 't', x: Math.min(right - 62, Math.max(left + 62, x(p))), y: 13, 'text-anchor': 'middle' }, `true rate ${percent(p)}`));
    [0, 0.25, 0.5, 0.75, 1].forEach((v) => svg.append(s('text', { x: x(v), y: H - 7, 'text-anchor': v === 0 ? 'start' : v === 1 ? 'end' : 'middle' }, percent(v))));
    this.chart.replaceChildren(svg);
  }
}

/* ---------- flow: eval-scatter ---------- */

export function evalScatter(input) {
  const { p, n, seed } = input ? JSON.parse(input) : { p: 0.8, n: 20, seed: 8 };
  const state = { p, n, seed };
  const TEN = 10;
  const grades = Array.from({ length: TEN }, (_, i) => gradesOf(state, i));
  const passed = grades.map((g) => g.reduce((a, b) => a + b, 0));
  const one = Math.sqrt(p * (1 - p));
  const se = standardError(p, n);
  const inside = passed.filter((k) => Math.abs(k / n - p) <= 2 * se + 1e-9).length;
  const miss = Math.abs(passed[0] / n - p);
  const shape = { 20: [10, 26, 28], 100: [20, 22, 15], 400: [40, 13, 8] }[n];

  const axis = (api) => {
    const [y, left, right] = [api.narrow ? 250 : 236, 20, api.W - 20];
    const x = (share) => left + share * (right - left);
    api.h('line', { 'data-id': 'axis', class: 'es-axis', x1: left, x2: right, y1: y, y2: y });
    api.h('line', { 'data-id': 'truth', class: 'es-truth', x1: x(p), x2: x(p), y1: y - 58, y2: y + 6 });
    api.text('truth-name', Math.min(right - 60, Math.max(left + 60, x(p))), y - 66, `true rate ${percent(p)}`, { anchor: 'middle', cls: 'es-t' });
    [0, 0.5, 1].forEach((v) => api.text(`tick-${v}`, x(v), y + 24, percent(v), { muted: true, anchor: v === 0 ? 'start' : v === 1 ? 'end' : 'middle' }));
    return { x, y };
  };
  const grid = (api, i) => {
    const [cols, wide, tight] = shape;
    const size = api.narrow ? tight : wide;
    const gap = size > 10 ? 3 : 1.5;
    const g = api.g({ 'data-id': 'grid' });
    grades[i].forEach((good, k) => {
      const cell = api.h('rect', { class: good ? 'es-on' : 'es-off', x: 20 + (k % cols) * size, y: 40 + Math.floor(k / cols) * size, width: size - gap, height: size - gap, rx: size > 10 ? 3 : 1 });
      g.append(cell);
    });
    api.text('grid-name', 20, 26, `eval ${i + 1}: ${n} new examples`, { on: true });
  };
  const marks = (api, { x, y }, howMany, now) => {
    const height = new Map();
    for (let i = 0; i < howMany; i++) {
      const up = height.get(passed[i]) ?? 0;
      height.set(passed[i], up + 1);
      api.h('circle', { 'data-id': `m-${i}`, class: i === now ? 'es-now' : 'es-mark', cx: x(passed[i] / n), cy: y - 8 - up * 11, r: 4.5 });
    }
  };
  const scene = ({ show = null, many = 0, now = -1, lines = [], band = false }) => (layer, api) => {
    if (show != null) grid(api, show);
    lines.forEach((t, i) => api.text(`line-${i}`, 20, 44 + i * 30, t, { size: api.narrow ? 14 : 17, on: i === lines.length - 1 }));
    if (band) {
      const [y, left, w] = [api.narrow ? 250 : 236, 20, api.W - 40];
      const [from, to] = [Math.max(0, p - 2 * se), Math.min(1, p + 2 * se)];
      api.h('rect', { 'data-id': 'band', class: 'es-band', x: left + from * w, y: y - 56, width: (to - from) * w, height: 56 });
    }
    marks(api, axis(api), many, now);
  };
  const score = (i) => `${passed[i]} of ${n}`;

  return {
    height: 280,
    steps: [
      { caption: `This system is right ${percent(p)} of the time. A real eval never shows you that line.`, render: scene({}), data: { trueRate: p, examples: n } },
      { caption: `Eval 1 draws ${n} examples. Filled squares pass: ${score(0)}.`, why: 'Each example passes with the same chance, whatever the one before it did.', render: scene({ show: 0 }), data: { passed: passed[0], of: n } },
      { caption: `Its score is ${short(passed[0] / n)}. The true rate has not moved.`, render: scene({ show: 0, many: 1, now: 0 }), data: { score: passed[0] / n },
        ask: { q: `${score(0)} passed, and the true rate is ${percent(p)}. How many points off is this score?`, kind: 'number', accept: +(100 * miss).toFixed(2), tolerance: 0.3, reveal: `${short(passed[0] / n)} against ${percent(p)}: ${+(100 * miss).toFixed(1)} points.` } },
      { caption: `Eval 2, same system, new examples: ${score(1)}.`, render: scene({ show: 1, many: 2, now: 1 }), data: { scores: passed.slice(0, 2).map((k) => k / n) } },
      { caption: 'Ten evals of one system. This scatter is what we want to predict.', render: scene({ show: 9, many: TEN, now: 9 }), data: { passed } },
      { caption: `First the spread of one grade: ${one.toFixed(2)}.`, why: 'The square root of p × (1 − p). It does not depend on how many examples you have.', render: scene({ many: TEN, lines: ['one grade is 1 or 0', `spread = √(${p.toFixed(2)} × ${(1 - p).toFixed(2)}) = ${one.toFixed(2)}`] }), data: { oneGrade: +one.toFixed(4) } },
      { caption: `Averaging ${n} grades shrinks it: ${points(se)}.`, why: `The band is two standard errors either side. ${inside} of these 10 scores are inside.`,
        render: scene({ many: TEN, band: true, lines: ['one score is an average', `${one.toFixed(2)} ÷ √${n} = ${se.toFixed(3)}`] }), data: { standardError: +se.toFixed(4), insideTheBand: inside },
        ask: { q: `The spread of one grade is ${one.toFixed(2)}. Divide by the square root of ${n} (about ${Math.sqrt(n).toFixed(1)}). How many points is the standard error?`, kind: 'number', accept: +(100 * se).toFixed(2), tolerance: 0.35, reveal: `${one.toFixed(2)} ÷ ${Math.sqrt(n).toFixed(1)} = ${se.toFixed(3)}, which is ${points(se)}.` } },
    ],
  };
}

if (!customElements.get('score-spread')) customElements.define('score-spread', ScoreSpread);
window.LA.flows.register('eval-scatter', evalScatter);
