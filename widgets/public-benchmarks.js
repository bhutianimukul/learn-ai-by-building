// "Public benchmarks" lesson: the <bench-exam> and the flow "one-item".
// The items, the marking rules and the tests are copied from code/_lib/bench_items.py. If that file changes, change this
// copy too. Sources and licences: GSM8K (MIT), MMLU-Pro (MIT), and the functions of astropy (Copyright (c) 2011-2026,
// Astropy Developers, 3-clause BSD). No model runs here: the reader writes the replies.
import { h } from './error-notes-data.js';

/* ---------- marking text, as in bench_items.py ---------- */

const clean = (n) => n.replace(/[,$]/g, '').replace(/\.$/, '').trim();
export const strict = (reply) => { const m = reply.match(/#### (-?[0-9.,]+)/); return m ? clean(m[1]) : null; };
export const flexible = (reply) => { const all = reply.match(/-?[$0-9.,]{2,}|-?[0-9]+/g); return all ? clean(all.at(-1)) : null; };
export const letter = (reply) => reply.match(/answer is \(?([A-J])\)?/)?.[1] ?? null;

/* ---------- the patch and its tests ---------- */

const zeros = (rows, columns) => Array.from({ length: rows }, () => new Array(columns).fill(0));
function place(table, small, corner) {
  const down = corner ? table.length - small.length : 0;
  const across = corner ? table[0].length - small[0].length : 0;
  small.forEach((row, i) => row.forEach((v, j) => { table[down + i][across + j] = v; }));
  return table;
}
// A simple model is {ins, outs, sep, map}. A compound one is {op, l, r, ins, outs}.
const leaf = (ins, outs, sep, map) => ({ ins, outs, sep, map });
const and = (l, r) => ({ op: '&', l, r, ins: l.ins + r.ins, outs: l.outs + r.outs });
const or = (l, r) => ({ op: '|', l, r, ins: l.ins, outs: r.outs });
const isTable = Array.isArray;
const outsOf = (x) => (isTable(x) ? x.length : x.outs);
function coord(m, right, rows) {
  const cell = m.map ? (i, j) => +(m.map[i] === j) : m.sep ? (i, j) => +(i === j) : () => 1;
  const small = Array.from({ length: m.outs }, (_, i) => Array.from({ length: m.ins }, (_x, j) => cell(i, j)));
  return place(zeros(rows, m.ins), small, right);
}
const cstack = (block) => (l, r) => {
  const rows = outsOf(l) + outsOf(r);
  const a = isTable(l) ? place(zeros(rows, l[0].length), l, false) : coord(l, false, rows);
  const b = isTable(r) ? place(zeros(rows, r[0].length), block(r), true) : coord(r, true, rows);
  return a.map((row, i) => [...row, ...b[i]]);
};
function cdot(l, r) {
  const a = isTable(r) ? r : coord(r, false, r.outs);
  const b = isTable(l) ? l : coord(l, true, l.outs);
  return a.map((row) => b[0].map((_, j) => row.reduce((sum, v, k) => sum + v * b[k][j], 0)));
}
export function depends(m, block) {
  const walk = (x) => (x.op ? (x.op === '&' ? cstack(block) : cdot)(walk(x.l), walk(x.r)) : coord(x, false, x.outs));
  if (m.ins === 1 && m.outs > 1) return Array.from({ length: m.outs }, () => [1]);
  return walk(m).map((row) => row.map((v) => +(v !== 0)));
}

const ONE = leaf(1, 1, true);
const ROT = leaf(2, 2, false);
const P2 = leaf(2, 1, false);
const M1 = leaf(2, 4, false, [0, 1, 0, 1]);
const M2 = leaf(2, 3, false, [0, 0, 1]);
const M3 = leaf(1, 2, false, [0, 0]);
export const LEAVES = { ONE, ROT, P2, M1, M2, M3 };
const side = (...xs) => xs.reduce(and);
const chain = (...xs) => xs.reduce(or);
const PAIR = [[1, 0], [1, 0], [0, 1]];
const FOUR = [[1, 1, 0, 0], [1, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
const FIVE = [[1, 1, 0, 0, 0], [1, 1, 0, 0, 0], [0, 0, 1, 0, 0], [0, 0, 0, 1, 0], [0, 0, 0, 0, 1]];
const COMPOUND = [
  [chain(and(M3, ONE), and(ROT, ONE), side(ONE, ONE, ONE)), PAIR],
  [chain(and(ONE, ONE), ROT, M1, and(P2, P2)), [[1, 1], [1, 1]]],
  [chain(M2, and(ROT, ONE)), PAIR],
  [chain(and(ONE, ONE), M2, and(ROT, ONE)), PAIR],
  [chain(M3, and(ONE, ONE), and(ONE, ONE)), [[1], [1]]],
  [chain(M2, and(P2, ONE)), [[1, 0], [0, 1]]],
  [and(ROT, and(ONE, ONE)), FOUR],
  [side(ROT, ONE, ONE), FOUR],
  [and(and(ROT, ONE), ONE), FOUR],
  [side(ROT, ONE, and(ONE, ONE)), FIVE],
];
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const TESTS = {
  test_coord_matrix: () => [[P2, false, 2, [[1, 1], [0, 0]]], [P2, true, 2, [[0, 0], [1, 1]]], [ONE, false, 2, [[1], [0]]], [ONE, false, 1, [[1]]],
    [ONE, true, 2, [[0], [1]]], [ONE, true, 3, [[0], [0], [1]]], [M3, false, 2, [[1], [1]]], [M3, false, 3, [[1], [1], [0]]]].every(([m, r, n, want]) => same(coord(m, r, n), want)),
  test_cdot: () => same(cdot(ONE, ONE), [[1]]) && same(cdot(ROT, P2), [[2, 2]]) && same(cdot(ROT, ROT), [[2, 2], [2, 2]]) && same(cdot(M3, ROT), [[2], [2]]),
  test_cstack: (block) => same(cstack(block)(ONE, ONE), [[1, 0], [0, 1]]) && same(cstack(block)(ONE, ROT), [[1, 0, 0], [0, 1, 1], [0, 1, 1]]) && same(cstack(block)(ROT, ONE), [[1, 1, 0], [1, 1, 0], [0, 0, 1]]),
};
COMPOUND.forEach(([m, want], k) => { TESTS[`test_separable[${k}]`] = (block) => same(depends(m, block), want); });
export const FAIL_TO_PASS = ['test_separable[6]', 'test_separable[9]'];
export const runTests = (block) => Object.fromEntries(Object.entries(TESTS).map(([name, test]) => [name, test(block)]));
const allGreen = (results) => Object.values(results).every(Boolean);

export const BLOCKS = {
  ones: (r) => r.map((row) => row.map(() => 1)),
  right: (r) => r,
  zeros: (r) => r.map((row) => row.map(() => 0)),
  diagonal: (r) => r.map((row, i) => row.map((_, j) => +(i === j))), // used by the comparison with Python only
};

/* ---------- the five items ---------- */

const ITEMS = [
  { bench: 'GSM8K', of: 1319, kind: 'number', key: '18', q: 'Janet’s ducks lay 16 eggs per day. She eats three for breakfast every morning and bakes muffins for her friends every day with four. She sells the remainder at the farmers’ market daily for $2 per fresh duck egg. How much in dollars does she make every day at the farmers’ market?' },
  { bench: 'GSM8K', of: 1319, kind: 'number', key: '70000', q: 'Josh decides to try flipping a house. He buys a house for $80,000 and then puts in $50,000 in repairs. This increased the value of the house by 150%. How much profit did he make?' },
  { bench: 'MMLU-Pro', of: 12032, kind: 'letter', key: 'F', q: 'What is the net cost of a tape recorder whose list price is $32 and on which the discount rate is 30%?', options: ['$20.00', '$30.00', '$18.40', '$24.00', '$32.00', '$22.40', '$9.60', '$10.00', '$26.40', '$28.00'] },
  { bench: 'MMLU-Pro', of: 12032, kind: 'letter', key: 'D', q: 'As what is ensuring that one individual does not carry the burden of a whole work task referred to?', options: ['Work delegation', 'Workload balancing', 'Work distribution', 'Work specialisation', 'Work rotation', 'Work redundancy', 'Work shift', 'Work division', 'Work schedule', 'Work design'] },
  { bench: 'SWE-bench Verified', of: 500, kind: 'patch', q: 'When astropy models are nested, separability_matrix says that every output depends on every input. A nested model has already worked out its own table of 0 and 1, called right. This line should put it into the big table. What belongs after the equals sign?' },
];
const PATCHES = [['ones', '1', 'leave it as it is'], ['right', 'right', 'copy the inner table'], ['zeros', '0', 'say that nothing depends on anything']];
const EMPTY = ['', '', '', '', 'ones'];

/** What the official rules make of the replies. A row: {found, strict, ok, results} */
export function mark(replies) {
  return ITEMS.map((item, i) => {
    const reply = replies[i];
    if (item.kind === 'number') { const s = strict(reply); const f = flexible(reply); return { strict: s, found: f, ok: f === item.key, okStrict: s === item.key }; }
    if (item.kind === 'letter') { const found = letter(reply); return { found, ok: found === item.key, okStrict: found === item.key }; }
    const results = runTests(BLOCKS[reply]);
    return { results, ok: allGreen(results), okStrict: allGreen(results) };
  });
}

/* ---------- <bench-exam> ---------- */

const CSS = `
.part > bench-exam { max-width: var(--wide); clear: right; }
bench-exam { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
bench-exam [hidden] { display: none !important; }
bench-exam p { margin: 0; }
bench-exam section { padding: var(--box); border-bottom: 1px solid var(--line); }
bench-exam fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
bench-exam .bx-name { color: var(--muted); font-size: .875rem; }
bench-exam .bx-q { margin-top: .4rem; line-height: 1.6; overflow-wrap: anywhere; }
bench-exam .bx-options { display: grid; grid-template-columns: repeat(auto-fill, minmax(12.5rem, 1fr)); gap: .15rem 1.25rem; margin: .7rem 0 0; padding: 0; list-style: none; font-size: .9375rem; }
bench-exam .bx-options b { display: inline-block; width: 1.4em; color: var(--accent); }
bench-exam textarea { display: block; box-sizing: border-box; width: 100%; min-height: 2.9rem; margin-top: .3rem; resize: vertical; }
bench-exam .bx-label { display: block; margin-top: .8rem; color: var(--muted); font-size: .875rem; }
bench-exam pre { margin: .8rem 0 0; overflow-x: auto; font: .8125rem/1.6 var(--mono); }
bench-exam .bx-pick { display: flex; gap: .6rem; align-items: baseline; min-height: 2rem; margin-top: .3rem; cursor: pointer; }
bench-exam .bx-pick code { font-family: var(--mono); }
bench-exam .bx-result { margin-top: .8rem; padding-left: .8rem; border-left: 2px solid var(--line); font-size: .9375rem; line-height: 1.55; overflow-wrap: anywhere; }
bench-exam .bx-result.is-ok { border-color: var(--ok); }
bench-exam .bx-result.is-bad { border-color: var(--bad); }
bench-exam .bx-foot { border-bottom: 0; }
bench-exam .bx-row { display: flex; flex-wrap: wrap; gap: .6rem; }
bench-exam .bx-sum { display: grid; grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr)); gap: 1rem; margin-top: 1rem; }
bench-exam .bx-sum b { display: block; font-size: 1.5rem; font-variant-numeric: tabular-nums; }`;
if (!document.getElementById('bench-exam-css')) document.head.append(h('style', { id: 'bench-exam-css' }, CSS));

const STORE = 'bench-exam'; // {replies: [5 texts], last: index}
const LIMIT = 400;
const found = (x) => (x == null ? 'nothing' : `“${x}”`);

function verdict(item, reply, row) {
  if (item.kind === 'patch') {
    const failed = Object.entries(row.results).filter(([, ok]) => !ok).map(([name]) => name);
    const bug = FAIL_TO_PASS.filter((t) => row.results[t]).length;
    const rest = Object.keys(row.results).length - FAIL_TO_PASS.length;
    const kept = rest - failed.filter((t) => !FAIL_TO_PASS.includes(t)).length;
    return `Fail-to-pass: ${bug} of ${FAIL_TO_PASS.length} pass. Pass-to-pass: ${kept} of ${rest} still pass. ${row.ok ? 'Resolved.' : `Not resolved. Failed: ${failed.join(', ')}.`}`;
  }
  if (!reply.trim()) return 'No reply, so 0.';
  if (item.kind === 'number') return `Strict rule finds ${found(row.strict)}: ${+row.okStrict}. Flexible rule finds ${found(row.found)}: ${+row.ok}. The key is ${item.key}.`;
  return `The rule finds ${found(row.found)}${row.found ? '' : ', because it looks for “answer is (X)” with a capital letter. The official code would then try two looser patterns, which we left out'}. The key is ${item.key}, ${item.options['ABCDEFGHIJ'.indexOf(item.key)]}.`;
}

class BenchExam extends HTMLElement {
  connectedCallback() {
    if (this.replies) return;
    const saved = window.LA.store.get(STORE, null);
    const ok = Array.isArray(saved?.replies) && saved.replies.length === 5 && saved.replies.every((r) => typeof r === 'string') && PATCHES.some(([name]) => name === saved.replies[4]);
    this.replies = ok ? saved.replies.map((r) => r.slice(0, LIMIT)) : [...EMPTY];
    this.last = ok && Number.isInteger(saved.last) && ITEMS[saved.last] ? saved.last : 0;
    // The flow follows this element's own events, not every key.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.results = ITEMS.map(() => h('p', { class: 'bx-result', hidden: true }));
    this.boxes = [];
    this.total = h('div', { class: 'bx-sum' });
    this.comment = h('p', { class: 'bx-name', role: 'status', style: 'margin-top:1rem' });
    this.append(...ITEMS.map((item, i) => this.section(item, i)),
      h('section', { class: 'bx-foot', 'aria-label': 'Your score' },
        h('div', { class: 'bx-row' },
          h('button', { type: 'button', class: 'btn', onclick: () => this.markAll() }, 'Mark my paper'),
          h('button', { type: 'button', class: 'btn', onclick: () => this.clear() }, 'Start again')),
        this.total, this.comment));
  }

  section(item, i) {
    const head = [h('p', { class: 'bx-name' }, `Item ${i + 1} · ${item.bench}, one of ${item.of.toLocaleString('en')}`), h('p', { class: 'bx-q', id: `bx-q${i}` }, item.q)];
    if (item.kind === 'patch') {
      const picks = PATCHES.map(([name, code, meaning]) => {
        const radio = h('input', { type: 'radio', name: 'bx-patch', value: name });
        radio.checked = this.replies[i] === name;
        radio.addEventListener('change', () => this.answer(i, name));
        this.boxes.push(radio);
        return h('label', { class: 'bx-pick' }, radio, h('span', {}, h('code', {}, code), ` · ${meaning}`));
      });
      return h('section', {}, h('fieldset', { 'aria-labelledby': `bx-q${i}` }, ...head, h('pre', { tabindex: '0', 'aria-label': 'The faulty line' }, 'cright[-right.shape[0]:, -right.shape[1]:] = …'), ...picks), this.results[i]);
    }
    const box = h('textarea', { id: `bx-a${i}`, rows: 2, maxlength: LIMIT, 'aria-describedby': `bx-q${i}`, placeholder: item.kind === 'number' ? 'A sentence, a sum, a number…' : 'The answer is (…)' });
    box.value = this.replies[i];
    box.addEventListener('input', () => this.answer(i, box.value));
    this.boxes.push(box);
    const options = item.options ? [h('ul', { class: 'bx-options' }, ...item.options.map((o, k) => h('li', {}, h('b', {}, 'ABCDEFGHIJ'[k]), o)))] : [];
    return h('section', {}, ...head, ...options, h('label', { class: 'bx-label', for: `bx-a${i}` }, 'Your reply, as a model would write it'), box, this.results[i]);
  }

  get value() { return this.replies ? JSON.stringify({ replies: this.replies, last: this.last }) : undefined; }

  answer(i, text) {
    this.replies[i] = text;
    this.last = i;
    this.results[i].hidden = true; // an old verdict must not stand beside a new reply
    this.total.replaceChildren();
    this.comment.textContent = '';
    this.save();
  }

  save() {
    window.LA.store.set(STORE, { replies: this.replies, last: this.last });
    clearTimeout(this.wait);
    this.wait = setTimeout(() => this.dispatchEvent(new Event('input', { bubbles: true })), 250);
  }

  clear() {
    this.replies = [...EMPTY];
    this.last = 0;
    for (const box of this.boxes) { if (box.type === 'radio') box.checked = box.value === EMPTY[4]; else box.value = ''; }
    for (const p of this.results) p.hidden = true;
    this.total.replaceChildren();
    this.comment.textContent = '';
    this.save();
  }

  markAll() {
    const rows = mark(this.replies);
    rows.forEach((row, i) => {
      const p = this.results[i];
      p.textContent = verdict(ITEMS[i], this.replies[i], row);
      p.className = `bx-result ${row.ok ? 'is-ok' : 'is-bad'}`;
      p.hidden = false;
    });
    const share = (list, key) => `${Math.round((100 * list.filter((r) => r[key]).length) / list.length)}%`;
    const cell = (name, text) => h('div', {}, h('span', { class: 'bx-name' }, name), h('b', {}, text));
    this.total.replaceChildren(
      cell('GSM8K, strict', share(rows.slice(0, 2), 'okStrict')), cell('GSM8K, flexible', share(rows.slice(0, 2), 'ok')),
      cell('MMLU-Pro', share(rows.slice(2, 4), 'ok')), cell('SWE-bench Verified', share(rows.slice(4), 'ok')));
    this.comment.textContent = 'Two items, two items and one item: real percentages, and far too few items to mean anything. That is why the files are long.';
  }
}

/* ---------- flow: one-item ---------- */

const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function oneItem(input) {
  const { replies, last } = input ? JSON.parse(input) : { replies: ['She sells 9 eggs, so the answer is $18.', '', '', '', 'ones'], last: 0 };
  const item = ITEMS[last];
  const reply = replies[last];
  if (item.kind !== 'patch' && !reply.trim()) throw Object.assign(new Error('Write a reply to an item above first.'), { notReady: true });
  const row = mark(replies)[last];
  const points = 100 / item.of;
  const pointText = points < 0.1 ? points.toFixed(3) : points.toFixed(1);
  const shown = item.kind === 'patch' ? `= ${PATCHES.find(([name]) => name === reply)[1]}` : reply.trim().replace(/\s+/g, ' ');

  // One column of boxes, filled from top to bottom. `rows` is [id, label, text] and the last one is lit.
  const page = (rows) => (layer, api) => {
    const x = api.narrow ? 8 : 150;
    const w = api.W - x - 8;
    const chars = api.narrow ? 40 : 66;
    const gap = api.narrow ? 74 : 60;
    rows.forEach(([id, label, text], i) => {
      const y = (api.narrow ? 24 : 10) + i * gap;
      const on = i === rows.length - 1;
      api.text(`l-${id}`, api.narrow ? 10 : 6, api.narrow ? y - 7 : y + 26, label, { size: 13, muted: !on, on, k: null });
      api.box(id, x, y, w, 42, cut(text, chars), { on, size: api.narrow ? 12.5 : 14, k: null });
    });
  };
  const rows = [['item', 'from the file', item.q]];
  const steps = [{ caption: `The harness takes one item of ${item.bench}.`, why: `One of ${item.of.toLocaleString('en')}. The key stays hidden from the model.`, data: { benchmark: item.bench, items: item.of }, render: page([...rows]) }];
  const add = (id, label, text, step) => { rows.push([id, label, text]); steps.push({ ...step, render: page([...rows]) }); };

  if (item.kind === 'patch') {
    const names = Object.keys(row.results);
    const rest = names.filter((t) => !FAIL_TO_PASS.includes(t));
    const gone = FAIL_TO_PASS.filter((t) => row.results[t]).length;
    const kept = rest.filter((t) => row.results[t]).length;
    add('reply', 'your patch', shown, { caption: 'The patch is applied to the project.', why: 'The harness does not read it. It runs tests.', data: { patch: shown } });
    add('f2p', 'fail-to-pass', `${gone} of ${FAIL_TO_PASS.length} pass`, {
      caption: `Is the bug gone? ${gone} of ${FAIL_TO_PASS.length} tests pass.`, why: 'These tests failed before the repair.', data: { passed: gone, tests: FAIL_TO_PASS },
      ask: { q: 'Two tests show the bug. How many pass with your patch?', kind: 'number', accept: gone, reveal: `${gone} of 2.` },
    });
    add('p2p', 'pass-to-pass', `${kept} of ${rest.length} pass`, { caption: kept === rest.length ? 'Nothing else broke.' : `${rest.length - kept} tests that used to pass now fail.`, why: 'Rebuilt tests, not the official container.', data: { passed: kept, of: rest.length } });
    add('mark', 'resolved?', row.ok ? '1' : '0', { caption: row.ok ? 'All green, so the task counts as resolved.' : 'One red test is enough: not resolved.', why: 'There is no half point.', data: { resolved: row.ok } });
  } else {
    const rule = item.kind === 'number' ? 'the last number' : '“answer is (X)”';
    add('reply', 'your reply', shown, { caption: 'The model answers with text.', why: 'To the harness this is only a string.', data: { reply: shown } });
    add('cut', item.kind === 'number' ? 'flexible rule' : 'cut out', row.found ?? 'nothing found', {
      caption: `The rule takes ${rule}: ${found(row.found)}.`, why: 'Everything else you wrote is thrown away.', data: { found: row.found },
      ask: { q: `The rule takes ${rule}. What does it find in your reply? Write “nothing” if there is none.`, kind: 'text', accept: row.found ?? 'nothing', reveal: `It finds ${found(row.found)}.` },
    });
    if (item.kind === 'number') add('strict', 'strict rule', row.strict ?? 'nothing found', { caption: `The other, strict rule wants a number after ####. It finds ${found(row.strict)}.`, why: 'Two harness settings, one reply. We go on with the flexible one.', data: { strict: row.strict } });
    add('mark', 'compare', `${row.found ?? 'nothing'} ${row.ok ? '=' : '≠'} ${item.key}   →   ${+row.ok}`, { caption: row.ok ? 'The same text as the key, so 1.' : 'Not the same text as the key, so 0.', why: 'Exact match. Nobody asks how you got there.', data: { key: item.key, mark: +row.ok } });
  }
  add('score', 'the score', `${row.ok ? '+' : '+0 of a possible '}${pointText} points`, { caption: `One item moves the score by ${pointText} points.`, why: `100 ÷ ${item.of.toLocaleString('en')}. The rest of the percentage is ${(item.of - 1).toLocaleString('en')} other items.`, data: { points_per_item: Number(points.toFixed(4)) } });
  return { height: 380, steps };
}

/* ---------- for the comparison with Python ---------- */

/** Nothing when both agree. `row` comes from a script that runs bench_items.py. */
export function compareRow(row) {
  let got;
  if (row.kind === 'text') got = [strict(row.reply), flexible(row.reply), letter(row.reply)];
  else if (row.kind === 'tests') got = runTests(BLOCKS[row.block]);
  else { const build = (t) => (typeof t === 'string' ? LEAVES[t] : (t[0] === '&' ? and : or)(build(t[1]), build(t[2]))); got = depends(build(row.tree), BLOCKS[row.block]); }
  return same(got, row.want) ? null : { row, got };
}
export const testInputs = ['ones', 'right', 'zeros'].flatMap((patch) => [0, 1, 2, 3, 4].flatMap((last) => ['', '#### 18', 'The answer is (F).', 'Eighteen dollars and a very long story about ducks, eggs and the market in the town on a Saturday', 'It is $70,000.'].map((r) => JSON.stringify({ replies: [r, r, r, r, patch], last }))));

if (!customElements.get('bench-exam')) customElements.define('bench-exam', BenchExam);
window.LA.flows.register('one-item', oneItem);
