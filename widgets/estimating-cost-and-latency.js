// "Estimate cost and latency before building" lesson: the <cost-envelope> and the flow "one-question-cost".
// The arithmetic is copied from code/_lib/envelope.py. If that file changes, change this copy too.
// No model runs. Prices and the limit are vendors' numbers read on 2026-12-26; the rest are assumptions the reader sets.

/* ---------- logic: start (compared with the Python) ---------- */

const PRICES = { small: { input: 0.1, output: 0.5 }, large: { input: 2, output: 10 } };
const SPEED = { small: { first_ms: 500, per_second: 100 }, large: { first_ms: 900, per_second: 60 } };
const START_LIMITS = { requests: 4000, input: 2000000, output: 400000 };

/** The reader's settings as a design: stages in order, one step each. */
function designOf({ model, input, output, check }) {
  return [
    { name: 'rewrite', model: 'small', input: 400, output: 40 },
    { name: 'search', ms: 150 },
    { name: 'answer', model, input, output },
    ...(check ? [{ name: 'check', model: 'small', input: 900, output: 10 }] : []),
  ];
}

const stepCost = (s) => (s.model ? (s.input * PRICES[s.model].input + s.output * PRICES[s.model].output) / 1e6 : 0);
const stepMs = (s, speed) => ('ms' in s ? s.ms : speed[s.model].first_ms + (1000 * s.output) / speed[s.model].per_second);

