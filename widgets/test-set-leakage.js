// "Do not leak the test set" lesson: the <split-audit> and the flow "test-row-meets-its-copy".
// The 100 rows are read from code/_lib/hundred_rows.py (made up). makePool, pieces and normal are ports of
// code/_lib/copy_pool.py, splitRows, bag and copycat of code/_lib/split_audit.py. PyRandom gives the same numbers as
// Python's random.Random, so the page builds the same pool and the same splits. Change both sides together.

/* ---------- the port ---------- */

/** Python's random.Random(seed) for a small whole seed: choice, randrange and shuffle. (Mersenne Twister.) */
export class PyRandom {
  constructor(seed) {
    const N = 624, mt = new Uint32Array(N);
    mt[0] = 19650218;
    for (let i = 1; i < N; i++) mt[i] = Math.imul(1812433253, mt[i - 1] ^ (mt[i - 1] >>> 30)) + i;
    let i = 1;
    for (let k = N; k; k--) {
      mt[i] = (mt[i] ^ Math.imul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1664525)) + seed;
      if (++i >= N) { mt[0] = mt[N - 1]; i = 1; }
    }
    for (let k = N - 1; k; k--) {
      mt[i] = (mt[i] ^ Math.imul(mt[i - 1] ^ (mt[i - 1] >>> 30), 1566083941)) - i;
      if (++i >= N) { mt[0] = mt[N - 1]; i = 1; }
    }
    mt[0] = 0x80000000;
    this.mt = mt;
    this.at = N;
  }

  next() {
    const { mt } = this;
    if (this.at >= 624) {
      for (let k = 0; k < 624; k++) {
        const y = (mt[k] & 0x80000000) | (mt[(k + 1) % 624] & 0x7fffffff);
        mt[k] = mt[(k + 397) % 624] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0);
      }
      this.at = 0;
    }
    let y = mt[this.at++];
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    return (y ^ (y >>> 18)) >>> 0;
  }

  below(n) {
    const bits = 32 - Math.clz32(n);
    let r = this.next() >>> (32 - bits);
    while (r >= n) r = this.next() >>> (32 - bits);
    return r;
  }

  choice(list) { return list[this.below(list.length)]; }

  shuffle(list) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) { const j = this.below(i + 1); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  }
}

export const readRows = (py) => JSON.parse(py.match(/^RAW = json\.loads\(r"""([\s\S]*?)"""\)/m)[1]).map(([, ask, reply, tags], i) => ({ origin: `r${String(i + 1).padStart(3, '0')}`, ask, reply, bad: Boolean(tags) }));

export function makePool(rows, size = 400, seed = 11) {
  const rng = new PyRandom(seed);
  const dropWord = (t) => { const w = t.trim().split(/\s+/); if (w.length > 6) w.splice(2 + rng.below(w.length - 4), 1); return w.join(' '); };
  const changes = [(t) => t, (t) => t.toUpperCase(), (t) => `<p>${t.replaceAll('. ', '.<br> ')}</p>`, (t) => `Hi! ${t}`, (t) => `${t} Kind regards, your Loopwheel team`, dropWord, dropWord];
  const pool = [...rows];
  while (pool.length < size) { const old = rng.choice(pool); pool.push({ ...old, reply: rng.choice(changes)(old.reply) }); }
  return rng.shuffle(pool).map((row, i) => ({ ...row, id: `p${String(i + 1).padStart(3, '0')}` }));
}

const full = (row) => `${row.ask} ${row.reply}`;
export const normal = (text) => (text.toLowerCase().replace(/<[^>]*>|&\w+;/g, ' ').match(/[a-z0-9]+/g) ?? []).join(' ');
const pieces = (text, n = 3) => { const w = normal(text).split(' '); return new Set(Array.from({ length: Math.max(1, w.length - n + 1) }, (_, i) => w.slice(i, i + n).join(' '))); };
const bag = (row) => new Set(full(row).toLowerCase().match(/[a-z0-9]+/g) ?? []);
function alike(a, b) {
  let shared = 0;
  for (const x of a) if (b.has(x)) shared++;
  return shared / (a.size + b.size - shared);
}

