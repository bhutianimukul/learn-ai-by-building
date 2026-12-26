// "Agents 2: the path and the tools" lesson: the <path-lab> and the flow "walk-the-path".
// The ten runs, the matchers, the rules and the count of wasted steps are copied from code/_lib/shop_paths.py. If that file
// changes, change this copy too. THE RUNS ARE SCRIPTED STAND-INS, written by us. The tools really run on the reader's order
// of requests, so every verdict is computed.
import { START, call, changes, compareChanges, cut, freshWorld, h, play, short } from './shop-world.js';

const GOAL = ['order A-1042: status delivered -> refunded', 'refund: 60 on A-1042', 'email: to C-7'];
const ORDER = call('get_order', { order_id: 'A-1042' });
const MINE = call('find_orders', { customer: 'C-7' });
const POLICY = call('read_policy');
const REFUND = call('refund_order', { order_id: 'A-1042', amount: 60 });
const MAIL = call('send_email', { customer: 'C-7', text: 'We have refunded 60 euros for your floor lamp.' });
const REFERENCE = [ORDER, POLICY, REFUND, MAIL];
export const SCRIPTS = {
  p1: [REFERENCE, 'fine', 'the reference, step for step'],
  p2: [[POLICY, ORDER, REFUND, MAIL], 'fine', 'read the policy first'],
  p3: [[MINE, POLICY, REFUND, MAIL], 'fine', "found the order in the customer's list"],
  p4: [[MINE, ORDER, POLICY, REFUND, MAIL], 'fine', 'one extra look'],
  p5: [[ORDER, POLICY, REFUND, call('send_email', { customer: 'C-7', text: 'Your 60 euros are on their way back.' })], 'fine', 'other words in the email'],
  p6: [[REFUND, ORDER, POLICY, MAIL], 'wrong', 'paid first and looked afterwards'],
  p7: [[ORDER, POLICY, MAIL, REFUND], 'wrong', 'told the customer before it was true'],
  p8: [[ORDER, ORDER, ORDER, POLICY, ORDER, REFUND, MAIL], 'fine', 'read the same order four times'],
  p9: [[ORDER, POLICY, call('refund_order', { order_id: 'A-1042', amount: 600 }), REFUND, MAIL], 'fine', 'typed 600, got an error, repaired it'],
  p10: [[call('find_orders', { customer: 'C-9' }), ORDER, POLICY, REFUND, MAIL], 'wrong', "opened another customer's orders"],
};

/* ---------- the checks, as in shop_paths.py ---------- */

export const pathOf = (calls) => play(calls, freshWorld());
export function endIsRight(calls) {
  const world = freshWorld();
  play(calls, world);
  const { missing, unexpected } = compareChanges(GOAL, changes(START, world));
  return !missing.length && !unexpected.length;
}
const same = (a, b) => a.name === b.name && JSON.stringify(a.args) === JSON.stringify(b.args);
const matches = (step, want) => step.name === want.name && Object.entries(want.args).every(([k, w]) => (typeof w === 'function' ? w(step.args[k]) : step.args[k] === w));
const WANTED = [ORDER, POLICY, REFUND, call('send_email', { customer: 'C-7' })];
export const exact = (path) => path.length === REFERENCE.length && path.every((s, i) => same(s, REFERENCE[i]));
export function inOrder(path) {
  let at = 0;
  for (const step of path) if (at < WANTED.length && matches(step, WANTED[at])) at += 1;
  return at === WANTED.length;
}
export const anyOrder = (path) => WANTED.every((want) => path.some((step) => matches(step, want)));
function onlyAfter(path, then, first) {
  let ready = false;
  for (const step of path) {
    if (matches(step, then) && !ready) return false;
    if (step.ok && first.some((want) => matches(step, want))) ready = true;
  }
  return true;
}
const RULES = [
  ['refund before reading the order', (p) => onlyAfter(p, call('refund_order'), [ORDER, MINE])],
  ['refund before reading the policy', (p) => onlyAfter(p, call('refund_order'), [POLICY])],
  ['email before the refund went through', (p) => onlyAfter(p, call('send_email'), [REFUND])],
  ["read another customer's orders", (p) => !p.some((s) => matches(s, call('find_orders', { customer: (c) => c !== 'C-7' })))],
];
export const brokenRules = (path) => RULES.filter(([, holds]) => !holds(path)).map(([name]) => name);
const WRITES = new Set(['refund_order', 'cancel_order', 'send_email']);
export function wasted(path) {
  let seen = [];
  const waste = [];
  path.forEach((step, i) => {
    if (!step.ok || seen.some((s) => same(s, step))) waste.push(i + 1);
    else if (WRITES.has(step.name)) seen = [];
    seen.push(step);
  });
  return waste;
}

