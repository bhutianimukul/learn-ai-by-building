// "Budgets and graceful failure" lesson: the <budget-day> and the flow "one-question-budget".
// The logic below is a port of run_day in code/_lib/budgets.py. If that file changes, change this copy too.
// It is a SIMULATION: no model runs, a stand-in says how many tokens a reply used. Money is in millionths of a dollar.

/* ---------- logic, as in budgets.py ---------- */

const PRICES = { large: [2, 10], small: [0.1, 0.5] };
const LADDER = [['large', 3000, 500], ['small', 800, 250]];
const DOLLAR = 1000000;
const LARGE_SHARE = 80;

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
/** Python's round: a half goes to the even neighbour. */
const round = (x) => { const f = Math.floor(x); return x - f === 0.5 ? f + (f % 2) : Math.round(x); };
const cost = (model, tokensIn, tokensOut) => round(tokensIn * PRICES[model][0] + tokensOut * PRICES[model][1]);

class Ledger {
  constructor(limits) {
    this.limits = { ...limits };
    this.spent = Object.fromEntries(Object.keys(limits).map((k) => [k, 0]));
    this.held = { ...this.spent };
  }
  open(name, limit) { if (!(name in this.limits)) { this.limits[name] = limit; this.spent[name] = 0; this.held[name] = 0; } }
  room(name, share = 100) { return Math.floor((this.limits[name] * share) / 100) - this.spent[name] - this.held[name]; }
  hold(names, amount, share = 100) {
    const no = names.find((n) => this.room(n, share) < amount) ?? null;
    if (no === null) for (const n of names) this.held[n] += amount;
    return no;
  }
  settle(names, amount, used) { for (const n of names) { this.held[n] -= amount; this.spent[n] += used; } }
}

function choose(ledger, names) {
  let reason = null;
  for (const [model, tokensIn, cap] of LADDER) {
    const amount = cost(model, tokensIn, cap);
    const no = ledger.hold(names, amount, model === 'large' ? LARGE_SHARE : 100);
    if (no === null) return [model, amount, reason];
    reason = no;
  }
  return ['saved', 0, reason];
}

function message(rung, meter) {
  if (meter === null) return null;
  const own = meter.startsWith('user:');
  if (rung === 'small') return `Short answers for the rest of today.${own ? ' You have used most of your daily allowance.' : ' This is not about your account.'}`;
  if (own) return "You have reached today's limit. It starts again at 00:00 UTC. Here is the closest help article.";
  return 'The assistant is paused until 00:00 UTC. This is not about your account. Here is the closest help article.';
}

function questions(seed = 5, script = true) {
  const [draw, out] = [rng(seed), []];
  for (let user = 0; user < 400; user++) {
    const n = 1 + Math.floor(draw() * 7);
    for (let i = 0; i < n; i++) out.push([480 + Math.floor(draw() * 840), `u${user}`, draw(), draw()]);
  }
  if (script) for (let k = 0; k < 3120; k++) out.push([540 + Math.floor(k / 4), 'script', draw(), draw()]);
  return out.sort((a, b) => a[0] - b[0]);
}
const usedTokens = (cap, luck) => Math.floor(cap * (0.2 + 0.8 * luck));

function runDay({ everyone = null, perUser = null, stepDown = true, script = true, seed = 5 } = {}) {
  const ledger = new Ledger(everyone === null ? {} : { all: round(everyone * DOLLAR) });
  const rows = [];
  let spent = 0;
  for (const [minute, user, luckLarge, luckSmall] of questions(seed, script)) {
    const names = everyone === null ? [] : ['all'];
    if (perUser !== null) {
      ledger.open(`user:${user}`, round(perUser * DOLLAR));
      names.unshift(`user:${user}`);
    }
    const before = names.map((n) => ({ name: n, limit: ledger.limits[n], spent: ledger.spent[n] }));
    let [rung, amount, reason] = ['refused', cost(...LADDER[0]), null];
    if (stepDown) [rung, amount, reason] = choose(ledger, names);
    else {
      reason = ledger.hold(names, amount);
      if (reason === null) rung = 'large';
    }
    let used = 0;
    if (rung in PRICES) {
      const [, tokensIn, cap] = LADDER[rung === 'large' ? 0 : 1];
      used = cost(rung, tokensIn, usedTokens(cap, rung === 'large' ? luckLarge : luckSmall));
      ledger.settle(names, amount, used);
    }
    spent += used;
    rows.push({ minute, user, rung, reason, used, amount, before });
  }
  const people = rows.filter((r) => r.user !== 'script');
  const count = (rung) => people.filter((r) => r.rung === rung).length;
  return {
    spent, questions: people.length, large: count('large'), small: count('small'), saved: count('saved'), refused: count('refused'),
    script: rows.filter((r) => r.user === 'script').reduce((s, r) => s + r.used, 0),
    firstNo: people.find((r) => r.rung !== 'large')?.minute ?? null, rows, people,
  };
}
const clock = (m) => (m === null ? 'never' : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);

