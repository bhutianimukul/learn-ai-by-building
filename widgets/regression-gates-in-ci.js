// "Regression gates in CI" lesson: the <gate-bench> and the flow "gate-run".
// imaginaryPr, changeRange and the verdict are copied from code/_lib/ci_gate.py and code/11-evals/regression-gates-in-ci.py.
// If those files change, change this copy too. The pull requests are SIMULATED from the reader's settings. No model runs here.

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

/** Counts for one imaginary pull request. n is a multiple of 100, so every group is a whole number of examples. */
function imaginaryPr(seed, n, drop) {
  const draw = rng(seed);
  const solid = Math.round(0.7 * n);
  const flaky = Math.round(0.2 * n);
  const lost = Math.round((drop * n) / 100);
  let [main, now, broke, fixed] = [solid, solid - lost, lost, 0];
  for (let i = 0; i < flaky; i += 1) {
    const a = draw() < 0.5;
    const b = draw() < 0.5;
    main += a; now += b; broke += a && !b; fixed += b && !a;
  }
  return { n, main, now, broke, fixed };
}

function changeRange(main, now, n) {
  const [a, b] = [main / n, now / n];
  const half = 1.96 * Math.sqrt((a * (1 - a)) / n + (b * (1 - b)) / n);
  return [b - a - half, b - a + half];
}

const RULES = {
  any: { label: 'any drop', red: (p) => p.now < p.main },
  range: { label: 'the range', red: (p) => changeRange(p.main, p.now, p.n)[1] < 0 },
  flips: { label: 'the flips', red: (p) => p.broke - p.fixed > 1.96 * Math.sqrt(p.broke + p.fixed) },
};

/** The lesson's order: evidence first, then must-pass, then the size of the change. */
function decide(p, { rule, missing, must }) {
  if (missing) return { status: 'no evidence', code: 2 };
  if (must) return { status: 'fail', code: 1, by: 'must-pass' };
  if (RULES[rule].red(p)) return { status: 'fail', code: 1, by: 'size' };
  return { status: p.now < p.main ? 'unclear' : 'pass', code: 0 };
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
const points = (x) => `${x < 0 ? '−' : '+'}${Math.abs(100 * x).toFixed(1)}`;
const fresh = () => ({ n: 100, drop: 0, rule: 'any', pick: 0, missing: false, must: false });
const PRS = 100;

/* ---------- <gate-bench> ---------- */

const CSS = `
.part > gate-bench { max-width: var(--wide); clear: right; }
gate-bench { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
gate-bench p { margin: 0; }
gate-bench section { padding: var(--box); }
gate-bench section + section { border-top: 1px solid var(--line); }
.part gate-bench h4 { margin: 0 0 .6rem; }
gate-bench .gb-controls { display: grid; grid-template-columns: 1fr 1fr; gap: 1.1rem 2.5rem; }
gate-bench .gb-label { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: .9375rem; }
gate-bench .gb-label output { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
gate-bench input[type=range] { width: 100%; min-height: 2rem; }
gate-bench .gb-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
gate-bench .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
gate-bench .gb-grid { display: grid; grid-template-columns: repeat(25, minmax(0, 1fr)); gap: 3px; margin: .9rem 0; }
gate-bench .gb-grid span { display: grid; place-items: center; aspect-ratio: 1; border: 1px solid var(--line); border-radius: 4px; color: var(--muted); font: 600 .75rem/1 var(--sans); cursor: pointer; }
gate-bench .gb-grid .red { border-color: var(--bad); color: var(--bad); }
gate-bench .gb-grid .here { outline: 2px solid var(--text); outline-offset: 1px; }
gate-bench .gb-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
gate-bench .gb-big { font-weight: 600; line-height: 1.6; }
gate-bench .gb-checks { display: flex; flex-wrap: wrap; gap: .4rem 1.75rem; margin: .8rem 0 1rem; }
gate-bench .gb-checks label { display: flex; align-items: center; gap: .5rem; min-height: 2rem; font-size: .9375rem; }
gate-bench svg { display: block; width: 100%; height: auto; margin: .5rem 0; }
gate-bench svg text { fill: var(--muted); font: 400 13px var(--sans); }
gate-bench .bad { color: var(--bad); }
gate-bench .ok { color: var(--ok); }
@container (max-width: 560px) {
  gate-bench .gb-controls { grid-template-columns: minmax(0, 1fr); }
  gate-bench .gb-grid { grid-template-columns: repeat(10, minmax(0, 1fr)); }
}
.fb.gb-bad { stroke: var(--bad); } .ft.gb-bad { fill: var(--bad); } .ft.gb-ok { fill: var(--ok); } .fb.gb-ok { stroke: var(--ok); }`;
if (!document.getElementById('gate-bench-css')) document.head.append(h('style', { id: 'gate-bench-css' }, CSS));

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs, text) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};

class GateBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = fresh();
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `gb-${Math.random().toString(36).slice(2, 8)}`;
    this.syncs = [];
    const slider = (field, label, min, max, show) => {
      const id = `${uid}-${field}`;
      const out = h('output', { for: id });
      const input = h('input', { id, type: 'range', min, max, step: 1, oninput: () => { this.state[field] = Number(input.value); this.changed(); } });
      this.syncs.push(() => { input.value = this.state[field]; out.textContent = show(this.state[field]); input.setAttribute('aria-valuetext', show(this.state[field])); });
      return h('div', {}, h('label', { class: 'gb-label', for: id }, h('span', {}, label), out), input);
    };
    const choice = (field, label, options) => h('div', {}, h('div', { class: 'gb-label' }, label),
      h('div', { class: 'gb-buttons', role: 'group', 'aria-label': label }, ...options.map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(this.state[field] === value)));
        return b;
      })));
    const check = (field, label) => {
      const box = h('input', { type: 'checkbox', onchange: () => { this.state[field] = box.checked; this.changed(); } });
      this.syncs.push(() => { box.checked = this.state[field]; });
      return h('label', {}, box, label);
    };
    this.squares = Array.from({ length: PRS }, (_, i) => h('span', { onclick: () => { this.state.pick = i; this.changed(); } }));
    this.grid = h('div', { class: 'gb-grid', 'aria-hidden': 'true' }, ...this.squares);
    this.count = h('p', { class: 'gb-big', role: 'status' });
    this.counts = h('p', { class: 'gb-note' });
    this.line = s('svg', { viewBox: '0 0 640 92', role: 'img' });
    this.verdictLine = h('p', { class: 'gb-big', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Settings' },
        h('div', { class: 'gb-controls' },
          choice('rule', 'The job goes red on', Object.entries(RULES).map(([k, r]) => [k, r.label])),
          choice('n', 'Examples in the eval', [[100, '100'], [200, '200'], [400, '400']]),
          slider('drop', 'What each pull request really breaks', 0, 20, (v) => (v ? `${v} in 100` : 'nothing')),
          h('div', { style: 'align-self:end' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = fresh(); this.changed(); } }, 'Reset')))),
      h('section', { 'aria-label': 'One hundred pull requests' },
        h('h4', {}, '100 pull requests, one square each'), this.count, this.grid,
        h('p', { class: 'gb-note' }, 'Simulated. In 100 examples 70 always pass, 20 pass on half of their runs, and 10 always fail.')),
      h('section', { 'aria-label': 'One pull request' },
        h('h4', {}, 'One of them'),
        slider('pick', 'Pull request', 0, PRS - 1, (v) => `${v + 1}`),
        h('div', { class: 'gb-checks' }, check('must', 'a must-pass example failed'), check('missing', '15 grades never came back')),
        this.counts, this.line, this.verdictLine));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { n, drop, rule, pick } = this.state;
    this.syncs.forEach((f) => f());
    let reds = 0;
    this.squares.forEach((el, i) => {
      const red = RULES[rule].red(imaginaryPr(i, n, drop));
      reds += red;
      el.className = `${red ? 'red' : ''}${i === pick ? ' here' : ''}`;
      el.textContent = red ? '✗' : '';
    });
    this.count.textContent = drop === 0
      ? `${reds} of 100 are red. None of them changed anything, so every red is a false alarm.`
      : `${reds} of 100 are red. All of them broke ${drop} in 100, so ${100 - reds} bad changes got in.`;
    const p = imaginaryPr(pick, n, drop);
    const [low, high] = changeRange(p.main, p.now, n);
    this.counts.textContent = `main ${p.main} of ${n}, this change ${p.now} of ${n}. Broke ${p.broke}, fixed ${p.fixed}.`;
    const x = (v) => 320 + v * 100 * 8;                       // one point is 8 units, from −40 to +40
    this.line.setAttribute('aria-label', `The change is ${points((p.now - p.main) / n)} points, with a range from ${points(low)} to ${points(high)}.`);
    this.line.replaceChildren(
      s('line', { x1: 0, x2: 640, y1: 52, y2: 52, stroke: 'var(--line)' }),
      s('line', { x1: 320, x2: 320, y1: 26, y2: 66, stroke: 'var(--muted)', 'stroke-dasharray': '3 3' }),
      s('line', { x1: x(low), x2: x(high), y1: 52, y2: 52, stroke: high < 0 ? 'var(--bad)' : 'var(--text)', 'stroke-width': 6, 'stroke-linecap': 'round' }),
      s('circle', { cx: x((p.now - p.main) / n), cy: 52, r: 7, fill: 'var(--bg)', stroke: high < 0 ? 'var(--bad)' : 'var(--text)', 'stroke-width': 3 }),
      s('text', { x: 320, y: 84, 'text-anchor': 'middle' }, 'no change'),
      s('text', { x: 4, y: 84 }, 'worse'), s('text', { x: 636, y: 84, 'text-anchor': 'end' }, 'better'),
      s('text', { x: 320, y: 16, 'text-anchor': 'middle' }, `${points(low)} to ${points(high)} points`));
    const d = decide(p, this.state);
    const why = d.code === 2 ? 'grades are missing, so nothing is compared'
      : d.by === 'must-pass' ? 'one example on the must-pass list is enough'
        : d.by === 'size' ? `the rule “${RULES[rule].label}” stops it`
          : d.status === 'unclear' ? 'lower, but not enough for this rule. A person should read the report' : 'not lower than main';
    this.verdictLine.replaceChildren(h('span', { class: d.code ? 'bad' : 'ok' }, `exit ${d.code}: ${d.status}`), `. ${why[0].toUpperCase()}${why.slice(1)}.`);
  }
}

