// "Agentic search" lesson: the <search-desk> and the flow "search-loop".
// Documents and questions are read from code/_lib/handbook.py and agentic_search.py, the files the Python cells use.
// The logic is in agentic-search-data.js. No model runs here: the stand-in follows a script of ours.
import { cut, h } from './handbook-search.js';
import { account, makeSearch, oneSearch, prepare, runLoop, tokens } from './agentic-search-data.js';

let data = null;
let reading = null;
function load() {
  const text = async (file) => {
    const r = await fetch(new URL(`../code/_lib/${file}`, import.meta.url));
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  };
  reading ??= Promise.all([text('handbook.py'), text('agentic_search.py')]).then(([a, b]) => { data = prepare(a, b); return data; })
    .catch((e) => { reading = null; throw e; });
  return reading;
}

const CSS = `
.part > search-desk { max-width: var(--wide); clear: right; }
search-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
search-desk :is(p, ul) { margin: 0; padding: 0; list-style: none; }
search-desk li { margin: 0; }
search-desk section { padding: var(--box); }
search-desk section + section { border-top: 1px solid var(--line); }
.part search-desk h4 { margin: 0 0 .6rem; }
search-desk select { width: 100%; }
search-desk .sd-label { display: block; margin-bottom: .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
search-desk .sd-knobs { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem 1.25rem; margin-top: .9rem; }
search-desk form { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .75rem; align-items: end; }
search-desk form input { box-sizing: border-box; width: 100%; margin: 0; }
search-desk .sd-foot { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; margin-top: .9rem; }
search-desk .sd-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
search-desk .sd-log { max-height: 28rem; overflow: auto; }
search-desk .sd-step { padding: .7rem 0; border-top: 1px solid var(--line); }
search-desk .sd-step:first-child { padding-top: 0; border-top: 0; }
search-desk .sd-step > p { font-weight: 600; line-height: 1.5; }
search-desk .sd-step li { margin-top: .45rem; font-size: .9375rem; line-height: 1.5; }
search-desk .sd-step b { font: 600 .875rem/1.5 var(--mono); }
search-desk .sd-step .old { color: var(--muted); }
search-desk .sd-needs li { line-height: 1.6; }
search-desk table { width: 100%; border-collapse: collapse; margin-top: .9rem; font-size: .9375rem; }
search-desk :is(th, td) { padding: .45rem .6rem .45rem 0; border-top: 1px solid var(--line); text-align: right; font-variant-numeric: tabular-nums; }
search-desk thead th { border-top: 0; color: var(--muted); font-weight: 400; font-size: .8125rem; vertical-align: bottom; }
search-desk :is(th, td):first-child { text-align: left; }
search-desk .yes { color: var(--ok); }
search-desk .no { color: var(--bad); }
@container (max-width: 560px) {
  search-desk form { grid-template-columns: minmax(0, 1fr); }
  search-desk table { font-size: .8125rem; }
}
.sd-pip { fill: none; stroke: var(--muted); } .sd-pip.on { fill: var(--accent); stroke: var(--accent); }
.sd-bar { fill: var(--accent); }
.ft.sd-found { fill: var(--ok); }`;
if (!document.getElementById('search-desk-css')) document.head.append(h('style', { id: 'search-desk-css' }, CSS));

const START = { question: 'a11', k: 3, budget: 6 };
const words = { answered: 'yes', 'partly answered': 'in part', 'not found': 'no' };

