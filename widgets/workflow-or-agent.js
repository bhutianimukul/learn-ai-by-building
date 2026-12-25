// "When a plain workflow beats an agent" lesson: the <desk-compare> and the flow "two-desks".
// The desk, the dice and the three systems are copied from code/_lib/two_desks.py. If that file changes, change this copy
// too. No model runs here. The stand-in is a dice roll with an error rate that the reader sets.

/* ---------- the refund desk, as in two_desks.py ---------- */

const N = 40;
const RUNS = 20;
const LIMIT = { damaged: 90, 'changed mind': 30 };
const DAYS = [5, 12, 45, 20, 60, 100, 8, 33];
const SAYS = { damaged: 'it arrived broken', 'changed mind': 'I no longer want it' };
const policy = (days, reason) => (days <= LIMIT[reason] ? 'refund' : 'decline');
export const orderIds = (text) => text.match(/A\d{4}/g) ?? [];

/** 40 messages, `unusual` of them without an order number or with two. Returns {tickets, orders}. */
export function makeDesk(unusual) {
  const orders = new Map();
  const tickets = [];
  let odd = 0;
  for (let i = 0; i < N; i += 1) {
    const email = `user${i + 1}@example.com`;
    const reason = ['damaged', 'changed mind'][i % 2];
    let kind = 'usual';
    if (Math.floor(((i + 1) * unusual) / N) !== Math.floor((i * unusual) / N)) { kind = ['no number', 'two orders'][odd % 2]; odd += 1; }
    const ids = [`A${1000 + 2 * i}`, ...(kind === 'two orders' ? [`A${1001 + 2 * i}`] : [])];
    ids.forEach((id, k) => orders.set(id, { email, days: DAYS[(i + 3 * k) % 8] }));
    const named = { usual: `order ${ids[0]}`, 'no number': 'my last order', 'two orders': ids.join(' and ') }[kind];
    tickets.push({ n: i + 1, kind, email, reason, text: `Refund for ${named}, please: ${SAYS[reason]}.`, wants: ids.map((id) => [policy(orders.get(id).days, reason), id]) });
  }
  return { tickets, orders };
}

