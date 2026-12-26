// "Reference metrics" lesson: the <metric-bench> and the flow "bleu-by-hand".
// The metrics are copied from code/_lib/ref_metrics.py. If that file changes, change this copy too. Every score is computed
// here from the two texts. Four similarities of embeddings are a RECORDING (code/_lib/real_embeddings.py); any other pair is
// embedded by the same small model in the reader's browser, after the reader presses Load.
import { localModel } from '../js/local-model.js';
import { h } from './error-notes-data.js';

/* ---------- the metrics, as in ref_metrics.py ---------- */

export const words = (text) => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
export const normalise = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}_\s]/gu, '').split(/\s+/).filter((w) => w && !['a', 'an', 'the'].includes(w)).join(' ');
export const exactMatch = (reply, reference) => normalise(reply) === normalise(reference);

function grams(text, n) {
  const w = words(text);
  const counts = new Map();
  for (let i = 0; i + n <= w.length; i++) {
    const g = w.slice(i, i + n).join(' ');
    counts.set(g, (counts.get(g) ?? 0) + 1);
  }
  return counts;
}
const total = (counts) => [...counts.values()].reduce((a, b) => a + b, 0);

/** {matching, all, shared: [phrases], cut: number of repeats that clipping removed} */
export function clipped(reply, reference, n) {
  const have = grams(reply, n);
  const want = grams(reference, n);
  let matching = 0;
  let cut = 0;
  const shared = [];
  for (const [g, count] of have) {
    const most = want.get(g) ?? 0;
    matching += Math.min(count, most);
    if (most) { shared.push(g); cut += Math.max(0, count - most); }
  }
  return { matching, all: total(have), shared, cut };
}
export const brevity = (c, r) => (c === 0 ? 0 : c > r ? 1 : Math.exp(1 - r / c));
export function bleu(reply, reference) {
  let product = 1;
  for (const n of [1, 2, 3, 4]) {
    const { matching, all } = clipped(reply, reference, n);
    if (!matching) return 0;
    product *= matching / all;
  }
  return brevity(words(reply).length, words(reference).length) * product ** 0.25;
}

/** The positions in a and b of one longest common subsequence. */
export function common(a, b) {
  const best = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) best[i][j] = a[i - 1] === b[j - 1] ? best[i - 1][j - 1] + 1 : Math.max(best[i - 1][j], best[i][j - 1]);
  const inA = new Set();
  const inB = new Set();
  let i = a.length;
  let j = b.length;
  while (i && j) {
    if (a[i - 1] === b[j - 1]) { i--; j--; inA.add(i); inB.add(j); } else if (best[i - 1][j] >= best[i][j - 1]) i--; else j--;
  }
  return { size: best[a.length][b.length], inA, inB };
}
export function rougeL(reply, reference) {
  const a = words(reply);
  const b = words(reference);
  const k = common(a, b).size;
  return k ? (2 * k) / (a.length + b.length) : 0;
}

/* ---------- the pairs ---------- */

const SATURDAY = 'No, the phone line is open Monday to Friday, from 9:00 to 17:00.';
const LOVE = 'I love this movie.';
const PAIRS = [
  { name: 'Saturday, wrong', reference: SATURDAY, reply: 'The phone line is open on Saturday from 9:00 to 17:00.', note: 'Recorded reply. Wrong: the line is closed on Saturday.' },
  { name: 'Saturday, right', reference: SATURDAY, reply: 'Sorry, we are closed at the weekend.', note: 'Typed by us. Right.' },
  { name: 'Guarantee, right', reference: 'Every tool has a 2-year guarantee.', reply: 'It is guaranteed for 24 months.', note: 'Typed by us. Right.' },
  { name: 'Guarantee, wrong', reference: 'Every tool has a 2-year guarantee.', reply: 'Every tool has a 1-year guarantee.', note: 'Typed by us. Wrong by one digit.' },
  { name: 'Movie, other words', reference: LOVE, reply: 'This film is wonderful.', note: 'Says the same.', cosine: 0.7159 },
  { name: 'Movie, opposite', reference: LOVE, reply: 'I hate this movie.', note: 'Says the opposite.', cosine: 0.7253 },
  { name: 'Movie, “not”', reference: LOVE, reply: 'I do not love this movie.', note: 'Says the opposite.', cosine: 0.698 },
  { name: 'Only “the”', reference: 'The cat is on the mat.', reply: 'the the the the the the the', note: 'The example of the BLEU paper.' },
];
const recorded = (reply, reference) => PAIRS.find((p) => p.cosine != null && p.reply === reply && p.reference === reference)?.cosine;

