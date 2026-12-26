// "Embeddings and cosine similarity" lesson: the <word-table> and the flow "two-rows-move".
// The text, the examples and the training are copied from code/_lib/word_space.py. If that file changes, change this copy
// too. The training runs here, in the page, on the reader's choices. No other model runs.

/* ---------- logic: start ---------- */

function dice(seed) {
  let state = (seed % 2147483646) + 1;
  const roll = () => { state = (state * 48271) % 2147483647; return state / 2147483647; };
  for (let i = 0; i < 5; i++) roll();
  return roll;
}
const GROUPS = {
  ANIMAL: ['cat', 'dog', 'horse', 'cow'],
  FOOD: ['bread', 'rice', 'soup', 'cake'],
  DRINK: ['tea', 'milk', 'juice', 'water'],
  VEHICLE: ['car', 'bus', 'train', 'bike'],
};
const PATTERNS = [
  'the ANIMAL sleeps outside', 'she feeds the ANIMAL', 'the ANIMAL runs home', 'a hungry ANIMAL waits',
  'we eat FOOD tonight', 'he cooks FOOD slowly', 'fresh FOOD tastes good', 'we eat hot FOOD', 'we eat cold FOOD',
  'they drink DRINK daily', 'he pours DRINK slowly', 'a glass of DRINK', 'they drink hot DRINK', 'they drink cold DRINK',
  'the VEHICLE stops here', 'she drives the VEHICLE', 'a fast VEHICLE leaves', 'we repair the VEHICLE',
];
function makeText(howMany = 1200, seed = 1) {
  const roll = dice(seed);
  return Array.from({ length: howMany }, () => PATTERNS[Math.floor(roll() * PATTERNS.length)].split(' ')
    .map((w) => (GROUPS[w] ? GROUPS[w][Math.floor(roll() * 4)] : w)));
}
const TEXT = makeText();
const COUNTS = {};
for (const w of TEXT.flat()) COUNTS[w] = (COUNTS[w] ?? 0) + 1;
const WORDS = Object.keys(COUNTS).sort();
const PAIRS = TEXT.flatMap((s) => s.flatMap((a, i) => s.map((b, j) => [a, b, i, j]).filter(([, , , j]) => j !== i && Math.abs(i - j) <= 2).map(([x, y]) => [x, y])));

const newTable = (size, roll) => Object.fromEntries(WORDS.map((w) => [w, Array.from({ length: size }, () => (roll() - 0.5) / size)]));
function makeDrawer(power = 0.75) {
  let edge = 0;
  const shares = WORDS.map((w) => [(edge += COUNTS[w] ** power), w]);
  return (r) => (shares.find(([e]) => r * edge < e) ?? shares.at(-1))[1];
}
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const sigmoid = (x) => 1 / (1 + Math.exp(-x));
const cosine = (a, b) => { const n = Math.sqrt(dot(a, a) * dot(b, b)); return n ? dot(a, b) / n : 0; };
function nudge(v, c, label, rate) {
  const step = rate * (label - sigmoid(dot(v, c)));
  for (let k = 0; k < v.length; k++) { const old = v[k]; v[k] += step * c[k]; c[k] += step * old; }
}
/** A training run that can be continued: run.more(n) works through the next n examples. */
function startRun(seed = 1, size = 8, fakes = 4, rate = 0.05) {
  const roll = dice(seed);
  const draw = makeDrawer();
  const vectors = newTable(size, roll);
  const contexts = newTable(size, roll);
  const run = {
    vectors, contexts, done: 0,
    more(n) {
      for (let i = 0; i < n; i++, run.done++) {
        const [word, near] = PAIRS[run.done % PAIRS.length];
        nudge(vectors[word], contexts[near], 1, rate);
        for (let f = 0; f < fakes; f++) nudge(vectors[word], contexts[draw(roll())], 0, rate);
      }
      return run;
    },
  };
  return run;
}

/* ---------- logic: end ---------- */

const ALL = 2 * PAIRS.length;
const NOUNS = Object.values(GROUPS).flat();
const CHOICES = [...NOUNS, 'hot', 'cold', 'eat', 'drink', 'the'];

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
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs, text) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};