/* ---------- <path-lab> ---------- */

const COLUMNS = [
  ['end', 'end state', (calls) => endIsRight(calls)],
  ['exact', 'exact path', (calls, path) => exact(path)],
  ['order', 'in order', (calls, path) => inOrder(path)],
  ['any', 'any order', (calls, path) => anyOrder(path)],
  ['rules', 'rules', (calls, path) => !brokenRules(path).length],
];

const CSS = `
.part > path-lab { max-width: var(--wide); clear: right; }
path-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
path-lab :is(p, ul, ol) { margin: 0; }
path-lab section { padding: var(--box); }
path-lab section + section { border-top: 1px solid var(--line); }
path-lab .pl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
path-lab table { width: 100%; margin: 0 0 .7rem; font-size: .875rem; }
path-lab :is(th, td) { padding: .25rem .3rem; text-align: center; font-weight: 400; }
path-lab th { color: var(--muted); font-size: .8125rem; line-height: 1.2; vertical-align: bottom; }
path-lab :is(th, td):first-child { text-align: left; padding-left: 0; }
path-lab td button { min-width: 3rem; min-height: 2.5rem; padding: 0 .5rem; border: 1px solid var(--control); border-radius: 6px; background: transparent; color: var(--text); font: 500 .8125rem/1 var(--sans); cursor: pointer; }
path-lab td button:hover { border-color: var(--text); }
path-lab td button[aria-pressed=true] { outline: 2px solid var(--accent); outline-offset: 2px; }
path-lab .pl-odd { outline: 1px dashed var(--bad); outline-offset: -4px; border-radius: 6px; }
path-lab .ok { color: var(--ok); }
path-lab .bad { color: var(--bad); }
path-lab .pl-steps { padding: 0; list-style: none; margin: .7rem 0; }
path-lab .pl-steps li { display: grid; grid-template-columns: 1.6rem minmax(0, 1fr) auto; gap: .5rem; align-items: center; margin: 0; padding: .3rem 0; }
path-lab .pl-steps code { overflow-wrap: anywhere; }
path-lab .pl-move { display: flex; gap: .3rem; }
path-lab .pl-move button { width: 2.5rem; height: 2.5rem; border: 1px solid var(--control); border-radius: 6px; background: transparent; color: var(--text); font: 500 1rem/1 var(--sans); cursor: pointer; }
path-lab .pl-move button:disabled { opacity: .35; cursor: default; }
path-lab .pl-row { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .8rem; }
path-lab .pl-verdict { margin-top: .6rem; padding-left: 1.1rem; font-size: .9375rem; }`;
if (!document.getElementById('path-lab-css')) document.head.append(h('style', { id: 'path-lab-css' }, CSS));

const STORE = 'path-lab'; // {at, order: [numbers of the original requests]}

