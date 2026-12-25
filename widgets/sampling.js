// "Sampling" lesson: the <sample-dials> strip and the flow "sample-step".
// <sample-dials> owns the scores, the settings and the random number; the flow draws them one stage at a time.
// The scores come from the <model-play> named in `from`. Until that model is loaded they are ten copied ones, and say so.
import { localModel } from '../js/local-model.js';
import { normalise } from '../js/components/predict-q.js';

// Read from TinyStories-3M (WASM backend) on 2026-12-25: the ten highest of 50,257 scores after COPIED_PROMPT,
// rounded as in code/_lib/little_logits.py, so that the flow and the lesson's Python cells show the same numbers.
const COPIED_PROMPT = 'Once upon a time, there was a little';
const COPIED = [
  [2576, ' girl', 18.92], [2933, ' boy', 17.80], [6512, ' bird', 15.65], [44915, ' bunny', 14.93], [3290, ' dog', 14.62],
  [22045, ' duck', 14.29], [6842, ' bear', 14.24], [22746, ' rabbit', 14.13], [10211, ' mouse', 13.76], [5916, ' fish', 13.60],
].map(([id, piece, logit]) => ({ id, piece, logit }));
const COPIED_NOTE = 'Copied numbers: ten scores read from this model on 2026-12-25. Load the model above to use your own prompt.';

const START = { temperature: 1, topK: 0, topP: 0.9, seed: 42 };
const SHOWN = 10;

const visible = (s) => s.replace(/ /g, '␣').replace(/\r?\n/g, '↵').replace(/\t/g, '⇥');
const whole = (n) => n.toLocaleString('en');
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const pct = (p) => (p >= 1 - 1e-6 ? '100%' : p >= 0.9995 ? '>99.9%' : p >= 0.01 ? `${(p * 100).toFixed(1)}%` : p >= 0.0001 ? `${(p * 100).toFixed(2)}%` : '<0.01%');
const tidy = (x) => String(Number(x.toFixed(2)));

/* ---------- one draw ---------- */

/** Every stage of one draw, from the same functions that the Play box uses. */
function work({ logits, top, temperature, topK, topP, r }) {
  const run = (o) => localModel.sample(logits, { temperature, rng: () => r, ...o });
  const last = run({ topK, topP });
  const hot = temperature > 0 ? localModel.softmax(logits, temperature) : last.probs;
  const afterK = topK > 0 ? run({ topK, topP: 1 }).probs : hot;
  // The chosen token's slice on the bar. The slices lie in order of size; equal scores go by token id.
  const { id, probs, kept } = last;
  let from = 0;
  for (let j = 0; j < probs.length; j++) if (probs[j] && (logits[j] > logits[id] || (logits[j] === logits[id] && j < id))) from += probs[j];
  const to = Math.min(1, from + probs[id]);
  // As many decimals as it takes to see that r is inside the slice.
  let digits = 2;
  const at = (x) => Number(x.toFixed(digits));
  while (digits < 6 && !(at(r) < 1 && at(from) <= at(r) && at(r) < at(to))) digits++;
  return { id, probs, kept, hot, afterK, from, to, digits, index: top.map((t, i) => (logits.length === top.length ? i : t.id)) };
}

const copiedPayload = (settings) => {
  const p = { source: 'copied', prompt: COPIED_PROMPT, vocab: COPIED.length, logits: Float32Array.from(COPIED, (t) => t.logit), top: COPIED, ask: true, ...settings };
  const { id, digits } = work(p);
  return { ...p, digits, chosen: { id: COPIED[id].id, piece: COPIED[id].piece } };
};
const firstRandom = (seed) => localModel.rng(seed)();

/* ---------- <sample-dials> ---------- */

