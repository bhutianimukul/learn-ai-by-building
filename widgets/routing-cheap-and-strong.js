// "Routing between cheap and strong models" lesson: the <router-bench> and the flow "route-requests".
// makeRequests, run and score are copied from code/_lib/router_desk.py and code/12-production/routing-cheap-and-strong.py.
// If those files change, change this copy too. A SIMULATION with invented pass rates. No model runs here.

/* ---------- the port ---------- */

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

function makeRequests({ n = 2000, seed = 1, sight = 60, catches = 80, alarm = 10 } = {}) {
  const draw = rng(seed);
  return Array.from({ length: n }, (_, id) => {
    const u = Array.from({ length: 7 }, draw);
    const hard = u[0] * u[0];
    const cheapOk = u[4] * 100 < 95 - 70 * hard;
    return { id, hard, guess: (sight / 100) * hard + (1 - sight / 100) * u[1], in: 1000 + Math.floor(2001 * u[2]), out: 100 + Math.floor(401 * u[3]),
      cheap: cheapOk, strong: u[5] * 100 < 97 - 12 * hard, accepted: u[6] * 100 >= (cheapOk ? alarm : catches) };
  });
}

const price = (row, model, prices) => (row.in * prices[model][0] + row.out * prices[model][1]) / 1e6;

function run(rows, policy, prices) {
  let [right, dollars, twice] = [0, 0, 0];
  for (const row of rows) {
    const calls = policy(row);
    right += row[calls.at(-1)];
    for (const model of calls) dollars += price(row, model, prices);
    twice += calls.length > 1;
  }
  return { right: right / rows.length, cost: dollars / rows.length, twice: twice / rows.length };
}

function score(rows, policy, prices) {
  const low = run(rows, () => ['cheap'], prices);
  const high = run(rows, () => ['strong'], prices);
  const mine = run(rows, policy, prices);
  return { ...mine, kept: (mine.right - low.right) / (high.right - low.right), saved: 1 - mine.cost / high.cost, low, high };
}

const router = (threshold) => (row) => (row.guess > threshold ? ['strong'] : ['cheap']);
const escalate = (row) => (row.accepted ? ['cheap'] : ['cheap', 'strong']);

const PAIRS = [
  { label: '$0.10 / $0.50 and $2 / $10', prices: { cheap: [0.1, 0.5], strong: [2, 10] } },
  { label: '$0.10 / $0.50 and $4 / $20', prices: { cheap: [0.1, 0.5], strong: [4, 20] } },
  { label: '$1 / $5 and $2 / $10', prices: { cheap: [1, 5], strong: [2, 10] } },
];
const fresh = () => ({ mode: 'route', threshold: 0.5, sight: 60, catches: 80, alarm: 10, pair: 0 });
const policyOf = (s) => (s.mode === 'route' ? router(s.threshold) : escalate);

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
const pct = (x) => `${Math.round(100 * x)}%`.replace('-', '−');
const per1000 = (d) => `$${(1000 * d).toFixed(2)}`;

/* ---------- <router-bench> ---------- */

const CSS = `
.part > router-bench { max-width: var(--wide); clear: right; }
router-bench { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
router-bench p { margin: 0; }
router-bench section { padding: var(--box); }
router-bench section + section { border-top: 1px solid var(--line); }
router-bench .rb-controls { display: grid; grid-template-columns: 1fr 1fr; gap: 1.1rem 2.5rem; }
router-bench .rb-label { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: .9375rem; }
router-bench .rb-label output { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
router-bench input[type=range], router-bench select { width: 100%; }
router-bench input[type=range] { min-height: 2rem; }
router-bench .rb-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
router-bench .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
router-bench .rb-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
router-bench .rb-result { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 1.5rem; align-items: center; }
router-bench dl { display: grid; grid-template-columns: 1fr auto; gap: .55rem 1rem; margin: 0; }
router-bench dt { color: var(--muted); }
router-bench dd { margin: 0; text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; }
router-bench svg { display: block; width: 100%; height: auto; }
router-bench svg text { fill: var(--muted); font: 400 13px var(--sans); }
@container (max-width: 640px) {
  router-bench .rb-controls, router-bench .rb-result { grid-template-columns: minmax(0, 1fr); }
}
.fb.rb-bad { stroke: var(--bad); } .ft.rb-bad { fill: var(--bad); } .ft.rb-ok { fill: var(--ok); } .rb-lane { fill: none; stroke: var(--line); }`;
if (!document.getElementById('router-bench-css')) document.head.append(h('style', { id: 'router-bench-css' }, CSS));

class RouterBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = fresh();
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `rb-${Math.random().toString(36).slice(2, 8)}`;
    this.syncs = [];
    const slider = (mode, field, label, max, step, show) => {
      const id = `${uid}-${field}`;
      const out = h('output', { for: id });
      const input = h('input', { id, type: 'range', min: 0, max, step, oninput: () => { this.state[field] = Number(input.value); this.changed(); } });
      const box = h('div', {}, h('label', { class: 'rb-label', for: id }, h('span', {}, label), out), input);
      this.syncs.push(() => {
        const text = show(this.state[field]);
        input.value = this.state[field]; out.textContent = text; input.setAttribute('aria-valuetext', text);
        box.hidden = this.state.mode !== mode;
      });
      return box;
    };
    const modes = [['route', 'on a guess, before any answer'], ['escalate', 'on a check, after the cheap answer']].map(([value, text]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state.mode = value; this.changed(); } }, text);
      this.syncs.push(() => b.setAttribute('aria-pressed', String(this.state.mode === value)));
      return b;
    });
    const pair = h('select', { id: `${uid}-pair`, onchange: () => { this.state.pair = Number(pair.value); this.changed(); } }, ...PAIRS.map((p, i) => h('option', { value: i }, p.label)));
    this.syncs.push(() => { pair.value = this.state.pair; });
    const in100 = (v) => `${v} in 100`;
    this.chart = s('svg', { viewBox: '0 0 420 300', role: 'img' });
    this.numbers = h('dl');
    this.said = h('p', { class: 'rb-note', role: 'status', style: 'margin-top:1rem' });
    this.append(
      h('section', { 'aria-label': 'Settings' },
        h('div', { class: 'rb-label' }, 'The strong model is chosen'),
        h('div', { class: 'rb-buttons', role: 'group', 'aria-label': 'The strong model is chosen', style: 'margin-bottom:1.1rem' }, ...modes),
        h('div', { class: 'rb-controls' },
          slider('route', 'threshold', 'Strong model when the guess is above', 1, 0.05, (v) => v.toFixed(2)),
          slider('route', 'sight', 'How much the guess knows', 100, 10, (v) => (v ? in100(v) : 'nothing: a coin')),
          slider('escalate', 'catches', 'Wrong answers the checker rejects', 100, 5, in100),
          slider('escalate', 'alarm', 'Right answers it rejects too', 100, 5, in100),
          h('div', {}, h('label', { class: 'rb-label', for: `${uid}-pair` }, 'Prices, cheap and strong, in / out'), pair),
          h('div', { style: 'align-self:end' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = fresh(); this.changed(); } }, 'Reset')))),
      h('section', { 'aria-label': 'Result' },
        h('div', { class: 'rb-result' }, this.chart, this.numbers), this.said,
        h('p', { class: 'rb-note', style: 'margin-top:.6rem' }, '2,000 simulated requests. The pass rates behind them are invented settings, not measurements of any model.')));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((f) => f());
    const st = this.state;
    const { prices } = PAIRS[st.pair];
    const rows = makeRequests(st);
    const now = score(rows, policyOf(st), prices);
    const x = (v) => 50 + Math.max(-0.2, v) * 350 / 1.0 * 0.83 + 58;      // −20% to 100% saved
    const y = (v) => 250 - Math.max(0, Math.min(1.25, v)) * 184;           // 0 to 125% kept
    const cheapSaved = 1 - now.low.cost / now.high.cost;
    const curve = Array.from({ length: 21 }, (_, i) => score(rows, router(i / 20), prices)).map((p) => `${x(p.saved).toFixed(1)},${y(p.kept).toFixed(1)}`).join(' ');
    const grid = [0, 0.5, 1].flatMap((v) => [
      s('line', { x1: 50, x2: 408, y1: y(v), y2: y(v), stroke: 'var(--line)' }), s('text', { x: 44, y: y(v) + 4, 'text-anchor': 'end' }, pct(v)),
      s('text', { x: x(v), y: 268, 'text-anchor': 'middle' }, pct(v))]);
    this.chart.setAttribute('aria-label', `Quality kept against money saved. This policy keeps ${pct(now.kept)} and saves ${pct(now.saved)}. A coin that saves as much would keep ${pct(1 - now.saved / cheapSaved)}.`);
    this.chart.replaceChildren(...grid,
      s('text', { x: 408, y: 290, 'text-anchor': 'end' }, 'money saved'), s('text', { x: 6, y: 14 }, 'quality kept'),
      s('line', { x1: x(0), y1: y(1), x2: x(cheapSaved), y2: y(0), stroke: 'var(--muted)', 'stroke-dasharray': '5 5' }),
      s('text', { x: x(cheapSaved * 0.72) - 12, y: y(0.28) + 16, 'text-anchor': 'end' }, 'a coin'),
      ...(st.mode === 'route' ? [s('polyline', { points: curve, fill: 'none', stroke: 'var(--text)', 'stroke-width': 2 })] : []),
      s('circle', { cx: x(now.saved), cy: y(now.kept), r: 8, fill: 'var(--accent)', stroke: 'var(--surface)', 'stroke-width': 2 }));
    const item = (k, v) => [h('dt', {}, k), h('dd', {}, v)];
    this.numbers.replaceChildren(...item('right answers', pct(now.right)), ...item('quality kept', pct(now.kept)), ...item('money saved', pct(now.saved)),
      ...item('per 1,000 requests', per1000(now.cost)), ...item('wait for two answers', pct(now.twice)));
    const coin = 1 - now.saved / cheapSaved;
    this.said.textContent = now.saved < 0 ? `This costs more than asking the strong model every time (${per1000(now.high.cost)}).`
      : `Always cheap: ${pct(now.low.right)} right, ${per1000(now.low.cost)}. Always strong: ${pct(now.high.right)} right, ${per1000(now.high.cost)}. A coin that saves as much would keep about ${pct(Math.max(0, coin))}.`;
  }
}

