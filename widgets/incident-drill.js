// "Break it on purpose" lesson: the <drill-room> and the flow "one-incident".
// The service, the faults, the start rule and the split are copied from code/_lib/drill_desk.py.
// If that file changes, change this copy too. SIMULATED traffic: no model runs.

const [START, END, PER_MINUTE, DEADLINE_MS, TOOL_LIMIT_MS] = [600, 840, 12, 8000, 3000];
const PRICE = { read: 1, cached: 0.1, written: 5 };
const TOPICS = [['orders', 0.45], ['products', 0.70], ['returns', 0.90], ['invoices', 1.0]];
const INCIDENTS = {
  A: { signal: 'cost', says: 'The cost page shows a jump.', noticed: 760, seed: 11,
    changes: ['yesterday 16:00  app build 88', '10:30  new model version for half of the requests', '11:10  new help pages in the index', '11:20  prompt v12, chat only'] },
  B: { signal: 'good', says: 'A third customer complains about a wrong answer.', noticed: 770, seed: 16,
    changes: ['yesterday 16:00  app build 88', '10:30  new model version for half of the requests', '11:40  index rebuilt by the night job, late', '11:50  prompt v12, chat only'] },
  C: { signal: 'errors', says: 'The pager: too many requests end in a 504.', noticed: 726, seed: 13,
    changes: ['yesterday 16:00  app build 88', '10:30  new model version for half of the requests', '11:10  new help pages in the index', '11:50  prompt v12, chat only'] },
};
const FIXES = { prompt: 'back to prompt v11', model: 'back to the old model version', index: "back to yesterday's index", app: 'back to app build 87' };

