// "Distillation" lesson: <pump-school> and the flow "distil-one-reading".
// The readings, the nets and the training are a copy of code/_lib/teacher_student.py. If that file changes, change this copy too.
// Both students are trained in the page from the reader's settings. The pumps are invented.

/* ---------- the port (copied from teacher_student.py) ---------- */

export const STATES = ['fine', 'worn', 'failing'];

export function dice(seed) {
  let state = (seed * 7919) % 2147483647;
  const roll = () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
  for (let i = 0; i < 5; i++) roll();
  return roll;
}
const bell = (roll) => {
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += roll();
  return sum - 6;
};

export function readings(count, seed) {
  const roll = dice(seed);
  return Array.from({ length: count }, () => {
    const state = Math.min(2, Math.floor(roll() * 3));
    const along = -1.35 + 1.35 * state + 0.42 * bell(roll);
    return [[along, 0.9 * along * along - 1.1 + 0.42 * bell(roll)], state];
  });
}

export function newNet(hidden, seed) {
  const roll = dice(seed);
  const row = (n, size) => Array.from({ length: n }, () => bell(roll) * size);
  return { W: Array.from({ length: hidden }, () => row(2, 0.7)), b: row(hidden, 0.7), V: STATES.map(() => row(hidden, 0.2)), c: [0, 0, 0] };
}

const hiddenOf = (net, x) => net.W.map((w, j) => Math.tanh(w[0] * x[0] + w[1] * x[1] + net.b[j]));
const outOf = (net, h) => net.V.map((row, k) => row.reduce((s, v, j) => s + v * h[j], 0) + net.c[k]);
export const scores = (net, x) => outOf(net, hiddenOf(net, x));

export function soften(z, T = 1) {
  const top = Math.max(...z);
  const exps = z.map((v) => Math.exp((v - top) / T));
  const total = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / total);
}

function step(net, x, slopesFor, rate) {
  const h = hiddenOf(net, x);
  const d = slopesFor(outOf(net, h));
  const back = h.map((a, j) => d.reduce((s, dk, k) => s + dk * net.V[k][j], 0) * (1 - a * a));
  d.forEach((dk, k) => {
    h.forEach((a, j) => { net.V[k][j] -= rate * dk * a; });
    net.c[k] -= rate * dk;
  });
  back.forEach((g, j) => {
    net.W[j][0] -= rate * g * x[0];
    net.W[j][1] -= rate * g * x[1];
    net.b[j] -= rate * g;
  });
}

export function fitLabels(net, rows, passes = 60, rate = 0.05) {
  for (let i = 0; i < passes; i++) for (const [x, state] of rows) step(net, x, (z) => soften(z).map((p, k) => p - (k === state ? 1 : 0)), rate);
  return net;
}

export function fitTeacher(net, inputs, T = 2, passes = 60, rate = 0.05) {
  const targets = inputs.map((x) => soften(scores(TEACHER, x), T));
  for (let i = 0; i < passes; i++) inputs.forEach((x, n) => step(net, x, (z) => soften(z, T).map((p, k) => T * (p - targets[n][k])), rate));
  return net;
}

const top = (z) => z.indexOf(Math.max(...z));
export const right = (net, rows) => rows.filter(([x, state]) => top(scores(net, x)) === state).length / rows.length;

