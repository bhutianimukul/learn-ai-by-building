// "An MLP language model" lesson: the <net-writer> and the flow "three-letters-through-a-net".
// dice, makeNames, countTable, nextProbs and pick are copied from code/_lib/names_lab.py, the network from
// code/_lib/name_net.py. If those files change, change this copy too. The network is trained here, in the page.

/* ---------- logic: start ---------- */

function dice(seed) {
  let state = (seed % 2147483646) + 1;
  const roll = () => { state = (state * 48271) % 2147483647; return state / 2147483647; };
  for (let i = 0; i < 5; i++) roll();
  return roll;
}
const STARTS = ['b', 'd', 'f', 'g', 'k', 'l', 'm', 'n', 'r', 's', 't', 'v', 'z', 'th', 'sh'];
const MIDDLES = ['l', 'm', 'n', 'r', 'v', 'd', 'th', 'nd', 'rn', 'll'];
const ENDS = ['', '', '', 'n', 'r', 's', 'l', 'th'];
const VOWELS = { bright: ['e', 'i'], dark: ['a', 'o', 'u'] };
function makeNames(howMany, seed = 1) {
  const roll = dice(seed);
  const choose = (options) => options[Math.floor(roll() * options.length)];
  const seen = new Set();
  while (seen.size < howMany) {
    const vowels = VOWELS[roll() < 0.5 ? 'bright' : 'dark'];
    let name = roll() < 0.85 ? choose(STARTS) : '';
    name += choose(vowels);
    const more = roll() < 0.6 ? 1 : 2;
    for (let i = 0; i < more; i++) { name += choose(MIDDLES); name += choose(vowels); }
    seen.add(name + choose(ENDS));
  }
  return [...seen];
}
const NAMES = makeNames(1000);
const TRAIN = NAMES.slice(0, 800);
const HELD = NAMES.slice(800);
const SYMBOLS = ['.', ...[...new Set(NAMES.join(''))].sort()];
const ID = Object.fromEntries(SYMBOLS.map((s, i) => [s, i]));
const BACK = 3;

function examples(names) {
  return names.flatMap((name) => {
    const ids = [...'...', ...name, '.'].map((s) => ID[s]);
    return ids.slice(BACK).map((answer, i) => [ids.slice(i, i + BACK), answer]);
  });
}
/** The count table that looks three letters back. Rows of 20 counts, by the text before. */
function countTable(names) {
  const table = {};
  for (const [context, answer] of examples(names)) {
    const row = (table[context.map((i) => SYMBOLS[i]).join('')] ??= SYMBOLS.map(() => 0));
    row[answer] += 1;
  }
  return table;
}
function tableProbs(table, before, add) {
  const row = table[before] ?? SYMBOLS.map(() => 0);
  const total = row.reduce((a, b) => a + b, 0) + add * SYMBOLS.length;
  return row.map((n) => (n + add) / total);
}
function pick(probs, r) {
  let edge = 0;
  for (let i = 0; i < probs.length; i++) { edge += probs[i]; if (r < edge) return i; }
  return probs.indexOf(Math.max(...probs));
}
const dot = (a, b) => { let total = 0; for (let i = 0; i < a.length; i++) total += a[i] * b[i]; return total; };
function softmax(scores) {
  const top = Math.max(...scores);
  const e = scores.map((s) => Math.exp(s - top));
  const total = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / total);
}
function newNet(dim = 3, hidden = 16, seed = 1) {
  const roll = dice(seed);
  const small = (size) => (roll() * 2 - 1) * size;
  const list = (n, f) => Array.from({ length: n }, f);
  const joined = BACK * dim;
  const E = SYMBOLS.map(() => list(dim, () => small(1)));
  const H = list(hidden, () => [...list(joined, () => small(1 / Math.sqrt(joined))), 0]);
  const O = SYMBOLS.map(() => [...list(hidden, () => small(0.1)), 0]);
  return { E, H, O };
}
function forward(net, context) {
  const x = [...context.flatMap((s) => net.E[s]), 1];
  const h = [...net.H.map((row) => Math.tanh(dot(row, x))), 1];
  return { x, h, p: softmax(net.O.map((row) => dot(row, h))) };
}
/** A list of blames, sent back through a table: one number for each column. */
const back = (blames, table) => table[0].map((_, c) => { let total = 0; for (let r = 0; r < blames.length; r++) total += blames[r] * table[r][c]; return total; });
function step(net, context, answer, rate) {
  const { x, h, p } = forward(net, context);
  const loss = -Math.log(p[answer]);
  const blame = p.slice();
  blame[answer] -= 1;
  const toH = back(blame, net.O).slice(0, -1).map((g, i) => g * (1 - h[i] * h[i]));
  const toX = back(toH, net.H);
  blame.forEach((g, i) => { const row = net.O[i]; for (let j = 0; j < h.length; j++) row[j] -= rate * g * h[j]; });
  toH.forEach((g, i) => { const row = net.H[i]; for (let j = 0; j < x.length; j++) row[j] -= rate * g * x[j]; });
  const dim = net.E[0].length;
  context.forEach((s, place) => { for (let j = 0; j < dim; j++) net.E[s][j] -= rate * toX[place * dim + j]; });
  return loss;
}
function train(net, data, passes, seed = 5) {
  const roll = dice(seed);
  const steps = Math.floor(data.length * passes);
  for (let t = 0; t < steps; t++) {
    const [context, answer] = data[Math.floor(roll() * data.length)];
    step(net, context, answer, 0.1 - (0.09 * t) / steps);
  }
  return net;
}
const netLoss = (net, data) => data.reduce((total, [context, answer]) => total - Math.log(forward(net, context).p[answer]), 0) / data.length;
function netName(net, roll, limit = 40) {
  let before = [0, 0, 0];
  let out = '';
  while (out.length < limit) {
    const letter = pick(forward(net, before).p, roll());
    if (letter === 0) break;
    out += SYMBOLS[letter];
    before = [...before.slice(1), letter];
  }
  return out;
}
const mixed = (name) => /[ei]/.test(name) && /[aou]/.test(name);