const CSS = `
.part > word-table { max-width: var(--wide); clear: right; }
word-table { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
word-table section { padding: var(--box); }
word-table section + section { border-top: 1px solid var(--line); }
word-table p { margin: 0; }
word-table .wt-buttons { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; }
word-table .wt-quiet { color: var(--muted); font-size: .9375rem; line-height: 1.5; }
word-table .wt-two { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 1.5rem 2rem; }
word-table .wt-map { display: block; width: 100%; max-width: 28rem; height: auto; }
word-table .wt-map text { fill: var(--muted); font: 400 12px var(--sans); }
word-table .wt-map text.lit { fill: var(--accent); font-weight: 700; }
word-table .wt-map .ground { fill: var(--bg); }
word-table .wt-map .cell { fill: var(--text); }
word-table .wt-map .split { stroke: var(--control); stroke-width: 1; }
word-table label { display: block; margin-bottom: .35rem; color: var(--muted); font-size: .875rem; }
word-table .wt-near { margin: 1rem 0 0; padding: 0; list-style: none; font: 400 .9375rem/1.8 var(--mono); }
word-table .wt-near li { display: grid; grid-template-columns: 5.5rem minmax(0, 1fr) 3.5rem; gap: .6rem; align-items: center; margin: 0; }
word-table .wt-near i { display: block; height: .7rem; min-width: 1px; border-radius: 2px; background: var(--control); }
word-table .wt-near span:last-child { text-align: right; }
word-table .wt-row { margin-top: 1rem; font: 400 .875rem/1.6 var(--mono); overflow-wrap: anywhere; }
@container (max-width: 700px) { word-table .wt-two { grid-template-columns: minmax(0, 1fr); } }
.wt-num { fill: var(--bg); stroke: var(--control); } .wt-num.wt-up { stroke: var(--ok); stroke-width: 2; } .wt-num.wt-down { stroke: var(--bad); stroke-width: 2; }`;

