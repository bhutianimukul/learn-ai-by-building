// "Derivatives by nudging numbers" lesson: the <nudge-bench> and the flow "two-ratios".
// The model and its one example are those of code/_lib/nudge.py, with the bias fixed at 1. All numbers are computed
// from the reader's weight and nudge.

/* ---------- logic: start ---------- */

const X = 2;
const Y = 10;
const B = 1;
const predict = (w) => w * X + B;
const miss = (prediction) => (prediction - Y) ** 2;
const loss = (w) => miss(predict(w));

/** The slope of the loss by nudging w: up only, or both ways. */
function slopeOf(w, size, way) {
  return way === 'both' ? (loss(w + size) - loss(w - size)) / (2 * size) : (loss(w + size) - loss(w)) / size;
}

/** One nudge followed through both steps: how far each number moved, and the two ratios. */
function follow(w, size) {
  const [p0, p1] = [predict(w), predict(w + size)];
  const [l0, l1] = [miss(p0), miss(p1)];
  return { p0, p1, l0, l1, first: (p1 - p0) / size, second: (l1 - l0) / (p1 - p0), whole: (l1 - l0) / size };
}

/* ---------- logic: end ---------- */

const STEP = 0.05;        // how far "one step downhill" moves, for each unit of slope
const LOW = 0;
const HIGH = 9;
const NUDGES = [1, 0.5, 0.1, 0.01];
const round = (x, places = 4) => String(Number(x.toFixed(places)) + 0).replace('-', '−');
const signed = (x) => `${x > 0 ? '+' : ''}${round(x)}`;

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
.part > nudge-bench { max-width: var(--wide); clear: right; }
nudge-bench { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
nudge-bench p { margin: 0; }
nudge-bench .nb-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1.5rem; padding: var(--box); }
nudge-bench .nb-side { display: grid; gap: 1.1rem; align-content: start; min-width: 0; }
nudge-bench .nb-label { display: block; margin-bottom: .3rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
nudge-bench .nb-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
nudge-bench .btn[aria-pressed=true] { border-color: var(--text); background: var(--line); }
nudge-bench input[type=range] { width: 100%; }
nudge-bench svg { display: block; width: 100%; height: auto; }
nudge-bench svg text { fill: var(--muted); font: 400 12px var(--sans); }
nudge-bench .nb-axis { stroke: var(--line); }
nudge-bench .nb-curve { fill: none; stroke: var(--muted); stroke-width: 2; }
nudge-bench .nb-line { stroke: var(--accent); stroke-width: 2; }
nudge-bench .nb-dot { fill: var(--text); }
nudge-bench .nb-end { fill: var(--surface); stroke: var(--accent); stroke-width: 2; }
nudge-bench .nb-read { padding: .8rem .9rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .9375rem/1.7 var(--mono); overflow-wrap: anywhere; }
nudge-bench .nb-say { font-weight: 600; }
@container (max-width: 640px) { nudge-bench .nb-body { grid-template-columns: minmax(0, 1fr); } }`;

const W = 360;
const H = 250;
const px = (w) => 34 + ((w - LOW) / (HIGH - LOW)) * (W - 48);
const py = (l) => H - 28 - (l / 81) * (H - 46);

class NudgeBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('nudge-bench-css')) document.head.append(h('style', { id: 'nudge-bench-css' }, CSS));
    const uid = `nb-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = { w: 3, size: 1, way: 'up' };

    const pick = (label, field, options) => {
      const buttons = options.map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, text);
        b.sync = () => b.setAttribute('aria-pressed', String(this.state[field] === value));
        return b;
      });
      this.picks.push(...buttons);
      return h('div', {}, h('span', { class: 'nb-label' }, label), h('div', { class: 'nb-buttons', role: 'group', 'aria-label': label }, ...buttons));
    };
    this.picks = [];
    this.slider = h('input', { id: `${uid}-w`, type: 'range', min: LOW, max: HIGH, step: 0.1, oninput: () => { this.state.w = Number(this.slider.value); this.changed(); } });
    this.shown = h('output', { for: `${uid}-w` });
    this.read = h('div', { class: 'nb-read' });
    this.say = h('p', { class: 'nb-say', role: 'status' });
    this.plot = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img' });

    const go = h('button', { type: 'button', class: 'btn primary', onclick: () => {
      const { w, size, way } = this.state;
      this.state.w = Math.min(HIGH, Math.max(LOW, Number((w - STEP * slopeOf(w, size, way)).toFixed(2))));
      this.changed();
    } }, 'One step downhill');
    const reset = h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = { w: 3, size: 1, way: 'up' }; this.changed(); } }, 'Reset');

    this.append(h('div', { class: 'nb-body' },
      h('div', { class: 'nb-side' }, this.plot, this.read),
      h('div', { class: 'nb-side' },
        h('div', {}, h('label', { class: 'nb-label', for: `${uid}-w` }, 'The weight, w = ', this.shown), this.slider),
        pick('The nudge', 'size', NUDGES.map((n) => [n, String(n)])),
        pick('Nudge', 'way', [['up', 'up only'], ['both', 'both ways']]),
        this.say,
        h('div', { class: 'nb-buttons' }, go, reset),
        h('p', { class: 'nb-label' }, `A step moves w by ${STEP} × the slope, against its sign.`))));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { w, size, way } = this.state;
    this.picks.forEach((b) => b.sync());
    this.slider.value = w;
    this.slider.setAttribute('aria-valuetext', round(w, 2));
    this.shown.textContent = round(w, 2);
    const slope = slopeOf(w, size, way);
    const from = way === 'both' ? w - size : w;
    const to = w + size;

    const curve = Array.from({ length: 91 }, (_, i) => LOW + (i / 90) * (HIGH - LOW)).map((v) => `${px(v).toFixed(1)},${py(loss(v)).toFixed(1)}`).join(' ');
    // The straight line through the two measured points, drawn a little past them and kept inside the picture.
    const at = (v) => loss(from) + slope * (v - from);
    const reach = [from - 0.9, to + 0.9].map((v) => {
      let x = Math.min(HIGH, Math.max(LOW, v));
      if (slope !== 0) {
        if (at(x) < 0) x = from - loss(from) / slope;
        if (at(x) > 81) x = from + (81 - loss(from)) / slope;
      }
      return x;
    });
    const inside = (v) => v >= LOW && v <= HIGH;
    const parts = [
      s('line', { class: 'nb-axis', x1: 34, y1: py(0), x2: W - 10, y2: py(0) }),
      s('line', { class: 'nb-axis', x1: 34, y1: py(0), x2: 34, y2: 12 }),
      s('text', { x: 40, y: 20 }, 'loss'),
      s('text', { x: W - 12, y: H - 8, 'text-anchor': 'end' }, 'weight w'),
      ...[0, 3, 6].map((v) => s('text', { x: px(v), y: H - 8, 'text-anchor': 'middle' }, String(v))),
      s('polyline', { class: 'nb-curve', points: curve }),
      s('line', { class: 'nb-line', x1: px(reach[0]), y1: py(at(reach[0])), x2: px(reach[1]), y2: py(at(reach[1])) }),
      ...[from, to].filter((v) => v !== w && inside(v)).map((v) => s('circle', { class: 'nb-end', cx: px(v), cy: py(loss(v)), r: 4.5 })),
      s('circle', { class: 'nb-dot', cx: px(w), cy: py(loss(w)), r: 4.5 }),
    ];
    this.plot.replaceChildren(...parts);
    this.plot.setAttribute('aria-label', `The loss against the weight: a valley with its lowest point at w = 4.5. At w = ${round(w, 2)} the loss is ${round(loss(w))} and the measured slope is ${round(slope)}.`);
    this.read.replaceChildren(
      ...[
        `prediction = ${round(w, 2)} × ${X} + ${B} = ${round(predict(w))}`,
        `loss = (${round(predict(w))} − ${Y})² = ${round(loss(w))}`,
        `loss at w = ${round(to, 2)}: ${round(loss(to))}`,
        ...(way === 'both' ? [`loss at w = ${round(from, 2)}: ${round(loss(from))}`] : []),
        `slope = ${round(loss(to) - loss(from))} ÷ ${round(to - from)} = ${round(slope)}`,
      ].map((line) => h('div', {}, line)));
    this.say.textContent = Math.abs(slope) < 1e-6 ? 'Slope 0. Neither way helps: leave w alone.'
      : slope < 0 ? 'Negative slope: raising w lowers the loss. Raise w.' : 'Positive slope: raising w raises the loss. Lower w.';
  }
}

