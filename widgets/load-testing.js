// "Load testing" lesson: the <load-lab> and the flow "inside-the-endpoint".
// The endpoint, both load generators and measure() are a port of code/_lib/load_desk.py. If that file changes, change this
// copy too. Everything is a simulation: no model runs and nothing is sent anywhere.

const SLOTS = 8;
const LINE = 24;
const WARM_UP = 20;
const END = 320;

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

/** Puts a value into a sorted list. The lists here hold at most 64 entries. */
function insert(list, value, before = (a, b) => a < b) {
  let i = list.length;
  while (i && before(value, list[i - 1])) i -= 1;
  list.splice(i, 0, value);
}

class Endpoint {
  constructor(seed = 1, onePrompt = false) {
    this.draw = rng(seed);
    this.onePrompt = onePrompt;
    this.free = Array(SLOTS).fill(0);
    this.inside = [];
  }

  send(now) {
    let seconds = 0.5 + (50 + 50 * this.draw()) / 50;
    if (this.onePrompt) seconds = 0.4;
    while (this.inside.length && this.inside[0] <= now) this.inside.shift();
    if (this.inside.length >= SLOTS + LINE) return { start: now, done: now, status: 503 };
    const start = Math.max(now, this.free.shift());
    insert(this.free, start + seconds);
    insert(this.inside, start + seconds);
    return { start, done: start + seconds, status: 200 };
  }
}

function closedTest(users, onePrompt = false, seed = 1) {
  const [server, log] = [new Endpoint(seed, onePrompt), []];
  const turns = Array.from({ length: users }, (_, u) => [0, u]);
  const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
  while (turns.length) {
    const [now, user] = turns.shift();
    if (now >= END) continue;
    const row = { due: now, sent: now, ...server.send(now) };
    log.push(row);
    insert(turns, [row.status === 200 ? row.done : now + 1, user], before);
  }
  return log;
}

function openTest(rate, onePrompt = false, seed = 1) {
  const [server, draw, log] = [new Endpoint(seed, onePrompt), rng(1000 + seed), []];
  let now = 0;
  for (;;) {
    now += -Math.log(1 - draw()) / rate;
    if (now >= END) return log;
    log.push({ due: now, sent: now, ...server.send(now) });
  }
}

function percentile(values, p) {
  const ordered = [...values].sort((a, b) => a - b);
  return ordered.length ? ordered[Math.max(1, Math.ceil((p * ordered.length) / 100)) - 1] : null;
}

