// "Patterns 4: planning": the <plan-board> and the flow "plan-and-replan".
// The office, the stand-in planner and the bill are the JavaScript twins of code/_lib/plan_desk.py.

const GOAL = 'Arrange a training for 8 people: Ana, Ben, Caro, Dev and four guests. Find a day they all have free, a room, and lunch for at most 200 euros. Then send one invitation.';
const SEATS = 8;
const BUDGET = 200;
const TOOLS = {
  first_free_day: { needs: ['not_on'], what: 'The first day everyone has free, leaving out the days in not_on.' },
  find_room: { needs: ['day', 'seats', 'not_rooms'], what: 'A room that looks free on that day, leaving out not_rooms.' },
  order_lunch: { needs: ['day', 'seats', 'menu'], what: 'Order lunch, warm or cold. Returns the order and its price.' },
  cancel_lunch: { needs: ['order'], what: 'Cancel a lunch order.' },
  book_room: { needs: ['room', 'day'], what: 'Book a room for a day.' },
  send_invite: { needs: ['day', 'room'], what: 'Send the invitation to everyone.' },
};
export const WORLDS = [
  ['calm', 'nothing goes wrong'],
  ['taken', 'somebody books Birch just before you'],
  ['full', 'as before, and no other room is free on Tuesday'],
  ['dear', 'a warm lunch on Tuesday costs 240 euros'],
  ['hopeless', 'every booking fails'],
];
export const WAYS = [
  ['step', 'one step at a time'],
  ['plan', 'plan first, new plan for the rest on failure'],
  ['scratch', 'plan first, start again on failure'],
];

