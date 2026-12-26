// "Dimensionality reduction" lesson: <axis-bench> and the flow "spread-to-one-number".
// centre, covariance and topDirection are a copy of code/_lib/main_axis.py. If that file changes, change this copy too.

/* ---------- the port (copied from main_axis.py) ---------- */

const POINTS = [[54, 32], [46, 28], [49, 32], [51, 28], [50, 30]];
const NAMES = ['A', 'B', 'C', 'D', 'E'];
const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
const unit = (v) => { const size = Math.sqrt(dot(v, v)); return v.map((x) => x / size); };
export function centre(rows) {
  const middle = rows[0].map((_, j) => rows.reduce((s, r) => s + r[j], 0) / rows.length);
  return rows.map((r) => r.map((x, j) => x - middle[j]));
}
export function covariance(rows) {
  const columns = rows[0].map((_, j) => rows.map((r) => r[j]));
  return columns.map((a) => columns.map((b) => dot(a, b) / rows.length));
}
const times = (table, v) => table.map((row) => dot(row, v));
export function topDirection(table, steps = 200) {
  let v = unit(table.map((_, i) => 1 + 0.1 * i));
  for (let s = 0; s < steps; s += 1) v = unit(times(table, v));
  return { v, size: dot(v, times(table, v)) };
}
/** The share of all the spread that survives when each row becomes its shadow on v. */
export function keptShare(table, v) {
  return dot(v, times(table, v)) / table.reduce((s, row, i) => s + row[i], 0);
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
const num = (x, d = 2) => {
  const t = String(Number(x.toFixed(d)));
  return (t === '-0' ? '0' : t).replace('-', '−');
};
const percent = (v) => `${Math.round(v * 100)}%`;
const fresh = () => ({ points: POINTS.map((p) => [...p]), stretch: 1, angle: 0 });
/** The points in the chosen unit: 1 keeps gigabytes, 10 counts memory in tenths of a gigabyte. */
const inUnits = ({ points, stretch }) => points.map(([x, y]) => [x, y * stretch]);
const hasSpread = (table) => table[0][0] + table[1][1] > 1e-9;

const CSS = `
.part > axis-bench { max-width: var(--wide); clear: right; }
axis-bench { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: var(--box); container-type: inline-size; }
axis-bench p { margin: 0; }
axis-bench .ab-two { display: grid; grid-template-columns: minmax(0, 1fr) 15rem; gap: 1.25rem 1.75rem; align-items: start; }
axis-bench svg { display: block; width: 100%; max-width: 30rem; height: auto; margin: 0 auto; }
axis-bench svg text { fill: var(--muted); font: 13px var(--sans); }
axis-bench .ab-axis { stroke: var(--line); }
axis-bench .ab-dir { stroke: var(--accent); stroke-width: 2; }
axis-bench .ab-drop { stroke: var(--muted); stroke-dasharray: 3 4; }
axis-bench .ab-point { fill: var(--text); }
axis-bench .ab-shadow { fill: var(--accent); }
axis-bench svg .ab-name { fill: var(--text); font-weight: 600; }
axis-bench label, axis-bench .ab-label { display: block; color: var(--muted); font-size: .875rem; line-height: 1.5; }
axis-bench input[type=range] { width: 100%; margin: .3rem 0 0; }
axis-bench select { width: 100%; margin-top: .2rem; }
axis-bench .ab-grid { display: grid; grid-template-columns: 1.5rem 1fr 1fr; gap: .35rem .5rem; align-items: center; margin-top: .4rem; }
axis-bench .ab-grid input { width: 100%; min-width: 0; margin: 0; }
axis-bench .ab-stack { display: grid; gap: 1rem; }
axis-bench .ab-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
axis-bench .ab-read { margin-top: 1rem; line-height: 1.65; }
@container (max-width: 620px) { axis-bench .ab-two { grid-template-columns: minmax(0, 1fr); } }`;

/* ---------- <axis-bench> ---------- */

const Base = globalThis.HTMLElement ?? class {};
class AxisBench extends Base {
  connectedCallback() {
    if (this.settings) return;
    this.settings = fresh();
    // The flow listens to this element's own events, not to those of the fields inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.slider = el('input', { type: 'range', min: 0, max: 179, step: 1, value: 0, 'aria-label': 'Angle of the direction, in degrees', oninput: () => { this.settings.angle = Number(this.slider.value); this.changed(); } });
    this.angleText = el('span');
    this.units = el('select', { onchange: () => { this.settings.stretch = Number(this.units.value); this.changed(); } },
      el('option', { value: 1 }, 'gigabytes'), el('option', { value: 10 }, 'tenths of a gigabyte'));
    this.fields = POINTS.flatMap((_, i) => [0, 1].map((j) => {
      const field = el('input', { type: 'number', step: 1, min: 0, max: 200, 'aria-label': `Machine ${NAMES[i]}, ${j ? 'memory in gigabytes' : 'CPU in percent'}`,
        oninput: () => {
          const v = field.valueAsNumber;
          if (!Number.isFinite(v) || Math.abs(v) > 1000) return;
          this.settings.points[i][j] = v;
          this.changed();
        } });
      return field;
    }));
    const button = (label, onclick) => el('button', { type: 'button', class: 'btn', onclick }, label);
    this.plot = el('div');
    this.read = el('p', { class: 'ab-read', role: 'status' });
    this.append(
      el('div', { class: 'ab-two' },
        el('div', {}, this.plot, this.read),
        el('div', { class: 'ab-stack' },
          el('label', {}, 'Direction: ', this.angleText, this.slider),
          el('div', { class: 'ab-buttons' }, button('Best direction', () => this.best()), button('Reset', () => { this.settings = fresh(); this.fill(); this.changed(); })),
          el('label', {}, 'Count memory in', this.units),
          el('div', {}, el('span', { class: 'ab-label' }, 'The five machines'),
            el('div', { class: 'ab-grid' }, el('span'), el('span', { class: 'ab-label' }, 'CPU %'), el('span', { class: 'ab-label' }, 'GB'),
              ...NAMES.flatMap((name, i) => [el('span', {}, name), this.fields[2 * i], this.fields[2 * i + 1]]))))));
    this.fill();
    this.draw();
  }

  get value() { return this.settings ? JSON.stringify(this.settings) : undefined; }

  fill() {
    this.settings.points.flat().forEach((v, i) => { this.fields[i].value = v; });
    this.units.value = String(this.settings.stretch);
  }

  best() {
    const table = covariance(centre(inUnits(this.settings)));
    if (!hasSpread(table)) return;
    const { v } = topDirection(table);
    this.settings.angle = (Math.round((Math.atan2(v[1], v[0]) * 180) / Math.PI) + 180) % 180;
    this.changed();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { angle } = this.settings;
    this.slider.value = angle;
    this.angleText.textContent = `${angle}°`;
    const rows = centre(inUnits(this.settings));
    const table = covariance(rows);
    const [W, H, mx, my] = [340, 300, 170, 150];
    const reach = Math.max(...rows.map((r) => Math.hypot(...r)), 1e-9);
    const scale = 112 / reach;
    const a = (angle * Math.PI) / 180;
    const v = [Math.cos(a), Math.sin(a)];
    const at = ([x, y]) => [mx + x * scale, my - y * scale];
    const ok = hasSpread(table);
    const kept = ok ? keptShare(table, v) : 0;
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Five machines around their average, and a line at ${angle} degrees. Their shadows on the line keep ${percent(kept)} of the spread.` });
    s.append(
      svg('line', { class: 'ab-axis', x1: 20, y1: my, x2: W - 20, y2: my }), svg('line', { class: 'ab-axis', x1: mx, y1: 22, x2: mx, y2: H - 14 }),
      svg('text', { x: W - 20, y: H - 6, 'text-anchor': 'end' }, 'CPU →'), svg('text', { x: 20, y: 16 }, '↑ memory'),
      svg('line', { class: 'ab-dir', x1: mx - v[0] * 132, y1: my + v[1] * 132, x2: mx + v[0] * 132, y2: my - v[1] * 132 }));
    rows.forEach((r, i) => {
      const [x, y] = at(r);
      const reachOnLine = dot(r, v);
      const [sx, sy] = at([v[0] * reachOnLine, v[1] * reachOnLine]);
      s.append(svg('line', { class: 'ab-drop', x1: x, y1: y, x2: sx, y2: sy }), svg('circle', { class: 'ab-shadow', cx: sx, cy: sy, r: 4 }),
        svg('circle', { class: 'ab-point', cx: x, cy: y, r: 5.5 }), svg('text', { class: 'ab-name', x: x + 9, y: y - 8 }, NAMES[i]));
    });
    this.plot.replaceChildren(s);
    this.read.textContent = ok
      ? `At ${angle}°, one number per machine keeps ${percent(kept)} of the spread and loses ${percent(1 - kept)}. The CPU column alone keeps ${percent(keptShare(table, [1, 0]))}, the memory column alone ${percent(keptShare(table, [0, 1]))}.`
      : 'All five machines are the same, so there is no spread to keep.';
  }
}

/* ---------- flow: spread-to-one-number ---------- */

export function spreadToOneNumber(input) {
  const settings = input ? JSON.parse(input) : fresh();
  const points = inUnits(settings);
  const rows = centre(points);
  const table = covariance(rows);
  if (!hasSpread(table)) throw new Error('All five machines are the same. Change one number above.');
  const start = unit([1, 1]);
  const once = times(table, start);
  if (Math.hypot(...once) < 1e-9) throw new Error('These five points lie exactly across the starting guess. Change one number above.');
  const first = unit(once);
  const { v, size } = topDirection(table);
  const total = table[0][0] + table[1][1];
  const share = Math.round((100 * size) / total);
  const scores = rows.map((r) => dot(r, v));

  const grid = (values, heads, on) => (layer, api) => {
    const [left, w, gap] = api.narrow ? [44, 92, 8] : [190, 120, 14];
    heads.forEach((head, j) => api.text(`head${j}`, left + j * (w + gap) + w / 2, 20, head, { anchor: 'middle', muted: true, size: 13 }));
    values.forEach((row, i) => {
      const y = 34 + i * 42;
      api.text(`name${i}`, left - 22, y + 23, NAMES[i], {});
      row.forEach((x, j) => api.box(`c${i}-${j}`, left + j * (w + gap), y, w, 34, num(x), { on: on === j, k: on === j ? 'shadows' : 'rows' }));
    });
  };
  const square = (vector, label, on) => (layer, api) => {
    const [left, w] = api.narrow ? [14, 78] : [120, 100];
    const right = api.narrow ? 236 : 460;
    api.text('t', left, 24, 'covariance table', { muted: true, size: 13 });
    table.forEach((row, i) => row.forEach((x, j) => api.box(`t${i}-${j}`, left + j * (w + 8), 40 + i * 56, w, 46, num(x), { k: 'table' })));
    if (!vector) return;
    api.text('l', right, 24, label, { muted: true, size: 13 });
    api.text('x', right - 26, 96, '×', { muted: true });
    vector.forEach((x, i) => api.box(`v${i}`, right, 40 + i * 56, api.narrow ? 100 : 120, 46, num(x, 3), { on, k: 'direction' }));
  };
  const show = (list) => list.map((x) => Number(x.toFixed(3)));
  const heads = ['CPU', 'memory'];
  return {
    height: 250,
    steps: [
      { caption: 'Five machines, two numbers each.', why: settings.stretch === 10 ? 'Memory is counted in tenths of a gigabyte.' : 'CPU in percent, memory in gigabytes.', render: grid(points, heads), data: { rows: points } },
      { caption: 'Subtract each column\'s average.', why: 'Now every number says how far this machine is from the middle.', render: grid(rows, heads), data: { rows: rows.map(show) } },
      { caption: 'Multiply the columns pair by pair, and average.', why: 'On the diagonal: how much each column spreads. Off it: how the two move together.', render: square(null), data: { table: table.map(show) },
        ask: { q: 'CPU times CPU, averaged over the five machines. What comes out?', kind: 'number', accept: Number(table[0][0].toFixed(2)), tolerance: 0.05, reveal: `The squares of the CPU column add up to ${num(table[0][0] * 5)}. Divided by 5, that is ${num(table[0][0])}.` } },
      { caption: 'Guess a direction, any direction.', why: 'This one points equally along CPU and memory. Its length is 1.', render: square(start, 'the guess', false), data: { table: table.map(show), direction: show(start) } },
      { caption: 'Table times guess, cut back to length 1.', why: `The product is [${once.map((x) => num(x)).join(', ')}]. It leans towards the larger spread.`, render: square(first, 'after 1 round', true), data: { table: table.map(show), direction: show(first) } },
      { caption: 'Repeat until it stops moving.', why: `The spread along this direction is ${num(size)}.`, render: square(v, 'settled', true), data: { table: table.map(show), direction: show(v) } },
      { caption: 'Each machine\'s dot product with it: one number.', why: 'This is the shadow of the point on the line.', render: grid(rows.map((r, i) => [...r, scores[i]]), [...heads, 'shadow'].map((x) => x), 2), data: { rows: rows.map(show), shadows: show(scores) } },
      { caption: `One number per machine keeps ${share}% of the spread.`, why: `${num(size)} out of ${num(table[0][0])} + ${num(table[1][1])} = ${num(total)}.`, render: grid(scores.map((s) => [s]), ['the shadow'], 0), data: { shadows: show(scores) },
        ask: { q: `The spread along the direction is ${num(size)}. The two columns together have ${num(total)}. What percentage is kept?`, kind: 'number', accept: share, tolerance: 1, reveal: `${num(size)} ÷ ${num(total)} is about ${share}%.` } },
    ],
  };
}

if (globalThis.document) {
  if (!document.getElementById('axis-bench-css')) document.head.append(el('style', { id: 'axis-bench-css' }, CSS));
  if (!customElements.get('axis-bench')) customElements.define('axis-bench', AxisBench);
  window.LA.flows.register('spread-to-one-number', spreadToOneNumber);
}
