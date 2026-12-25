// "Fallbacks and outages" lesson: the <outage-lab> and the flow "breaker-turns".
// The logic below is a port of run_outage in code/_lib/outage_sim.py. If that file changes, change this copy too.
// It is a SIMULATION with a virtual clock: no request is sent and no vendor was tested.

/* ---------- logic, as in outage_sim.py ---------- */

const ANSWER_S = { main: 2, backup: 4 };
const [REFUSAL_S, TIMEOUT_S, FLAKY_PCT, LONGEST] = [1, 20, 25, 600];
const CHAIN = ['main', 'backup'];

function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Breaker {
  constructor({ window = 30, least = 10, share = 50, cooldown = 30 } = {}) {
    Object.assign(this, { window, least, share, cooldown, state: 'closed', recent: [], openedAt: null });
  }
  allow(now) {
    if (this.state === 'closed') return true;
    if (this.state === 'open' && now - this.openedAt >= this.cooldown) { this.state = 'half-open'; return true; }
    return false;
  }
  record(ok, now) {
    if (this.state === 'open') return;
    if (this.state === 'half-open') {
      this.state = ok ? 'closed' : 'open';
      this.recent = [];
      this.openedAt = now;
      return;
    }
    this.recent = [...this.recent.filter(([t]) => t > now - this.window), [now, ok]];
    const failed = this.recent.filter(([, good]) => !good).length;
    if (this.recent.length >= this.least && failed * 100 >= this.share * this.recent.length) { this.state = 'open'; this.openedAt = now; }
  }
}
class NoBreaker {
  constructor() { this.state = 'closed'; }
  allow() { return true; }
  record() {}
}

const modeAt = (switches, now) => switches.reduce((mode, [t, next]) => (t <= now ? next : mode), 'up');

function runOutage({ main = [], backup = [], until = 300, breaker = true, backupPerMinute = null, seed = 4 } = {}) {
  const [switches, draw] = [{ main, backup }, rng(seed)];
  const luck = Array.from({ length: LONGEST }, () => { const m = draw(); return { main: m, backup: draw() }; });
  const breakers = Object.fromEntries(CHAIN.map((name) => [name, breaker ? new Breaker() : new NoBreaker()]));
  const limit = { level: 10, at: 0 };
  const calls = Array.from({ length: Math.min(until, LONGEST) }, (_, i) => ({ t: i, by: null, end: null, path: [] }));
  const tried = { main: { sent: 0, failed: 0 }, backup: { sent: 0, failed: 0 } };
  const turns = [];
  const events = calls.map((_, i) => ({ t: i, seq: i, i, place: 0, result: null }));
  let seq = calls.length;
  const note = (name, before, now) => {
    const b = breakers[name];
    if (b.state !== before) turns.push({ t: now, name, from: before, to: b.state, failed: (b.recent ?? []).filter(([, good]) => !good).length, of: (b.recent ?? []).length });
  };
  while (events.length) {
    let k = 0;
    for (let j = 1; j < events.length; j++) if (events[j].t < events[k].t || (events[j].t === events[k].t && events[j].seq < events[k].seq)) k = j;
    const [event] = events.splice(k, 1);
    const { t: now, i } = event;
    let { place, result } = event;
    if (now > until) break;
    const call = calls[i];
    if (result !== null) {
      const name = CHAIN[place];
      if (result !== 'limited' || breakers[name].state === 'half-open') {   // a probe that gets a 429 did get an answer
        const before = breakers[name].state;
        breakers[name].record(result === 'ok' || result === 'limited', now);
        note(name, before, now);
      }
      if (result === 'ok') { call.by = name; call.end = now; continue; }
      tried[name].failed += 1;
      place += 1;
    }
    while (place < CHAIN.length) {
      const before = breakers[CHAIN[place]].state;
      const allowed = breakers[CHAIN[place]].allow(now);
      note(CHAIN[place], before, now);
      if (allowed) break;
      place += 1;
    }
    if (place === CHAIN.length) { call.by = 'nobody'; call.end = now; continue; }
    const name = CHAIN[place];
    call.path.push(name);
    tried[name].sent += 1;
    const mode = modeAt(switches[name], now);
    let takes = ANSWER_S[name];
    result = 'ok';
    if (name === 'backup' && backupPerMinute) {
      limit.level = Math.min(10, limit.level + (backupPerMinute / 60) * (now - limit.at));
      limit.at = now;
      if (limit.level < 1 - 1e-9) { result = 'limited'; takes = 0; } else limit.level -= 1;
    }
    if (result === 'ok') {
      if (mode === 'refuses' || (mode === 'flaky' && luck[i][name] * 100 < FLAKY_PCT)) { result = 'failed'; takes = REFUSAL_S; }
      else if (mode === 'hangs') { result = 'failed'; takes = TIMEOUT_S; }
    }
    events.push({ t: now + takes, seq, i, place, result });
    seq += 1;
  }
  return { calls, turns, tried, states: Object.fromEntries(CHAIN.map((n) => [n, breakers[n].state])), openedAt: breakers.main.openedAt ?? null };
}

