// "Dropout and weight decay" lesson: <brake-bench> and the flow "thin-and-shrink".
// The build log, the split, the network and the training are a copy of code/_lib/two_brakes.py. If that file changes,
// change this copy too. Everything drawn here is a real training run on the reader's settings.

/* ---------- the port (copied from two_brakes.py) ---------- */

const SIGNALS = 12;
const HIDDEN = 16;
const RATE = 0.2;
const EPOCHS = 100;

export function dice(seed) {
  let state = seed * 7919 + 1;
  return () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
}
function normals(seed) {
  const r = dice(seed);
  r(); r(); r();
  return () => { const a = r(); const b = r(); return Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * b); };
}
function shuffled(items, seed) {
  const out = [...items];
  const r = dice(seed + 300);
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
function makeBuilds(n = 300, seed = 12, flaky = 0.2) {
  const signal = normals(seed);
  const coin = dice(seed + 500);
  return Array.from({ length: n }, () => {
    const x = Array.from({ length: SIGNALS }, signal);
    const failed = x[0] + x[1] > 0 ? 1 : 0;
    return [x, coin() < flaky ? 1 - failed : failed];
  });
}
const LOG = shuffled(makeBuilds().sort((a, b) => a[1] - b[1]), 1);
export const TRAIN = LOG.slice(0, 100);
export const VAL = LOG.slice(100, 200);

function newNet(seed = 1) {
  const g = normals(seed + 90);
  const W = Array.from({ length: HIDDEN }, () => Array.from({ length: SIGNALS }, () => g() / Math.sqrt(SIGNALS)));
  return { W, B: Array(HIDDEN).fill(0), v: Array.from({ length: HIDDEN }, () => g() / Math.sqrt(HIDDEN)), c: 0 };
}
export const hiddenValues = (net, x) => net.W.map((w, j) => {
  let t = 0;
  for (let i = 0; i < SIGNALS; i += 1) t += w[i] * x[i];
  return Math.tanh(t + net.B[j]);
});
export const answer = (net, h) => {
  let z = 0;
  for (let j = 0; j < HIDDEN; j += 1) z += net.v[j] * h[j];
  return 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, z + net.c))));
};
export function judge(net, rows) {
  let [loss, right] = [0, 0];
  for (const [x, label] of rows) {
    const p = answer(net, hiddenValues(net, x));
    loss -= Math.log(label ? p : 1 - p);
    right += (p > 0.5) === (label === 1) ? 1 : 0;
  }
  return { loss: loss / rows.length, right: right / rows.length };
}
export const dropout = (values, p, roll) => values.map((v) => (roll() < p ? 0 : v / (1 - p)));

function trainEpoch(net, rows, decay, p, roll, batch = 20) {
  for (let start = 0; start < rows.length; start += batch) {
    const part = rows.slice(start, start + batch);
    const gW = net.W.map(() => Array(SIGNALS).fill(0));
    const gB = Array(HIDDEN).fill(0);
    const gv = Array(HIDDEN).fill(0);
    let gc = 0;
    for (const [x, label] of part) {
      const full = hiddenValues(net, x);
      const h = p ? dropout(full, p, roll) : full;
      const e = (answer(net, h) - label) / part.length;
      gc += e;
      for (let j = 0; j < HIDDEN; j += 1) {
        if (h[j] === 0) continue;
        gv[j] += e * h[j];
        const m = e * net.v[j] * (h[j] / full[j]) * (1 - full[j] * full[j]);
        gB[j] += m;
        for (let i = 0; i < SIGNALS; i += 1) gW[j][i] += m * x[i];
      }
    }
    const step = (w, slope, rent) => w - RATE * (slope + rent * w);
    net.c = step(net.c, gc, 0);
    for (let j = 0; j < HIDDEN; j += 1) {
      net.v[j] = step(net.v[j], gv[j], decay);
      net.B[j] = step(net.B[j], gB[j], 0);
      for (let i = 0; i < SIGNALS; i += 1) net.W[j][i] = step(net.W[j][i], gW[j][i], decay);
    }
  }
}

