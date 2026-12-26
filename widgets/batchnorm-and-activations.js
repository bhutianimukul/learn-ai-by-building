// "Activations, gradients and normalisation" lesson: <layer-xray> and the flow "one-neuron-one-batch".
// The network and its training are a copy of code/_lib/norm_lab.py. If that file changes, change this copy too.
// Everything drawn here is computed from the reader's settings.

/* ---------- the port (copied from norm_lab.py) ---------- */

const EPS = 1e-5;
const [CONTEXT, CODE, WIDTH, DEPTH] = [3, 4, 20, 5];
const M = 2147483647;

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
const STARTS = ['b', 'd', 'f', 'g', 'k', 'l', 'm', 'n', 'r', 's', 't', 'v', 'z', 'th', 'sh'];
const MIDDLES = ['l', 'm', 'n', 'r', 'v', 'd', 'th', 'nd', 'rn', 'll'];
const ENDS = ['', '', '', 'n', 'r', 's', 'l', 'th'];
const VOWELS = [['e', 'i'], ['a', 'o', 'u']];
const SYMBOLS = [...'.abdefghiklmnorstuvz'];

function makeNames(howMany, seed) {
  const r = draws(seed);
  const names = [];
  const choose = (options) => options[Math.floor(r() * options.length)];
  while (names.length < howMany) {
    const vowels = VOWELS[r() < 0.5 ? 0 : 1];
    let name = r() < 0.85 ? choose(STARTS) : '';
    name += choose(vowels);
    const more = r() < 0.6 ? 1 : 2;
    for (let i = 0; i < more; i += 1) { name += choose(MIDDLES); name += choose(vowels); }
    names.push(name + choose(ENDS));
  }
  return names;
}
function examples(names) {
  const out = [];
  for (const name of names) {
    const text = `${'.'.repeat(CONTEXT)}${name}.`;
    for (let i = CONTEXT; i < text.length; i += 1) out.push([text.slice(i - CONTEXT, i), SYMBOLS.indexOf(text[i])]);
  }
  return out;
}
let data;
function theData() {
  if (!data) {
    const g = normals(5);
    const letters = {};
    for (const s of SYMBOLS) letters[s] = Array.from({ length: CODE }, g);
    data = { letters, pairs: examples(makeNames(400, 1)) };
  }
  return data;
}
function batch(r, size = 32) {
  const { letters, pairs } = theData();
  const chosen = Array.from({ length: size }, () => pairs[Math.floor(r() * pairs.length)]);
  return { x: chosen.map(([before]) => [...before].flatMap((c) => letters[c])), answers: chosen.map(([, a]) => a), texts: chosen.map(([before]) => before) };
}
const BENDS = {
  tanh: [Math.tanh, (z, h) => 1 - h * h],
  relu: [(z) => (z > 0 ? z : 0), (z) => (z > 0 ? 1 : 0)],
};
const dot = (a, b) => { let sum = 0; for (let i = 0; i < a.length; i += 1) sum += a[i] * b[i]; return sum; };
const turn = (table) => table[0].map((_, j) => table.map((row) => row[j]));

function newNet(scale, activation, norm, seed = 1, last = 0.1) {
  const g = normals(seed + 40);
  const layers = [];
  let inputs = CONTEXT * CODE;
  for (let i = 0; i <= DEPTH; i += 1) {
    const size = (i < DEPTH ? scale : last) / Math.sqrt(inputs);
    const width = inputs;
    layers.push(Array.from({ length: i < DEPTH ? WIDTH : SYMBOLS.length }, () => Array.from({ length: width }, () => size * g())));
    inputs = WIDTH;
  }
  const fill = (v) => Array.from({ length: DEPTH }, () => Array(WIDTH).fill(v));
  return { layers, activation, norm, gain: fill(1), shift: fill(0) };
}
function forward(net, x) {
  const [bend] = BENDS[net.activation];
  const log = { read: [x], z: [], u: [], s: [], h: [], stats: [] };
  for (let i = 0; ; i += 1) {
    const z = log.read[i].map((row) => net.layers[i].map((w) => dot(w, row)));
    if (i === DEPTH) { log.out = z; return log; }
    let [u, s] = [z, z];
    const stats = turn(z).map((column) => {
      const mean = column.reduce((a, b) => a + b, 0) / column.length;
      return [mean, column.reduce((a, v) => a + (v - mean) ** 2, 0) / column.length];
    });
    if (net.norm) {
      u = z.map((row) => row.map((v, j) => (v - stats[j][0]) / Math.sqrt(stats[j][1] + EPS)));
      s = u.map((row) => row.map((v, j) => net.gain[i][j] * v + net.shift[i][j]));
    }
    const h = s.map((row) => row.map(bend));
    log.z.push(z); log.u.push(u); log.s.push(s); log.h.push(h); log.read.push(h); log.stats.push(stats);
  }
}
function shares(row) {
  const top = Math.max(...row);
  const e = row.map((v) => Math.exp(v - top));
  const total = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / total);
}
const lossOf = (out, answers) => -out.reduce((sum, row, i) => sum + Math.log(Math.max(shares(row)[answers[i]], 1e-300)), 0) / answers.length;

