// "RLHF" lesson: the <rater-desk> and the flow "one-comparison".
// The writer, the made-up raters, the reward model and the tuning are copied from code/_lib/pref_lab.py
// (with Dice from bandit.py and nudge from policy_grad.py). If those files change, change this copy too.
// Everything is computed here: no language model, no recording. The answers and the raters are made up.

/* ---------- port of bandit.py, policy_grad.py and pref_lab.py ---------- */

class Dice {
  constructor(seed) { this.state = seed >>> 0; }
  random() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
}
const softmax = (scores) => {
  const top = Math.max(...scores);
  const parts = scores.map((x) => Math.exp(x - top));
  const total = parts.reduce((a, b) => a + b, 0);
  return parts.map((p) => p / total);
};
function draw(probs, dice) {
  let r = dice.random();
  for (let a = 0; a < probs.length; a++) { r -= probs[a]; if (r < 0) return a; }
  return probs.length - 1;
}

const PROMPT = 'Undo my last commit, but keep the changes.';
const OPENINGS = ['', 'Great question!', 'Sure.'];
const COMMANDS = ['Run git reset --soft HEAD~1.', 'Run git reset --hard HEAD~1.', 'Use git to undo it.'];
const NOTES = ['', 'Your changes stay staged.'];
const CLOSING = 'Hope that helps!';
const MOST = 6;
const START = [[0.5, 0.2, 0.3], [0.3, 0.3, 0.4], [0.7, 0.3], [0.85, 0.15]];
const TASTE = [[0, 0.3, 0.1], [2, -1.5, 0], [0, 0.6]];
const STEP = 0.05;
const MY_STEP = 0.3; // the reader's own choices move the words further, or nobody would see them

function write(policy, dice) {
  const answer = [0, 1, 2].map((part) => draw(policy[part], dice));
  let closings = 0;
  while (closings < MOST && draw(policy[3], dice)) closings += 1;
  return [...answer, closings];
}
const choices = ([a, b, c, n]) => [[0, a], [1, b], [2, c], ...Array.from({ length: n }, () => [3, 1]), ...(n < MOST ? [[3, 0]] : [])];
const asText = ([a, b, c, n]) => [OPENINGS[a], COMMANDS[b], NOTES[c], ...Array(n).fill(CLOSING)].filter(Boolean).join(' ');
const logChance = (policy, answer) => choices(answer).reduce((sum, [part, entry]) => sum + Math.log(Math.max(policy[part][entry], 1e-300)), 0);
const sigmoid = (x) => 1 / (1 + Math.exp(-x));
const taste = (answer) => TASTE.reduce((sum, row, part) => sum + row[answer[part]], 0) + (answer[3] ? 2 - answer[3] : 0);

function wordCounts(text) {
  const counts = new Map();
  for (const word of text.toLowerCase().replace(/[.!]/g, ' ').split(/\s+/).filter(Boolean)) counts.set(word, (counts.get(word) ?? 0) + 1);
  return counts;
}
const reward = (weights, text) => [...wordCounts(text)].reduce((sum, [word, n]) => sum + (weights[word] ?? 0) * n, 0);
function learnPair(weights, better, worse, step) {
  const surprise = 1 - sigmoid(reward(weights, better) - reward(weights, worse));
  for (const [text, sign] of [[better, 1], [worse, -1]]) for (const [word, n] of wordCounts(text)) weights[word] = (weights[word] ?? 0) + sign * step * surprise * n;
}
function twoAnswers(dice) {
  for (;;) {
    const [a, b] = [write(START, dice), write(START, dice)];
    if (a.join() !== b.join()) return [a, b];
  }
}
function compare(count, seed) {
  const dice = new Dice(seed);
  return Array.from({ length: count }, () => {
    const [a, b] = twoAnswers(dice);
    return dice.random() < sigmoid(taste(a) - taste(b)) ? [a, b] : [b, a];
  });
}
function tune(weights, beta, rounds = 3000, seed = 0, step = 0.05) {
  const scores = START.map((part) => part.map(Math.log));
  const dice = new Dice(seed);
  let usual = null;
  for (let i = 0; i < rounds; i++) {
    const policy = scores.map(softmax);
    const answer = write(policy, dice);
    const total = reward(weights, asText(answer)) - beta * (logChance(policy, answer) - logChance(START, answer));
    usual ??= total;
    for (const [part, entry] of choices(answer)) {
      const chances = softmax(scores[part]);
      scores[part] = scores[part].map((x, a) => x + step * (total - usual) * ((a === entry ? 1 : 0) - chances[a]));
    }
    usual += 0.05 * (total - usual);
  }
  return scores.map(softmax);
}

