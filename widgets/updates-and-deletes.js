// "Updates and deletes" lesson: the <churn-map> and the flow "one-deletion".
// The notes, the graph, the nights and the three ways of cleaning are copied from code/_lib/churn.py. If that file changes,
// change this copy too. Everything is computed here, from the way, the nights and the question that the reader chose.

/* ---------- port-begin: churn.py ---------- */

const TOPICS = [['doors', 180, 200], ['batteries', 420, 150], ['winter', 200, 480], ['screens', 430, 420],
  ['refunds', 330, 760], ['pickup codes', 640, 640], ['the app', 820, 300], ['sign-in', 800, 760]];
const [START_NOTES, PER_NIGHT, NEW_LINKS, MAX_LINKS] = [400, 80, 6, 12];
const work = { distances: 0 };

const distance = (a, b) => { work.distances++; return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2; };
const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
/** Put [distance, note] into a list that is sorted, nearest first. */
function insort(list, item) {
  let [lo, hi] = [0, list.length];
  while (lo < hi) { const mid = (lo + hi) >> 1; if (before(item, list[mid])) hi = mid; else lo = mid + 1; }
  list.splice(lo, 0, item);
}

const emptyIndex = () => ({ places: new Map(), links: new Map(), dead: new Set(), start: null });
const copyIndex = (index) => ({ places: new Map(index.places), links: new Map([...index.links].map(([n, l]) => [n, [...l]])), dead: new Set(index.dead), start: index.start });
const livingOf = (index) => [...index.places.keys()].filter((n) => !index.dead.has(n)); // numbers only grow, so this is sorted

function walk(index, place, ef = 10, hideDead = true) {
  const first = [distance(place, index.places.get(index.start)), index.start];
  const seen = new Set([index.start]);
  const todo = [first];
  const best = hideDead && index.dead.has(index.start) ? [] : [first];
  while (todo.length) {
    const [far, here] = todo.shift();
    if (best.length === ef && far > best.at(-1)[0]) break;
    for (const n of index.links.get(here)) {
      if (seen.has(n)) continue;
      seen.add(n);
      const d = distance(place, index.places.get(n));
      if (best.length < ef || d < best.at(-1)[0]) {
        insort(todo, [d, n]);
        if (!(hideDead && index.dead.has(n))) { insort(best, [d, n]); best.length = Math.min(best.length, ef); }
      }
    }
  }
  return { list: best.map((b) => b[1]), compared: seen.size };
}

