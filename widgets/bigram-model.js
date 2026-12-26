// "A bigram model" lesson: the <name-maker> and the flow "one-name-from-a-table".
// dice, makeNames, countTable, nextProbs, pick and writeName are copied from code/_lib/names_lab.py. If that file changes,
// change this copy too. Everything shown is computed from the reader's list, seed and choices. No other model runs here.

/* ---------- logic: start ---------- */

function dice(seed) {
  let state = (seed % 2147483646) + 1;
  const roll = () => { state = (state * 48271) % 2147483647; return state / 2147483647; };
  for (let i = 0; i < 5; i++) roll();
  return roll;
}
const STARTS = ['b', 'd', 'f', 'g', 'k', 'l', 'm', 'n', 'r', 's', 't', 'v', 'z', 'th', 'sh'];
const MIDDLES = ['l', 'm', 'n', 'r', 'v', 'd', 'th', 'nd', 'rn', 'll'];
const ENDS = ['', '', '', 'n', 'r', 's', 'l', 'th'];
const VOWELS = { bright: ['e', 'i'], dark: ['a', 'o', 'u'] };

function makeNames(howMany, seed = 1) {
  const roll = dice(seed);
  const choose = (options) => options[Math.floor(roll() * options.length)];
  const seen = new Set();
  while (seen.size < howMany) {
    const vowels = VOWELS[roll() < 0.5 ? 'bright' : 'dark'];
    let name = roll() < 0.85 ? choose(STARTS) : '';
    name += choose(vowels);
    const more = roll() < 0.6 ? 1 : 2;
    for (let i = 0; i < more; i++) { name += choose(MIDDLES); name += choose(vowels); }
    seen.add(name + choose(ENDS));
  }
  return [...seen];
}
const symbolsOf = (names) => ['.', ...[...new Set(names.join(''))].sort()];

function countTable(names) {
  const table = {};
  for (const name of names) {
    const text = `.${name}.`;
    for (let i = 1; i < text.length; i++) {
      const row = (table[text[i - 1]] ??= {});
      row[text[i]] = (row[text[i]] ?? 0) + 1;
    }
  }
  return table;
}
/** One row as probabilities, in the order of `symbols`. Null when the row is empty and nothing is added. */
function nextProbs(table, before, add, symbols) {
  const row = table[before] ?? {};
  const total = Object.values(row).reduce((a, b) => a + b, 0) + add * symbols.length;
  return total ? symbols.map((s) => ((row[s] ?? 0) + add) / total) : null;
}
/** The index of the slice that r falls in. */
function pick(probs, r) {
  let edge = 0;
  for (let i = 0; i < probs.length; i++) { edge += probs[i]; if (r < edge) return i; }
  return probs.indexOf(Math.max(...probs));
}
function writeName(table, roll, add, symbols, limit = 40) {
  let before = '.';
  let out = '';
  while (out.length < limit) {
    const letter = symbols[pick(nextProbs(table, before, add, symbols), roll())];
    if (letter === '.') break;
    out += letter;
    before = letter;
  }
  return out;
}
/** Each pair of a name with the probability it was given, and the average loss. */
function grade(table, name, add, symbols) {
  const text = `.${name}.`;
  const pairs = [];
  for (let i = 1; i < text.length; i++) {
    const at = symbols.indexOf(text[i]);
    pairs.push({ pair: text[i - 1] + text[i], p: at < 0 ? 0 : nextProbs(table, text[i - 1], add, symbols)?.[at] ?? 0 });
  }
  return { pairs, loss: pairs.reduce((a, { p }) => a + (p ? -Math.log(p) : Infinity), 0) / pairs.length };
}

/* ---------- logic: end ---------- */

