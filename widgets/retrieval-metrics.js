// "Measuring 1: recall@k, MRR, nDCG" lesson: the <metric-lab> box and the flow "metric-steps".
// Both searches run here, over the 30 labelled questions. The logic is in handbook-search.js.
import { cut, dcg, h, ideal, loadHandbook, ndcgAt, recallAt, reciprocalRank, titleOf } from './handbook-search.js';

const NAMES = { words: 'BM25', meaning: 'Meaning' };
const mean = (list) => list.reduce((a, b) => a + b, 0) / list.length;
const three = (x) => x.toFixed(3);
const two = (x) => x.toFixed(2);

const CSS = `
.part > metric-lab { max-width: var(--wide); clear: right; }
metric-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
metric-lab :is(p, ol, ul, fieldset) { margin: 0; padding: 0; border: 0; list-style: none; }
metric-lab li { margin: 0; }
metric-lab [hidden] { display: none !important; }
metric-lab section { padding: var(--box); }
metric-lab section + section { border-top: 1px solid var(--line); }
.part metric-lab h4 { margin: 0 0 .6rem; }
metric-lab .ml-k { display: flex; align-items: center; gap: 1rem; }
metric-lab .ml-k label { font-weight: 600; min-width: 4rem; font-variant-numeric: tabular-nums; }
metric-lab .ml-k input { flex: 1; min-width: 0; min-height: 2.75rem; accent-color: var(--accent); }
metric-lab .ml-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
metric-lab .ml-error { color: var(--bad); }
metric-lab .ml-table { display: grid; grid-template-columns: 1.2fr repeat(3, 1fr); gap: .45rem .5rem; margin-top: .8rem; font-variant-numeric: tabular-nums; }
metric-lab .ml-table > * { min-width: 0; }
metric-lab .ml-table .v { font-weight: 600; }
metric-lab .ml-table small { display: block; color: var(--muted); font-weight: 400; font-size: .8125rem; }
metric-lab .ml-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(4.6rem, 1fr)); gap: .4rem; margin-top: .7rem; }
metric-lab .ml-grid button { min-height: 2.75rem; padding: .2rem .3rem; border: 1px solid var(--line); border-radius: 8px; background: transparent; color: var(--text); font: inherit; font-size: .875rem; line-height: 1.3; font-variant-numeric: tabular-nums; cursor: pointer; }
metric-lab .ml-grid button:hover { border-color: var(--control); }
metric-lab .ml-grid button[aria-pressed="true"] { border-color: var(--accent); }
metric-lab .ml-grid .id { display: block; color: var(--muted); font-size: .75rem; }
metric-lab .ml-grid .out { color: var(--muted); }
metric-lab select { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
metric-lab .ml-pick { display: flex; flex-wrap: wrap; gap: .3rem 1.4rem; margin: .8rem 0 .5rem; }
metric-lab .ml-pick label { display: inline-flex; align-items: center; gap: .45rem; min-height: 2.75rem; }
metric-lab .ml-list li { display: grid; grid-template-columns: 1.8rem 1fr auto; gap: .5rem; padding: .3rem 0; line-height: 1.45; }
metric-lab .ml-list li + li { border-top: 1px solid var(--line); }
metric-lab .ml-list .g2 { color: var(--accent); font-weight: 600; }
@container (max-width: 480px) { metric-lab .ml-table { font-size: .875rem; } }
.ml-cut { stroke: var(--accent); stroke-width: 1.5; stroke-dasharray: 5 5; }`;
if (!document.getElementById('metric-lab-css')) document.head.append(h('style', { id: 'metric-lab-css' }, CSS));

let last = null; // what the box shows now: {question, answers, grades, ranking, titles, name, k}

class MetricLab extends HTMLElement {
  connectedCallback() {
    if (this.slider) return;
    const id = `ml-${Math.random().toString(36).slice(2, 8)}`;
    // Only our own flow:input tells the player that something changed.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.slider = h('input', { type: 'range', id, min: 1, max: 10, step: 1, value: 3, oninput: () => this.draw() });
    this.kLabel = h('label', { for: id }, 'k = 3');
    this.status = h('p', { class: 'ml-note', role: 'status' }, 'Reading the handbook and running both searches…');
    this.table = h('div', { class: 'ml-table', role: 'table', 'aria-label': 'Three metrics for two searches' });
    this.grid = h('div', { class: 'ml-grid', role: 'group', 'aria-label': 'The 30 questions' });
    this.select = h('select', { 'aria-label': 'Question', onchange: () => { this.at = Number(this.select.value); this.draw(); } });
    this.search = 'words';
    this.pick = h('fieldset', { class: 'ml-pick', 'aria-label': 'Search' }, ...Object.entries(NAMES).map(([key, name]) =>
      h('label', {}, h('input', { type: 'radio', name: `${id}-s`, value: key, checked: key === this.search, onchange: () => { this.search = key; this.draw(); } }), name)));
    this.list = h('ol', { class: 'ml-list' });
    this.body = h('div', { hidden: true },
      h('section', { 'aria-label': 'Metrics' }, h('div', { class: 'ml-k' }, this.kLabel, this.slider), this.table),
      h('section', { 'aria-label': 'Questions' }, h('h4', {}, 'Where the right document is'), h('p', { class: 'ml-note' }, 'BM25, then meaning. In brackets: outside the first k.'), this.grid),
      h('section', { 'aria-label': 'One question' }, this.select, this.pick, this.list));
    this.append(h('section', {}, this.status), this.body);
    this.start();
  }

