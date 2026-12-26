// "Coding agents at work 3" lesson: the <split-desk> and the flow "one-by-one".
// play() is a copy of code/_lib/split_shop.py plus the gate of step 3. In place of source code it keeps, for each file, whose
// version is there, and it knows what each version does. Change both together.
// NO AGENT RUNS. The tasks and the files they leave behind were written for the lesson.
import { h } from './shop-world.js';

const BASE = ['price.py', 'receipt.py', 'test_price.py', 'test_receipt.py'];
export const TASKS = {
  euros: { asks: 'total() returns euros, and the receipt shows them', files: BASE },
  shipping: { asks: 'free shipping from 50 euros', files: ['shipping.py', 'test_shipping.py'] },
  thanks: { asks: 'the receipt says thank you', files: ['receipt.py', 'test_receipt.py'] },
  links: { asks: 'readable product links', files: ['links.py', 'test_links.py'] },
  banner: { asks: 'a banner that shows the shipping price', files: ['banner.py', 'test_banner.py'] },
};
const NAMES = Object.keys(TASKS);
const start = () => Object.fromEntries(BASE.map((f) => [f, 'start']));
const write = (files, name) => ({ ...files, ...Object.fromEntries(TASKS[name].files.map((f) => [f, name])) });

const total = (files, items) => items.reduce((a, b) => a + b, 0) / (files['price.py'] === 'euros' ? 100 : 1);
/** Python prints 50.0 for a division and 5000 for a sum of whole numbers. */
const shown = (files, t) => (files['price.py'] === 'euros' && Number.isInteger(t) ? t.toFixed(1) : String(t));
function receipt(files) {
  const t = total(files, [2000, 3000]);
  if (files['receipt.py'] === 'euros') return `Total: ${t.toFixed(2)} euros`;
  return `Total: ${shown(files, t)} cents${files['receipt.py'] === 'thanks' ? '\nThank you!' : ''}`;
}
const shipping = (files, items) => (total(files, items) >= 5000 ? 0 : 490);
const TESTS = {
  'test_banner.py': ['test_banner', (f) => Boolean(f['shipping.py']) && shipping(f, [2000]) === 490],
  'test_links.py': ['test_link', () => true],
  'test_price.py': ['test_total', (f) => total(f, [2000, 3000]) === (f['test_price.py'] === 'euros' ? 50 : 5000)],
  'test_receipt.py': ['test_receipt', (f) => ({ start: receipt(f) === 'Total: 5000 cents', euros: receipt(f) === 'Total: 50.00 euros', thanks: receipt(f).endsWith('Thank you!') })[f['test_receipt.py']]],
  'test_shipping.py': ['test_shipping', (f) => shipping(f, [2000]) === 490 && shipping(f, [2000, 3000]) === 0],
};
const failing = (files) => Object.entries(TESTS).filter(([path, [, passes]]) => files[path] && !passes(files)).map(([, [name]]) => name);

/** names: the tasks in the order in which they finish. place: 'trees' or 'folder'. */
export function play({ names, place }) {
  let main = start();
  const rows = names.map((name) => {
    const alone = failing(write(start(), name));
    const before = main;
    if (place === 'folder') {
      const over = TASKS[name].files.filter((f) => before[f] && before[f] !== 'start').map((f) => [f, before[f]]);
      main = write(main, name);
      return { name, alone, over, main };
    }
    const conflicts = TASKS[name].files.filter((f) => before[f] && before[f] !== 'start');
    const red = conflicts.length ? [] : failing(write(main, name));
    if (!conflicts.length && !red.length) main = write(main, name);
    return { name, alone, conflicts, red, main, merged: main !== before };
  });
  return { rows, main, red: failing(main), receipt: receipt(main) };
}

