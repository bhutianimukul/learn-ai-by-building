// "Backpropagation 1" lesson: the <value-record> box and the flow "value-record-built".
// The two small programs, their record and the drawing are also used by backprop-build-micrograd-2.js, which imports them.
// The arithmetic is the same as in code/_lib/value_record.py and code/_lib/value_engine.py. If those change, change this too.

/* ---------- two small programs ---------- */

export const PROGRAMS = {
  model: {
    button: 'A prediction and its loss',
    leaves: { w: 2, x: 3, b: 1, t: 10 },
    ops: [['wx', 'w', '*', 'x'], ['pred', 'wx', '+', 'b'], ['error', 'pred', '-', 't'], ['loss', 'error', '*', 'error']],
    out: 'loss',
    wide: { w: [6, 14], x: [6, 114], wx: [152, 64], b: [152, 174], pred: [302, 114], t: [302, 214], error: [452, 159], loss: [612, 159] },
    narrow: { w: [12, 6], x: [118, 6], wx: [65, 102], b: [180, 102], pred: [122, 198], t: [237, 198], error: [178, 294], loss: [178, 390] },
  },
  skip: {
    button: 'A value used at two depths',
    leaves: { x: 3, k: 2 },
    ops: [['h', 'x', '*', 'k'], ['sq', 'h', '*', 'h'], ['out', 'h', '+', 'sq']],
    out: 'out',
    wide: { x: [20, 24], k: [20, 154], h: [200, 89], sq: [390, 14], out: [590, 89] },
    narrow: { x: [60, 6], k: [200, 6], h: [130, 102], sq: [22, 208], out: [130, 314] },
  },
};

const OPS = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b };
const SLOPES = { '+': () => [1, 1], '-': () => [1, -1], '*': (a, b) => [b, a] };

/** Runs a program. Every line leaves a record: number, operation, parents and one local slope per parent.
    `nudge` = [name, amount] adds a little to one value as it is made. */
export function run(key, numbers, nudge = []) {
  const { leaves, ops } = PROGRAMS[key];
  const record = new Map();
  const put = (name, data, op, parents, slopes) => record.set(name, { name, data: data + (nudge[0] === name ? nudge[1] : 0), op, parents, slopes });
  for (const name of Object.keys(leaves)) put(name, numbers[name], '', [], []);
  for (const [name, left, op, right] of ops) {
    const [a, b] = [record.get(left).data, record.get(right).data];
    put(name, OPS[op](a, b), op, [left, right], SLOPES[op](a, b));
  }
  return record;
}

/** Every value that `name` was made from, all the way back, without `name` itself. */
export function behind(record, name) {
  const seen = new Set();
  const todo = [name];
  while (todo.length) for (const p of record.get(todo.pop()).parents) if (!seen.has(p)) { seen.add(p); todo.push(p); }
  return seen;
}

export function fmt(n) {
  if (Math.abs(n) >= 1e6) return n.toExponential(1);
  const s = String(Number(n.toFixed(Math.abs(n) >= 100 ? 1 : 3)));
  return s === '-0' ? '0' : s;
}
/** Short enough for a box in a drawing. The step's data keeps every digit. */
export const tight = (n) => fmt(Math.abs(n) >= 1000 ? Math.round(n) : Math.abs(n) >= 10 ? Number(n.toFixed(1)) : Number(n.toFixed(2)));
export const madeBy= (v) => (v.parents.length ? `${v.parents[0]} ${v.op} ${v.parents[1]}` : 'you typed it');

/* ---------- small helpers ---------- */

export const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};

export function addStyle(id, css) {
  if (!document.getElementById(id)) document.head.append(h('style', { id }, css));
}

/** The program buttons and the number fields, shared by both boxes. `box.state` holds {program, numbers}. */
export function controls(box, onChange) {
  const { state } = box;
  const fields = h('div', { class: 'vr-fields' });
  const wrong = h('p', { class: 'vr-wrong', role: 'status' });
  const buttons = Object.entries(PROGRAMS).map(([key, { button }]) => {
    const b = h('button', { type: 'button', class: 'btn', onclick: () => { if (state.program !== key) start(key); } }, button);
    b.program = key;
    return b;
  });
  function start(key) {
    state.program = key;
    state.numbers = { ...PROGRAMS[key].leaves };
    wrong.textContent = '';
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.program === key)));
    fields.replaceChildren(...Object.keys(state.numbers).map((name) => {
      const input = h('input', { type: 'number', step: 'any', inputmode: 'decimal', value: state.numbers[name], 'aria-label': `The number in ${name}`,
        oninput: () => {
          const n = input.valueAsNumber;
          const good = Number.isFinite(n) && Math.abs(n) <= 100;
          input.setAttribute('aria-invalid', String(!good));
          wrong.textContent = good ? '' : `${name} needs a number from -100 to 100. The rest still uses ${fmt(state.numbers[name])}.`;
          if (good && n !== state.numbers[name]) { state.numbers[name] = n; onChange(false); }
        } });
      return h('label', {}, h('span', {}, name), input);
    }));
    onChange(true);
  }
  return {
    start,
    node: h('div', {},
      h('div', { class: 'vr-buttons', role: 'group', 'aria-label': 'Program' }, ...buttons),
      fields, wrong,
      h('button', { type: 'button', class: 'btn ghost', onclick: () => start(state.program) }, 'Reset the numbers')),
  };
}

