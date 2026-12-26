// "Classical ML 4: decision trees" lesson: the <branch-bench> and the flow "call-down-the-tree".
// The calls are drawn by the same generator as in code/_lib/branch_lab.py, so both have the same rows.
// Everything shown is computed from the reader's cut, depth and selected call.

/* ---------- logic: start ---------- */

function dice(seed) {
  let state = seed;
  return () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
}
const tenth = (x) => Number(x.toFixed(1));

function makeCalls(count, seed) {
  const roll = dice(seed);
  return Array.from({ length: count }, () => {
    const x = [tenth(6 * roll()), tenth(8 * roll())];
    return { x, y: roll() < (x[0] > 3 && x[1] > 3 ? 0.9 : 0.1) ? 1 : 0 };
  });
}
const NAMES = ['length', 'attached'];
const CALLS = makeCalls(200, 1);
const NEW_CALLS = makeCalls(1000, 2);

const rejected = (calls) => calls.reduce((t, c) => t + c.y, 0);
function entropy(calls) {
  if (!calls.length) return 0;
  const p = rejected(calls) / calls.length;
  return -[p, 1 - p].reduce((t, q) => t + (q > 0 ? q * Math.log2(q) : 0), 0);
}
function sides(calls, feature, cut) {
  return [calls.filter((c) => c.x[feature] <= cut), calls.filter((c) => c.x[feature] > cut)];
}
function gain(calls, feature, cut) {
  const [l, r] = sides(calls, feature, cut);
  return entropy(calls) - (l.length * entropy(l) + r.length * entropy(r)) / calls.length;
}
function bestCut(calls) {
  let best = { gained: 0 };
  for (const feature of [0, 1]) {
    const values = [...new Set(calls.map((c) => c.x[feature]))].sort((a, b) => a - b);
    for (let i = 1; i < values.length; i += 1) {
      const cut = (values[i - 1] + values[i]) / 2;
      const gained = gain(calls, feature, cut);
      if (gained > best.gained + 1e-9) best = { gained, feature, cut };
    }
  }
  return best;
}
function grow(calls, depth) {
  const node = { count: calls.length, share: rejected(calls) / calls.length };
  if (!depth) return node;
  const { gained, feature, cut } = bestCut(calls);
  if (!gained) return node;
  const [l, r] = sides(calls, feature, cut);
  return { ...node, feature, cut, gained, left: grow(l, depth - 1), right: grow(r, depth - 1) };
}
/** Every node that a call passes, the leaf last. */
function pathOf(tree, x) {
  const path = [tree];
  while (path.at(-1).left) {
    const n = path.at(-1);
    path.push(x[n.feature] <= n.cut ? n.left : n.right);
  }
  return path;
}
const rightShare = (tree, calls) => calls.filter((c) => (pathOf(tree, c.x).at(-1).share >= 0.5) === Boolean(c.y)).length / calls.length;
/** The rectangle of every leaf. */
function regions(node, box = [0, 6, 0, 8]) {
  if (!node.left) return [{ box, node }];
  const l = [...box];
  const r = [...box];
  l[node.feature * 2 + 1] = node.cut;
  r[node.feature * 2] = node.cut;
  return [...regions(node.left, l), ...regions(node.right, r)];
}

/* ---------- logic: end ---------- */

const trees = new Map();
const treeAt = (depth) => {
  if (!trees.has(depth)) {
    const tree = grow(CALLS, depth);
    trees.set(depth, { tree, own: rightShare(tree, CALLS), fresh: rightShare(tree, NEW_CALLS) });
  }
  return trees.get(depth);
};