function chooseLinks(index, place, notes, most = MAX_LINKS) {
  const chosen = [];
  const sorted = [...notes].map((n) => [distance(place, index.places.get(n)), n]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  for (const [d, n] of sorted) if (chosen.length < most && chosen.every((c) => d < distance(index.places.get(c), index.places.get(n)))) chosen.push(n);
  return chosen;
}

function add(index, note, place) {
  const near = index.places.size ? walk(index, place, 30, false).list : [];
  index.places.set(note, place);
  index.links.set(note, chooseLinks(index, place, near, NEW_LINKS));
  if (index.start === null) index.start = note;
  for (const other of index.links.get(note)) {
    const links = index.links.get(other);
    links.push(note);
    if (links.length > MAX_LINKS) index.links.set(other, chooseLinks(index, index.places.get(other), links));
  }
}

function cut(index, gone) {
  for (const n of gone) { index.places.delete(n); index.links.delete(n); }
  for (const [n, links] of index.links) index.links.set(n, links.filter((o) => !gone.has(o)));
  for (const n of gone) index.dead.delete(n);
  if (!index.places.has(index.start)) index.start = Math.min(...index.places.keys());
}

function exact(index, place, k = 5) {
  const best = [];
  for (const n of livingOf(index)) { insort(best, [distance(place, index.places.get(n)), n]); best.length = Math.min(best.length, k); }
  return best.map((b) => b[1]);
}

class World {
  constructor(seed = 7) {
    this.s = seed;
    this.nextNote = START_NOTES;
    this.first = Array.from({ length: START_NOTES }, () => this.newPlace());
    this.tests = Array.from({ length: 40 }, () => this.newPlace());
  }

  draw() { this.s = (this.s * 48271) % 2147483647; return this.s / 2147483647; }

  newPlace() {
    const [, x, y] = TOPICS[Math.trunc(this.draw() * 8)];
    return [x, y].map((v) => Math.trunc(v + (this.draw() + this.draw() + this.draw() - 1.5) * 200));
  }

  firstIndex() {
    const index = emptyIndex();
    this.first.forEach((place, n) => add(index, n, place));
    return index;
  }

  night(index, count = PER_NIGHT) {
    const living = livingOf(index);
    const gone = [];
    while (gone.length < count) gone.push(...living.splice(Math.trunc(this.draw() * living.length), 1));
    const fresh = Array.from({ length: count }, (_, i) => [this.nextNote + i, this.newPlace()]);
    this.nextNote += count;
    return { gone, fresh };
  }
}

const hurtBy = (index, gone) => livingOf(index).filter((n) => index.links.get(n).some((o) => gone.has(o)));

/** `gone` is every dead note, as in Python. The flow repairs after one of them, and passes a list for the record. */
function repair(index, gone = new Set(index.dead), record = null) {
  for (const n of hurtBy(index, gone)) {
    const spent = work.distances;
    const near = walk(index, index.places.get(n), 30);
    const kept = index.links.get(n).filter((o) => !gone.has(o));
    const links = chooseLinks(index, index.places.get(n), new Set([...near.list, ...kept].filter((o) => o !== n)));
    index.links.set(n, links);
    for (const o of links) if (!index.links.get(o).includes(n) && index.links.get(o).length < MAX_LINKS) index.links.get(o).push(n);
    record?.push({ note: n, compared: near.compared, kept, links, spent: work.distances - spent });
  }
  cut(index, gone);
  return index;
}

function rebuild(index) {
  const fresh = emptyIndex();
  for (const n of livingOf(index)) add(fresh, n, index.places.get(n));
  return fresh;
}

function lost(index) {
  const seen = new Set([index.start]);
  const todo = [index.start];
  while (todo.length) for (const n of index.links.get(todo.pop())) if (!seen.has(n)) { seen.add(n); todo.push(n); }
  return livingOf(index).filter((n) => !seen.has(n));
}

function score(index, tests) {
  let [right, compared] = [0, 0];
  for (const place of tests) {
    const truth = exact(index, place);
    const run = walk(index, place);
    right += run.list.slice(0, 5).filter((n) => truth.includes(n)).length;
    compared += run.compared;
  }
  return { recall: right / (5 * tests.length), compared: compared / tests.length };
}

const WAYS = {
  mark: { label: 'Only mark', clean: (index) => index },
  cut: { label: 'Cut out', clean: (index) => { cut(index, new Set(index.dead)); return index; } },
  repair: { label: 'Repair', clean: (index) => repair(index) },
  rebuild: { label: 'Rebuild above 20% dead', clean: (index) => (index.dead.size > 0.2 * index.places.size ? rebuild(index) : index) },
};

/* ---------- port-end ---------- */

const LAST_NIGHT = 10;
const runs = {};
/** The index after so many nights with one way of cleaning. The nights are the same for every way. */
function stateOf(way, nights) {
  if (!runs[way]) { const world = new World(); runs[way] = { world, index: world.firstIndex(), saved: [] }; }
  const run = runs[way];
  const save = () => { const index = copyIndex(run.index); run.saved.push({ index, lost: lost(index), ...score(index, run.world.tests) }); };
  if (!run.saved.length) save();
  while (run.saved.length <= nights) {
    const { gone, fresh } = run.world.night(run.index);
    gone.forEach((n) => run.index.dead.add(n));
    run.index = WAYS[way].clean(run.index);
    fresh.forEach(([n, place]) => add(run.index, n, place));
    save();
  }
  return run.saved[nights];
}

const h = (tag, attrs = {}, ...kids) => {
  const n = ['svg', 'path', 'circle', 'g', 'text', 'rect'].includes(tag) ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const whole = (n) => Math.round(n).toLocaleString('en-US');
const plural = (n, word) => `${whole(n)} ${word}${n === 1 ? '' : 's'}`;

/* Many marks as one path. `put` turns a place into a point of the drawing. */
const same = (p) => p;
const dotsPath = (index, notes, put = same) => notes.map((n) => { const [x, y] = put(index.places.get(n)); return `M${x} ${y}h.01`; }).join('');
const crossPath = (index, notes, r, put = same) => notes.map((n) => { const [x, y] = put(index.places.get(n)); return `M${x - r} ${y - r}l${2 * r} ${2 * r}m0 ${-2 * r}l${-2 * r} ${2 * r}`; }).join('');
function linksPath(index, put = same, inside = () => true) {
  const out = [];
  for (const [n, links] of index.links) {
    for (const o of links) {
      if (o < n && index.links.get(o).includes(n)) continue; // the pair was drawn from the other side
      if (!inside(n) || !inside(o)) continue;
      const [a, b] = [put(index.places.get(n)), put(index.places.get(o))];
      out.push(`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`);
    }
  }
  return out.join('');
}

/* ---------- <churn-map> ---------- */

const CSS = `
.part > churn-map { max-width: var(--wide); clear: right; }
churn-map { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
churn-map .cm-grid { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); }
churn-map .cm-side { padding: var(--box); border-left: 1px solid var(--line); display: grid; gap: 1rem; align-content: start; }
churn-map .cm-map { padding: .75rem; min-width: 0; }
churn-map svg { display: block; width: 100%; height: auto; cursor: crosshair; border-radius: 8px; touch-action: manipulation; }
churn-map svg:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
churn-map p { margin: 0; }
churn-map .cm-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
churn-map .cm-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
churn-map .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 -3px 0 var(--text); }
churn-map .cm-verdict { font-weight: 600; line-height: 1.5; }
churn-map table { width: 100%; margin: 0; border-collapse: collapse; font-size: .9375rem; line-height: 1.4; }
churn-map th, churn-map td { padding: .35rem 0; border: 0; border-top: 1px solid var(--line); background: none; font-weight: 400; text-align: left; }
churn-map td { text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; }
churn-map .bad { color: var(--bad); } churn-map .ok { color: var(--ok); }
churn-map .cm-key { display: flex; flex-wrap: wrap; gap: .25rem 1rem; padding: 0 .75rem .75rem; color: var(--muted); font-size: .8125rem; line-height: 1.5; }
churn-map .cm-key span { display: inline-flex; align-items: center; gap: .4rem; }
churn-map .cm-key svg { width: 16px; height: 16px; flex: none; cursor: default; }
.cm-bg { fill: var(--bg); }
.cm-links { fill: none; stroke: var(--control); stroke-width: 2; opacity: .45; }
.cm-dot { fill: none; stroke: var(--text); stroke-linecap: round; } .cm-dot.lost { stroke: var(--bad); }
.cm-dead { fill: none; stroke: var(--muted); stroke-width: 3; opacity: .6; }
.cm-hit { fill: var(--accent); stroke: var(--bg); stroke-width: 3; }
.cm-miss { fill: none; stroke: var(--bad); stroke-width: 5; }
.cm-q { fill: none; stroke: var(--accent); stroke-width: 6; }
.cm-name { fill: var(--muted); font: 30px var(--sans); text-anchor: middle; paint-order: stroke; stroke: var(--bg); stroke-width: 8px; }
.cm-road { fill: none; stroke: var(--text); stroke-width: 2; } .cm-road.gone { stroke: var(--bad); stroke-dasharray: 5 5; } .cm-road.new { stroke: var(--ok); stroke-width: 3; }
.cm-ring { fill: none; stroke: var(--bad); stroke-width: 2; } .cm-ring.now { stroke: var(--ok); stroke-width: 3; }
.cm-num { fill: var(--text); font: 12px var(--sans); text-anchor: middle; paint-order: stroke; stroke: var(--bg); stroke-width: 4px; }
.cm-bar { fill: var(--control); } .cm-bar.least { fill: var(--ok); }
@container (max-width: 700px) {
  churn-map .cm-grid { grid-template-columns: minmax(0, 1fr); }
  churn-map .cm-side { border-left: 0; border-top: 1px solid var(--line); }
  .cm-name { font-size: 40px; }
}`;
if (!document.getElementById('churn-map-css')) document.head.append(h('style', { id: 'churn-map-css' }, CSS));

const START = { way: 'mark', nights: 0, place: [330, 760] };

class ChurnMap extends HTMLElement {
  connectedCallback() {
    if (this.now) return;
    this.now = { ...START };
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });

    this.layers = { links: h('path', { class: 'cm-links' }), dead: h('path', { class: 'cm-dead' }), alive: h('path', { class: 'cm-dot', 'stroke-width': 13 }), lost: h('path', { class: 'cm-dot lost', 'stroke-width': 17 }) };
    this.marks = h('g');
    this.map = h('svg', { viewBox: '-90 -100 1180 1130', tabindex: '0', role: 'application',
      onclick: (e) => {
        const box = this.map.getBoundingClientRect();
        this.moveTo([((e.clientX - box.left) / box.width) * 1180 - 90, ((e.clientY - box.top) / box.height) * 1130 - 100]);
      },
      onkeydown: (e) => {
        const step = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[e.key];
        if (!step) return;
        e.preventDefault();
        this.moveTo([this.now.place[0] + step[0], this.now.place[1] + step[1]]);
      } },
    h('rect', { class: 'cm-bg', x: -90, y: -100, width: 1180, height: 1130 }), this.layers.links, this.layers.dead, this.layers.alive, this.layers.lost,
    ...TOPICS.map(([name, x, y]) => h('text', { class: 'cm-name', x, y: y - 108 }, name)), this.marks);

    const button = (text, onclick) => h('button', { type: 'button', class: 'btn', onclick }, text);
    this.ways = Object.entries(WAYS).map(([key, w]) => {
      const b = button(w.label, () => { this.now.way = key; this.changed(); });
      b.way = key;
      return b;
    });
    const nights = [['One night', () => this.now.nights + 1], ['Ten nights', () => LAST_NIGHT], ['Start over', () => 0]]
      .map(([text, next]) => button(text, () => { this.now.nights = Math.min(LAST_NIGHT, next()); this.changed(); }));
    this.nightLabel = h('span', { class: 'cm-label' });
    this.verdict = h('p', { class: 'cm-verdict', role: 'status' });
    this.figures = h('tbody');

    const sample = (...kids) => h('svg', { viewBox: '-20 -20 40 40', 'aria-hidden': 'true' }, ...kids);
    const dot = (cls, w) => sample(h('path', { class: `cm-dot ${cls}`, 'stroke-width': w, d: 'M0 0h.01' }));
    const key = (icon, text) => h('span', {}, icon, text);
    this.append(h('div', { class: 'cm-grid' },
      h('div', {}, h('div', { class: 'cm-map' }, this.map),
        h('div', { class: 'cm-key' }, key(dot('', 16), 'alive'), key(sample(h('path', { class: 'cm-dead', d: 'M-9 -9l18 18m0 -18l-18 18' })), 'dead, still stored'),
          key(dot('lost', 20), 'alive, unreachable'), key(sample(h('circle', { class: 'cm-hit', r: 14 })), 'result'), key(sample(h('circle', { class: 'cm-miss', r: 14 })), 'missed'))),
      h('div', { class: 'cm-side' },
        h('div', {}, h('span', { class: 'cm-label' }, 'What happens to deleted notes'), h('div', { class: 'cm-buttons', role: 'group', 'aria-label': 'What happens to deleted notes' }, ...this.ways)),
        h('div', {}, this.nightLabel, h('div', { class: 'cm-buttons', role: 'group', 'aria-label': 'Nights' }, ...nights)),
        this.verdict, h('table', {}, this.figures))));
    this.draw();
  }

  get value() { return this.now ? JSON.stringify(this.now) : undefined; }

  moveTo([x, y]) {
    this.now.place = [Math.min(1080, Math.max(-80, Math.round(x))), Math.min(1020, Math.max(-90, Math.round(y)))];
    this.changed();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { way, nights, place } = this.now;
    const state = stateOf(way, nights);
    const { index } = state;
    const [found, truth] = [walk(index, place), exact(index, place)];
    const five = found.list.slice(0, 5);
    const right = five.filter((n) => truth.includes(n)).length;

    this.layers.links.setAttribute('d', linksPath(index));
    this.layers.dead.setAttribute('d', crossPath(index, [...index.dead], 6));
    this.layers.alive.setAttribute('d', dotsPath(index, livingOf(index)));
    this.layers.lost.setAttribute('d', dotsPath(index, state.lost));
    const ring = (cls, n, r) => h('circle', { class: cls, cx: index.places.get(n)[0], cy: index.places.get(n)[1], r });
    this.marks.replaceChildren(
      ...truth.filter((n) => !five.includes(n)).map((n) => ring('cm-miss', n, 17)),
      ...five.map((n) => ring('cm-hit', n, 14)),
      h('path', { class: 'cm-q', d: `M${place[0] - 26} ${place[1]}h52M${place[0]} ${place[1] - 26}v52` }));

    this.ways.forEach((b) => b.setAttribute('aria-pressed', String(b.way === way)));
    this.nightLabel.textContent = `Night ${nights}${nights === LAST_NIGHT ? ', the last one' : ''}. Each night: 80 deleted, 80 new`;
    this.verdict.replaceChildren('Your question: ', h('span', { class: right === 5 ? 'ok' : 'bad' }, `${right} of 5`), ` nearest notes found, ${found.compared} compared.`);
    this.map.setAttribute('aria-label', `Map of the notes. Click to ask at a place, or move the question with the arrow keys. ${this.verdict.textContent}`);
    const rows = [
      ['Notes stored', whole(index.places.size)],
      ['Notes alive', whole(index.places.size - index.dead.size)],
      ['Alive, but unreachable', whole(state.lost.length), state.lost.length ? 'bad' : ''],
      ['Recall@5, 40 test questions', state.recall.toFixed(3), state.recall < 0.99 ? 'bad' : ''],
      ['Compared for one, on average', whole(state.compared)],
    ];
    this.figures.replaceChildren(...rows.map(([name, v, cls]) => h('tr', {}, h('th', { scope: 'row' }, name), h('td', { class: cls || null }, v))));
  }
}

