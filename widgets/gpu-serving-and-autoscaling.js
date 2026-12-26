// "GPU serving and autoscaling" lesson: the <scale-lab> and the flow "one-rush".
// The simulated hour is copied from code/_lib/scale_desk.py. If that file changes, change this copy too.
// No model and no GPU: everything is computed from what the reader chose.

/* ---------- the simulated hour (copied) ---------- */

const SEATS = 16, SECONDS = 20, TOKENS = 500, ONE_GPU = 400, SHARE = 0.8, PER_GPU = 5;
const LOOK = 15, WINDOW = 300, HOUR = 3600, QUIET = 0.6, RUSH = 3.0, HIGH = 8;

const rateAt = (t) => (t >= 600 && t < 2400 ? RUSH : QUIET);
const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const askTokens = (rate) => Math.ceil(rate / (ONE_GPU * SHARE) - 1e-9);
const askQueue = (waiting) => Math.ceil(waiting / PER_GPU);

const POLICIES = {
  both: (seen, low, high) => clamp(Math.max(askTokens(seen.tokensIn), askQueue(seen.waiting)), low, high),
  queue: (seen, low, high) => clamp(askQueue(seen.waiting), low, high),
  tokensIn: (seen, low, high) => clamp(askTokens(seen.tokensIn), low, high),
  tokensOut: (seen, low, high) => clamp(askTokens(seen.tokensOut), low, high),
  fixed: (seen, low) => low,
};

function settle(have, asks) {
  const last = asks[asks.length - 1];
  return last >= have ? last : Math.min(have, Math.max(...asks));
}

