// "Vectors and dot products" lesson: the <dot-board> and the flow "dot-as-shadow".
// measure() does what dot, length, shadow and cosine do in code/_lib/vec_ops.py. If that file changes, change this too.
// Everything is computed from the reader's two arrows. No model runs.

/* ---------- the arithmetic ---------- */

export const dot = (a, b) => a.reduce((sum, x, i) => sum + x * b[i], 0);
export function measure(a, b) {
  const [la, lb, score] = [Math.sqrt(dot(a, a)), Math.sqrt(dot(b, b)), dot(a, b)];
  return { score, la, lb, shadow: la ? score / la : null, cosine: la && lb ? score / (la * lb) : null };
}

/* ---------- small helpers ---------- */

const START = { a: [4, 3], b: [2, 4] };
const MAX = 5;
const [SIZE, UNIT] = [330, 27]; // the paper of the board, and one step on it
const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const svg = (tag, attrs = {}, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};
const num = (x) => String(Math.round(x * 100) / 100).replace('-', '−');
const list = (v) => `[${v.map(num).join(', ')}]`;
/** A number inside a product: negative ones get brackets. */
const inner = (x) => (x < 0 ? `(${num(x)})` : num(x));
const clamp = (x) => Math.max(-MAX, Math.min(MAX, Math.round(x)));

/** The arrows on squared paper, as [tag, attributes, text]. Used by the board and by the flow. */
function picture({ a, b }, m, { x0, y0, unit, withShadow = true, ids = '' }) {
  const at = ([x, y]) => [x0 + x * unit, y0 - y * unit];
  const out = [];
  const line = (id, p, q, cls) => out.push(['line', { ...(ids && { 'data-id': `${ids}${id}` }), x1: p[0], y1: p[1], x2: q[0], y2: q[1], class: cls }]);
  line('ax', at([-MAX, 0]), at([MAX, 0]), 'db-axis');
  line('ay', at([0, -MAX]), at([0, MAX]), 'db-axis');
  const arrow = (name, v) => {
    const [tip, len] = [at(v), Math.hypot(...v)];
    line(name, at([0, 0]), tip, `db-${name}`);
    if (len) {
      const [ux, uy] = [v[0] / len, -v[1] / len];
      const p = (side) => `${tip[0] - 10 * ux + side * 5 * uy},${tip[1] - 10 * uy - side * 5 * ux}`;
      out.push(['polygon', { ...(ids && { 'data-id': `${ids}${name}h` }), points: `${tip[0]},${tip[1]} ${p(1)} ${p(-1)}`, class: `db-${name}h` }]);
    }
    const push = len ? 14 / len : 0;
    out.push(['text', { ...(ids && { 'data-id': `${ids}${name}t` }), x: tip[0] + v[0] * push, y: tip[1] - v[1] * push + 5, 'text-anchor': 'middle', class: `db-${name}t` }, name]);
  };
  if (withShadow && m.la) {
    const foot = a.map((x) => (x / m.la) * m.shadow);
    line('drop', at(b), at(foot), 'db-drop');
    line('shadow', at([0, 0]), at(foot), 'db-shadow');
  }
  arrow('a', a);
  arrow('b', b);
  return out;
}

const CSS = `
.part > dot-board { max-width: var(--wide); clear: right; }
dot-board { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; padding: var(--box); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
dot-board p { margin: 0; }
dot-board .db-two { display: grid; grid-template-columns: minmax(0, 22rem) minmax(0, 1fr); gap: 1.5rem; align-items: start; }
dot-board svg { display: block; width: 100%; max-width: 22rem; margin: 0 auto; background: var(--bg); border: 1px solid var(--line); border-radius: 8px; }
dot-board .db-tip { fill: transparent; cursor: grab; touch-action: none; }
dot-board .db-sliders { display: grid; gap: .6rem; }
dot-board label { display: grid; grid-template-columns: 5.5rem minmax(0, 1fr) 2rem; gap: .6rem; align-items: center; font-size: .9375rem; }
dot-board input[type=range] { width: 100%; min-height: 2.25rem; margin: 0; }
dot-board output { text-align: right; font: 600 .9375rem/1 var(--mono); }
dot-board .db-buttons { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .9rem; }
dot-board .btn { min-height: 2.75rem; }
dot-board .db-sum { margin-top: 1.1rem; font: 600 1rem/1.7 var(--mono); overflow-wrap: anywhere; }
dot-board .db-facts { margin-top: .4rem; line-height: 1.7; font-variant-numeric: tabular-nums; }
dot-board .db-say { margin-top: .4rem; color: var(--muted); }
.db-axis { stroke: var(--line); stroke-width: 1; }
.db-a, .db-b { stroke-width: 2.5; } .db-a { stroke: var(--text); } .db-b { stroke: var(--ok); }
.db-ah { fill: var(--text); } .db-bh { fill: var(--ok); }
.db-at, .db-bt { font: 600 15px var(--sans); } .db-at { fill: var(--text); } .db-bt { fill: var(--ok); }
.db-drop { stroke: var(--muted); stroke-dasharray: 4 4; }
.db-shadow { stroke: var(--accent); stroke-width: 9; stroke-linecap: round; opacity: .65; }
@container (max-width: 620px) { dot-board .db-two { grid-template-columns: minmax(0, 1fr); } }`;