export const TEACHER = {
  W: [[-1.005, -0.459], [-0.947, 0.022], [0.886, 0.057], [-1.009, 0.267], [0.628, 0.38], [0.268, 1.139],
    [0.245, -2.225], [-1.383, 0.053], [1.212, -0.182], [0.54, 0.258], [-0.107, -0.438], [1.136, -1.207],
    [-0.447, -0.644], [1.434, 0.01], [0.385, -0.599], [-1.243, 0.289], [-0.069, -0.839], [1.274, -1.85],
    [0.793, -0.489], [-1.521, 0.038], [1.22, -0.462], [-0.905, -0.347], [0.879, -0.317], [-1.338, -0.594]],
  b: [-0.707, -0.669, 0.221, 0.205, -0.474, 1.41, -1.217, -0.342, -0.355, -0.407, 0.385, 0.427,
    -0.171, 0.367, 1.923, 0.376, 0.08, -1.396, 1.513, -0.215, -0.453, 0.814, 0.24, 1.553],
  V: [[0.58, 0.583, -0.666, 0.902, -0.182, -0.333, -0.172, 0.982, -0.937, 0.067, 0.037, -0.689,
    0.124, -1.088, -0.184, 0.877, 0.001, -0.134, -0.568, 1.201, -0.825, 0.234, -0.574, -0.145],
  [-0.222, -0.216, 0.114, 0.086, -0.467, 0.026, -0.209, -0.313, -0.238, 0.062, 0.596, 0.706,
    0.272, 0.331, 0.123, 0.121, 0.463, -0.533, 0.319, -0.117, -0.019, 0.419, 0.175, 1.072],
  [-0.612, -0.151, 0.399, -0.565, 0.321, 0.386, 0.589, -0.466, 0.751, 0.683, 0.005, 0.156,
    -0.241, 0.697, -0.259, -0.97, -0.021, 1.003, -0.039, -1.194, 0.888, -0.715, 0.159, -1.065]],
  c: [-0.163, 0.426, -0.263],
};

/* ---------- one setting, trained ---------- */

const FIRST = { count: 20, T: 2, hidden: 4, draw: 1 };
const kept = new Map();
let testRows;
function school({ count, T, hidden, draw }) {
  const name = [count, T, hidden, draw].join();
  if (!kept.has(name)) {
    if (kept.size > 40) kept.clear();
    testRows ??= readings(1000, 77);
    const rows = readings(count, 100 + draw);
    const labels = fitLabels(newNet(hidden, draw), rows);
    const taught = fitTeacher(newNet(hidden, draw), rows.map(([x]) => x), T);
    kept.set(name, { rows, labels, taught, share: { teacher: right(TEACHER, testRows), labels: right(labels, testRows), taught: right(taught, testRows) } });
  }
  return kept.get(name);
}

/* ---------- helpers ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v);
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
const pct = (p) => `${(100 * p).toFixed(1)}%`;

const CSS = `
.part > pump-school { max-width: var(--wide); clear: right; }
pump-school { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: var(--box); }
pump-school p { margin: 0; }
pump-school .ps-set { display: flex; flex-wrap: wrap; align-items: end; gap: .75rem 1.25rem; margin-bottom: 1rem; }
pump-school label { display: block; color: var(--muted); font-size: .875rem; line-height: 1.5; }
pump-school select { display: block; margin-top: .2rem; min-width: 6.5rem; }
pump-school svg { display: block; width: 100%; height: auto; }
pump-school svg text { fill: var(--muted); font: 13px var(--sans); }
pump-school svg text.ps-name { fill: var(--text); }
pump-school .ps-0 { fill: var(--ok); } pump-school .ps-1 { fill: var(--accent); } pump-school .ps-2 { fill: var(--bad); }
pump-school circle, pump-school .ps-mark { stroke: var(--bg); stroke-width: 1; fill: var(--text); }
pump-school .ps-read { margin-top: .75rem; line-height: 1.65; }`;

/* ---------- <pump-school> ---------- */

const [X0, X1, Y0, Y1] = [-2.7, 2.7, -2.4, 3.6];
const GRID = 22;