function summary(run) {
  const ended = run.calls.filter((c) => c.by);
  const waits = ended.map((c) => c.end - c.t);
  const by = (name) => ended.filter((c) => c.by === name).length;
  return { main: by('main'), backup: by('backup'), nobody: by('nobody'), over10: waits.filter((w) => w > 10).length, longest: waits.reduce((a, b) => Math.max(a, b), 0), mainFailed: run.tried.main.failed };
}

/* ---------- page ---------- */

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
const fresh = () => ({ now: 30, main: [], backup: [], breaker: true });
const MODES = { up: 'up', refuses: 'refuses', hangs: 'hangs', flaky: '1 in 4 fails' };
const SHOWN = 120;
const TALLEST = 44; // both hang: 20 + 20 seconds, with some room

const CSS = `
.part > outage-lab { max-width: var(--wide); clear: right; }
outage-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
outage-lab p { margin: 0; }
outage-lab section { padding: var(--box); }
outage-lab section + section { border-top: 1px solid var(--line); }
outage-lab .ol-controls { display: grid; gap: 1.1rem; }
outage-lab .ol-label { display: block; margin: 0 0 .35rem; font-size: .9375rem; }
outage-lab .ol-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
outage-lab .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
outage-lab .ol-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
outage-lab .ol-key { display: flex; flex-wrap: wrap; gap: .25rem 1.25rem; margin: .6rem 0; font-size: .875rem; color: var(--muted); }
outage-lab .ol-key i { display: inline-block; width: .7rem; height: .7rem; margin-right: .4rem; border-radius: 2px; }
outage-lab .ol-bars { display: flex; align-items: flex-end; height: 8rem; border-bottom: 1px solid var(--control); }
outage-lab .ol-bars i { flex: 1; min-width: 0; margin-right: 1px; }
outage-lab .ol-band { display: flex; height: .8rem; margin-top: .4rem; }
outage-lab .ol-band i { flex: 1; min-width: 0; }
outage-lab .main { background: var(--muted); } outage-lab .backup { background: var(--accent); } outage-lab .nobody { background: var(--bad); }
outage-lab .wait { background: none; border: 1px solid var(--control); border-bottom: 0; }
outage-lab .s-closed { background: var(--ok); } outage-lab .s-open { background: var(--bad); } outage-lab .s-half { background: var(--accent); } outage-lab .s-none { background: var(--line); }
outage-lab .ol-axis { display: flex; justify-content: space-between; margin: .25rem 0 0; color: var(--muted); font-size: .8125rem; }
outage-lab .ol-now { font-weight: 600; line-height: 1.6; }
outage-lab .ol-count { margin-top: .9rem; line-height: 1.6; }
.ob-line { stroke: var(--line); } .fb.ob-bad { stroke: var(--bad); } .fb.ob-ok { stroke: var(--ok); }`;
if (!document.getElementById('outage-lab-css')) document.head.append(h('style', { id: 'outage-lab-css' }, CSS));

class OutageLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = fresh();
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const group = (label, buttons) => h('div', {}, h('span', { class: 'ol-label' }, label), h('div', { class: 'ol-buttons', role: 'group', 'aria-label': label }, ...buttons));
    const toggle = (text, isOn, onclick) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { onclick(); this.changed(); } }, text);
      this.syncs.push(() => b.setAttribute('aria-pressed', String(isOn())));
      return b;
    };
    const modes = (name, list) => list.map((mode) => toggle(MODES[mode], () => modeAt(this.state[name], this.state.now) === mode, () => {
      const kept = this.state[name].filter(([t]) => t !== this.state.now);
      this.state[name] = modeAt(kept, this.state.now) === mode ? kept : [...kept, [this.state.now, mode]];
    }));
    const run = (seconds, text, cls) => {
      const b = h('button', { type: 'button', class: cls, onclick: () => { this.state.now = Math.min(LONGEST, this.state.now + seconds); this.changed(); } }, text);
      this.syncs.push(() => { b.disabled = this.state.now >= LONGEST; });
      return b;
    };
    this.now = h('p', { class: 'ol-now', role: 'status' });
    this.bars = h('div', { class: 'ol-bars', role: 'img' });
    this.band = h('div', { class: 'ol-band', 'aria-hidden': 'true' });
    this.axis = h('div', { class: 'ol-axis', 'aria-hidden': 'true' });
    this.count = h('p', { class: 'ol-count' });
    const key = (cls, text) => h('span', {}, h('i', { class: cls }), text);
    this.append(
      h('section', { 'aria-label': 'Switches' },
        h('div', { class: 'ol-controls' },
          group('The main model', modes('main', ['up', 'refuses', 'hangs', 'flaky'])),
          group('The backup', modes('backup', ['up', 'refuses', 'hangs'])),
          group('The circuit breaker', [toggle('on', () => this.state.breaker, () => { this.state.breaker = true; }), toggle('off', () => !this.state.breaker, () => { this.state.breaker = false; })]),
          h('div', { class: 'ol-buttons' }, run(10, 'Run 10 seconds', 'btn primary'), run(60, 'Run a minute', 'btn'),
            h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = fresh(); this.changed(); } }, 'Reset')))),
      h('section', { 'aria-label': 'What happened' },
        this.now,
        h('p', { class: 'ol-key' }, key('main', 'answered by main'), key('backup', 'by the backup'), key('nobody', 'by nobody'), key('wait', 'still waiting')),
        this.bars,
        this.band, this.axis,
        h('p', { class: 'ol-key' }, 'The strip, main’s breaker:', key('s-closed', 'closed'), key('s-open', 'open'), key('s-half', 'half-open')),
        this.count,
        h('p', { class: 'ol-note', style: 'margin-top:.5rem' }, 'One bar for each question, one question a second. Its height is the wait. A simulation: no vendor was tested. Changing the breaker plays the same outage again from the start.')));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((f) => f());
    const { now, main, backup, breaker } = this.state;
    const run = runOutage({ main, backup, until: now, breaker });
    const s = summary(run);
    const from = Math.max(0, now - SHOWN);
    const mine = run.turns.filter((t) => t.name === 'main');
    const stateAt = (t) => mine.reduce((state, turn) => (turn.t <= t ? turn.to : state), 'closed');
    const shown = run.calls.slice(from);
    const blank = Array.from({ length: SHOWN - shown.length }, () => null);
    this.bars.replaceChildren(...shown.map((c) => {
      const wait = (c.by ? c.end : now) - c.t;
      return h('i', { class: c.by ?? 'wait', style: `height:${Math.max(3, Math.min(100, (wait / TALLEST) * 100))}%` });
    }), ...blank.map(() => h('i')));
    this.band.replaceChildren(...shown.map((c) => h('i', { class: breaker ? { closed: 's-closed', open: 's-open', 'half-open': 's-half' }[stateAt(c.t)] : 's-none' })), ...blank.map(() => h('i')));
    this.axis.replaceChildren(h('span', {}, `${from} s`), h('span', {}, `${from + SHOWN} s`));
    this.bars.setAttribute('aria-label', `Waits of the questions from second ${from} to ${now}. The longest wait so far is ${s.longest} seconds.`);
    const state = run.states.main;
    const tail = !breaker ? 'There is no breaker.' : state === 'open' ? `Its breaker is open. The next probe may go at ${run.openedAt + 30} s.` : `Its breaker is ${state}.`;
    this.now.textContent = `${now} s. The main model: ${MODES[modeAt(main, now)]}. ${tail}`;
    this.count.textContent = `Answered by main ${s.main}, by the backup ${s.backup}, by nobody ${s.nobody}. Waited over 10 seconds: ${s.over10}. Calls to main that failed: ${s.mainFailed}.${now >= LONGEST ? ' The run ends here. Press Reset for a new one.' : ''}`;
  }
}

/* ---------- flow: breaker-turns ---------- */

