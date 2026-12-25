// "Cost per successful task" lesson: the <cost-routes> and the flow "ledger-join".
// The simulation is copied from code/_lib/cost_ledger.py. If that file changes, change this copy too.
// It is a SIMULATION: no model runs, and "small" and "large" are not any vendor's models. Prices are the reader's input.

/* ---------- logic: start (compared with the Python) ---------- */

/** mulberry32, as in cost_ledger.py. */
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

/** One row per request, and a verdict per answered task. */
function simulate({ n = 500, seed = 186, passPct = 62, badPct = 15 } = {}) {
  const rows = [];
  const verdicts = new Map();
  for (let task = 0; task < n; task++) {
    const draw = rng(seed * 100003 + task);
    const ticket = 500 + Math.trunc(-1200 * Math.log(1 - draw()));
    const verdict = draw() * 100 < passPct;
    let replies = 0;
    for (let attempt = 1; attempt < 13; attempt++) {
      const u = Array.from({ length: 5 }, draw);
      const hit = u[0] < 0.8;
      const row = { task, attempt, outcome: 'ok', fresh: ticket + (hit ? 0 : 1500), cached: hit ? 1500 : 0, output: 100 + Math.trunc(401 * u[1]) };
      if (u[2] * 100 < 3) Object.assign(row, { outcome: 'refused', fresh: 0, cached: 0, output: 0 });
      else if (u[3] * 100 < 2) row.outcome = 'timeout';
      else if (u[4] * 100 < badPct) row.outcome = 'bad format';
      rows.push(row);
      if (row.outcome !== 'refused') replies += 1;
      if (row.outcome === 'ok') { verdicts.set(task, verdict); break; }
      if (replies === 3) break;
    }
  }
  return { rows, verdicts };
}

const priceRow = (row, p) => (row.fresh * p.fresh + row.cached * p.cached + row.output * p.output) / 1e6;

function report(rows, verdicts, p, personCost) {
  const costs = new Map();
  for (const row of rows) costs.set(row.task, (costs.get(row.task) ?? 0) + priceRow(row, p));
  const spend = [...costs.values()].reduce((a, b) => a + b, 0);
  const passed = [...costs.keys()].filter((t) => verdicts.get(t)).length;
  const tasks = costs.size;
  return { requests: rows.length, tasks, passed, costs, spend, perRequest: spend / rows.length, perTask: spend / tasks,
    perSuccess: passed ? spend / passed : null, allIn: (spend + (tasks - passed) * personCost) / tasks };
}

/* ---------- logic: end ---------- */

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
/** Dollars for 1,000 of something. */
const per1000 = (d) => { const v = d * 1000; return `$${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`; };
const fresh = () => ({
  smallPass: 62, smallBad: 15, largePass: 88, person: 5,
  prices: { small: { fresh: 0.1, cached: 0.01, output: 0.5 }, large: { fresh: 2, cached: 0.1, output: 10 } },
});
const PERSON = [0, 0.01, 0.02, 0.05, 0.1, 0.5, 1, 2, 5];
const LARGE_BAD = 3;
const LINES = [
  ['perRequest', 'per 1,000 requests', 'what most dashboards show'],
  ['perTask', 'per 1,000 tickets', 'the repeats are in it'],
  ['perSuccess', 'per 1,000 right answers', 'the wrong ones are paid for too'],
  ['allIn', 'per 1,000 tickets, all in', 'a person does every failed ticket'],
];

