// "Agent-to-agent protocols" lesson: the <task-desk> and the flow "one-task".
// The port below is a copy of code/_lib/a2a_desk.py. If that file changes, change this copy too.
// Both companies are invented. Both agents are stand-ins: rules, no model, no network.

/* ---------- the port ---------- */

const ORDERS = { 4417: 'Birch Furniture', 4420: 'Birch Furniture', 9001: 'Oakley Lamps' };
const US = 'Birch Furniture';
const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
const ASK = { order: 'Which order is it?', day: 'Which day?', half: 'Morning or afternoon?' };
const SLOTS = { morning: '08:00-12:00', afternoon: '12:00-18:00' };
const MINUTES = 2;
const DONE = ['TASK_STATE_COMPLETED', 'TASK_STATE_FAILED', 'TASK_STATE_CANCELED', 'TASK_STATE_REJECTED'];

const say = (text, messageId, role = 'ROLE_AGENT') => ({ messageId, role, parts: [{ text }] });

function facts(text) {
  const low = text.toLowerCase();
  const found = {};
  const number = /\b\d{4}\b/.exec(low);
  if (number) found.order = number[0];
  const day = DAYS.find((d) => low.includes(d));
  if (day) found.day = day;
  const half = Object.keys(SLOTS).find((s) => low.includes(s));
  if (half) found.half = half;
  return found;
}

function makeCourier() {
  const tasks = {};
  const inside = {};
  const bookings = [];
  const set = (task, state, text) => {
    task.status = { state };
    if (text) task.status.message = say(text, `a-${task.id}`);
  };
  const decide = (task) => {
    const known = inside[task.id].facts;
    const missing = Object.keys(ASK).filter((name) => !(name in known));
    if (known.order && ORDERS[known.order] !== US) set(task, 'TASK_STATE_REJECTED', `We have no order ${known.order} from you.`);
    else if (known.day === 'sunday') set(task, 'TASK_STATE_REJECTED', 'We do not deliver on Sunday.');
    else if (missing.length) set(task, 'TASK_STATE_INPUT_REQUIRED', ASK[missing[0]]);
    else set(task, 'TASK_STATE_WORKING');
  };
  const send = ({ message }) => {
    const text = message.parts.map((p) => p.text).join(' ');
    let task;
    if (message.taskId) {
      task = tasks[message.taskId];
      if (!task) return { error: { code: -32001, message: 'Task not found' } };
      if (DONE.includes(task.status.state)) return { error: { code: -32004, message: 'This task is finished' } };
    } else if (!Object.keys(facts(text)).length && text.toLowerCase().includes('hours')) {
      return { result: { message: say('We deliver Monday to Saturday, 08:00 to 18:00.', 'a-0') } };
    } else {
      const n = Object.keys(tasks).length + 1;
      task = { id: `t-${n}`, contextId: `c-${n}`, status: {} };
      tasks[task.id] = task;
      inside[task.id] = { facts: {}, left: MINUTES };
    }
    Object.assign(inside[task.id].facts, facts(text));
    decide(task);
    return { result: { task } };
  };
  return {
    handle(request) {
      const { params } = request;
      const reply = { jsonrpc: '2.0', id: request.id, ...(request.method === 'SendMessage' ? send(params) : { result: tasks[params.id] }) };
      return JSON.parse(JSON.stringify(reply));
    },
    work() {
      for (const task of Object.values(tasks)) {
        if (task.status.state !== 'TASK_STATE_WORKING') continue;
        const hidden = inside[task.id];
        hidden.left -= 1;
        if (hidden.left > 0) continue;
        const known = hidden.facts;
        const booking = { order: known.order, day: known.day, slot: SLOTS[known.half], reference: `SW-${bookings.length + 1}` };
        bookings.push(booking);
        task.artifacts = [{ artifactId: 'booking', name: 'New delivery slot', parts: [{ data: booking, mediaType: 'application/json' }] }];
        set(task, 'TASK_STATE_COMPLETED');
      }
    },
  };
}

