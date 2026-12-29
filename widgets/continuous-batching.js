// "Continuous batching" lesson: <seat-board> and the flow "seats-change-hands".
// ANSWERS and the two schedules are a copy of code/_lib/seat_sim.py: change both together.
import { addStyle, h, svg } from './attention-logic.js';

const ANSWERS = { A: 2, B: 9, C: 3, D: 2, E: 7, F: 2, G: 3, H: 4 };
const START = { seats: 3, long: 9, schedule: 'continuous' };

/* Exported for the comparison with the Python. */
export function staticPasses(answers, seats) {
  const names = Object.keys(answers);
  const passes = [];
  for (let start = 0; start < names.length; start += seats) {
    const batch = names.slice(start, start + seats);
    const length = Math.max(...batch.map((name) => answers[name]));
    for (let t = 0; t < length; t++) passes.push(batch.map((name) => (t < answers[name] ? name : '.')).join('').padEnd(seats, '.'));
  }
  return passes;
}
export function continuousPasses(answers, seats) {
  const queue = Object.keys(answers);
  const left = { ...answers };
  const taken = Array(seats).fill(null);
  const passes = [];
  while (queue.length || taken.some(Boolean)) {
    for (let i = 0; i < seats; i++) if (!taken[i] && queue.length) taken[i] = queue.shift();
    passes.push(taken.map((name) => name ?? '.').join(''));
    taken.forEach((name, i) => { if (name && --left[name] === 0) taken[i] = null; });
  }
  return passes;
}
export const busyShare = (passes) => {
  const all = passes.join('');
  return 1 - all.split('.').length / all.length + 1 / all.length;
};

const SCHEDULES = { static: { label: 'Static', run: staticPasses }, continuous: { label: 'Continuous', run: continuousPasses } };
const answersOf = (long) => ({ ...ANSWERS, B: long });
const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

/** One row per seat, one column per pass. `columns` is shared by both pictures, so that their lengths can be compared. */
function drawGrid(paper, passes, seats, columns) {
  const cell = Math.min(22, 336 / columns);
  const parts = [];
  passes.forEach((row, t) => [...row].forEach((name, s) => {
    const [x, y] = [12 + t * cell, 4 + s * 26];
    const empty = name === '.';
    parts.push(svg('rect', { x: x + 0.75, y, width: cell - 1.5, height: 23, rx: 2, class: empty ? 'sb-empty' : name === 'B' ? 'sb-long' : 'sb-busy' }));
    parts.push(svg('text', { x: x + cell / 2, y: y + 16, 'text-anchor': 'middle', 'font-size': Math.min(13, cell), class: name === 'B' ? 'sb-on-long' : 'sb-name' }, empty ? '·' : name));
  }));
  paper.setAttribute('viewBox', `0 0 360 ${8 + seats * 26}`);
  paper.replaceChildren(...parts);
}

