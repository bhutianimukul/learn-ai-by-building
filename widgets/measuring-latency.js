// "Measuring latency" lesson: the <latency-lab> and the flow "twenty-requests".
// The simulation and the percentile are copied from code/_lib/latency_sim.py. If that file changes, change this copy too.
// It is a SIMULATION: no model runs and no vendor was timed. The assumptions are listed in that file and on the page.

/* ---------- logic: start (compared with the Python) ---------- */

/** mulberry32, as in latency_sim.py. */
function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** n requests in the order they were sent. `parts` holds waiting, reading and writing time, for the drawing only. */
function simulate({ n = 1000, seed = 7, slowPct = 6, cold = 0, limitMs = 60000, errorPct = 2, longPct = 10 } = {}) {
  const draw = rng(seed);
  const out = [];
  for (let i = 0; i < n; i++) {
    const u = Array.from({ length: 9 }, draw);
    const long = u[0] * 100 < longPct;
    const prompt = long ? Math.trunc(15000 + 10000 * u[1]) : Math.trunc(300 + 400 * u[1]);
    const network = 40 + Math.trunc(40 * u[2]);
    let line = Math.trunc(-150 * Math.log(1 - u[3]));
    if (u[4] * 100 < slowPct) line += 4000 + Math.trunc(16000 * u[5]);
    const coldMs = i < cold ? 4000 : 0;
    const tokens = 50 + Math.trunc(351 * u[6]);
    const reading = Math.floor(prompt / 10);
    const first = network + line + coldMs + reading;
    const writing = Math.trunc((tokens * 1000) / (40 + 40 * u[7]));
    const end = first + writing;
    const row = { i, kind: long ? 'long' : 'short', outcome: 'ok', ttft: first, total: end, tokens };
    if (u[8] * 100 < errorPct) Object.assign(row, { outcome: 'error', ttft: null, total: network, tokens: 0 });
    else if (end > limitMs) Object.assign(row, { outcome: 'timeout', ttft: first < limitMs ? first : null, total: limitMs, tokens: 0 });
    row.parts = { waiting: first - reading, reading, writing };
    out.push(row);
  }
  return out;
}

/** Nearest rank, as in the lesson. */
function percentile(values, p) {
  const ordered = [...values].sort((a, b) => a - b);
  return ordered[Math.max(1, Math.ceil((p * ordered.length) / 100)) - 1];
}
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;

/** The waits a chart would show. A request that gave up before any text waited the whole limit for it. */
function waitsOf(rows, metric, leaveOut, limitMs) {
  return rows
    .filter((r) => r.outcome === 'ok' || (r.outcome === 'timeout' && !leaveOut))
    .map((r) => (metric === 'ttft' ? r.ttft ?? limitMs : r.total));
}

/* ---------- logic: end ---------- */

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
const sec = (ms) => `${(ms / 1000).toFixed(ms < 10000 ? 2 : 1)} s`;
const START = { metric: 'total', slowPct: 6, limitS: 60, leaveOut: false, seed: 7 };
const MARKS = [['mean', 'mean'], [50, 'p50'], [95, 'p95'], [99, 'p99']];
const BIN = 1000;

