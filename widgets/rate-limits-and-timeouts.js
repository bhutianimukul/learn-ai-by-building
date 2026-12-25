// "Rate limits and timeouts" lesson: the <limit-lab> and the flow "two-buckets".
// The logic below is a port of run_pool in code/_lib/rate_pool.py. If that file changes, change this copy too.
// It is a SIMULATION with a virtual clock: no request is sent and no vendor was tested.

/* ---------- logic, as in rate_pool.py ---------- */

const PER_SECOND = { requests: 1, tokens: 1000 };
const BUCKET_SECONDS = 10;
const [SMALL, BIG, REPLY_S, ATTEMPTS] = [500, 4000, 2, 3];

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

class Bucket {
  constructor(rate, size) { Object.assign(this, { rate, size, level: size, at: 0 }); }
  refill(now) { this.level = Math.min(this.size, this.level + this.rate * (now - this.at)); this.at = now; }
  wait(amount) { return Math.max(0, (amount - this.level) / this.rate); }
  take(amount) { this.level -= amount; }
}
const pair = (share) => ({
  requests: new Bucket(PER_SECOND.requests / share, (PER_SECOND.requests * BUCKET_SECONDS) / share),
  tokens: new Bucket(PER_SECOND.tokens / share, (PER_SECOND.tokens * BUCKET_SECONDS) / share),
});

class Limiter {
  constructor(share = 1) { Object.assign(this, pair(share), { last: 0 }); }
  fits(tokens) { return this.requests.size >= 1 - 1e-9 && this.tokens.size >= tokens - 1e-9; }
  sendAt(tokens, now) {
    let t = Math.max(now, this.last);
    this.requests.refill(t);
    this.tokens.refill(t);
    t += Math.max(this.requests.wait(1), this.tokens.wait(tokens));
    this.requests.refill(t);
    this.tokens.refill(t);
    this.requests.take(1);
    this.tokens.take(tokens);
    this.last = t;
    return t;
  }
}

class Provider {
  constructor() { Object.assign(this, pair(1)); }
  send(tokens, now) {
    this.requests.refill(now);
    this.tokens.refill(now);
    const before = [this.requests.level, this.tokens.level];
    const waits = [this.requests.wait(1), this.tokens.wait(tokens)];
    const longest = Math.max(...waits);
    if (longest > 1e-6) return { status: 429, retryAfter: Math.max(1, Math.ceil(longest - 1e-6)), meter: waits[1] >= waits[0] ? 'tokens' : 'requests', before };
    this.requests.take(1);
    this.tokens.take(tokens);
    return { status: 200, retryAfter: null, meter: null, before };
  }
}

const makeJobs = (n, bigEvery) => Array.from({ length: n }, (_, i) => (bigEvery && i % bigEvery === bigEvery - 1 ? BIG : SMALL));

