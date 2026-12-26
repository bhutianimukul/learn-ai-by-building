// "Assembling a GPT": the <gpt-frame> and the flow "text-through-a-gpt".
// The model is new (random numbers) and runs here, in the page. Its arithmetic is in gpt-logic.js.
import { addStyle, h, num } from './attention-logic.js';
import { count, encode, forward, newGpt, softmax, SYMBOLS } from './gpt-logic.js';

const START = { text: 'mi', d: 12, layers: 2 };
const LONGEST = 11;
const big = (n) => n.toLocaleString('en-US');
const model = ({ d, layers }) => newGpt({ d, layers });

class GptFrame extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = { ...START };
    this.classList.add('al-board');
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const pick = (key, value, label) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.setup[key] = value; this.changed(); } }, label);
      this.syncs.push(() => b.setAttribute('aria-pressed', String(this.setup[key] === value)));
      return b;
    };
    this.field = h('input', { id: 'gpt-frame-text', type: 'text', maxlength: LONGEST, value: START.text, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: () => this.typed() });
    this.note = h('p', { class: 'al-label', role: 'status' });
    this.rows = h('tbody', {});
    this.facts = h('ul', { class: 'al-facts' });
    this.append(
      h('label', { class: 'al-label', for: 'gpt-frame-text' }, `Letters so far, at most ${LONGEST}`),
      this.field,
      this.note,
      h('p', { class: 'al-label' }, 'Numbers per symbol (d)'),
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'Numbers per symbol' }, ...[12, 24, 48].map((v) => pick('d', v, String(v)))),
      h('p', { class: 'al-label' }, 'Blocks'),
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'Blocks' }, ...[1, 2, 3, 4].map((v) => pick('layers', v, String(v)))),
      h('table', { class: 'gf-table' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Step'), h('th', { scope: 'col' }, 'Shape out'), h('th', { scope: 'col' }, 'Trained numbers'))), this.rows),
      this.facts,
    );
    this.draw();
  }

  get value() { return this.setup ? JSON.stringify(this.setup) : undefined; }

  typed() {
    const raw = this.field.value.toLowerCase();
    const known = [...raw].filter((c) => c !== '.' && SYMBOLS.includes(c)).join('');
    this.note.textContent = known === raw ? '' : `This model knows only: ${SYMBOLS.slice(1).join(' ')}. The rest is left out.`;
    this.setup.text = known;
    this.changed();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((f) => f());
    const { text, d, layers } = this.setup;
    const m = model(this.setup);
    const ids = encode(`.${text}`);
    const T = ids.length;
    const probs = softmax(forward(m, ids).scores.at(-1));
    const order = probs.map((p, i) => [p, SYMBOLS[i]]).sort((a, b) => b[0] - a[0]);
    const attention = 4 * d * d;
    const neurons = 2 * 4 * d * d;
    const line = (name, shape, n) => h('tr', {}, h('td', {}, name), h('td', { class: 'gf-num' }, shape), h('td', { class: 'gf-num' }, n ? big(n) : '–'));
    this.rows.replaceChildren(
      line('Symbols → ids', `(${T})`, 0),
      line('Rows of E', `(${T}, ${d})`, 20 * d),
      line('+ rows of P', `(${T}, ${d})`, 12 * d),
      ...m.blocks.flatMap((_, i) => [line(`Block ${i + 1}: attention`, `(${T}, ${d})`, attention), line(`Block ${i + 1}: feed-forward`, `(${T}, ${d})`, neurons)]),
      line('Final norm', `(${T}, ${d})`, 0),
      line('Scores, with U', `(${T}, 20)`, 20 * d),
    );
    this.facts.replaceChildren(
      h('li', {}, `${big(count(m))} trained numbers in all`),
      h('li', {}, `After “.${text}” it finds “${order[0][1]}” most likely (${num(100 * order[0][0], 1)}%) and “${order[19][1]}” least (${num(100 * order[19][0], 1)}%)`),
      h('li', { class: 'gf-quiet' }, 'Random numbers, nothing learned yet. A blind guess is 5% for each symbol.'),
    );
  }
}

/* ---------- flow: text-through-a-gpt ---------- */