/** mulberry32: the same numbers as Dice in two_desks.py. */
export function dice(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ONE_QUESTION = [300, 20];
const FIRST_TURN = [900, 60];
const PER_TURN = 150;

function standIn(error, seed) {
  const roll = dice(seed);
  const used = { calls: 0, tokensIn: 0, tokensOut: 0 };
  return {
    used,
    dollars: () => (used.tokensIn * 0.10 + used.tokensOut * 0.50) / 1e6,
    choose(right, wrong, [tokensIn, tokensOut]) {
      used.calls += 1; used.tokensIn += tokensIn; used.tokensOut += tokensOut;
      const slip = roll() < error;
      return { pick: slip ? wrong : right, slip };
    },
  };
}

function nextStep(desk, ticket, history) {
  const { orders } = desk;
  const keys = [...orders.keys()];
  const neighbour = (id) => keys[(keys.indexOf(id) + 2) % keys.length];
  let ids = orderIds(ticket.text);
  const looked = [];
  const acted = [];
  for (const { step: [name, value], result } of history) {
    if (name === 'find_orders') ids = result; else if (name === 'get_order') looked.push(value); else acted.push([name, value]);
  }
  if (!ids.length) return [['find_orders', ticket.email], ['find_orders', orders.get(neighbour(ticket.wants[0][1])).email]];
  if (looked.length < ids.length) return [['get_order', ids[looked.length]], ['get_order', neighbour(ids[looked.length])]];
  if (acted.length < looked.length) {
    const id = looked[acted.length];
    const right = policy(orders.get(id).days, ticket.reason);
    return [[right, id], [right === 'refund' ? 'decline' : 'refund', id]];
  }
  return [['finish', ''], acted.at(-1)];
}

const runTool = ({ orders }, [name, value]) => (name === 'find_orders' ? [...orders].filter(([, o]) => o.email === value).map(([id]) => id) : name === 'get_order' ? orders.get(value) : 'done');

/** Each system: (desk, ticket, model) -> {done, trace}. done is null when a person takes the message. */
export const SYSTEMS = {
  workflow(desk, ticket, model) {
    const ids = orderIds(ticket.text);
    if (ids.length !== 1) return { done: null, ids };
    const other = ticket.reason === 'changed mind' ? 'damaged' : 'changed mind';
    const { pick: reason, slip } = model.choose(ticket.reason, other, ONE_QUESTION);
    const { days } = desk.orders.get(ids[0]);
    return { done: [[policy(days, reason), ids[0]]], ids, reason, slip, days };
  },
  agent(desk, ticket, model) {
    const history = [];
    const trace = [];
    for (let turn = 0; turn < 8; turn += 1) {
      const [right, wrong] = nextStep(desk, ticket, history);
      const { pick: step, slip } = model.choose(right, wrong, [FIRST_TURN[0] + PER_TURN * history.length, FIRST_TURN[1]]);
      trace.push({ step, slip });
      if (step[0] === 'finish') break;
      history.push({ step, result: runTool(desk, step) });
    }
    return { done: history.map((h) => h.step).filter(([name]) => name === 'refund' || name === 'decline'), trace };
  },
  router(desk, ticket, model) {
    const first = SYSTEMS.workflow(desk, ticket, model);
    return first.done ? first : SYSTEMS.agent(desk, ticket, model);
  },
};

export function grade(ticket, done) {
  if (done === null) return 'person';
  const flat = (list) => list.map((a) => a.join(' ')).sort().join('|');
  return flat(done) === flat(ticket.wants) ? 'right' : 'wrong';
}

/** 20 runs over the 40 messages -> what the box shows. */
export function measure(name, desk, error) {
  const rights = [];
  const total = { wrong: 0, person: 0, calls: 0, dollars: 0 };
  for (let seed = 0; seed < RUNS; seed += 1) {
    let right = 0;
    for (const ticket of desk.tickets) {
      const model = standIn(error, seed * 1000 + ticket.n);
      const g = grade(ticket, SYSTEMS[name](desk, ticket, model).done);
      if (g === 'right') right += 1; else total[g] += 1;
      total.calls += model.used.calls;
      total.dollars += model.dollars();
    }
    rights.push(right);
  }
  return { rights, right: rights.reduce((a, b) => a + b, 0) / RUNS, low: Math.min(...rights), high: Math.max(...rights),
    wrong: total.wrong / RUNS, person: total.person / RUNS, calls: total.calls / RUNS / N, per1000: (total.dollars / RUNS / N) * 1000 };
}

/* ---------- <desk-compare> ---------- */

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
const svg = (tag, attrs) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};
const fresh = () => ({ error: 4, unusual: 6, n: 1, seed: 0 });

const CSS = `
.part > desk-compare { max-width: var(--wide); clear: right; }
desk-compare { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
desk-compare p { margin: 0; }
desk-compare section { padding: var(--box); }
desk-compare section + section { border-top: 1px solid var(--line); }
desk-compare .dc-sliders { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem 2rem; }
desk-compare label { display: block; color: var(--muted); font-size: .875rem; line-height: 1.5; }
desk-compare label b { color: var(--text); font-weight: 600; }
desk-compare input[type=range] { width: 100%; min-height: 2rem; }
desk-compare .dc-row { display: grid; grid-template-columns: 6rem minmax(0, 1fr) 15rem; gap: .4rem 1.1rem; align-items: center; padding: .8rem 0; }
desk-compare .dc-row + .dc-row { border-top: 1px solid var(--line); }
desk-compare .dc-name { font-weight: 600; }
desk-compare .dc-row svg { display: block; width: 100%; height: auto; }
desk-compare .dc-facts { color: var(--muted); font-size: .875rem; line-height: 1.55; }
desk-compare .dc-facts b { color: var(--text); font-weight: 600; }
desk-compare .dc-pick { display: grid; grid-template-columns: minmax(0, 1fr) 7rem auto; gap: .8rem; align-items: end; }
desk-compare select { width: 100%; min-width: 0; font-size: 1rem; }
desk-compare .dc-note { margin-top: .7rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
desk-compare .dc-dot { fill: var(--text); } desk-compare .dc-axis { stroke: var(--line); } desk-compare .dc-mean { stroke: var(--ok); stroke-width: 2; }
@container (max-width: 640px) {
  desk-compare .dc-sliders, desk-compare .dc-pick { grid-template-columns: minmax(0, 1fr); }
  desk-compare .dc-row { grid-template-columns: minmax(0, 1fr); }
}
.fb.dc-err { stroke: var(--bad); } .ft.dc-err { fill: var(--bad); } .ft.dc-ok { fill: var(--ok); }`;
if (!document.getElementById('desk-compare-css')) document.head.append(h('style', { id: 'desk-compare-css' }, CSS));

