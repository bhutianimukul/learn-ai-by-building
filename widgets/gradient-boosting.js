// "Classical ML 5: gradient boosting" lesson: the <stage-bench> and the flow "leftover-rounds".
// The calls are drawn by the same generator as make_day in code/_lib/stage_lab.py, so both have the same rows.
// Everything shown is computed from the reader's rate, depth, number of trees and selected call.

/* ---------- logic: start ---------- */

function dice(seed) {
  let state = seed;
  return () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
}
const tenth = (x) => Number(x.toFixed(1));

/** The same question asked at different hours: 4 seconds, 3 more from 9:00, 7 more from 14:00 to 18:00, and luck. */
function makeDay(count, seed) {
  const roll = dice(seed);
  return Array.from({ length: count }, () => {
    const x = tenth(24 * roll());
    const took = 4 + (x >= 9 && x < 14 ? 3 : x >= 14 && x < 18 ? 7 : 0);
    return { x, y: tenth(took + 2 * (roll() + roll() + roll()) - 3) };
  });
}
const DAY = makeDay(80, 5);
const OTHER_DAY = makeDay(400, 6);
const mean = (list) => list.reduce((t, v) => t + v, 0) / list.length;

/** A tree for numbers on one column; every leaf keeps at least 5 rows. `points` are {x, v}. */
function growNumbers(points, depth, smallest = 5) {
  const total = points.reduce((t, p) => t + p.v, 0);
  const count = points.length;
  const node = { value: total / count, count };
  if (!depth) return node;
  const order = [...points].sort((a, b) => a.x - b.x);
  let best = (total * total) / count + 1e-9;
  let cut = null;
  let left = 0;
  for (let k = 1; k < count; k += 1) {
    left += order[k - 1].v;
    if (order[k - 1].x === order[k].x || k < smallest || count - k < smallest) continue;
    const kept = (left * left) / k + (total - left) ** 2 / (count - k);
    if (kept > best + 1e-9) { best = kept; cut = (order[k - 1].x + order[k].x) / 2; }
  }
  if (cut === null) return node;
  return {
    ...node, cut,
    left: growNumbers(points.filter((p) => p.x <= cut), depth - 1, smallest),
    right: growNumbers(points.filter((p) => p.x > cut), depth - 1, smallest),
  };
}
function answerOf(tree, x) {
  let n = tree;
  while (n.left) n = x <= n.cut ? n.left : n.right;
  return n.value;
}
function boost(rounds, rate, depth) {
  const start = mean(DAY.map((c) => c.y));
  let guesses = DAY.map(() => start);
  const trees = [];
  for (let k = 0; k < rounds; k += 1) {
    const tree = growNumbers(DAY.map((c, i) => ({ x: c.x, v: c.y - guesses[i] })), depth);
    trees.push(tree);
    guesses = guesses.map((g, i) => g + rate * answerOf(tree, DAY[i].x));
  }
  return { start, rate, trees };
}
const predict = (model, x, rounds) => model.trees.slice(0, rounds).reduce((t, tree) => t + model.rate * answerOf(tree, x), model.start);
const missOf = (model, calls, rounds) => Math.sqrt(mean(calls.map((c) => (predict(model, c.x, rounds) - c.y) ** 2)));

/* ---------- logic: end ---------- */

const MOST = 100;
const models = new Map();
/** 101 trees: the last one is only shown as "the next tree" at 100. */
const modelAt = (rate, depth) => {
  const key = `${rate}/${depth}`;
  if (!models.has(key)) models.set(key, boost(MOST + 1, rate, depth));
  return models.get(key);
};

const num = (x, d = 2) => String(Number(x.toFixed(d)) + 0).replace('-', '−');
const signed = (x, d = 2) => `${x >= 0 ? '+' : ''}${num(x, d)}`;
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

