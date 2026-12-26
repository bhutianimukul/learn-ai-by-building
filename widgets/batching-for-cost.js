// "Save 3: batching" lesson: the <batch-night> and the flow "batch-run".
// The port below is a copy of code/_lib/batch_desk.py. If that file changes, change this copy too.
// The batch service is SIMULATED, with waiting times that we invented. No model runs here.

/* ---------- the port ---------- */

const DAY = 1440;
const CALLS = 2000;
const EMPTY = new Set([404, 911, 1500]);
const LIVE_PER_MINUTE = 100;
const LIVE_COST = 0.022;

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

function minutesTaken(kind, u, v) {
  if (kind === 'quiet') return 3 - 4 * Math.log(1 - u);
  if (kind === 'busy') return v < 0.01 ? 1080 * u : 10 - 12 * Math.log(1 - u);
  return 2400 * u;
}

/** One night: submit at minute 0, look every 10 minutes, collect, and do the rest live. */
function night(kind, seed, hours, cancel) {
  const draw = rng(seed * 1009);
  const finish = [];
  const failed = [];
  for (let i = 0; i < CALLS; i += 1) {
    const [u, v, w] = [draw(), draw(), draw()];
    finish.push(minutesTaken(kind, u, v));
    failed.push(w < 0.005);
  }
  const needed = Math.round(hours * 60);
  const lastMoment = needed - Math.ceil(CALLS / LIVE_PER_MINUTE) - 10;
  let stop = DAY;
  const all = finish.reduce((a, b) => Math.max(a, b), 0);
  let now = 0;
  let cancelled = false;
  while (now < Math.min(stop, all)) {
    if (cancel && now >= lastMoment) { stop = now; cancelled = true; } else now += 10;
  }
  let done = 0;
  let again = 0;
  for (let i = 0; i < CALLS; i += 1) {
    if (EMPTY.has(i)) continue;
    if (finish[i] <= stop && !failed[i]) done += 1; else again += 1;
  }
  const finished = now + Math.ceil(again / LIVE_PER_MINUTE);
  const inTime = now > needed ? 0 : done + (finished <= needed ? again : 0);
  return { finish, needed, lastMoment, collected: now, cancelled, batch: done, live: again, fix: EMPTY.size, finished, inTime, cost: (done * LIVE_COST) / 2 + again * LIVE_COST };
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
const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs, text) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};
/** Minutes after 22:00 as a clock time. */
const clock = (m) => {
  const t = 22 * 60 + Math.round(m);
  return `${String(Math.floor((t % DAY) / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}${m >= DAY ? ' a day later' : ''}`;
};
const money = (x) => `$${x.toFixed(2)}`;
const count = (n) => n.toLocaleString('en-US');
const fresh = () => ({ kind: 'busy', hours: 10, cancel: false, pick: 0 });
const NIGHTS = 100;
const GOOD = CALLS - EMPTY.size;

/* ---------- <batch-night> ---------- */

const CSS = `
.part > batch-night { max-width: var(--wide); clear: right; }
batch-night { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
batch-night p { margin: 0; }
batch-night section { padding: var(--box); }
batch-night section + section { border-top: 1px solid var(--line); }
.part batch-night h4 { margin: 0 0 .6rem; }
batch-night .bn-controls { display: grid; grid-template-columns: 1fr 1fr; gap: 1.1rem 2.5rem; }
batch-night .bn-label { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: .9375rem; }
batch-night .bn-label output { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
batch-night input[type=range] { width: 100%; min-height: 2rem; }
batch-night .bn-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
batch-night .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
batch-night .bn-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
batch-night .bn-big { font-weight: 600; line-height: 1.6; }
batch-night svg { display: block; width: 100%; height: auto; margin: .75rem 0; }
batch-night svg text { fill: var(--muted); font: 400 13px var(--sans); }
batch-night .bad { color: var(--bad); }
batch-night .ok { color: var(--ok); }
@container (max-width: 560px) {
  batch-night .bn-controls { grid-template-columns: minmax(0, 1fr); }
  batch-night svg text { font-size: 19px; }
}
.fb.bn-bad { stroke: var(--bad); } .ft.bn-bad { fill: var(--bad); } .fb.bn-ok { stroke: var(--ok); } .ft.bn-ok { fill: var(--ok); }`;
if (!document.getElementById('batch-night-css')) document.head.append(h('style', { id: 'batch-night-css' }, CSS));

