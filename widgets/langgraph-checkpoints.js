// "LangGraph 2" lesson: the <time-lab> and the flow "time-travel". The logic is in small-graph.js.
// The lab keeps only the settings and the list of trips. Everything shown is computed again from them.
import { h } from './shop-world.js';
import { ASK, START, makeAgent, short } from './small-graph.js';

const KEYS = { none: 'none', request: 'the request', order: 'the order' };
const MOST = 6; // trips
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const nextName = (r) => (r.next === START ? 'start' : r.next ?? 'nothing');

/** One run, then the trips {from, half}. `groups` holds the checkpoints of the run and of each trip. */
export function travel({ key, trips }) {
  const agent = makeAgent({ key });
  const groups = [];
  const collect = (what, action) => {
    const before = agent.records.length;
    const paid = agent.shop.refunds.length;
    const calls = agent.shop.calls.length;
    action();
    groups.push({ ...what, records: agent.records.slice(before), paid: agent.shop.refunds.slice(paid), calls: agent.shop.calls.length - calls });
  };
  collect({}, () => agent.invoke({ messages: [{ role: 'user', content: ASK }], rule: 'full' }));
  for (const { from, half } of trips) collect({ from, half }, () => agent.invoke(null, half ? agent.updateState(from, { rule: 'half' }) : from));
  return { agent, groups, refunds: agent.shop.refunds, calls: agent.shop.calls.length };
}

/** Euros that checkpoint r's own super-step paid out. */
const paidBy = (agent, r) => (r.source === 'loop' && r.ran === 'tools' ? r.refunds.slice(agent.at(r.parent).refunds.length)[0] ?? 0 : 0);

const CSS = `
.part > time-lab { max-width: var(--wide); clear: right; }
time-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
time-lab p { margin: 0; }
time-lab section { padding: var(--box); }
time-lab section + section { border-top: 1px solid var(--line); }
time-lab .tl-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
time-lab .tl-row > span { color: var(--muted); font-size: .9375rem; }
time-lab .tl-row .btn[aria-pressed=true] { border-color: var(--text); outline: 1px solid var(--text); }
time-lab .tl-list { display: grid; gap: .3rem; }
time-lab .tl-head { color: var(--muted); font-size: .9375rem; margin-top: .8rem; }
time-lab .tl-head:first-child { margin-top: 0; }
time-lab .tl-list button { display: grid; grid-template-columns: 1.6rem 4.5rem 7.5rem minmax(0, 1fr) auto; gap: .6rem; align-items: baseline; min-height: 2.75rem; padding: .45rem .7rem; border: 1px solid var(--control); border-radius: 6px; background: transparent; color: var(--text); font: 400 .9375rem/1.4 var(--sans); text-align: left; cursor: pointer; }
time-lab .tl-list button:hover { border-color: var(--text); }
time-lab .tl-list button[aria-pressed=true] { outline: 2px solid var(--accent); outline-offset: 1px; }
time-lab .tl-list b { font-weight: 600; }
time-lab .tl-list span { overflow-wrap: anywhere; }
time-lab .tl-soft { color: var(--muted); font-size: .875rem; }
time-lab .tl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; margin-top: .7rem; }
time-lab .tl-sum { margin-top: 1rem; line-height: 1.5; }
time-lab .bad { color: var(--bad); }
@container (max-width: 600px) {
  time-lab .tl-list button { grid-template-columns: 1.6rem 4.5rem minmax(0, 1fr); row-gap: .1rem; }
  time-lab .tl-list .tl-msg { grid-column: 2 / -1; }
  time-lab .tl-list .tl-pays { grid-column: 2 / -1; }
  time-lab .tl-list .tl-pays:empty { display: none; }
}
.ft.tt-err { fill: var(--bad); }`;
if (!document.getElementById('time-lab-css')) document.head.append(h('style', { id: 'time-lab-css' }, CSS));

const STORE = 'time-lab';
const START_VALUE = { key: 'none', trips: [], chosen: 5 };

/** Settings from storage, or the start value when anything in them is wrong. */
function clean(saved) {
  try {
    if (!Object.hasOwn(KEYS, saved.key) || !Array.isArray(saved.trips) || saved.trips.length > MOST) return { ...START_VALUE };
    const { agent } = travel(saved);
    return agent.at(saved.chosen) ? { key: saved.key, trips: saved.trips.map(({ from, half }) => ({ from, half: !!half })), chosen: saved.chosen } : { ...START_VALUE };
  } catch { return { ...START_VALUE }; }
}