export const SHARED_CSS = (tag) => `
.part > ${tag} { max-width: var(--wide); clear: right; }
${tag} { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
${tag} p { margin: 0; }
${tag} section { padding: var(--box); }
${tag} section + section { border-top: 1px solid var(--line); }
${tag} .vr-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
${tag} .btn[aria-pressed=true] { border-color: var(--text); background: var(--line); }
${tag} .vr-fields { display: flex; flex-wrap: wrap; gap: .75rem 1rem; margin: 1rem 0 .75rem; }
${tag} .vr-fields label { display: flex; align-items: center; gap: .5rem; font: 400 .9375rem/1.5 var(--mono); }
${tag} .vr-fields input { width: 5.5rem; margin: 0; }
${tag} .vr-fields input[aria-invalid=true] { border-color: var(--bad); }
${tag} .vr-wrong { color: var(--bad); font-size: .875rem; line-height: 1.5; }
${tag} .vr-wrong:not(:empty) { margin-bottom: .6rem; }
${tag} .vr-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }`;

/* ---------- <value-record> ---------- */

class ValueRecord extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    addStyle('value-record-css', `${SHARED_CSS('value-record')}
value-record .vr-two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
value-record .vr-two > section + section { border-top: 0; border-left: 1px solid var(--line); }
value-record .vr-row { display: grid; grid-template-columns: 3.6rem minmax(0, 1fr) 4.5rem; gap: .5rem; width: 100%; min-height: 2.75rem; align-items: center; padding: .35rem .6rem; border: 1px solid transparent; border-radius: 8px; background: none; color: var(--text); font: 400 .9375rem/1.4 var(--mono); text-align: left; cursor: pointer; }
value-record .vr-row:hover { border-color: var(--line); }
value-record .vr-row[aria-pressed=true] { border-color: var(--accent); }
value-record .vr-row > span:nth-child(2) { color: var(--muted); }
value-record .vr-row > span:nth-child(3) { text-align: right; }
value-record .vr-row.far { color: var(--muted); }
value-record .vr-row .new { color: var(--ok); }
value-record dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: .4rem 1rem; margin: .75rem 0 1rem; font: 400 .9375rem/1.5 var(--mono); }
value-record dt { color: var(--muted); }
value-record dd { margin: 0; overflow-wrap: anywhere; }
@container (max-width: 620px) {
  value-record .vr-two { grid-template-columns: minmax(0, 1fr); }
  value-record .vr-two > section + section { border-left: 0; border-top: 1px solid var(--line); }
}`);
    this.addEventListener('change', (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = { program: 'model', numbers: {} };
    this.rows = h('div', { role: 'group', 'aria-label': 'The Values, in the order they were made' });
    this.detail = h('div', { 'aria-live': 'polite' });
    const inputs = controls(this, (fresh) => {
      if (fresh) this.chosen = PROGRAMS[this.state.program].out;
      this.draw();
      // Not on the first drawing: an input event ticks "Play", and the reader has done nothing yet.
      if (this.ready) this.dispatchEvent(new Event('input', { bubbles: true }));
    });
    this.append(
      h('section', { 'aria-label': 'Program and numbers' }, inputs.node),
      h('div', { class: 'vr-two' },
        h('section', { 'aria-label': 'Values' }, this.rows,
          h('p', { class: 'vr-note', style: 'margin-top:.75rem' }, 'Each edit runs the whole program again. A number in green differs from the one you started with.')),
        h('section', { 'aria-label': 'What the chosen Value remembers' }, this.detail)));
    inputs.start('model');
    this.ready = true;
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  draw() {
    const { program, numbers } = this.state;
    const record = run(program, numbers);
    const first = run(program, PROGRAMS[program].leaves);
    const history = behind(record, this.chosen);
    const focused = this.rows.contains(document.activeElement) ? document.activeElement.dataset.name : null;
    this.rows.replaceChildren(...[...record.values()].map((v) => h('button', {
      type: 'button', 'data-name': v.name, 'aria-pressed': String(v.name === this.chosen),
      class: `vr-row${v.name === this.chosen || history.has(v.name) ? '' : ' far'}`,
      onclick: () => { this.chosen = v.name; this.draw(); },
    }, h('span', {}, v.name), h('span', {}, v.parents.length ? `= ${madeBy(v)}` : madeBy(v)),
    h('span', { class: v.data !== first.get(v.name).data ? 'new' : null }, fmt(v.data)))));
    if (focused) this.rows.querySelector(`[data-name="${focused}"]`)?.focus();

    const v = record.get(this.chosen);
    const pair = (term, text) => [h('dt', {}, term), h('dd', {}, text)];
    this.detail.replaceChildren(
      h('p', {}, h('code', {}, v.name), ' remembers:'),
      h('dl', {}, ...pair('data', fmt(v.data)), ...pair('op', v.op ? `"${v.op}"` : '""'), ...pair('parents', v.parents.length ? `(${v.parents.join(', ')})` : '()')),
      h('p', { class: 'vr-note' }, history.size
        ? `Follow the parents of the parents and you reach ${history.size} earlier Value${history.size === 1 ? '' : 's'}: ${[...record.keys()].filter((k) => history.has(k)).join(', ')}.`
        : 'It has no parents. It is where the record starts.'));
  }
}

/* ---------- the drawing, shared by both flows ---------- */

const BOX_W = 96;

/** Draws the values in `shown` and the edges between them. Returns the end points of one edge, for arrows on top. */
export function drawGraph(api, key, record, { shown, on = new Set(), sub, boxH = 50, dimEdges = false, skipEdges = new Set() }) {
  const place = PROGRAMS[key][api.narrow ? 'narrow' : 'wide'];
  const ends = (parent, child) => {
    const [[px, py], [cx, cy]] = [place[parent], place[child]];
    return api.narrow
      ? [px + BOX_W / 2, py + boxH, cx + BOX_W / 2, cy]
      : [px + BOX_W, py + boxH / 2, cx, cy + boxH / 2];
  };
  const bendOf = (v, i) => (v.parents[0] === v.parents[1] ? (i ? -11 : 11) : 0);
  for (const v of record.values()) {
    if (!shown.has(v.name)) continue;
    v.parents.forEach((p, i) => {
      if (skipEdges.has(v.name)) return;
      api.arrow(`edge-${v.name}-${i}`, ...ends(p, v.name), { dim: dimEdges, on: !dimEdges && on.has(v.name), bend: bendOf(v, i) });
    });
  }
  for (const v of record.values()) {
    if (!shown.has(v.name)) continue;
    const [x, y] = place[v.name];
    api.box(`node-${v.name}`, x, y, BOX_W, boxH, sub ? `${v.name}\n${tight(v.data)}` : v.name, { sub: sub ? sub(v.name) : tight(v.data), on: on.has(v.name), k: v.name });
  }
  return { ends, bendOf };
}

export const readState = (input) => (input ? JSON.parse(input) : { program: 'model', numbers: PROGRAMS.model.leaves });

/* ---------- flow: value-record-built ---------- */

function recordBuilt(input) {
  const { program, numbers } = readState(input);
  const { leaves, ops, out } = PROGRAMS[program];
  const record = run(program, numbers);
  const names = Object.keys(leaves);
  const lines = [...names.map((n) => `${n} = Value(${fmt(numbers[n])})`), ...ops.map(([n, a, op, b]) => `${n} = ${a} ${op} ${b}`)];
  const show = (count, on) => (layer, api) => drawGraph(api, program, record, { shown: new Set([...record.keys()].slice(0, count)), on: new Set(on) });
  const card = (v) => ({ data: v.data, op: v.op, parents: v.parents });
  const dataOf = (count) => Object.fromEntries([...record.values()].slice(0, count).map((v) => [v.name, card(v)]));

  const steps = [{
    caption: `${names.length} Values that you typed. They have no parents.`, why: 'Values like these are called leaves.',
    line: [1, names.length], render: show(names.length, names), data: dataOf(names.length),
  }];
  ops.forEach(([name, a, op, b], i) => {
    const count = names.length + i + 1;
    const v = record.get(name);
    const last = name === out;
    steps.push({
      caption: `${name} = ${a} ${op} ${b} makes a new Value that holds ${fmt(v.data)}.`,
      why: a === b ? `It keeps two parents, and both are ${a}.` : `It keeps its parents, ${a} and ${b}, and the sign ${op}.`,
      line: count, render: show(count, [name]), data: dataOf(count),
      ask: last ? { q: `${name} = ${a} ${op} ${b}. What number does ${name} hold?`, kind: 'number', accept: Number(fmt(v.data)), tolerance: 0.01, reveal: `${fmt(record.get(a).data)} ${op} ${fmt(record.get(b).data)} = ${fmt(v.data)}.` } : undefined,
    });
  });
  const all = record.size;
  const parents = [...new Set(record.get(out).parents)];
  steps.push({
    caption: `Now go back. ${out} knows only its parents: ${parents.join(' and ')}.`, why: 'It has no list of the whole program.',
    render: show(all, [out, ...parents]), data: { [out]: card(record.get(out)) },
  });
  const history = behind(record, out);
  steps.push({
    caption: `But the parents know their parents. From ${out} you reach all ${history.size} others.`,
    why: 'The lines of code are gone. The record is still there.', render: show(all, [...record.keys()]), data: dataOf(all),
    ask: { q: `Follow the parents of the parents, to the end. How many other Values can ${out} reach?`, kind: 'number', accept: history.size, reveal: `All ${history.size}. Each Value keeps its parents, and that is enough.` },
  });
  return { code: lines.join('\n'), height: program === 'model' ? 280 : 220, steps };
}

if (!customElements.get('value-record')) customElements.define('value-record', ValueRecord);
window.LA.flows.register('value-record-built', recordBuilt);