/* ---------- <dot-board> ---------- */

class DotBoard extends HTMLElement {
  connectedCallback() {
    if (this.pair) return;
    this.pair = structuredClone(START);
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const slider = (name, i) => {
      const out = h('output');
      const input = h('input', { type: 'range', min: -MAX, max: MAX, step: 1, 'aria-label': `${name}, number ${i + 1}`, oninput: () => { this.pair[name][i] = Number(input.value); this.changed(); } });
      this.syncs.push(() => { input.value = this.pair[name][i]; out.textContent = num(this.pair[name][i]); });
      return h('label', {}, `${name}, ${i ? 'up' : 'right'}`, input, out);
    };
    const button = (text, act) => h('button', { type: 'button', class: 'btn', onclick: () => { act(); this.changed(); } }, text);
    const setB = (f) => () => { this.pair.b = f(this.pair.a).map((x) => x + 0); };
    this.paper = svg('svg', { viewBox: `0 0 ${SIZE} ${SIZE}`, role: 'img' });
    this.sum = h('p', { class: 'db-sum' });
    this.facts = h('p', { class: 'db-facts' });
    this.say = h('p', { class: 'db-say', role: 'status' });
    this.append(h('div', { class: 'db-two' },
      this.paper,
      h('div', {},
        h('div', { class: 'db-sliders' }, slider('a', 0), slider('a', 1), slider('b', 0), slider('b', 1)),
        h('div', { class: 'db-buttons' },
          button('Same way', setB((a) => [...a])),
          button('Right angle', setB((a) => [-a[1], a[0]])),
          button('Opposite', setB((a) => a.map((x) => -x))),
          button('Start again', () => { this.pair = structuredClone(START); })),
        this.sum, this.facts, this.say)));
    this.paper.addEventListener('pointerdown', (e) => this.grab(e));
    this.draw();
  }

  get value() { return this.pair ? JSON.stringify(this.pair) : undefined; }

  /** Drag a tip. The sliders do the same with the keyboard. */
  grab(e) {
    const name = e.target.dataset?.tip;
    if (!name) return;
    e.preventDefault();
    const { paper } = this;
    paper.setPointerCapture(e.pointerId); // the tip is redrawn while it moves, so the paper keeps the pointer
    const move = (ev) => {
      const box = paper.getBoundingClientRect();
      const next = [clamp((((ev.clientX - box.left) / box.width) * SIZE - SIZE / 2) / UNIT), clamp((SIZE / 2 - ((ev.clientY - box.top) / box.height) * SIZE) / UNIT)].map((x) => x + 0);
      if (next.join() === this.pair[name].join()) return;
      this.pair[name] = next;
      this.changed();
    };
    const stop = () => { for (const [type, f] of [['pointermove', move], ['pointerup', stop], ['pointercancel', stop]]) paper.removeEventListener(type, f); };
    for (const [type, f] of [['pointermove', move], ['pointerup', stop], ['pointercancel', stop]]) paper.addEventListener(type, f);
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { a, b } = this.pair;
    const m = measure(a, b);
    this.syncs.forEach((f) => f());
    const place = { x0: SIZE / 2, y0: SIZE / 2, unit: UNIT };
    const grips = [['a', a], ['b', b]].map(([name, v]) => svg('circle', { cx: SIZE / 2 + v[0] * UNIT, cy: SIZE / 2 - v[1] * UNIT, r: 20, class: 'db-tip', 'data-tip': name }));
    this.paper.replaceChildren(...picture(this.pair, m, place).map((x) => svg(...x)), ...grips);
    this.paper.setAttribute('aria-label', `Arrow a to ${list(a)}, arrow b to ${list(b)}. ${m.shadow === null ? 'a has no direction.' : `The shadow of b on a is ${num(m.shadow)}.`}`);
    this.sum.textContent = `${a.map((x, i) => `${num(x)}×${inner(b[i])}`).join(' + ')} = ${num(m.score)}`;
    this.facts.textContent = m.shadow === null
      ? 'a is all zeros. It has no direction, so nothing can cast a shadow on it.'
      : `length of a ${num(m.la)} × shadow of b ${num(m.shadow)} = ${num(m.score)}`;
    this.say.textContent = m.cosine === null ? 'A list of zeros scores 0 with everything.'
      : `${m.score > 0 ? 'Positive: they agree.' : m.score < 0 ? 'Negative: they pull against each other.' : 'Zero: a right angle.'} Cosine, direction only: ${num(m.cosine)}`;
  }
}