/* ---------- flow: one-deletion ---------- */

/** Everything that happens when the living note nearest to `place` is deleted from this index. */
function deleteOne(index, place) {
  const [note] = exact(index, place, 1);
  const gone = new Set([note]);
  const marked = copyIndex(index);
  marked.dead.add(note);
  const hurt = hurtBy(marked, gone);
  const [was, now] = [walk(index, place), walk(marked, place)];
  const bare = copyIndex(marked);
  cut(bare, gone);
  const old = new Set(lost(index));
  const cutOff = lost(bare).filter((n) => !old.has(n)).length;
  const repairs = [];
  const start = work.distances;
  const mended = repair(copyIndex(marked), gone, repairs);
  const middle = work.distances;
  rebuild(marked);
  return { note, hurt, marked, was, now, bare, cutOff, repairs, mended, repairCost: middle - start, rebuildCost: work.distances - middle };
}

function oneDeletion(input) {
  const { way, nights, place } = input ? JSON.parse(input) : START;
  const { index } = stateOf(way, nights);
  const { note, hurt, marked, was, now, bare, cutOff, repairs, mended, repairCost, rebuildCost } = deleteOne(index, place);
  const middle = index.places.get(note);

  // The picture is the part of the map that holds the note and everything its deletion touches.
  const touched = [...hurt, ...repairs.flatMap((r) => r.links)].map((n) => index.places.get(n));
  const R = Math.max(50, ...touched.map(([x, y]) => Math.max(Math.abs(x - middle[0]), Math.abs(y - middle[1])))) * 1.12;
  const inside = (n) => { const [x, y] = index.places.get(n); return Math.abs(x - middle[0]) <= R && Math.abs(y - middle[1]) <= R; };
  const SIDE = 320;
  const picture = (api, graph, { roads = [], rings = [], nowAt = null } = {}) => {
    const left = api.narrow ? 20 : 8;
    const put = ([x, y]) => [+(left + ((x - middle[0] + R) / (2 * R)) * SIDE).toFixed(1), +(8 + ((y - middle[1] + R) / (2 * R)) * SIDE).toFixed(1)];
    const line = (a, b) => { const [p, q] = [put(index.places.get(a)), put(index.places.get(b))]; return `M${p[0]} ${p[1]}L${q[0]} ${q[1]}`; };
    const near = [...graph.places.keys()].filter(inside);
    api.h('rect', { class: 'cm-bg', x: left, y: 8, width: SIDE, height: SIDE, rx: 8 });
    api.h('path', { class: 'cm-links', style: 'stroke-width:1', d: linksPath(graph, put, inside) });
    for (const [cls, pairs] of roads) if (pairs.length) api.h('path', { class: `cm-road ${cls}`, d: pairs.map(([a, b]) => line(a, b)).join('') });
    api.h('path', { class: 'cm-dead', style: 'stroke-width:1.5', d: crossPath(graph, near.filter((n) => graph.dead.has(n) && n !== note), 3, put) });
    api.h('path', { class: 'cm-dot', 'stroke-width': 7, d: dotsPath(graph, near.filter((n) => !graph.dead.has(n) && n !== note), put) });
    const mark = (n, cls, r) => { const [cx, cy] = put(index.places.get(n)); api.h('circle', { 'data-id': `ring-${n}`, class: `cm-ring ${cls}`, cx, cy, r }); };
    rings.forEach((n) => mark(n, '', 7));
    if (nowAt != null) mark(nowAt, 'now', 10);
    const [x, y] = put(middle);
    if (!graph.places.has(note)) api.h('circle', { 'data-id': 'note', class: 'cm-ring', cx: x, cy: y, r: 9, 'stroke-dasharray': '3 3' });
    else if (graph.dead.has(note)) api.h('path', { 'data-id': 'note', class: 'cm-dead', style: 'opacity:1;stroke-width:3', d: `M${x - 7} ${y - 7}l14 14m0 -14l-14 14` });
    else api.h('circle', { 'data-id': 'note', class: 'cm-hit', style: 'stroke-width:1', cx: x, cy: y, r: 8 });
    api.h('text', { class: 'cm-num', x, y: y - 14 }, note);
    if (nowAt != null) { const [a, b] = put(index.places.get(nowAt)); api.h('text', { class: 'cm-num', x: a, y: b - 14 }, nowAt); }
  };
  const say = (api, lines) => lines.forEach((text, i) => api.text(`line-${i}`, api.narrow ? 20 : 352, (api.narrow ? 356 : 40) + i * 26, text, { k: null, muted: i > 0 }));

  const toNote = hurt.map((n) => [n, note]);
  const shown = repairs.slice(0, 3);
  const rest = repairs.slice(3);
  const fresh = (r) => r.links.filter((o) => !r.kept.includes(o));
  const times = rebuildCost / Math.max(1, repairCost);
  const RANGES = ['less than 10 times', '10 to 30 times', 'more than 30 times'];
  const range = RANGES[times < 10 ? 0 : times <= 30 ? 1 : 2];

  return {
    height: 336,
    steps: [
      { caption: `Note ${note} is the nearest to your question. It will be deleted.`, why: 'A strong line is a link from another note to this one.',
        render: (l, api) => { picture(api, index, { roads: [['', toNote]] }); say(api, [`Note ${note}: an answer and a road`, 'faint lines: all other links', 'only the area around it is drawn']); },
        data: { note, stored: index.places.size } },
      { caption: 'Mark it. The walk may still step on it, but does not return it.', why: 'The links are all still there.',
        render: (l, api) => { picture(api, marked, { roads: [['', toNote]] }); say(api, ['A tombstone', `best answer: ${was.list[0]} before, ${now.list[0]} now`, `compared: ${was.compared} before, ${now.compared} now`]); },
        data: { note, stored: marked.places.size, results: now.list.slice(0, 5), compared: now.compared } },
      { caption: `Cut it out instead: ${plural(hurt.length, 'note')} ${hurt.length === 1 ? 'loses' : 'lose'} a link.`,
        why: cutOff ? `After that, no search reaches ${plural(cutOff, 'living note')} that it reached before.` : 'Every note that was reachable still is, this time. After many deletions that changes.',
        render: (l, api) => { picture(api, bare, { roads: [['gone', toNote]], rings: hurt }); say(api, ['Cut, no repair', `notes that lose a link: ${hurt.length}`, `newly unreachable: ${cutOff}`]); },
        data: { note: null, stored: bare.places.size, hurt, newlyUnreachable: cutOff },
        ask: { q: `Note ${note} is taken out. How many notes lose a link?`, kind: 'number', accept: hurt.length, reveal: `${hurt.length}: one for each strong line of the first picture.` } },
      ...shown.map((r, i) => ({
        caption: `Repair ${i + 1} of ${repairs.length}: note ${r.note} looks for neighbours again.`,
        why: 'It searches at its own place, over the old roads, and keeps near notes in different directions.',
        render: (l, api) => { picture(api, marked, { roads: [['', r.links.filter((o) => r.kept.includes(o)).map((o) => [r.note, o])], ['new', fresh(r).map((o) => [r.note, o])]], rings: hurt.slice(i + 1), nowAt: r.note }); say(api, [`Note ${r.note}`, `compared in its walk: ${r.compared}`, `links: ${r.links.length}, of them new: ${fresh(r).length}`, `distances spent: ${whole(r.spent)}`]); },
        data: { repairing: r.note, links: r.links, distances: r.spent },
      })),
      { caption: rest.length ? `The other ${rest.length} do the same. Then note ${note} goes.` : `Now note ${note} can go.`, why: 'The order matters: first the new roads, then the old crossing disappears.',
        render: (l, api) => { picture(api, mended, { roads: [['new', repairs.flatMap((r) => fresh(r).map((o) => [r.note, o]))]] }); say(api, ['Repaired', `notes with a new search: ${repairs.length}`, `distances spent: ${whole(repairCost)}`]); },
        data: { stored: mended.places.size, distances: repairCost } },
      { caption: `The bill: ${whole(repairCost)} distances to repair, ${whole(rebuildCost)} to build everything new.`, why: 'For one deletion. With 80 in a night, the two come close to each other.',
        render: (l, api) => {
          const bars = [['mark', 'Mark: nothing now, slower searches later', 0], ['repair', 'Repair', repairCost], ['rebuild', 'Rebuild', rebuildCost]];
          const most = Math.max(1, ...bars.map((b) => b[2]));
          bars.forEach(([id, name, v], i) => {
            const [y, width] = [40 + i * 92, Math.max(3, (v / most) * (api.W - 130))];
            api.text(`name-${id}`, 20, y, name, { k: null });
            api.h('rect', { 'data-id': `bar-${id}`, class: `cm-bar${id === 'repair' ? ' least' : ''}`, x: 20, y: y + 14, width, height: 18, rx: 4 });
            api.text(`cost-${id}`, 30 + width, y + 29, whole(v), { k: null });
          });
        },
        data: { repair: repairCost, rebuild: rebuildCost },
        ask: repairs.length ? { q: 'Building the whole graph new costs how many times as much as this repair?', choices: RANGES, accept: range, reveal: `About ${whole(times)} times: ${whole(rebuildCost)} against ${whole(repairCost)} distances.` } : undefined },
    ],
  };
}

if (!customElements.get('churn-map')) customElements.define('churn-map', ChurnMap);
window.LA.flows.register('one-deletion', oneDeletion);
