// "Encoders: BERT and masked language models": the <blank-desk> and the flow "fill-one-blank".
// look and fill are copied from code/_lib/blank_model.py. If that file changes, change this copy too.
// The weights are not copied: they are read from code/_lib/blank_weights.py.

/* ---------- logic: start ---------- */

const SYMBOLS = [...'.abdefghiklmnorstuvz'];
const MASK = 20;
const FAR = 6;
const HEAD = 4;
const shownToken = (t) => (t === MASK ? '_' : t === 0 ? '•' : SYMBOLS[t]);

/** The text of blank_weights.py -> {both, left}. */
function readWeights(source) {
  const unpack = (text) => {
    const rows = text.trim().split('\n').map((line) => line.trim().split(/\s+/).map((v) => Number(v) / 100));
    const take = (n) => rows.splice(0, n);
    const E = take(21);
    const O = take(20);
    const heads = [0, 1].map(() => ({ Q: take(HEAD), K: take(HEAD), V: take(HEAD) }));
    for (const h of heads) [h.D] = take(1);
    return { E, O, heads };
  };
  const part = (name) => {
    const text = source.match(new RegExp(`^${name} = unpack\\("""([\\s\\S]*?)"""\\)`, 'm'))?.[1];
    if (!text) throw new Error(`no ${name} in the weights file`);
    return unpack(text);
  };
  return { both: part('BOTH'), left: part('LEFT') };
}
const dot = (a, b) => { let total = 0; for (let i = 0; i < a.length; i++) total += a[i] * b[i]; return total; };
function softmax(scores) {
  const top = Math.max(...scores);
  const e = scores.map((s) => Math.exp(s - top));
  const total = e.reduce((a, b) => a + b, 0);
  return e.map((v) => v / total);
}
const toTokens = (text) => [0, ...[...text].map((s) => (s === '_' ? MASK : SYMBOLS.indexOf(s))), 0];
const allowed = (side, ids, i) => ids.map((_, j) => j).filter((j) => side === 'both' || j <= i);
const distance = (i, j) => Math.max(-FAR, Math.min(FAR, j - i)) + FAR;
function look(model, ids, i, side) {
  const places = allowed(side, ids, i);
  const xs = places.map((j) => model.E[ids[j]]);
  const me = model.E[ids[i]];
  const heads = model.heads.map((h) => {
    const q = h.Q.map((row) => dot(row, me));
    const vs = xs.map((x) => h.V.map((row) => dot(row, x)));
    const shares = softmax(xs.map((x, n) => dot(q, h.K.map((row) => dot(row, x))) / Math.sqrt(HEAD) + h.D[distance(i, places[n])]));
    return { shares, out: h.V.map((_, c) => dot(shares, vs.map((v) => v[c]))) };
  });
  const read = [...heads[0].out, ...heads[1].out];
  return { places, heads, out: [...read.map((v, n) => v + me[n]), 1] };
}
const fill = (model, ids, i, side) => softmax(model.O.map((row) => dot(row, look(model, ids, i, side).out)));

/* ---------- logic: end ---------- */

let models = null;
const loading = fetch(new URL('../code/_lib/blank_weights.py', import.meta.url))
  .then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })
  .then((text) => { models = readWeights(text); });
loading.catch(() => {}); // the desk shows the error