const num = (x, d = 2) => String(Number(x.toFixed(d)) + 0).replace('-', '−');
const pct = (x, d = 0) => `${num(x * 100, d)}%`;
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
.part > branch-bench { max-width: var(--wide); clear: right; }
branch-bench { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
branch-bench p { margin: 0; }
branch-bench .bb-body { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 1.5rem; padding: var(--box); }
branch-bench .bb-side { display: grid; gap: 1.1rem; align-content: start; min-width: 0; }
branch-bench .bb-label { display: block; margin-bottom: .3rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
branch-bench .bb-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
branch-bench input[type=range] { width: 100%; }
branch-bench svg { display: block; width: 100%; height: auto; }
branch-bench svg text { fill: var(--muted); font: 400 12px var(--sans); }
branch-bench .bb-axis { stroke: var(--line); }
branch-bench .bb-area { fill: var(--accent); stroke: var(--muted); stroke-width: .75; }
branch-bench .bb-cut { stroke: var(--accent); stroke-width: 2.5; }
branch-bench .bb-fine { fill: none; stroke: var(--muted); stroke-width: 1.5; }
branch-bench .bb-rejected { fill: var(--text); }
branch-bench .bb-ring { fill: none; stroke: var(--accent); stroke-width: 2.5; }
branch-bench .bb-read { padding: .8rem .9rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .9375rem/1.7 var(--mono); overflow-wrap: anywhere; }
@container (max-width: 640px) { branch-bench .bb-body { grid-template-columns: minmax(0, 1fr); } }`;

const W = 400;
const H = 340;
const px = (x) => 34 + (x / 6) * (W - 48);
const py = (y) => H - 36 - (y / 8) * (H - 56);
const fresh = () => ({ feature: 1, cut: 4, depth: 0, call: 1 });

class BranchBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('branch-bench-css')) document.head.append(h('style', { id: 'branch-bench-css' }, CSS));
    const uid = `bb-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = fresh();

    const slider = (key, text, min, max, step, also) => {
      const input = h('input', { id: `${uid}-${key}`, type: 'range', min, max, step, oninput: () => { this.state[key] = Number(input.value); also?.(); this.changed(); } });
      const shown = h('output', { for: input.id });
      return { input, shown, row: h('div', {}, h('label', { class: 'bb-label', for: input.id }, text, ' ', shown), input) };
    };
    this.cutter = slider('cut', 'Your cut:', 0.25, 7.75, 0.05, () => { this.state.depth = 0; });
    this.deep = slider('depth', 'The tree, questions deep:', 0, 8, 1);
    this.pick = slider('call', 'New call:', 1, 60, 1);
    this.which = NAMES.map((name, feature) => h('button', {
      type: 'button', class: 'btn', onclick: () => { this.state.feature = feature; this.state.depth = 0; this.state.cut = Math.min(this.state.cut, feature ? 7.75 : 5.75); this.changed(); },
    }, `Cut on ${name}`));
    this.plot = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img' });
    this.mine = h('div', { class: 'bb-read' });
    this.read = h('div', { class: 'bb-read' });
    this.picked = h('div', { class: 'bb-read', role: 'status' });

    this.append(h('div', { class: 'bb-body' },
      h('div', { class: 'bb-side' }, this.plot,
        h('p', { class: 'bb-label' }, '▲ rejected   ○ fine. The stronger the colour of an area, the larger its share of rejected calls. The ring is the new call.')),
      h('div', { class: 'bb-side' },
        h('div', { class: 'bb-buttons' }, ...this.which),
        this.cutter.row,
        this.mine,
        this.deep.row,
        this.read,
        this.pick.row,
        this.picked)));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { feature, cut, depth, call } = this.state;
    this.cutter.input.max = feature ? 7.75 : 5.75;
    this.cutter.input.value = cut;
    this.cutter.shown.textContent = `${NAMES[feature]} ≤ ${num(cut)}`;
    this.deep.input.value = depth;
    this.deep.shown.textContent = depth ? String(depth) : '0 (your cut is shown)';
    this.pick.input.value = call;
    this.pick.shown.textContent = `${call} of 60`;
    this.which.forEach((b, i) => { b.setAttribute('aria-pressed', String(i === feature)); b.classList.toggle('primary', i === feature); });

    const c = NEW_CALLS[call - 1];
    const { tree, own, fresh: onNew } = treeAt(depth);
    const areas = regions(tree);
    const [l, r] = sides(CALLS, feature, cut);
    const mark = (one) => {
      const [x, y] = [px(one.x[0]), py(one.x[1])];
      return one.y ? s('path', { class: 'bb-rejected', d: `M${x} ${y - 5} L${x + 5} ${y + 4} L${x - 5} ${y + 4} Z` })
        : s('circle', { class: 'bb-fine', cx: x, cy: y, r: 4 });
    };
    this.plot.replaceChildren(
      ...(depth ? areas.map(({ box: [a, b, lo, hi], node }) => s('rect', { class: 'bb-area', x: px(a), y: py(hi), width: px(b) - px(a), height: py(lo) - py(hi), 'fill-opacity': (0.04 + 0.4 * node.share).toFixed(2) }))
        : [s('line', feature ? { class: 'bb-cut', x1: px(0), x2: px(6), y1: py(cut), y2: py(cut) } : { class: 'bb-cut', x1: px(cut), x2: px(cut), y1: py(0), y2: py(8) })]),
      s('line', { class: 'bb-axis', x1: 34, y1: py(0), x2: W - 10, y2: py(0) }),
      s('line', { class: 'bb-axis', x1: 34, y1: py(0), x2: 34, y2: 18 }),
      ...[0, 2, 4, 6].map((x) => s('text', { x: px(x), y: H - 20, 'text-anchor': 'middle' }, String(x))),
      ...[2, 4, 6, 8].map((y) => s('text', { x: 28, y: py(y) + 4, 'text-anchor': 'end' }, String(y))),
      s('text', { x: W - 12, y: H - 4, 'text-anchor': 'end' }, 'length, hundreds of words'),
      s('text', { x: 40, y: 12 }, 'attached, thousands of tokens'),
      ...CALLS.map(mark),
      s('circle', { class: 'bb-ring', cx: px(c.x[0]), cy: py(c.x[1]), r: 9 }),
    );
    this.plot.setAttribute('aria-label', `200 calls by length and attached text. ${depth ? `The tree divides them into ${areas.length} areas.` : `Your cut: ${NAMES[feature]} at ${num(cut)}.`}`);
    const lines = (box, texts) => box.replaceChildren(...texts.map((t) => h('div', {}, t)));
    lines(this.mine, [
      `yes: ${rejected(l)} of ${l.length} rejected`,
      `no: ${rejected(r)} of ${r.length} rejected`,
      `gain: ${num(gain(CALLS, feature, cut), 3)} bits`,
      depth ? `best first cut: ${NAMES[tree.feature]} ≤ ${num(tree.cut)}, ${num(tree.gained, 3)} bits` : 'can you beat 0.25?',
    ]);
    lines(this.read, [
      `${areas.length} ${areas.length === 1 ? 'leaf' : 'leaves'}`,
      `right on its own 200 calls: ${pct(own, 1)}`,
      `right on 1,000 new calls: ${pct(onNew, 1)}`,
    ]);
    const { share, count } = pathOf(tree, c.x).at(-1);
    lines(this.picked, [
      `length ${num(c.x[0])}, attached ${num(c.x[1])}`,
      `its leaf: ${count} calls, ${pct(share)} rejected`,
      `says ${share >= 0.5 ? 'rejected' : 'fine'}. It was ${c.y ? 'rejected' : 'fine'}.`,
    ]);
  }
}

