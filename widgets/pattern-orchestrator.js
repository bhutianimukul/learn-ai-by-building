// "Patterns 5: orchestrator and workers" lesson: <crew-board> and the flow "lead-and-workers".
// The pages, the stand-ins, the plan check, the merge and the bill are copied from code/_lib/lead_workers.py. If that
// file changes, change this copy too. The model is a STAND-IN made of rules. Here the seconds are computed, not waited.

/* ---------- the logic, as in lead_workers.py ---------- */

const PAGES = {
  'price-page': { date: '2026-11-03', text: 'Kestrel is a managed database for teams of every size. You pay for one plan and add nothing later. Monthly price: 90 dollars. Storage limit: 4 TB. You can change the plan at any time, and we count the days you used. Taxes depend on your country. Students and open projects can write to us about a lower price.' },
  'docs-limits': { date: '2025-03-14', text: 'This page lists the limits of a Kestrel database. A request over a limit is refused with an error that names it. Storage limit: 2 TB. Open connections: 500. Ask for a higher limit in the console. We answer such a request within a working day. Limits are counted for each database and not for each account.' },
  'status-page': { date: '2026-12-01', text: 'This page shows how the service has done. We count a minute as lost when more than one request in a hundred fails. Uptime last year: 99.95%. Longest outage: 3 hours. Every incident has a report with its cause and what we changed. You can get a message when a new incident is opened.' },
  'support-page': { date: '2026-09-20', text: 'Our support team answers by email and chat. Tell us the name of your database and the time of the problem. Support hours: weekdays, 8 to 18. First answer: within 4 hours. Paid plans go before free ones. For a lost password use the link on the login page, because support cannot change it for you.' },
};
const TOPICS = [['price', 'price-page'], ['monthly cost', 'price-page'], ['limits', 'docs-limits'], ['uptime', 'status-page'], ['support', 'support-page'], ['security', 'security-page']];
const PROMPTS = {
  lead: 'Split the question into tasks that can be done at the same time. Reply with a JSON list. Each task has a topic, a goal and one page to read. The pages are price-page, docs-limits, status-page and support-page.',
  worker: 'You do one task for a lead. Read the page and reply with JSON only: a list of facts, each with fact, value, source and date.',
  writer: 'Answer the question from these findings only. Say which facts are in conflict and which topics have no answer.',
};
const LEAD = 2;
const WRITER = 2;
const LIMIT = 20;
const USUAL = { 'price-page': 2, 'docs-limits': 5, 'status-page': 3, 'support-page': 4 };

const tokens = (s) => Math.ceil([...s].length / 4);
/** json.dumps: a space after each comma and colon. */
function dumps(v) {
  if (Array.isArray(v)) return `[${v.map(dumps).join(', ')}]`;
  if (v && typeof v === 'object') return `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${dumps(x)}`).join(', ')}}`;
  return JSON.stringify(v);
}

/** "the price, the limits and the uptime" */
function questionFor(topics) {
  const words = topics.map((t) => `the ${t}`);
  const list = words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`;
  return `Can we move to Kestrel?${list ? ` We need to know ${list}.` : ''}`;
}
const askLead = (question) => TOPICS.filter(([topic]) => question.toLowerCase().includes(topic))
  .map(([topic, page]) => ({ topic, goal: `Find what the page says about the ${topic}.`, page }));

function checkPlan(plan, most = 5) {
  const keep = [];
  const dropped = [];
  const seen = {};
  for (const task of plan) {
    if (!Object.hasOwn(PAGES, task.page)) dropped.push([task.topic, `no page called ${task.page}`]);
    else if (Object.hasOwn(seen, task.page)) dropped.push([task.topic, `same page as ${seen[task.page]}`]);
    else if (keep.length === most) dropped.push([task.topic, `more than ${most} tasks`]);
    else { seen[task.page] = task.topic; keep.push(task); }
  }
  return { keep, dropped };
}
const findFacts = (page) => [...PAGES[page].text.matchAll(/([A-Z][a-z ]+): ([^:]+?)\.(?= |$)/g)]
  .map(([, fact, value]) => ({ fact: fact.toLowerCase(), value, source: page, date: PAGES[page].date }));

/** Start and end of each task when at most `width` run at once. */
function schedule(seconds, width) {
  const free = Array(width).fill(0);
  return seconds.map((s) => {
    const place = free.indexOf(Math.min(...free));
    const start = free[place];
    free[place] += s;
    return [start, free[place]];
  });
}