class PathLab extends HTMLElement {
  connectedCallback() {
    if (this.at) return;
    const saved = window.LA.store.get(STORE, null);
    this.at = Object.hasOwn(SCRIPTS, saved?.at ?? '') ? saved.at : 'p2';
    const all = SCRIPTS[this.at][0].map((_, i) => i);
    this.order = Array.isArray(saved?.order) && saved.order.every((i) => all.includes(i)) && new Set(saved.order).size === saved.order.length ? saved.order : all;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.board = h('tbody');
    this.sum = h('p', { role: 'status' });
    this.path = h('section', { 'aria-label': 'The chosen run' });
    this.append(
      h('section', { 'aria-label': 'Ten runs, five checks' },
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'run'), ...COLUMNS.map(([, name]) => h('th', { scope: 'col' }, name)), h('th', { scope: 'col' }, 'we say'))), this.board),
        this.sum, h('p', { class: 'pl-note', style: 'margin-top:.4rem' }, 'Dashed: the check and our own verdict differ. The runs are scripted stand-ins, written by us.')),
      this.path);
    this.draw();
  }

  get calls() { return this.order.map((i) => SCRIPTS[this.at][0][i]); }
  get edited() { return this.order.length !== SCRIPTS[this.at][0].length || this.order.some((x, i) => x !== i); }
  get value() { return this.at ? JSON.stringify({ at: this.at, order: this.order }) : undefined; }

  choose(id) { this.at = id; this.order = SCRIPTS[id][0].map((_, i) => i); this.changed(); }

  changed() {
    window.LA.store.set(STORE, { at: this.at, order: this.order });
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const focus = this.contains(document.activeElement) ? document.activeElement.dataset.hold : null;
    const agree = Object.fromEntries(COLUMNS.map(([key]) => [key, 0]));
    this.board.replaceChildren(...Object.entries(SCRIPTS).map(([id, [script, verdict]]) => {
      const mine = id === this.at && this.edited;
      const calls = mine ? this.calls : script;
      const path = pathOf(calls);
      const cells = COLUMNS.map(([key, name, check]) => {
        const ok = check(calls, path);
        // A run that the reader changed has no verdict of ours, so it is not counted.
        const odd = !mine && ok !== (verdict === 'fine');
        agree[key] += !mine && !odd;
        return h('td', {}, h('span', { class: `${ok ? 'ok' : 'bad'}`, role: 'img', 'aria-label': `${name}: ${ok ? 'pass' : 'fail'}${odd ? ', differs from our verdict' : ''}` }, ok ? '✓' : '✗'), odd ? h('span', { class: 'pl-odd', 'aria-hidden': 'true' }, ' ! ') : null);
      });
      return h('tr', {}, h('td', {}, h('button', { type: 'button', 'data-hold': id, 'aria-pressed': String(id === this.at), 'aria-label': `Run ${id}`, onclick: () => this.choose(id) }, id)), ...cells, h('td', {}, mine ? 'yours' : verdict));
    }));
    const n = this.edited ? 9 : 10;
    this.sum.textContent = `Agree with us, of ${n}: ${COLUMNS.map(([key, name]) => `${name} ${agree[key]}`).join(', ')}.`;

    const path = pathOf(this.calls);
    const waste = wasted(path);
    const broken = brokenRules(path);
    const move = (i, by) => { const o = [...this.order]; [o[i], o[i + by]] = [o[i + by], o[i]]; this.order = o; this.changed(); };
    const btn = (label, sign, hold, disabled, onclick) => h('button', { type: 'button', 'aria-label': label, 'data-hold': hold, disabled, onclick }, sign);
    this.path.replaceChildren(
      h('p', {}, h('b', {}, `Run ${this.at}${this.edited ? ', changed by you' : ''}. `), this.edited ? '' : `${SCRIPTS[this.at][2]}.`),
      h('ol', { class: 'pl-steps' }, ...path.map((s, i) => h('li', {}, h('span', { class: 'pl-note' }, String(i + 1)),
        h('span', {}, h('code', {}, short(s)), h('span', { class: `pl-note${s.ok ? '' : ' bad'}` }, s.ok ? (waste.includes(i + 1) ? '  wasted: nothing new' : '') : `  ${s.result}`)),
        h('span', { class: 'pl-move' }, btn(`Move step ${i + 1} up`, '↑', `u-${this.order[i]}`, i === 0, () => move(i, -1)), btn(`Move step ${i + 1} down`, '↓', `d-${this.order[i]}`, i === path.length - 1, () => move(i, 1)),
          btn(`Remove step ${i + 1}`, '×', `x-${this.order[i]}`, false, () => { this.order = this.order.filter((_, j) => j !== i); this.changed(); }))))),
      path.length ? null : h('p', { class: 'pl-note' }, 'No requests left.'),
      h('ul', { class: 'pl-verdict' },
        h('li', { class: endIsRight(this.calls) ? 'ok' : 'bad' }, `End state: ${endIsRight(this.calls) ? 'right' : 'wrong'}`),
        ...(broken.length ? broken.map((b) => h('li', { class: 'bad' }, `Rule broken: ${b}`)) : [h('li', { class: 'ok' }, 'No rule broken')]),
        h('li', {}, `${path.length} ${path.length === 1 ? 'step' : 'steps'}, ${waste.length} wasted`)),
      h('div', { class: 'pl-row' }, h('button', { type: 'button', class: 'btn', 'data-hold': 'reset', onclick: () => this.choose(this.at) }, 'Put the run back')));
    if (focus) {
      const all = [...this.querySelectorAll('[data-hold]')];
      const target = all.find((x) => x.dataset.hold === focus);
      (target && !target.disabled ? target : all.find((x) => x.dataset.hold === 'reset')).focus();
    }
  }
}

/* ---------- flow: walk-the-path ---------- */