class TimeLab extends HTMLElement {
  connectedCallback() {
    if (this.now) return;
    this.now = clean(window.LA.store.get(STORE, null));
    this.keyButtons = Object.entries(KEYS).map(([k, label]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => this.change({ key: k }) }, label);
      b.dataset.key = k;
      return b;
    });
    this.list = h('div', { class: 'tl-list', role: 'group', 'aria-label': 'Checkpoints, oldest first' });
    this.runOn = h('button', { type: 'button', class: 'btn', onclick: () => this.trip(false) }, 'Run on from here');
    this.halve = h('button', { type: 'button', class: 'btn', onclick: () => this.trip(true) }, 'Change the rule to half, then run on');
    this.about = h('p', { class: 'tl-note' });
    this.sum = h('p', { role: 'status', class: 'tl-sum' });
    this.append(
      h('section', { 'aria-label': 'Settings' },
        h('div', { class: 'tl-row', role: 'group', 'aria-label': 'The shop’s key for a refund' }, h('span', {}, 'The shop’s key for a refund'), ...this.keyButtons),
        h('p', { class: 'tl-note' }, 'A shop with a key pays each key once. A repeat gets the stored result. If you change the key, all your trips are done again.')),
      h('section', { 'aria-label': 'The checkpoints of the thread' }, this.list),
      h('section', { 'aria-label': 'Go back' },
        h('div', { class: 'tl-row' }, this.runOn, this.halve,
          h('button', { type: 'button', class: 'btn', onclick: () => this.change({ ...START_VALUE, key: this.now.key }) }, 'Start over')),
        this.about, this.sum,
        h('p', { class: 'tl-note' }, 'Our own small stand-in for LangGraph runs here, with a rule-based stand-in for the model.')));
    this.draw();
  }

  get value() { return this.now ? JSON.stringify(this.now) : undefined; }

  trip(half) { this.change({ trips: [...this.now.trips, { from: this.now.chosen, half }] }); }

  change(what) {
    this.now = { ...this.now, ...what };
    this.draw();
    window.LA.store.set(STORE, this.now);
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { key, trips, chosen } = this.now;
    this.keyButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.key === key)));
    const { agent, groups, refunds, calls } = travel(this.now);
    const hadFocus = this.list.contains(document.activeElement) ? document.activeElement.dataset.cp : null;
    const row = (r) => {
      const pays = paidBy(agent, r);
      const b = h('button', { type: 'button', 'aria-pressed': String(r.id === chosen), onclick: () => this.change({ chosen: r.id }) },
        h('b', {}, String(r.id)), h('span', { class: 'tl-soft' }, r.parent ? `from ${r.parent}` : 'first'),
        h('span', {}, `next: ${nextName(r)}`), h('span', { class: 'tl-msg' }, short(r.values.messages.at(-1))), h('span', { class: 'tl-pays' }, pays ? `pays ${pays}` : ''));
      b.dataset.cp = r.id;
      return b;
    };
    this.list.replaceChildren(...groups.flatMap((g, i) => [
      h('p', { class: 'tl-head' }, !i ? 'The first run' : `Trip ${i}: ${g.half ? 'rule changed to half' : 'run on'} from ${g.from}${g.records.length ? '' : '. Nothing was left to run'}`),
      ...g.records.map(row)]));
    if (hadFocus) this.list.querySelector(`[data-cp="${hadFocus}"]`)?.focus();
    const full = trips.length >= MOST;
    const r = agent.at(chosen);
    this.runOn.disabled = full;
    this.halve.disabled = full || !r.ran;
    this.about.textContent = full ? `That is ${MOST} trips. Start over to make more.`
      : !r.ran ? `Checkpoint ${chosen}: the input has not been merged yet, so there is no rule to change.`
        : !r.next ? `Checkpoint ${chosen} is the end of a run. Nothing is left to run.`
          : `Checkpoint ${chosen}: rule ${r.values.rule}, ${plural(r.values.messages.length, 'message')}. ${r.next} runs next.`;
    this.sum.className = `tl-sum${refunds.length > 1 ? ' bad' : ''}`;
    this.sum.textContent = `The shop has paid ${refunds.join(' + ')}${refunds.length > 1 ? ` = ${refunds.reduce((a, b) => a + b, 0)}` : ''} euros. ${plural(calls, 'model call')}, ${plural(agent.records.length, 'checkpoint')}.`;
  }
}

/* ---------- flow: time-travel ---------- */