/* ---------- <metric-bench> ---------- */

const CSS = `
.part > metric-bench { max-width: var(--wide); clear: right; }
metric-bench { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
metric-bench p { margin: 0; }
metric-bench [hidden] { display: none !important; }
metric-bench section { padding: var(--box); }
metric-bench section + section { border-top: 1px solid var(--line); }
metric-bench .mb-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
metric-bench .mb-row { display: flex; flex-wrap: wrap; gap: .5rem; }
metric-bench .mb-row .btn[aria-pressed=true] { border-color: var(--accent); color: var(--accent); }
metric-bench label { display: block; margin-top: 1rem; color: var(--muted); font-size: .875rem; }
metric-bench textarea { display: block; box-sizing: border-box; width: 100%; min-height: 3.6rem; margin-top: .3rem; resize: vertical; }
metric-bench .mb-text { margin-top: .5rem; line-height: 1.9; overflow-wrap: anywhere; }
metric-bench .mb-text mark { padding: .1em .15em; border-bottom: 2px solid var(--ok); border-radius: 2px; background: none; color: var(--text); }
metric-bench .mb-text span { color: var(--muted); }
metric-bench .mb-scores { display: grid; gap: .9rem; margin-top: 1.1rem; }
metric-bench .mb-score { display: grid; grid-template-columns: 9.5rem minmax(0, 1fr) 3.2rem; gap: .2rem .9rem; align-items: center; }
metric-bench .mb-bar { height: .6rem; border: 1px solid var(--control); border-radius: 999px; overflow: hidden; }
metric-bench .mb-bar i { display: block; height: 100%; background: var(--text); transition: width .25s; }
metric-bench .mb-num { text-align: right; font-variant-numeric: tabular-nums; }
metric-bench .mb-score .mb-note { grid-column: 2 / -1; overflow-wrap: anywhere; }
metric-bench .mb-load { margin-top: .9rem; }
metric-bench .mb-error { color: var(--bad); font-size: .9375rem; }
metric-bench .mb-error:empty { display: none; }
@media (prefers-reduced-motion: reduce) { metric-bench .mb-bar i { transition: none; } }
@media (forced-colors: active) { metric-bench .mb-bar i { background: CanvasText; forced-color-adjust: none; } }
@container (max-width: 520px) { metric-bench .mb-score { grid-template-columns: minmax(0, 1fr) 3.2rem; } metric-bench .mb-bar, metric-bench .mb-score .mb-note { grid-column: 1 / -1; } }`;
if (!document.getElementById('metric-bench-css')) document.head.append(h('style', { id: 'metric-bench-css' }, CSS));

const STORE = 'metric-bench'; // {reply, reference}
const LIMIT = 300;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The text with the words that ROUGE-L counts marked. */
function marked(text, kept) {
  const out = [];
  let end = 0;
  let k = 0;
  for (const m of text.matchAll(/[a-z0-9]+/gi)) {
    if (m.index > end) out.push(h('span', {}, text.slice(end, m.index)));
    out.push(h(kept.has(k++) ? 'mark' : 'span', {}, m[0]));
    end = m.index + m[0].length;
  }
  if (end < text.length) out.push(h('span', {}, text.slice(end)));
  return out;
}

