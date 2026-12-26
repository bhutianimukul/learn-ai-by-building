// "Working on an AI team" lesson: the <team-weeks> planner and the flow "one-week".
// The problems, the rules and the weekly loop are copied from code/_lib/team_weeks.py. If that file changes, change
// this copy too. A SIMULATION with invented numbers: no model runs, no real team.

const LATER = {
  'reply too short': { rate: 45, days: 2, removes: 0.9, needs: 'AI engineer', complaints: 1, unsafe: false },
  'e-bike questions': { rate: 60, days: 5, removes: 0.8, needs: 'domain expert', complaints: 3, unsafe: false },
};
const PROBLEMS = {
  'old prices': { rate: 110, days: 6, removes: 0.8, needs: 'domain expert', complaints: 9, unsafe: false },
  'wrong page found': { rate: 90, days: 8, removes: 0.7, needs: 'data engineer', complaints: 4, unsafe: false },
  'reply cut off': { rate: 60, days: 2, removes: 0.9, needs: 'AI engineer', complaints: 7, unsafe: false },
  'half answered': { rate: 50, days: 5, removes: 0.6, needs: 'AI engineer', complaints: 2, unsafe: false },
  'too slow': { rate: 30, days: 6, removes: 0.9, needs: 'platform engineer', complaints: 14, unsafe: false },
  'bad brake advice': { rate: 20, days: 7, removes: 0.9, needs: 'domain expert', complaints: 0, unsafe: true },
  'stiff tone': { rate: 10, days: 3, removes: 0.9, needs: 'AI engineer', complaints: 21, unsafe: false },
};
const ABOUT = { ...PROBLEMS, ...LATER };
const MADE_BY = { 'reply cut off': 'reply too short' };
const [E_BIKE_WEEK, WEEKS] = [5, 12];
const TEAM = ['AI engineer', 'domain expert', 'data engineer', 'platform engineer'];

const goodOf = (truth) => 1000 - Object.values(truth).reduce((a, b) => a + b, 0);
const perDay = (name, rate) => (rate * ABOUT[name].removes) / ABOUT[name].days;
const RULES = {
  gain: (name, rate) => (ABOUT[name].unsafe ? 1e6 : 0) + perDay(name, rate),
  noise: (name) => ABOUT[name].complaints,
};

/** One row per week, with what was true and what the team knew on Monday, and what each day was spent on. */
export function simulate({ reading = true, rule = 'gain', team = TEAM } = {}) {
  const truth = Object.fromEntries(Object.entries(PROBLEMS).map(([n, p]) => [n, p.rate]));
  let known = { ...truth };
  const fixed = [];
  let doing = null;
  let left = 0;
  const rows = [{ week: 0, good: goodOf(truth), finished: [], unseen: 0 }];
  for (let week = 1; week <= WEEKS; week += 1) {
    if (week === E_BIKE_WEEK) truth['e-bike questions'] = LATER['e-bike questions'].rate;
    const monday = { ...truth };
    const before = goodOf(truth);
    if (reading) known = { ...truth };
    const open = () => Object.keys(known).filter((n) => !fixed.includes(n) && team.includes(ABOUT[n].needs));
    const ranked = open().map((n) => ({ name: n, score: RULES[rule](n, known[n]), rate: known[n] })).sort((a, b) => b.score - a.score);
    const carried = doing;
    const finished = [];
    const spent = reading ? ['read'] : [];
    let days = reading ? 4 : 5;
    while (days > 0) {
      if (doing === null) {
        const choices = open();
        if (!choices.length) break;
        doing = choices.reduce((a, b) => (RULES[rule](b, known[b]) > RULES[rule](a, known[a]) ? b : a));
        left = ABOUT[doing].days;
      }
      const used = Math.min(days, left);
      for (let i = 0; i < used; i += 1) spent.push(doing);
      days -= used;
      left -= used;
      if (left === 0) {
        truth[doing] = Math.round(truth[doing] * (1 - ABOUT[doing].removes));
        if (MADE_BY[doing]) truth[MADE_BY[doing]] = LATER[MADE_BY[doing]].rate;
        fixed.push(doing);
        finished.push(doing);
        doing = null;
      }
    }
    while (spent.length < 5) spent.push('');
    const unseen = Object.entries(truth).reduce((a, [n, v]) => a + (n in known ? 0 : v), 0);
    const hidden = Object.entries(monday).reduce((a, [n, v]) => a + (n in known ? 0 : v), 0);
    rows.push({ week, good: goodOf(truth), finished, unseen, before, monday, known: { ...known }, hidden, ranked, carried, spent });
  }
  return rows;
}

