// "System design: search over a company's documents" lesson: the <search-planner> and the flow "one-closed-page".
// The port below is a copy of the arithmetic of code/_lib/search_plan.py. If that file changes, change this copy too.
// The company and all rates are invented. No model and no search runs here.

/* ---------- the port ---------- */

export const NEEDS = { right: 85, edit: 15, closed: 1, seconds: 2, dollars: 1500 };
const FOUND = {
  words: { 3: 62, 5: 68, 10: 75, 20: 80, 100: 88 },
  meaning: { 3: 68, 5: 75, 10: 82, 20: 87, 100: 94 },
  hybrid: { 3: 74, 5: 81, 10: 88, 20: 92, 100: 97 },
};
const KEEP = { 3: 90, 5: 94, 10: 97, 20: 99 };
const ANSWERS = { large: 95, small: 85 };
const PRICE = { large: [2, 10], small: [0.1, 0.5] };
const RERANK_PRICE = { 0: 0, 20: 30, 100: 150 };
const SYNC_PRICE = { night: 0, poll: 20, events: 60 };
const SEARCH_MS = { words: 40, meaning: 90, hybrid: 100 };
const RERANK_MS = { 0: 0, 20: 150, 100: 600 };
const FIRST_WORD_MS = { large: 900, small: 400 };
const HEARS = {
  night: { edit: 1440, permission: 1440, deletion: 1440 },
  poll: { edit: 10, permission: 1440, deletion: 1440 },
  events: { edit: 2, permission: 2, deletion: 2 },
};

export const latest = (change, d) => (d.live && change !== 'edit' ? 0 : HEARS[d.sync][change]);

export function month(d) {
  const found = d.rerank ? (FOUND[d.search][d.rerank] * KEEP[d.pages]) / 100 : FOUND[d.search][d.pages];
  const [into, out] = PRICE[d.model];
  return {
    right: (found * ANSWERS[d.model]) / 100,
    edit: latest('edit', d),
    closed: Math.max(latest('permission', d), latest('deletion', d)),
    seconds: (SEARCH_MS[d.search] + RERANK_MS[d.rerank] + (d.live ? 100 : 0) + FIRST_WORD_MS[d.model] + 20 * d.pages) / 1000,
    dollars: (150000 * ((400 + 400 * d.pages) * into + 200 * out)) / 1e6 + 300 + RERANK_PRICE[d.rerank] + SYNC_PRICE[d.sync],
  };
}

export function brokenLimits(d, needs = NEEDS) {
  const m = month(d);
  return [...(m.right >= needs.right - 1e-9 ? [] : ['right']), ...['edit', 'closed', 'seconds', 'dollars'].filter((name) => m[name] > needs[name] + 1e-9)];
}

/* ---------- small helpers ---------- */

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
const span = (minutes) => (minutes === 0 ? 'at once' : minutes < 60 ? `${minutes} min` : `${minutes / 60} hours`);
const DRAFT = { search: 'meaning', rerank: 0, pages: 5, model: 'large', sync: 'night', live: false };
const NAMES = { right: 'too few right answers', edit: 'edits too late', closed: 'closed pages stay', seconds: 'too slow', dollars: 'too expensive' };

/* ---------- <search-planner> ---------- */

const CSS = `
.part > search-planner { max-width: var(--wide); clear: right; }
search-planner { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
search-planner p, search-planner ul { margin: 0; }
search-planner section { padding: var(--box); }
search-planner section + section { border-top: 1px solid var(--line); }
.part search-planner h4 { margin: 0 0 .9rem; }
search-planner .sp-controls { display: grid; grid-template-columns: 1fr 1fr; gap: 1.1rem 1.6rem; }
search-planner .sp-label { margin: 0 0 .35rem; font-size: .9375rem; }
search-planner .sp-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
search-planner .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
search-planner .sp-reset { grid-column: 1 / -1; }
search-planner .sp-verdict { font-weight: 600; line-height: 1.6; }
search-planner .sp-rows { list-style: none; padding: 0; margin: 1rem 0 0; display: grid; gap: .5rem; }
search-planner .sp-rows li { margin: 0; display: grid; grid-template-columns: 1.2rem minmax(0, 1.7fr) minmax(0, .9fr) minmax(0, 1fr); gap: .25rem .75rem; font-size: .9375rem; line-height: 1.5; font-variant-numeric: tabular-nums; }
search-planner .sp-allowed { color: var(--muted); }
search-planner .bad { color: var(--bad); }
search-planner .ok { color: var(--ok); }
@container (max-width: 560px) {
  search-planner .sp-controls { grid-template-columns: 1fr; }
  search-planner .sp-rows li { grid-template-columns: 1.2rem minmax(0, 1fr) auto; }
  search-planner .sp-allowed { grid-column: 2 / -1; font-size: .875rem; }
}
.fb.sp-bad { stroke: var(--bad); } .ft.sp-bad { fill: var(--bad); } .fb.sp-ok { stroke: var(--ok); } .ft.sp-ok { fill: var(--ok); }`;