const CSS = `
.part > latency-lab { max-width: var(--wide); clear: right; }
latency-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
latency-lab p { margin: 0; }
latency-lab section { padding: var(--box); }
latency-lab section + section { border-top: 1px solid var(--line); }
latency-lab .ll-controls { display: grid; grid-template-columns: 1fr 1fr; gap: 1.1rem 2.5rem; }
latency-lab .ll-label { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: .9375rem; }
latency-lab .ll-label output { font-weight: 600; font-variant-numeric: tabular-nums; }
latency-lab input[type=range] { width: 100%; min-height: 2rem; }
latency-lab .ll-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
latency-lab .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
latency-lab .ll-check { display: flex; align-items: center; gap: .6rem; min-height: 2.5rem; font-size: .9375rem; }
latency-lab .ll-check input { width: 1.15rem; height: 1.15rem; flex: none; }
latency-lab .ll-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
latency-lab .ll-plot { margin-left: 8.5rem; }
latency-lab .ll-bars { display: flex; align-items: flex-end; height: 8rem; border-bottom: 1px solid var(--control); }
latency-lab .ll-bars i { flex: 1; min-width: 0; margin-right: 1px; background: var(--muted); }
latency-lab .ll-axis { display: flex; justify-content: space-between; margin: .25rem 0 .9rem; color: var(--muted); font-size: .8125rem; }
latency-lab .ll-row { display: grid; grid-template-columns: 8.5rem 1fr; align-items: center; min-height: 2.1rem; }
latency-lab .ll-row b { font-weight: 600; font-variant-numeric: tabular-nums; }
latency-lab .ll-row > span:first-child { display: flex; justify-content: space-between; padding-right: 1rem; }
latency-lab .ll-track { position: relative; height: 2px; background: var(--line); }
latency-lab .ll-track i { position: absolute; top: -5px; width: 12px; height: 12px; margin-left: -6px; border-radius: 50%; background: var(--text); transition: left .25s; }
latency-lab .ll-count { margin-top: 1rem; line-height: 1.6; }
@container (max-width: 560px) {
  latency-lab .ll-controls { grid-template-columns: minmax(0, 1fr); }
  latency-lab .ll-plot { margin-left: 0; }
  latency-lab .ll-row { grid-template-columns: minmax(0, 1fr); gap: .5rem; padding-bottom: .8rem; }
  latency-lab .ll-row > span:first-child { padding: 0; }
}
@media (prefers-reduced-motion: reduce) { latency-lab .ll-track i { transition: none; } }
.ll-bar { fill: var(--muted); } .ll-bar.on { fill: var(--accent); } .ll-bar.dim { opacity: .45; }
.ll-line { stroke: var(--text); stroke-width: 1.5; stroke-dasharray: 5 4; }
.ll-base { stroke: var(--control, #6b6962); stroke-width: 1; }`;
if (!document.getElementById('latency-lab-css')) document.head.append(h('style', { id: 'latency-lab-css' }, CSS));

class LatencyLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { ...START };
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `ll-${Math.random().toString(36).slice(2, 8)}`;
    const slider = (field, label, min, max, step, show) => {
      const id = `${uid}-${field}`;
      const out = h('output', { for: id });
      const input = h('input', { id, type: 'range', min, max, step, oninput: () => { this.state[field] = Number(input.value); this.changed(); } });
      this.syncs.push(() => { input.value = this.state[field]; out.textContent = show(this.state[field]); input.setAttribute('aria-valuetext', show(this.state[field])); });
      return h('div', {}, h('label', { class: 'll-label', for: id }, h('span', {}, label), out), input);
    };
    const metric = (value, label) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state.metric = value; this.changed(); } }, label);
      this.syncs.push(() => b.setAttribute('aria-pressed', String(this.state.metric === value)));
      return b;
    };
    this.syncs = [];
    const box = h('input', { type: 'checkbox', onchange: () => { this.state.leaveOut = box.checked; this.changed(); } });
    this.syncs.push(() => { box.checked = this.state.leaveOut; });

    this.bars = h('div', { class: 'll-bars', role: 'img' });
    this.axis = h('div', { class: 'll-axis', 'aria-hidden': 'true' });
    this.rows = MARKS.map(([, name]) => {
      const value = h('b');
      const dot = h('i');
      return { value, dot, el: h('div', { class: 'll-row' }, h('span', {}, h('span', {}, name), value), h('div', { class: 'll-track', 'aria-hidden': 'true' }, dot)) };
    });
    this.count = h('p', { class: 'll-count', role: 'status' });

    this.append(
      h('section', { 'aria-label': 'Settings' },
        h('div', { class: 'll-buttons', role: 'group', 'aria-label': 'What is timed', style: 'margin-bottom:1.1rem' },
          metric('total', 'the whole reply'), metric('ttft', 'the first text')),
        h('div', { class: 'll-controls' },
          slider('slowPct', 'Requests that meet a busy moment', 0, 12, 1, (v) => `${v} in 100`),
          slider('limitS', 'The client gives up after', 6, 60, 2, (v) => `${v} s`)),
        h('label', { class: 'll-check', style: 'margin-top:.6rem' }, box, h('span', {}, 'Leave out the requests that gave up')),
        h('div', { class: 'll-buttons', style: 'margin-top:.6rem' },
          h('button', { type: 'button', class: 'btn', onclick: () => { this.state.seed += 1; this.changed(); } }, 'Another 1,000 requests'),
          h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = { ...START }; this.changed(); } }, 'Reset'))),
      h('section', { 'aria-label': 'Timings' },
        h('p', { class: 'll-note', style: 'margin-bottom:.9rem' }, 'Simulated requests, counted by the second they took. Not a measurement of any vendor.'),
        h('div', { class: 'll-plot' }, this.bars, this.axis),
        ...this.rows.map((r) => r.el),
        this.count));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { metric, slowPct, limitS, leaveOut, seed } = this.state;
    this.syncs.forEach((f) => f());
    const rows = simulate({ seed, slowPct, limitMs: limitS * 1000 });
    const waits = waitsOf(rows, metric, leaveOut, limitS * 1000);
    const bins = new Array(Math.max(16, Math.ceil(Math.max(...waits) / BIN))).fill(0);
    for (const w of waits) bins[Math.min(bins.length - 1, Math.floor(w / BIN))] += 1;
    const most = Math.max(...bins);
    const span = bins.length * BIN;
    this.bars.replaceChildren(...bins.map((c) => h('i', { style: `height:${c ? Math.max(2, (c / most) * 100) : 0}%` })));
    this.axis.replaceChildren(...[0, 0.5, 1].map((f) => h('span', {}, `${((span * f) / 1000).toFixed(f === 0.5 && bins.length % 2 ? 1 : 0)} s`)));
    const stats = MARKS.map(([p]) => (p === 'mean' ? mean(waits) : percentile(waits, p)));
    this.bars.setAttribute('aria-label', `Bars: how many of ${waits.length} requests took each number of seconds, from 0 to ${bins.length}. The tallest bar holds ${most}.`);
    stats.forEach((v, i) => { this.rows[i].value.textContent = sec(v); this.rows[i].dot.style.left = `${Math.min(100, (v / span) * 100)}%`; });
    const gaveUp = rows.filter((r) => r.outcome === 'timeout').length;
    const refused = rows.filter((r) => r.outcome === 'error').length;
    this.count.textContent = `Sent 1000. Refused at once: ${refused}, not in the chart. Gave up: ${gaveUp}${gaveUp ? (leaveOut ? ', left out of the chart' : ', in the chart as a wait') : ''}.`;
  }
}