/* ---------- flow: call-down-the-tree ---------- */

function callDownTheTree(input) {
  const st = input ? JSON.parse(input) : fresh();
  if (!st.depth) throw Object.assign(new Error('Move “questions deep” above to 2 first. At 0 there is no question to ask.'), { notReady: true });
  const c = NEW_CALLS[st.call - 1];
  const path = pathOf(treeAt(st.depth).tree, c.x);
  const end = path.length - 1;
  const answer = (n) => (c.x[n.feature] <= n.cut ? 'yes' : 'no');
  const says = path[end].share >= 0.5;

  // `rows` crowds are visible; the question of row i has its answer when i < answered.
  const draw = (rows, answered, done) => (layer, api) => {
    const [cx, cw, qx, qw] = api.narrow ? [6, 134, 158, 196] : [70, 190, 330, 300];
    for (let i = 0; i < rows; i += 1) {
      const n = path[i];
      const y = 8 + i * 52;
      const last = i === end;
      api.box(`c${i}`, cx, y, cw, 36, `${n.count} calls, ${pct(n.share)}`, { size: 14, on: i === rows - 1 && !done });
      if (!last) {
        api.box(`q${i}`, qx, y, qw, 36, `${NAMES[n.feature]} ${num(c.x[n.feature])} ≤ ${num(n.cut)}?${i < answered ? ` ${answer(n)}` : ''}`, { size: 14, on: i === answered });
        api.arrow(`cq${i}`, cx + cw + 2, y + 18, qx - 3, y + 18, {});
      } else if (done) {
        api.box('says', qx, y, qw, 36, `says ${says ? 'rejected' : 'fine'}, was ${c.y ? 'rejected' : 'fine'}`, { size: 14, on: true });
        api.arrow('cs', cx + cw + 2, y + 18, qx - 3, y + 18, {});
      }
      if (i) api.arrow(`d${i}`, qx + 8, y - 15, cx + cw - 12, y - 2, {});
    }
  };
  const dataTo = (rows) => Object.fromEntries(path.slice(0, rows).map((n, i) => [`c${i}`, `${n.count} training calls, ${pct(n.share, 1)} rejected`]));

  const steps = [{
    caption: `Start at the top with all ${path[0].count} training calls: ${pct(path[0].share)} were rejected.`,
    why: `Our new call has length ${num(c.x[0])} and attached ${num(c.x[1])}.`,
    render: draw(1, 0), data: dataTo(1),
  }];
  path.slice(0, end).forEach((n, i) => {
    const next = path[i + 1];
    steps.push({
      caption: `${NAMES[n.feature]} ${num(c.x[n.feature])} ≤ ${num(n.cut)}: ${answer(n)}. ${next.count} of the ${n.count} training calls went the same way.`,
      why: `The share of rejected calls goes from ${pct(n.share)} to ${pct(next.share)}.`,
      render: draw(i + 2, i + 1), data: dataTo(i + 2),
      ...(i === 0 && { ask: { q: `The first question is “${NAMES[n.feature]} ≤ ${num(n.cut)}?”. What does our call answer?`, choices: ['yes', 'no'], accept: answer(n), reveal: `Its ${NAMES[n.feature]} is ${num(c.x[n.feature])}.` } }),
    });
  });
  steps.push({
    caption: `No question left. The leaf holds ${path[end].count} training calls, so the answer is ${pct(path[end].share)}.`,
    why: `It was ${c.y ? 'rejected' : 'fine'}.${path[end].count <= 3 ? ' So few calls are no evidence for a percentage.' : ''}`,
    render: draw(end + 1, end, true), data: { ...dataTo(end + 1), says: `${pct(path[end].share, 1)} against a threshold of 50%` },
    ask: { q: `In this leaf ${pct(path[end].share)} of ${path[end].count} training calls were rejected. What does the tree say about our call at a threshold of 50%?`, choices: ['rejected', 'fine'], accept: says ? 'rejected' : 'fine', reveal: 'The share in the leaf is the probability. Nothing else is computed.' },
  });
  return { height: path.length * 52 + 10, steps };
}

if (!customElements.get('branch-bench')) customElements.define('branch-bench', BranchBench);
window.LA.flows.register('call-down-the-tree', callDownTheTree);
