// "Arenas and Elo": the <vote-ring> and the flow "one-vote".
// VOTES, expected, runElo, connected and fit are ports of code/_lib/arena_votes.py. If that file changes, change this copy.
// The models and the first 24 votes are invented. Every rating on screen is computed from the votes in the box.

/* ---------- the votes (copied) ---------- */

export const NAMES = ['Ash', 'Birch', 'Cedar', 'Elm'];
const LOG = `Birch Ash 0 | Birch Elm 0 | Birch Ash 0 | Birch Cedar 0 | Cedar Ash 0 | Cedar Birch 0 | Elm Ash 0 | Cedar Ash 0
| Elm Cedar 1 | Birch Elm 1 | Birch Elm 1 | Ash Cedar 1 | Cedar Elm 1 | Ash Birch 0.5 | Birch Cedar 1 | Ash Elm 1
| Elm Ash 0 | Birch Elm 1 | Birch Cedar 1 | Birch Ash 1 | Cedar Elm 1 | Cedar Elm 0.5 | Ash Elm 0 | Cedar Ash 1`;
export const VOTES = LOG.split('|').map((v) => { const [a, b, s] = v.trim().split(/\s+/); return [a, b, Number(s)]; });

/* ---------- the arithmetic ---------- */

export const expected = (ra, rb) => 1 / (1 + 10 ** ((rb - ra) / 400));

export function runElo(votes, k = 32, names = NAMES) {
  const ratings = Object.fromEntries(names.map((n) => [n, 1000]));
  for (const [a, b, score] of votes) {
    const points = k * (score - expected(ratings[a], ratings[b]));
    ratings[a] += points;
    ratings[b] -= points;
  }
  return ratings;
}

/** Can every model reach every other through "took points from"? If not, some rating runs to infinity. */
export function connected(votes, names = NAMES) {
  const beats = Object.fromEntries(names.map((n) => [n, new Set()]));
  for (const [a, b, s] of votes) { if (s > 0) beats[a].add(b); if (s < 1) beats[b].add(a); }
  return names.every((n) => {
    const seen = new Set([n]);
    const todo = [n];
    while (todo.length) for (const m of beats[todo.pop()]) if (!seen.has(m)) { seen.add(m); todo.push(m); }
    return seen.size === names.length;
  });
}

/** Bradley-Terry: one set of ratings for all votes at once, average 1000. null when no finite answer exists. */
export function fit(votes, names = NAMES) {
  if (!connected(votes, names)) return null;
  const n = names.length;
  const at = Object.fromEntries(names.map((name, i) => [name, i]));
  const points = Array(n).fill(0);
  const met = names.map(() => Array(n).fill(0));
  for (const [a, b, s] of votes) {
    points[at[a]] += s; points[at[b]] += 1 - s;
    met[at[a]][at[b]] += 1; met[at[b]][at[a]] += 1;
  }
  let strength = Array(n).fill(1);
  for (let round = 0; round < 2000; round++) {
    let next = strength.map((mine, i) => points[i] / strength.reduce((sum, other, j) => (i === j ? sum : sum + met[i][j] / (mine + other)), 0));
    const middle = next.reduce((product, x) => product * x ** (1 / n), 1);
    next = next.map((x) => x / middle);
    const change = Math.max(...next.map((x, i) => Math.abs(x / strength[i] - 1)));
    strength = next;
    if (change < 1e-9) break;
  }
  return Object.fromEntries(names.map((name, i) => [name, 1000 + 400 * Math.log10(strength[i])]));
}

/** One fixed shuffle, so that the same votes always give the same picture. */
export function inOrder(votes, order) {
  if (order === 'reversed') return [...votes].reverse();
  if (order === 'mixed') return votes.map((v, i) => [(i * 7919 + 13) % 101, i, v]).sort((x, y) => x[0] - y[0] || x[1] - y[1]).map((row) => row[2]);
  return votes;
}

const leader = (ratings) => NAMES.reduce((best, n) => (ratings[n] > ratings[best] + 1e-9 ? n : best));