export function splitRows(rows, seed, share = 0.2) {
  const mixed = new PyRandom(seed).shuffle(rows);
  const n = Math.round(mixed.length * share);
  return [mixed.slice(n), mixed.slice(0, n)];
}
/** Whole originals go to one side. In the lesson's code the groups are found by similarity instead. */
export function splitOriginals(rows, seed, share = 0.2) {
  const names = new PyRandom(seed).shuffle([...new Set(rows.map((r) => r.origin))].sort());
  const forTest = new Set(names.slice(0, Math.round(names.length * share)));
  return [rows.filter((r) => !forTest.has(r.origin)), rows.filter((r) => forTest.has(r.origin))];
}
export function dropExact(rows) {
  const first = new Map();
  for (const r of rows) { const k = normal(full(r)); if (!first.has(k)) first.set(k, r); }
  return [...first.values()];
}

/** For each test row: the closest training row by words, its label, whether that is right, and whether a near copy exists. */
export function audit(train, test) {
  const bags = train.map(bag), sets = train.map((r) => pieces(full(r)));
  return test.map((row) => {
    const mine = bag(row), cut = pieces(full(row));
    let best = -1, at = 0, near = 0;
    for (let i = 0; i < train.length; i++) {
      const s = alike(mine, bags[i]);
      if (s > best) [best, at] = [s, i];
      near = Math.max(near, alike(cut, sets[i]));
    }
    return { row, twin: train[at], words: best, near, copy: near >= 0.5, right: train[at].bad === row.bad };
  });
}

