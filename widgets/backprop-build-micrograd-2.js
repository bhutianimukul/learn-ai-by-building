// "Backpropagation 2" lesson: the <value-backward> box and the flow "value-gradients-back".
// The programs, the record and the drawing come from the widget of the lesson before it.
// The walk back is the same as in code/_lib/value_engine.py. If that changes, change this too.

import { PROGRAMS, SHARED_CSS, addStyle, controls, drawGraph, fmt, h, madeBy, readState, run, tight } from './backprop-build-micrograd-1.js';

/* ---------- the walk back ---------- */

/** Every value once, each after all of its parents. */
export function inOrder(record, out) {
  const order = [];
  const seen = new Set();
  (function visit(name) {
    if (seen.has(name)) return;
    seen.add(name);
    record.get(name).parents.forEach(visit);
    order.push(name);
  })(out);
  return order;
}

/** The wrong order of Break it: the output, then its parents, then their parents, level by level. */
export function byLevel(record, out) {
  const order = [out];
  for (const name of order) for (const p of record.get(name).parents) if (!order.includes(p)) order.push(p);
  return order;
}

/** One turn per value that has parents. `order` is 'users' or 'level', `arrive` is 'add' or 'replace'. */
export function walkBack(record, out, { order, arrive }) {
  const grads = Object.fromEntries([...record.keys()].map((name) => [name, 0]));
  grads[out] = 1;
  const turns = [];
  for (const name of order === 'level' ? byLevel(record, out) : inOrder(record, out).reverse()) {
    const v = record.get(name);
    if (!v.parents.length) continue;
    const before = { ...grads };
    const sends = v.parents.map((to, i) => {
      const sent = v.slopes[i] * grads[name];
      grads[to] = arrive === 'replace' ? sent : grads[to] + sent;
      return { to, slope: v.slopes[i], sent };
    });
    turns.push({ name, grad: before[name], sends, before, after: { ...grads } });
  }
  return { turns, grads };
}

/** The slope of the output for one value, measured by running the program twice. */
export function measured(program, numbers, name, d = 1e-4) {
  const { out } = PROGRAMS[program];
  const at = (amount) => run(program, numbers, [name, amount]).get(out).data;
  return (at(d) - at(-d)) / (2 * d);
}
export const agrees = (a, b) => Math.abs(a - b) <= 1e-4 * Math.max(1, Math.abs(a), Math.abs(b));

/* ---------- <value-backward> ---------- */

const ORDERS = { users: 'after everyone who used it', level: 'level by level from the output' };
const ARRIVE = { add: 'add it', replace: 'overwrite' };

