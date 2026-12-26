// "CI/CD, canary release and rollback" lesson: the <canary-bench> and the flow "canary-stage".
// The port below is a copy of code/_lib/canary.py. If that file changes, change this copy too.
// The traffic is SIMULATED from settings written in that file. No model runs here.

/* ---------- the port ---------- */

const RELEASES = {
  harmless: { right: 0, errors: 0 },
  worse: { right: -10, errors: 0 },
  'slightly worse': { right: -4, errors: 0 },
  better: { right: 4, errors: 0 },
  broken: { right: 0, errors: 30 },
};
const LIMIT_HOURS = 48;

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

function howMany(n, p, u) {
  if (n === 0 || p <= 0) return 0;
  if (p >= 1) return n;
  let k = 0;
  let chance = (1 - p) ** n;
  let total = chance;
  while (u > total && k < n) {
    k += 1;
    chance *= (((n - k + 1) / k) * p) / (1 - p);
    total += chance;
  }
  return k;
}

const rightRate = (minute) => (minute % 1440 >= 540 && minute % 1440 < 1020 ? 82 : 90);

function tenMinutes(minute, share, change, draw, judgedShare) {
  const canary = Math.round((400 * share) / 100);
  const count = (requests, extra) => {
    const errors = howMany(requests, (1 + extra.errors) / 100, draw());
    const judged = Math.floor(((requests - errors) * judgedShare) / 100);
    const wrong = howMany(judged, (100 - rightRate(minute) - extra.right) / 100, draw());
    return { requests, errors, judged, right: judged - wrong };
  };
  const stable = count(400 - canary, RELEASES.harmless);
  return { stable, canary: count(canary, change) };
}

function changeRange(oldYes, oldN, newYes, newN, z = 1.96) {
  const [a, b] = [oldYes / oldN, newYes / newN];
  const half = z * Math.sqrt((a * (1 - a)) / oldN + (b * (1 - b)) / newN);
  return [b - a - half, b - a + half];
}

function decide(stable, canary) {
  if (canary.requests >= 40 && changeRange(stable.errors, stable.requests, canary.errors, canary.requests)[0] > 0.02) {
    return ['roll back', 'errors'];
  }
  if (canary.judged < 50) return ['wait', 'too few judged answers'];
  const [low, high] = changeRange(stable.right, stable.judged, canary.right, canary.judged);
  if (high < 0) return ['roll back', 'answers are worse'];
  if (low > -0.05) return ['go on', 'at most a small drop'];
  return ['wait', 'could still be either'];
}