function runPool({ workers = 10, mode = 'none', bigEvery = 5, n = 60, seed = 1 } = {}) {
  const [provider, draw, jobs] = [new Provider(), rng(seed), makeJobs(n, bigEvery)];
  const one = new Limiter();
  const limiters = Array.from({ length: workers }, () => (mode === 'shared' ? one : new Limiter(mode === 'split' ? workers : 1)));
  const [log, done, gaveUp, never] = [[], [], [], []];
  let [nextJob, seq] = [0, workers];
  const events = Array.from({ length: workers }, (_, w) => ({ t: 0, seq: w, w, what: 'ask', job: null, attempt: 0 }));
  while (events.length) {
    let k = 0;
    for (let i = 1; i < events.length; i++) if (events[i].t < events[k].t || (events[i].t === events[k].t && events[i].seq < events[k].seq)) k = i;
    const [{ t: now, w, what, job: held, attempt: tries }] = events.splice(k, 1);
    let [job, attempt] = [held, tries];
    const add = (t, what2, job2, attempt2) => events.push({ t, seq, w, what: what2, job: job2, attempt: attempt2 });
    if (what === 'ask') {
      if (job === null) {
        if (nextJob === n) continue;
        [job, attempt] = [nextJob, 1];
        nextJob += 1;
      }
      if (mode !== 'none' && !limiters[w].fits(jobs[job])) {
        never.push(job);
        add(now, 'ask', null, 0);
      } else add(mode === 'none' ? now : limiters[w].sendAt(jobs[job], now), 'send', job, attempt);
    } else {
      const reply = provider.send(jobs[job], now);
      log.push({ t: now, worker: w, job, tokens: jobs[job], attempt, ...reply });
      if (reply.status === 200) {
        done.push(now + REPLY_S);
        add(now + REPLY_S, 'ask', null, 0);
      } else if (attempt === ATTEMPTS) {
        gaveUp.push(job);
        add(now, 'ask', null, 0);
      } else add(now + reply.retryAfter + draw(), 'ask', job, attempt + 1);
    }
    seq += 1;
  }
  return { jobs: n, done: done.length, gaveUp: gaveUp.length, never: never.length, sent: log.length,
    refused: log.filter((r) => r.status === 429).length, seconds: done.reduce((a, b) => Math.max(a, b), 0), log };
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
const START = { workers: 10, mode: 'none', bigEvery: 5, seed: 1 };
const MODES = { none: 'no limiter', each: 'one each, full limit', split: 'one each, a share', shared: 'one for all' };
const MIXES = { 0: 'none', 5: '1 in 5', 2: '1 in 2', 1: 'all' };
const num = (v) => Math.round(v).toLocaleString('en-US');
const at = (t) => `${Number(t.toFixed(1))} s`;

const CSS = `
.part > limit-lab { max-width: var(--wide); clear: right; }
limit-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
limit-lab p { margin: 0; }
limit-lab section { padding: var(--box); }
limit-lab section + section { border-top: 1px solid var(--line); }
limit-lab .rl-controls { display: grid; gap: 1.1rem; }
limit-lab .rl-label { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: .9375rem; }
limit-lab .rl-label output { font-weight: 600; font-variant-numeric: tabular-nums; }
limit-lab input[type=range] { width: 100%; min-height: 2rem; }
limit-lab .rl-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
limit-lab .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
limit-lab .rl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
limit-lab .rl-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .75rem 1.5rem; margin: 0 0 1.1rem; }
limit-lab .rl-stats dt { color: var(--muted); font-size: .8125rem; line-height: 1.4; }
limit-lab .rl-stats dd { margin: 0; font-size: 1.25rem; font-weight: 600; font-variant-numeric: tabular-nums; }
limit-lab .rl-bars { display: flex; height: 9rem; }
limit-lab .rl-bars > i { flex: 1; min-width: 0; margin-right: 1px; display: grid; grid-template-rows: 1fr 1fr; }
limit-lab .rl-bars b { display: block; }
limit-lab .rl-bars b:first-child { align-self: end; background: var(--ok); }
limit-lab .rl-bars b:last-child { align-self: start; background: var(--bad); }
limit-lab .rl-wrap { position: relative; }
limit-lab .rl-wrap::after { content: ''; position: absolute; left: 0; right: 0; top: 50%; border-top: 1px solid var(--control); }
limit-lab .rl-axis { display: flex; justify-content: space-between; margin: .25rem 0 0; color: var(--muted); font-size: .8125rem; }
limit-lab .rl-key { display: flex; flex-wrap: wrap; gap: .25rem 1.5rem; margin: 0 0 .5rem; font-size: .875rem; }
limit-lab .ok { color: var(--ok); } limit-lab .bad { color: var(--bad); }
limit-lab .rl-say { margin-top: 1rem; line-height: 1.6; }
@container (max-width: 560px) { limit-lab .rl-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.rl-tank { fill: none; stroke: var(--control, #6b6962); } .rl-fill { fill: var(--muted); } .rl-fill.on { fill: var(--accent); } .rl-fill.no { fill: var(--bad); }
.rl-need { stroke: var(--text); stroke-width: 2; stroke-dasharray: 4 3; }
.ft.rl-no { fill: var(--bad); } .ft.rl-ok { fill: var(--ok); }`;
if (!document.getElementById('limit-lab-css')) document.head.append(h('style', { id: 'limit-lab-css' }, CSS));

class LimitLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { ...START };
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const id = `rl-${Math.random().toString(36).slice(2, 8)}`;
    const out = h('output', { for: id });
    const range = h('input', { id, type: 'range', min: 1, max: 20, step: 1, oninput: () => { this.state.workers = Number(range.value); this.changed(); } });
    this.syncs.push(() => { range.value = this.state.workers; out.textContent = this.state.workers; });
    const group = (field, label, options, cast) => h('div', {},
      h('span', { class: 'rl-label' }, label),
      h('div', { class: 'rl-buttons', role: 'group', 'aria-label': label }, ...Object.entries(options).map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = cast(value); this.changed(); } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(this.state[field] === cast(value))));
        return b;
      })));
    this.values = ['Answered', 'Given up after 3 tries', '429s received', 'Last answer at'].map((name) => ({ name, dd: h('dd') }));
    this.bars = h('div', { class: 'rl-bars', role: 'img' });
    this.axis = h('div', { class: 'rl-axis', 'aria-hidden': 'true' });
    this.say = h('p', { class: 'rl-say', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Settings' },
        h('div', { class: 'rl-controls' },
          group('mode', 'The limiter', MODES, String),
          h('div', {}, h('label', { class: 'rl-label', for: id }, h('span', {}, 'Workers'), out), range),
          group('bigEvery', 'Big jobs (4,000 tokens; the others have 500)', MIXES, Number),
          h('div', { class: 'rl-buttons' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = { ...START }; this.changed(); } }, 'Reset')))),
      h('section', { 'aria-label': 'Result' },
        h('p', { class: 'rl-note', style: 'margin-bottom:.9rem' }, '60 jobs, simulated. The provider allows 60 requests and 60,000 tokens a minute.'),
        h('dl', { class: 'rl-stats' }, ...this.values.map(({ name, dd }) => h('div', {}, h('dt', {}, name), dd))),
        h('p', { class: 'rl-key' }, h('span', { class: 'ok' }, '▲ accepted'), h('span', { class: 'bad' }, '▼ refused with a 429')),
        h('div', { class: 'rl-wrap' }, this.bars), this.axis, this.say));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((f) => f());
    const r = runPool(this.state);
    [`${r.done} of ${r.jobs}`, r.gaveUp, r.refused, r.done ? at(r.seconds) : '–'].forEach((v, i) => { this.values[i].dd.textContent = v; });
    const end = Math.max(10, r.seconds, ...r.log.map((e) => e.t));
    const width = Math.max(1, Math.ceil(end / 60));
    const bins = Array.from({ length: Math.ceil((end + 0.001) / width) }, () => [0, 0]);
    for (const e of r.log) bins[Math.floor(e.t / width)][e.status === 200 ? 0 : 1] += 1;
    const most = Math.max(1, ...bins.flat());
    const tall = (c) => `height:${c ? Math.max(3, (c / most) * 100) : 0}%`;
    this.bars.replaceChildren(...bins.map(([ok, no]) => h('i', {}, h('b', { style: tall(ok) }), h('b', { style: tall(no) }))));
    this.bars.setAttribute('aria-label', `Requests over ${bins.length * width} seconds: ${r.sent - r.refused} accepted, ${r.refused} refused. The fullest bar holds ${most}.`);
    this.axis.replaceChildren(h('span', {}, '0 s'), h('span', {}, width > 1 ? `each bar is ${width} s` : 'each bar is 1 s'), h('span', {}, `${bins.length * width} s`));
    this.say.textContent = r.never
      ? `${r.never} jobs can never be sent: each needs more than one worker's bucket can hold.`
      : r.gaveUp ? `${r.gaveUp} jobs were lost, although every one of them fits the limit by itself.`
        : r.refused ? 'Every job was answered, after some refusals.' : 'Every job was answered and nothing was refused.';
  }
}