const CSS = `
.part > split-desk { max-width: var(--wide); clear: right; }
split-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
split-desk p { margin: 0; line-height: 1.5; }
split-desk section { padding: var(--box); }
split-desk section + section { border-top: 1px solid var(--line); }
split-desk .sd-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
split-desk .sd-row + .sd-row { margin-top: .8rem; }
split-desk .sd-row > span, split-desk .sd-note { color: var(--muted); font-size: .9375rem; }
split-desk .sd-note { margin-top: .7rem; font-size: .875rem; }
split-desk .btn[aria-pressed=true] { border-color: var(--text); outline: 1px solid var(--text); }
split-desk ol { margin: 0; padding: 0; list-style: none; }
split-desk li { display: grid; grid-template-columns: 5.5rem minmax(0, 1fr) minmax(0, 1.2fr); gap: .7rem; padding: .55rem 0; border-bottom: 1px solid var(--line); font-size: .9375rem; line-height: 1.45; }
split-desk li b { font: 600 .875rem/1.6 var(--mono); }
split-desk li span + span { font-weight: 500; }
split-desk .sd-soft { color: var(--muted); }
split-desk .bad { color: var(--bad); }
split-desk pre { margin: .7rem 0 0; padding: .7rem .9rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: .875rem/1.5 var(--mono); white-space: pre-wrap; }
split-desk .sd-sum { margin-top: 1rem; }
@container (max-width: 560px) {
  split-desk li { grid-template-columns: 5.5rem minmax(0, 1fr); }
  split-desk li span + span { grid-column: 2; }
}
.ft.sd-err { fill: var(--bad); }`;
if (!document.getElementById('split-desk-css')) document.head.append(h('style', { id: 'split-desk-css' }, CSS));

const STORE = 'split-desk';
const FIRST = { names: ['euros', 'shipping'], place: 'trees' };
function clean(saved) {
  const fine = Array.isArray(saved?.names) && saved.names.every((n) => NAMES.includes(n)) && new Set(saved.names).size === saved.names.length && ['trees', 'folder'].includes(saved.place);
  return fine ? { names: saved.names, place: saved.place } : { ...FIRST };
}
const list = (items) => items.join(', ');

class SplitDesk extends HTMLElement {
  connectedCallback() {
    if (this.now) return;
    this.now = clean(window.LA.store.get(STORE, null));
    const button = (label, data, action) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: action }, label);
      Object.assign(b.dataset, data);
      return b;
    };
    this.tasks = NAMES.map((name) => button(name, { name }, () => this.change({ names: this.now.names.includes(name) ? this.now.names.filter((n) => n !== name) : [...this.now.names, name] })));
    this.places = [['trees', 'its own worktree'], ['folder', 'one shared folder']].map(([place, label]) => button(label, { place }, () => this.change({ place })));
    this.order = h('p', { class: 'sd-note' });
    this.rows = h('ol', {});
    this.sum = h('p', { class: 'sd-sum', role: 'status' });
    this.paper = h('pre', { 'aria-label': 'The receipt for items of 2000 and 3000 cents' });
    this.append(
      h('section', { 'aria-label': 'Setting' },
        h('div', { class: 'sd-row', role: 'group', 'aria-label': 'Tasks that run at the same time' }, h('span', {}, 'At the same time:'), ...this.tasks),
        h('div', { class: 'sd-row', role: 'group', 'aria-label': 'Where does each agent work?' }, h('span', {}, 'Each agent works in'), ...this.places),
        this.order),
      h('section', { 'aria-label': 'Result' }, this.rows, this.sum, this.paper,
        h('p', { class: 'sd-note' }, 'No agent runs here. The five results were written for this lesson, and the page works out what happens when they meet.')));
    this.draw();
  }

  get value() { return this.now ? JSON.stringify(this.now) : undefined; }

  change(what) {
    this.now = { ...this.now, ...what };
    this.draw();
    window.LA.store.set(STORE, this.now);
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { names, place } = this.now;
    const run = play(this.now);
    const trees = place === 'trees';
    this.tasks.forEach((b) => b.setAttribute('aria-pressed', String(names.includes(b.dataset.name))));
    this.places.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.place === place)));
    this.order.textContent = names.length ? `They finish in this order: ${list(names)}. To change it, take a task out and press it again.` : 'Choose at least one task.';
    this.rows.replaceChildren(...run.rows.map((r) => {
      let end = ['merged, all tests green', ''];
      if (!trees) end = r.over.length ? [`overwrites ${list(r.over.map(([f, by]) => `${f} (by ${by})`))}`, 'bad'] : ['writes its files', ''];
      else if (r.conflicts.length) end = [`set aside: conflict in ${list(r.conflicts)}`, 'bad'];
      else if (r.red.length) end = [`set aside: no conflict, but ${list(r.red)} is red`, 'bad'];
      const alone = !trees ? '' : r.alone.length ? ' Alone: red, because shipping is not there.' : ' Alone: green.';
      return h('li', {}, h('b', {}, r.name), h('span', { class: 'sd-soft' }, `${TASKS[r.name].asks}.${alone}`), h('span', { class: end[1] }, end[0]));
    }));
    const lost = run.rows.reduce((n, r) => n + (r.over?.length ?? 0), 0);
    const aside = run.rows.filter((r) => trees && !r.merged).length;
    this.sum.textContent = !names.length ? 'Nothing runs. The receipt is the one from the start:'
      : trees ? `main has ${names.length - aside} of ${names.length} tasks, and its tests are green. ${aside ? `${aside} set aside for you. ` : ''}It prints this receipt:`
        : `Tests in the folder: ${run.red.length ? `red, ${list(run.red)}` : 'all green'}. Files overwritten: ${lost}. It prints this receipt:`;
    this.sum.classList.toggle('bad', !trees && (lost > 0 || run.red.length > 0));
    this.paper.textContent = run.receipt;
  }
}

