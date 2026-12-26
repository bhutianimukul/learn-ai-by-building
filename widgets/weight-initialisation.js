// "Weight initialisation" lesson: <init-lab> and the flow "signal-through-layers".
// measure() is a copy of stack() in code/_lib/signal_stack.py. If that file changes, change this copy too. Every bar is
// a real forward pass through random layers.

/* ---------- the port ---------- */

const ACTIVATIONS = { relu: (z) => (z > 0 ? z : 0), tanh: Math.tanh, none: (z) => z };
const NAMES = { relu: 'ReLU', tanh: 'tanh', none: 'none' };

function normals(seed) {
  let state = seed * 7919 + 1;
  const next = () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
  next(); next(); next();
  return () => { const a = next(); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * next()); };
}
function typical(rows) {
  let total = 0;
  for (const row of rows) for (const x of row) total += x * x;
  return Math.sqrt(total / (rows.length * rows[0].length));
}

const kept = new Map();
/** sizes[i]: typical size of the scores at layer i (0 is the input). flat[i]: share of values where the slope is almost 0. */
function measure({ scale, activation, width, depth, seed }) {
  const key = [scale, activation, width, depth, seed].join('/');
  if (kept.has(key)) return kept.get(key);
  const g = normals(seed);
  const table = (rows, columns, size) => Array.from({ length: rows }, () => Array.from({ length: columns }, () => size * g()));
  let x = table(30, width, 1);
  const sizes = [typical(x)];
  const flat = [0];
  for (let i = 0; i < depth; i++) {
    const layer = table(width, width, scale);
    const z = x.map((row) => layer.map((w) => { let s = 0; for (let k = 0; k < width; k++) s += w[k] * row[k]; return s; }));
    sizes.push(typical(z));
    x = z.map((row) => row.map(ACTIVATIONS[activation]));
    const isFlat = activation === 'tanh' ? (v) => Math.abs(v) > 0.97 : (v) => activation === 'relu' && v === 0;
    flat.push(x.flat().filter(isFlat).length / (30 * width));
  }
  const out = { sizes, flat };
  kept.set(key, out);
  return out;
}

/* ---------- words for numbers ---------- */

function show(v) {
  if (v === 0) return '0';
  if (v >= 0.01 && v < 1000) return String(Number(v.toPrecision(2)));
  const power = Math.floor(Math.log10(v));
  const up = String(power).replace(/./g, (c) => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]));
  return `${(v / 10 ** power).toFixed(1)}×10${up}`;
}
const fate = (v) => (v > 100 ? 'explodes' : v < 0.01 ? 'dies' : 'survives');
const PRESETS = {
  '0.01': { label: '0.01', of: () => 0.01 },
  1: { label: 'Weights of size 1', of: () => 1 },
  xavier: { label: 'Xavier', of: (n) => Math.sqrt(1 / n) },
  kaiming: { label: 'Kaiming', of: (n) => Math.sqrt(2 / n) },
};

/* ---------- <init-lab> ---------- */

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

const CSS = `
.part > init-lab { max-width: var(--wide); clear: right; }
init-lab { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: var(--box); }
init-lab p { margin: 0; line-height: 1.65; }
init-lab .il-row { display: flex; flex-wrap: wrap; gap: .6rem; margin-bottom: 1rem; }
init-lab .il-row.wide { gap: .75rem 1.5rem; }
init-lab .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
init-lab label { color: var(--muted); font-size: .875rem; line-height: 1.5; }
init-lab select { display: block; margin-top: .2rem; min-width: 7rem; }
init-lab svg { display: block; width: 100%; height: auto; margin-bottom: .6rem; }
init-lab svg text { fill: var(--muted); font: 12px var(--sans); }
init-lab .il-line { stroke: var(--line); }
init-lab .il-one { stroke: var(--muted); stroke-dasharray: 5 4; }
.il-bar { fill: var(--text); } .il-bar.gone { fill: var(--bad); }
.ft.il-gone { fill: var(--bad); }`;
if (!document.getElementById('init-lab-css')) document.head.append(el('style', { id: 'init-lab-css' }, CSS));

class InitLab extends HTMLElement {
  connectedCallback() {
    if (this.settings) return;
    this.settings = { preset: '1', activation: 'relu', width: 64, depth: 10, seed: 1 };
    // The flow listens to this element's own events, not to those of the fields inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const change = (patch) => { Object.assign(this.settings, patch); this.draw(); this.dispatchEvent(new Event('input', { bubbles: true })); };
    this.presetButtons = Object.entries(PRESETS).map(([preset, { label }]) => {
      const b = el('button', { type: 'button', class: 'btn', onclick: () => change({ preset }) }, label);
      b.dataset.preset = preset;
      return b;
    });
    const pick = (field, label, options) => {
      const box = el('select', { onchange: () => change({ [field]: field === 'activation' ? box.value : Number(box.value) }) },
        ...options.map((v) => el('option', { value: v }, NAMES[v] ?? String(v))));
      box.value = String(this.settings[field]);
      return el('label', {}, label, box);
    };
    this.chart = el('div');
    this.read = el('p', { role: 'status' });
    this.append(
      el('div', { class: 'il-row', role: 'group', 'aria-label': 'Size of the starting weights' }, ...this.presetButtons),
      el('div', { class: 'il-row wide' },
        pick('activation', 'Activation', ['relu', 'tanh', 'none']), pick('width', 'Width', [16, 64, 128]), pick('depth', 'Depth', [5, 10, 20]),
        el('button', { type: 'button', class: 'btn ghost', onclick: () => change({ seed: this.settings.seed + 1 }) }, 'Draw other weights')),
      this.chart, this.read);
    this.wide = this.clientWidth >= 560;
    new ResizeObserver(() => {
      const wide = this.clientWidth >= 560;
      if (wide !== this.wide) { this.wide = wide; this.draw(); }
    }).observe(this);
    this.draw();
  }

