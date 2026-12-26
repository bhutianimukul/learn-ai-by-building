// "Perplexity" lesson: the <ppl-desk> and the flow "one-name-one-number".
// dice, makeNames, countTable and nextProbs are copied from code/_lib/names_lab.py (here a table may also look 0 letters
// back). If that file changes, change this copy too. Everything shown is computed from the reader's choices.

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
const NAMES = makeNames(1000);
const TRAIN = NAMES.slice(0, 800);
const HELD = NAMES.slice(800);
const SYMBOLS = ['.', ...[...new Set(NAMES.join(''))].sort()];

/** [letters before, letter that came] for each letter of the name and for its end. */
function follows(name, back) {
  const text = `${'.'.repeat(back)}${name}.`;
  return Array.from({ length: name.length + 1 }, (_, i) => [text.slice(i, i + back), text[i + back]]);
}
function countTable(names, back) {
  const table = {};
  for (const name of names) for (const [before, after] of follows(name, back)) {
    const row = (table[before] ??= {});
    row[after] = (row[after] ?? 0) + 1;
  }
  return table;
}
/** The probability of one symbol. An empty row with nothing added gives 0. */
function probOf(table, before, after, add) {
  const row = table[before] ?? {};
  const total = Object.values(row).reduce((a, b) => a + b, 0) + add * SYMBOLS.length;
  return total ? ((row[after] ?? 0) + add) / total : 0;
}
const given = (table, back, add, names) => names.flatMap((name) => follows(name, back).map(([before, after]) => (table ? probOf(table, before, after, add) : 1 / SYMBOLS.length)));
const perplexity = (probs) => Math.exp(probs.reduce((total, p) => total + (p ? -Math.log(p) : Infinity), 0) / probs.length);

/* ---------- logic: end ---------- */

const MODELS = [['nothing', 'Knows nothing', 0], ['0', 'Letters only', 0], ['1', '1 letter back', 1], ['2', '2 letters back', 2], ['3', '3 letters back', 3]]
  .map(([key, label, back]) => ({ key, label, back, table: key === 'nothing' ? null : countTable(TRAIN, back) }));
const modelOf = (key) => MODELS.find((m) => m.key === key);
const ADDS = [0, 0.001, 0.01, 0.05, 0.1, 0.5, 1, 10];
/** Only the 19 letters of our names. */
const cleaned = (text) => [...text.toLowerCase()].filter((s) => s !== '.' && SYMBOLS.includes(s)).join('').slice(0, 12);
const shown = (s) => (s === '.' ? '•' : s);
const percent = (p) => (p > 0 && p < 0.001 ? '<0.1%' : `${(p * 100).toFixed(p < 0.1 ? 1 : 0)}%`);
const many = (v) => (Number.isFinite(v) ? (v >= 1000 ? Math.round(v).toLocaleString('en') : v.toFixed(v < 100 ? 2 : 0)) : 'no limit');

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

const CSS = `
.part > ppl-desk { max-width: var(--wide); clear: right; }
ppl-desk { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
ppl-desk section { padding: var(--box); }
ppl-desk section + section { border-top: 1px solid var(--line); }
ppl-desk p { margin: 0; }
ppl-desk .pd-buttons { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; }
ppl-desk .btn[aria-pressed=true] { border-color: var(--text); background: var(--line); }
ppl-desk .pd-label { display: block; margin-bottom: .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
ppl-desk .pd-quiet { color: var(--muted); font-size: .9375rem; line-height: 1.5; }
ppl-desk input[type=text] { max-width: 16rem; }
ppl-desk input[type=range] { width: 100%; max-width: 20rem; }
ppl-desk .pd-chips { margin-top: .9rem; display: flex; flex-wrap: wrap; gap: .4rem; }
ppl-desk .pd-chip { padding: .25rem .55rem; border: 1px solid var(--line); border-radius: 6px; font: 400 .875rem/1.5 var(--mono); }
ppl-desk .pd-chip.bad { border-color: var(--bad); color: var(--bad); }
ppl-desk .pd-doors { display: flex; flex-wrap: wrap; gap: .3rem; margin: .9rem 0 .5rem; min-height: 1.6rem; }
ppl-desk .pd-doors i { width: 1rem; height: 1.6rem; border-radius: 3px 3px 0 0; background: var(--control); }
ppl-desk .pd-row { display: grid; grid-template-columns: 8.5rem minmax(0, 1fr) 4.5rem; gap: .6rem; align-items: center; font-size: .9375rem; line-height: 1.8; }
ppl-desk .pd-row i { display: block; height: .7rem; min-width: 1px; border-radius: 2px; background: var(--control); }
ppl-desk .pd-row.now i { background: var(--accent); }
ppl-desk .pd-row span:last-child { text-align: right; font-family: var(--mono); }
.pd-bar { fill: var(--control); }`;