/* ---------- <split-audit> ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids.filter((x) => x != null));
  return n;
};
const CSS = `
.part > split-audit { max-width: var(--wide); clear: right; }
split-audit { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
split-audit section { padding: var(--box); }
split-audit section + section { border-top: 1px solid var(--line); }
split-audit p { margin: 0; line-height: 1.6; overflow-wrap: anywhere; }
split-audit p + p { margin-top: .5rem; }
split-audit label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
split-audit select { box-sizing: border-box; width: 100%; max-width: 28rem; min-height: 2.75rem; margin: 0; }
split-audit .sa-buttons { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .8rem; }
split-audit .sa-dots { display: flex; flex-wrap: wrap; gap: 6px; margin: 0 0 .9rem; }
split-audit .sa-dots i { box-sizing: border-box; width: 1.05rem; height: 1.05rem; border: 2px solid var(--muted); border-radius: 50%; }
split-audit .sa-dots i.copy { background: var(--muted); }
split-audit .sa-dots i.wrong { border-color: var(--bad); border-radius: 2px; }
split-audit .sa-dots i.wrong.copy { background: var(--bad); }
split-audit .sa-dots i.now { outline: 2px solid var(--accent); outline-offset: 1px; }
split-audit .sa-key { color: var(--muted); font-size: .8125rem; }`;

let loading;
const load = () => {
  loading ??= fetch(new URL('../code/_lib/hundred_rows.py', import.meta.url)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })
    .then((py) => makePool(readRows(py))).catch((e) => { loading = undefined; throw e; });
  return loading;
};
const WAYS = [['row', 'Rows at random'], ['once', 'Exact copies removed, then rows at random'], ['group', 'Whole originals, with all their copies']];
const count = (list, test) => list.filter(test).length;
const whole = (x) => Math.round(x * 100);

const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
class SplitAudit extends Base {
  connectedCallback() {
    if (this.started) return;
    this.started = true;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.append(el('section', {}, el('p', {}, 'Reading the rows…')));
    load().then((pool) => this.build(pool)).catch(() => { this.replaceChildren(el('section', {}, el('p', {}, 'The rows could not be read. Reload the page to try again.'))); });
  }

  build(pool) {
    this.pool = pool;
    this.seed = 0;
    this.now = 0;
    const id = `sa-${Math.random().toString(36).slice(2, 8)}`;
    this.way = el('select', { id, onchange: () => this.split() }, ...WAYS.map(([v, t]) => el('option', { value: v }, t)));
    this.dots = el('div', { class: 'sa-dots', role: 'img' });
    this.all = el('p');
    this.parts = el('p');
    this.plain = el('p');
    this.mine = el('p');
    this.twin = el('p');
    const button = (text, onclick, cls = 'btn') => el('button', { type: 'button', class: cls, onclick }, text);
    this.replaceChildren(
      el('section', {}, el('label', { for: id }, 'How the test rows are chosen'), this.way,
        el('div', { class: 'sa-buttons' }, button('Draw another split', () => { this.seed += 1; this.split(); }), button('First split', () => { this.seed = 0; this.split(); }, 'btn ghost'))),
      el('section', {}, this.dots, el('p', { class: 'sa-key' }, 'One mark is one test row. Filled: a close copy is in training. Square: the answer was wrong.'),
        el('div', { role: 'status' }, this.all, this.parts, this.plain)),
      el('section', {}, this.mine, this.twin,
        el('div', { class: 'sa-buttons' }, button('Next with a copy', () => this.step(true)), button('Next without', () => this.step(false)))));
    this.split();
  }

  get value() {
    if (!this.result) return undefined;
    const r = this.result[this.now];
    const part = (copy) => { const list = this.result.filter((x) => x.copy === copy); return [count(list, (x) => x.right), list.length]; };
    return JSON.stringify({ test: full(r.row), twin: full(r.twin), near: r.near, words: r.words, bad: r.row.bad, says: r.twin.bad, copy: r.copy, train: this.trained, with: part(true), without: part(false) });
  }

  split() {
    const way = this.way.value;
    const [train, test] = way === 'group' ? splitOriginals(this.pool, this.seed) : splitRows(way === 'once' ? dropExact(this.pool) : this.pool, this.seed);
    this.trained = train.length;
    this.result = audit(train, test);
    this.now = Math.max(0, this.result.findIndex((r) => r.copy));
    this.draw();
  }

  step(copy) {
    const n = this.result.length;
    for (let k = 1; k <= n; k++) if (this.result[(this.now + k) % n].copy === copy) { this.now = (this.now + k) % n; break; }
    this.draw();
  }

  draw() {
    const list = this.result, n = list.length;
    const right = count(list, (r) => r.right);
    const seen = list.filter((r) => r.copy), fresh = list.filter((r) => !r.copy);
    this.dots.replaceChildren(...list.map((r, i) => el('i', { class: `${r.copy ? 'copy ' : ''}${r.right ? '' : 'wrong '}${i === this.now ? 'now' : ''}` })));
    this.dots.setAttribute('aria-label', `${n} test rows. ${seen.length} have a close copy in training. ${n - right} answers were wrong.`);
    const line = (node, head, text) => node.replaceChildren(el('strong', {}, `${head} `), text);
    line(this.all, `Copycat: ${right} of ${n} right, ${whole(right / n)}%.`, `It learned from ${this.trained} rows.`);
    const part = (rows) => (rows.length ? `${count(rows, (r) => r.right)} of ${rows.length}` : 'no such row');
    line(this.parts, 'Taken apart:', `with a copy in training ${part(seen)}, without one ${part(fresh)}.`);
    const plain = count(list, (r) => !r.row.bad);
    line(this.plain, 'For comparison:', `always saying "no fault" is right for ${plain} of ${n}, ${whole(plain / n)}%.`);
    const r = list[this.now];
    line(this.mine, r.copy ? 'Test row, with a copy:' : 'Test row, without a copy:', full(r.row));
    line(this.twin, `Closest training row, ${whole(r.words)}% of the words in common:`, full(r.twin));
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: test-row-meets-its-copy ---------- */

const wrap = (text, width, most) => {
  const lines = [''];
  for (const word of text.split(/\s+/)) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (next.length <= width || !lines.at(-1)) lines[lines.length - 1] = next; else lines.push(word);
  }
  const kept = lines.slice(0, most).map((l) => (l.length > width ? `${l.slice(0, width - 1)}…` : l));
  if (lines.length > most) kept[most - 1] = `${kept[most - 1].slice(0, width - 1)}…`;
  return kept;
};
const label = (bad) => (bad ? 'has a fault' : 'no fault');

