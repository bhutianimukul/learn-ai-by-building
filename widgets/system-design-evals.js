// "System design: an eval pipeline" lesson: the <pipeline-desk> and the flow "one-bad-change".
// The port below is a copy of the arithmetic of code/_lib/eval_desk.py. If that file changes, change this copy too.
// The company and all numbers are invented. No model runs here.

/* ---------- the port ---------- */

export const NEEDS = { answers: 20000, minutes: 10, drop: 5, days: 3, dollars: 600, people: 6, labelled_bad: 30 };
const RIGHT = 90;
const FLIP = 8;
const MERGES = 60;
const PUSHES = 180;
const SMOKE = 50;
const SECONDS = 15;
const AT_ONCE = 10;
const LABEL_MINUTES = 3;
const ANSWER = 0.0075;
export const JUDGES = { large: { catch: 90, clear: 96, dollars: 0.0075 }, small: { catch: 60, clear: 90, dollars: 0.000375 } };

export const seen = (right, judge) => (right * JUDGES[judge].clear + (100 - right) * (100 - JUDGES[judge].catch)) / 10000;

export function needed(judge, right = RIGHT, drop = 5) {
  const before = seen(right, judge);
  const after = seen(right - drop, judge);
  const gap = before - after;
  if (gap <= 1e-9) return null;
  return Math.ceil(((1.96 + 0.84) ** 2 * (before * (1 - before) + after * (1 - after))) / gap ** 2 - 1e-6);
}

export function month(d) {
  const j = JUDGES[d.judge];
  const runs = { push: PUSHES, merge: MERGES, night: 30 }[d.full];
  return {
    minutes: d.full === 'night' ? 0 : (d.cases * SECONDS) / AT_ONCE / 60,
    drop: (100 * (1.96 + 0.84) * Math.sqrt(FLIP / 100 / d.cases)) / ((j.catch + j.clear - 100) / 100),
    before: d.full !== 'night',
    days: d.live ? needed(d.judge) / d.live : Infinity,
    dollars: runs * d.cases * (ANSWER + j.dollars) + PUSHES * SMOKE * ANSWER + 30 * d.live * j.dollars,
    people: (d.labels * LABEL_MINUTES) / 60,
    labelled_bad: (d.labels * 4 * (100 - RIGHT)) / 100,
  };
}