const CSS = `
.part > sample-dials { max-width: var(--wide); }
sample-dials { display: block; clear: right; margin: 0 0 1.75rem; padding: var(--box); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
sample-dials .sd-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 13rem), 1fr)); gap: 1rem 1.75rem; }
sample-dials .sd-field { display: grid; gap: .5rem; align-content: start; min-width: 0; }
sample-dials label { display: flex; justify-content: space-between; gap: 1rem; color: var(--muted); font-size: .875rem; }
sample-dials label output { color: var(--text); font-variant-numeric: tabular-nums; }
sample-dials input[type=range] { width: 100%; height: 2rem; margin: 0; }
sample-dials .sd-seed { display: flex; gap: .5rem; }
sample-dials .sd-seed input { flex: 1; min-width: 0; width: 100%; box-sizing: border-box; }
sample-dials .sd-note { margin: 0; color: var(--muted); font-size: .875rem; line-height: 1.5; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
sample-dials .sd-grid + .sd-note { margin-top: 1rem; }`;
if (!document.getElementById('sample-dials-css')) {
  const style = document.createElement('style');
  style.id = 'sample-dials-css';
  style.textContent = CSS;
  document.head.append(style);
}

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};

const SLIDERS = [
  { key: 'temperature', attr: 'temperature', label: 'Temperature', min: 0, max: 2, step: 0.05, show: (v) => (v ? v.toFixed(2) : '0 (always the top token)') },
  { key: 'topK', attr: 'top-k', label: 'Top-k', min: 0, max: 100, step: 1, show: (v) => (v ? `${v}` : 'off') },
  { key: 'topP', attr: 'top-p', label: 'Top-p', min: 0.05, max: 1, step: 0.05, show: (v) => (v < 1 ? v.toFixed(2) : '1 (off)') },
];

class SampleDials extends HTMLElement {
  connectedCallback() {
    this.onNext ||= (e) => { if (e.target === this.origin()) this.read(e.detail.prompt); };
    this.onTyped ||= (e) => { if (e.target === this.origin() && this.scores && !e.target.value) this.update({ ...this.scores, prompt: '' }); };
    this.onStep ||= (e) => this.stepped(e);
    document.addEventListener('model-play:next', this.onNext);
    document.addEventListener('input', this.onTyped);
    document.addEventListener('flow-player:step', this.onStep);
    if (!this.settings) this.build();
    this.update(this.scores);
    const source = this.origin();
    if (source?.value && localModel.isReady(this.kind())) this.read(source.value);
  }

  disconnectedCallback() {
    document.removeEventListener('model-play:next', this.onNext);
    document.removeEventListener('input', this.onTyped);
    document.removeEventListener('flow-player:step', this.onStep);
    clearTimeout(this.timer);
    this.turn = (this.turn || 0) + 1;
  }

  /** The <model-play> whose prompt this follows. */
  origin() { try { return document.querySelector(this.getAttribute('from')); } catch { return null; } }
  kind() { return this.origin()?.kind === 'small' ? 'small' : 'tiny'; }
  players() { return this.id ? [...document.querySelectorAll(`flow-player[input-from="#${window.CSS.escape(this.id)}"]`)] : []; }

  build() {
    const uid = `sd-${Math.random().toString(36).slice(2, 8)}`;
    const start = (attr, fallback, lo, hi) => {
      const raw = this.getAttribute(attr);
      const v = raw?.trim() ? Number(raw) : NaN;
      return Number.isFinite(v) ? clamp(v, lo, hi) : fallback;
    };
    this.settings = { seed: Math.trunc(start('seed', START.seed, 0, 4294967295)) };
    const fields = SLIDERS.map((s) => {
      const at = this.settings[s.key] = start(s.attr, START[s.key], s.min, s.max);
      const id = `${uid}-${s.attr}`;
      const shown = h('output', { for: id }, s.show(at));
      const input = h('input', { type: 'range', id, min: s.min, max: s.max, step: s.step, value: at, 'aria-valuetext': s.show(at), oninput: () => {
        const v = this.settings[s.key] = Number(input.value);
        shown.textContent = s.show(v);
        input.setAttribute('aria-valuetext', s.show(v));
        this.update();
      } });
      return h('div', { class: 'sd-field' }, h('label', { for: id }, s.label, shown), input);
    });
    const seed = h('input', { type: 'number', id: `${uid}-seed`, min: 0, max: 4294967295, step: 1, value: this.settings.seed, oninput: () => {
      this.settings.seed = Math.abs(Math.trunc(Number(seed.value))) || 0;
      this.update();
    } });
    const fresh = h('button', { type: 'button', class: 'btn', onclick: () => {
      seed.value = this.settings.seed = Math.floor(Math.random() * 10000);
      this.update();
    } }, 'New seed');
    this.random = h('p', { class: 'sd-note', 'aria-live': 'polite' });
    this.note = h('p', { class: 'sd-note' });
    const grid = h('div', { class: 'sd-grid', role: 'group', 'aria-label': 'Sampler settings for the steps below' }, ...fields,
      h('div', { class: 'sd-field' }, h('label', { for: seed.id }, 'Seed'), h('div', { class: 'sd-seed' }, seed, fresh), this.random));
    // The flow player listens on this element. Only flow:input, with the finished payload, is news to it.
    for (const type of ['input', 'change']) grid.addEventListener(type, (e) => e.stopPropagation());
    this.append(grid, this.note);
  }

