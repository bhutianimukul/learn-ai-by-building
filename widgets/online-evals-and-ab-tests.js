// "Online checks and A/B tests" lesson: the <ab-lab> and the flow "ab-readout".
// The simulation and the readout are copied from code/_lib/online.py. If that file changes, change this copy too.
// Everything is a simulation with invented settings. No model runs.

const VISITS = [1, 2, 3, 14];
const CATCH = 0.80;
const CLEAR = 0.95;

/** mulberry32, the same numbers as rng() in online.py. */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One experiment. Unlike the Python, it keeps one record per logged user: {name, arm, visits, passed}. */
export function traffic(users, seed, effect = 0, lose = 0) {
  const draw = rng(seed);
  const seen = [];
  for (let n = 0; n < users; n += 1) {
    const arm = draw() < 0.5 ? 'A' : 'B';
    const hard = draw() < 0.5;
    const visits = VISITS[Math.floor(draw() * 4)];
    const lost = draw() < lose && hard && arm === 'B';
    const chance = (hard ? 0.5 : 0.9) + (arm === 'B' ? effect : 0);
    let passed = 0;
    for (let v = 0; v < visits; v += 1) {
      const right = draw() < chance;
      if (draw() < (right ? CLEAR : 1 - CATCH)) passed += 1;
      draw(); // the thumb, which this page does not use
    }
    if (!lost) seen.push({ name: `u${String(n).padStart(5, '0')}`, arm, visits, passed });
  }
  return seen;
}

/** The mean, and how much luck is in it, when each user is one number or when each conversation is. */
function side(users, by) {
  if (by === 'user') {
    const n = users.length;
    const m = users.reduce((s, u) => s + u.passed / u.visits, 0) / n;
    return { n, m, noise: users.reduce((s, u) => s + (u.passed / u.visits - m) ** 2, 0) / n ** 2 };
  }
  const n = users.reduce((s, u) => s + u.visits, 0);
  const m = users.reduce((s, u) => s + u.passed, 0) / n;
  return { n, m, noise: (m * (1 - m)) / n };
}

export function readout(seen, by = 'user') {
  const [a, b] = ['A', 'B'].map((arm) => seen.filter((u) => u.arm === arm));
  const gap = Math.abs(a.length - b.length) / Math.sqrt(a.length + b.length);
  const [x, y] = [side(a, by), side(b, by)];
  const middle = y.m - x.m;
  const half = 1.96 * Math.sqrt(x.noise + y.noise);
  const [low, high] = [middle - half, middle + half];
  return { a: x, b: y, users: [a.length, b.length], gap, splitOk: gap <= 3.5, low, high, middle, verdict: low > 0 ? 'better' : high < 0 ? 'worse' : 'unclear' };
}

const SAID = { better: 'B is better', worse: 'B is worse', unclear: 'no clear difference' };
const pct = (x) => `${(100 * x).toFixed(1)}%`;
const pts = (x) => `${x < 0 ? '−' : '+'}${Math.abs(100 * x).toFixed(1)}`;
const count = (n) => n.toLocaleString('en');

/* ---------- <ab-lab> ---------- */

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

