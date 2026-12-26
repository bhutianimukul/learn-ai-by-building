// "Project: classification at scale": the <ticket-board> and the flow "one-word-habit".
// The messages are read from code/_lib/tickets.py and the recorded replies and scores from code/_lib/ticket_runs.py,
// so there is one copy of each. The arithmetic below is a port of ticket_runs.py: change both together.

const LABELS = ['billing', 'delivery', 'repair', 'account', 'safety', 'other'];
const LETTER = Object.fromEntries(LABELS.map((l) => [l[0], l]));
const SORTERS = [
  ['names', 'Names only', 'The prompt lists the six names and nothing else.'],
  ['guide', 'Guide', 'The prompt says what each category means, and which wins when two fit.'],
  ['guide, shifted', 'Guide, shifted', 'The recorded scores of the guide prompt, each compared with its average over the 90 DEV messages.'],
  ['small', 'Small classifier', 'Logistic regression, trained on DEV and 90 more messages. So it can be judged on HELD only.'],
];

/* ---------- the port ---------- */

function readTexts(source) {
  const texts = {};
  for (const label of LABELS) {
    const start = source.indexOf(`"${label}": """`);
    if (start < 0) throw new Error(`no messages for ${label}`);
    const from = source.indexOf('\n', start) + 1;
    source.slice(from, source.indexOf('\n"""', from)).split('\n').forEach((text, i) => {
      texts[label.slice(0, 3) + String(i + 1).padStart(2, '0')] = text;
    });
  }
  return texts;
}

function readRuns(source) {
  const line = (key) => {
    const found = source.match(new RegExp(`^"${key}": "([^"]*)"`, 'm'));
    if (!found) throw new Error(`no row ${key}`);
    return found[1];
  };
  const scoresAt = source.indexOf('SCORE_ROWS = {');
  const sets = {};
  for (const set of ['DEV', 'HELD']) {
    const from = source.indexOf(`"${set}": """`, scoresAt);
    const digits = source.slice(from, source.indexOf('\n"""', from)).match(/\b\d{24}\b/g);
    const order = line(`${set} order`).split(' ');
    const said = Object.fromEntries(SORTERS.map(([name]) => name).filter((name) => name !== 'guide, shifted' && (name !== 'small' || set === 'HELD')).map((name) => [name, line(`${set} ${name}`)]));
    sets[set] = order.map((number, i) => {
      const label = LABELS[Math.floor(i / 15)];
      return {
        key: label.slice(0, 3) + number, label,
        said: Object.fromEntries(Object.entries(said).map(([name, letters]) => [name, LETTER[letters[i]] ?? null])),
        scores: LABELS.map((_, k) => Number(digits[i].slice(k * 4, k * 4 + 4)) / 100),
      };
    });
  }
  const usual = averages(sets.DEV.map((r) => r.scores));
  for (const rows of Object.values(sets)) for (const r of rows) r.said['guide, shifted'] = shifted(r.scores, usual);
  return { sets, usual };
}

const averages = (rows) => LABELS.map((_, i) => rows.reduce((sum, r) => sum + r[i], 0) / rows.length);
const best = (values) => LABELS[values.indexOf(Math.max(...values))];
const shifted = (scores, usual) => best(scores.map((s, i) => s - usual[i]));

function matrix(pairs) {
  const table = Object.fromEntries(LABELS.map((t) => [t, Object.fromEntries([...LABELS, 'unread'].map((s) => [s, 0]))]));
  for (const [truth, said] of pairs) table[truth][said ?? 'unread'] += 1;
  return table;
}
const total = (row) => Object.values(row).reduce((a, b) => a + b, 0);
const right = (table) => LABELS.reduce((n, l) => n + table[l][l], 0);

const MIX = { billing: 0.22, delivery: 0.30, repair: 0.20, account: 0.17, safety: 0.01, other: 0.10 };

/** The safety queue for n messages, when `share` of them are about safety and the others keep their proportions. */
function safetyQueue(table, share, n = 10000) {
  let queue = 0;
  for (const truth of LABELS) {
    const part = truth === 'safety' ? share : (MIX[truth] / (1 - MIX.safety)) * (1 - share);
    queue += (n * part * table[truth].safety) / total(table[truth]);
  }
  const real = n * share;
  const found = (real * table.safety.safety) / total(table.safety);
  return { queue, real, found, missed: real - found };
}

export const core = { readTexts, readRuns, matrix, right, safetyQueue, shifted, LABELS };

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

