// "Project: a name generator with your tokenizer": the <name-desk> and the flow "one-name-piece-by-piece".
// dice and makeNames are copied from code/_lib/names_lab.py, the network from code/_lib/name_net.py, the tokenizer, the
// writer and the report from code/_lib/name_kit.py. If those files change, change this copy too.
// Every network is trained here, in the page.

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
const BACK = 3;

function merge(ids, [a, b], fresh) {
  const out = [];
  for (let i = 0; i < ids.length; i++) {
    if (i + 1 < ids.length && ids[i] === a && ids[i + 1] === b) { out.push(fresh); i += 1; } else out.push(ids[i]);
  }
  return out;
}
const bytes = (name) => [...name].map((c) => c.charCodeAt(0));
function learnMerges(names, howMany) {
  let lists = names.map(bytes);
  const merges = [];
  for (let step = 0; step < howMany; step++) {
    const counts = new Map(); // keeps the order in which the pairs were met, like a Python dict
    for (const ids of lists) for (let i = 1; i < ids.length; i++) { const key = ids[i - 1] * 1000 + ids[i]; counts.set(key, (counts.get(key) ?? 0) + 1); }
    let best = null;
    for (const [key, n] of counts) if (best === null || n > counts.get(best)) best = key;
    const pair = [Math.floor(best / 1000), best % 1000];
    merges.push([pair, 256 + step]);
    lists = lists.map((ids) => merge(ids, pair, 256 + step));
  }
  return merges;
}
function makeTok(names, howMany) {
  const merges = learnMerges(names, howMany);
  const text = new Map([...new Set(names.flatMap(bytes))].sort((a, b) => a - b).map((b) => [b, String.fromCharCode(b)]));
  for (const [[a, b], fresh] of merges) text.set(fresh, text.get(a) + text.get(b));
  return { merges, pieces: ['.', ...text.values()], row: new Map([...text.keys()].map((old, i) => [old, i + 1])) };
}
function toIds(name, tok) {
  let ids = bytes(name);
  for (const [pair, fresh] of tok.merges) ids = merge(ids, pair, fresh);
  return ids.map((i) => tok.row.get(i));
}
function tokenExamples(names, tok) {
  return names.flatMap((name) => {
    const ids = [0, 0, 0, ...toIds(name, tok), 0];
    return ids.slice(BACK).map((answer, i) => [ids.slice(i, i + BACK), answer]);
  });
}
const dot = (a, b) => { let total = 0; for (let i = 0; i < a.length; i++) total += a[i] * b[i]; return total; };
function softmax(scores) {
  const top = Math.max(...scores);
  const e = scores.map((s) => Math.exp(s - top));
  const total = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / total);
}
function tokenNet(size, seed = 1) {
  const roll = dice(seed);
  const small = (s) => (roll() * 2 - 1) * s;
  const list = (n, f) => Array.from({ length: n }, f);
  const E = list(size, () => list(3, () => small(1)));
  const H = list(16, () => [...list(9, () => small(1 / 3)), 0]);
  const O = list(size, () => [...list(16, () => small(0.1)), 0]);
  return { E, H, O };
}
function forward(net, context) {
  const x = [...context.flatMap((s) => net.E[s]), 1];
  const h = [...net.H.map((row) => Math.tanh(dot(row, x))), 1];
  return { x, h, p: softmax(net.O.map((row) => dot(row, h))) };
}
const back = (blames, table) => table[0].map((_, c) => { let total = 0; for (let r = 0; r < blames.length; r++) total += blames[r] * table[r][c]; return total; });
function step(net, context, answer, rate) {
  const { x, h, p } = forward(net, context);
  const blame = p.slice();
  blame[answer] -= 1;
  const toH = back(blame, net.O).slice(0, -1).map((g, i) => g * (1 - h[i] * h[i]));
  const toX = back(toH, net.H);
  blame.forEach((g, i) => { const row = net.O[i]; for (let j = 0; j < h.length; j++) row[j] -= rate * g * h[j]; });
  toH.forEach((g, i) => { const row = net.H[i]; for (let j = 0; j < x.length; j++) row[j] -= rate * g * x[j]; });
  context.forEach((s, place) => { for (let j = 0; j < 3; j++) net.E[s][j] -= rate * toX[place * 3 + j]; });
}
function train(net, data) {
  const roll = dice(5);
  const steps = data.length;
  for (let t = 0; t < steps; t++) {
    const [context, answer] = data[Math.floor(roll() * steps)];
    step(net, context, answer, 0.1 - (0.09 * t) / steps);
  }
  return net;
}
function surprise(net, tok, names) {
  const data = tokenExamples(names, tok);
  return [data.reduce((total, [context, answer]) => total - Math.log(forward(net, context).p[answer]), 0), data.length];
}
const letters = (names) => names.reduce((n, name) => n + name.length + 1, 0);
const warmer = (probs, temperature) => (temperature === 1 ? probs : softmax(probs.map((p) => Math.log(p) / temperature)));
function pickId(probs, r) {
  let edge = 0;
  for (let i = 0; i < probs.length; i++) { edge += probs[i]; if (r < edge) return i; }
  return probs.indexOf(Math.max(...probs));
}
/** One name, with everything that happened on the way. */
function writeSteps(net, tok, roll, temperature = 1, limit = 20) {
  let before = [0, 0, 0];
  const stops = [];
  while (stops.length < limit) {
    const probs = warmer(forward(net, before).p, temperature);
    const r = roll();
    const token = pickId(probs, r);
    stops.push({ before, probs, r, token });
    if (token === 0) break;
    before = [...before.slice(1), token];
  }
  return stops;
}
const nameOf = (stops, tok) => stops.filter((s) => s.token !== 0).map((s) => tok.pieces[s.token]).join('');
const mixed = (name) => /[ei]/.test(name) && /[aou]/.test(name);
function report(made, known) {
  const list = new Set(known);
  const n = made.length;
  return {
    'follow the rule': made.filter((name) => name && !mixed(name)).length / n,
    copied: made.filter((name) => list.has(name)).length / n,
    different: new Set(made).size / n,
    usable: new Set(made.filter((name) => name && !mixed(name) && !list.has(name))).size / n,
  };
}