class MetricBench extends HTMLElement {
  connectedCallback() {
    if (this.pair) return;
    const saved = window.LA.store.get(STORE, null);
    const ok = typeof saved?.reply === 'string' && typeof saved?.reference === 'string';
    this.pair = ok ? { reply: saved.reply.slice(0, LIMIT), reference: saved.reference.slice(0, LIMIT) } : { reply: PAIRS[0].reply, reference: PAIRS[0].reference };
    this.vectors = new Map();
    this.turn = 0;
    // The flow follows this element's own events, not every key.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });

    this.picks = PAIRS.map((p) => h('button', { type: 'button', class: 'btn', onclick: () => this.pick(p) }, p.name));
    const area = (key, idAttr) => {
      const box = h('textarea', { id: idAttr, maxlength: LIMIT, rows: 2 });
      box.value = this.pair[key];
      box.addEventListener('input', () => { this.pair[key] = box.value; this.changed(); });
      return box;
    };
    this.referenceBox = area('reference', 'mb-reference');
    this.replyBox = area('reply', 'mb-reply');
    this.noteLine = h('p', { class: 'mb-note', role: 'status', style: 'margin-top:.8rem' });
    this.shownReference = h('p', { class: 'mb-text' });
    this.shownReply = h('p', { class: 'mb-text' });
    this.scores = h('div', { class: 'mb-scores' });
    this.loadNote = h('p', { class: 'mb-note', role: 'status' });
    this.loadButton = h('button', { type: 'button', class: 'btn', onclick: () => this.load() }, `Load the embedding model (about ${localModel.info('embed').sizeMB} MB, first visit only)`);
    this.loadPanel = h('div', { class: 'mb-load' }, this.loadButton, this.loadNote);
    this.error = h('p', { class: 'mb-error', role: 'alert' });
    this.append(
      h('section', { 'aria-label': 'The pair' }, h('div', { class: 'mb-row' }, ...this.picks),
        h('label', { for: 'mb-reference' }, 'Reference, the written answer'), this.referenceBox,
        h('label', { for: 'mb-reply' }, 'Reply'), this.replyBox, this.noteLine),
      h('section', { 'aria-label': 'Scores' },
        h('p', { class: 'mb-note' }, 'Underlined: the words ROUGE-L counts, in both texts in the same order.'),
        this.shownReference, this.shownReply, this.scores, this.loadPanel, this.error));
    this.draw();
  }

  get value() { return this.pair ? JSON.stringify(this.pair) : undefined; }

  pick(p) {
    this.pair = { reply: p.reply, reference: p.reference };
    this.replyBox.value = p.reply;
    this.referenceBox.value = p.reference;
    this.changed();
  }

  changed() {
    window.LA.store.set(STORE, this.pair);
    this.draw();
    clearTimeout(this.wait);
    this.wait = setTimeout(() => this.dispatchEvent(new Event('input', { bubbles: true })), 250);
  }

  async load() {
    this.loadButton.disabled = true;
    this.error.textContent = '';
    try {
      await localModel.load('embed', { onProgress: (p) => { this.loadNote.textContent = p.text; } });
      this.loadNote.textContent = '';
      this.draw();
    } catch (e) {
      this.loadNote.textContent = '';
      this.error.textContent = e.message;
    } finally {
      this.loadButton.disabled = false;
    }
  }