class SearchDesk extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    const uid = `sd-${Math.random().toString(36).slice(2, 8)}`;
    this.state = { ...START, steps: [] };
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const pick = (key, label, options) => {
      const s = h('select', { id: `${uid}-${key}`, onchange: () => this.set({ [key]: Number(s.value), steps: [] }) }, ...options.map((n) => h('option', { value: n }, String(n))));
      s.value = this.state[key];
      return h('div', {}, h('label', { class: 'sd-label', for: s.id }, label), s);
    };
    this.question = h('select', { id: `${uid}-q`, onchange: () => this.set({ question: this.question.value, steps: [] }) });
    this.query = h('input', { id: `${uid}-t`, type: 'text', maxlength: 120, autocomplete: 'off' });
    this.go = h('button', { type: 'submit', class: 'btn primary' }, 'Search');
    this.left = h('p', { class: 'sd-note', role: 'status' });
    this.log = h('div', { class: 'sd-log', tabindex: '0', role: 'region', 'aria-label': 'Searches and results' });
    this.needs = h('ul', { class: 'sd-needs', role: 'status' });
    this.table = h('div');
    this.append(
      h('section', { 'aria-label': 'Question' }, h('label', { class: 'sd-label', for: this.question.id }, 'You are the model. Find what answers:'), this.question,
        h('div', { class: 'sd-knobs' }, pick('k', 'Documents per search', [1, 2, 3, 5]), pick('budget', 'Searches allowed', [1, 2, 3, 4, 5, 6]))),
      h('section', { 'aria-label': 'Search' },
        h('form', { onsubmit: (e) => { e.preventDefault(); this.search(); } }, h('div', {}, h('label', { class: 'sd-label', for: this.query.id }, 'Your search, in your own words'), this.query), this.go),
        h('div', { class: 'sd-foot' },
          h('button', { type: 'button', class: 'btn', onclick: () => data && this.set({ steps: runLoop(data, this.asked, this.state.k, this.state.budget).steps }) }, 'Let the stand-in search'),
          h('button', { type: 'button', class: 'btn ghost', onclick: () => this.set({ steps: [] }) }, 'Start again'), this.left)),
      h('section', { 'aria-label': 'What came back' }, h('h4', {}, 'What came back'), this.log),
      h('section', { 'aria-label': 'Count' }, h('h4', {}, 'What the answer needs'), this.needs, this.table));
    this.log.append(h('p', { class: 'sd-note' }, 'Reading the documents…'));
    load().then(() => {
      this.question.replaceChildren(...data.questions.map((q) => h('option', { value: q.id }, q.text)));
      this.question.value = this.state.question;
      this.set({});
    }, () => { this.log.replaceChildren(h('p', { class: 'no' }, 'The documents could not be read. Reload the page to try again.')); });
  }

  get value() { return this.state ? JSON.stringify({ question: this.state.question, k: this.state.k, budget: this.state.budget }) : undefined; }
  get asked() { return data.questions.find((q) => q.id === this.state.question); }

  search() {
    const query = this.query.value.trim();
    const { steps, k, budget } = this.state;
    if (!data || !query || steps.length >= budget) { this.query.focus(); return; }
    // The tool remembers what it has shown, so the earlier searches are played again first.
    const tool = makeSearch(data, k);
    steps.forEach((s) => tool(s.query));
    this.set({ steps: [...steps, { query, ...tool(query) }] });
    this.query.value = '';
    this.query.focus();
  }

  set(patch) {
    Object.assign(this.state, patch);
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    if (!data) return;
    const { steps, k, budget } = this.state;
    const left = budget - steps.length;
    this.left.textContent = left > 0 ? `${left} ${left === 1 ? 'search' : 'searches'} left` : 'No searches left. Time to answer.';
    this.go.disabled = left <= 0;
    this.log.replaceChildren(...(steps.length ? steps.map((s, i) => h('div', { class: 'sd-step' }, h('p', {}, `${i + 1}. ${s.query}`),
      s.ids.length ? h('ul', {}, ...s.ids.map((id) => (s.fresh.includes(id) ? h('li', {}, h('b', {}, id), ` ${data.library.get(id)}`) : h('li', { class: 'old' }, h('b', {}, id), ' already shown above'))))
        : h('span', { class: 'sd-note' }, s.text))) : [h('p', { class: 'sd-note' }, 'Nothing yet. Type a search, or let the stand-in work.')]));
    this.log.scrollTop = this.log.scrollHeight;
    const mine = account(this.asked, steps);
    const other = oneSearch(data, this.asked, k);
    this.needs.replaceChildren(...this.asked.needs.map((n) => {
      const there = !mine.missing.includes(n.what);
      return h('li', {}, h('span', { class: there ? 'yes' : 'no', role: 'img', 'aria-label': there ? 'in view' : 'missing' }, there ? '✓' : '✗'), ` ${n.what}`);
    }));
    const row = (name, r) => h('tr', {}, h('th', { scope: 'row' }, name), h('td', {}, String(r.searches)), h('td', {}, String(r.returned)), h('td', {}, String(r.sent)), h('td', { class: r.status === 'answered' ? 'yes' : 'no' }, words[r.status]));
    this.table.replaceChildren(h('table', {},
      h('thead', {}, h('tr', {}, ...['', 'searches', 'tokens returned', 'tokens read in all', 'answer in view'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, row('you, or the stand-in', mine), row('one search with the question itself', other))));
  }
}

/* ---------- flow: search-loop ---------- */

function searchLoop(input) {
  if (!data) throw Object.assign(new Error('The documents are still loading.'), { notReady: true });
  const { question: id, k, budget } = { ...START, ...(input ? JSON.parse(input) : {}) };
  const question = data.questions.find((q) => q.id === id);
  const run = runLoop(data, question, k, budget);
  const wrapText = (text, width) => text.split(' ').reduce((out, w) => { if (`${out.at(-1)} ${w}`.length > width) out.push(w); else out[out.length - 1] = `${out.at(-1)} ${w}`.trim(); return out; }, ['']);
  const top = (api) => (api.narrow ? 100 : 72);

  /** Question, budget and the list of what is missing: the parts that stay on every step. */
  const frame = (api, done) => {
    wrapText(question.text, api.narrow ? 38 : 84).slice(0, 4).forEach((line, i) => api.text(`q-${i}`, 10, 22 + i * 20, line, { k: 'question' }));
    const now = account(question, run.steps.slice(0, done));
    const y = api.narrow ? 356 : 252;
    api.text('needs', 10, y, 'needed', { muted: true, size: 13 });
    question.needs.forEach((n, i) => {
      const there = !now.missing.includes(n.what);
      api.text(`need-${i}`, 74, y + i * 22, `${there ? '✓' : '·'} ${n.what}`, { cls: there ? 'sd-found' : '', k: 'missing' });
    });
    const by = y + 52;
    api.text('pips', 10, by, 'searches', { muted: true, size: 13 });
    for (let i = 0; i < budget; i += 1) api.h('circle', { 'data-id': `pip-${i}`, class: `sd-pip${i < done ? ' on' : ''}`, cx: 84 + i * 20, cy: by - 5, r: 6 });
    api.text('sent', api.narrow ? 10 : 330, api.narrow ? by + 24 : by, `read so far: ${now.sent} tokens`, { mono: true, size: 13, k: 'read' });
    return now;
  };
  const facts = (done) => { const a = account(question, run.steps.slice(0, done)); return { missing: a.missing, read: a.sent }; };

  const steps = [{
    caption: 'The question. The model decides what to look for first.', why: 'The words of the question are not always the words to search for.',
    render: (layer, api) => { frame(api, 0); api.box('docs', api.W / 2 - 85, top(api) + 30, 170, 60, `${data.library.size} documents`, { sub: `${k} per search`, k: null }); },
    data: { question: question.text, ...facts(0) },
  }];
  run.steps.forEach((s, i) => {
    const before = account(question, run.steps.slice(0, i)).missing.length;
    const after = account(question, run.steps.slice(0, i + 1)).missing.length;
    steps.push({
      caption: `Search ${i + 1}: "${s.query}". ${s.ids.length ? `${s.fresh.length} new, ${s.ids.length - s.fresh.length} seen before.` : 'Nothing holds these words.'}`,
      why: after < before ? (after ? 'One part is in view. The next search is for the part that is missing.' : 'Everything the answer needs is in view.') : 'This brought no part of the answer. Another wording is next, if the budget allows it.',
      render: (layer, api) => {
        const y = top(api);
        api.box('query', 10, y, api.narrow ? api.W - 20 : 300, 40, cut(s.query, api.narrow ? 36 : 32), { on: true, k: 'search' });
        if (!s.ids.length) api.text('none', 20, y + 70, 'no document', { muted: true });
        s.ids.forEach((doc, j) => {
          const fresh = s.fresh.includes(doc);
          const hit = question.needs.some((n) => data.library.get(doc).includes(n.fact));
          const x = api.narrow ? 24 : 360;
          const w = api.narrow ? api.W - 34 : 340;
          api.box(`doc-${doc}`, x, y + (api.narrow ? 50 : 0) + j * (api.narrow ? 39 : 34), w, api.narrow ? 34 : 30, fresh ? doc : `${doc}, seen`, { dim: !fresh, on: fresh && hit, mono: true, size: 13, k: 'result' });
        });
        frame(api, i + 1);
      },
      data: { search: s.query, result: s.text, ...facts(i + 1) },
      ...(i === 0 && run.steps.length > 1 ? { ask: { q: 'After this search, will the model have everything it needs?', choices: ['Yes', 'No'], accept: 'No', reveal: 'No. Look at the list of what is needed: a part is still missing, so the loop goes on.' } } : {}),
    });
  });
  const other = oneSearch(data, question, k);
  steps.push({
    caption: run.why === 'the model answered' ? `The model stops: ${run.status}.` : `The budget is used up: ${run.status}.`,
    why: `One search with the question itself: ${other.status}, ${other.sent} tokens read.`,
    render: (layer, api) => {
      const y = top(api);
      const w = api.narrow ? api.W - 20 : 330;
      api.box('query', 10, y, w, 64, `loop: ${run.status}`, { sub: `${run.searches} searches, ${run.sent} tokens read`, on: true, k: 'loop' });
      api.box('once', api.narrow ? 10 : 370, api.narrow ? y + 80 : y, w, 64, `one search: ${other.status}`, { sub: `${other.sent} tokens read`, k: 'once' });
      frame(api, run.steps.length);
    },
    data: { loop: { status: run.status, searches: run.searches, returned: run.returned, sent: run.sent }, once: { status: other.status, documents: other.ids, sent: other.sent }, ...facts(run.steps.length) },
  });
  return { height: 330, steps };
}

if (!customElements.get('search-desk')) customElements.define('search-desk', SearchDesk);
window.LA.flows.register('search-loop', searchLoop);