/* ---------- flow: two-buckets ---------- */

function twoBuckets(input) {
  const state = input ? JSON.parse(input) : { ...START };
  const run = runPool(state);
  const { log } = run;
  if (!log.length) throw new Error("nothing was sent. Every job is bigger than one worker's bucket. Choose fewer workers or another limiter.");
  const sizes = [PER_SECOND.requests * BUCKET_SECONDS, PER_SECOND.tokens * BUCKET_SECONDS];
  const name = (i) => `Request ${i + 1}`;
  const after = (e) => (e.status === 200 ? [e.before[0] - 1, e.before[1] - e.tokens] : e.before);

  /** Both of the provider's buckets as bars. `need` draws what the request asks for. */
  const draw = ({ levels, box, e }) => (layer, api) => {
    const [x, w] = api.narrow ? [16, 328] : [230, 474];
    const tops = api.narrow ? [130, 222] : [54, 156];
    if (box) api.box('req', api.narrow ? 16 : 14, api.narrow ? 14 : 78, api.narrow ? 328 : 180, 66, box, { sub: e ? `${num(e.tokens)} tokens, at ${at(e.t)}` : '', on: !e || e.status === 200, k: e ? 'request' : null });
    ['requests', 'tokens'].forEach((meter, i) => {
      const y = tops[i];
      const short = e?.status === 429 && (i ? e.before[1] < e.tokens - 1e-6 : e.before[0] < 1 - 1e-6);
      api.text(`n-${meter}`, x, y - 10, meter, { muted: true });
      api.text(`v-${meter}`, x + w, y - 10, `${i ? num(levels[i]) : Number(levels[i].toFixed(1))} of ${num(sizes[i])}`, { anchor: 'end', k: 'levels', cls: short ? 'rl-no' : '' });
      api.h('rect', { 'data-id': `fill-${meter}`, class: `rl-fill${short ? ' no' : ' on'}`, x, y, width: Math.max(0, (levels[i] / sizes[i]) * w), height: 34, rx: 3 });
      api.h('rect', { 'data-id': `tank-${meter}`, class: 'rl-tank', x, y, width: w, height: 34, rx: 3 });
      if (e?.status === 429) {
        const nx = x + ((i ? e.tokens : 1) / sizes[i]) * w;
        api.h('line', { 'data-id': `need-${meter}`, class: 'rl-need', x1: nx, y1: y - 4, x2: nx, y2: y + 38 });
        api.text(`needt-${meter}`, nx + 6, y + 52, 'needed', { size: 13, muted: true });
      }
    });
  };
  const step = (i, caption, why, ask) => {
    const e = log[i];
    return { caption, why, ask, render: draw({ levels: after(e), box: name(i), e }),
      data: { request: { tokens: e.tokens, sent_at_s: Number(e.t.toFixed(2)), attempt: e.attempt, status: e.status, retry_after: e.retryAfter }, levels: { requests: after(e)[0], tokens: after(e)[1] } } };
  };

  const steps = [{ caption: 'The provider keeps two buckets for your whole organisation. Both start full.', why: 'They refill all the time: 1 request and 1,000 tokens every second.', render: draw({ levels: sizes, box: 'no request yet' }), data: { levels: sizes } }];
  steps.push(step(0, `${name(0)} is accepted. It takes 1 from one bucket and ${num(log[0].tokens)} from the other.`));
  const big = log.findIndex((e, i) => i > 0 && e.tokens === BIG && e.status === 200);
  const no = log.findIndex((e) => e.status === 429);
  if (big > 0 && (no < 0 || big < no)) steps.push(step(big, `${name(big)} is big. One request, ${num(BIG)} tokens.`, 'The two buckets fall at different speeds.'));
  if (no >= 0) {
    const e = log[no];
    steps.push(step(no, `${name(no)} is refused: the ${e.meter} bucket is short. Retry after ${e.retryAfter} s.`, 'A refused request takes nothing out in this simulation.',
      { q: `${name(no)} asks for 1 request and ${num(e.tokens)} tokens. The buckets hold ${Number(e.before[0].toFixed(1))} and ${num(e.before[1])}. Which one makes it wait longer?`, choices: ['requests', 'tokens'], accept: e.meter,
        reveal: `It is ${e.meter === 'tokens' ? `${num(e.tokens - e.before[1])} tokens short, at 1,000 a second` : 'short of one whole request, at one a second'}.` }));
    const again = log.findIndex((x, i) => i > no && x.job === e.job);
    if (again > 0) {
      const [x, between] = [log[again], again - no - 1];
      steps.push(step(again, `The same job tries again at ${at(x.t)}: ${x.status === 200 ? 'accepted' : 'refused again'}.`, `${between} other request${between === 1 ? '' : 's'} arrived in between.`));
    }
  } else {
    const late = log.findIndex((e, i) => i && e.t > 0 && (e.before[0] < 1.0001 || e.before[1] < e.tokens + 0.001));
    if (late > 0) steps.push(step(late, `${name(late)} left at ${at(log[late].t)}, the moment both buckets could pay for it.`, 'The waiting happened on your side. No 429 was needed.'));
  }
  const last = log.length - 1;
  steps.push(step(last, `The end: ${run.done} of ${run.jobs} jobs answered, ${run.refused} refusals.`, `Limiter: ${MODES[state.mode]}. Workers: ${state.workers}.`));
  return { height: 230, steps };
}

if (!customElements.get('limit-lab')) customElements.define('limit-lab', LimitLab);
window.LA.flows.register('two-buckets', twoBuckets);
