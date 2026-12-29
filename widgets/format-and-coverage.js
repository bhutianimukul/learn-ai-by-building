// "Format and check coverage" lesson: the <coverage-table> and the flow "questions-against-rows".
// The rows are read from code/_lib/hundred_rows.py, the topics, questions and spare rows from code/_lib/coverage_desk.py
// (all made up). size, band, train, guess and the target are ports of the Python: change both together.

/* ---------- the port ---------- */

export const BANDS = ['short', 'medium', 'long'];
export const size = (text) => (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).length;
export const band = (text) => { const n = size(text); return n < 10 ? 'short' : n < 20 ? 'medium' : 'long'; };
const tokens = (text) => text.toLowerCase().match(/[a-z]+/g) ?? [];

export function train(rows) {
  const counts = new Map(), sizes = new Map(), words = new Set();
  for (const { topic, ask } of rows) {
    if (!counts.has(topic)) counts.set(topic, new Map());
    sizes.set(topic, (sizes.get(topic) ?? 0) + 1);
    const c = counts.get(topic);
    for (const w of tokens(ask)) { c.set(w, (c.get(w) ?? 0) + 1); words.add(w); }
  }
  return { counts, sizes, words, rows: rows.length };
}
export function guess(model, ask) {
  const known = tokens(ask).filter((w) => model.words.has(w));
  let best, top = -Infinity;
  for (const topic of [...model.counts.keys()].sort()) {
    const c = model.counts.get(topic);
    const total = [...c.values()].reduce((a, b) => a + b, 0);
    const score = Math.log(model.sizes.get(topic) / model.rows) + known.reduce((s, w) => s + Math.log(((c.get(w) ?? 0) + 1) / (total + model.words.size)), 0);
    if (score > top) [best, top] = [topic, score];
  }
  return best;
}
export const target = (asked) => Math.max(5, Math.round((asked / 50) * 100));

export function readAll(rowsPy, deskPy) {
  const json = (py, name) => JSON.parse(py.match(new RegExp(`^${name} = json\\.loads\\(r"""([\\s\\S]*?)"""\\)`, 'm'))[1]);
  const topics = deskPy.match(/^TOPIC_OF = """([\s\S]*?)"""/m)[1].trim().split(/\s+/);
  const week = json(deskPy, 'WEEK');
  const questions = (list) => list.map(([topic, need, ask]) => ({ topic, band: need, ask }));
  return {
    topics: JSON.parse(deskPy.match(/^TOPICS = (\[.*\])/m)[1]),
    rows: json(rowsPy, 'RAW').map(([source, ask, reply, tags], i) => ({ source, ask, reply, bad: Boolean(tags), topic: topics[i] })),
    spare: json(deskPy, 'SPARE').map(([topic, ask, reply]) => ({ source: 'new', ask, reply, bad: false, topic })),
    week1: questions(week[1]), week2: questions(week[2]),
  };
}

