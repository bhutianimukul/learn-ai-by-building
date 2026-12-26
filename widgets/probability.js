// "Probability" lesson: the <prob-table> and the flow "count-to-draw".
// The logic is a port of code/_lib/word_counts.py. If that file changes, change this copy too.
// No model runs here. Everything is computed from the counts, the question and the r the reader sets.

/* ---------- logic ---------- */

const FIRSTS = ['the', 'a'];
const WORDS = ['cat', 'dog', 'door'];
const START = [[6, 2, 4], [2, 5, 1]];

const sum = (list) => list.reduce((a, b) => a + b, 0);

/** Divide every number by the total. null when there is nothing to divide by. */
function normalise(counts) {
  const total = sum(counts);
  return total === 0 ? null : counts.map((c) => c / total);
}

/** The index of the outcome whose stretch of the line holds r, or -1 past the end. */
function pick(probs, r) {
  let running = 0;
  for (let i = 0; i < probs.length; i += 1) {
    running += probs[i];
    if (r < running) return i;
  }
  return -1;
}

/** Four questions on one table. Each keeps some cells [row, column] and names the outcomes. */
const VIEWS = {
  the: { button: 'after "the"', asks: 'P(next word | the)', known: 'the first word is "the"', cells: WORDS.map((w, j) => [0, j, w]) },
  a: { button: 'after "a"', asks: 'P(next word | a)', known: 'the first word is "a"', cells: WORDS.map((w, j) => [1, j, w]) },
  cat: { button: 'first word, when "cat" follows', asks: 'P(first word | cat)', known: 'the second word is "cat"', cells: FIRSTS.map((f, i) => [i, 0, f]) },
  all: { button: 'any phrase', asks: 'P(phrase)', known: 'nothing yet', cells: FIRSTS.flatMap((f, i) => WORDS.map((w, j) => [i, j, `${f} ${w}`])) },
};

/** Everything that follows from the reader's choices. */
function answer({ counts, view, r }) {
  const { cells } = VIEWS[view];
  const kept = cells.map(([i, j]) => counts[i][j]);
  const probs = normalise(kept);
  let running = 0;
  const ends = probs ? probs.map((p) => { running += p; return running; }) : null;
  return { names: cells.map((c) => c[2]), kept, total: sum(kept), probs, ends, picked: probs ? pick(probs, r) : -1 };
}

/** A small seeded random number generator (mulberry32), so that a draw can be repeated. */
function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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
const three = (x) => String(Math.round(x * 1000) / 1000);
const NOTHING = 'No phrase fits what you know, so there is nothing to divide by. Raise a count.';

const CSS = `
.part > prob-table { max-width: var(--wide); clear: right; }
prob-table { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
prob-table section { padding: var(--box); }
prob-table section + section { border-top: 1px solid var(--line); }
prob-table p { margin: 0; }
prob-table .pt-label { display: block; margin: 0 0 .4rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
prob-table .pt-grid { display: grid; grid-template-columns: 3rem repeat(3, minmax(0, 7rem)); gap: .5rem; align-items: center; }
prob-table .pt-grid > span { font: 500 .9375rem/1.4 var(--mono); }
prob-table .pt-grid input { width: 100%; min-width: 0; }
prob-table .pt-grid input.kept { border-color: var(--accent); }
prob-table .pt-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
prob-table .btn[aria-pressed=true] { border-color: var(--text); background: var(--line); }
prob-table .pt-row { display: grid; grid-template-columns: 5.5rem minmax(0, 1fr) 7.5rem; gap: .25rem .75rem; align-items: center; margin-top: .5rem; font-size: .9375rem; line-height: 1.4; }
prob-table .pt-row > :first-child { font-family: var(--mono); }
prob-table .pt-track { height: .75rem; border-radius: 4px; background: var(--bg); overflow: hidden; }
prob-table .pt-fill { height: 100%; background: var(--muted); }
prob-table .is-picked .pt-fill { background: var(--accent); }
prob-table .pt-sum { margin-top: .75rem; color: var(--muted); font-size: .9375rem; }
prob-table .pt-line { position: relative; display: flex; height: 2.25rem; margin-top: 1rem; border: 1px solid var(--control); border-radius: 6px; overflow: hidden; }
prob-table .pt-seg { flex: 0 0 auto; min-width: 0; overflow: hidden; white-space: nowrap; border-right: 1px solid var(--control); padding: .4rem 0 0 .4rem; box-sizing: border-box; font: 400 .8125rem/1.5 var(--mono); }
prob-table .pt-seg:last-of-type { border-right: 0; }
prob-table .pt-seg.is-picked { background: var(--line); color: var(--accent); }
prob-table .pt-mark { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: var(--accent); }
prob-table input[type=range] { display: block; width: 100%; margin: .75rem 0 .25rem; min-height: 2rem; }
prob-table .pt-out { margin: .5rem 0 1rem; }
.pt-segment { fill: #1c1c1e; stroke: var(--control, #6b6962); stroke-width: 1.25; }
.pt-segment.on { stroke: var(--accent, #e6c36a); stroke-width: 2; }`;
if (!document.getElementById('prob-table-css')) document.head.append(h('style', { id: 'prob-table-css' }, CSS));