function measure(log) {
  const rows = log.filter((r) => WARM_UP <= r.done && r.done < END);
  const waits = rows.filter((r) => r.status === 200).map((r) => r.done - r.due);
  return {
    perSecond: waits.length / (END - WARM_UP),
    p95: percentile(waits, 95),
    mean: waits.length ? waits.reduce((a, b) => a + b, 0) / waits.length : null,
    errors: rows.length ? 1 - waits.length / rows.length : 0,
  };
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
const LEVELS = { closed: [1, 2, 4, 8, 16, 32, 64], open: [1, 2, 3, 3.5, 4, 5, 6] };
const KINDS = { closed: 'users who wait', open: 'arrivals that do not wait' };
const TRAFFIC = { real: 'real mix', easy: 'one tiny prompt' };
const START = { kind: 'closed', traffic: 'real', level: 1 };
const levelName = (kind, level) => (kind === 'closed' ? `${level} user${level === 1 ? '' : 's'}` : `${level} a second`);
const runLevel = ({ kind, traffic, level }) => (kind === 'closed' ? closedTest : openTest)(level, traffic === 'easy');
const one = (v) => v.toFixed(1);

const CSS = `
.part > load-lab { max-width: var(--wide); clear: right; }
load-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
load-lab p { margin: 0; }
load-lab section { padding: var(--box); }
load-lab section + section { border-top: 1px solid var(--line); }
load-lab .ll-controls { display: grid; gap: 1.1rem; }
load-lab .ll-label { display: block; margin: 0 0 .35rem; font-size: .9375rem; }
load-lab .ll-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
load-lab .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, var(--surface)); }
load-lab .ll-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
load-lab .ll-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .75rem 1.5rem; margin: 0 0 1.25rem; }
load-lab .ll-stats dt { color: var(--muted); font-size: .8125rem; line-height: 1.4; }
load-lab .ll-stats dd { margin: 0; font-size: 1.25rem; font-weight: 600; font-variant-numeric: tabular-nums; }
load-lab .ll-chart { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: .35rem; margin: .35rem 0 1.1rem; }
load-lab .ll-chart i { display: flex; flex-direction: column; justify-content: flex-end; height: 7rem; border-bottom: 1px solid var(--line); font: 400 .8125rem/1.5 var(--sans); text-align: center; font-variant-numeric: tabular-nums; }
load-lab .ll-chart b { display: block; background: var(--muted); border-radius: 3px 3px 0 0; }
load-lab .ll-chart i.now b { background: var(--accent); }
load-lab .ll-chart i.now { font-weight: 600; }
load-lab .ll-axis { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: .35rem; margin-top: -.9rem; color: var(--muted); font-size: .8125rem; text-align: center; }
load-lab .ll-say { margin-top: 1rem; line-height: 1.6; }
@container (max-width: 420px) { load-lab .ll-stats { gap: .75rem; } load-lab .ll-chart i { height: 5.5rem; } }
.ll-seat { fill: none; stroke: var(--line); }
.ll-seat.on { fill: var(--accent); stroke: var(--accent); }
.ll-seat.wait { fill: var(--muted); stroke: var(--muted); }`;
if (!document.getElementById('load-lab-css')) document.head.append(h('style', { id: 'load-lab-css' }, CSS));

class LoadLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { ...START };
    this.results = new Map();
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const press = (text, onclick, on) => {
      const b = h('button', { type: 'button', class: 'btn', onclick }, text);
      if (on) this.syncs.push(() => b.setAttribute('aria-pressed', String(on())));
      return b;
    };
    const group = (label, ...buttons) => h('div', {}, h('span', { class: 'll-label' }, label), h('div', { class: 'll-buttons', role: 'group', 'aria-label': label }, ...buttons));
    const choose = (field, options) => Object.entries(options).map(([value, text]) => press(text, () => {
      if (this.state[field] === value) return;
      this.state[field] = value;
      this.state.level = LEVELS[this.state.kind][0];
      this.changed();
    }, () => this.state[field] === value));
    this.levels = h('div', { class: 'll-buttons', role: 'group' });
    this.levelLabel = h('span', { class: 'll-label' });
    this.values = ['Answers a second', '95 in 100 within', 'Refused'].map((name) => ({ name, dd: h('dd') }));
    this.rate = h('div', { class: 'll-chart', role: 'img' });
    this.wait = h('div', { class: 'll-chart', role: 'img' });
    this.axis = h('div', { class: 'll-axis', 'aria-hidden': 'true' });
    this.say = h('p', { class: 'll-say', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'The test' },
        h('div', { class: 'll-controls' },
          group('The load', ...choose('kind', KINDS)),
          group('The traffic', ...choose('traffic', TRAFFIC)),
          h('div', {}, this.levelLabel, this.levels),
          h('div', { class: 'll-buttons' }, press('Run every level', () => { for (const l of LEVELS[this.state.kind]) this.result(l); this.changed(); }),
            h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = { ...START }; this.results.clear(); this.changed(); } }, 'Reset')))),
      h('section', { 'aria-label': 'Result' },
        h('p', { class: 'll-note', style: 'margin-bottom:.9rem' }, 'Simulated: 8 places, a line of 24, 300 seconds measured after a warm-up of 20.'),
        h('dl', { class: 'll-stats' }, ...this.values.map(({ name, dd }) => h('div', {}, h('dt', {}, name), dd))),
        h('p', { class: 'll-label' }, 'Answers a second'), this.rate,
        h('p', { class: 'll-label' }, 'Seconds until 95 in 100 answers are there (p95)'), this.wait, this.axis, this.say));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  key(level) { return `${this.state.kind}|${this.state.traffic}|${level}`; }

  /** Runs a level once and remembers its numbers. */
  result(level) {
    const key = this.key(level);
    if (!this.results.has(key)) this.results.set(key, measure(runLevel({ ...this.state, level })));
    return this.results.get(key);
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { kind, level } = this.state;
    const all = LEVELS[kind];
    const now = this.result(level);
    if (this.levels.dataset.kind !== kind) {
      this.levels.dataset.kind = kind;
      this.levelLabel.textContent = kind === 'closed' ? 'Run with this many users' : 'Run with this many arrivals a second';
      this.levels.setAttribute('aria-label', this.levelLabel.textContent);
      this.levels.replaceChildren(...all.map((l) => h('button', { type: 'button', class: 'btn', 'data-level': l, onclick: () => { this.state.level = l; this.changed(); } }, String(l))));
      this.axis.replaceChildren(...all.map((l) => h('span', {}, String(l))));
    }
    for (const b of this.levels.children) b.setAttribute('aria-pressed', String(Number(b.dataset.level) === level));
    this.syncs.forEach((f) => f());
    [one(now.perSecond), `${one(now.p95)} s`, `${Math.round(100 * now.errors)}%`].forEach((v, i) => { this.values[i].dd.textContent = v; });

    const known = all.map((l) => this.results.get(this.key(l)));
    const chart = (el, field, top, what) => {
      el.replaceChildren(...known.map((r, i) => h('i', { class: all[i] === level ? 'now' : null },
        r ? one(r[field]) : '', r ? h('b', { style: `height:${Math.max(2, (75 * r[field]) / top)}%` }) : null)));
      el.setAttribute('aria-label', `${what}: ${all.map((l, i) => (known[i] ? `${levelName(kind, l)}, ${one(known[i][field])}` : null)).filter(Boolean).join('; ')}.`);
    };
    const most = (field, least) => Math.max(least, ...known.filter(Boolean).map((r) => r[field]));
    chart(this.rate, 'perSecond', most('perSecond', 4), 'Answers a second');
    chart(this.wait, 'p95', most('p95', 4), 'p95 in seconds');
    this.say.textContent = now.errors > 0.01
      ? `${levelName(kind, level)}: the line is full, so new requests are refused.`
      : now.p95 > 4 ? `${levelName(kind, level)}: no errors worth an alert, and slow answers take ${one(now.p95)} seconds.`
        : now.p95 > 1.2 * (this.state.traffic === 'easy' ? 0.4 : 2.46) ? `${levelName(kind, level)}: some requests now wait in line.`
          : `${levelName(kind, level)}: almost nobody waits in line.`;
  }
}

