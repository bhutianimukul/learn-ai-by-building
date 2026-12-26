// "IVF" lesson: the <cell-map> and the flow "open-cells".
// The notes, the k-means cells and the search are copied from code/_lib/near_cells.py. If that file changes, change this copy
// too. Everything is computed here, from the cells, the probes and the question that the reader chose.

/* ---------- port-begin: near_cells.py ---------- */

const TOPICS = [['doors', 170, 190, 1], ['batteries', 420, 130, 1], ['winter', 190, 520, 1], ['screens', 450, 420, 3],
  ['refunds', 300, 800, 1], ['pickup codes', 650, 680, 3], ['the app', 820, 260, 2], ['sign-in', 840, 820, 1]];
const K = 10;

const dist = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2);

function makeNotes(count = 1000, tests = 100, seed = 7) {
  let s = seed;
  const r = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
  const bag = TOPICS.flatMap((t) => Array(t[3]).fill(t));
  const place = () => {
    const [, x, y] = bag[Math.trunc(r() * bag.length)];
    return [x, y].map((v) => Math.trunc(v + (r() + r() + r() - 1.5) * 200));
  };
  return [Array.from({ length: count }, place), Array.from({ length: tests }, place)];
}
const [NOTES, TESTS] = makeNotes();

/** The k items with the smallest distance, nearest first. A tie goes to the lower number, as in Python. */
const smallest = (k, items) => items.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, k).map((e) => e[1]);
const exact = (question, k = K) => smallest(k, NOTES.map((p, i) => [dist(question, p), i]));

function nearestCell(place, centres) {
  let best = 0;
  for (let c = 1, far = dist(place, centres[0]); c < centres.length; c++) { const d = dist(place, centres[c]); if (d < far) { far = d; best = c; } }
  return best;
}

function kmeans(notes, nlist, rounds = 10) {
  let centres = Array.from({ length: nlist }, (_, i) => notes[Math.floor((i * notes.length) / nlist)]);
  for (let round = 0; round < rounds; round++) {
    const sums = centres.map(() => [0, 0, 0]);
    for (const p of notes) { const t = sums[nearestCell(p, centres)]; t[0] += p[0]; t[1] += p[1]; t[2]++; }
    centres = sums.map(([x, y, n], c) => (n ? [x / n, y / n] : centres[c]));
  }
  return centres;
}

function build(nlist, trainOn = NOTES) {
  const centres = kmeans(trainOn, nlist);
  const lists = centres.map(() => []);
  NOTES.forEach((p, i) => lists[nearestCell(p, centres)].push(i));
  return { centres, lists };
}

function search({ centres, lists }, question, nprobe, k = K) {
  const cells = smallest(nprobe, centres.map((c, i) => [dist(question, c), i]));
  const candidates = cells.flatMap((c) => lists[c]);
  return { cells, found: smallest(k, candidates.map((i) => [dist(question, NOTES[i]), i])), compared: centres.length + candidates.length };
}

const firstMonth = () => NOTES.filter((p) => {
  const far = TOPICS.map(([, x, y]) => dist(p, [x, y]));
  return far.indexOf(Math.min(...far)) < 2;
});

let truths = null;
function score(index, nprobe) {
  truths ??= TESTS.map((q) => exact(q));
  let [right, compared] = [0, 0];
  TESTS.forEach((q, n) => {
    const run = search(index, q, nprobe);
    right += run.found.filter((i) => truths[n].includes(i)).length;
    compared += run.compared;
  });
  return { recall: right / (K * TESTS.length), compared: compared / TESTS.length };
}

/* ---------- port-end ---------- */

const built = {};
const indexOf = (nlist, early) => (built[`${nlist} ${early}`] ??= build(nlist, early ? firstMonth() : NOTES));

