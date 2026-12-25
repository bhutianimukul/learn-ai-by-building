// "Errors, timeouts and retries" lesson: the <retry-storm> and the flow "one-client".
// EVERYTHING HERE IS SIMULATED: pretend clients, a pretend server, a virtual clock. No request is sent and nothing sleeps.
// rng, waitAfter and simulate are a port of Rng, delay() and storm() in code/_lib/fault_server.py. That file is the
// reference: if it changes, change this copy too. The arithmetic keeps Python's exact form, so the floats agree.

/* ---------- the simulation (ported) ---------- */

const START = { clients: 100, perSecond: 20, maxAttempts: 3, base: 1, cap: 8, outage: 0, jitter: 'none', seed: 1 };

/** mulberry32: the same numbers as Rng in Python, from the same seed. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const JITTERS = {
  none: ['None', 'Every client waits exactly the ceiling: the first wait, doubled after each failure, up to the longest wait.'],
  full: ['Full', 'A random time from zero to the ceiling.'],
  equal: ['Equal', 'Half of the ceiling is fixed. The other half is random.'],
  sdk: ['SDK style', 'A random time from 75% to 100% of the ceiling.'],
  decorrelated: ['Decorrelated', 'A random time from the first wait to 3 times this client’s last wait, up to the longest wait.'],
};

/** The wait after `failures` failures in a row, from one random number `u`. No jitter uses no random number. */
function waitAfter({ jitter, base, cap }, failures, random, previous) {
  if (jitter === 'decorrelated') {
    const u = random();
    const high = (previous || base) * 3;
    return { ceiling: Math.min(cap, high), high, u, wait: Math.min(cap, base + (high - base) * u) };
  }
  const ceiling = Math.min(cap, base * 2 ** (failures - 1));
  if (jitter === 'none') return { ceiling, u: null, wait: ceiling };
  const u = random();
  const wait = { full: () => 0 + (ceiling - 0) * u, equal: () => ceiling / 2 + (0 + (ceiling / 2 - 0) * u), sdk: () => ceiling * (1 - 0.25 * u) }[jitter]();
  return { ceiling, u, wait };
}

const tenthOf = (t) => Math.floor(Math.round(t * 1000) / 100);

/** One run. Events come out in the order they happen: by time, then by client number. */
function simulate(s) {
  const random = rng(s.seed);
  const queue = Array.from({ length: s.clients }, (_, i) => ({ t: 0, c: s.clients - 1 - i, attempt: 1 })); // the next event is at the end
  const later = (a, b) => a.t > b.t || (a.t === b.t && a.c > b.c);
  const previous = [];
  const events = [];
  let [tokens, last, ok, gaveUp, doneAt] = [s.perSecond, 0, 0, 0, null];
  while (queue.length) {
    const e = queue.pop();
    tokens = Math.min(s.perSecond, tokens + (e.t - last) * s.perSecond);
    last = e.t;
    e.room = tokens; // what the bucket holds just before the decision
    e.accepted = e.t >= s.outage && tokens >= 1;
    events.push(e);
    if (e.accepted) {
      tokens -= 1;
      ok += 1;
      doneAt = e.t;
    } else if (e.attempt >= s.maxAttempts) gaveUp += 1;
    else {
      e.pause = waitAfter(s, e.attempt, random, previous[e.c]);
      e.before = previous[e.c] ?? null;
      previous[e.c] = e.pause.wait;
      const next = { t: e.t + e.pause.wait, c: e.c, attempt: e.attempt + 1 };
      let [lo, hi] = [0, queue.length];
      while (lo < hi) { const mid = (lo + hi) >> 1; if (later(queue[mid], next)) lo = mid + 1; else hi = mid; }
      queue.splice(lo, 0, next);
    }
  }
  const retries = new Map();
  for (const e of events) if (e.attempt > 1) retries.set(tenthOf(e.t), (retries.get(tenthOf(e.t)) ?? 0) + 1);
  return { sent: events.length, ok, gaveUp, doneAt, retryPeak: Math.max(0, ...retries.values()), events };
}