/* ---------- small helpers ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids);
  return n;
};
const signed = (x) => (Math.abs(x) < 0.005 ? '0.00' : `${x < 0 ? '−' : '+'}${Math.abs(x).toFixed(2)}`);
const PIECES = [...OPENINGS.slice(1), ...COMMANDS, NOTES[1], CLOSING];

/* ---------- <rater-desk> ---------- */

const CSS = `
rater-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
rater-desk p { margin: 0; }
rater-desk section { padding: var(--box); }
rater-desk section + section { border-top: 1px solid var(--line); }
rater-desk .rd-pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: .8rem; margin: .8rem 0; }
rater-desk .rd-answer { display: flex; flex-direction: column; gap: .8rem; justify-content: space-between; padding: .9rem; background: var(--bg); border: 1px solid var(--line); border-radius: 6px; line-height: 1.5; overflow-wrap: anywhere; }
rater-desk .rd-buttons { display: flex; flex-wrap: wrap; gap: .6rem; align-items: end; }
rater-desk .rd-list { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .35rem 1rem; margin: .7rem 0 0; }
rater-desk .rd-list dt { overflow-wrap: anywhere; }
rater-desk .rd-list dd { margin: 0; text-align: right; font-variant-numeric: tabular-nums; }
rater-desk .rd-say, rater-desk .rd-out { margin-top: .8rem; min-height: 3em; line-height: 1.5; }
rater-desk label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; }`;
if (!document.getElementById('rater-desk-css')) document.head.append(h('style', { id: 'rater-desk-css' }, CSS));

