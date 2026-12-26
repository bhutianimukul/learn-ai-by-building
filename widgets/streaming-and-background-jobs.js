// "Ship 2: streaming and background jobs" lesson: the <job-lab> and the flow "two-workers".
// simulate() is a port of simulate() in code/_lib/job_desk.py, with a plain object in place of the SQLite row. If that
// file changes, change this copy too. The clock is a number: nothing runs in the background here.

const MOST_TRIES = 3;

function simulate({ seconds, lease = 30, beat = null, diesAt = null, early = false }, end = 600) {
  const job = { state: 'queued', worker: null, leaseUntil: 0, tries: 0, saved: false };
  const [log, busy, dead] = [[], new Map(), new Set()];
  for (let now = 0; now < end; now += 1) {
    if (now === diesAt) {
      dead.add('A');
      if (busy.delete('A')) log.push([now, 'A', 'killed']);
    }
    for (const worker of ['A', 'B']) {
      if (!busy.has(worker)) continue;
      const begun = busy.get(worker);
      const mine = job.state === 'running' && job.worker === worker;
      if (now - begun === seconds) {
        busy.delete(worker);
        if (mine) job.state = 'done';
        if (mine || early) job.saved = true;
        log.push([now, worker, mine || early ? 'saved' : 'too late']);
      } else if (beat && (now - begun) % beat === 0 && mine) job.leaseUntil = now + lease;
    }
    if (job.state === 'running' && job.leaseUntil <= now && job.tries >= MOST_TRIES) {
      job.state = 'failed';
      log.push([now, '-', 'given up']);
    }
    for (const worker of ['A', 'B']) {
      if (dead.has(worker) || busy.has(worker)) continue;
      if (job.state === 'queued' || (job.state === 'running' && job.leaseUntil <= now)) {
        Object.assign(job, { state: early ? 'done' : 'running', worker, leaseUntil: now + lease, tries: job.tries + 1 });
        busy.set(worker, now);
        log.push([now, worker, 'started']);
      }
    }
  }
  return { log, paid: log.filter(([, , what]) => what === 'started').length, state: job.state === 'done' && !job.saved ? 'lost' : job.state };
}

/** The stretches of work: {worker, from, to, end}. `end` is saved, too late or killed. */
function stretches(log) {
  const open = {};
  const out = [];
  for (const [t, worker, what] of log) {
    if (what === 'started') { open[worker] = { worker, from: t }; out.push(open[worker]); } else if (worker !== '-') Object.assign(open[worker], { to: t, end: what });
  }
  return out;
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
const START = { seconds: 45, lease: 30, beat: null, diesAt: null, early: false };
const CHOICES = [
  ['The job needs', 'seconds', [[20, '20 s'], [45, '45 s'], [90, '90 s']]],
  ['The lease', 'lease', [[30, '30 s'], [60, '60 s']]],
  ['Heartbeat', 'beat', [[null, 'off'], [10, 'every 10 s']]],
  ['Worker A', 'diesAt', [[null, 'lives'], [15, 'dies at second 15']]],
  ['The job leaves the queue', 'early', [[false, 'when it is finished'], [true, 'when it is claimed']]],
];
const VERDICT = {
  done: (r) => `Done at second ${r.log.find(([, , what]) => what === 'saved')[0]}. Paid for ${r.paid} time${r.paid === 1 ? '' : 's'}.`,
  failed: (r) => `Paid for ${r.paid} times. No report. The queue gave up.`,
  lost: () => 'The queue says done. There is no report, and nobody is told.',
};
const COLOUR = { saved: 'good', 'too late': 'late', killed: 'bad' };

const CSS = `
.part > job-lab { max-width: var(--wide); clear: right; }
job-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; padding: var(--box); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
job-lab :is(p, ol) { margin: 0; }
job-lab .jl-controls { display: flex; flex-wrap: wrap; gap: 1rem 2rem; margin-bottom: 1.4rem; }
job-lab .jl-label { display: block; margin: 0 0 .35rem; font-size: .9375rem; }
job-lab .jl-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
job-lab .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, var(--surface)); }
job-lab .jl-lane { display: grid; grid-template-columns: 1.5rem minmax(0, 1fr); align-items: center; gap: .5rem; margin-bottom: .5rem; font-weight: 600; }
job-lab .jl-track { position: relative; height: 2rem; border-bottom: 1px solid var(--line); }
job-lab .jl-track i { position: absolute; top: .2rem; bottom: .2rem; border-radius: 4px; background: var(--muted); }
job-lab .jl-track i.good { background: var(--ok); }
job-lab .jl-track i.bad { background: var(--bad); }
job-lab .jl-track i.late { background: repeating-linear-gradient(135deg, var(--muted) 0 5px, transparent 5px 10px); border: 1px solid var(--muted); }
job-lab .jl-axis { display: flex; justify-content: space-between; margin-left: 2rem; color: var(--muted); font-size: .8125rem; }
job-lab .jl-log { margin: 1rem 0 0; padding: 0; list-style: none; columns: 2; column-gap: 2rem; font-size: .9375rem; line-height: 1.7; font-variant-numeric: tabular-nums; }
job-lab .jl-log li { margin: 0; break-inside: avoid; }
job-lab .jl-say { margin-top: 1rem; font-weight: 600; line-height: 1.6; }
@container (max-width: 420px) { job-lab .jl-log { columns: 1; } }
.jl-bar { fill: var(--muted); } .jl-bar.good { fill: var(--ok); } .jl-bar.bad { fill: var(--bad); } .jl-bar.late { fill: none; stroke: var(--muted); stroke-dasharray: 5 4; }
.jl-line { stroke: var(--line); } .jl-now { stroke: var(--accent); stroke-width: 2; }`;
if (!document.getElementById('job-lab-css')) document.head.append(h('style', { id: 'job-lab-css' }, CSS));

const SAY = {
  started: (w) => `${w} starts the job`, killed: (w) => `${w} is killed`, saved: (w) => `${w} is done, report saved`,
  'too late': (w) => `${w} is done, but too late: refused`, 'given up': () => 'three tries used, the queue gives up',
};
const lastSecond = (log) => Math.max(...log.map(([t]) => t), 30);

class JobLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { ...START };
    this.syncs = [];
    const controls = CHOICES.map(([label, field, options]) => h('div', {}, h('span', { class: 'jl-label' }, label),
      h('div', { class: 'jl-buttons', role: 'group', 'aria-label': label }, ...options.map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => {
          this.state[field] = value;
          this.draw();
          this.dispatchEvent(new Event('input', { bubbles: true }));
        } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(this.state[field] === value)));
        return b;
      }))));
    this.tracks = { A: h('div', { class: 'jl-track' }), B: h('div', { class: 'jl-track' }) };
    this.axis = h('div', { class: 'jl-axis' });
    this.log = h('ol', { class: 'jl-log' });
    this.say = h('p', { class: 'jl-say', role: 'status' });
    this.append(h('div', { class: 'jl-controls' }, ...controls),
      h('div', { 'aria-hidden': 'true' }, ...['A', 'B'].map((w) => h('div', { class: 'jl-lane' }, w, this.tracks[w])), this.axis),
      this.log, this.say);
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  draw() {
    this.syncs.forEach((f) => f());
    const result = simulate(this.state);
    const last = lastSecond(result.log);
    for (const w of ['A', 'B']) {
      this.tracks[w].replaceChildren(...stretches(result.log).filter((s) => s.worker === w)
        .map((s) => h('i', { class: COLOUR[s.end], style: `left:${(100 * s.from) / last}%;width:${(100 * (s.to - s.from)) / last}%` })));
    }
    this.axis.replaceChildren(h('span', {}, '0'), h('span', {}, `second ${last}`));
    this.log.replaceChildren(...result.log.map(([t, w, what]) => h('li', {}, `${t} s: ${SAY[what](w)}`)));
    this.say.textContent = VERDICT[result.state](result);
  }
}