/* ---------- small helpers ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v === true) node.setAttribute(k, '');
    else if (v != null && v !== false) node.setAttribute(k, v);
  }
  node.append(...kids.filter((x) => x != null));
  return node;
};
const whole = (x) => String(Math.round(x));
const percent = (x) => `${Math.round(100 * x)}%`;
const spoken = ([a, b, s]) => (s === 0.5 ? `${a} and ${b} tie` : s ? `${a} beats ${b}` : `${b} beats ${a}`);

/* ---------- <vote-ring> ---------- */

const CSS = `
.part > vote-ring { max-width: var(--wide); clear: right; }
vote-ring { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
vote-ring section { padding: var(--box); }
vote-ring section + section { border-top: 1px solid var(--line); }
.part vote-ring h4 { margin: 0 0 .7rem; }
vote-ring p { margin: 0; }
vote-ring .vr-row { display: flex; flex-wrap: wrap; align-items: end; gap: .6rem .8rem; }
vote-ring .vr-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
vote-ring .vr-groups { display: flex; flex-wrap: wrap; gap: 1rem 2rem; margin-bottom: 1.1rem; }
vote-ring .vr-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
vote-ring select { min-width: 7rem; }
vote-ring .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
vote-ring .vr-note { color: var(--muted); font-size: .875rem; line-height: 1.55; }
vote-ring .vr-say { min-height: 1.6em; margin: .8rem 0 0; line-height: 1.6; }
vote-ring .vr-line { display: grid; grid-template-columns: 4rem minmax(0, 1fr) 4rem 5rem 5.5rem; gap: .2rem .8rem; align-items: center; padding: .45rem 0; }
vote-ring .vr-line + .vr-line { border-top: 1px solid var(--line); }
vote-ring .vr-head { color: var(--muted); font-size: .8125rem; line-height: 1.35; }
vote-ring .vr-num { text-align: right; font: 400 .9375rem/1.5 var(--mono); }
vote-ring .vr-head .vr-num { font: inherit; }
vote-ring .vr-track { position: relative; height: 1.5rem; }
vote-ring .vr-track::before { content: ""; position: absolute; inset: 50% 0 auto; border-top: 1px solid var(--line); }
vote-ring .vr-dot { position: absolute; top: 50%; width: .8rem; height: .8rem; margin: -.4rem 0 0 -.4rem; border-radius: 50%; transition: left .35s ease; }
vote-ring .vr-dot.elo { background: var(--accent); }
vote-ring .vr-dot.all { width: 1.15rem; height: 1.15rem; margin: -.575rem 0 0 -.575rem; border: 2px solid var(--text); }
vote-ring .vr-key { display: flex; flex-wrap: wrap; gap: .2rem 1.2rem; margin: 0 0 .5rem; }
vote-ring .vr-key span::before { content: ""; display: inline-block; width: .7rem; height: .7rem; margin-right: .45rem; border-radius: 50%; vertical-align: -.05rem; }
vote-ring .vr-key .elo::before { background: var(--accent); }
vote-ring .vr-key .all::before { box-sizing: border-box; border: 2px solid var(--text); }
@container (max-width: 520px) {
  vote-ring .vr-line { grid-template-columns: minmax(0, 1fr) 3.2rem 4rem 4.6rem; gap: .1rem .5rem; }
  vote-ring .vr-track { grid-column: 1 / -1; order: 1; margin: 0 .6rem; }
  vote-ring .vr-head .vr-track { display: none; }
}
@media (prefers-reduced-motion: reduce) { vote-ring .vr-dot { transition: none; } }
.ov-line { stroke: var(--line); stroke-width: 2; } .ov-share { fill: var(--muted); opacity: .45; } .ov-gap { fill: var(--accent); }
.ft.ov-up { fill: var(--ok); } .ft.ov-down { fill: var(--bad); }`;
if (!document.getElementById('vote-ring-css')) document.head.append(h('style', { id: 'vote-ring-css' }, CSS));