const Base = globalThis.HTMLElement ?? class {};
class PumpSchool extends Base {
  connectedCallback() {
    if (this.setting) return;
    this.setting = { ...FIRST };
    // The flow listens to this element's own events, not to those of the fields inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const pick = (field, label, options) => {
      const box = el('select', { onchange: () => { this.setting[field] = Number(box.value); this.changed(); } }, ...options.map((v) => el('option', { value: v }, String(v))));
      box.value = String(this.setting[field]);
      return el('label', {}, label, box);
    };
    this.chart = el('div');
    this.read = el('p', { class: 'ps-read', role: 'status' });
    this.append(el('div', { class: 'ps-set' },
      pick('count', 'Readings to learn from', [10, 20, 40, 80]), pick('T', 'Temperature', [1, 2, 5, 10, 20]), pick('hidden', "The student's hidden units", [2, 4, 8]),
      el('button', { type: 'button', class: 'btn', onclick: () => { this.setting.draw = (this.setting.draw % 12) + 1; this.changed(); } }, 'Other readings')), this.chart, this.read);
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
    const { rows, labels, taught, share } = school(this.setting);
    const { count, T, hidden, draw } = this.setting;
    const [side, gap] = this.wide ? [220, 12] : [110, 8];
    const W = side * 3 + gap * 2;
    const text = `Right on 1,000 other readings: the teacher ${pct(share.teacher)}, the student with ${count} labels ${pct(share.labels)}, `
      + `the student with the teacher's answers for the same ${count} readings ${pct(share.taught)}.`;
    const s = svg('svg', { viewBox: `0 0 ${W} ${side + 66}`, role: 'img', 'aria-label': `Three maps. Heat goes to the right, shaking goes up. Colour shows the answer for every point: fine on the left, worn in the middle, failing on the right. ${text}` });
    [['teacher', TEACHER, share.teacher], ['labels', labels, share.labels], ['taught', taught, share.taught]].forEach(([name, net, score], n) => {
      const left = n * (side + gap);
      const X = (v) => left + ((v - X0) / (X1 - X0)) * side;
      const Y = (v) => 24 + side - ((v - Y0) / (Y1 - Y0)) * side;
      const cell = side / GRID;
      s.append(svg('text', { class: 'ps-name', x: left, y: 15 }, name === 'teacher' ? 'teacher' : name === 'labels' ? (this.wide ? 'student, from labels' : 'from labels') : (this.wide ? 'student, from the teacher' : 'from teacher')));
      for (let i = 0; i < GRID; i++) {
        for (let j = 0; j < GRID; j++) {
          const p = soften(scores(net, [X0 + ((i + 0.5) / GRID) * (X1 - X0), Y1 - ((j + 0.5) / GRID) * (Y1 - Y0)]));
          const k = top(p);
          s.append(svg('rect', { class: `ps-${k}`, x: (left + i * cell).toFixed(2), y: (24 + j * cell).toFixed(2), width: (cell + 0.3).toFixed(2), height: (cell + 0.3).toFixed(2), 'fill-opacity': (0.12 + 0.75 * Math.max(0, (p[k] - 0.4) / 0.6)).toFixed(2) }));
        }
      }
      if (name !== 'teacher') {
        // The shape says the label, so colour is not the only sign.
        rows.forEach(([x, state]) => {
          const [cx, cy, r] = [Math.min(left + side - 4, Math.max(left + 4, X(x[0]))), Math.min(20 + side, Math.max(28, Y(x[1]))), this.wide ? 4 : 3];
          if (name === 'taught' || state === 0) s.append(svg('circle', { cx, cy, r }));
          else if (state === 1) s.append(svg('rect', { class: 'ps-mark', x: cx - r, y: cy - r, width: 2 * r, height: 2 * r }));
          else s.append(svg('path', { class: 'ps-mark', d: `M${cx} ${cy - r - 1}L${cx + r + 1} ${cy + r}H${cx - r - 1}Z` }));
        });
      }
      s.append(svg('text', { class: 'ps-name', x: left, y: side + 42 }, pct(score)));
    });
    s.append(svg('text', { x: 0, y: side + 61 }, this.wide ? 'left fine, middle worn, right failing.  ● fine  ■ worn  ▲ failing in the labels' : '● fine  ■ worn  ▲ failing in the labels'));
    this.chart.replaceChildren(s);
    this.read.textContent = `${text} Set of readings ${draw} of 12, temperature ${T}, ${hidden} hidden units.`;
  }
}

