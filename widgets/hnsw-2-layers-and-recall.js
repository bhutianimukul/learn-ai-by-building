// "HNSW 2: layers, and speed against recall" lesson: the <recall-lab> and the flow "down-the-layers".
// The notes, the index and the search are copied from code/_lib/layered_index.py. If that file changes, change this copy
// too. Everything is computed here, from the settings that the reader chose.

/* ---------- port-begin: layered_index.py ---------- */

const TOPICS = [['doors', 170, 190], ['batteries', 480, 140], ['the app', 820, 210], ['winter', 220, 520],
  ['screens', 560, 480], ['sign-in', 850, 560], ['refunds', 330, 830], ['pickup codes', 700, 840]];
const work = { distances: 0 };

const distance = (a, b) => { work.distances++; let sum = 0; for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2; return sum; };
const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
/** Put [distance, note] into a list that is sorted, nearest first. */
function insort(list, item) {
  let [lo, hi] = [0, list.length];
  while (lo < hi) { const mid = (lo + hi) >> 1; if (before(item, list[mid])) hi = mid; else lo = mid + 1; }
  list.splice(lo, 0, item);
}
function randomNumbers(seed) {
  let s = seed;
  return () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
}

function makeNotes(count = 400, dim = 2, seed = 7) {
  const [r, coins] = [randomNumbers(seed), randomNumbers(seed + 1000)];
  const middles = dim === 2 ? TOPICS.map(([, x, y]) => [x, y]) : Array.from({ length: 8 }, () => Array.from({ length: dim }, () => r() * 1000));
  const place = () => {
    const middle = middles[Math.trunc(r() * 8)];
    return middle.map((v) => Math.trunc(v + (r() + r() + r() - 1.5) * 200));
  };
  return { places: Array.from({ length: count }, place), tests: Array.from({ length: 40 }, place), draws: Array.from({ length: count }, coins) };
}

const levelOf = (draw, M) => Math.trunc(-Math.log(draw) / Math.log(M));

function walk(index, layer, start, place, ef) {
  const links = index.layers[layer];
  const first = [distance(place, index.places[start]), start];
  const seen = new Set([start]);
  const todo = [first];
  const best = [first];
  while (todo.length) {
    const [far, here] = todo.shift();
    if (best.length === ef && far > best.at(-1)[0]) break;
    for (const n of links.get(here)) {
      if (seen.has(n)) continue;
      seen.add(n);
      const d = distance(place, index.places[n]);
      if (best.length < ef || d < best.at(-1)[0]) {
        insort(todo, [d, n]);
        insort(best, [d, n]);
        if (best.length > ef) best.length = ef;
      }
    }
  }
  return { list: best.map((b) => b[1]), compared: seen.size, seen };
}

/** Returns the results, the notes compared, and what happened on each layer, from the top down. */
function search(index, place, ef = 10) {
  let [here, compared] = [index.start, 0];
  const way = [];
  for (let layer = index.layers.length - 1; layer >= 0; layer--) {
    const run = walk(index, layer, here, place, layer ? 1 : ef);
    way.push({ layer, from: here, to: run.list[0], compared: run.compared, seen: run.seen });
    compared += run.compared;
    here = run.list[0];
    if (!layer) return { list: run.list, compared, way };
  }
  return null;
}

function spreadLinks(index, place, notes, most) {
  const chosen = [];
  const sorted = notes.map((n) => [distance(place, index.places[n]), n]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const [d, n] of sorted) if (chosen.length < most && chosen.every((c) => d < distance(index.places[c], index.places[n]))) chosen.push(n);
  return chosen;
}

function connect(index, layer, note, links) {
  const all = index.layers[layer];
  const room = layer ? index.M : 2 * index.M;
  all.set(note, links);
  for (const other of links) {
    all.get(other).push(note);
    if (all.get(other).length > room) all.set(other, spreadLinks(index, index.places[other], all.get(other), room));
  }
}