function throughGpt(input) {
  const setup = input ? JSON.parse(input) : START;
  const m = model(setup);
  const text = `.${setup.text}`;
  const ids = encode(text);
  const T = ids.length;
  const { d } = setup;
  const run = forward(m, ids);
  const probs = softmax(run.scores.at(-1));
  const best = probs.indexOf(Math.max(...probs));
  const lastSymbol = text.at(-1);
  const first3 = (row) => `${row.slice(0, 3).map((v) => num(v)).join('  ')} …`;
  const stages = [
    { name: `“${text}”`, row: `ids ${ids.length > 5 ? `… ${ids.slice(-4).join(' ')}` : ids.join(' ')}`, caption: `${T} ${T === 1 ? 'symbol becomes 1 number' : `symbols become ${T} numbers`}.`, why: 'Each symbol has a fixed id from 0 to 19.', shape: `(${T})` },
    { name: 'row of E', row: first3(m.E[ids.at(-1)]), caption: `Each id picks its row in E: ${d} numbers.`, why: `The picture follows the last symbol, “${lastSymbol}”.`, shape: `(${T}, ${d})` },
    { name: '+ row of P', row: first3(run.embedded.at(-1)), caption: 'The row of its place is added.', why: `“${lastSymbol}” stands at place ${T - 1}, counting from 0.`, shape: `(${T}, ${d})` },
    ...run.trail.map((step, i) => ({ name: `block ${i + 1}`, row: first3(step.out.at(-1)), caption: `Block ${i + 1}: attention adds, then feed-forward adds.`, why: 'Attention lets it look at the symbols before it. The shape stays.', shape: `(${T}, ${d})` })),
    { name: 'final norm', row: first3(run.last.at(-1)), caption: 'One last norm sets the size of every row.', shape: `(${T}, ${d})` },
    { name: 'scores', row: first3(run.scores.at(-1)), caption: 'The row is compared with all 20 rows of U.', why: 'One dot product per symbol. Every row gets its own 20 scores.', shape: `(${T}, 20)`,
      ask: { q: `${T} ${T === 1 ? 'row goes' : 'rows go'} in, ${d} numbers each. How many scores come out in all?`, kind: 'number', accept: T * 20, reveal: `${T} × 20 = ${T * 20}. One row of 20 per symbol.` } },
    { name: 'softmax', row: `${SYMBOLS[best]}: ${num(100 * probs[best], 1)}%`, caption: `Softmax: “${SYMBOLS[best]}” is most likely, with ${num(100 * probs[best], 1)}%.`, why: 'An untrained model. Blind guessing would be 5%.', shape: `(${T}, 20)` },
  ];
  const draw = (at) => (layer, api) => {
    const [x0, w1, w2, w3] = api.narrow ? [4, 90, 166, 84] : [60, 150, 290, 140];
    api.text('head-a', x0 + w1 / 2, 14, 'step', { anchor: 'middle', muted: true, size: 13 });
    api.text('head-b', x0 + w1 + 6 + w2 / 2, 14, `last symbol, “${lastSymbol}”`, { anchor: 'middle', muted: true, size: 13 });
    api.text('head-c', x0 + w1 + w2 + 12 + w3 / 2, 14, 'shape', { anchor: 'middle', muted: true, size: 13 });
    stages.slice(0, at + 1).forEach((s, i) => {
      const y = 24 + i * 42;
      api.box(`name-${i}`, x0, y, w1, 36, s.name.length > 11 ? `${s.name.slice(0, 9)}…” ` : s.name, { size: 13, on: i === at, k: null });
      api.box(`row-${i}`, x0 + w1 + 6, y, w2, 36, s.row, { mono: true, size: 12, on: i === at, k: null });
      api.box(`shape-${i}`, x0 + w1 + w2 + 12, y, w3, 36, s.shape, { mono: true, size: 13, on: i === at, k: null });
    });
  };
  return {
    height: 30 + stages.length * 42,
    steps: stages.map((s, i) => ({ caption: s.caption, why: s.why, ask: s.ask, render: draw(i), data: { shape: s.shape } })),
  };
}

addStyle();
if (!document.getElementById('gpt-frame-css')) {
  document.head.append(h('style', { id: 'gpt-frame-css' }, `
.part > gpt-frame { max-width: var(--wide); clear: right; }
gpt-frame input[type=text] { width: 100%; max-width: 16rem; min-height: 2.75rem; margin: .25rem 0 .5rem; font: 1rem var(--mono); }
gpt-frame .gf-table { width: 100%; margin: 0 0 1rem; border-collapse: collapse; font-size: .875rem; }
gpt-frame .gf-table th, gpt-frame .gf-table td { padding: .3rem .4rem; border-bottom: 1px solid var(--line); text-align: left; }
gpt-frame .gf-table .gf-num { font-family: var(--mono); font-variant-numeric: tabular-nums; white-space: nowrap; }
gpt-frame .gf-quiet { color: var(--muted); font-size: .875rem; }`));
}
if (!customElements.get('gpt-frame')) customElements.define('gpt-frame', GptFrame);
window.LA.flows.register('text-through-a-gpt', throughGpt);
