// "Queues, serverless against always-on" lesson: the <idle-lab> and the flow "one-cold-request".
// The simulated day is copied from code/_lib/idle_desk.py. If that file changes, change this copy too.
// No model and no GPU: everything is computed from what the reader chose.

/* ---------- the simulated day (copied) ---------- */

const ALWAYS = 4.39, SERVERLESS = 5.89, WORK = 10, SEATS = 16, DAY = 24 * 3600;
const PER_HOUR = [0, 0, 0, 0, 0, 0, 1, 3, 12, 20, 22, 18, 10, 16, 22, 20, 16, 10, 4, 2, 2, 1, 1, 0];

function makeDay(times = 1) {
  const day = [];
  let k = 0;
  PER_HOUR.forEach((n, hour) => {
    for (let i = 0; i < n * times; i += 1) {
      k += 1;
      day.push(hour * 3600 + Math.floor(((k * 0.6180339887) % 1) * 3600));
    }
  });
  return day.sort((a, b) => a - b);
}

const dollars = (seconds, rate) => (seconds / 3600) * rate;

function oneDay(arrivals, keep, cold, work = WORK) {
  let starts = 0, billed = 0, woke = 0, ready = 0, sleeps = -1;
  const waits = [], awake = [];
  for (const t of arrivals) {
    if (t > sleeps) {
      billed += Math.max(0, sleeps - woke);
      if (starts) awake.push([woke, sleeps]);
      starts += 1;
      woke = t;
      ready = t + cold;
      sleeps = ready;
    }
    const begin = Math.max(t, ready);
    waits.push(begin - t);
    sleeps = Math.max(sleeps, begin + work + keep);
  }
  billed += Math.max(0, sleeps - woke);
  if (starts) awake.push([woke, sleeps]);
  return { starts, billed, waits, awake };
}

function inBatches(arrivals, every, cold, work = WORK, seats = SEATS) {
  let billed = 0, runs = 0;
  const delays = [];
  for (let start = every; start < DAY + every; start += every) {
    const jobs = arrivals.filter((t) => start - every <= t && t < start);
    if (!jobs.length) continue;
    runs += 1;
    billed += cold + Math.ceil(jobs.length / seats) * work;
    jobs.forEach((t, i) => delays.push(start + cold + (Math.floor(i / seats) + 1) * work - t));
  }
  return { runs, billed, delays };
}

/* ---------- small helpers ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const svg = (tag, attrs = {}) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};
const span = (s) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`);
const money = (x) => `$${x.toFixed(2)}`;

const KEEPS = [5, 60, 300, 600, 1800, 3600];
const COLDS = [10, 90, 350];
const TRAFFIC = { day: '180 requests', busy: '1,800 requests', check: '180 and a check every minute' };
const DEFAULT = { keep: 5, cold: 90, traffic: 'day' };
const ARRIVALS = {
  day: makeDay(1),
  busy: makeDay(10),
  check: [...makeDay(1), ...Array.from({ length: DAY / 60 }, (_, i) => i * 60)].sort((a, b) => a - b),
};

/* ---------- <idle-lab> ---------- */

const CSS = `
.part > idle-lab { max-width: var(--wide); clear: right; }
idle-lab { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
idle-lab section { padding: var(--box); }
idle-lab section + section { border-top: 1px solid var(--line); }
idle-lab p { margin: 0; }
idle-lab .il-group + .il-group { margin-top: 1rem; }
idle-lab .il-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
idle-lab .il-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
idle-lab .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 0 0 1px var(--text); }
idle-lab .il-facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr)); gap: .8rem 1.25rem; margin: 0 0 1.25rem; }
idle-lab .il-facts div { min-width: 0; }
idle-lab .il-facts dt { color: var(--muted); font-size: .875rem; line-height: 1.4; }
idle-lab .il-facts dd { margin: 0; font: 600 1.125rem/1.5 var(--mono); }
idle-lab .il-plot { display: block; width: 100%; height: 64px; border-bottom: 1px solid var(--line); background: var(--bg); }
idle-lab .il-awake { fill: var(--accent); opacity: .7; }
idle-lab .il-tick { stroke: var(--text); stroke-width: 1; opacity: .7; vector-effect: non-scaling-stroke; }
idle-lab .il-axis { display: flex; justify-content: space-between; color: var(--muted); font-size: .8125rem; line-height: 1.6; margin-bottom: 1.25rem; }
idle-lab .il-bars { display: grid; grid-template-columns: max-content minmax(3rem, 1fr) max-content; gap: .45rem .8rem; align-items: center; font-size: .9375rem; line-height: 1.4; }
idle-lab .il-bar { height: .8rem; min-width: 2px; border-radius: 2px; background: var(--muted); }
idle-lab .il-bar.on { background: var(--accent); }
idle-lab .il-num { font-family: var(--mono); text-align: right; }
idle-lab .il-say { margin-top: 1rem; line-height: 1.6; }
@media (max-width: 480px) { idle-lab .il-bars { grid-template-columns: minmax(0, 1fr) max-content; grid-auto-flow: row dense; } idle-lab .il-track { grid-column: 1 / -1; } }`;

class IdleLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('idle-lab-css')) document.head.append(h('style', { id: 'idle-lab-css' }, CSS));
    this.state = { ...DEFAULT };
    this.picks = [];
    const group = (label, field, options) => h('div', { class: 'il-group' },
      h('span', { class: 'il-label' }, label),
      h('div', { class: 'il-buttons', role: 'group', 'aria-label': label }, ...options.map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, text);
        this.picks.push(() => b.setAttribute('aria-pressed', String(this.state[field] === value)));
        return b;
      })));
    this.facts = h('dl', { class: 'il-facts' });
    this.plot = svg('svg', { class: 'il-plot', viewBox: `0 0 ${DAY} 100`, preserveAspectRatio: 'none', role: 'img' });
    this.bars = h('div', { class: 'il-bars' });
    this.say = h('p', { class: 'il-say', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Your settings' },
        group('After the last answer, stay awake for', 'keep', KEEPS.map((s) => [s, span(s)])),
        group('A cold start takes', 'cold', COLDS.map((s) => [s, span(s)])),
        group('The day', 'traffic', Object.entries(TRAFFIC)),
        h('div', { class: 'il-group' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = { ...DEFAULT }; this.changed(); } }, 'Reset'))),
      h('section', { 'aria-label': 'The simulated day' },
        this.facts,
        h('p', { class: 'il-label' }, 'Filled = awake and billed. Lines = requests'),
        this.plot,
        h('div', { class: 'il-axis', 'aria-hidden': 'true' }, ...['0:00', '6:00', '12:00', '18:00', '24:00'].map((t) => h('span', {}, t))),
        h('p', { class: 'il-label' }, 'The same day, three ways'),
        this.bars, this.say));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.picks.forEach((sync) => sync());
    const { keep, cold, traffic } = this.state;
    const arrivals = ARRIVALS[traffic];
    const day = oneDay(arrivals, keep, cold);
    const hourly = inBatches(arrivals, 3600, cold);
    const late = day.waits.filter((w) => w > 0).length;
    const mine = dollars(day.billed, SERVERLESS), always = dollars(DAY, ALWAYS), queue = dollars(hourly.billed, SERVERLESS);
    const fact = (name, value) => h('div', {}, h('dt', {}, name), h('dd', {}, value));
    this.facts.replaceChildren(
      fact('Cold starts', day.starts.toLocaleString('en-US')),
      fact('Awake and billed', `${(day.billed / 3600).toFixed(1)} h`),
      fact('Requests that wait', `${Math.round((100 * late) / arrivals.length)}%`),
      fact('Longest wait', span(Math.max(...day.waits))));
    this.plot.setAttribute('aria-label', `The GPU is awake for ${(day.billed / 3600).toFixed(1)} of 24 hours, in ${day.awake.length} stretches.`);
    const seen = traffic === 'day' ? arrivals : arrivals.filter((_, i) => i % 8 === 0); // thinner lines when there are too many
    this.plot.replaceChildren(
      ...day.awake.map(([a, b]) => svg('rect', { class: 'il-awake', x: a, y: 30, width: Math.max(b - a, 60), height: 70 })),
      ...seen.map((t) => svg('line', { class: 'il-tick', x1: t, x2: t, y1: 4, y2: 26 })));
    const top = Math.max(mine, always, queue);
    const bar = (name, cost, on) => [
      h('span', {}, name),
      h('div', { class: 'il-track' }, h('div', { class: `il-bar${on ? ' on' : ''}`, style: `width:${(100 * cost) / top}%` })),
      h('span', { class: 'il-num' }, money(cost))];
    this.bars.replaceChildren(
      ...bar('Always on, nobody waits', always), ...bar('Serverless, your settings', mine, true),
      ...bar(`Queue, once an hour`, queue));
    const words = mine > always
      ? `Serverless costs ${money(mine - always)} more than a GPU that never sleeps.`
      : `The answers need ${span(Math.round((arrivals.length * WORK) / 60) * 60)} of work when done one by one. You pay for ${(day.billed / 3600).toFixed(1)} hours.`;
    const said = `${words} In the queue the longest delay is ${span(Math.max(...hourly.delays))}.`;
    if (this.say.textContent !== said) this.say.textContent = said;
  }
}