  /** The model has new scores for this prompt. */
  async read(prompt) {
    const turn = this.reading = (this.reading || 0) + 1;
    const kind = this.kind();
    try {
      const { logits, top } = await localModel.next(kind, prompt, { topN: SHOWN });
      if (turn !== this.reading || !this.isConnected) return;
      this.scores = { source: 'live', kind, prompt, vocab: logits.length, logits, top: top.map(({ id, piece, logit }) => ({ id, piece, logit })) };
      this.seen = false; // new scores: the questions are worth asking again
      this.update();
    } catch (e) { this.note.textContent = e.message; }
  }

  /** Work out the draw and hand it to the flow. */
  async update(scores = this.scores) {
    const turn = this.turn = (this.turn || 0) + 1;
    const r = firstRandom(this.settings.seed);
    const settings = { ...this.settings, r, ask: !this.seen };
    let payload;
    if (!scores) payload = copiedPayload(settings);
    else {
      payload = { ...scores, ...settings };
      const { id, digits } = work(payload);
      const piece = scores.top.find((t) => t.id === id)?.piece ?? await localModel.piece(scores.kind, id);
      if (turn !== this.turn) return;
      Object.assign(payload, { digits, chosen: { id, piece } });
    }
    this.value = payload;
    this.random.textContent = this.settings.temperature > 0 ? `random number r = ${r.toFixed(payload.digits)}` : `random number r = ${r.toFixed(2)} (not used at temperature 0)`;
    this.note.textContent = scores ? `Live scores from the model above, for “${scores.prompt}”.` : COPIED_NOTE;
    this.dispatchEvent(new CustomEvent('flow:input', { detail: payload }));
    this.stay();
  }

  stepped({ target, detail }) {
    if (detail.flow !== 'sample-step' || !this.players().includes(target)) return;
    if (detail.index === detail.total - 1) this.seen = true; // from now on the sliders redraw without stopping to ask
    if (!this.moving) this.stage = target.flow?.steps[detail.index]?.stage;
  }

  /** The number of steps depends on the settings. Keep the reader on the stage they were looking at. */
  stay() {
    this.moving = true;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { // just after the player has read the new input
      this.moving = false;
      for (const p of this.players()) {
        const steps = p.flow?.steps;
        if (!steps || p.pending != null || !this.stage) continue;
        const i = steps.findIndex((s) => s.stage === this.stage);
        if (i >= 0 && i !== p.at) p.go(i, { ms: 260, keepFocus: true });
      }
    }, 280);
  }
}
if (!customElements.get('sample-dials')) customElements.define('sample-dials', SampleDials);

/* ---------- flow: sample-step ---------- */

const ruler = document.createElement('canvas').getContext('2d');
const MONO = 15;
const widthOf = (s, size = MONO) => { ruler.font = `${size}px ui-monospace, Menlo, Consolas, monospace`; return ruler.measureText(s).width; };
function fitText(s, w, size) {
  if (widthOf(s, size) <= w) return s;
  const c = Array.from(s);
  while (c.length > 1 && widthOf(`${c.join('')}…`, size) > w) c.pop();
  return `${c.join('')}…`;
}

/** Answers are compared without case, quotes and brackets, so names that would look alike get their token id. */
function nameAll(tokens) {
  const names = tokens.map((t) => visible(t.piece));
  const keys = names.map(normalise);
  return names.map((n, i) => (!keys[i] || keys.some((k, j) => j !== i && k === keys[i]) ? `${n} (token id ${tokens[i].id})` : n));
}