function run({ signal, low, cold, high = HIGH }) {
  const policy = POLICIES[signal];
  let gpus = Array(low).fill(0);
  const queue = [], busy = [], waits = [], came = Array(HOUR).fill(0), minutes = [];
  let first = 0, done = 0; // queue[first] is next in line, busy[done] ends next
  let asks = [], owed = 0, paid = 0, moves = 0;
  for (let t = 0; t < HOUR; t += 1) {
    while (done < busy.length && busy[done] <= t) done += 1;
    owed += rateAt(t);
    while (owed >= 1 - 1e-9) { owed -= 1; queue.push(t); came[t] += 1; }
    let ready = gpus.filter((g) => g <= t).length;
    while (first < queue.length && busy.length - done < ready * SEATS) {
      waits.push(t - queue[first]);
      first += 1;
      busy.push(t + SECONDS);
    }
    if (t % LOOK === 0) {
      let sum = 0;
      for (let s = t - 59; s <= t; s += 1) sum += came[s] ?? 0;
      const seen = { waiting: queue.length - first, tokensIn: t >= 60 ? (sum * TOKENS) / 60 : QUIET * TOKENS, tokensOut: ((busy.length - done) * TOKENS) / SECONDS };
      asks.push([t, policy(seen, low, high)]);
      asks = asks.filter(([at]) => at > t - WINDOW);
      const target = settle(gpus.length, asks.map(([, a]) => a));
      if (target !== gpus.length) moves += 1;
      gpus = [...gpus.slice(0, target), ...Array(Math.max(0, target - gpus.length)).fill(t + cold)];
      ready = gpus.filter((g) => g <= t).length;
    }
    paid += gpus.length;
    if (t % 60 === 0) minutes.push({ minute: t / 60, waiting: queue.length - first, ready, have: gpus.length });
  }
  for (; first < queue.length; first += 1) waits.push(HOUR - queue[first]);
  waits.sort((a, b) => a - b);
  return {
    p95: waits[Math.max(1, Math.ceil((95 * waits.length) / 100)) - 1],
    longest: waits[waits.length - 1],
    late: waits.filter((w) => w > 10).length / waits.length,
    gpuMinutes: paid / 60, moves, minutes,
  };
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
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const enough = (gpus) => gpus * ONE_GPU >= RUSH * TOKENS; // can this many keep up with the rush?
const span = (s) => (s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`);

const SIGNALS = { both: 'queue + tokens in', queue: 'queue only', tokensIn: 'tokens in only', tokensOut: 'tokens out only', fixed: 'none: a fixed number' };
const STARTS = { 60: '1 min', 350: '5 min 50 s', 921: '15 min 21 s' };
const DEFAULT = { signal: 'both', low: 1, cold: 350 };

/* ---------- <scale-lab> ---------- */

const CSS = `
.part > scale-lab { max-width: var(--wide); clear: right; }
scale-lab { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
scale-lab section { padding: var(--box); }
scale-lab section + section { border-top: 1px solid var(--line); }
scale-lab p { margin: 0; }
scale-lab .sl-group + .sl-group { margin-top: 1rem; }
scale-lab .sl-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
scale-lab .sl-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
scale-lab .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 0 0 1px var(--text); }
scale-lab .sl-facts { display: grid; grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr)); gap: .8rem 1.25rem; margin: 0 0 1.25rem; }
scale-lab .sl-facts div { min-width: 0; }
scale-lab .sl-facts dt { color: var(--muted); font-size: .875rem; line-height: 1.4; }
scale-lab .sl-facts dd { margin: 0; font: 600 1.125rem/1.5 var(--mono); }
scale-lab .sl-plot { display: block; width: 100%; height: 92px; border-bottom: 1px solid var(--line); background: var(--bg); }
scale-lab .sl-plot + .sl-label { margin-top: 1rem; }
scale-lab .sl-rush { fill: var(--text); opacity: .06; }
scale-lab .sl-wait { fill: var(--bad); opacity: .75; }
scale-lab .sl-ready { fill: var(--ok); opacity: .6; }
scale-lab .sl-have { fill: none; stroke: var(--text); stroke-width: 1.5; stroke-dasharray: 5 3; vector-effect: non-scaling-stroke; }
scale-lab .sl-axis { position: relative; height: 1.5rem; color: var(--muted); font-size: .8125rem; line-height: 1.5rem; }
scale-lab .sl-axis span { position: absolute; white-space: nowrap; }
scale-lab .sl-say { margin-top: .8rem; line-height: 1.6; }
.ft.sl-bad { fill: var(--bad); }
.fb.sl-start { stroke-dasharray: 5 4; }`;

const sentence = (state, r) => {
  const rush = r.minutes.slice(11, 40);
  const peak = Math.max(...r.minutes.map((m) => m.waiting));
  if (peak === 0) return 'Nobody waits, at least not at any full minute.';
  const top = rush.findIndex((m, i) => i > 0 && m.ready < rush[i - 1].ready);
  if (top > 0) return `In minute ${rush[top].minute}, during the rush, GPUs were given back: ${rush[top - 1].ready} were ready, then ${rush[top].ready}. ${enough(rush[top].ready) ? 'That is still enough.' : 'That is too few, and the line grows again.'}`;
  if (state.signal === 'fixed') return `${plural(state.low, 'GPU')} cannot keep up with the rush. The line grows until minute 40.`;
  return `At the worst full minute ${peak} requests were waiting.`;
};

class ScaleLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('scale-lab-css')) document.head.append(h('style', { id: 'scale-lab-css' }, CSS));
    this.state = { ...DEFAULT };
    this.picks = [];
    const group = (label, field, options, cast = (x) => x) => h('div', { class: 'sl-group' },
      h('span', { class: 'sl-label' }, label),
      h('div', { class: 'sl-buttons', role: 'group', 'aria-label': label }, ...options.map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = cast(value); this.changed(); } }, text);
        this.picks.push(() => b.setAttribute('aria-pressed', String(this.state[field] === cast(value))));
        return b;
      })));
    this.facts = h('dl', { class: 'sl-facts' });
    this.waitLabel = h('p', { class: 'sl-label' });
    this.gpuLabel = h('p', { class: 'sl-label' }, 'GPUs: filled = ready to answer, dashed line = paid for (top = 8)');
    this.waitPlot = svg('svg', { class: 'sl-plot', viewBox: '0 0 60 100', preserveAspectRatio: 'none', role: 'img' });
    this.gpuPlot = svg('svg', { class: 'sl-plot', viewBox: '0 0 60 100', preserveAspectRatio: 'none', role: 'img' });
    this.say = h('p', { class: 'sl-say', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Your settings' },
        group('The autoscaler looks at', 'signal', Object.entries(SIGNALS)),
        group('GPUs it always keeps', 'low', [1, 2, 3, 4, 5, 6].map((n) => [n, String(n)]), Number),
        group('Time until a new GPU answers', 'cold', Object.entries(STARTS), Number),
        h('div', { class: 'sl-group' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = { ...DEFAULT }; this.changed(); } }, 'Reset'))),
      h('section', { 'aria-label': 'The simulated hour' },
        this.facts, this.waitLabel, this.waitPlot, this.gpuLabel, this.gpuPlot,
        h('div', { class: 'sl-axis', 'aria-hidden': 'true' },
          h('span', { style: 'left:0' }, '0'), h('span', { style: 'left:16.7%' }, '10: rush'),
          h('span', { style: 'left:66.7%' }, '40: calm'), h('span', { style: 'right:0' }, '60')),
        this.say));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.picks.forEach((sync) => sync());
    const r = run(this.state);
    const peak = Math.max(...r.minutes.map((m) => m.waiting));
    const fact = (name, value) => h('div', {}, h('dt', {}, name), h('dd', {}, value));
    this.facts.replaceChildren(
      fact('95 in 100 wait at most', span(r.p95)),
      fact('Wait longer than 10 s', `${Math.round(r.late * 100)}%`),
      fact('GPU minutes paid', String(Math.round(r.gpuMinutes))),
      fact('Times the number changed', String(r.moves)));
    // A step chart: each minute keeps its value for one unit of width.
    const steps = (key, top) => r.minutes.map((m) => { const y = 100 - (m[key] / top) * 94; return `L${m.minute} ${y} L${m.minute + 1} ${y}`; }).join(' ');
    const rush = () => svg('rect', { class: 'sl-rush', x: 10, y: 0, width: 30, height: 100 });
    this.waitLabel.textContent = `Requests waiting (highest: ${peak})`;
    this.waitPlot.setAttribute('aria-label', `Requests waiting in each minute. The highest is ${peak}.`);
    this.waitPlot.replaceChildren(rush(), svg('path', { class: 'sl-wait', d: `M0 100 ${steps('waiting', Math.max(peak, 1))} L60 100 Z` }));
    this.gpuPlot.setAttribute('aria-label', `GPUs in each minute. ${r.minutes[9].ready} ready in minute 9, ${r.minutes[25].ready} in minute 25, ${r.minutes[39].ready} in minute 39, ${r.minutes[59].ready} in minute 59.`);
    this.gpuPlot.replaceChildren(rush(), svg('path', { class: 'sl-ready', d: `M0 100 ${steps('ready', HIGH)} L60 100 Z` }), svg('path', { class: 'sl-have', d: steps('have', HIGH).replace('L', 'M') }));
    const said = sentence(this.state, r);
    if (this.say.textContent !== said) this.say.textContent = said;
  }
}

/* ---------- flow: one-rush ---------- */

function oneRush(input) {
  const state = input ? JSON.parse(input) : { ...DEFAULT };
  const { minutes } = run(state);
  const at = (n) => minutes[n];
  const grew = minutes.find((m) => m.minute > 10 && m.ready > at(9).ready);
  const empty = minutes.find((m) => m.minute > (grew ? grew.minute : 11) && m.waiting === 0);
  const fell = minutes.find((m) => m.minute > 11 && m.minute < 40 && m.ready < at(m.minute - 1).ready);
  const picks = [
    [9, 'Quiet. Requests come at 0.6 a second.', 'One GPU can do 0.8 a second.'],
    [12, 'The rush: 3 requests a second.', at(12).have > at(12).ready ? `${at(12).have - at(12).ready} new GPUs are ordered and paid. They cannot answer yet.` : 'No new GPU was ordered.'],
    grew && grew.minute < 40 && [grew.minute, `${plural(grew.ready, 'GPU')} can answer now.`, `They start with ${grew.waiting} requests in line.`],
    fell && (enough(fell.ready)
      ? [fell.minute, `Still the rush. The spare GPUs go back, ${plural(fell.ready, 'GPU')} stay.`, 'The tokens that come in still ask for them.']
      : [fell.minute, `Still the rush, and only ${plural(fell.ready, 'GPU')} left.`, 'The signal went quiet, so the autoscaler gave GPUs back.']),
    empty && empty.minute < 40 && [empty.minute, 'The line is empty.', `${plural(empty.ready, 'GPU')} ready, and the rush goes on.`],
    [39, 'The last minute of the rush.', ''],
    [41, 'Calm again, at 0.6 a second.', at(41).have > state.low ? 'The autoscaler waits before it gives GPUs back.' : ''],
    [59, 'The end of the hour.', ''],
  ].filter(Boolean).sort((a, b) => a[0] - b[0]).filter((p, i, all) => i === 0 || p[0] !== all[i - 1][0]);

  const draw = (m) => (layer, api) => {
    const { narrow } = api;
    const wide = narrow ? 336 : 696;
    api.text('clock', 12, 26, `minute ${m.minute}`, { muted: true });
    const rush = m.minute >= 10 && m.minute < 40;
    api.text('rate', wide + 12, 26, rush ? '3 requests a second' : '0.6 requests a second', { anchor: 'end', on: rush });
    api.box('line', 12, 44, narrow ? 336 : 200, 56, `${m.waiting} waiting`, { on: m.waiting > 0, k: 'minute' });
    const left = narrow ? 12 : 252, top = narrow ? 134 : 44, w = narrow ? 78 : 108, gap = narrow ? 8 : 8;
    for (let i = 0; i < Math.max(m.have, 1); i += 1) {
      const ok = i < m.ready;
      api.box(`gpu-${i}`, left + (i % 4) * (w + gap), top + Math.floor(i / 4) * 66, w, 56, ok ? 'GPU' : 'GPU', { sub: ok ? 'ready' : 'starting', on: ok, dim: !ok, cls: ok ? '' : 'sl-start', k: 'minute' });
    }
    api.text('paid', left, top + 156, `${m.have} paid, ${m.ready} ready`, { muted: m.have === m.ready, cls: m.have > m.ready ? 'sl-bad' : '' });
  };
  return {
    height: 230,
    steps: picks.map(([n, caption, why], i) => ({
      caption, why: why || undefined, render: draw(at(n)), data: { minute: at(n) },
      ask: i === 1 ? { q: 'Two minutes into the rush: how many GPUs can answer?', kind: 'number', accept: at(12).ready,
        reveal: `${at(12).ready}. A new GPU needs ${span(state.cold)} from the order to the first answer.` } : undefined,
    })),
  };
}

if (!customElements.get('scale-lab')) customElements.define('scale-lab', ScaleLab);
window.LA.flows.register('one-rush', oneRush);