class ProbTable extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    const uid = `pt-${Math.random().toString(36).slice(2, 8)}`;
    this.seed = 0;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = { counts: START.map((row) => [...row]), view: 'the', r: 0.6 };

    this.fields = START.map((row, i) => row.map((_, j) => h('input', {
      type: 'number', min: 0, max: 99, step: 1, inputmode: 'numeric', 'aria-label': `Count of "${FIRSTS[i]} ${WORDS[j]}"`,
      oninput: (e) => {
        const n = Number(e.target.value);
        if (e.target.value === '' || !Number.isInteger(n) || n < 0 || n > 99) return;
        this.state.counts[i][j] = n;
        this.changed();
      },
      onblur: (e) => { e.target.value = this.state.counts[i][j]; },
    })));
    this.viewButtons = Object.entries(VIEWS).map(([key, { button }]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state.view = key; this.changed(); } }, button);
      b.view = key;
      return b;
    });
    this.rows = h('div');
    this.total = h('p', { class: 'pt-sum', role: 'status' });
    this.line = h('div', { class: 'pt-line', 'aria-hidden': 'true' });
    this.slider = h('input', { id: `${uid}-r`, type: 'range', min: 0, max: 0.999, step: 0.001, oninput: () => { this.state.r = Number(this.slider.value); this.changed(); } });
    this.landed = h('p', { class: 'pt-out', role: 'status' });
    this.drawn = h('p', { class: 'pt-out', role: 'status' });
    this.drawButton = h('button', { type: 'button', class: 'btn primary', onclick: () => this.drawMany() }, 'Draw 1,000');

    this.append(
      h('section', { 'aria-label': 'The counts' },
        h('span', { class: 'pt-label' }, 'How often each phrase appears. You can change the counts.'),
        h('div', { class: 'pt-grid' },
          h('span'), ...WORDS.map((w) => h('span', {}, w)),
          ...this.fields.flatMap((row, i) => [h('span', {}, FIRSTS[i]), ...row])),
        h('button', { type: 'button', class: 'btn ghost', style: 'margin-top:.75rem', onclick: () => this.reset() }, 'Reset the counts')),
      h('section', { 'aria-label': 'The question' },
        h('span', { class: 'pt-label' }, 'What do you want to know?'),
        h('div', { class: 'pt-buttons', role: 'group', 'aria-label': 'Question' }, ...this.viewButtons),
        this.rows, this.total),
      h('section', { 'aria-label': 'The draw' },
        h('label', { class: 'pt-label', for: this.slider.id }, 'r, a random number between 0 and 1. Here you choose it.'),
        this.slider, this.line, this.landed, this.drawButton, this.drawn));
    this.fill();
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  fill() {
    this.fields.forEach((row, i) => row.forEach((field, j) => { field.value = this.state.counts[i][j]; }));
    this.slider.value = this.state.r;
  }

  reset() {
    this.state.counts = START.map((row) => [...row]);
    this.fill();
    this.changed();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { view, r } = this.state;
    const { names, kept, total, probs, picked } = answer(this.state);
    const inView = new Set(VIEWS[view].cells.map(([i, j]) => `${i}-${j}`));
    this.fields.forEach((row, i) => row.forEach((field, j) => field.classList.toggle('kept', inView.has(`${i}-${j}`))));
    this.viewButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.view === view)));
    this.rows.replaceChildren(...names.map((name, k) => h('div', { class: `pt-row${k === picked ? ' is-picked' : ''}` },
      h('span', {}, name),
      h('div', { class: 'pt-track', 'aria-hidden': 'true' }, h('div', { class: 'pt-fill', style: `width:${probs ? probs[k] * 100 : 0}%` })),
      h('span', {}, probs ? `${kept[k]} ÷ ${total} = ${three(probs[k])}` : `${kept[k]} ÷ 0`))));
    this.total.textContent = probs ? `${VIEWS[view].asks}. What you know: ${VIEWS[view].known}. The bars add up to 1.` : NOTHING;
    this.drawButton.disabled = !probs;
    this.drawn.textContent = '';
    if (!probs) { this.line.replaceChildren(); this.landed.textContent = ''; return; }
    this.line.replaceChildren(
      ...names.map((name, k) => h('span', { class: `pt-seg${k === picked ? ' is-picked' : ''}`, style: `width:${probs[k] * 100}%${probs[k] < 0.02 ? ';padding:0;border:0' : ''}` }, probs[k] >= 0.12 ? name : '')),
      h('span', { class: 'pt-mark', style: `left:${r * 100}%` }));
    this.landed.textContent = `r = ${r.toFixed(3)} lands on "${names[picked]}".`;
  }

  drawMany() {
    const { names, probs } = answer(this.state);
    this.seed += 1;
    const random = seeded(this.seed);
    const tally = names.map(() => 0);
    const last = probs.findLastIndex((p) => p > 0); // only for rounding: the total can end a hair below 1
    for (let i = 0; i < 1000; i += 1) {
      const at = pick(probs, random());
      tally[at < 0 ? last : at] += 1;
    }
    this.drawn.textContent = `1,000 draws: ${names.map((name, k) => `${name} ${tally[k]} (expected ${Math.round(probs[k] * 1000)})`).join(', ')}.`;
  }
}