function add(index, note, place, level) {
  index.places[note] = place;
  let here = index.start;
  const top = index.layers.length - 1;
  for (let layer = top; layer >= 0; layer--) {
    if (layer > level) { here = walk(index, layer, here, place, 1).list[0]; continue; }
    const near = walk(index, layer, here, place, index.efBuild).list;
    here = near[0];
    connect(index, layer, note, spreadLinks(index, place, near, index.M));
  }
  for (let layer = top; layer < level; layer++) { index.layers.push(new Map([[note, []]])); index.start = note; }
}

function build({ places, draws }, M = 8, efBuild = 40, level = levelOf) {
  const index = { M, efBuild, places: [], layers: [], start: null };
  places.forEach((place, note) => add(index, note, place, level(draws[note], M)));
  return index;
}

function exact(index, place, k = 5) {
  return index.places.map((p, n) => [distance(place, p), n]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, k).map((x) => x[1]);
}

function score(index, tests, ef, truths) {
  let [right, compared] = [0, 0];
  tests.forEach((place, i) => {
    const run = search(index, place, ef);
    right += run.list.slice(0, 5).filter((n) => truths[i].includes(n)).length;
    compared += run.compared;
  });
  return { recall: right / (5 * tests.length), compared: compared / tests.length };
}

/* ---------- port-end ---------- */

const [LONG, MAP] = [makeNotes(400, 16), makeNotes(400, 2)];
const EFS = [5, 10, 20, 40, 80];
const store = {};
/** The index with 16 numbers per note, and its results for every list length. */
function longIndex(M, efBuild) {
  const key = `${M}/${efBuild}`;
  if (!store[key]) {
    work.distances = 0;
    const index = build(LONG, M, efBuild);
    const spent = work.distances;
    store.truths ??= LONG.tests.map((q) => exact(index, q));
    const links = index.layers.reduce((sum, layer) => sum + [...layer.values()].reduce((s, l) => s + l.length, 0), 0);
    store[key] = { spent, links, sizes: index.layers.map((l) => l.size), scores: Object.fromEntries(EFS.map((ef) => [ef, score(index, LONG.tests, ef, store.truths)])) };
  }
  return store[key];
}
/** The index on the map, for the flow. */
const mapIndex = (M, efBuild) => (store[`map/${M}/${efBuild}`] ??= build(MAP, M, efBuild));