class SearchPlanner extends HTMLElement {
  connectedCallback() {
    if (this.plan) return;
    this.plan = { ...DRAFT };
    this.syncs = [];
    const buttons = (field, label, options) => h('div', {}, h('p', { class: 'sp-label' }, label),
      h('div', { class: 'sp-buttons', role: 'group', 'aria-label': label }, ...options.map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.plan[field] = value; this.changed(); } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(this.plan[field] === value)));
        return b;
      })));
    this.verdict = h('p', { class: 'sp-verdict', role: 'status' });
    this.rows = h('ul', { class: 'sp-rows' });
    this.append(
      h('section', { 'aria-label': 'Your design' }, h('h4', {}, 'Your design'), h('div', { class: 'sp-controls' },
        buttons('search', 'Search', [['words', 'Words'], ['meaning', 'Meaning'], ['hybrid', 'Both']]),
        buttons('rerank', 'A reranker reads', [[0, 'Nothing'], [20, '20'], [100, '100']]),
        buttons('pages', 'Pieces in the prompt', [[3, '3'], [5, '5'], [10, '10'], [20, '20']]),
        buttons('model', 'The model', [['large', 'Large'], ['small', 'Small']]),
        buttons('sync', 'The index hears of changes', [['night', 'At night'], ['poll', 'Every 10 min'], ['events', 'By events']]),
        buttons('live', 'Ask the source before the prompt', [[false, 'No'], [true, 'Yes']]),
        h('div', { class: 'sp-reset' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.plan = { ...DRAFT }; this.changed(); } }, 'Reset')))),
      h('section', { 'aria-label': 'What it means' }, h('h4', {}, 'Five limits'), this.verdict, this.rows));
    this.draw();
  }

  get value() { return this.plan ? JSON.stringify(this.plan) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((f) => f());
    const m = month(this.plan);
    const broken = brokenLimits(this.plan);
    this.verdict.replaceChildren(broken.length
      ? h('span', { class: 'bad' }, `Breaks: ${broken.map((b) => NAMES[b]).join(', ')}.`)
      : h('span', { class: 'ok' }, 'Keeps every limit.'));
    const row = (limit, name, value, allowed) => {
      const bad = broken.includes(limit);
      return h('li', { class: bad ? 'bad' : '' }, h('span', { 'aria-hidden': 'true' }, bad ? '✗' : '✓'), h('span', {}, name), h('span', {}, value), h('span', { class: 'sp-allowed' }, allowed));
    };
    this.rows.replaceChildren(
      row('right', 'Right answers', `${(m.right - 1e-9).toFixed(1)} of 100`, `at least ${NEEDS.right}`),
      row('edit', 'An edit is findable after', span(m.edit), `at most ${NEEDS.edit} min`),
      row('closed', 'A closed page is gone after', span(m.closed), `at most ${NEEDS.closed} min`),
      row('seconds', 'First word, slow case', `${m.seconds.toFixed(2)} s`, `at most ${NEEDS.seconds} s`),
      row('dollars', 'Bill', `$${Math.round(m.dollars).toLocaleString('en-US')} a month`, `at most $${NEEDS.dollars.toLocaleString('en-US')}`));
  }
}

/* ---------- flow: one-closed-page ---------- */