function backward(net, log, answers) {
  const slope = BENDS[net.activation][1];
  const n = answers.length;
  let d = log.out.map((row, i) => shares(row).map((p, j) => (p - (j === answers[i] ? 1 : 0)) / n));
  const g = { layers: [], gain: [], shift: [], blame: [] };
  for (let i = DEPTH; i >= 0; i -= 1) {
    if (i < DEPTH) {
      g.blame[i] = d;
      d = d.map((row, r) => row.map((b, j) => b * slope(log.s[i][r][j], log.h[i][r][j])));
      if (net.norm) {
        const us = turn(log.u[i]);
        [g.gain[i], g.shift[i]] = [[], []];
        d = turn(turn(d).map((dc, j) => {
          const all = dc.reduce((a, b) => a + b, 0);
          const allU = dot(dc, us[j]);
          g.shift[i][j] = all;
          g.gain[i][j] = allU;
          const k = net.gain[i][j] / Math.sqrt(log.stats[i][j][1] + EPS);
          return dc.map((v, r) => k * (v - all / n - (us[j][r] * allU) / n));
        }));
      }
    }
    const reads = turn(log.read[i]);
    g.layers[i] = turn(d).map((dc) => reads.map((column) => dot(dc, column)));
    if (i) {
      const into = turn(net.layers[i]);
      d = d.map((row) => into.map((w) => dot(row, w)));
    }
  }
  return g;
}
function train(net, steps, rate = 0.3, seed = 9) {
  const r = draws(seed);
  const move = (ws, gs) => ws.map((w, k) => w - rate * gs[k]);
  for (let t = 0; t < steps; t += 1) {
    const { x, answers } = batch(r);
    const g = backward(net, forward(net, x), answers);
    net.layers = net.layers.map((layer, i) => layer.map((ws, j) => move(ws, g.layers[i][j])));
    if (net.norm) for (const name of ['gain', 'shift']) net[name] = net[name].map((ws, i) => move(ws, g[name][i]));
  }
}
const typical = (v) => Math.sqrt(v.reduce((a, b) => a + b * b, 0) / v.length);
const spreadOf = (v) => { const mean = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length); };

