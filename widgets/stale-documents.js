// "Stale documents" lesson: the <fresh-box> and the flow "time-aware-ranking".
// The pages, dates and notes are read from code/_lib/handbook.py and freshness.py, the files the Python cells use.
// The ranking is a port of freshness.py on top of the BM25 of handbook-search.js. No model runs here.
import { bm25Scores, buildIndex, cut, h, jsonBlock } from './handbook-search.js';

/* ---------- the port of freshness.py ---------- */

export const TODAY = '2026-06-01';
export const HALF_LIVES = [null, 1095, 365, 180, 90, 30];

export function prepare(handbookText, freshnessText) {
  const notes = jsonBlock(freshnessText, 'NOTES');
  const docs = jsonBlock(handbookText, 'DOCS');
  const records = new Map(docs.map((d) => [d.id, { checked: d.updated, replaced_by: null, expires: null, ...d, ...(notes[d.id] ?? {}),
    label: docs.some((o) => o.id !== d.id && o.title === d.title) ? `${d.title} (${d.updated.slice(0, 4)})` : d.title }]));
  const index = buildIndex(new Map(docs.map((d) => [d.id, `${d.title}. ${d.text}`])));
  return { records, index, questions: jsonBlock(handbookText, 'QUESTIONS') };
}

export const daysBetween = (first, last) => Math.round((Date.parse(last) - Date.parse(first)) / 864e5);
export const freshness = (age, halfLife) => 0.5 ** (Math.max(0, age) / halfLife);

/** [{id, words, age, fresh, final}], best first. */
export function rank({ records, index }, question, halfLife = null, leaveOut = false) {
  const rows = [];
  for (const [id, words] of bm25Scores(question, index)) {
    const record = records.get(id);
    if (leaveOut && record.replaced_by) continue;
    const age = daysBetween(record.updated, TODAY);
    const fresh = halfLife ? freshness(age, halfLife) : 1;
    rows.push({ id, words, age, fresh, final: words * fresh });
  }
  return rows.sort((a, b) => b.final - a.final || (a.id < b.id ? -1 : 1));
}

export const rightFirst = (data, halfLife, leaveOut) => data.questions.filter((q) => q.answers.includes(rank(data, q.text, halfLife, leaveOut)[0]?.id)).length;

/* ---------- the files ---------- */

let loading;
let ready = null;      // the prepared data, once read: the flow is drawn without waiting
export function load() {
  const read = async (file) => {
    const r = await fetch(new URL(`../code/_lib/${file}`, import.meta.url));
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  };
  loading ??= Promise.all([read('handbook.py'), read('freshness.py')]).then((t) => (ready = prepare(...t))).catch((e) => { loading = undefined; throw e; });
  return loading;
}

/* ---------- <fresh-box> ---------- */

const EXAMPLES = ['On which day does the on-call week start?', 'How large a refund can a support agent approve?', 'How long do I hold the service button on a BX-200?', 'How long does a pickup code work?'];
const inWords = (halfLife) => (halfLife === null ? 'off' : halfLife === 1095 ? '3 years' : halfLife === 365 ? '1 year' : `${halfLife} days`);
const SHOWN = 4;

const CSS = `
.part > fresh-box { max-width: var(--wide); clear: right; }
fresh-box { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
fresh-box :is(p, ol) { margin: 0; padding: 0; list-style: none; }
fresh-box li { margin: 0; }
fresh-box section { padding: var(--box); }
fresh-box section + section { border-top: 1px solid var(--line); }
fresh-box .fr-form { display: grid; gap: 1.1rem; }
fresh-box .fr-label { display: block; margin-bottom: .4rem; font-weight: 600; }
fresh-box input[type=text] { box-sizing: border-box; width: 100%; min-height: 2.75rem; margin: 0; }
fresh-box .fr-chips { display: flex; flex-wrap: wrap; gap: .5rem; }
fresh-box .fr-chips .btn { font-weight: 400; font-size: .875rem; min-height: 2.75rem; text-align: left; }
fresh-box .fr-tools { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem 2rem; align-items: end; }
fresh-box input[type=range] { box-sizing: border-box; width: 100%; min-height: 2.75rem; margin: 0; accent-color: var(--accent); }
fresh-box .fr-check { display: flex; align-items: center; gap: .6rem; min-height: 2.75rem; cursor: pointer; }
fresh-box .fr-check input { flex: none; }
fresh-box .fr-row { display: grid; grid-template-columns: minmax(0, 1fr) 15rem; gap: .2rem 1rem; align-items: baseline; padding: .6rem 0; line-height: 1.45; }
fresh-box .fr-row + .fr-row { border-top: 1px solid var(--line); }
fresh-box .fr-row small { display: block; color: var(--muted); font-size: .8125rem; }
fresh-box .fr-row .fr-sum { font: 400 .875rem/1.5 var(--mono); text-align: right; white-space: nowrap; }
fresh-box .fr-row .fr-sum b { color: var(--text); font-weight: 600; }
fresh-box .fr-row:first-child .fr-name { font-weight: 600; }
fresh-box .fr-row small.dead { color: var(--bad); }
fresh-box .fr-count { font-weight: 600; line-height: 1.5; }
fresh-box .fr-note { margin-top: .3rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
@container (max-width: 640px) {
  fresh-box :is(.fr-tools, .fr-row) { grid-template-columns: minmax(0, 1fr); }
  fresh-box .fr-row .fr-sum { text-align: left; }
  fresh-box .fr-chips { display: grid; }
}
.fb.fr-dead { stroke: var(--bad); stroke-dasharray: 5 4; } .ft.fr-dead { fill: var(--bad); }`;
if (!document.getElementById('fresh-box-css')) document.head.append(h('style', { id: 'fresh-box-css' }, CSS));

