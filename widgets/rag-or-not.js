// "RAG today 4: which one, when" lesson: the <four-ways> comparison and the flow "four-ways-flow".
// Questions and recorded answers are read from code/_lib/handbook.py and rag_or_not_runs.py, the files the Python cells use.
// No model runs here. Every reply is a recording. The counts and points are computed from them.
import { cut, h, jsonBlock } from './handbook-search.js';

/* ---------- port-begin: tally, points, seconds and reached of the lesson ---------- */

const WAYS = ['rag', 'long', 'agent', 'grep'];
const outcome = (mark) => ({ right: 'right', 'not found': 'refused' }[mark] ?? 'wrong');
function tally(runs, way) {
  const counts = { right: 0, refused: 0, wrong: 0 };
  for (const row of Object.values(runs)) counts[outcome(row[way].mark)] += 1;
  return counts;
}
const points = (counts, harm) => counts.right - harm * counts.wrong;
/** The ways with the most points. Two of them when they tie. */
function leaders(runs, harm) {
  const all = WAYS.map((way) => points(tally(runs, way), harm));
  const best = Math.max(...all);
  return WAYS.filter((_, i) => Math.abs(all[i] - best) < 1e-9);
}
const readTokens = (row) => row.calls.reduce((s, c) => s + c[1], 0);
const seconds = (row, factor) => row.calls.reduce((s, c) => s + c[3] / factor[c[0]], 0) / 1000;
const reached = (row, answers) => row.docs === 'all' || row.docs.some((d) => answers.includes(d));
/** FACTOR = {1: 1, 2: 0.6169, 3: 1.1389} in the Python file. */
const readFactor = (text) => Object.fromEntries([...text.match(/^FACTOR = \{(.*)\}/m)[1].matchAll(/(\d+): ([\d.]+)/g)].map((m) => [m[1], Number(m[2])]));

/* ---------- port-end ---------- */

const NAMES = { rag: 'RAG', long: 'Long context', agent: 'Agentic search', grep: 'grep' };
const PAGES = 25;

let data = null;
let reading = null;
function load() {
  const text = async (file) => {
    const r = await fetch(new URL(`../code/_lib/${file}`, import.meta.url));
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  };
  reading ??= Promise.all([text('handbook.py'), text('rag_or_not_runs.py')])
    .then(([a, b]) => { data = { questions: jsonBlock(a, 'QUESTIONS'), runs: jsonBlock(b, 'RUNS'), factor: readFactor(b) }; return data; })
    .catch((e) => { reading = null; throw e; });
  return reading;
}

const CSS = `
.part > four-ways { max-width: var(--wide); clear: right; }
four-ways { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
four-ways p { margin: 0; }
four-ways section { padding: var(--box); }
four-ways section + section { border-top: 1px solid var(--line); }
.part four-ways h4 { margin: 0; }
four-ways select { width: 100%; }
four-ways .fw-label { display: block; margin-bottom: .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
four-ways .fw-note { color: var(--muted); font-size: .875rem; line-height: 1.5; overflow-wrap: anywhere; }
four-ways .fw-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.4rem 1.75rem; }
four-ways .fw-head { display: flex; justify-content: space-between; gap: .75rem; align-items: baseline; margin-bottom: .35rem; }
four-ways .fw-reply { margin: .5rem 0; padding-left: .8rem; border-left: 2px solid var(--line); max-height: 11rem; overflow: auto; white-space: pre-line; font-size: .9375rem; line-height: 1.5; overflow-wrap: anywhere; }
four-ways .right { color: var(--ok); }
four-ways .wrong { color: var(--bad); }
four-ways .refused { color: var(--muted); }
four-ways input[type=range] { width: 100%; accent-color: var(--accent); }
four-ways table { width: 100%; border-collapse: collapse; margin: 1rem 0 .8rem; font-size: .9375rem; }
four-ways :is(th, td) { padding: .45rem .5rem .45rem 0; border-top: 1px solid var(--line); text-align: right; font-weight: 400; font-variant-numeric: tabular-nums; }
four-ways thead th { border-top: 0; color: var(--muted); font-size: .8125rem; }
four-ways :is(th, td):first-child { text-align: left; }
four-ways tr.lead :is(th, td) { font-weight: 600; }
@container (max-width: 600px) { four-ways .fw-grid { grid-template-columns: minmax(0, 1fr); } }
.ft.fw-right { fill: var(--ok); }
.ft.fw-wrong { fill: var(--bad); }`;
if (!document.getElementById('four-ways-css')) document.head.append(h('style', { id: 'four-ways-css' }, CSS));

