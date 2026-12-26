// "Quality monitoring and drift" lesson: the <drift-desk> and the flow "one-day-watched".
// The simulation, the sample, the range, the drift number and the advice are copied from code/_lib/quality_watch.py.
// If that file changes, change this copy too. SIMULATED traffic: no model runs, and the judge is always right.

const TOPICS = ['orders', 'delivery', 'returns', 'advice', 'invoices'];
const USUAL = { orders: 0.40, delivery: 0.25, returns: 0.15, advice: 0.12, invoices: 0.08 };
const MORNING = { orders: 0.70, delivery: 0.20, returns: 0.05, advice: 0.03, invoices: 0.02 };
const GOOD = { orders: 0.96, delivery: 0.93, returns: 0.90, advice: 0.85, invoices: 0.55 };
const HARD = { orders: 0.28, delivery: 0.17, returns: 0.10, advice: 0.09, invoices: 0.36 };
const EASY = { orders: 0.70, delivery: 0.15, returns: 0.06, advice: 0.05, invoices: 0.04 };
const [DAYS, PER_DAY, EARLY, BASE_DAYS, EVENT_DAY, LIMIT] = [28, 1000, 300, 7, 15, 0.1];
const STORIES = ['calm', 'hard', 'easy', 'broken', 'slow'];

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

function stableNumber(text) {
  let n = 2166136261;
  for (const byte of new TextEncoder().encode(text)) n = Math.imul(n ^ byte, 16777619) >>> 0;
  n = Math.imul(n ^ (n >>> 16), 0x85EBCA6B) >>> 0;
  n = Math.imul(n ^ (n >>> 13), 0xC2B2AE35) >>> 0;
  return (n ^ (n >>> 16)) >>> 0;
}

function plan(story, day) {
  let share = { ...USUAL };
  const good = { ...GOOD };
  if (story === 'slow' && day > BASE_DAYS) {
    const extra = 0.01 * (day - BASE_DAYS);
    share.invoices += extra;
    share.orders -= extra / 2;
    share.delivery -= extra / 2;
  }
  if (day >= EVENT_DAY) {
    if (story === 'hard') share = { ...HARD };
    if (story === 'easy') share = { ...EASY };
    if (story === 'broken') good.returns = 0.20;
  }
  return { share, good };
}

function choose(shares, u) {
  for (const topic of TOPICS) {
    u -= shares[topic];
    if (u < 0) return topic;
  }
  return TOPICS.at(-1);
}

function dayRows(story, day) {
  const { share, good } = plan(story, day);
  const early = EARLY / PER_DAY;
  const later = Object.fromEntries(TOPICS.map((t) => [t, (share[t] - early * MORNING[t]) / (1 - early)]));
  const draw = randomStream(1000 * (STORIES.indexOf(story) + 1) + day);
  return Array.from({ length: PER_DAY }, (_, i) => {
    const topic = choose(i < EARLY ? MORNING : later, draw());
    return { id: `${story}-${String(day).padStart(2, '0')}-${String(i).padStart(4, '0')}`, topic, good: draw() < good[topic] };
  });
}

function wilson(passed, n, z = 1.96) {
  const p = passed / n;
  const middle = (p + (z * z) / (2 * n)) / (1 + (z * z) / n);
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / (1 + (z * z) / n);
  return [middle - half, middle + half];
}

const countTopics = (rows) => rows.reduce((c, r) => { c[r.topic] += 1; return c; }, Object.fromEntries(TOPICS.map((t) => [t, 0])));
const passes = (rows) => rows.filter((r) => r.good).length;

function psiParts(before, now, floor = 0.001) {
  const sum = (c) => Object.values(c).reduce((a, b) => a + b, 0);
  const [n, m] = [sum(before), sum(now)];
  return Object.fromEntries(TOPICS.map((t) => {
    const p = Math.max(before[t] / n, floor);
    const q = Math.max(now[t] / m, floor);
    return [t, (q - p) * Math.log(q / p)];
  }));
}