/* ---------- flow: inside-the-endpoint ---------- */

/** What the endpoint looks like at one moment of a run. */
function at(log, t) {
  const ok = log.filter((r) => r.status === 200);
  return {
    working: ok.filter((r) => r.start <= t && t < r.done).length,
    waiting: ok.filter((r) => r.sent <= t && t < r.start).length,
    answered: ok.filter((r) => r.done <= t).length,
    refused: log.filter((r) => r.status !== 200 && r.sent <= t).length,
  };
}

function insideTheEndpoint(input) {
  const state = input ? JSON.parse(input) : { ...START, level: 16 };
  const log = runLevel(state);
  const result = measure(log);
  const name = levelName(state.kind, state.level);

  const draw = (t, s) => (layer, api) => {
    const size = api.narrow ? 28 : 34;
    const gap = api.narrow ? 8 : 10;
    const x0 = api.narrow ? 32 : 60;
    const seat = (id, i, y, cls) => api.h('rect', { 'data-id': id, class: `ll-seat ${cls}`, x: x0 + (i % 8) * (size + gap), y: y + Math.floor(i / 8) * (size + gap), width: size, height: size, rx: 5 });
    api.text('tw', x0, 34, `Working: ${s.working} of 8`, { k: 'moment' });
    for (let i = 0; i < SLOTS; i += 1) seat(`s${i}`, i, 46, i < s.working ? 'on' : '');
    const y = 46 + size + 44;
    api.text('tl', x0, y - 12, `In line: ${s.waiting} of 24`, { k: 'moment' });
    for (let i = 0; i < LINE; i += 1) seat(`l${i}`, i, y, i < s.waiting ? 'wait' : '');
    const below = y + 3 * (size + gap) + 24;
    const [fx, fy] = api.narrow ? [x0, below] : [470, 62];
    api.text('clock', fx, fy, `second ${t}`, { size: 20 });
    api.text('ans', fx, fy + 30, `${s.answered} answered so far`, { k: 'moment' });
    api.text('ref', fx, fy + 56, `${s.refused} refused so far`, { k: 'moment', muted: !s.refused });
  };
  const step = (t, caption, why, ask) => {
    const s = at(log, t);
    return { caption: caption(s), why, ask, render: draw(t, s), data: { moment: { second: t, ...s } } };
  };

  const later = at(log, 60);
  const end = at(log, 300);
  const steps = [
    step(1, (s) => `${name}. One second in, ${s.working} request${s.working === 1 ? ' is' : 's are'} being worked on.`, state.kind === 'closed' ? 'All users sent their first request at second 0.' : 'Requests arrive at random moments.'),
    step(10, (s) => `Second 10: ${s.working} working, ${s.waiting} in line.`, 'A free place takes the first request in line at once.'),
    step(60, (s) => `Second 60: ${s.waiting} in line, ${s.refused} refused so far.`,
      state.kind === 'closed' ? 'Users who wait cannot add more than one request each.' : 'Nothing tells the arrivals to slow down.',
      state.kind === 'closed'
        ? { q: `${name}, 8 places. How many requests stand in line at second 60?`, kind: 'number', accept: later.waiting, tolerance: 1,
          reveal: state.level > 32 ? `${later.waiting}. The line has 24 places. The other users were refused and try again after a second.` : `${later.waiting}. That is the users who have no place: ${state.level} − 8${state.level < 8 ? ', which is below zero, so nobody' : ''}.` }
        : { q: `${name} arrive. Is the line at least half full at second 60?`, choices: ['yes', 'no'], accept: later.waiting >= 12 ? 'yes' : 'no', reveal: `It holds ${later.waiting} of 24.` }),
    step(300, (s) => `Second 300: ${s.waiting} in line, ${s.refused} refused in all.`, end.waiting >= 20 ? 'The line is full or nearly full, and it stays that way.' : 'The line changes from moment to moment. One look is not a measurement.'),
    { caption: `The whole run: ${one(result.perSecond)} answers a second, p95 ${one(result.p95)} s, ${Math.round(100 * result.errors)}% refused.`,
      why: `Check: ${result.perSecond.toFixed(2)} a second × ${result.mean.toFixed(2)} s each = ${one(result.perSecond * result.mean)} in the endpoint on average.`,
      render: draw(300, end), data: { moment: { second: 300, ...end } } },
  ];
  return { height: 250, steps };
}

if (!customElements.get('load-lab')) customElements.define('load-lab', LoadLab);
window.LA.flows.register('inside-the-endpoint', insideTheEndpoint);
