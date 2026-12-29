// "Sampling in depth" lesson: <word-dials> and the flow "dial-by-dial".
// A copy of code/_lib/word_dials.py: change both together. The model is a table of word counts, nothing is downloaded.
import { addStyle, flowTable, h, num } from './attention-logic.js';

const TEXT = ('the server is down . the team restarts the server . the server is up . the log is full . '
  + 'the disk is full . the team clears the disk . the server is fine .').split(' ');
export const WORDS = [...new Set(TEXT)].sort();
export const OFF = { repetition: 1, frequency: 0, presence: 0, temperature: 0, top_k: 0, top_p: 1, min_p: 0, seed: 0 };
const PROMPT = ['the'];
const LONG = 24;
const map = (scores, f) => Object.fromEntries(Object.entries(scores).map(([w, s]) => [w, f(w, s)]));
const best = (scores) => Math.max(...Object.values(scores));

export function nextScores(history) {
  const last = history[history.length - 1];
  return Object.fromEntries(WORDS.map((w) => {
    const count = TEXT.filter((x, i) => x === w && TEXT[i - 1] === last).length;
    return [w, Math.round(Math.log(count + 0.1) * 100) / 100];
  }));
}
export function probabilities(scores) {
  const top = best(scores);
  const total = Object.values(scores).reduce((sum, s) => sum + Math.exp(s - top), 0);
  return map(scores, (w, s) => Math.exp(s - top) / total);
}
export function dice(seed) {
  let state = (seed % 2147483646) + 1;
  const roll = () => { state = (state * 48271) % 2147483647; return state / 2147483647; };
  for (let i = 0; i < 5; i++) roll();
  return roll;
}
const ranked = (scores) => WORDS.slice().sort((a, b) => scores[b] - scores[a]);
const keepOnly = (scores, keep) => map(scores, (w, s) => (keep.includes(w) ? s : -Infinity));

export function cuts(scores, { top_k: k, top_p: p, min_p: m }) {
  let s = scores;
  if (k) s = keepOnly(s, ranked(s).slice(0, k));
  if (p < 1) {
    const probs = probabilities(s);
    const keep = [];
    let total = 0;
    for (const w of ranked(s)) { keep.push(w); total += probs[w]; if (total >= p) break; }
    s = keepOnly(s, keep);
  }
  if (m > 0) { const bar = best(s) + Math.log(m); s = map(s, (w, v) => (v >= bar ? v : -Infinity)); }
  return s;
}
/** Every stage for one new word. */
export function choose(prompt, written, set, roll) {
  const raw = nextScores([...prompt, ...written]);
  const seen = [...prompt, ...written];
  const times = (w) => written.filter((x) => x === w).length;
  const repeated = map(raw, (w, s) => (seen.includes(w) ? (s > 0 ? s / set.repetition : s * set.repetition) : s));
  const counted = map(repeated, (w, s) => s - set.frequency * times(w) - set.presence * (times(w) > 0));
  if (set.temperature === 0) return { raw, repeated, counted, word: ranked(counted)[0], times };
  const warm = map(counted, (w, s) => s / set.temperature);
  const left = cuts(warm, set);
  const probs = probabilities(left);
  const r = roll();
  let edge = 0;
  let word = ranked(left)[0];
  for (const w of WORDS) { edge += probs[w]; if (r < edge) { word = w; break; } }
  return { raw, repeated, counted, warm, left, probs, r, word, times };
}
export function write(prompt, n, settings) {
  const set = { ...OFF, ...settings };
  const roll = dice(set.seed);
  const written = [];
  const looks = [];
  for (let i = 0; i < n; i++) { const look = choose(prompt, written, set, roll); looks.push(look); written.push(look.word); }
  return { written, looks };
}

/* ---------- the board ---------- */

const DIALS = [
  ['repetition', 'Repetition penalty', 1, 3, 0.1], ['frequency', 'Frequency penalty', 0, 2, 0.1], ['presence', 'Presence penalty', 0, 2, 0.1],
  ['temperature', 'Temperature', 0, 2, 0.1], ['top_k', 'Top-k', 0, 13, 1], ['top_p', 'Top-p', 0.1, 1, 0.05], ['min_p', 'Min-p', 0, 0.9, 0.05], ['seed', 'Seed', 0, 20, 1],
];
const neutral = { repetition: 1, frequency: 0, presence: 0, temperature: 0, top_k: 0, top_p: 1, min_p: 0 };

class WordDials extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = { ...OFF };
    this.at = 0;
    this.classList.add('al-board');
    this.inputs = {};
    const dials = DIALS.map(([key, label, min, max, step]) => {
      const out = h('output', {});
      const input = h('input', { type: 'range', min, max, step, value: OFF[key], oninput: () => { this.setup[key] = Number(input.value); this.draw(); } });
      this.inputs[key] = { input, out };
      return h('label', {}, h('span', {}, label, ' ', out), input);
    });
    this.text = h('div', { class: 'wd-text', role: 'group', 'aria-label': 'The written words. Choose one to look at.' });
    this.facts = h('ul', { class: 'al-facts', role: 'status' });
    this.append(
      h('div', { class: 'wd-dials' }, ...dials),
      h('div', { class: 'al-buttons' }, h('button', { type: 'button', class: 'btn', onclick: () => { this.setup = { ...OFF }; this.at = 0; this.changed(); } }, 'Reset the dials')),
      h('p', { class: 'al-label' }, 'The text after “the”. Press a word to follow it in the player.'),
      this.text, this.facts,
    );
    this.draw();
  }

  get value() { return this.setup ? JSON.stringify({ set: this.setup, at: this.at }) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    for (const [key, { input, out }] of Object.entries(this.inputs)) {
      input.value = this.setup[key];
      const off = key in neutral && this.setup[key] === neutral[key];
      out.textContent = `${this.setup[key]}${off ? (key === 'temperature' ? ' (greedy)' : ' (off)') : ''}`;
    }
    const { written, looks } = write(PROMPT, LONG, this.setup);
    if (this.text.children.length !== written.length) {
      this.text.replaceChildren(...written.map((_, i) => h('button', { type: 'button', class: 'wd-word', onclick: () => { this.at = i; this.changed(); } })));
    }
    [...this.text.children].forEach((b, i) => { b.textContent = written[i]; b.setAttribute('aria-pressed', String(i === this.at)); });
    const look = looks[this.at];
    const could = look.probs ? Object.values(look.probs).filter((p) => p > 0).length : 1;
    this.facts.replaceChildren(
      h('li', {}, `Different words used: ${new Set(written).size} of ${WORDS.length}`),
      h('li', {}, `Word ${this.at + 1} is “${look.word}”. Words that could have been picked there: ${could}`),
    );
  }
}