function merge(outcomes) {
  const claims = new Map();
  for (const o of outcomes) for (const c of o.facts ?? []) claims.set(c.fact, [...(claims.get(c.fact) ?? []), c]);
  const facts = {};
  const conflicts = [];
  for (const [fact, found] of claims) {
    facts[fact] = found.reduce((best, c) => (c.date > best.date ? c : best));
    if (new Set(found.map((c) => c.value)).size > 1) conflicts.push({ fact, claims: found });
  }
  return { facts, conflicts, missing: outcomes.filter((o) => o.error).map((o) => [o.task.topic, o.error]) };
}
/** Experiment 2: every worker writes into one dictionary when it is done. */
function lastWins(outcomes) {
  const facts = {};
  outcomes.map((o, i) => [o, i]).sort(([a, i], [b, j]) => a.end - b.end || i - j)
    .forEach(([o]) => (o.facts ?? []).forEach((c) => { facts[c.fact] = c; }));
  return { facts, conflicts: [], missing: outcomes.filter((o) => o.error).map((o) => [o.task.topic, o.error]) };
}
function writeAnswer({ facts, conflicts, missing }) {
  return [
    ...Object.entries(facts).map(([fact, c]) => `${fact}: ${c.value} (${c.source}, ${c.date})`),
    ...conflicts.map((c) => `In conflict: ${c.fact}: ${c.claims.map((x) => `${x.value} (${x.source}, ${x.date})`).join(' or ')}`),
    ...missing.map(([topic, why]) => `No answer: ${topic} (${why})`),
  ].join('\n');
}

/** Everything that follows from the reader's choices. */
function runCrew({ topics, status, docs, width, rule }) {
  const question = questionFor(topics);
  const plan = askLead(question);
  const { keep, dropped } = checkPlan(plan);
  const took = keep.map(({ page }) => (page === 'status-page' && status === 'hangs' ? LIMIT : page === 'docs-limits' ? docs : USUAL[page]));
  const times = schedule(took, width);
  const outcomes = keep.map((task, i) => {
    const base = { task, start: times[i][0], end: times[i][1] };
    if (task.page !== 'status-page' || status === 'loads') return { ...base, facts: findFacts(task.page) };
    return { ...base, error: status === 'down' ? 'ConnectionError: status-page did not load' : 'TimeoutError' };
  });
  const merged = rule === 'last' ? lastWins(outcomes) : merge(outcomes);
  merged.missing.push(...dropped.filter(([, why]) => !why.startsWith('same page')));
  const answer = writeAnswer(merged);
  const calls = [
    { who: 'lead', input: tokens(PROMPTS.lead) + tokens(question), output: tokens(dumps(plan)) },
    ...outcomes.map((o) => ({ who: o.task.page, input: tokens(PROMPTS.worker) + tokens(o.task.goal) + tokens(PAGES[o.task.page].text), output: o.facts ? tokens(dumps(o.facts)) : 0 })),
    { who: 'writer', input: tokens(PROMPTS.writer) + tokens(question) + tokens(dumps(merged)), output: tokens(answer) },
  ];
  const sum = (k) => calls.reduce((n, c) => n + c[k], 0);
  return { question, plan, keep, dropped, outcomes, merged, answer, calls, input: sum('input'), output: sum('output'), slowest: Math.max(0, ...times.map((t) => t[1])),
    seconds: LEAD + Math.max(0, ...times.map((t) => t[1])) + WRITER,
    one: { input: tokens(PROMPTS.writer) + tokens(question) + tokens(Object.values(PAGES).map((p) => p.text).join('\n')), output: tokens(answer) } };
}