/* ---------- flow: two-workers ---------- */

const WHY = {
  started: (s, n) => (n > 1 ? 'The lease of the worker before ran out, so the job was free again.' : `It is reserved for ${s.lease} seconds.`),
  killed: (s) => (s.early ? 'The job has already left the queue. Nobody will look for it.' : 'The queue does not see this. It waits for the lease to run out.'),
  saved: () => 'It still held the job, so the result counts.',
  'too late': () => 'Somebody else holds the job now, or it was given up. The work is thrown away.',
  'given up': () => 'A person has to look. Without this limit it would go on for ever.',
};

function twoWorkers(input) {
  const s = input ? JSON.parse(input) : START;
  const result = simulate(s);
  const last = lastSecond(result.log);
  const all = stretches(result.log);

  const at = (now, count) => (layer, api) => {
    const left = 40;
    const width = api.W - left - 20;
    const x = (t) => left + (t / last) * width;
    api.text('clock', 12, 26, `second ${now}`, { size: 18 });
    api.text('paid', api.W - 14, 26, `started ${count}×`, { anchor: 'end', k: 'job' });
    ['A', 'B'].forEach((w, i) => {
      const y = 50 + i * 58;
      api.text(`w${w}`, 14, y + 25, w, { size: 18 });
      api.h('line', { class: 'jl-line', x1: left, x2: left + width, y1: y + 42, y2: y + 42 });
      all.filter((b) => b.worker === w && b.from <= now).forEach((b) => {
        const over = b.to <= now;
        api.h('rect', { 'data-id': `bar${b.worker}${b.from}`, class: `jl-bar ${over ? COLOUR[b.end] : ''}`, x: x(b.from), y, width: Math.max(4, x(Math.min(b.to, now)) - x(b.from)), height: 34, rx: 4 });
      });
    });
    api.h('line', { 'data-id': 'now', class: 'jl-now', x1: x(now), x2: x(now), y1: 42, y2: 154 });
    api.text('zero', left, 176, '0', { size: 13, muted: true });
    api.text('last', left + width, 176, `${last} s`, { size: 13, muted: true, anchor: 'end' });
  };

  let count = 0;
  const steps = result.log.map(([t, w, what], i) => {
    if (what === 'started') count += 1;
    const step = { caption: `Second ${t}: ${SAY[what](w)}.`, why: WHY[what](s, count), render: at(t, count), data: { job: { second: t, times_started: count, last_event: what } } };
    if (what === 'started' && count === 2) {
      step.ask = { q: `The lease is ${s.lease} seconds. At which second does worker B get the job?`, kind: 'number', accept: t,
        reveal: s.beat && s.diesAt ? `${t}. A's last heartbeat was at second ${t - s.lease}, and ${t - s.lease} + ${s.lease} = ${t}.` : `${t}. A claimed it at second 0, and there was no heartbeat.` };
    }
    return step;
  });
  steps.push({ caption: VERDICT[result.state](result), why: result.state === 'done' ? null : 'No worker reported an error.', render: at(last, count), data: { job: { times_started: count, state: result.state } } });
  return { height: 200, steps };
}

if (!customElements.get('job-lab')) customElements.define('job-lab', JobLab);
window.LA.flows.register('two-workers', twoWorkers);