/* ---------- flow: gate-run ---------- */

function gateRun(input) {
  const state = input ? JSON.parse(input) : fresh();
  const p = imaginaryPr(state.pick, state.n, state.drop);
  const d = decide(p, state);
  const [low, high] = changeRange(p.main, p.now, p.n);
  const graded = state.missing ? p.n - 15 : p.n;

  // Five stations. In the wide layout they stand in a row, on a phone one under the other.
  const names = ['both runs', 'all graded?', 'must-pass?', 'how large?', 'exit code'];
  const at = (api, i) => (api.narrow ? { x: 14, y: 10 + i * 68, w: 132, h: 50 } : { x: 6 + i * 144, y: 20, w: 130, h: 52 });
  const stations = (api, now, marks = {}) => names.forEach((label, i) => {
    const b = at(api, i);
    if (i) {
      const a = at(api, i - 1);
      if (api.narrow) api.arrow(`a${i}`, a.x + a.w / 2, a.y + a.h + 2, b.x + b.w / 2, b.y - 3, { dim: i > now });
      else api.arrow(`a${i}`, a.x + a.w + 1, a.y + 26, b.x - 3, b.y + 26, { dim: i > now });
    }
    api.box(`s${i}`, b.x, b.y, b.w, b.h, label, { on: i === now && !marks[i], dim: i > now, cls: marks[i] ? `gb-${marks[i]}` : '', k: null });
  });
  const say = (api, i, lines, cls) => lines.forEach((line, j) => {
    const b = at(api, i);
    if (api.narrow) api.text(`say${j}`, 160, b.y + 20 + j * 21, line, { cls, k: 'facts' });
    else api.text(`say${j}`, 20, 128 + j * 26, line, { cls, k: 'facts' });
  });
  const station = (now, lines, mark) => (layer, api) => {
    const marks = {};
    for (let i = 1; i < now; i += 1) marks[i] = 'ok';
    if (mark) marks[now] = mark;
    stations(api, now, marks);
    say(api, now, api.narrow ? lines.short : lines.long, mark ? `gb-${mark}` : '');
  };

  const steps = [
    { caption: `The job runs the eval twice: main, and the pull request. ${p.n} examples each.`, why: 'Main runs again today, on the same examples. An old number would compare two different days.',
      render: station(0, { long: ['main: today, same examples', 'pull request: today, same examples'], short: ['main, today', 'the change, today'] }), data: { facts: { examples: p.n } } },
    { caption: state.missing ? `Only ${graded} of ${p.n} examples came back with a grade.` : `Every example has a grade on both sides.`,
      why: state.missing ? 'The rest timed out. A rate over what is left would compare two different sets.' : 'Only now is it fair to compare.',
      render: station(1, { long: [`${graded} of ${p.n} graded`], short: [`${graded} of ${p.n}`, 'graded'] }, state.missing ? 'bad' : 'ok'), data: { facts: { graded, of: p.n } } },
  ];
  if (!state.missing) {
    steps.push({ caption: state.must ? 'An example on the must-pass list failed. That is enough.' : 'No example on the must-pass list failed.', why: 'This test has no statistics in it: a named example either passes or it does not.',
      render: station(2, { long: [state.must ? 'one must-pass example failed' : 'the list is clean'], short: [state.must ? 'one failed' : 'clean'] }, state.must ? 'bad' : 'ok'), data: { facts: { must_pass_failed: state.must } } });
    if (!state.must) {
      const change = points((p.now - p.main) / p.n);
      steps.push({ caption: `Main passed ${p.main}, the change ${p.now}. That is ${change} points.`, why: `The range runs from ${points(low)} to ${points(high)}. Your rule is “${RULES[state.rule].label}”.`,
        render: station(3, { long: [`main ${p.main}, change ${p.now}: ${change} points`, `range ${points(low)} to ${points(high)}`, `broke ${p.broke}, fixed ${p.fixed}`], short: [`${change} points`, `${points(low)} to ${points(high)}`] }, d.code ? 'bad' : 'ok'),
        data: { facts: { main: p.main, change: p.now, broke: p.broke, fixed: p.fixed, low: points(low), high: points(high) } },
        ask: { q: `The range of this change runs from ${points(low)} to ${points(high)} points. Is “no change at all” still possible?`, choices: ['yes', 'no'], accept: high < 0 || low > 0 ? 'no' : 'yes', reveal: high < 0 || low > 0 ? 'No. Zero is outside the range.' : 'Yes. Zero is inside the range.' } });
    }
  }
  const lock = d.code ? 'merge blocked' : 'merge allowed';
  steps.push({ caption: `The script exits with ${d.code}: ${d.status}.`, why: d.code ? 'Any number except 0 fails the step, the step fails the job, and the required check stays red.' : d.status === 'unclear' ? 'The check is green, and the report says that the score was lower. Somebody should read it.' : 'The check is green.',
    render: (layer, api) => {
      const marks = {};
      for (let i = 1; i < 4; i += 1) marks[i] = i < steps.length - 2 || (i === steps.length - 2 && !d.code) ? 'ok' : i === steps.length - 2 ? 'bad' : '';
      marks[4] = d.code ? 'bad' : 'ok';
      stations(api, 4, marks);
      if (api.narrow) api.box('lock', 160, at(api, 4).y, 186, 50, lock, { sub: `exit ${d.code}`, cls: `gb-${marks[4]}`, k: 'facts' });
      else api.box('lock', 536, 112, 176, 54, lock, { sub: `exit ${d.code}`, cls: `gb-${marks[4]}`, k: 'facts' });
    }, data: { facts: { exit_code: d.code, status: d.status } },
    ask: { q: 'Which exit code does the script end with?', kind: 'number', accept: d.code, reveal: `${d.code}: ${d.status}.` } });
  return { height: 210, steps };
}

if (!customElements.get('gate-bench')) customElements.define('gate-bench', GateBench);
window.LA.flows.register('gate-run', gateRun);