function estimate(state) {
  const design = designOf(state);
  // The reader sets the writing speed of the model that writes the reply. The small steps keep theirs.
  const speedOf = (s) => (s.name === 'answer' ? { ...SPEED, [s.model]: { ...SPEED[s.model], per_second: state.rate } } : SPEED);
  let now = 0;
  const rows = design.map((s) => {
    const start = now;
    now += stepMs(s, speedOf(s));
    return { name: s.name, step: s, start, end: now, cost: stepCost(s) };
  });
  const answer = rows.find((r) => r.name === 'answer');
  const question = rows.reduce((a, r) => a + r.cost, 0);
  const perMinute = (state.perDay * state.busy) / 100 / 60;
  const used = design.filter((s) => s.model === state.model);
  const load = {
    requests: perMinute * used.length,
    input: perMinute * used.reduce((a, s) => a + s.input, 0),
    output: perMinute * used.reduce((a, s) => a + s.output, 0),
  };
  return { rows, question, month: question * state.perDay * 30, first: state.check ? now : answer.start + SPEED[state.model].first_ms, end: now,
    perMinute, load, over: Object.keys(START_LIMITS).filter((k) => load[k] > START_LIMITS[k]) };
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
const whole = (n) => Math.round(n).toLocaleString('en-US');
const secs = (ms) => `${(ms / 1000).toFixed(2)} s`;
const cents = (d) => `$${d.toFixed(5)}`;
const money = (d) => (d < 100 ? `$${d.toFixed(2)}` : `$${whole(d)}`);
const DAYS = [1000, 5000, 10000, 40000, 100000, 400000, 1000000];
const LIMIT_NAMES = { requests: 'requests', input: 'input tokens', output: 'output tokens' };
const fresh = () => ({ perDay: 40000, busy: 15, input: 3500, output: 300, rate: 60, model: 'large', check: false });

const CSS = `
.part > cost-envelope { max-width: var(--wide); clear: right; }
cost-envelope { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
cost-envelope p { margin: 0; }
cost-envelope section { padding: var(--box); }
cost-envelope section + section { border-top: 1px solid var(--line); }
cost-envelope .ce-controls { display: grid; grid-template-columns: 1fr 1fr; gap: 1.1rem 2.5rem; }
cost-envelope .ce-label { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: .9375rem; }
cost-envelope .ce-label output { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
cost-envelope input[type=range] { width: 100%; min-height: 2rem; }
cost-envelope .ce-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
cost-envelope .btn[aria-pressed=true] { border-color: var(--text); font-weight: 700; }
cost-envelope .ce-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
cost-envelope dl { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; margin: 0; }
cost-envelope dt { color: var(--muted); font-size: .875rem; line-height: 1.4; }
cost-envelope dd { margin: .15rem 0 0; font-size: 1.25rem; font-weight: 600; font-variant-numeric: tabular-nums; }
cost-envelope .ce-line { display: grid; grid-template-columns: 5.5rem minmax(0, 1fr) 5.5rem; align-items: center; gap: .75rem; margin-top: .55rem; font-size: .875rem; }
cost-envelope .ce-line > :last-child { text-align: right; font-variant-numeric: tabular-nums; }
cost-envelope .ce-track { position: relative; height: 1.1rem; border-radius: 4px; background: var(--bg); }
cost-envelope .ce-bar { position: absolute; top: 0; bottom: 0; min-width: 3px; border-radius: 4px; background: var(--muted); }
cost-envelope .ce-first { position: absolute; top: -.25rem; bottom: -.25rem; width: 3px; background: var(--accent); }
cost-envelope .ce-load { margin-top: 1.1rem; line-height: 1.6; }
cost-envelope .ce-over { color: var(--bad); font-weight: 600; }
@container (max-width: 600px) {
  cost-envelope .ce-controls { grid-template-columns: minmax(0, 1fr); }
  cost-envelope dl { grid-template-columns: 1fr 1fr; }
  cost-envelope .ce-line { grid-template-columns: 4rem minmax(0, 1fr) 4.6rem; gap: .5rem; }
}
.ce-fbar { fill: var(--muted); } .ce-fbar.on { fill: var(--accent); } .ce-axis { stroke: var(--line); }
.ce-mark { stroke: var(--accent); stroke-width: 3; } .ft.ce-bad { fill: var(--bad); }`;
if (!document.getElementById('cost-envelope-css')) document.head.append(h('style', { id: 'cost-envelope-css' }, CSS));

class CostEnvelope extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = fresh();
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `ce-${Math.random().toString(36).slice(2, 8)}`;
    this.syncs = [];
    const slider = (field, label, [min, max, step], show, read = (v) => v, write = (v) => v) => {
      const id = `${uid}-${field}`;
      const out = h('output', { for: id });
      const input = h('input', { id, type: 'range', min, max, step, oninput: () => { this.state[field] = read(Number(input.value)); this.changed(); } });
      this.syncs.push(() => { const text = show(this.state[field]); input.value = write(this.state[field]); out.textContent = text; input.setAttribute('aria-valuetext', text); });
      return h('div', {}, h('label', { class: 'ce-label', for: id }, h('span', {}, label), out), input);
    };
    const pick = (field, label, options) => {
      const buttons = options.map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(this.state[field] === value)));
        return b;
      });
      return h('div', {}, h('p', { class: 'ce-label' }, label), h('div', { class: 'ce-buttons', role: 'group', 'aria-label': label }, ...buttons));
    };
    const fact = (label) => { const dd = h('dd'); return { dd, el: h('div', {}, h('dt', {}, label), dd) }; };
    this.facts = { question: fact('one question'), month: fact('30 days'), first: fact('first text'), end: fact('whole reply') };
    this.lines = h('div', { style: 'margin-top:1.1rem' });
    this.load = h('p', { class: 'ce-load', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Your guesses' },
        h('div', { class: 'ce-controls' },
          slider('perDay', 'Questions a day', [0, DAYS.length - 1, 1], whole, (i) => DAYS[i], (v) => DAYS.indexOf(v)),
          slider('busy', 'Share of the day in the busiest hour', [5, 40, 5], (v) => `${v} in 100`),
          slider('input', 'Tokens the reply reads', [500, 20000, 500], whole),
          slider('output', 'Tokens it writes', [50, 3000, 50], whole),
          slider('rate', 'Its writing speed', [20, 200, 10], (v) => `${v} tokens/s`),
          pick('model', 'Price of the model that replies', [['small', '$0.10 / $0.50'], ['large', '$2 / $10']]),
          pick('check', 'A check on the finished reply', [[false, 'none'], [true, 'before it is shown']])),
        h('button', { type: 'button', class: 'btn ghost', style: 'margin-top:.6rem', onclick: () => { this.state = fresh(); this.changed(); } }, 'Reset')),
      h('section', { 'aria-label': 'The estimate' },
        h('dl', {}, ...Object.values(this.facts).map((f) => f.el)),
        this.lines,
        h('p', { class: 'ce-note', style: 'margin-top:.6rem' }, 'Each bar runs from the start of a step to its end. The upright mark is the first text the user sees. Right: what the step costs.'),
        this.load));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((f) => f());
    const e = estimate(this.state);
    this.facts.question.dd.textContent = cents(e.question);
    this.facts.month.dd.textContent = money(e.month);
    this.facts.first.dd.textContent = secs(e.first);
    this.facts.end.dd.textContent = secs(e.end);
    const at = (ms) => `${(100 * ms) / e.end}%`;
    const last = this.state.check ? 'check' : 'answer';
    this.lines.replaceChildren(...e.rows.map((r) => h('div', { class: 'ce-line' },
      h('span', {}, r.name),
      h('span', { class: 'ce-track', role: 'img', 'aria-label': `${r.name}: ${secs(r.start)} to ${secs(r.end)}` },
        h('span', { class: 'ce-bar', style: `left:${at(r.start)};width:${at(r.end - r.start)}` }),
        r.name === last ? h('span', { class: 'ce-first', style: `left:min(${at(e.first)}, calc(100% - 3px))` }) : null),
      h('span', {}, r.cost ? cents(r.cost) : 'not billed'))));
    const share = Math.round((100 * e.load.input) / START_LIMITS.input);
    this.load.replaceChildren(
      `Busiest minute: ${whole(e.perMinute)} questions, ${whole(e.load.input)} input tokens. That is ${share}% of a limit of 2,000,000 a minute. `,
      e.over.length ? h('span', { class: 'ce-over' }, `Over the limit for ${e.over.map((k) => LIMIT_NAMES[k]).join(' and ')}.`) : 'It fits.');
  }
}