  /** Fills the last bar, from the recording or from the model in the browser. */
  async drawCosine() {
    const { reply, reference } = this.pair;
    const mine = ++this.turn;
    const kept = recorded(reply, reference);
    const ready = localModel.isReady('embed');
    this.loadPanel.hidden = ready;
    if (kept != null) { this.setScore(3, kept, 'Recorded from all-MiniLM-L6-v2.'); return; }
    if (!words(reply).length || !words(reference).length) { this.setScore(3, null, 'Needs two texts.'); return; }
    if (!ready) { this.setScore(3, null, 'Not recorded for this pair. Load the model to compute it.'); return; }
    this.setScore(3, null, 'Computing…');
    try {
      for (const text of [reply, reference]) if (!this.vectors.has(text)) this.vectors.set(text, (await localModel.embed([text]))[0]);
      if (mine === this.turn) this.setScore(3, localModel.cosine(this.vectors.get(reply), this.vectors.get(reference)), 'Computed in your browser by all-MiniLM-L6-v2.');
    } catch (e) {
      if (mine === this.turn) this.setScore(3, null, `The model failed: ${e.message}`);
    }
  }

  setScore(i, value, note) {
    const row = this.scores.children[i];
    row.querySelector('i').style.width = `${100 * Math.max(0, Math.min(1, value ?? 0))}%`;
    row.querySelector('.mb-num').textContent = value == null ? '–' : value.toFixed(2);
    row.querySelector('.mb-note').textContent = note;
  }

  draw() {
    const { reply, reference } = this.pair;
    const preset = PAIRS.find((p) => p.reply === reply && p.reference === reference);
    this.picks.forEach((b, i) => b.setAttribute('aria-pressed', String(PAIRS[i] === preset)));
    this.noteLine.textContent = preset ? preset.note : 'Your own pair. You are the judge: is the reply right?';
    const a = words(reply);
    const b = words(reference);
    const lcs = common(a, b);
    this.shownReference.replaceChildren(h('span', {}, 'Reference: '), ...marked(reference, lcs.inB));
    this.shownReply.replaceChildren(h('span', {}, 'Reply: '), ...marked(reply, lcs.inA));
    if (!this.scores.children.length) {
      for (const name of ['Exact match', 'BLEU', 'ROUGE-L', 'Embeddings']) {
        this.scores.append(h('div', { class: 'mb-score' }, h('b', {}, name), h('div', { class: 'mb-bar', 'aria-hidden': 'true' }, h('i')), h('span', { class: 'mb-num' }), h('p', { class: 'mb-note' })));
      }
    }
    const same = exactMatch(reply, reference);
    this.setScore(0, Number(same), same ? 'The same text after cleaning.' : 'Not the same text.');
    const parts = [1, 2, 3, 4].map((n) => clipped(reply, reference, n));
    const zero = parts.findIndex((p) => !p.matching);
    this.setScore(1, bleu(reply, reference), zero < 0 ? `Matching: ${parts.map((p) => `${p.matching}/${p.all}`).join(', ')}.` : `Zero, because no ${zero ? `run of ${zero + 1} words` : 'word'} matches.`);
    this.setScore(2, rougeL(reply, reference), `${plural(lcs.size, 'word')} in common, of ${a.length} in the reply and ${b.length} in the reference.`);
    this.drawCosine();
  }
}

/* ---------- flow: bleu-by-hand ---------- */

const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const NAMES = ['1 word', '2 words', '3 words', '4 words'];