function breakerTurns(input) {
  const state = input ? JSON.parse(input) : fresh();
  const run = runOutage({ main: state.main, backup: state.backup, until: state.now, breaker: state.breaker });
  const mine = run.turns.filter((t) => t.name === 'main');
  if (!state.breaker) throw Object.assign(new Error('Switch the circuit breaker on above first.'), { notReady: true });
  if (!mine.length) throw Object.assign(new Error('Main’s breaker has not moved yet. Set the main model to "hangs" above, then press Run a minute.'), { notReady: true });

  const at = (t) => `${t} s`;
  /** Three states, the arrow just used, and where the next question goes. */
  const draw = ({ on, from, goes, line }) => (layer, api) => {
    const P = api.narrow
      ? { closed: [20, 14, 150, 60], open: [190, 14, 150, 60], 'half-open': [105, 130, 150, 60] }
      : { closed: [30, 20, 190, 64], open: [500, 20, 190, 64], 'half-open': [265, 130, 190, 64] };
    const links = api.narrow
      ? { 'closed>open': [172, 34, 188, 34], 'open>half-open': [265, 78, 222, 126], 'half-open>open': [240, 126, 283, 78], 'half-open>closed': [138, 126, 95, 78] }
      : { 'closed>open': [224, 52, 496, 52], 'open>half-open': [580, 88, 450, 128], 'half-open>open': [420, 126, 545, 88], 'half-open>closed': [300, 126, 150, 88] };
    for (const [name, xy] of Object.entries(links)) api.arrow(`a-${name}`, ...xy, { on: name === `${from}>${on}`, dim: name !== `${from}>${on}` });
    const sub = { closed: 'calls go to main', open: 'main gets nothing', 'half-open': 'one probe' };
    for (const [name, [x, y, w, height]] of Object.entries(P)) api.box(`b-${name}`, x, y, w, height, name, { sub: sub[name], on: name === on, dim: name !== on, k: name === on ? 'breaker' : null, cls: name === on ? (on === 'open' ? 'ob-bad' : on === 'closed' ? 'ob-ok' : '') : '' });
    api.text('goes', api.narrow ? 180 : 360, api.narrow ? 226 : 232, `the next question goes to: ${goes}`, { anchor: 'middle', on: true });
    if (line) api.text('line', api.narrow ? 180 : 360, api.narrow ? 250 : 256, line, { anchor: 'middle', muted: true });
  };
  const steps = [{ caption: 'The breaker starts closed. Every question goes to main.', why: 'The name comes from electricity: a closed circuit lets the current through.', render: draw({ on: 'closed', from: null, goes: 'main' }), data: { breaker: { state: 'closed' } } }];
  let asked = false;
  const some = mine.slice(0, 7);
  some.forEach((turn, i) => {
    const base = { data: { breaker: { at_s: turn.t, from: turn.from, to: turn.to } } };
    const next = mine[i + 1];
    if (turn.from === 'closed') {
      steps.push({ ...base, caption: `${at(turn.t)}: ${turn.failed} of the last ${turn.of} calls failed. The breaker opens.`, why: 'Half of the calls that ended in the last 30 seconds is enough, once at least 10 have ended.', render: draw({ on: 'open', from: 'closed', goes: 'the backup, at once', line: `first probe at ${at(turn.t + 30)}` }) });
    } else if (turn.to === 'half-open') {
      const step = { ...base, caption: `${at(turn.t)}: the pause of 30 seconds is over. One question goes to main as a probe.`, why: 'All others still go to the backup while the probe is out.', render: draw({ on: 'half-open', from: 'open', goes: 'the backup', line: next ? `the probe comes back at ${at(next.t)}` : 'the probe is still out' }) };
      if (!asked) { step.ask = { q: 'The pause is over. A question arrives every second. How many of them may go to main now?', kind: 'number', accept: 1, reveal: 'One. If main is still down, one user pays for finding out, not all of them.' }; asked = true; }
      steps.push(step);
    } else if (turn.to === 'open') {
      steps.push({ ...base, caption: `${at(turn.t)}: the probe failed. Open again, for another 30 seconds.`, why: 'The person behind the probe is sent on to the backup.', render: draw({ on: 'open', from: 'half-open', goes: 'the backup, at once', line: `next probe at ${at(turn.t + 30)}` }) });
    } else {
      const up = [...state.main].reverse().find(([t, mode]) => mode === 'up' && t <= turn.t);
      steps.push({ ...base, caption: `${at(turn.t)}: the probe was answered. The breaker closes and main has all the traffic again.`, why: up ? `Main was back at ${at(up[0])}. The breaker learned it ${turn.t - up[0]} seconds later.` : '', render: draw({ on: 'closed', from: 'half-open', goes: 'main' }) });
    }
  });
  if (mine.length > some.length) steps[steps.length - 1].why += ` ${mine.length - some.length} more changes follow in your run.`;
  return { height: 270, steps };
}

if (!customElements.get('outage-lab')) customElements.define('outage-lab', OutageLab);
window.LA.flows.register('breaker-turns', breakerTurns);