/* ---------- flow: route-requests ---------- */

function routeRequests(input) {
  const st = input ? JSON.parse(input) : fresh();
  const { prices } = PAIRS[st.pair];
  const rows = makeRequests(st);
  const policy = policyOf(st);
  const eight = rows.slice(0, 8).map((r) => ({ ...r, calls: policy(r) }));
  const strong = eight.filter((r) => r.calls.includes('strong')).length;
  const right = eight.filter((r) => r[r.calls.at(-1)]).length;
  const small = score(rows.slice(0, 8), policy, prices);
  const all = score(rows, policy, prices);
  const slipped = eight.filter((r) => r.calls.length === 1 && !r.cheap).length;
  const route = st.mode === 'route';

  const place = (api, i) => (api.narrow ? { x: 4 + i * 44, w: 40 } : { x: 8 + i * 89, w: 80 });
  const LANES = { wait: 34, cheap: 112, strong: 190 };
  /** where(r): the lane of a request. mark(r): 'ok', 'bad' or nothing. sub(r): the second line. */
  const picture = ({ where, mark = () => '', sub = () => undefined, lanes = true, foot, k }) => (layer, api) => {
    const lane = (name, y) => {
      api.h('rect', { 'data-id': `lane-${name}`, class: 'rb-lane', x: 1, y: y - 24, width: api.W - 2, height: 74, rx: 10 });
      api.text(`name-${name}`, 10, y - 8, `${name} model`, { muted: true });
    };
    if (lanes) { lane('cheap', LANES.cheap); lane('strong', LANES.strong); }
    eight.forEach((r, i) => {
      const p = place(api, i);
      const m = mark(r);
      api.box(`r${i}`, p.x, LANES[where(r)], p.w, 44, m ? (m === 'ok' ? '✓' : '✗') : `${i + 1}`, { sub: sub(r), cls: m === 'bad' ? 'rb-bad' : '', on: where(r) === 'strong' && m !== 'bad', k });
    });
    if (foot) api.text('foot', 10, 270, foot, { on: true, k: 'cost' });
  };
  const guess = (r) => r.guess.toFixed(2);
  const final = (r) => r.calls.at(-1);
  const steps = route ? [
    { caption: 'Eight requests. Under each number: how hard the router guesses it is.', why: 'The guess is made from the request alone. No model has answered yet.',
      render: picture({ where: () => 'wait', sub: guess, k: 'guesses' }), data: { guesses: eight.map((r) => Number(guess(r))), threshold: st.threshold } },
    { caption: `Above ${st.threshold.toFixed(2)} goes to the strong model: ${strong} of 8.`, why: 'One call each. Nobody waits twice.', render: picture({ where: final, sub: guess, k: 'sent' }), data: { sent: eight.map((r) => `${r.id + 1}: ${final(r)}`) },
      ask: { q: `The threshold is ${st.threshold.toFixed(2)}. How many of the eight go to the strong model?`, kind: 'number', accept: strong, reveal: `${strong}: every guess above ${st.threshold.toFixed(2)}.` } },
  ] : [
    { caption: 'Eight requests. The cheap model answers all of them.', why: 'The router does not need to guess. It waits for an answer to look at.', render: picture({ where: () => 'cheap', k: 'calls' }), data: { calls: 8 } },
    { caption: `The checker rejects ${strong} of the 8 answers.`, why: 'It does not know the right answer. It only looks for signs of a bad one.', render: picture({ where: () => 'cheap', sub: (r) => (r.accepted ? 'ok' : 'no'), k: 'checked' }), data: { checked: eight.map((r) => `${r.id + 1}: ${r.accepted ? 'accepted' : 'rejected'}`) } },
    { caption: strong ? `The rejected ones go to the strong model. ${8 + strong} calls in all.` : 'Nothing was rejected, so the strong model is not called.', why: strong ? 'Those users wait for two answers, one after the other.' : '', render: picture({ where: final, k: 'calls' }), data: { calls: 8 + strong },
      ask: { q: 'How many model calls are on the bill for these eight requests?', kind: 'number', accept: 8 + strong, reveal: strong ? `8 cheap ones, and ${strong} strong ones on top. The rejected answers are paid for too.` : '8. Nothing was escalated.' } },
  ];
  steps.push(
    { caption: `An eval looks at the final answers: ${right} of 8 right.`, why: route ? 'The cheap model gets some hard ones right, and the strong model is not always right either.' : slipped ? `${slipped} wrong cheap ${slipped === 1 ? 'answer' : 'answers'} got past the checker. Nothing in production would tell you.` : 'No wrong cheap answer got past the checker in these eight.',
      render: picture({ where: final, mark: (r) => (r[final(r)] ? 'ok' : 'bad'), k: 'verdicts' }), data: { verdicts: eight.map((r) => `${r.id + 1}: ${r[final(r)] ? 'right' : 'wrong'}`) } },
    { caption: `These eight cost ${pct(Math.abs(small.saved))} ${small.saved < 0 ? 'more' : 'less'} than eight strong calls.`, why: `Every amount is for 1,000 requests like these.`,
      render: picture({ where: final, mark: (r) => (r[final(r)] ? 'ok' : 'bad'), foot: `${per1000(small.cost)} per 1,000 against ${per1000(small.high.cost)}`, k: 'cost' }), data: { cost: { this_policy: per1000(small.cost), always_strong: per1000(small.high.cost) } } },
    { caption: `All 2,000: ${pct(all.kept)} of the quality kept, ${pct(Math.abs(all.saved))} of the money ${all.saved < 0 ? 'added' : 'saved'}.`, why: 'Eight requests say nothing about a policy. These two numbers do, together.',
      render: (layer, api) => {
        const items = [[pct(all.right), 'right answers'], [pct(all.kept), 'quality kept'], [pct(all.saved), 'money saved'], [pct(all.twice), 'wait twice']];
        items.forEach(([v, label], i) => (api.narrow ? api.box(`all${i}`, 20, 10 + i * 68, 320, 56, v, { sub: label, on: i === 1 || i === 2, k: 'all' }) : api.box(`all${i}`, 10 + i * 178, 100, 166, 70, v, { sub: label, on: i === 1 || i === 2, k: 'all' })));
      }, data: { all: { right: pct(all.right), kept: pct(all.kept), saved: pct(all.saved), twice: pct(all.twice) } } });
  return { height: 290, steps };
}

if (!customElements.get('router-bench')) customElements.define('router-bench', RouterBench);
window.LA.flows.register('route-requests', routeRequests);