const h = (tag, attrs = {}, ...kids) => {
  const n = ['svg', 'path', 'circle', 'g', 'text', 'rect'].includes(tag) ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const whole = (n) => Math.round(n).toLocaleString('en-US');

/* ---------- <recall-lab> ---------- */

const CSS = `
.part > recall-lab { max-width: var(--wide); clear: right; }
recall-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
recall-lab .rl-grid { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); }
recall-lab .rl-chart { padding: .75rem; min-width: 0; }
recall-lab .rl-side { padding: var(--box); border-left: 1px solid var(--line); display: grid; gap: 1rem; align-content: start; }
recall-lab svg { display: block; width: 100%; height: auto; }
recall-lab p { margin: 0; }
recall-lab .rl-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
recall-lab .rl-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
recall-lab .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 -3px 0 var(--text); }
recall-lab .rl-verdict { font-weight: 600; line-height: 1.5; }
recall-lab .rl-note { padding: 0 .75rem .75rem; color: var(--muted); font-size: .8125rem; line-height: 1.5; }
recall-lab table { width: 100%; margin: 0; border-collapse: collapse; font-size: .9375rem; line-height: 1.4; }
recall-lab th, recall-lab td { padding: .35rem 0; border: 0; border-top: 1px solid var(--line); background: none; font-weight: 400; text-align: left; }
recall-lab td { text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; }
.rl-axis { fill: none; stroke: var(--line); stroke-width: 1; }
.rl-tick { fill: var(--muted); font: 14px var(--sans); }
.rl-curve { fill: none; stroke: var(--text); stroke-width: 2; }
.rl-old { fill: none; stroke: var(--muted); stroke-width: 1.5; }
.rl-stop { fill: var(--text); }
.rl-now { fill: var(--accent); stroke: var(--bg); stroke-width: 2; }
.rl-bg { fill: var(--bg); }
.rl-links { fill: none; stroke: var(--control); stroke-width: 1; opacity: .55; }
.rl-dot { fill: none; stroke: var(--muted); stroke-linecap: round; } .rl-dot.seen { stroke: var(--text); }
.rl-road { fill: none; stroke: var(--text); stroke-width: 2; stroke-dasharray: 5 4; }
.rl-ring { fill: none; stroke: var(--text); stroke-width: 2; }
.rl-hit { fill: var(--accent); stroke: var(--bg); stroke-width: 1; }
.rl-q { fill: none; stroke: var(--accent); stroke-width: 2.5; }
.rl-num { fill: var(--text); font: 12px var(--sans); text-anchor: middle; paint-order: stroke; stroke: var(--bg); stroke-width: 4px; }
.rl-bar { fill: var(--control); } .rl-bar.on { fill: var(--accent); }
@container (max-width: 700px) {
  recall-lab .rl-grid { grid-template-columns: minmax(0, 1fr); }
  recall-lab .rl-side { border-left: 0; border-top: 1px solid var(--line); }
  .rl-tick { font-size: 18px; }
}`;
if (!document.getElementById('recall-lab-css')) document.head.append(h('style', { id: 'recall-lab-css' }, CSS));

const START = { M: 8, efBuild: 40, ef: 10, question: 0 };
const X = (compared) => 62 + (compared / 220) * 540;
const Y = (recall) => 24 + ((1 - recall) / 0.6) * 300;

class RecallLab extends HTMLElement {
  connectedCallback() {
    if (this.now) return;
    this.now = { ...START };
    this.tried = new Map();
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });

    this.plot = h('g');
    this.chart = h('svg', { viewBox: '0 0 620 384', role: 'img' },
      ...[0.4, 0.6, 0.8, 1].flatMap((r) => [h('path', { class: 'rl-axis', d: `M62 ${Y(r)}H602` }), h('text', { class: 'rl-tick', x: 52, y: Y(r) + 5, 'text-anchor': 'end' }, r.toFixed(1))]),
      ...[0, 50, 100, 150, 200].map((c) => h('text', { class: 'rl-tick', x: X(c), y: 346, 'text-anchor': 'middle' }, String(c))),
      h('text', { class: 'rl-tick', x: 602, y: 374, 'text-anchor': 'end' }, 'notes compared for one question, of 400'),
      h('text', { class: 'rl-tick', x: 62, y: 14 }, 'recall@5'), this.plot);

    this.toggles = [];
    const button = (text, onclick) => h('button', { type: 'button', class: 'btn', onclick }, text);
    const group = (label, key, values) => h('div', {}, h('span', { class: 'rl-label' }, label),
      h('div', { class: 'rl-buttons', role: 'group', 'aria-label': label }, ...values.map((v) => {
        const b = button(String(v), () => { this.now[key] = v; this.changed(); });
        this.toggles.push([b, key, v]);
        return b;
      })));
    this.verdict = h('p', { class: 'rl-verdict', role: 'status' });
    this.figures = h('tbody');
    this.append(h('div', { class: 'rl-grid' },
      h('div', {}, h('div', { class: 'rl-chart' }, this.chart),
        h('p', { class: 'rl-note' }, 'The strong line is the present index with lists of 5, 10, 20, 40 and 80. Thin lines are the ones you tried before. Good is up and to the left.')),
      h('div', { class: 'rl-side' },
        group('ef: length of the list in a search', 'ef', EFS),
        group('M: links that a new note makes. Builds a new index', 'M', [3, 4, 8, 16]),
        group('ef_build: length of the list while building', 'efBuild', [4, 10, 40, 100]),
        this.verdict, h('table', {}, this.figures),
        h('div', { class: 'rl-buttons' },
          button('Clear old lines', () => { this.tried.clear(); this.draw(); }),
          button('Another question for the walk below', () => { this.now.question = (this.now.question + 1) % 40; this.changed(); })))));
    this.draw();
  }

  get value() { return this.now ? JSON.stringify(this.now) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { M, efBuild, ef } = this.now;
    const index = longIndex(M, efBuild);
    const curve = (scores) => EFS.map((e, i) => `${i ? 'L' : 'M'}${X(scores[e].compared).toFixed(1)} ${Y(scores[e].recall).toFixed(1)}`).join('');
    const key = `${M}/${efBuild}`;
    const old = [...this.tried].filter(([k]) => k !== key).map(([, scores]) => h('path', { class: 'rl-old', d: curve(scores) }));
    this.tried.set(key, index.scores);
    const { recall, compared } = index.scores[ef];
    this.plot.replaceChildren(...old, h('path', { class: 'rl-curve', d: curve(index.scores) }),
      ...EFS.filter((e) => e !== ef).map((e) => h('circle', { class: 'rl-stop', cx: X(index.scores[e].compared), cy: Y(index.scores[e].recall), r: 4 })),
      h('circle', { class: 'rl-now', cx: X(compared), cy: Y(recall), r: 9 }));

    this.toggles.forEach(([b, k, v]) => b.setAttribute('aria-pressed', String(this.now[k] === v)));
    this.verdict.textContent = `Recall@5 is ${recall.toFixed(3)}, for ${whole(compared)} of 400 notes compared.`;
    this.chart.setAttribute('aria-label', `Recall against compared notes for M ${M} and ef_build ${efBuild}: ${EFS.map((e) => `list ${e}: ${index.scores[e].recall.toFixed(3)} for ${whole(index.scores[e].compared)}`).join('; ')}.`);
    const rows = [
      ['Notes per layer, top first', [...index.sizes].reverse().join(', ')],
      ['Links stored', whole(index.links)],
      ['Distances computed to build it', whole(index.spent)],
    ];
    this.figures.replaceChildren(...rows.map(([name, v]) => h('tr', {}, h('th', { scope: 'row' }, name), h('td', {}, v))));
  }
}