export function brokenLimits(d, needs = NEEDS) {
  const m = month(d);
  const broken = [];
  if (m.minutes > needs.minutes) broken.push('waiting');
  if (m.drop > needs.drop) broken.push('small falls');
  if (!m.before) broken.push('after the merge');
  if (m.days > needs.days) broken.push('days');
  if (m.dollars > needs.dollars) broken.push('dollars');
  if (m.people > needs.people) broken.push('people');
  if (m.labelled_bad < needs.labelled_bad) broken.push('labels');
  return broken;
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
const whole = (x) => Math.round(x).toLocaleString('en-US');
const dayText = (x) => (x === Infinity ? 'never' : x < 0.95 ? 'under a day' : `${x.toFixed(1)} days`);
const STEPS = { cases: [100, 200, 300, 400, 600, 1000], live: [0, 100, 200, 400, 1000, 2000, 20000], labels: [0, 20, 40, 80, 120, 160] };
const WISH = { full: 'push', cases: 1000, live: 20000, judge: 'large', labels: 160 };

/* ---------- <pipeline-desk> ---------- */

const CSS = `
.part > pipeline-desk { max-width: var(--wide); clear: right; }
pipeline-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
pipeline-desk p, pipeline-desk ul { margin: 0; }
pipeline-desk section { padding: var(--box); }
pipeline-desk section + section { border-top: 1px solid var(--line); }
.part pipeline-desk h4 { margin: 0 0 .9rem; }
pipeline-desk .pd-controls { display: grid; gap: 1.1rem; }
pipeline-desk .pd-label { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: .9375rem; }
pipeline-desk .pd-label output { font-weight: 600; font-variant-numeric: tabular-nums; }
pipeline-desk input[type=range] { width: 100%; min-height: 2rem; }
pipeline-desk .pd-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
pipeline-desk .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
pipeline-desk .pd-verdict { font-weight: 600; line-height: 1.6; }
pipeline-desk .pd-rows { list-style: none; padding: 0; margin: 1rem 0 0; display: grid; gap: .5rem; }
pipeline-desk .pd-rows li { margin: 0; display: grid; grid-template-columns: 1.2rem minmax(0, 1.7fr) minmax(0, .9fr) minmax(0, 1fr); gap: .25rem .75rem; font-size: .9375rem; line-height: 1.5; font-variant-numeric: tabular-nums; }
pipeline-desk .pd-rows .pd-allowed { color: var(--muted); }
pipeline-desk .bad { color: var(--bad); }
pipeline-desk .ok { color: var(--ok); }
@container (max-width: 520px) {
  pipeline-desk .pd-rows li { grid-template-columns: 1.2rem minmax(0, 1fr) auto; }
  pipeline-desk .pd-rows .pd-allowed { grid-column: 2 / -1; font-size: .875rem; }
}
.fb.pd-bad { stroke: var(--bad); } .ft.pd-bad { fill: var(--bad); } .fb.pd-ok { stroke: var(--ok); } .ft.pd-ok { fill: var(--ok); }`;

class PipelineDesk extends HTMLElement {
  connectedCallback() {
    if (this.plan) return;
    this.plan = { ...WISH };
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `pd-${Math.random().toString(36).slice(2, 8)}`;
    this.syncs = [];
    const buttons = (field, label, options) => h('div', {}, h('div', { class: 'pd-label' }, label),
      h('div', { class: 'pd-buttons', role: 'group', 'aria-label': label }, ...options.map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.plan[field] = value; this.changed(); } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(this.plan[field] === value)));
        return b;
      })));
    const slider = (field, label) => {
      const out = h('output', { for: `${uid}-${field}` });
      const bar = h('input', { id: `${uid}-${field}`, type: 'range', min: 0, max: STEPS[field].length - 1, step: 1, oninput: () => { this.plan[field] = STEPS[field][Number(bar.value)]; this.changed(); } });
      this.syncs.push(() => {
        bar.value = STEPS[field].indexOf(this.plan[field]);
        out.textContent = whole(this.plan[field]);
        bar.setAttribute('aria-valuetext', out.textContent);
      });
      return h('div', {}, h('label', { class: 'pd-label', for: `${uid}-${field}` }, h('span', {}, label), out), bar);
    };
    this.verdict = h('p', { class: 'pd-verdict', role: 'status' });
    this.rows = h('ul', { class: 'pd-rows' });
    this.append(
      h('section', { 'aria-label': 'Your pipeline' }, h('h4', {}, 'Your pipeline'), h('div', { class: 'pd-controls' },
        buttons('full', 'The full eval set runs', [['push', 'On every push'], ['merge', 'Before a merge'], ['night', 'Every night']]),
        slider('cases', 'Examples in the full set'),
        slider('live', 'Live answers judged a day, of 20,000'),
        buttons('judge', 'The judge', [['large', 'Large model'], ['small', 'Small model']]),
        slider('labels', 'Answers a person labels a week'),
        h('div', {}, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.plan = { ...WISH }; this.changed(); } }, 'Reset')))),
      h('section', { 'aria-label': 'What it means' }, h('h4', {}, 'Seven limits'), this.verdict, this.rows));
    this.draw();
  }

  get value() { return this.plan ? JSON.stringify(this.plan) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((f) => f());
    const m = month(this.plan);
    const broken = brokenLimits(this.plan);
    this.verdict.replaceChildren(broken.length
      ? h('span', { class: 'bad' }, `Breaks: ${broken.join(', ')}.`)
      : h('span', { class: 'ok' }, 'Keeps every limit.'));
    const row = (limit, name, value, allowed) => {
      const bad = broken.includes(limit);
      return h('li', { class: bad ? 'bad' : '' }, h('span', { 'aria-hidden': 'true' }, bad ? '✗' : '✓'), h('span', {}, name), h('span', {}, value), h('span', { class: 'pd-allowed' }, allowed));
    };
    this.rows.replaceChildren(
      row('waiting', 'A pull request waits', `${m.minutes.toFixed(1)} min`, `at most ${NEEDS.minutes} min`),
      row('small falls', 'Smallest fall the set shows', `${m.drop.toFixed(1)} points`, `at most ${NEEDS.drop} points`),
      row('after the merge', 'Before the merge?', m.before ? 'yes' : 'no', 'must be yes'),
      row('days', 'A fall of 5 points is noticed in', dayText(m.days), `at most ${NEEDS.days} days`),
      row('dollars', 'Bill', `$${whole(m.dollars)} a month`, `at most $${NEEDS.dollars}`),
      row('people', 'People', `${m.people.toFixed(1)} h a week`, `at most ${NEEDS.people} h`),
      row('labels', 'Wrong answers labelled', `${whole(m.labelled_bad)} a month`, `at least ${NEEDS.labelled_bad}`));
  }
}

/* ---------- flow: one-bad-change ---------- */