const CSS = `
.part > ticket-board { max-width: var(--wide); clear: right; }
ticket-board { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
ticket-board section { padding: var(--box); min-width: 0; }
ticket-board section + section { border-top: 1px solid var(--line); }
ticket-board p { margin: 0; }
.part ticket-board h4 { margin: 0 0 .6rem; }
ticket-board .tb-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
ticket-board .tb-top { display: flex; flex-wrap: wrap; gap: 1rem 2.5rem; }
ticket-board .tb-row { display: flex; flex-wrap: wrap; gap: .5rem; }
ticket-board .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
ticket-board .btn:disabled { opacity: .45; cursor: not-allowed; }
ticket-board .tb-note { margin-top: .8rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
ticket-board .tb-sum { margin: 1rem 0 .8rem; font-weight: 600; line-height: 1.6; }
.part ticket-board table { width: 100%; max-width: 40rem; margin: 0; table-layout: fixed; border-collapse: separate; border-spacing: 3px; font-size: .875rem; }
.part ticket-board th { padding: .2rem .1rem; border: 0; background: none; color: var(--muted); font-weight: 400; font-size: .8125rem; text-align: center; overflow: hidden; }
.part ticket-board th[scope=row] { width: 22%; text-align: left; }
.part ticket-board td { padding: 0; border: 0; }
ticket-board .tb-cell { display: block; width: 100%; min-height: 2.75rem; padding: 0; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); color: var(--text); font: 600 .9375rem/1 var(--mono); cursor: pointer; }
ticket-board .tb-cell.none { color: var(--muted); font-weight: 400; cursor: default; opacity: .55; }
ticket-board .tb-cell.ok { border-color: var(--ok); color: var(--ok); }
ticket-board .tb-cell.bad { border-color: var(--bad); color: var(--bad); }
ticket-board .tb-cell[aria-pressed=true] { outline: 2px solid var(--accent); outline-offset: 1px; }
ticket-board .tb-short { display: none; }
ticket-board ul { margin: 0; padding: 0; list-style: none; display: grid; gap: .35rem; }
ticket-board .tb-msg { display: block; width: 100%; min-height: 2.75rem; padding: .5rem .75rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--text); font: inherit; font-size: .9375rem; line-height: 1.45; text-align: left; cursor: pointer; overflow-wrap: anywhere; }
ticket-board .tb-msg[aria-pressed=true] { border-color: var(--accent); }
ticket-board input[type=range] { width: 100%; max-width: 26rem; min-height: 2.75rem; accent-color: var(--accent); }
ticket-board .tb-line { line-height: 1.6; }
@container (max-width: 520px) { ticket-board .tb-long { display: none; } ticket-board .tb-short { display: inline; } .part ticket-board th[scope=row] { width: 19%; } }
.tb-now { fill: var(--accent); } .tb-bar { fill: var(--muted); }`;

/* ---------- <ticket-board> ---------- */

class TicketBoard extends HTMLElement {
  async connectedCallback() {
    if (this.state) return;
    this.state = { set: 'DEV', sorter: 'names', cell: ['safety', 'delivery'], pick: null, share: 1 };
    if (!document.getElementById('ticket-board-css')) document.head.append(h('style', { id: 'ticket-board-css' }, CSS));
    const wait = h('section', { role: 'status' }, 'Loading the messages…');
    this.append(wait);
    try {
      const [texts, runs] = await Promise.all(['tickets.py', 'ticket_runs.py'].map(async (file) => {
        const answer = await fetch(new URL(`../code/_lib/${file}`, import.meta.url));
        if (!answer.ok) throw new Error(`status ${answer.status}`);
        return answer.text();
      }));
      this.texts = readTexts(texts);
      Object.assign(this, readRuns(runs));
    } catch (error) {
      wait.textContent = `The messages could not be loaded (${error.message}). Reload the page to try again. The cells below work without this box.`;
      return;
    }
    wait.remove();
    this.build();
    this.changed();
  }

  /** The flow reads this: the chosen message, its scores and the usual scores. */
  get value() {
    if (!this.usual) return undefined;
    const row = this.sets[this.state.set].find((r) => r.key === this.state.pick);
    return row ? JSON.stringify({ text: this.texts[row.key], truth: row.label, scores: row.scores, usual: this.usual }) : undefined;
  }