/* ---------- logic: end ---------- */

const TRAINING = examples(TRAIN);
const TESTING = examples(HELD);
const TABLE = countTable(TRAIN);
const nets = new Map(); // passes -> a trained network, made once
function netOf(passes) {
  if (!nets.has(passes)) nets.set(passes, train(newNet(), TRAINING, passes));
  return nets.get(passes);
}
/** What was typed, as the last three symbols. Letters that our names do not use are left out. */
const lastThree = (text) => `...${[...text.toLowerCase()].filter((s) => s !== '.' && s in ID).join('')}`.slice(-BACK);
const percent = (p) => (p < 0.001 ? '<0.1%' : `${(p * 100).toFixed(p < 0.1 ? 1 : 0)}%`);
const shown = (s) => (s === '.' ? '•' : s);
const best = (probs, n) => probs.map((p, i) => [SYMBOLS[i], p]).sort((a, b) => b[1] - a[1]).slice(0, n);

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

const CSS = `
.part > net-writer { max-width: var(--wide); clear: right; }
net-writer { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
net-writer section { padding: var(--box); }
net-writer section + section { border-top: 1px solid var(--line); }
net-writer p { margin: 0; }
net-writer .nw-buttons { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; }
net-writer .btn[aria-pressed=true] { border-color: var(--text); background: var(--line); }
net-writer .nw-label { display: block; margin-bottom: .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
net-writer .nw-quiet { color: var(--muted); font-size: .9375rem; line-height: 1.5; }
net-writer .nw-two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1.25rem 2rem; margin-top: 1rem; }
net-writer .nw-bar { display: grid; grid-template-columns: 1.25rem minmax(0, 1fr) 3.5rem; gap: .6rem; align-items: center; font: 400 .9375rem/1.7 var(--mono); }
net-writer .nw-loss { display: grid; grid-template-columns: 11rem minmax(0, 1fr) 3.5rem; gap: .6rem; align-items: center; font-size: .9375rem; line-height: 1.8; }
net-writer .nw-bar i, net-writer .nw-loss i { display: block; height: .7rem; min-width: 1px; border-radius: 2px; background: var(--control); }
net-writer .nw-loss.now i { background: var(--accent); }
net-writer .nw-bar span:last-child, net-writer .nw-loss span:last-child { text-align: right; font-family: var(--mono); }
net-writer .nw-out { margin-top: .9rem; padding: 0; list-style: none; display: flex; flex-wrap: wrap; gap: .4rem 1.4rem; font: 400 1rem/1.6 var(--mono); }
net-writer .nw-out li { margin: 0; overflow-wrap: anywhere; }
net-writer .nw-out .bad { color: var(--bad); }
net-writer input[type=text] { max-width: 16rem; }
@container (max-width: 600px) { net-writer .nw-two { grid-template-columns: minmax(0, 1fr); } net-writer .nw-loss { grid-template-columns: 8.5rem minmax(0, 1fr) 3.2rem; } }
.nw-cell { fill: var(--control); }`;