const CSS = `
.part > stage-bench { max-width: var(--wide); clear: right; }
stage-bench { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
stage-bench p { margin: 0; }
stage-bench .sb-body { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 1.5rem; padding: var(--box); }
stage-bench .sb-side { display: grid; gap: 1.1rem; align-content: start; min-width: 0; }
stage-bench .sb-label { display: block; margin-bottom: .3rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
stage-bench .sb-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
stage-bench input[type=range] { width: 100%; }
stage-bench svg { display: block; width: 100%; height: auto; }
stage-bench svg text { fill: var(--muted); font: 400 12px var(--sans); }
stage-bench .sb-axis { stroke: var(--line); }
stage-bench .sb-dot { fill: var(--muted); }
stage-bench .sb-steps { fill: none; stroke: var(--accent); stroke-width: 2.5; }
stage-bench .sb-next { fill: none; stroke: var(--text); stroke-width: 2; stroke-dasharray: 5 4; }
stage-bench .sb-gap { stroke: var(--text); stroke-width: 1.5; }
stage-bench .sb-ring { fill: none; stroke: var(--accent); stroke-width: 2.5; }
stage-bench .sb-read { padding: .8rem .9rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .9375rem/1.7 var(--mono); overflow-wrap: anywhere; }
@container (max-width: 640px) { stage-bench .sb-body { grid-template-columns: minmax(0, 1fr); } }`;

const W = 400;
const H = 400;
const px = (x) => 34 + (x / 24) * (W - 48);
const top = (y) => 216 - (y / 15) * 196;           // seconds, 0 to 15
const low = (v) => 318 - (v / 9) * 56;             // left over, −9 to 9
const fresh = () => ({ trees: 0, rate: 0.1, depth: 1, call: 1 });

class StageBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('stage-bench-css')) document.head.append(h('style', { id: 'stage-bench-css' }, CSS));
    const uid = `sb-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = fresh();

    const slider = (key, text, min, max) => {
      const input = h('input', { id: `${uid}-${key}`, type: 'range', min, max, step: 1, oninput: () => { this.state[key] = Number(input.value); this.changed(); } });
      const shown = h('output', { for: input.id });
      return { input, shown, row: h('div', {}, h('label', { class: 'sb-label', for: input.id }, text, ' ', shown), input) };
    };
    this.count = slider('trees', 'Trees:', 0, MOST);
    this.pick = slider('call', 'Call:', 1, DAY.length);
    const choice = (key, text, values) => {
      const buttons = values.map((v) => h('button', { type: 'button', class: 'btn', onclick: () => { this.state[key] = v; this.changed(); } }, String(v)));
      const name = h('span', { class: 'sb-label', id: `${uid}-${key}` }, text);
      return { buttons, values, row: h('div', {}, name, h('div', { class: 'sb-buttons', role: 'group', 'aria-labelledby': name.id }, ...buttons)) };
    };
    this.rates = choice('rate', 'Learning rate', [0.1, 0.3, 1]);
    this.depths = choice('depth', 'Questions deep, per tree', [1, 2, 3]);
    this.plot = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img' });
    this.read = h('div', { class: 'sb-read' });
    this.picked = h('div', { class: 'sb-read', role: 'status' });

    this.append(h('div', { class: 'sb-body' },
      h('div', { class: 'sb-side' }, this.plot,
        h('p', { class: 'sb-label' }, 'Above: 80 calls and the guess so far. Below: what the guess leaves over, and the next tree, dashed, fitted to that.')),
      h('div', { class: 'sb-side' },
        h('div', { class: 'sb-buttons' },
          h('button', { type: 'button', class: 'btn primary', onclick: () => { this.state.trees = Math.min(MOST, this.state.trees + 1); this.changed(); } }, 'Add a tree'),
          h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = fresh(); this.changed(); } }, 'Reset')),
        this.count.row, this.rates.row, this.depths.row, this.read, this.pick.row, this.picked)));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { trees, rate, depth, call } = this.state;
    this.count.input.value = trees;
    this.count.shown.textContent = String(trees);
    this.pick.input.value = call;
    this.pick.shown.textContent = `${call} of ${DAY.length}`;
    for (const [group, now] of [[this.rates, rate], [this.depths, depth]]) {
      group.buttons.forEach((b, i) => { b.setAttribute('aria-pressed', String(group.values[i] === now)); b.classList.toggle('primary', group.values[i] === now); });
    }
    const model = modelAt(rate, depth);
    const c = DAY[call - 1];
    const guess = predict(model, c.x, trees);
    const next = model.trees[trees];
    const steps = (f, y) => Array.from({ length: 241 }, (_, i) => i / 10).map((x, i) => {
      const at = y(f(x)).toFixed(1);
      return i ? `H${px(x).toFixed(1)} V${at}` : `M${px(0)} ${at}`;
    }).join(' ');
    this.plot.replaceChildren(
      s('line', { class: 'sb-axis', x1: 34, y1: top(0), x2: W - 10, y2: top(0) }),
      s('line', { class: 'sb-axis', x1: 34, y1: top(0), x2: 34, y2: 18 }),
      s('line', { class: 'sb-axis', x1: 34, y1: low(0), x2: W - 10, y2: low(0) }),
      s('line', { class: 'sb-axis', x1: 34, y1: low(-9), x2: 34, y2: low(9) }),
      ...[5, 10, 15].map((y) => s('text', { x: 28, y: top(y) + 4, 'text-anchor': 'end' }, String(y))),
      ...[-6, 0, 6].map((y) => s('text', { x: 28, y: low(y) + 4, 'text-anchor': 'end' }, num(y))),
      ...[0, 6, 12, 18, 24].map((x) => s('text', { x: x === 24 ? W - 4 : px(x), y: H - 8, 'text-anchor': x === 24 ? 'end' : 'middle' }, `${x}:00`)),
      s('text', { x: 40, y: 12 }, 'seconds a call took'),
      s('text', { x: 40, y: 248 }, 'left over'),
      ...DAY.map((d) => s('circle', { class: 'sb-dot', cx: px(d.x), cy: top(d.y), r: 3 })),
      ...DAY.map((d) => s('circle', { class: 'sb-dot', cx: px(d.x), cy: low(d.y - predict(model, d.x, trees)), r: 3 })),
      s('path', { class: 'sb-steps', d: steps((x) => predict(model, x, trees), top) }),
      s('path', { class: 'sb-next', d: steps((x) => answerOf(next, x), low) }),
      s('line', { class: 'sb-gap', x1: px(c.x), x2: px(c.x), y1: top(c.y), y2: top(guess) }),
      s('circle', { class: 'sb-ring', cx: px(c.x), cy: top(c.y), r: 8 }),
      s('circle', { class: 'sb-ring', cx: px(c.x), cy: low(c.y - guess), r: 8 }),
    );
    const own = missOf(model, DAY, trees);
    const other = missOf(model, OTHER_DAY, trees);
    this.plot.setAttribute('aria-label', `80 calls by hour of the day. After ${trees} trees the typical miss is ${num(own)} seconds. The lower part shows what is left over.`);
    const lines = (box, texts) => box.replaceChildren(...texts.map((t) => h('div', {}, t)));
    lines(this.read, [
      `typical miss, own 80 calls: ${num(own)} s`,
      `typical miss, 400 new calls: ${num(other)} s`,
    ]);
    lines(this.picked, [
      `at ${num(c.x, 1)} h it took ${num(c.y, 1)} s`,
      `guess ${num(guess)}, left over ${signed(c.y - guess)}`,
      `next tree says ${signed(answerOf(next, c.x))}, times ${rate}: ${signed(rate * answerOf(next, c.x))}`,
    ]);
  }
}

/* ---------- flow: leftover-rounds ---------- */

function leftoverRounds(input) {
  const { rate, depth, call, trees } = input ? JSON.parse(input) : fresh();
  const model = modelAt(rate, depth);
  const c = DAY[call - 1];
  const rounds = [0, 1, 2].map((k) => {
    const guess = predict(model, c.x, k);
    const says = answerOf(model.trees[k], c.x);
    return { guess, left: c.y - guess, says, next: guess + rate * says };
  });
  const total = Math.max(3, trees);
  const end = predict(model, c.x, total);

  // Row k: guess, left over, tree. `seen` is how many boxes are visible, three per round.
  const draw = (seen, last) => (layer, api) => {
    const w = api.narrow ? 104 : 180;
    const xs = api.narrow ? [4, 128, 252] : [30, 270, 510];
    api.text('head', xs[0], 18, `it took ${num(c.y, 1)} s`, { size: 14, muted: true });
    rounds.forEach((r, k) => {
      const y = 30 + k * 78;
      const boxes = [[num(r.guess), 'guess'], [signed(r.left), 'left over'], [signed(r.says), `tree ${k + 1} says`]];
      boxes.forEach(([label, sub], j) => {
        const i = k * 3 + j;
        if (i >= seen) return;
        api.box(`b${i}`, xs[j], y, w, 52, label, { sub, on: i === seen - 1 && !last, size: 15 });
        if (j) api.arrow(`a${i}`, xs[j - 1] + w + 2, y + 26, xs[j] - 3, y + 26, {});
        else if (k) api.arrow(`a${i}`, xs[2] + 10, y - 25, xs[0] + w - 6, y - 2, {});
      });
    });
    if (last) api.box('end', xs[0], 30 + 3 * 78, xs[2] + w - xs[0], 52, `${num(model.start)} + ${rate} × (sum of ${total} leaves) = ${num(end)}`, { size: 14, on: true });
  };
  const dataTo = (seen) => {
    const out = {};
    rounds.forEach((r, k) => [`guess ${num(r.guess, 3)}`, `${num(c.y, 1)} − ${num(r.guess, 3)} = ${num(r.left, 3)}`, `leaf value ${num(r.says, 3)}`]
      .forEach((t, j) => { if (k * 3 + j < seen) out[`b${k * 3 + j}`] = t; }));
    return out;
  };

  const steps = [{ caption: `Start: every call gets the average, ${num(model.start)} seconds.`, why: `Our call at ${num(c.x, 1)} h took ${num(c.y, 1)}.`, render: draw(1), data: dataTo(1) }];
  rounds.forEach((r, k) => {
    steps.push({
      caption: `Left over: ${num(c.y, 1)} − ${num(r.guess)} = ${num(r.left)}.`, why: k ? 'The next tree sees only this new list of leftovers.' : 'This is what the first tree is fitted to, for all 80 calls at once.',
      render: draw(k * 3 + 2), data: dataTo(k * 3 + 2),
    });
    steps.push({
      caption: `Tree ${k + 1} puts the call in a leaf that says ${signed(r.says)}.`, why: 'It is the average leftover of the calls in that leaf, not our call’s own.',
      render: draw(k * 3 + 3), data: dataTo(k * 3 + 3),
    });
    if (k < 2) {
      steps.push({
        caption: `New guess: ${num(r.guess)} + ${rate} × ${num(r.says)} = ${num(r.next)}.`, why: rate === 1 ? 'At a rate of 1 the whole step is taken.' : 'Only a part of the step is taken. Later trees do the rest.',
        render: draw(k * 3 + 4), data: dataTo(k * 3 + 4),
        ...(k === 0 && { ask: { q: `The guess is ${num(r.guess)}, the tree says ${signed(r.says)}, the learning rate is ${rate}. What is the new guess?`, kind: 'number', accept: Number(r.next.toFixed(2)), tolerance: 0.02, reveal: `${num(r.guess)} + ${rate} × ${num(r.says)} = ${num(r.next)}.` } }),
      });
    }
  });
  steps.push({
    caption: `After ${total} trees: ${num(end)} seconds. It took ${num(c.y, 1)}.`, why: 'The model is the average plus a long sum of small corrections.',
    render: draw(9, true), data: { ...dataTo(9), end: `left over: ${num(c.y - end, 3)}` },
  });
  return { height: 326, steps };
}

if (!customElements.get('stage-bench')) customElements.define('stage-bench', StageBench);
window.LA.flows.register('leftover-rounds', leftoverRounds);