class WordTable extends HTMLElement {
  connectedCallback() {
    if (this.run) return;
    if (!document.getElementById('word-table-css')) document.head.append(h('style', { id: 'word-table-css' }, CSS));
    const uid = `wt-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.seed = 1;
    this.word = 'tea';
    this.run = startRun(this.seed);

    const button = (label, onclick, cls = 'btn') => h('button', { type: 'button', class: cls, onclick: () => { onclick(); this.changed(); } }, label);
    this.some = button('Train 1,000 examples', () => this.run.more(Math.min(1000, ALL - this.run.done)), 'btn primary');
    this.rest = button('Train to the end', () => this.run.more(ALL - this.run.done));
    this.status = h('p', { class: 'wt-quiet', role: 'status', style: 'margin-top:.8rem' });
    this.map = svg('svg', { class: 'wt-map', role: 'img', viewBox: '0 0 370 330' });
    this.select = h('select', { id: `${uid}-word`, onchange: () => { this.word = this.select.value; this.changed(); } }, ...CHOICES.map((w) => h('option', { value: w }, w)));
    this.select.value = this.word;
    this.near = h('ul', { class: 'wt-near' });
    this.numbers = h('p', { class: 'wt-row' });

    this.append(
      h('section', { 'aria-label': 'Train' },
        h('div', { class: 'wt-buttons' }, this.some, this.rest,
          button('Start over', () => { this.run = startRun(this.seed); }, 'btn ghost'),
          button('New random start', () => { this.seed += 1; this.run = startRun(this.seed); }, 'btn ghost')),
        this.status),
      h('section', { 'aria-label': 'The words' },
        h('div', { class: 'wt-two' },
          h('div', {}, h('p', { class: 'wt-quiet', style: 'margin-bottom:.5rem' }, 'Cosine of every two nouns. Bright: near 1. Dark: 0 or below.'), this.map),
          h('div', {}, h('label', { for: this.select.id }, 'Nearest words to'), this.select, this.near, this.numbers))));
    this.draw();
  }

  /** The numbers that the flow needs: the chosen word, its first real neighbour in the text, and a word it never meets. */
  get value() {
    if (!this.run) return undefined;
    const company = new Set(PAIRS.filter(([a]) => a === this.word).map(([, b]) => b));
    const near = this.word === 'the' ? 'cat' : [...company].find((w) => w !== 'the' && w !== 'a') ?? [...company][0];
    const fake = ['pours', 'sleeps', 'drives', 'cooks', 'tastes'].find((w) => !company.has(w) && w !== this.word);
    const { vectors, contexts, done } = this.run;
    return JSON.stringify({ word: this.word, near, fake, done, v: vectors[this.word], c: contexts[near], f: contexts[fake] });
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { vectors, done } = this.run;
    this.some.disabled = this.rest.disabled = done >= ALL;
    this.status.textContent = `${done.toLocaleString('en')} of ${ALL.toLocaleString('en')} real examples, each with 4 invented ones. Random start number ${this.seed}.${done >= ALL ? ' Finished: the whole text twice.' : ''}`;

    const [x0, y0, size] = [54, 62, 16];
    const parts = [svg('rect', { class: 'ground', x: x0, y: y0, width: 16 * size, height: 16 * size })];
    NOUNS.forEach((a, i) => {
      const lit = a === this.word ? { class: 'lit' } : {};
      parts.push(svg('text', { x: x0 - 6, y: y0 + i * size + 12, 'text-anchor': 'end', ...lit }, a));
      parts.push(svg('text', { transform: `translate(${x0 + i * size + 12} ${y0 - 6}) rotate(-60)`, ...lit }, a));
      NOUNS.forEach((b, j) => {
        const score = cosine(vectors[a], vectors[b]);
        if (score > 0) parts.push(svg('rect', { class: 'cell', x: x0 + j * size + 0.5, y: y0 + i * size + 0.5, width: size - 1, height: size - 1, 'fill-opacity': (score * score).toFixed(2) }));
      });
    });
    for (const k of [4, 8, 12]) {
      parts.push(svg('line', { class: 'split', x1: x0 + k * size, x2: x0 + k * size, y1: y0, y2: y0 + 16 * size }), svg('line', { class: 'split', y1: y0 + k * size, y2: y0 + k * size, x1: x0, x2: x0 + 16 * size }));
    }
    this.map.replaceChildren(...parts);
    const right = NOUNS.filter((a) => {
      const best = NOUNS.filter((b) => b !== a).reduce((m, b) => (cosine(vectors[a], vectors[b]) > cosine(vectors[a], vectors[m]) ? b : m));
      return Object.values(GROUPS).some((g) => g.includes(a) && g.includes(best));
    }).length;
    this.map.setAttribute('aria-label', `Grid of cosines of 16 nouns in four groups: animals, food, drinks, vehicles. For ${right} of 16 nouns the nearest noun is in the same group.`);

    const best = WORDS.filter((w) => w !== this.word).map((w) => [cosine(vectors[this.word], vectors[w]), w]).sort((a, b) => b[0] - a[0]).slice(0, 5);
    this.near.replaceChildren(...best.map(([score, w]) => h('li', {}, h('span', {}, w), h('i', { style: `width:${Math.max(0, score) * 100}%`, 'aria-hidden': 'true' }), h('span', {}, score.toFixed(2)))));
    this.numbers.replaceChildren(h('span', { class: 'wt-quiet' }, `The row of “${this.word}”: `), vectors[this.word].map((x) => x.toFixed(2)).join('  '));
  }
}

/* ---------- flow: two-rows-move ---------- */

const RATE = 0.5; // ten times the training rate, so that the move can be seen

function twoRowsMove(input) {
  let state;
  if (input) state = JSON.parse(input);
  else {
    const { vectors, contexts } = startRun();
    state = { word: 'tea', near: 'glass', fake: 'sleeps', done: 0, v: vectors.tea, c: contexts.glass, f: contexts.sleeps };
  }
  const { word, near, fake } = state;
  const chance = (a, b) => sigmoid(dot(a, b));
  const [v0, c0, f0] = [state.v, state.c, state.f];
  const [v1, c1] = [[...v0], [...c0]];
  nudge(v1, c1, 1, RATE);
  const [v2, f2] = [[...v1], [...f0]];
  nudge(v2, f2, 0, RATE);
  const p = { real0: chance(v0, c0), real1: chance(v1, c1), fake0: chance(v1, f0), fake1: chance(v2, f2) };
  const show = (x) => x.toFixed(3);

  /** Two rows of numbers, and below them the score. `was` marks what grew and what shrank. */
  const picture = ({ a, b, name, aWas, bWas, score, label }) => (layer, api) => {
    const w = api.narrow ? 42 : 62;
    const x0 = api.narrow ? 12 : 200;
    const row = (id, title, from, numbers, was, y) => {
      api.text(`${id}-name`, 12, api.narrow ? y - 10 : y + 25, title, { on: true });
      if (!api.narrow) api.text(`${id}-from`, 12, y + 43, from, { muted: true, size: 13 });
      else api.text(`${id}-from`, 348, y - 10, from, { muted: true, anchor: 'end', size: 13 });
      numbers.forEach((n, k) => {
        const moved = was && Math.abs(n - was[k]) >= 0.005 ? (n > was[k] ? ' wt-up' : ' wt-down') : '';
        api.h('rect', { 'data-id': `${id}-r${k}`, class: `wt-num${moved}`, x: x0 + k * w + 1, y, width: w - 4, height: 40, rx: 4 });
        api.text(`${id}-n${k}`, x0 + k * w + w / 2 - 1, y + 25, n.toFixed(2), { mono: true, anchor: 'middle', size: api.narrow ? 12 : 14, k: id });
      });
    };
    row('one', word, 'table 1: words', a, aWas, api.narrow ? 32 : 16);
    if (b) row('two', name, 'table 2: neighbours', b, bWas, api.narrow ? 112 : 84);
    const y = api.narrow ? 176 : 150;
    if (score != null) {
      const bw = api.narrow ? 164 : 190;
      api.box('score', api.narrow ? 12 : 200, y, bw, 54, show(dot(a, b)), { sub: 'dot product', k: 'score' });
      api.arrow('to', (api.narrow ? 12 : 200) + bw + 2, y + 27, (api.narrow ? 184 : 440) - 3, y + 27, {});
      api.box('chance', api.narrow ? 184 : 440, y, bw, 54, show(score), { sub: 'probability', on: true, k: 'probability' });
    }
    if (label != null) api.text('label', api.narrow ? 12 : 200, y + 80, label, { muted: true });
  };

  return {
    height: 250,
    steps: [
      { caption: `Look up the row of “${word}” in the first table.`, why: state.done ? `After ${state.done.toLocaleString('en')} examples of training.` : 'Nothing is trained yet, so the numbers are random and small.', render: picture({ a: v0 }), data: { one: v0.map(show) } },
      { caption: `“${near}” really stands near it. Look up its row in the second table.`, render: picture({ a: v0, b: c0, name: near }), data: { one: v0.map(show), two: c0.map(show) } },
      { caption: `Dot product, then sigmoid: the model gives this pair ${show(p.real0)}.`, why: 'It was seen, so the answer should be 1.', render: picture({ a: v0, b: c0, name: near, score: p.real0, label: 'should be 1' }), data: { score: show(dot(v0, c0)), probability: show(p.real0) } },
      {
        caption: `Both rows move towards each other: ${show(p.real0)} becomes ${show(p.real1)}.`,
        why: `Green grew, red shrank. The rate here is ${RATE}, ten times the lesson's, so that you can see it.`,
        render: picture({ a: v1, b: c1, name: near, aWas: v0, bWas: c0, score: p.real1, label: 'should be 1' }),
        data: { one: v1.map(show), two: c1.map(show), score: show(dot(v1, c1)), probability: show(p.real1) },
        ask: { q: 'What happens to the two rows now?', choices: ['They move towards each other', 'They move apart', 'Only the first row moves'], accept: 'They move towards each other', reveal: 'The pair is real, so its score should grow. Each row takes a small step along the other.' },
      },
      { caption: `Now an invented pair: “${word}” with “${fake}”. They never meet in the text.`, why: 'The answer should be 0.', render: picture({ a: v1, b: f0, name: fake, score: p.fake0, label: 'should be 0' }), data: { one: v1.map(show), two: f0.map(show), score: show(dot(v1, f0)), probability: show(p.fake0) } },
      { caption: `These two move apart: ${show(p.fake0)} becomes ${show(p.fake1)}.`, why: 'Training does this for 24,000 real pairs and 96,000 invented ones.', render: picture({ a: v2, b: f2, name: fake, aWas: v1, bWas: f0, score: p.fake1, label: 'should be 0' }), data: { one: v2.map(show), two: f2.map(show), score: show(dot(v2, f2)), probability: show(p.fake1) } },
    ],
  };
}

if (!customElements.get('word-table')) customElements.define('word-table', WordTable);
window.LA.flows.register('two-rows-move', twoRowsMove);