class ValueBackward extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    addStyle('value-backward-css', `${SHARED_CSS('value-backward')}
value-backward .vb-switches { display: flex; flex-wrap: wrap; gap: 1rem 2rem; margin-bottom: 1.1rem; }
value-backward .vb-label { display: block; margin-bottom: .35rem; color: var(--muted); font-size: .875rem; }
value-backward table { margin: 1rem 0 0; }
value-backward th, value-backward td { padding: .45rem .5rem .45rem 0; }
value-backward td { font-family: var(--mono); }
value-backward :is(th, td):nth-child(n+3) { text-align: right; }
value-backward td:nth-child(2) { color: var(--muted); }
value-backward tr.now td:first-child { color: var(--accent); }
value-backward .ok { color: var(--ok); }
value-backward .bad { color: var(--bad); }
value-backward .vb-said { min-height: 4.6em; margin-top: 1rem; line-height: 1.55; overflow-wrap: anywhere; }
@container (max-width: 520px) {
  value-backward :is(th, td):nth-child(2) { display: none; }
  value-backward .vb-said { min-height: 7.7em; }
}`);
    this.addEventListener('change', (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = { program: 'model', numbers: {}, order: 'users', arrive: 'add' };
    this.turn = 0;
    const changed = () => {
      this.turn = 0;
      this.draw();
      // Not on the first drawing: an input event ticks "Play", and the reader has done nothing yet.
      if (this.ready) this.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const inputs = controls(this, changed);
    this.picks = [];
    const pick = (label, field, options) => h('div', {}, h('span', { class: 'vb-label' }, label),
      h('div', { class: 'vr-buttons', role: 'group', 'aria-label': label }, ...Object.entries(options).map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; changed(); } }, text);
        this.picks.push(() => b.setAttribute('aria-pressed', String(this.state[field] === value)));
        return b;
      })));
    this.next = h('button', { type: 'button', class: 'btn primary', onclick: () => { this.turn++; this.draw(); } }, 'Next Value');
    this.all = h('button', { type: 'button', class: 'btn', onclick: () => { this.turn = Infinity; this.draw(); } }, 'Run to the end');
    this.again = h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.turn = 0; this.draw(); } }, 'Start again');
    this.said = h('p', { class: 'vb-said', role: 'status' });
    this.body = h('tbody');
    this.append(
      h('section', { 'aria-label': 'Program and numbers' }, inputs.node),
      h('section', { 'aria-label': 'The walk back' },
        h('div', { class: 'vb-switches' }, pick('A Value takes its turn', 'order', ORDERS), pick('When a slope arrives at .grad', 'arrive', ARRIVE)),
        h('div', { class: 'vr-buttons' }, this.next, this.all, this.again),
        this.said,
        h('table', {}, h('thead', {}, h('tr', {}, ...['Value', 'made by', 'data', 'grad', 'nudged'].map((t) => h('th', { scope: 'col' }, t)))), this.body),
        h('p', { class: 'vr-note', style: 'margin-top:.75rem' }, 'The last column appears at the end. It is measured by running the program twice per row, without any gradients.')));
    inputs.start('model');
    this.ready = true;
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  draw() {
    const { program, numbers } = this.state;
    const { out } = PROGRAMS[program];
    const record = run(program, numbers);
    const { turns } = walkBack(record, out, this.state);
    this.turn = Math.min(this.turn, turns.length);
    const turn = turns[this.turn - 1];
    const done = this.turn === turns.length;
    const grads = turn ? turn.after : turns[0].before;
    this.picks.forEach((sync) => sync());
    this.next.disabled = this.all.disabled = done;
    let wrong = 0;
    this.body.replaceChildren(...[...record.values()].map((v) => {
      const m = measured(program, numbers, v.name);
      const good = agrees(grads[v.name], m);
      if (!good) wrong++;
      return h('tr', { class: turn?.name === v.name ? 'now' : null },
        h('td', {}, v.name), h('td', {}, v.parents.length ? madeBy(v) : ''), h('td', {}, fmt(v.data)), h('td', {}, fmt(grads[v.name])),
        h('td', {}, ...(done ? [`${fmt(m)} `, h('span', { class: good ? 'ok' : 'bad', role: 'img', 'aria-label': good ? 'agrees' : 'differs' }, good ? '✓' : '✗')] : [''])));
    }));
    const told = turn && `${turn.name} takes its turn with grad ${fmt(turn.grad)}. ${turn.sends.map((s) => `To ${s.to} it sends ${fmt(s.slope)} × ${fmt(turn.grad)} = ${fmt(s.sent)}.`).join(' ')}`;
    this.said.textContent = !turn
      ? `Every grad is 0, except ${out}.grad, which is 1: when ${out} moves by 1, ${out} moves by 1.`
      : done ? `${told} Finished: ${wrong ? `${wrong} of ${record.size} grads are wrong.` : `all ${record.size} grads agree with nudging.`}` : told;
  }
}

/* ---------- flow: value-gradients-back ---------- */

