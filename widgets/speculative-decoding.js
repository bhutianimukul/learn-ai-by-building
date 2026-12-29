// "Speculative decoding" lesson: <draft-bench> and the flow "guess-check-fix".
// A copy of code/_lib/draft_verify.py: change both together. Both models are count tables of made-up names (gpt-logic.js
// makes the same list as code/_lib/names_lab.py). Nothing is downloaded.
import { addStyle, flowTable, h, num } from './attention-logic.js';
import { SYMBOLS, TRAIN, dice } from './gpt-logic.js';

const ADD = { 1: 0.05, 3: 0.001 };
function countTable(context) {
  const table = {};
  for (const name of TRAIN) {
    const text = `${'.'.repeat(context)}${name}.`;
    for (let i = context; i < text.length; i++) {
      const row = (table[text.slice(i - context, i)] ??= {});
      row[text[i]] = (row[text[i]] ?? 0) + 1;
    }
  }
  return table;
}
const TABLES = { 1: countTable(1), 3: countTable(3) };
const cache = {};
function rowAfter(text, context) {
  const before = ('.'.repeat(context) + text.slice(text.lastIndexOf('.') + 1)).slice(-context);
  return (cache[`${context}${before}`] ??= (() => {
    const row = TABLES[context][before] ?? {};
    const total = Object.values(row).reduce((a, b) => a + b, 0) + ADD[context] * SYMBOLS.length;
    return Object.fromEntries(SYMBOLS.map((s) => [s, ((row[s] ?? 0) + ADD[context]) / total]));
  })());
}
export const targetProbs = (text) => rowAfter(text, 3);
const flat = Object.fromEntries(SYMBOLS.map((s) => [s, 1 / SYMBOLS.length]));
export const DRAFTS = { table: (text) => rowAfter(text, 1), blind: () => flat, itself: targetProbs };

function pick(probs, r) {
  let edge = 0;
  let best = SYMBOLS[0];
  for (const s of SYMBOLS) { edge += probs[s]; if (r < edge) return s; if (probs[s] > probs[best]) best = s; }
  return best;
}
export function leftover(p, q) {
  const rest = SYMBOLS.map((s) => Math.max(0, p[s] - q[s]));
  const total = rest.reduce((a, b) => a + b, 0);
  return Object.fromEntries(SYMBOLS.map((s, i) => [s, rest[i] / total]));
}
/** One pass of the target, with everything that was decided on the way. */
export function oneRound(text, k, roll, probs) {
  const guesses = [];
  let t = text;
  for (let i = 0; i < k; i++) {
    const q = probs(t);
    const x = pick(q, roll());
    const p = targetProbs(t);
    guesses.push({ x, q: q[x], row: q, p, chance: Math.min(1, p[x] / q[x]) });
    t += x;
  }
  let out = '';
  for (const g of guesses) {
    g.roll = roll();
    if (g.roll >= g.chance) { const last = pick(leftover(g.p, g.row), roll()); return { text, guesses, kept: out, last, bonus: false }; }
    out += g.x;
  }
  return { text, guesses, kept: out, last: pick(targetProbs(text + out), roll()), bonus: true };
}
export function speculate(text, n, k, roll, probs) {
  const rounds = [];
  let made = '';
  while (made.length < n) { const r = oneRound(text + made, k, roll, probs); rounds.push(r); made += r.kept + r.last; }
  return { made, rounds };
}

/* ---------- the board ---------- */

const START = { who: 'table', k: 4, cost: 0.05, seed: 1, at: 1 };
const LONG = 60;

class DraftBench extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = { ...START };
    this.classList.add('al-board');
    this.whoButtons = [['table', 'Last letter only'], ['blind', 'Blind guesses'], ['itself', 'The target itself']].map(([who, label]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.setup.who = who; this.changed(); } }, label);
      return { who, b };
    });
    this.sliders = [['k', 'Guesses per round', 1, 6, 1], ['cost', 'Price of one guess, in target passes', 0, 0.5, 0.05], ['seed', 'Seed', 1, 20, 1]].map(([key, label, min, max, step]) => {
      const out = h('output', {});
      const input = h('input', { type: 'range', min, max, step, value: START[key], oninput: () => { this.setup[key] = Number(input.value); this.draw(); } });
      return { key, input, out, row: h('label', { class: 'db-dial' }, h('span', {}, label, ' ', out), input) };
    });
    this.stream = h('div', { class: 'db-stream', role: 'group', 'aria-label': 'One button per target pass. Choose one to look at.' });
    this.facts = h('ul', { class: 'al-facts', role: 'status' });
    this.append(
      h('p', { class: 'al-label' }, 'Who guesses?'),
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'Who guesses?' }, ...this.whoButtons.map(({ b }) => b)),
      ...this.sliders.map(({ row }) => row),
      h('p', { class: 'al-label' }, 'Each box is one pass of the target. Plain letters were guessed. The underlined one came from the target.'),
      this.stream, this.facts,
    );
    this.draw();
  }

  get value() { return this.setup ? JSON.stringify(this.setup) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { who, k, cost, seed } = this.setup;
    this.whoButtons.forEach(({ who: w, b }) => b.setAttribute('aria-pressed', String(w === who)));
    this.sliders.forEach(({ key, input, out }) => { input.value = this.setup[key]; out.textContent = String(this.setup[key]); });
    const { rounds } = speculate('.', LONG, k, dice(seed), DRAFTS[who]);
    this.setup.at = Math.min(this.setup.at, rounds.length - 1);
    this.stream.replaceChildren(...rounds.map((r, i) => h('button', {
      type: 'button', class: 'db-round', 'aria-pressed': String(i === this.setup.at), 'aria-label': `Pass ${i + 1}: guessed ${r.kept || 'nothing kept'}, target added ${r.last}`,
      onclick: () => { this.setup.at = i; this.changed(); this.stream.children[i]?.focus?.(); },
    }, r.kept, h('u', {}, r.last))));
    // measured over a longer text, so that the number is not luck
    const long = speculate('.', 3000, k, dice(seed), DRAFTS[who]);
    const each = long.made.length / long.rounds.length;
    this.facts.replaceChildren(
      h('li', {}, `Letters per target pass, over ${long.made.length.toLocaleString('en')} letters: ${each.toFixed(2)}`),
      h('li', {}, `Time of one round: 1 + ${k} × ${cost} = ${num(1 + k * cost)} passes`),
      h('li', {}, `Speed against plain decoding: ${(each / (1 + k * cost)).toFixed(2)} times`),
    );
  }
}