const CSS = `
.part > cost-routes { max-width: var(--wide); clear: right; }
cost-routes { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
cost-routes p { margin: 0; }
cost-routes section { padding: var(--box); }
cost-routes section + section { border-top: 1px solid var(--line); }
cost-routes .cr-controls { display: grid; grid-template-columns: 1fr 1fr; gap: 1.1rem 2.5rem; }
cost-routes .cr-label { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: .9375rem; }
cost-routes .cr-label output { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
cost-routes input[type=range] { width: 100%; min-height: 2rem; }
cost-routes .cr-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
cost-routes details { margin-top: 1.1rem; }
cost-routes summary { width: fit-content; padding: .3rem 0; cursor: pointer; }
cost-routes .cr-prices { display: grid; grid-template-columns: 5rem repeat(3, minmax(0, 1fr)); align-items: center; gap: .5rem; margin-top: .5rem; font-size: .875rem; }
cost-routes .cr-prices input { width: 100%; min-width: 0; margin: 0; }
cost-routes .cr-prices input[aria-invalid=true] { border-color: var(--bad); }
cost-routes table { width: 100%; margin: 0; border-collapse: collapse; }
cost-routes :is(th, td) { padding: .65rem .5rem; border-bottom: 1px solid var(--line); text-align: right; vertical-align: top; font-weight: 400; }
cost-routes tr > :first-child { padding-left: 0; text-align: left; }
cost-routes td { font-variant-numeric: tabular-nums; }
cost-routes td b { display: block; font-weight: 600; }
cost-routes .cr-win { display: block; min-height: 1.2em; color: var(--accent); font-size: .8125rem; }
cost-routes .cr-count { margin-top: 1rem; line-height: 1.6; }
@container (max-width: 560px) {
  cost-routes .cr-controls { grid-template-columns: minmax(0, 1fr); }
  cost-routes .cr-prices { grid-template-columns: 3.2rem repeat(3, minmax(0, 1fr)); }
  cost-routes .cr-prices input { padding-inline: .4rem; }
}
.fb.cr-bad { stroke: var(--bad); } .ft.cr-bad { fill: var(--bad); } .ft.cr-ok { fill: var(--ok); }`;
if (!document.getElementById('cost-routes-css')) document.head.append(h('style', { id: 'cost-routes-css' }, CSS));

class CostRoutes extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = fresh();
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `cr-${Math.random().toString(36).slice(2, 8)}`;
    this.syncs = [];
    const slider = (field, label, max, step, show) => {
      const id = `${uid}-${field}`;
      const out = h('output', { for: id });
      const input = h('input', { id, type: 'range', min: 0, max, step, oninput: () => { this.state[field] = Number(input.value); this.changed(); } });
      this.syncs.push(() => { input.value = this.state[field]; out.textContent = show(this.state[field]); input.setAttribute('aria-valuetext', show(this.state[field])); });
      return h('div', {}, h('label', { class: 'cr-label', for: id }, h('span', {}, label), out), input);
    };
    const price = (route, part, label) => {
      const input = h('input', { type: 'number', min: 0, step: 'any', inputmode: 'decimal', 'aria-label': `${route} model, ${label}, dollars per million tokens`,
        oninput: () => {
          const v = Number(input.value);
          const good = input.value.trim() !== '' && Number.isFinite(v) && v >= 0;
          input.setAttribute('aria-invalid', String(!good));
          if (good) { this.state.prices[route][part] = v; this.changed(input); }
        } });
      this.syncs.push((from) => { if (from !== input) { input.value = this.state.prices[route][part]; input.setAttribute('aria-invalid', 'false'); } });
      return input;
    };
    const in100 = (v) => `${v} in 100`;
    const parts = [['fresh', 'new input'], ['cached', 'cached input'], ['output', 'output']];
    this.cells = LINES.map(([key, label, note]) => {
      const [small, large] = [h('td'), h('td')];
      return { key, small, large, el: h('tr', {}, h('th', { scope: 'row' }, label, h('span', { class: 'cr-note', style: 'display:block' }, note)), small, large) };
    });
    this.count = h('p', { class: 'cr-count', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Settings' },
        h('div', { class: 'cr-controls' },
          slider('smallPass', 'Small model: right answers', 100, 1, in100),
          slider('largePass', 'Large model: right answers', 100, 1, in100),
          slider('smallBad', 'Small model: broken format', 60, 5, in100),
          slider('person', 'A failed ticket costs a person', PERSON.length - 1, 1, (i) => `$${PERSON[i].toFixed(2)}`)),
        h('details', {}, h('summary', {}, 'Prices, dollars per million tokens'),
          h('div', { class: 'cr-prices' }, h('span'), ...parts.map(([, label]) => h('span', { class: 'cr-note' }, label)),
            ...['small', 'large'].flatMap((route) => [h('span', {}, route), ...parts.map(([part, label]) => price(route, part, label))]))),
        h('button', { type: 'button', class: 'btn ghost', style: 'margin-top:.6rem', onclick: () => { this.state = fresh(); this.changed(); } }, 'Reset')),
      h('section', { 'aria-label': 'Costs' },
        h('p', { class: 'cr-note', style: 'margin-bottom:.4rem' }, '500 simulated tickets, the same for both. The pass rates are your settings, not measurements of any model.'),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Dollars'), h('th', { scope: 'col' }, 'small'), h('th', { scope: 'col' }, 'large'))),
          h('tbody', {}, ...this.cells.map((c) => c.el))),
        this.count));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed(from) {
    this.draw(from);
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw(from) {
    const { smallPass, smallBad, largePass, person, prices } = this.state;
    this.syncs.forEach((f) => f(from));
    const run = (passPct, badPct, p) => { const s = simulate({ passPct, badPct }); return report(s.rows, s.verdicts, p, PERSON[person]); };
    const small = run(smallPass, smallBad, prices.small);
    const large = run(largePass, LARGE_BAD, prices.large);
    for (const c of this.cells) {
      const [a, b] = [small[c.key], large[c.key]];
      const fill = (cell, mine, other) => cell.replaceChildren(h('b', {}, mine == null ? 'no right answer' : per1000(mine)),
        h('span', { class: 'cr-win' }, mine != null && (other == null || mine < other) ? 'cheaper' : ''));
      fill(c.small, a, b);
      fill(c.large, b, a);
    }
    this.count.textContent = `Small: ${small.requests} requests, ${small.passed} of 500 right. Large: ${large.requests} requests, ${large.passed} of 500 right.`;
  }
}

