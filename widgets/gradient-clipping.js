// "Gradient clipping" lesson: <cliff-map> and the flow "one-long-step".
// The model and the training are a copy of code/_lib/cliff_loop.py. If that file changes, change this copy too.
// Everything drawn here is a real training run on the reader's settings.

/* ---------- the port (copied from cliff_loop.py) ---------- */

const ROUNDS = 50;
const TARGET = 0.7;
const RATE = 0.3;
const STEPS = 200;

const sigmoid = (x) => (x < -700 ? 0 : 1 / (1 + Math.exp(-x)));
const tidy = (x) => Math.floor(x * 1e8 + 0.5) / 1e8;

export function pathOf(w, b) {
  const xs = [0.5];
  for (let i = 0; i < ROUNDS; i += 1) xs.push(w * sigmoid(xs[i]) + b);
  return xs;
}
export const lossAt = (w, b) => (sigmoid(pathOf(w, b)[ROUNDS]) - TARGET) ** 2;

/** The two slopes, and how much a change of x k rounds before the end moves the last x. */
export function slopes(w, b) {
  const xs = pathOf(w, b);
  const out = sigmoid(xs[ROUNDS]);
  let blame = 2 * (out - TARGET) * out * (1 - out);
  let [gw, gb, grow] = [0, 0, 1];
  const back = [1];
  for (let i = ROUNDS - 1; i >= 0; i -= 1) {
    const s = sigmoid(xs[i]);
    gw += blame * s;
    gb += blame;
    const local = w * s * (1 - s);
    blame *= local;
    grow *= local;
    back.push(grow);
  }
  return { gw, gb, back, xs };
}