const SVG = ['svg', 'path', 'circle', 'g', 'text', 'rect'];
const h = (tag, attrs = {}, ...kids) => {
  const n = SVG.includes(tag) ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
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

/* ---------- drawing ---------- */

const [X0, Y0, WIDE, HIGH] = [-150, -160, 1300, 1300];

/** The part of a polygon where side(point) is not above 0. `side` changes evenly along a line. */
function cutShape(shape, side) {
  const kept = [];
  shape.forEach((p, i) => {
    const q = shape[(i + 1) % shape.length];
    const [u, v] = [side(p), side(q)];
    if (u <= 0) kept.push(p);
    if ((u < 0 && v > 0) || (u > 0 && v < 0)) kept.push([p[0] + ((q[0] - p[0]) * u) / (u - v), p[1] + ((q[1] - p[1]) * u) / (u - v)]);
  });
  return kept;
}
/** The part of the map that is nearer to centre c than to any other: the box, cut once for every other centre. */
function cellShape(centres, c) {
  const [ax, ay] = centres[c];
  return centres.reduce((shape, [bx, by], other) => (other === c || (ax === bx && ay === by) ? shape
    : cutShape(shape, ([x, y]) => (x - ax) ** 2 + (y - ay) ** 2 - (x - bx) ** 2 - (y - by) ** 2)),
  [[X0, Y0], [X0 + WIDE, Y0], [X0 + WIDE, Y0 + HIGH], [X0, Y0 + HIGH]]);
}
/** The part of a polygon inside the square of half-width R around (cx, cy). */
const inSquare = (shape, [cx, cy], R) => [([x]) => cx - R - x, ([x]) => x - cx - R, ([, y]) => cy - R - y, ([, y]) => y - cy - R].reduce(cutShape, shape);
const shapes = new WeakMap();
const shapesOf = (index) => { if (!shapes.has(index)) shapes.set(index, index.centres.map((_, c) => cellShape(index.centres, c))); return shapes.get(index); };

const same = (p) => p;
const f1 = (v) => +v.toFixed(1);
const outline = (list, put = same) => list.filter((s) => s.length).map((s) => `M${s.map((p) => put(p).map(f1).join(' ')).join('L')}Z`).join('');
const dots = (notes, put = same) => notes.map((i) => `M${put(NOTES[i]).map(f1).join(' ')}h.01`).join('');
const plus = ([x, y], r) => `M${f1(x - r)} ${f1(y)}h${2 * r}M${f1(x)} ${f1(y - r)}v${2 * r}`;

const CSS = `
.part > cell-map { max-width: var(--wide); clear: right; }
cell-map { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
cell-map .ce-grid { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); }
cell-map .ce-side { padding: var(--box); border-left: 1px solid var(--line); display: grid; gap: 1rem; align-content: start; }
cell-map .ce-map { padding: .75rem; min-width: 0; }
cell-map svg { display: block; width: 100%; height: auto; cursor: crosshair; border-radius: 8px; touch-action: manipulation; }
cell-map svg:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
cell-map p { margin: 0; }
cell-map .ce-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
cell-map .ce-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
cell-map .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 -3px 0 var(--text); }
cell-map input[type=range] { width: 100%; margin: 0; }
cell-map .ce-verdict { font-weight: 600; line-height: 1.5; }
cell-map table { width: 100%; margin: 0; border-collapse: collapse; font-size: .9375rem; line-height: 1.4; }
cell-map th, cell-map td { padding: .35rem 0; border: 0; border-top: 1px solid var(--line); background: none; font-weight: 400; text-align: left; }
cell-map td { text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; }
cell-map .bad { color: var(--bad); } cell-map .ok { color: var(--ok); }
cell-map .ce-key { display: flex; flex-wrap: wrap; gap: .25rem 1rem; padding: 0 .75rem .75rem; color: var(--muted); font-size: .8125rem; line-height: 1.5; }
cell-map .ce-key span { display: inline-flex; align-items: center; gap: .4rem; }
cell-map .ce-key svg { width: 16px; height: 16px; flex: none; cursor: default; }
.ce-bg { fill: var(--bg); }
.ce-walls { fill: none; stroke: var(--control); stroke-width: 2.5; opacity: .7; }
.ce-open { fill: var(--text); fill-opacity: .1; stroke: var(--text); stroke-width: 4; stroke-linejoin: round; }
.ce-dot { fill: none; stroke: var(--muted); stroke-linecap: round; } .ce-dot.seen { stroke: var(--text); }
.ce-centre { fill: none; stroke: var(--control); stroke-width: 4; } .ce-centre.on { stroke: var(--text); }
.ce-hit { fill: var(--accent); stroke: var(--bg); stroke-width: 3; }
.ce-miss { fill: none; stroke: var(--bad); stroke-width: 6; }
.ce-q { fill: none; stroke: var(--accent); stroke-width: 7; }
.ce-name { fill: var(--text); font: 34px var(--sans); text-anchor: middle; paint-order: stroke; stroke: var(--bg); stroke-width: 9px; pointer-events: none; }
@container (max-width: 700px) {
  cell-map .ce-grid { grid-template-columns: minmax(0, 1fr); }
  cell-map .ce-side { border-left: 0; border-top: 1px solid var(--line); }
  .ce-name { font-size: 46px; }
}`;
if (!document.getElementById('cell-map-css')) document.head.append(h('style', { id: 'cell-map-css' }, CSS));

/* ---------- <cell-map> ---------- */

const START = { nlist: 32, nprobe: 1, early: false, place: [396, 308] };
const MOST_PROBES = 16;

class CellMap extends HTMLElement {
  connectedCallback() {
    if (this.now) return;
    this.now = { ...START };
    this.uid = `ce-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });

    this.walls = h('path', { class: 'ce-walls' });
    this.opened = h('path', { class: 'ce-open' });
    this.closedDots = h('path', { class: 'ce-dot', 'stroke-width': 11 });
    this.openDots = h('path', { class: 'ce-dot seen', 'stroke-width': 14 });
    this.marks = h('g');
    this.map = h('svg', { viewBox: `${X0} ${Y0} ${WIDE} ${HIGH}`, tabindex: '0', role: 'application',
      onclick: (e) => {
        const box = this.map.getBoundingClientRect();
        this.moveTo([((e.clientX - box.left) / box.width) * WIDE + X0, ((e.clientY - box.top) / box.height) * HIGH + Y0]);
      },
      onkeydown: (e) => {
        const step = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[e.key];
        if (!step) return;
        e.preventDefault();
        this.moveTo([this.now.place[0] + step[0], this.now.place[1] + step[1]]);
      } },
    h('rect', { class: 'ce-bg', x: X0, y: Y0, width: WIDE, height: HIGH }), this.walls, this.opened, this.closedDots, this.openDots,
    ...TOPICS.map(([name, x, y]) => h('text', { class: 'ce-name', x, y: y - 118 }, name)), this.marks);

    const button = (text, onclick) => h('button', { type: 'button', class: 'btn', onclick }, text);
    const pick = (field, options) => options.map(([value, text]) => {
      const b = button(text, () => { this.now[field] = value; this.now.nprobe = Math.min(this.now.nprobe, this.now.nlist); this.changed(); });
      b.sync = () => b.setAttribute('aria-pressed', String(this.now[field] === value));
      return b;
    });
    const group = (text, buttons) => h('div', {}, h('span', { class: 'ce-label' }, text), h('div', { class: 'ce-buttons', role: 'group', 'aria-label': text }, ...buttons));
    const cells = pick('nlist', [[8, '8'], [32, '32'], [128, '128']]);
    const training = pick('early', [[false, 'All 1,000 notes'], [true, 'The first month']]);
    this.picks = [...cells, ...training];
    this.probeLabel = h('label', { class: 'ce-label', for: `${this.uid}-p` });
    this.slider = h('input', { type: 'range', id: `${this.uid}-p`, min: 1, max: MOST_PROBES, step: 1,
      oninput: () => { this.now.nprobe = Number(this.slider.value); this.changed(); } });
    this.verdict = h('p', { class: 'ce-verdict', role: 'status' });
    this.figures = h('tbody');

    const sample = (...kids) => h('svg', { viewBox: '-20 -20 40 40', 'aria-hidden': 'true' }, ...kids);
    const key = (icon, text) => h('span', {}, icon, text);
    this.append(h('div', { class: 'ce-grid' },
      h('div', {}, h('div', { class: 'ce-map' }, this.map),
        h('div', { class: 'ce-key' },
          key(sample(h('path', { class: 'ce-open', d: 'M-15 -15h30v30h-30z' })), 'opened cell'),
          key(sample(h('path', { class: 'ce-centre', d: plus([0, 0], 12) })), 'centre'),
          key(sample(h('circle', { class: 'ce-hit', r: 14 })), 'found'),
          key(sample(h('circle', { class: 'ce-miss', r: 14 })), 'one of the 10 nearest, missed'))),
      h('div', { class: 'ce-side' },
        group('Cells (nlist)', cells), h('div', {}, this.probeLabel, this.slider), group('Centres were trained on', training),
        this.verdict, h('table', {}, this.figures))));
    this.draw();
  }

  get value() { return this.now ? JSON.stringify(this.now) : undefined; }

  moveTo([x, y]) {
    this.now.place = [Math.min(X0 + WIDE, Math.max(X0, Math.round(x))), Math.min(Y0 + HIGH, Math.max(Y0, Math.round(y)))];
    this.changed();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { nlist, nprobe, early, place } = this.now;
    const index = indexOf(nlist, early);
    const [run, truth] = [search(index, place, nprobe), exact(place)];
    const open = new Set(run.cells.flatMap((c) => index.lists[c]));
    const right = run.found.filter((i) => truth.includes(i)).length;
    const cells = shapesOf(index);

    this.walls.setAttribute('d', outline(cells));
    this.opened.setAttribute('d', outline(run.cells.map((c) => cells[c])));
    const all = NOTES.map((_, i) => i);
    this.closedDots.setAttribute('d', dots(all.filter((i) => !open.has(i))));
    this.openDots.setAttribute('d', dots([...open]));
    const ring = (cls, i, r) => h('circle', { class: cls, cx: NOTES[i][0], cy: NOTES[i][1], r });
    this.marks.replaceChildren(
      h('path', { class: 'ce-centre', d: index.centres.map((c) => plus(c, 11)).join('') }),
      ...truth.filter((i) => !run.found.includes(i)).map((i) => ring('ce-miss', i, 17)),
      ...run.found.map((i) => ring('ce-hit', i, 13)),
      h('path', { class: 'ce-q', d: plus(place, 32) }));

    this.picks.forEach((b) => b.sync());
    this.slider.max = Math.min(MOST_PROBES, nlist);
    this.slider.value = nprobe;
    this.probeLabel.textContent = `Cells opened for a question (nprobe): ${nprobe}`;
    this.verdict.replaceChildren('Your question: ', h('span', { class: right === K ? 'ok' : 'bad' }, `${right} of ${K}`), ` nearest notes found, ${whole(run.compared)} distances. A full scan needs 1,000.`);
    this.map.setAttribute('aria-label', `Map of the notes and cells. Click to ask at a place, or move the question with the arrow keys. ${this.verdict.textContent}`);
    const board = score(index, nprobe);
    const rows = [
      [`Recall@${K}, 100 test questions`, board.recall.toFixed(3), board.recall < 0.95 ? 'bad' : ''],
      ['Distances for one, on average', whole(board.compared)],
      ['Notes in the longest list', whole(Math.max(...index.lists.map((l) => l.length)))],
    ];
    this.figures.replaceChildren(...rows.map(([name, v, cls]) => h('tr', {}, h('th', { scope: 'row' }, name), h('td', { class: cls || null }, v))));
  }
}

/* ---------- flow: open-cells ---------- */

const SHOWN = 4;

function openCells(input) {
  const { nlist, nprobe, early, place } = input ? JSON.parse(input) : START;
  const index = indexOf(nlist, early);
  const { cells, found, compared } = search(index, place, nprobe);
  const truth = exact(place);
  const sizes = cells.map((c) => index.lists[c].length);
  const inside = (upTo) => { const seen = new Set(cells.slice(0, upTo).flatMap((c) => index.lists[c])); return truth.filter((i) => seen.has(i)); };

  // The picture shows the question, the opened cells and the ten nearest notes.
  const points = [place, ...truth.map((i) => NOTES[i]), ...cells.slice(0, SHOWN).flatMap((c) => index.lists[c].map((i) => NOTES[i]))];
  const R = Math.max(120, ...points.map(([x, y]) => Math.max(Math.abs(x - place[0]), Math.abs(y - place[1])))) * 1.08;
  const SIDE = 320;
  const shape = shapesOf(index).map((s) => inSquare(s, place, R));
  const picture = (api, upTo, { misses = false } = {}) => {
    const left = api.narrow ? 20 : 8;
    const put = ([x, y]) => [left + ((x - place[0] + R) / (2 * R)) * SIDE, 8 + ((y - place[1] + R) / (2 * R)) * SIDE];
    const near = ([x, y]) => Math.abs(x - place[0]) <= R && Math.abs(y - place[1]) <= R;
    api.h('rect', { class: 'ce-bg', x: left, y: 8, width: SIDE, height: SIDE, rx: 8 });
    const g = api.g({ 'data-id': 'picture' });
    const seen = new Set(cells.slice(0, upTo).flatMap((c) => index.lists[c]));
    const visible = NOTES.map((_, i) => i).filter((i) => near(NOTES[i]));
    const got = truth.filter((i) => seen.has(i));
    g.append(
      h('path', { class: 'ce-walls', style: 'stroke-width:1', d: outline(shape, put) }),
      h('path', { class: 'ce-open', style: 'stroke-width:1.5', d: outline(cells.slice(0, upTo).map((c) => shape[c]), put) }),
      h('path', { class: 'ce-dot', 'stroke-width': 4, d: dots(visible.filter((i) => !seen.has(i)), put) }),
      h('path', { class: 'ce-dot seen', 'stroke-width': 5.5, d: dots(visible.filter((i) => seen.has(i)), put) }),
      h('path', { class: 'ce-centre', style: 'stroke-width:1.5', d: index.centres.filter(near).map((c) => plus(put(c), 5)).join('') }),
      ...got.map((i) => { const [cx, cy] = put(NOTES[i]); return h('circle', { class: 'ce-hit', style: 'stroke-width:1', cx, cy, r: 6 }); }),
      ...(misses ? truth.filter((i) => !seen.has(i)).map((i) => { const [cx, cy] = put(NOTES[i]); return h('circle', { class: 'ce-miss', style: 'stroke-width:2.5', cx, cy, r: 7 }); }) : []),
      h('path', { class: 'ce-q', style: 'stroke-width:3', d: plus(put(place), 11) }));
  };
  const say = (api, lines) => lines.forEach((text, i) => api.text(`line-${i}`, api.narrow ? 20 : 352, (api.narrow ? 356 : 40) + i * 26, text, { k: null, muted: i > 0 }));

  const shown = Math.min(nprobe, SHOWN);
  const lost = K - inside(nprobe).length;
  return {
    height: 336,
    steps: [
      { caption: `First, the question is compared with all ${nlist} centres.`, why: 'A small cross is a centre. This is a full scan too, over a short list.',
        render: (l, api) => { picture(api, 0); say(api, ['Find the nearest centres', `distances: ${nlist}`, 'no note was looked at yet']); }, data: { centres: nlist, order: cells } },
      ...Array.from({ length: shown }, (_, i) => ({
        caption: `Cell ${i + 1} of ${nprobe}: its ${plural(sizes[i], 'note')} ${sizes[i] === 1 ? 'is' : 'are'} compared.`,
        why: i ? 'The next nearest centre. Its notes join the same list of candidates.' : 'Every note stands in exactly one cell: the one whose centre is nearest to it.',
        render: (l, api) => { picture(api, i + 1); say(api, [`Cell ${i + 1} is open`, `notes in it: ${sizes[i]}`, `of the 10 nearest, found: ${inside(i + 1).length}`]); },
        data: { cell: cells[i], notes: sizes[i], found: inside(i + 1) },
        ...(i ? {} : { ask: { q: 'The cell of the nearest centre is opened. Are all 10 nearest notes in it?', choices: ['Yes', 'No'], accept: inside(1).length === K ? 'Yes' : 'No',
          reveal: `${inside(1).length} of the 10 are in it. The cells were cut before anybody asked, so a question can stand near a wall.` } }),
      })),
      ...(nprobe > SHOWN ? [{ caption: `The other ${nprobe - SHOWN} cells: ${whole(sizes.slice(SHOWN).reduce((a, b) => a + b, 0))} more notes.`, why: 'Each one is farther away, so each adds less.',
        render: (l, api) => { picture(api, nprobe); say(api, [`All ${nprobe} cells are open`, `of the 10 nearest, found: ${inside(nprobe).length}`]); }, data: { cells: cells.slice(SHOWN), found: inside(nprobe) } }] : []),
      { caption: lost ? `Done. ${plural(lost, 'near note')} ${lost === 1 ? 'was' : 'were'} missed, behind a wall.` : 'Done. All 10 were found.',
        why: lost ? 'The search does not know that. It returns ten notes and reports no error.' : 'The search does not know that either. Only a full scan can tell.',
        render: (l, api) => { picture(api, nprobe, { misses: true }); say(api, ['The bill', `centres: ${nlist}`, `notes: ${compared - nlist}`, `together: ${compared} distances, not 1,000`, `found: ${K - lost} of 10`]); },
        data: { returned: found, missed: truth.filter((i) => !found.includes(i)), distances: compared },
        ...(nprobe <= SHOWN ? { ask: { q: `${nlist} centres, then ${sizes.join(' + ')} notes. How many distances is that?`, kind: 'number', accept: compared, reveal: `${compared}. A full scan compares with all 1,000 notes.` } } : {}) },
    ],
  };
}

if (!customElements.get('cell-map')) customElements.define('cell-map', CellMap);
window.LA.flows.register('open-cells', openCells);
