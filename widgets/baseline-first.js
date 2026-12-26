// "When a simple baseline beats a neural network or an LLM" lesson: the <rung-bench> and the flow "three-rungs".
// The wrong shares are measured by code/1-neural-networks/baseline-first.py. The money comes from the reader.

/* ---------- logic: start ---------- */

const TASKS = {
  messages: {
    label: 'Messages', what: 'Wrong: the wrong category, on 90 held-out messages.',
    options: [['One queue for all', 75 / 90, '75 of 90'], ['Counting words', 53 / 90, '53 of 90'], ['Language model (recorded)', 47 / 90, '47 of 90']],
  },
  calls: {
    label: 'Seconds of a call', what: 'Wrong: the guess is more than 2 seconds off, on 1,000 new calls.',
    options: [['Always the average', 0.653, '65.3%'], ['Line, known columns', 0.036, '3.6%'], ['Network, 16 neurons', 0.22, '22.0%']],
  },
  digits: {
    label: 'Digits', what: 'Wrong: another digit, on 600 test pictures.',
    options: [['Always the same digit', 0.9, '90%'], ['Closest average picture', 89 / 600, '89 of 600'], ['Network, 16 neurons', 47 / 600, '47 of 600']],
  },
};
const SIMPLE_FIXED = 200;
const VOLUMES = [1000, 3000, 10000, 30000, 100000, 300000, 1000000];
const MISTAKES = [0.01, 0.03, 0.1, 0.3, 1, 3];
const FIXED = [200, 500, 1000, 3000, 10000];
const PRICES = [0, 0.1, 0.5, 2, 10];                 // dollars per 1,000 calls

/** The three options with the reader's money: the same sum as bill() in the lesson's step 4. */
function bills({ task, volume, mistake, fixed, price }) {
  const requests = VOLUMES[volume];
  const each = MISTAKES[mistake];
  return TASKS[task].options.map(([label, wrong, shown], i) => {
    const run = [0, SIMPLE_FIXED, FIXED[fixed] + (requests * PRICES[price]) / 1000][i];
    const lost = requests * wrong * each;
    return { label, wrong, shown, run, lost, total: run + lost };
  });
}
function winner(list) {
  return list.reduce((best, o, i) => (o.total < list[best].total ? i : best), 0);
}

/* ---------- logic: end ---------- */

const fresh = () => ({ task: 'messages', volume: 2, mistake: 2, fixed: 1, price: 2 });
const round = (x) => Math.round(x).toLocaleString('en-US');
const money = (x) => `${x < 0 ? '−' : ''}$${round(Math.abs(x))}`;
const cents = (x) => (x < 1 ? `$${x.toFixed(2)}` : `$${x}`);
const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};

const CSS = `
.part > rung-bench { max-width: var(--wide); clear: right; }
rung-bench { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
rung-bench p { margin: 0; }
rung-bench .rb-body { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); gap: 1.5rem; padding: var(--box); }
rung-bench .rb-side { display: grid; gap: 1.1rem; align-content: start; min-width: 0; }
rung-bench .rb-label { display: block; color: var(--muted); font-size: .875rem; line-height: 1.45; }
rung-bench .rb-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
rung-bench input[type=range] { width: 100%; }
rung-bench .rb-row { padding: .7rem .85rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
rung-bench .rb-row.on { border-color: var(--accent); }
rung-bench .rb-top { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .1rem 1rem; }
rung-bench .rb-top span:last-child { font-family: var(--mono); }
rung-bench .rb-bar { display: flex; height: 12px; margin: .45rem 0 .35rem; }
rung-bench .rb-run { background: var(--accent); }
rung-bench .rb-lost { background: var(--muted); }
rung-bench .rb-key { display: inline-block; width: .8em; height: .8em; margin-right: .3em; vertical-align: -.05em; }
@container (max-width: 640px) { rung-bench .rb-body { grid-template-columns: minmax(0, 1fr); } }`;

class RungBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('rung-bench-css')) document.head.append(h('style', { id: 'rung-bench-css' }, CSS));
    const uid = `rb-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = fresh();
    this.tabs = Object.entries(TASKS).map(([key, t]) => h('button', { type: 'button', class: 'btn', 'data-task': key, onclick: () => { this.state.task = key; this.changed(); } }, t.label));
    this.sliders = [
      ['volume', 'Requests per month:', VOLUMES, round],
      ['mistake', 'Cost of one mistake:', MISTAKES, cents],
      ['fixed', 'Looking after the third option, per month:', FIXED, money],
      ['price', 'Third option, per 1,000 calls:', PRICES, cents],
    ].map(([key, text, values, show]) => {
      const input = h('input', { id: `${uid}-${key}`, type: 'range', min: 0, max: values.length - 1, step: 1, oninput: () => { this.state[key] = Number(input.value); this.changed(); } });
      const shown = h('output', { for: input.id });
      return { key, values, show, input, shown, row: h('div', {}, h('label', { class: 'rb-label', for: input.id }, text, ' ', shown), input) };
    });
    this.what = h('p', { class: 'rb-label' });
    this.rows = h('div', { class: 'rb-side' });
    this.verdict = h('p', { role: 'status' });
    this.append(h('div', { class: 'rb-body' },
      h('div', { class: 'rb-side' },
        h('div', { class: 'rb-buttons', role: 'group', 'aria-label': 'Task' }, ...this.tabs),
        ...this.sliders.map((s) => s.row),
        h('p', { class: 'rb-label' }, `The first option costs nothing to run, the second ${money(SIMPLE_FIXED)} a month to look after. All money here is invented.`),
        h('div', { class: 'rb-buttons' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = fresh(); this.changed(); } }, 'Reset'))),
      h('div', { class: 'rb-side' }, this.what, this.rows, this.verdict,
        h('p', { class: 'rb-label' }, h('span', { class: 'rb-key rb-run' }), 'running it   ', h('span', { class: 'rb-key rb-lost' }), 'its mistakes'))));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { state } = this;
    this.tabs.forEach((b) => { const on = b.dataset.task === state.task; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('primary', on); });
    for (const { key, values, show, input, shown } of this.sliders) {
      input.value = state[key];
      shown.textContent = show(values[state[key]]);
      input.setAttribute('aria-valuetext', shown.textContent);
    }
    const list = bills(state);
    const best = winner(list);
    const most = Math.max(...list.map((o) => o.total));
    this.what.textContent = TASKS[state.task].what;
    this.rows.replaceChildren(...list.map((o, i) => h('div', { class: `rb-row${i === best ? ' on' : ''}` },
      h('div', { class: 'rb-top' }, h('span', {}, o.label), h('span', {}, money(o.total))),
      h('div', { class: 'rb-bar', 'aria-hidden': 'true' },
        h('div', { class: 'rb-run', style: `width:${(100 * o.run) / most}%` }), h('div', { class: 'rb-lost', style: `width:${(100 * o.lost) / most}%` })),
      h('p', { class: 'rb-label' }, `${o.shown} wrong · running ${money(o.run)} · mistakes ${money(o.lost)}`))));
    this.verdict.textContent = `Cheapest per month: ${list[best].label.toLowerCase()}.`;
  }
}

/* ---------- flow: three-rungs ---------- */

function threeRungs(input) {
  const state = input ? JSON.parse(input) : fresh();
  const list = bills(state);
  const best = winner(list);
  const each = MISTAKES[state.mistake];
  const requests = VOLUMES[state.volume];
  const short = { messages: ['one queue', 'count words', 'model'], calls: ['average', 'line', 'network'], digits: ['one digit', 'average pic', 'network'] }[state.task];
  const step1 = { saves: list[0].lost - list[1].lost, costs: list[1].run - list[0].run };
  const step2 = { saves: list[1].lost - list[2].lost, costs: list[2].run - list[1].run };

  // `seen` options are drawn, `gap` 1 or 2 shows what the step up brings, `end` marks the winner.
  const draw = (seen, gap, end) => (layer, api) => {
    const w = api.narrow ? 110 : 190;
    const xs = api.narrow ? [4, 125, 246] : [20, 265, 510];
    const ys = [150, 100, 50];
    for (let i = 0; i < seen; i += 1) {
      api.box(`o${i}`, xs[i], ys[i], w, 58, short[i], { sub: `${list[i].shown} wrong`, size: api.narrow ? 14 : 16, on: end ? i === best : i === seen - 1, dim: end && i !== best });
      api.text(`t${i}`, xs[i] + w / 2, ys[i] + 78, money(list[i].total), { anchor: 'middle', mono: true, size: 14 });
      if (i) api.arrow(`a${i}`, xs[i - 1] + w - 24, ys[i - 1] - 2, xs[i] - 3, ys[i] + 30, {});
    }
    api.text('head', xs[0], 22, `${round(requests)} requests, ${cents(each)} per mistake`, { size: 14, muted: true });
    if (gap) {
      const s = gap === 1 ? step1 : step2;
      api.text('g1', xs[0], 262, `fewer mistakes save ${money(s.saves)}`, { size: 15 });
      api.text('g2', xs[0], 286, `running it costs ${money(s.costs)} more`, { size: 15 });
    }
    if (end) api.text('g1', xs[0], 262, `ship: ${short[best]}`, { size: 16 });
  };
  const data = (n) => Object.fromEntries(list.slice(0, n).map((o, i) => [`o${i}`, `running ${money(o.run)} + mistakes ${money(o.lost)} = ${money(o.total)}`]));
  const worth = (s) => (s.saves > s.costs ? 'The step is worth it.' : 'The step is not worth it at this volume.');
  const up = list[2].total < list[1].total;

  return {
    height: 300,
    steps: [
      { caption: `The floor: ${list[0].shown} wrong, ${money(list[0].total)} a month.`, why: 'It costs nothing to run. All of the bill is mistakes.', render: draw(1), data: data(1) },
      { caption: `The simple one: ${list[1].shown} wrong.`, why: `Its bill: ${money(list[1].run)} to look after, and ${money(list[1].lost)} for mistakes.`, render: draw(2), data: data(2) },
      { caption: `First step up: saves ${money(step1.saves)}, costs ${money(step1.costs)}.`, why: worth(step1), render: draw(2, 1), data: data(2) },
      {
        caption: `The heavy one: ${list[2].shown} wrong, ${money(list[2].total)} a month.`, why: `${money(list[2].run)} to run, ${money(list[2].lost)} for mistakes.`, render: draw(3), data: data(3),
        ask: {
          q: `The third option gets ${list[2].shown} wrong, the second ${list[1].shown}. Running it costs ${money(step2.costs)} more a month. With ${round(requests)} requests at ${cents(each)} per mistake, is it cheaper than the second?`,
          choices: ['yes', 'no'], accept: up ? 'yes' : 'no',
          reveal: step2.saves > 0 ? `Fewer mistakes save ${money(step2.saves)}, against ${money(step2.costs)} more to run.` : `It makes more mistakes than the second option, so it saves nothing.`,
        },
      },
      { caption: step2.saves > 0 ? `Second step up: saves ${money(step2.saves)}, costs ${money(step2.costs)}.` : 'Second step up: more mistakes and more to run.', why: worth(step2), render: draw(3, 2), data: data(3) },
      { caption: `Cheapest at these numbers: ${list[best].label.toLowerCase()}.`, why: 'Another volume or another price can turn this round. So can a gap that was luck.', render: draw(3, 0, true), data: data(3) },
    ],
  };
}

if (!customElements.get('rung-bench')) customElements.define('rung-bench', RungBench);
window.LA.flows.register('three-rungs', threeRungs);
