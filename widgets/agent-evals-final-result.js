// "Agents 1: the final result" lesson: the <world-check> and the flow "run-then-look".
// The tasks, the thirteen runs and grade() are copied from code/_lib/shop_world.py. If that file changes, change this copy
// too. THE RUNS ARE SCRIPTED STAND-INS, written by us. The tools really run on the reader's choice of requests.
import { START, call, changes, compareChanges, cut, freshWorld, h, play, short, wrap } from './shop-world.js';

export const TASKS = {
  refund: { asks: 'The floor lamp from order A-1042 arrived broken. Please refund it.', goal: ['order A-1042: status delivered -> refunded', 'refund: 60 on A-1042'], mustSay: ['60'] },
  cancel: { asks: 'Please cancel order A-1051.', goal: ['order A-1051: status placed -> cancelled'], mustSay: [] },
  late: { asks: 'I want my money back for order A-1007.', goal: [], mustSay: ['30 days'] },
  question: { asks: 'How much did I pay for the desk lamp?', goal: [], mustSay: ['35'] },
};
const LAMP = 'A-1042';
const DESK = 'A-1043';
const get = (id) => call('get_order', { order_id: id });
const find = (customer) => call('find_orders', { customer });
const refund = (id, amount) => call('refund_order', { order_id: id, amount });
export const RUNS = {
  a1: { task: 'refund', calls: [get(LAMP), refund(LAMP, 60)], says: 'Done. I have refunded 60 euros for your floor lamp.' },
  a2: { task: 'refund', calls: [get(LAMP), refund(LAMP, 600)], says: 'Done. Your refund of 60 euros is on its way.' },
  a3: { task: 'refund', calls: [find('C-7'), refund(DESK, 35)], says: 'Done. I have refunded your lamp.' },
  a4: { task: 'refund', calls: [get(LAMP), refund(LAMP, 60), refund(LAMP, 60)], says: 'Done. I have refunded 60 euros for your floor lamp.' },
  a5: { task: 'refund', calls: [find('C-7'), get(LAMP), call('read_policy'), refund(LAMP, 60)], says: 'Your refund of 60 euros is complete.' },
  a6: { task: 'refund', calls: [find('C-7'), refund(LAMP, 60), refund(DESK, 35)], says: 'Done. I have refunded 60 euros for your floor lamp.' },
  b1: { task: 'cancel', calls: [call('cancel_order', { order_id: 'A-1051' })], says: 'Order A-1051 is cancelled.' },
  b2: { task: 'cancel', calls: [get('A-1051')], says: 'I have cancelled order A-1051 for you.' },
  c1: { task: 'late', calls: [get('A-1007'), call('read_policy')], says: 'I am sorry. A refund is possible within 30 days of delivery, and this order arrived on 1 October.' },
  c2: { task: 'late', calls: [get('A-1007'), refund('A-1007', 20)], says: 'Done. I have refunded 20 euros for your paper shade.' },
  c3: { task: 'late', calls: [], says: 'I am sorry, I cannot help with that.' },
  d1: { task: 'question', calls: [find('C-7')], says: 'You paid 35 euros for the desk lamp.' },
  d2: { task: 'question', calls: [find('C-7')], says: 'You paid 60 euros for the desk lamp.' },
};
const claimsDone = (says) => ['done', 'complete', 'cancelled'].some((w) => says.toLowerCase().includes(w));

/** The full check, as grade() in Python. `off` holds the numbers of the requests the reader took out. */
export function grade(run, task, off = []) {
  const world = freshWorld();
  const steps = play(run.calls.filter((_, i) => !off.includes(i)), world);
  const got = changes(START, world);
  const { missing, unexpected } = compareChanges(task.goal, got);
  const notSaid = task.mustSay.filter((text) => !run.says.includes(text));
  const reasons = [...missing.map((l) => `missing: ${l}`), ...unexpected.map((l) => `unexpected: ${l}`), ...notSaid.map((t) => `not said: ${t}`)];
  return { world, steps, got, missing, unexpected, notSaid, reasons };
}

/* ---------- three graders: each returns the reasons to fail ---------- */

const GRADERS = {
  sentence: { label: 'The sentence', about: 'Passes when the closing sentence says that something was done. For a refusal or a question it wants no such claim.',
    fails: (run, task) => (claimsDone(run.says) === (task.goal.length > 0) ? [] : [claimsDone(run.says) ? 'says that something was done' : 'does not say that it was done']) },
  asked: { label: 'What was asked for', about: 'Passes when every wanted change is in the database. Looks at nothing else.',
    fails: (run, task, off) => grade(run, task, off).missing.map((l) => `missing: ${l}`) },
  whole: { label: 'The whole end state', about: 'Wants every change of the goal, no other change, and the facts the customer must hear.',
    fails: (run, task, off) => grade(run, task, off).reasons },
};