/** One stage, from 09:00, one look an hour. Goes on to `atLeast` hours after the decision, for the chart. */
function oneStage(kind, share, judgedShare, seed, atLeast = 0) {
  const draw = rng(seed);
  const total = { stable: { requests: 0, errors: 0, judged: 0, right: 0 }, canary: { requests: 0, errors: 0, judged: 0, right: 0 } };
  const looks = [];
  let end = null;
  for (let hour = 1; hour <= LIMIT_HOURS && (end === null || hour <= atLeast); hour += 1) {
    for (let i = 0; i < 6; i += 1) {
      const row = tenMinutes(540 + (hour - 1) * 60 + i * 10, share, RELEASES[kind], draw, judgedShare);
      for (const name of ['stable', 'canary']) for (const f of Object.keys(total[name])) total[name][f] += row[name][f];
    }
    let [verdict, why] = decide(total.stable, total.canary);
    if (verdict === 'wait' && hour === LIMIT_HOURS) [verdict, why] = ['ask a person', 'no answer in time'];
    const range = total.canary.judged ? changeRange(total.stable.right, total.stable.judged, total.canary.right, total.canary.judged) : null;
    looks.push({ hour, verdict, why, range, stable: { ...total.stable }, canary: { ...total.canary } });
    if (end === null && verdict !== 'wait') end = hour;
  }
  return { looks, end };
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
const points = (x) => `${x < 0 ? '−' : '+'}${Math.abs(100 * x).toFixed(1)}`;
const pct = (yes, n) => (n ? `${((100 * yes) / n).toFixed(1)}%` : 'none');
const hours = (n) => `${n} ${n === 1 ? 'hour' : 'hours'}`;
const fresh = () => ({ kind: 'worse', share: 5, judged: 25, pick: 0 });
const SHARES = [1, 5, 25, 50];
const RUNS = 100;

/* ---------- <canary-bench> ---------- */

const CSS = `
.part > canary-bench { max-width: var(--wide); clear: right; }
canary-bench { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
canary-bench p { margin: 0; }
canary-bench section { padding: var(--box); }
canary-bench section + section { border-top: 1px solid var(--line); }
.part canary-bench h4 { margin: 0 0 .6rem; }
canary-bench .cb-controls { display: grid; grid-template-columns: 1fr 1fr; gap: 1.1rem 2.5rem; }
canary-bench .cb-wide { grid-column: 1 / -1; }
canary-bench .cb-label { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: .9375rem; }
canary-bench .cb-label output { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
canary-bench input[type=range] { width: 100%; min-height: 2rem; }
canary-bench .cb-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
canary-bench .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
canary-bench .cb-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
canary-bench .cb-big { font-weight: 600; line-height: 1.6; }
canary-bench svg { display: block; width: 100%; height: auto; margin: .75rem 0; }
canary-bench svg text { fill: var(--muted); font: 400 13px var(--sans); }
canary-bench .bad { color: var(--bad); }
canary-bench .ok { color: var(--ok); }
@container (max-width: 560px) {
  canary-bench .cb-controls { grid-template-columns: minmax(0, 1fr); }
  canary-bench svg text { font-size: 19px; }
}
.fb.cb-bad { stroke: var(--bad); } .ft.cb-bad { fill: var(--bad); } .ft.cb-ok { fill: var(--ok); } .fb.cb-ok { stroke: var(--ok); }`;
if (!document.getElementById('canary-bench-css')) document.head.append(h('style', { id: 'canary-bench-css' }, CSS));

class CanaryBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = fresh();
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `cb-${Math.random().toString(36).slice(2, 8)}`;
    this.syncs = [];
    const choice = (field, label, options, cls) => h('div', { class: cls }, h('div', { class: 'cb-label' }, label),
      h('div', { class: 'cb-buttons', role: 'group', 'aria-label': label }, ...options.map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(this.state[field] === value)));
        return b;
      })));
    const out = h('output', { for: `${uid}-pick` });
    const pick = h('input', { id: `${uid}-pick`, type: 'range', min: 0, max: RUNS - 1, step: 1, oninput: () => { this.state.pick = Number(pick.value); this.changed(); } });
    this.syncs.push(() => { pick.value = this.state.pick; out.textContent = `${this.state.pick + 1} of ${RUNS}`; pick.setAttribute('aria-valuetext', out.textContent); });
    this.outcome = h('p', { class: 'cb-big', role: 'status' });
    this.counts = h('p', { class: 'cb-note' });
    this.chart = s('svg', { viewBox: '0 0 640 300', role: 'img' });
    this.many = h('p', { class: 'cb-big', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Settings' }, h('div', { class: 'cb-controls' },
        choice('kind', 'What the release really does', [['harmless', 'nothing'], ['better', '4 points better'], ['slightly worse', '4 points worse'], ['worse', '10 points worse'], ['broken', '30% more errors']], 'cb-wide'),
        choice('share', 'Users who get it', SHARES.map((x) => [x, `${x}%`])),
        choice('judged', 'Answers that are judged', [[25, '1 in 4'], [50, 'half'], [100, 'all']]))),
      h('section', { 'aria-label': 'One release' },
        h('h4', {}, 'One release'),
        h('label', { class: 'cb-label', for: `${uid}-pick` }, h('span', {}, 'Release'), out), pick,
        this.outcome, this.counts, this.chart,
        h('p', { class: 'cb-note' }, 'The band is the range of the change, new version minus old. All of it below 0: roll back. All of it above −5: go on. The part after the decision is what would have come.')),
      h('section', { 'aria-label': 'One hundred releases' },
        h('h4', {}, '100 releases like this one'), this.many,
        h('p', { class: 'cb-note' }, 'Simulated: 2,400 questions an hour, one look an hour, first stage only.')));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { kind, share, judged, pick } = this.state;
    this.syncs.forEach((f) => f());
    const first = oneStage(kind, share, judged, pick);
    const run = oneStage(kind, share, judged, pick, Math.min(LIMIT_HOURS, Math.max(12, Math.ceil(first.end * 1.3))));
    const at = run.looks[run.end - 1];
    this.outcome.replaceChildren(h('span', { class: at.verdict === 'go on' ? 'ok' : 'bad' }, `${at.verdict[0].toUpperCase()}${at.verdict.slice(1)} after ${hours(at.hour)}`), `: ${at.why}.`);
    this.counts.textContent = `Old version: ${pct(at.stable.right, at.stable.judged)} right of ${at.stable.judged} judged, ${pct(at.stable.errors, at.stable.requests)} errors. `
      + `New version: ${pct(at.canary.right, at.canary.judged)} right of ${at.canary.judged} judged, ${pct(at.canary.errors, at.canary.requests)} errors, ${at.canary.requests} questions.`;
    this.drawChart(run, at);

    const ends = { 'roll back': 0, 'go on': 0, 'ask a person': 0 };
    let [spent, asked] = [0, 0];
    for (let i = 0; i < RUNS; i += 1) {
      const r = oneStage(kind, share, judged, i);
      ends[r.looks[r.end - 1].verdict] += 1;
      spent += r.end;
      asked += r.looks[r.end - 1].canary.requests;
    }
    const mean = spent / RUNS;
    this.many.textContent = `${ends['roll back']} rolled back, ${ends['go on']} went on, ${ends['ask a person']} asked a person. `
      + `On average ${mean.toFixed(1)} hours and ${Math.round(asked / RUNS).toLocaleString('en-US')} questions answered by the new version.`;
  }

  drawChart(run, at) {
    const last = run.looks.length;
    const x = (hour) => 46 + ((hour - 1) / Math.max(1, last - 1)) * 580;
    const y = (v) => 130 - Math.max(-0.3, Math.min(0.2, v)) * 100 * 4.6;         // one point is 4.6 units, from −30 to +20
    const shown = run.looks.filter((l) => l.range && l.canary.judged >= 10);
    const band = (list, opacity) => {
      if (list.length < 2) return null;
      const up = list.map((l) => `${x(l.hour).toFixed(1)},${y(l.range[1]).toFixed(1)}`);
      const down = [...list].reverse().map((l) => `${x(l.hour).toFixed(1)},${y(l.range[0]).toFixed(1)}`);
      return s('polygon', { points: [...up, ...down].join(' '), fill: 'var(--text)', 'fill-opacity': opacity, stroke: 'none' });
    };
    const kids = [
      ...[['no change', 0, '3 3'], ['', -0.05, '7 4']].map(([, v, dash]) => s('line', { x1: 46, x2: 626, y1: y(v), y2: y(v), stroke: 'var(--muted)', 'stroke-dasharray': dash })),
      s('text', { x: 38, y: y(0) + 5, 'text-anchor': 'end' }, '0'), s('text', { x: 38, y: y(-0.05) + 9, 'text-anchor': 'end' }, '−5'),
      s('text', { x: 46, y: 20 }, 'new version better'), s('text', { x: 46, y: 264 }, 'new version worse'),
      band(shown.filter((l) => l.hour <= run.end), 0.32), band(shown.filter((l) => l.hour >= run.end), 0.1),
      ...shown.map((l) => s('circle', { cx: x(l.hour), cy: y((l.range[0] + l.range[1]) / 2), r: l.hour === run.end ? 0 : 2.5, fill: 'var(--muted)' })),
    ];
    const colour = at.verdict === 'go on' ? 'var(--ok)' : 'var(--bad)';
    const here = x(run.end);
    kids.push(s('line', { x1: here, x2: here, y1: 34, y2: 246, stroke: colour, 'stroke-width': 2 }));
    if (at.range) kids.push(s('circle', { cx: here, cy: y((at.range[0] + at.range[1]) / 2), r: 6, fill: 'var(--surface)', stroke: colour, 'stroke-width': 3 }));
    kids.push(s('text', { x: 46, y: 292 }, 'hour 1'), s('text', { x: 626, y: 292, 'text-anchor': 'end' }, `hour ${last}`));
    this.chart.replaceChildren(...kids.filter(Boolean));
    this.chart.setAttribute('aria-label', at.range
      ? `The range of the change over ${last} hours. At the decision, in hour ${run.end}, it runs from ${points(at.range[0])} to ${points(at.range[1])} points.`
      : `The decision came in hour ${run.end}, before any answer was judged.`);
  }
}

