// "Training microgpt": the <gpt-trainer> and the flow "one-training-step".
// The whole training runs here, in the page, with the arithmetic of gpt-logic.js. Nothing is replayed.
import { addStyle, h, num, svg } from './attention-logic.js';
import { dice, encode, forward, HELD, namesLoss, newGpt, oneStep, softmax, SYMBOLS, tables, TRAIN, training, writeName } from './gpt-logic.js';

const STEPS = 2000;
const BEST = 1.58;                 // the loss of the program that made the names, on the held-out names
let model = newGpt();              // what the board has trained so far. The flow reads it
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;

class GptTrainer extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = { names: 800, rate: 0.01 };
    this.classList.add('al-board');
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const pick = (key, value, label) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.setup[key] = value; this.reset(); } }, label);
      this.syncs.push(() => b.setAttribute('aria-pressed', String(this.setup[key] === value)));
      return b;
    };
    this.go = h('button', { type: 'button', class: 'btn primary', onclick: () => (this.running ? this.stop() : this.start()) }, 'Train');
    this.paper = svg('svg', { role: 'img', class: 'al-paper', viewBox: '0 0 360 224' });
    this.facts = h('ul', { class: 'al-facts', role: 'status' });
    this.append(
      h('p', { class: 'al-label' }, 'Names to learn from'),
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'Names to learn from' }, pick('names', 800, '800'), pick('names', 40, '40')),
      h('p', { class: 'al-label' }, 'Learning rate'),
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'Learning rate' }, pick('rate', 0.001, '0.001'), pick('rate', 0.01, '0.01'), pick('rate', 0.1, '0.1')),
      h('div', { class: 'al-buttons' }, this.go),
      this.paper,
      h('p', { class: 'al-label gt-legend' }, h('span', { class: 'gt-a' }, '— names it learns from'), h('span', { class: 'gt-b' }, '— names it never sees'), h('span', {}, '┄ best possible, 1.58')),
      this.facts,
    );
    this.reset();
  }

  disconnectedCallback() { this.running = false; }

  get value() { return this.setup ? `${this.setup.names} ${this.setup.rate} ${this.done}` : undefined; }

  tell() { this.dispatchEvent(new Event('input', { bubbles: true })); }

  reset() {
    this.running = false;
    model = newGpt();
    this.steps = training(model, TRAIN.slice(0, this.setup.names), { rate: this.setup.rate, passes: (STEPS * 4) / this.setup.names });
    this.done = 0;
    this.recent = [];
    this.seen = [];
    this.held = [[0, namesLoss(model, HELD)]];
    this.draw();
    this.tell();
  }

  start() {
    if (this.done >= STEPS) this.reset();
    this.running = true;
    this.draw();
    const turn = () => {
      if (!this.running) return;
      const until = performance.now() + 24;
      while (performance.now() < until && this.done < STEPS) {
        this.recent.push(this.steps.next().value);
        this.done += 1;
        if (this.done % 50 === 0) { this.seen.push([this.done - 25, mean(this.recent)]); this.recent = []; }
        if (this.done % 100 === 0) this.held.push([this.done, namesLoss(model, HELD)]);
      }
      if (this.done >= STEPS) this.stop();
      else { this.draw(); setTimeout(turn, 0); }
    };
    turn();
  }

  stop() {
    this.running = false;
    this.draw();
    this.tell();
  }

  draw() {
    this.syncs.forEach((f) => f());
    this.go.textContent = this.running ? 'Stop' : this.done >= STEPS ? 'Train again' : this.done ? 'Go on' : 'Train';
    const x = (s) => 34 + (s / STEPS) * 316;
    const y = (l) => 192 - (Math.min(l, 5) / 5) * 180;
    const path = (points) => points.map(([s, l]) => `${x(s).toFixed(1)},${y(l).toFixed(1)}`).join(' ');
    const [now, heldNow] = [this.seen.at(-1)?.[1], this.held.at(-1)[1]];
    this.paper.setAttribute('aria-label', `Loss after ${this.done} steps: ${now == null ? 'not measured yet' : num(now)} on the names it learns from, ${num(heldNow)} on names it never sees.`);
    this.paper.replaceChildren(
      svg('path', { d: 'M 34 12 V 192 H 350', class: 'gt-axis' }),
      ...[0, 1, 2, 3, 4, 5].map((v) => svg('text', { x: 26, y: y(v) + 5, 'text-anchor': 'end', class: 'gt-tick' }, String(v))),
      svg('text', { x: 42, y: 20, class: 'gt-tick' }, 'loss'),
      svg('text', { x: 34, y: 212, class: 'gt-tick' }, 'step 0'),
      svg('text', { x: 350, y: 212, 'text-anchor': 'end', class: 'gt-tick' }, '2,000'),
      svg('path', { d: `M 34 ${y(BEST)} H 350`, class: 'gt-best' }),
      svg('polyline', { points: path(this.seen), class: 'gt-seen' }),
      svg('polyline', { points: path(this.held), class: 'gt-held' }),
      svg('circle', { cx: x(this.held.at(-1)[0]), cy: y(heldNow), r: 4, class: 'gt-dot' }),
    );
    const roll = dice(7);
    this.facts.replaceChildren(
      h('li', {}, `Step ${this.done.toLocaleString('en-US')} of 2,000`),
      h('li', {}, `Names it learns from: ${now == null ? '–' : now.toFixed(2)}. Names it never sees: ${heldNow.toFixed(2)}`),
      ...(this.running ? [] : [h('li', {}, `It writes: ${Array.from({ length: 6 }, () => writeName(model, roll) || '(nothing)').join(', ')}`)]),
    );
  }
}