function bleuByHand(input) {
  const { reply, reference } = input ? JSON.parse(input) : PAIRS[0];
  const c = words(reply).length;
  const r = words(reference).length;
  if (!c || !r) throw Object.assign(new Error('Write a reply and a reference above first.'), { notReady: true });
  const parts = [1, 2, 3, 4].map((n) => clipped(reply, reference, n));
  const penalty = brevity(c, r);
  const score = bleu(reply, reference);
  const zero = parts.findIndex((p) => !p.matching);

  /** `done` rows are filled. `end`: 0 nothing, 1 the penalty, 2 the score. */
  const page = (done, end) => (layer, api) => {
    const chars = api.narrow ? 44 : 84;
    api.text('ref', 6, 18, cut(`Reference: ${reference}`, chars), { size: 13, muted: true, k: null });
    api.text('rep', 6, 40, cut(`Reply: ${reply}`, chars), { size: 13, k: null });
    const left = api.narrow ? 72 : 96;
    const width = api.W - left - (api.narrow ? 62 : 90);
    parts.forEach((p, i) => {
      const y = 66 + i * 50;
      const on = i === done - 1 && !end;
      api.text(`n-${i}`, 6, y + 17, NAMES[i], { size: 13.5, on, muted: i >= done, k: null });
      api.h('rect', { x: left, y, width, height: 24, rx: 5, fill: 'none', stroke: 'var(--line)' });
      if (i < done) {
        const share = p.all ? p.matching / p.all : 0;
        api.h('rect', { 'data-id': `bar-${i}`, x: left, y, width: Math.max(1, width * share), height: 24, rx: 5, fill: on ? 'var(--accent)' : 'var(--muted)', opacity: on ? 0.9 : 0.55 });
        api.text(`v-${i}`, api.W - 6, y + 17, `${p.matching}/${p.all}`, { size: 14, anchor: 'end', mono: true, on, k: null });
        if (on) api.text('eg', left, y + 40, p.shared.length ? cut(`such as “${p.shared.at(-1)}”`, api.narrow ? 34 : 66) : 'nothing in common', { size: 12, muted: true, k: null });
      }
    });
    if (end >= 1) api.text('pen', 6, 284, `penalty for length: ${penalty.toFixed(2)}`, { size: 14, on: end === 1, k: null });
    if (end >= 2) api.box('score', api.narrow ? 200 : 420, api.narrow ? 298 : 262, api.narrow ? 154 : 200, 42, `BLEU ${score.toFixed(2)}`, { on: true, k: null });
  };
  const steps = [{ caption: 'The reply is cut into runs of 1, 2, 3 and 4 words.', why: `${plural(c, 'word')} in the reply, ${r} in the reference. A number such as 9:00 is two words here.`, data: { reply_words: words(reply), reference_words: words(reference) }, render: page(0, 0) }];
  parts.forEach((p, i) => {
    const step = {
      caption: `Runs of ${NAMES[i]}: ${p.matching} of ${p.all} ${p.all === 1 ? 'is' : 'are'} in the reference.`,
      why: p.cut ? `Clipping took away ${plural(p.cut, 'repeat')}: a run counts at most as often as the reference has it.` : i === 0 ? 'Which words, in any order.' : p.matching ? 'Longer runs reward the same order.' : 'Not one run of this length matches.',
      data: { matching: p.matching, all: p.all, shared: p.shared.slice(0, 12) }, render: page(i + 1, 0),
    };
    if (i === 1 && p.all) step.ask = { q: `The reply has ${plural(p.all, 'pair')} of neighbouring words. How many are in the reference too?`, kind: 'number', accept: p.matching, reveal: `${p.matching} of ${p.all}. A changed word breaks the pair on each side of it.` };
    steps.push(step);
  });
  steps.push({ caption: c > r ? 'The reply is longer than the reference, so there is no penalty.' : c === r ? 'The same length, so there is no penalty.' : `The reply is shorter, so the score is multiplied by ${penalty.toFixed(2)}.`, why: `${c} words against ${r}. Without this, a reply of one safe word would be perfect.`, data: { c, r, penalty: Number(penalty.toFixed(4)) }, render: page(4, 1) });
  steps.push({
    caption: `BLEU is ${score.toFixed(2)}.`,
    why: zero >= 0 ? 'The four shares are multiplied, so one zero makes the whole score zero.' : `The fourth root of ${parts.map((p) => `${p.matching}/${p.all}`).join(' × ')}, times ${penalty.toFixed(2)}. Whether the reply is right was never asked.`,
    data: { bleu: Number(score.toFixed(4)) }, render: page(4, 2),
  });
  return { height: 344, steps };
}

if (!customElements.get('metric-bench')) customElements.define('metric-bench', MetricBench);
window.LA.flows.register('bleu-by-hand', bleuByHand);