function randomStream(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clock = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

function versions(incident, minute, fix, fixAt, channel, u) {
  const live = (what, since) => minute >= since && !(fix === what && minute >= fixAt);
  return {
    prompt: channel === 'chat' && live('prompt', incident === 'A' ? 680 : 710) ? 'v12' : 'v11',
    model: u < 0.5 && live('model', 630) ? 'small-11' : 'small-10',
    index: live('index', incident === 'B' ? 700 : 670) ? 'today' : 'yesterday',
    build: fix === 'app' && minute >= fixAt ? '87' : '88',
  };
}

/** All requests of one incident as flat rows. `steps` keeps the spans for the trace view. */
function simulate(incident, fix = null, fixAt = null) {
  const draw = randomStream(INCIDENTS[incident].seed);
  const rows = [];
  for (let number = 0; number < (END - START) * PER_MINUTE; number += 1) {
    const minute = START + Math.floor(number / PER_MINUTE);
    const u = Array.from({ length: 9 }, draw);
    const topic = TOPICS.find(([, upto]) => u[0] < upto)[0];
    const channel = u[1] < 0.7 ? 'chat' : 'email';
    const v = versions(incident, minute, fix, fixAt, channel, u[2]);
    const slowOrders = incident === 'C' && minute >= 720 && minute < 810;
    const passages = incident === 'B' && v.index === 'today' && topic === 'returns' ? 0 : 4;
    const cached = incident === 'A' && v.prompt === 'v12' ? 0 : 6000;
    const steps = [];
    let now = 5;
    const step = (what, ms, note, bad = false) => { steps.push({ what, from: now, ms, note, bad }); now += ms + 5; };
    const total = { calls: 0, read: 0, cached: 0, written: 0 };
    const call = (read, written) => {
      total.calls += 1; total.read += read; total.cached += cached; total.written += written;
      step('model', 300 + written * 10, `${read} tokens read, ${cached} of them cached, ${written} written`);
    };
    step('search', 80 + Math.floor(u[3] * 40), `${passages} passages found`);
    let read = 6000 + 250 * passages;
    let found = true;
    let tries = 0;
    if (topic === 'orders') {
      call(read, 40);
      for (let a = 0; a < (v.build === '87' ? 1 : 3); a += 1) {
        tries += 1;
        if (slowOrders) { step('get_order', TOOL_LIMIT_MS, `try ${a + 1}: no answer in 3 s`, true); found = false; }
        else { step('get_order', 150 + Math.floor(u[5] * 100), `try ${a + 1}: found`); break; }
      }
      read += 100;
    }
    if (now <= DEADLINE_MS) call(read, 120 + Math.floor(u[4] * 80));
    const failed = now > DEADLINE_MS || u[6] < 0.004;
    const chance = passages === 0 ? 0.20 : !found ? 0.10 : 0.95;
    rows.push({
      minute, topic, channel, ...v, passages, tries, ...total, steps,
      cost: ((total.read - total.cached) * PRICE.read + total.cached * PRICE.cached + total.written * PRICE.written) / 1e6,
      ms: Math.min(now, DEADLINE_MS), errors: failed ? 1 : 0, good: failed ? null : u[7] < chance ? 1 : 0,
    });
  }
  return rows;
}

function average(rows, signal) {
  const values = rows.filter((r) => r[signal] !== null).map((r) => r[signal]);
  return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
}
function byTen(rows, signal) {
  const out = [];
  for (let m = START; m < END; m += 10) out.push([m, average(rows.filter((r) => r.minute >= m && r.minute < m + 10), signal)]);
  return out;
}
function started(rows, signal) {
  const points = byTen(rows, signal);
  const hour = points.slice(0, 6).map((p) => p[1]);
  const middle = hour.reduce((a, b) => a + b, 0) / 6;
  const band = 2 * Math.max(...hour.map((v) => Math.abs(v - middle)));
  const outside = points.map(([, v]) => Math.abs(v - middle) > band);
  for (let i = 6; i < points.length - 1; i += 1) if (outside[i] && outside[i + 1]) return points[i][0];
  return null;
}
function split(before, after, field, signal) {
  const parts = [...new Set(after.map((r) => r[field]))].sort().map((value) => {
    const now = after.filter((r) => r[field] === value && r[signal] !== null).map((r) => r[signal]);
    const usual = average(before.filter((r) => r[field] === value), signal) ?? average(before, signal);
    return { value, count: after.filter((r) => r[field] === value).length, part: now.reduce((a, b) => a + b, 0) - now.length * usual };
  });
  const total = parts.reduce((a, p) => a + p.part, 0);
  return parts.map((p) => ({ ...p, part: p.part / total }));
}

const kept = new Map();
/** One incident with one fix: rows, start, windows and what the fix did. Computed once, then kept. */
function solve(incident, fix) {
  const key = `${incident}/${fix}`;
  if (!kept.has(key)) {
    const { signal, noticed } = INCIDENTS[incident];
    const fixAt = noticed + 15;
    const rows = simulate(incident, fix, fixAt);
    const begin = started(rows, signal);
    const before = rows.filter((r) => r.minute < begin);
    const after = rows.filter((r) => r.minute >= begin && r.minute < Math.min(begin + 60, fix ? fixAt : END));
    const hit = rows.filter((r) => r.minute >= begin && r.minute < fixAt);
    const later = rows.filter((r) => r.minute >= fixAt && r.minute < fixAt + 30);
    const [usual, during, now] = [before, hit, later].map((x) => average(x, signal));
    const worst = signal === 'cost' ? after.reduce((a, b) => (b.cost > a.cost ? b : a)) : after.find((r) => (signal === 'good' ? r.good === 0 && r.passages === 0 : r.tries === 3 && r.errors));
    const same = before.find((r) => r.topic === worst.topic && r.channel === worst.channel && !r.errors && r.good);
    kept.set(key, { incident, fix, signal, noticed, fixAt, rows, begin, before, after, usual, during, now, worst, same, solved: Math.abs(now - usual) < 0.1 * Math.abs(during - usual) });
  }
  return kept.get(key);
}

/* ---------- words and small helpers ---------- */

const SIGNALS = { cost: 'Cost of 1,000 requests', good: 'Good answers', errors: 'Failed requests' };
const FIELDS = { topic: 'topic', channel: 'channel', model: 'model version', prompt: 'prompt version', passages: 'passages found', tries: 'tool tries' };
const KEY = { A: 'prompt', B: 'passages', C: 'tries' };
const show = (signal, v) => (signal === 'cost' ? `$${(1000 * v).toFixed(2)}` : `${(100 * v).toFixed(signal === 'errors' && v < 0.1 ? 1 : 0)}%`);
const pct = (v) => `${Math.round(100 * v) || 0}%`;
const SVG = 'http://www.w3.org/2000/svg';

function make(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...kids.filter((x) => x != null));
  return node;
}
function mark(parent, tag, attrs = {}, words) {
  const node = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (words != null) node.textContent = words;
  parent.append(node);
  return node;
}

