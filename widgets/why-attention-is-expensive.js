// "Why full attention is expensive" lesson: <attention-bill> and the flow "double-the-text".
// The formulas are those of code/4-architectures/why-attention-is-expensive.py. Nothing is measured here and no model runs.
import { addStyle, h } from './attention-logic.js';

const WIDTH = 4096, HEADS = 32, BYTES = 2;            // Mistral-7B-v0.1, config.json, opened 2026-12-26. 16-bit numbers
const START = { k: 2, whole: true };
const LAST = 10;
const tokensAt = (k) => 256 * 2 ** k;

/** Multiplications of one layer: [through the weights, for pairs]. Row by row, the hidden half is not computed. */
export const layerWork = (n, whole = true, width = WIDTH) => [12 * n * width ** 2, (whole ? 2 * n * n : n * (n + 1)) * width];
/** Bytes of score table held at the same time, in all heads of one layer. */
export const heldBytes = (n, whole = true, heads = HEADS) => (whole ? n * n : n) * heads * BYTES;
export const growth = (n, whole = true, width = WIDTH) => {
  const sum = ([a, b]) => a + b;
  return sum(layerWork(2 * n, whole, width)) / sum(layerWork(n, whole, width));
};

const scale = (x, units) => {
  const [size, name] = units.find(([s]) => x >= s) ?? units.at(-1);
  const v = x / size;
  return `${v.toLocaleString('en-US', { maximumFractionDigits: v < 10 ? 2 : v < 100 ? 1 : 0 })} ${name}`;
};
const count = (x) => scale(x, [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']]);
const bytes = (x) => scale(x, [[1e12, 'TB'], [1e9, 'GB'], [1e6, 'MB'], [1e3, 'KB']]);
const whole = (x) => x.toLocaleString('en-US');

class AttentionBill extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = { ...START };
    this.classList.add('al-board');
    const uid = `ab-${Math.random().toString(36).slice(2, 8)}`;
    this.slider = h('input', { type: 'range', id: uid, min: 0, max: LAST, step: 1, value: START.k });
    // The flow follows this element's own event only, not the one of the slider inside it.
    for (const type of ['input', 'change']) this.slider.addEventListener(type, (e) => { e.stopPropagation(); this.setup.k = Number(this.slider.value); this.changed(); });
    this.length = h('output', { for: uid });
    this.picks = [[true, 'Kept whole'], [false, 'One row at a time']].map(([value, label]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.setup.whole = value; this.changed(); } }, label);
      b.sync = () => b.setAttribute('aria-pressed', String(this.setup.whole === value));
      return b;
    });
    this.bars = ['For tokens (weights)', 'For pairs (attention)'].map((label) => {
      const value = h('span', { class: 'ab-value' });
      const fill = h('span', { class: 'ab-fill' });
      return { value, fill, node: h('div', { class: 'ab-row' }, h('span', {}, label), value, h('span', { class: 'ab-track', 'aria-hidden': 'true' }, fill)) };
    });
    this.facts = h('ul', { class: 'al-facts', role: 'status' });
    this.append(
      h('p', {}, h('label', { class: 'al-label', for: uid }, 'Length of the text: '), this.length),
      this.slider,
      h('p', { class: 'al-label' }, 'The table of scores'),
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'The table of scores' }, ...this.picks),
      h('p', { class: 'al-label' }, 'Multiplications in one layer'),
      ...this.bars.map((b) => b.node),
      this.facts,
    );
    this.draw();
  }

  get value() { return this.setup ? JSON.stringify(this.setup) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const n = tokensAt(this.setup.k), keep = this.setup.whole;
    const work = layerWork(n, keep), total = work[0] + work[1];
    this.length.textContent = `${whole(n)} tokens`;
    this.slider.setAttribute('aria-valuetext', `${whole(n)} tokens`);
    this.picks.forEach((b) => b.sync());
    this.bars.forEach((bar, i) => {
      bar.value.textContent = `${count(work[i])} · ${Math.round((100 * work[i]) / total)}%`;
      bar.fill.style.width = `${(100 * work[i]) / total}%`;
    });
    this.facts.replaceChildren(
      h('li', {}, `Twice this text costs ${growth(n, keep).toFixed(2)} times the work`),
      h('li', {}, `Table held in memory, 32 heads: ${bytes(heldBytes(n, keep))}`),
      h('li', {}, `For twice this text: ${bytes(heldBytes(2 * n, keep))}`),
    );
  }
}

/* ---------- flow: double-the-text ---------- */