function sendMessage(text, number, taskId) {
  const message = say(text, `m-${number}`, 'ROLE_USER');
  if (taskId) message.taskId = taskId;
  return { jsonrpc: '2.0', id: number, method: 'SendMessage', params: { message, configuration: { returnImmediately: true } } };
}
const getTask = (id, number) => ({ jsonrpc: '2.0', id: number, method: 'GetTask', params: { id } });

function whatNow(state) {
  if (state === 'TASK_STATE_COMPLETED') return 'read the artifacts';
  if (state === 'TASK_STATE_INPUT_REQUIRED') return 'answer';
  if (state === 'TASK_STATE_AUTH_REQUIRED') return 'ask a person';
  if (state === 'TASK_STATE_SUBMITTED' || state === 'TASK_STATE_WORKING') return 'wait';
  return 'stop';
}
const wordsOf = (task) => (task.status.message?.parts || []).map((p) => p.text || '').join(' ');

/* delegate() of the Python file, and it keeps every request and reply. */
function exchange(text, known, limit = 10) {
  const courier = makeCourier();
  const log = [];
  const call = (request) => {
    const reply = courier.handle(request);
    log.push({ request, reply });
    return reply.result;
  };
  const first = call(sendMessage(text, 1));
  if (first.message) return { log, end: ['message', first.message.parts[0].text] };
  let { task } = first;
  for (let number = 2; number < limit + 2; number++) {
    const todo = whatNow(task.status.state);
    if (todo === 'read the artifacts') return { log, end: ['done', task.artifacts[0].parts[0].data] };
    if (todo === 'answer') {
      const found = known[wordsOf(task)];
      if (found == null) return { log, end: ['ask the customer', wordsOf(task)] };
      task = call(sendMessage(found, number, task.id)).task;
    } else if (todo === 'wait') {
      courier.work();
      task = call(getTask(task.id, number));
    } else return { log, end: [todo, wordsOf(task)] };
  }
  return { log, end: ['gave up', task.id] };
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
const short = (state) => state.replace('TASK_STATE_', '');
const START = { text: 'Move order 4417 to Friday.', half: 'morning' };
const PRESETS = [['Friday', 'Move order 4417 to Friday.'], ['Friday morning', 'Move order 4417 to Friday morning.'], ['Sunday', 'Move order 4417 to Sunday.'],
  ['No day', 'Move order 4417.'], ['A stranger’s order', 'Move order 9001 to Friday.'], ['A question', 'What are your hours?']];
const knownFor = (half) => (half ? { 'Morning or afternoon?': `In the ${half}, please.` } : {});

/* One line for a reply: what came back, and what it asks of us. */
function readReply({ request, reply }) {
  const { result } = reply;
  if (result.message) return { kind: 'a message, no task', state: '', said: result.message.parts[0].text, next: 'read it' };
  const task = request.method === 'SendMessage' ? result.task : result;
  return { kind: 'task', state: short(task.status.state), said: wordsOf(task), next: whatNow(task.status.state), data: task.artifacts?.[0].parts[0].data };
}
const endLine = ([todo, value]) => ({
  done: () => `Done. Order ${value.order} arrives on ${value.day}, ${value.slot}. Reference ${value.reference}.`,
  message: () => `Answered at once, with no task: “${value}”`,
  'ask the customer': () => `The shop’s agent cannot answer “${value}”, so it asks its customer. The task waits.`,
  stop: () => `The courier refused: “${value}” The task is over.`,
}[todo] || (() => `Stopped following ${value}.`))();

/* ---------- <task-desk> ---------- */

const CSS = `
.part > task-desk { max-width: var(--wide); clear: right; }
task-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
task-desk p, task-desk ol { margin: 0; }
task-desk section { padding: var(--box); }
task-desk section + section { border-top: 1px solid var(--line); }
.part task-desk h4 { margin: 0 0 .9rem; }
task-desk .kd-controls { display: grid; gap: 1.1rem; }
task-desk .kd-label { display: block; margin: 0 0 .35rem; font-size: .9375rem; }
task-desk input[type=text] { width: 100%; box-sizing: border-box; min-height: 2.75rem; padding: .5rem .75rem; border: 1px solid var(--control); border-radius: 8px; background: transparent; color: var(--text); font: 1rem/1.4 var(--sans); }
task-desk .kd-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
task-desk .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
task-desk .kd-end { font-weight: 600; line-height: 1.6; }
task-desk .kd-log { list-style: none; padding: 0; margin: 1rem 0 0; display: grid; gap: .75rem; }
task-desk .kd-log > li { margin: 0; padding: .75rem .9rem; border: 1px solid var(--line); border-radius: 8px; min-width: 0; line-height: 1.55; }
task-desk .kd-from { color: var(--muted); font-size: .875rem; }
task-desk code { overflow-wrap: anywhere; }
task-desk summary { min-height: 1.75rem; cursor: pointer; color: var(--muted); font-size: .875rem; }
task-desk pre { margin: .5rem 0 0; max-height: 18rem; overflow: auto; font: .8125rem/1.5 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
.fb.kd-bad { stroke: var(--bad); } .ft.kd-bad { fill: var(--bad); } .fb.kd-ok { stroke: var(--ok); } .ft.kd-ok { fill: var(--ok); }`;
if (!document.getElementById('task-desk-css')) document.head.append(h('style', { id: 'task-desk-css' }, CSS));

class TaskDesk extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = { ...START };
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `kd-${Math.random().toString(36).slice(2, 8)}`;
    this.syncs = [];
    const field = h('input', { id: uid, type: 'text', maxlength: 160, autocomplete: 'off', oninput: () => { this.setup.text = field.value; this.changed(); } });
    this.syncs.push(() => { if (field.value !== this.setup.text) field.value = this.setup.text; });
    const group = (label, key, options) => h('div', {}, h('div', { class: 'kd-label' }, label),
      h('div', { class: 'kd-buttons', role: 'group', 'aria-label': label }, ...options.map(([text, value]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.setup[key] = value; this.changed(); } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(this.setup[key] === value)));
        return b;
      })));
    this.endBox = h('p', { class: 'kd-end', role: 'status' });
    this.logBox = h('ol', { class: 'kd-log' });
    this.append(
      h('section', { 'aria-label': 'The request' }, h('h4', {}, 'What the shop’s agent asks'), h('div', { class: 'kd-controls' },
        h('div', {}, h('label', { class: 'kd-label', for: uid }, 'Message to the courier’s agent'), field),
        group('Examples', 'text', PRESETS),
        group('The customer told the shop', 'half', [['Morning', 'morning'], ['Afternoon', 'afternoon'], ['Nothing about it', '']]))),
      h('section', { 'aria-label': 'The exchange' }, h('h4', {}, 'What goes over the wire'), this.endBox, this.logBox));
    this.draw();
  }

  get value() { return this.setup ? JSON.stringify(this.setup) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((f) => f());
    const { log, end } = exchange(this.setup.text, knownFor(this.setup.half));
    this.endBox.textContent = endLine(end);
    this.logBox.replaceChildren(...log.map((entry) => {
      const { request, reply } = entry;
      const got = readReply(entry);
      const sent = request.method === 'SendMessage' ? `“${request.params.message.parts[0].text}”` : `How is ${request.params.id}?`;
      return h('li', {},
        h('p', {}, h('span', { class: 'kd-from' }, 'Shop, '), h('code', {}, request.method), ` ${sent}`),
        h('p', {}, h('span', { class: 'kd-from' }, 'Courier, '), got.state ? h('code', {}, got.state) : got.kind, got.said ? ` “${got.said}”` : ''),
        h('details', {}, h('summary', {}, 'The JSON'), h('pre', { tabindex: 0 }, `${JSON.stringify(request, null, 1)}\n\n${JSON.stringify(reply, null, 1)}`)));
    }));
  }
}

