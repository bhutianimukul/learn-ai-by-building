// "Loss" lesson: the <loss-bench> and the flow "who-owns-the-loss".
// The logic is a port of code/1-neural-networks/loss-functions.py and code/_lib/loss_desk.py. If they change, change this too.
// No model runs here. Everything is computed from the slowest reply, the guess and the score the reader sets.

/* ---------- logic ---------- */

const REST = [9, 10, 10, 11];
const START = { last: 60, guess: 10, score: 2 };
const TOP = 120; // the sliders end here

const sum = (list) => list.reduce((a, b) => a + b, 0);
const mean = (list) => sum(list) / list.length;
const median = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];

/** What five replies cost under both losses, and which answer each loss wants. */
function price({ last, guess }) {
  const replies = [...REST, last];
  const misses = replies.map((r) => Math.abs(guess - r));
  const squares = misses.map((m) => m * m);
  const share = (list) => list.map((x) => x / sum(list)); // never 0: the replies differ
  return {
    replies, misses, squares, absoluteShare: share(misses), squaredShare: share(squares),
    mae: mean(misses), mse: mean(squares), wantsAbsolute: median(replies), wantsSquared: mean(replies),
  };
}

/** Both prices of one probability, and how hard each pushes the score. */
function choice(score) {
  const p = 1 / (1 + Math.exp(-score));
  const q = 1 / (1 + Math.exp(score)); // 1 - p, without losing digits
  return { p, squared: q * q, entropy: Math.log1p(Math.exp(-score)), squaredPush: 2 * p * q * q, entropyPush: q };
}

/* ---------- page ---------- */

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
const round = (x, digits = 1) => String(Number(x.toFixed(digits)));
const percent = (x) => (x > 0.999 && x < 1 ? 'over 99.9%' : `${round(x * 100)}%`);

const CSS = `
.part > loss-bench { max-width: var(--wide); clear: right; }
loss-bench { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
loss-bench section { padding: var(--box); }
loss-bench section + section { border-top: 1px solid var(--line); }
.part loss-bench h4 { margin: 0 0 .75rem; }
loss-bench p { margin: 0; }
loss-bench label { display: block; font-size: .9375rem; line-height: 1.5; }
loss-bench input[type=range] { display: block; width: 100%; min-height: 2rem; margin: .15rem 0 .75rem; }
loss-bench .lb-row { display: grid; grid-template-columns: 4.5rem minmax(0, 1fr) minmax(0, 1fr); gap: .25rem 1rem; align-items: center; margin-top: .5rem; font-size: .875rem; line-height: 1.4; }
loss-bench .lb-row.lb-head { color: var(--muted); }
loss-bench .lb-row.lb-wide { grid-template-columns: 7rem minmax(0, 1fr) minmax(0, 1fr); }
loss-bench .lb-track { height: .6rem; margin-top: .2rem; border-radius: 4px; background: var(--bg); overflow: hidden; }
loss-bench .lb-fill { height: 100%; background: var(--muted); }
loss-bench .is-last .lb-fill { background: var(--accent); }
loss-bench .lb-out { margin-top: 1rem; line-height: 1.6; }
.lb-axis { stroke: var(--line); stroke-width: 1.5; }
.lb-dot { fill: var(--text); } .lb-dot.on { fill: var(--accent); }
.lb-bar { fill: var(--muted); } .lb-bar.on { fill: var(--accent); }`;
if (!document.getElementById('loss-bench-css')) document.head.append(h('style', { id: 'loss-bench-css' }, CSS));

class LossBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    const uid = `lb-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = { ...START };
    this.sliders = {};
    this.names = {};
    const slider = (key, min, max, step) => {
      const input = h('input', { type: 'range', id: `${uid}-${key}`, min, max, step, oninput: () => { this.state[key] = Number(input.value); this.changed(); } });
      this.sliders[key] = input;
      this.names[key] = h('label', { for: input.id });
      return [this.names[key], input];
    };
    this.rows = h('div');
    this.verdict = h('p', { class: 'lb-out', role: 'status' });
    this.prices = h('div');
    this.pushed = h('p', { class: 'lb-out', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Five replies and one guess' },
        h('h4', {}, 'One guess for five replies'),
        ...slider('last', 0, TOP, 1), ...slider('guess', 0, TOP, 1), this.rows, this.verdict),
      h('section', { 'aria-label': 'One probability, two prices' },
        h('h4', {}, 'One probability, two prices'),
        ...slider('score', -8, 8, 0.5), this.prices, this.pushed,
        h('button', { type: 'button', class: 'btn ghost', style: 'margin-top:.9rem', onclick: () => { this.state = { ...START }; this.changed(); } }, 'Reset both benches')));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { last, guess, score } = this.state;
    for (const [key, input] of Object.entries(this.sliders)) input.value = this.state[key];
    this.names.last.textContent = `The slowest reply: ${last} s (the others: 9, 10, 10 and 11 s)`;
    this.names.guess.textContent = `Your guess for every reply: ${guess} s`;
    const bar = (text, width) => h('div', {}, text, h('div', { class: 'lb-track', 'aria-hidden': 'true' }, h('div', { class: 'lb-fill', style: `width:${Math.min(width, 1) * 100}%` })));
    const row = (cls, ...cells) => h('div', { class: `lb-row ${cls}` }, ...cells);

    const a = price(this.state);
    this.rows.replaceChildren(
      row('lb-head', h('span', {}, 'Reply'), h('span', {}, 'Share, absolute'), h('span', {}, 'Share, squared')),
      ...a.replies.map((r, i) => row(i === 4 ? 'is-last' : '', h('span', {}, `${r} s`), bar(percent(a.absoluteShare[i]), a.absoluteShare[i]), bar(percent(a.squaredShare[i]), a.squaredShare[i]))));
    this.verdict.textContent = `Absolute loss ${round(a.mae)}: it wants ${round(a.wantsAbsolute)} s, the median. Squared loss ${round(a.mse)}: it wants ${round(a.wantsSquared)} s, the mean.`;

    const c = choice(score);
    this.names.score.textContent = `Score of the right answer: ${score}. Its probability p: ${round(c.p, 4)}`;
    this.prices.replaceChildren(
      row('lb-head lb-wide', h('span', {}, 'Loss'), h('span', {}, 'Price'), h('span', {}, 'Push on the score')),
      row('lb-wide', h('span', {}, 'Squared'), bar(round(c.squared, 4), c.squared / 8), bar(round(c.squaredPush, 4), c.squaredPush)),
      row('lb-wide', h('span', {}, 'Cross-entropy'), bar(round(c.entropy, 4), c.entropy / 8), bar(round(c.entropyPush, 4), c.entropyPush)));
    const times = c.entropyPush / c.squaredPush;
    this.pushed.textContent = `Cross-entropy pushes ${round(times, times < 10 ? 1 : 0)} times as hard here.`;
  }
}

/* ---------- flow: who-owns-the-loss ---------- */

function whoOwnsTheLoss(input) {
  const state = input ? JSON.parse(input) : START;
  const a = price(state);
  const { guess, last } = state;
  const owner = percent(a.squaredShare[4]);

  const scale = (api) => {
    const [x0, width] = api.narrow ? [24, 312] : [60, 600];
    return (v) => x0 + (v / TOP) * width;
  };
  /** The replies on a line from 0 to 120 seconds. Equal ones are stacked. */
  const line = (api, marks) => {
    const x = scale(api);
    api.h('line', { 'data-id': 'axis', class: 'lb-axis', x1: x(0), x2: x(TOP), y1: 110, y2: 110 });
    api.text('zero', x(0), 134, '0 s', { muted: true });
    api.text('end', x(TOP), 134, '120 s', { muted: true, anchor: 'end' });
    a.replies.forEach((r, i) => {
      const below = a.replies.slice(0, i).filter((other) => other === r).length;
      api.h('circle', { 'data-id': `reply-${i}`, 'data-k': 'replies', class: `lb-dot${i === 4 ? ' on' : ''}`, cx: x(r), cy: 100 - below * 13, r: 5 });
    });
    marks.forEach(([id, value, label, row, on]) => {
      const right = value > TOP * 0.55;
      const y = 160 + row * 28;
      api.arrow(id, x(value), y - 4, x(value), 115, { on });
      api.text(`${id}-name`, x(value) + (right ? -9 : 9), y, label, { on, anchor: right ? 'end' : 'start' });
    });
  };
  /** One bar for each reply. The longest fills the width. */
  const bars = (api, values, unit, k) => {
    const [x0, width] = api.narrow ? [64, 200] : [110, 460];
    const most = Math.max(...values, 1e-9);
    values.forEach((v, i) => {
      const y = 14 + i * 36;
      api.text(`name-${i}`, x0 - 10, y + 17, `${a.replies[i]} s`, { anchor: 'end', muted: i !== 4 });
      api.h('rect', { 'data-id': `bar-${i}`, 'data-k': k, class: `lb-bar${i === 4 ? ' on' : ''}`, x: x0, y, width: Math.max((v / most) * width, 1.5), height: 24, rx: 3 });
      api.text(`value-${i}`, x0 + (v / most) * width + 8, y + 17, `${round(v)}${unit}`, { k });
    });
  };

  const yours = ['guess', guess, `your guess: ${guess}`, 0, true];
  return {
    height: 220,
    steps: [
      { caption: `Five replies, and one guess for all of them: ${guess} s.`, render: (layer, api) => line(api, [yours]), data: { replies: a.replies, guess } },
      { caption: 'Each reply is missed by some seconds. The absolute loss charges just that.', why: `Average: ${round(a.mae)}.`,
        render: (layer, api) => bars(api, a.misses, ' s', 'misses'), data: { misses: a.misses } },
      { caption: 'The squared loss charges the miss times itself.', why: `Average: ${round(a.mse)}. The ${last} s reply owns ${owner} of it.`,
        render: (layer, api) => bars(api, a.squares, '', 'squares'), data: { squares: a.squares },
        ask: { q: `The ${last} s reply is missed by ${a.misses[4]}. What does it cost when the miss is squared?`, kind: 'number', accept: a.squares[4], reveal: `${a.misses[4]} × ${a.misses[4]} = ${a.squares[4]}.` } },
      { caption: `Training on squares moves the answer to ${round(a.wantsSquared)} s, the mean.`, why: 'There the pulls from both sides cancel.',
        render: (layer, api) => line(api, [yours, ['mean', a.wantsSquared, `squared wants ${round(a.wantsSquared)}`, 1, false]]), data: { mean: a.wantsSquared },
        ask: { q: 'You train on the squared loss. At how many seconds does the answer end?', kind: 'number', accept: a.wantsSquared, tolerance: 0.5, reveal: `At the mean: ${sum(a.replies)} ÷ 5 = ${round(a.wantsSquared)}.` } },
      { caption: `Training on plain misses moves it to ${a.wantsAbsolute} s, the median.`, why: 'Same five replies. Another loss, another answer.',
        render: (layer, api) => line(api, [yours, ['mean', a.wantsSquared, `squared wants ${round(a.wantsSquared)}`, 1, false], ['median', a.wantsAbsolute, `absolute wants ${a.wantsAbsolute}`, 2, false]]), data: { mean: a.wantsSquared, median: a.wantsAbsolute } },
    ],
  };
}

if (!customElements.get('loss-bench')) customElements.define('loss-bench', LossBench);
window.LA.flows.register('who-owns-the-loss', whoOwnsTheLoss);
