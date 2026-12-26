// "Overfitting, and train/validation/test splits" lesson: <overfit-lab> and the flow "stop-in-time".
// The build log, the split and the network are a copy of code/_lib/split_lab.py. If that file changes, change this copy
// too. Everything drawn here is a real training run on the reader's settings.

/* ---------- the port (copied from split_lab.py) ---------- */

const SIGNALS = 12;
const sum = (xs) => xs.reduce((a, b) => a + b, 0);

function randoms(seed) {
  let state = seed * 7919 + 1;
  return () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
}
function normals(seed) {
  const r = randoms(seed);
  r(); r(); r();
  return () => { const a = r(); const b = r(); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b); };
}
function shuffled(items, seed) {
  const out = [...items];
  const r = randoms(seed + 300);
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
function makeBuilds(n, seed = 12, flaky = 0.2) {
  const signal = normals(seed);
  const coin = randoms(seed + 500);
  return Array.from({ length: n }, () => {
    const x = Array.from({ length: SIGNALS }, signal);
    const failed = x[0] + x[1] > 0 ? 1 : 0;
    return [x, coin() < flaky ? 1 - failed : failed];
  });
}
function newNet(hidden, seed = 1) {
  const g = normals(seed + 90);
  const W = Array.from({ length: hidden }, () => Array.from({ length: SIGNALS }, () => g() / Math.sqrt(SIGNALS)));
  return { W, B: Array(hidden).fill(0), v: Array.from({ length: hidden }, () => g() / Math.sqrt(hidden)), c: 0 };
}
function forward(net, x) {
  const h = net.W.map((w, j) => { let s = 0; for (let i = 0; i < SIGNALS; i++) s += w[i] * x[i]; return Math.tanh(s + net.B[j]); });
  let z = 0;
  for (let j = 0; j < h.length; j++) z += net.v[j] * h[j];
  return [h, 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, z + net.c))))];
}
function judge(net, rows) {
  let loss = 0;
  let right = 0;
  for (const [x, label] of rows) {
    const p = forward(net, x)[1];
    loss -= Math.log(label ? p : 1 - p);
    right += (p > 0.5) === (label === 1) ? 1 : 0;
  }
  return { loss: loss / rows.length, right: right / rows.length };
}
function trainEpoch(net, rows, rate = 0.2, batch = 20) {
  const H = net.v.length;
  for (let start = 0; start < rows.length; start += batch) {
    const part = rows.slice(start, start + batch);
    const gW = net.W.map(() => Array(SIGNALS).fill(0));
    const gB = Array(H).fill(0);
    const gv = Array(H).fill(0);
    let gc = 0;
    for (const [x, label] of part) {
      const [h, p] = forward(net, x);
      const e = (p - label) / part.length;
      gc += e;
      for (let j = 0; j < H; j++) {
        gv[j] += e * h[j];
        const m = e * net.v[j] * (1 - h[j] * h[j]);
        gB[j] += m;
        for (let i = 0; i < SIGNALS; i++) gW[j][i] += m * x[i];
      }
    }
    net.c -= rate * gc;
    for (let j = 0; j < H; j++) {
      net.v[j] -= rate * gv[j];
      net.B[j] -= rate * gB[j];
      for (let i = 0; i < SIGNALS; i++) net.W[j][i] -= rate * gW[j][i];
    }
  }
}
function split3(rows, seed = 1) {
  const mixed = shuffled(rows, seed);
  const third = Math.floor(mixed.length / 3);
  return [mixed.slice(0, third), mixed.slice(third, 2 * third), mixed.slice(2 * third, 3 * third)];
}

/* ---------- one run, measured after every epoch ---------- */

const EPOCHS = 100;
const kept = new Map();
function trainingRun({ rows, hidden, flaky }) {
  const key = `${rows}/${hidden}/${flaky}`;
  if (kept.has(key)) return kept.get(key);
  const [train, val, test] = split3(makeBuilds(300, 12, flaky / 100).sort((a, b) => a[1] - b[1]));
  const pile = train.slice(0, rows);
  const net = newNet(hidden);
  const lines = [];
  for (let epoch = 0; epoch <= EPOCHS; epoch++) {
    if (epoch) trainEpoch(net, pile);
    lines.push({ epoch, train: judge(net, pile), val: judge(net, val), test: judge(net, test) });
  }
  const best = lines.reduce((a, b) => (b.val.loss < a.val.loss ? b : a)).epoch;
  const out = { lines, best };
  kept.set(key, out);
  return out;
}

/* ---------- <overfit-lab> ---------- */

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
const percent = (v) => `${Math.round(v * 100)}%`;