function doubleTheText(input) {
  const { k, whole: keep } = input ? JSON.parse(input) : START;
  const n = tokensAt(k), two = 2 * n, S = 74;
  const [t1, p1] = layerWork(n, keep), [t2, p2] = layerWork(two, keep);
  const plain = { k: null };
  // stage 1: tokens. 2: table. 3: twice as many tokens. 4: four tables. 5: work. 6: memory
  const draw = (stage) => (layer, api) => {
    const left = api.narrow ? 14 : 150, x = left + 40, y = 20;
    const strip = stage === 6 && !keep;
    api.box('tok-a', left, y, 24, S - 4, '', { ...plain, on: stage === 1 });
    if (stage > 2) api.box('tok-b', left, y + S, 24, S - 4, '', { ...plain, on: stage === 3 });
    if (stage > 1 && !strip) api.box('cell-0', x, y, S - 4, S - 4, stage > 3 ? '1' : 'n × n', { ...plain, on: stage === 2, size: 14 });
    if (stage > 3 && !strip) [[1, 0], [0, 1], [1, 1]].forEach(([c, r], i) => api.box(`cell-${i + 1}`, x + c * S, y + r * S, S - 4, S - 4, String(i + 2), { ...plain, on: stage === 4 || stage === 6, size: 14 }));
    if (strip) api.box('row', x, y + S - 12, 2 * S - 4, 18, '', { ...plain, on: true });
    const lines = {
      1: [`n = ${whole(n)} tokens`, `weights: ${count(t1)} multiplications`],
      2: [`${count(n * n)} cells in each head`, `pairs: ${count(p1)} multiplications`],
      3: [`2n = ${whole(two)} tokens`, `weights: ${count(t2)}, 2 times`],
      4: [`${count(two * two)} cells in each head`, '2 times as high, 2 times as wide'],
      5: [`pairs: ${count(p2)}, ${(p2 / p1).toFixed(2)} times`, `all work: ${growth(n, keep).toFixed(2)} times`],
      6: keep ? [`held for n: ${bytes(heldBytes(n))}`, `held for 2n: ${bytes(heldBytes(two))}`] : ['only one row is in memory', `for 2n: ${bytes(heldBytes(two, false))}, not ${bytes(heldBytes(two))}`],
    }[stage];
    lines.forEach((line, i) => api.text(`line-${i}`, api.narrow ? 14 : 370, api.narrow ? 196 + i * 26 : 70 + i * 30, line, { size: 15, k: null, muted: i > 0 }));
  };
  return {
    height: 250,
    steps: [
      { caption: `${whole(n)} tokens go through the weights, each one alone.`, why: 'Work per token.', render: draw(1), data: { tokens: n } },
      { caption: 'Then every query meets every key.', why: keep ? 'A table with one cell for each pair.' : 'You chose one row at a time, so the hidden half is not computed.', render: draw(2), data: { 'cells per head': n * n } },
      { caption: 'Now the text is twice as long.', why: 'The part for the weights doubles.', render: draw(3), data: { tokens: two } },
      { caption: 'The table: four of the old ones.', why: 'Twice the rows and twice the columns.', render: draw(4), data: { 'cells per head': two * two },
        ask: { q: 'How many times as many cells does the table get?', kind: 'number', accept: 4, reveal: '2 × 2 = 4.' } },
      { caption: `The whole layer costs ${growth(n, keep).toFixed(2)} times as much.`, why: 'Between 2 and 4: it depends on which part is larger at this length.', render: draw(5), data: { 'work for tokens': t2, 'work for pairs': p2 } },
      { caption: keep ? 'The memory grows with the whole square.' : 'The memory grows with one row.', why: keep ? 'One layer, 32 heads, 2 bytes per number.' : 'All pairs are still computed. They are not kept.', render: draw(6), data: { 'bytes held': heldBytes(two, keep) } },
    ],
  };
}

addStyle();
if (!document.getElementById('attention-bill-css')) {
  document.head.append(h('style', { id: 'attention-bill-css' }, `
attention-bill .ab-row { display: grid; grid-template-columns: 1fr auto; gap: .2rem .75rem; margin-bottom: .85rem; font-size: .9375rem; }
attention-bill .ab-value { font-variant-numeric: tabular-nums; }
attention-bill .ab-track { grid-column: 1 / -1; height: .6rem; border-radius: 4px; background: var(--line); overflow: hidden; }
attention-bill .ab-fill { display: block; height: 100%; min-width: 2px; background: var(--text); }`));
}
if (!customElements.get('attention-bill')) customElements.define('attention-bill', AttentionBill);
window.LA.flows.register('double-the-text', doubleTheText);