class SeatBoard extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = { ...START };
    this.classList.add('al-board');
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const slider = (key, label, min, max, unit) => {
      const out = h('output', {});
      const input = h('input', { type: 'range', min, max, step: 1, 'aria-label': label });
      input.addEventListener('input', () => { this.setup[key] = Number(input.value); this.changed(); });
      this.syncs.push(() => {
        input.value = this.setup[key];
        out.textContent = plural(this.setup[key], unit);
        input.setAttribute('aria-valuetext', out.textContent);
      });
      return h('label', { class: 'sb-slider' }, h('span', { class: 'al-label' }, `${label}: `), out, input);
    };
    const pictures = Object.entries(SCHEDULES).map(([name, { label }]) => {
      const paper = svg('svg', { class: 'sb-paper', role: 'img' });
      const facts = h('p', { class: 'sb-facts', role: 'status' });
      this.syncs.push(() => {
        const answers = answersOf(this.setup.long);
        const runs = Object.values(SCHEDULES).map((s) => s.run(answers, this.setup.seats));
        const passes = SCHEDULES[name].run(answers, this.setup.seats);
        drawGrid(paper, passes, this.setup.seats, Math.max(...runs.map((r) => r.length)));
        const text = `${plural(passes.length, 'pass', 'passes')}, ${Math.round(100 * busyShare(passes))}% of the places write`;
        facts.textContent = `${label}: ${text}`;
        paper.setAttribute('aria-label', `${label} batching, one column per pass: ${passes.join(' ')}`);
      });
      return h('div', {}, facts, paper);
    });
    const buttons = Object.entries(SCHEDULES).map(([name, { label }]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.setup.schedule = name; this.changed(); } }, label);
      this.syncs.push(() => b.setAttribute('aria-pressed', String(this.setup.schedule === name)));
      return b;
    });
    this.append(
      slider('long', 'Answer of B', 1, 16, 'token'),
      slider('seats', 'Seats', 2, 4, 'seat'),
      ...pictures,
      h('p', { class: 'al-label' }, 'The player below shows'),
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'Schedule for the player' }, ...buttons),
    );
    this.syncs.forEach((f) => f());
  }

  get value() { return this.setup ? JSON.stringify(this.setup) : undefined; }

  changed() {
    this.syncs.forEach((f) => f());
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: seats-change-hands ---------- */

/** Passes in which the same requests write are one scene: {row, from, to}. */
export function scenesOf(passes) {
  const scenes = [];
  passes.forEach((row, t) => {
    const last = scenes.at(-1);
    if (last?.row === row) last.to = t + 1;
    else scenes.push({ row, from: t + 1, to: t + 1 });
  });
  return scenes;
}

function seatsChangeHands(input) {
  const { seats, long, schedule } = input ? JSON.parse(input) : START;
  const answers = answersOf(long);
  const names = Object.keys(answers);
  const passes = SCHEDULES[schedule].run(answers, seats);
  const scenes = scenesOf(passes);
  const written = (name, upTo) => passes.slice(0, upTo).filter((row) => row.includes(name)).length;

  // upTo: passes that are over. row: who sits in the seats.
  const draw = (row, upTo) => (layer, api) => {
    const s = api.narrow ? 1 : 1.9;
    const left = api.narrow ? 8 : 24;
    const small = 40 * s;
    api.text('t-queue', left, 20, 'waiting', { size: 14, muted: true });
    api.text('t-seats', left, 104, `the ${seats} seats`, { size: 14, muted: true });
    api.text('t-done', left, 222, 'finished', { size: 14, muted: true });
    const place = (list, y, dim) => list.forEach((name, i) => api.box(name, left + i * 43 * s, y, small - 2, 44, name, { sub: `${answers[name]}`, size: 14, dim, k: null }));
    const seated = [...row];
    const done = names.filter((name) => !seated.includes(name) && written(name, upTo) === answers[name]);
    place(names.filter((name) => !seated.includes(name) && !done.includes(name)), 30, false);
    seated.forEach((name, i) => {
      const x = left + i * 86 * s;
      api.h('rect', { x, y: 114, width: 80 * s, height: 68, rx: 6, fill: 'none', stroke: 'var(--line)', 'stroke-width': 1.5 });
      if (name === '.') api.text(`e${i}`, x + 40 * s, 153, 'empty', { anchor: 'middle', size: 14, muted: true });
      else api.box(name, x + 5, 120, 80 * s - 10, 56, name, { sub: `${written(name, upTo)} of ${answers[name]}`, size: 15, on: true, k: null });
    });
    place(done, 232, true);
  };

  const say = (row) => {
    const writers = [...row].filter((name) => name !== '.');
    return writers.length === 1 ? `${writers[0]} writes alone` : `${writers.slice(0, -1).join(', ')} and ${writers.at(-1)} write`;
  };
  const steps = [{ caption: `Eight requests wait for ${plural(seats, 'seat')}.`, why: 'The number under each name is the length of its answer. The server does not know it.', render: draw('.'.repeat(seats), 0), data: { passes: 0 } }];
  let asked = false;
  scenes.forEach(({ row, from, to }, i) => {
    const before = i ? scenes[i - 1].row : '.'.repeat(seats);
    const came = [...row].filter((name) => name !== '.' && !before.includes(name));
    const empty = [...row].filter((name) => name === '.').length;
    const waiting = names.filter((name) => !passes.slice(0, to).join('').includes(name));
    let why = 'Nobody has to wait for a place.';
    if (came.length) why = `${came.join(', ')} ${came.length === 1 ? 'takes a seat' : 'take seats'}.`;
    else if (empty && waiting.length) why = `${plural(empty, 'seat')} empty, and ${waiting.length} still waiting. They must wait for this batch.`;
    else if (empty) why = `${plural(empty, 'seat')} empty. The queue is empty too.`;
    // Ask once: a seat has just become free while somebody waits.
    const freed = [...before].findIndex((name, s) => name !== '.' && row[s] !== name);
    const next = names.find((name) => !passes.slice(0, from - 1).join('').includes(name));
    let ask;
    if (i && !asked && freed >= 0 && next) {
      asked = true;
      const right = row[freed] === '.' ? 'nobody' : row[freed];
      ask = { q: `${before[freed]} is finished. Who writes in its seat in pass ${from}?`, choices: [next, 'nobody'], accept: right, reveal: right === 'nobody' ? 'Nobody. The batch stays together until its longest answer is done.' : `${right}, the next in the queue.` };
    }
    steps.push({
      caption: `${from === to ? `Pass ${from}` : `Passes ${from} to ${to}`}: ${say(row)}.`,
      why, ask, render: draw(row, to), data: { passes: to, 'empty places so far': passes.slice(0, to).join('').split('.').length - 1 },
    });
  });
  const share = Math.round(100 * busyShare(passes));
  steps.push({ caption: `All done after ${plural(passes.length, 'pass', 'passes')}.`, why: `${share}% of the places wrote a token.`, render: draw('.'.repeat(seats), passes.length), data: { passes: passes.length, 'places that wrote': `${share}%` } });
  return { height: 300, steps };
}

addStyle();
if (!document.getElementById('seat-board-css')) {
  document.head.append(h('style', { id: 'seat-board-css' }, `
seat-board .sb-slider { display: block; margin-bottom: .75rem; }
seat-board .sb-paper { display: block; width: 100%; max-width: 36rem; margin: 0 0 1.25rem; }
seat-board .sb-facts { font-variant-numeric: tabular-nums; }
seat-board .sb-busy { fill: color-mix(in srgb, var(--text) 16%, transparent); }
seat-board .sb-long { fill: var(--accent); }
seat-board .sb-empty { fill: none; stroke: var(--line); }
seat-board .sb-name { fill: var(--text); font-family: var(--mono); }
seat-board .sb-on-long { fill: var(--bg); font-family: var(--mono); }`));
}
if (!customElements.get('seat-board')) customElements.define('seat-board', SeatBoard);
window.LA.flows.register('seats-change-hands', seatsChangeHands);