const kept = new Map();
/** The whole report for one setting: per layer the values, the flat or dead share, the spread and the slope size. */
export function xray({ scale, activation, norm, steps }) {
  const key = [scale, activation, norm, steps].join('|');
  if (kept.has(key)) return kept.get(key);
  const net = newNet(scale, activation, norm);
  train(net, steps);
  const { x, answers, texts } = batch(draws(77));
  const log = forward(net, x);
  const g = backward(net, log, answers);
  const rows = log.h.map((h, i) => {
    const values = h.flat();
    const sick = activation === 'tanh'
      ? values.filter((v) => Math.abs(v) > 0.97).length / values.length
      : turn(h).filter((column) => Math.max(...column) === 0).length / WIDTH;
    return { values, sick, spread: spreadOf(values), slope: typical(g.blame[i].flat()) };
  });
  const out = { rows, loss: lossOf(log.out, answers), log, net, texts };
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
/** Two digits, never an exponent a phone cannot fit. */
const small = (v) => (!Number.isFinite(v) ? 'not a number' : v === 0 ? '0' : v < 1e-7 ? '≈ 0' : v >= 1000 ? v.toExponential(0).replace('+', '') : v >= 10 ? v.toFixed(0) : String(Number(v.toPrecision(2)).toFixed(Math.max(0, 1 - Math.floor(Math.log10(v))))));
const FIRST = { scale: 0.3, activation: 'tanh', norm: false, steps: 0 };
const GOOD = { tanh: 5 / 3, relu: Math.SQRT2 };
/** The menu says "right"; what is right depends on the activation. */
const resolve = (s) => ({ ...s, scale: s.scale === 'right' ? GOOD[s.activation] : Number(s.scale) });

const CSS = `
.part > layer-xray { max-width: var(--wide); clear: right; }
layer-xray { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: var(--box); }
layer-xray p { margin: 0; }
layer-xray .lx-set { display: flex; flex-wrap: wrap; gap: .75rem 1.25rem; margin-bottom: 1rem; }
layer-xray label { display: block; color: var(--muted); font-size: .875rem; line-height: 1.5; }
layer-xray select { display: block; margin-top: .2rem; min-width: 8rem; }
layer-xray svg { display: block; width: 100%; height: auto; }
layer-xray svg text { fill: var(--muted); font: 13px var(--sans); }
layer-xray svg text.lx-num { fill: var(--text); }
layer-xray svg text.lx-bad { fill: var(--bad); }
layer-xray .lx-bar { fill: var(--text); fill-opacity: .55; }
layer-xray .lx-edge { fill: var(--bad); }
layer-xray .lx-axis { stroke: var(--line); fill: none; }
layer-xray .lx-read { margin-top: .75rem; line-height: 1.65; }`;

/* ---------- <layer-xray> ---------- */

const BINS = 20;
const TOP = { tanh: 1, relu: 3 };                          // the right edge of the histogram
export function binsOf(values, activation) {
  const low = activation === 'tanh' ? -1 : 0;
  const counts = Array(BINS).fill(0);
  for (const v of values) counts[Math.max(0, Math.min(BINS - 1, Math.floor(((v - low) / (TOP[activation] - low)) * BINS) || 0))] += 1;
  return counts;
}

const Base = globalThis.HTMLElement ?? class {};
class LayerXray extends Base {
  connectedCallback() {
    if (this.setting) return;
    this.setting = { ...FIRST };
    // The flow listens to this element's own events, not to those of the fields inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const pick = (field, label, options, read = (v) => v) => {
      const box = el('select', { onchange: () => { this.setting[field] = read(box.value); this.changed(); } },
        ...options.map(([v, text]) => el('option', { value: v }, text)));
      box.value = String(this.setting[field]);
      return el('label', {}, label, box);
    };
    this.chart = el('div');
    this.read = el('p', { class: 'lx-read', role: 'status' });
    this.append(el('div', { class: 'lx-set' },
      pick('scale', 'Starting weights', [['0.3', 'too small'], ['right', 'about right'], ['5', 'too large']]),
      pick('norm', 'Normalisation', [['false', 'off'], ['true', 'on']], (v) => v === 'true'),
      pick('activation', 'Activation', [['tanh', 'tanh'], ['relu', 'ReLU']]),
      pick('steps', 'Training', [['0', 'none'], ['60', '60 steps']], Number)), this.chart, this.read);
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
    const s = resolve(this.setting);
    const { rows, loss } = xray(s);
    const isTanh = s.activation === 'tanh';
    const W = this.wide ? 680 : 350;
    const [left, right] = [24, this.wide ? 440 : 196];
    const [sickX, slopeX] = [this.wide ? 540 : 252, W - 4];
    const rowH = 56;
    const H = 32 + DEPTH * rowH + 24;
    const verdictOf = (r) => (!Number.isFinite(r.spread) ? 'broken' : isTanh ? (r.spread < 0.1 ? 'collapsed' : r.sick > 0.5 ? 'saturated' : 'ok') : r.sick > 0.5 ? 'dead' : r.spread < 0.1 ? 'collapsed' : r.spread > 10 ? 'exploding' : 'ok');
    const verdicts = rows.map(verdictOf);
    const g = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img',
      'aria-label': `Five hidden layers. ${rows.map((r, i) => `Layer ${i + 1}: ${verdicts[i]}, ${Math.round(r.sick * 100)}% ${isTanh ? 'flat' : 'dead'}, slope ${small(r.slope)}.`).join(' ')}` });
    g.append(svg('text', { x: left, y: 16 }, this.wide ? `the 640 values after ${isTanh ? 'tanh' : 'ReLU'}, layer by layer` : `values after ${isTanh ? 'tanh' : 'ReLU'}`),
      svg('text', { x: sickX, y: 16, 'text-anchor': 'end' }, isTanh ? 'flat' : 'dead'), svg('text', { x: slopeX, y: 16, 'text-anchor': 'end' }, 'slope'));
    rows.forEach((r, i) => {
      const base = 32 + (i + 1) * rowH - 10;
      g.append(svg('text', { x: 4, y: base - 14 }, String(i + 1)), svg('path', { class: 'lx-axis', d: `M${left} ${base}H${right}` }));
      const counts = binsOf(r.values, s.activation);
      const most = Math.max(...counts);
      const w = (right - left) / BINS;
      counts.forEach((c, k) => {
        if (!c) return;
        const tall = Math.max(1.5, (c / most) * 38);
        const edge = isTanh ? (k === 0 || k === BINS - 1) && r.sick > 0.5 : k === 0 && r.sick > 0.5;
        g.append(svg('rect', { class: edge ? 'lx-bar lx-edge' : 'lx-bar', x: (left + k * w + 0.5).toFixed(1), y: (base - tall).toFixed(1), width: (w - 1).toFixed(1), height: tall.toFixed(1) }));
      });
      const bad = verdicts[i] !== 'ok';
      g.append(svg('text', { class: r.sick > 0.5 ? 'lx-bad' : 'lx-num', x: sickX, y: base - 14, 'text-anchor': 'end' }, `${Math.round(r.sick * 100)}%`),
        svg('text', { class: 'lx-num', x: slopeX, y: base - 14, 'text-anchor': 'end' }, Number.isFinite(r.slope) ? small(r.slope) : 'none'));
      if (bad) g.append(svg('text', { class: 'lx-bad', x: slopeX, y: base + 3, 'text-anchor': 'end' }, verdicts[i]));
    });
    const y = H - 6;
    g.append(svg('text', { x: left, y }, isTanh ? '−1' : '0'), svg('text', { x: right, y, 'text-anchor': 'end' }, isTanh ? '1' : '3 or more'));
    if (isTanh) g.append(svg('text', { x: (left + right) / 2, y, 'text-anchor': 'middle' }, '0'));
    this.chart.replaceChildren(g);
    const sick = verdicts.map((v, i) => [v, i + 1]).filter(([v]) => v !== 'ok');
    const what = Number.isFinite(loss) ? `Loss on this batch: ${loss >= 1000 ? small(loss) : loss.toFixed(2)}; guessing evenly costs 3.00.` : 'The loss is not a number.';
    this.read.textContent = `${sick.length ? `Sick: ${sick.map(([v, i]) => `layer ${i} ${v}`).join(', ')}.` : 'No layer trips the alarm.'} ${what}`
      + `${s.steps && Math.abs(loss - 3) < 0.02 ? ' After 60 steps it has learned nothing.' : ''}`;
  }
}