const CSS = `
.part > drill-room { max-width: var(--wide); clear: right; }
drill-room { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
drill-room p, drill-room ul { margin: 0; }
drill-room section { padding: var(--box); }
drill-room section + section { border-top: 1px solid var(--line); }
drill-room .dr-label { display: block; margin: 0 0 .4rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
drill-room .dr-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
drill-room .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 0 0 1px var(--text); }
drill-room .dr-says { margin: 1rem 0 .75rem; line-height: 1.6; }
drill-room .dr-log { padding: 0; list-style: none; font: .8125rem/1.7 var(--mono); overflow-wrap: anywhere; }
drill-room svg { display: block; width: 100%; height: auto; margin-top: .9rem; }
drill-room svg text { fill: var(--muted); font: 13px var(--sans); }
drill-room .dr-axis { stroke: var(--line); }
drill-room .dr-line { fill: none; stroke: var(--text); stroke-width: 2; }
drill-room .dr-dot { fill: var(--text); }
drill-room .dr-seen { stroke: var(--muted); stroke-dasharray: 4 4; }
drill-room .dr-fixed { stroke: var(--accent); stroke-width: 2; }
drill-room .dr-part { display: grid; grid-template-columns: 6.5rem 1fr 7.5rem; gap: .75rem; align-items: center; margin-top: .5rem; font-size: .875rem; }
drill-room .dr-track { height: .7rem; border-radius: 3px; background: var(--line); overflow: hidden; }
drill-room .dr-fill { height: 100%; background: var(--text); }
drill-room .dr-quiet { margin-top: .75rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
drill-room .dr-pair { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
drill-room .dr-step { margin-top: .6rem; font-size: .875rem; line-height: 1.45; }
drill-room .dr-step .dr-track { position: relative; height: .5rem; margin: .25rem 0; }
drill-room .dr-step .dr-fill { position: absolute; min-width: 2px; }
drill-room .dr-step.bad .dr-fill { background: var(--bad); }
drill-room .dr-step.bad .dr-note { color: var(--bad); }
drill-room .dr-note { color: var(--muted); }
drill-room .dr-result { margin-top: .9rem; line-height: 1.6; }
@media (max-width: 640px) { drill-room .dr-pair { grid-template-columns: 1fr; } drill-room .dr-part { grid-template-columns: 5.2rem 1fr 6.3rem; gap: .5rem; } }
.dr-f-line { fill: none; stroke: var(--text); stroke-width: 2; } .dr-f-axis { stroke: var(--line); } .dr-f-cut { stroke: var(--accent); stroke-width: 2; }
.dr-f-bar { fill: var(--muted); } .dr-f-bar.on { fill: var(--accent); } .dr-f-bar.bad { fill: var(--bad); }`;
if (!document.getElementById('drill-room-css')) document.head.append(make('style', { id: 'drill-room-css' }, CSS));

class DrillRoom extends HTMLElement {
  connectedCallback() {
    if (!this.now) this.build();
    this.watcher = new ResizeObserver(() => { const small = this.clientWidth < 560; if (small !== this.small) this.draw(); });
    this.watcher.observe(this);
  }

  disconnectedCallback() { this.watcher?.disconnect(); this.watcher = null; }

  get value() { return this.now ? JSON.stringify({ incident: this.now.incident, fix: this.now.fix }) : undefined; }