/* ---------- small helpers ---------- */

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
}
const pct = (v) => `${(v / 10).toFixed(1)}%`;

const CSS = `
.part > team-weeks { max-width: var(--wide); clear: right; }
team-weeks { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
team-weeks section { padding: var(--box); }
team-weeks section + section { border-top: 1px solid var(--line); }
team-weeks p { margin: 0; line-height: 1.6; }
team-weeks .tw-label { display: block; margin: 0 0 .4rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
team-weeks .tw-set + .tw-set { margin-top: .9rem; }
team-weeks .tw-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
team-weeks .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 0 0 1px var(--text); }
team-weeks .btn[aria-pressed=false] { color: var(--muted); }
team-weeks svg { display: block; width: 100%; height: auto; margin-top: .9rem; }
team-weeks svg text { fill: var(--muted); font: 13px var(--sans); }
team-weeks .tw-axis { stroke: var(--line); }
team-weeks .tw-mine { fill: none; stroke: var(--text); stroke-width: 2.5; }
team-weeks .tw-usual { fill: none; stroke: var(--muted); stroke-width: 1.5; stroke-dasharray: 5 5; }
team-weeks .tw-dot { fill: var(--text); }
team-weeks .tw-now { stroke: var(--accent); stroke-width: 1.5; }
team-weeks input[type=range] { width: 100%; min-height: 2rem; accent-color: var(--accent); }
team-weeks .tw-result { margin-top: .75rem; }
team-weeks .tw-quiet { margin-top: .5rem; color: var(--muted); font-size: .875rem; }
.tw-f-bar { fill: var(--muted); } .tw-f-bar.on { fill: var(--accent); } .tw-f-bar.new { fill: var(--bad); }`;
if (!document.getElementById('team-weeks-css')) document.head.append(make('style', { id: 'team-weeks-css' }, CSS));

class TeamWeeks extends HTMLElement {
  connectedCallback() {
    if (!this.plan) this.build();
    this.watcher = new ResizeObserver(() => { if ((this.clientWidth < 560) !== this.small) this.draw(); });
    this.watcher.observe(this);
  }

  disconnectedCallback() { this.watcher?.disconnect(); this.watcher = null; }

  get value() { return this.plan ? JSON.stringify(this.plan) : undefined; }

