// "RL basics 2" lesson: the <grid-game> and the flow "route-again".
// The map, the moves, the policy and the update are copied from code/_lib/grid_world.py and code/_lib/bandit.py.
// If those files change, change this copy too. Everything is computed here: no model, no recording.

/* ---------- port of bandit.py and grid_world.py ---------- */

class Dice {
  constructor(seed) { this.state = seed >>> 0; }
  random() {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = this.state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  below(n) { return Math.floor(this.random() * n); }
}
function pickBest(row, dice) {
  const top = Math.max(...row);
  const best = row.flatMap((v, a) => (v === top ? [a] : []));
  return best.length > 1 ? best[dice.below(best.length)] : best[0];
}
const epsilonGreedy = (row, epsilon, dice) => (dice.random() < epsilon ? dice.below(row.length) : pickBest(row, dice));

const MAP = ['.....', '.##..', '.X...', 'S..XG'];
const [ROWS, COLS] = [4, 5];
const MOVES = [[-1, 0], [0, 1], [1, 0], [0, -1]];
const NAMES = ['up', 'right', 'down', 'left'];
const START = 15; // a square is row * 5 + column
const LIMIT = 200;
const cell = (at) => MAP[Math.floor(at / COLS)][at % COLS];

function step(at, action) {
  const [r, c] = [Math.floor(at / COLS) + MOVES[action][0], (at % COLS) + MOVES[action][1]];
  const free = r >= 0 && r < ROWS && c >= 0 && c < COLS && MAP[r][c] !== '#';
  const after = free ? r * COLS + c : at;
  const reward = { G: 1, X: -1 }[cell(after)] ?? 0;
  return { after, reward, done: reward !== 0 };
}
const newTable = () => Array.from({ length: ROWS * COLS }, () => [0, 0, 0, 0]);
function learnMove(q, at, action, { after, reward, done }, gamma, size = 0.5) {
  const target = done ? reward : reward + gamma * Math.max(...q[after]);
  q[at][action] += size * (target - q[at][action]);
}
/** One game of the learner. Returns the moves as [square, action] and the last reward. */
function playGame(q, dice, gamma, epsilon = 0.1) {
  const moves = [];
  let at = START;
  let reward = 0;
  while (moves.length < LIMIT) {
    const action = epsilonGreedy(q[at], epsilon, dice);
    const result = step(at, action);
    learnMove(q, at, action, result, gamma);
    moves.push([at, action]);
    at = result.after;
    reward = result.reward;
    if (result.done) break;
  }
  return { moves, reward };
}

/** The same route without detours: whenever it returns to a square, the loop is cut out. */
function withoutLoops(moves) {
  const kept = [];
  for (const move of moves) {
    const seen = kept.findIndex(([at]) => at === move[0]);
    if (seen >= 0) kept.length = seen;
    kept.push(move);
  }
  return kept;
}

/* ---------- small helpers ---------- */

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
const s = (tag, attrs = {}, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};
const two = (x) => (Math.abs(x) < 0.005 ? '0' : x.toFixed(2));
const GLYPH = ['↑', '→', '↓', '←'];
const moveCount = (n) => `${n} ${n === 1 ? 'move' : 'moves'}`;

/* ---------- <grid-game> ---------- */

const CSS = `
grid-game { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
grid-game p { margin: 0; }
grid-game section { padding: var(--box); }
grid-game section + section { border-top: 1px solid var(--line); }
grid-game svg { display: block; width: 100%; max-width: 30rem; height: auto; }
grid-game .gg-cell { fill: var(--bg); stroke: var(--line); }
grid-game .gg-wall { fill: var(--line); stroke: var(--line); }
grid-game .gg-heat { fill: var(--ok); }
grid-game svg text { font: 500 13px var(--sans); fill: var(--text); text-anchor: middle; }
grid-game svg .gg-mark { font-size: 12px; fill: var(--muted); }
grid-game svg .gg-goal { font-size: 20px; fill: var(--ok); }
grid-game svg .gg-pit { font-size: 20px; fill: var(--bad); }
grid-game .gg-you { fill: none; stroke: var(--accent); stroke-width: 3; }
grid-game .gg-route { fill: none; stroke: var(--accent); stroke-width: 2.5; stroke-linejoin: round; stroke-dasharray: 5 4; }
grid-game .gg-buttons { display: flex; flex-wrap: wrap; gap: .6rem; align-items: end; margin-top: .9rem; }
grid-game .gg-pad .btn { min-width: 4.2rem; }
grid-game .gg-say { margin-top: .9rem; min-height: 3em; line-height: 1.5; }
grid-game label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; }`;
if (!document.getElementById('grid-game-css')) document.head.append(h('style', { id: 'grid-game-css' }, CSS));

class GridGame extends HTMLElement {
  connectedCallback() {
    if (this.table) return;
    const uid = `gg-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const button = (label, onclick, cls = 'btn') => h('button', { type: 'button', class: cls, onclick }, label);
    this.seedNo = 0;
    this.svg = s('svg', { viewBox: '0 0 360 290', role: 'img' });
    this.say = h('p', { class: 'gg-say', role: 'status' });
    this.gamma = h('select', { id: `${uid}-g`, onchange: () => { this.restart(); this.changed(`Gamma is now ${this.gamma.value}. The table is empty again.`); } },
      ...[['0.9', '0.9'], ['0.5', '0.5'], ['0', '0 (no future)']].map(([value, label]) => h('option', { value }, label)));
    const pad = h('div', { class: 'gg-buttons gg-pad', role: 'group', 'aria-label': 'Your move. The arrow keys work here too.' },
      ...[3, 0, 2, 1].map((a) => button(`${GLYPH[a]} ${NAMES[a]}`, () => this.byHand(a))));
    pad.addEventListener('keydown', (e) => {
      const action = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }[e.key];
      if (action != null) { e.preventDefault(); this.byHand(action); }
    });
    this.append(
      h('section', { 'aria-label': 'The map' }, this.svg, pad, this.say),
      h('section', { 'aria-label': 'The learner' },
        h('div', { class: 'gg-buttons', style: 'margin-top:0' },
          button('Learner: 1 game', () => this.games(1)), button('Learner: 50 games', () => this.games(50), 'btn primary'), button('Show its route', () => this.route())),
        h('div', { class: 'gg-buttons' },
          h('div', {}, h('label', { for: this.gamma.id }, 'Gamma: how much the future counts'), this.gamma),
          button('Start again, other seed', () => { this.seedNo += 1; this.restart(); this.changed(`Empty table, seed ${this.seedNo}.`); }, 'btn ghost'))));
    this.restart();
    this.say.textContent = 'You stand on S. Every number in the table is 0.';
    this.draw();
  }

  /** What the flow reads: the last route that reached the goal. */
  get value() { return this.table ? JSON.stringify({ won: this.won, gamma: Number(this.gamma.value) }) : undefined; }

  restart() {
    this.table = newTable();
    this.dice = new Dice(this.seedNo);
    this.at = START;
    this.mine = [];
    this.won = null;
    this.path = null;
    this.played = 0;
  }

  byHand(action) {
    this.path = null;
    const before = this.table[this.at][action];
    const result = step(this.at, action);
    learnMove(this.table, this.at, action, result, Number(this.gamma.value));
    const now = this.table[this.at][action];
    this.mine.push([this.at, action]);
    const learned = before === now ? 'Nothing learned: that number did not change.' : `That number went from ${two(before)} to ${two(now)}.`;
    this.at = result.after;
    let text = `${NAMES[action][0].toUpperCase()}${NAMES[action].slice(1)}. Reward ${result.reward}. ${learned}`;
    if (result.done) {
      text = `${result.reward > 0 ? `Goal, in ${moveCount(this.mine.length)}.` : 'A pit.'} ${learned} You are back on S.`;
      if (result.reward > 0) this.won = this.mine;
      this.mine = [];
      this.at = START;
      this.played += 1;
    }
    this.changed(text);
  }

  games(times) {
    this.path = null;
    this.at = START;
    this.mine = [];
    const lengths = [];
    let wins = 0;
    for (let i = 0; i < times; i++) {
      const { moves, reward } = playGame(this.table, this.dice, Number(this.gamma.value));
      lengths.push(moves.length);
      if (reward > 0) { wins += 1; this.won = moves; }
    }
    this.played += times;
    this.changed(times === 1 ? `${wins ? 'Goal' : lengths[0] === LIMIT ? 'Stopped at the limit' : 'A pit'}, after ${moveCount(lengths[0])}. Games so far: ${this.played}.`
      : `${wins} of ${times} games reached the goal. The last five took ${lengths.slice(-5).join(', ')} moves. Games so far: ${this.played}.`);
  }

  route() {
    const dice = new Dice(0);
    const path = [START];
    let result = { done: false };
    while (!result.done && path.length <= 30) {
      result = step(path.at(-1), pickBest(this.table[path.at(-1)], dice));
      path.push(result.after);
    }
    this.path = path;
    this.changed(result.reward > 0 ? `Always taking its best move, it reaches the goal in ${moveCount(path.length - 1)}.`
      : result.done ? 'Always taking its best move, it falls into a pit. It draws at random where its numbers are tied.' : 'Always taking its best move, it does not arrive within 30 moves.');
  }

  changed(text) {
    this.say.textContent = text;
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const [w, hh] = [70, 70];
    const xy = (at) => [5 + (at % COLS) * w, 5 + Math.floor(at / COLS) * hh];
    this.svg.replaceChildren();
    let known = 0;
    this.table.forEach((row, at) => {
      const [x, y] = xy(at);
      const kind = cell(at);
      const best = Math.max(...row);
      this.svg.append(s('rect', { class: kind === '#' ? 'gg-wall' : 'gg-cell', x, y, width: w - 4, height: hh - 4, rx: 6 }));
      if (kind === '#') return;
      if (kind === 'G' || kind === 'X') { this.svg.append(s('text', { class: kind === 'G' ? 'gg-goal' : 'gg-pit', x: x + 33, y: y + 40 }, kind)); return; }
      if (best > 0) {
        known += 1;
        this.svg.append(s('rect', { class: 'gg-heat', x, y, width: w - 4, height: hh - 4, rx: 6, opacity: (0.06 + 0.3 * best).toFixed(3) }));
        this.svg.append(s('text', { x: x + 33, y: y + 30 }, GLYPH[row.indexOf(best)]));
      }
      this.svg.append(s('text', { x: x + 33, y: y + 50 }, best > 0 && best < 0.005 ? '<0.01' : two(best)));
      if (kind === 'S') this.svg.append(s('text', { class: 'gg-mark', x: x + 12, y: y + 16 }, 'S'));
    });
    if (this.path) this.svg.append(s('polyline', { class: 'gg-route', points: this.path.map((at) => xy(at)).map(([x, y]) => `${x + 33},${y + 58}`).join(' ') }));
    const [x, y] = xy(this.at);
    this.svg.append(s('rect', { class: 'gg-you', x: x + 2, y: y + 2, width: w - 8, height: hh - 8, rx: 6 }));
    this.svg.setAttribute('aria-label', `A map of 4 rows and 5 columns. ${known} of 15 squares have a number above 0. You stand on row ${Math.floor(this.at / COLS) + 1}, column ${(this.at % COLS) + 1}.`);
  }
}

/* ---------- flow: route-again ---------- */

const SHOWN = 5; // the last squares before the goal
const WALKS = 4;

function routeAgain(input) {
  const state = input ? JSON.parse(input) : null;
  if (!state?.won) throw Object.assign(new Error('Reach the goal once on the map above, or press Learner: 50 games.'), { notReady: true });
  const { gamma } = state;
  const route = withoutLoops(state.won);
  const last = route.slice(-SHOWN);
  const skipped = route.length - last.length;
  const q = newTable();
  const values = () => last.map(([at, action]) => q[at][action]);
  const walkOnce = () => { for (const [at, action] of route) learnMove(q, at, action, step(at, action), gamma); };

  const scene = (now, before) => (layer, api) => {
    const [w, gap] = api.narrow ? [56, 7] : [108, 18];
    const y = 70;
    now.forEach((v, i) => {
      const x = 6 + i * (w + gap);
      const moved = before && v !== before[i];
      api.box(`sq-${i}`, x, y, w, 62, v ? v.toFixed(2) : '0', { on: moved, sub: NAMES[last[i][1]], k: 'values' });
    });
    const gx = 6 + last.length * (w + gap);
    api.box('goal', gx, y, api.narrow ? 32 : 60, 62, 'G', { k: null, cls: '' });
    api.text('before', 8, 32, skipped ? `${skipped} more ${skipped === 1 ? 'square' : 'squares'} before these` : 'the whole route', { muted: true, size: 13 });
    api.text('dir', 8, 164, 'you walk right. what is known moves left.', { muted: true, size: 13 });
  };

  const steps = [{
    caption: `The last ${last.length} squares of the route, which takes ${moveCount(route.length)}.`,
    why: `The table is empty. Gamma is ${gamma}.`, render: scene(values()), data: { values: values() },
  }];
  for (let n = 1; n <= WALKS; n++) {
    const before = values();
    walkOnce();
    const now = values();
    const awake = now.filter((v) => v > 0).length;
    steps.push({
      caption: `Walk ${n}. ${awake === 1 ? 'One square knows' : `${awake} squares know`} something.`,
      why: n === 1 ? 'Only the last move saw a reward: half way from 0 to 1.' : gamma === 0 ? 'With gamma 0 nothing is passed back.' : 'Each square moved half way towards its target.',
      render: scene(now, before), data: { values: now },
      ...(n === 2 ? { ask: { q: 'The same route once more. How many of these squares have a number above 0 now?', kind: 'number', accept: awake, reveal: gamma === 0 ? 'Still one. With gamma 0 the next square does not count.' : 'Two. The square before the last one now has a neighbour with a good number.' } } : {}),
    });
  }
  const before = values();
  for (let n = 0; n < 60; n++) walkOnce();
  steps.push({
    caption: 'After 64 walks the numbers stand still.',
    why: gamma === 0 ? 'Only the last move is ever paid.' : `Each one is ${gamma} times the one to its right.`,
    render: scene(values(), before), data: { values: values() },
  });
  return { height: 190, steps };
}

if (!customElements.get('grid-game')) customElements.define('grid-game', GridGame);
window.LA.flows.register('route-again', routeAgain);
