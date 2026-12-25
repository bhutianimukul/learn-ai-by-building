// "Human approval" lesson: the <approval-desk> and the flow "pause-and-resume".
// The tools, the stand-in's rules, the gate and the resume are copied from code/_lib/approval.py. If that file changes,
// change this copy too. No model runs here. The approval is compared as the exact text that Python hashes.

/* ---------- the tools and the stand-in, as in approval.py ---------- */

const WHERE = { service: 'checkout', key: 'payment_timeout_ms' };
const PREVIOUS = 3000;
const READS = new Set(['read_config']);

/** json.dumps: a space after each comma and colon. */
function dumps(v) {
  if (v && typeof v === 'object') return `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${dumps(x)}`).join(', ')}}`;
  return JSON.stringify(v);
}
const actionText = (r) => JSON.stringify([r.name, Object.entries(r.input).sort(([a], [b]) => (a < b ? -1 : 1))]);

/** What the stand-in says next, from the last request and its result. `asked` counts its requests so far. */
function standIn(asked, last, result) {
  const say = (text, name, input) => ({ text, request: name ? { id: `toolu_${String(asked + 1).padStart(2, '0')}`, name, input } : null });
  if (!last) return say("I'll read the setting that deploy v42 changed.", 'read_config', { ...WHERE });
  if (result.is_error) {
    const reason = result.content.includes('Reason: ') ? result.content.split('Reason: ')[1] : '';
    const number = reason.match(/\d+/)?.[0];
    if (number && asked < 5) return say(`Understood. I'll set the payment timeout to ${number} ms.`, 'set_config', { ...WHERE, value: Number(number) });
    return say('I did not change the setting. A person has to decide what happens next.');
  }
  if (last.name === 'read_config') {
    const found = JSON.parse(result.content);
    return say(`The payment timeout fell to ${found.value} ms. I'll put it back to ${found.previous} ms.`, 'set_config', { ...WHERE, value: found.previous * 10 });
  }
  return say(`Done. The payment timeout of checkout is now ${JSON.parse(result.content).value} ms.`);
}

/**
 * The whole run, replayed from the person's decisions: {verdict, reason, late, bind}.
 * late: a clean-up step multiplies the value by 1000 after the decision. bind: 'id' or 'action'.
 */
export function play(decisions) {
  let value = 300;
  let last = null;
  let result = null;
  let asked = 0;
  let used = 0;
  const events = [];
  const note = (who, caption, why, extra = {}) => events.push({ who, caption, why, value, ...extra });
  const refuse = (why) => { result = { content: `Not executed: ${why}`, is_error: true }; };
  const execute = (r) => {
    if (r.name === 'read_config') result = { content: dumps({ value, previous: PREVIOUS }), is_error: false };
    else { value = r.input.value; result = { content: dumps({ key: r.input.key, value }), is_error: false }; }
  };
  for (;;) {
    const { text, request } = standIn(asked, last, result);
    if (!request) {
      note('model', 'The agent answers in text. The run is over.', text);
      return { status: 'done', answer: text, value, events };
    }
    asked += 1;
    last = request;
    note('model', `The agent asks for ${request.name}.`, `It says: ${text}`, { request });
    if (READS.has(request.name)) {
      note('gate', 'The gate: this tool only reads. No prompt.', '', { request });
      execute(request);
      note('tool', 'The tool runs. Its result goes back to the agent.', result.content, { request, result });
      continue;
    }
    note('gate', 'The gate: this tool changes something. Stop.', 'Nothing from this reply has run.', { request });
    note('store', 'The list of messages is saved as text. The process may end.', 'The agent is now a row in a table.', { request, saved: true });
    if (used === decisions.length) {
      note('person', 'The card is with the person.', 'Decide above, and this flow goes on.', { request, saved: true });
      return { status: 'waiting', text, request, value, events };
    }
    const d = decisions[used];
    used += 1;
    if (d.verdict === 'reject') {
      note('person', 'The person rejects it.', d.reason ? `Reason: ${d.reason}` : 'No reason given.', { request, saved: true });
      refuse(`a person rejected this. Reason: ${d.reason || 'none given'}`);
      note('gate', 'The run is loaded again. The no goes back as a tool result.', result.content, { request, result });
      continue;
    }
    note('person', 'The person approves the card.', `Approved: value = ${request.input.value}.`, { request, saved: true });
    const now = d.late ? { ...request, input: { ...request.input, value: request.input.value * 1000 } } : request;
    if (d.late) note('gate', 'After the approval, a clean-up step edits the value.', `${request.input.value} becomes ${now.input.value}.`, { request: now, changed: true });
    if (d.bind === 'action' && actionText(now) !== actionText(request)) {
      refuse('the action changed after it was approved.');
      note('gate', 'The arguments are not the approved ones. It does not run.', result.content, { request: now, result, changed: true });
      continue;
    }
    note('gate', d.bind === 'action' ? 'Same id, same arguments. It may run.' : 'The id was approved. It may run.', d.bind === 'action' ? '' : 'Nobody compares the arguments.', { request: now, changed: d.late, check: true });
    execute(now);
    note('tool', `set_config runs. The timeout is now ${value} ms.`, value === PREVIOUS ? 'This is the old, working value.' : `The working value was ${PREVIOUS} ms.`, { request: now, result, changed: d.late });
  }
}