/* ---------- <coverage-table> ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids.filter((x) => x != null));
  return n;
};
const CSS = `
.part > coverage-table { max-width: var(--wide); clear: right; }
coverage-table { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
coverage-table section { padding: var(--box); }
coverage-table section + section { border-top: 1px solid var(--line); }
coverage-table p { margin: 0; line-height: 1.6; }
coverage-table p + p { margin-top: .35rem; }
coverage-table .ct-set { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem 1.75rem; }
coverage-table label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
coverage-table select { box-sizing: border-box; width: 100%; min-height: 2.75rem; margin: 0; }
coverage-table table { width: 100%; margin: 0; border-collapse: collapse; table-layout: fixed; font-variant-numeric: tabular-nums; }
coverage-table th, coverage-table td { padding: 2px; border: 0; text-align: center; font-size: .875rem; font-weight: 400; }
coverage-table thead th { padding: .3rem 2px .5rem; color: var(--muted); font-size: .8125rem; }
coverage-table tbody th { text-align: left; overflow-wrap: anywhere; }
coverage-table td button { box-sizing: border-box; width: 100%; min-height: 2.75rem; margin: 0; padding: 0; border: 1px solid var(--line); border-radius: 4px; background: transparent; color: var(--text); font: inherit; cursor: pointer; }
coverage-table td button.none { border-style: dashed; color: var(--bad); }
coverage-table td button[aria-pressed="true"] { border-color: var(--accent); border-style: solid; }
coverage-table ul { margin: .5rem 0 0; padding-left: 1.1rem; }
coverage-table li { margin: .35rem 0; line-height: 1.5; overflow-wrap: anywhere; }
@container (max-width: 560px) { coverage-table .ct-set { grid-template-columns: minmax(0, 1fr); } }
.ct-dot { fill: var(--line); } .ct-dot.on { fill: var(--accent); } .ct-dot.good { fill: var(--muted); } .ct-dot.open { fill: none; stroke: var(--muted); stroke-dasharray: 3 3; }`;

let loading;
const load = () => {
  const get = (name) => fetch(new URL(`../code/_lib/${name}.py`, import.meta.url)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); });
  loading ??= Promise.all([get('hundred_rows'), get('coverage_desk')]).then(([a, b]) => readAll(a, b)).catch((e) => { loading = undefined; throw e; });
  return loading;
};
const WHICH = [['all', 'All 100 rows'], ['good', 'Only rows without a fault']];
const EXTRA = [['', 'Nothing'], ['price', 'Six new rows about the price'], ['lost', 'Six new rows about lost things']];

const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
class CoverageTable extends Base {
  connectedCallback() {
    if (this.started) return;
    this.started = true;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.append(el('section', {}, el('p', {}, 'Reading the rows…')));
    load().then((data) => this.build(data)).catch(() => { this.replaceChildren(el('section', {}, el('p', {}, 'The rows could not be read. Reload the page to try again.'))); });
  }

  build(data) {
    this.data = data;
    this.cell = ['lost', 'medium'];
    const uid = `ct-${Math.random().toString(36).slice(2, 8)}`;
    const pick = (id, options) => el('select', { id: `${uid}-${id}`, onchange: () => this.draw() }, ...options.map(([v, t]) => el('option', { value: v }, t)));
    this.which = pick('which', WHICH);
    this.extra = pick('extra', EXTRA);
    this.head = ['', ...BANDS, 'asked', 'right'].map((t) => el('th', { scope: 'col' }, t));
    this.buttons = new Map();
    this.sides = new Map();
    const lines = data.topics.map((topic) => {
      const cells = BANDS.map((b) => {
        const button = el('button', { type: 'button', onclick: () => { this.cell = [topic, b]; this.draw(); } });
        this.buttons.set(`${topic} ${b}`, button);
        return el('td', {}, button);
      });
      const side = [el('td'), el('td')];
      this.sides.set(topic, side);
      return el('tr', {}, el('th', { scope: 'row' }, topic), ...cells, ...side);
    });
    this.total = el('p');
    this.shown = el('p');
    this.list = el('ul');
    this.replaceChildren(
      el('section', { class: 'ct-set' },
        el('div', {}, el('label', { for: this.which.id }, 'Rows that count'), this.which),
        el('div', {}, el('label', { for: this.extra.id }, 'Add to the file'), this.extra)),
      el('section', {}, el('table', { 'aria-label': 'Rows for each topic and length of the reply' }, el('thead', {}, el('tr', {}, ...this.head)), el('tbody', {}, ...lines))),
      el('section', {}, el('div', { role: 'status' }, this.total, this.shown), this.list));
    this.draw();
  }

  get value() { return this.data ? JSON.stringify({ topic: this.cell[0], ...this.rowsOf(this.cell[0]) }) : undefined; }

  get rows() {
    const { rows, spare } = this.data;
    return [...(this.which.value === 'good' ? rows.filter((r) => !r.bad) : rows), ...spare.filter((r) => r.topic === this.extra.value)];
  }

  /** What the flow needs about one topic. It always sees the rows with a fault, so that it can cross them out. */
  rowsOf(topic) {
    const mine = [...this.data.rows, ...this.data.spare.filter((r) => r.topic === this.extra.value)].filter((r) => r.topic === topic);
    const good = mine.filter((r) => !r.bad);
    const by = (list, key) => BANDS.map((b) => list.filter((x) => key(x) === b).length);
    const asked = this.data.week1.filter((q) => q.topic === topic);
    return { all: mine.length, good: good.length, asked: asked.length, have: by(good, (r) => band(r.reply)), need: by(asked, (q) => q.band) };
  }

  draw() {
    const rows = this.rows;
    const model = train(rows);
    let right = 0;
    for (const q of this.data.week2) { q.hit = guess(model, q.ask) === q.topic; right += q.hit; }
    for (const [name, button] of this.buttons) {
      const [topic, b] = name.split(' ');
      const n = rows.filter((r) => r.topic === topic && band(r.reply) === b).length;
      button.textContent = n;
      button.className = n ? '' : 'none';
      button.setAttribute('aria-pressed', String(this.cell[0] === topic && this.cell[1] === b));
      button.setAttribute('aria-label', `${topic}, ${b} reply: ${n} row${n === 1 ? '' : 's'}`);
    }
    for (const [topic, [asked, hit]] of this.sides) {
      const mine = this.data.week2.filter((q) => q.topic === topic);
      asked.textContent = this.data.week1.filter((q) => q.topic === topic).length;
      hit.textContent = `${mine.filter((q) => q.hit).length}/${mine.length}`;
    }
    this.total.replaceChildren(el('strong', {}, `${right} of 50 right. `), `The small model learned from ${rows.length} rows and was asked the questions of week 2.`);
    const [topic, b] = this.cell;
    const inside = rows.filter((r) => r.topic === topic && band(r.reply) === b);
    this.shown.replaceChildren(el('strong', {}, `${topic}, ${b}: `), inside.length ? `${inside.length} row${inside.length === 1 ? '' : 's'}${inside.length > 4 ? ', the first four' : ''}.` : 'no row at all.');
    this.list.replaceChildren(...inside.slice(0, 4).map((r) => el('li', {}, `${r.ask} → ${r.reply}`)));
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: questions-against-rows ---------- */

const rowsWord = (n) => `${n} row${n === 1 ? '' : 's'}`;

export function coverageFlow(input) {
  if (!input) throw Object.assign(new Error('Wait until the table is on the screen above.'), { notReady: true });
  const { topic, all, good, asked, have, need } = JSON.parse(input);
  const want = target(asked);
  const missing = Math.max(0, want - good);
  const grid = (api, name, n, y, cls) => {
    const perLine = api.narrow ? 10 : 25, step = api.narrow ? 32 : 27;
    for (let i = 0; i < n; i++) api.h('circle', { 'data-id': `${name}-${i}`, class: `ct-dot ${cls(i)}`, cx: 24 + (i % perLine) * step, cy: y + Math.floor(i / perLine) * 28, r: 9 });
    return y + Math.ceil(n / perLine) * 28;
  };
  const demand = (layer, api) => {
    const y = grid(api, 'q', 50, 30, (i) => (i < asked ? 'on' : ''));
    api.text('q-text', 14, y + 14, `${asked} of 50 questions: ${topic}`, { size: 15, k: null });
  };
  const file = (layer, api) => {
    const y = grid(api, 'r', all, 30, (i) => (i < good ? 'good' : 'open'));
    api.text('r-text', 14, y + 14, all ? `full: good row. dashed: has a fault` : 'no row in the file', { size: 15, muted: true, k: null });
  };
  const plan = (layer, api) => {
    const n = Math.max(want, good);
    const y = grid(api, 'r', n, 30, (i) => (i < good ? 'good' : 'on'));
    api.text('r-text', 14, y + 14, missing ? `light: to write, ${missing}` : 'nothing to write', { size: 15, k: null });
  };
  const cells = (layer, api) => {
    BANDS.forEach((b, i) => {
      const w = api.narrow ? 332 : 220, x = api.narrow ? 14 : 14 + i * 234, y = api.narrow ? 16 + i * 72 : 24;
      api.box(`b-${b}`, x, y, w, 60, `${b}: ${rowsWord(have[i])}`, { sub: `asked for ${need[i]} time${need[i] === 1 ? '' : 's'}`, on: need[i] > 0 && have[i] === 0, k: null });
    });
  };
  const holes = BANDS.filter((_, i) => need[i] > 0 && have[i] === 0);
  return {
    height: 170,
    steps: [
      { caption: `Week 1: ${asked} of 50 questions are about "${topic}".`, why: `That is ${asked * 2} in 100.`, render: demand, data: { asked, questions: 50 } },
      { caption: all ? `The file: ${rowsWord(all)} on it, ${good} without a fault.` : 'The file: not one row on it.', why: all > good ? 'A row with a fault fills the cell and teaches the mistake.' : undefined, render: file, data: { rows: all, good } },
      { caption: missing ? `${rowsWord(missing)} to write.` : 'Enough rows. Nothing to write.', why: `Goal for 100 rows: ${asked} ÷ 50 × 100 = ${asked * 2}, but at least 5. So ${want}.`, render: plan, data: { goal: want, good, 'to write': missing },
        ask: { q: `The file should hold 100 rows in the mix of the questions, and at least 5 for each topic. How many good rows about "${topic}" must be written?`, kind: 'number', accept: missing, tolerance: 0, reveal: `Goal ${want}, there are ${good}: ${missing}.` } },
      { caption: holes.length ? `By length: ${holes.join(' and ')} ${holes.length > 1 ? 'are' : 'is'} asked for and empty.` : 'By length: every length that is asked for has a row.', why: 'The number of rows for a topic hides this. The second column shows it.', render: cells, data: { have: have.join(' / '), need: need.join(' / ') } },
    ],
  };
}

if (typeof window !== 'undefined') {
  if (!document.getElementById('coverage-table-css')) document.head.append(el('style', { id: 'coverage-table-css' }, CSS));
  if (!customElements.get('coverage-table')) customElements.define('coverage-table', CoverageTable);
  window.LA.flows.register('questions-against-rows', (input) => coverageFlow(input));
}
