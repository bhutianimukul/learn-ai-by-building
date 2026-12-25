// "Run a tiny model" lesson: the <gen-loop> box and the flow "generate-loop".
// <gen-loop> calls the local model once per new token and keeps every call; the flow draws those calls.
// Needs a model that a <model-play> on the page has already loaded. It downloads nothing itself.
import { localModel } from '../js/local-model.js';
import { normalise } from '../js/components/predict-q.js';

const DEFAULT_TEXT = 'Once upon a time';
const DEFAULT_STEPS = 6;
const MAX_STEPS = 8;
const DEFAULT_SEED = 7;
const MAX_PROMPT = 200; // the model reads 256 tokens per call
const END_PIECE = '<|endoftext|>';

const visible = (s) => s.replace(/ /g, '␣').replace(/\r?\n/g, '↵').replace(/\t/g, '⇥');
const pct = (p) => (p < 0.001 ? '<0.1%' : p >= 0.9995 ? '>99.9%' : `${(p * 100).toFixed(1)}%`);
const plural = (n, one) => `${n.toLocaleString('en')} ${one}${n === 1 ? '' : 's'}`;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/* ---------- the loop, with every call kept ---------- */

/** Where a token's slice starts when all slices lie end to end, largest first (ties: lower id first), and its rank. */
function sliceOf(probs, id) {
  const p = probs[id];
  let from = 0;
  let rank = 1;
  for (let j = 0; j < probs.length; j++) if (probs[j] > p || (probs[j] === p && j < id)) { from += probs[j]; rank++; }
  return { from, rank };
}

async function runLoop({ kind, text, steps, mode, seed, onCall }) {
  const random = localModel.rng(seed);
  const all = await localModel.tokenize(kind, text);
  let ids = all.ids.slice(-MAX_PROMPT);
  const calls = [];
  let stopped = 'length';
  for (let i = 0; i < steps; i++) {
    if (onCall(i + 1) === false) return null;
    const r = await localModel.next(kind, ids, { topN: 20 });
    let u;
    const { id, probs } = mode === 'sample'
      ? localModel.sample(r.logits, { temperature: 1, rng: () => (u = random()) })
      : { id: r.top[0].id, probs: r.probs };
    const pick = { id, piece: await localModel.piece(kind, id), prob: probs[id], ...sliceOf(probs, id) };
    calls.push({ n: ids.length, top: r.top, vocab: r.logits.length, ms: r.ms, pick, r: u });
    ids = [...ids, id];
    if (pick.piece === END_PIECE) { stopped = 'end'; break; }
    await new Promise((done) => setTimeout(done)); // lets the page paint
  }
  return {
    kind, mode, seed, steps, prompt: text, promptPieces: all.pieces.slice(-MAX_PROMPT), cut: all.ids.length > MAX_PROMPT,
    calls, stopped, text: text + calls.map((c) => c.pick.piece).join(''),
  };
}

/* ---------- <gen-loop> ---------- */

const CSS = `
.part > gen-loop { max-width: var(--wide); }
gen-loop { display: block; clear: right; margin: 0 0 1.75rem; padding: var(--box); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
gen-loop .gl-row { display: flex; flex-wrap: wrap; align-items: end; gap: 1rem; }
gen-loop .gl-field { flex: 0 1 auto; min-width: 0; }
gen-loop .gl-field.text { flex: 1 1 18rem; }
gen-loop label { display: block; margin-bottom: .4rem; color: var(--muted); font-size: .875rem; }
gen-loop .gl-field :is(input, select) { box-sizing: border-box; width: 100%; min-height: 2.75rem; }
gen-loop .gl-field.seed { width: 7rem; }
gen-loop :is(input, select):disabled { color: var(--muted); border-color: var(--line); cursor: not-allowed; }
gen-loop .btn { min-height: 2.75rem; }
gen-loop .btn[aria-disabled=true] { opacity: .6; cursor: progress; }
gen-loop .gl-status { margin: 1rem 0 0; color: var(--muted); font-size: .9375rem; line-height: 1.5; }
gen-loop .gl-status.bad { color: var(--bad); }
gen-loop .gl-link { padding: 0; border: 0; background: none; color: var(--text); font: inherit; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
@media (max-width: 640px) { gen-loop .btn { width: 100%; } gen-loop .gl-field.pick { flex: 1 1 12rem; } }`;
if (!document.getElementById('gen-loop-css')) {
  const style = document.createElement('style');
  style.id = 'gen-loop-css';
  style.textContent = CSS;
  document.head.append(style);
}

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
const readyKind = () => ['tiny', 'small'].find((k) => localModel.isReady(k));