/* ---------- logic: end ---------- */

const built = new Map(); // merges -> {tok, net, perToken, perLetter}, made once
function kit(merges) {
  if (!built.has(merges)) {
    const tok = makeTok(TRAIN, merges);
    const net = train(tokenNet(tok.pieces.length), tokenExamples(TRAIN, tok));
    const [total, tokens] = surprise(net, tok, HELD);
    built.set(merges, { tok, net, perToken: Math.exp(total / tokens), perLetter: Math.exp(total / letters(HELD)) });
  }
  return built.get(merges);
}
const KNOWN = new Set(TRAIN);
const percent = (p) => (p < 0.001 ? '<0.1%' : `${(p * 100).toFixed(p < 0.1 ? 1 : 0)}%`);
const shown = (s) => (s === '.' ? '•' : s);
const START = { merges: 5, temperature: 1, seed: 1, typed: 'nithen' };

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
.part > name-desk { max-width: var(--wide); clear: right; }
name-desk { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
name-desk section { padding: var(--box); }
name-desk section + section { border-top: 1px solid var(--line); }
name-desk p { margin: 0; }
name-desk .nd-buttons { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; }
name-desk .btn[aria-pressed=true] { border-color: var(--text); background: var(--line); }
name-desk .nd-label { display: block; margin-bottom: .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
name-desk .nd-quiet { color: var(--muted); font-size: .9375rem; line-height: 1.5; margin-top: .6rem; }
name-desk .nd-row { display: grid; grid-template-columns: 11rem minmax(0, 1fr) 3.5rem; gap: .6rem; align-items: center; font-size: .9375rem; line-height: 1.8; }
name-desk .nd-row i { display: block; height: .7rem; min-width: 1px; border-radius: 2px; background: var(--control); }
name-desk .nd-row.now i { background: var(--accent); }
name-desk .nd-row span:last-child { text-align: right; font-family: var(--mono); }
name-desk .nd-gap { margin-top: 1rem; }
name-desk .nd-pieces { display: flex; flex-wrap: wrap; gap: .35rem; margin-top: .6rem; }
name-desk .nd-pieces span { padding: .15rem .55rem; border: 1px solid var(--control); border-radius: 4px; font: 400 1rem/1.5 var(--mono); }
name-desk .nd-out { margin: .9rem 0 0; padding: 0; list-style: none; display: flex; flex-wrap: wrap; gap: .4rem 1.4rem; font: 400 1rem/1.6 var(--mono); }
name-desk .nd-out li { margin: 0; overflow-wrap: anywhere; }
name-desk .nd-out .bad { color: var(--bad); }
name-desk input[type=text] { max-width: 16rem; }
name-desk input[type=range] { width: min(100%, 20rem); display: block; }
@container (max-width: 600px) { name-desk .nd-row { grid-template-columns: 8rem minmax(0, 1fr) 3.4rem; } }
.nd-cell { fill: var(--control); }`;

class NameDesk extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('name-desk-css')) document.head.append(h('style', { id: 'name-desk-css' }, CSS));
    const uid = `nd-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = { ...START };
    this.choices = [0, 5, 10, 20, 40].map((merges) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => this.choose(merges) }, merges ? `${merges} merges` : 'Letters only');
      b.sync = () => b.setAttribute('aria-pressed', String(this.state.merges === merges));
      return b;
    });
    this.scores = h('div', { class: 'nd-gap' });
    this.note = h('p', { class: 'nd-quiet', role: 'status' });
    this.entry = h('input', { id: `${uid}-typed`, type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', maxlength: 20, oninput: () => { this.state.typed = this.entry.value; this.changed(); } });
    this.entry.value = this.state.typed;
    this.cut = h('div', { class: 'nd-pieces' });
    this.cutLine = h('p', { class: 'nd-quiet', role: 'status' });
    this.warmth = h('input', { id: `${uid}-warm`, type: 'range', min: 0.3, max: 1.5, step: 0.1, oninput: () => { this.state.temperature = Number(this.warmth.value); this.changed(); } });
    this.warmth.value = '1';
    this.warmthLabel = h('label', { class: 'nd-label', for: `${uid}-warm` });
    this.grades = h('div', { class: 'nd-gap' });
    this.made = h('ul', { class: 'nd-out' });
    this.append(
      h('section', { 'aria-label': 'Tokenizer' },
        h('p', { class: 'nd-label' }, 'How many merges should the tokenizer learn?'),
        h('div', { class: 'nd-buttons' }, ...this.choices), this.scores, this.note),
      h('section', { 'aria-label': 'Cut a name' },
        h('label', { class: 'nd-label', for: `${uid}-typed` }, 'A name to cut'), this.entry, this.cut, this.cutLine),
      h('section', { 'aria-label': 'Write names' }, this.warmthLabel, this.warmth, this.grades,
        h('div', { class: 'nd-buttons nd-gap' }, h('button', { type: 'button', class: 'btn primary', onclick: () => { this.state.seed += 1; this.changed(); } }, 'Write 500 others')),
        this.made));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  choose(merges) {
    this.note.textContent = 'Training…';
    // Lets the word appear before the page is busy.
    setTimeout(() => { kit(merges); this.state.merges = merges; this.changed(); }, 30);
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { state } = this;
    const { tok, net, perToken, perLetter } = kit(state.merges);
    this.choices.forEach((b) => b.sync());
    const row = (label, share, text, now) => h('div', { class: `nd-row${now ? ' now' : ''}` }, h('span', {}, label), h('i', { style: `width:${Math.min(100, share * 100)}%`, 'aria-hidden': 'true' }), h('span', {}, text));
    this.scores.replaceChildren(
      h('p', { class: 'nd-label' }, 'Perplexity on the 200 held-out names (lower is better)'),
      row('per token', perToken / 20, perToken.toFixed(2)), row('per letter', perLetter / 20, perLetter.toFixed(2), true));
    this.note.textContent = `Trained here on 800 names: ${tok.pieces.length} tokens. ${state.merges ? `First merges: ${tok.pieces.slice(20, 26).join(', ')}.` : 'Every token is one letter, or the end mark.'}`;

    const alphabet = new Set(tok.pieces.slice(1, 20));
    const typed = [...state.typed.toLowerCase()].filter((c) => alphabet.has(c)).join('');
    const dropped = [...new Set([...state.typed.toLowerCase()].filter((c) => !alphabet.has(c)))].join(' ');
    const ids = toIds(typed, tok);
    this.cut.replaceChildren(...ids.map((i) => h('span', {}, tok.pieces[i])));
    this.cutLine.textContent = typed
      ? `${ids.length} token${ids.length === 1 ? '' : 's'} for ${typed.length} letter${typed.length === 1 ? '' : 's'}.${dropped ? ` Left out, because no name in the list has it: ${dropped}` : ''}`
      : 'Type a name with letters from the list.';

    this.warmthLabel.textContent = `Temperature: ${state.temperature.toFixed(1)}`;
    const roll = dice(state.seed);
    const made = Array.from({ length: 500 }, () => nameOf(writeSteps(net, tok, roll, state.temperature), tok));
    const r = report(made, TRAIN);
    this.grades.replaceChildren(
      h('p', { class: 'nd-label' }, 'Of 500 written names'),
      ...[['follow the rule', 'follow the vowel rule'], ['copied', 'copied from the list'], ['different', 'different names'], ['usable', 'usable']].map(([k, label]) => row(label, r[k], `${(r[k] * 100).toFixed(0)}%`, k === 'usable')));
    const tag = (name) => (KNOWN.has(name) ? ' in the list' : mixed(name) ? ' mixed vowels' : null);
    this.made.replaceChildren(...made.slice(0, 10).map((name) => h('li', {}, name || '(empty)', tag(name) ? h('span', { class: 'bad' }, tag(name)) : null)));
  }
}

/* ---------- flow: one-name-piece-by-piece ---------- */

function pieceByPiece(input) {
  const state = { ...START, ...(input ? JSON.parse(input) : {}) };
  const { tok, net } = kit(state.merges);
  const stops = writeSteps(net, tok, dice(state.seed), state.temperature);
  const piece = (i) => shown(tok.pieces[i]);
  const soFar = (n) => stops.slice(0, n).filter((s) => s.token).map((s) => tok.pieces[s.token]).join('');

  /** One picture for all stops: what the network reads, its five likeliest tokens, and the name so far. */
  const draw = (n, chosen) => (layer, api) => {
    const { before, probs, token } = stops[n];
    const x0 = api.narrow ? 14 : 110;
    const w = api.W - 2 * x0;
    api.text('t1', x0, 16, 'it reads the last three tokens', { muted: true, size: 13 });
    before.forEach((t, i) => api.box(`c${i}`, x0 + i * 72, 24, 64, 32, piece(t), { mono: true, k: null }));
    api.text('t2', x0, 84, `the 5 likeliest of ${tok.pieces.length} tokens`, { muted: true, size: 13 });
    const list = probs.map((p, i) => [i, p]).sort((a, b) => b[1] - a[1]).slice(0, 5);
    if (chosen && !list.some(([i]) => i === token)) list[4] = [token, probs[token]];
    list.forEach(([i, p], place) => {
      const on = chosen && i === token;
      const y = 108 + place * 24;
      api.text(`l${place}`, x0, y, piece(i), { mono: true, on, k: null });
      api.h('rect', { 'data-id': `b${place}`, class: 'nd-cell', x: x0 + 40, y: y - 11, width: Math.max(1, p * (w - 110)), height: 13, rx: 2 });
      api.text(`p${place}`, x0 + w, y, percent(p), { mono: true, anchor: 'end', on, k: null });
    });
    api.text('t3', x0, 246, 'the name so far', { muted: true, size: 13 });
    api.text('name', x0, 272, soFar(chosen ? n + 1 : n) || '(nothing yet)', { mono: true, size: 18, on: chosen, k: null });
  };

  const steps = [{ caption: 'An empty name: three start marks.', why: '• is the start and the end.', render: draw(0, false), data: { ids: stops[0].before } }];
  stops.slice(0, 7).forEach((s, n) => steps.push({
    caption: s.token ? `The dice say ${s.r.toFixed(3)}: take “${piece(s.token)}”.` : `The dice say ${s.r.toFixed(3)}: the end mark. Done.`,
    why: `It had ${percent(s.probs[s.token])} at temperature ${state.temperature.toFixed(1)}.`,
    render: draw(n, true), data: { id: s.token, piece: piece(s.token) },
  }));
  const name = nameOf(stops, tok);
  if (name && name.length <= 20) {
    const [total, count] = surprise(net, tok, [name]);
    const long = name.length + 1;
    steps.push({
      caption: `“${name}”: ${Math.exp(total / count).toFixed(2)} per token, ${Math.exp(total / long).toFixed(2)} per letter.`,
      why: `Same total surprise, ${total.toFixed(2)}, shared by ${count} tokens or by ${long} letters.`,
      render: (layer, api) => {
        const x0 = api.narrow ? 14 : 110;
        const w = api.W - 2 * x0;
        const ids = toIds(name, tok);
        const rowOf = (key, y, label, cells) => {
          api.text(`${key}t`, x0, y - 8, label, { muted: true, size: 13 });
          const wide = Math.min(40, w / Math.max(long, 1));
          let x = x0;
          cells.forEach((text, i) => { const size = text.length * wide; api.box(`${key}${i}`, x, y, size - 2, 30, text, { mono: true, size: wide < 24 ? 11 : 14, rx: 4, k: null }); x += size; });
        };
        rowOf('u', 40, `${count} tokens`, [...ids.map(piece), '•']);
        rowOf('v', 120, `${long} letters`, [...name, '•']);
        api.text('sum', x0, 200, `total surprise ${total.toFixed(2)}`, { size: 15 });
        api.text('s1', x0, 230, `exp(${total.toFixed(2)} / ${count}) = ${Math.exp(total / count).toFixed(2)}`, { mono: true, size: 14 });
        api.text('s2', x0, 256, `exp(${total.toFixed(2)} / ${long}) = ${Math.exp(total / long).toFixed(2)}`, { mono: true, size: 14, on: true });
      },
      data: { total: Number(total.toFixed(3)), tokens: count, letters: long },
      ask: { q: `“${name}” is finished. To compare it with a model of another tokenizer, by how many letters do you divide the total surprise? (Count the end mark.)`, kind: 'number', accept: long, reveal: `${name.length} letters and the end mark: ${long}. That count is the same for every tokenizer.` },
    });
  }
  return { height: 290, steps };
}

if (!customElements.get('name-desk')) customElements.define('name-desk', NameDesk);
window.LA.flows.register('one-name-piece-by-piece', pieceByPiece);