  get value() { return last?.question ?? ''; }

  async start() {
    try {
      this.data = await loadHandbook();
    } catch {
      this.status.className = 'ml-error';
      this.status.textContent = 'The handbook could not be read. Reload the page to try again.';
      return;
    }
    const { questions } = this.data;
    this.at = Math.max(0, questions.findIndex((q) => q.text === 'The doors are frozen shut'));
    this.select.replaceChildren(...questions.map((q, i) => h('option', { value: i }, `${q.id}  ${q.text}`)));
    this.grid.replaceChildren(...questions.map((q, i) => h('button', { type: 'button', title: q.text, onclick: () => { this.at = i; this.draw(); } })));
    this.status.textContent = 'Both searches ran on your device, over 25 documents and 30 questions. The embeddings are a recording.';
    this.body.hidden = false;
    this.draw();
  }

  draw() {
    const { docs, questions } = this.data;
    const k = Number(this.slider.value);
    this.kLabel.textContent = `k = ${k}`;
    const cell = (role, text, small, cls) => h('div', { role, class: cls }, text, small ? h('small', {}, small) : null);
    const row = (...kids) => h('div', { role: 'row', style: 'display:contents' }, ...kids);
    this.table.replaceChildren(
      row(cell('columnheader', ''), cell('columnheader', `recall@${k}`), cell('columnheader', 'MRR'), cell('columnheader', `nDCG@${k}`)),
      ...Object.entries(NAMES).map(([key, name]) => {
        const found = questions.map((q) => recallAt(q.rankings[key], q.answers, k));
        return row(cell('rowheader', name),
          cell('cell', three(mean(found)), `${found.reduce((a, b) => a + b, 0)} of ${questions.length}`, 'v'),
          cell('cell', three(mean(questions.map((q) => reciprocalRank(q.rankings[key], q.answers)))), null, 'v'),
          cell('cell', three(mean(questions.map((q) => ndcgAt(q.rankings[key], q.grades, k)))), null, 'v'));
      }));
    [...this.grid.children].forEach((b, i) => {
      const q = questions[i];
      const place = (key) => { const p = q.rankings[key].indexOf(q.answers[0]) + 1; return p && p <= k ? h('span', {}, `${p}`) : h('span', { class: 'out' }, p ? `(${p})` : '(–)'); };
      b.setAttribute('aria-pressed', String(i === this.at));
      b.setAttribute('aria-label', `${q.id}, ${q.text}: BM25 position ${q.rankings.words.indexOf(q.answers[0]) + 1 || 'none'}, meaning position ${q.rankings.meaning.indexOf(q.answers[0]) + 1 || 'none'}`);
      b.replaceChildren(h('span', { class: 'id' }, q.id), place('words'), ' · ', place('meaning'));
    });
    this.select.value = String(this.at);
    const q = questions[this.at];
    const ranking = q.rankings[this.search];
    this.list.replaceChildren(...ranking.slice(0, k).map((id, i) => {
      const g = q.grades[id] ?? 0;
      return h('li', {}, h('span', { class: 'ml-note' }, String(i + 1)), h('span', {}, titleOf(docs, id)), h('span', { class: g === 2 ? 'g2' : 'ml-note' }, ['0', '1 helps', '2 answers'][g]));
    }));
    last = { question: q.text, answers: q.answers, grades: q.grades, ranking, titles: Object.fromEntries([...docs.keys()].map((id) => [id, titleOf(docs, id)])), name: NAMES[this.search], k };
    this.dispatchEvent(new CustomEvent('flow:input', { detail: last, bubbles: true }));
  }
}

/* ---------- flow: metric-steps ---------- */