const kept = new Map();
export function descend(start, limit) {
  const key = `${start}|${limit}`;
  if (kept.has(key)) return kept.get(key);
  let [w, b] = start;
  const log = [];
  for (let step = 0; step <= STEPS; step += 1) {
    const { gw, gb } = slopes(w, b);
    const norm = Math.sqrt(gw * gw + gb * gb);
    log.push({ w, b, loss: lossAt(w, b), norm });
    const scale = limit && norm > limit ? limit / norm : 1;
    if (step < STEPS) [w, b] = [tidy(w - RATE * gw * scale), tidy(b - RATE * gb * scale)];
  }
  kept.set(key, log);
  return log;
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
const STARTS = ['6,-2.75', '5.5,-2.5', '5,-2.25', '6,-2'];
const FIRST = { start: STARTS[0], limit: 0 };
const say = (n) => { const v = Math.abs(n); return v >= 100 ? n.toFixed(1) : v >= 1 ? n.toFixed(2) : v >= 0.001 || v === 0 ? n.toFixed(3) : 'below 0.001'; };
const point = (row) => `(${row.w.toFixed(1)}, ${row.b.toFixed(1)})`;

const CSS = `
.part > cliff-map { max-width: var(--wide); clear: right; }
cliff-map { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: var(--box); }
cliff-map p { margin: 0; }
cliff-map .cm-set { display: flex; flex-wrap: wrap; gap: .75rem 1.25rem; margin-bottom: 1rem; }
cliff-map label { display: block; color: var(--muted); font-size: .875rem; line-height: 1.5; }
cliff-map select { display: block; margin-top: .2rem; min-width: 8rem; }
cliff-map svg { display: block; width: 100%; height: auto; }
cliff-map svg text { fill: var(--muted); font: 13px var(--sans); }
cliff-map .cm-ground { fill: var(--text); }
cliff-map .cm-run { fill: none; stroke: var(--accent); stroke-width: 2.25; stroke-linejoin: round; }
cliff-map .cm-size { fill: none; stroke: var(--text); stroke-width: 1.5; }
cliff-map .cm-limit { stroke: var(--accent); stroke-dasharray: 5 4; fill: none; }
cliff-map .cm-axis { stroke: var(--line); fill: none; }
cliff-map .cm-mark { fill: var(--surface); stroke: var(--accent); stroke-width: 2.25; }
cliff-map .cm-end { fill: var(--accent); stroke: var(--surface); stroke-width: 1.5; }
cliff-map svg text.cm-strong { fill: var(--text); paint-order: stroke; stroke: var(--surface); stroke-width: 4px; }
cliff-map .cm-read { margin-top: .75rem; line-height: 1.65; }
.ols-bar { fill: var(--accent); }`;

/* ---------- <cliff-map> ---------- */

const [W0, W1, B0, B1] = [3.5, 7, -4.25, -0.75];          // the part of the ground on the map
const CELLS = 70;
let ground;                                               // [row, from, to, band]: neighbours of one colour are merged
function theGround() {
  if (ground) return ground;
  ground = [];
  for (let row = 0; row < CELLS; row += 1) {
    const b = B0 + ((row + 0.5) / CELLS) * (B1 - B0);
    let from = 0;
    let band = null;
    for (let col = 0; col <= CELLS; col += 1) {
      const loss = col < CELLS ? lossAt(W0 + ((col + 0.5) / CELLS) * (W1 - W0), b) : -1;
      const here = loss < 0 ? -1 : loss < 0.005 ? 0 : loss < 0.03 ? 1 : loss < 0.06 ? 2 : loss < 0.1 ? 3 : 4;
      if (here !== band) {
        if (band > 0) ground.push([row, from, col, band]);
        [from, band] = [col, here];
      }
    }
  }
  return ground;
}
const SHADE = [0, 0.05, 0.1, 0.16, 0.42];

const Base = globalThis.HTMLElement ?? class {};
class CliffMap extends Base {
  connectedCallback() {
    if (this.setting) return;
    this.setting = { ...FIRST };
    // The flow listens to this element's own events, not to those of the fields inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const pick = (field, label, options) => {
      const box = el('select', { onchange: () => { this.setting[field] = field === 'limit' ? Number(box.value) : box.value; this.changed(); } },
        ...options.map(([v, text]) => el('option', { value: v }, text)));
      box.value = String(this.setting[field]);
      return el('label', {}, label, box);
    };
    this.chart = el('div');
    this.read = el('p', { class: 'cm-read', role: 'status' });
    this.append(el('div', { class: 'cm-set' },
      pick('limit', 'Limit on the norm', [[0, 'off'], [10, '10'], [1, '1'], [0.1, '0.1'], [0.01, '0.01']]),
      pick('start', 'Start (w, b)', STARTS.map((s) => [s, `(${s.replace(',', ', ').replace('-', '−')})`]))), this.chart, this.read);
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
    const { start, limit } = this.setting;
    const log = descend(start.split(',').map(Number), limit);
    const end = log[STEPS];
    const sizes = log.slice(0, STEPS).map((r) => r.norm);
    const top = sizes.indexOf(Math.max(...sizes));
    const clipped = limit ? sizes.filter((n) => n > limit).length : 0;
    const W = this.wide ? 680 : 350;
    const mapH = this.wide ? 330 : 280;
    const [left, right, up] = [40, W - 12, 24];
    const low = up + mapH;
    const X = (w) => left + ((w - W0) / (W1 - W0)) * (right - left);
    const Y = (b) => low - ((b - B0) / (B1 - B0)) * mapH;
    const outside = (r) => r.w < W0 || r.w > W1 || r.b < B0 || r.b > B1;
    const lost = log.findIndex(outside);
    const verdict = `The loss ends at ${say(end.loss)}, at ${point(end)}.`;
    const s = svg('svg', { viewBox: `0 0 ${W} ${low + 190}`, role: 'img',
      'aria-label': `A map of the loss and the path of ${STEPS} steps. ${lost > 0 ? `The run leaves the map at step ${lost}. ` : ''}${verdict} The largest gradient has size ${say(sizes[top])}, at step ${top}.` });
    for (const [row, from, to, band] of theGround()) {
      const y = low - ((row + 1) / CELLS) * mapH;
      const x = left + (from / CELLS) * (right - left);
      s.append(svg('rect', { class: 'cm-ground', x: x.toFixed(1), y: y.toFixed(1), width: (((to - from) / CELLS) * (right - left)).toFixed(1), height: (mapH / CELLS).toFixed(2), 'fill-opacity': SHADE[band] }));
    }
    s.append(svg('rect', { class: 'cm-axis', x: left, y: up, width: right - left, height: mapH }),
      svg('text', { x: 4, y: 14 }, 'weight b'), svg('text', { x: right, y: low + 18, 'text-anchor': 'end' }, 'weight w'));
    for (const w of [4, 5, 6]) s.append(svg('text', { x: X(w), y: low + 18, 'text-anchor': 'middle' }, String(w)));
    for (const b of [-4, -3, -2, -1]) s.append(svg('text', { x: 34, y: Y(b) + 4, 'text-anchor': 'end' }, `−${-b}`));

    // The path, cut where it leaves the map: the last piece points at where it went.
    const shown = lost > 0 ? log.slice(0, lost) : log;
    let d = shown.map((r, i) => `${i ? 'L' : 'M'}${X(r.w).toFixed(1)} ${Y(r.b).toFixed(1)}`).join('');
    if (lost > 0) {
      const [a, c] = [log[lost - 1], log[lost]];
      let part = 1;
      for (const [v, dv, lo, hi] of [[a.w, c.w - a.w, W0, W1], [a.b, c.b - a.b, B0, B1]]) {
        if (v + dv > hi) part = Math.min(part, (hi - v) / dv);
        if (v + dv < lo) part = Math.min(part, (lo - v) / dv);
      }
      const [ex, ey] = [X(a.w + part * (c.w - a.w)), Y(a.b + part * (c.b - a.b))];
      d += `L${ex.toFixed(1)} ${ey.toFixed(1)}`;
      s.append(svg('path', { class: 'cm-run', d }));
      s.append(svg('circle', { class: 'cm-end', cx: ex, cy: ey, r: 5 }),
        svg('text', { class: 'cm-strong', x: Math.min(right - 128, Math.max(left + 6, ex + 10)), y: Math.min(low - 10, Math.max(up + 18, ey + (ey > low - 30 ? -12 : 16))) }, `off the map: step ${lost}`));
    } else {
      s.append(svg('path', { class: 'cm-run', d }), svg('circle', { class: 'cm-end', cx: X(end.w), cy: Y(end.b), r: 5 }));
    }
    const first = log[0];
    s.append(svg('circle', { class: 'cm-mark', cx: X(first.w), cy: Y(first.b), r: 5 }),
      svg('text', { class: 'cm-strong', x: X(first.w) + 9, y: Y(first.b) - 7 }, 'start'));

    // The size of every gradient, before clipping.
    const [t2, b2] = [low + 58, low + 164];
    const X2 = (step) => left + (step / STEPS) * (right - left);
    const Y2 = (n) => b2 - ((Math.log10(Math.min(10000, Math.max(0.001, n))) + 3) / 7) * (b2 - t2);
    s.append(svg('text', { x: 4, y: low + 46 }, 'size of the gradient, before clipping'));
    for (const v of [0.001, 0.1, 10, 1000]) s.append(svg('path', { class: 'cm-axis', d: `M${left} ${Y2(v)}H${right}` }), svg('text', { x: 36, y: Y2(v) + 4, 'text-anchor': 'end' }, v === 1000 ? '1k' : String(v)));
    s.append(svg('path', { class: 'cm-size', d: sizes.map((n, i) => `${i ? 'L' : 'M'}${X2(i).toFixed(1)} ${Y2(n).toFixed(1)}`).join('') }));
    if (limit) s.append(svg('path', { class: 'cm-limit', d: `M${left} ${Y2(limit)}H${right}` }), svg('text', { class: 'cm-strong', x: right, y: Y2(limit) - 5, 'text-anchor': 'end' }, 'limit'));
    s.append(svg('text', { x: left, y: b2 + 20 }, 'step 0'), svg('text', { x: right, y: b2 + 20, 'text-anchor': 'end' }, '200'));
    this.chart.replaceChildren(s);
    this.read.textContent = `${verdict} The largest gradient had size ${say(sizes[top])}, at step ${top}.`
      + `${limit ? ` ${clipped} of ${STEPS} steps were clipped.` : ' Nothing was clipped.'}`;
  }
}

