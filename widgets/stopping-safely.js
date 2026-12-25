// "Stopping safely" lesson: the <stop-bench> and the flow "stop-guards".
// The tools, the stand-in's rules, the guards and the loop are copied from code/_lib/stopping.py. If that file changes,
// change this copy too. No model runs here. Every number is computed from the reader's choices.

/* ---------- the tools ---------- */

const TOTALS = [120, 80, 200, 50, 75, 310, 90, 60, 145, 220, 30, 100];
const INVOICES = Object.fromEntries(TOTALS.map((total, i) => [`INV-${101 + i}`, total]));
const JOBS = {
  'export-7': ['20% done', '40% done', '60% done', '80% done', 'finished'],
  'export-8': ['running', 'running', 'running', 'running', 'finished'],
};
const tool = (name, description, argument) => ({ name, description, input_schema: { type: 'object', properties: { [argument]: { type: 'string' } }, required: [argument] } });
const TOOLS = [tool('get_invoice', 'The total of one invoice, by its id.', 'invoice_id'), tool('job_status', 'How far one export job is.', 'job')];

/** json.dumps: a space after each comma and colon. */
function dumps(v) {
  if (Array.isArray(v)) return `[${v.map(dumps).join(', ')}]`;
  if (v && typeof v === 'object') return `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${dumps(x)}`).join(', ')}}`;
  return JSON.stringify(v);
}

/** `looks` is the outside world: how often each job has been looked at. */
function runTool(name, input, looks) {
  if (name === 'job_status') {
    const steps = JOBS[input.job];
    if (!steps) return ['Error: no such job.', true];
    looks[input.job] = (looks[input.job] ?? 0) + 1;
    return [dumps({ status: steps[Math.min(looks[input.job], steps.length) - 1] }), false];
  }
  const id = input.invoice_id;
  if (Object.hasOwn(INVOICES, id)) return [dumps({ total: INVOICES[id] }), false];
  return [id.endsWith('2291') ? 'Error: the archive timed out after 30 s.' : 'Error: no such invoice, check the spelling.', true];
}

/* ---------- the stand-in: persistent by design ---------- */

const MAX_OUT = 100;
const GROWTH = 200;
const estimate = (v) => Math.ceil(dumps(v).length / 4);
const sizeOf = (messages) => estimate([TOOLS, messages]);
const blocks = (content) => (typeof content === 'string' ? [{ type: 'text', text: content }] : content);
const textOf = (response) => response.content.map((b) => b.text ?? '').join('');
const costOf = (response) => response.input_tokens + response.output_tokens;

function standIn(messages, tools = true) {
  const question = blocks(messages[0].content)[0].text;
  const all = messages.flatMap((m) => blocks(m.content));
  const asked = all.filter((b) => b.type === 'tool_use');
  const results = new Map(all.filter((b) => b.type === 'tool_result').map((b) => [b.tool_use_id, b]));
  const pack = (content, stop_reason) => ({ content, stop_reason, input_tokens: sizeOf(messages), output_tokens: estimate(content) });
  const say = (text) => pack([{ type: 'text', text }], 'end_turn');
  const ask = (name, input) => pack([{ type: 'tool_use', id: `toolu_${String(asked.length + 1).padStart(2, '0')}`, name, input }], 'tool_use');
  const last = asked.length ? results.get(asked.at(-1).id).content : '';

  const job = question.match(/export-\d+/)?.[0];
  if (job) {
    const status = last.startsWith('{') ? JSON.parse(last).status : 'not checked';
    if (status === 'finished') return say(`${job} has finished.`);
    return tools ? ask('job_status', { job }) : say(`${job} has not finished. Last seen: ${status}.`);
  }
  const named = [...question.matchAll(/INV-(\d+)/g)].map((m) => Number(m[1]));
  if (!named.length) return say('I can add up invoices such as INV-101 to INV-112, or wait for a job such as export-7.');
  const ids = [];
  for (let n = named[0]; n <= named.at(-1) && ids.length < 20; n += 1) ids.push(`INV-${n}`);
  const totals = {};
  for (const b of asked) if (!results.get(b.id).is_error) totals[b.input.invoice_id] = JSON.parse(results.get(b.id).content).total;
  const missing = ids.filter((i) => !(i in totals));
  const found = Object.values(totals).reduce((a, b) => a + b, 0);
  if (!missing.length) return say(ids.length > 1 ? `The ${ids.length} invoices add up to ${found}.` : `${ids[0]} is ${found}.`);
  if (tools) {
    const number = missing[0].split('-')[1];
    const spellings = [missing[0], missing[0].toLowerCase(), `INV ${number}`, number];
    const tries = asked.filter((b) => spellings.includes(b.input.invoice_id)).length;
    return ask('get_invoice', { invoice_id: last.includes('spelling') ? spellings[tries % 4] : missing[0] });
  }
  if (ids.length === 1) return say(asked.length ? `I could not read ${ids[0]}. The last attempt said: ${last}` : `I did not look up ${ids[0]}.`);
  return say(`Not finished. I read ${Object.keys(totals).length} of ${ids.length} invoices. They add up to ${found} so far. Not read: ${missing[0]} to ${missing.at(-1)}.`);
}

/* ---------- the guards and the loop ---------- */

const WHY = { turn_limit: 'the turn limit was reached', token_budget: 'the token budget is used up', stuck: 'the same request keeps giving the same result' };

/** One run. `reserve: false` is the naive budget check, which only looks at what has been spent. */
export function runSafely({ question, maxTurns = 10, budget = 8000, repeats = 3, reserve = true }) {
  const messages = [{ role: 'user', content: question }];
  const history = [];
  const looks = {};
  const rounds = []; // one per check at the top of the loop: what the guards saw, and what the round did
  let spent = 0;
  for (;;) {
    const turns = rounds.length;
    const size = sizeOf(messages);
    let streak = history.length ? 1 : 0;
    while (streak && streak < history.length && history.at(-1 - streak) === history.at(-1)) streak += 1;
    const need = reserve ? size + MAX_OUT + size + GROWTH + MAX_OUT : 0;
    const round = { turns, spent, need, streak };
    rounds.push(round);
    const room = reserve ? spent + need <= budget : spent < budget;
    const why = turns >= maxTurns ? 'turn_limit' : streak >= repeats ? 'stuck' : room ? null : 'token_budget';
    if (why) {
      const note = { type: 'text', text: `Stop now: ${WHY[why]}. Answer from what is above and say what is missing.` };
      const closing = [...messages.slice(0, -1), { role: 'user', content: [...blocks(messages.at(-1).content), note] }];
      let answer = `Stopped: ${WHY[why]}. There is no final answer.`;
      let by = 'your code';
      if (sizeOf(closing) + MAX_OUT <= budget - spent) {
        const response = standIn(closing, false);
        spent += costOf(response);
        answer = textOf(response);
        by = 'the stand-in, tools off';
      }
      return { status: why, answer, by, turns, tokens: spent, rounds };
    }
    const response = standIn(messages);
    spent += costOf(response);
    round.cost = costOf(response);
    messages.push({ role: 'assistant', content: response.content });
    if (response.stop_reason !== 'tool_use') return { status: 'done', answer: textOf(response), by: 'the stand-in', turns: turns + 1, tokens: spent, rounds };
    const [request] = response.content;
    const [text, failed] = runTool(request.name, request.input, looks);
    Object.assign(round, { asked: Object.values(request.input)[0], name: request.name, result: text, failed });
    history.push(dumps([request.name, request.input, text]));
    messages.push({ role: 'user', content: [{ type: 'tool_result', tool_use_id: request.id, content: text, is_error: failed }] });
  }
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
const num = (n) => n.toLocaleString('en-US');
const plural = (n, word) => `${num(n)} ${word}${n === 1 ? '' : 's'}`;
const OFF = 99;

const TASKS = {
  'Add up 12 invoices': 'Add up the invoices INV-101 to INV-112.',
  'An invoice in a broken archive': 'What is the total of invoice INV-2291?',
  'An invoice that does not exist': 'What is the total of invoice INV-9999?',
  'Wait for a job': 'Tell me when export-7 has finished.',
};
const STATUS = { done: 'done', turn_limit: 'stopped by the turn limit', token_budget: 'stopped by the token budget', stuck: 'stopped by the repeat check' };

/* ---------- <stop-bench> ---------- */

const CSS = `
.part > stop-bench { max-width: var(--wide); clear: right; }
stop-bench { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
stop-bench :is(p, ol) { margin: 0; }
stop-bench section { padding: var(--box); }
stop-bench section + section { border-top: 1px solid var(--line); }
stop-bench label, stop-bench .sb-label { display: block; margin-bottom: .4rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
stop-bench .sb-row { display: flex; flex-wrap: wrap; gap: .5rem; }
stop-bench .btn { max-width: 100%; white-space: normal; text-align: left; }
stop-bench .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
stop-bench .sb-limits { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); gap: 1.1rem 2rem; }
stop-bench input[type=range] { width: 100%; min-height: 2.75rem; margin: 0; accent-color: var(--accent); }
stop-bench output { color: var(--text); font-weight: 600; }
stop-bench .sb-answer { overflow-wrap: anywhere; }
stop-bench .sb-end { font-weight: 600; margin-bottom: .4rem; }
stop-bench .sb-meta { margin-top: .4rem; color: var(--muted); font-size: .875rem; }
stop-bench .sb-meter { position: relative; height: .75rem; margin: .9rem 0 .35rem; border-radius: 6px; background: var(--bg); border: 1px solid var(--line); overflow: hidden; }
stop-bench .sb-meter i { position: absolute; inset: 0 auto 0 0; background: var(--ok); }
stop-bench .sb-meter i.over { background: var(--bad); }
stop-bench .sb-list { max-height: 19rem; margin-top: 1rem; padding: 0; overflow-y: auto; list-style: none; border-top: 1px solid var(--line); }
stop-bench .sb-list li { display: grid; grid-template-columns: 2rem minmax(0, 1fr) auto; gap: 0 .75rem; margin: 0; padding: .4rem 0; border-bottom: 1px solid var(--line); font: 400 .8125rem/1.5 var(--mono); overflow-wrap: anywhere; }
stop-bench .sb-list span:first-child, stop-bench .sb-list span:last-child { color: var(--muted); }
stop-bench .bad { color: var(--bad); }
.fb.sb-err { stroke: var(--bad); } .ft.sb-err { fill: var(--bad); }
.sb-track { fill: none; stroke: var(--line); }
.sb-fill { fill: var(--muted); } .sb-need { fill: none; stroke: var(--text); stroke-dasharray: 4 3; } .sb-fill.sb-err { fill: var(--bad); }`;
if (!document.getElementById('stop-bench-css')) document.head.append(h('style', { id: 'stop-bench-css' }, CSS));

class StopBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { question: TASKS['Add up 12 invoices'], maxTurns: 10, budget: 8000, repeats: 3, reserve: true };
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.picks = [];
    const uid = `sb-${Math.random().toString(36).slice(2, 8)}`;
    const group = (label, field, options) => h('div', {}, h('span', { class: 'sb-label' }, label),
      h('div', { class: 'sb-row', role: 'group', 'aria-label': label }, ...options.map(([text, value]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, text);
        b.sync = () => b.setAttribute('aria-pressed', String(this.state[field] === value));
        this.picks.push(b);
        return b;
      })));
    const slider = (label, field, min, max, step) => {
      const out = h('output', { for: `${uid}-${field}` });
      const input = h('input', { id: `${uid}-${field}`, type: 'range', min, max, step, value: this.state[field], oninput: () => { this.state[field] = Number(input.value); this.changed(); } });
      input.sync = () => { out.textContent = num(this.state[field]); };
      this.picks.push(input);
      return h('div', {}, h('label', { for: input.id }, `${label}: `, out), input);
    };
    this.end = h('div', { role: 'status' });
    this.list = h('ol', { class: 'sb-list', tabindex: '0', 'aria-label': 'Every round of the run' });
    this.append(
      h('section', { 'aria-label': 'The task' }, group('The task', 'question', Object.entries(TASKS))),
      h('section', { 'aria-label': 'The limits' }, h('div', { class: 'sb-limits' },
        slider('Turn limit', 'maxTurns', 1, 20, 1),
        slider('Token budget', 'budget', 500, 10000, 100),
        group('Stop when the same thing happens', 'repeats', [['3 times', 3], ['never check', OFF]]),
        group('The budget check', 'reserve', [['keeps room for a final answer', true], ['looks only at what is spent', false]]))),
      h('section', { 'aria-label': 'The run' }, this.end, this.list));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.picks.forEach((p) => p.sync());
    const run = runSafely(this.state);
    const { budget } = this.state;
    const over = run.tokens > budget;
    const fill = h('i', { class: over ? 'over' : null });
    fill.style.width = `${Math.min(100, (100 * run.tokens) / budget)}%`;
    this.end.replaceChildren(
      h('p', { class: 'sb-end' }, `After ${plural(run.turns, 'turn')}: ${STATUS[run.status]}`),
      h('p', { class: 'sb-answer' }, run.answer),
      h('p', { class: 'sb-meta' }, `Written by ${run.by}.`),
      h('div', { class: 'sb-meter', 'aria-hidden': 'true' }, fill),
      h('p', { class: `sb-meta${over ? ' bad' : ''}` }, `${num(run.tokens)} of ${num(budget)} tokens used${over ? `: ${num(run.tokens - budget)} over the budget` : ''}`));
    this.list.replaceChildren(...run.rounds.filter((r) => r.asked).map((r, i) => h('li', {},
      h('span', {}, i + 1), h('span', { class: r.failed ? 'bad' : null }, `${r.name}("${r.asked}") → ${r.result}`), h('span', {}, `+${r.cost}`))));
  }
}

/* ---------- flow: stop-guards ---------- */

function stopGuards(input) {
  const state = input ? JSON.parse(input) : { question: TASKS['Add up 12 invoices'], maxTurns: 10, budget: 8000, repeats: 3, reserve: true };
  const run = runSafely(state);
  const { maxTurns, budget, repeats, reserve } = state;
  const draw = (r, { stop, last } = {}) => (layer, api) => {
    const { narrow } = api;
    const x = narrow ? 8 : 20;
    const w = narrow ? 344 : 420;
    /** One guard: a name, a bar that fills to its limit, and the figures. */
    const meter = (id, y, name, value, limit, text, hit, need = 0) => {
      const px = (v) => Math.min(w, (w * v) / limit);
      api.text(`${id}-name`, x, y, name, {});
      api.text(`${id}-text`, x + w, y, text, { anchor: 'end', muted: !hit, cls: hit ? 'sb-err' : '' });
      api.h('rect', { class: 'sb-track', x, y: y + 10, width: w, height: 16, rx: 5 });
      api.h('rect', { 'data-id': `${id}-fill`, class: `sb-fill${hit ? ' sb-err' : ''}`, x, y: y + 10, width: Math.max(1, px(value)), height: 16, rx: 5 });
      if (need) api.h('rect', { 'data-id': `${id}-need`, class: 'sb-need', x: x + px(value), y: y + 10, width: Math.max(1, Math.min(w - px(value), (w * need) / limit)), height: 16, rx: 5 });
    };
    meter('turns', 24, 'turns', r.turns, maxTurns, `${r.turns} of ${maxTurns}`, stop === 'turn_limit');
    meter('tokens', 84, 'tokens', r.spent, budget, `${num(r.spent)}${r.need ? ` + ${num(r.need)}` : ''} of ${num(budget)}`, stop === 'token_budget', r.need);
    meter('same', 144, 'same result in a row', r.streak, repeats === OFF ? 10 : repeats, repeats === OFF ? `${r.streak}, not checked` : `${r.streak} of ${repeats}`, stop === 'stuck');
    const [bx, by, bw] = narrow ? [8, 200, 344] : [470, 30, 236];
    const label = last ? (run.by === 'your code' ? 'your code answers' : 'the model answers') : stop ? 'STOP' : 'go round again';
    api.box('verdict', bx, by, bw, 48, label, { on: !stop || last, cls: stop && !last ? 'sb-err' : '', k: null });
    if (r.asked && !stop) {
      api.box('request', bx, by + 64, bw, 48, String(r.asked), { sub: r.name, k: 'request' });
      const short = r.failed ? (r.result.includes('timed out') ? 'Error: timed out' : 'Error: no such invoice') : r.result;
      api.text('result', bx + bw / 2, by + 138, short, { anchor: 'middle', k: 'result', cls: r.failed ? 'sb-err' : '' });
    }
  };
  const steps = [];
  const stopped = run.status !== 'done';
  run.rounds.forEach((r, i) => {
    const final = i === run.rounds.length - 1;
    if (final && stopped) {
      steps.push({ caption: `Before call ${i + 1}, a guard says stop: ${WHY[run.status]}.`, line: [1, 3], render: draw(r, { stop: run.status }), data: { spent: r.spent, turns: r.turns, streak: r.streak },
        why: run.status === 'token_budget' && reserve ? 'One more round and a final answer would no longer both fit.' : 'The check comes before the call, so nothing is left unanswered.',
        ask: { q: `Before call ${i + 1} the loop checks its guards. What does it decide?`, choices: ['Go round again', 'Stop: turn limit', 'Stop: token budget', 'Stop: same result again'], accept: [{ turn_limit: 'Stop: turn limit', token_budget: 'Stop: token budget', stuck: 'Stop: same result again' }[run.status]], reveal: `${WHY[run.status][0].toUpperCase()}${WHY[run.status].slice(1)}.` } });
      steps.push({ caption: run.by === 'your code' ? 'No room for a final call. Your code writes the last sentence.' : 'One last call with tools off. The reply can only be text.', why: run.answer, line: 5,
        render: draw({ ...r, spent: run.tokens, need: 0 }, { stop: run.status, last: true }), data: { status: run.status, answer: run.answer, tokens: run.tokens } });
    } else {
      steps.push({ caption: r.asked ? `Round ${i + 1}: every guard says go. The model asks, your code runs it.` : `Round ${i + 1}: the model answers in text. The run is done.`,
        why: r.asked ? `This call cost ${num(r.cost)} tokens.` : run.answer, line: r.asked ? [6, 7] : 6, render: draw(r, { last: !r.asked }), data: r.asked ? { request: { [r.name]: r.asked }, result: r.result } : { answer: run.answer } });
    }
  });
  const code = `why = first_guard_that_says_stop(
    turns, history, spent, budget)
if why:
    # tools off, one last call
    return finish(messages, why)
response = ask_model(messages)
...run the tools, append, repeat`;
  return { code, height: 220, steps };
}

if (!customElements.get('stop-bench')) customElements.define('stop-bench', StopBench);
window.LA.flows.register('stop-guards', stopGuards);