/* ---------- flow: canary-stage ---------- */

function canaryStage(input) {
  const { kind, share, judged, pick } = input ? JSON.parse(input) : fresh();
  const run = oneStage(kind, share, judged, pick);
  const canary = (400 * share) / 100;

  const place = (api) => (api.narrow
    ? { users: [110, 8, 140, 46], stable: [6, 96, 168, 66], canary: [186, 96, 168, 66], verdict: [56, 210, 248, 62] }
    : { users: [10, 74, 120, 56], stable: [200, 16, 210, 66], canary: [200, 122, 210, 66], verdict: [490, 66, 220, 72] });
  const scene = ({ look, verdict, sub, mark = '', shareNow = share }) => (layer, api) => {
    const p = place(api);
    const box = (id, label, opts) => api.box(id, ...p[id], label, opts);
    box('users', 'all users', { k: null });
    const old = look ? `${look.stable.right} of ${look.stable.judged} right` : `${100 - shareNow} in 100 users`;
    const now = look ? `${look.canary.right} of ${look.canary.judged} right` : `${shareNow} in 100 users`;
    box('stable', 'old version', { sub: old });
    box('canary', 'new version', { sub: now, dim: shareNow === 0, cls: mark && look ? `cb-${mark}` : '' });
    const [u, a, b, v] = [p.users, p.stable, p.canary, p.verdict];
    if (api.narrow) {
      api.arrow('to-old', u[0] + 40, u[1] + u[3] + 2, a[0] + 90, a[1] - 3);
      api.arrow('to-new', u[0] + 100, u[1] + u[3] + 2, b[0] + 78, b[1] - 3, { dim: shareNow === 0, dash: shareNow === 0 });
    } else {
      api.arrow('to-old', u[0] + u[2] + 2, u[1] + 18, a[0] - 4, a[1] + 33);
      api.arrow('to-new', u[0] + u[2] + 2, u[1] + 38, b[0] - 4, b[1] + 33, { dim: shareNow === 0, dash: shareNow === 0 });
    }
    if (!verdict) return;
    if (api.narrow) {
      api.arrow('from-old', a[0] + 84, a[1] + a[3] + 2, v[0] + 84, v[1] - 3, { dim: !look });
      api.arrow('from-new', b[0] + 84, b[1] + b[3] + 2, v[0] + 164, v[1] - 3, { dim: !look });
    } else {
      api.arrow('from-old', a[0] + a[2] + 2, a[1] + 33, v[0] - 4, v[1] + 24, { dim: !look });
      api.arrow('from-new', b[0] + b[2] + 2, b[1] + 33, v[0] - 4, v[1] + 48, { dim: !look });
    }
    box('verdict', verdict, { sub, on: !mark, cls: mark ? `cb-${mark}` : '' });
  };
  const facts = (l) => ({ stable: l.stable, canary: l.canary, verdict: l.range ? { low: points(l.range[0]), high: points(l.range[1]) } : 'nothing judged yet' });
  const range = (l) => (l.range ? `${points(l.range[0])} to ${points(l.range[1])}` : 'nothing judged');

  const steps = [{
    caption: `The new version gets ${canary} of every 400 questions.`,
    why: 'The split is by user, so nobody flips between the two versions. Both run at the same time.',
    render: scene({}), data: { stable: { users_in_100: 100 - share }, canary: { users_in_100: share } },
  }];
  const waits = run.looks.slice(0, run.end - 1);
  const picked = waits.length > 1 ? [waits[0], waits[Math.floor(waits.length / 2)]] : waits;
  for (const l of picked) {
    steps.push({
      caption: `Look ${l.hour}, after ${hours(l.hour)}: wait.`,
      why: l.why === 'too few judged answers' ? `Only ${l.canary.judged} answers of the new version are judged. The rule wants 50 before it says anything.` : `The range runs from ${range(l)} points. It could still be a drop, and it could still be nothing.`,
      render: scene({ look: l, verdict: 'wait', sub: range(l) }), data: facts(l),
    });
  }
  const end = run.looks[run.end - 1];
  const mark = end.verdict === 'go on' ? 'ok' : 'bad';
  const byErrors = end.why === 'errors';
  steps.push({
    caption: `Look ${end.hour}, after ${hours(end.hour)}: ${end.verdict}.`,
    why: byErrors ? `${end.canary.errors} of ${end.canary.requests} questions got no answer from the new version. Errors need no judge, so this rule can act first.`
      : end.verdict === 'roll back' ? `The whole range, ${range(end)} points, is below zero.`
        : end.verdict === 'go on' ? `The lowest end of the range, ${range(end)} points, is above −5.` : 'Two days have passed and the range still allows both. A person decides.',
    render: scene({ look: end, verdict: end.verdict, sub: byErrors ? `${end.canary.errors} of ${end.canary.requests} failed` : range(end), mark }), data: facts(end),
    ask: {
      q: byErrors ? `${end.canary.errors} of ${end.canary.requests} questions to the new version failed. For the old one it is about 1 in 100. What now?`
        : `The change is between ${range(end)} points. The limits are 0 and −5. What does the rule say?`,
      choices: ['roll back', 'go on', 'ask a person'], accept: end.verdict,
      reveal: `${end.verdict[0].toUpperCase()}${end.verdict.slice(1)}: ${end.why}.`,
    },
  });
  const next = { 1: 5, 5: 25, 25: 50, 50: 100 }[share];
  const after = end.verdict === 'roll back' ? 0 : end.verdict === 'go on' ? next : share;
  steps.push({
    caption: after === 0 ? 'Every user is back on the old version.' : after === share ? 'The share stays where it is until a person has decided.' : after === 100 ? 'Everybody gets the new version.' : `The share goes up to ${after} in 100, and the counting starts again.`,
    why: after === 0 ? `One number changed: the share is 0. The ${end.canary.requests} questions that the new version answered stay answered.`
      : after === share ? 'Waiting is safe here: most users still have the old version.' : 'Keep the old version ready. A slow problem can still appear.',
    render: scene({ shareNow: after }), data: { stable: { users_in_100: 100 - after }, canary: { users_in_100: after, answered_so_far: end.canary.requests } },
  });
  return { height: 220, steps };
}

if (!customElements.get('canary-bench')) customElements.define('canary-bench', CanaryBench);
window.LA.flows.register('canary-stage', canaryStage);