/* ---------- flow: guess-check-fix ---------- */

const pct = (x) => (x > 0 && x < 0.005 ? '<.01' : x.toFixed(2));

function guessCheckFix(input) {
  const { who, k, seed, at } = input ? JSON.parse(input) : START;
  const { rounds } = speculate('.', LONG, k, dice(seed), DRAFTS[who]);
  const r = rounds[Math.min(at, rounds.length - 1)];
  const judged = r.guesses.filter((g) => g.roll != null);
  const name = r.text.slice(r.text.lastIndexOf('.') + 1);
  const cols = [{ id: 'word', head: 'guess', w: 62 }, { id: 'q', head: 'draft', w: 68 }, { id: 'p', head: 'target', w: 68 }, { id: 'chance', head: 'chance', w: 74 }, { id: 'roll', head: 'roll', w: 72 }];
  const draw = (stage) => (layer, api) => {
    const rows = r.guesses.map((g, i) => {
      const out = i >= judged.length;
      return { word: g.x, q: pct(g.q), p: stage > 1 ? pct(g.p[g.x]) : null, chance: stage > 2 ? pct(g.chance) : null, roll: stage > 3 && !out ? pct(g.roll) : null, dim: stage > 3 && i >= r.kept.length };
    });
    const y = flowTable(api, { cols: cols.slice(0, [0, 2, 3, 4, 5, 5][stage]), rows, on: { 1: 'word', 2: 'p', 3: 'chance', 4: 'roll', 5: 'word' }[stage] });
    const left = api.narrow ? 6 : 40;
    if (stage === 5) {
      api.box('kept', left, y + 14, 150, 40, r.kept ? `kept: ${r.kept}` : 'kept: nothing', { mono: true, size: 14, k: null });
      api.box('last', left + 160, y + 14, 180, 40, `target adds: ${r.last}`, { mono: true, on: true, size: 14, k: null });
    }
  };
  const kept = r.kept.length;
  const steps = [
    { caption: `The draft model guesses ${k} ${k === 1 ? 'letter' : 'letters'}, one by one.`, why: name ? `The name so far: “${name}”.` : 'A new name starts here.', render: draw(1), data: { 'name so far': name || '(new)' } },
    { caption: 'One pass of the target gives its own probabilities for all.', why: `${k + 1} rows from one pass: one before each guess and one after the last.`, render: draw(2), data: { 'target passes': 1 } },
    { caption: 'Chance to be kept: target ÷ draft, at most 1.', why: 'Each row takes the guesses above it as given.', render: draw(3), data: { chances: r.guesses.map((g) => pct(g.chance)) } },
    { caption: kept === k ? 'Every roll is below its chance: all are kept.' : `The roll for “${r.guesses[kept].x}” is not below its chance: refused.`, why: 'A guess after a refused one belongs to a text that does not exist.', render: draw(4), data: { rolls: judged.map((g) => pct(g.roll)) },
      ask: { q: `How many of the ${k} guesses are kept?`, kind: 'number', accept: kept, reveal: `${kept}. The first refused guess ends the round.` } },
    { caption: `${kept + 1} ${kept ? 'letters' : 'letter'} from one pass: “${r.kept}${r.last}”.`, why: r.bonus ? 'All were kept, so the target’s last row gives one more letter for free.' : 'The replacement is drawn from what the draft left over: target minus draft.', render: draw(5), data: { 'new letters': r.kept + r.last } },
  ];
  return { height: Math.max(280, 44 + k * 42 + 70), steps };
}

if (typeof document !== 'undefined') {
  addStyle();
  if (!document.getElementById('draft-bench-css')) {
    document.head.append(h('style', { id: 'draft-bench-css' }, `
draft-bench .db-dial { display: block; margin-bottom: .5rem; font-size: .9375rem; }
draft-bench .db-stream { display: flex; flex-wrap: wrap; gap: .375rem; margin: 0 0 1rem; }
draft-bench .db-round { min-height: 2.5rem; min-width: 2.5rem; padding: .25rem .5rem; border: 1px solid var(--line); border-radius: 6px; background: transparent; color: var(--text); font: 500 1rem var(--mono); cursor: pointer; }
draft-bench .db-round u { text-decoration-thickness: 2px; text-underline-offset: 4px; font-weight: 700; }
draft-bench .db-round[aria-pressed=true] { border-color: var(--accent); }`));
  }
  if (!customElements.get('draft-bench')) customElements.define('draft-bench', DraftBench);
  window.LA.flows.register('guess-check-fix', guessCheckFix);
}