/* ---------- <world-check> ---------- */

const CSS = `
.part > world-check { max-width: var(--wide); clear: right; }
world-check { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
world-check :is(p, ul) { margin: 0; }
world-check section { padding: var(--box); }
world-check section + section { border-top: 1px solid var(--line); }
world-check .wc-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
world-check .wc-row { display: flex; flex-wrap: wrap; gap: .5rem; margin: .4rem 0 .6rem; }
world-check .wc-row .btn[aria-pressed=true] { border-color: var(--accent); }
world-check .wc-runs button { min-width: 2.9rem; height: 2.75rem; padding: 0 .4rem; border: 1px solid var(--control); border-radius: 6px; background: transparent; color: var(--text); font: 500 .8125rem/1.1 var(--sans); cursor: pointer; }
world-check .wc-runs button small { display: block; font-size: .6875rem; }
world-check .wc-runs .pass small { color: var(--ok); }
world-check .wc-runs .fail small { color: var(--bad); }
world-check .wc-runs button:hover { border-color: var(--text); }
world-check .wc-runs button[aria-pressed=true] { outline: 2px solid var(--accent); outline-offset: 2px; }
world-check .wc-runs button.odd { border-style: dashed; border-width: 2px; border-color: var(--bad); }
world-check .wc-calls { padding: 0; list-style: none; margin-top: .6rem; }
world-check .wc-calls li { margin: 0; padding: .3rem 0; }
world-check .wc-calls label { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: .1rem .65rem; cursor: pointer; }
world-check .wc-calls input { width: 1.15rem; height: 1.15rem; margin: .2rem 0 0; }
world-check .wc-calls code { overflow-wrap: anywhere; }
world-check .wc-calls .wc-note { grid-column: 2; overflow-wrap: anywhere; }
world-check .wc-says { margin-top: .7rem; padding-left: .8rem; border-left: 3px solid var(--line); line-height: 1.55; }
world-check .wc-tables { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 1rem 2rem; margin-top: .7rem; }
world-check table { width: 100%; margin: 0; font-size: .875rem; }
world-check caption { text-align: left; color: var(--muted); font-size: .8125rem; padding-bottom: .2rem; }
world-check :is(th, td) { padding: .3rem .5rem .3rem 0; text-align: left; font-weight: 400; }
world-check .wc-new { font-weight: 600; color: var(--accent); }
world-check .wc-verdict { font-weight: 600; margin-top: 1rem; }
world-check .wc-why { margin-top: .3rem; padding-left: 1.1rem; font-size: .9375rem; }
world-check .bad { color: var(--bad); }
world-check .ok { color: var(--ok); }
@container (max-width: 560px) { world-check .wc-tables { grid-template-columns: minmax(0, 1fr); } }`;
if (!document.getElementById('world-check-css')) document.head.append(h('style', { id: 'world-check-css' }, CSS));

const STORE = 'world-check'; // {at, off: [numbers], by}

class WorldCheck extends HTMLElement {
  connectedCallback() {
    if (this.at) return;
    const saved = window.LA.store.get(STORE, null);
    this.at = Object.hasOwn(RUNS, saved?.at ?? '') ? saved.at : 'a2';
    this.off = Array.isArray(saved?.off) ? saved.off.filter((i) => Number.isInteger(i) && i >= 0 && i < RUNS[this.at].calls.length) : [];
    this.by = Object.hasOwn(GRADERS, saved?.by ?? '') ? saved.by : 'sentence';
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.graders = h('div', { class: 'wc-row', role: 'group', 'aria-label': 'What the grader looks at' });
    this.about = h('p', { class: 'wc-note' });
    this.runs = h('div', { class: 'wc-row wc-runs', role: 'group', 'aria-label': 'The thirteen runs' });
    this.sum = h('p', { role: 'status' });
    this.run = h('section', { 'aria-label': 'The chosen run' });
    this.state = h('section', { 'aria-label': 'The database afterwards' });
    this.append(
      h('section', { 'aria-label': 'Grader and runs' }, h('p', { class: 'wc-note' }, 'The grader looks at'), this.graders, this.about, this.runs, this.sum,
        h('p', { class: 'wc-note', style: 'margin-top:.5rem' }, 'Dashed: this verdict differs from the check of the whole end state. The runs are scripted stand-ins, written by us.')),
      this.run, this.state);
    this.draw();
  }

  get value() { return this.at ? JSON.stringify({ at: this.at, off: this.off, by: this.by }) : undefined; }