/* ---------- flow: one-task ---------- */

function oneTask(input) {
  const setup = input ? JSON.parse(input) : START;
  const { log, end } = exchange(setup.text, knownFor(setup.half));

  const scene = ({ ask = '', back = '', shop = '', courier = '', mark = '' }) => (layer, api) => {
    const n = api.narrow;
    const [sx, sy, cx, cy, w, hh] = n ? [20, 10, 20, 178, 320, 60] : [16, 46, 504, 46, 200, 84];
    api.box('shop', sx, sy, w, hh, 'shop’s agent', { sub: shop, on: Boolean(shop), k: 'request' });
    api.box('courier', cx, cy, w, hh, 'courier’s agent', { sub: courier, on: Boolean(courier) && !mark, cls: mark ? `kd-${mark}` : '', k: 'reply' });
    if (ask) {
      if (n) api.arrow('ask', 96, 73, 96, 175, { on: true, label: ask, lx: 106, ly: 104, anchor: 'start', k: 'request' });
      else api.arrow('ask', 220, 70, 500, 70, { on: true, label: ask, lx: 360, ly: 60, anchor: 'middle', k: 'request' });
    }
    if (back) {
      if (n) api.arrow('back', 264, 175, 264, 73, { on: true, label: back, lx: 254, ly: 154, anchor: 'end', k: 'reply' });
      else api.arrow('back', 500, 108, 220, 108, { on: true, label: back, lx: 360, ly: 130, anchor: 'middle', k: 'reply' });
    }
  };

  const steps = [{
    caption: 'The shop’s agent reads the courier’s Agent Card.',
    why: 'It finds one skill, “Move a delivery”, and the address that speaks JSON-RPC, version 1.0.',
    render: scene({ ask: 'GET the card', back: 'the card', shop: 'who can do this?' }),
    data: { request: 'GET /.well-known/agent-card.json', reply: { name: 'Swiftline courier agent', skills: ['move-delivery'] } },
  }];
  log.forEach((entry, i) => {
    const { request, reply } = entry;
    const got = readReply(entry);
    const last = i === log.length - 1;
    const send = request.method === 'SendMessage';
    const said = send ? request.params.message.parts[0].text : '';
    let next = got.next;
    if (last && end[0] === 'ask the customer') next = 'ask the customer';
    const step = {
      caption: send ? `${request.params.message.taskId ? `For task ${request.params.message.taskId}` : 'A new message'}: “${said}” ${got.state ? `Back comes ${got.state}.` : 'Back comes a message, and no task.'}`
        : `A minute later: how is ${request.params.id}? ${got.state}.`,
      why: got.data ? `The result is in the artifact: ${got.data.day}, ${got.data.slot}, reference ${got.data.reference}.`
        : got.said ? `The courier’s agent says: “${got.said}”`
        : 'No artifact yet. A task that was accepted is not a task that is done.',
      render: scene({ ask: send ? 'SendMessage' : 'GetTask', back: got.state ? 'a task' : 'a message', shop: next, courier: got.state || 'answers', mark: got.state === 'COMPLETED' ? 'ok' : got.state === 'REJECTED' ? 'bad' : '' }),
      data: { request, reply },
    };
    if (got.state === 'WORKING' && !log.slice(0, i).some((e) => readReply(e).state === 'WORKING')) {
      step.ask = { q: 'The courier has everything it needs. What comes back?', choices: ['The new delivery slot', 'A task that is still open'], accept: 'A task that is still open',
        reveal: 'The state is WORKING. The slot comes later, as an artifact.' };
    }
    steps.push(step);
  });
  return { height: 170, steps };
}

if (!customElements.get('task-desk')) customElements.define('task-desk', TaskDesk);
window.LA.flows.register('one-task', oneTask);