export function leakFlow(input) {
  if (!input) throw Object.assign(new Error('Wait until the split is on the screen above.'), { notReady: true });
  const d = JSON.parse(input);
  const right = d.bad === d.says;
  const block = (api, name, title, text, y) => {
    api.text(`${name}-t`, 14, y, title, { muted: true, size: 14, k: null });
    const lines = wrap(text, api.narrow ? 38 : 80, 5);
    lines.forEach((l, i) => api.text(`${name}-${i}`, 14, y + 24 + i * 21, l, { size: 15, k: null }));
    return y + 24 + lines.length * 21 + 18;
  };
  const texts = (twin) => (layer, api) => {
    const y = block(api, 'test', 'test row', d.test, 24);
    if (twin) block(api, 'twin', `closest of ${d.train} training rows`, d.twin, y);
  };
  const answer = (layer, api) => {
    const w = api.narrow ? 332 : 330;
    api.box('says', 14, 20, w, 56, `copycat: ${label(d.says)}`, { sub: 'label of the closest row', k: null });
    api.box('truth', api.narrow ? 14 : 370, api.narrow ? 92 : 20, w, 56, `truth: ${label(d.bad)}`, { sub: right ? 'right' : 'wrong', on: right, k: null });
  };
  const bars = (layer, api) => {
    const W = api.narrow ? 332 : 690;
    [['a copy in training', d.with], ['no copy', d.without]].forEach(([name, [ok, n]], i) => {
      const y = 24 + i * 76;
      api.text(`b-${i}`, 14, y, `${name}: ${ok} of ${n}`, { size: 15, k: null });
      api.h('rect', { 'data-id': `f-${i}`, class: 'sa-frame', x: 14, y: y + 12, width: W, height: 26, rx: 4 });
      if (n && ok) api.h('rect', { 'data-id': `r-${i}`, class: `sa-bar${i ? ' on' : ''}`, x: 14, y: y + 12, width: (W * ok) / n, height: 26, rx: 4 });
    });
  };
  return {
    height: 190,
    steps: [
      { caption: 'A test row. The model has not been shown this row.', render: texts(false), data: { 'training rows': d.train } },
      { caption: d.copy ? 'But it has been shown this one.' : 'The closest row it knows is another text.', why: `${whole(d.words)}% of the words are in both, and ${whole(d.near)}% of the pieces of three words.`, render: texts(true), data: { 'words in common': `${whole(d.words)}%`, 'pieces in common': `${whole(d.near)}%` } },
      { caption: right ? `It repeats the label, and that is right.` : 'It repeats the label, and that is wrong.', why: d.copy ? 'It did not judge the reply. It looked it up.' : 'Two different texts, so the label is no more than a guess.', render: answer, data: { says: label(d.says), truth: label(d.bad) },
        ask: { q: 'The copycat repeats the label of that closest training row. Will it be right about the test row?', choices: ['Yes', 'No'], accept: right ? 'Yes' : 'No', reveal: `Closest row: ${label(d.says)}. Test row: ${label(d.bad)}.` } },
      { caption: 'All test rows, in two piles.', why: d.with[1] ? 'The total mixes looking up and judging. Only the second pile says something about new rows.' : 'No test row has a copy in training. This score is about new rows.', render: bars, data: { 'with a copy': d.with.join(' of '), 'without a copy': d.without.join(' of ') } },
    ],
  };
}

if (typeof window !== 'undefined') {
  if (!document.getElementById('split-audit-css')) document.head.append(el('style', { id: 'split-audit-css' }, `${CSS}\n.sa-frame { fill: none; stroke: var(--line); } .sa-bar { fill: var(--muted); } .sa-bar.on { fill: var(--accent); }`));
  if (!customElements.get('split-audit')) customElements.define('split-audit', SplitAudit);
  window.LA.flows.register('test-row-meets-its-copy', (input) => leakFlow(input));
}