  build() {
    const { state } = this;
    const button = (label, on, act, off = () => false) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { act(); this.changed(); } }, label);
      b.sync = () => { b.setAttribute('aria-pressed', String(on())); b.disabled = off(); };
      return b;
    };
    const group = (label, buttons) => h('div', {}, h('span', { class: 'tb-label' }, label), h('div', { class: 'tb-row', role: 'group', 'aria-label': label }, ...buttons));
    const sorters = SORTERS.map(([name, label]) => button(label, () => state.sorter === name, () => { state.sorter = name; if (name === 'small') state.set = 'HELD'; }));
    const sets = [button('DEV', () => state.set === 'DEV', () => { state.set = 'DEV'; }, () => state.sorter === 'small'), button('HELD', () => state.set === 'HELD', () => { state.set = 'HELD'; })];
    this.buttons = [...sorters, ...sets];
    this.about = h('p', { class: 'tb-note' });
    this.sum = h('p', { class: 'tb-sum', role: 'status' });
    this.grid = h('div');
    this.list = h('div');
    this.traffic = h('p', { class: 'tb-line', role: 'status' });
    this.shareText = h('output', {});
    const slider = h('input', { type: 'range', min: '0.5', max: '20', step: '0.5', value: '1', 'aria-label': 'Share of messages about safety, in percent' });
    slider.addEventListener('input', () => { state.share = Number(slider.value); this.drawTraffic(); });
    this.append(
      h('section', { 'aria-label': 'Sorter and confusion matrix' }, h('div', { class: 'tb-top' }, group('Sorter', sorters), group('90 messages', sets)), this.about, this.sum, this.grid,
        h('p', { class: 'tb-note' }, 'Row: the category a person chose. Column: what the sorter said. Recorded replies, not a live model.')),
      h('section', { 'aria-label': 'Messages behind the chosen number' }, this.list),
      h('section', { 'aria-label': 'The safety queue with your traffic' }, h('h4', {}, 'The safety queue, for 10,000 messages'),
        h('span', { class: 'tb-label' }, 'About safety: ', this.shareText, ' of all messages'), slider, this.traffic));
  }

  changed() {
    const { state } = this;
    const rows = this.sets[state.set];
    const at = ([truth, said]) => rows.filter((r) => r.label === truth && (r.said[state.sorter] ?? 'unread') === said);
    if (!at(state.cell).length) {
      const wrong = rows.filter((r) => r.said[state.sorter] !== r.label);
      const first = wrong.find((r) => r.label === state.cell[0]) ?? wrong[0] ?? rows[0];
      state.cell = [first.label, first.said[state.sorter] ?? 'unread'];
    }
    if (!at(state.cell).some((r) => r.key === state.pick)) state.pick = at(state.cell)[0].key;
    this.draw(at(state.cell));
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw(chosen) {
    const { state } = this;
    const rows = this.sets[state.set];
    this.table = matrix(rows.map((r) => [r.label, r.said[state.sorter]]));
    this.buttons.forEach((b) => b.sync());
    this.about.textContent = SORTERS.find(([name]) => name === state.sorter)[2];
    const given = LABELS.reduce((n, t) => n + this.table[t].safety, 0);
    this.sum.textContent = `${right(this.table)} of 90 right. Safety: ${this.table.safety.safety} of 15 found, and ${given ? `${this.table.safety.safety} of the ${given} in its queue are real` : 'nothing in its queue'}.`;
    const columns = LABELS.some((t) => this.table[t].unread) ? [...LABELS, 'unread'] : LABELS;
    const head = (label) => [h('span', { class: 'tb-long' }, label), h('span', { class: 'tb-short', 'aria-hidden': 'true' }, label.slice(0, 3))];
    const hadFocus = this.grid.contains(document.activeElement);
    this.grid.replaceChildren(h('table', {},
      h('thead', {}, h('tr', {}, h('th', { scope: 'row' }, 'true'), ...columns.map((c) => h('th', { scope: 'col', 'aria-label': c }, ...head(c))))),
      h('tbody', {}, ...LABELS.map((truth) => h('tr', {}, h('th', { scope: 'row', 'aria-label': truth }, ...head(truth)), ...columns.map((said) => {
        const n = this.table[truth][said];
        const on = state.cell[0] === truth && state.cell[1] === said;
        return h('td', {}, h('button', {
          type: 'button', class: `tb-cell ${n === 0 ? 'none' : truth === said ? 'ok' : 'bad'}`, disabled: n === 0, 'aria-pressed': String(on),
          'aria-label': `${n} ${truth} messages called ${said}`, onclick: () => { state.cell = [truth, said]; state.pick = null; this.changed(); },
        }, String(n)));
      }))))));
    if (hadFocus) this.grid.querySelector('[aria-pressed=true]')?.focus();
    const [truth, said] = state.cell;
    const inList = this.list.contains(document.activeElement);
    this.list.replaceChildren(
      h('h4', {}, truth === said ? `${chosen.length} × ${truth}, called ${said}` : `${chosen.length} × ${truth}, wrongly called ${said}`),
      h('ul', {}, ...chosen.map((r) => h('li', {}, h('button', { type: 'button', class: 'tb-msg', 'aria-pressed': String(r.key === state.pick), onclick: () => { state.pick = r.key; this.changed(); } }, this.texts[r.key])))),
      h('p', { class: 'tb-note' }, 'The message with the coloured edge is the one in the player below.'));
    if (inList) this.list.querySelector('[aria-pressed=true]')?.focus();
    this.drawTraffic();
  }

  drawTraffic() {
    const { share } = this.state;
    const q = safetyQueue(this.table, share / 100);
    this.shareText.textContent = `${share}%`;
    this.traffic.textContent = q.queue < 0.5 ? `The queue is empty. All ${whole(q.real)} safety messages are missed.`
      : `The queue gets ${whole(q.queue)} messages and ${whole(q.found)} of them are real (${((100 * q.found) / q.queue).toFixed(0)}%). ${whole(q.missed)} of ${whole(q.real)} safety messages are missed.`;
  }
}