  build() {
    this.now = { incident: 'A', field: 'topic', fix: null };
    this.picks = [];
    const group = (label, field, options) => make('div', {}, make('span', { class: 'dr-label' }, label),
      make('div', { class: 'dr-buttons', role: 'group', 'aria-label': label }, ...options.map(([value, words]) => {
        const b = make('button', { type: 'button', class: 'btn', onclick: () => {
          if (field === 'incident' && value !== this.now.incident) this.now = { incident: value, field: 'topic', fix: null };
          else this.now[field] = field === 'fix' && this.now.fix === value ? null : value;
          this.changed();
        } }, words);
        b.sync = () => b.setAttribute('aria-pressed', String(this.now[field] === value));
        this.picks.push(b);
        return b;
      })));
    this.says = make('p', { class: 'dr-says' });
    this.log = make('ul', { class: 'dr-log' });
    this.plot = make('div');
    this.bars = make('div');
    this.pair = make('div', { class: 'dr-pair' });
    this.result = make('p', { class: 'dr-result', role: 'status' });
    this.append(
      make('section', { 'aria-label': 'The incident' }, group('Incident', 'incident', ['A', 'B', 'C'].map((x) => [x, x])), this.says,
        make('span', { class: 'dr-label' }, 'Recent changes'), this.log, this.plot),
      make('section', { 'aria-label': 'Split the change' }, group('Split the change by', 'field', Object.entries(FIELDS)), this.bars),
      make('section', { 'aria-label': 'Two traces' }, this.pair),
      make('section', { 'aria-label': 'Fix' }, group('Your fix, 15 minutes after it was noticed', 'fix', Object.entries(FIXES)), this.result));
    this.draw();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { incident, field, fix } = this.now;
    const s = solve(incident, fix);
    const plain = solve(incident, null);          // the split and the traces do not depend on the fix
    this.small = this.clientWidth > 0 && this.clientWidth < 560;
    this.picks.forEach((b) => b.sync());
    this.says.textContent = `${clock(s.noticed)}. ${INCIDENTS[incident].says}`;
    this.log.replaceChildren(...INCIDENTS[incident].changes.map((c) => make('li', {}, c)));

    const points = byTen(s.rows, s.signal);
    const W = this.small ? 340 : 720;
    const [left, right, top, bottom] = [48, W - 10, 34, 170];
    const high = s.signal === 'cost' ? 0.011 : s.signal === 'good' ? 1 : 0.6;
    const X = (m) => left + ((m - START) / (END - START)) * (right - left);
    const Y = (v) => bottom - (v / high) * (bottom - top);
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} 196`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `${SIGNALS[s.signal]}, every ten minutes: ${points.map(([m, v]) => `${clock(m)} ${show(s.signal, v)}`).join(', ')}`);
    mark(svg, 'text', { x: 0, y: 14 }, `${SIGNALS[s.signal]}, every 10 minutes`);
    for (const v of [0, high / 2, high]) {
      mark(svg, 'line', { class: 'dr-axis', x1: left, x2: right, y1: Y(v), y2: Y(v) });
      mark(svg, 'text', { x: left - 6, y: Y(v) + 4, 'text-anchor': 'end' }, s.signal === 'cost' ? `$${(1000 * v).toFixed(1)}` : pct(v));
    }
    mark(svg, 'line', { class: 'dr-seen', x1: X(s.noticed), x2: X(s.noticed), y1: 26, y2: bottom });
    if (fix) mark(svg, 'line', { class: 'dr-fixed', x1: X(s.fixAt), x2: X(s.fixAt), y1: 26, y2: bottom });
    mark(svg, 'text', { x: X(s.noticed) - 5, y: 30, 'text-anchor': 'end' }, 'noticed');
    if (fix) mark(svg, 'text', { x: X(s.fixAt) + 5, y: 30 }, 'fix');
    mark(svg, 'polyline', { class: 'dr-line', points: points.map(([m, v]) => `${X(m + 5).toFixed(1)},${Y(v).toFixed(1)}`).join(' ') });
    for (const [m, v] of points) mark(svg, 'circle', { class: 'dr-dot', cx: X(m + 5), cy: Y(v), r: 2.6 });
    for (let m = START; m <= END; m += this.small ? 120 : 60) mark(svg, 'text', { x: X(m), y: 190, 'text-anchor': m === END ? 'end' : 'middle' }, clock(m));
    this.plot.replaceChildren(svg);

    const parts = split(plain.before, plain.after, field, plain.signal);
    this.bars.replaceChildren(
      ...parts.map((p) => make('div', { class: 'dr-part' }, make('span', {}, String(p.value)),
        make('div', { class: 'dr-track' }, make('div', { class: 'dr-fill', style: `width:${Math.min(100, Math.max(0, 100 * p.part))}%` })),
        make('span', {}, `${pct(p.part)} `, make('span', { class: 'dr-note' }, `of ${pct(p.count / plain.after.length)}`)))),
      make('p', { class: 'dr-quiet' }, parts.length === 1
        ? 'Every request has the same value here, so this field cannot tell you anything.'
        : `First number: its share of the change in the hour after the graph moved. Second: its share of the requests.`));

    const trace = (label, r) => {
      const long = Math.max(plain.worst.ms, plain.same.ms);
      return make('div', {}, make('strong', {}, label), make('p', { class: 'dr-note' }, `${clock(r.minute)}, ${r.topic}, ${r.channel}. ${(r.ms / 1000).toFixed(1)} s, $${r.cost.toFixed(4)}, ${r.errors ? 'failed (504)' : r.good ? 'good answer' : 'bad answer'}`),
        ...r.steps.map((x) => {
          const from = Math.min(100, (100 * x.from) / long);
          return make('div', { class: `dr-step${x.bad ? ' bad' : ''}` }, `${x.what}, ${(x.ms / 1000).toFixed(1)} s`,
            make('div', { class: 'dr-track' }, make('div', { class: 'dr-fill', style: `left:${from}%;width:${Math.min(100 - from, (100 * x.ms) / long)}%` })),
            make('div', { class: 'dr-note' }, x.note));
        }));
    };
    this.pair.replaceChildren(trace('A usual trace', plain.same), trace('An affected trace', plain.worst));

    this.result.textContent = !fix ? 'No fix yet. Without one, the graph shows what happened that day.'
      : `${FIXES[fix][0].toUpperCase()}${FIXES[fix].slice(1)} at ${clock(s.fixAt)}. In the next 30 minutes: ${show(s.signal, s.now)}. Usual: ${show(s.signal, s.usual)}. During the incident: ${show(s.signal, s.during)}. `
        + (s.solved ? 'The signal came back, so this was a cause.' : 'The signal did not come back. Cross this suspect out.')
        + (s.solved && incident === 'C' ? ` But look at the answers: only ${pct(average(s.rows.filter((r) => r.minute >= s.fixAt && r.minute < s.fixAt + 30), 'good'))} are good, because orders still cannot be looked up.` : '');
  }
}

/* ---------- flow: one-incident ---------- */

function oneIncident(input) {
  const { incident, fix } = input ? JSON.parse(input) : { incident: 'A', fix: null };
  const s = solve(incident, null);
  const right = { A: 'prompt', B: 'index', C: 'app' }[incident];
  const tried = solve(incident, fix ?? right);
  const { signal } = s;
  const high = signal === 'cost' ? 0.011 : signal === 'good' ? 1 : 0.6;
  const key = KEY[incident];
  const even = split(s.before, s.after, 'model', signal);
  const uneven = split(s.before, s.after, key, signal);
  const best = uneven.reduce((a, b) => (b.part > a.part ? b : a));

  const graph = (run, marks) => (layer, api) => {
    const [left, right2, top, bottom] = [api.narrow ? 44 : 60, api.W - 16, 40, 190];
    const X = (m) => left + ((m - START) / (END - START)) * (right2 - left);
    const Y = (v) => bottom - (v / high) * (bottom - top);
    api.text('name', left, 20, SIGNALS[signal], { muted: true, size: 13 });
    for (const v of [0, high]) {
      api.h('line', { class: 'dr-f-axis', x1: left, x2: right2, y1: Y(v), y2: Y(v) });
      api.text(`y-${v}`, left - 6, Y(v) + 4, signal === 'cost' ? `$${(1000 * v).toFixed(0)}` : pct(v), { anchor: 'end', muted: true, size: 12 });
    }
    api.h('polyline', { 'data-id': 'line', class: 'dr-f-line', points: byTen(run.rows, signal).map(([m, v]) => `${X(m + 5).toFixed(1)},${Y(v).toFixed(1)}`).join(' ') });
    marks.forEach(([m, words, k], i) => {
      api.h('line', { 'data-id': `cut-${k}`, class: 'dr-f-cut', x1: X(m), x2: X(m), y1: top - 6, y2: bottom });
      api.text(`word-${k}`, X(m) + (i ? 4 : -4), bottom + 20, `${words} ${clock(m)}`, { anchor: i ? 'start' : 'end', size: api.narrow ? 12 : 14, k });
    });
  };
  const bars = (parts, field, on) => (layer, api) => {
    const [x, wide] = api.narrow ? [92, 150] : [180, 360];
    api.text('field', api.narrow ? 12 : 60, 24, `split by ${FIELDS[field]}`, { muted: true, size: 14 });
    parts.forEach((p, i) => {
      const y = 48 + i * 52;
      api.text(`v-${i}`, x - 12, y + 20, String(p.value), { anchor: 'end' });
      api.h('rect', { 'data-id': `b-${i}`, class: `dr-f-bar${on && p === best ? ' on' : ''}`, x, y, width: Math.max(2, Math.min(1, Math.max(0, p.part)) * wide), height: 28, rx: 3 });
      api.text(`n-${i}`, x + Math.max(2, Math.min(1, Math.max(0, p.part)) * wide) + 10, y + 20, pct(p.part), { mono: true, k: 'shares' });
    });
  };
  const traces = (layer, api) => {
    const long = Math.max(s.worst.ms, s.same.ms);
    const [x, wide] = api.narrow ? [12, 336] : [60, 600];
    let y = 20;
    [['usual', s.same], ['affected', s.worst]].forEach(([label, r]) => {
      api.text(`t-${label}`, x, y, `${label}: ${(r.ms / 1000).toFixed(1)} s, $${r.cost.toFixed(4)}`, { size: 14, k: label });
      r.steps.forEach((step, i) => {
        const from = Math.min(wide - 3, (step.from / long) * wide);
        const cls = step.bad ? ' bad' : (incident === 'A' && step.what === 'model') || (incident === 'B' && step.what === 'search') ? (label === 'affected' ? ' on' : '') : '';
        api.h('rect', { 'data-id': `s-${label}-${i}`, class: `dr-f-bar${cls}`, x: x + from, y: y + 12 + i * 15, width: Math.max(3, Math.min(wide - from, (step.ms / long) * wide)), height: 10, rx: 2 });
      });
      y += 48 + r.steps.length * 15;
    });
    const said = { A: `cached tokens: ${s.same.cached.toLocaleString('en-US')} → ${s.worst.cached}`, B: `passages found: ${s.same.passages} → ${s.worst.passages}`, C: `tries of get_order: ${s.same.tries} → ${s.worst.tries}` }[incident];
    api.text('said', x, y, said, { on: true, k: 'difference' });
  };

  const shares = (parts) => Object.fromEntries(parts.map((p) => [String(p.value), pct(p.part)]));
  return {
    height: 250,
    steps: [
      { caption: `${clock(s.noticed)}: ${INCIDENTS[incident].says}`, why: 'This is when somebody noticed. It is not when it began.', render: graph(s, [[s.noticed, 'noticed', 'noticed']]), data: { noticed: clock(s.noticed) } },
      { caption: `It started at ${clock(s.begin)}, ${s.noticed - s.begin} minutes earlier.`, why: 'The first ten minutes outside the band of the first hour, with the next ten outside too.', render: graph(s, [[s.begin, 'start', 'start'], [s.noticed, 'seen', 'seen']]), data: { start: clock(s.begin), seen: clock(s.noticed) } },
      { caption: 'Split by model version: both halves have the problem.', why: 'So the new model is not the cause. Look for something they share.', render: bars(even, 'model', false), data: { shares: shares(even) },
        ask: { q: 'Half of the requests use a new model. If it were the cause, how much of the change would the OLD model hold?', choices: ['almost none', 'about half', 'almost all'], accept: 'almost none', reveal: 'A cause is missing where the problem is missing. Here is what the split says.' } },
      { caption: `Split by ${FIELDS[key]}: one value holds ${pct(best.part)}.`, why: `The problem sits where ${FIELDS[key]} is ${best.value}. The other requests hold almost nothing.`, render: bars(uneven, key, true), data: { shares: shares(uneven) } },
      { caption: 'One affected trace beside a usual one.', why: { A: 'Same tokens, but none came from the cache.', B: 'No step failed. The search found nothing, and the model guessed.', C: 'Three tries of 3 seconds each, and the limit is 8.' }[incident], render: traces, data: { usual: `${s.same.ms} ms`, affected: `${s.worst.ms} ms`, difference: FIELDS[key] } },
      { caption: tried.solved ? `Fix: ${FIXES[tried.fix]}. The signal is back.` : `Fix: ${FIXES[tried.fix]}. Nothing changes.`, why: tried.solved ? 'Now it is more than a suspect.' : 'Your fix does not touch the cause. Choose another one above.',
        render: graph(tried, [[s.begin, 'start', 'start'], [tried.fixAt, 'fix', 'fix']]), data: { start: clock(s.begin), fix: `${clock(tried.fixAt)}: ${show(signal, tried.now)}, usual ${show(signal, tried.usual)}` } },
    ],
  };
}

if (!customElements.get('drill-room')) customElements.define('drill-room', DrillRoom);
window.LA.flows.register('one-incident', oneIncident);