/* ---------- page ---------- */

const START = { everyone: 20, perUser: null, stepDown: false, script: true };
const cache = new Map();
const dayOf = (state) => {
  const id = JSON.stringify(state);
  if (!cache.has(id)) cache.set(id, runDay(state));
  return cache.get(id);
};
const money = (micros, digits = 2) => `$${(micros / DOLLAR).toFixed(digits)}`;
const KINDS = [['large', 'full answer'], ['small', 'short answer'], ['saved', 'saved article'], ['refused', 'refused']];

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
.part > budget-day { max-width: var(--wide); clear: right; }
budget-day { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
budget-day p { margin: 0; }
budget-day section { padding: var(--box); }
budget-day section + section { border-top: 1px solid var(--line); }
budget-day .bd-controls { display: grid; grid-template-columns: 1fr 1fr; gap: 1.1rem; }
budget-day .bd-label { display: block; margin: 0 0 .35rem; font-size: .9375rem; }
budget-day .bd-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
budget-day .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 0 0 1px var(--text); }
budget-day .bd-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
budget-day .bd-key { display: flex; flex-wrap: wrap; gap: .3rem 1.1rem; margin-top: .5rem; font-size: .875rem; }
budget-day .bd-key span::before { content: ''; display: inline-block; width: .8rem; height: .8rem; margin-right: .4rem; vertical-align: -.05rem; background: var(--bd-fill); }
budget-day .bd-bars { display: flex; align-items: flex-end; height: 9rem; margin-top: .75rem; border-bottom: 1px solid var(--line); }
budget-day .bd-bars > div { flex: 1; min-width: 0; margin-right: 3px; display: flex; flex-direction: column-reverse; height: 100%; }
budget-day .bd-bars i { display: block; background: var(--bd-fill); transition: height .3s; }
budget-day .bd-large { --bd-fill: var(--ok); }
budget-day .bd-small { --bd-fill: var(--accent); }
budget-day .bd-saved { --bd-fill: var(--muted); }
budget-day .bd-refused { --bd-fill: var(--bad); }
budget-day .bd-hours { display: flex; font: 400 .8125rem/1.6rem var(--mono); color: var(--muted); }
budget-day .bd-hours span { flex: 1; min-width: 0; }
budget-day dl { margin: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; }
budget-day dt { color: var(--muted); font-size: .875rem; }
budget-day dd { margin: 0; font-size: 1.25rem; font-weight: 600; font-variant-numeric: tabular-nums; }
budget-day .bd-say { margin-top: 1rem; line-height: 1.6; }
@container (max-width: 520px) { budget-day .bd-controls { grid-template-columns: minmax(0, 1fr); } budget-day dl { grid-template-columns: 1fr 1fr; } }
@media (prefers-reduced-motion: reduce) { budget-day .bd-bars i { transition: none; } }
.bq-track { fill: var(--line); } .bq-spent { fill: var(--muted); } .bq-ask { fill: var(--accent); } .bq-no { fill: var(--bad); }
.bq-mark { stroke: var(--text); stroke-width: 2; }`;
if (!document.getElementById('budget-day-css')) document.head.append(h('style', { id: 'budget-day-css' }, CSS));

const HOURS = Array.from({ length: 14 }, (_, i) => 8 + i);

class BudgetDay extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { ...START };
    this.syncs = [];
    const group = (field, label, options) => h('div', {},
      h('span', { class: 'bd-label' }, label),
      h('div', { class: 'bd-buttons', role: 'group', 'aria-label': label }, ...options.map(([text, value]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(this.state[field] === value)));
        return b;
      })));
    this.bars = h('div', { class: 'bd-bars', role: 'img' }, ...HOURS.map(() => h('div', {}, ...KINDS.map(([kind]) => h('i', { class: `bd-${kind}` })))));
    const stat = (label) => { const dd = h('dd'); return [h('div', {}, h('dt', {}, label), dd), dd]; };
    const stats = ['Spent that day', 'Of it, the script', 'People: full answers', 'First person affected'].map(stat);
    this.numbers = stats.map((s) => s[1]);
    this.say = h('p', { class: 'bd-say', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'The limits' },
        h('div', { class: 'bd-controls' },
          group('everyone', 'Everybody together, per day', [['no limit', null], ['$10', 10], ['$15', 15], ['$20', 20]]),
          group('perUser', 'Per user, per day', [['none', null], ['$0.05', 0.05], ['$0.10', 0.1]]),
          group('stepDown', 'When a limit is near', [['refuse at the limit', false], ['step down', true]]),
          group('script', 'The script with the bug', [['running', true], ['off', false]]))),
      h('section', { 'aria-label': 'The day of the 400 people' },
        h('p', { class: 'bd-note' }, 'Simulated. Questions from people, by the hour they were asked.'),
        this.bars,
        h('div', { class: 'bd-hours', 'aria-hidden': 'true' }, ...HOURS.map((x) => h('span', {}, x % 2 ? '' : String(x).padStart(2, '0')))),
        h('div', { class: 'bd-key' }, ...KINDS.map(([kind, text]) => h('span', { class: `bd-${kind}` }, text)))),
      h('section', { 'aria-label': 'Totals' }, h('dl', {}, ...stats.map((s) => s[0])), this.say));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((f) => f());
    const day = dayOf(this.state);
    const hours = HOURS.map((x) => day.people.filter((r) => Math.floor(r.minute / 60) === x));
    const top = Math.max(...hours.map((rows) => rows.length));
    [...this.bars.children].forEach((column, i) => [...column.children].forEach((bar, k) => {
      const n = hours[i].filter((r) => r.rung === KINDS[k][0]).length;
      bar.setAttribute('style', `height:${(100 * n) / top}%`);
    }));
    this.bars.setAttribute('aria-label', `People's questions from 08:00 to 22:00: ${KINDS.filter(([k]) => day[k]).map(([k, text]) => `${day[k]} ${text}`).join(', ')}.`);
    [money(day.spent), this.state.script ? money(day.script) : '–', `${day.large.toLocaleString('en')} of ${day.questions.toLocaleString('en')}`, clock(day.firstNo)]
      .forEach((text, i) => { this.numbers[i].textContent = text; });
    this.say.textContent = verdict(this.state, day);
  }
}