function advice(low, drifted) {
  if (low && drifted) return 'compare topics: new traffic, or something broke?';
  if (low) return 'same questions, worse answers: what changed on our side?';
  if (drifted) return 'new traffic, answers hold: read some, update the baseline';
  return '';
}

const months = new Map();
/** Days 8 to 28 of one story: counts, verdicts in hash order, drift. Computed once, then kept. */
function month(story) {
  if (!months.has(story)) {
    const first = [];
    for (let day = 1; day <= BASE_DAYS; day += 1) first.push(...dayRows(story, day));
    const base = countTopics(first);
    const days = [];
    for (let day = BASE_DAYS + 1; day <= DAYS; day += 1) {
      const rows = dayRows(story, day);
      const counts = countTopics(rows);
      const parts = psiParts(base, counts);
      const verdicts = rows.map((r) => [stableNumber(`daily-judge${r.id}`), r.good]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
      days.push({ day, counts, parts, psi: Object.values(parts).reduce((a, b) => a + b, 0), verdicts });
    }
    months.set(story, { base, target: passes(first) / first.length, days });
  }
  return months.get(story);
}

/** What the dashboard says about every day, when `judged` answers a day are graded. */
function dashboard(story, judged) {
  const { base, target, days } = month(story);
  return { base, target, days: days.map((d) => {
    const passed = d.verdicts.slice(0, judged).filter(Boolean).length;
    const [low, high] = wilson(passed, judged);
    const lowQuality = high < target;
    const drifted = d.psi > LIMIT;
    return { day: d.day, counts: d.counts, parts: d.parts, psi: d.psi, passed, rate: passed / judged, low, high, lowQuality, drifted, advice: advice(lowQuality, drifted) };
  }) };
}

/* ---------- the element ---------- */

const LETTERS = { A: 'calm', B: 'hard', C: 'easy', D: 'broken' };
const HAPPENED = {
  calm: 'Nothing happened. Every step up or down is luck in which answers were judged.',
  hard: 'On day 15 a mailing brought many questions about invoices. The assistant was always weak there: about 55 of 100 are good. Nothing in the assistant changed.',
  easy: 'On day 15 a sale brought many questions about orders, the easiest topic. The traffic changed and the answers got better.',
  broken: 'On day 15 the returns policy changed and the assistant kept using the old text. The questions stayed the same.',
};
const pct = (x) => `${Math.round(100 * x)}%`;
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
.part > drift-desk { max-width: var(--wide); clear: right; }
drift-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
drift-desk p { margin: 0; }
drift-desk section { padding: var(--box); }
drift-desk section + section { border-top: 1px solid var(--line); }
drift-desk .dd-controls { display: flex; flex-wrap: wrap; gap: 1rem 2.25rem; }
drift-desk .dd-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
drift-desk .dd-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
drift-desk .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 0 0 1px var(--text); }
drift-desk .dd-day { flex: 1 1 16rem; min-width: 0; }
drift-desk input[type=range] { width: 100%; min-height: 2rem; margin: 0; accent-color: var(--accent); }
drift-desk svg { display: block; width: 100%; height: auto; }
drift-desk svg text { fill: var(--muted); font: 13px var(--sans); }
drift-desk svg .dd-head { fill: var(--text); font-weight: 600; }
drift-desk .dd-axis { stroke: var(--line); fill: none; }
drift-desk .dd-goal { stroke: var(--text); stroke-dasharray: 5 4; fill: none; }
drift-desk .dd-now { fill: var(--text); opacity: .09; }
drift-desk .dd-range { stroke: var(--muted); stroke-width: 2; }
drift-desk .dd-dot { fill: var(--text); }
drift-desk .dd-range.bad { stroke: var(--bad); }
drift-desk .dd-dot.bad, drift-desk .dd-bar.bad { fill: var(--bad); }
drift-desk .dd-bar { fill: var(--muted); }
drift-desk .dd-read { line-height: 1.6; }
drift-desk .dd-read + .dd-read { margin-top: .4rem; }
drift-desk .dd-quiet { color: var(--muted); font-size: .875rem; line-height: 1.5; }
drift-desk .dd-said { margin-top: .75rem; line-height: 1.6; }
.dd-flow-bar { fill: var(--muted); } .dd-flow-bar.on { fill: var(--accent); } .dd-flow-bar.bad { fill: var(--bad); }
.dd-flow-line { stroke: var(--line); fill: none; } .dd-flow-goal { stroke: var(--text); stroke-dasharray: 5 4; fill: none; }
.dd-flow-range { stroke: var(--accent); stroke-width: 6; stroke-linecap: round; fill: none; } .dd-flow-range.bad { stroke: var(--bad); }`;
if (!document.getElementById('drift-desk-css')) document.head.append(make('style', { id: 'drift-desk-css' }, CSS));

class DriftDesk extends HTMLElement {
  connectedCallback() {
    if (this.now) return;
    this.now = { story: 'calm', judged: 100, day: 16 };
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const group = (label, field, options) => {
      const made = options.map(([value, words]) => {
        const b = make('button', { type: 'button', class: 'btn', onclick: () => { this.now[field] = value; if (field === 'story') this.saidLine.textContent = ''; this.changed(); } }, words);
        b.sync = () => b.setAttribute('aria-pressed', String(this.now[field] === value));
        this.picks.push(b);
        return b;
      });
      return make('div', {}, make('span', { class: 'dd-label' }, label), make('div', { class: 'dd-buttons', role: 'group', 'aria-label': label }, ...made));
    };
    this.picks = [];
    const sliderId = `dd-${Math.random().toString(36).slice(2, 8)}`;
    this.dayLabel = make('label', { class: 'dd-label', for: sliderId });
    this.slider = make('input', { type: 'range', id: sliderId, min: BASE_DAYS + 1, max: DAYS, step: 1, value: this.now.day, oninput: () => { this.now.day = Number(this.slider.value); this.changed(); } });
    this.plot = make('div');
    this.readout = make('div', { role: 'status' });
    this.saidLine = make('p', { class: 'dd-said', role: 'status' });
    this.append(
      make('section', { 'aria-label': 'Choices' }, make('div', { class: 'dd-controls' },
        group('Month', 'story', Object.entries(LETTERS).map(([letter, story]) => [story, letter])),
        group('Answers judged per day', 'judged', [25, 100, 400].map((n) => [n, String(n)])),
        make('div', { class: 'dd-day' }, this.dayLabel, this.slider))),
      make('section', { 'aria-label': 'Dashboard' }, this.plot),
      make('section', { 'aria-label': 'What the dashboard says' }, this.readout,
        make('div', { style: 'margin-top:.9rem' }, make('button', { type: 'button', class: 'btn', onclick: () => { this.saidLine.textContent = HAPPENED[this.now.story]; } }, 'What really happened?')), this.saidLine));
    this.draw();
    this.watcher = new ResizeObserver(() => { const small = this.clientWidth < 560; if (small !== this.small) this.draw(); });
    this.watcher.observe(this);
  }

  disconnectedCallback() { this.watcher?.disconnect(); this.watcher = null; }

  get value() { return this.now ? JSON.stringify(this.now) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { story, judged, day } = this.now;
    const { target, days } = dashboard(story, judged);
    const d = days.find((x) => x.day === day);
    this.picks.forEach((b) => b.sync());
    this.dayLabel.textContent = `Look at day ${day}`;
    this.slider.setAttribute('aria-valuetext', `day ${day}`);
    this.small = this.clientWidth > 0 && this.clientWidth < 560;
    const flagged = days.filter((x) => x.lowQuality).length;
    const drifted = days.filter((x) => x.drifted).length;

    const W = this.small ? 340 : 720;
    const [left, right] = [40, W - 8];
    const step = (right - left) / days.length;
    const X = (x) => left + (x - BASE_DAYS - 0.5) * step;
    const Y = (v) => 34 + ((1 - Math.max(v, 0.4)) / 0.6) * 150;
    const top = Math.max(0.2, ...days.map((x) => x.psi)) * 1.08;
    const B = (v) => 334 - (v / top) * 82;
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} 358`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `Days 8 to 28. Quality is flagged on ${flagged} days and drift on ${drifted} days.`);
    mark(svg, 'rect', { class: 'dd-now', x: X(day) - step / 2, y: 24, width: step, height: 312 });
    mark(svg, 'text', { class: 'dd-head', x: 2, y: 14 }, 'Good answers in the sample, with range');
    for (const v of [0.4, 0.6, 0.8, 1]) {
      mark(svg, 'line', { class: 'dd-axis', x1: left, x2: right, y1: Y(v), y2: Y(v) });
      mark(svg, 'text', { x: left - 6, y: Y(v) + 4, 'text-anchor': 'end' }, pct(v));
    }
    for (const x of days) {
      const cls = x.lowQuality ? ' bad' : '';
      mark(svg, 'line', { class: `dd-range${cls}`, x1: X(x.day), x2: X(x.day), y1: Y(x.low), y2: Y(x.high) });
      // A flagged day is a square, so the colour is not the only sign.
      if (x.lowQuality) mark(svg, 'rect', { class: 'dd-dot bad', x: X(x.day) - 5, y: Y(x.rate) - 5, width: 10, height: 10 });
      else mark(svg, 'circle', { class: 'dd-dot', cx: X(x.day), cy: Y(x.rate), r: 4 });
    }
    mark(svg, 'line', { class: 'dd-goal', x1: left, x2: right, y1: Y(target), y2: Y(target) });
    mark(svg, 'text', { class: 'dd-head', x: 2, y: 226 }, this.small ? 'Drift from the first week' : 'How far the topics have moved from the first week (drift)');
    mark(svg, 'line', { class: 'dd-axis', x1: left, x2: right, y1: B(0), y2: B(0) });
    mark(svg, 'text', { x: left - 6, y: B(0) + 4, 'text-anchor': 'end' }, '0');
    for (const x of days) mark(svg, 'rect', { class: `dd-bar${x.drifted ? ' bad' : ''}`, x: X(x.day) - step * 0.3, width: step * 0.6, y: B(x.psi), height: Math.max(B(0) - B(x.psi), 1) });
    mark(svg, 'line', { class: 'dd-goal', x1: left, x2: right, y1: B(LIMIT), y2: B(LIMIT) });
    mark(svg, 'text', { x: left - 6, y: B(LIMIT) + 4, 'text-anchor': 'end' }, '0.1');
    for (const x of [8, 15, 22, 28]) mark(svg, 'text', { x: X(x), y: 354, 'text-anchor': 'middle' }, x === 8 ? 'day 8' : String(x));
    this.plot.replaceChildren(svg);

    this.readout.replaceChildren(
      make('p', { class: 'dd-read' }, make('strong', {}, `Day ${day}. `), `${d.passed} of ${judged} judged answers are good. Range ${pct(d.low)} to ${pct(d.high)}, target ${pct(target)}: ${d.lowQuality ? 'the whole range is under the target.' : 'the range reaches the target.'} Drift ${d.psi.toFixed(3)}: ${d.drifted ? 'over' : 'under'} the limit of 0.1.`),
      make('p', { class: 'dd-read' }, d.advice ? `→ ${d.advice}` : '→ nothing to do'),
      make('p', { class: 'dd-read dd-quiet' }, `In these 21 days: quality flagged on ${flagged}, drift on ${drifted}. Simulated traffic, 1,000 requests a day.`));
  }
}