const CSS = `
.part > overfit-lab { max-width: var(--wide); clear: right; }
overfit-lab { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: var(--box); }
overfit-lab p { margin: 0; }
overfit-lab .ol-set { display: flex; flex-wrap: wrap; gap: .75rem 1.5rem; margin-bottom: 1rem; }
overfit-lab label { display: block; color: var(--muted); font-size: .875rem; line-height: 1.5; }
overfit-lab select { display: block; margin-top: .2rem; min-width: 8rem; }
overfit-lab input[type=range] { display: block; width: 100%; min-height: 2.25rem; accent-color: var(--accent); }
overfit-lab svg { display: block; width: 100%; height: auto; }
overfit-lab svg text { fill: var(--muted); font: 13px var(--sans); }
overfit-lab svg .strong { fill: var(--text); }
overfit-lab .ol-train { fill: none; stroke: var(--muted); stroke-width: 2; stroke-dasharray: 6 4; }
overfit-lab .ol-val { fill: none; stroke: var(--text); stroke-width: 2.5; }
overfit-lab .ol-axis { stroke: var(--line); fill: none; }
overfit-lab .ol-stop { stroke: var(--accent); stroke-width: 2; }
overfit-lab .ol-read { margin: .5rem 0 1rem; line-height: 1.65; }
overfit-lab .ol-test { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem 1rem; padding-top: 1rem; border-top: 1px solid var(--line); }
.ol-bar { fill: var(--muted); } .ol-bar.val { fill: var(--text); } .ol-bar.test { fill: var(--accent); }`;
if (!document.getElementById('overfit-lab-css')) document.head.append(el('style', { id: 'overfit-lab-css' }, CSS));

class OverfitLab extends HTMLElement {
  connectedCallback() {
    if (this.settings) return;
    this.settings = { rows: 100, hidden: 16, flaky: 20, stop: 100 };
    this.opened = 0;
    // The flow listens to this element's own events, not to those of the fields inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const pick = (field, label, options, show = String) => {
      const box = el('select', { onchange: () => { this.settings[field] = Number(box.value); this.changed(); } },
        ...options.map((v) => el('option', { value: v }, show(v))));
      box.value = String(this.settings[field]);
      return el('label', {}, label, box);
    };
    this.slider = el('input', { type: 'range', min: 0, max: EPOCHS, step: 1, value: 100,
      oninput: () => { this.settings.stop = Number(this.slider.value); this.changed(); } });
    this.stopText = el('span');
    this.chart = el('div');
    this.read = el('p', { class: 'ol-read', role: 'status' });
    this.verdict = el('span', { role: 'status' });
    this.append(
      el('div', { class: 'ol-set' },
        pick('rows', 'Training rows', [25, 50, 100]),
        pick('hidden', 'Hidden neurons', [1, 2, 8, 16, 32]),
        pick('flaky', 'Flipped labels', [0, 20, 50], (v) => `${v}%`)),
      this.chart,
      el('label', {}, this.stopText, this.slider),
      this.read,
      el('div', { class: 'ol-test' },
        el('button', { type: 'button', class: 'btn', onclick: () => this.openTest() }, 'Open the test pile'), this.verdict));
    this.wide = this.clientWidth >= 560;
    new ResizeObserver(() => {
      const wide = this.clientWidth >= 560;
      if (wide !== this.wide) { this.wide = wide; this.draw(); }
    }).observe(this);
    this.draw();
  }

  get value() { return this.settings ? JSON.stringify(this.settings) : undefined; }

  changed() {
    this.verdict.textContent = '';
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  openTest() {
    this.opened += 1;
    const { test } = trainingRun(this.settings).lines[this.settings.stop];
    this.verdict.textContent = `Test loss ${test.loss.toFixed(2)}, right on ${percent(test.right)}. ${this.opened === 1
      ? 'Opened once. This number is honest if you stop choosing now.'
      : `Opened ${this.opened} times. If you choose by it, it is a second validation pile.`}`;
  }

  draw() {
    const { lines, best } = trainingRun(this.settings);
    const { stop } = this.settings;
    const [W, H] = this.wide ? [680, 270] : [350, 250];
    const top = Math.max(1, ...lines.flatMap((l) => [l.train.loss, l.val.loss])) * 1.05;
    const X = (epoch) => 36 + (epoch / EPOCHS) * (W - 52);
    const Y = (loss) => H - 30 - (loss / top) * (H - 62);
    const path = (pile) => lines.map((l, i) => `${i ? 'L' : 'M'}${X(l.epoch).toFixed(1)} ${Y(l[pile].loss).toFixed(1)}`).join('');
    const now = lines[stop];
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img',
      'aria-label': `Loss over ${EPOCHS} epochs. Training loss goes from ${lines[0].train.loss.toFixed(2)} to ${lines[EPOCHS].train.loss.toFixed(2)}. Validation loss is lowest, ${lines[best].val.loss.toFixed(2)}, at epoch ${best} and ends at ${lines[EPOCHS].val.loss.toFixed(2)}.` });
    s.append(
      svg('path', { class: 'ol-axis', d: `M36 26V${H - 30}H${W - 16}M36 ${Y(Math.LN2)}H${W - 16}` }),
      svg('text', { x: 4, y: Y(Math.LN2) + 4 }, '0.69'), svg('text', { x: 14, y: H - 26 }, '0'),
      svg('text', { x: W - 16, y: Y(Math.LN2) + (Y(lines[EPOCHS].val.loss) < Y(Math.LN2) ? 16 : -6), 'text-anchor': 'end' }, 'always saying 50%'),
      svg('line', { x1: 36, y1: 14, x2: 62, y2: 14, class: 'ol-train' }), svg('text', { x: 68, y: 18 }, 'training loss'),
      svg('line', { x1: 166, y1: 14, x2: 192, y2: 14, class: 'ol-val' }), svg('text', { x: 198, y: 18, class: 'strong' }, 'validation loss'),
      svg('path', { class: 'ol-train', d: path('train') }), svg('path', { class: 'ol-val', d: path('val') }),
      svg('line', { class: 'ol-stop', x1: X(stop), y1: 26, x2: X(stop), y2: H - 30 }),
      svg('text', { x: X(0), y: H - 10 }, 'epoch 0'), svg('text', { x: X(EPOCHS), y: H - 10, 'text-anchor': 'end' }, String(EPOCHS)));
    this.chart.replaceChildren(s);
    this.stopText.textContent = `Stop after epoch: ${stop}`;
    this.slider.setAttribute('aria-valuetext', `epoch ${stop}`);
    this.read.textContent = `At epoch ${stop} the network is right on ${percent(now.train.right)} of the ${this.settings.rows} training rows and ${percent(now.val.right)} of the 100 validation rows. `
      + `Losses: ${now.train.loss.toFixed(2)} and ${now.val.loss.toFixed(2)}. ${stop === best ? 'This is the lowest validation loss of the run.' : ''}`;
  }
}