/* ---------- flow: one-neuron-one-batch ---------- */

export function oneNeuron(input) {
  const s = resolve(input ? JSON.parse(input) : FIRST);
  const { log, net, texts } = xray(s);
  const [layer, neuron, shown] = [2, 0, 6];
  const isTanh = s.activation === 'tanh';
  const bend = BENDS[s.activation][0];
  const z = log.z[layer].map((row) => row[neuron]);
  const [mean, variance] = log.stats[layer][neuron];
  if (![mean, variance].every((v) => Number.isFinite(v) && Math.abs(v) < 1e12)) throw new Error('The scores of this network have grown beyond use. Choose another start, or switch normalisation on.');
  if (variance === 0) throw new Error('Layer 2 is dead, so this neuron gives the same score for every example and there is nothing to normalise. Choose another setting.');
  const root = Math.sqrt(variance + EPS);
  const [gain, shift] = [net.gain[layer][neuron], net.shift[layer][neuron]];
  const u = z.map((v) => (v - mean) / root);
  const after = u.map((v) => gain * v + shift);
  const num = (v) => { const a = Math.abs(v); return (a >= 1000 ? v.toExponential(1) : a >= 100 ? v.toFixed(0) : a >= 0.1 || a === 0 ? v.toFixed(2) : a >= 1e-5 ? String(Number(v.toPrecision(3))) : '≈ 0').replace('-', '−'); };
  const exact = (v) => Number(v.toPrecision(4));
  const first = Array.from({ length: shown }, (_, i) => i);
  const table = (names, columns) => (_, api) => {
    const w = api.narrow ? 92 : 140;
    const x0 = api.narrow ? 58 : 130;
    const gap = api.narrow ? 6 : 24;
    api.text('t0', 10, 24, 'input', { muted: true, size: 13 });
    names.forEach((name, c) => api.text(`h${c}`, x0 + c * (w + gap) + w / 2, 24, name, { anchor: 'middle', muted: true, size: 13 }));
    for (const i of first) {
      const y = 38 + i * 38;
      api.text(`x${i}`, 10, y + 20, texts[i], { mono: true, size: 14 });
      columns.forEach(([key, values, on], c) => api.box(`${key}${i}`, x0 + c * (w + gap), y, w, 30, num(values[i]), { on: Boolean(on), size: 14, k: key }));
    }
    api.text('more', 10, 38 + shown * 38 + 16, `6 of the 32 rows of the batch`, { muted: true, size: 13 });
  };
  const six = (values) => values.slice(0, shown).map(exact);
  const plain = z.map(bend);
  const bent = after.map(bend);
  const name = isTanh ? 'tanh' : 'ReLU';
  return {
    height: 300,
    steps: [
      { caption: 'Neuron 1 of layer 3 gives one score per example.', why: s.norm ? 'These are the scores before the normalisation of your network.' : 'Your network has no normalisation. Here is what it would do to these scores.',
        render: table(['score z'], [['z', z]]), data: { z: six(z) } },
      { caption: `Over all 32 rows the mean is ${num(mean)}. Subtract it.`, why: 'Now the numbers lie on both sides of 0.',
        render: table(['score z', '− mean'], [['z', z], ['c', z.map((v) => v - mean), true]]), data: { mean: exact(mean), z: six(z), c: six(z.map((v) => v - mean)) } },
      { caption: `The spread is ${num(root)}. Divide by it.`, why: 'Whatever the size was before, it is about 1 now.',
        render: table(['− mean', '÷ spread'], [['c', z.map((v) => v - mean)], ['u', u, true]]), data: { spread: exact(root), c: six(z.map((v) => v - mean)), u: six(u) },
        ask: { q: `The first row is ${num(z[0] - mean)} from the mean and the spread is ${num(root)}. What does it become?`, kind: 'number', accept: exact(u[0]), tolerance: Math.max(0.05, Math.abs(u[0]) * 0.06),
          reveal: `${num(z[0] - mean)} ÷ ${num(root)} = ${num(u[0])}.` } },
      { caption: `Times the gain ${num(gain)}, plus the shift ${num(shift)}.`, why: s.norm && s.steps ? 'Training moved both away from 1 and 0.' : 'They start at 1 and 0, so nothing changes yet. Training moves them.',
        render: table(['÷ spread', 'gain, shift'], [['u', u], ['s', after, true]]), data: { gain: exact(gain), shift: exact(shift), s: six(after) } },
      { caption: `Then ${name}. Compare it with ${name} of the raw score.`, why: `Spread over the batch: ${num(spreadOf(plain))} without normalisation, ${num(spreadOf(bent))} with it.`,
        render: table(['without', 'with'], [['p', plain], ['h', bent, true]]), data: { p: six(plain), h: six(bent) } },
    ],
  };
}

if (globalThis.document) {
  if (!document.getElementById('layer-xray-css')) document.head.append(el('style', { id: 'layer-xray-css' }, CSS));
  if (!customElements.get('layer-xray')) customElements.define('layer-xray', LayerXray);
  window.LA.flows.register('one-neuron-one-batch', oneNeuron);
}