/* ---------- flow: count-to-draw ---------- */

function countToDraw(input) {
  const state = input ? JSON.parse(input) : { counts: START, view: 'the', r: 0.6 };
  const { counts, view, r } = state;
  const { names, kept, total, probs, ends, picked } = answer(state);
  if (!probs) throw Object.assign(new Error(NOTHING), { notReady: true });
  const inView = new Map(VIEWS[view].cells.map(([i, j], k) => [`${i}-${j}`, k]));

  /** The table. Kept cells have the same id in every step, so they stay in place while their number changes. */
  const table = (api, { only = false, label = (c) => String(c), k = null } = {}) => {
    const [x0, w, gap] = api.narrow ? [48, 96, 6] : [150, 150, 14];
    WORDS.forEach((word, j) => api.text(`col-${j}`, x0 + j * (w + gap) + w / 2, 24, word, { anchor: 'middle', muted: true }));
    FIRSTS.forEach((first, i) => {
      const y = 38 + i * 60;
      api.text(`row-${i}`, x0 - 12, y + 29, first, { anchor: 'end', muted: true });
      WORDS.forEach((_, j) => {
        const at = inView.get(`${i}-${j}`);
        const on = only && at !== undefined;
        api.box(`cell-${i}-${j}`, x0 + j * (w + gap), y, w, 46, on ? label(counts[i][j], at) : String(counts[i][j]), { on, dim: only && !on, k: on || !only ? k : null });
      });
    });
  };
  const line = (api, { mark = false } = {}) => {
    const [x0, width] = api.narrow ? [14, 332] : [60, 600];
    names.forEach((name, i) => {
      const from = i ? ends[i - 1] : 0;
      const on = mark && i === picked;
      api.h('rect', { 'data-id': `seg-${i}`, class: `pt-segment${on ? ' on' : ''}`, x: x0 + from * width, y: 44, width: Math.max(probs[i] * width, 0), height: 40 });
      if (probs[i] >= 0.14) api.text(`seg-name-${i}`, x0 + (from + probs[i] / 2) * width, 69, name, { anchor: 'middle', on });
      const [cx, cy] = api.narrow ? [x0, 142 + i * 22] : [x0 + (i % 3) * 200, 142 + Math.floor(i / 3) * 24];
      api.text(`range-${i}`, cx, cy, `${name}: ${three(from)} to ${three(ends[i])}`, { muted: !on, on, k: 'stretches' });
    });
    api.text('zero', x0, 104, '0', { muted: true });
    api.text('one', x0 + width, 104, '1', { anchor: 'end', muted: true });
    if (mark) {
      const x = x0 + r * width;
      api.arrow('r', x, 14, x, 42, { on: true });
      api.text('r-name', Math.min(Math.max(x + 8, x0), x0 + width - 64), 18, `r = ${three(r)}`, { on: true, k: 'r' });
    }
  };
  const height = 210;
  const share = names.map((name, i) => `${name} ${three(probs[i])}`).join(', ');
  // Outcomes with the same name do not exist in any view, so a name is a safe answer.
  return {
    height,
    steps: [
      { caption: `${sum(counts.flat())} phrases, counted.`, why: 'Each box is how often one phrase appeared.', render: (layer, api) => table(api, { k: 'counts' }), data: { counts: { the: counts[0], a: counts[1] } } },
      { caption: `Keep the boxes that fit what you know: ${VIEWS[view].known}.`, why: 'This is what "given" means: a filter.', render: (layer, api) => table(api, { only: true, k: 'kept' }), data: { kept },
        ask: { q: `You want ${VIEWS[view].asks}. How many phrases are left after the filter?`, kind: 'number', accept: total, reveal: `${kept.join(' + ')} = ${total}. This is the number to divide by.` } },
      { caption: `Divide each by ${total}. Now they add up to 1.`, why: share, render: (layer, api) => table(api, { only: true, label: (c, at) => three(probs[at]), k: 'probabilities' }), data: { probabilities: probs.map((p) => Number(three(p))) } },
      { caption: 'Lay them end to end on a line from 0 to 1.', why: 'A likelier outcome owns a longer stretch.', render: (layer, api) => line(api), data: { stretches: names.map((name, i) => `${name} ends at ${three(ends[i])}`) } },
      { caption: `r = ${three(r)} lands on "${names[picked]}". That is the pick.`, why: 'Another r may pick another outcome. The stretches stay the same.', render: (layer, api) => line(api, { mark: true }), data: { r, stretches: names.map((name, i) => `${name} ends at ${three(ends[i])}`) },
        ask: { q: `The random number r is ${three(r)}. Which one is picked?`, choices: names, accept: names[picked], reveal: `It is the first stretch that ends after ${three(r)}.` } },
    ],
  };
}

if (!customElements.get('prob-table')) customElements.define('prob-table', ProbTable);
window.LA.flows.register('count-to-draw', countToDraw);