const CSS = `
.part > ab-lab { max-width: var(--wide); clear: right; }
ab-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
ab-lab p { margin: 0; }
ab-lab section { padding: var(--box); }
ab-lab section + section { border-top: 1px solid var(--line); }
ab-lab .ab-sets { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem 2rem; }
ab-lab .ab-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .875rem; }
ab-lab .ab-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
ab-lab .ab-buttons .btn { min-height: 2.75rem; }
ab-lab .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 0 0 1px var(--text); }
ab-lab .ab-go { margin-top: 1.25rem; }
ab-lab table { width: 100%; margin: 0; font-variant-numeric: tabular-nums; }
ab-lab .ab-split { margin: .75rem 0 1.25rem; }
ab-lab .ab-line { position: relative; height: 3.25rem; margin: .5rem 0 .25rem; }
ab-lab .ab-axis { position: absolute; left: 0; right: 0; top: 1rem; border-top: 1px solid var(--control); }
ab-lab .ab-zero { position: absolute; left: 50%; top: .25rem; height: 1.5rem; border-left: 2px solid var(--muted); }
ab-lab .ab-range { position: absolute; top: .7rem; height: .65rem; border-radius: 4px; background: var(--text); min-width: 3px; }
ab-lab .ab-range.better { background: var(--ok); } ab-lab .ab-range.worse { background: var(--bad); }
ab-lab .ab-tick { position: absolute; top: 1.85rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
ab-lab .ab-verdict { font-weight: 600; }
ab-lab .ab-quiet { color: var(--muted); font-size: .875rem; line-height: 1.5; }
ab-lab .ok { color: var(--ok); } ab-lab .bad { color: var(--bad); }
@container (max-width: 560px) { ab-lab .ab-sets { grid-template-columns: minmax(0, 1fr); } }
.ft.ab-bad { fill: var(--bad); } .ft.ab-ok { fill: var(--ok); }`;
if (!document.getElementById('ab-lab-css')) document.head.append(h('style', { id: 'ab-lab-css' }, CSS));

const EDGE = 0.12; // the line runs from -12 to +12 points

class AbLab extends HTMLElement {
  connectedCallback() {
    if (this.set) return;
    this.set = { users: 2000, effect: 0, lose: 0, by: 'user', seed: 1 };
    this.many = null;
    this.picks = [];
    const pick = (label, field, options) => {
      const made = options.map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.set[field] = value; this.many = null; this.changed(); } }, text);
        b.sync = () => b.setAttribute('aria-pressed', String(this.set[field] === value));
        this.picks.push(b);
        return b;
      });
      return h('div', {}, h('span', { class: 'ab-label' }, label), h('div', { class: 'ab-buttons', role: 'group', 'aria-label': label }, ...made));
    };
    this.numbers = h('tbody');
    this.split = h('p', { class: 'ab-split' });
    this.bar = h('div', { class: 'ab-range' });
    this.verdict = h('p', { class: 'ab-verdict', role: 'status' });
    this.truth = h('p', { class: 'ab-quiet', style: 'margin-top:.5rem' });
    this.tally = h('p', { style: 'margin-top:.75rem', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'The test' },
        h('div', { class: 'ab-sets' },
          pick('Users in the test', 'users', [[400, '400'], [2000, '2,000'], [8000, '8,000']]),
          pick('What B really does', 'effect', [[-0.03, '3 points worse'], [0, 'nothing'], [0.03, '3 points better']]),
          pick('Count by', 'by', [['user', 'user'], ['conversation', 'conversation']]),
          pick('B crashes for', 'lose', [[0, 'nobody'], [0.3, '3 in 10 users with hard questions']])),
        h('div', { class: 'ab-buttons ab-go' },
          h('button', { type: 'button', class: 'btn primary', onclick: () => { this.set.seed += 1; this.changed(); } }, 'Run another test'),
          h('button', { type: 'button', class: 'btn', onclick: () => this.runMany() }, 'Run 100 tests'))),
      h('section', { 'aria-label': 'The result' },
        h('table', {}, h('thead', {}, h('tr', {}, ...['', 'Users', 'Conversations', 'Judge passes'].map((t) => h('th', { scope: 'col' }, t)))), this.numbers),
        this.split,
        h('span', { class: 'ab-label' }, 'B minus A, 95% range, in points'),
        h('div', { class: 'ab-line', 'aria-hidden': 'true' }, h('div', { class: 'ab-axis' }), h('div', { class: 'ab-zero' }), this.bar,
          h('span', { class: 'ab-tick', style: 'left:0' }, '−12'), h('span', { class: 'ab-tick', style: 'left:50%;transform:translateX(-50%)' }, '0'), h('span', { class: 'ab-tick', style: 'right:0' }, '+12')),
        this.verdict, this.truth, this.tally,
        h('p', { class: 'ab-quiet', style: 'margin-top:.75rem' }, 'A simulation with settings that we invented. No model runs.')));
    this.draw();
  }

  get value() { return this.set ? JSON.stringify(this.set) : undefined; }

  run(seed) { return traffic(this.set.users, seed, this.set.effect, this.set.lose); }

  runMany() {
    const got = { better: 0, worse: 0, unclear: 0, split: 0 };
    for (let seed = 1; seed <= 100; seed += 1) {
      const r = readout(this.run(seed), this.set.by);
      got[r.verdict] += 1;
      if (!r.splitOk) got.split += 1;
    }
    this.many = got;
    this.draw();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { effect, lose, by } = this.set;
    const seen = this.run(this.set.seed);
    const r = readout(seen, by);
    this.picks.forEach((b) => b.sync());
    this.numbers.replaceChildren(...['A', 'B'].map((arm, i) => h('tr', {}, h('th', { scope: 'row' }, arm),
      h('td', {}, count(r.users[i])), h('td', {}, count(seen.filter((u) => u.arm === arm).reduce((s, u) => s + u.visits, 0))), h('td', {}, pct([r.a, r.b][i].m)))));
    this.split.replaceChildren(h('span', { class: r.splitOk ? 'ok' : 'bad' }, r.splitOk ? 'The split is fine' : 'The split is off'), `: ${r.gap.toFixed(1)} standard errors from even. The limit is 3.5.`);
    const at = (x) => (100 * (Math.max(-EDGE, Math.min(EDGE, x)) + EDGE)) / (2 * EDGE);
    this.bar.className = `ab-range ${r.verdict}`;
    this.bar.style.left = `${at(r.low)}%`;
    this.bar.style.width = `${at(r.high) - at(r.low)}%`;
    this.verdict.textContent = `${pts(r.low)} to ${pts(r.high)}: ${SAID[r.verdict]}${r.splitOk ? '.' : ', says the range. The split says: do not read it.'}`;
    this.truth.textContent = `The truth: B's answers are ${effect ? `right ${Math.abs(100 * effect)} points ${effect > 0 ? 'more' : 'less'} often` : 'right exactly as often as A\'s'}${lose ? ', and B crashes for some users' : ''}.`;
    this.tally.textContent = this.many
      ? `100 tests with these settings: B better ${this.many.better}, B worse ${this.many.worse}, no clear difference ${this.many.unclear}. The split was off in ${this.many.split}.` : '';
  }
}