/* ---------- flow: one-cold-request ---------- */

const GAP = 120; // the second request comes this long after the first answer

function oneColdRequest(input) {
  const { keep, cold } = input ? JSON.parse(input) : DEFAULT;
  const warm = keep >= GAP;
  const t1 = cold + WORK;                       // the first answer is done
  const first = t1 + (warm ? GAP : keep);       // billed when the second request comes
  const second = first + (warm ? 0 : cold) + WORK;
  const STATES = ['asleep', 'loading', 'answering', 'awake, no work'];
  const draw = (on, billed, work, note) => (layer, api) => {
    const { narrow } = api;
    const w = narrow ? 160 : 160, gap = 12;
    STATES.forEach((name, i) => {
      const x = narrow ? 14 + (i % 2) * (w + gap) : 14 + i * (w + gap + 4);
      const y = narrow ? 14 + Math.floor(i / 2) * 68 : 14;
      api.box(`s-${i}`, x, y, w, 54, name, { sub: i === 0 ? 'free' : 'billed', on: i === on, dim: i !== on, k: null });
    });
    const y = narrow ? 176 : 100;
    const full = narrow ? 332 : 692;
    const scale = full / Math.max(second, 1);
    api.h('rect', { 'data-id': 'paid', x: 14, y, width: Math.max(billed * scale, 1), height: 22, rx: 3, style: 'fill:var(--muted);opacity:.5' });
    api.h('rect', { 'data-id': 'useful', x: 14, y: y + 30, width: Math.max(work * scale, 1), height: 22, rx: 3, style: 'fill:var(--ok);opacity:.8' });
    api.text('paid-t', 14, y + 78, `paid: ${billed} s`, { k: 'bill' });
    api.text('work-t', narrow ? 14 : 200, narrow ? y + 102 : y + 78, `answering: ${work} s`, { muted: true, k: 'bill' });
    if (note) api.text('note', narrow ? 14 : 700, narrow ? y + 126 : y + 78, note, { anchor: narrow ? 'start' : 'end', on: true, k: null });
  };
  const step = (caption, why, on, billed, work, note, ask) => ({ caption, why, render: draw(on, billed, work, note), data: { bill: { paid_seconds: billed, answering_seconds: work } }, ask });
  return {
    height: 200,
    steps: [
      step('No request, no GPU, no bill.', 'This is what serverless sells.', 0, 0, 0, ''),
      step(`A request comes. A worker starts and loads the model for ${span(cold)}.`, 'The person waits. The meter runs.', 1, cold, 0, 'first request'),
      step(`It answers for ${WORK} s.`, `The person waited ${span(cold)} before the first word.`, 2, t1, WORK, 'first request'),
      step(`Then it waits for more work, up to ${span(keep)}.`, warm ? `The next request comes after ${span(GAP)}. It is still awake.` : `Nothing comes in time. It falls asleep.`, warm ? 3 : 0, first, WORK, ''),
      step(warm ? 'The second request starts at once.' : `The second request comes ${span(GAP)} after the first answer: a cold start again.`,
        warm ? 'You paid for the wait, not for a start.' : 'This person waits as long as the first.', 2, second, 2 * WORK, 'second request',
        { q: 'How many seconds does the second person wait for the GPU?', kind: 'number', accept: warm ? 0 : cold, reveal: warm ? '0. The worker was still awake.' : `${cold}. The worker slept after ${span(keep)}, and the request came after ${span(GAP)}.` }),
      step(`Two answers: ${2 * WORK} s of work, ${second} s on the bill.`, `That is ${Math.round((100 * 2 * WORK) / second)}% of what you paid for. The last wait before sleep is still to come.`, 3, second, 2 * WORK, ''),
    ],
  };
}

if (!customElements.get('idle-lab')) customElements.define('idle-lab', IdleLab);
window.LA.flows.register('one-cold-request', oneColdRequest);