/* ---------- flow: one-question-cost ---------- */

function oneQuestion(input) {
  const state = input ? JSON.parse(input) : fresh();
  const e = estimate(state);
  const n = e.rows.length;
  const space = (api) => (api.narrow ? { x: 8, w: 344, y: (i) => 34 + i * 62, bar: 22 } : { x: 116, w: 590, y: (i) => 14 + i * 46, bar: 26 });

  /** Rows up to `shown`, each with its bar on one time line. `right` gives the words for a row. */
  const bars = (shown, { on, mark, right, foot, bad } = {}) => (layer, api) => {
    const s = space(api);
    const at = (ms) => s.x + (s.w * ms) / e.end;
    e.rows.forEach((r, i) => {
      const y = s.y(i);
      const label = right ? right(r) : '';
      if (api.narrow) api.text(`n${i}`, s.x, y - 7, label ? `${r.name}: ${label}` : r.name, { muted: i !== on });
      else api.text(`n${i}`, 8, y + 18, r.name, { muted: i !== on });
      if (i >= shown) return;
      api.h('rect', { 'data-id': `b${i}`, class: `ce-fbar${i === on ? ' on' : ''}`, x: at(r.start), y, width: Math.max(3, at(r.end) - at(r.start)), height: s.bar, rx: 5 });
      if (label && !api.narrow) {
        const room = at(r.end) < 480;
        api.text(`r${i}`, room ? at(r.end) + 10 : at(r.start) - 10, y + 18, label, { anchor: room ? 'start' : 'end' });
      }
    });
    const bottom = s.y(n - 1) + s.bar + 12;
    api.h('line', { 'data-id': 'axis', class: 'ce-axis', x1: s.x, x2: s.x + s.w, y1: bottom, y2: bottom });
    api.text('t0', s.x, bottom + 20, '0 s', { muted: true });
    api.text('t1', s.x + s.w, bottom + 20, secs(e.end), { muted: true, anchor: 'end' });
    if (mark) {
      const x = Math.min(at(e.first), s.x + s.w - 2);
      api.h('line', { 'data-id': 'mark', class: 'ce-mark', x1: x, x2: x, y1: s.y(0) - (api.narrow ? 4 : 8), y2: bottom });
      api.text('marked', Math.min(Math.max(x, s.x + 70), s.x + s.w - 70), bottom + 42, `first text ${secs(e.first)}`, { anchor: 'middle', on: true });
    }
    (foot ?? []).forEach((line, i) => api.text(`foot${i}`, s.x, bottom + 48 + i * 25, line, { on: i === foot.length - 1 && !bad, cls: bad && i === foot.length - 1 ? 'ce-bad' : '' }));
  };

  const seconds = (r) => secs(r.end - r.start);
  const price = (r) => (r.cost ? cents(r.cost) : 'not billed');
  const answer = e.rows.findIndex((r) => r.name === 'answer');
  const dearest = e.rows.reduce((a, r) => (r.cost > a.cost ? r : a));
  const writing = secs(e.rows[answer].end - e.rows[answer].start - SPEED[state.model].first_ms);
  const limit = whole(START_LIMITS.input);

  return {
    height: 250,
    steps: [
      { caption: `One question, on paper: ${n} steps, one after another.`, why: 'Nothing is built. Every length below is computed from a guess or a price list.', render: bars(0), data: { settings: state } },
      { caption: `First the question is rewritten into search words: ${seconds(e.rows[0])}.`, why: 'The wait for its first token, then 40 tokens at 100 a second.', render: bars(1, { on: 0, right: seconds }), data: { step: e.rows[0].step } },
      { caption: `Then your own search: ${seconds(e.rows[1])}. It starts when the rewrite is finished.`, render: bars(2, { on: 1, right: seconds }), data: { step: e.rows[1].step } },
      { caption: `The reply: ${secs(SPEED[state.model].first_ms)} to its first token, then ${writing} of writing.`, why: `${whole(state.output)} tokens at ${state.rate} a second.`, render: bars(3, { on: 2, right: seconds }), data: { step: e.rows[2].step } },
      ...(state.check ? [{ caption: `The check reads the finished reply: ${seconds(e.rows[3])}.`, why: 'It cannot start earlier, because it needs the last word.', render: bars(4, { on: 3, right: seconds }), data: { step: e.rows[3].step } }] : []),
      {
        caption: `The user sees the first text after ${secs(e.first)}.`,
        why: state.check ? 'The check has to finish before anything may be shown.' : 'Everything before the reply, plus the wait for its first token.',
        render: bars(n, { on: state.check ? 3 : 2, mark: true }), data: { first_text: secs(e.first), whole_reply: secs(e.end) },
        ask: { q: 'After how many seconds does the user see the first text?', kind: 'number', accept: Number((e.first / 1000).toFixed(2)), tolerance: 0.06,
          reveal: state.check ? 'At the very end. Nothing may be shown until the check has read the whole reply.' : 'The steps before the reply, plus its own wait for the first token. The writing time does not count.' },
      },
      {
        caption: `The same steps in dollars: ${cents(e.question)}.`, why: `The ${dearest.name} step is ${Math.round((100 * dearest.cost) / e.question)}% of it.`,
        render: bars(n, { right: price, foot: [`one question: ${cents(e.question)}`] }), data: { costs: Object.fromEntries(e.rows.map((r) => [r.name, price(r)])) },
        ask: { q: 'Which step costs the most?', choices: e.rows.filter((r) => r.cost).map((r) => r.name), accept: dearest.name, reveal: `${dearest.name}: ${cents(dearest.cost)} of ${cents(e.question)}.` },
      },
      { caption: `${whole(state.perDay)} questions a day, 30 days: ${money(e.month)}.`, render: bars(n, { right: price, foot: [`${cents(e.question)} × ${whole(state.perDay)} × 30`, `= ${money(e.month)} a month`] }), data: { month: money(e.month) } },
      { caption: e.over.length ? 'The busiest minute does not fit.' : 'The busiest minute fits.', why: `${state.busy} in 100 of the day's questions arrive in one hour. The limit is one vendor's lowest standard tier.`,
        render: bars(n, { foot: [`${whole(e.perMinute)} questions a minute`, `${whole(e.load.input)} input tokens`, e.over.length ? `over: ${e.over.map((k) => LIMIT_NAMES[k]).join(', ')}` : `limit ${limit}`], bad: e.over.length > 0 }),
        data: { load: Object.fromEntries(Object.entries(e.load).map(([k, v]) => [k, whole(v)])), limits: START_LIMITS } },
    ],
  };
}

if (!customElements.get('cost-envelope')) customElements.define('cost-envelope', CostEnvelope);
window.LA.flows.register('one-question-cost', oneQuestion);