/* ---------- flow: stop-in-time ---------- */

function stopInTime(input) {
  const settings = input ? JSON.parse(input) : { rows: 100, hidden: 16, flaky: 20, stop: 100 };
  const { lines, best } = trainingRun(settings);
  const shown = [...new Set([0, best, Math.round((best + EPOCHS) / 2), EPOCHS])].sort((a, b) => a - b);
  const top = Math.max(...lines.flatMap((l) => [l.train.loss, l.val.loss, l.test.loss]));
  const bars = (line, piles) => (layer, api) => {
    const left = api.narrow ? 14 : 170;
    const room = api.narrow ? 270 : 460;
    api.text('epoch', 14, 26, `Epoch ${line.epoch}`, { size: 17 });
    piles.forEach(([key, name], i) => {
      const y = api.narrow ? 64 + i * 62 : 52 + i * 52;
      const width = Math.max(2, (line[key].loss / top) * room);
      api.text(`name-${key}`, 14, api.narrow ? y - 8 : y + 20, name, { muted: true });
      api.h('rect', { 'data-id': `bar-${key}`, 'data-k': key, class: `ol-bar ${key}`, x: left, y, width, height: 28, rx: 4 });
      api.text(`loss-${key}`, left + width + 8, y + 20, line[key].loss.toFixed(2), { k: key });
    });
  };
  const two = [['train', 'training loss'], ['val', 'validation loss']];
  const data = (line, keys) => Object.fromEntries(keys.map((k) => [k, { loss: Number(line[k].loss.toFixed(3)), right: percent(line[k].right) }]));
  const steps = shown.map((epoch, i) => {
    const line = lines[epoch];
    const before = i ? lines[shown[i - 1]] : null;
    const rose = before && line.val.loss > before.val.loss;
    return {
      caption: !before ? 'The untrained network. Neither pile has taught it anything.'
        : `Epoch ${epoch}: training loss ${line.train.loss < before.train.loss ? 'fell' : 'did not fall'}, validation loss ${rose ? 'rose' : 'fell'}.`,
      why: rose ? 'What it learned since the last picture does not hold for new builds.' : '',
      render: bars(line, two), data: data(line, ['train', 'val']),
    };
  });
  const keep = lines[best];
  steps.push({
    caption: `Go back to epoch ${best}, and only now open the test pile.`,
    why: `Test loss ${keep.test.loss.toFixed(2)}, right on ${percent(keep.test.right)} of 100 builds that played no part in any choice.`,
    render: bars(keep, [...two, ['test', 'test loss']]), data: data(keep, ['train', 'val', 'test']),
    ask: { q: `You saw epochs ${shown.join(', ')}. Which one's network do you keep?`, kind: 'number', accept: best,
      reveal: `Epoch ${best}: its validation loss, ${keep.val.loss.toFixed(2)}, is the lowest of the whole run.` },
  });
  return { height: 220, steps };
}

if (!customElements.get('overfit-lab')) customElements.define('overfit-lab', OverfitLab);
window.LA.flows.register('stop-in-time', stopInTime);