// The lesson's `sample`, from step 4 of Code along.
const CODE = `def sample(scores, temperature=1.0, k=0, p=1.0, rng=random):
    if temperature == 0:
        return scores.index(max(scores))
    probs = softmax(with_temperature(scores, temperature))
    if k > 0:
        probs = top_k(probs, k)
    if p < 1:
        probs = top_p(probs, p)
    r = rng.random()
    for i, q in enumerate(probs):
        r -= q
        if r < 0:
            return i
    return i`;

const BAR = '#5d5b54';
const BAR_CUT = '#2e2e31';
const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const ANOTHER = 'another token';

function sampleFlow(input) {
  const p = input ?? copiedPayload({ ...START, r: firstRandom(START.seed) });
  if (!p.prompt) throw new Error('Type at least one word in the box above.');
  const { top, vocab, temperature: T, topP, r, chosen, digits } = p;
  const w = work(p);
  const topK = Math.min(p.topK, vocab);
  const live = p.source === 'live';
  const others = vocab - top.length;
  const names = nameAll(top);
  const at = (probs) => w.index.map((i) => probs[i]);
  const add = (xs) => xs.reduce((a, b) => a + b, 0);
  const P = { hot: at(w.hot), afterK: at(w.afterK), end: at(w.probs) };
  const running = P.afterK.map((_, i) => add(P.afterK.slice(0, i + 1)));
  const keptK = topK || vocab; // how many tokens top-k leaves
  const { kept } = w;
  // What the kept tokens held before the last rescale.
  let keptShare = 0;
  for (let i = 0; i < w.probs.length; i++) if (w.probs[i]) keptShare += w.afterK[i];
  const rest = (probs) => Math.max(0, 1 - add(probs));
  const place = w.index.indexOf(w.id); // the chosen token's row, or -1
  const chosenName = place >= 0 ? names[place] : visible(chosen.piece);
  const inQuotes = `“${visible(chosen.piece)}”`;
  const num = (x) => x.toFixed(digits);
  const chars = Array.from(p.prompt);
  const prompt = chars.length > 60 ? `…${chars.slice(-58).join('')}` : p.prompt;
  const restName = `${whole(others)} other tokens`;

  /* ----- layout ----- */
  const ROW = 25;
  const HEAD = 30;
  const rows = top.length + (others ? 1 : 0);
  const bottom = HEAD + rows * ROW;
  const L = (api) => (api.narrow
    ? { token: 2, tokenW: 126, score: 196, heat: 196, exp: 196, bar: 150, barW: 136, pct: 356, sum: 232, line: 4, lineW: 350, y: bottom + 42 }
    : { token: 2, tokenW: 140, score: 206, heat: 290, exp: 406, bar: 426, barW: 208, pct: 712, sum: 560, line: 40, lineW: 640, y: bottom + 42 });
  const LINE_H = 30;

  /**
   * One picture. `cols`: which columns the table has. `probs`: the probabilities to print and draw.
   * `was`: the probabilities a cut row had before it was cut. `cut(i)`: is row i struck out? 'rest' is the eleventh row.
   */
  const table = (api, o) => {
    const l = L(api);
    const { cols, probs, was = probs, cut = () => false, lay, restLabel = restName, restProb = probs ? rest(probs) : null } = o;
    const last = cols[cols.length - 1];
    const has = (c) => (api.narrow ? c === last || (c === 'sum' && lay) : cols.includes(c));
    const end = { anchor: 'end' };
    const head = (id, x, str, opts = end) => api.text(`head-${id}`, x, 18, str, { muted: true, ...opts });
    head('token', l.token, 'token', {});
    if (has('score')) head('score', l.score, 'score');
    if (has('heat')) head('heat', l.heat, `score ÷ ${tidy(T)}`);
    if (has('exp')) head('exp', l.exp, api.narrow ? 'exp, top = 1' : 'exp (top = 1)');
    if (lay) head('sum', l.sum, 'running sum');
    if (probs) head('prob', l.pct, 'probability');

    const row = (key, name, k, i) => {
      const y = HEAD + i * ROW + 17;
      const gone = cut(key);
      const on = o.on === key;
      const g = api.g({ 'data-id': `row-${key === 'rest' ? 'rest' : top[key].id}`, 'data-k': k, class: gone ? 'fbox dim' : null });
      const put = (x, str, opts) => { const t = api.text(null, x, y, str, { on, ...opts }); g.append(t); return t; };
      const strike = gone ? { style: 'text-decoration: line-through' } : {};
      const label = put(l.token, name, key === 'rest' ? { muted: !on } : { mono: true, size: MONO });
      if (gone) label.setAttribute('style', `${label.getAttribute('style') || ''};${strike.style}`);
      return { y, put, gone, on };
    };
    top.forEach((t, i) => {
      const { y, put, gone, on } = row(i, fitText(names[i], l.tokenW), names[i], i);
      if (has('score')) put(l.score, t.logit.toFixed(2), end);
      if (has('heat')) put(l.heat, (t.logit / T).toFixed(2), end);
      if (has('exp')) { const e = Math.exp((t.logit - top[0].logit) / T); put(l.exp, e < 0.001 ? '<0.001' : e.toPrecision(3), end); }
      if (probs) put(l.pct, gone ? 'cut' : pct(probs[i]), end);
      if (lay && o.sums[i] != null) put(l.sum, o.sums[i].toFixed(3), end);
      if (probs && !lay) bar(api, `tok-${t.id}`, l.bar, y - 11, (gone ? was : probs)[i] * l.barW, 11, gone, on);
    });
    if (others) {
      const { y, put, gone, on } = row('rest', restLabel, 'other tokens', top.length);
      if (probs) put(l.pct, gone ? 'cut' : pct(restProb), end);
      if (probs && !lay) bar(api, 'rest', l.bar, y - 11, (gone ? rest(was) : restProb) * l.barW, 11, gone, on);
    }
  };

  const bar = (api, id, x, y, width, height, gone, on, label) => {
    const g = api.g({ 'data-id': id });
    const fill = on ? 'var(--accent)' : gone ? BAR_CUT : BAR;
    g.append(api.h('rect', { x: x.toFixed(2), y, width: Math.max(on ? 2.5 : 0.75, width).toFixed(2), height, style: `fill:${fill};stroke:var(--surface);stroke-width:1` }));
    if (label && widthOf(label, 14) + 10 < width) {
      g.append(api.h('text', { x: (x + width / 2).toFixed(2), y: y + height / 2 + 5, 'text-anchor': 'middle', class: 'ft mono', style: `font-size:14px${on ? ';fill:#151516' : gone ? ';fill:var(--muted);text-decoration:line-through' : ''}` }, label));
    }
    return g;
  };

  /** All slices end to end, from 0 to 1. `edges` are the numbers under the line, the most important first. */
  const numberLine = (api, { probs, cut = () => false, restProb = rest(probs), restCut = 0, on, edges = [] }) => {
    const l = L(api);
    const x = (v) => l.line + clamp(v, 0, 1) * l.lineW;
    let from = 0;
    top.forEach((t, i) => {
      if (!probs[i]) return;
      bar(api, `tok-${t.id}`, x(from), l.y, x(from + probs[i]) - x(from), LINE_H, cut(i), on === i, visible(t.piece));
      from += probs[i];
    });
    if (restProb > 1e-9) { bar(api, 'rest', x(from), l.y, x(from + restProb) - x(from), LINE_H, cut('rest'), false, 'the others'); from += restProb; }
    if (restCut > 1e-9) bar(api, 'rest-cut', x(from), l.y, x(1) - x(from), LINE_H, true, false, 'the others');
    if (on === -1) bar(api, 'picked-slice', x(w.from), l.y, x(w.to) - x(w.from), LINE_H, false, true);
    const y = l.y + LINE_H + 18;
    api.text('zero', x(0), y, '0', { muted: true, anchor: 'middle' });
    api.text('one', x(1), y, '1', { muted: true, anchor: 'middle' });
    const taken = [x(0), x(1)];
    for (const [key, v] of edges) {
      if (taken.some((q) => Math.abs(q - x(v)) < 38)) continue;
      taken.push(x(v));
      api.text(`edge-${key}`, x(v), y, v.toFixed(2), { muted: true, anchor: 'middle' });
    }
  };
  /** An accent mark that stands on the number line. */
  const mark = (api, id, k, v, label) => {
    const l = L(api);
    const x = l.line + clamp(v, 0, 1) * l.lineW;
    const g = api.g({ 'data-id': id, 'data-k': k });
    g.append(api.h('path', { class: 'fa on', style: 'stroke-width:2.5', d: `M ${x.toFixed(2)} ${l.y - 9} V ${l.y + LINE_H + 4}` }),
      api.text(null, clamp(x, l.line + 34, l.line + l.lineW - 34), l.y - 14, label, { anchor: 'middle', on: true }));
  };
  const picked = (api, y) => {
    const l = L(api);
    const label = fitText(visible(chosen.piece), 170);
    api.text('picked-word', l.line, y + 21, 'picked', { muted: true });
    api.box('picked', l.line + 58, y, Math.max(34, Math.ceil(widthOf(label)) + 20), 32, label, { on: true, mono: true, size: MONO, k: 'picked' });
  };

  /* ----- data for the inspector ----- */
  const round = (x, d = 4) => Number(x.toPrecision(d));
  const share = (x) => Number((x * 100).toPrecision(4)) + '%';
  const facts = (extra, others_) => ({
    ...Object.fromEntries(top.map((t, i) => [names[i], { token: visible(t.piece), id: t.id, score: round(t.logit, 6), ...extra(t, i) }])),
    ...(others ? { 'other tokens': { tokens: others, ...others_ } } : {}),
  });
  const heat = (t) => ({ 'score ÷ T': round(t.logit / T, 6) });
  const expo = (t) => ({ ...heat(t), 'exp, as a share of the top token\'s': round(Math.exp((t.logit - top[0].logit) / T)) });

  const steps = [{
    stage: 'scores',
    caption: live ? `The model read “${prompt}” and gave each of its ${whole(vocab)} tokens a score.${others ? ' These are the ten highest.' : ''}`
      : `Copied scores for “${prompt}”, treated as the whole vocabulary.`,
    why: 'Scores are not probabilities. They do not add up to anything.',
    line: 1,
    data: facts(() => ({})),
    render: (layer, api) => table(api, { cols: ['score'] }),
  }];

  /* ----- temperature 0: no dice ----- */
  if (!(T > 0)) {
    steps.push({
      stage: 'pick',
      caption: 'Temperature 0: no division, no dice. The top score wins.',
      why: `${inQuotes} is added to the text, and the model is called again.`,
      line: [2, 3],
      ask: p.ask ? { q: 'At temperature 0, does the seed change which token is picked?', choices: ['yes', 'no'], accept: ['no'], reveal: 'No random number is drawn at 0.' } : undefined,
      data: { ...facts((t, i) => ({ chosen: i === 0 })), picked: { token: visible(chosen.piece), id: chosen.id, rule: 'the highest score' } },
      render: (layer, api) => { table(api, { cols: ['score'], on: 0 }); picked(api, bottom + 14); },
    });
    return { code: CODE, steps };
  }

  /* ----- scores to probabilities ----- */
  steps.push({
    stage: 'heat',
    caption: `Every score ÷ ${tidy(T)}.`,
    why: T < 1 ? 'The gaps between scores get bigger.' : T > 1 ? 'The gaps between scores get smaller.' : 'At 1 nothing changes.',
    line: 4,
    data: facts(heat),
    render: (layer, api) => table(api, { cols: ['score', 'heat'] }),
  }, {
    stage: 'exp',
    caption: 'exp of each: every number is now positive.',
    why: 'Shown as a share of the top token’s, because only the ratios matter.',
    line: 4,
    data: facts(expo),
    render: (layer, api) => table(api, { cols: ['score', 'heat', 'exp'] }),
  }, {
    stage: 'probs',
    caption: '÷ the total: probabilities that add up to 100%.',
    why: others ? `The other ${whole(others)} tokens share ${pct(rest(P.hot))}.` : 'Here the ten copied tokens are the whole list.',
    line: 4,
    data: facts((t, i) => ({ ...expo(t), probability: share(P.hot[i]) }), { probability: share(rest(P.hot)) }),
    render: (layer, api) => table(api, { cols: ['score', 'heat', 'exp', 'prob'], probs: P.hot }),
  });

  /* ----- the cuts ----- */
  const cols = ['score', 'heat', 'exp', 'prob'];
  const outK = (i) => !!topK && (i === 'rest' ? topK <= top.length : i >= topK);
  const restK = topK > top.length && topK < vocab ? `${whole(topK - top.length)} others kept` : restName;
  if (topK) {
    steps.push({
      stage: 'topk',
      caption: topK < vocab ? `Top-k = ${topK}: keep the ${topK === 1 ? 'most likely one' : `${topK} most likely`} and rescale to 100%.` : `Top-k = ${p.topK}: there are only ${vocab} tokens here, so all stay.`,
      why: topK < vocab ? `${whole(vocab - topK)} of ${whole(vocab)} tokens are gone. They can no longer be picked.` : 'A cut that is wider than the list does nothing.',
      line: [5, 6],
      data: facts((t, i) => (outK(i) ? { probability: 'cut by top-k' } : { probability: share(P.afterK[i]), 'before the cut': share(P.hot[i]) }),
        outK('rest') ? { probability: 'cut by top-k' } : { kept: topK - top.length, probability: share(rest(P.afterK)) }),
      render: (layer, api) => table(api, { cols, probs: P.afterK, was: P.hot, cut: outK, restLabel: restK }),
    });
  }

  const summed = (i) => (outK(i) ? {} : { 'running sum': round(running[i]) });
  const dataLine = facts((t, i) => ({ probability: outK(i) ? 'cut by top-k' : share(P.afterK[i]), ...summed(i) }), { probability: share(rest(P.afterK)) });
  const edgesOf = (xs, stop = xs.length) => { let sum = 0; return xs.slice(0, stop).flatMap((x, i) => (x ? [[i, (sum += x)]] : [])).filter(([, v]) => v < 0.9999); };
  const cutP = (i) => outK(i) || (i === 'rest' ? kept <= top.length : i >= kept);
  const scaled = P.end.map((_, i) => add(P.end.slice(0, i + 1)));
  const restKept = kept > top.length && kept < vocab ? `${whole(kept - top.length)} others kept` : restName;
  const summing = running.map((x, i) => (outK(i) ? null : x));
  const labelP = `p = ${tidy(topP)}`;

  if (topP < 1) {
    const goal = `${Number((topP * 100).toFixed(1))}%`;
    const list = (n) => names.slice(0, n).join(' and ');
    const before = kept <= 3 ? list(kept - 1) : `The first ${kept - 1}`;
    const reveal = kept === 1 ? `${names[0]} alone has ${pct(running[0])}, which reaches ${goal}. One.`
      : kept <= top.length ? `${before} ${kept === 2 ? 'has' : 'hold'} ${pct(running[kept - 2])}, not yet ${goal}. Adding ${names[kept - 1]} makes ${pct(running[kept - 1])}. ${WORDS[kept]}.`
        : `The ten shown hold only ${pct(running[top.length - 1])}. It takes ${whole(kept)} tokens to reach ${goal}.`;
    const lineData = { p: Number(tidy(topP)), meaning: 'keep the smallest set that reaches this' };
    const crossing = kept <= top.length ? [[kept - 1, running[kept - 1]]] : [];
    const edges = [...crossing, ...edgesOf(P.afterK)];
    const laid = (api, x) => {
      table(api, { cols, probs: P.afterK, cut: outK, lay: true, sums: summing, restLabel: restK });
      numberLine(api, { probs: P.afterK, edges });
      mark(api, 'p', 'the line', x, x ? labelP : 'p');
    };
    const q = `Top-p is ${tidy(topP)}. Adding from the top, how many tokens are needed to reach ${goal}?`;
    steps.push({
      stage: 'line',
      caption: 'The bars are laid end to end, most likely first.',
      why: 'The running sum tells where each slice ends.',
      line: 8,
      ask: !p.ask ? undefined : kept > top.length ? { q, choices: ['1', '2 to 10', 'more than 10'], accept: ['more than 10'], reveal } : { q, kind: 'number', accept: kept, reveal },
      data: { ...dataLine, 'the line': lineData },
      render: (layer, api) => laid(api, 0),
    }, {
      stage: 'sweep',
      caption: `Sorted, added up from the top. The line marks ${tidy(topP)}.`,
      why: 'Every slice that starts before the line is needed to reach it.',
      line: 8,
      data: { ...dataLine, 'the line': lineData },
      render: (layer, api) => laid(api, topP),
    }, {
      stage: 'cut',
      caption: `${whole(kept)} of ${whole(vocab)} tokens ${kept === 1 ? 'survives' : 'survive'}. The one that crosses the line is kept.`,
      why: kept <= top.length ? `The kept part adds up to ${pct(keptShare)}.` : `All ten shown here are kept, with ${whole(kept - top.length)} more behind them.`,
      line: 8,
      data: { ...facts((t, i) => ({ probability: outK(i) ? 'cut by top-k' : share(P.afterK[i]), ...summed(i), kept: !cutP(i) }), { kept: Math.max(0, kept - top.length) }), 'the line': lineData },
      render: (layer, api) => {
        table(api, { cols, probs: P.afterK, cut: cutP, lay: true, sums: summing, restLabel: restKept, restProb: Math.max(0, keptShare - running[top.length - 1]) });
        const more = kept > top.length;
        numberLine(api, { probs: P.afterK, cut: cutP, edges, ...(more ? { restProb: keptShare - running[top.length - 1], restCut: 1 - keptShare } : {}) });
        mark(api, 'p', 'the line', topP, labelP);
      },
    });
  }

  const finalData = facts((t, i) => (cutP(i) ? { probability: 'cut' } : { probability: share(P.end[i]), 'slice ends at': round(scaled[i]) }),
    kept > top.length ? { kept: kept - top.length, probability: share(rest(P.end)) } : { probability: 'cut' });
  const final = (api, o = {}) => {
    table(api, { cols, probs: P.end, cut: cutP, lay: true, sums: scaled.map((s, i) => (cutP(i) ? null : s)), restLabel: restKept, on: o.row });
    numberLine(api, { probs: P.end, on: o.slice, edges: o.edges || edgesOf(P.end, Math.min(kept, top.length)) });
  };
  steps.push({
    stage: topP < 1 ? 'scale' : 'line',
    ...(topP < 1 ? { caption: 'The survivors are rescaled to add up to 100%.', why: `Each is divided by ${keptShare.toFixed(3)}, what the kept part added up to.`, line: 8 }
      : topK ? { caption: `The ${kept === 1 ? 'survivor' : `${whole(kept)} survivors`}, end to end from 0 to 1.`, why: 'Top-p is off, so nothing else is cut.', line: 7 }
        : { caption: `No cut is set, so all ${whole(vocab)} tokens stay.`, why: 'The bars are laid end to end, most likely first.', line: [5, 7] }),
    data: finalData,
    render: (layer, api) => final(api),
  });

  /* ----- the draw ----- */
  const few = names.slice(0, Math.min(4, kept, top.length));
  const inFew = place >= 0 && place < few.length;
  steps.push({
    stage: 'pick',
    caption: `r = ${num(r)} lands on ${inQuotes}. That token is added to the text, and the model is called again.`,
    why: place < 0 ? `It is outside the ten shown: its share was ${pct(w.probs[w.id])}.` : `It had ${pct(w.probs[w.id])}. Another seed gives another r.`,
    line: [9, 13],
    ask: p.ask && kept > 1 ? {
      q: `The random number is r = ${num(r)}. Which token does it land on?`,
      choices: kept > few.length ? [...few, ANOTHER] : few, accept: [inFew ? few[place] : ANOTHER],
      reveal: `${chosenName} covers ${w.from ? num(w.from) : '0'} to ${w.to > 0.999999 ? '1' : num(w.to)}, and ${num(r)} is inside it.`,
    } : undefined,
    data: {
      ...finalData,
      ...(place >= 0 ? { [names[place]]: { ...finalData[names[place]], chosen: true } } : {}),
      r: { r: round(r, 6), seed: p.seed, note: 'the first number from this seed' },
      picked: { token: visible(chosen.piece), id: chosen.id, probability: share(w.probs[w.id]), 'slice starts at': round(w.from), 'slice ends at': round(w.to) },
    },
    render: (layer, api) => {
      final(api, { row: place >= 0 ? place : 'rest', slice: place, edges: [...(w.from ? [['from', w.from]] : []), ...(w.to < 0.9999 ? [['to', w.to]] : [])] });
      mark(api, 'r', 'r', r, `r = ${num(r)}`);
      picked(api, L(api).y + LINE_H + 34);
    },
  });
  return { code: CODE, steps };
}

window.LA.flows.register('sample-step', sampleFlow);