/* ---------- flow: ledger-join ---------- */

function ledgerJoin(input) {
  const state = input ? JSON.parse(input) : fresh();
  const p = state.prices.small;
  const personCost = PERSON[state.person];
  const { rows, verdicts } = simulate({ passPct: state.smallPass, badPct: state.smallBad });
  const every = report(rows, verdicts, p, personCost);
  const N = 5;
  const some = rows.filter((r) => r.task < N);
  const five = report(some, verdicts, p, personCost);
  const tickets = Array.from({ length: N }, (_, t) => ({ t, tries: some.filter((r) => r.task === t), cost: five.costs.get(t), verdict: verdicts.get(t) }));
  const widest = Math.max(3, ...tickets.map((x) => x.tries.length));
  const ends = { ok: 'answered', timeout: 'timed out', 'bad format': 'bad format', refused: 'refused' };
  const word = (v) => (v === true ? 'right' : v === false ? 'wrong' : 'no answer');

  const rowY = (api, t) => (api.narrow ? 26 + t * 82 : 12 + t * 54);
  const name = (api, t) => (api.narrow ? api.text(`t${t}`, 8, rowY(api, t) - 7, `ticket ${t + 1}`, { muted: true }) : api.text(`t${t}`, 8, rowY(api, t) + 28, `ticket ${t + 1}`, { muted: true }));
  const requests = (layer, api) => {
    const [left, width] = api.narrow ? [8, 344] : [90, 620];
    const w = width / widest;
    tickets.forEach((x) => {
      name(api, x.t);
      x.tries.forEach((r, i) => api.box(`r${x.t}-${i}`, left + i * w, rowY(api, x.t), w - 8, 44, ends[r.outcome], { sub: per1000(priceRow(r, p)), cls: r.outcome === 'ok' ? '' : 'cr-bad', k: 'requests' }));
    });
  };
  const sums = ({ verdict = false, person = false, foot } = {}) => (layer, api) => {
    const left = api.narrow ? 8 : 90;
    tickets.forEach((x) => {
      name(api, x.t);
      const y = rowY(api, x.t);
      // The ticket's total takes the place of its first request.
      api.box(`r${x.t}-0`, left, y, api.narrow ? 104 : 150, 44, per1000(x.cost), { on: !verdict, k: 'totals' });
      if (verdict) {
        const good = x.verdict === true;
        api.text(`v${x.t}`, left + (api.narrow ? 116 : 172), y + 27, word(x.verdict), { cls: good ? 'cr-ok' : 'cr-bad' });
        if (person && !good) api.text(`p${x.t}`, left + (api.narrow ? 190 : 270), y + 27, `+ ${per1000(personCost)}${api.narrow ? '' : ' for a person'}`, { on: true });
      }
    });
    if (foot) {
      if (api.narrow) foot.forEach((line, i) => api.text(`foot${i}`, 8, rowY(api, N) + 8 + i * 24, line, { on: i === foot.length - 1 }));
      else foot.forEach((line, i) => api.text(`foot${i}`, 480, 112 + i * 26, line, { on: i === foot.length - 1 }));
    }
  };
  const first = tickets[0].tries.length;
  const total = per1000(five.spend);
  const ratio = five.perSuccess == null ? 'no right answer, no number' : `${total} ÷ ${five.passed} = ${per1000(five.perSuccess)}`;

  return {
    height: 290,
    steps: [
      { caption: `Five tickets on the small model: ${some.length} requests, each with a price.`, why: 'Every amount here is for 1,000 like it, because one costs far less than a cent.', render: requests,
        data: { requests: some.map(({ task, ...r }) => ({ ticket: task + 1, ...r })) } },
      { caption: `Add the requests of each ticket. All five: ${total}.`, why: 'A request with no usable answer is still paid for, unless it was refused.', render: sums(), data: { totals: tickets.map((x) => per1000(x.cost)) },
        ask: { q: 'How many requests go into the cost of ticket 1?', kind: 'number', accept: first, reveal: first === 1 ? 'One. It was answered the first time.' : `All ${first}. The customer saw one answer, and you paid for every try.` } },
      { caption: `Join the eval's verdicts: ${five.passed} of 5 right.`, why: 'A ticket that never got an answer has no verdict. It counts as not right.', render: sums({ verdict: true }), data: { verdicts: tickets.map((x) => word(x.verdict)) } },
      { caption: five.perSuccess == null ? 'No ticket was right, so there is no cost per right answer.' : 'All the money, divided by the right answers.', render: sums({ verdict: true, foot: [`${total} for five`, `${five.passed} right`, ratio] }), data: { spend: total, right: five.passed },
        ask: five.passed === 0 ? undefined : { q: `The five cost ${total} together. By which number do you divide to get the cost per right answer?`, kind: 'number', accept: five.passed, reveal: 'By the number of right answers. The wrong ones stay in the money and leave the count.' } },
      { caption: `Now a person does the ${5 - five.passed} that failed.`, why: 'Compare the size of that number with the ones on the left.', render: sums({ verdict: true, person: true, foot: ['all in, per ticket:', per1000(five.allIn)] }), data: { person_cost_each: personCost } },
      { caption: `All 500: ${per1000(every.perRequest)} a request, ${every.perSuccess == null ? 'no right answers' : `${per1000(every.perSuccess)} a right answer`}, ${per1000(every.allIn)} all in.`, why: 'Same log, three different answers to "what does it cost?"',
        render: (layer, api) => {
          const items = [['a request', every.perRequest], ['a ticket', every.perTask], ['a right answer', every.perSuccess], ['a ticket, all in', every.allIn]];
          items.forEach(([label, v], i) => (api.narrow ? api.box(`all${i}`, 20, 12 + i * 70, 320, 58, v == null ? 'none' : per1000(v), { sub: label, on: i === 3, k: 'all' }) : api.box(`all${i}`, 10 + i * 178, 90, 166, 70, v == null ? 'none' : per1000(v), { sub: label, on: i === 3, k: 'all' })));
        }, data: { all: { requests: every.requests, tickets: every.tasks, right: every.passed } } },
    ],
  };
}

if (!customElements.get('cost-routes')) customElements.define('cost-routes', CostRoutes);
window.LA.flows.register('ledger-join', ledgerJoin);