/* ---------- flow: dial-by-dial ---------- */

function dialByDial(input) {
  const { set, at } = input ? JSON.parse(input) : { set: { ...OFF, frequency: 0.5 }, at: 12 };
  const { written, looks } = write(PROMPT, LONG, set);
  const look = looks[at];
  const before = written.slice(0, at);
  const last = [...PROMPT, ...before].pop();
  const names = ranked(look.raw).slice(0, 2);
  for (const w of [look.word, ...ranked(look.counted), ...WORDS]) if (names.length < 5 && !names.includes(w)) names.push(w);
  names.sort((a, b) => look.raw[b] - look.raw[a]);
  const cols = [{ id: 'word', head: 'word', w: 78 }, { id: 'raw', head: 'score', w: 66 }, { id: 'rep', head: 'rep.', w: 66 }, { id: 'cnt', head: 'counts', w: 66 }, { id: 'share', head: 'share', w: 74 }];
  const draw = (stage) => (layer, api) => {
    const rows = names.map((w) => ({
      word: w, raw: num(look.raw[w]), rep: stage > 1 ? num(look.repeated[w]) : null, cnt: stage > 2 ? num(look.counted[w]) : null,
      share: stage > 3 && look.probs ? (look.probs[w] ? `${(look.probs[w] * 100).toFixed(0)}%` : 'cut') : null,
      dim: stage === 5 && w !== look.word,
    }));
    const y = flowTable(api, { cols: cols.slice(0, stage > 3 && look.probs ? 5 : Math.min(stage, 3) + 1), rows, on: { 1: 'raw', 2: 'rep', 3: 'cnt', 4: 'share', 5: 'word' }[stage] });
    const left = api.narrow ? 6 : 40;
    api.text('after', left, y + 24, `after “${last}”, word ${at + 1}`, { muted: true, size: 14 });
    if (stage === 5) api.text('won', left, y + 48, look.r == null ? 'highest score wins, no dice' : `roll ${num(look.r, 3)} falls on “${look.word}”`, { size: 15 });
  };
  const winner = ranked(look.counted)[0];
  const steps = [
    { caption: `The model’s scores for the word after “${last}”.`, why: 'Five of the 13 words are shown. The dials have not touched anything yet.', render: draw(1), data: { 'written so far': before.join(' ') || '(nothing)' } },
    { caption: set.repetition === 1 ? 'Repetition penalty 1: nothing changes.' : `Repetition penalty ${set.repetition}: seen words lose, once each.`, why: 'Positive scores are divided, negative ones multiplied. The prompt counts as seen.', render: draw(2), data: { repetition: set.repetition } },
    { caption: set.frequency || set.presence ? `Minus ${set.frequency} per use, minus ${set.presence} for any use.` : 'Frequency and presence are 0: nothing changes.', why: 'Only the written words count here, not the prompt.', render: draw(3), data: { 'times used': Object.fromEntries(names.map((w) => [w, look.times(w)])) },
      ask: { q: 'Which word has the highest score after this stage?', kind: 'text', accept: WORDS.filter((w) => look.counted[w] === look.counted[winner]), reveal: `“${winner}”, with ${num(look.counted[winner])}.` } },
  ];
  if (look.probs) steps.push({ caption: `Temperature ${set.temperature}, then the cuts, then softmax.`, why: 'A cut word has the score minus infinity, so its share is 0.', render: draw(4), data: { 'top-k': set.top_k, 'top-p': set.top_p, 'min-p': set.min_p } });
  steps.push({ caption: `The word is “${look.word}”.`, why: look.probs ? 'One roll of this request’s own dice.' : 'Temperature 0 never rolls.', render: draw(5), data: { word: look.word } });
  return { height: 330, steps };
}

if (typeof document !== 'undefined') {
  addStyle();
  if (!document.getElementById('word-dials-css')) {
    document.head.append(h('style', { id: 'word-dials-css' }, `
word-dials .wd-dials { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: .5rem 1.5rem; margin-bottom: 1rem; }
word-dials .wd-dials label { font-size: .9375rem; }
word-dials .wd-text { display: flex; flex-wrap: wrap; gap: .25rem; margin-bottom: 1rem; }
word-dials .wd-word { min-height: 2.5rem; min-width: 2.25rem; padding: .25rem .5rem; border: 1px solid transparent; border-radius: 6px; background: transparent; color: var(--text); font: 500 1rem var(--mono); cursor: pointer; }
word-dials .wd-word:hover { border-color: var(--line); }
word-dials .wd-word[aria-pressed=true] { border-color: var(--accent); }`));
  }
  if (!customElements.get('word-dials')) customElements.define('word-dials', WordDials);
  window.LA.flows.register('dial-by-dial', dialByDial);
}