function timeTravel(input) {
  const now = input ? JSON.parse(input) : START_VALUE;
  const example = !now.trips.length;
  const trips = example ? [{ from: 5, half: false }] : now.trips;
  const { agent, groups, refunds } = travel({ key: now.key, trips });
  const trip = groups.at(-1);
  const old = groups.find((g) => g.records.some((r) => r.id === trip.from)).records;
  const start = agent.at(trip.from);
  const paidBefore = refunds.slice(0, refunds.length - trip.paid.length);

  /** The old line, the new line under it, then the state of one checkpoint and the shop. */
  const page = ({ show, made, paid, hot = '' }) => (layer, api) => {
    const n = api.narrow;
    const gap = n ? 50 : 84;
    const w = n ? 38 : 56;
    const line = (records, y, dim) => records.forEach((r, i) => {
      api.box(`cp-${r.id}`, 6 + i * gap, y, w, 36, String(r.id), { on: r.id === show.id, dim: dim && r.id !== show.id && r.id !== trip.from, k: null });
      if (i) api.arrow(`l-${r.id}`, 6 + (i - 1) * gap + w + 1, y + 18, 6 + i * gap - 2, y + 18, { k: null });
    });
    api.text('old-name', 6, 16, old === groups[0].records ? 'the first run' : 'an earlier trip', { muted: true, k: null });
    line(old, 26, made > 0);
    api.text('new-name', 6, 106, made ? 'the new branch' : '', { muted: true, k: null });
    line(trip.records.slice(0, made), 116, false);
    if (made) {
      const x = 6 + old.findIndex((r) => r.id === trip.from) * gap + w / 2;
      api.arrow('branch', x, 64, 6 + w / 2, 113, { on: made === 1, k: null });
    }
    const half = n ? 348 : 346;
    api.box('state', 6, 176, half, 104, '', { on: hot === 'state', k: null });
    api.text('s-0', 20, 200, `in checkpoint ${show.id}`, { muted: true, k: null });
    api.text('s-1', 20, 224, `rule ${show.values.rule ?? '(not yet)'}, ${plural(show.values.messages.length, 'message')}`, { k: null });
    api.text('s-2', 20, 246, short(show.values.messages.at(-1)), { size: 14, k: null });
    api.text('s-3', 20, 268, `next: ${nextName(show)}`, { k: null });
    const sx = n ? 6 : 368;
    const sy = n ? 292 : 176;
    api.box('shop', sx, sy, half, 104, '', { on: hot === 'shop', k: null });
    api.text('shop-0', sx + 14, sy + 24, 'the shop. No checkpoint holds it', { muted: true, k: null });
    api.text('shop-1', sx + 14, sy + 54, `paid: ${paid.join(' + ') || 'nothing'}`, { cls: paid.length > 1 ? 'tt-err' : '', k: null });
    api.text('shop-2', sx + 14, sy + 82, `key for a refund: ${KEYS[now.key]}`, { size: 14, k: null });
  };

  const steps = [{
    caption: `${example ? 'You have not gone back yet, so here is an example. ' : ''}Back to checkpoint ${trip.from}.`,
    why: 'The state is as it was then. The shop is as it is now.',
    render: page({ show: start, made: 0, paid: paidBefore, hot: 'state' }), data: { checkpoint: trip.from, next: nextName(start), paid_so_far: paidBefore },
  }];
  trip.records.forEach((r, i) => {
    const pays = paidBy(agent, r);
    const paid = r.refunds;
    const s = { render: page({ show: r, made: i + 1, paid, hot: pays ? 'shop' : 'state' }), data: { checkpoint: r.id, from: r.parent, source: r.source, next: nextName(r) } };
    if (r.source === 'fork') Object.assign(s, { caption: `Checkpoint ${r.id} is a copy of ${r.parent}. A new branch begins.`, why: 'Nothing on the old line is changed.' });
    else if (r.source === 'update') Object.assign(s, { caption: `Checkpoint ${r.id} is ${r.parent} with the rule set to half.`, why: r.next === 'tools' ? 'But the request is already written, with its amount. tools does what it says.' : 'Nothing on the old line is changed.' });
    else if (r.ran === START) Object.assign(s, { caption: 'The input is merged again.', why: '' });
    else if (r.ran === 'model') Object.assign(s, { caption: 'model runs. The stand-in is really asked again.', why: r.next ? `It ${short(r.values.messages.at(-1))}. The request has a new id: ${r.values.messages.at(-1).request.id}.` : 'It writes the closing sentence.' });
    else {
      const { name } = r.values.messages.at(-1);
      Object.assign(s, { caption: name === 'get_order' ? 'tools runs. It reads the order again.' : pays ? `tools runs. The shop pays ${pays} euros.` : 'tools runs. The shop knows the key and pays nothing.',
        why: name === 'get_order' ? 'A read does no harm.' : pays ? 'For the shop this is a new action.' : 'It answers with its stored result.' });
    }
    if (i === 1) {
      s.ask = { q: 'The graph runs on from here. How many refunds will the shop have paid at the end?', kind: 'number', accept: refunds.length,
        reveal: trip.paid.length ? `${refunds.length}. This branch pays ${trip.paid[0]} euros more.` : `${refunds.length}. This branch pays nothing new.` };
    }
    steps.push(s);
  });
  const last = trip.records.at(-1) ?? start;
  steps.push(trip.records.length > 1
    ? { caption: `The branch ends. The shop has paid ${refunds.join(' + ')} euros.`, why: 'Two endings are saved side by side. There is only one shop.', render: page({ show: last, made: trip.records.length, paid: refunds, hot: 'shop' }), data: { refunds, checkpoints: agent.records.length } }
    : { caption: 'Nothing is left to run.', why: 'This checkpoint is the end of a run. Choose an earlier one.', render: page({ show: last, made: trip.records.length, paid: refunds }), data: { refunds } });
  return { height: 290, steps };
}

if (!customElements.get('time-lab')) customElements.define('time-lab', TimeLab);
window.LA.flows.register('time-travel', timeTravel);