/* ---------- flow: two-ratios ---------- */

function twoRatios(input) {
  const { w, size } = input ? JSON.parse(input) : { w: 3, size: 1 };
  const f = follow(w, size);
  const boxes = (show) => (layer, api) => {
    const at = api.narrow ? { w: [20, 16], p: [20, 122], l: [20, 228] } : { w: [14, 60], p: [285, 60], l: [556, 60] };
    const wide = api.narrow ? 170 : 150;
    const tall = 62;
    api.box('w', ...at.w, wide, tall, round(show.moved ? w + size : w, 2), { sub: show.moved ? `w, moved by ${signed(size)}` : 'w', on: show.at === 'w' });
    api.box('p', ...at.p, wide, tall, round(show.first ? f.p1 : f.p0), { sub: show.first ? `moved by ${signed(f.p1 - f.p0)}` : 'prediction', on: show.at === 'p' });
    api.box('l', ...at.l, wide, tall, round(show.second ? f.l1 : f.l0), { sub: show.second ? `moved by ${signed(f.l1 - f.l0)}` : 'loss', on: show.at === 'l' });
    const say1 = show.first ? `× ${round(f.first)}` : `× ${X}, + ${B}`;
    const say2 = show.second ? `× ${round(f.second)}` : `− ${Y}, squared`;
    if (api.narrow) {
      api.arrow('a1', 105, 80, 105, 118, { label: say1, lx: 14, ly: 5, anchor: 'start', on: show.at === 'p', k: 'first' });
      api.arrow('a2', 105, 186, 105, 224, { label: say2, lx: 14, ly: 5, anchor: 'start', on: show.at === 'l', k: 'second' });
      if (show.product) api.text('product', 20, 322, show.product, { on: true, size: 14, k: 'product' });
      if (show.whole) api.text('whole', 20, 346, show.whole, { size: 14, k: 'whole' });
    } else {
      api.arrow('a1', 168, 91, 281, 91, { label: say1, on: show.at === 'p', k: 'first' });
      api.arrow('a2', 439, 91, 552, 91, { label: say2, on: show.at === 'l', k: 'second' });
      if (show.product) api.text('product', 360, 172, show.product, { anchor: 'middle', on: true, k: 'product' });
      if (show.whole) api.text('whole', 360, 200, show.whole, { anchor: 'middle', k: 'whole' });
    }
  };
  const product = `${round(f.first)} × ${round(f.second)} = ${round(f.whole)}`;
  const whole = `loss ${signed(f.l1 - f.l0)}, w ${signed(size)}: ratio ${round(f.whole)}`;
  const advice = Math.abs(f.whole) < 1e-9 ? 'The ratio is 0: this nudge changed nothing.' : f.whole < 0 ? 'It is negative, so raise w.' : 'It is positive, so lower w.';
  return {
    height: 230,
    steps: [
      { caption: `Two steps: w = ${round(w, 2)} makes a prediction, the prediction makes a loss.`, render: boxes({}), data: { w: round(w, 2), p: `prediction ${round(f.p0)}`, l: `loss ${round(f.l0)}` } },
      { caption: `Nudge w up by ${round(size)}.`, render: boxes({ moved: true, at: 'w' }), data: { w: `${round(w, 2)} → ${round(w + size, 2)}` } },
      {
        caption: `The prediction moves by ${signed(f.p1 - f.p0)}: ${round(f.first)} times the nudge.`, render: boxes({ moved: true, first: true, at: 'p' }), data: { first: `${round(f.p1 - f.p0)} ÷ ${round(size)} = ${round(f.first)}` },
        ask: { q: `prediction = w × ${X} + ${B}. How far does it move when w moves by ${round(size)}?`, kind: 'number', accept: Number((f.p1 - f.p0).toFixed(4)), tolerance: 0.0001, reveal: `${round(f.p1 - f.p0)}. Every move of w is multiplied by the input, ${X}. The + ${B} changes nothing.` },
      },
      { caption: `The loss moves by ${signed(f.l1 - f.l0)}: ${round(f.second)} times what the prediction moved.`, render: boxes({ moved: true, first: true, second: true, at: 'l' }), data: { second: `${round(f.l1 - f.l0)} ÷ ${round(f.p1 - f.p0)} = ${round(f.second)}` } },
      {
        caption: `Multiply the ratios: ${product}.`, why: 'That is the slope of the loss for w.', render: boxes({ moved: true, first: true, second: true, product }), data: { product },
        ask: { q: `The two ratios are ${round(f.first)} and ${round(f.second)}. How far does the loss move for each unit of w?`, kind: 'number', accept: Number(f.whole.toFixed(4)), tolerance: 0.01, reveal: `${product}. The middle number cancels.` },
      },
      { caption: `Nudging the whole thing at once gives the same number. ${advice}`, render: boxes({ moved: true, first: true, second: true, product, whole }), data: { product, whole } },
    ],
  };
}

if (!customElements.get('nudge-bench')) customElements.define('nudge-bench', NudgeBench);
window.LA.flows.register('two-ratios', twoRatios);