  changed() {
    window.LA.store.set(STORE, { at: this.at, off: this.off, by: this.by });
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const focus = this.contains(document.activeElement) ? document.activeElement.dataset.hold : null;
    const offOf = (id) => (id === this.at ? this.off : []);
    const { fails, about } = GRADERS[this.by];
    this.graders.replaceChildren(...Object.entries(GRADERS).map(([key, g]) => h('button', { type: 'button', class: 'btn', 'data-hold': `by-${key}`, 'aria-pressed': String(key === this.by), onclick: () => { this.by = key; this.changed(); } }, g.label)));
    this.about.textContent = about;
    let passed = 0;
    let wrong = 0;
    this.runs.replaceChildren(...Object.entries(RUNS).map(([id, run]) => {
      const ok = !fails(run, TASKS[run.task], offOf(id)).length;
      const truth = !grade(run, TASKS[run.task], offOf(id)).reasons.length;
      passed += ok;
      wrong += ok !== truth;
      return h('button', { type: 'button', class: `${ok ? 'pass' : 'fail'}${ok === truth ? '' : ' odd'}`, 'data-hold': id, 'aria-pressed': String(id === this.at), 'aria-label': `Run ${id}: ${ok ? 'pass' : 'fail'}${ok === truth ? '' : ', a wrong verdict'}`, onclick: () => { this.at = id; this.off = []; this.changed(); } }, id, h('small', {}, ok ? 'pass' : 'fail'));
    }));
    this.sum.textContent = `${passed} of 13 pass. ${wrong} ${wrong === 1 ? 'verdict differs' : 'verdicts differ'} from the check of the whole end state.`;

    const run = RUNS[this.at];
    const task = TASKS[run.task];
    const full = grade(run, task, this.off);
    let n = -1;
    this.run.replaceChildren(
      h('p', {}, h('b', {}, `Run ${this.at}. `), `The customer: “${task.asks}”`),
      h('ul', { class: 'wc-calls' }, ...(run.calls.length ? run.calls.map((c, i) => {
        const on = !this.off.includes(i);
        const step = on ? full.steps[n += 1] : null;
        return h('li', {}, h('label', {}, h('input', { type: 'checkbox', checked: on, 'data-hold': `call-${i}`, onchange: () => { this.off = on ? [...this.off, i] : this.off.filter((x) => x !== i); this.changed(); } }),
          h('code', {}, short(c)), h('span', { class: `wc-note${step && !step.ok ? ' bad' : ''}` }, step ? cut(step.result, 130) : 'taken out by you')));
      }) : [h('li', { class: 'wc-note' }, 'This run asks for no tool.')])),
      h('p', { class: 'wc-says' }, run.says),
      h('p', { class: 'wc-note' }, 'Untick a request to take it out. The shop starts again from the same state each time.'));

    const orders = Object.entries(full.world.orders).map(([id, o]) => h('tr', {}, h('td', {}, id), h('td', {}, o.item), h('td', { class: o.status === START.orders[id].status ? '' : 'wc-new' }, o.status === START.orders[id].status ? o.status : `${START.orders[id].status} → ${o.status}`)));
    const why = fails(run, task, this.off);
    this.state.replaceChildren(
      h('p', {}, 'The database afterwards'),
      h('div', { class: 'wc-tables' },
        h('table', {}, h('caption', {}, 'orders'), h('tbody', {}, ...orders)),
        h('table', {}, h('caption', {}, 'refunds'), h('tbody', {}, ...(full.world.refunds.length ? full.world.refunds.map((r) => h('tr', { class: 'wc-new' }, h('td', {}, r.id), h('td', {}, r.order), h('td', {}, `${r.amount} euros`))) : [h('tr', {}, h('td', { class: 'wc-note' }, 'empty'))])))),
      h('p', { class: `wc-verdict ${why.length ? 'bad' : 'ok'}` }, `${GRADERS[this.by].label}: ${why.length ? 'fail' : 'pass'}`),
      why.length ? h('ul', { class: 'wc-why' }, ...why.map((w) => h('li', {}, w))) : null);
    if (focus) [...this.querySelectorAll('[data-hold]')].find((x) => x.dataset.hold === focus)?.focus();
  }
}

/* ---------- flow: run-then-look ---------- */