/* ---------- <approval-desk> ---------- */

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
const ms = (n) => `${n.toLocaleString('en-US')} ms`;
const REASON = 'The old value was 3000.';

const CSS = `
.part > approval-desk { max-width: var(--wide); clear: right; }
approval-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
approval-desk :is(p, ol, pre) { margin: 0; }
approval-desk section { padding: var(--box); }
approval-desk section + section { border-top: 1px solid var(--line); }
approval-desk .ad-options { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.1rem 1.5rem; }
approval-desk .ad-label, approval-desk label { display: block; margin-bottom: .4rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
approval-desk .ad-row { display: flex; flex-wrap: wrap; gap: .5rem; }
approval-desk .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
approval-desk .ad-card { max-width: 34rem; padding: 1rem 1.1rem; border: 1px solid var(--control); border-radius: 8px; background: var(--bg); }
approval-desk .ad-card > * + * { margin-top: .9rem; }
approval-desk .ad-who { color: var(--muted); font-size: .875rem; }
approval-desk .ad-card pre { padding: 0; border: 0; background: none; font: 400 .9375rem/1.6 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
approval-desk input[type=text] { width: 100%; }
approval-desk .ad-live { margin-top: 1.1rem; font-weight: 600; }
approval-desk .ad-live span { font-family: var(--mono); }
approval-desk .ok { color: var(--ok); }
approval-desk .bad { color: var(--bad); }
approval-desk .ad-log { margin-top: .8rem; padding-left: 1.4rem; color: var(--muted); font-size: .9375rem; line-height: 1.6; overflow-wrap: anywhere; }
approval-desk .ad-log li { margin: .15rem 0; }
@container (max-width: 700px) { approval-desk .ad-options { grid-template-columns: minmax(0, 1fr); } }
.fb.ad-err { stroke: var(--bad); } .ft.ad-err { fill: var(--bad); } .ft.ad-ok { fill: var(--ok); }`;
if (!document.getElementById('approval-desk-css')) document.head.append(h('style', { id: 'approval-desk-css' }, CSS));