class VoteRing extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = { votes: VOTES.map((v) => [...v]), order: 'cast', k: 32 };
    this.toggles = [];
    const uid = `vr-${Math.random().toString(36).slice(2, 7)}`;
    const picker = (key, label, start) => {
      const select = h('select', { id: `${uid}-${key}`, onchange: () => this.names() }, ...NAMES.map((n) => h('option', { value: n }, n)));
      select.value = start;
      this[key] = select;
      return h('div', {}, h('label', { class: 'vr-label', for: select.id }, label), select);
    };
    const group = (label, field, options) => h('div', {}, h('span', { class: 'vr-label' }, label),
      h('div', { class: 'vr-buttons', role: 'group', 'aria-label': label }, ...options.map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.say.textContent = ''; this.changed(); } }, text);
        this.toggles.push(() => b.setAttribute('aria-pressed', String(this.state[field] === value)));
        return b;
      })));
    const vote = (score) => h('button', { type: 'button', class: 'btn', onclick: () => this.cast(score) });
    this.leftWins = vote(1);
    this.tie = vote(0.5);
    this.tie.textContent = 'Tie';
    this.rightWins = vote(0);
    this.say = h('p', { class: 'vr-say', role: 'status' });
    this.undo = h('button', { type: 'button', class: 'btn ghost', onclick: () => this.drop() }, 'Undo the last vote');
    this.board = h('div');
    this.verdict = h('p', { class: 'vr-say' });
    const pickers = [picker('leftPick', 'Left answer', 'Elm'), picker('rightPick', 'Right answer', 'Ash')];
    this.append(
      h('section', { 'aria-label': 'Cast a vote' },
        h('h4', {}, 'Cast a vote'),
        h('div', { class: 'vr-row' }, ...pickers, h('div', { class: 'vr-buttons', role: 'group', 'aria-label': 'Your vote' }, this.leftWins, this.tie, this.rightWins)),
        this.say,
        h('div', { class: 'vr-buttons', style: 'margin-top:.6rem' }, this.undo,
          h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = { votes: VOTES.map((v) => [...v]), order: 'cast', k: 32 }; this.say.textContent = 'Back to our 24 votes.'; this.changed(); } }, 'Reset'))),
      h('section', { 'aria-label': 'The ratings' },
        h('div', { class: 'vr-groups' },
          group('Read the votes', 'order', [['cast', 'as cast'], ['reversed', 'backwards'], ['mixed', 'mixed']]),
          group('K, the size of a step', 'k', [[8, '8'], [32, '32'], [64, '64']])),
        h('p', { class: 'vr-note vr-key' }, h('span', { class: 'elo' }, 'Elo, vote by vote'), h('span', { class: 'all' }, 'all votes at once')),
        this.board, this.verdict));
    this.names();
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  names() {
    const [a, b] = [this.leftPick.value, this.rightPick.value];
    this.leftWins.textContent = `${a} wins`;
    this.rightWins.textContent = `${b} wins`;
    for (const b_ of [this.leftWins, this.tie, this.rightWins]) b_.disabled = a === b;
    if (a === b) this.say.textContent = 'Pick two different models.';
    else if (this.say.textContent === 'Pick two different models.') this.say.textContent = '';
  }

  cast(score) {
    const vote = [this.leftPick.value, this.rightPick.value, score];
    this.state.votes.push(vote);
    this.say.textContent = `Vote ${this.state.votes.length}: ${spoken(vote)}.`;
    this.changed();
  }

  drop() {
    const vote = this.state.votes.pop();
    if (vote) this.say.textContent = `Taken back: ${spoken(vote)}. ${this.state.votes.length} votes left.`;
    this.changed();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { votes, order, k } = this.state;
    this.toggles.forEach((f) => f());
    this.undo.disabled = !votes.length;
    const elo = runElo(inOrder(votes, order), k);
    const all = fit(votes);
    const record = Object.fromEntries(NAMES.map((n) => [n, [0, 0, 0]]));
    for (const [a, b, s] of votes) { record[a][s === 1 ? 0 : s ? 1 : 2] += 1; record[b][s === 0 ? 0 : s < 1 ? 1 : 2] += 1; }
    const every = [...Object.values(elo), ...(all ? Object.values(all) : [])];
    const low = Math.min(850, ...every) - 15;
    const high = Math.max(1150, ...every) + 15;
    const at = (r) => `left:${((100 * (r - low)) / (high - low)).toFixed(2)}%`;
    const line = (cells, head) => h('div', { class: `vr-line${head ? ' vr-head' : ''}`, role: 'row' }, ...cells);
    const cell = (text, cls = 'vr-num', role = 'cell') => h('span', { class: cls, role }, text);
    this.board.setAttribute('role', 'table');
    this.board.setAttribute('aria-label', `Ratings after ${votes.length} votes`);
    this.board.replaceChildren(
      line([cell('Model', '', 'columnheader'), h('span', { class: 'vr-track', style: 'visibility:hidden', role: 'columnheader' }, 'Position'), cell('Elo', 'vr-num', 'columnheader'), cell('At once', 'vr-num', 'columnheader'), cell('W–T–L', 'vr-num', 'columnheader')], true),
      ...[...NAMES].sort((x, y) => elo[y] - elo[x]).map((n) => line([
        cell(n, '', 'rowheader'),
        h('span', { class: 'vr-track', role: 'cell', 'aria-label': 'position on the scale' }, all ? h('i', { class: 'vr-dot all', style: at(all[n]) }) : null, h('i', { class: 'vr-dot elo', style: at(elo[n]) })),
        cell(whole(elo[n])), cell(all ? whole(all[n]) : '–'), cell(record[n].join('–')),
      ])));
    this.verdict.textContent = !votes.length ? 'No votes yet. Everybody starts at 1000.'
      : !all ? 'All at once has no finite answer yet: some model has never taken a point from the others, or never lost one.'
        : leader(elo) === leader(all) ? `${leader(elo)} leads both ways.` : `Elo puts ${leader(elo)} first. All votes at once put ${leader(all)} first.`;
  }
}