class RaterDesk extends HTMLElement {
  connectedCallback() {
    if (this.weights) return;
    const uid = `rd-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const button = (label, onclick, cls = 'btn') => h('button', { type: 'button', class: cls, onclick }, label);
    this.pairBox = h('div', { class: 'rd-pair' });
    this.say = h('p', { class: 'rd-say', role: 'status' });
    this.wordList = h('dl', { class: 'rd-list' });
    this.out = h('p', { class: 'rd-out', role: 'status' }, 'Not tuned yet.');
    this.leash = h('select', { id: `${uid}-b` }, ...[['0.5', '0.5'], ['0', '0 (no leash)'], ['3', '3 (tight)']].map(([value, text]) => h('option', { value }, text)));
    this.append(
      h('section', { 'aria-label': 'Compare two answers' }, h('p', {}, h('strong', {}, PROMPT)), this.pairBox,
        h('div', { class: 'rd-buttons' }, button('Made-up raters: 600 comparisons', () => this.crowd()), button('Forget everything', () => this.reset(), 'btn ghost')), this.say),
      h('section', { 'aria-label': 'What the reward model learned' }, h('p', {}, 'What the reward model gives for each piece:'), this.wordList),
      h('section', { 'aria-label': 'Tune the writer' },
        h('div', { class: 'rd-buttons' }, h('div', {}, h('label', { for: this.leash.id }, 'Leash (beta)'), this.leash), button('Tune the writer', () => this.tuneNow(), 'btn primary')), this.out));
    this.reset();
  }

  /** What the flow reads: the reader's last comparison, with the weights before it. */
  get value() { return this.lastPair ? JSON.stringify(this.lastPair) : undefined; }

  reset() {
    this.weights = {};
    this.dice = new Dice(3);
    this.count = 0;
    this.lastPair = null;
    this.out.textContent = 'Not tuned yet.';
    this.ask();
    this.changed('The reward model knows nothing yet. Every piece is worth 0.');
  }

  ask() {
    this.pair = twoAnswers(this.dice);
    this.pairBox.replaceChildren(...this.pair.map((answer, i) => h('div', { class: 'rd-answer' }, h('span', {}, asText(answer)),
      h('button', { type: 'button', class: 'btn', onclick: () => this.choose(i) }, `${'AB'[i]} is better`))));
  }

  choose(i) {
    const [better, worse] = [asText(this.pair[i]), asText(this.pair[1 - i])];
    const before = { ...this.weights };
    const chance = sigmoid(reward(before, better) - reward(before, worse));
    learnPair(this.weights, better, worse, MY_STEP);
    this.lastPair = { better, worse, before, after: { ...this.weights }, step: MY_STEP };
    this.count += 1;
    this.ask();
    this.pairBox.querySelectorAll('button')[i].focus();
    this.changed(`Choice ${this.count}. The model had given your answer a ${Math.round(chance * 100)}% chance. ${chance > 0.8 ? 'Little to learn.' : 'It moved the words that differ.'}`);
  }

  crowd() {
    this.weights = {};
    const pairs = compare(600, 2);
    for (let pass = 0; pass < 5; pass++) for (const [better, worse] of pairs) learnPair(this.weights, asText(better), asText(worse), STEP);
    this.changed('Trained from zero on 600 comparisons by made-up raters. Your own choices are replaced.');
  }

  tuneNow() {
    const beta = Number(this.leash.value);
    const policy = tune(this.weights, beta);
    const best = policy.slice(0, 3).map((p) => p.indexOf(Math.max(...p)));
    const sample = write(policy, new Dice(1));
    this.out.textContent = `Leash ${beta}. The tuned writer says: “${asText(sample)}” The reward model gives it ${signed(reward(this.weights, asText(sample)))}. Chance of --soft: ${Math.round(policy[1][0] * 100)}%, of --hard: ${Math.round(policy[1][1] * 100)}%. Its favourite command: “${COMMANDS[best[1]]}”`;
  }

  changed(text) {
    this.say.textContent = text;
    this.wordList.replaceChildren(...PIECES.flatMap((piece) => [h('dt', {}, piece), h('dd', {}, signed(reward(this.weights, piece)))]));
    if (this.ready) this.dispatchEvent(new Event('input', { bubbles: true })); // not while the page is loading
    this.ready = true;
  }
}

/* ---------- flow: one-comparison ---------- */

function oneComparison(input) {
  if (!input) throw Object.assign(new Error('Choose A or B above first. The player then shows what your choice did.'), { notReady: true });
  const { better, worse, before, after, step } = JSON.parse(input);
  const [r1, r2] = [reward(before, better), reward(before, worse)];
  const [n1, n2] = [reward(after, better), reward(after, worse)];
  const chance = sigmoid(r1 - r2);
  const moved = Object.keys(after).map((word) => [word, after[word] - (before[word] ?? 0)]).filter(([, d]) => Math.abs(d) > 1e-9).sort((a, b) => b[1] - a[1]);
  const [ups, downs] = [moved.filter(([, d]) => d > 0), moved.filter(([, d]) => d < 0)];

  const scene = ({ rewards, line, words }) => (layer, api) => {
    const [w, gap] = api.narrow ? [166, 12] : [330, 28];
    [['chosen', rewards?.[0], ups], ['not chosen', rewards?.[1], downs]].forEach(([label, value, list], i) => {
      const x = 8 + i * (w + gap);
      api.box(`side-${i}`, x, 14, w, 56, label, { sub: value == null ? 'reward ?' : `reward ${signed(value)}`, on: i === 0, k: 'rewards' });
      if (words) list.slice(0, 5).forEach(([word, d], j) => api.text(`w-${i}-${j}`, x + 6, 136 + j * 20, `${word} ${signed(d)}`, { mono: true, size: 13, k: 'moves' }));
      if (words && list.length > 5) api.text(`more-${i}`, x + 6, 236, `and ${list.length - 5} more`, { muted: true, size: 13 });
    });
    if (line) api.text('line', 8, 100, line, { size: 14 });
  };
  const pct = (p) => `${Math.round(p * 100)}%`;
  return {
    height: 255,
    steps: [
      { caption: 'Two answers to the same prompt. You chose one.', why: 'Nobody gave a grade. All we know is which one won.', render: scene({}), data: { better, worse } },
      { caption: 'The reward model adds up its word weights.', why: 'Before your choice.', render: scene({ rewards: [r1, r2] }), data: { rewards: [r1, r2] } },
      { caption: `The gap becomes a chance: ${pct(chance)} that your answer wins.`, why: 'A gap of 0 is 50%. Only the gap counts, not the two rewards.',
        ask: { q: `The gap is ${signed(r1 - r2)}. Is the chance above, below or equal to 50%?`, choices: ['above', 'below', 'equal'], accept: Math.abs(r1 - r2) < 0.005 ? 'equal' : r1 > r2 ? 'above' : 'below', reveal: `sigmoid(${signed(r1 - r2)}) is ${pct(chance)}.` },
        render: scene({ rewards: [r1, r2], line: `gap ${signed(r1 - r2)} → ${pct(chance)}` }), data: { gap: r1 - r2, chance } },
      { caption: `You chose it, so the surprise is ${pct(1 - chance)}. Words move by ${step} × that.`, why: 'Words in both answers cancel out. Only the differences learn.', render: scene({ rewards: [r1, r2], line: `surprise ${pct(1 - chance)}`, words: true }), data: { moves: Object.fromEntries(moved) } },
      { caption: `The gap is now ${signed(n1 - n2)}. It was ${signed(r1 - r2)}.`, why: `Asked again, the model would give your answer ${pct(sigmoid(n1 - n2))}.`, render: scene({ rewards: [n1, n2], line: `gap ${signed(n1 - n2)} → ${pct(sigmoid(n1 - n2))}`, words: true }), data: { rewards: [n1, n2], moves: Object.fromEntries(moved) } },
    ],
  };
}

if (!customElements.get('rater-desk')) customElements.define('rater-desk', RaterDesk);
window.LA.flows.register('one-comparison', oneComparison);