/* ---------- flow: one-long-step ---------- */

export function longStep(input) {
  const { start, limit } = input ? JSON.parse(input) : FIRST;
  const log = descend(start.split(',').map(Number), limit);
  const sizes = log.slice(0, STEPS).map((r) => r.norm);
  const at = sizes.indexOf(Math.max(...sizes));
  const [here, next] = [log[at], log[at + 1]];
  const { back, xs } = slopes(here.w, here.b);
  const cut = Boolean(limit) && here.norm > limit;
  const used = cut ? limit : here.norm;
  const length = RATE * used;
  const stops = [0, 10, 20, 30, 40, 50];
  const short = (v) => (v >= 1000 ? Math.round(v).toLocaleString('en') : v >= 10 ? v.toFixed(0) : v >= 0.01 ? v.toFixed(2) : '≈ 0');
  const column = (api, i) => (api.narrow ? 12 + i * 57 : 60 + i * 104);
  const wide = (api) => (api.narrow ? 51 : 80);

  const values = (layer, api, dim) => {
    api.text('v-name', 12, 26, 'x after this many rounds', { muted: true });
    stops.forEach((round, i) => {
      api.box(`x${round}`, column(api, i), 38, wide(api), 40, xs[round].toFixed(2), { dim, size: 15, k: 'x' });
      api.text(`r${round}`, column(api, i) + wide(api) / 2, 96, String(round), { anchor: 'middle', muted: true, size: 12 });
    });
  };
  const blame = (layer, api) => {
    values(layer, api, true);
    api.text('b-name', 12, 128, 'effect on the last x, going back', { muted: true });
    const base = 232;
    stops.forEach((round, i) => {
      const v = back[ROUNDS - round];
      const tall = Math.max(2, Math.min(72, ((Math.log10(Math.max(v, 1e-3)) + 3) / 8) * 72));
      api.h('rect', { 'data-id': `bar${round}`, 'data-k': 'effect', class: 'ols-bar', x: column(api, i) + wide(api) / 2 - 12, y: base - tall, width: 24, height: tall, rx: 3 });
      api.text(`e${round}`, column(api, i) + wide(api) / 2, base + 18, short(v), { anchor: 'middle', size: 13, k: 'effect' });
    });
  };
  const numbers = (rows) => (layer, api) => {
    api.text('title', 16, 32, `Step ${at}`, { size: 17 });
    rows.forEach(([id, name, value, on], i) => {
      const y = 54 + i * 50;
      api.text(`${id}-n`, 16, y + 25, name, { muted: true });
      api.box(id, api.narrow ? 214 : 330, y, api.narrow ? 130 : 200, 38, value, { on: Boolean(on) });
    });
  };
  const size = ['norm', 'size of the gradient', say(here.norm)];
  const scale = ['scale', limit ? 'factor of the clip' : 'no limit, factor', cut ? (used / here.norm < 0.001 ? (used / here.norm).toExponential(1) : (used / here.norm).toFixed(4)) : '1'];
  const step = ['len', `step: ${RATE} × size`, say(length), true];
  return {
    height: 260,
    steps: [
      { caption: `Step ${at} has the largest gradient of your run. Here is its forward pass.`,
        why: 'The number x is fed back 50 times. Six of the 51 values are shown.', render: (l, api) => values(l, api, false), data: { x: stops.map((r) => Number(xs[r].toFixed(3))) } },
      { caption: `Back through the rounds: a change of x at round 0 is multiplied by ${short(back[ROUNDS])}.`,
        why: back[ROUNDS] > 10 ? 'Read from right to left: factors a little above 1, one after the other. The bars are logarithmic.' : 'Read from right to left. The bars are logarithmic.',
        render: blame, data: { effect: Object.fromEntries(stops.map((r) => [`round ${r}`, Number(back[ROUNDS - r].toPrecision(4))])) } },
      { caption: `The size of the gradient is ${say(here.norm)}.`, why: `At step 0 it was ${say(sizes[0])}.`, render: numbers([size]), data: { norm: Number(here.norm.toPrecision(5)) } },
      { caption: `${cut ? `Clipped to ${limit}` : 'Not clipped'}, so the step has length ${say(length)}.`,
        why: cut ? 'Both slopes were multiplied by the same factor, so the direction is unchanged.' : limit ? 'The size is below the limit.' : 'With no limit, the whole slope is used.',
        render: numbers([size, scale, step]), data: { norm: Number(here.norm.toPrecision(5)), len: Number(length.toPrecision(4)) },
        ask: { q: `The limit is ${limit || 'off'} and the learning rate ${RATE}. How long is this step?`, kind: 'number', accept: Number(length.toPrecision(4)), tolerance: length * 0.04,
          reveal: `${RATE} × ${say(used)} = ${say(length)}.${cut ? ' The clip replaced the size by the limit.' : ''}` } },
      { caption: `The weights go from ${point(here)} to ${point(next)}.`,
        why: `At the end of the run the loss is ${say(log[STEPS].loss)}.`,
        render: numbers([['before', 'loss before', say(here.loss)], ['after', 'loss after', say(next.loss), true], ['last', 'loss at step 200', say(log[STEPS].loss)]]),
        data: { before: Number(here.loss.toPrecision(3)), after: Number(next.loss.toPrecision(3)), last: Number(log[STEPS].loss.toPrecision(3)) } },
    ],
  };
}

if (globalThis.document) {
  if (!document.getElementById('cliff-map-css')) document.head.append(el('style', { id: 'cliff-map-css' }, CSS));
  if (!customElements.get('cliff-map')) customElements.define('cliff-map', CliffMap);
  window.LA.flows.register('one-long-step', longStep);
}