function gradientsBack(input) {
  const state = { order: 'users', arrive: 'add', ...readState(input) };
  const { program, numbers } = state;
  const { out, leaves } = PROGRAMS[program];
  const record = run(program, numbers);
  const { turns, grads } = walkBack(record, out, state);
  const all = new Set(record.keys());
  const names = Object.keys(leaves);

  const picture = (now, on, turn) => (layer, api) => {
    const { ends, bendOf } = drawGraph(api, program, record, {
      shown: all, on: new Set(on), boxH: 68, sub: (name) => `grad ${tight(now[name])}`, dimEdges: true, skipEdges: new Set(turn ? [turn.name] : []),
    });
    turn?.sends.forEach((s, i) => {
      const [x1, y1, x2, y2] = ends(s.to, turn.name);
      const bend = bendOf(record.get(turn.name), i);
      const side = bend || (api.narrow ? x1 - x2 || 1 : 0);
      // Two arrows to one parent: a label on each side. Otherwise beside the line on a phone, above it on a wide screen.
      const at = api.narrow ? { lx: side > 0 ? 9 : -9, ly: 5, anchor: side > 0 ? 'start' : 'end' } : { lx: 0, ly: bend ? (bend > 0 ? 18 : -8) : -9 };
      api.arrow(`back-${turn.name}-${i}`, x2, y2, x1, y1, { on: true, bend: -bend, label: tight(s.sent), k: 'sends', ...at });
    });
  };

  const steps = [{
    caption: `Start at the end. ${out}.grad = 1.`, why: `When ${out} moves by 1, ${out} moves by 1. Every other grad is 0.`,
    render: picture(turns[0].before, [out]), data: { grads: turns[0].before },
  }];
  turns.forEach((turn, i) => {
    const [a, b] = turn.sends;
    const twice = a.to === b.to;
    const ask = twice
      ? { q: `${turn.name} used ${a.to} twice, and sends ${fmt(a.sent)} each time. What is ${a.to}.grad after both?`, accept: turn.after[a.to],
        reveal: state.arrive === 'replace' ? `${fmt(turn.after[a.to])}. You chose overwrite, so only the last one is kept.` : `${fmt(turn.before[a.to])} + ${fmt(a.sent)} + ${fmt(b.sent)} = ${fmt(turn.after[a.to])}.` }
      : i === turns.length - 1
        ? { q: `${turn.name}.grad is ${fmt(turn.grad)}, and its slope for ${a.to} is ${fmt(a.slope)}. What does it send to ${a.to}?`, accept: a.sent, reveal: `${fmt(a.slope)} × ${fmt(turn.grad)} = ${fmt(a.sent)}.` }
        : null;
    steps.push({
      caption: `${turn.name} sends ${fmt(a.sent)} to ${a.to} and ${fmt(b.sent)} to ${b.to}.`,
      why: `Local slope × grad: ${fmt(a.slope)} × ${fmt(turn.grad)} and ${fmt(b.slope)} × ${fmt(turn.grad)}.`,
      render: picture(turn.after, [turn.name], turn), data: { sends: turn.sends, grads: turn.after },
      ask: ask ? { ...ask, kind: 'number', accept: Number(fmt(ask.accept)), tolerance: 0.01 } : undefined,
    });
  });
  const nudged = Object.fromEntries(names.map((name) => [name, Number(fmt(measured(program, numbers, name)))]));
  const wrong = names.filter((name) => !agrees(grads[name], measured(program, numbers, name)));
  steps.push({
    caption: wrong.length ? `Nudging disagrees about ${wrong.join(', ')}.` : 'Nudging each leaf gives the same slopes.',
    why: `Nudged: ${names.map((name) => `${name} ${fmt(nudged[name])}`).join(', ')}.`,
    render: picture(grads, names), data: { nudged, grads },
  });
  return { height: program === 'model' ? 300 : 240, steps };
}

if (!customElements.get('value-backward')) customElements.define('value-backward', ValueBackward);
window.LA.flows.register('value-gradients-back', gradientsBack);
