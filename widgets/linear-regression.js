// "Classical ML 1: linear regression" lesson: the <line-bench> and the flow "line-by-formula".
// The disk's five readings are those of code/_lib/line_fit.py. Every number is computed from the reader's readings.

/* ---------- logic: start ---------- */

const HOURS = [0, 1, 2, 3, 4];
const USED = [51, 52, 55, 60, 62];
const LIMIT = 100;
const RATE = 0.1;
const sum = (list) => list.reduce((a, b) => a + b, 0);
const mean = (list) => sum(list) / list.length;

function fitLine(ys) {
  const [mx, my] = [mean(HOURS), mean(ys)];
  const dx = HOURS.map((x) => x - mx);
  const dy = ys.map((y) => y - my);
  const products = dx.map((d, i) => d * dy[i]);
  const spread = sum(dx.map((d) => d * d));
  const w = sum(products) / spread;
  return { mx, my, dx, dy, products, together: sum(products), spread, w, b: my - w * mx };
}
const missesOf = (w, b, ys) => HOURS.map((x, i) => w * x + b - ys[i]);
const lossOf = (w, b, ys) => mean(missesOf(w, b, ys).map((m) => m * m));

function downhill(w, b, ys, steps) {
  for (let k = 0; k < steps; k += 1) {
    const misses = missesOf(w, b, ys);
    const [sw, sb] = [2 * mean(misses.map((m, i) => m * HOURS[i])), 2 * mean(misses)];
    [w, b] = [w - RATE * sw, b - RATE * sb];
  }
  return [w, b];
}
/** Hours from the last reading until the line reaches the limit, or null when it does not rise. */
const hoursLeft = (w, b) => (w <= 1e-9 ? null : (LIMIT - b) / w - HOURS.at(-1));

/* ---------- logic: end ---------- */

const num = (x, d = 2) => String(Number(x.toFixed(d)) + 0).replace('-', '−');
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

const CSS = `
.part > line-bench { max-width: var(--wide); clear: right; }
line-bench { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
line-bench p { margin: 0; }
line-bench .lr-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1.5rem; padding: var(--box); }
line-bench .lr-side { display: grid; gap: 1.1rem; align-content: start; min-width: 0; }
line-bench .lr-label { display: block; margin-bottom: .3rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
line-bench .lr-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
line-bench .btn[aria-pressed=true] { border-color: var(--text); background: var(--line); }
line-bench input[type=range] { width: 100%; }
line-bench svg { display: block; width: 100%; height: auto; }
line-bench svg text { fill: var(--muted); font: 400 12px var(--sans); }
line-bench .lr-axis { stroke: var(--line); }
line-bench .lr-limit { stroke: var(--bad); stroke-dasharray: 5 4; }
line-bench .lr-line { stroke: var(--accent); stroke-width: 2; }
line-bench .lr-miss { stroke: var(--muted); stroke-width: 1.5; }
line-bench .lr-dot { fill: var(--text); }
line-bench .lr-dot.on { stroke: var(--accent); stroke-width: 2.5; }
line-bench .lr-read { padding: .8rem .9rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .9375rem/1.7 var(--mono); overflow-wrap: anywhere; }
line-bench .lr-say { font-weight: 600; }
@container (max-width: 640px) { line-bench .lr-body { grid-template-columns: minmax(0, 1fr); } }`;

const W = 360;
const H = 270;
const TOP = 110;
const END = 6;
const px = (x) => 36 + (x / END) * (W - 48);
const py = (y) => H - 28 - (y / TOP) * (H - 40);
const fresh = () => ({ used: [...USED], at: 4, w: 0, b: 20, steps: 0 });

class LineBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('line-bench-css')) document.head.append(h('style', { id: 'line-bench-css' }, CSS));
    const uid = `lr-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = fresh();

    const slider = (key, text, min, max, step, onmove) => {
      const input = h('input', { id: `${uid}-${key}`, type: 'range', min, max, step, oninput: () => { onmove(Number(input.value)); this.changed(); } });
      const shown = h('output', { for: input.id });
      return { input, shown, row: h('div', {}, h('label', { class: 'lr-label', for: input.id }, text, ' ', shown), input) };
    };
    this.slope = slider('w', 'Slope w, GB per hour:', -10, 30, 0.1, (v) => { this.state.w = v; this.state.steps = 0; });
    this.start = slider('b', 'Start b, GB at hour 0:', 0, 100, 0.5, (v) => { this.state.b = v; this.state.steps = 0; });
    this.reading = slider('y', 'Reading, GB:', 0, 100, 1, (v) => { this.state.used[this.state.at] = v; });
    this.hours = HOURS.map((hour) => h('button', { type: 'button', class: 'btn', 'aria-label': `Reading of hour ${hour}`, onclick: () => { this.state.at = hour; this.changed(); } }, String(hour)));
    this.read = h('div', { class: 'lr-read' });
    this.say = h('p', { class: 'lr-say', role: 'status' });
    this.plot = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img' });

    const formula = h('button', { type: 'button', class: 'btn primary', onclick: () => {
      const best = fitLine(this.state.used);
      Object.assign(this.state, { w: best.w, b: best.b, steps: 0 });
      this.changed();
    } }, 'Use the formula');
    const walk = h('button', { type: 'button', class: 'btn', onclick: () => {
      [this.state.w, this.state.b] = downhill(this.state.w, this.state.b, this.state.used, 10);
      this.state.steps += 10;
      this.changed();
    } }, '10 steps downhill');
    const back = h('button', { type: 'button', class: 'btn ghost', onclick: () => { Object.assign(this.state, { w: 0, b: 20, steps: 0 }); this.changed(); } }, 'Reset the line');
    const all = h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = fresh(); this.changed(); } }, 'Reset everything');

    this.append(h('div', { class: 'lr-body' },
      h('div', { class: 'lr-side' }, this.plot, this.read),
      h('div', { class: 'lr-side' },
        this.slope.row, this.start.row,
        h('div', { class: 'lr-buttons' }, formula, walk, back),
        this.say,
        h('div', {}, h('span', { class: 'lr-label' }, 'Change the reading of hour'), h('div', { class: 'lr-buttons', role: 'group', 'aria-label': 'Which reading to change' }, ...this.hours)),
        this.reading.row,
        h('div', { class: 'lr-buttons' }, all))));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { used, at, w, b, steps } = this.state;
    for (const [part, value, unit] of [[this.slope, w, 'GB per hour'], [this.start, b, 'GB'], [this.reading, used[at], 'GB']]) {
      part.input.value = value;
      part.input.setAttribute('aria-valuetext', `${num(value)} ${unit}`);
      part.shown.textContent = num(value);
    }
    this.hours.forEach((button, i) => button.setAttribute('aria-pressed', String(i === at)));

    // The part of the line inside the picture.
    let [x1, x2] = [0, END];
    if (Math.abs(w) > 1e-9) {
      const [low, high] = [(0 - b) / w, (TOP - b) / w].sort((p, q) => p - q);
      [x1, x2] = [Math.max(0, low), Math.min(END, high)];
    }
    const inside = (y) => Math.min(TOP, Math.max(0, y));
    this.plot.replaceChildren(
      s('line', { class: 'lr-axis', x1: 36, y1: py(0), x2: W - 10, y2: py(0) }),
      s('line', { class: 'lr-axis', x1: 36, y1: py(0), x2: 36, y2: 10 }),
      s('line', { class: 'lr-limit', x1: 36, y1: py(LIMIT), x2: W - 10, y2: py(LIMIT) }),
      s('text', { x: 42, y: py(LIMIT) - 6 }, 'full, 100 GB'),
      ...[0, 50].map((y) => s('text', { x: 30, y: py(y) + 4, 'text-anchor': 'end' }, String(y))),
      ...HOURS.map((x) => s('text', { x: px(x), y: H - 10, 'text-anchor': 'middle' }, String(x))),
      s('text', { x: W - 12, y: H - 10, 'text-anchor': 'end' }, 'hour'),
      ...HOURS.map((x, i) => s('line', { class: 'lr-miss', x1: px(x), x2: px(x), y1: py(used[i]), y2: py(inside(w * x + b)) })),
      ...(x2 > x1 ? [s('line', { class: 'lr-line', x1: px(x1), y1: py(w * x1 + b), x2: px(x2), y2: py(w * x2 + b) })] : []),
      ...HOURS.map((x, i) => s('circle', { class: `lr-dot${i === at ? ' on' : ''}`, cx: px(x), cy: py(used[i]), r: 5 })),
    );
    const loss = lossOf(w, b, used);
    const best = fitLine(used);
    const lowest = lossOf(best.w, best.b, used);
    this.plot.setAttribute('aria-label', `Five readings: ${used.join(', ')} GB. The line starts at ${num(b)} and rises by ${num(w)} an hour. Loss ${num(loss)}.`);
    const left = hoursLeft(w, b);
    const full = left == null ? 'never, on this line' : left <= 0 ? 'already, on this line' : `in ${num(left, 1)} hours`;
    this.read.replaceChildren(...[
      `guess = ${num(w)} × hour + ${num(b)}`,
      `misses: ${missesOf(w, b, used).map((m) => num(m, 1)).join(', ')}`,
      `loss = ${num(loss)}`,
      `disk full: ${full}`,
    ].map((line) => h('div', {}, line)));
    const done = loss - lowest < 0.005;
    this.say.textContent = (steps ? `After ${steps} steps. ` : '')
      + (done ? 'No line has a lower loss than this one.' : `The lowest possible loss for these readings is ${num(lowest)}.`);
  }
}

/* ---------- flow: line-by-formula ---------- */

function lineByFormula(input) {
  const used = input ? JSON.parse(input).used : USED;
  const f = fitLine(used);
  const left = hoursLeft(f.w, f.b);

  // A table: one row per reading, and columns that fill from left to right.
  const table = (show) => (layer, api) => {
    const cols = api.narrow ? [34, 96, 172, 238, 318] : [70, 190, 330, 460, 610];
    const heads = ['hour', 'GB', 'from avg', 'from avg', 'product'];
    const top = 24;
    const row = (i) => top + 34 + i * 30;
    heads.slice(0, show.columns).forEach((t, j) => api.text(`head-${j}`, cols[j], top, api.narrow || j < 2 || j === 4 ? t : `${j === 2 ? 'hour' : 'GB'}, ${t}`, { anchor: 'middle', muted: true, size: 13 }));
    HOURS.forEach((x, i) => {
      const cells = [num(x), num(used[i]), num(f.dx[i], 1), num(f.dy[i], 1), num(f.products[i], 1)];
      cells.slice(0, show.columns).forEach((t, j) => api.text(`c-${i}-${j}`, cols[j], row(i), t, { anchor: 'middle', mono: true, on: j >= show.columns - show.fresh }));
    });
    const y = row(5) + 6;
    if (show.averages) {
      api.text('mx', cols[0], y, num(f.mx, 1), { anchor: 'middle', mono: true, on: show.averages === 'new', k: 'averages' });
      api.text('my', cols[1], y, num(f.my, 1), { anchor: 'middle', mono: true, on: show.averages === 'new', k: 'averages' });
      api.text('avg', cols[2] - (api.narrow ? 28 : 60), y, '← averages', { muted: true, size: 13 });
    }
    if (show.together) api.text('together', cols[4], y, num(f.together, 1), { anchor: 'middle', mono: true, on: true, k: 'together' });
    (show.lines || []).forEach((t, i) => api.text(`line-${i}`, api.narrow ? 12 : 70, y + 36 + i * 26, t, { mono: true, size: api.narrow ? 13 : 15, on: i === show.lines.length - 1 }));
  };
  const l1 = `w = ${num(f.together, 1)} ÷ ${num(f.spread)} = ${num(f.w)}`;
  const l2 = `b = ${num(f.my, 1)} − ${num(f.w)} × ${num(f.mx)} = ${num(f.b)}`;
  const l3 = left == null ? 'it does not rise: never full' : left <= 0 ? 'the line is past 100 already' : `100 GB: ${num(left, 1)} hours after the last`;
  return {
    height: 330,
    steps: [
      { caption: 'Five readings of the disk, and their averages.', render: table({ columns: 2, fresh: 0, averages: 'new' }), data: { averages: `hour ${num(f.mx, 1)}, ${num(f.my, 1)} GB` } },
      { caption: 'How far is each reading from the average hour, and from the average fill?', render: table({ columns: 4, fresh: 2, averages: 'old' }), data: { averages: `hour ${num(f.mx, 1)}, ${num(f.my, 1)} GB` } },
      {
        caption: `Multiply the two distances, row by row, and add up: ${num(f.together, 1)}.`, why: 'Late and full gives a plus. Early and empty gives a plus too.', render: table({ columns: 5, fresh: 1, averages: 'old', together: true }), data: { together: num(f.together, 1) },
        ask: { q: `The last reading is ${num(f.dx[4], 1)} hours and ${num(f.dy[4], 1)} GB from the averages. What is its product?`, kind: 'number', accept: Number(f.products[4].toFixed(4)), tolerance: 0.051, reveal: `${num(f.dx[4], 1)} × ${num(f.dy[4], 1)} = ${num(f.products[4], 1)}. The middle hour has distance 0, so it has no say in the slope.` },
      },
      {
        caption: `Divide by the squared hour distances, added up: ${num(f.spread)}. The slope is ${num(f.w)}.`, why: '4 + 1 + 0 + 1 + 4 = 10.', render: table({ columns: 5, fresh: 0, averages: 'old', together: true, lines: [l1] }), data: { together: num(f.together, 1) },
        ask: { q: `The products add up to ${num(f.together, 1)}, the squared hour distances to ${num(f.spread)}. What is the slope?`, kind: 'number', accept: Number(f.w.toFixed(4)), tolerance: 0.011, reveal: `${num(f.together, 1)} ÷ ${num(f.spread)} = ${num(f.w)} GB an hour.` },
      },
      { caption: `The line passes through both averages, so it starts at ${num(f.b)}.`, render: table({ columns: 5, fresh: 0, averages: 'new', together: true, lines: [l1, l2] }), data: { averages: `hour ${num(f.mx, 1)}, ${num(f.my, 1)} GB`, together: num(f.together, 1) } },
      { caption: 'Read the line at 100 GB. That is the alert.', render: table({ columns: 5, fresh: 0, averages: 'old', together: true, lines: [l1, l2, l3] }), data: { averages: `hour ${num(f.mx, 1)}, ${num(f.my, 1)} GB`, together: num(f.together, 1) } },
    ],
  };
}

if (!customElements.get('line-bench')) customElements.define('line-bench', LineBench);
window.LA.flows.register('line-by-formula', lineByFormula);