class BatchNight extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = fresh();
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `bn-${Math.random().toString(36).slice(2, 8)}`;
    this.syncs = [];
    const choice = (field, label, options) => h('div', {}, h('div', { class: 'bn-label' }, label),
      h('div', { class: 'bn-buttons', role: 'group', 'aria-label': label }, ...options.map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(this.state[field] === value)));
        return b;
      })));
    const out = h('output', { for: `${uid}-pick` });
    const pick = h('input', { id: `${uid}-pick`, type: 'range', min: 0, max: NIGHTS - 1, step: 1, oninput: () => { this.state.pick = Number(pick.value); this.changed(); } });
    this.syncs.push(() => { pick.value = this.state.pick; out.textContent = `${this.state.pick + 1} of ${NIGHTS}`; pick.setAttribute('aria-valuetext', out.textContent); });
    this.outcome = h('p', { class: 'bn-big', role: 'status' });
    this.detail = h('p', { class: 'bn-note' });
    this.chart = s('svg', { viewBox: '0 0 640 270', role: 'img' });
    this.many = h('p', { class: 'bn-big', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Settings' }, h('div', { class: 'bn-controls' },
        choice('kind', 'The vendor tonight', [['quiet', 'quiet'], ['busy', 'busy'], ['jammed', 'jammed']]),
        choice('hours', 'Summaries needed at', [[4, '02:00'], [10, '08:00'], [26, '00:00, a day later']]),
        choice('cancel', 'If the batch is not finished', [[false, 'keep waiting'], [true, 'cancel, and do the rest live']]),
        h('div', {}, h('label', { class: 'bn-label', for: `${uid}-pick` }, h('span', {}, 'Night'), out), pick))),
      h('section', { 'aria-label': 'One night' },
        h('h4', {}, 'One night'), this.outcome, this.detail, this.chart,
        h('p', { class: 'bn-note' }, 'The line is the work the vendor has finished. You cannot read any of it before the batch has ended.')),
      h('section', { 'aria-label': 'One hundred nights' },
        h('h4', {}, '100 nights like this one'), this.many,
        h('p', { class: 'bn-note' }, `Simulated: 2,000 calls, sent at 22:00. All of them live would cost ${money(CALLS * LIVE_COST)}.`)));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { kind, hours, cancel, pick } = this.state;
    this.syncs.forEach((f) => f());
    const run = night(kind, pick, hours, cancel);
    const good = run.inTime === GOOD;
    this.outcome.replaceChildren(h('span', { class: good ? 'ok' : 'bad' }, `${count(run.inTime)} of ${count(CALLS)} summaries at ${clock(run.needed)}`), `. Cost: ${money(run.cost)}.`);
    this.detail.textContent = `${run.cancelled ? 'Cancelled' : run.collected >= DAY ? 'Expired' : 'The batch ended'} at ${clock(run.collected)}. `
      + `${count(run.batch)} at half price, ${count(run.live)} live at full price, ${run.fix} calls have no text and cannot work.`;
    this.drawChart(run);
    let [late, spent] = [0, 0];
    for (let i = 0; i < NIGHTS; i += 1) {
      const r = night(kind, i, hours, cancel);
      late += r.inTime < GOOD;
      spent += r.cost;
    }
    this.many.textContent = `Late on ${late} of ${NIGHTS} nights. ${money(spent / NIGHTS)} a night on average.`;
  }

  drawChart(run) {
    const end = Math.max(run.needed, run.collected, 60) * 1.06;
    const x = (m) => 52 + (m / end) * 570;
    const y = (share) => 214 - share * 160;
    const sorted = [...run.finish].sort((a, b) => a - b);
    const line = [];
    let k = 0;
    for (let i = 0; i <= 120; i += 1) {
      const m = Math.min((run.collected * i) / 120, DAY);
      while (k < CALLS && sorted[k] <= m) k += 1;
      line.push(`${x(m).toFixed(1)},${y(k / CALLS).toFixed(1)}`);
    }
    const good = run.inTime === GOOD;
    const upright = (m, colour, dash) => s('line', { x1: x(m), x2: x(m), y1: 30, y2: 214, stroke: colour, 'stroke-width': 2, 'stroke-dasharray': dash });
    const tag = (m, yy, text) => s('text', { x: Math.min(626, Math.max(52, x(m) + (x(m) > 380 ? -7 : 7))), y: yy, 'text-anchor': x(m) > 380 ? 'end' : 'start' }, text);
    this.chart.replaceChildren(
      s('line', { x1: 52, x2: 626, y1: 214, y2: 214, stroke: 'var(--line)' }),
      s('text', { x: 44, y: y(1) + 5, 'text-anchor': 'end' }, 'all'), s('text', { x: 44, y: 218, 'text-anchor': 'end' }, '0'),
      s('polyline', { points: line.join(' '), fill: 'none', stroke: 'var(--text)', 'stroke-width': 2 }),
      upright(run.needed, 'var(--muted)', '6 4'), tag(run.needed, 22, `needed ${clock(run.needed)}`),
      upright(run.collected, good ? 'var(--ok)' : 'var(--bad)', 'none'), tag(run.collected, 200, `readable ${clock(run.collected)}`),
      s('text', { x: 52, y: 244 }, 'sent 22:00'),
    );
    this.chart.setAttribute('aria-label', `The vendor finishes requests from 22:00. The results can be read at ${clock(run.collected)} and are needed at ${clock(run.needed)}.`);
  }
}

