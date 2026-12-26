// "RNNs and LSTMs" lesson: <memory-fade> and the flow "correction-walks-back".
// The two cells and fade() are a copy of code/_lib/memory_lab.py. If that file changes, change this copy too.
// Everything drawn here is computed from the reader's settings, on untrained networks with seeded weights.

/* ---------- the port (copied from memory_lab.py) ---------- */

const M = 2147483647;
const N = 8;

function draws(seed) {
  let state = seed * 7919 + 1;
  const next = () => { state = (state * 16807) % M; return state / M; };
  for (let i = 0; i < 3; i += 1) next();
  return next;
}
function normals(seed) {
  const r = draws(seed);
  return () => { const a = Math.sqrt(-2 * Math.log(r())); return a * Math.cos(2 * Math.PI * r()); };
}
const sigmoid = (z) => (z > -700 ? 1 / (1 + Math.exp(-z)) : 0);
const dot = (a, b) => { let sum = 0; for (let i = 0; i < a.length; i += 1) sum += a[i] * b[i]; return sum; };

function newNet(kind, { scale = 1, forget = 1 } = {}, seed = 1) {
  const g = normals(seed + 60);
  const scores = kind === 'rnn' ? N : 4 * N;
  const table = (rows, columns, size) => Array.from({ length: rows }, () => Array.from({ length: columns }, () => size * g()));
  return { kind, x: table(6, scores, 0.5), h: table(scores, N, scale / Math.sqrt(N)),
    b: Array.from({ length: scores }, (_, j) => (kind === 'lstm' && j < N ? forget : 0)) };
}
function read(net, symbols) {
  const log = [{ h: Array(N).fill(0), c: Array(N).fill(0) }];
  for (const s of symbols) {
    const last = log[log.length - 1];
    const z = net.h.map((w, j) => net.x[s][j] + net.b[j] + dot(w, last.h));
    if (net.kind === 'rnn') { log.push({ h: z.map(Math.tanh) }); continue; }
    const f = z.slice(0, N).map(sigmoid);
    const i = z.slice(N, 2 * N).map(sigmoid);
    const g = z.slice(2 * N, 3 * N).map(Math.tanh);
    const o = z.slice(3 * N).map(sigmoid);
    const c = f.map((fj, j) => fj * last.c[j] + i[j] * g[j]);
    log.push({ h: o.map((oj, j) => oj * Math.tanh(c[j])), c, parts: [f, i, g, o] });
  }
  return log;
}
function stepBack(net, log, t, dh, dc) {
  const now = log[t];
  let dz;
  let after = null;
  if (net.kind === 'rnn') dz = dh.map((d, j) => d * (1 - now.h[j] * now.h[j]));
  else {
    const [f, i, g, o] = now.parts;
    const bent = now.c.map(Math.tanh);
    const total = dc.map((a, j) => a + dh[j] * o[j] * (1 - bent[j] * bent[j]));
    dz = [...total.map((d, j) => d * log[t - 1].c[j] * f[j] * (1 - f[j])), ...total.map((d, j) => d * g[j] * i[j] * (1 - i[j])),
      ...total.map((d, j) => d * i[j] * (1 - g[j] * g[j])), ...dh.map((d, j) => d * bent[j] * o[j] * (1 - o[j]))];
    after = total.map((d, j) => d * f[j]);
  }
  const before = Array(N).fill(0);
  dz.forEach((d, r) => { if (d) for (let k = 0; k < N; k += 1) before[k] += d * net.h[r][k]; });
  return [before, after];
}
/** What is left of a slope of size 1 at the last state, 0, 1, 2 ... steps further back. */
export function fade(net, symbols) {
  const log = read(net, symbols);
  const totals = Array(symbols.length + 1).fill(0);
  for (let j = 0; j < N; j += 1) {
    const one = Array.from({ length: N }, (_, k) => (k === j ? 1 : 0));
    let [dh, dc] = net.kind === 'rnn' ? [one, null] : [Array(N).fill(0), one];
    for (let back = 0; back <= symbols.length; back += 1) {
      totals[back] += dot(dc ?? dh, dc ?? dh);
      if (back < symbols.length) [dh, dc] = stepBack(net, log, symbols.length - back, dh, dc);
    }
  }
  return totals.map((v) => Math.sqrt(v / N));
}
export function theSymbols(gap = 40) {
  const r = draws(3);
  return [Math.floor(r() * 2), ...Array.from({ length: gap }, () => 2 + Math.floor(r() * 4))];
}
const FIRST = { scale: 1, forget: 1 };
const STEPS = 40;
const kept = new Map();
export function both({ scale, forget }) {
  const key = `${scale}|${forget}`;
  if (!kept.has(key)) {
    const symbols = theSymbols(STEPS);
    kept.set(key, { rnn: fade(newNet('rnn', { scale }), symbols), lstm: fade(newNet('lstm', { forget }), symbols) });
  }
  return kept.get(key);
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
/** Two digits, and words where the zeros would not fit. */
const say = (v) => (v >= 1000 ? (Number(v.toPrecision(2))).toLocaleString('en') : v >= 10 ? v.toFixed(0) : v >= 0.001 ? String(Number(v.toPrecision(2))) : v >= 1e-6 ? v.toFixed(1 - Math.floor(Math.log10(v))) : v >= 1e-9 ? 'below a millionth' : 'below a billionth');
const short = (v) => (v < 1e-6 ? '≈ 0' : say(v));

const CSS = `
.part > memory-fade { max-width: var(--wide); clear: right; }
memory-fade { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: var(--box); }
memory-fade p { margin: 0; }
memory-fade .mf-set { display: flex; flex-wrap: wrap; gap: .75rem 1.25rem; margin-bottom: 1rem; }
memory-fade label { display: block; color: var(--muted); font-size: .875rem; line-height: 1.5; }
memory-fade select { display: block; margin-top: .2rem; min-width: 8rem; }
memory-fade svg { display: block; width: 100%; height: auto; }
memory-fade svg text { fill: var(--muted); font: 13px var(--sans); }
memory-fade svg text.mf-name { fill: var(--text); paint-order: stroke; stroke: var(--surface); stroke-width: 4px; }
memory-fade .mf-axis { stroke: var(--line); fill: none; }
memory-fade .mf-one { stroke: var(--muted); stroke-dasharray: 3 4; fill: none; }
memory-fade .mf-rnn { fill: none; stroke: var(--text); stroke-width: 2.25; }
memory-fade .mf-lstm { fill: none; stroke: var(--accent); stroke-width: 2.25; }
memory-fade .mf-read { margin-top: .75rem; line-height: 1.65; }
.mfl-rnn { fill: var(--text); fill-opacity: .55; }
.mfl-lstm { fill: var(--accent); }`;

/* ---------- <memory-fade> ---------- */

const [LOW, HIGH] = [-12, 4];                              // powers of ten on the chart
const clamp = (v) => Math.max(LOW, Math.min(HIGH, Math.log10(Math.max(v, 1e-300))));

const Base = globalThis.HTMLElement ?? class {};
class MemoryFade extends Base {
  connectedCallback() {
    if (this.setting) return;
    this.setting = { ...FIRST };
    // The flow listens to this element's own events, not to those of the fields inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const pick = (field, label, options) => {
      const box = el('select', { onchange: () => { this.setting[field] = Number(box.value); this.changed(); } },
        ...options.map(([v, text]) => el('option', { value: v }, text)));
      box.value = String(this.setting[field]);
      return el('label', {}, label, box);
    };
    this.chart = el('div');
    this.read = el('p', { class: 'mf-read', role: 'status' });
    this.append(el('div', { class: 'mf-set' },
      pick('scale', "RNN's weights", [[0.5, '0.5'], [1, '1 (usual start)'], [1.5, '1.5'], [3, '3']]),
      pick('forget', "LSTM's forget bias", [[0, '0'], [1, '1'], [3, '3']])), this.chart, this.read);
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
    const { rnn, lstm } = both(this.setting);
    const W = this.wide ? 680 : 350;
    const [left, right, up, low] = [64, W - 12, 30, this.wide ? 300 : 270];
    const X = (step) => left + (step / STEPS) * (right - left);
    const Y = (v) => low - ((clamp(v) - LOW) / (HIGH - LOW)) * (low - up);
    const s = svg('svg', { viewBox: `0 0 ${W} ${low + 44}`, role: 'img',
      'aria-label': `What is left of a correction of size 1, by steps back. After 10 steps: RNN ${say(rnn[10])}, LSTM ${say(lstm[10])}. After 40 steps: RNN ${say(rnn[40])}, LSTM ${say(lstm[40])}.` });
    s.append(svg('text', { x: 4, y: 16 }, 'what is left of the correction'));
    for (const [power, name] of [[3, '1,000'], [0, '1'], [-3, '0.001'], [-6, 'millionth'], [-9, 'billionth'], [-12, '≈ 0']]) {
      const y = Y(10 ** power);
      s.append(svg('path', { class: power ? 'mf-axis' : 'mf-one', d: `M${left} ${y}H${right}` }), svg('text', { x: left - 6, y: y + 4, 'text-anchor': 'end' }, name));
    }
    for (const step of [0, 10, 20, 30, 40]) s.append(svg('text', { x: X(step), y: low + 18, 'text-anchor': step === 0 ? 'start' : step === 40 ? 'end' : 'middle' }, String(step)));
    s.append(svg('text', { x: right, y: low + 38, 'text-anchor': 'end' }, 'steps back from the answer'));
    const line = (values, cls) => s.append(svg('path', { class: cls, d: values.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(v).toFixed(1)}`).join('') }));
    line(rnn, 'mf-rnn');
    line(lstm, 'mf-lstm');
    // Labels near step 27: the higher line gets its name above, the lower one below.
    const at = 27;
    const rnnAbove = Y(rnn[at]) < Y(lstm[at]);
    for (const [name, values, above] of [['RNN', rnn, rnnAbove], ['LSTM', lstm, !rnnAbove]]) {
      const y = Y(values[at]) + (above ? -12 : 22);
      s.append(svg('text', { class: 'mf-name', x: X(at), y: Math.max(up + 6, Math.min(low - 6, y)), 'text-anchor': above ? 'start' : 'end' }, name));
    }
    this.chart.replaceChildren(s);
    this.read.textContent = `After 10 steps back: RNN ${say(rnn[10])}, LSTM ${say(lstm[10])}. After 40: RNN ${say(rnn[40])}, LSTM ${say(lstm[40])}.`
      + `${rnn[40] > 10 ? ' This RNN explodes.' : ''}`;
  }
}

/* ---------- flow: correction-walks-back ---------- */

export function walksBack(input) {
  const setting = input ? JSON.parse(input) : FIRST;
  const { rnn, lstm } = both(setting);
  const stops = [0, 1, 2, 5, 10, 20, 40];
  const column = (api, i) => (api.narrow ? 8 + i * 50 : 100 + i * 86);
  const wide = (api) => (api.narrow ? 46 : 72);
  const tiny = (v) => (v < 1e-6 ? '≈ 0' : v < 0.0095 ? v.toExponential(0).replace('e-', 'e−') : v >= 1000 ? `${Math.round(v / 1000)}k` : v >= 10 ? v.toFixed(0) : String(Number(v.toPrecision(2))));
  const show = (upto) => (_, api) => {
    const rows = [['LSTM', lstm, 'mfl-lstm', 104], ['RNN', rnn, 'mfl-rnn', 226]];
    for (const [name, values, cls, base] of rows) {
      api.text(`n${name}`, 8, api.narrow ? base - 78 : base - 24, name, { size: 15 });
      stops.forEach((step, i) => {
        if (step > upto) return;
        const tall = Math.max(2, Math.min(64, ((clamp(Math.min(values[step], 1000)) + 6) / 9) * 64));
        const mid = column(api, i) + wide(api) / 2;
        api.h('rect', { 'data-id': `${name}${step}`, 'data-k': name, class: cls, x: mid - 11, y: base - tall, width: 22, height: tall, rx: 3 });
        api.text(`${name}v${step}`, mid, base + 17, tiny(values[step]), { anchor: 'middle', size: api.narrow ? 12 : 14, k: name });
      });
    }
    stops.forEach((step, i) => api.text(`s${step}`, column(api, i) + wide(api) / 2, 268, String(step), { anchor: 'middle', muted: true, size: 13, dim: step > upto }));
    api.text('axis', 8, 290, 'steps back. The bars are logarithmic', { muted: true, size: 13 });
  };
  const data = (upto) => Object.fromEntries([['LSTM', lstm], ['RNN', rnn]].map(([name, v]) => [name, Object.fromEntries(stops.filter((s) => s <= upto).map((s) => [`${s} back`, Number(v[s].toPrecision(3))]))]));
  const guess = rnn[1] ** 10;
  return {
    height: 300,
    steps: [
      { caption: 'The answer was wrong. A correction of size 1 arrives at the last state.', why: 'Both networks have read the same 41 symbols.', render: show(0), data: data(0) },
      { caption: `One step back: the RNN keeps ${tiny(rnn[1])}, the LSTM ${tiny(lstm[1])}.`, why: 'RNN: times the tanh slope and the weights. LSTM: times the forget gate, plus side roads.', render: show(1), data: data(1) },
      { caption: 'Two and five steps back.', why: 'Every step multiplies again.', render: show(5), data: data(5) },
      { caption: `Ten steps back: RNN ${short(rnn[10])}, LSTM ${short(lstm[10])}.`, why: 'The factor is not the same at every step, so the simple power is only a guess.', render: show(10), data: data(10),
        ask: { q: `The first step kept ${tiny(rnn[1])} in the RNN. If all ten did, what would be left?`, kind: 'number', accept: Number(guess.toPrecision(2)), tolerance: Math.max(0.002, guess * 0.4),
          reveal: `${tiny(rnn[1])} to the power 10 is about ${say(guess)}. Measured: ${say(rnn[10])}.` } },
      { caption: `Forty steps back: RNN ${short(rnn[40])}, LSTM ${short(lstm[40])}.`,
        why: rnn[40] > 10 ? 'This RNN explodes: one step with such a slope can ruin a run.' : lstm[40] < 0.001 ? 'With its gate half open, the LSTM forgets as well.' : 'The first symbol can only be learned where something arrives.', render: show(40), data: data(40) },
    ],
  };
}

if (globalThis.document) {
  if (!document.getElementById('memory-fade-css')) document.head.append(el('style', { id: 'memory-fade-css' }, CSS));
  if (!customElements.get('memory-fade')) customElements.define('memory-fade', MemoryFade);
  window.LA.flows.register('correction-walks-back', walksBack);
}