/* ---------- <crew-board> ---------- */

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
.part > crew-board { max-width: var(--wide); clear: right; }
crew-board { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
crew-board section { padding: var(--box); }
crew-board section + section { border-top: 1px solid var(--line); }
crew-board :is(p, ul) { margin: 0; }
crew-board fieldset { margin: 0; padding: 0; border: 0; }
crew-board legend { padding: 0; color: var(--muted); font-size: .875rem; }
crew-board .cb-topics { display: flex; flex-wrap: wrap; gap: 0 1.4rem; }
crew-board .cb-topics label { display: flex; align-items: center; gap: .5rem; min-height: 2.75rem; cursor: pointer; }
crew-board .cb-set { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .8rem 1rem; margin: .7rem 0 1.1rem; }
crew-board .cb-set label { color: var(--muted); font-size: .875rem; line-height: 1.5; }
crew-board .cb-set select { display: block; width: 100%; margin-top: .25rem; }
crew-board .cb-head { font-weight: 600; line-height: 1.6; }
crew-board .cb-rows { margin-top: 1rem; }
crew-board .cb-line { display: grid; grid-template-columns: 7.5rem minmax(0, 1fr) 4.5rem; gap: .75rem; align-items: center; min-height: 2rem; font-size: .9375rem; }
crew-board .cb-track { position: relative; height: .7rem; border-radius: 4px; background: var(--bg); }
crew-board .cb-bar { position: absolute; top: 0; bottom: 0; border-radius: 4px; background: var(--muted); }
crew-board .cb-bar.wait { background: var(--text); }
crew-board .cb-bar.bad { background: var(--bad); }
crew-board .cb-num { text-align: right; font: 400 .8125rem/1.4 var(--mono); color: var(--muted); }
crew-board .cb-small { margin-top: .6rem; color: var(--muted); font-size: .875rem; line-height: 1.55; }
crew-board .cb-answer { margin-top: 1rem; padding: 0; list-style: none; line-height: 1.65; }
crew-board .cb-answer li { margin: 0; overflow-wrap: anywhere; }
crew-board .bad { color: var(--bad); }
crew-board .warn { color: var(--accent); }
@container (max-width: 640px) { crew-board .cb-set { grid-template-columns: repeat(2, minmax(0, 1fr)); } crew-board .cb-line { grid-template-columns: 6rem minmax(0, 1fr) 3.4rem; gap: .5rem; } }
.fb.cb-err { stroke: var(--bad); } .ft.cb-err { fill: var(--bad); } .fa.cb-err { stroke: var(--bad); }`;

const CHOICES = {
  status: ['The status page', [['loads', 'loads'], ['down', 'gives an error'], ['hangs', 'never answers']]],
  docs: ['The limits page takes', [['5', '5 seconds'], ['1', '1 second']]],
  width: ['Workers at a time', [['4', 'all of them'], ['2', 'two'], ['1', 'one']]],
  rule: ['Two values for one fact', [['keep', 'newest, and report it'], ['last', 'last to finish wins']]],
};

class CrewBoard extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('crew-board-css')) document.head.append(h('style', { id: 'crew-board-css' }, CSS));
    this.state = { topics: TOPICS.map(([t]) => t), status: 'loads', docs: 5, width: 4, rule: 'keep', ran: false };
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.boxes = TOPICS.map(([topic]) => {
      const box = h('input', { type: 'checkbox', checked: true, onchange: () => this.update({ topics: this.boxes.filter((b) => b.checked).map((b) => b.value) }) });
      box.value = topic;
      return box;
    });
    const selects = Object.entries(CHOICES).map(([field, [label, options]]) => {
      const select = h('select', { onchange: () => this.update({ [field]: field === 'docs' || field === 'width' ? Number(select.value) : select.value }) },
        ...options.map(([value, text]) => h('option', { value }, text)));
      return h('label', {}, label, select);
    });
    this.head = h('p', { class: 'cb-head', role: 'status' });
    this.body = h('div');
    this.append(
      h('section', { 'aria-label': 'The question' },
        h('fieldset', {}, h('legend', {}, 'Can we move to Kestrel? We need to know:'),
          h('div', { class: 'cb-topics' }, ...this.boxes.map((b) => h('label', {}, b, b.value)))),
        h('div', { class: 'cb-set' }, ...selects),
        h('button', { type: 'button', class: 'btn primary', onclick: () => this.update({ ran: true }) }, 'Run')),
      h('section', { 'aria-label': 'The run' }, this.head, this.body));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  update(patch) {
    Object.assign(this.state, patch);
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.body.hidden = !this.state.ran;
    if (!this.state.ran) { this.head.textContent = 'Not run yet.'; return; }
    const r = runCrew(this.state);
    if (!r.plan.length) { this.head.textContent = 'The question names no topic, so the lead has nothing to split.'; this.body.hidden = true; return; }
    this.head.textContent = `${r.plan.length} ${r.plan.length === 1 ? 'task' : 'tasks'} in the plan, ${r.keep.length} ${r.keep.length === 1 ? 'worker' : 'workers'}, an answer after ${r.seconds} seconds.`;
    const line = (name, start, end, cls, what) => h('div', { class: 'cb-line' }, h('span', {}, name),
      h('span', { class: 'cb-track', 'aria-hidden': 'true' }, h('span', { class: `cb-bar ${cls}`, style: `left:${(100 * start) / r.seconds}%;width:${(100 * (end - start)) / r.seconds}%` })),
      h('span', { class: 'cb-num' }, what ?? `${start}–${end} s`));
    const rows = [line('lead', 0, LEAD, 'wait'),
      ...r.outcomes.map((o) => line(o.error ? `${o.task.topic} ✗` : o.task.topic, LEAD + o.start, LEAD + o.end, o.error ? 'bad' : o.end === r.slowest ? 'wait' : '')),
      line('writer', LEAD + r.slowest, r.seconds, 'wait')];
    this.body.replaceChildren(
      h('div', { class: 'cb-rows' }, ...rows),
      h('p', { class: 'cb-small' }, 'The bright bars decide how long the user waits.'),
      ...(r.dropped.length ? [h('p', { class: 'cb-small' }, `Not started: ${r.dropped.map(([t, why]) => `${t} (${why})`).join(', ')}.`)] : []),
      h('ul', { class: 'cb-answer', 'aria-label': 'The answer' }, ...r.answer.split('\n').filter(Boolean).map((t) => h('li', { class: t.startsWith('No answer') ? 'bad' : t.startsWith('In conflict') ? 'warn' : null }, t))),
      h('p', { class: 'cb-small' }, `${r.calls.length} calls, ${r.input} tokens in, ${r.output} out. One call that reads all four pages: ${r.one.input} in, ${r.one.output} out.`));
  }
}

/* ---------- flow: lead-and-workers ---------- */

function wrap(text, width, most) {
  const out = [''];
  for (const word of text.split(' ')) {
    const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
    if (next.length <= width || !out.at(-1)) out[out.length - 1] = next; else out.push(word);
  }
  const kept = out.slice(0, most).map((s) => (s.length > width ? `${s.slice(0, width - 1)}…` : s));
  if (out.length > most) kept[most - 1] = `${kept[most - 1].slice(0, width - 1)}…`;
  return kept;
}

function leadAndWorkers(input) {
  const state = input ? JSON.parse(input) : null;
  if (!state?.ran) throw Object.assign(new Error('Press Run above first.'), { notReady: true });
  const r = runCrew(state);
  if (!r.keep.length) throw Object.assign(new Error('No worker can start for this question. Tick another topic.'), { notReady: true });
  const n = r.plan.length;

  /** A row of small boxes, two in a row on a phone. */
  const seat = (api, i, count) => {
    const cols = api.narrow ? 2 : count;
    const w = api.narrow ? 160 : Math.min(150, (700 - 10 * (cols - 1)) / cols);
    return { x: (api.narrow ? 14 : (720 - cols * w - (cols - 1) * 10) / 2) + (i % cols) * (w + (api.narrow ? 12 : 10)), y: 96 + Math.floor(i / cols) * 58, w, h: 48 };
  };
  const top = (api, label, on) => api.box('top', api.narrow ? 90 : 270, 14, 180, 48, label, { on, k: null });
  const low = (api) => (api.narrow ? 96 + Math.ceil(r.keep.length / 2) * 58 + 24 : 196);
  const say = (api, id, y, text, o = {}) => wrap(text, api.narrow ? 42 : 86, 3).forEach((t, j) => api.text(`${id}-${j}`, api.narrow ? 14 : 24, y + j * 21, t, { size: api.narrow ? 14 : 15, k: null, ...o }));
  const workers = (api, look) => r.keep.forEach((task, i) => {
    const s = seat(api, i, r.keep.length);
    const { sub, bad, on } = look(r.outcomes[i], i);
    api.arrow(`go-${task.topic}`, api.narrow ? 180 : 360, 64, s.x + s.w / 2, s.y - 3, { dim: api.narrow && i > 1, k: null });
    api.box(`t-${task.topic}`, s.x, s.y, s.w, s.h, task.topic, { sub, on, cls: bad ? 'cb-err' : '', k: 'tasks' });
  });

  const steps = [
    { caption: 'One question arrives.', why: 'Nobody has written down its parts.', data: { question: r.question },
      render: (layer, api) => { top(api, 'the question', true); say(api, 'q', 104, r.question, { k: 'question' }); } },
    { caption: `The lead splits it into ${n} ${n === 1 ? 'task' : 'tasks'}.`, why: 'This is a model\'s reply. Nothing has been checked.', data: { tasks: r.plan },
      render: (layer, api) => { top(api, 'lead', true); r.plan.forEach((task, i) => { const s = seat(api, i, n); api.box(`t-${task.topic}`, s.x, s.y, s.w, s.h, task.topic, { sub: api.narrow || n < 6 ? task.page : undefined, k: 'tasks' }); }); } },
    { caption: `Your code checks the plan. ${r.keep.length} ${r.keep.length === 1 ? 'worker starts' : 'workers start'}.`,
      why: r.dropped.length ? `Not started: ${r.dropped.map(([t, why]) => `${t} (${why})`).join(', ')}.` : 'Every task has its own page.',
      data: { tasks: r.keep, dropped: r.dropped }, render: (layer, api) => { top(api, 'your code', true); workers(api, (o) => ({ sub: o.task.page })); } },
    { caption: `The workers are done after ${r.slowest} seconds.`, why: state.width >= r.keep.length ? 'They ran together, so the slowest one decides.' : `Only ${state.width} at a time, so some had to wait for a place.`,
      data: { tasks: r.outcomes.map((o) => ({ topic: o.task.topic, start: o.start, end: o.end })) },
      render: (layer, api) => { top(api, 'your code'); workers(api, (o) => ({ sub: `${o.start} to ${o.end} s`, on: o.end === r.slowest })); },
      ask: { q: `The workers take ${r.outcomes.map((o) => o.end - o.start).join(', ')} seconds, ${state.width >= r.keep.length ? 'all at the same time' : `at most ${state.width} at a time`}. When is the last one done?`, kind: 'number', accept: r.slowest, reveal: `After ${r.slowest} seconds. One after another it would be ${r.outcomes.reduce((a, o) => a + o.end - o.start, 0)}.` } },
    { caption: `${r.outcomes.length} ${r.outcomes.length === 1 ? 'task' : 'tasks'}, ${r.outcomes.length} ${r.outcomes.length === 1 ? 'outcome' : 'outcomes'}.`, why: r.outcomes.some((o) => o.error) ? 'A failure is an outcome too. The others keep their results.' : 'Each one brought facts, with a source and a date.',
      data: { tasks: r.outcomes.map((o) => ({ topic: o.task.topic, ...(o.error ? { error: o.error } : { facts: o.facts })})) },
      render: (layer, api) => { top(api, 'your code'); workers(api, (o) => ({ sub: o.error ? 'error' : `${o.facts.length} facts`, bad: !!o.error })); } },
  ];
  const both = ['price', 'monthly cost'].some((t) => state.topics.includes(t)) && state.topics.includes('limits');
  if (both) {
    const winner = r.merged.facts['storage limit'];
    steps.push({ caption: state.rule === 'last' ? `The last to finish wins: ${winner.value}. The other value is gone.` : `The newer page wins: ${winner.value}. The conflict is kept.`,
      why: state.rule === 'last' ? 'Nobody will learn that two pages disagree.' : 'Both claims go to the writer, with source and date.', data: { value: winner, conflicts: r.merged.conflicts },
      render: (layer, api) => {
        top(api, 'your code merges');
        ['price-page', 'docs-limits'].forEach((page, i) => {
          const c = findFacts(page).find((f) => f.fact === 'storage limit');
          const x = api.narrow ? 14 + i * 172 : 190 + i * 180;
          api.box(`claim-${page}`, x, 96, 160, 52, c.value, { sub: api.narrow ? c.date : `${page}, ${c.date.slice(0, 4)}`, on: c.value === winner.value, dim: state.rule === 'last' && c.value !== winner.value, k: 'conflicts' });
        });
        say(api, 'limit', 186, `storage limit: ${winner.value}${state.rule === 'last' ? '' : ', and the pages disagree'}`, { k: 'value' });
      },
      ask: { q: 'Two workers bring a storage limit: 4 TB from November 2026 and 2 TB from March 2025. Which value does your merge rule choose?', choices: ['4 TB', '2 TB'], accept: winner.value, reveal: state.rule === 'last' ? 'The one that arrived last. The dates play no part.' : 'The newer page. And the conflict is recorded.' } });
  }
  steps.push({ caption: `The writer answers after ${r.seconds} seconds.`, why: `${LEAD} for the lead, ${r.slowest} for the workers, ${WRITER} for the writer.`, data: { answer: r.answer, tokens: { in: r.input, out: r.output } },
    render: (layer, api) => {
      top(api, 'writer', true);
      r.answer.split('\n').forEach((t, j) => api.text(`line-${j}`, api.narrow ? 14 : 24, 92 + j * 22, wrap(t, api.narrow ? 44 : 88, 1)[0], { size: api.narrow ? 13 : 15, k: 'answer', cls: t.startsWith('No answer') ? 'cb-err' : '' }));
    } });
  return { height: 300, steps };
}

if (!customElements.get('crew-board')) customElements.define('crew-board', CrewBoard);
window.LA.flows.register('lead-and-workers', leadAndWorkers);