/* ---------- flow: one-by-one ---------- */

const SOURCES = ['price.py', 'receipt.py', 'shipping.py', 'links.py', 'banner.py'];

function oneByOne(input) {
  let now = input ? clean(JSON.parse(input)) : FIRST;
  if (!now.names.length) now = { ...now, names: FIRST.names };
  const run = play(now);
  const trees = now.place === 'trees';
  const { names } = now;
  const code = trees
    ? 'main = start\nfor branch in finished:\n    new = merge(main, branch)\n    if conflicts(new):\n        set_aside(branch)\n    elif red(run_tests(new)):\n        set_aside(branch)\n    else:\n        main = new'
    : 'for agent in finishing_order:\n    for path in agent.files:\n        folder[path] = agent.text\nrun_tests(folder)\nprint(receipt(items))';

  /** Left: the tasks and how far each is. Right: whose version of each file is in main (or in the folder). */
  const page = ({ states, files, active, foot, bad, news }) => (layer, api) => {
    const n = api.narrow;
    const w = n ? 344 : 288;
    const tall = n ? 38 : 44;
    names.forEach((name, i) => {
      const y = 8 + i * tall;
      const [text, wrong] = states[name];
      api.box(`t-${name}`, 8, y, w, tall - 8, '', { on: active === name, k: null });
      api.text(`t-${name}-n`, 20, y + (n ? 21 : 24), name, { size: 15, k: null });
      api.text(`t-${name}-s`, 104, y + (n ? 21 : 24), text, { size: 14, cls: wrong ? 'sd-err' : '', muted: !wrong, k: null });
    });
    const x = n ? 8 : 368;
    const y = n ? 8 + names.length * tall + 18 : 8;
    api.box('main', x, y, 344, 212, '', { k: null });
    api.text('main-h', x + 14, y + 26, trees ? 'main' : 'the shared folder', { muted: true, size: 15, k: null });
    SOURCES.forEach((f, i) => {
      api.text(`f-${f}`, x + 14, y + 56 + i * 26, f, { size: 15, k: null });
      const fresh = (news ?? []).includes(f);
      api.text(`v-${f}`, x + 134, y + 56 + i * 26, files[f] ? `version: ${files[f]}${fresh ? '  (new)' : ''}` : 'not there', { size: 15, muted: !files[f] || files[f] === 'start', k: null });
    });
    api.text('foot', x + 14, y + 194, foot, { size: 15, cls: bad ? 'sd-err' : '', k: null });
    if (!n && active) { const at = 8 + names.indexOf(active) * tall + 18; api.arrow('go', 300, at, 362, at, { k: null }); }
  };

  const steps = [];
  const states = Object.fromEntries(names.map((name) => [name, ['works', false]]));
  const board = { files: start(), active: null, foot: 'tests: all green', bad: false, news: [] };
  const step = (caption, why, line, change = {}, data = {}, ask) => {
    Object.assign(board, { active: null, news: [] }, change);
    steps.push({ caption, why, line, render: page({ ...board, states: { ...states } }), data, ...(ask ? { ask } : {}) });
  };
  const count = `${names.length} ${names.length === 1 ? 'agent' : 'agents'}`;

  if (trees) {
    step(`${count}, each with a full copy of the start.`, 'Nobody can see what the others write.', 1, {}, { main: 'start' });
    run.rows.forEach((r) => { states[r.name] = r.alone.length ? ['done, red alone', true] : ['done, green alone', false]; });
    step('All are done. Each has tested its own copy.', run.rows.some((r) => r.alone.length) ? 'banner is red alone: it uses shipping(), and its copy has none.' : 'Each copy holds the start and one task. No copy holds two tasks.', 2, {}, { main: 'start' });
    const first = run.rows.findIndex((r) => !r.merged);
    const asked = first < 0 ? run.rows.length - 1 : first;
    let done = [];
    run.rows.forEach((r, i) => {
      const ask = i !== asked ? null : r.conflicts.length
        ? { q: `Next is ${r.name}. How many files are in conflict?`, kind: 'number', accept: r.conflicts.length, reveal: `${r.conflicts.length}. ${list(r.conflicts)}: both sides changed them.` }
        : { q: `Next is ${r.name}. It shares no file with what is in main. How many tests are red after the merge?`, kind: 'number', accept: r.red.length, reveal: r.red.length ? `${r.red.length}: ${list(r.red)}. No conflict does not mean that the parts fit.` : '0. This one fits.' };
      if (r.merged) {
        done = [...done, r.name];
        states[r.name] = ['merged', false];
        step(`${r.name}: merged, and every test is green.`, 'main moves on. The next branch is merged into this one.', 9, { files: r.main, active: r.name, foot: 'tests: all green', bad: false, news: TASKS[r.name].files }, { main: list(['start', ...done]) }, ask);
      } else if (r.conflicts.length) {
        states[r.name] = ['aside: conflict', true];
        step(`${r.name}: conflict in ${list(r.conflicts)}.`, 'main and the branch both changed the file since the start. Git asks you.', 5, { active: r.name, foot: `conflict: ${r.conflicts.length} files. main stays`, bad: true }, { main: list(['start', ...done]) }, ask);
      } else {
        states[r.name] = ['aside: red', true];
        step(`${r.name}: no conflict, and ${list(r.red)} is red.`, r.name === 'banner' ? 'It calls shipping(), which is not in main.' : 'One side counts in euros, the other in cents. Only a test that runs both can see it.', 7, { active: r.name, foot: `red: ${list(r.red)}. main stays`, bad: true }, { main: list(['start', ...done]) }, ask);
      }
    });
    const aside = names.length - done.length;
    step(`main holds ${done.length} of ${names.length} tasks, and it is green.`, aside ? 'The others go back to an agent, together with the new main.' : 'Nothing was set aside.', 2, { foot: 'tests: all green', bad: false }, { main: list(['start', ...done]) });
  } else {
    step(`${count} in one folder. All have read the files.`, 'We assume that each writes its whole files when it is done.', 1);
    run.rows.forEach((r) => {
      states[r.name] = ['wrote its files', false];
      for (const [, by] of r.over) states[by] = ['partly overwritten', true];
      step(r.over.length ? `${r.name} writes, and overwrites ${list(r.over.map(([f]) => f))}.` : `${r.name} writes its files.`, r.over.length ? `The version of ${list([...new Set(r.over.map(([, by]) => by))])} is gone. No message, no conflict.` : 'Nobody else had changed them.', 3, { files: r.main, active: r.name, foot: 'tests: not run yet', bad: false, news: TASKS[r.name].files }, { overwritten: r.over.length });
    });
    step(run.red.length ? `The tests run: ${list(run.red)} is red.` : 'The tests run: all green.', run.red.length ? 'You see that something is wrong. You do not see whose change it was.' : 'The tests are files too, so the last writer of a file brought its own test.', 4, { foot: run.red.length ? `red: ${list(run.red)}` : 'tests: all green', bad: run.red.length > 0 }, {},
      { q: 'Now the tests of the folder run. How many are red?', kind: 'number', accept: run.red.length, reveal: `${run.red.length}. ${run.red.length ? `${list(run.red)}.` : 'Look at the receipt before you trust that.'}` });
    step(`The receipt says: ${run.receipt.replace('\n', ' / ')}`, 'The items cost 20 and 30 euros, so 50.00 euros or 5000 cents would be right.', 5, {}, { receipt: run.receipt });
  }
  return { code, height: 236, steps };
}

if (!customElements.get('split-desk')) customElements.define('split-desk', SplitDesk);
window.LA.flows.register('one-by-one', oneByOne);