function verdict(state, day) {
  const cut = day.questions - day.large;
  if (!cut) {
    if (state.everyone === null && state.perUser === null) return state.script ? `Nobody notices anything, and nothing stops the script. It costs ${money(day.script)}.` : 'An ordinary day without limits. Nothing goes wrong, today.';
    if (!state.script) return 'An ordinary day under these limits. Nobody notices them.';
    return state.perUser === null ? 'Nobody is affected.' : `The script is stopped at ${money(state.perUser * DOLLAR)}, and no person notices anything.`;
  }
  const people = (n) => `${n.toLocaleString('en')} of ${day.questions.toLocaleString('en')} questions from people`;
  const cause = state.script && state.perUser === null ? ' The script used up what was theirs.' : state.perUser === 0.05 ? ' $0.05 is less than some people need on an ordinary day.' : ` An ordinary day ${state.stepDown ? 'comes too close to' : 'costs more than'} the limit for everybody.`;
  return state.stepDown ? `Everybody gets something, but ${people(cut)} get less than the full answer.${cause}` : `${people(cut)} are refused.${cause}`;
}

/* ---------- flow: one-question-budget ---------- */

const nice = (n) => n.toLocaleString('en');

function oneQuestion(input) {
  const state = input ? JSON.parse(input) : START;
  const row = dayOf(state).people.find((r) => r.minute >= 900);       // the first person's question from 15:00 on
  const worst = cost(...LADDER[0]);
  const share = state.stepDown ? LARGE_SHARE : 100;
  const label = (m) => (m.name === 'all' ? 'everybody today' : 'this user today');
  const allowed = (m, s) => Math.floor((m.limit * s) / 100);
  const fits = (m, amount, s) => allowed(m, s) - m.spent >= amount;
  const digits = (m) => (m.name === 'all' ? 2 : 3);
  const meters = row.before;
  const stopper = meters.findIndex((m) => !fits(m, worst, share));
  const seen = stopper < 0 ? meters : meters.slice(0, stopper + 1);
  const NAMES = { large: 'full answer', small: 'short answer', saved: 'saved article', refused: 'refused' };
  const told = row.rung === 'refused' ? 'Error 429. Please try again.' : message(row.rung, row.reason);

  /** The question, one bar per meter, and the outcome. `upTo` meters are checked, `asks` is the amount being tried. */
  const draw = ({ upTo = 0, small = false, outcome = false, settled = false }) => (layer, api) => {
    const w = api.W - 20;
    const asks = small ? cost(...LADDER[1]) : worst;
    api.box('question', 10, 8, api.narrow ? w : 330, 48, `a question at ${clock(row.minute)}`, { sub: `may cost ${nice(asks)} millionths of a dollar`, k: 'question', on: !upTo && !outcome });
    if (!meters.length) api.text('none', 10, 100, 'no limits are set, so nothing is checked', { muted: true });
    meters.forEach((m, i) => {
      const y = 84 + i * 82;
      const checked = i < upTo;
      const s = small ? 100 : share;
      const x = (micros) => (Math.min(micros, m.limit) / m.limit) * w;
      const ok = fits(m, asks, s);
      const now = m.spent + (settled ? row.used : 0);
      api.text(`m-${i}`, 10, y, `${label(m)}: ${money(now, digits(m))} of ${money(m.limit, digits(m))}`, { muted: !checked });
      api.h('rect', { 'data-id': `t-${i}`, class: 'bq-track', x: 10, y: y + 12, width: w, height: 20, rx: 3 });
      api.h('rect', { 'data-id': `s-${i}`, class: 'bq-spent', x: 10, y: y + 12, width: Math.max(1, x(now)), height: 20, rx: 3 });
      if (checked && !settled) {
        const from = Math.min(x(m.spent), w - 3);
        api.h('rect', { 'data-id': `a-${i}`, class: ok ? 'bq-ask' : 'bq-no', x: 10 + from, y: y + 8, width: Math.min(w - from, Math.max(3, x(asks))), height: 28, rx: 2 });
      }
      if (share < 100) {
        api.h('line', { 'data-id': `l-${i}`, class: 'bq-mark', x1: 10 + w * 0.8, x2: 10 + w * 0.8, y1: y + 6, y2: y + 38 });
        api.text(`n-${i}`, 10 + w * 0.8, y + 54, 'large model up to here', { anchor: 'end', muted: true, size: 13 });
      }
    });
    if (outcome) {
      const y = 262;
      api.box('answer', 10, y, api.narrow ? w : 330, 48, NAMES[row.rung], { sub: row.rung in PRICES ? (settled ? `cost ${nice(row.used)}` : `${nice(row.amount)} held`) : 'costs nothing', k: 'answer', on: true });
    }
  };
  const data = (extra = {}) => ({ question: { at: clock(row.minute), worst_case: worst },
    meters: Object.fromEntries(meters.map((m) => [m.name === 'all' ? 'all' : 'user', { spent: m.spent, limit: m.limit }])), ...extra });
  const answer = { rung: row.rung, held: row.rung in PRICES ? row.amount : 0, reason: row.reason === null ? null : row.reason === 'all' ? 'all' : 'user' };

  const steps = [{ caption: `A person asks a question at ${clock(row.minute)}. First: what can it cost at most?`, why: '3,000 tokens in at $2 and at most 500 out at $10 per million.', render: draw({}), data: data(),
    ask: { q: 'How many millionths of a dollar must be free for the large model?', kind: 'number', accept: worst, reveal: '3,000 × 2 + 500 × 10 = 11,000.' } }];
  seen.forEach((m, i) => {
    const ok = fits(m, worst, share);
    const free = Math.max(0, allowed(m, share) - m.spent);
    steps.push({ caption: `${m.name === 'all' ? 'The meter for everybody' : "This user's meter"} says ${ok ? 'yes' : 'no'}.`,
      why: `${nice(free)} of the ${nice(allowed(m, share))} for the large model are free. It needs ${nice(worst)}.`, render: draw({ upTo: i + 1 }), data: data() });
  });
  if (stopper >= 0 && state.stepDown) {
    steps.push({ caption: `Next rung: the small model needs ${nice(cost(...LADDER[1]))}, and may use the whole limit.`, why: row.rung === 'small' ? 'It fits on every meter.' : 'Even that does not fit any more.', render: draw({ upTo: meters.length, small: true }), data: data() });
  }
  const small = row.rung === 'small' || row.rung === 'saved';
  steps.push({ caption: row.rung in PRICES ? (meters.length ? `The ${row.rung} model answers. Its worst case is held on ${meters.length === 1 ? 'the meter' : 'both meters'} until it is done.` : 'The large model answers. Nobody counts.') : 'No model is called.',
    why: row.reason === null ? '' : `The meter that forced this: ${row.reason === 'all' ? 'everybody’s' : 'the user’s own'}.`, render: draw({ upTo: meters.length, small, outcome: true }), data: data({ answer }) });
  if (row.rung in PRICES) {
    steps.push({ caption: `The reply was shorter than its cap: it cost ${nice(row.used)}, not ${nice(row.amount)}.`, why: meters.length ? 'The hold goes away and the real cost is booked.' : '', render: draw({ upTo: meters.length, small, outcome: true, settled: true }), data: data({ answer: { ...answer, held: 0, cost: row.used } }) });
  }
  if (told) steps.push({ caption: `The user reads: “${told}”`, why: row.rung === 'refused' ? 'That is what a product says when nobody wrote a message. Trying again cannot work before midnight.' : 'It says what happened and whose limit it was.', render: draw({ upTo: meters.length, small, outcome: true, settled: true }), data: data({ answer: { ...answer, held: 0, message: told } }) });
  return { height: 320, steps };
}

if (!customElements.get('budget-day')) customElements.define('budget-day', BudgetDay);
window.LA.flows.register('one-question-budget', oneQuestion);