class FreshBox extends HTMLElement {
  connectedCallback() {
    if (this.query) return;
    const uid = `fr-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.query = h('input', { type: 'text', id: `${uid}-q`, maxlength: 200, autocomplete: 'off', spellcheck: 'false', oninput: () => this.show() });
    this.query.value = EXAMPLES[0];
    this.slider = h('input', { type: 'range', id: `${uid}-h`, min: 0, max: HALF_LIVES.length - 1, step: 1, oninput: () => this.show() });
    this.slider.value = 0;
    this.shownLife = h('span');
    this.leave = h('input', { type: 'checkbox', onchange: () => this.show() });
    this.rows = h('ol', {}, h('li', {}, 'Reading the pages…'));
    this.count = h('p', { class: 'fr-count', role: 'status' });
    this.note = h('p', { class: 'fr-note' });
    this.append(
      h('section', { class: 'fr-form', 'aria-label': 'The question and the two tools' },
        h('div', {}, h('label', { class: 'fr-label', for: `${uid}-q` }, 'Question'), this.query),
        h('div', { class: 'fr-chips', role: 'group', 'aria-label': 'Examples' },
          ...EXAMPLES.map((text) => h('button', { type: 'button', class: 'btn', onclick: () => { this.query.value = text; this.show(); } }, text))),
        h('div', { class: 'fr-tools' },
          h('div', {}, h('label', { class: 'fr-label', for: `${uid}-h` }, 'Half-life: ', this.shownLife), this.slider),
          h('label', { class: 'fr-check' }, this.leave, h('span', {}, 'Leave out replaced pages')))),
      h('section', { 'aria-label': 'The best pages' }, this.rows),
      h('section', { 'aria-label': 'All 30 questions' }, this.count, this.note));
    load().then((data) => { this.data = data; this.show(); }).catch(() => {
      this.rows.replaceChildren(h('li', {}, 'The pages could not be read. Reload the page to try again.'));
    });
  }

  get halfLife() { return HALF_LIVES[Number(this.slider.value)]; }

  get value() { return this.data ? JSON.stringify({ question: this.query.value, halfLife: this.halfLife }) : undefined; }

  show() {
    if (!this.data) return;
    const { data, halfLife } = this;
    this.shownLife.textContent = inWords(halfLife);
    this.slider.setAttribute('aria-valuetext', inWords(halfLife));
    const rows = rank(data, this.query.value, halfLife, this.leave.checked);
    this.rows.replaceChildren(...(rows.length ? rows.slice(0, SHOWN).map((r) => {
      const record = data.records.get(r.id);
      return h('li', { class: 'fr-row' },
        h('div', {}, h('span', { class: 'fr-name' }, record.label),
          h('small', { class: record.replaced_by ? 'dead' : '' }, `updated ${record.updated}, ${r.age} days ago${record.replaced_by ? ' · replaced' : ''}`),
          h('small', {}, cut(record.text, 130))),
        h('div', { class: 'fr-sum', 'aria-label': `${r.words.toFixed(2)} for words times ${r.fresh.toFixed(2)} for freshness is ${r.final.toFixed(2)}` },
          `${r.words.toFixed(2)} × ${r.fresh.toFixed(2)} = `, h('b', {}, r.final.toFixed(2))));
    }) : [h('li', {}, 'No page has a word of this question.')]));
    this.count.textContent = `Right page first: ${rightFirst(data, halfLife, this.leave.checked)} of 30 test questions`;
    this.note.textContent = `Each row: points for words × freshness = final points. The count asks all 30 questions with these settings. Today is ${TODAY}.`;
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: time-aware-ranking ---------- */

function timeAwareRanking(input) {
  if (!input || !ready) throw Object.assign(new Error('The pages are still loading.'), { notReady: true });
  const { question, halfLife } = JSON.parse(input);
  const life = halfLife ?? 365;
  const plain = rank(ready, question);
  if (!plain.length) throw Object.assign(new Error('No page has a word of this question. Try another one above.'), { notReady: true });
  const aged = rank(ready, question, life);
  // The four best by words, and the winner by age if it is not among them.
  const drawn = plain.slice(0, 4).map((r) => r.id);
  if (!drawn.includes(aged[0].id)) drawn.push(aged[0].id);
  const by = new Map(aged.map((r) => [r.id, r]));
  const byAge = aged.map((r) => r.id).filter((id) => drawn.includes(id));
  const dead = drawn.filter((id) => ready.records.get(id).replaced_by);
  const alive = drawn.filter((id) => !dead.includes(id));
  const label = (id) => ready.records.get(id).label;

  const ROW = 56;
  const draw = (order, right, opts = () => ({})) => (layer, api) => {
    const w = api.narrow ? 214 : 380;
    order.forEach((id, i) => {
      const y = 34 + i * ROW;
      api.box(`page-${id}`, 8, y, w, 44, cut(label(id), api.narrow ? 25 : 42), { size: api.narrow ? 13 : 15, k: 'pages', ...opts(id, i) });
      api.text(`num-${id}`, w + 22, y + 28, right(by.get(id), api.narrow), { mono: true, size: api.narrow ? 13 : 15, k: 'pages' });
    });
  };
  const head = (render, text) => (layer, api) => { api.text('head', 8, 20, text, { muted: true }); render(layer, api); };
  const two = (n) => n.toFixed(2);
  const lead = (i) => ({ on: i === 0 });
  const choices = [...new Set(byAge.map(label))].slice(0, 5).sort();

  return {
    height: 320,
    steps: [
      { caption: `The search gives points for shared words. “${cut(label(drawn[0]), 34)}” leads.`, why: 'No date has been looked at.',
        render: head(draw(drawn, (r) => two(r.words), (id, i) => lead(i)), 'points for words'), data: { pages: Object.fromEntries(drawn.map((id) => [label(id), Number(two(by.get(id).words))])) } },
      { caption: 'Now the age of each page, in days since it was updated.', why: 'An old page is not a wrong page. Age is only a hint.',
        render: head(draw(drawn, (r) => `${r.age} days`), 'age on 1 June 2026'), data: { pages: Object.fromEntries(drawn.map((id) => [label(id), `${by.get(id).age} days`])) } },
      { caption: `Half-life ${inWords(life)}${halfLife === null ? ' (your slider is off, so we take this one)' : ''}: each page keeps this share.`,
        render: head(draw(drawn, (r) => `× ${two(r.fresh)}`), 'freshness = 0.5 ^ (age ÷ half-life)'), data: { pages: Object.fromEntries(drawn.map((id) => [label(id), Number(two(by.get(id).fresh))])) } },
      { caption: byAge[0] === drawn[0] ? 'Points times freshness. The same page still leads.' : `Points times freshness. “${cut(label(byAge[0]), 40)}” leads now.`,
        why: 'Newer pages move up, whether they answer the question or not.',
        render: head(draw(byAge, (r, narrow) => (narrow ? two(r.final) : `${two(r.words)} × ${two(r.fresh)} = ${two(r.final)}`), (id, i) => lead(i)), 'final points'), data: { pages: Object.fromEntries(byAge.map((id) => [label(id), Number(two(by.get(id).final))])) },
        ask: choices.length > 1 ? { q: 'Multiply the points by the freshness. Which page is first now?', choices, accept: label(byAge[0]), reveal: `${label(byAge[0])}: ${two(by.get(byAge[0]).words)} × ${two(by.get(byAge[0]).fresh)} = ${two(by.get(byAge[0]).final)}.` } : undefined },
      { caption: dead.length ? `The other tool: leave out what was replaced, and keep the points for words.` : 'The other tool changes nothing here: none of these pages was replaced.',
        why: dead.length ? 'Nothing else moved. A recorded fact did the work, not a guess about age.' : 'It cannot hurt a page that is old and right.',
        render: head(draw([...alive, ...dead], (r) => two(r.words), (id, i) => (dead.includes(id) ? { cls: 'fr-dead', dim: true } : lead(i))), 'points for words, replaced pages out'),
        data: { pages: Object.fromEntries([...alive, ...dead].map((id) => [label(id), dead.includes(id) ? 'replaced, left out' : Number(two(by.get(id).words))])) },
        ask: { q: `Forget the dates. How many of the ${drawn.length} drawn pages were replaced by a newer version?`, kind: 'number', accept: dead.length, reveal: dead.length ? `${dead.length}: ${dead.map(label).join(', ')}.` : 'None. Two pages about two products are not two versions.' } },
    ],
  };
}

if (!customElements.get('fresh-box')) customElements.define('fresh-box', FreshBox);
window.LA.flows.register('time-aware-ranking', timeAwareRanking);
