// "RL basics 1" lesson: the <bandit-desk> and the flow "bandit-steps".
// Dice, the rates, the rule and the update are copied from code/_lib/bandit.py. If that file changes, change this copy too.
// The users are simulated: a random number compared with a rate. No model and no person is behind a thumbs up.

/* ---------- port of bandit.py ---------- */

const STYLES = ['steps', 'short', 'example'];
const RATES = [0.5, 0.35, 0.65];

/** mulberry32, as in Python. `state` can be saved and put back. */
class Dice {
  constructor(seed) { this.state = seed >>> 0; }
  random() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  below(n) { return Math.floor(this.random() * n); }
}
const userDice = (seed) => new Dice(1000 + seed);
const pull = (action, dice) => (dice.random() < RATES[action] ? 1 : 0);

/** The action, and how it was chosen: explore, best or tie. */
function choose(estimates, epsilon, dice) {
  if (dice.random() < epsilon) return { action: dice.below(estimates.length), how: 'explore' };
  const top = Math.max(...estimates);
  const best = estimates.flatMap((v, a) => (v === top ? [a] : []));
  return best.length > 1 ? { action: best[dice.below(best.length)], how: 'tie' } : { action: best[0], how: 'best' };
}

const fresh = () => ({ estimates: [0, 0, 0], counts: [0, 0, 0], ups: 0 });
function update(table, action, reward) {
  table.counts[action] += 1;
  table.estimates[action] += (reward - table.estimates[action]) / table.counts[action];
  table.ups += reward;
}