class PplDesk extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('ppl-desk-css')) document.head.append(h('style', { id: 'ppl-desk-css' }, CSS));
    const uid = `pd-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = { model: '1', add: 3, typed: 'vime' };
    this.choices = MODELS.map(({ key, label }) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state.model = key; this.changed(); } }, label);
      b.sync = () => b.setAttribute('aria-pressed', String(this.state.model === key));
      return b;
    });
    this.slider = h('input', { id: `${uid}-add`, type: 'range', min: 0, max: ADDS.length - 1, step: 1, value: 3, oninput: () => { this.state.add = Number(this.slider.value); this.changed(); } });
    this.addLabel = h('label', { class: 'pd-label', for: `${uid}-add`, style: 'margin-top:1rem' });
    this.rows = h('div', { style: 'margin-top:.8rem' });
    this.entry = h('input', { id: `${uid}-typed`, type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', maxlength: 24, oninput: () => { this.state.typed = this.entry.value; this.changed(); } });
    this.entry.value = this.state.typed;
    this.chips = h('div', { class: 'pd-chips' });
    this.doors = h('div', { class: 'pd-doors', 'aria-hidden': 'true' });
    this.verdict = h('p', { role: 'status' });
    this.append(
      h('section', { 'aria-label': 'The model' },
        h('p', { class: 'pd-label' }, 'The model'), h('div', { class: 'pd-buttons' }, ...this.choices), this.addLabel, this.slider),
      h('section', { 'aria-label': 'One name' },
        h('label', { class: 'pd-label', for: `${uid}-typed` }, 'One name (up to 12 letters, • is the end)'), this.entry, this.chips, this.doors, this.verdict),
      h('section', { 'aria-label': 'All held-out names' },
        h('p', { class: 'pd-label' }, 'Perplexity on the 200 held-out names, with this smoothing'), this.rows));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { state } = this;
    const add = ADDS[state.add];
    this.choices.forEach((b) => b.sync());
    this.addLabel.textContent = `Smoothing: ${add} added to every count`;
    this.slider.setAttribute('aria-valuetext', String(add));
    const { table, back } = modelOf(state.model);
    const name = cleaned(state.typed);
    if (name) {
      const probs = given(table, back, add, [name]);
      this.chips.replaceChildren(...[...name, '.'].map((s, i) => h('span', { class: `pd-chip${probs[i] < 0.01 ? ' bad' : ''}` }, `${shown(s)} ${probs[i] ? percent(probs[i]) : '0'}`)));
      const value = perplexity(probs);
      this.doors.replaceChildren(...Array.from({ length: Number.isFinite(value) ? Math.min(60, Math.round(value)) : 0 }, () => h('i')));
      this.verdict.textContent = Number.isFinite(value)
        ? `Perplexity ${many(value)}: as unsure as a choice between ${many(value)} equal doors at every step.${value > 60 ? ' (60 doors are drawn.)' : ''}`
        : 'No finite perplexity: one symbol had probability 0. One zero spoils the whole text.';
    } else {
      this.chips.replaceChildren();
      this.doors.replaceChildren();
      this.verdict.textContent = 'Type a name. Letters that our names do not use are left out.';
    }
    this.rows.replaceChildren(...MODELS.map((m) => {
      const value = perplexity(given(m.table, m.back, add, HELD));
      return h('div', { class: `pd-row${m.key === state.model ? ' now' : ''}` }, h('span', {}, m.label), h('i', { style: `width:${Math.min(100, (value / 20) * 100)}%`, 'aria-hidden': 'true' }), h('span', {}, many(value)));
    }));
  }
}

/* ---------- flow: one-name-one-number ---------- */

function oneNumber(input) {
  const state = input ? JSON.parse(input) : { model: '1', add: 3, typed: 'vime' };
  const { table, back } = modelOf(state.model);
  const name = cleaned(state.typed);
  if (!name) throw Object.assign(new Error('Type a name in the box above first.'), { notReady: true });
  const probs = given(table, back, ADDS[state.add], [name]);
  if (probs.some((p) => !p)) throw Object.assign(new Error('One symbol has probability 0 here, so there is no number to build. Move the smoothing above 0.'), { notReady: true });
  const symbols = [...name, '.'];
  const count = symbols.length;
  const sums = probs.map((_, i) => probs.slice(0, i + 1).reduce((total, p) => total - Math.log(p), 0));
  const top = Math.max(...probs.map((p) => -Math.log(p)));
  const total = sums.at(-1);
  const value = Math.exp(total / count);

  /** Bars of surprise, one for each symbol; `level` draws the average across them. */
  const draw = (done, level) => (layer, api) => {
    const x0 = api.narrow ? 14 : 110;
    const w = api.W - 2 * x0;
    const cell = w / count;
    const base = 196;
    const tall = 130;
    api.text('unit', x0, 22, 'surprise of each symbol, in nats', { muted: true, size: 13 });
    symbols.forEach((s, i) => {
      const cost = -Math.log(probs[i]);
      const high = i < done ? (cost / top) * tall : 1;
      api.h('rect', { 'data-id': `b${i}`, class: 'pd-bar', x: x0 + i * cell + 2, y: base - high, width: cell - 4, height: high, rx: 2 });
      if (i < done) api.text(`v${i}`, x0 + (i + 0.5) * cell, base - high - 6, cost.toFixed(1), { mono: true, size: 11, anchor: 'middle', on: i === done - 1 && !level, k: null });
      api.text(`s${i}`, x0 + (i + 0.5) * cell, base + 20, shown(s), { mono: true, anchor: 'middle', on: i === done - 1 && !level, k: null });
    });
    if (level) {
      const y = base - (total / count / top) * tall;
      api.h('line', { 'data-id': 'level', x1: x0, x2: x0 + w, y1: y, y2: y, stroke: 'var(--accent)', 'stroke-width': 2, 'stroke-dasharray': '5 4' });
    }
    api.text('sum', x0, 252, done ? `total ${sums[done - 1].toFixed(2)}${level ? ` ÷ ${count} = ${(total / count).toFixed(3)}` : ''}` : 'total 0', { mono: true, k: 'total' });
    if (level === 2) api.text('answer', x0, 280, `exp(${(total / count).toFixed(3)}) = ${many(value)}`, { mono: true, on: true, k: 'perplexity' });
  };
  const steps = [
    { caption: `“${name}” and its end: ${count} symbols to predict.`, render: draw(0, 0), data: { total: '0' } },
    ...symbols.map((s, i) => ({
      caption: `${s === '.' ? 'The end' : `“${s}”`} had ${percent(probs[i])}: as rare as 1 in ${many(1 / probs[i])}.`,
      why: `Surprise −log(${probs[i].toPrecision(2)}) = ${(-Math.log(probs[i])).toFixed(2)}.`,
      render: draw(i + 1, 0), data: { total: sums[i].toFixed(2) },
    })),
    { caption: 'Average: divide the total by the number of symbols.', render: draw(count, 1), data: { total: total.toFixed(2) },
      ask: { q: 'By which number do we divide?', kind: 'number', accept: count, reveal: `${name.length} letters and the end: ${count}.` } },
    { caption: `Undo the log: perplexity ${many(value)}.`, why: `As unsure as a choice between ${many(value)} equally likely symbols, each time.`, render: draw(count, 2), data: { total: total.toFixed(2), perplexity: many(value) } },
  ];
  return { height: 295, steps };
}

if (!customElements.get('ppl-desk')) customElements.define('ppl-desk', PplDesk);
window.LA.flows.register('one-name-one-number', oneNumber);