/* ---------- flow: one-training-step ---------- */

const NAME = 'vime';
function oneTrainingStep(input) {
  const done = Number(String(input ?? '0').split(' ').at(-1)) || 0;
  const before = structuredClone(model);            // the picture must not change while the board trains on
  const read = [...`.${NAME}`];
  const say = [...`${NAME}.`];
  const shares = forward(before, encode(`.${NAME}`)).scores.map(softmax);
  const right = shares.map((p, t) => p[SYMBOLS.indexOf(say[t])]);
  const losses = right.map((p) => -Math.log(p));
  const { loss, slopes, after } = oneStep(before, [NAME]);
  const nowRight = forward(after, encode(`.${NAME}`)).scores.map((row, t) => softmax(row)[SYMBOLS.indexOf(say[t])]);
  const later = mean(nowRight.map((p) => -Math.log(p)));
  const largest = (T) => Math.max(...T.flat().map(Math.abs));
  const [E, P, ...rest] = tables(slopes);
  const parts = [['U', rest.at(-1)], ['block 2', rest.slice(6, 12).flat()], ['block 1', rest.slice(0, 6).flat()], ['E and P', [...E, ...P]]];
  const pc = (p) => `${num(100 * p, 1)}%`;
  const rows = [['reads', read, 1], ['should say', say, 1], ['its share', right.map(pc), 2], ['loss', losses.map((l) => l.toFixed(2)), 3]];
  const draw = (stage) => (layer, api) => {
    const [x0, w0, w] = api.narrow ? [2, 68, 56] : [60, 110, 98];
    rows.forEach(([label, cells, from], r) => {
      if (stage < from) return;
      const y = 8 + r * 44;
      api.text(`label-${r}`, x0, y + 23, label, { muted: true, size: 13 });
      cells.forEach((c, t) => api.box(`c-${r}-${t}`, x0 + w0 + t * (w + 1), y, w - 4, 36, c, { mono: true, size: r < 2 ? 16 : 12, on: stage === from && r > 0, k: null }));
    });
    const width = w0 + 5 * (w + 1) - 5;
    if (stage >= 4) api.box('mean', x0, 190, width, 38, `mean loss ${loss.toFixed(3)}`, { mono: true, size: 14, on: stage === 4, k: null });
    if (stage >= 5) {
      const pw = (width - 18) / 4;
      parts.forEach(([name, T], i) => api.box(`part-${i}`, x0 + i * (pw + 6), 240, pw, 54, `${name}\n${num(largest(T), 3)}`, { size: 13, on: stage === 5, k: null }));
    }
    if (stage >= 6) api.box('after', x0, 306, width, 38, `after one step: ${later.toFixed(3)}`, { mono: true, size: 14, on: true, k: null });
  };
  return {
    height: 352,
    steps: [
      { caption: `One name, “${NAME}”, is five exercises.`, why: `The answer is the same text, one letter later. The model has done ${done.toLocaleString('en-US')} steps on the board above.`, render: draw(1), data: { reads: read.join(' '), says: say.join(' ') } },
      { caption: 'Forward: the share it gives to each right letter.', why: 'All five in one pass. The mask keeps each from seeing its answer.', render: draw(2), data: { shares: right.map(pc) } },
      { caption: 'The loss of a place is −log of that share.', why: 'A small share costs much, a large one little.', render: draw(3), data: { losses: losses.map((l) => l.toFixed(2)) } },
      { caption: `The mean of the five: ${loss.toFixed(3)}.`, why: 'This one number is all that training looks at.', render: draw(4), data: { mean: loss.toFixed(3) },
        ask: { q: `The mean of ${losses.map((l) => l.toFixed(2)).join(', ')}?`, kind: 'number', accept: Math.round(loss * 100) / 100, tolerance: 0.03, reveal: `It is ${loss.toFixed(3)}.` } },
      { caption: 'Backward: every number gets its slope.', why: 'From the exit to the entrance. Shown is the largest slope of each part.', render: draw(5), data: Object.fromEntries(parts.map(([name, T]) => [name, num(largest(T), 4)])) },
      { caption: 'Step: all 4,080 numbers move a little against their slopes.', why: `The same name again: ${loss.toFixed(3)} before, ${later.toFixed(3)} after. A real step uses four names, so that one name does not decide alone.`, render: draw(6), data: { before: loss.toFixed(3), after: later.toFixed(3) } },
    ],
  };
}

addStyle();
if (!document.getElementById('gpt-trainer-css')) {
  document.head.append(h('style', { id: 'gpt-trainer-css' }, `
.part > gpt-trainer { max-width: var(--wide); clear: right; }
gpt-trainer .gt-axis { stroke: var(--line); stroke-width: 1.5; fill: none; }
gpt-trainer .gt-tick { fill: var(--muted); font: 13px var(--sans); }
gpt-trainer .gt-seen { fill: none; stroke: var(--text); stroke-width: 2; }
gpt-trainer .gt-held { fill: none; stroke: var(--accent); stroke-width: 2.5; }
gpt-trainer .gt-best { fill: none; stroke: var(--muted); stroke-width: 1.5; stroke-dasharray: 5 5; }
gpt-trainer .gt-dot { fill: var(--accent); }
gpt-trainer .gt-legend { display: flex; flex-wrap: wrap; gap: .25rem 1.25rem; }
gpt-trainer .gt-a { color: var(--text); } gpt-trainer .gt-b { color: var(--accent); }`));
}
if (!customElements.get('gpt-trainer')) customElements.define('gpt-trainer', GptTrainer);
window.LA.flows.register('one-training-step', oneTrainingStep);