function metricSteps(input) {
  const run = input?.ranking ? input : last;
  if (!run) throw Object.assign(new Error('Pick a question in the box above first.'), { notReady: true });
  const { question, answers, grades, ranking, titles, name, k } = run;
  const top = ranking.slice(0, k);
  const gains = top.map((id) => grades[id] ?? 0);
  const place = ranking.findIndex((id) => answers.includes(id)) + 1;
  const best = ideal(grades, k);
  const recall = recallAt(ranking, answers, k);
  const got = dcg(gains);
  const max = dcg(best);
  const ROW = 30;
  const TOP = 34;
  const end = TOP + top.length * ROW;

  // One drawing for all steps; `part` says what is lit and which columns are filled.
  const draw = (part) => (layer, api) => {
    const n = api.narrow;
    const x = n ? { p: 10, t: 34, l: 236, d: 282, g: 352 } : { p: 14, t: 48, l: 430, d: 560, g: 700 };
    api.text('h-l', x.l, 18, 'label', { anchor: 'end', muted: true, size: 13 });
    if (part >= 3) {
      api.text('h-d', x.d, 18, n ? '÷' : 'divided by', { anchor: 'end', muted: true, size: 13 });
      api.text('h-g', x.g, 18, 'gives', { anchor: 'end', muted: true, size: 13 });
    }
    top.forEach((id, i) => {
      const y = TOP + i * ROW + 14;
      const right = answers.includes(id);
      const lit = part === 1 || part === 2 ? right : part >= 3 && gains[i] > 0;
      api.text(`p-${i}`, x.p, y, String(i + 1), { muted: true, size: 14 });
      api.text(`t-${id}`, x.t, y, cut(titles[id], n ? 23 : 46), { on: lit, dim: part > 0 && !lit, size: 14 });
      api.text(`l-${id}`, x.l, y, String(gains[i]), { anchor: 'end', on: lit, dim: part > 0 && !lit, size: 14 });
      if (part >= 3) {
        api.text(`d-${i}`, x.d, y, two(Math.log2(i + 2)), { anchor: 'end', muted: true, size: 14 });
        api.text(`g-${i}`, x.g, y, two(gains[i] / Math.log2(i + 2)), { anchor: 'end', on: lit, dim: !lit, size: 14 });
      }
    });
    api.h('line', { 'data-id': 'cut', class: 'ml-cut', x1: 10, y1: end, x2: api.W - 10, y2: end });
    const say = (id, i, text, on) => api.text(id, 14, end + 26 + i * 26, text, { on, size: 16 });
    if (part === 0) say('s0', 0, `the first ${k}: everything below is cut`, false);
    if (part === 1) say('s1', 0, `recall@${k} = ${Math.round(recall * answers.length)} / ${answers.length} = ${two(recall)}`, true);
    if (part === 2) say('s2', 0, place ? `reciprocal rank = 1 / ${place} = ${two(1 / place)}` : 'reciprocal rank = 0', true);
    if (part >= 3) say('s3', 0, `DCG: the column adds up to ${two(got)}`, part === 3);
    if (part === 4) {
      say('s4', 1, `best: ${best.map((g, i) => `${g}/${two(Math.log2(i + 2))}`).join(' + ')} = ${two(max)}`, false);
      say('s5', 2, `nDCG@${k} = ${two(got)} / ${two(max)} = ${two(got / max)}`, true);
    }
  };
  return {
    height: Math.max(220, end + 90),
    steps: [
      { caption: `${name} ranks, and the list is cut at ${k}.`, why: `“${question}”`, render: draw(0), data: { question, search: name, first: top } },
      { caption: recall === 1 ? `Recall: the answer is inside the first ${k}.` : `Recall: the answer is not in the first ${k}.`, why: 'Order inside the cut does not matter.', render: draw(1), data: { [`recall@${k}`]: recall },
        ask: { q: `The label 2 marks the document that answers. What is recall@${k}, 0 or 1?`, kind: 'number', accept: recall, reveal: `${recall}: ${recall ? 'it is above the line.' : 'it is below the line, and a model that reads only this list never sees it.'}` } },
      { caption: place ? `Reciprocal rank: the first right one is at position ${place}.` : 'Reciprocal rank: the answer was not returned at all.', why: place > k ? `It looks past the cut at ${k}, so it still gives something.` : 'It ignores everything after the first right one.', render: draw(2), data: { position: place || null, 'reciprocal rank': place ? Number((1 / place).toFixed(3)) : 0 } },
      { caption: 'DCG: each label is divided by log2(position + 1).', why: 'The further down, the less a good document earns.', render: draw(3), data: { gains: gains.map((g, i) => Number((g / Math.log2(i + 2)).toFixed(3))), DCG: Number(got.toFixed(3)) } },
      { caption: `nDCG: ${two(got)} out of a possible ${two(max)}.`, why: 'The best order is made from all labels, also those of documents that were not returned.', render: draw(4), data: { DCG: Number(got.toFixed(3)), ideal: Number(max.toFixed(3)), [`nDCG@${k}`]: Number((got / max).toFixed(3)) } },
    ],
  };
}

if (!customElements.get('metric-lab')) customElements.define('metric-lab', MetricLab);
window.LA.flows.register('metric-steps', metricSteps);