/** json.dumps: a space after each comma and colon. */
const dumps = (v) => (Array.isArray(v) ? `[${v.map(dumps).join(', ')}]`
  : v && typeof v === 'object' ? `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${dumps(x)}`).join(', ')}}` : JSON.stringify(v));
const SYSTEM = `You arrange meetings. Reply with the steps that are still to do, as JSON. Write $s1 for the result of step s1. Tools: ${dumps(TOOLS)}`;

function office(name) {
  const w = { lunches: {}, bookings: [], invites: [], log: [], orders: 0 };
  const fail = (text) => { throw Object.assign(new Error(text), { tool: true }); };
  const run = {
    first_free_day: ({ not_on }) => ['Tue', 'Thu'].find((d) => !not_on.includes(d)) ?? fail('no other day is free for everyone'),
    find_room: ({ day, seats, not_rooms }) => ['Birch', 'Cedar'].find((r) => !not_rooms.includes(r) && !(name === 'full' && day === 'Tue' && r === 'Cedar')) ?? fail(`no room for ${seats} on ${day}`),
    order_lunch: ({ day, seats, menu }) => {
      const euros = seats * (menu === 'cold' ? 12 : name === 'dear' && day === 'Tue' ? 30 : 20);
      w.orders += 1;
      w.lunches[`L-${w.orders}`] = { day, euros };
      return `L-${w.orders} for ${euros} euros`;
    },
    cancel_lunch: ({ order }) => { if (!w.lunches[order]) fail(`there is no order ${order}`); delete w.lunches[order]; return `${order} cancelled`; },
    book_room: ({ room, day }) => {
      if (name === 'hopeless' || (['taken', 'full'].includes(name) && room === 'Birch' && day === 'Tue')) fail(`${room} was booked for ${day} a minute ago`);
      w.bookings.push(`${room} on ${day}`);
      return `${room} booked for ${day}`;
    },
    send_invite: ({ day, room }) => { w.invites.push(`${day}, ${room}`); return 'sent'; },
  };
  w.use = (tool, args) => { w.log.push(tool); return run[tool](args); };
  return w;
}

function propose(done, failures) {
  let n = Math.max(0, ...done.map((s) => Number(s.id.slice(1))));
  const steps = [];
  const add = (tool, input) => { n += 1; steps.push({ id: `s${n}`, tool, input }); return `$s${n}`; };
  const of = (tool) => done.filter((s) => s.tool === tool);
  const lostDays = failures.filter((f) => f.tool === 'find_room').map((f) => f.input.day);
  const days = of('first_free_day').filter((s) => !lostDays.includes(s.result));
  const cancelled = of('cancel_lunch').map((s) => s.input.order);
  const orders = of('order_lunch').filter((s) => !cancelled.includes(s.result.split(' ')[0]));
  const price = (s) => Number(s.result.split(' ')[2]);
  let today = days.at(-1)?.result ?? null;
  const fits = (s) => days.length > 0 && s.input.day === today && price(s) <= BUDGET;
  for (const s of orders) if (!fits(s)) add('cancel_lunch', { order: s.result.split(' ')[0] });
  const good = orders.some(fits);
  const day = days.length ? `$${days.at(-1).id}` : add('first_free_day', { not_on: lostDays });
  const lostRooms = failures.filter((f) => f.tool === 'book_room' && f.input.day === today).map((f) => f.input.room);
  const booked = of('book_room').some((s) => s.input.day === today);
  const rooms = of('find_room').filter((s) => s.input.day === today && !lostRooms.includes(s.result));
  const room = rooms.length ? `$${rooms.at(-1).id}` : booked ? null : add('find_room', { day, seats: SEATS, not_rooms: lostRooms });
  if (!good) add('order_lunch', { day, seats: SEATS, menu: of('order_lunch').some((s) => price(s) > BUDGET) ? 'cold' : 'warm' });
  if (!booked) add('book_room', { room, day });
  if (!of('send_invite').length) add('send_invite', { day, room });
  return steps;
}

/** One run. events: {kind: 'plan'|'do'|'fail'|'answer', ...}, in order. */
export function simulate({ world, way }) {
  const w = office(world);
  const calls = [];
  const events = [];
  let done = [];
  const failures = [];
  const called = (reply, list, failed) => calls.push([Math.ceil((SYSTEM + GOAL + dumps(list) + dumps(failed)).length / 4), Math.ceil(reply.length / 4)]);
  const ask = (firstOnly) => {
    const steps = propose(done, failures).slice(0, firstOnly ? 1 : undefined);
    called(dumps(steps), done, failures);
    return steps;
  };
  const execute = (plan) => {
    for (const step of plan) {
      const known = Object.fromEntries(done.map((s) => [`$${s.id}`, s.result]));
      const input = Object.fromEntries(Object.entries(step.input).map(([k, v]) => [k, typeof v === 'string' && v in known ? known[v] : v]));
      let result;
      try { result = w.use(step.tool, input); } catch (e) {
        if (!e.tool) throw e;
        failures.push({ tool: step.tool, input, error: e.message });
        events.push({ kind: 'fail', step, input, result: e.message });
        return false;
      }
      done.push({ id: step.id, tool: step.tool, input, result });
      events.push({ kind: 'do', step, input, result });
    }
    return true;
  };
  let end = '';
  if (way === 'step') {
    end = 'stopped: too many steps';
    for (let i = 0; i < 20; i += 1) {
      const steps = ask(true);
      if (!steps.length) { end = 'done'; break; }
      events.push({ kind: 'plan', steps });
      execute(steps);
    }
  } else {
    for (let i = 0; i < 4; i += 1) {
      if (way === 'scratch') done = [];
      const steps = ask(false);
      events.push({ kind: 'plan', steps });
      if (execute(steps)) {
        const invite = done.find((s) => s.tool === 'send_invite');
        const text = `The training is on ${invite.input.day} in ${invite.input.room}.`;
        called(text, done, []);
        end = 'done';
        break;
      }
    }
    if (!end) end = `stopped: ${failures.at(-1).error}`;
  }
  if (end === 'done') events.push({ kind: 'answer' });
  const sum = (i) => calls.reduce((a, c) => a + c[i], 0);
  return { events, end, calls: calls.length, input: sum(0), output: sum(1), actions: w.log, bookings: w.bookings, invites: w.invites,
    lunches: Object.entries(w.lunches).map(([k, v]) => `${k} ${v.day} ${v.euros}`) };
}

/* ---------- <plan-board> ---------- */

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
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const show = (input) => Object.values(input).filter((v) => !(Array.isArray(v) && !v.length)).map((v) => (Array.isArray(v) ? `not ${v.join(', ')}` : v)).join(', ');
const line = (step, input = step.input) => `${step.tool}(${show(input)})`;

const CSS = `
.part > plan-board { max-width: var(--wide); clear: right; }
plan-board { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
plan-board section { padding: var(--box); }
plan-board section + section { border-top: 1px solid var(--line); }
plan-board :is(p, ol) { margin: 0; }
plan-board .pb-set { display: grid; grid-template-columns: 1fr 1fr; gap: .8rem 1rem; margin-bottom: 1.1rem; }
plan-board .pb-set label { color: var(--muted); font-size: .875rem; line-height: 1.5; }
plan-board .pb-set select { display: block; width: 100%; margin-top: .25rem; }
plan-board .pb-head { font-weight: 600; line-height: 1.6; }
plan-board ol { margin-top: .9rem; padding: 0; list-style: none; }
plan-board li { margin: 0; padding: .4rem 0; border-bottom: 1px solid var(--line); line-height: 1.55; overflow-wrap: anywhere; font-size: .9375rem; }
plan-board li.pb-model { color: var(--accent); }
plan-board li.pb-do { padding-left: 1.25rem; }
plan-board li code { background: none; padding: 0; }
plan-board .bad { color: var(--bad); }
plan-board .pb-small { margin-top: .7rem; color: var(--muted); font-size: .875rem; line-height: 1.6; }
@container (max-width: 560px) { plan-board .pb-set { grid-template-columns: 1fr; } }
.fb.pb-err { stroke: var(--bad); } .ft.pb-err { fill: var(--bad); }`;

class PlanBoard extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('plan-board-css')) document.head.append(h('style', { id: 'plan-board-css' }, CSS));
    this.state = { world: 'calm', way: 'plan', ran: false };
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const pick = (field, label, options) => {
      const select = h('select', { onchange: () => this.update({ [field]: select.value }) }, ...options.map(([value, text]) => h('option', { value, selected: value === this.state[field] }, text)));
      return h('label', {}, label, select);
    };
    this.head = h('p', { class: 'pb-head', role: 'status' });
    this.body = h('div');
    this.append(
      h('section', { 'aria-label': 'The office' },
        h('div', { class: 'pb-set' }, pick('world', 'What happens in the office', WORLDS), pick('way', 'How the agent works', WAYS)),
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
    const r = simulate(this.state);
    this.head.textContent = `${plural(r.calls, 'model call')}, ${plural(r.actions.length, 'action')}. ${r.end === 'done' ? 'Finished.' : `Gave up, ${r.end}.`}`;
    const rows = r.events.map((e) => (e.kind === 'plan'
      ? h('li', { class: 'pb-model' }, `Model: ${e.steps.length === 1 ? 'next step' : 'plan'} `, h('span', {}, e.steps.map((s) => s.tool).join(' → ')))
      : e.kind === 'answer' ? h('li', { class: 'pb-model' }, 'Model: tells the user')
        : h('li', { class: `pb-do${e.kind === 'fail' ? ' bad' : ''}` }, h('code', {}, line(e.step, e.input)), ` → ${e.kind === 'fail' ? 'failed: ' : ''}${e.result}`)));
    const over = r.lunches.length > 1 || r.lunches.some((l) => Number(l.split(' ')[2]) > BUDGET) || (r.lunches.length && !r.bookings.length);
    const lunches = r.lunches.map((l) => { const [id, day, euros] = l.split(' '); return `${id} for ${day}, ${euros} euros`; }).join(' and ');
    this.body.replaceChildren(h('ol', {}, ...rows),
      h('p', { class: `pb-small${over ? ' bad' : ''}` }, `What is left in the office: ${r.bookings.length ? r.bookings.join(', ') : 'no room'}. Lunch: ${lunches || 'none'}.`),
      h('p', { class: 'pb-small' }, `About ${r.input.toLocaleString('en-US')} tokens in and ${r.output} out, at 4 characters a token.`));
  }
}

/* ---------- flow: plan-and-replan ---------- */

function planAndReplan(input) {
  const state = input ? JSON.parse(input) : null;
  if (!state?.ran) throw Object.assign(new Error('Press Run above first.'), { notReady: true });
  const r = simulate(state);
  const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
  const steps = [];
  let plan = [];
  let marks = {};
  let calls = 0;
  let number = 0;
  let asked = false;

  /** The current plan as a column of boxes, with what happened to each step. */
  const frame = (who, note, list, state2, count) => (layer, api) => {
    api.text('calls', api.narrow ? 14 : 24, 26, `model calls: ${count}`, { size: 15, k: 'calls' });
    api.text('who', api.narrow ? 346 : 696, 26, who, { size: 15, anchor: 'end', k: null });
    list.forEach((s, i) => {
      const m = state2[s.id];
      const y = 44 + i * 46;
      const w = api.narrow ? 150 : 230;
      api.box(`${note}-${s.id}`, api.narrow ? 14 : 24, y, w, 38, `${s.id}  ${s.tool}`, { size: api.narrow ? 12 : 14, on: m?.now, dim: !m, cls: m?.bad ? 'pb-err' : '', k: 'plan' });
      if (m) api.text(`${note}-r-${s.id}`, api.narrow ? 172 : 272, y + 24, cut(m.text, api.narrow ? 27 : 52), { size: api.narrow ? 12 : 14, cls: m.bad ? 'pb-err' : '', k: 'result' });
    });
  };
  const push = (caption, why, who, extra = {}) => {
    const list = plan;
    const seen = Object.fromEntries(Object.entries(marks).map(([k, v]) => [k, { ...v }]));
    steps.push({ caption, why, render: frame(who, `p${number}`, list, seen, calls), data: { calls, plan: list.map((s) => line(s)), ...extra.data }, ...(extra.ask ? { ask: extra.ask } : {}) });
  };
  for (const e of r.events) {
    if (e.kind === 'plan') {
      calls += 1;
      number += 1;
      const again = number > 1 && state.way !== 'step';
      plan = e.steps;
      marks = {};
      const ask = again && !asked && r.events[r.events.indexOf(e) - 1].kind === 'fail'
        ? { q: `A step failed. How many model calls will there have been once the new plan is written?`, kind: 'number', accept: calls, reveal: `${calls}. The steps in between cost no model call.` } : null;
      if (ask) asked = true;
      push(state.way === 'step' ? `The model picks one step: ${e.steps[0].tool}.` : again ? `A new plan, with ${plural(e.steps.length, 'step')}.` : `The model writes a plan with ${plural(e.steps.length, 'step')}.`,
        state.way === 'scratch' && again ? 'It starts from nothing. It does not know that lunch may be ordered already.' : again ? 'The planner got the finished steps and the error.' : 'Nothing has been done yet.', 'model', { ask });
    } else if (e.kind === 'answer') {
      calls += 1;
      push('One last call writes the answer.', `${plural(calls, 'model call')} for ${plural(r.actions.length, 'action')}.`, 'model');
    } else {
      for (const m of Object.values(marks)) m.now = false;
      marks[e.step.id] = { text: e.result, bad: e.kind === 'fail', now: true };
      push(e.kind === 'fail' ? `${e.step.tool} fails: ${e.result}.` : `Your code runs ${line(e.step, e.input)}.`,
        e.kind === 'fail' ? 'The steps below it were written for a world that no longer exists. They do not run.' : `Result: ${e.result}`, 'your code', { data: { result: e.result } });
    }
  }
  if (r.end !== 'done') push(`Stopped after ${plural(calls, 'model call')}.`, `What is left behind: ${r.lunches.length ? `lunch ${r.lunches.join(' and ')}` : 'nothing'}.`, 'your code');
  return { height: 60 + 46 * Math.max(...r.events.filter((e) => e.kind === 'plan').map((e) => e.steps.length)), steps };
}

if (typeof document !== 'undefined') {
  if (!customElements.get('plan-board')) customElements.define('plan-board', PlanBoard);
  window.LA.flows.register('plan-and-replan', planAndReplan);
}