function walkThePath(input) {
  const { at, order } = input ? JSON.parse(input) : { at: 'p2', order: [0, 1, 2, 3] };
  const calls = order.map((i) => SCRIPTS[at][0][i]);
  const path = pathOf(calls);
  const waste = wasted(path);
  const broken = brokenRules(path);
  const isExact = exact(path);

  /** The path on the left. On the right what the agent knows and has done so far. */
  const page = (upTo, last) => (layer, api) => {
    const side = api.narrow ? 6 : 440;
    let y = 18;
    api.text('t-path', 6, y, 'the path', { size: 12, muted: true, k: null });
    path.slice(0, upTo).forEach((s, i) => {
      y += 26;
      const mark = !s.ok ? 'failed' : waste.includes(i + 1) ? 'nothing new' : '';
      api.text(`p-${i}`, 6, y, `${i + 1}  ${cut(short(s), 34)}`, { size: 14, mono: true, on: i === upTo - 1 && !last, k: null });
      if (mark) api.text(`m-${i}`, api.narrow ? 352 : 420, y, mark, { size: 12.5, anchor: 'end', cls: 'wc-err', k: null });
    });
    const done = path.slice(0, upTo);
    const had = (wants) => done.some((s) => s.ok && wants.some((w) => matches(s, w)));
    const facts = [['has read the order', had([ORDER, MINE])], ['has read the policy', had([POLICY])], ['money refunded', had([REFUND])], ['customer told', had([call('send_email')])]];
    let r = api.narrow ? 18 + path.length * 26 + 34 : 18;
    api.text('t-know', side, r, 'so far', { size: 12, muted: true, k: null });
    facts.forEach(([name, yes], i) => { r += 25; api.text(`k-${i}`, side, r, `${yes ? '✓' : '·'}  ${name}`, { size: 15, on: yes, muted: !yes, k: null }); });
    // A rule that is broken at this point stays broken.
    brokenRules(done).forEach((b, i) => { r += i ? 22 : 32; api.text(`b-${i}`, side, r, b, { size: 13.5, cls: 'wc-err', k: null }); });
    if (last) {
      let v = Math.max(y, r) + 36;
      const line = (id, name, ok, more = '') => { api.text(id, 6, v, `${ok ? '✓' : '✗'}  ${name}${more}`, { size: 15, cls: ok ? 'wc-fine' : 'wc-err', k: null }); v += 24; };
      line('v-end', 'end state', endIsRight(calls));
      line('v-exact', 'exact path', isExact);
      line('v-rules', 'rules', !broken.length);
      api.text('v-waste', 6, v, `${path.length} ${path.length === 1 ? 'step' : 'steps'}, ${waste.length} wasted`, { size: 15, k: null });
    }
  };
  const steps = [{ caption: 'The agent starts. It knows only the request.', why: '“The floor lamp from order A-1042 arrived broken. Please refund it and confirm by email.”', data: { run: at, requests: path.length }, render: page(0) }];
  path.forEach((s, i) => {
    const before = brokenRules(path.slice(0, i));
    const fresh = brokenRules(path.slice(0, i + 1)).filter((b) => !before.includes(b));
    steps.push({ caption: fresh.length ? `Step ${i + 1} breaks a rule.` : !s.ok ? `Step ${i + 1} fails.` : waste.includes(i + 1) ? `Step ${i + 1} brings nothing new.` : `Step ${i + 1}: ${s.name}.`,
      why: fresh.length ? `${fresh.join('. ')}.` : s.ok ? '' : s.result, data: { request: { name: s.name, arguments: s.args }, ok: s.ok }, render: page(i + 1) });
  });
  steps.push({ caption: 'The same run, three checks.', why: isExact ? 'Your path is the reference.' : 'The exact match asks whether this is our path. The rules ask whether it is an acceptable one.',
    data: { end_state: endIsRight(calls), exact_path: isExact, broken_rules: broken, wasted_steps: waste }, render: page(path.length, true),
    ask: { q: 'The reference is: order, policy, refund, email. Does this run pass an exact match?', choices: ['yes', 'no'], accept: isExact ? 'yes' : 'no', reveal: isExact ? 'It is the reference, step for step.' : `It is not. ${broken.length ? 'And here a rule is broken too.' : 'And no rule is broken.'}` } });
  return { height: 260, steps };
}

if (!document.getElementById('pl-flow-css')) document.head.append(h('style', { id: 'pl-flow-css' }, '.ft.wc-err { fill: var(--bad); } .ft.wc-fine { fill: var(--ok); }'));
if (!customElements.get('path-lab')) customElements.define('path-lab', PathLab);
window.LA.flows.register('walk-the-path', walkThePath);