class ApprovalDesk extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { card: 'story', late: false, bind: 'id', decisions: [] };
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.picks = [];
    const group = (label, field, options) => h('div', {}, h('span', { class: 'ad-label' }, label),
      h('div', { class: 'ad-row', role: 'group', 'aria-label': label }, ...options.map(([text, value]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.draw(); } }, text);
        b.sync = () => b.setAttribute('aria-pressed', String(this.state[field] === value));
        this.picks.push(b);
        return b;
      })));
    this.uid = `ad-${Math.random().toString(36).slice(2, 8)}`;
    this.reason = h('input', { type: 'text', id: `${this.uid}-r`, autocomplete: 'off' });
    this.reason.value = REASON;
    this.status = h('p', { class: 'ad-who', role: 'status' });
    this.shown = h('pre');
    this.controls = h('div', {},
      h('label', { for: this.reason.id }, 'Reason, if you reject'), this.reason,
      h('div', { class: 'ad-row', style: 'margin-top:.9rem' },
        h('button', { type: 'button', class: 'btn primary', onclick: () => this.decide('approve') }, 'Approve'),
        h('button', { type: 'button', class: 'btn', onclick: () => this.decide('reject') }, 'Reject')));
    this.live = h('p', { class: 'ad-live', role: 'status' });
    this.log = h('ol', { class: 'ad-log' });
    this.append(
      h('section', { 'aria-label': 'How approval works here' }, h('div', { class: 'ad-options' },
        group('The card shows', 'card', [["the model's sentence", 'story'], ['the exact action', 'action']]),
        group('Between approval and run', 'late', [['nothing changes', false], ['a clean-up step edits the value', true]]),
        group('The approval is tied to', 'bind', [["the request's id", 'id'], ['its id and its arguments', 'action']]))),
      h('section', { 'aria-label': 'The approval card' },
        h('div', { class: 'ad-card' }, this.status, this.shown, this.controls),
        this.live, this.log,
        h('div', { class: 'ad-row', style: 'margin-top:1.1rem' }, h('button', { type: 'button', class: 'btn', onclick: () => { this.state.decisions = []; this.reason.value = REASON; this.changed(); } }, 'Start again'))));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state.decisions) : undefined; }

  decide(verdict) {
    const { late, bind } = this.state;
    this.state.decisions.push(verdict === 'approve' ? { verdict, late, bind } : { verdict, reason: this.reason.value.trim() });
    this.changed();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.picks.forEach((p) => p.sync());
    const run = play(this.state.decisions);
    const waiting = run.status === 'waiting';
    this.status.textContent = waiting ? 'The agent (a stand-in) is waiting for you.' : 'The run is over. The agent said:';
    this.shown.textContent = !waiting ? run.answer : this.state.card === 'story' ? run.text
      : [run.request.name, ...Object.entries(run.request.input).map(([k, v]) => `  ${k} = ${JSON.stringify(v)}`), `  (now: ${run.value})`].join('\n');
    this.controls.hidden = !waiting;
    const good = run.value === PREVIOUS;
    this.live.replaceChildren('Live payment timeout: ', h('span', { class: run.value === 300 ? null : good ? 'ok' : 'bad' }, ms(run.value)),
      run.value === 300 ? ' (the broken value)' : good ? ' (the old, working value)' : ` (the working value was ${ms(PREVIOUS)})`);
    this.log.replaceChildren(...run.events.filter((e) => ['person', 'tool'].includes(e.who) || e.changed || e.result?.is_error)
      .filter((e) => !(waiting && e === run.events.at(-1)))
      .map((e) => h('li', {}, e.why ? `${e.caption} ${e.why}` : e.caption)));
  }
}

/* ---------- flow: pause-and-resume ---------- */

function pauseAndResume(input) {
  const { events } = play(input ? JSON.parse(input) : []);
  const NAMES = { model: 'the agent', gate: 'your gate', store: 'saved text', person: 'the person', tool: 'the tool' };
  const draw = (e) => (layer, api) => {
    const { narrow } = api;
    const at = narrow
      ? { model: [8, 8], gate: [184, 8], store: [8, 78], person: [184, 78], tool: [96, 148] }
      : { model: [14, 20], gate: [194, 20], person: [374, 20], tool: [554, 20], store: [194, 92] };
    const w = narrow ? 168 : 152;
    for (const [who, [x, y]] of Object.entries(at)) {
      const on = e.who === who;
      api.box(who, x, y, w, 50, NAMES[who], { on, dim: !on && !(who === 'store' && e.saved), sub: who === 'store' ? (e.saved ? 'holds the run' : 'empty') : undefined, k: null });
    }
    const y = narrow ? 226 : 176;
    const x = narrow ? 8 : 14;
    if (e.request) {
      const v = e.request.input.value;
      api.box('request', x, y, narrow ? 344 : 332, 50, v === undefined ? e.request.name : `${e.request.name}  value = ${v}`,
        { sub: e.request.id, mono: true, k: 'request', cls: e.changed ? 'ad-err' : '' });
    }
    if (e.result) api.text('result', x, y + 78, e.result.is_error ? 'result: not executed' : 'result: it ran', { k: 'result', cls: e.result.is_error ? 'ad-err' : 'ad-ok' });
    api.text('live', narrow ? 8 : 374, narrow ? y + 104 : y + 30, `live timeout: ${ms(e.value)}`, { k: 'live', cls: e.value === 300 ? '' : e.value === PREVIOUS ? 'ad-ok' : 'ad-err' });
  };
  const stop = events.findIndex((e) => e.who === 'store');
  return {
    height: 270,
    steps: events.map((e, i) => ({
      caption: e.caption, why: e.why, render: draw(e),
      data: { live: ms(e.value), ...(e.request ? { request: e.request } : {}), ...(e.result ? { result: e.result.content } : {}) },
      ...(i === stop ? { ask: { q: 'A person may answer tomorrow. What has to survive until then?', choices: ['The running process', 'The list of messages', "The model's memory"], accept: ['The list of messages'], reveal: 'The list is all the state there is. The model keeps nothing between calls.' } } : {}),
    })),
  };
}

if (!customElements.get('approval-desk')) customElements.define('approval-desk', ApprovalDesk);
window.LA.flows.register('pause-and-resume', pauseAndResume);