/** One assistant from its first user to its last. */
function learn(seed, epsilon, tries) {
  const table = fresh();
  const [users, own] = [userDice(seed), new Dice(seed)];
  for (let i = 0; i < tries; i++) {
    const { action } = choose(table.estimates, epsilon, own);
    update(table, action, pull(action, users));
  }
  return table;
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
const s = (tag, attrs = {}, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};
const two = (x) => x.toFixed(2);
const pct = (x) => `${Math.round(x * 100)}%`;
const EPSILONS = { 0: '0 (never explore)', 0.01: '0.01', 0.1: '0.1', 0.3: '0.3', 1: '1 (always random)' };

/* ---------- <bandit-desk> ---------- */

const CSS = `
bandit-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
bandit-desk p { margin: 0; }
bandit-desk section { padding: var(--box); }
bandit-desk section + section { border-top: 1px solid var(--line); }
bandit-desk .bd-row { display: grid; grid-template-columns: 7.5rem minmax(0, 1fr) 11rem; gap: .4rem 1rem; align-items: center; margin-bottom: .8rem; }
bandit-desk .bd-row .btn { width: 100%; }
bandit-desk .bd-track { position: relative; height: 1.1rem; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); overflow: hidden; }
bandit-desk .bd-fill { position: absolute; inset: 0 auto 0 0; background: var(--muted); }
bandit-desk .bd-rate { position: absolute; top: 0; bottom: 0; width: 3px; margin-left: -1px; background: var(--accent); }
bandit-desk .bd-num { font-size: .875rem; font-variant-numeric: tabular-nums; }
bandit-desk .bd-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
bandit-desk .bd-buttons { display: flex; flex-wrap: wrap; gap: .6rem; align-items: end; margin-top: .9rem; }
bandit-desk label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; }
bandit-desk .bd-say { margin-top: .9rem; min-height: 3em; line-height: 1.5; }
bandit-desk svg { display: block; width: 100%; max-width: 40rem; height: auto; margin-top: .9rem; }
bandit-desk svg text { fill: var(--muted); font: 400 12px var(--sans); }
bandit-desk svg circle { fill: var(--text); opacity: .55; }
bandit-desk svg line { stroke: var(--line); }
bandit-desk svg .best { stroke: var(--accent); }
@container (max-width: 520px) { bandit-desk .bd-row { grid-template-columns: 7rem minmax(0, 1fr); } bandit-desk .bd-num { grid-column: 1 / -1; margin-bottom: .3rem; } }`;
if (!document.getElementById('bandit-desk-css')) document.head.append(h('style', { id: 'bandit-desk-css' }, CSS));

class BanditDesk extends HTMLElement {
  connectedCallback() {
    if (this.table) return;
    const uid = `bd-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const button = (label, onclick, cls = 'btn') => h('button', { type: 'button', class: cls, onclick }, label);
    this.seedNo = 1;
    this.shown = false;
    this.rows = STYLES.map((style, a) => {
      const fill = h('span', { class: 'bd-fill' });
      const rate = h('span', { class: 'bd-rate', style: `left:${RATES[a] * 100}%` });
      const num = h('p', { class: 'bd-num' });
      const row = h('div', { class: 'bd-row' }, button(style, () => this.byHand(a)), h('div', { class: 'bd-track', 'aria-hidden': 'true' }, fill, rate), num);
      return { row, fill, rate, num };
    });
    this.eps = h('select', { id: `${uid}-e`, onchange: () => { this.restart(); this.changed(`Epsilon is now ${this.eps.value}. The table is empty again, with the same users.`); } },
      ...Object.entries(EPSILONS).map(([value, label]) => h('option', { value, selected: value === '0.1' }, label)));
    this.reveal = button('Show the hidden rates', () => { this.shown = !this.shown; this.draw(); }, 'btn ghost');
    this.say = h('p', { class: 'bd-say', role: 'status' });
    this.many = h('p', { class: 'bd-note', role: 'status', style: 'margin-top:.9rem' });
    this.plot = h('div');
    this.append(
      h('section', { 'aria-label': 'Choose a style yourself' },
        h('p', { class: 'bd-note', style: 'margin-bottom:.9rem' }, 'Press a style to answer the next simulated user with it. The bar is its average reward so far.'),
        ...this.rows.map((r) => r.row), this.say),
      h('section', { 'aria-label': 'Let the rule choose' },
        h('div', { class: 'bd-buttons', style: 'margin-top:0' },
          h('div', {}, h('label', { for: this.eps.id }, 'Epsilon: how often the rule explores'), this.eps),
          button('Rule: 1 user', () => this.byRule(1)), button('Rule: 100 users', () => this.byRule(100), 'btn primary')),
        h('div', { class: 'bd-buttons' }, this.reveal,
          button('Start again, other users', () => { this.seedNo += 1; this.restart(); this.changed(`Seed ${this.seedNo}: other users, empty table.`); }, 'btn ghost'))),
      h('section', { 'aria-label': 'A hundred assistants' },
        button('Run 100 fresh assistants, 500 users each', () => this.crowd()), this.many, this.plot));
    this.restart();
    this.say.textContent = 'No user yet. Every average starts at 0.';
    this.many.textContent = 'Each one uses the epsilon chosen above and its own seed.';
    this.draw();
  }

  /** What the flow reads: the table and both dice, exactly as they stand. */
  get value() {
    if (!this.table) return undefined;
    return JSON.stringify({ epsilon: Number(this.eps.value), estimates: this.table.estimates, counts: this.table.counts, ups: this.table.ups, users: this.users.state, own: this.own.state });
  }

  restart() {
    this.table = fresh();
    this.users = userDice(this.seedNo);
    this.own = new Dice(this.seedNo);
  }

  byHand(action) {
    const reward = pull(action, this.users);
    update(this.table, action, reward);
    this.changed(`You showed ${STYLES[action]}. Reward ${reward}. Its average is now ${two(this.table.estimates[action])} over ${this.table.counts[action]}.`);
  }

  byRule(times) {
    const picked = [0, 0, 0];
    let last;
    for (let i = 0; i < times; i++) {
      const { action, how } = choose(this.table.estimates, Number(this.eps.value), this.own);
      const reward = pull(action, this.users);
      update(this.table, action, reward);
      picked[action] += 1;
      last = { action, how, reward };
    }
    const why = { explore: 'It explored', best: 'It took the highest average', tie: 'Averages were tied, so it drew one' };
    this.changed(times === 1 ? `${why[last.how]}: ${STYLES[last.action]}. Reward ${last.reward}.`
      : `For ${times} users the rule chose ${STYLES.map((n, a) => `${n} ${picked[a]}`).join(', ')}.`);
  }

  changed(text) {
    this.say.textContent = text;
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { estimates, counts, ups } = this.table;
    this.rows.forEach(({ fill, rate, num }, a) => {
      fill.style.width = `${estimates[a] * 100}%`;
      rate.hidden = !this.shown;
      num.textContent = `${counts[a] ? two(estimates[a]) : 'no average'}, ${counts[a]} ${counts[a] === 1 ? 'user' : 'users'}${this.shown ? `. Rate ${two(RATES[a])}` : ''}`;
    });
    this.reveal.textContent = this.shown ? 'Hide the rates' : 'Show the hidden rates';
    const n = counts.reduce((x, y) => x + y, 0);
    if (n) this.say.append(h('br'), `${ups} thumbs up from ${n} ${n === 1 ? 'user' : 'users'}: ${two(ups / n)} each.`);
  }

  crowd() {
    const epsilon = Number(this.eps.value);
    const runs = Array.from({ length: 100 }, (_, seed) => learn(seed, epsilon, 500));
    const scores = runs.map((r) => r.ups / 500);
    const mostly = STYLES.map((_, a) => runs.filter((r) => r.counts.indexOf(Math.max(...r.counts)) === a).length);
    const sorted = [...scores].sort((x, y) => x - y);
    this.many.textContent = `Epsilon ${epsilon}. ${mostly[2]} of 100 used example most, ${mostly[0]} used steps most, ${mostly[1]} used short most. Average reward per user ${two(scores.reduce((x, y) => x + y, 0) / 100)}; the worst assistant got ${two(sorted[0])}, the best ${two(sorted[99])}. Each dot is one assistant.`;
    const x = (v) => 20 + ((v - 0.25) / 0.5) * 320;
    const svg = s('svg', { viewBox: '0 0 360 140', role: 'img', 'aria-label': `One hundred dots, one per assistant, by average reward, from ${two(sorted[0])} to ${two(sorted[99])}.` });
    for (const v of [0.3, 0.4, 0.5, 0.6, 0.7]) svg.append(s('text', { x: x(v), y: 134, 'text-anchor': 'middle' }, String(v)));
    svg.append(s('line', { x1: 20, y1: 116, x2: 340, y2: 116 }), s('line', { class: 'best', x1: x(0.65), y1: 18, x2: x(0.65), y2: 116 }), s('text', { x: x(0.65), y: 12, 'text-anchor': 'middle' }, 'always example'));
    const pile = {};
    for (const v of sorted) {
      const bin = Math.round(v * 100);
      pile[bin] = (pile[bin] ?? 0) + 1;
      svg.append(s('circle', { cx: x(bin / 100), cy: 118 - pile[bin] * 6.2, r: 2.8 }));
    }
    this.plot.replaceChildren(svg);
  }
}

/* ---------- flow: bandit-steps ---------- */

function banditSteps(input) {
  const start = input ? JSON.parse(input) : { epsilon: 0.1, ...fresh(), users: 1001, own: 1 };
  const users = new Dice(0); users.state = start.users;
  const own = new Dice(0); own.state = start.own;
  const table = { estimates: [...start.estimates], counts: [...start.counts], ups: start.ups };
  const copy = () => ({ estimates: [...table.estimates], counts: [...table.counts] });

  /** Three styles on the left, the user on the right. */
  const scene = (now, { picked, reward, fresher } = {}) => (layer, api) => {
    const [w, ux, uw] = api.narrow ? [160, 256, 96] : [250, 520, 180];
    STYLES.forEach((name, a) => {
      const y = 16 + a * 74;
      const n = now.counts[a];
      api.box(`style-${a}`, 8, y, w, 58, name, { on: a === picked, sub: n ? `${two(now.estimates[a])} over ${n}` : 'no average yet', k: 'table', cls: '' });
    });
    api.box('user', ux, 90, uw, 58, reward == null ? 'next user' : `reward ${reward}`, { on: reward != null, k: 'reward' });
    if (picked != null) api.arrow('go', 8 + w + 4, 45 + picked * 74, ux - 5, 119, { on: reward == null });
    if (fresher) api.text('sum', 10, 256, fresher, { size: 15, k: 'update' });
  };

  const steps = [{
    caption: 'The table as you left it. The rule takes over.',
    why: `Epsilon is ${start.epsilon}: it explores ${pct(start.epsilon)} of the time.`,
    render: scene(copy()), data: { table: copy() },
  }];
  const HOW = { explore: 'The dice said explore', best: 'Highest average', tie: 'A tie, so the dice chose' };
  for (let i = 1; i <= 4; i++) {
    const before = copy();
    const { action, how } = choose(table.estimates, start.epsilon, own);
    steps.push({ caption: `User ${i}. ${HOW[how]}: ${STYLES[action]}.`, render: scene(before, { picked: action }), data: { table: before, chosen: STYLES[action], how } });
    const reward = pull(action, users);
    update(table, action, reward);
    const [old, n, now] = [before.estimates[action], table.counts[action], table.estimates[action]];
    const line = `${two(old)} + (${reward} - ${two(old)}) / ${n} = ${two(now)}`;
    steps.push({
      caption: reward ? 'Thumbs up: reward 1. Only that row moves.' : 'No thumbs up: reward 0. Only that row moves.',
      render: scene(copy(), { picked: action, reward, fresher: line }), data: { table: copy(), reward, update: line },
      ...(i === 2 ? { ask: { q: `${STYLES[action]} had ${two(old)} over ${n - 1}. The reward is ${reward}. What is its new average?`, kind: 'number', accept: Number(two(now)), tolerance: 0.011, reveal: line } } : {}),
    });
  }
  return { height: 280, steps };
}

if (!customElements.get('bandit-desk')) customElements.define('bandit-desk', BanditDesk);
window.LA.flows.register('bandit-steps', banditSteps);