/* ---------- flow: batch-run ---------- */

function batchRun(input) {
  const { kind, hours, cancel, pick } = input ? JSON.parse(input) : fresh();
  const run = night(kind, pick, hours, cancel);
  const look = Math.min(run.collected - 10, 60);
  const seen = run.finish.filter((m) => m <= look).length;

  const place = (api) => (api.narrow
    ? { mine: [8, 8, 160, 62], batch: [192, 8, 160, 62], sort: [8, 120, 160, 62], live: [192, 120, 160, 62], table: [80, 232, 200, 62] }
    : { mine: [8, 20, 170, 64], batch: [272, 20, 176, 64], sort: [272, 146, 176, 64], live: [536, 146, 176, 64], table: [8, 146, 170, 64] });
  const scene = ({ batch, batchCls, sort, live, table = '0 stored', tableCls, on }) => (layer, api) => {
    const p = place(api);
    const box = (id, label, sub, cls = '') => api.box(id, ...p[id], label, { sub, cls, on: on === id, dim: sub == null });
    box('mine', 'your list', `${count(CALLS)} calls`);
    box('batch', 'batch', batch, batchCls);
    box('sort', 'match by id', sort);
    box('live', 'live requests', live);
    box('table', 'summaries', table, tableCls);
    const link = (id, a, b, active) => {
      const [ax, ay, aw, ah] = p[a];
      const [bx, by, bw, bh] = p[b];
      const o = { dim: !active, on: active && on === b };
      if (Math.abs(ay - by) < 5) {
        if (ax < bx) api.arrow(id, ax + aw + 3, ay + ah / 2, bx - 4, by + bh / 2, o);
        else api.arrow(id, ax - 3, ay + ah / 2, bx + bw + 4, by + bh / 2, o);
      } else api.arrow(id, ax + aw / 2, ay + ah + 3, Math.max(bx + 24, Math.min(bx + bw - 24, ax + aw / 2)), by - 4, o);
    };
    link('a1', 'mine', 'batch', batch != null);
    link('a2', 'batch', 'sort', sort != null);
    link('a3', 'sort', 'live', live != null);
    link('a4', 'sort', 'table', sort != null && on !== 'sort');
    if (api.narrow) link('a5', 'live', 'table', live != null && on === 'table');
    else if (live != null && on === 'table') api.arrow('a5', p.live[0] + 88, p.live[1] + 67, p.table[0] + 86, p.table[1] + 68, { bend: 46, on: true });
  };

  const steps = [{
    caption: `22:00. One batch with ${count(CALLS)} requests, each with its own id.`,
    why: `The summaries are needed at ${clock(run.needed)}.`,
    render: scene({ batch: 'in progress', on: 'batch' }), data: { sent: { first: { custom_id: 'call-0000' }, requests: CALLS } },
  }];
  if (look > 0) {
    steps.push({
      caption: `${clock(look)}. The vendor has finished ${count(seen)}. You can read none.`,
      why: 'Results appear when the whole batch has ended. The vendor tells you how many are still being processed.',
      render: scene({ batch: 'in progress', on: 'batch' }), data: { batch: { processing_status: 'in_progress', results_url: null } },
      ask: { q: `At ${clock(look)} the vendor has finished ${count(seen)} of ${count(CALLS)}. How many results can you read?`, kind: 'number', accept: 0, reveal: 'None. The batch has not ended.' },
    });
  }
  const ended = run.cancelled ? 'cancelled' : run.collected >= DAY ? 'expired' : 'ended';
  const lateNow = run.collected > run.needed;
  steps.push({
    caption: run.cancelled ? `${clock(run.collected)}. Not finished. You cancel it, while there is time to do the rest live.` : ended === 'expired' ? `${clock(run.collected)}. 24 hours are over. The batch has expired.` : `${clock(run.collected)}. The batch has ended.`,
    why: lateNow ? `That is after ${clock(run.needed)}. Whoever needed the summaries had none.` : 'Now the results can be read, in the order in which they were finished.',
    render: scene({ batch: ended, batchCls: lateNow || ended !== 'ended' ? 'bn-bad' : 'bn-ok', on: 'batch' }), data: { batch: { processing_status: 'ended', how: ended } },
  });
  steps.push({
    caption: `Matched by id: ${count(run.batch)} are good, ${count(run.live)} are not done, ${run.fix} cannot work.`,
    why: 'Three calls have no text. Sending them again gives the same error.',
    render: scene({ batch: ended, sort: `${count(run.batch)} good`, on: 'sort' }), data: { sort: { good: run.batch, again: run.live, fix: run.fix } },
  });
  steps.push({
    caption: `${count(run.live)} go out live, at full price.`,
    why: `At ${LIVE_PER_MINUTE} a minute this takes ${Math.ceil(run.live / LIVE_PER_MINUTE)} ${Math.ceil(run.live / LIVE_PER_MINUTE) === 1 ? 'minute' : 'minutes'}.`,
    render: scene({ batch: ended, sort: `${count(run.batch)} good`, live: count(run.live), table: `${count(run.batch)} stored`, on: 'live' }),
    data: { live: { requests: run.live, cost: money(run.live * LIVE_COST) } },
  });
  const good = run.inTime === GOOD;
  steps.push({
    caption: `${clock(run.finished)}. ${count(run.batch + run.live)} summaries for ${money(run.cost)}. ${good ? 'In time.' : 'Too late.'}`,
    why: `Live from the start: ${money(CALLS * LIVE_COST)}.`,
    render: scene({ batch: ended, sort: `${count(run.batch)} good`, live: count(run.live), table: `${count(run.batch + run.live)} stored`, tableCls: good ? 'bn-ok' : 'bn-bad', on: 'table' }),
    data: { table: { stored: run.batch + run.live, cost: money(run.cost), in_time: good } },
  });
  return { height: 250, steps };
}

if (!customElements.get('batch-night')) customElements.define('batch-night', BatchNight);
window.LA.flows.register('batch-run', batchRun);