/* ---------- flow: one-word-habit ---------- */

const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function oneWordHabit(input) {
  if (!input) throw Object.assign(new Error('Waiting for the messages above to load.'), { notReady: true });
  const { text, truth, scores, usual } = JSON.parse(input);
  const above = scores.map((s, i) => s - usual[i]);
  const raw = best(scores);
  const after = best(above);
  const signed = (x) => (x < 0 ? '−' : '+') + Math.abs(x).toFixed(1);

  // One line per category: its name, a bar and a number. In the last picture the bars start at a middle line.
  const draw = (api, mode) => {
    const N = api.narrow;
    const left = N ? 84 : 130;
    const room = N ? 206 : 470;
    api.text('msg', N ? 8 : 20, 26, cut(text, N ? 40 : 80), { on: true });
    LABELS.forEach((label, i) => {
      const y = 58 + i * 34;
      const isBest = mode === 'above' ? label === after : mode === 'scores' ? label === raw : false;
      api.text(`name-${label}`, N ? 8 : 20, y + 14, label, { on: isBest, muted: !isBest });
      if (mode === 'text') return;
      const value = { scores: scores[i], usual: usual[i], above: above[i] }[mode];
      const unit = room / (mode === 'above' ? 12 : 21);
      const zero = mode === 'above' ? left + room / 2 : left;
      const reach = Math.min(Math.abs(value) * unit, mode === 'above' ? room / 2 : room);
      api.h('rect', { 'data-id': `bar-${label}`, x: value < 0 ? zero - reach : zero, y, width: Math.max(reach, 1), height: 18, rx: 3, class: isBest ? 'tb-now' : 'tb-bar' });
      api.text(`num-${label}`, left + room + 10, y + 14, mode === 'above' ? signed(value) : value.toFixed(1), { mono: true, on: isBest, muted: !isBest });
    });
    if (mode === 'above') api.h('line', { 'data-id': 'zero', x1: left + room / 2, x2: left + room / 2, y1: 52, y2: 254, stroke: 'var(--line)' });
  };
  const table = (values) => Object.fromEntries(LABELS.map((l, i) => [l, Number(values[i].toFixed(2))]));
  const steps = [
    { caption: 'One message, and six categories.', why: `A person chose: ${truth}.`, render: (l, api) => draw(api, 'text'), data: { message: text } },
    { caption: `The model scores each category. The highest is ${raw}.`, why: raw === truth ? 'That is right.' : `That is wrong: a person chose ${truth}.`,
      render: (l, api) => draw(api, 'scores'), data: { scores: table(scores) },
      ask: { q: 'Which category gets the highest score from the guide prompt?', choices: LABELS, accept: raw, reveal: `${raw}, with ${Math.max(...scores).toFixed(1)}.` } },
    { caption: 'The usual scores: the average over 90 messages.', why: 'Safety is high for every message, not only for this one.', render: (l, api) => draw(api, 'usual'), data: { usual: table(usual) } },
    { caption: `Score minus usual score. Now ${after} is highest.`,
      why: after === truth ? (raw === truth ? 'Right before, and still right.' : 'The shift repaired this one.') : (raw === truth ? 'The shift broke this one. It is not free.' : `Still wrong: a person chose ${truth}.`),
      render: (l, api) => draw(api, 'above'), data: { 'above its usual score': table(above) },
      ask: { q: 'After the subtraction, is the answer right?', choices: ['yes', 'no'], accept: after === truth ? 'yes' : 'no', reveal: `The answer is now ${after}. A person chose ${truth}.` } },
  ];
  return { height: 280, steps };
}

if (!customElements.get('ticket-board')) customElements.define('ticket-board', TicketBoard);
window.LA.flows.register('one-word-habit', oneWordHabit);
export { oneWordHabit };