/* ---------- flow: distil-one-reading ---------- */

export function oneReading(input) {
  const { count, T, hidden, draw } = input ? JSON.parse(input) : FIRST;
  const { rows, taught } = school({ count, T, hidden, draw });
  // The reading the teacher is least sure about says the most.
  const sure = rows.map(([x]) => Math.max(...soften(scores(TEACHER, x))));
  const [x, state] = rows[sure.indexOf(Math.min(...sure))];
  const student = newNet(hidden, draw);
  const v = scores(TEACHER, x);
  const z = scores(student, x);
  const q = soften(v, T);
  const p = soften(z, T);
  const d = p.map((a, k) => T * (a - q[k]));
  const after = soften(scores(taught, x), T);
  const two = (n) => (Math.abs(n) < 0.005 ? 0 : n).toFixed(2);
  const all = {
    label: ['label', STATES.map((_, k) => String(+(k === state)))], v: ['teacher, scores', v.map(two)], q: ['teacher, soft', q.map(two)],
    p: ['student, soft', p.map(two)], d: ['slopes', d.map(two)], after: ['student, trained', after.map(two)],
  };
  const render = (ids, on) => (layer, api) => {
    const [x0, w, gap] = api.narrow ? [126, 70, 6] : [180, 130, 14];
    STATES.forEach((name, k) => api.text(`s${k}`, x0 + k * (w + gap) + w / 2, 18, name, { anchor: 'middle', muted: true, size: 14 }));
    ids.forEach((id, n) => {
      const y = 28 + n * 50;
      api.text(`${id}-n`, 6, y + 25, all[id][0], { size: 14 });
      all[id][1].forEach((t, k) => api.box(`${id}${k}`, x0 + k * (w + gap), y, w, 38, t, { on: on === id, size: 15, k: id }));
    });
  };
  const data = (...ids) => Object.fromEntries(ids.map((id) => [id, Object.fromEntries(STATES.map((s, k) => [s, all[id][1][k]]))]));
  const up = STATES[d.indexOf(Math.min(...d))];
  return {
    height: 290,
    steps: [
      { caption: `One reading. Its label says: ${STATES[state]}.`, why: `Heat ${two(x[0])}, shaking ${two(x[1])}. Of your ${count} readings, the teacher is least sure about this one.`, render: render(['label'], 'label'), data: data('label') },
      { caption: 'The teacher gives a score for each state.', why: 'It never sees the label here.', render: render(['label', 'v'], 'v'), data: data('label', 'v') },
      { caption: `Softened at temperature ${T}: these are the targets.`, why: 'They say how close the other states are. The label cannot.', render: render(['label', 'v', 'q'], 'q'), data: data('v', 'q') },
      { caption: 'The new student answers, at the same temperature.', why: 'It has learned nothing yet.', render: render(['label', 'v', 'q', 'p'], 'p'), data: data('q', 'p') },
      { caption: `Slopes: ${T} × (student − teacher).`, why: 'A negative slope means: this score must go up.', render: render(['v', 'q', 'p', 'd'], 'd'), data: data('q', 'p', 'd'),
        ask: { q: 'Compare the two soft rows. Which score must rise the most?', choices: STATES, accept: up, reveal: `${up}: there the student is furthest below the teacher.` } },
      { caption: `After 60 passes over all ${count} readings.`, why: 'Compare the last row with the teacher’s soft row.', render: render(['label', 'q', 'after'], 'after'), data: data('q', 'after') },
    ],
  };
}

if (globalThis.document) {
  if (!document.getElementById('pump-school-css')) document.head.append(el('style', { id: 'pump-school-css' }, CSS));
  if (!customElements.get('pump-school')) customElements.define('pump-school', PumpSchool);
  window.LA.flows.register('distil-one-reading', oneReading);
}