/* ---------- flow: ab-readout ---------- */

function abReadout(input) {
  const set = input ? JSON.parse(input) : { users: 2000, effect: 0, lose: 0, by: 'user', seed: 1 };
  const seen = traffic(set.users, set.seed, set.effect, set.lose);
  const r = readout(seen, set.by);
  const byUser = set.by === 'user';
  const first = seen.slice(0, 6);
  const seat = (api, i) => {
    const row = first.slice(0, i).filter((u) => u.arm === first[i].arm).length;
    const [w, gap] = api.narrow ? [160, 180] : [250, 340];
    return { x: 10 + (first[i].arm === 'B' ? gap : 0), y: 40 + row * 46, w };
  };
  const heads = (api) => { api.text('name-A', 10, 24, 'A', { on: true }); api.text('name-B', api.narrow ? 190 : 350, 24, 'B', { on: true }); };
  const people = (api, label, on) => first.forEach((u, i) => {
    const s = seat(api, i);
    api.box(`p-${i}`, s.x, s.y, s.w, 38, label(u), { on, size: 14, k: null });
  });
  const line = (api, withRange) => {
    const [x0, x1] = [20, api.W - 20];
    const at = (v) => x0 + ((Math.max(-EDGE, Math.min(EDGE, v)) + EDGE) / (2 * EDGE)) * (x1 - x0);
    api.h('line', { x1: x0, x2: x1, y1: 90, y2: 90, stroke: 'var(--control)' });
    api.h('line', { x1: at(0), x2: at(0), y1: 66, y2: 114, stroke: 'var(--muted)', 'stroke-width': 2 });
    api.text('zero', at(0), 136, 'no difference', { anchor: 'middle', muted: true, size: 13 });
    if (withRange) {
      const colour = { better: 'var(--ok)', worse: 'var(--bad)', unclear: 'var(--text)' }[r.verdict];
      api.h('rect', { 'data-id': 'range', x: at(r.low), y: 82, width: Math.max(3, at(r.high) - at(r.low)), height: 16, rx: 5, fill: colour });
    }
    api.h('circle', { 'data-id': 'middle', cx: at(r.middle), cy: 90, r: 6, fill: 'var(--accent)' });
    api.text('gap', at(r.middle), 52, `${pts(r.middle)} points`, { anchor: r.middle > EDGE / 2 ? 'end' : r.middle < -EDGE / 2 ? 'start' : 'middle' });
  };
  return {
    height: 230,
    steps: [
      { caption: `The first ${first.length} users in the log, each in one version.`, why: 'A user keeps their version on every visit.', data: { first },
        render: (layer, api) => { heads(api); people(api, (u) => u.name, false); } },
      { caption: `First question: is the split fair? ${count(r.users[0])} against ${count(r.users[1])}.`,
        why: r.splitOk ? `${r.gap.toFixed(1)} standard errors from even. Luck does that.` : `${r.gap.toFixed(1)} standard errors from even. Luck does not do that: users are missing.`,
        data: { users_A: r.users[0], users_B: r.users[1], standard_errors: Number(r.gap.toFixed(2)) },
        render: (layer, api) => {
          const most = Math.max(...r.users);
          const w = api.narrow ? 230 : 480;
          r.users.forEach((n, i) => {
            api.text(`arm-${i}`, 10, 50 + i * 56, 'AB'[i], { on: true });
            api.h('rect', { 'data-id': `bar-${i}`, x: 36, y: 30 + i * 56, width: (w * n) / most, height: 30, rx: 5, fill: i ? 'var(--accent)' : 'var(--muted)' });
            api.text(`n-${i}`, 46 + (w * n) / most, 51 + i * 56, count(n), {});
          });
          api.text('fair', 36, 150, r.splitOk ? 'fine, read on' : 'stop here and find the missing users', { cls: r.splitOk ? 'ab-ok' : 'ab-bad' });
        } },
      { caption: 'The judge marks their conversations.', why: 'Some users come once, some come 14 times.', data: { first },
        render: (layer, api) => { heads(api); people(api, (u) => `${u.passed} of ${u.visits} passed`, false); } },
      { caption: byUser ? 'Each user becomes one number.' : 'Each conversation stays its own number.',
        why: byUser ? 'A user with 14 visits has one vote, like everybody else.' : 'A user with 14 visits has 14 votes, and they are not independent.', data: { count_by: set.by },
        ask: { q: `A user came 14 times. How many numbers do they add when we count by ${set.by}?`, kind: 'number', accept: byUser ? 1 : 14, reveal: byUser ? 'One: the share of their visits that passed.' : '14. All from one person, with one kind of question.' },
        render: (layer, api) => { heads(api); people(api, (u) => (byUser ? pct(u.passed / u.visits) : `${u.visits} ${u.visits === 1 ? 'number' : 'numbers'}`), true); } },
      { caption: `Averages: A ${pct(r.a.m)}, B ${pct(r.b.m)}.`, why: `From ${count(r.a.n)} and ${count(r.b.n)} numbers.`, data: { A: pct(r.a.m), B: pct(r.b.m) }, render: (layer, api) => line(api, false) },
      { caption: `With luck counted in: ${pts(r.low)} to ${pts(r.high)} points.`,
        why: !r.splitOk ? `The range says "${SAID[r.verdict]}". The split said not to read it.` : r.verdict === 'unclear' ? 'The range holds 0, so B may do nothing.' : `0 is outside the range: ${SAID[r.verdict]}.`,
        data: { low: pts(r.low), high: pts(r.high), verdict: r.splitOk ? SAID[r.verdict] : 'do not read' }, render: (layer, api) => line(api, true) },
    ],
  };
}

if (!customElements.get('ab-lab')) customElements.define('ab-lab', AbLab);
window.LA.flows.register('ab-readout', abReadout);