/* ---------- flow: down-the-layers ---------- */

function downTheLayers(input) {
  const { M, efBuild, ef, question } = input ? JSON.parse(input) : START;
  const index = mapIndex(M, efBuild);
  const place = MAP.tests[question];
  const run = search(index, place, ef);
  const truth = exact(index, place);
  const right = run.list.slice(0, 5).filter((n) => truth.includes(n)).length;
  const real = (n) => String(Math.round(Math.sqrt(distance(place, index.places[n]))));
  const SIDE = 320;

  const picture = (api, { layer, from, to, seen }, results = []) => {
    const left = api.narrow ? 20 : 8;
    // The groups reach a little over the edge of the map, from -140 to 1160.
    const put = ([x, y]) => [+(left + ((x + 140) / 1300) * SIDE).toFixed(1), +(8 + ((y + 160) / 1300) * SIDE).toFixed(1)];
    const links = index.layers[layer];
    const at = (n) => put(index.places[n]);
    const dots = (notes) => [...notes].map((n) => { const [x, y] = at(n); return `M${x} ${y}h.01`; }).join('');
    const size = layer ? 7 : 3.5;
    api.h('rect', { class: 'rl-bg', x: left, y: 8, width: SIDE, height: SIDE, rx: 8 });
    api.h('path', { class: 'rl-links', d: [...links].flatMap(([n, l]) => l.filter((o) => o < n || !links.get(o).includes(n)).map((o) => `M${at(n).join(' ')}L${at(o).join(' ')}`)).join('') });
    api.h('path', { class: 'rl-dot', 'stroke-width': size, d: dots(links.keys()) });
    api.h('path', { class: 'rl-dot seen', 'stroke-width': size + 1.5, d: dots(seen) });
    if (from !== to) api.h('path', { class: 'rl-road', d: `M${at(from).join(' ')}L${at(to).join(' ')}` });
    results.forEach((n) => { const [cx, cy] = at(n); api.h('circle', { 'data-id': `hit-${n}`, class: 'rl-hit', cx, cy, r: 4.5 }); });
    for (const n of new Set([from, to])) {
      const [cx, cy] = at(n);
      api.h('circle', { 'data-id': n === to ? 'to' : 'from', class: 'rl-ring', cx, cy, r: n === to ? 9 : 6 });
      api.h('text', { class: 'rl-num', x: cx, y: cy - 13 }, n);
    }
    const [x, y] = put(place);
    api.h('path', { 'data-id': 'question', class: 'rl-q', d: `M${x - 8} ${y}h16M${x} ${y - 8}v16` });
  };
  const say = (api, lines) => lines.forEach((text, i) => api.text(`line-${i}`, api.narrow ? 20 : 352, (api.narrow ? 356 : 40) + i * 26, text, { k: null, muted: i > 0 }));

  const top = index.layers.length - 1;
  const upper = run.way.slice(0, -1);
  const bottom = run.way.at(-1);
  const upperCost = upper.reduce((sum, w) => sum + w.compared, 0);
  let sum = 0;
  const steps = upper.map((w) => {
    sum += w.compared;
    const total = sum;
    const many = index.layers[w.layer].size;
    return {
      caption: `Layer ${w.layer}: ${many} ${many === 1 ? 'note' : 'notes'}. ${w.from === w.to ? `Note ${w.to} stays the nearest.` : `From note ${w.from} to note ${w.to}.`}`,
      why: w.layer === top ? 'Every search starts on the top layer. Few notes, so each step is a long one.' : 'It starts where the layer above ended, and walks with a list of 1.',
      render: (l, api) => { picture(api, w); say(api, [`Layer ${w.layer} of ${top}`, `distance to the question: ${real(w.to)}`, `compared here: ${w.compared}`, `compared so far: ${total}`]); },
      data: { layer: w.layer, notes: many, from: w.from, to: w.to, compared: w.compared },
    };
  });
  steps.push({
    caption: `Layer 0: all 400 notes. The careful walk, with a list of ${ef}.`,
    why: `It starts on note ${bottom.from}${upper.length ? ', which is already near' : ''}. Yellow: the five nearest it found.`,
    render: (l, api) => { picture(api, bottom, run.list.slice(0, 5)); say(api, ['The bottom layer', `compared here: ${bottom.compared}`, `compared in all: ${run.compared} of 400`, `found: ${right} of the 5 nearest`]); },
    data: { layer: 0, notes: 400, from: bottom.from, results: run.list.slice(0, 5), compared: bottom.compared },
    ask: upper.length ? { q: 'Which part of this search compares more notes?', choices: ['the upper layers together', 'layer 0 alone', 'the same'], accept: upperCost > bottom.compared ? 'the upper layers together' : upperCost < bottom.compared ? 'layer 0 alone' : 'the same', reveal: `The upper layers: ${upperCost}. Layer 0: ${bottom.compared}.` } : undefined,
  });
  steps.push({
    caption: `The bill: ${run.compared} notes compared. An exact search compares 400.`,
    why: 'The upper layers only have to find a good place to start. The list at the bottom does the careful work.',
    render: (l, api) => {
      const bars = [...run.way.map((w) => [`layer ${w.layer}`, w.compared, true]), ['every note', 400, false]];
      const most = Math.max(...bars.map((b) => b[1]));
      const gap = Math.min(56, 300 / bars.length);
      bars.forEach(([name, v, on], i) => {
        const [y, width] = [34 + i * gap, Math.max(3, (v / most) * (api.W - 210))];
        api.text(`name-${i}`, 20, y + 5, name, { k: null });
        api.h('rect', { 'data-id': `bar-${i}`, class: `rl-bar${on ? ' on' : ''}`, x: 140, y: y - 9, width, height: 18, rx: 4 });
        api.text(`cost-${i}`, 150 + width, y + 5, String(v), { k: null });
      });
    },
    data: { compared: run.compared, everyNote: 400 },
  });
  return { height: 336, steps };
}

if (!customElements.get('recall-lab')) customElements.define('recall-lab', RecallLab);
window.LA.flows.register('down-the-layers', downTheLayers);