const percent = (p) => (p < 0.001 ? '<0.1%' : `${(p * 100).toFixed(p < 0.1 ? 1 : 0)}%`);
const START = { typed: 'n_len', side: 'both', which: 0 };
/** What was typed, with known letters and blanks only, at most 11 of them. */
const clean = (text) => [...text.toLowerCase()].filter((c) => c === '_' || (c !== '.' && SYMBOLS.includes(c))).slice(0, 11).join('');
const best = (probs, n) => probs.map((p, i) => [i, p]).sort((a, b) => b[1] - a[1]).slice(0, n);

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
.part > blank-desk { max-width: var(--wide); clear: right; }
blank-desk { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
blank-desk section { padding: var(--box); }
blank-desk section + section { border-top: 1px solid var(--line); }
blank-desk p { margin: 0; }
blank-desk .bd-buttons { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; margin-top: .6rem; }
blank-desk .btn[aria-pressed=true] { border-color: var(--text); background: var(--line); }
blank-desk .bd-label { display: block; margin-bottom: .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
blank-desk .bd-quiet { color: var(--muted); font-size: .9375rem; line-height: 1.5; margin-top: .6rem; }
blank-desk input[type=text] { max-width: 16rem; font-family: var(--mono); }
blank-desk .bd-strip { display: grid; gap: 2px; max-width: 40rem; margin-top: .5rem; text-align: center; font: 400 .9375rem/1.4 var(--mono); }
blank-desk .bd-strip span { min-width: 0; padding: .2rem 0; }
blank-desk .bd-strip .now { color: var(--accent); font-weight: 600; }
blank-desk .bd-strip .share { position: relative; height: 2.6rem; padding: 0; border-bottom: 1px solid var(--control); }
blank-desk .bd-strip .share i { position: absolute; inset: auto 15% 0; background: var(--control); border-radius: 2px 2px 0 0; }
blank-desk .bd-strip .hid { border-bottom-style: dotted; }
blank-desk .bd-bar { display: grid; grid-template-columns: 1.25rem minmax(0, 1fr) 3.5rem; gap: .6rem; align-items: center; max-width: 30rem; font: 400 .9375rem/1.7 var(--mono); }
blank-desk .bd-bar i { display: block; height: .7rem; min-width: 1px; border-radius: 2px; background: var(--control); }
blank-desk .bd-bar span:last-child { text-align: right; }
.bd-cell { fill: var(--control); }`;

class BlankDesk extends HTMLElement {
  async connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('blank-desk-css')) document.head.append(h('style', { id: 'blank-desk-css' }, CSS));
    const uid = `bd-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = { ...START };
    this.entry = h('input', { id: `${uid}-typed`, type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', maxlength: 11, oninput: () => this.change({ typed: this.entry.value, which: 0 }) });
    this.entry.value = this.state.typed;
    const samples = ['n_len', 'n_lan', '_ilen', 'ni_en', 'n_l_n'].map((s) => h('button', { type: 'button', class: 'btn', onclick: () => { this.entry.value = s; this.change({ typed: s, which: 0 }); } }, s));
    this.sides = [['both', 'Look to both sides'], ['left', 'Look left only']].map(([side, label]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => this.change({ side }) }, label);
      b.sync = () => b.setAttribute('aria-pressed', String(this.state.side === side));
      return b;
    });
    this.which = h('div', { class: 'bd-buttons' });
    this.strip = h('div');
    this.says = h('div');
    this.note = h('p', { class: 'bd-quiet', role: 'status' }, 'Loading the two small models…');
    this.append(
      h('section', { 'aria-label': 'The name' },
        h('label', { class: 'bd-label', for: `${uid}-typed` }, 'A name with a blank. Write _ for the missing letter.'), this.entry,
        h('div', { class: 'bd-buttons' }, ...samples)),
      h('section', { 'aria-label': 'What the blank may see' }, h('div', { class: 'bd-buttons', style: 'margin-top:0' }, ...this.sides), this.which, this.strip),
      h('section', { 'aria-label': 'What it says' }, this.says, this.note));
    this.sides.forEach((b) => b.sync());
    try { await loading; } catch (e) { this.note.textContent = `The weights could not be loaded (${e.message}). Reload the page to try again.`; return; }
    this.change({});
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  change(patch) {
    Object.assign(this.state, patch);
    if (models) this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { state } = this;
    this.sides.forEach((b) => b.sync());
    const text = clean(state.typed);
    const ids = toTokens(text);
    const blanks = ids.flatMap((t, i) => (t === MASK ? [i] : []));
    if (!blanks.length) {
      this.which.replaceChildren(); this.strip.replaceChildren(); this.says.replaceChildren();
      this.note.textContent = 'There is no blank. Write _ where a letter is missing.';
      return;
    }
    const i = blanks[Math.min(state.which, blanks.length - 1)];
    this.which.replaceChildren(...(blanks.length > 1 ? blanks.map((at, n) => h('button', { type: 'button', class: 'btn', 'aria-pressed': String(at === i), onclick: () => this.change({ which: n }) }, `Blank ${n + 1}`)) : []));
    const { places, heads } = look(models[state.side], ids, i, state.side);
    const row = () => h('div', { class: 'bd-strip', style: `grid-template-columns:repeat(${ids.length}, minmax(0, 1fr))` });
    this.strip.replaceChildren(...heads.flatMap(({ shares }, n) => {
      const bars = row();
      bars.setAttribute('role', 'img');
      bars.setAttribute('aria-label', `Head ${n + 1}: ${places.map((j, k) => `${shownToken(ids[j])} ${percent(shares[k])}`).join(', ')}`);
      ids.forEach((_, j) => { const k = places.indexOf(j); bars.append(h('span', { class: `share${k < 0 ? ' hid' : ''}` }, k < 0 ? null : h('i', { style: `height:${shares[k] * 100}%` }))); });
      return [h('p', { class: 'bd-label', style: 'margin-top:.9rem' }, `Head ${n + 1}: where the blank looks`), bars];
    }), (() => { const names = row(); ids.forEach((t, j) => names.append(h('span', { class: j === i ? 'now' : '' }, shownToken(t)))); return names; })());
    const probs = fill(models[state.side], ids, i, state.side);
    this.says.replaceChildren(h('p', { class: 'bd-label' }, 'The likeliest letters for this blank'),
      ...best(probs, 6).map(([t, p]) => h('div', { class: 'bd-bar' }, h('span', { 'aria-label': t ? SYMBOLS[t] : 'end of the name' }, shownToken(t)), h('i', { style: `width:${p * 100}%`, 'aria-hidden': 'true' }), h('span', {}, percent(p)))));
    const sum = (set) => [...set].reduce((total, s) => total + probs[SYMBOLS.indexOf(s)], 0);
    this.note.textContent = `e or i: ${percent(sum('ei'))}. a, o or u: ${percent(sum('aou'))}. It saw ${places.length} of ${ids.length} places. (• is the start and the end.)`;
  }
}

/* ---------- flow: fill-one-blank ---------- */

function fillOneBlank(input) {
  if (!models) throw Object.assign(new Error('The two small models are loading.'), { notReady: true });
  const state = { ...START, ...(input ? JSON.parse(input) : {}) };
  const ids = toTokens(clean(state.typed));
  const blanks = ids.flatMap((t, i) => (t === MASK ? [i] : []));
  if (!blanks.length) throw Object.assign(new Error('Write a name with a _ in it above.'), { notReady: true });
  const i = blanks[Math.min(state.which, blanks.length - 1)];
  const { places, heads } = look(models[state.side], ids, i, state.side);
  const probs = fill(models[state.side], ids, i, state.side);

  const draw = (upto) => (layer, api) => {
    const x0 = api.narrow ? 10 : 110;
    const w = api.W - 2 * x0;
    const cell = Math.min(52, w / ids.length);
    const mid = (j) => x0 + (j + 0.5) * cell;
    api.text('t0', x0, 16, upto ? 'the blank looks at' : 'the name, with a mask token', { muted: true, size: 13 });
    ids.forEach((t, j) => api.box(`c${j}`, x0 + j * cell + 1, 24, cell - 2, 32, shownToken(t), { mono: true, on: j === i, dim: upto > 0 && !places.includes(j), k: null }));
    heads.forEach(({ shares }, n) => {
      if (upto < 2 + n) return;
      const base = 118 + n * 58;
      api.text(`h${n}`, x0, base - 42, `head ${n + 1}`, { muted: true, size: 13 });
      places.forEach((j, k) => {
        const tall = Math.max(1, shares[k] * 34);
        api.h('rect', { 'data-id': `s${n}-${j}`, class: 'bd-cell', x: mid(j) - cell * 0.3, y: base - tall, width: cell * 0.6, height: tall, rx: 2 });
        if (shares[k] >= 0.1) api.text(`p${n}-${j}`, mid(j), base + 13, `${Math.round(shares[k] * 100)}`, { anchor: 'middle', size: 11, muted: true, k: null });
      });
    });
    if (upto >= 4) {
      api.text('t4', x0, 216, 'the likeliest letters', { muted: true, size: 13 });
      best(probs, 4).forEach(([t, p], n) => {
        const y = 238 + n * 22;
        api.text(`l${n}`, x0, y, shownToken(t), { mono: true, on: n === 0, k: null });
        api.h('rect', { 'data-id': `b${n}`, class: 'bd-cell', x: x0 + 20, y: y - 11, width: Math.max(1, p * (w - 90)), height: 13, rx: 2 });
        api.text(`q${n}`, x0 + w, y, percent(p), { mono: true, anchor: 'end', on: n === 0, k: null });
      });
    }
  };
  const list = (shares) => Object.fromEntries(places.map((j, k) => [`${j}: ${shownToken(ids[j])}`, percent(shares[k])]));
  const strongest = (shares) => { const k = shares.indexOf(Math.max(...shares)); return `“${shownToken(ids[places[k]])}” at place ${places[k]} gets ${percent(shares[k])}`; };
  return {
    height: 325,
    steps: [
      { caption: 'The missing letter is replaced by a mask token.', why: 'The model sees that something was here, and where. • is the start and the end.', render: draw(0), data: { ids } },
      { caption: state.side === 'both' ? 'It may look at every place, before and after.' : 'It may look at itself and to the left.', why: state.side === 'both' ? 'That is the only change against a GPT.' : 'This is the causal mask of a GPT.', render: draw(1), data: { places },
        ask: { q: `There are ${ids.length} places, counted from 0. The blank is at place ${i}. At how many places may it look, itself included?`, kind: 'number', accept: places.length, reveal: state.side === 'both' ? `All ${ids.length}.` : `Places 0 to ${i}: that is ${places.length}.` } },
      { caption: `Head 1: ${strongest(heads[0].shares)}.`, why: 'Shares are in percent; those under 10 have no number.', render: draw(2), data: list(heads[0].shares) },
      { caption: `Head 2: ${strongest(heads[1].shares)}.`, why: 'The two heads look for different things.', render: draw(3), data: list(heads[1].shares) },
      { caption: `What both heads read becomes a score for each letter. First: “${shownToken(best(probs, 1)[0][0])}”.`, why: 'One pass, one answer. Nothing is generated.', render: draw(4), data: Object.fromEntries(best(probs, 6).map(([t, p]) => [shownToken(t), percent(p)])) },
    ],
  };
}

if (!customElements.get('blank-desk')) customElements.define('blank-desk', BlankDesk);
window.LA.flows.register('fill-one-blank', fillOneBlank);