class NetWriter extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('net-writer-css')) document.head.append(h('style', { id: 'net-writer-css' }, CSS));
    const uid = `nw-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = { passes: 0, typed: 'mos', seed: 1 };
    this.choices = [[0, 'Untrained'], [1, '1 pass'], [5, '5 passes'], [20, '20 passes']].map(([passes, label]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => this.choose(passes) }, label);
      b.sync = () => b.setAttribute('aria-pressed', String(this.state.passes === passes));
      return b;
    });
    this.lossRows = h('div', { style: 'margin-top:1rem' });
    this.note = h('p', { class: 'nw-quiet', role: 'status', style: 'margin-top:.6rem' });
    this.entry = h('input', { id: `${uid}-typed`, type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', maxlength: 24, oninput: () => { this.state.typed = this.entry.value; this.changed(); } });
    this.entry.value = this.state.typed;
    this.seenLine = h('p', { class: 'nw-quiet', role: 'status', style: 'margin-top:.6rem' });
    this.netBars = h('div');
    this.tableBars = h('div');
    this.nearLine = h('p', { class: 'nw-quiet', style: 'margin-top:1rem' });
    this.made = h('ul', { class: 'nw-out', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Train' },
        h('p', { class: 'nw-label' }, 'How often should it read the 800 names?'),
        h('div', { class: 'nw-buttons' }, ...this.choices), this.lossRows, this.note),
      h('section', { 'aria-label': 'What comes next' },
        h('label', { class: 'nw-label', for: `${uid}-typed` }, 'The name so far (only the last three letters count)'), this.entry, this.seenLine,
        h('div', { class: 'nw-two' },
          h('div', {}, h('p', { class: 'nw-label' }, 'The network says'), this.netBars),
          h('div', {}, h('p', { class: 'nw-label' }, 'A count table, three letters back'), this.tableBars)),
        this.nearLine),
      h('section', { 'aria-label': 'Write names' },
        h('button', { type: 'button', class: 'btn primary', onclick: () => { this.state.seed += 1; this.changed(); } }, 'Write 8 new names'), this.made));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  choose(passes) {
    this.note.textContent = 'Training…';
    // Lets the word appear before the page is busy.
    setTimeout(() => { netOf(passes); this.state.passes = passes; this.changed(); }, 30);
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { state } = this;
    const net = netOf(state.passes);
    this.choices.forEach((b) => b.sync());
    const loss = netLoss(net, TESTING);
    const rows = [['Knows nothing', 2.996], ['Best table, 1 back', 1.972], ['Best table, 2 back', 1.864], ['This network', loss, true]];
    this.lossRows.replaceChildren(h('p', { class: 'nw-label' }, 'Loss on the 200 held-out names (lower is better)'),
      ...rows.map(([label, v, now]) => h('div', { class: `nw-loss${now ? ' now' : ''}` }, h('span', {}, label), h('i', { style: `width:${(v / 3) * 100}%`, 'aria-hidden': 'true' }), h('span', {}, v.toFixed(3)))));
    this.note.textContent = state.passes ? `Trained here just now, on ${(state.passes * TRAINING.length).toLocaleString('en')} examples.` : '560 random numbers. Nothing is learned yet.';

    const before = lastThree(state.typed);
    const context = [...before].map((s) => ID[s]);
    const row = TABLE[before];
    const count = row ? row.reduce((a, b) => a + b, 0) : 0;
    this.seenLine.textContent = `It reads “${[...before].map(shown).join('')}”. ${count ? `The 800 names hold it ${count === 1 ? 'once' : `${count} times`}.` : 'The 800 names never hold it.'}`;
    const bars = (probs) => best(probs, 6).map(([s, p]) => h('div', { class: 'nw-bar' }, h('span', { 'aria-label': s === '.' ? 'end of the name' : s }, shown(s)), h('i', { style: `width:${p * 100}%`, 'aria-hidden': 'true' }), h('span', {}, percent(p))));
    this.netBars.replaceChildren(...bars(forward(net, context).p));
    this.tableBars.replaceChildren(...(count ? bars(tableProbs(TABLE, before, 0.1)) : [h('p', { class: 'nw-quiet' }, 'No row for these letters. All 20 symbols get 5%.')]));
    const last = context.at(-1);
    const near = SYMBOLS.map((s, i) => [s, Math.hypot(...net.E[i].map((v, j) => v - net.E[last][j]))]).filter((_, i) => i !== last).sort((a, b) => a[1] - b[1]).slice(0, 3);
    this.nearLine.textContent = `Rows of the embedding table closest to the row of “${shown(SYMBOLS[last])}”: ${near.map(([s]) => shown(s)).join(', ')}. (• is the start and the end.)`;

    const roll = dice(state.seed);
    this.made.replaceChildren(...Array.from({ length: 8 }, () => netName(net, roll)).map((name) => h('li', {}, name || '(empty)', mixed(name) ? h('span', { class: 'bad' }, ' mixed vowels') : null)));
  }
}

/* ---------- flow: three-letters-through-a-net ---------- */

function through(input) {
  const state = input ? JSON.parse(input) : { passes: 0, typed: 'mos' };
  const net = netOf(state.passes);
  const before = lastThree(state.typed);
  const context = [...before].map((s) => ID[s]);
  const { x, h: hidden, p } = forward(net, context);
  const example = TRAINING.find(([c]) => c.every((v, i) => v === context[i]));
  const letters = [...before].map(shown);

  /** One picture for all steps; `upto` says how far the numbers have come. */
  const draw = (upto, probs = p, answer = null) => (layer, api) => {
    const x0 = api.narrow ? 14 : 110;
    const w = api.W - 2 * x0;
    const cell = w / 9;
    const say = (id, y, str) => api.text(id, x0, y, str, { muted: true, size: 13 });
    say('t1', 16, 'the last three symbols');
    letters.forEach((s, i) => api.box(`c${i}`, x0 + (i * 3 + 0.9) * cell, 24, cell * 1.2, 32, s, { mono: true, on: upto === 0, k: null }));
    if (upto >= 1) {
      say('t2', 82, '3 rows of the embedding table, joined');
      x.slice(0, 9).forEach((v, i) => api.box(`x${i}`, x0 + i * cell + (i % 3) * 0.5, 90, cell - 2, 30, v.toFixed(1), { mono: true, size: 11, rx: 4, on: upto === 1, k: null }));
    }
    if (upto >= 2) {
      say('t3', 146, '16 hidden neurons (brighter = further from 0)');
      hidden.slice(0, 16).forEach((v, i) => api.h('rect', { 'data-id': `h${i}`, class: 'nw-cell', x: x0 + (i * w) / 16, y: 154, width: w / 16 - 2, height: 24, rx: 3, 'fill-opacity': (0.12 + 0.88 * Math.abs(v)).toFixed(2) }));
    }
    if (upto >= 3) {
      say('t4', 204, 'the 5 likeliest of 20 symbols');
      const list = best(probs, 5);
      if (answer != null && !list.some(([s]) => s === SYMBOLS[answer])) list[4] = [SYMBOLS[answer], probs[answer]];
      list.forEach(([s, q], i) => {
        const on = answer != null && s === SYMBOLS[answer];
        const y = 226 + i * 22;
        api.text(`l${i}`, x0, y, shown(s), { mono: true, on, k: null });
        api.h('rect', { 'data-id': `b${i}`, class: 'nw-cell', x: x0 + 20, y: y - 11, width: Math.max(1, q * (w - 90)), height: 13, rx: 2 });
        api.text(`p${i}`, x0 + w, y, percent(q), { mono: true, anchor: 'end', on, k: null });
      });
    }
  };
  const top = Object.fromEntries(best(p, 6).map(([s, q]) => [s, percent(q)]));
  const steps = [
    { caption: `The name so far ends in “${letters.join('')}”.`, why: '• stands for the start.', render: draw(0), data: { ids: context } },
    { caption: 'Look up one row for each symbol and lay the rows side by side.', why: '3 rows of 3 numbers make one list of 9.', render: draw(1), data: { joined: x.slice(0, 9).map((v) => Number(v.toFixed(2))) } },
    { caption: 'Every hidden neuron reads all 9, so it sees the three letters together.', render: draw(2), data: { hidden: hidden.slice(0, 16).map((v) => Number(v.toFixed(2))) },
      ask: { q: 'How many weights does one hidden neuron need for this, without its bias?', kind: 'number', accept: 9, reveal: 'One for each of the 9 numbers. With the bias it has 10.' } },
    { caption: 'Every symbol gets a score from the 16, and softmax makes probabilities.', why: example ? '' : 'The training names never hold these three symbols. It still answers.', render: draw(3), data: { top } },
  ];
  if (example) {
    const [, answer] = example;
    const copy = { E: net.E.map((r) => r.slice()), H: net.H.map((r) => r.slice()), O: net.O.map((r) => r.slice()) };
    const loss = step(copy, context, answer, 0.1);
    const after = forward(copy, context).p;
    steps.push(
      { caption: `In a training name, “${shown(SYMBOLS[answer])}” came next. It had ${percent(p[answer])}.`, why: `Loss of this example: ${loss.toFixed(3)}.`, render: draw(3, p, answer), data: { loss: Number(loss.toFixed(3)) } },
      { caption: `One training step later: ${percent(after[answer])}.`, why: 'Weights and embedding rows all moved a little. (Shown on a copy: your network above stays as it is.)', render: draw(3, after, answer), data: { loss: Number((-Math.log(after[answer])).toFixed(3)) } });
  }
  return { height: 330, steps };
}

if (!customElements.get('net-writer')) customElements.define('net-writer', NetWriter);
window.LA.flows.register('three-letters-through-a-net', through);
