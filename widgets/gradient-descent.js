// "Gradient descent" lesson: the <descent-bench> and the flow "one-batch-step".
// The logic is a port of code/_lib/downhill.py and code/1-neural-networks/gradient-descent.py. If they change, change this too.
// No model library runs here. Every point of the path is computed from the 64 made-up replies and the reader's settings.

/* ---------- logic ---------- */

function dice(seed) {
  let state = seed;
  return () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
}
function shuffled(items, roll) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(roll() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
function makeCalls(count = 64, seed = 7) {
  const roll = dice(seed);
  return Array.from({ length: count }, () => { const x = 4 * roll(); return [x, 2 * x + 1 + 2 * roll() - 1]; });
}
const CALLS = makeCalls();
const average = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const loss = (w, b, data) => average(data.map(([x, y]) => (w * x + b - y) ** 2));
const slopes = (w, b, data) => [average(data.map(([x, y]) => 2 * (w * x + b - y) * x)), average(data.map(([x, y]) => 2 * (w * x + b - y)))];

function bestLine(data) {
  const mx = average(data.map((d) => d[0]));
  const my = average(data.map((d) => d[1]));
  const w = average(data.map(([x, y]) => (x - mx) * (y - my))) / average(data.map(([x]) => (x - mx) ** 2));
  return [w, my - w * mx];
}
const BEST = bestLine(CALLS);
const LOWEST = loss(...BEST, CALLS);

const START = { rate: 0.05, size: 64, steps: 0 };
const MOST = 640;

/** The path of (w, b) from 0, 0, and the batch that the next step would use. */
function walk({ rate, size, steps }) {
  const roll = dice(1);
  let [w, b, order, at] = [0, 0, shuffled(CALLS, roll), 0];
  const path = [[w, b]];
  for (let i = 0; i < steps; i += 1) {
    const [sw, sb] = slopes(w, b, order.slice(at, at + size));
    w -= rate * sw;
    b -= rate * sb;
    path.push([w, b]);
    at += size;
    if (at >= order.length) { order = shuffled(CALLS, roll); at = 0; }
  }
  return { path, w, b, next: order.slice(at, at + size) };
}

/* ---------- page ---------- */

const NS = 'http://www.w3.org/2000/svg';
const setAll = (n, attrs) => {
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  return n;
};
const h = (tag, attrs = {}, ...kids) => {
  const n = setAll(document.createElement(tag), attrs);
  n.append(...kids.filter((x) => x != null));
  return n;
};
const s = (tag, attrs = {}, text) => {
  const n = setAll(document.createElementNS(NS, tag), attrs);
  if (text != null) n.textContent = text;
  return n;
};
/** Three decimals, or a short form when the run has blown up. */
const show = (x) => (Math.abs(x) >= 1e4 ? x.toExponential(1) : x.toFixed(3)).replace('-', '−');

const CSS = `
.part > descent-bench { max-width: var(--wide); clear: right; }
descent-bench { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: var(--box); }
descent-bench p { margin: 0; line-height: 1.6; }
descent-bench label, descent-bench .gd-label { display: block; font-size: .9375rem; line-height: 1.5; }
descent-bench input[type=range] { display: block; width: 100%; min-height: 2rem; margin: .15rem 0 .75rem; }
descent-bench .gd-buttons { display: flex; flex-wrap: wrap; gap: .5rem; margin: .4rem 0 1rem; }
descent-bench .btn[aria-pressed=true] { border-color: var(--text); background: var(--line); }
descent-bench svg { display: block; width: 100%; max-width: 40rem; height: auto; margin: .5rem auto; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
descent-bench svg text { fill: var(--muted); font: 400 13px var(--sans); }
.gd-ring { fill: none; stroke: var(--control, #6b6962); stroke-width: 1; }
.gd-path { fill: none; stroke: var(--accent); stroke-width: 1.5; stroke-linejoin: round; }
.gd-dot { fill: var(--accent); }
.gd-best { stroke: var(--text); stroke-width: 2; }`;
if (!document.getElementById('descent-bench-css')) document.head.append(h('style', { id: 'descent-bench-css' }, CSS));

/* The map: w from -1 to 5 across, b from -2 to 4 up. */
const MAP = { W: 420, H: 300, w0: -1, w1: 5, b0: -2, b1: 4 };
const px = (w) => ((w - MAP.w0) / (MAP.w1 - MAP.w0)) * MAP.W;
const py = (b) => MAP.H - ((b - MAP.b0) / (MAP.b1 - MAP.b0)) * MAP.H;

/** The ring of points whose loss is `extra` above the lowest. The loss of a line is an exact bowl, so it is an ellipse. */
function ring(extra) {
  const [a, c] = [2 * average(CALLS.map(([x]) => x * x)), 2 * average(CALLS.map(([x]) => x))]; // curvature matrix [[a, c], [c, 2]]
  const points = Array.from({ length: 73 }, (_, i) => {
    const [dw, db] = [Math.cos((i * Math.PI) / 36), Math.sin((i * Math.PI) / 36)];
    const r = Math.sqrt((2 * extra) / (a * dw * dw + 2 * c * dw * db + 2 * db * db));
    return `${px(BEST[0] + r * dw).toFixed(1)},${py(BEST[1] + r * db).toFixed(1)}`;
  });
  return s('polyline', { class: 'gd-ring', points: points.join(' ') });
}

class DescentBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    const uid = `gd-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = { ...START };
    const button = (label, act, cls = 'btn') => h('button', { type: 'button', class: cls, onclick: act }, label);
    // Another rate or batch starts again from 0, 0, so that runs can be compared.
    this.slider = h('input', { type: 'range', id: uid, min: 0.005, max: 0.16, step: 0.005, oninput: () => { this.state = { ...this.state, rate: Number(this.slider.value), steps: 0 }; this.changed(); } });
    this.rateName = h('label', { for: uid });
    this.sizes = [1, 8, 64].map((size) => {
      const b = button(size === 64 ? '64 (all)' : String(size), () => { this.state = { ...this.state, size, steps: 0 }; this.changed(); });
      b.size = size;
      return b;
    });
    const more = (n) => () => { this.state = { ...this.state, steps: Math.min(this.state.steps + n, MOST) }; this.changed(); };
    this.goButtons = [button('1 step', more(1), 'btn primary'), button('10 steps', more(10)), button('64 steps', more(64))];
    this.track = s('polyline', { class: 'gd-path' });
    this.dot = s('circle', { class: 'gd-dot', r: 5 });
    this.away = s('text', { x: MAP.W / 2, y: 22, 'text-anchor': 'middle' });
    const [bx, by] = [px(BEST[0]), py(BEST[1])];
    this.map = s('svg', { viewBox: `0 0 ${MAP.W} ${MAP.H}`, role: 'img', 'aria-label': 'Map of the loss: w across, b up. The numbers are in the text below.' });
    this.map.append(...[0.1, 0.5, 2, 6, 14, 28].map(ring),
      s('path', { class: 'gd-best', d: `M${bx - 6} ${by - 6} L${bx + 6} ${by + 6} M${bx + 6} ${by - 6} L${bx - 6} ${by + 6}` }),
      s('text', { x: MAP.W - 8, y: MAP.H - 8, 'text-anchor': 'end' }, 'w, −1 to 5'), s('text', { x: 8, y: 18 }, 'b, −2 to 4'),
      this.track, this.dot, this.away);
    this.out = h('p', { role: 'status' });
    this.append(this.rateName, this.slider,
      h('span', { class: 'gd-label', id: `${uid}-size` }, 'Replies read for one step'),
      h('div', { class: 'gd-buttons', role: 'group', 'aria-labelledby': `${uid}-size` }, ...this.sizes),
      this.map, this.out,
      h('div', { class: 'gd-buttons' }, ...this.goButtons, button('Start again', () => { this.state = { ...this.state, steps: 0 }; this.changed(); }, 'btn ghost')));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { rate, size, steps } = this.state;
    const { path, w, b } = walk(this.state);
    this.slider.value = rate;
    this.rateName.textContent = `Learning rate: ${rate}`;
    this.sizes.forEach((x) => x.setAttribute('aria-pressed', String(x.size === size)));
    this.goButtons.forEach((x) => { x.disabled = steps >= MOST; });
    const near = (x) => Math.max(-4000, Math.min(4000, x)); // far points only need the right direction
    this.track.setAttribute('points', path.map(([pw, pb]) => `${near(px(pw)).toFixed(1)},${near(py(pb)).toFixed(1)}`).join(' '));
    this.dot.setAttribute('cx', near(px(w)));
    this.dot.setAttribute('cy', near(py(b)));
    const off = w < MAP.w0 || w > MAP.w1 || b < MAP.b0 || b > MAP.b1;
    this.away.textContent = off ? 'The weights have left the map.' : '';
    this.out.textContent = `After ${steps} ${steps === 1 ? 'step' : 'steps'} (${steps * size} replies read): w = ${show(w)}, b = ${show(b)}, loss ${show(loss(w, b, CALLS))}. The lowest possible is ${show(LOWEST)}.`;
  }
}

/* ---------- flow: one-batch-step ---------- */

function oneBatchStep(input) {
  const state = input ? JSON.parse(input) : START;
  const { rate, size, steps } = state;
  const { w, b, next } = walk(state);
  const [sw, sb] = slopes(w, b, next);
  const [w2, b2] = [w - rate * sw, b - rate * sb];
  const [before, after] = [loss(w, b, CALLS), loss(w2, b2, CALLS)];
  const some = next.slice(0, 3).map(([x, y]) => ({ x: Number(x.toFixed(2)), y: Number(y.toFixed(2)), guess: Number((w * x + b).toFixed(2)) }));

  /** Two columns, one for each weight. A row is one stage: weight, slope, move, new weight. */
  const rows = (api, upTo) => {
    const [x0, width, gap, col] = api.narrow ? [72, 134, 10, 8] : [230, 190, 30, 40];
    const all = [['before', [w, b]], ['slope', [sw, sb]], ['move', [-rate * sw, -rate * sb]], ['after', [w2, b2]]];
    ['w', 'b'].forEach((name, j) => api.text(`head-${name}`, x0 + j * (width + gap) + width / 2, 20, name, { anchor: 'middle', mono: true }));
    all.slice(0, upTo).forEach(([label, pair], i) => {
      const y = 32 + i * 50;
      api.text(`label-${label}`, col, y + 25, label, { muted: true });
      pair.forEach((v, j) => api.box(`${label}-${j}`, x0 + j * (width + gap), y, width, 38, show(v), { mono: true, on: i === upTo - 1, k: 'pair' }));
    });
  };
  const batch = (layer, api) => {
    const x0 = api.narrow ? 8 : 90;
    api.text('batch-head', x0, 24, `${size} of 64 replies${size > 3 ? ', the first 3:' : ''}`, { muted: true });
    some.forEach((c, i) => {
      const y = 40 + i * 50;
      if (api.narrow) api.box(`call-${i}`, x0, y, 344, 38, `took ${c.y} s, guess ${c.guess} s`, { k: 'batch' });
      else api.box(`call-${i}`, x0, y, 540, 38, `${Math.round(c.x * 100)} tokens took ${c.y} s, the guess is ${c.guess} s`, { k: 'batch' });
    });
  };
  const word = (x) => (x < 0 ? 'up' : 'down');
  return {
    height: 240,
    code: 'miss = w * x + b - y\nslope_w = mean(2 * miss * x)\nslope_b = mean(2 * miss)\nw = w - rate * slope_w\nb = b - rate * slope_b',
    steps: [
      { caption: `You are at step ${steps}. These are the two weights.`, why: `Loss on all 64 replies: ${show(before)}.`, render: (layer, api) => rows(api, 1), data: { pair: { w, b } } },
      { caption: size === 64 ? 'Read all 64 replies.' : `Take the next ${size === 1 ? 'reply' : `${size} replies`} in shuffled order.`, why: 'The guess is w times the hundreds of tokens, plus b.', line: 1, render: batch, data: { batch: some } },
      { caption: `Average their votes: the slope for w is ${show(sw)}, for b ${show(sb)}.`, line: [2, 3], render: (layer, api) => rows(api, 2), data: { pair: { slope_w: sw, slope_b: sb } } },
      { caption: `Multiply by the rate ${rate} and turn the sign: w goes ${word(sw)}, b goes ${word(sb)}.`, line: [4, 5], render: (layer, api) => rows(api, 3), data: { pair: { w: -rate * sw, b: -rate * sb } },
        ask: { q: `The slope for w is ${show(sw)}. Which way does w move?`, choices: ['up', 'down'], accept: word(sw), reveal: 'Against the sign: a negative slope moves the weight up, a positive one down.' } },
      { caption: `New weights. The loss on all 64 replies went from ${show(before)} to ${show(after)}.`, why: after > before ? (size < 64 ? 'It rose. A step from a few replies can point the wrong way, or go too far.' : 'It rose. The step was too long.') : 'It fell.',
        line: [4, 5], render: (layer, api) => rows(api, 4), data: { pair: { w: w2, b: b2 } },
        ask: { q: 'Will the loss on all 64 replies be lower after this step?', choices: ['lower', 'higher'], accept: after > before ? 'higher' : 'lower', reveal: `It goes from ${show(before)} to ${show(after)}.` } },
    ],
  };
}

if (!customElements.get('descent-bench')) customElements.define('descent-bench', DescentBench);
window.LA.flows.register('one-batch-step', oneBatchStep);