function oneClosedPage(input) {
  const d = input ? JSON.parse(input) : DRAFT;
  const late = latest('permission', { ...d, live: false });
  const knows = late <= 5;                     // closed at 10:00, asked at 10:05
  const leaks = !knows && !d.live;
  const names = ['source', 'index', 'search', 'last check', 'prompt'];
  const at = (api, i) => (api.narrow ? [12, 8 + i * 74, 150, 54] : [8 + i * 144, 34, 122, 60]);
  const scene = (now, subs = {}, marks = {}) => (layer, api) => {
    names.forEach((label, i) => {
      const [x, y, w, hh] = at(api, i);
      if (i) {
        const o = { dim: i > now };
        if (api.narrow) api.arrow(`a${i}`, x + 75, y - 18, x + 75, y - 3, o);
        else api.arrow(`a${i}`, x - 20, y + 30, x - 3, y + 30, o);
      }
      api.box(`s${i}`, x, y, w, hh, label, { on: i === now && !marks[i], dim: i > now, cls: marks[i] ? `sp-${marks[i]}` : '', k: 'page' });
      if (subs[i]) api.text(`t${i}`, api.narrow ? x + w + 12 : x + w / 2, api.narrow ? y + 32 : y + hh + 24, subs[i], { anchor: api.narrow ? 'start' : 'middle', muted: true });
    });
  };
  const hears = { night: 'The index compares once a day.', poll: 'The index asks for edited pages every 10 minutes. This page was not edited, only closed.', events: 'The source sent an event. It takes up to 2 minutes.' }[d.sync];
  const subs = { 0: 'closed 10:00' };
  const marks = { 0: 'ok' };
  const steps = [{ caption: '10:00. The offer is closed to everybody except the board.', why: 'The source knows it from this second on. Nobody told your index yet.', render: scene(0, subs, marks), data: { page: { source: 'closed', index: 'open' } } }];
  subs[1] = knows ? 'knows it' : 'still open'; marks[1] = knows ? 'ok' : 'bad';
  steps.push({ caption: knows ? '10:02. The index knows it too.' : '10:05. In the index, the page is still open.', why: `${hears} At worst it knows after ${span(late)}.`, render: scene(1, { ...subs }, { ...marks }), data: { page: { source: 'closed', index: knows ? 'closed' : 'open' } } });
  subs[2] = knows ? 'left out' : 'first place'; marks[2] = knows ? 'ok' : 'bad';
  steps.push({ caption: knows ? '10:05. Iva asks. The search leaves the page out.' : '10:05. Iva asks, and the closed page comes first.', why: 'The search filters with the permissions that the index holds. It cannot know better.', render: scene(2, { ...subs }, { ...marks }), data: { page: { search: knows ? 'left out' : 'first place' } } });
  if (d.live) marks[3] = 'ok';
  else if (leaks) marks[3] = 'bad';
  subs[3] = d.live ? (knows ? 'all allowed' : 'says no') : 'none';
  steps.push({ caption: d.live ? (knows ? 'The source is asked about each winner. This page is not among them.' : 'The source is asked about each winner. For this page it says no.') : 'Nobody asks the source. The design has no last check.',
    why: d.live ? (knows ? 'It is still useful: events get lost, and the check does not depend on them.' : 'The next page of the ranking takes the free place.') : (leaks ? 'The copy decides alone, and the copy is old.' : 'This time the copy was right. If that one event had been lost, nothing would notice before the nightly comparison.'),
    render: scene(3, { ...subs }, { ...marks }), data: { page: { asked: d.live } },
    ask: { q: 'Does the closed page reach the model?', choices: ['yes', 'no'], accept: leaks ? 'yes' : 'no', reveal: leaks ? 'Yes. The index still holds the old permission, and nothing checks again.' : `No. ${knows ? 'The index had heard of it.' : 'The source said no.'}` } });
  subs[4] = leaks ? 'closed page in' : 'without it'; marks[4] = leaks ? 'bad' : 'ok';
  steps.push({ caption: leaks ? 'The model reads the closed offer, and tells Iva the day rate.' : 'The model never sees the offer. Iva reads: “I found no offer.”',
    why: leaks ? 'It is well written, it has a citation, and it is a leak.' : 'The same sentence as for an offer that never existed.', render: scene(4, { ...subs }, { ...marks }), data: { page: { in_the_prompt: leaks } } });
  return { height: 140, steps };
}

if (!document.getElementById('search-planner-css')) document.head.append(h('style', { id: 'search-planner-css' }, CSS));
if (!customElements.get('search-planner')) customElements.define('search-planner', SearchPlanner);
window.LA.flows.register('one-closed-page', oneClosedPage);