  build() {
    this.plan = { reading: true, rule: 'gain', team: [...TEAM], week: 5 };
    this.picks = [];
    const button = (words, isOn, act) => {
      const b = make('button', { type: 'button', class: 'btn', onclick: () => { act(); this.changed(); } }, words);
      b.sync = () => b.setAttribute('aria-pressed', String(isOn()));
      this.picks.push(b);
      return b;
    };
    const set = (label, ...buttons) => make('div', { class: 'tw-set' }, make('span', { class: 'tw-label' }, label),
      make('div', { class: 'tw-buttons', role: 'group', 'aria-label': label }, ...buttons));
    const one = (field, value, words) => button(words, () => this.plan[field] === value, () => { this.plan[field] = value; });
    this.plot = make('div');
    this.dial = make('input', { type: 'range', min: 1, max: WEEKS, step: 1, value: this.plan.week, 'aria-label': 'Week to look at',
      oninput: () => { this.plan.week = Number(this.dial.value); this.changed(); } });
    this.dialName = make('span', { class: 'tw-label' });
    this.story = make('p', { class: 'tw-result', role: 'status' });
    this.sum = make('p', { class: 'tw-quiet' });
    this.append(
      make('section', { 'aria-label': 'The habits and the team' },
        set('Reading replies', one('reading', true, 'one day every week'), one('reading', false, 'only once, at the start')),
        set('What to fix next', one('rule', 'gain', 'most replies saved per day'), one('rule', 'noise', 'most complaints')),
        set('On the team (press to remove)', ...TEAM.map((who) => button(who, () => this.plan.team.includes(who), () => {
          this.plan.team = TEAM.filter((t) => (t === who ? !this.plan.team.includes(who) : this.plan.team.includes(t)));
        })))),
      make('section', { 'aria-label': 'Twelve weeks' }, this.plot, this.dialName, this.dial, this.story, this.sum));
    this.draw();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const mine = simulate(this.plan);
    const usual = simulate();
    this.small = this.clientWidth > 0 && this.clientWidth < 560;
    this.picks.forEach((b) => b.sync());
    const W = this.small ? 340 : 720;
    const [left, right, top, bottom] = [46, W - 14, 34, 176];
    const X = (w) => left + (w / WEEKS) * (right - left);
    const Y = (v) => bottom - ((v - 600) / 400) * (bottom - top);
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} 202`);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', `Good replies, week by week. Your plan: ${mine.map((r) => pct(r.good)).join(', ')}. The weekly plan with the full team: ${usual.map((r) => pct(r.good)).join(', ')}.`);
    mark(svg, 'text', { x: 0, y: 14 }, this.small ? 'Good replies. Dashed: the first plan' : 'Good replies. Solid: your plan. Dashed: the plan this page opens with');
    for (const v of [600, 800, 1000]) {
      mark(svg, 'line', { class: 'tw-axis', x1: left, x2: right, y1: Y(v), y2: Y(v) });
      mark(svg, 'text', { x: left - 6, y: Y(v) + 4, 'text-anchor': 'end' }, `${v / 10}%`);
    }
    const line = (rows) => rows.map((r) => `${X(r.week).toFixed(1)},${Y(r.good).toFixed(1)}`).join(' ');
    mark(svg, 'line', { class: 'tw-now', x1: X(this.plan.week), x2: X(this.plan.week), y1: top - 8, y2: bottom });
    mark(svg, 'polyline', { class: 'tw-usual', points: line(usual) });
    mark(svg, 'polyline', { class: 'tw-mine', points: line(mine) });
    for (const r of mine) mark(svg, 'circle', { class: 'tw-dot', cx: X(r.week), cy: Y(r.good), r: 3 });
    for (let w = 0; w <= WEEKS; w += this.small ? 4 : 2) mark(svg, 'text', { x: X(w), y: 196, 'text-anchor': w === WEEKS ? 'end' : 'middle' }, w === 0 ? 'start' : `week ${w}`);
    this.plot.replaceChildren(svg);

    const now = mine[this.plan.week];
    const last = mine[WEEKS];
    const brake = mine.find((r) => r.finished.includes('bad brake advice'));
    this.dialName.textContent = `Look at week ${this.plan.week}`;
    this.story.textContent = `Week ${now.week}: ${pct(now.before)} good on Monday, ${pct(now.good)} on Friday. `
      + (now.finished.length ? `Finished: ${now.finished.join(', ')}.` : now.spent.some((d) => d && d !== 'read') ? 'No fix finished.' : 'Nothing left on the list that this team can fix.')
      + (now.week === E_BIKE_WEEK ? ' On Monday the shop began to rent out e-bikes.' : '');
    this.sum.textContent = `After 12 weeks: ${pct(last.good)} good. ${last.unseen ? `${pct(last.unseen)} of the replies fail in ways that are not on the team's list. ` : ''}`
      + (brake ? `The bad brake advice was fixed in week ${brake.week}.` : 'The bad brake advice was never fixed.');
  }
}

/* ---------- flow: one-week ---------- */

function oneWeek(input) {
  const plan = input ? JSON.parse(input) : { reading: true, rule: 'gain', team: TEAM, week: 5 };
  const r = simulate(plan)[plan.week];
  const names = Object.keys(r.monday).sort((a, b) => r.monday[b] - r.monday[a]);
  const bars = (values, showHidden) => (layer, api) => {
    const [x, wide] = api.narrow ? [128, 170] : [190, 420];
    names.forEach((n, i) => {
      const y = 10 + i * 28;
      const missing = !(n in r.known);
      const v = values[n];
      api.text(`n-${n}`, x - 10, y + 15, n, { anchor: 'end', size: api.narrow ? 12 : 14, muted: v == null });
      if (v == null) { api.text(`v-${n}`, x, y + 15, 'not on the list', { size: 13, muted: true }); return; }
      const w = Math.max(2, (v / 110) * wide);
      api.h('rect', { 'data-id': `b-${n}`, class: `tw-f-bar${showHidden && missing ? ' new' : ''}`, x, y, width: w, height: 18, rx: 3 });
      api.text(`v-${n}`, x + w + 8, y + 15, String(v), { mono: true, size: 13, k: 'replies in 1,000' });
    });
  };
  const chosen = r.carried ?? r.ranked[0]?.name;
  const rank = (layer, api) => {
    const x = api.narrow ? 12 : 60;
    if (!r.ranked.length) { api.text('none', x, 40, 'Nothing on the list that this team can fix.', { size: 14 }); return; }
    r.ranked.forEach(({ name, rate }, i) => {
      const p = ABOUT[name];
      const y = 26 + i * 30;
      const sum = plan.rule === 'gain' ? `${rate} × ${p.removes} ÷ ${p.days} = ${perDay(name, rate).toFixed(1)}${p.unsafe ? '  unsafe' : ''}` : `${p.complaints} complaints`;
      api.text(`r-${name}`, x, y, name, { on: name === chosen, size: api.narrow ? 13 : 15 });
      api.text(`s-${name}`, api.narrow ? 136 : 260, y, sum, { mono: true, on: name === chosen, size: api.narrow ? 12 : 14 });
    });
  };
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const week = (layer, api) => {
    DAYS.forEach((d, i) => {
      const words = r.spent[i] || 'free';
      if (api.narrow) api.box(`d-${i}`, 70, 8 + i * 46, 270, 38, words, { on: words === 'read', dim: words === 'free', k: null, size: 14 });
      else api.box(`d-${i}`, 20 + i * 138, 60, 128, 64, words.replace(/ (?=\S+$)/, '\n'), { on: words === 'read', dim: words === 'free', k: null, size: 14 });
      api.text(`w-${i}`, api.narrow ? 16 : 84 + i * 138, api.narrow ? 32 + i * 46 : 44, d, { muted: true, anchor: api.narrow ? 'start' : 'middle' });
    });
  };
  const friday = (layer, api) => {
    const [x, wide] = api.narrow ? [20, 320] : [60, 600];
    [['Monday', r.before], ['Friday', r.good]].forEach(([label, v], i) => {
      const y = 40 + i * 76;
      api.text(`l-${label}`, x, y - 10, `${label}: ${pct(v)} good`, { on: i === 1 });
      api.h('rect', { 'data-id': `g-${label}`, class: `tw-f-bar${i ? ' on' : ''}`, x, y, width: (v / 1000) * wide, height: 24, rx: 3 });
    });
    api.text('note', x, 176, r.finished.length ? `finished: ${r.finished.join(', ')}` : 'no fix finished this week', { muted: true, size: api.narrow ? 12 : 14 });
  };
  const change = r.good - r.before;
  return {
    height: 270,
    steps: [
      { caption: `Monday of week ${r.week}: what is true.`, why: 'Replies in 1,000 that fail, by kind. Only the simulation can see this without reading.', render: bars(r.monday, false), data: { 'replies in 1,000': r.monday } },
      { caption: plan.reading ? 'The team reads replies. Now its list is true.' : 'The team works from the list of the first week.', why: r.hidden ? 'Red in the truth, missing on the list.' : 'Nothing is missing from the list this Monday.',
        render: r.hidden ? bars(r.known, false) : bars(r.monday, true), data: { list: r.known },
        ask: { q: 'How many replies in 1,000 fail in a way that is not on the team\'s list?', kind: 'number', accept: r.hidden, reveal: r.hidden ? `${r.hidden}. Nobody works on them.` : '0. Every kind of failure is on the list.' } },
      { caption: r.carried ? `Go on with "${r.carried}". It is not finished yet.` : chosen ? `Next: "${chosen}".` : 'The list is empty.', why: plan.rule === 'gain' ? 'Replies × share the fix removes ÷ days. An unsafe failure goes first, whatever its number.' : 'Ordered by how many customers wrote in.', render: rank, data: { first: chosen ?? 'nothing' } },
      { caption: 'The five days.', why: plan.reading ? 'One day of reading and measuring, four of fixing.' : 'Five days of fixing. Nobody looks.', render: week, data: { days: r.spent.map((d) => d || 'free') } },
      { caption: `Friday: ${pct(r.good)} good (${change >= 0 ? '+' : '−'}${Math.abs(change / 10).toFixed(1)} points).`, why: r.finished.includes('reply cut off') ? 'The fix worked, and it made a new problem: some replies are now too short.' : change === 0 ? 'A flat week is normal. The work was real, and no fix was ready.' : 'Share it, also when it is small or negative.', render: friday, data: { Monday: pct(r.before), Friday: pct(r.good) } },
    ],
  };
}

if (!customElements.get('team-weeks')) customElements.define('team-weeks', TeamWeeks);
window.LA.flows.register('one-week', oneWeek);