const fmt = (x) => (Math.abs(x) < 1e-9 ? '0' : String(Math.round(x * 10) / 10)).replace('-', '−');
const pagesOf = (row) => (row.docs === 'all' ? PAGES : row.docs.length);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const pageLine = (row, answers) => (pagesOf(row) === 0 ? 'No page was found.'
  : `${plural(pagesOf(row), 'page')} in the prompt, ${reached(row, answers) ? 'with' : 'without'} the one that answers.`);

class FourWays extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    const uid = `fw-${Math.random().toString(36).slice(2, 8)}`;
    this.state = { question: 'q23', harm: 0 };
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.picker = h('select', { id: `${uid}-q`, onchange: () => { this.state.question = this.picker.value; this.drawQuestion(); this.tell(); } });
    this.slider = h('input', { id: `${uid}-h`, type: 'range', min: '0', max: '3', step: '0.1', value: '0', oninput: () => { this.state.harm = Number(this.slider.value); this.drawTotals(); } });
    this.harmLabel = h('label', { class: 'fw-label', for: this.slider.id });
    this.grid = h('div', { class: 'fw-grid' }, h('p', { class: 'fw-note' }, 'Reading the recordings…'));
    this.board = h('div');
    this.verdict = h('p', { role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Question' }, h('label', { class: 'fw-label', for: this.picker.id }, 'One of the 30 questions'), this.picker),
      h('section', { 'aria-label': 'Four recorded answers' }, this.grid),
      h('section', { 'aria-label': 'All 30 questions' }, h('h4', {}, 'All 30 questions'), h('div', { style: 'margin-top:.8rem' }, this.harmLabel, this.slider), this.board, this.verdict));
    load().then(() => {
      this.picker.replaceChildren(...data.questions.map((q) => h('option', { value: q.id }, q.text)));
      this.picker.value = this.state.question;
      this.drawQuestion();
      this.drawTotals();
      this.tell();
    }, () => { this.grid.replaceChildren(h('p', { class: 'wrong' }, 'The recordings could not be read. Reload the page to try again.')); });
  }

  get value() { return this.state ? JSON.stringify({ question: this.state.question }) : undefined; }

  tell() { this.dispatchEvent(new Event('input', { bubbles: true })); }

  drawQuestion() {
    if (!data) return;
    const { answers } = data.questions.find((q) => q.id === this.state.question);
    this.grid.replaceChildren(...WAYS.map((way) => {
      const row = data.runs[this.state.question][way];
      const result = outcome(row.mark);
      return h('div', { role: 'group', 'aria-label': NAMES[way] },
        h('div', { class: 'fw-head' }, h('h4', {}, NAMES[way]), h('span', { class: result }, row.mark === 'old' ? 'wrong: outdated' : result)),
        ...(row.queries.length ? [h('p', { class: 'fw-note' }, `The model searched for: ${row.queries.join('  then  ')}`)] : []),
        h('p', { class: 'fw-note' }, pageLine(row, answers)),
        h('p', { class: 'fw-reply', tabindex: '0', role: 'region', 'aria-label': `Recorded reply of ${NAMES[way]}` }, row.ended ? row.reply : `${row.reply} … (cut at the limit)`),
        h('p', { class: 'fw-note' }, `${plural(row.calls.length, 'call')}, ${readTokens(row).toLocaleString('en-US')} tokens read, ${seconds(row, data.factor).toFixed(0)} s on a slow machine`));
    }));
  }

  drawTotals() {
    if (!data) return;
    const { harm } = this.state;
    this.harmLabel.textContent = `A wrong answer costs ${harm.toFixed(1)} points. A right one earns 1. A refusal is 0.`;
    this.slider.setAttribute('aria-valuetext', `${harm.toFixed(1)} points`);
    const lead = leaders(data.runs, harm);
    this.board.replaceChildren(h('table', {},
      h('thead', {}, h('tr', {}, ...['', 'right', 'refused', 'wrong', 'points'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, ...WAYS.map((way) => {
        const t = tally(data.runs, way);
        return h('tr', { class: lead.includes(way) ? 'lead' : '' }, h('th', { scope: 'row' }, NAMES[way]), ...[t.right, t.refused, t.wrong].map((n) => h('td', {}, String(n))), h('td', {}, fmt(points(t, harm))));
      }))));
    const best = points(tally(data.runs, lead[0]), harm);
    const who = lead.map((w) => NAMES[w]).join(' and ');
    this.verdict.textContent = `${lead.length > 1 ? `${who} tie` : `${who} leads`} with ${fmt(best)} points.${best <= 1e-9 ? ' Answering nothing would score 0 too, or better.' : ''}`;
  }
}

/* ---------- flow: four-ways-flow ---------- */

const PICKS = { rag: "the user's words", long: 'no search', agent: "the model's words", grep: "the model's pattern" };

function fourWaysFlow(input) {
  if (!data) throw Object.assign(new Error('The recordings are still loading.'), { notReady: true });
  const id = (input ? JSON.parse(input).question : null) ?? 'q23';
  const question = data.questions.find((q) => q.id === id);
  const rows = data.runs[id];
  const results = WAYS.map((way) => outcome(rows[way].mark));
  const lines = (text, width, most) => {
    const out = [''];
    for (const word of text.split(' ')) { if (out.at(-1) && `${out.at(-1)} ${word}`.length > width) out.push(word); else out[out.length - 1] = `${out.at(-1)} ${word}`.trim(); }
    return out.slice(0, most);
  };

  /** One line per way: who picks, the pages, the outcome. `done` ways are drawn, the newest one bright. */
  const board = (done, end) => (layer, api) => {
    const width = api.narrow ? 40 : 84;
    lines(question.text, width, 3).forEach((line, i) => api.text(`q-${i}`, 10, 24 + i * 20, line, { k: 'question' }));
    const top = api.narrow ? 78 : 58;
    const step = api.narrow ? 92 : 62;
    WAYS.slice(0, done).forEach((way, i) => {
      const y = top + i * step;
      const row = rows[way];
      const on = end || i === done - 1;
      const there = reached(row, question.answers);
      const label = PICKS[way];
      const pages = plural(pagesOf(row), 'page');
      const cls = { right: 'fw-right', wrong: 'fw-wrong', refused: '' }[results[i]];
      if (api.narrow) {
        api.text(`name-${way}`, 10, y + 16, `${NAMES[way]}: ${label}`, { size: 14, dim: !on });
        api.box(`pages-${way}`, 10, y + 26, 170, 48, pages, { sub: there ? 'right one is there' : 'right one is missing', on: on && !end, dim: !on, k: on && !end ? 'pages' : null });
        api.arrow(`to-${way}`, 184, y + 50, 226, y + 50, { dim: !on });
        api.text(`out-${way}`, 236, y + 55, results[i], { cls, k: on && !end ? 'reply' : null });
      } else {
        api.text(`name-${way}`, 10, y + 20, NAMES[way], { dim: !on });
        api.text(`pick-${way}`, 10, y + 40, label, { size: 13, muted: true });
        api.arrow(`in-${way}`, 176, y + 24, 238, y + 24, { dim: !on });
        api.box(`pages-${way}`, 244, y, 210, 48, pages, { sub: there ? 'right one is there' : 'right one is missing', on: on && !end, dim: !on, k: on && !end ? 'pages' : null });
        api.arrow(`to-${way}`, 460, y + 24, 522, y + 24, { dim: !on });
        api.text(`out-${way}`, 534, y + 29, results[i], { cls, k: on && !end ? 'reply' : null });
      }
    });
  };

  const why = (way) => {
    const row = rows[way];
    if (row.queries.length) return `It searched for: ${cut(row.queries.at(-1), 70)}`;
    return way === 'long' ? 'Nothing is searched, so nothing can be missed.' : 'The search ran before the model read anything.';
  };
  const good = results.filter((r) => r === 'right').length;
  const kept = WAYS.filter((way) => reached(rows[way], question.answers)).length;
  return {
    height: 320,
    steps: [
      { caption: 'One question. The answer is on one of 25 pages.', why: 'Each way must bring that page to the model.', render: board(0), data: { question: question.text } },
      ...WAYS.map((way, i) => ({
        caption: `${NAMES[way]}: ${plural(rows[way].calls.length, 'call')}, ${readTokens(rows[way]).toLocaleString('en-US')} tokens read. The answer is ${results[i] === 'refused' ? 'a refusal' : results[i]}.`,
        why: why(way), render: board(i + 1),
        data: { question: question.text, pages: rows[way].docs === 'all' ? 'all 25' : rows[way].docs, reply: rows[way].reply },
      })),
      {
        caption: `The right page was there ${kept} of 4 times. The answer was right ${good} of 4 times.`,
        why: good < kept ? 'Bringing the page is one half. Using it is the other.' : good > kept ? 'One answer was right without the page: a guess.' : 'Here every page that arrived was used.',
        render: board(4, true), data: { question: question.text },
        ask: { q: 'For how many of the four ways was the right page in the prompt?', kind: 'number', accept: kept, reveal: `${kept} of 4. Compare that with the number of right answers.` },
      },
    ],
  };
}

if (!customElements.get('four-ways')) customElements.define('four-ways', FourWays);
window.LA.flows.register('four-ways-flow', fourWaysFlow);