/** The client that was answered last, or client 0 when nobody was. Each attempt also says how many got in ahead at the same moment. */
function storyOf(s) {
  const { events, ok } = simulate(s);
  const winners = events.filter((e) => e.accepted);
  const lastTime = winners.at(-1)?.t;
  const client = winners.length ? Math.max(...winners.filter((e) => e.t === lastTime).map((e) => e.c)) : 0;
  const attempts = events.filter((e) => e.c === client).map((e) => ({ ...e, ahead: events.filter((o) => o.t === e.t && o.c < e.c).length }));
  return { client, ok, attempts };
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
const svg = (tag, attrs = {}, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
/** Seconds with at most two decimals. */
const secs = (x) => (x > 0 && x < 0.005 ? 'under 0.01' : String(+x.toFixed(2)));
const exact = (x) => +x.toFixed(4);

/* ---------- <retry-storm> ---------- */

const FIELDS = {
  maxAttempts: { label: 'Attempts each (the first try counts)', min: 1, max: 8, step: 1 },
  clients: { label: 'Clients that fail together', min: 10, max: 500, step: 1 },
  perSecond: { label: 'Server takes, per second', min: 5, max: 100, step: 1 },
  base: { label: 'First wait, seconds', min: 0.25, max: 4, step: 0.25, more: true },
  cap: { label: 'Longest wait, seconds', min: 1, max: 60, step: 1, more: true },
  outage: { label: 'Server is down for the first, seconds', min: 0, max: 30, step: 1, more: true },
  seed: { label: 'Seed', min: 0, max: 999999, step: 1, more: true },
};
const MAX_BARS = 160;

const CSS = `
.part > retry-storm { max-width: var(--wide); clear: right; }
retry-storm { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
retry-storm :is(p, dl, dd) { margin: 0; }
retry-storm section { padding: var(--box); }
retry-storm section + section { border-top: 1px solid var(--line); }
retry-storm .rs-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
retry-storm .rs-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
retry-storm .rs-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
retry-storm .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
retry-storm .rs-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: 1rem 1.5rem; align-items: end; margin-top: 1.1rem; }
retry-storm input[type=number] { width: 100%; max-width: 9rem; }
retry-storm input[aria-invalid=true] { border-color: var(--bad); }
retry-storm details { margin-top: 1.1rem; }
retry-storm .rs-wrong { margin-top: .75rem; color: var(--bad); font-size: .875rem; line-height: 1.5; }
retry-storm .rs-wrong:empty { display: none; }
retry-storm .rs-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem 1.5rem; margin-top: 1.1rem; }
retry-storm .rs-check { display: inline-flex; align-items: center; gap: .5rem; min-height: 2.75rem; cursor: pointer; }
retry-storm .rs-check input { width: 1.1rem; height: 1.1rem; margin: 0; }
retry-storm .rs-check:has(:disabled) { color: var(--muted); cursor: default; }
retry-storm .rs-chart + .rs-chart { margin-top: 1rem; }
retry-storm .rs-chart svg { display: block; width: 100%; height: 170px; touch-action: pan-y; }
retry-storm .rs-chart svg text { fill: var(--muted); font: 400 12px var(--sans); }
retry-storm .rs-axis { stroke: var(--control); }
retry-storm .rs-took { fill: var(--ok); }
retry-storm .rs-hatch { stroke: var(--bad); stroke-width: 2; }
retry-storm .rs-refused { stroke: var(--bad); stroke-width: .5; }
retry-storm .rs-quiet :is(.rs-took, .rs-refused) { opacity: .5; }
retry-storm .rs-room { stroke: var(--text); stroke-dasharray: 5 4; }
retry-storm .rs-now { fill: none; stroke: var(--text); }
retry-storm .rs-legend { display: flex; flex-wrap: wrap; gap: .3rem 1.25rem; margin-top: .75rem; font-size: .875rem; line-height: 1.5; }
retry-storm .rs-legend span { display: inline-flex; align-items: center; gap: .45rem; }
retry-storm .rs-legend i { flex: none; width: .9rem; height: .9rem; border: 1px solid var(--bad); background: repeating-linear-gradient(45deg, var(--bad) 0 2px, transparent 2px 5px); }
retry-storm .rs-legend i.took { border-color: var(--ok); background: var(--ok); }
retry-storm .rs-legend i.room { width: 1.4rem; height: 0; border: 0; border-top: 1px dashed var(--text); background: none; }
retry-storm .rs-look { margin-top: 1.1rem; }
retry-storm .rs-look input { display: block; width: 100%; min-height: 1.75rem; margin: 0; }
retry-storm .rs-look p { min-height: 3em; font-variant-numeric: tabular-nums; line-height: 1.5; }
retry-storm dl { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 1rem 1.25rem; }
retry-storm dl > div { display: flex; flex-direction: column; justify-content: space-between; gap: .3rem; }
retry-storm dt { color: var(--muted); font-size: .8125rem; line-height: 1.4; }
retry-storm dd { font-variant-numeric: tabular-nums; line-height: 1.4; }
retry-storm dd b { display: block; font-size: 1.25rem; font-weight: 600; }
retry-storm dd span { color: var(--muted); font-size: .8125rem; }
@container (max-width: 640px) {
  retry-storm .rs-fields { grid-template-columns: minmax(0, 1fr); }
  retry-storm .rs-fields > div { display: grid; grid-template-columns: minmax(0, 1fr) 6.5rem; gap: 1rem; align-items: center; }
  retry-storm .rs-fields .rs-label { margin: 0; }
  retry-storm dl { grid-template-columns: minmax(0, 1fr); gap: 0; }
  retry-storm dl > div { flex-direction: row; align-items: center; gap: 1rem; padding: .55rem 0; border-top: 1px solid var(--line); }
  retry-storm dl > div:first-child { border-top: 0; }
  retry-storm dd { flex: none; text-align: right; }
}
.rs-gauge { fill: none; stroke: var(--control); } .rs-fill { fill: var(--ok); }
.rs-line { stroke: var(--control); } .rs-wait { stroke: var(--accent); stroke-width: 5; }
.ft.rs-bad { fill: var(--bad); } .ft.rs-ok { fill: var(--ok); } .fa.rs-bad { stroke: var(--bad); } .fa.rs-ok { stroke: var(--ok); }`;
if (!document.getElementById('retry-storm-css')) document.head.append(h('style', { id: 'retry-storm-css' }, CSS));

/** Counts for each bar: [answered, refused]. A bar is `size` tenths of a second. */
function barsOf(events, size) {
  const bars = new Map();
  for (const e of events) {
    const i = Math.floor(tenthOf(e.t) / size);
    if (!bars.has(i)) bars.set(i, [0, 0]);
    bars.get(i)[e.accepted ? 0 : 1] += 1;
  }
  return bars;
}
/** The time range of the picture, in tenths, and how many tenths one bar holds. One, unless the run is long. */
function scaleFor(runs) {
  const span = Math.max(40, ...runs.map((r) => tenthOf(r.events.at(-1).t) + 1));
  const size = [1, 2, 5, 10, 20, 50].find((n) => span / n <= MAX_BARS);
  return { size, count: Math.ceil(span / size) };
}

class RetryStorm extends HTMLElement {
  connectedCallback() {
    if (this.state) { this.watch.observe(this.charts); return; }
    this.state = { ...START };
    this.compare = true;
    const uid = `rs-${Math.random().toString(36).slice(2, 8)}`;
    this.uid = uid;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const button = (label, onclick, cls = 'btn') => h('button', { type: 'button', class: cls, onclick }, label);

    this.wrong = h('p', { class: 'rs-wrong', id: `${uid}-wrong`, role: 'status' });
    this.fields = {};
    const field = ([name, f]) => {
      const id = `${uid}-${name}`;
      const input = h('input', { type: 'number', id, min: f.min, max: f.max, step: f.step, inputmode: f.step < 1 ? 'decimal' : 'numeric',
        'aria-describedby': this.wrong.id, oninput: () => this.typed() });
      this.fields[name] = input;
      return h('div', {}, h('label', { class: 'rs-label', for: id }, f.label), input);
    };
    const fields = Object.entries(FIELDS);
    this.jitters = Object.entries(JITTERS).map(([value, [label]]) => {
      const b = button(label, () => this.set({ jitter: value }));
      b.jitter = value;
      return b;
    });
    this.about = h('p', { class: 'rs-note', style: 'margin-top:.5rem' });
    this.box = h('input', { type: 'checkbox', onchange: () => { this.compare = this.box.checked; this.draw(); } });
    this.box.checked = true;

    this.charts = h('div');
    this.legend = h('div', { class: 'rs-legend' });
    this.roomNote = h('p', { class: 'rs-note', style: 'margin-top:.5rem' });
    this.slider = h('input', { type: 'range', id: `${uid}-look`, min: 0, step: 1, value: 0, oninput: () => { this.at = this.filled[Number(this.slider.value)]; this.look(); } });
    this.readout = h('p');
    this.numbers = h('dl');
    this.said = h('p', { class: 'sr-only', role: 'status' });
    this.seedNote = h('p', { class: 'rs-note' });

    this.append(
      h('section', { 'aria-label': 'Settings' },
        h('p', { class: 'rs-note', style: 'margin-bottom:1rem' }, 'Simulated: pretend clients, a pretend server, a virtual clock. No request is sent anywhere.'),
        h('span', { class: 'rs-label' }, 'Jitter'),
        h('div', { class: 'rs-buttons', role: 'group', 'aria-label': 'Jitter' }, ...this.jitters),
        this.about,
        h('div', { class: 'rs-fields' }, ...fields.filter(([, f]) => !f.more).map(field)),
        h('details', {}, h('summary', {}, 'More settings: waits, a server that is down, seed'), h('div', { class: 'rs-fields' }, ...fields.filter(([, f]) => f.more).map(field))),
        this.wrong,
        h('div', { class: 'rs-foot' }, h('label', { class: 'rs-check' }, this.box, 'Compare with no jitter'), button('Reset', () => this.set({ ...START }), 'btn ghost'))),
      h('section', { 'aria-label': 'Requests over time' },
        this.charts, this.legend, this.roomNote,
        h('div', { class: 'rs-look' }, h('label', { class: 'rs-label', for: `${uid}-look` }, 'Read one bar: move this, or point at the picture'), this.slider, this.readout)),
      h('section', { 'aria-label': 'Totals' },
        this.numbers, this.said,
        h('div', { class: 'rs-foot' }, this.seedNote, button('Next seed', () => this.set({ seed: (this.state.seed + 1) % (FIELDS.seed.max + 1) })))));
    this.watch = new ResizeObserver(() => { if (this.charts.clientWidth !== this.drawnAt) this.paint(); });
    this.watch.observe(this.charts);
    this.sync();
    this.draw();
  }

  disconnectedCallback() { this.watch?.disconnect(); }

  /** The settings of the last valid run, for the flow. */
  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  /** A change from a button: every field shows the state again. */
  set(change) {
    Object.assign(this.state, change);
    this.sync();
    this.changed();
  }

  sync() { for (const [name, input] of Object.entries(this.fields)) input.value = this.state[name]; this.validate(); }

  /** Marks the fields that cannot be used, and says why. Returns true when all of them can. */
  validate() {
    const bad = Object.entries(this.fields).filter(([, input]) => {
      const wrong = input.value === '' || !input.validity.valid;
      input.setAttribute('aria-invalid', String(wrong));
      return wrong;
    });
    this.wrong.textContent = bad.length
      ? `${bad.map(([name]) => { const f = FIELDS[name]; return `${f.label}: ${f.step < 1 ? `a multiple of ${f.step}` : 'a whole number'} from ${f.min} to ${f.max}.`; }).join(' ')} Until then, the results below are for the last settings that worked.`
      : '';
    return !bad.length;
  }

  typed() {
    if (!this.validate()) return;
    for (const [name, input] of Object.entries(this.fields)) this.state[name] = Number(input.value);
    this.changed();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const s = this.state;
    const plain = s.jitter === 'none';
    this.jitters.forEach((b) => b.setAttribute('aria-pressed', String(b.jitter === s.jitter)));
    this.about.textContent = JITTERS[s.jitter][1];
    this.box.disabled = plain;
    const mine = simulate(s);
    const other = this.compare && !plain ? simulate({ ...s, jitter: 'none' }) : null;
    const name = plain ? 'No jitter' : `${JITTERS[s.jitter][0]} jitter`;
    this.runs = [...(other ? [{ ...other, title: 'The same clients, no jitter', name: 'No jitter', quiet: true }] : []), { ...mine, title: name, name }];
    this.scale = scaleFor(this.runs);
    this.runs.forEach((r) => { r.bars = barsOf(r.events, this.scale.size); });
    this.filled = [...new Set(this.runs.flatMap((r) => [...r.bars.keys()]))].sort((a, b) => a - b);
    this.at = this.filled[0];
    this.slider.max = this.filled.length - 1;

    const width = this.scale.size / 10;
    const long = `${width === 0.1 ? 'one tenth of a second' : width === 1 ? 'one second' : `${width} seconds`}`;
    const gain = +(s.perSecond * width).toFixed(2);
    this.legend.replaceChildren(
      h('span', {}, h('i', { class: 'took' }), 'answered (solid, below)'),
      h('span', {}, h('i'), 'refused (striped, above)'),
      h('span', {}, h('i', { class: 'room' }), 'room gained in one bar'));
    this.roomNote.textContent = `One bar is ${long}. In that time the server gains room for ${gain} more. It can save up one second’s worth, ${s.perSecond}, so after a quiet second it answers ${s.perSecond} at once.`;

    const when = (r) => (r.doneAt == null ? 'never' : `${r.doneAt.toFixed(1)} s`);
    const rows = [['answered', (r) => r.ok], ['gave up', (r) => r.gaveUp], ['requests sent', (r) => r.sent], ['last answer at', when], ['most retries in one tenth of a second', (r) => r.retryPeak]];
    this.numbers.replaceChildren(...rows.map(([label, get]) => h('div', {}, h('dt', {}, label), h('dd', {}, h('b', {}, String(get(mine))), other ? h('span', {}, `no jitter: ${get(other)}`) : null))));
    this.said.textContent = `${name}: ${mine.ok} of ${s.clients} answered, ${mine.gaveUp} gave up, ${mine.sent} requests sent.`;
    this.seedNote.textContent = plain ? `Seed ${s.seed}. With no jitter nothing is random, so the seed changes nothing.` : `Seed ${s.seed}. Another seed gives another draw. Try three.`;
    this.paint();
  }

  /** The pictures, at the width of the box. */
  paint() {
    const W = this.charts.clientWidth;
    this.drawnAt = W;
    if (!W) return;
    const [H, left, top, foot] = [170, 34, 14, 24];
    const { size, count } = this.scale;
    const high = Math.max(...this.runs.flatMap((r) => [...r.bars.values()].map(([a, b]) => a + b)));
    const step = (W - left - 2) / count;
    const y = (n) => H - foot - (n / high) * (H - foot - top);
    const perBar = (this.state.perSecond * size) / 10;
    const tick = [0.5, 1, 2, 5, 10, 20, 50, 100].find((n) => (n * 10 / size) * step >= 44) ?? 100;
    this.marks = [];
    this.charts.replaceChildren(...this.runs.map((r, k) => {
      const hatch = `${this.uid}-hatch-${k}`;
      const pattern = svg('pattern', { id: hatch, width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
      pattern.append(svg('line', { class: 'rs-hatch', x1: 0, y1: 0, x2: 0, y2: 5 }));
      const defs = svg('defs');
      defs.append(pattern);
      const pic = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `${r.title}. Requests over time: ${r.sent} in all, ${r.ok} answered. The slider below reads each bar.` });
      pic.append(defs, svg('text', { x: left - 6, y: y(high) + 4, 'text-anchor': 'end' }, high), svg('text', { x: left - 6, y: y(0) + 4, 'text-anchor': 'end' }, 0));
      for (const [i, [took, refused]] of r.bars) {
        const [x, w] = [left + i * step, step > 3 ? step - 1 : Math.max(step, 1)];
        if (took) pic.append(svg('rect', { class: 'rs-took', x, y: y(took), width: w, height: y(0) - y(took) }));
        if (refused) pic.append(svg('rect', { class: 'rs-refused', fill: `url(#${hatch})`, x, y: y(took + refused), width: w, height: y(took) - y(took + refused) }));
      }
      pic.append(svg('line', { class: 'rs-axis', x1: left, x2: W, y1: y(0), y2: y(0) }));
      if (perBar <= high) pic.append(svg('line', { class: 'rs-room', x1: left, x2: W, y1: y(perBar), y2: y(perBar) }));
      for (let t = 0; (t * 10) / size < count; t += tick) {
        const x = left + ((t * 10) / size) * step;
        pic.append(svg('line', { class: 'rs-axis', x1: x, x2: x, y1: y(0), y2: y(0) + 4 }), svg('text', { x, y: H - 6, 'text-anchor': t ? 'middle' : 'start' }, `${t} s`));
      }
      const mark = svg('rect', { class: 'rs-now', y: top - 4, height: y(0) - top + 4, width: Math.max(step, 4) + 2 });
      mark.place = (i) => mark.setAttribute('x', left + i * step - 1.5);
      this.marks.push(mark);
      pic.append(mark);
      const point = (e) => {
        const i = (e.clientX - pic.getBoundingClientRect().left - left) / step - 0.5;
        const near = this.filled.reduce((best, f) => (Math.abs(f - i) < Math.abs(best - i) ? f : best));
        if (near !== this.at) { this.at = near; this.look(); }
      };
      for (const type of ['pointermove', 'pointerdown']) pic.addEventListener(type, point);
      return h('div', { class: `rs-chart${r.quiet ? ' rs-quiet' : ''}` }, h('span', { class: 'rs-label' }, r.title), pic);
    }));
    this.look();
  }

  /** Says what is in the chosen bar, and marks it in each picture. */
  look() {
    const { size } = this.scale;
    const count = (r) => { const [took, refused] = r.bars.get(this.at) ?? [0, 0]; return took + refused ? `${plural(took + refused, 'request')}, ${took} answered, ${refused} refused` : 'no requests'; };
    const [from, to] = [this.at, this.at + 1].map((i) => ((i * size) / 10).toFixed(1));
    const text = `${from} s to ${to} s. ${this.runs.map((r) => (this.runs.length > 1 ? `${r.name}: ${count(r)}.` : `${count(r)}.`)).join(' ')}`;
    this.readout.textContent = text;
    this.slider.value = this.filled.indexOf(this.at);
    this.slider.setAttribute('aria-valuetext', text);
    this.marks?.forEach((m) => m.place(this.at));
  }
}

/* ---------- flow: one-client ---------- */

function oneClient(input) {
  const s = input ? JSON.parse(input) : START;
  const { client, ok, attempts } = storyOf(s);
  const end = Math.max(attempts.at(-1).t, 1);
  const spread = s.jitter === 'decorrelated';
  const last = attempts.length - 1;
  const waits = attempts.filter((a) => a.pause);
  const asked = waits[1] ?? waits[0]; // the question comes before the second wait, or before the only one

  /* ----- drawing: the client, the server with its bucket, and a time axis. Wide: side by side. Narrow: stacked. ----- */

  /** `upTo`: attempts drawn on the axis. `known`: whether the result of the last of them is known yet. */
  const scene = (api, upTo, { known = true, sub, room, waiting } = {}) => {
    const L = api.narrow
      ? { c: [90, 6, 180, 50], sv: [60, 136, 240, 88], ax: 282, x0: 24, x1: 336 }
      : { c: [10, 40, 170, 60], sv: [470, 20, 240, 100], ax: 192, x0: 24, x1: 696 };
    api.box('client', ...L.c, `client ${client}`, { sub, on: !!waiting, k: 'attempt' });
    const [sx, sy, sw, sh] = L.sv;
    api.h('rect', { 'data-id': 'server', class: 'fb', x: sx, y: sy, width: sw, height: sh, rx: 8 });
    api.text('server-name', sx + 14, sy + 24, 'simulated server');
    api.h('rect', { 'data-id': 'gauge', class: 'rs-gauge', x: sx + 14, y: sy + 36, width: sw - 28, height: 12, rx: 3 });
    if (room != null) api.h('rect', { 'data-id': 'fill', class: 'rs-fill', x: sx + 14, y: sy + 36, width: (room / s.perSecond) * (sw - 28), height: 12, rx: 3 });
    api.text('room', sx + 14, sy + 70, room == null ? 'room in the bucket' : `room: ${Math.floor(room * 100) / 100} of ${s.perSecond} requests`, { muted: room == null, k: 'tokens_in_bucket' });

    const at = (t) => L.x0 + (t / end) * (L.x1 - L.x0);
    api.h('line', { 'data-id': 'axis', class: 'rs-line', x1: L.x0, x2: L.x1, y1: L.ax, y2: L.ax });
    if (waiting) {
      const [a, b] = [at(waiting.t), at(waiting.t + waiting.pause.wait)];
      api.h('line', { 'data-id': 'wait', class: 'rs-wait', x1: a, x2: Math.max(b, a + 2), y1: L.ax, y2: L.ax });
      api.text('wait-label', Math.min(Math.max((a + b) / 2, L.x0 + 50), L.x1 - 50), L.ax - 18, `waits ${secs(waiting.pause.wait)} s`, { anchor: 'middle', k: 'wait' });
    }
    attempts.slice(0, upTo + 1).forEach((a, i) => {
      const sure = i < upTo || known;
      api.text(`mark-${i}`, at(a.t), L.ax + 6, sure ? (a.accepted ? '✓' : '✕') : '•', { anchor: 'middle', cls: sure ? (a.accepted ? 'rs-ok' : 'rs-bad') : '', k: i === upTo ? 'at' : null });
    });
    const now = at(attempts[upTo].t);
    if (now > L.x0 + 70) api.text('zero', L.x0 - 6, L.ax + 32, '0 s', { muted: true });
    api.text('now', Math.min(Math.max(now, L.x0 + 16), L.x1 - 16), L.ax + 32, `${secs(attempts[upTo].t)} s`, { anchor: 'middle', k: 'at' });
  };
  const trip = (api, back, label, cls) => {
    const o = { label, cls, k: back ? 'status' : 'attempt' };
    if (api.narrow) api.arrow('trip', 180, back ? 132 : 60, 180, back ? 60 : 132, { ...o, lx: 14, ly: 5, anchor: 'start' });
    else api.arrow('trip', back ? 464 : 186, 70, back ? 186 : 464, 70, o);
  };
  const range = (p) => (spread ? `from ${secs(s.base)} to ${secs(p.high)} s, never above ${s.cap} s` : '');

  /* ----- the steps ----- */

  const sent = (a, i) => ({
    caption: i ? `${secs(a.t)} s: attempt ${a.attempt} is sent.` : `0 s: client ${client} sends attempt 1.`,
    why: i ? '' : ok ? `Clients are numbered from 0. This one is the last of the ${ok} to get an answer.` : 'Clients are numbered from 0. With these settings nobody gets an answer, so this is the first one.',
    render: (layer, api) => { scene(api, i, { known: false, sub: `attempt ${a.attempt} of ${s.maxAttempts}` }); trip(api, false, `attempt ${a.attempt}`); },
    data: { attempt: a.attempt, at: exact(a.t) },
  });

  const answered = (a, i) => {
    const step = {
      render: (layer, api) => { scene(api, i, { room: a.room, sub: `attempt ${a.attempt} of ${s.maxAttempts}` }); trip(api, true, a.accepted ? '200' : '529 overloaded', a.accepted ? 'rs-ok' : 'rs-bad'); },
    };
    if (a.accepted) {
      step.caption = 'There is room. The server answers 200.';
      step.why = i ? `Answered on attempt ${a.attempt}, ${secs(a.t)} s after the first try.` : 'Answered on the first try.';
      step.data = { status: 200, tokens_in_bucket: exact(a.room) };
    } else {
      step.caption = a.t < s.outage ? `The server is down until ${s.outage} s. It answers 529, overloaded.`
        : a.ahead ? `No room: ${plural(a.ahead, 'request')} got here first, at the same moment. The answer is 529, overloaded.`
          : 'The bucket has room for less than one request. The answer is 529, overloaded.';
      step.why = 'Nothing was written and nothing is billed, in this simulation.';
      step.data = { status: 529, type: 'overloaded_error', tokens_in_bucket: exact(a.room) };
    }
    if (i === last && i > 0) {
      const [stop, again] = ['Return the error to the caller', 'Wait, then try again'];
      const final = a.attempt >= s.maxAttempts;
      step.ask = {
        q: `This is attempt ${a.attempt} of ${s.maxAttempts}. If it is refused, what does the wrapper do?`,
        choices: [again, stop, 'Send the same request twice at once'], accept: [final ? stop : again],
        reveal: final ? `The limit is ${s.maxAttempts} attempts, and this is the last one.` : `The limit is ${s.maxAttempts} attempts, so ${s.maxAttempts - a.attempt} would be left.`,
      };
    }
    return step;
  };

  const waiting = (a, i) => {
    const { pause } = a;
    const W = secs(pause.wait);
    const step = {
      caption: s.jitter === 'none' ? `No jitter: it waits exactly ${W} s, and so does every client refused for the ${['first', 'second', 'third'][i] ?? `${i + 1}th`} time.`
        : spread ? `A random time ${range(pause)}. This client’s draw: ${W} s.`
          : `Ceiling: ${secs(pause.ceiling)} s. This client’s draw: ${W} s.`,
      why: spread ? `A 529 is worth trying again. The range is the first wait to 3 × ${a.before == null ? 'the first wait, because there is no last wait yet' : `its last wait, ${secs(a.before)} s`}.`
        : `A 529 is worth trying again. Ceiling: ${s.base} × 2^${a.attempt - 1}, never above ${s.cap}.${{ sdk: ' SDK style takes 75% to 100% of it.', equal: ' Equal jitter keeps half of it fixed.' }[s.jitter] ?? ''}`,
      render: (layer, api) => {
        scene(api, i, { sub: 'waiting', waiting: a });
        const [x, y] = api.narrow ? [180, 84] : [325, 62];
        api.text('ceiling', x, y, `ceiling ${secs(pause.ceiling)} s`, { anchor: 'middle', k: 'ceiling' });
        api.text('draw', x, y + 24, pause.u == null ? 'no random number' : `random number ${pause.u.toFixed(2)}`, { anchor: 'middle', muted: true, k: 'draw' });
      },
      data: { failures: a.attempt, ceiling: exact(pause.ceiling), draw: pause.u == null ? 'none: no jitter' : exact(pause.u), wait: exact(pause.wait) },
    };
    if (a === asked) {
      const failed = `It has failed ${a.attempt === 1 ? 'once' : a.attempt === 2 ? 'twice' : `${a.attempt} times`}.`;
      step.ask = spread
        ? { q: `${failed} The next wait is drawn from ${s.base} s up to 3 times ${a.before == null ? `the first wait, ${s.base} s` : `its last wait, ${secs(a.before)} s`}, and never above ${s.cap} s. What is the longest it can be, in seconds?`,
          kind: 'number', accept: exact(pause.ceiling), tolerance: 0.02, reveal: `3 × ${secs(a.before ?? s.base)} = ${secs(pause.high)}, and never more than ${s.cap}. So ${secs(pause.ceiling)}.` }
        : { q: `${failed} First wait ${s.base} s, longest ${s.cap} s. What is the ceiling for this wait, in seconds?`,
          kind: 'number', accept: pause.ceiling, tolerance: 0.001, reveal: `${s.base} × 2^${a.attempt - 1} = ${s.base * 2 ** (a.attempt - 1)}, and never more than ${s.cap}. So ${pause.ceiling}.` };
    }
    return step;
  };

  const gaveUp = (a, i) => ({
    caption: `That was attempt ${a.attempt} of ${s.maxAttempts}. The wrapper stops and returns the error.`,
    why: 'The caller decides what the user sees. Another model or a queue is a decision for module 12.',
    render: (layer, api) => scene(api, i, { sub: 'gave up' }),
    data: { attempt: a.attempt, at: exact(a.t) },
  });

  return {
    height: 240,
    steps: attempts.flatMap((a, i) => [sent(a, i), answered(a, i), ...(a.pause ? [waiting(a, i)] : a.accepted ? [] : [gaveUp(a, i)])]),
  };
}

// On the author's machine only: the port still agrees with numbers printed by the Python file.
if (['localhost', '127.0.0.1'].includes(window.location?.hostname)) {
  const [a, b] = [rng(1), rng(42)];
  console.assert(a() === 0.6270739405881613 && a() === 0.002735721180215478 && b() === 0.6011037519201636, 'errors-and-retries: rng differs from fault_server.py');
  for (const [jitter, want] of [['none', '60,240,80'], ['full', '73,245,15'], ['sdk', '69,241,33']]) {
    const r = simulate({ ...START, jitter });
    console.assert([r.ok, r.sent, r.retryPeak].join() === want, `errors-and-retries: ${jitter} differs from fault_server.py`);
  }
}

if (!customElements.get('retry-storm')) customElements.define('retry-storm', RetryStorm);
window.LA.flows.register('one-client', oneClient);