const OURS = makeNames(1000).slice(0, 800);
const EXAMPLE = 'paris\nlisbon\nmadrid\nberlin\nvienna\nprague\nwarsaw\nathens\ndublin\nhelsinki';
/** Words of the letters a to z. Other characters are left out. */
const wordsOf = (text) => text.toLowerCase().split(/[\s,;]+/).map((w) => w.replace(/[^a-z]/g, '').slice(0, 30)).filter(Boolean).slice(0, 2000);
const modelOf = (state) => {
  const names = state.source === 'ours' ? OURS : wordsOf(state.mine);
  return { names, symbols: symbolsOf(names), table: countTable(names) };
};
const percent = (p) => (p > 0 && p < 0.001 ? '<0.1%' : `${(p * 100).toFixed(p < 0.1 ? 1 : 0)}%`);
const shown = (s) => (s === '.' ? '•' : s);
const spoken = (s) => (s === '.' ? 'the dot, start or end' : s);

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
.part > name-maker { max-width: var(--wide); clear: right; }
name-maker { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
name-maker section { padding: var(--box); }
name-maker section + section { border-top: 1px solid var(--line); }
name-maker p { margin: 0; }
name-maker .nm-buttons { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; }
name-maker .btn[aria-pressed=true] { border-color: var(--text); background: var(--line); }
name-maker .nm-label { display: block; margin-bottom: .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
name-maker .nm-quiet { color: var(--muted); font-size: .9375rem; line-height: 1.5; }
name-maker textarea { min-height: 7rem; margin: .8rem 0 0; }
name-maker .nm-two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1.5rem 2rem; }
name-maker .nm-map { display: block; width: 100%; max-width: 26rem; height: auto; }
name-maker .nm-map text { fill: var(--muted); font: 400 11px var(--mono); text-anchor: middle; }
name-maker .nm-map text.lit { fill: var(--accent); font-weight: 700; }
name-maker .nm-map .frame { fill: none; stroke: var(--accent); stroke-width: 1.5; }
name-maker .nm-map .cell { fill: var(--text); }
name-maker .nm-map .ground { fill: var(--bg); }
name-maker .nm-letters { display: flex; flex-wrap: wrap; gap: .25rem; margin-bottom: 1rem; }
name-maker .nm-letters button { min-width: 2.25rem; min-height: 2.25rem; padding: 0; font: 400 1rem/1 var(--mono); }
name-maker .nm-bar { display: grid; grid-template-columns: 1.25rem minmax(0, 1fr) 3.5rem; gap: .6rem; align-items: center; font: 400 .9375rem/1.7 var(--mono); }
name-maker .nm-bar i { display: block; height: .7rem; min-width: 1px; border-radius: 2px; background: var(--control); }
name-maker .nm-bar span:last-child { text-align: right; }
name-maker .nm-out { margin-top: .9rem; padding: 0; list-style: none; display: flex; flex-wrap: wrap; gap: .4rem 1.4rem; font: 400 1rem/1.6 var(--mono); }
name-maker .nm-out li { margin: 0; overflow-wrap: anywhere; }
name-maker .nm-pairs { margin-top: .9rem; display: flex; flex-wrap: wrap; gap: .4rem; }
name-maker .nm-pair { padding: .25rem .55rem; border: 1px solid var(--line); border-radius: 6px; font: 400 .875rem/1.5 var(--mono); }
name-maker .nm-pair.bad { border-color: var(--bad); color: var(--bad); }
name-maker .nm-score { margin-top: .8rem; }
name-maker input[type=text] { max-width: 16rem; }
@container (max-width: 700px) { name-maker .nm-two { grid-template-columns: minmax(0, 1fr); } }
.nm-slice { fill: var(--control); stroke: var(--surface); stroke-width: 1; } .nm-slice.nm-hit { fill: var(--accent); }
.nm-needle { stroke: var(--text); stroke-width: 2; }`;

class NameMaker extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('name-maker-css')) document.head.append(h('style', { id: 'name-maker-css' }, CSS));
    const uid = `nm-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = { source: 'ours', mine: EXAMPLE, add: 0, look: 'h', seed: 3, score: 'emma' };

    const choice = (field, value, label) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, label);
      b.sync = () => b.setAttribute('aria-pressed', String(this.state[field] === value));
      return b;
    };
    this.choices = [choice('source', 'ours', 'Our 800 names'), choice('source', 'mine', 'Your own list'), choice('add', 0, 'Add 0'), choice('add', 1, 'Add 1')];
    this.area = h('textarea', { id: `${uid}-list`, spellcheck: 'false', autocapitalize: 'off', 'aria-label': 'Your list, one word on each line. Only the letters a to z count.', oninput: () => { this.state.mine = this.area.value; this.changed(); } });
    this.area.value = EXAMPLE;
    this.facts = h('p', { class: 'nm-quiet', role: 'status', style: 'margin-top:.8rem' });
    this.map = svg('svg', { class: 'nm-map', role: 'img' });
    this.letters = h('div', { class: 'nm-letters', role: 'group', 'aria-label': 'The letter the model is on' });
    this.rowTitle = h('p', { class: 'nm-label' });
    this.bars = h('div');
    this.made = h('ul', { class: 'nm-out', role: 'status' });
    this.entry = h('input', { id: `${uid}-score`, type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', maxlength: 24, oninput: () => { this.state.score = this.entry.value; this.changed(); } });
    this.entry.value = this.state.score;
    this.pairList = h('div', { class: 'nm-pairs' });
    this.verdict = h('p', { class: 'nm-score', role: 'status' });

    this.append(
      h('section', { 'aria-label': 'The list' },
        h('div', { class: 'nm-buttons' }, this.choices[0], this.choices[1]), this.area, this.facts),
      h('section', { 'aria-label': 'The table' },
        h('div', { class: 'nm-two' },
          h('div', {}, h('p', { class: 'nm-label' }, 'The table. Row: the letter it is on. Column: the next one.'), this.map),
          h('div', {}, h('p', { class: 'nm-label' }, 'Choose a row (• is the start and the end)'), this.letters, this.rowTitle, this.bars))),
      h('section', { 'aria-label': 'Write names' },
        h('div', { class: 'nm-buttons' }, h('button', { type: 'button', class: 'btn primary', onclick: () => { this.state.seed += 1; this.changed(); } }, 'Write 8 new names'),
          h('span', { class: 'nm-quiet' }, 'Smoothing:'), this.choices[2], this.choices[3]),
        this.made),
      h('section', { 'aria-label': 'Score a name' },
        h('label', { class: 'nm-label', for: `${uid}-score` }, 'Score a name'), this.entry, this.pairList, this.verdict));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { state } = this;
    this.choices.forEach((b) => b.sync());
    this.area.hidden = state.source === 'ours';
    const { names, symbols, table } = modelOf(state);
    const examples = names.reduce((n, name) => n + name.length + 1, 0);
    const filled = Object.values(table).reduce((n, row) => n + Object.keys(row).length, 0);
    this.facts.textContent = names.length
      ? `${names.length.toLocaleString('en')} names, ${examples.toLocaleString('en')} examples. ${filled} of ${symbols.length ** 2} cells have a count.`
      : 'Type at least one word with the letters a to z.';
    if (!symbols.includes(state.look)) state.look = '.';
    this.drawMap(symbols, table);
    const had = this.letters.contains(document.activeElement);
    this.letters.replaceChildren(...symbols.map((s) => h('button', { type: 'button', class: 'btn', 'aria-pressed': String(s === state.look), 'aria-label': spoken(s), onclick: () => { state.look = s; this.changed(); } }, shown(s))));
    if (had) this.letters.children[symbols.indexOf(state.look)].focus();
    const probs = nextProbs(table, state.look, state.add, symbols);
    this.rowTitle.textContent = state.look === '.' ? 'How names begin' : `After “${state.look}”, the most likely next symbols`;
    const best = probs ? symbols.map((s, i) => [s, probs[i]]).filter(([, p]) => p > 0).sort((a, b) => b[1] - a[1]).slice(0, 7) : [];
    this.bars.replaceChildren(...best.map(([s, p]) => h('div', { class: 'nm-bar' }, h('span', { 'aria-label': spoken(s) }, shown(s)), h('i', { style: `width:${(p / best[0][1]) * 100}%`, 'aria-hidden': 'true' }), h('span', {}, percent(p)))));

    const roll = dice(state.seed);
    const known = new Set(names);
    this.made.replaceChildren(...(names.length ? Array.from({ length: 8 }, () => writeName(table, roll, state.add, symbols)) : [])
      .map((name) => h('li', {}, name || '(empty)', known.has(name) ? h('span', { class: 'nm-quiet' }, ' in the list') : null)));

    const name = wordsOf(state.score)[0] ?? '';
    const g = name && names.length ? grade(table, name, state.add, symbols) : null;
    this.pairList.replaceChildren(...(g ? g.pairs.map(({ pair, p }) => h('span', { class: `nm-pair${p < 0.01 ? ' bad' : ''}` }, `${[...pair].map(shown).join('')} ${p ? percent(p) : '0'}`)) : []));
    const nothing = Math.log(symbols.length);
    this.verdict.textContent = !g ? 'Type a name with the letters a to z.'
      : Number.isFinite(g.loss) ? `Loss ${g.loss.toFixed(3)}. Knowing nothing would be ${nothing.toFixed(3)}.`
        : 'No finite loss: a pair that was never counted has probability 0. Try “Add 1” above.';
  }

  drawMap(symbols, table) {
    const n = symbols.length;
    const c = 16;
    this.map.setAttribute('viewBox', `0 0 ${(n + 1) * c + 2} ${(n + 1) * c + 2}`);
    this.map.setAttribute('aria-label', `The table of counts as a grid of ${n} by ${n} cells. The row of ${spoken(this.state.look)} is marked. Its values are listed beside the grid.`);
    const parts = [svg('rect', { class: 'ground', x: c, y: c, width: n * c, height: n * c })];
    symbols.forEach((s, i) => {
      const lit = s === this.state.look;
      parts.push(svg('text', { x: c / 2, y: c * (i + 1) + 12, ...(lit ? { class: 'lit' } : {}) }, shown(s)));
      parts.push(svg('text', { x: c * (i + 1) + c / 2, y: 12 }, shown(s)));
      const probs = nextProbs(table, s, this.state.add, symbols) ?? [];
      probs.forEach((p, j) => { if (p > 0) parts.push(svg('rect', { class: 'cell', x: c * (j + 1) + 0.5, y: c * (i + 1) + 0.5, width: c - 1, height: c - 1, 'fill-opacity': Math.min(1, 0.08 + Math.sqrt(p) * 0.92).toFixed(2) })); });
    });
    const at = symbols.indexOf(this.state.look);
    parts.push(svg('rect', { class: 'frame', x: c, y: c * (at + 1), width: n * c, height: c }));
    this.map.replaceChildren(...parts);
  }
}