class GenLoop extends HTMLElement {
  connectedCallback() {
    this.onReady ||= () => this.sync();
    document.addEventListener('model-play:ready', this.onReady);
    if (!this.text) this.build();
    this.sync();
    if (!this.value) for (const p of this.players()) p.hidden = true; // nothing to play before the first run
  }

  disconnectedCallback() { document.removeEventListener('model-play:ready', this.onReady); }

  build() {
    const uid = `gl-${Math.random().toString(36).slice(2, 8)}`;
    const quiet = (e) => e.stopPropagation(); // the flow player listens here; only a finished run is news
    this.addEventListener('change', (e) => { if (e.target !== this) quiet(e); });
    this.steps = clamp(Math.trunc(Number(this.getAttribute('steps') ?? DEFAULT_STEPS)) || DEFAULT_STEPS, 1, MAX_STEPS);
    this.text = h('input', { type: 'text', id: `${uid}-text`, maxlength: 200, value: this.getAttribute('prompt') ?? DEFAULT_TEXT, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', oninput: quiet, onchange: quiet });
    this.pick = h('select', { id: `${uid}-pick`, oninput: quiet, onchange: (e) => { quiet(e); this.seedField.hidden = this.pick.value !== 'sample'; } },
      h('option', { value: 'greedy' }, 'Greedy (always the top token)'), h('option', { value: 'sample' }, 'Sample (a random number decides)'));
    this.seed = h('input', { type: 'number', id: `${uid}-seed`, min: 0, max: 4294967295, step: 1, value: DEFAULT_SEED, oninput: quiet, onchange: quiet });
    this.button = h('button', { type: 'submit', class: 'btn primary' }, 'Run the loop');
    this.status = h('p', { class: 'gl-status', 'aria-live': 'polite' });
    this.seedField = h('div', { class: 'gl-field seed', hidden: '' }, h('label', { for: this.seed.id }, 'Seed'), this.seed);
    this.append(h('form', { novalidate: '', onsubmit: (e) => { e.preventDefault(); this.run(); } },
      h('div', { class: 'gl-row' },
        h('div', { class: 'gl-field text' }, h('label', { for: this.text.id }, 'Text'), this.text),
        h('div', { class: 'gl-field pick' }, h('label', { for: this.pick.id }, 'Pick'), this.pick),
        this.seedField, this.button)), this.status);
  }

  players() { return this.id ? document.querySelectorAll(`flow-player[input-from="#${window.CSS.escape(this.id)}"]`) : []; }

  say(text, bad) {
    this.status.classList.toggle('bad', !!bad);
    this.status.replaceChildren(...[].concat(text));
  }

  /** Match the controls to whether a model is loaded. */
  sync() {
    const ready = !!readyKind();
    for (const c of [this.text, this.pick, this.seed, this.button]) c.disabled = !ready;
    if (this.running || this.value) return;
    if (ready) { this.say(`Ready. The loop will make ${plural(this.steps, 'call')} to the model.`); return; }
    const box = document.querySelector('#mp-play');
    const words = 'Load the model above first.';
    this.say(box ? h('button', { type: 'button', class: 'gl-link', onclick: () => this.showLoad(box) }, words) : words);
  }

  showLoad(box) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' });
    box.querySelector('.btn.primary')?.focus({ preventScroll: true });
  }

  async run() {
    const kind = readyKind();
    if (this.running || !kind) return;
    this.running = true;
    this.button.setAttribute('aria-disabled', 'true');
    const seed = Math.abs(Math.trunc(Number(this.seed.value))) || 0;
    this.seed.value = seed;
    try {
      const result = await runLoop({
        kind, seed, text: this.text.value, steps: this.steps, mode: this.pick.value,
        onCall: (k) => { this.say(`Calling the model: step ${k} of ${this.steps}`); return this.isConnected; },
      });
      if (!result || !this.isConnected) return;
      this.value = result;
      this.dispatchEvent(new CustomEvent('flow:input', { detail: result }));
      for (const p of this.players()) {
        p.hidden = false;
        setTimeout(() => { if (p.isConnected && p.flow) p.restart(); }, 260); // just after the player has read the new run
      }
      this.say(`${plural(result.calls.length, 'call')} made. Play the steps below.`);
    } catch (e) {
      this.say(e.message, true);
    } finally {
      this.running = false;
      this.button.removeAttribute('aria-disabled');
    }
  }
}
if (!customElements.get('gen-loop')) customElements.define('gen-loop', GenLoop);

/* ---------- flow: generate-loop ---------- */

const ruler = document.createElement('canvas').getContext('2d');
const CHIP = 15; // font size of a token
const widthOf = (s, size = CHIP) => { ruler.font = `${size}px ui-monospace, Menlo, Consolas, monospace`; return ruler.measureText(s).width; };
function fitText(s, w, size) {
  if (widthOf(s, size) <= w) return s;
  const c = Array.from(s);
  while (c.length > 1 && widthOf(`${c.join('')}…`, size) > w) c.pop();
  return `${c.join('')}…`;
}

const SHOWN = 14; // tokens in the strip; older ones become "+k earlier"
const CHIP_H = 32;
const CHIP_ROW = 40;
const BAR_ROW = 28;
const BARS = 5;
const FURTHER = 'one further down the list';

/** Answers are compared without case, quotes and brackets, so choices that would look alike get their token id. */
function choiceNames(tokens) {
  const names = tokens.map((t) => visible(t.piece));
  const keys = names.map(normalise);
  return names.map((n, i) => (!keys[i] || keys.some((k, j) => j !== i && k === keys[i]) ? `${n} (token id ${tokens[i].id})` : n));
}

function generateFlow(input) {
  if (!input?.calls) throw new Error('Load the model above, then press “Run the loop”.');
  const { calls, mode, promptPieces, stopped, text } = input;
  const sampling = mode === 'sample';
  const T = promptPieces.length;
  const pieces = [...promptPieces, ...calls.map((c) => c.pick.piece)].map(visible);
  const rShown = (r) => (r >= 0.9995 ? '0.9999' : r.toFixed(3));
  const deep = calls.some((c) => c.pick.rank > BARS);

  /* Layout. Every token of the whole run gets its place once, so nothing shifts while it plays. */
  const layouts = {};
  const layout = (narrow) => (layouts[narrow] ??= (() => {
    const first = Math.max(0, pieces.length - SHOWN);
    const max = narrow ? 318 : 640;
    const spots = new Map();
    let x = 2;
    let row = 0;
    const place = (key, label) => {
      const shown = fitText(label, 170);
      const w = Math.max(30, Math.ceil(widthOf(shown)) + 16);
      if (x > 2 && x + w > max) { x = 2; row += 1; }
      spots.set(key, { x, y: 2 + row * CHIP_ROW, w, label: shown });
      x += w + 5;
    };
    if (first) place('earlier', `+${first} earlier`);
    for (let i = first; i < pieces.length; i++) place(i, pieces[i]);
    const base = (row + 1) * CHIP_ROW;
    const top = base + (narrow ? 122 : 46);
    const slot = top + (BARS + (deep ? 1 : 0)) * BAR_ROW + 10;
    return {
      first, spots, base, top, slot, line: slot + 84,
      ...(narrow
        ? { model: { x: 2, y: base + 36, w: 150, h: 48 }, x: 2, track: 122, trackW: 136, pct: 318, lane: 344, lineW: 340 }
        : { model: { x: 2, y: top + 22, w: 150, h: 92 }, x: 226, track: 366, trackW: 196, pct: 632, lane: 688, lineW: 700 }),
    };
  })());

  /** `count` tokens are in the strip. `key` is what the strip opens in the inspector. */
  const drawStrip = (api, L, count, { key = 'tokens', fresh = -1, end } = {}) => {
    const g = api.g({ 'data-k': key });
    const early = L.spots.get('earlier');
    if (early) g.append(api.box('earlier', early.x, early.y, early.w, CHIP_H, early.label, { k: null, size: 14, dim: end }));
    for (let i = L.first; i < count; i++) {
      const s = L.spots.get(i);
      g.append(api.box(`t${i}`, s.x, s.y, s.w, CHIP_H, s.label, { k: null, mono: true, size: CHIP, on: i >= T, dim: end && i < T, arc: i === fresh ? -24 : null }));
    }
  };
  const drawModel = (api, L, on) => { const m = L.model; api.box('model', m.x, m.y, m.w, m.h, 'model', { on, size: 17 }); };

  const drawBars = (api, L, call, { picked, dim } = {}) => {
    const rows = call.top.slice(0, BARS).map((t, i) => ({ ...t, rank: i + 1 }));
    if (picked && call.pick.rank > BARS) rows.push(call.pick);
    rows.forEach((t, i) => {
      const y = L.top + i * BAR_ROW;
      const hit = picked && t.rank === call.pick.rank;
      const g = api.g({ 'data-id': `bar${i}`, class: dim && !hit ? 'dim fbox' : null });
      g.append(api.text(null, L.x, y + 19, fitText(visible(t.piece), L.track - L.x - 10, CHIP), { mono: true, size: CHIP, on: hit }));
      if (i < BARS) {
        g.append(api.h('rect', { x: L.track, y: y + 9, width: L.trackW, height: 10, rx: 3, style: 'fill:#29292c' }),
          api.h('rect', { x: L.track, y: y + 9, width: Math.max(1, t.prob * L.trackW).toFixed(1), height: 10, rx: 3, style: `fill:var(${hit ? '--accent' : '--muted'})` }));
      } else g.append(api.text(null, L.track, y + 19, `number ${t.rank.toLocaleString('en')}`, { muted: true }));
      g.append(api.text(null, L.pct, y + 19, pct(t.prob), { anchor: 'end', on: hit }));
    });
  };

  const slotSpot = (L, call) => { const label = fitText(visible(call.pick.piece), 150); return { x: L.x + 62, label, w: Math.max(30, Math.ceil(widthOf(label)) + 16) }; };
  const drawSlot = (api, L, call, id, dim) => {
    const s = slotSpot(L, call);
    api.text('picked', L.x, L.slot + 21, 'picked', { muted: true });
    api.box(id, s.x, L.slot, s.w, CHIP_H, s.label, { k: 'pick', mono: true, size: CHIP, on: !dim, dim, arc: -24 });
  };

  /** All slices end to end from 0 to 1, with a mark where r fell. */
  const drawLine = (api, L, call) => {
    const { pick, r } = call;
    const y = L.line;
    const at = (p) => 2 + p * (L.lineW - 2);
    const g = api.g({ 'data-id': 'line' });
    let from = 0;
    const slice = (a, b, label, hit) => {
      const w = Math.max(hit ? 2 : 0.5, at(b) - at(a));
      g.append(api.h('rect', { x: at(a).toFixed(1), y, width: w.toFixed(1), height: 28, class: `fb${hit ? ' on' : ''}`, rx: 0 }));
      if (widthOf(label, 14) + 8 < w) g.append(api.text(null, (at(a) + at(b)) / 2, y + 19, label, { anchor: 'middle', mono: true, size: 14, on: hit }));
    };
    call.top.slice(0, BARS).forEach((t) => { slice(from, from + t.prob, visible(t.piece)); from += t.prob; });
    if (from < 1) slice(from, 1, 'the rest');
    slice(pick.from, pick.from + pick.prob, visible(pick.piece), true); // on top, so that its outline is whole
    g.append(api.text(null, 2, y + 46, '0', { muted: true }), api.text(null, L.lineW, y + 46, '1', { muted: true, anchor: 'end' }));
    const x = at(r);
    const mark = api.g({ 'data-id': 'r' });
    mark.append(api.h('path', { class: 'fa on', d: `M ${x.toFixed(1)} ${y - 14} V ${y + 34}` }),
      api.text(null, clamp(x, 40, L.lineW - 40), y - 20, `r = ${rShown(r)}`, { anchor: 'middle', on: true }));
  };

  const drawLoopArrow = (api, L, call, index) => {
    const s = slotSpot(L, call);
    const to = L.spots.get(index);
    const x1 = s.x + s.w + 5;
    const y1 = L.slot + CHIP_H / 2;
    const x2 = to.x + to.w + 5;
    const y2 = to.y + CHIP_H / 2;
    const { lane } = L;
    const c = 12;
    const g = api.g({ 'data-id': `loop${index}`, 'data-enter': 'draw' });
    g.append(api.h('path', { class: 'fa on', d: `M ${x1} ${y1} H ${lane - c} Q ${lane} ${y1} ${lane} ${y1 - c} V ${y2 + c} Q ${lane} ${y2} ${lane - c} ${y2} H ${x2 + 7}` }),
      api.h('path', { class: 'fah on', d: `M ${x2} ${y2} l 9 -5 v 10 Z` }));
    api.hand(lane - 12, L.base + 24, 'this arrow is your code', { id: 'note', anchor: 'end' });
  };

  /* Data for the inspector. */
  const modelData = (c) => ({
    'tokens in': c.n, 'probabilities out': c.vocab, 'top 20': c.top.map((t) => `${visible(t.piece)} ${pct(t.prob)}`), time: `${Math.max(1, Math.round(c.ms))} ms`,
  });
  const pickData = (c) => ({
    token: visible(c.pick.piece), 'token id': c.pick.id, probability: pct(c.pick.prob), 'place in the list': c.pick.rank,
    rule: sampling ? 'sample: the slice that holds r' : 'greedy: the largest probability', ...(sampling ? { r: Number(c.r.toFixed(4)) } : {}),
  });

  const tail = Array.from(input.prompt).length > 40 ? `…${Array.from(input.prompt).slice(-38).join('')}` : input.prompt;
  const pickQuestion = (c) => {
    const five = c.top.slice(0, BARS);
    const names = choiceNames(five);
    const name = names[c.pick.rank - 1];
    if (!sampling) {
      const order = five.map((t, i) => i).sort((a, b) => five[a].piece.trim().localeCompare(five[b].piece.trim()) || a - b);
      return {
        q: `The text is “${tail}”. Which token will greedy pick?`, choices: order.map((i) => names[i]), accept: [name],
        reveal: `Greedy picks “${visible(c.pick.piece)}”: it has the largest probability, ${pct(c.pick.prob)}. Greedy never looks at the others.`,
      };
    }
    const { from, prob, rank } = c.pick;
    return {
      q: `The random number is r = ${rShown(c.r)}. The bars lie end to end from 0 to 1, largest first. Which token does r land on?`,
      choices: [...names, FURTHER], accept: [rank <= BARS ? name : FURTHER],
      reveal: `r lands on “${visible(c.pick.piece)}”: its slice runs from ${from.toFixed(3)} to ${Math.min(1, from + prob).toFixed(3)}, and r is inside it.`,
    };
  };

  /* Steps. */
  const steps = [{
    caption: `Your text is ${plural(T, 'token')}.${input.cut ? ' Only the end of your long text is used.' : ''}`,
    why: 'Each box is one token. The mark ␣ is a space.',
    line: 1,
    data: { tokens: pieces.slice(0, T), model: 'Not called yet.' },
    render: (layer, api) => { const L = layout(api.narrow); drawStrip(api, L, T); drawModel(api, L); },
  }];

  calls.forEach((c, i) => {
    const k = i + 1;
    const { pick } = c;
    const name = visible(pick.piece);
    const before = T + i; // tokens that are in the strip during this call
    const model = modelData(c);
    steps.push({
      caption: `Call ${k}: ${before === 1 ? 'the 1 token goes' : `all ${before} tokens go`} in. ${c.vocab.toLocaleString('en')} probabilities come out.`,
      why: 'Here are the five largest. Select the model box for the top 20.',
      line: 3,
      ask: k === 3 ? {
        q: 'The model is called again. How many tokens go in this time?', kind: 'number', accept: before,
        reveal: `All ${before}: your ${T} plus the 2 that the loop added. The model kept nothing from the last call.`,
      } : undefined,
      data: { tokens: pieces.slice(0, before), model },
      render: (layer, api) => {
        const L = layout(api.narrow);
        const m = L.model;
        drawStrip(api, L, before);
        api.arrow('in', m.x + 75, L.spots.get(before - 1).y + CHIP_H + 5, m.x + 75, m.y - 3, { on: true });
        api.text('count', m.x + 88, L.base + (api.narrow ? 23 : 30), `all ${plural(before, 'token')}`, { muted: true });
        drawModel(api, L, true);
        if (api.narrow) api.arrow('out', m.x + 75, m.y + m.h + 3, m.x + 75, L.top - 3, { on: true });
        else api.arrow('out', m.x + m.w + 4, m.y + m.h / 2, L.x - 10, m.y + m.h / 2, { on: true });
        drawBars(api, L, c);
      },
    });
    steps.push({
      caption: sampling ? `r = ${rShown(c.r)} lands on “${name}”, ${pct(pick.prob)}.` : `Greedy takes the top bar: “${name}”, ${pct(pick.prob)}.`,
      why: !sampling ? 'The model did not choose. This line of your code did.'
        : pick.rank > BARS ? `It fell past the top five, on token number ${pick.rank.toLocaleString('en')} in the list.`
          : 'The slices lie end to end, largest first. The slice that holds r wins.',
      line: 4,
      ask: k === 1 ? pickQuestion(c) : undefined,
      data: { tokens: pieces.slice(0, before), model, pick: pickData(c) },
      render: (layer, api) => {
        const L = layout(api.narrow);
        drawStrip(api, L, before);
        drawModel(api, L);
        drawBars(api, L, c, { picked: true });
        drawSlot(api, L, c, `t${before}`);
        if (sampling) drawLine(api, L, c);
      },
    });
    steps.push({
      // The step before the question about call 3 must not say how many tokens there are.
      caption: `Your loop adds “${name}” to the text.${k === 2 && calls.length > 2 ? '' : ` Now ${plural(before + 1, 'token')}.`}`,
      why: k < calls.length ? 'Back to the top: the model is called again with everything.' : 'The loop checks whether it should stop.',
      line: 5,
      data: { tokens: pieces.slice(0, before + 1), model, pick: pickData(c) },
      render: (layer, api) => {
        const L = layout(api.narrow);
        drawModel(api, L);
        drawBars(api, L, c, { picked: true, dim: true });
        drawSlot(api, L, c, 'ghost', true);
        drawLoopArrow(api, L, c, before);
        drawStrip(api, L, before + 1, { fresh: before });
      },
    });
  });

  const last = calls.at(-1);
  steps.push({
    caption: stopped === 'end' ? 'The model picked its end token, so the loop stops.' : `${plural(calls.length, 'new token')}: the length limit stops the loop.`,
    why: `The text is now: “${text}”`,
    line: stopped === 'end' ? [6, 7] : 8,
    data: { text, model: modelData(last), 'calls to the model': calls.length },
    render: (layer, api) => {
      const L = layout(api.narrow);
      const m = L.model;
      drawStrip(api, L, pieces.length, { key: 'text', end: true });
      drawModel(api, L);
      api.text('calls', m.x + m.w + 16, m.y + m.h / 2 + 5, `called ${calls.length === 1 ? 'once' : `${calls.length} times`}`, { k: 'calls to the model' });
    },
  });

  // Python, in the names of the lesson's Code along, and short enough for the panel: the captions carry the comments.
  const code = `tokens = tokenize(text)
for _ in range(${input.steps}):
    probs = model(tokens)
    token = ${sampling ? 'pick_sample(probs, rng)' : 'pick_greedy(probs)'}
    tokens.append(token)
    if token == END:
        break
print(detokenize(tokens))`;
  return { code, steps };
}

window.LA.flows.register('generate-loop', generateFlow);