function oneBadChange(input) {
  const plan = input ? JSON.parse(input) : WISH;
  const m = month(plan);
  const shows = m.drop <= 5;
  const night = plan.full === 'night';
  const names = ['small set\nevery push', night ? 'merge' : `full set\n${whole(plan.cases)} examples`, night ? `full set\n${whole(plan.cases)}, at night` : 'merge', `live judge\n${whole(plan.live)} a day`];
  const at = (api, i) => (api.narrow ? [12, 8 + i * 86, 176, 60] : [8 + i * 180, 30, 152, 66]);
  const scene = (now, marks = {}, subs = {}) => (layer, api) => {
    names.forEach((label, i) => {
      const [x, y, w, hh] = at(api, i);
      if (i) {
        const o = { dim: i > now, dash: i > now };
        if (api.narrow) api.arrow(`a${i}`, x + 88, y - 25, x + 88, y - 3, o);
        else api.arrow(`a${i}`, x - 27, y + 33, x - 3, y + 33, o);
      }
      api.box(`s${i}`, x, y, w, hh, label, { on: i === now && !marks[i], dim: i > now, cls: marks[i] ? `pd-${marks[i]}` : '', k: 'change' });
      if (subs[i]) api.text(`t${i}`, api.narrow ? x + w + 10 : x + w / 2, api.narrow ? y + 35 : y + hh + 24, subs[i], { anchor: api.narrow ? 'start' : 'middle', muted: true });
    });
  };
  const setAt = night ? 2 : 1;
  const mergeAt = night ? 1 : 2;
  const chance = shows ? 'most likely' : 'most likely not';
  const steps = [
    { caption: 'One sentence of the prompt changes. It breaks 5 answers in 100, and nobody knows that yet.', why: 'At 20,000 answers a day this is 1,000 more wrong answers a day, if it gets out.',
      render: scene(-1), data: { change: { breaks: '5 in 100' } } },
    { caption: 'The small set of 50 code checks passes.', why: 'It finds crashes, empty replies and broken formats. This change has none of them.',
      render: scene(0, { 0: 'ok' }, { 0: 'passes' }), data: { change: { small_set: 'passes' } } },
  ];
  if (night) steps.push({ caption: 'The change is merged. The full set has not run.', why: 'About two changes merge each day. If the night run falls, you must first find out which one it was.',
    render: scene(mergeAt, { 0: 'ok' }, { 0: 'passes', 1: 'it is out' }), data: { change: { merged: true } } });
  const reveal = `With ${whole(plan.cases)} examples and the ${plan.judge} judge, the smallest fall it shows 8 times in 10 is ${m.drop.toFixed(1)} points.`;
  steps.push({ caption: shows ? `The full set shows the fall. ${night ? 'The team turns the change back in the morning.' : 'The merge is stopped.'}` : 'The full set is as red and green as always. The fall is lost in the noise.', why: reveal,
    render: scene(setAt, { [setAt]: shows ? 'ok' : 'bad' }, { 0: 'passes', [setAt]: shows ? 'sees it' : 'too few' }), data: { change: { smallest_fall_shown: `${m.drop.toFixed(1)} points` } },
    ask: { q: 'Does the full set show a fall of 5 points?', choices: ['most likely', 'most likely not'], accept: chance, reveal } });
  const extra = m.days === Infinity ? null : whole(1000 * m.days);
  steps.push({ caption: m.days === Infinity ? 'If it gets out, nothing measures it. Guests write to you.' : `If it gets out, the live judge shows it after ${m.days < 0.95 ? 'less than a day' : `about ${m.days.toFixed(1)} days`}.`,
    why: m.days === Infinity ? 'No live answer is judged in this pipeline.' : `${whole(needed(plan.judge))} judged answers are needed, and ${whole(plan.live)} come each day. Until then: about ${extra} more wrong answers.`,
    render: scene(3, { [setAt]: shows ? 'ok' : 'bad', 3: m.days <= 3 ? 'ok' : 'bad' }, { 0: 'passes', [setAt]: shows ? 'sees it' : 'too few', 3: m.days === Infinity ? 'nothing' : dayText(m.days) }), data: { change: { days_until_noticed: m.days === Infinity ? 'never' : m.days.toFixed(2) } } });
  return { height: 190, steps };
}

if (!document.getElementById('pipeline-desk-css')) document.head.append(h('style', { id: 'pipeline-desk-css' }, CSS));
if (!customElements.get('pipeline-desk')) customElements.define('pipeline-desk', PipelineDesk);
window.LA.flows.register('one-bad-change', oneBadChange);