/* ---------- flow: one-name-from-a-table ---------- */

const MOST = 12; // letters shown one by one

function oneName(input) {
  const state = input ? JSON.parse(input) : { source: 'ours', mine: '', add: 0, seed: 3 };
  const { names, symbols, table } = modelOf(state);
  if (!names.length) throw Object.assign(new Error('Type at least one word in the list above first.'), { notReady: true });
  const roll = dice(state.seed);
  const turns = [];
  let before = '.';
  let out = '';
  while (turns.length < MOST) {
    const probs = nextProbs(table, before, state.add, symbols);
    const r = roll();
    const at = pick(probs, r);
    turns.push({ before, out, probs, r, at, letter: symbols[at] });
    if (symbols[at] === '.') break;
    out += symbols[at];
    before = symbols[at];
  }
  const ended = turns.at(-1).letter === '.';

  /** The line from 0 to 1, cut into slices. `hit`: the number has fallen. */
  const line = ({ before: from, out: written, probs, r, at }, hit) => (layer, api) => {
    const x0 = api.narrow ? 14 : 40;
    const w = api.W - 2 * x0;
    const y = 128;
    api.text('written', x0, 32, written + (hit ? (symbols[at] === '.' ? '•' : symbols[at]) : ''), { mono: true, size: 22, on: hit, k: 'name' });
    api.text('row', x0, 64, from === '.' ? 'row • (start)' : `row ${from}`, { muted: true });
    let edge = 0;
    probs.forEach((p, i) => {
      if (!p) return;
      const wide = p * w;
      api.h('rect', { 'data-id': `s-${symbols[i]}`, class: `nm-slice${hit && i === at ? ' nm-hit' : ''}`, x: x0 + edge * w, y, width: wide, height: 34 });
      if (wide >= 13 || (hit && i === at)) api.text(`l-${symbols[i]}`, x0 + (edge + p / 2) * w, y + 54, shown(symbols[i]), { mono: true, anchor: 'middle', on: hit && i === at });
      edge += p;
    });
    api.text('zero', x0, y + 80, '0', { muted: true });
    api.text('one', x0 + w, y + 80, '1', { muted: true, anchor: 'end' });
    const nx = x0 + r * w;
    api.h('line', { 'data-id': 'needle', class: 'nm-needle', x1: nx, x2: nx, y1: y - 14, y2: y + 34 });
    api.text('r', Math.min(x0 + w - 24, Math.max(x0 + 24, nx)), y - 22, r.toFixed(3), { anchor: 'middle', k: 'number' });
  };
  const top = (probs) => Object.fromEntries(symbols.map((s, i) => [s, probs[i]]).filter(([, p]) => p > 0).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([s, p]) => [s, percent(p)]));

  const first = turns[0];
  const steps = [
    { caption: 'Start on the dot. Its row says how names begin.', why: 'Each slice is as wide as its probability. Narrow slices have no label.', render: line(first, false), data: { number: first.r.toFixed(3), row: top(first.probs) } },
    ...turns.map((t, i) => ({
      caption: t.letter === '.' ? `${t.r.toFixed(3)} falls in the slice of the dot. The name is finished.` : `${t.r.toFixed(3)} falls in the slice of “${t.letter}”. Write it.`,
      why: t.letter === '.' ? '' : `That slice has ${percent(t.probs[t.at])}.${i ? ` Next, the row of “${t.letter}”.` : ''}`,
      render: line(t, true),
      data: { name: t.out + (t.letter === '.' ? '' : t.letter), number: t.r.toFixed(3), row: top(t.probs) },
      ...(i === 1 ? { ask: { q: `The model has just written “${t.before}”. Which row does it look up now?`, kind: 'text', accept: t.before, reveal: `The row of “${t.before}”, and nothing else. The number then picks a slice.` } } : {}),
    })),
  ];
  if (!ended) {
    const last = turns.at(-1);
    steps.push({ caption: `${MOST} letters and no dot yet. We stop watching here.`, why: 'The model does not know how long the name already is.', render: line(last, true), data: { name: out } });
  }
  return { height: 230, steps };
}

if (!customElements.get('name-maker')) customElements.define('name-maker', NameMaker);
window.LA.flows.register('one-name-from-a-table', oneName);