/* ---------- flow: one-day-watched ---------- */

function oneDayWatched(input) {
  const { story, judged, day } = input ? JSON.parse(input) : { story: 'calm', judged: 100, day: 16 };
  const { base, target, days } = dashboard(story, judged);
  const d = days.find((x) => x.day === day);
  const baseTotal = Object.values(base).reduce((a, b) => a + b, 0);
  const share = (t) => d.counts[t] / PER_DAY;
  const was = (t) => base[t] / baseTotal;
  const worst = TOPICS.reduce((a, b) => (d.parts[b] > d.parts[a] ? b : a));

  const topicBars = (compare) => (layer, api) => {
    const [x0, wide, gap] = api.narrow ? [86, 210, 50] : [120, 480, 44];
    TOPICS.forEach((t, i) => {
      const y = 34 + i * gap;
      api.text(`name-${t}`, x0 - 10, y + 15, t, { anchor: 'end' });
      if (compare) api.h('rect', { 'data-id': `was-${t}`, class: 'dd-flow-bar', x: x0, y: y - 5, width: Math.max(was(t) * wide, 1), height: 11, rx: 3 });
      api.h('rect', { 'data-id': `now-${t}`, class: `dd-flow-bar${compare ? ' on' : ''}`, x: x0, y: compare ? y + 9 : y, width: Math.max(share(t) * wide, 1), height: compare ? 11 : 20, rx: 3 });
      const longest = x0 + Math.max(share(t), compare ? was(t) : 0) * wide;
      api.text(`num-${t}`, longest + 8, y + 15, compare ? `${pct(was(t))} → ${pct(share(t))}` : String(d.counts[t]), { mono: true, size: 13, k: compare ? 'shares' : 'counts' });
    });
    if (compare) api.text('key', x0, 18, 'grey: first week. bright: today', { muted: true, size: 13 });
  };
  const sample = (withVerdict) => (layer, api) => {
    const cx = api.W / 2;
    api.box('all', cx - 95, 16, 190, 48, '1,000 answers', { k: null });
    api.arrow('cut', cx, 66, cx, 104, {});
    api.text('how', cx + 14, 90, 'smallest hashes', { muted: true, size: 13 });
    api.box('some', cx - 75, 108, 150, 48, `${judged} judged`, { on: !withVerdict, k: 'judged' });
    if (!withVerdict) return;
    const bar = api.narrow ? 300 : 460;
    const left = cx - bar / 2;
    api.h('rect', { 'data-id': 'good', class: 'dd-flow-bar on', x: left, y: 186, width: d.rate * bar, height: 22, rx: 3 });
    api.h('rect', { 'data-id': 'poor', class: 'dd-flow-bar bad', x: left + d.rate * bar + 2, y: 186, width: Math.max((1 - d.rate) * bar - 2, 0), height: 22, rx: 3 });
    api.text('score', cx, 234, `${d.passed} good, ${judged - d.passed} bad`, { anchor: 'middle', k: 'passed' });
  };
  const range = (layer, api) => {
    const [a, b] = api.narrow ? [24, 336] : [80, 640];
    const X = (v) => a + ((Math.max(v, 0.4) - 0.4) / 0.6) * (b - a);
    api.h('line', { class: 'dd-flow-line', x1: a, x2: b, y1: 130, y2: 130 });
    for (const v of [0.4, 0.6, 0.8, 1]) api.text(`tick-${v}`, X(v), 154, pct(v), { anchor: 'middle', muted: true, size: 13 });
    api.h('line', { 'data-id': 'span', class: `dd-flow-range${d.lowQuality ? ' bad' : ''}`, x1: X(d.low), x2: X(d.high), y1: 100, y2: 100 });
    api.text('span-name', X((d.low + d.high) / 2), 84, `${pct(d.low)} to ${pct(d.high)}`, { anchor: 'middle', k: 'range' });
    api.h('line', { class: 'dd-flow-goal', x1: X(target), x2: X(target), y1: 44, y2: 130 });
    api.text('goal-name', X(target), 34, `target ${pct(target)}`, { anchor: 'middle', k: 'target' });
  };
  const parts = (layer, api) => {
    const x = api.narrow ? 20 : 180;
    TOPICS.forEach((t, i) => {
      api.text(`p-${t}`, x, 30 + i * 28, t, { on: t === worst && d.drifted });
      api.text(`v-${t}`, x + (api.narrow ? 300 : 340), 30 + i * 28, d.parts[t].toFixed(3), { mono: true, anchor: 'end', k: 'parts' });
    });
    api.h('line', { class: 'dd-flow-line', x1: x, x2: x + (api.narrow ? 300 : 340), y1: 152, y2: 152 });
    api.text('sum', x, 178, 'drift (their sum)');
    api.text('sum-v', x + (api.narrow ? 300 : 340), 178, d.psi.toFixed(3), { mono: true, anchor: 'end', k: 'drift' });
    api.text('verdict', x, 208, d.drifted ? 'over the limit of 0.1' : 'under the limit of 0.1', { muted: true });
  };
  const action = (layer, api) => {
    const cx = api.W / 2;
    const w = api.narrow ? 160 : 220;
    api.box('q', cx - w - 8, 20, w, 54, d.lowQuality ? 'quality: low' : 'quality: holds', { on: d.lowQuality, k: null });
    api.box('d', cx + 8, 20, w, 54, d.drifted ? 'topics: moved' : 'topics: as usual', { on: d.drifted, k: null });
    api.arrow('a1', cx - w / 2 - 8, 78, cx - 20, 118, {});
    api.arrow('a2', cx + w / 2 + 8, 78, cx + 20, 118, {});
    const said = d.advice || 'nothing to do';
    const cut = said.indexOf(':') > 0 ? [said.slice(0, said.indexOf(':') + 1), said.slice(said.indexOf(':') + 2)] : said.includes(', ') ? said.split(', ') : [said];
    cut.forEach((line, i) => api.text(`do-${i}`, cx, 146 + i * 24, line, { anchor: 'middle', k: 'advice', size: api.narrow ? 13 : 16 }));
  };

  return {
    height: 260,
    steps: [
      { caption: `Day ${day}: 1,000 requests, by topic.`, why: 'The topic is a tag each request already has. No model judged anything yet.', render: topicBars(false), data: { counts: d.counts } },
      { caption: `${judged} answers are picked by hash.`, why: 'Everyone has the same chance: morning or evening, loud topic or quiet one.', render: sample(false), data: { judged } },
      { caption: `The judge passes ${d.passed} of ${judged}.`, render: sample(true), data: { passed: d.passed, judged } },
      { caption: d.lowQuality ? 'The whole range is under the target. Quality is flagged.' : 'The range reaches the target. No flag for quality.',
        why: 'The range holds the true rates that fit these verdicts.', render: range, data: { range: `${pct(d.low)} to ${pct(d.high)}`, target: pct(target) },
        ask: { q: `${d.passed} of ${judged} passed, and the target is ${pct(target)}. Will this day be flagged?`, choices: ['yes', 'no'], accept: d.lowQuality ? 'yes' : 'no', reveal: `The range goes from ${pct(d.low)} to ${pct(d.high)}. A flag needs all of it to be under ${pct(target)}.` } },
      { caption: 'Now the inputs: today against the first week.', why: 'This uses all 1,000 requests, and no judge.', render: topicBars(true), data: { shares: Object.fromEntries(TOPICS.map((t) => [t, `${pct(was(t))} → ${pct(share(t))}`])) } },
      { caption: d.drifted ? `Most of the drift comes from ${worst}.` : 'Every topic adds almost nothing.', why: '(new share − old share) × ln(new share ÷ old share), for each topic.', render: parts, data: { parts: Object.fromEntries(TOPICS.map((t) => [t, d.parts[t].toFixed(3)])), drift: d.psi.toFixed(3) } },
      { caption: 'Two signals, one next step.', render: action, data: { advice: d.advice || 'nothing to do' } },
    ],
  };
}

if (!customElements.get('drift-desk')) customElements.define('drift-desk', DriftDesk);
window.LA.flows.register('one-day-watched', oneDayWatched);