/* ---------- flow: dot-as-shadow ---------- */

function dotAsShadow(input) {
  const pair = input ? JSON.parse(input) : START;
  const { a, b } = pair;
  const m = measure(a, b);
  if (m.shadow === null) throw Object.assign(new Error('Give arrow a a direction first: it is all zeros.'), { notReady: true });
  const products = a.map((x, i) => x * b[i]);

  const lists = (upTo) => (layer, api) => {
    const [x, step, w] = api.narrow ? [70, 140, 120] : [230, 170, 140];
    const label = api.narrow ? 14 : 150;
    api.text('na', label, 50, 'a', { size: 20 });
    api.text('nb', label, 116, 'b', { size: 20 });
    a.forEach((v, i) => {
      api.box(`a${i}`, x + i * step, 20, w, 46, num(v), { mono: true, k: null });
      api.box(`b${i}`, x + i * step, 86, w, 46, num(b[i]), { mono: true, k: null });
      api.box(`p${i}`, x + i * step, 160, w, 46, `${num(v)}×${inner(b[i])} = ${num(products[i])}`, { mono: true, on: upTo === 0, size: api.narrow ? 13 : 15, k: null });
    });
    if (upTo > 0) api.box('score', x, 230, step + w, 48, `${num(products[0])} + ${inner(products[1])} = ${num(m.score)}`, { mono: true, on: true, k: 'score' });
  };
  const paper = (withShadow, words) => (layer, api) => {
    const place = api.narrow ? { x0: 180, y0: 130, unit: 23 } : { x0: 190, y0: 145, unit: 26 };
    for (const [tag, attrs, text] of picture(pair, m, { ...place, withShadow, ids: 'pic-' })) api.h(tag, attrs, text);
    const [x, y] = api.narrow ? [14, 278] : [390, 90];
    words.forEach((line, i) => api.text(`w${i}`, x, y + i * 28, line, { size: api.narrow ? 15 : 17, on: i === words.length - 1 }));
  };
  const sign = m.score > 0 ? 'Positive: both point to the same side.' : m.score < 0 ? 'Negative: the shadow falls on the far side of a.' : 'Zero: at a right angle there is no shadow.';
  return {
    height: 300,
    steps: [
      { caption: 'Multiply the numbers in matching positions.', why: 'Same sign: the position votes for. Different signs: it votes against.', render: lists(0), data: { a, b, products } },
      { caption: `Add: the dot product is ${num(m.score)}.`, why: sign, render: lists(1), data: { score: m.score },
        ask: { q: `What is ${num(products[0])} + ${inner(products[1])}?`, kind: 'number', accept: m.score, reveal: `${num(m.score)}. That is the dot product.` } },
      { caption: 'Now draw the same two lists as arrows.', why: 'Forget the products for a moment, and measure.', render: paper(false, [`a = ${list(a)}`, `length of a: ${num(m.la)}`]), data: { a, b, 'length of a': m.la } },
      { caption: `The shadow of b on a is ${num(m.shadow)} long.`, why: 'How far does b reach along the direction of a?', render: paper(true, [`length of a: ${num(m.la)}`, `shadow of b: ${num(m.shadow)}`]), data: { shadow: m.shadow } },
      { caption: `Length times shadow: ${num(m.score)} again.`, why: 'Rounded numbers on screen can differ in the last digit. The exact ones do not.', render: paper(true, [`length ${num(m.la)}`, `× shadow ${num(m.shadow)}`, `= ${num(m.score)}`]), data: { 'length × shadow': m.la * m.shadow, score: m.score } },
    ],
  };
}

if (!document.getElementById('dot-board-css')) document.head.append(h('style', { id: 'dot-board-css' }, CSS));
if (!customElements.get('dot-board')) customElements.define('dot-board', DotBoard);
window.LA.flows.register('dot-as-shadow', dotAsShadow);