const kept = new Map();
/** One run of 100 epochs, measured with dropout off after every epoch. */
export function trainingRun(decay, p) {
  const key = `${decay}/${p}`;
  if (kept.has(key)) return kept.get(key);
  const net = newNet();
  const roll = dice(701);
  const lines = [];
  for (let epoch = 0; epoch <= EPOCHS; epoch += 1) {
    if (epoch) trainEpoch(net, TRAIN, decay, p, roll);
    lines.push({ train: judge(net, TRAIN), val: judge(net, VAL) });
  }
  const best = lines.reduce((b, l, i) => (l.val.loss < lines[b].val.loss ? i : b), 0);
  const out = { net, lines, best };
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
const num = (x, d = 2) => {
  const t = x.toFixed(d);
  return (Number(t) === 0 ? (0).toFixed(d) : t).replace('-', '−');
};
const percent = (v) => `${Math.round(v * 100)}%`;
const START = { decay: 0, p: 0 };
const TOP = 1.15;

const CSS = `
.part > brake-bench { max-width: var(--wide); clear: right; }
brake-bench { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: var(--box); }
brake-bench p { margin: 0; }
brake-bench .bb-set { display: flex; flex-wrap: wrap; gap: .75rem 1.5rem; margin-bottom: 1rem; }
brake-bench label { display: block; color: var(--muted); font-size: .875rem; line-height: 1.5; }
brake-bench select { display: block; margin-top: .2rem; min-width: 8rem; }
brake-bench svg { display: block; width: 100%; height: auto; }
brake-bench svg text { fill: var(--muted); font: 13px var(--sans); }
brake-bench svg .strong { fill: var(--text); }
brake-bench .bb-train { fill: none; stroke: var(--muted); stroke-width: 2; stroke-dasharray: 7 4; }
brake-bench .bb-val { fill: none; stroke: var(--text); stroke-width: 2.5; }
brake-bench .bb-plain { fill: none; stroke: var(--muted); stroke-width: 1.5; stroke-dasharray: 1.5 4; }
brake-bench .bb-axis { stroke: var(--line); fill: none; }
brake-bench .bb-read { margin-top: .75rem; line-height: 1.65; }`;

/* ---------- <brake-bench> ---------- */

const Base = globalThis.HTMLElement ?? class {};
class BrakeBench extends Base {
  connectedCallback() {
    if (this.settings) return;
    this.settings = { ...START };
    // The flow listens to this element's own events, not to those of the fields inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const pick = (field, label, options) => {
      const box = el('select', { onchange: () => { this.settings[field] = Number(box.value); this.changed(); } },
        ...options.map((v) => el('option', { value: v }, v ? String(v) : 'off')));
      box.value = String(this.settings[field]);
      return el('label', {}, label, box);
    };
    this.chart = el('div');
    this.read = el('p', { class: 'bb-read', role: 'status' });
    this.append(
      el('div', { class: 'bb-set' }, pick('decay', 'Weight decay', [0, 0.003, 0.01, 0.03, 0.1, 0.3]), pick('p', 'Dropout', [0, 0.2, 0.5, 0.8])),
      this.chart, this.read);
    this.wide = this.clientWidth >= 560;
    new ResizeObserver(() => {
      const wide = this.clientWidth >= 560;
      if (wide !== this.wide) { this.wide = wide; this.draw(); }
    }).observe(this);
    this.draw();
  }

  get value() { return this.settings ? JSON.stringify(this.settings) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { decay, p } = this.settings;
    const { lines, best } = trainingRun(decay, p);
    const plain = trainingRun(0, 0).lines;
    const last = lines[EPOCHS];
    const [W, H] = this.wide ? [680, 280] : [350, 280];
    const head = this.wide ? 34 : 62;
    const X = (epoch) => 40 + (epoch / EPOCHS) * (W - 56);
    const Y = (loss) => H - 30 - (loss / TOP) * (H - 30 - head);
    const path = (list, pile) => list.map((l, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(l[pile].loss).toFixed(1)}`).join('');
    const key = (x, y, cls, label, strong) => [svg('line', { x1: x, y1: y, x2: x + 26, y2: y, class: cls }), svg('text', { x: x + 32, y: y + 4, ...(strong ? { class: 'strong' } : {}) }, label)];
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img',
      'aria-label': `Loss over ${EPOCHS} epochs. Training loss ends at ${last.train.loss.toFixed(2)}. Validation loss is lowest, ${lines[best].val.loss.toFixed(2)}, at epoch ${best} and ends at ${last.val.loss.toFixed(2)}. Without brakes the validation loss ends at ${plain[EPOCHS].val.loss.toFixed(2)}.` });
    s.append(
      svg('path', { class: 'bb-axis', d: `M40 ${head}V${H - 30}H${W - 16}M40 ${Y(0.5)}H${W - 16}M40 ${Y(1)}H${W - 16}` }),
      svg('text', { x: 12, y: Y(1) + 4 }, '1.0'), svg('text', { x: 12, y: Y(0.5) + 4 }, '0.5'), svg('text', { x: 12, y: H - 26 }, '0'),
      ...key(40, 14, 'bb-val', 'validation loss', true), ...key(this.wide ? 190 : 190, 14, 'bb-train', 'training loss'),
      ...key(this.wide ? 330 : 40, this.wide ? 14 : 38, 'bb-plain', 'validation loss, no brakes'),
      svg('path', { class: 'bb-plain', d: path(plain, 'val') }), svg('path', { class: 'bb-train', d: path(lines, 'train') }), svg('path', { class: 'bb-val', d: path(lines, 'val') }),
      svg('text', { x: X(0), y: H - 10 }, 'epoch 0'), svg('text', { x: X(EPOCHS), y: H - 10, 'text-anchor': 'end' }, String(EPOCHS)));
    this.chart.replaceChildren(s);
    this.read.textContent = `After 100 epochs: training loss ${last.train.loss.toFixed(2)}, validation loss ${last.val.loss.toFixed(2)}, gap ${num(last.val.loss - last.train.loss)}. `
      + `Right on ${percent(last.train.right)} of the training builds and ${percent(last.val.right)} of the validation builds. The validation loss was lowest at epoch ${best}.`;
  }
}

/* ---------- flow: thin-and-shrink ---------- */

export function thinAndShrink(input) {
  const chosen = input ? JSON.parse(input) : START;
  const { net } = trainingRun(chosen.decay, chosen.p);
  const p = chosen.p || 0.5;
  const decay = chosen.decay || 0.03;
  const [x, label] = TRAIN[0];
  const full = hiddenValues(net, x);
  const roll = dice(5);
  const [first, second] = [dropout(full, p, roll), dropout(full, p, roll)];
  const factor = 1 / (1 - p);
  const [all, a1, a2] = [full, first, second].map((h) => answer(net, h));
  const out = first.filter((v) => v === 0).length;
  const w = net.W[0][0];
  const keeps = 1 - RATE * decay;
  const after = [w, w * keeps, w * keeps ** 500];

  const grid = (values, note, result) => (layer, api) => {
    const [cols, cw, left] = api.narrow ? [4, 78, 12] : [8, 78, 24];
    const step = api.narrow ? 86 : 84;
    values.forEach((v, j) => {
      const off = v === 0;
      api.box(`h${j}`, left + (j % cols) * step, 34 + Math.floor(j / cols) * 50, cw, 40, off ? '0' : num(v), { dim: off, k: 'hidden' });
    });
    const base = 34 + (16 / cols) * 50 + 22;
    api.text('note', left, 20, note, { muted: true });
    if (result) api.text('result', left, base, result, { on: true, size: 16, k: 'answer' });
  };
  const rent = (upTo) => (layer, api) => {
    const names = ['before', 'after 1 step', 'after 500 steps'];
    after.slice(0, upTo).forEach((v, i) => {
      const [bx, by] = api.narrow ? [90, 20 + i * 86] : [30 + i * 235, 60];
      api.box(`w${i}`, bx, by, 170, 54, num(v, 4), { sub: names[i], on: i === upTo - 1, k: 'weight' });
      if (i && api.narrow) api.arrow(`g${i}`, 175, by - 30, 175, by - 3, {});
      else if (i) api.arrow(`g${i}`, bx - 62, by + 27, bx - 4, by + 27, {});
    });
  };
  const show = (list) => list.map((v) => Number(v.toFixed(3)));
  const says = (v) => `The network says: ${percent(v)} sure that it failed`;
  return {
    height: 240,
    steps: [
      { caption: 'One training build. These are the values of the 16 hidden neurons.', why: `The build's label: ${label ? 'failed' : 'passed'}. The network is the one from the box above.`,
        render: grid(full, '16 hidden values', says(all)), data: { hidden: show(full), answer: Number(all.toFixed(3)) } },
      { caption: `Roll the dice for each neuron. ${out} of 16 are switched off.`, why: `${chosen.p ? '' : 'Dropout is off in the box, so the player uses 0.5. '}Each has a chance of ${p}.`,
        render: grid(full.map((v, j) => (first[j] === 0 ? 0 : v)), 'some are out', ''), data: { hidden: show(full.map((v, j) => (first[j] === 0 ? 0 : v))) } },
      { caption: `Multiply the survivors by ${num(factor)}.`, why: 'On average the next layer now gets the same sum as before.',
        render: grid(first, `survivors × ${num(factor)}`, says(a1)), data: { hidden: show(first), answer: Number(a1.toFixed(3)) },
        ask: { q: `Dropout is ${p}. By what number are the survivors multiplied?`, kind: 'number', accept: Number(factor.toFixed(2)), tolerance: 0.01, reveal: `1 / (1 − ${p}) = ${num(factor)}.` } },
      { caption: 'Next time this build comes up, the dice fall differently.', why: 'Same build, same weights, another thinned network, another answer.',
        render: grid(second, 'a new roll', says(a2)), data: { hidden: show(second), answer: Number(a2.toFixed(3)) } },
      { caption: 'Training is over: everybody works, and nothing is scaled.', why: 'With the dice off, the same build always gets the same answer.',
        render: grid(full, 'dropout off', says(all)), data: { hidden: show(full), answer: Number(all.toFixed(3)) } },
      { caption: 'Now the other brake. This is one weight of the first neuron.', why: `${chosen.decay ? '' : 'Weight decay is off in the box, so the player uses 0.03. '}Suppose its slope is 0: the data does not need it.`,
        render: rent(1), data: { weight: Number(w.toFixed(4)) } },
      { caption: `One step multiplies it by 1 − ${RATE} × ${decay} = ${keeps.toFixed(4)}.`, why: 'A larger weight loses more. A weight of 0 loses nothing.',
        render: rent(2), data: { weight: Number(after[1].toFixed(4)) } },
      { caption: `After 500 such steps, ${keeps ** 500 < 0.001 ? 'less than 0.1%' : `${num(100 * keeps ** 500, 1)}%`} of it is left.`, why: 'A weight that the data needs is pushed back by its slope at every step, and stays.',
        render: rent(3), data: { weight: Number(after[2].toFixed(4)) } },
    ],
  };
}

if (globalThis.document) {
  if (!document.getElementById('brake-bench-css')) document.head.append(el('style', { id: 'brake-bench-css' }, CSS));
  if (!customElements.get('brake-bench')) customElements.define('brake-bench', BrakeBench);
  window.LA.flows.register('thin-and-shrink', thinAndShrink);
}