  get value() { return this.settings ? JSON.stringify(this.settings) : undefined; }

  draw() {
    const s = this.settings;
    const scale = PRESETS[s.preset].of(s.width);
    const { sizes, flat } = measure({ ...s, scale });
    this.presetButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.preset === s.preset)));
    const [W, H] = this.wide ? [680, 270] : [350, 270];
    const Y = (power) => H / 2 - 4 - Math.max(-12.5, Math.min(12.5, power)) * 9;
    const step = (W - 56) / sizes.length;
    const last = sizes.at(-1);
    const chart = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Typical size of the scores per layer: ${sizes.map((v, i) => `layer ${i}: ${show(v)}`).join(', ')}.` });
    for (let power = -12; power <= 12; power += 3) {
      chart.append(svg('line', { class: power ? 'il-line' : 'il-one', x1: 46, x2: W - 6, y1: Y(power), y2: Y(power) }));
      if (power % 6 === 0) chart.append(svg('text', { x: 40, y: Y(power) + 4, 'text-anchor': 'end' }, power === 0 ? '1' : show(10 ** power).replace('1.0×', '')));
    }
    sizes.forEach((v, i) => {
      const y = Y(Math.log10(v || 1e-300));
      chart.append(svg('rect', { class: `il-bar${fate(v) === 'survives' ? '' : ' gone'}`, x: 50 + i * step, width: Math.max(4, step - 5), y: Math.min(y, Y(0)) - 1, height: Math.abs(y - Y(0)) + 2, rx: 2 }));
      if (sizes.length <= 11 || i % 5 === 0) chart.append(svg('text', { x: 50 + i * step + (step - 5) / 2, y: H - 4, 'text-anchor': 'middle' }, String(i)));
    });
    this.chart.replaceChildren(chart);
    const share = Math.round(flat.at(-1) * 100);
    const extra = s.activation === 'tanh' ? ` ${share}% of the last layer's values are beyond ±0.97, where tanh is almost flat${share >= 40 ? ': too flat to learn well' : ''}.`
      : s.activation === 'relu' ? ` ReLU set ${share}% of the last layer's values to 0.` : '';
    this.read.textContent = `Weights of size ${show(scale)}. Layer 1: ${show(sizes[1])}. Layer ${s.depth}: ${show(last)}. The signal ${fate(last)}.${extra}`;
  }
}

/* ---------- flow: signal-through-layers ---------- */

function signalThroughLayers(input) {
  const s = input ? JSON.parse(input) : { preset: '1', activation: 'relu', width: 64, depth: 10, seed: 1 };
  const scale = PRESETS[s.preset].of(s.width);
  const { sizes } = measure({ ...s, scale });
  const bent = s.activation === 'none' ? '' : `, then ${NAMES[s.activation]}`;
  // One box for the layer the signal is in, and the sizes seen so far as a row under it.
  const at = (i, seen) => (layer, api) => {
    const middle = api.narrow ? 180 : 360;
    const gone = fate(sizes[i]) !== 'survives';
    api.box('layer', middle - 85, 14, 170, 64, i ? `layer ${i}` : 'input', { sub: i ? `${s.width} products per score` : `${s.width} numbers`, on: true, k: 'size' });
    api.text('now', middle, 116, `size ${show(sizes[i])}`, { anchor: 'middle', size: 22, k: 'size', cls: gone ? 'il-gone' : '' });
    const gap = api.narrow ? 84 : 130;
    seen.forEach((j, n) => {
      const x = middle + (n - (seen.length - 1) / 2) * gap;
      api.text(`layer-${j}`, x, 162, j ? `layer ${j}` : 'input', { anchor: 'middle', muted: true });
      api.text(`size-${j}`, x, 184, show(sizes[j]), { anchor: 'middle' });
    });
  };
  const steps = [0, 1, 2, 3].map((i) => ({
    caption: i ? `Layer ${i} multiplied the size by ${show(sizes[i] / sizes[i - 1])}.` : `The input has numbers of size ${show(sizes[0])}. The weights have size ${show(scale)}.`,
    why: i === 1 ? `The rule: ${show(scale)} × √${s.width} = ${show(scale * Math.sqrt(s.width))}${bent}.` : i === 2 && s.activation === 'relu' ? 'This layer read values that ReLU had already cut, so it got a smaller signal than layer 1 did.' : '',
    render: at(i, [0, 1, 2, 3].slice(0, i + 1)), data: { size: sizes[i] },
  }));
  const last = sizes[s.depth];
  const answers = { explodes: 'above 100', survives: 'between 0.01 and 100', dies: 'below 0.01' };
  steps.push({
    caption: `Layer ${s.depth}: size ${show(last)}. The signal ${fate(last)}.`,
    why: s.activation === 'tanh' && s.preset === '1' ? 'It survives only because tanh cuts everything to ±1. Most values sit where tanh is flat, so little can be learned.' : '',
    render: at(s.depth, [0, 1, 2, 3, s.depth].slice(1)), data: { size: last },
    ask: { q: `Where will the size be at layer ${s.depth}?`, choices: Object.values(answers), accept: answers[fate(last)], reveal: `${show(last)}. The factor per layer is applied again and again.` },
  });
  return { height: 210, steps };
}

if (!customElements.get('init-lab')) customElements.define('init-lab', InitLab);
window.LA.flows.register('signal-through-layers', signalThroughLayers);