const NAMES = { workflow: 'Workflow', agent: 'Agent', router: 'Router' };

/** One dot for each run, over a line from 0 to 40. */
function strip({ rights, right, low, high }, name) {
  const x = (v) => 10 + (v / N) * 380;
  const most = Math.max(...rights.map((r) => rights.filter((q) => q === r).length));
  const gap = Math.min(7, 44 / most);
  const s = svg('svg', { viewBox: '0 0 400 66', role: 'img', 'aria-label': `${name}: right answers in 20 runs, from ${low} to ${high} of 40, ${right.toFixed(1)} on average` });
  s.append(svg('line', { class: 'dc-axis', x1: 10, x2: 390, y1: 56, y2: 56 }));
  for (const t of [0, 10, 20, 30, 40]) s.append(svg('line', { class: 'dc-axis', x1: x(t), x2: x(t), y1: 56, y2: 62 }));
  const seen = {};
  for (const r of rights) { seen[r] = (seen[r] ?? 0) + 1; s.append(svg('circle', { class: 'dc-dot', cx: x(r), cy: 54 - seen[r] * gap, r: 3 })); }
  s.append(svg('line', { class: 'dc-mean', x1: x(right), x2: x(right), y1: 52, y2: 66 }));
  return s;
}

class DeskCompare extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = fresh();
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `dc-${Math.random().toString(36).slice(2, 8)}`;
    const slider = (field, max, words) => {
      const out = h('b');
      const input = h('input', { type: 'range', id: `${uid}-${field}`, min: 0, max, step: 1, oninput: () => { this.state[field] = Number(input.value); this.desk = null; this.changed(); } });
      input.sync = () => { input.value = String(this.state[field]); out.textContent = words(this.state[field]); input.setAttribute('aria-valuetext', words(this.state[field])); };
      return [input, out];
    };
    const [error, errorOut] = slider('error', 15, (v) => `${v}%`);
    const [unusual, unusualOut] = slider('unusual', 40, (v) => `${v} of 40`);
    this.sliders = [error, unusual];
    this.rowsBox = h('div', { role: 'status' });
    this.message = h('select', { id: `${uid}-m`, onchange: () => { this.state.n = Number(this.message.value); this.say(''); this.changed(); } });
    this.run = h('select', { id: `${uid}-r`, onchange: () => { this.state.seed = Number(this.run.value); this.say(''); this.changed(); } },
      ...Array.from({ length: RUNS }, (_, i) => h('option', { value: i }, `run ${i + 1}`)));
    this.note = h('p', { class: 'dc-note', role: 'status' });
    const find = h('button', { type: 'button', class: 'btn', onclick: () => this.findSlip() }, 'Find a run where the agent is wrong');
    this.append(
      h('section', { 'aria-label': 'The settings' }, h('div', { class: 'dc-sliders' },
        h('div', {}, h('label', { for: error.id }, 'One decision of the stand-in is wrong: ', errorOut), error),
        h('div', {}, h('label', { for: unusual.id }, 'Unusual messages: ', unusualOut), unusual)),
      h('p', { class: 'dc-note' }, h('button', { type: 'button', class: 'btn', onclick: () => { this.state = fresh(); this.desk = null; this.say(''); this.changed(); } }, 'Reset'))),
      h('section', { 'aria-label': 'Twenty runs of each system' },
        h('p', { class: 'dc-facts' }, 'Each dot is one run over the same 40 messages. Further right is better. The green mark is the average.'), this.rowsBox),
      h('section', { 'aria-label': 'One message for the player below' },
        h('div', { class: 'dc-pick' },
          h('div', {}, h('label', { for: this.message.id }, 'One message, for the player below'), this.message),
          h('div', {}, h('label', { for: this.run.id }, 'Which run'), this.run), find),
        this.note));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  say(text) { this.note.textContent = text; }

  findSlip() {
    const { error, n, seed } = this.state;
    const ticket = this.desk.tickets[n - 1];
    for (let i = 1; i <= RUNS; i += 1) {
      const s = (seed + i) % RUNS;
      if (grade(ticket, SYSTEMS.agent(this.desk, ticket, standIn(error / 100, s * 1000 + n)).done) === 'wrong') {
        this.state.seed = s;
        this.say(`Run ${s + 1}. The player below shows it.`);
        this.changed();
        return;
      }
    }
    this.say('In none of the 20 runs. Try another message, or a higher error rate.');
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { error, unusual, n, seed } = this.state;
    this.sliders.forEach((s) => s.sync());
    if (!this.desk) {
      this.desk = makeDesk(unusual);
      this.message.replaceChildren(...this.desk.tickets.map((t) => h('option', { value: t.n }, `${t.n}. ${t.text}`)));
      this.rowsBox.replaceChildren(...Object.keys(NAMES).map((name) => {
        const m = measure(name, this.desk, error / 100);
        const b = (v) => h('b', {}, v);
        return h('div', { class: 'dc-row' }, h('span', { class: 'dc-name' }, NAMES[name]), strip(m, NAMES[name]),
          h('p', { class: 'dc-facts' }, b(m.right.toFixed(1)), ` right (${m.low} to ${m.high}), `, b(m.wrong.toFixed(1)), ' wrong, ', b(m.person.toFixed(1)), ' to a person. ',
            `${m.calls.toFixed(1)} model calls for each message, $${m.per1000.toFixed(2)} for 1,000 messages.`));
      }));
    }
    this.message.value = String(n);
    this.run.value = String(seed);
  }
}