/* ---------- flow: twenty-requests ---------- */

function twentyRequests(input) {
  const state = input ? JSON.parse(input) : { ...START };
  const limitMs = state.limitS * 1000;
  const all = simulate({ seed: state.seed, slowPct: state.slowPct, limitMs });
  const seen = all.filter((r) => r.outcome === 'ok' || (r.outcome === 'timeout' && !state.leaveOut));
  const some = seen.slice(0, 20).map((r, k) => ({ k, wait: waitsOf([r], state.metric, false, limitMs)[0] }));
  const sorted = [...some].sort((a, b) => a.wait - b.wait || a.k - b.k);
  const waits = some.map((s) => s.wait);
  const avg = mean(waits);
  const [p50, p95] = [percentile(waits, 50), percentile(waits, 95)];
  const longer = waits.filter((w) => w > avg).length;
  const what = state.metric === 'ttft' ? 'time to first text' : 'time to the whole reply';
  const one = all.find((r) => r.outcome === 'ok');
  const every = waitsOf(all, state.metric, state.leaveOut, limitMs);
  const top = Math.max(...waits);

  // One request as three boxes. Widths are not to scale, because waiting and reading can be tiny.
  const timeline = (layer, api) => {
    const parts = [['waiting', one.parts.waiting], ['reading', one.parts.reading], ['writing', one.parts.writing]];
    const at = parts.map((_, i) => (api.narrow ? { x: 20, y: 14 + i * 84 + (i === 2 ? 46 : 0), w: 320 } : { x: 14 + i * 236, y: 40, w: 220 }));
    parts.forEach(([name, ms], i) => api.box(name, at[i].x, at[i].y, at[i].w, 58, name, { sub: sec(ms), on: i === 2, k: 'request' }));
    if (api.narrow) {
      api.text('first', 180, 200, `first text at ${sec(one.ttft)}`, { anchor: 'middle', on: true });
      api.text('end', 180, 316, `end at ${sec(one.total)}`, { anchor: 'middle' });
    } else {
      api.text('first', 478, 126, `first text at ${sec(one.ttft)}`, { anchor: 'middle', on: true });
      api.text('end', 706, 126, `end at ${sec(one.total)}`, { anchor: 'end' });
      api.text('scale', 14, 24, 'The widths are not to scale.', { muted: true });
    }
  };

  const chart = ({ order, on = [], line }) => (layer, api) => {
    const [left, width, base, tall] = api.narrow ? [10, 340, 230, 180] : [20, 680, 230, 180];
    const step = width / 20;
    order.forEach((s, slot) => {
      const height = Math.max(2, (s.wait / top) * tall);
      api.h('rect', { 'data-id': `bar-${s.k}`, class: `ll-bar${on.includes(slot) ? ' on' : on.length ? ' dim' : ''}`, x: left + slot * step + 2, y: base - height, width: step - 4, height, rx: 2 });
    });
    api.h('line', { 'data-id': 'base', class: 'll-base', x1: left, y1: base, x2: left + width, y2: base });
    api.text('low', left, base + 22, order === sorted ? 'fastest' : 'sent first', { muted: true });
    api.text('high', left + width, base + 22, order === sorted ? 'slowest' : 'sent last', { muted: true, anchor: 'end' });
    on.forEach((slot) => {
      const s = order[slot];
      const x = left + (slot + 0.5) * step;
      api.text(`v-${s.k}`, Math.min(left + width, x + step), base - (s.wait / top) * tall - 10, sec(s.wait), { on: true, anchor: 'end' });
    });
    if (line != null) {
      const y = base - (line / top) * tall;
      api.h('line', { 'data-id': 'mean', class: 'll-line', x1: left, y1: y, x2: left + width, y2: y });
      api.text('mean-t', left, y - 8, `mean ${sec(line)}`, {});
    }
  };

  return {
    height: 270,
    steps: [
      { caption: `One request. The first text comes at ${sec(one.ttft)}, the end at ${sec(one.total)}.`,
        why: 'The part before the first text is the time to first token. The part after it sets the tokens per second.',
        render: timeline, data: { request: { waiting_ms: one.parts.waiting, reading_ms: one.parts.reading, writing_ms: one.parts.writing, tokens: one.tokens } } },
      { caption: `Twenty requests, in the order they were sent. Each bar is one ${what}.`, why: 'Look for a trend here before you sort: sorting throws the order away.',
        render: chart({ order: some }), data: { waits_ms: waits } },
      { caption: 'Sort them, fastest first.', render: chart({ order: sorted }), data: { sorted_ms: sorted.map((s) => s.wait) } },
      { caption: `p50 is number 10 of 20: ${sec(p50)}.`, why: 'Half of the requests took this long or less.', render: chart({ order: sorted, on: [9] }), data: { p50_ms: p50 },
        ask: { q: 'Twenty sorted requests. Which one, counted from the fastest, is p50?', kind: 'number', accept: 10, reveal: '50 in 100 of 20 is 10. The tenth has half of the requests at or below it.' } },
      { caption: `p95 is number 19 of 20: ${sec(p95)}.`, why: 'With twenty requests, p95 rests on the two slowest. One more slow request can change it.', render: chart({ order: sorted, on: [18] }), data: { p95_ms: p95 },
        ask: { q: 'And which one is p95?', kind: 'number', accept: 19, reveal: '95 in 100 of 20 is 19.' } },
      { caption: `The mean is ${sec(avg)}. ${longer} of the 20 took longer.`, why: 'The mean says nothing about how slow the slowest bars are. A few very slow ones can pull it far above p50.', render: chart({ order: sorted, line: avg }), data: { mean_ms: Math.round(avg) } },
      { caption: `Twenty are too few. They say p95 is ${sec(p95)}. All ${every.length} say ${sec(percentile(every, 95))}.`, why: 'Press "Another 1,000 requests" above a few times and see which of the two moves more.',
        render: chart({ order: sorted, on: [18] }), data: { p95_of_20_ms: p95, p95_of_all_ms: percentile(every, 95), requests: every.length } },
    ],
  };
}

if (!customElements.get('latency-lab')) customElements.define('latency-lab', LatencyLab);
window.LA.flows.register('twenty-requests', twentyRequests);