/* ---------- flow: one-vote ---------- */

export function oneVote(input) {
  const state = input ? JSON.parse(input) : { votes: VOTES, order: 'cast', k: 32 };
  const { k } = state;
  const votes = inOrder(state.votes, state.order);
  if (!votes.length) throw new Error('There is no vote to follow. Cast one above.');
  const last = votes.at(-1);
  const before = runElo(votes.slice(0, -1), k);
  const [a, b, score] = last;
  const [ra, rb] = [before[a], before[b]];
  const share = expected(ra, rb);
  const surprise = score - share;
  const points = k * surprise;
  const signed = (x) => `${x < 0 ? '−' : '+'}${Math.abs(x).toFixed(1)}`;
  const result = score === 0.5 ? '0.5, a tie' : `${score}, ${score ? 'a win' : 'a loss'}`;

  const pair = (layer, api, { after = false, moves = false } = {}) => {
    const w = api.narrow ? 150 : 200;
    const [xa, xb] = [api.narrow ? 14 : 100, api.W - w - (api.narrow ? 14 : 100)];
    api.box('left', xa, 24, w, 62, a, { sub: whole(after ? ra + points : ra), on: true, k: 'left' });
    api.box('right', xb, 24, w, 62, b, { sub: whole(after ? rb - points : rb), k: 'right' });
    if (moves) {
      api.text('move-a', xa + w / 2, 110, signed(points), { anchor: 'middle', cls: points >= 0 ? 'ov-up' : 'ov-down' });
      api.text('move-b', xb + w / 2, 110, signed(-points), { anchor: 'middle', cls: points > 0 ? 'ov-down' : 'ov-up' });
    }
  };
  const bar = (api, { real = false } = {}) => {
    const [x0, wide, y] = [api.narrow ? 20 : 110, api.narrow ? 320 : 500, 150];
    api.h('rect', { 'data-id': 'share', class: 'ov-share', x: x0, y, width: Math.max(2, wide * share), height: 20, rx: 3 });
    api.h('line', { 'data-id': 'scale', class: 'ov-line', x1: x0, x2: x0 + wide, y1: y + 26, y2: y + 26 });
    api.text('zero', x0, y + 46, '0', { muted: true, anchor: 'middle' });
    api.text('one', x0 + wide, y + 46, '1', { muted: true, anchor: 'middle' });
    api.text('share-name', x0, y - 10, `expected for ${a}: ${share.toFixed(2)}`, {});
    if (real) {
      const [from, to] = [Math.min(share, score), Math.max(share, score)];
      api.h('rect', { 'data-id': 'gap', class: 'ov-gap', x: x0 + wide * from, y: y + 4, width: Math.max(2, wide * (to - from)), height: 12, rx: 2 });
      api.text('gap-name', x0 + wide / 2, y + 74, `surprise ${signed(surprise).slice(0, 1)}${Math.abs(surprise).toFixed(2)}`, { anchor: 'middle', on: true });
    }
  };
  const gap = Math.round(Math.abs(ra - rb));
  return {
    height: 240,
    steps: [
      { caption: `Before this vote: ${a} ${whole(ra)}, ${b} ${whole(rb)}.`, why: `It is the last of ${votes.length} votes, read ${state.order === 'cast' ? 'as cast' : state.order === 'reversed' ? 'backwards' : 'mixed'}.`, render: (layer, api) => pair(layer, api), data: { left: `${a}: ${ra.toFixed(1)}`, right: `${b}: ${rb.toFixed(1)}` } },
      { caption: `A gap of ${gap} points means ${a} should win ${percent(share)} of such battles.`, render: (layer, api) => { pair(layer, api); bar(api); }, data: { left: `${a}: ${ra.toFixed(1)}`, right: `${b}: ${rb.toFixed(1)}`, expected: share.toFixed(3) },
        ask: { q: `${gap < 1 ? 'The ratings are equal' : `${ra > rb ? a : b} is ahead by ${gap}`}. Should ${a} win more than half of its battles with ${b}?`, choices: ['more than half', 'about half', 'less than half'], accept: Math.abs(share - 0.5) < 0.005 ? 'about half' : share > 0.5 ? 'more than half' : 'less than half', reveal: `The expected share is ${share.toFixed(2)}.` } },
      { caption: `The voter decides. ${spoken(last)}. ${a} scores ${result}.`, why: `The surprise is the score minus the expected share: ${score} − ${share.toFixed(2)}.`, render: (layer, api) => { pair(layer, api); bar(api, { real: true }); }, data: { score, surprise: surprise.toFixed(3) } },
      { caption: `K × surprise = ${k} × ${surprise.toFixed(2).replace('-', '−')} = ${signed(points)} points for ${a}.`, why: `${b} moves by the same amount the other way.`, render: (layer, api) => { pair(layer, api, { after: true, moves: true }); }, data: { left: `${a}: ${(ra + points).toFixed(1)}`, right: `${b}: ${(rb - points).toFixed(1)}`, points: points.toFixed(2) },
        ask: { q: `K is ${k}. By how many points does ${a} move? Round to a whole number, with a minus sign for a loss.`, kind: 'number', accept: Math.round(points), tolerance: 1, reveal: `${k} × ${surprise.toFixed(2)} = ${points.toFixed(1)}.` } },
      { caption: 'Points only change hands. The sum of all ratings stays the same.', why: 'So a rating means nothing alone. Only gaps carry information.', render: (layer, api) => { pair(layer, api, { after: true }); api.text('sum', api.W / 2, 140, `${a} + ${b}: ${whole(ra + rb)} before, ${whole(ra + rb)} after`, { anchor: 'middle' }); }, data: { left: `${a}: ${(ra + points).toFixed(1)}`, right: `${b}: ${(rb - points).toFixed(1)}` } },
    ],
  };
}

if (!customElements.get('vote-ring')) customElements.define('vote-ring', VoteRing);
window.LA.flows.register('one-vote', oneVote);