/* ---------- flow: two-desks ---------- */

const cut = (s, k) => (s.length > k ? `${s.slice(0, k - 1)}…` : s);
const short = (value) => (value.includes('@') ? value.split('@')[0] : value);

function twoDesks(input) {
  const { error, unusual, n, seed } = input ? JSON.parse(input) : fresh();
  const desk = makeDesk(unusual);
  const ticket = desk.tickets[n - 1];
  const wf = SYSTEMS.workflow(desk, ticket, standIn(error / 100, seed * 1000 + n));
  const ag = SYSTEMS.agent(desk, ticket, standIn(error / 100, seed * 1000 + n));
  const [wfGrade, agGrade] = [grade(ticket, wf.done), grade(ticket, ag.done)];
  const act = (done) => (done.length ? done.map((a) => a.join(' ')).join(', ') : 'nothing');
  const wfBoxes = wf.done
    ? [['code', 'find the number', wf.ids[0]], ['model', 'which reason?', wf.reason, wf.slip], ['code', 'policy', act(wf.done)]]
    : [['code', 'find the number', wf.ids.length ? `${wf.ids.length} numbers` : 'none'], ['code', 'hand over', 'to a person']];
  const word = { right: 'right', wrong: 'wrong', person: 'a person takes it' };
  const colour = { right: 'dc-ok', wrong: 'dc-err', person: '' };

  /** k workflow boxes and t agent boxes, and the verdicts that are known by now. */
  const board = (k, t, wfDone, agDone) => (layer, api) => {
    const wide = !api.narrow;
    api.box('message', 10, 8, api.W - 20, 44, cut(ticket.text, wide ? 80 : 44), { size: wide ? 15 : 12, on: k === 0, k: 'message' });
    api.text('wf-name', 12, 80, 'workflow', { muted: true });
    const w = wide ? 200 : 110;
    wfBoxes.slice(0, k).forEach(([, label, sub, slip], i) => api.box(`wf-${i}`, 10 + i * (w + (wide ? 20 : 5)), 90, w, 50, label, { sub: cut(sub, wide ? 24 : 14), size: wide ? 15 : 12, on: i === k - 1 && !wfDone, cls: slip ? 'dc-err' : '', k: 'workflow' }));
    wfBoxes.slice(0, k).forEach(([who], i) => api.text(`who-${i}`, 10 + i * (w + (wide ? 20 : 5)) + w / 2, 156, who === 'model' ? 'stand-in' : 'code', { anchor: 'middle', muted: who !== 'model', size: 13 }));
    if (wfDone) api.text('wf-verdict', wide ? 90 : 84, 80, `→ ${word[wfGrade]}`, { cls: colour[wfGrade], k: 'result' });
    api.text('ag-name', 12, 188, 'agent', { muted: true });
    const aw = wide ? 84 : 80;
    ag.trace.slice(0, t).forEach(({ step, slip }, i) => {
      const [col, row] = wide ? [i, 0] : [i % 4, Math.floor(i / 4)];
      api.box(`ag-${i}`, 10 + col * (aw + (wide ? 4 : 6)), 198 + row * 58, aw, 50, step[0], { sub: short(step[1]) || 'stop', size: 12, on: i === t - 1 && !agDone, cls: slip ? 'dc-err' : '', k: 'agent' });
    });
    if (agDone) api.text('ag-verdict', wide ? 64 : 60, 188, `→ ${word[agGrade]}`, { cls: colour[agGrade], k: 'result' });
  };

  const steps = [{ caption: `Message ${n}, run ${seed + 1}. First the workflow, then the agent.`, why: 'The same message, and the same dice for the stand-in.', render: board(0, 0), data: { message: ticket.text } }];
  steps.push({ caption: 'Workflow: code looks for order numbers.', why: wf.done ? 'It finds exactly one, so this is the usual kind.' : `It finds ${wf.ids.length || 'none'}. This path was not written for that.`, render: board(1, 0), data: { workflow: { numbers: wf.ids } } });
  if (wf.done) {
    steps.push({ caption: wf.slip ? `The stand-in slips: it reads "${wf.reason}".` : `The stand-in answers one question: "${wf.reason}".`, why: 'This is the only decision that is not code.', render: board(2, 0), data: { workflow: { reason: wf.reason, 'true reason': ticket.reason } } });
    steps.push({ caption: `Code applies the policy: ${wf.days} days, so ${wf.done[0][0]}.`, why: wf.slip && wfGrade === 'right' ? 'The slip changed nothing: the policy says the same for both reasons.' : '', render: board(3, 0, true), data: { workflow: { days: wf.days, did: act(wf.done) }, result: wfGrade } });
  } else {
    steps.push({ caption: 'It hands the message to a person.', why: 'No answer is not a wrong answer.', render: board(2, 0, true), data: { workflow: { did: 'handed over' }, result: 'person' } });
  }
  ag.trace.forEach(({ step, slip }, i) => {
    const last = i === ag.trace.length - 1;
    steps.push({ caption: `${slip ? 'The stand-in slips' : `Agent, turn ${i + 1}`}: ${step[0]}${step[1] ? ` ${short(step[1])}` : ''}.`,
      why: slip ? 'Every later turn builds on this one.' : last ? 'The loop ends.' : '', render: board(wfBoxes.length, i + 1, true), data: { agent: { turn: i + 1, step: step.join(' ').trim() } } });
  });
  steps.push({ caption: `Agent: ${word[agGrade]}. Workflow: ${word[wfGrade]}.`, why: `Wanted: ${act(ticket.wants)}. The agent did: ${act(ag.done)}.`, render: board(wfBoxes.length, ag.trace.length, true, true), data: { result: { workflow: wfGrade, agent: agGrade } },
    ask: { q: 'How many decisions did the stand-in make for the agent?', kind: 'number', accept: ag.trace.length, reveal: `${ag.trace.length}: one for each turn. For the workflow it made ${wf.done ? 'one' : 'none'}.` } });
  return { height: 320, steps };
}

if (!customElements.get('desk-compare')) customElements.define('desk-compare', DeskCompare);
window.LA.flows.register('two-desks', twoDesks);