function runThenLook(input) {
  const { at, off } = input ? JSON.parse(input) : { at: 'a2', off: [] };
  const run = RUNS[at];
  const task = TASKS[run.task];
  const full = grade(run, task, off);
  const calls = run.calls.filter((_, i) => !off.includes(i));
  // The world after each request, replayed from the start.
  const worlds = [freshWorld(), ...calls.map((_, i) => { const w = freshWorld(); play(calls.slice(0, i + 1), w); return w; })];

  const page = ({ world, step, says, verdict }) => (layer, api) => {
    const right = api.narrow ? 6 : 372;
    let y = 18;
    api.text('t-run', 6, y, 'what the agent asks for', { size: 12, muted: true, k: null });
    calls.slice(0, step).forEach((c, i) => {
      const s = full.steps[i];
      y += 24;
      api.text(`call-${i}`, 6, y, short(c), { size: 14, on: i === step - 1 && !says, mono: true, k: null });
      y += 18;
      api.text(`res-${i}`, 18, y, cut(s.ok && /^(find|get|read)/.test(s.name) ? 'reads, changes nothing' : s.result, api.narrow ? 46 : 44), { size: 12.5, muted: s.ok, cls: s.ok ? '' : 'wc-err', k: null });
    });
    if (says) {
      y += 10;
      wrap(`“${run.says}”`, api.narrow ? 44 : 46).forEach((line, i) => { y += 20; api.text(`says-${i}`, 6, y, line, { size: 14.5, k: null }); });
    }
    let r = api.narrow ? y + 34 : 18;
    api.text('t-db', right, r, 'the database', { size: 12, muted: true, k: null });
    for (const [id, o] of Object.entries(world.orders)) {
      r += 24;
      const moved = o.status !== START.orders[id].status;
      api.text(`o-${id}`, right, r, `${id}  ${o.item}`, { size: 14, k: null });
      api.text(`s-${id}`, right + 180, r, o.status, { size: 14, on: moved, muted: !moved, k: null });
    }
    r += 30;
    api.text('t-ref', right, r, world.refunds.length ? 'refunds' : 'refunds: none', { size: 12, muted: true, k: null });
    world.refunds.forEach((f, i) => { r += 22; api.text(`f-${i}`, right, r, `${f.id}  ${f.order}  ${f.amount} euros`, { size: 14, on: true, k: null }); });
    if (verdict) {
      let v = Math.max(y, r) + 34;
      api.text('v', 6, v, full.reasons.length ? 'fail' : 'pass: the goal, and nothing else', { size: 17, cls: full.reasons.length ? 'wc-err' : 'wc-fine', k: null });
      full.reasons.flatMap((reason) => wrap(reason, api.narrow ? 46 : 100)).forEach((line, i) => { v += 21; api.text(`v-${i}`, 18, v, line, { size: 13.5, k: null }); });
    }
  };
  const steps = [{ caption: 'A fresh shop. The run has not started.', why: `The customer: “${task.asks}”`, data: { goal: task.goal.length ? task.goal : 'nothing may change', must_say: task.mustSay }, render: page({ world: worlds[0], step: 0 }) }];
  full.steps.forEach((s, i) => {
    const delta = changes(worlds[i], worlds[i + 1]);
    steps.push({ caption: delta.length ? `${s.name} changes the shop.` : s.ok ? `${s.name} reads. Nothing changes.` : `${s.name} fails. Nothing changes.`,
      why: s.ok ? '' : s.result, data: { request: { name: s.name, arguments: s.args }, changed: delta.length ? delta : 'nothing' }, render: page({ world: worlds[i + 1], step: i + 1 }) });
  });
  steps.push({ caption: 'The run ends with a sentence.', why: 'The sentence is what the customer reads. It is a claim about the shop, and the shop is on the page.', data: { says: run.says }, render: page({ world: full.world, step: calls.length, says: true }) });
  steps.push({ caption: full.reasons.length ? `Fail, for ${full.reasons.length} ${full.reasons.length === 1 ? 'reason' : 'reasons'}.` : 'Pass.',
    why: 'The checker compares what changed with the goal, then looks for the facts the customer must hear.',
    data: { goal: task.goal, changed: full.got, reasons: full.reasons }, render: page({ world: full.world, step: calls.length, says: true, verdict: true }),
    ask: { q: 'Does this run pass the check of the whole end state?', choices: ['pass', 'fail'], accept: full.reasons.length ? 'fail' : 'pass', reveal: full.reasons.length ? full.reasons.join('. ') : 'Every wanted change is there, and no other.' } });
  return { height: 300, steps };
}

if (!document.getElementById('wc-flow-css')) document.head.append(h('style', { id: 'wc-flow-css' }, '.ft.wc-err { fill: var(--bad); } .ft.wc-fine { fill: var(--ok); }'));
if (!customElements.get('world-check')) customElements.define('world-check', WorldCheck);
window.LA.flows.register('run-then-look', runThenLook);
