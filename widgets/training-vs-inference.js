// "Training against inference" lesson: the <two-lives> box, the <step-size> slider and the flow "training-step".
// The count model is the same as code/_lib/countlm.py: previous word -> next word -> count.

/* ---------- the count model ---------- */

const EDGES = /^[.,;:!?"'()[\]]+|[.,;:!?"'()[\]]+$/g;
export const splitWords = (text) => text.toLowerCase().split(/\s+/).map((w) => w.replace(EDGES, '')).filter(Boolean);

/** Training: read the text once and count which word follows each word. `onAdd` hears every addition. */
export function train(text, onAdd) {
  const words = splitWords(text);
  const table = new Map();
  for (let i = 1; i < words.length; i++) {
    let row = table.get(words[i - 1]);
    if (!row) table.set(words[i - 1], (row = new Map()));
    row.set(words[i], (row.get(words[i]) || 0) + 1);
    onAdd?.(words[i - 1], words[i]);
  }
  return { table, read: words.length };
}

/** Inference: one row turned into probabilities, largest first. */
export function nextProbs(table, word) {
  const row = [...(table.get(word) || [])];
  const total = row.reduce((sum, [, n]) => sum + n, 0);
  return row.sort((a, b) => b[1] - a[1]).map(([w, n]) => [w, n / total]);
}

/** The loop: pick a next word by its probability, add it, repeat. Stops at a word without a row. */
export function generate(table, words, max) {
  const added = [];
  let last = words.at(-1);
  while (added.length < max && table.has(last)) {
    const probs = nextProbs(table, last);
    let r = Math.random();
    last = (probs.find(([, p]) => (r -= p) < 0) || probs.at(-1))[0];
    added.push(last);
  }
  return added;
}

const copyOf = (table) => new Map([...table].map(([w, row]) => [w, new Map(row)]));
/** How many numbers differ between two tables. Numbers that disappeared count too. */
export function countChanges(before, after) {
  let changed = 0;
  for (const [w, row] of after) for (const [next, n] of row) if ((before.get(w)?.get(next) || 0) !== n) changed++;
  for (const [w, row] of before) for (const next of row.keys()) if (!after.get(w)?.has(next)) changed++;
  return changed;
}

/** One run is too short for the browser's clock, so repeat it for 20 ms and take the mean. */
function timed(fn) {
  const start = performance.now();
  let runs = 0;
  let spent = 0;
  do { fn(); runs++; spent = performance.now() - start; } while (spent < 20);
  return { ms: spent / runs, runs };
}
function duration({ ms, runs }) {
  const time = ms < 1 ? `${(ms * 1000).toFixed(ms < 0.01 ? 1 : 0)} µs` : `${ms.toFixed(1)} ms`;
  return runs > 1 ? `${time} (average of ${runs.toLocaleString('en')} runs)` : time;
}

/* ---------- <two-lives> ---------- */

const DEFAULT_TEXT = 'the cat sat on the mat. the cat ate the fish. the dog sat on the rug. the dog ate the bone.';
const NEW_WORDS = 8;
const FILL_MS = 1500;
const MAX_ANIMATED = 200; // words
const MAX_BARS = 6;
const STRANGERS = ['fox', 'box', 'owl', 'yak', 'zebra', 'quokka'];

const CSS = `
.part > two-lives { max-width: var(--wide); }
two-lives { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); clear: right; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
two-lives > section { min-width: 0; padding: var(--box); }
two-lives > section + section { border-left: 1px solid var(--line); }
two-lives .tl-head { margin: 0 0 .25rem; font-size: 1.0625rem; }
two-lives p { margin: 0; }
two-lives label { display: block; margin-bottom: .4rem; color: var(--muted); font-size: .875rem; }
two-lives .tl-sub { margin-bottom: 1rem; color: var(--muted); font-size: .9375rem; }
two-lives textarea { min-height: 6.5rem; }
two-lives .tl-status { margin-top: 1rem; color: var(--muted); font-size: .9375rem; line-height: 1.6; font-variant-numeric: tabular-nums; }
two-lives .tl-status b { color: var(--text); font-weight: 600; }
two-lives .tl-stale { margin-top: .75rem; font-size: .9375rem; line-height: 1.5; }
two-lives .tl-table { max-height: 27rem; margin-top: 1rem; overflow: auto; font-family: var(--mono); font-size: .9375rem; line-height: 1.5; }
two-lives .tl-table .tl-none { color: var(--muted); font-family: var(--sans); }
two-lives .tl-row { display: grid; grid-template-columns: minmax(3.25rem, max-content) 1.25rem minmax(0, 1fr); padding: .3rem 0; border-top: 1px solid var(--line); }
two-lives .tl-row > span:nth-child(2) { color: var(--muted); }
two-lives .tl-cells { display: flex; flex-wrap: wrap; gap: .2rem .35rem; }
two-lives .tl-cell { padding: 0 .35rem; border-radius: 4px; overflow-wrap: anywhere; }
two-lives .tl-cell b { font-weight: 600; }
two-lives .tl-cell.is-changed { box-shadow: inset 0 0 0 1px var(--muted); }
two-lives .is-waiting { visibility: hidden; }
two-lives .tl-key { margin-top: .5rem; color: var(--muted); font-size: .875rem; }
two-lives .tl-go { display: flex; gap: .75rem; }
two-lives .tl-go input { flex: 1; min-width: 0; min-height: 2.75rem; }
two-lives .btn { min-height: 2.75rem; }
two-lives .tl-switch { display: flex; align-items: center; gap: .6rem; min-height: 2.75rem; margin: .5rem 0 0; color: var(--text); font-size: .9375rem; cursor: pointer; }
two-lives .tl-switch input { flex: none; appearance: none; position: relative; width: 2.5rem; height: 1.4rem; margin: 0; border: 1px solid var(--control); border-radius: 1rem; background: var(--bg); cursor: pointer; }
two-lives .tl-switch input::before { content: ''; position: absolute; top: 50%; left: .2rem; width: .9rem; height: .9rem; border-radius: 50%; background: var(--muted); transform: translateY(-50%); }
two-lives .tl-switch input:checked { border-color: var(--text); }
two-lives .tl-switch input:checked::before { left: calc(100% - 1.1rem); background: var(--text); }
two-lives .is-off :is(input, .tl-switch) { color: var(--muted); border-color: var(--line); cursor: not-allowed; }
two-lives .tl-hint { color: var(--muted); font-size: .9375rem; line-height: 1.5; }
two-lives .tl-out { min-height: 4.5rem; margin-top: 1rem; padding: .75rem .9rem; border-radius: 8px; background: var(--bg); font-size: 1.0625rem; line-height: 1.5; overflow-wrap: anywhere; }
two-lives .tl-out :is(.tl-old, .tl-note) { color: var(--muted); }
two-lives .tl-out .tl-note { font-size: .9375rem; }
two-lives .tl-bars { margin-top: 1.25rem; }
two-lives .tl-bars > p { margin-bottom: .4rem; color: var(--muted); font-size: .875rem; }
two-lives .tl-bar { display: grid; grid-template-columns: 5.5rem minmax(0, 1fr) 3.5rem; gap: .6rem; align-items: center; font-size: .9375rem; line-height: 1.7; }
two-lives .tl-bar > span:first-child { overflow: hidden; font-family: var(--mono); text-overflow: ellipsis; white-space: nowrap; }
two-lives .tl-bar i { display: block; height: .55rem; border-radius: 3px; background: var(--muted); }
two-lives .tl-bar > span:last-child { text-align: right; font-variant-numeric: tabular-nums; }
@media (max-width: 720px) {
  two-lives { grid-template-columns: minmax(0, 1fr); }
  two-lives > section + section { border-left: 0; border-top: 1px solid var(--line); }
}
@media (prefers-reduced-motion: no-preference) {
  two-lives .tl-cell.is-hit { animation: tl-hit .45s ease-out; }
  @keyframes tl-hit { from { background: var(--accent); color: var(--on-accent); } }
}
step-size { display: block; clear: right; margin: 0 0 1.25rem; }
step-size label { display: block; margin-bottom: .25rem; color: var(--muted); font-size: .875rem; }
step-size .ss-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem .75rem; }
step-size input { flex: 1 1 12rem; min-width: 0; height: 2.75rem; margin: 0; }
step-size output { min-width: 2.5rem; font-variant-numeric: tabular-nums; }
step-size .ss-presets { display: flex; gap: .5rem; }
step-size .btn[aria-pressed=true] { border-color: var(--text); }`;
if (!document.getElementById('two-lives-css')) {
  const style = document.createElement('style');
  style.id = 'two-lives-css';
  style.textContent = CSS;
  document.head.append(style);
}

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
const code = (s) => h('code', {}, s);
/** "calls: **5**" with the starred parts in bold. */
const bold = (s) => s.split('**').map((t, i) => (i % 2 ? h('b', {}, t) : t));
const percent = (p) => `${+(p * 100).toFixed(1)}%`;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

class TwoLives extends HTMLElement {
  connectedCallback() {
    if (this.text) return;
    const uid = `tl-${Math.random().toString(36).slice(2, 8)}`;
    this.table = null; // the frozen model; null until the first Train
    this.trainedOn = '';
    this.calls = 0;
    const live = (cls) => h('p', { class: cls, 'aria-live': 'polite' });
    const own = (fn) => (e) => { e.stopPropagation(); fn(); this.changed(); }; // one event per change, sent by this element

    this.text = h('textarea', { id: `${uid}-text`, rows: 4, maxlength: 5000, spellcheck: 'false', autocapitalize: 'off', oninput: own(() => this.showStale()) });
    this.text.value = DEFAULT_TEXT;
    this.stale = live('tl-stale');
    this.trainStatus = live('tl-status');
    this.rows = h('div', { class: 'tl-table', role: 'region', 'aria-label': 'The model: a table of counts', tabindex: 0 }, h('p', { class: 'tl-none' }, 'The model has read nothing yet.'));
    this.key = h('p', { class: 'tl-key', hidden: '' }, 'Outlined: numbers changed by the last training run.');

    this.prompt = h('input', { type: 'text', id: `${uid}-prompt`, maxlength: 200, value: 'the', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: own(() => this.showBars()) });
    this.button = h('button', { type: 'submit', class: 'btn primary' }, 'Generate');
    this.ask = h('input', { type: 'checkbox', role: 'switch', oninput: own(() => this.toggleStranger()) });
    this.hint = live('tl-hint');
    this.out = h('div', { class: 'tl-out', 'aria-live': 'polite' }, h('p', { class: 'tl-note' }, 'Train a model first.'));
    this.callStatus = live('tl-status');
    this.bars = h('div', { class: 'tl-bars' });
    this.right = h('section', { 'aria-label': 'Inference', class: 'is-off' },
      h('h4', { class: 'tl-head' }, 'Inference'), h('p', { class: 'tl-sub' }, 'Uses the table. Never writes to it.'),
      h('form', { novalidate: '', onsubmit: (e) => { e.preventDefault(); this.generate(); } },
        h('label', { for: this.prompt.id }, 'Prompt'), h('div', { class: 'tl-go' }, this.prompt, this.button)),
      h('label', { class: 'tl-switch' }, this.ask, 'Ask about something not in the text'), this.hint,
      this.out, this.callStatus, this.bars);

    this.append(
      h('section', { 'aria-label': 'Training' },
        h('h4', { class: 'tl-head' }, 'Training'), h('p', { class: 'tl-sub' }, 'Reads the text and writes the table.'),
        h('label', { for: this.text.id }, 'Training text'), this.text,
        h('button', { type: 'button', class: 'btn primary', onclick: () => this.train() }, 'Train'),
        this.stale, this.trainStatus, this.rows, this.key),
      this.right);
    for (const c of [this.prompt, this.button, this.ask]) c.disabled = true;
  }

  disconnectedCallback() { this.finishFill?.(); }

  get value() { return JSON.stringify({ text: this.text?.value ?? DEFAULT_TEXT, trained: !!this.table, prompt: this.prompt?.value ?? 'the' }); }
  changed() { this.dispatchEvent(new Event('input', { bubbles: true })); }

  /* ----- training ----- */

  train() {
    this.finishFill?.();
    const text = this.text.value;
    const before = this.table || new Map();
    const time = timed(() => train(text));
    const adds = [];
    const { table, read } = train(text, (w, next) => adds.push([w, next]));
    const status = bold(`words read: **${read.toLocaleString('en')}** · time: ${duration(time)} · numbers changed: **${countChanges(before, table).toLocaleString('en')}**`);
    const again = !!this.table;
    this.table = table;
    this.trainedOn = text;
    this.showStale();
    this.fill(before, again, adds, read > MAX_ANIMATED || calm(), () => this.trainStatus.replaceChildren(...status));

    this.right.classList.remove('is-off');
    for (const c of [this.prompt, this.button, this.ask]) c.disabled = false;
    this.out.replaceChildren(h('p', { class: 'tl-note' }, again ? 'A new model. Press Generate.' : 'Press Generate.'));
    this.showBars();
    this.changed();
  }

  showStale() {
    this.stale.textContent = this.table && this.text.value !== this.trainedOn ? 'Text edited since training. The model has not read your changes.' : '';
  }

  /** Lay out the finished table, then count its numbers up in reading order. */
  fill(before, again, adds, atOnce, done) {
    const cells = new Map(); // "word next" -> {cell, row, number, seen}
    this.rows.replaceChildren(...[...this.table].map(([word, row]) => {
      const box = h('span', { class: 'tl-cells' });
      const line = h('div', { class: 'tl-row' }, h('span', {}, word), h('span', { 'aria-label': 'then' }, '→'), box);
      for (const [next, n] of row) {
        const number = h('b', {}, String(n));
        const cell = h('span', { class: `tl-cell${again && before.get(word)?.get(next) !== n ? ' is-changed' : ''}` }, `${next} `, number);
        box.append(cell);
        cells.set(`${word} ${next}`, { cell, line, number, seen: 0 });
      }
      return line;
    }));
    if (!this.table.size) this.rows.append(h('p', { class: 'tl-none' }, 'The table is empty. It takes at least two words to fill it.'));
    this.key.hidden = !this.rows.querySelector('.is-changed');
    if (atOnce || !adds.length) { done(); return; }

    this.trainStatus.textContent = 'Reading the text…';
    for (const c of cells.values()) for (const n of [c.cell, c.line]) n.classList.add('is-waiting');
    let at = 0;
    const start = performance.now();
    const upTo = (n) => {
      for (; at < n; at++) {
        const c = cells.get(adds[at].join(' '));
        c.number.textContent = ++c.seen;
        c.line.classList.remove('is-waiting');
        c.cell.classList.remove('is-waiting', 'is-hit');
        void c.cell.offsetWidth; // starts the flash again when the same number grows twice
        c.cell.classList.add('is-hit');
      }
    };
    const timer = setInterval(() => {
      upTo(Math.min(adds.length, Math.ceil(((performance.now() - start) / FILL_MS) * adds.length)));
      if (at >= adds.length) this.finishFill();
    }, 30);
    this.finishFill = () => { clearInterval(timer); this.finishFill = null; upTo(adds.length); done(); };
  }

  /* ----- inference ----- */

  generate() {
    if (!this.table) return;
    this.finishFill?.();
    const words = splitWords(this.prompt.value);
    if (!words.length) { this.out.replaceChildren(h('p', { class: 'tl-note' }, 'Write at least one word in the prompt.')); return; }
    const before = copyOf(this.table);
    const added = generate(this.table, words, NEW_WORDS);
    const time = timed(() => generate(this.table, words, NEW_WORDS));
    this.calls++;
    const last = added.at(-1) ?? words.at(-1);
    const parts = [h('p', {}, h('span', { class: 'tl-old' }, words.join(' ')), added.length ? ` ${added.join(' ')}` : '')];
    if (!added.length) parts.push(h('p', { class: 'tl-note' }, 'No row for ', code(last), '. Nothing ever followed this word in the training text, so the model adds nothing.'));
    else if (added.length < NEW_WORDS) parts.push(h('p', { class: 'tl-note' }, 'It stops here: no row for ', code(last), '.'));
    this.out.replaceChildren(...parts);
    this.callStatus.replaceChildren(...bold(`calls: **${this.calls}** · time for this call: ${duration(time)} · numbers changed: **${countChanges(before, this.table)}**`));
    this.changed();
  }

  toggleStranger() {
    const word = STRANGERS.find((w) => !this.table.has(w)) || 'wug';
    this.prompt.value = this.ask.checked ? `the ${word}` : 'the';
    this.hint.textContent = this.ask.checked ? `Add a sentence about the ${word} to the training text. Press Generate, then Train, then Generate.` : '';
    this.out.replaceChildren(h('p', { class: 'tl-note' }, 'Press Generate.'));
    this.showBars();
  }

  showBars() {
    const word = splitWords(this.prompt.value).at(-1);
    if (!this.table || !word) { this.bars.replaceChildren(); return; }
    const probs = nextProbs(this.table, word);
    const more = probs.length - MAX_BARS;
    this.bars.replaceChildren(
      h('p', {}, probs.length ? 'Next word after ' : 'No row for ', code(word)),
      ...probs.slice(0, MAX_BARS).map(([w, p]) => h('div', { class: 'tl-bar' }, h('span', { title: w }, w), h('span', {}, h('i', { style: `width:${p * 100}%` })), h('span', {}, percent(p)))),
      ...(more > 0 ? [h('p', {}, `and ${more} more`)] : []));
  }
}
if (!customElements.get('two-lives')) customElements.define('two-lives', TwoLives);

/* ---------- <step-size> ---------- */

const MIN_STEP = 0.02;
const MAX_STEP = 0.6;

class StepSize extends HTMLElement {
  connectedCallback() {
    if (this.slider) return;
    const id = `ss-${Math.random().toString(36).slice(2, 8)}`;
    this.slider = h('input', { type: 'range', id, min: MIN_STEP, max: MAX_STEP, step: 0.01, value: Number(this.getAttribute('value')) || 0.1, oninput: (e) => { e.stopPropagation(); this.show(true); } });
    this.shown = h('output', { for: id });
    this.presets = [0.1, 0.3, 0.5].map((v) => h('button', { type: 'button', class: 'btn', onclick: () => { this.slider.value = v; this.show(true); } }, String(v)));
    this.append(h('label', { for: id }, 'Step size'),
      h('div', { class: 'ss-row' }, this.slider, this.shown, h('div', { class: 'ss-presets', role: 'group', 'aria-label': 'Step size presets' }, ...this.presets)));
    this.show();
  }

  get value() { return String(Number(this.slider?.value ?? this.getAttribute('value') ?? 0.1)); }

  show(tell) {
    this.shown.textContent = this.value;
    for (const b of this.presets) b.setAttribute('aria-pressed', String(b.textContent === this.value));
    if (tell) this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}
if (!customElements.get('step-size')) customElements.define('step-size', StepSize);

/* ---------- flow: training-step ---------- */

const DATA = [[1, 3], [2, 6], [3, 9]]; // the hidden rule: y = 3 * x
const PASSES = 3;

/** Up to four decimals. The zeros stay when the number was rounded, so 3.0000 is not mistaken for 3. */
function num(x) {
  const s = x.toFixed(4);
  const exact = Math.abs(Number(s) - x) < 1e-9;
  return (exact ? String(Number(s)) : s).replace('-', '−');
}
const inBrackets = (x) => (x < 0 ? `(${num(x)})` : num(x));
const clean = (x) => Number(x.toPrecision(10)); // no 2.8379999999999996 in the inspector
const averageError = (w) => DATA.reduce((sum, [x, y]) => sum + Math.abs(w * x - y), 0) / DATA.length;
const errorText = (e) => (e > 1e-9 && e < 0.00005 ? 'under 0.0001' : num(e));

export function trainingRun(step) {
  const updates = [];
  const averages = [averageError(0)];
  let w = 0;
  for (let pass = 1; pass <= PASSES; pass++) {
    for (const [x, y] of DATA) {
      const prediction = w * x;
      const error = prediction - y;
      const adjustment = step * error * x;
      const after = w - adjustment;
      updates.push({ pass, x, y, before: w, prediction, error, adjustment, after, worse: Math.abs(after - 3) > Math.abs(w - 3) + 1e-9 });
      w = after;
    }
    averages.push(averageError(w));
  }
  return { updates, averages, w };
}

const WIDE = {
  heads: [14, 485], y: 24, example: [14, 48, 96, 56], model: [141, 42, 144, 68], prediction: [318, 48, 127, 56], error: [225, 182, 220, 60],
  truthX: 40, truthText: [52, 204], adjust: [298, 182, 272, 114], adjustText: [264, 132, 149, 166], big: 18, avg: [14, 278],
  split: [465, 14, 465, 286], input: [534, 42, 127, 44], frozen: [525, 114, 145, 64], answer: [534, 206, 127, 52], hand: [597, 284],
};
const NARROW = {
  heads: [10, 10], y: 20, y2: 298, example: [6, 34, 70, 54], model: [96, 30, 130, 62], prediction: [246, 34, 108, 54], error: [148, 156, 202, 58],
  truthX: 24, truthText: [34, 178], adjust: [230, 156, 212, 96], adjustText: [205, 113, 129, 145], big: 17, avg: [10, 246],
  split: [10, 268, 350, 268], input: [6, 316, 70, 54], frozen: [96, 312, 130, 62], answer: [246, 316, 108, 54], hand: [180, 402],
};

/**
 * One picture for every step. `u` is the example on screen; `upto` says how much of its journey is drawn:
 * 0 nothing, 1 the example, 2 the prediction, 3 the error, 4 the adjustment. `infer`: 0 off, 1 input, 2 answer.
 */
const picture = (step, { u, upto = 0, w, average, infer = 0 }) => (layer, api) => {
  const L = api.narrow ? NARROW : WIDE;
  const off = infer > 0; // training is over
  const right = ([x, y, bw, bh]) => [x + bw, y + bh / 2];
  const left = ([x, y, , bh]) => [x, y + bh / 2];
  const under = ([x, y, bw, bh]) => [x + bw / 2, y + bh];
  const over = ([x, y, bw]) => [x + bw / 2, y];

  api.text('head-train', L.heads[0], L.y, 'Training', { dim: off });
  api.text('head-infer', L.heads[1], L.y2 ?? L.y, 'Inference', { dim: !off });
  api.h('line', { 'data-id': 'split', x1: L.split[0], y1: L.split[1], x2: L.split[2], y2: L.split[3], stroke: 'var(--line)' });

  if (upto >= 1) {
    api.box('example', ...L.example, `x = ${u.x}\ny = ${u.y}`, { mono: true, dim: off });
    api.arrow('in', ...right(L.example), ...left(L.model), { dim: off });
  }
  api.box('w', ...L.model, `w = ${num(w)}`, { on: !off, dim: off, mono: true, size: L.big, sub: upto >= 4 ? `was ${num(u.before)}` : 'gives w × x' });
  if (upto >= 2) {
    api.arrow('out', ...right(L.model), ...left(L.prediction), { dim: off });
    api.box('prediction', ...L.prediction, num(u.prediction), { mono: true, sub: 'prediction', dim: off, k: null });
  }
  if (upto >= 3) {
    const y = L.error[1] + L.error[3] / 2;
    const [px, py] = under(L.prediction);
    api.arrow('compare', px, py, px, L.error[1], { dim: off });
    const g = api.g({ 'data-id': 'truth', class: `farrow${off ? ' dim' : ''}` });
    api.h('path', { class: 'fa', d: `M ${L.truthX} ${L.example[1] + L.example[3]} L ${L.truthX} ${y} L ${L.truthX + 6} ${y}` });
    g.append(layer.lastChild);
    api.arrow('truth-in', L.truthX + 6, y, L.error[0], y, { dim: off });
    api.text('truth-text', ...L.truthText, 'right answer', { muted: true, dim: off });
    api.box('error', ...L.error, `${num(u.prediction)} − ${num(u.y)} = ${num(u.error)}`, { mono: true, sub: 'error', size: 14, dim: off });
  }
  if (upto >= 4) {
    api.arrow('back', ...L.adjust, { on: !off, bend: -8, dim: off });
    const [x, y1, y2, y3] = L.adjustText;
    const g = api.g({ 'data-id': 'adjust', 'data-k': 'adjust', class: `farrow${off ? ' dim' : ''}` });
    const line = (y, s, cls) => g.append(api.h('text', { x, y, class: cls, 'text-anchor': 'end', style: 'font-size:13px' }, s));
    line(y1, api.narrow ? 'step × error × x' : 'adjust: step × error × x', 'ft muted');
    line(y2, `${num(step)} × ${inBrackets(u.error)} × ${u.x}`, 'ft mono');
    line(y3, `= ${num(u.adjustment)}`, 'ft mono');
  }
  if (average != null) api.text('average', ...L.avg, `average error: ${errorText(average)}`, { muted: true, dim: off });

  const down = !api.narrow;
  api.box('input', ...L.input, off ? 'x = 10' : 'x', { mono: true, dim: !off, sub: api.narrow ? 'input' : null, k: null });
  api.arrow('in2', ...(down ? under(L.input) : right(L.input)), ...(down ? over(L.frozen) : left(L.frozen)), { dim: !off });
  api.box('w2', ...L.frozen, `w = ${num(w)}`, { mono: true, size: L.big, sub: off ? 'frozen' : 'the same w', on: off, dim: !off, k: 'w' });
  api.arrow('out2', ...(down ? under(L.frozen) : right(L.frozen)), ...(down ? over(L.answer) : left(L.answer)), { dim: !off });
  api.box('answer', ...L.answer, infer === 2 ? num(w * 10) : '?', { mono: true, dim: !off, sub: 'prediction', k: null });
  if (infer === 2) api.hand(...L.hand, 'nothing flows back', { id: 'no-back', anchor: 'middle' });
};

const CODE = `def train_step(w, x, y, step_size):
    prediction = w * x
    error = prediction - y
    return w - step_size * error * x`;
const TOO_BIG = 'The step was too big: w jumped past 3.';
const AVERAGE = 'Average error: how far off the three predictions are, on average.';

function trainingFlow(input) {
  const step = Number(input ?? 0.1);
  if (!(step >= MIN_STEP && step <= MAX_STEP)) throw new Error(`Pick a step size between ${MIN_STEP} and ${MAX_STEP}.`);
  const { updates, averages, w } = trainingRun(step);
  const dataOf = (u) => ({
    example: { x: u.x, y: u.y },
    w: { before: clean(u.before), after: clean(u.after) },
    error: { prediction: clean(u.prediction), truth: u.y, error: clean(u.error) },
    adjust: { step, error: clean(u.error), x: u.x, adjustment: clean(u.adjustment) },
  });
  const all = [2, 4];
  const [a, b, c] = updates;
  const grew = averages[PASSES] > averages[0];
  const one = (u) => `prediction ${num(u.prediction)}, error ${num(u.error)}, so w ${u.error === 0 ? `stays ${num(u.after)}` : `becomes ${num(u.after)}`}.`;
  const last = updates.at(-1);
  const { example, error } = dataOf(a);

  return {
    code: CODE,
    height: 300,
    steps: [
      { caption: 'The model is one number: w = 0. It predicts w × x.', line: 1, render: picture(step, { w: 0 }), data: { w: { value: 0 } } },
      { caption: 'Example 1 flows in: x = 1, right answer y = 3.', line: 1, render: picture(step, { u: a, upto: 1, w: 0 }), data: { w: { value: 0 }, example } },
      { caption: 'The model predicts 0 × 1 = 0.', line: 2, render: picture(step, { u: a, upto: 2, w: 0 }), data: { w: { value: 0 }, example } },
      { caption: 'Compare: error = 0 − 3 = −3. Too low.', line: 3, render: picture(step, { u: a, upto: 3, w: 0 }), data: { w: { value: 0 }, example, error } },
      {
        caption: `Adjust: w = 0 − ${num(step)} × (−3) × 1 = ${num(a.after)}. The number moved.`, line: 4,
        render: picture(step, { u: a, upto: 4, w: a.after }), data: dataOf(a),
        ask: { q: 'The prediction was too low. Which way will w move?', choices: ['up', 'down', 'it stays'], accept: 'up', reveal: 'Up. The error is negative and the rule subtracts step × error × x.' },
      },
      { caption: `Example 2, x = 2 and y = 6: ${one(b)}`, why: b.worse ? TOO_BIG : null, line: all, render: picture(step, { u: b, upto: 4, w: b.after }), data: dataOf(b) },
      {
        caption: `Example 3, x = 3 and y = 9: ${one(c)} End of pass 1. Average error ${errorText(averages[0])} → ${errorText(averages[1])}.`,
        why: c.worse ? `${TOO_BIG} ${AVERAGE}` : AVERAGE, line: all, render: picture(step, { u: c, upto: 4, w: c.after, average: averages[1] }), data: dataOf(c),
      },
      {
        caption: `Two more passes over the same three examples bring w to ${num(w)}. Training is over: w is frozen. A new input arrives, x = 10.`,
        why: grew ? `The average error grew on every pass: ${averages.map(errorText).join(', ')}.` : `Average error after each pass: ${averages.slice(1).map(errorText).join(', ')}.`, line: 2,
        render: picture(step, { u: last, upto: 4, w, average: averages[PASSES], infer: 1 }), data: { w: { value: clean(w) } },
      },
      {
        caption: `Prediction: w × 10 = ${num(w * 10)}. Nothing flows back. w is still ${num(w)}.`,
        why: grew ? 'The hidden rule gives 30, so this model is useless.' : null, line: 2,
        render: picture(step, { u: last, upto: 4, w, average: averages[PASSES], infer: 2 }), data: { w: { before: clean(w), after: clean(w) } },
        ask: { q: 'During this inference call, by how much will w change?', kind: 'number', accept: 0, reveal: 'By 0. Inference only reads w.' },
      },
    ],
  };
}

window.LA.flows.register('training-step', trainingFlow);
