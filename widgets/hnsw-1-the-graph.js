// "HNSW 1: a graph you can walk" lesson: the <walk-map> and the flow "one-walk".
// The notes, the graph and the search are copied from code/_lib/nav_graph.py. If that file changes, change this copy too.
// Everything is computed here, from the question, the list and the number of links that the reader chose.

/* ---------- port-begin: nav_graph.py ---------- */

const TOPICS = [['doors', 170, 190], ['batteries', 480, 140], ['the app', 820, 210], ['winter', 220, 520],
  ['screens', 560, 480], ['sign-in', 850, 560], ['refunds', 330, 830], ['pickup codes', 700, 840]];

const distance = (a, b) => { let sum = 0; for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2; return sum; };
const before = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);
/** Put [distance, note] into a list that is sorted, nearest first. */
function insort(list, item) {
  let [lo, hi] = [0, list.length];
  while (lo < hi) { const mid = (lo + hi) >> 1; if (before(item, list[mid])) hi = mid; else lo = mid + 1; }
  list.splice(lo, 0, item);
}

function makeNotes(count = 300, seed = 7) {
  let s = seed;
  const draw = () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
  const place = () => {
    const [, x, y] = TOPICS[Math.trunc(draw() * 8)];
    return [x, y].map((v) => Math.trunc(v + (draw() + draw() + draw() - 1.5) * 120));
  };
  return { places: Array.from({ length: count }, place), tests: Array.from({ length: 40 }, place) };
}

/** The walk with a list. `record` collects one entry for every note the walk stands on. */
function search(graph, place, ef = 10, record = null) {
  const first = [distance(place, graph.places[graph.start]), graph.start];
  const seen = new Set([graph.start]);
  const todo = [first];
  const best = [first];
  while (todo.length) {
    const [far, here] = todo.shift();
    if (best.length === ef && far > best.at(-1)[0]) { record?.push({ stop: here }); break; }
    const fresh = [];
    for (const n of graph.links[here]) {
      if (seen.has(n)) continue;
      seen.add(n);
      const d = distance(place, graph.places[n]);
      fresh.push([d, n]);
      if (best.length < ef || d < best.at(-1)[0]) {
        insort(todo, [d, n]);
        insort(best, [d, n]);
        if (best.length > ef) best.length = ef;
      }
    }
    record?.push({ here, fresh, compared: seen.size, list: best.map((b) => b[1]) });
  }
  return { list: best.map((b) => b[1]), compared: seen.size, seen };
}

function add(graph, note, place, M = 3, ef = 20) {
  const near = graph.places.length ? search(graph, place, ef).list : [];
  graph.places.push(place);
  graph.links.push(near.slice(0, M));
  for (const other of graph.links[note]) graph.links[other].push(note);
}

function build(places, M = 3) {
  const graph = { places: [], links: [], start: 0 };
  places.forEach((place, note) => add(graph, note, place, M));
  return graph;
}

function exact(graph, place, k = 5) {
  return graph.places.map((p, n) => [distance(place, p), n]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, k).map((x) => x[1]);
}

function score(graph, tests, ef = 10) {
  let [right, first, compared] = [0, 0, 0];
  for (const place of tests) {
    const truth = exact(graph, place);
    const run = search(graph, place, ef);
    right += run.list.slice(0, 5).filter((n) => truth.includes(n)).length;
    first += run.list[0] === truth[0] ? 1 : 0;
    compared += run.compared;
  }
  return { recall: right / (5 * tests.length), first, compared: compared / tests.length };
}

/* ---------- port-end ---------- */

const DATA = makeNotes();
const graphs = {};
const graphOf = (M) => (graphs[M] ??= build(DATA.places, M));
const scores = {};
const scoreOf = (M, ef) => (scores[`${M}/${ef}`] ??= score(graphOf(M), DATA.tests, ef));

const h = (tag, attrs = {}, ...kids) => {
  const n = ['svg', 'path', 'circle', 'g', 'text', 'rect'].includes(tag) ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const same = (p) => p;
const dotsPath = (graph, notes, put = same) => [...notes].map((n) => { const [x, y] = put(graph.places[n]); return `M${x} ${y}h.01`; }).join('');
const line = (graph, a, b, put = same) => { const [p, q] = [put(graph.places[a]), put(graph.places[b])]; return `M${p[0]} ${p[1]}L${q[0]} ${q[1]}`; };
const linksPath = (graph, put = same) => graph.links.map((links, n) => links.filter((o) => o < n).map((o) => line(graph, n, o, put)).join('')).join('');

/* ---------- <walk-map> ---------- */

const CSS = `
.part > walk-map { max-width: var(--wide); clear: right; }
walk-map { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
walk-map .wm-grid { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); }
walk-map .wm-side { padding: var(--box); border-left: 1px solid var(--line); display: grid; gap: 1rem; align-content: start; }
walk-map .wm-map { padding: .75rem; min-width: 0; }
walk-map svg { display: block; width: 100%; height: auto; cursor: crosshair; border-radius: 8px; touch-action: manipulation; }
walk-map svg:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
walk-map p { margin: 0; }
walk-map .wm-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
walk-map .wm-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
walk-map .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 -3px 0 var(--text); }
walk-map .wm-verdict { font-weight: 600; line-height: 1.5; }
walk-map table { width: 100%; margin: 0; border-collapse: collapse; font-size: .9375rem; line-height: 1.4; }
walk-map th, walk-map td { padding: .35rem 0; border: 0; border-top: 1px solid var(--line); background: none; font-weight: 400; text-align: left; }
walk-map td { text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; }
walk-map .bad { color: var(--bad); } walk-map .ok { color: var(--ok); }
walk-map .wm-key { display: flex; flex-wrap: wrap; gap: .25rem 1rem; padding: 0 .75rem .75rem; color: var(--muted); font-size: .8125rem; line-height: 1.5; }
walk-map .wm-key span { display: inline-flex; align-items: center; gap: .4rem; }
walk-map .wm-key svg { width: 16px; height: 16px; flex: none; cursor: default; }
.wm-bg { fill: var(--bg); }
.wm-links { fill: none; stroke: var(--control); stroke-width: 2; opacity: .4; }
.wm-dot { fill: none; stroke: var(--muted); stroke-linecap: round; } .wm-dot.seen { stroke: var(--text); }
.wm-road { fill: none; stroke: var(--text); stroke-width: 4; } .wm-road.thin { stroke-width: 1.5; }
.wm-hit { fill: var(--accent); stroke: var(--bg); stroke-width: 3; }
.wm-miss { fill: none; stroke: var(--bad); stroke-width: 5; }
.wm-start { fill: none; stroke: var(--text); stroke-width: 4; }
.wm-q { fill: none; stroke: var(--accent); stroke-width: 6; }
.wm-name { fill: var(--muted); font: 30px var(--sans); text-anchor: middle; paint-order: stroke; stroke: var(--bg); stroke-width: 8px; }
.wm-num { fill: var(--text); font: 12px var(--sans); text-anchor: middle; paint-order: stroke; stroke: var(--bg); stroke-width: 4px; }
@container (max-width: 700px) {
  walk-map .wm-grid { grid-template-columns: minmax(0, 1fr); }
  walk-map .wm-side { border-left: 0; border-top: 1px solid var(--line); }
  .wm-name { font-size: 40px; }
}`;
if (!document.getElementById('walk-map-css')) document.head.append(h('style', { id: 'walk-map-css' }, CSS));

const START = { place: [172, 494], ef: 1, M: 3 };
const HARD = [652, 497];
const BOX = { x: 0, y: 0, w: 1000, h: 1000 };

class WalkMap extends HTMLElement {
  connectedCallback() {
    if (this.now) return;
    this.now = { ...START };
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const path = (cls, width) => h('path', { class: cls, 'stroke-width': width });
    this.layers = { links: path('wm-links'), dots: path('wm-dot', 11), road: path('wm-road'), seen: path('wm-dot seen', 15) };
    this.marks = h('g');
    this.map = h('svg', { viewBox: `${BOX.x} ${BOX.y} ${BOX.w} ${BOX.h}`, tabindex: '0', role: 'application',
      onclick: (e) => {
        const box = this.map.getBoundingClientRect();
        this.moveTo([BOX.x + ((e.clientX - box.left) / box.width) * BOX.w, BOX.y + ((e.clientY - box.top) / box.height) * BOX.h]);
      },
      onkeydown: (e) => {
        const step = { ArrowLeft: [-30, 0], ArrowRight: [30, 0], ArrowUp: [0, -30], ArrowDown: [0, 30] }[e.key];
        if (!step) return;
        e.preventDefault();
        this.moveTo([this.now.place[0] + step[0], this.now.place[1] + step[1]]);
      } },
    h('rect', { class: 'wm-bg', x: BOX.x, y: BOX.y, width: BOX.w, height: BOX.h }), this.layers.links, this.layers.dots, this.layers.road, this.layers.seen,
    ...TOPICS.map(([name, x, y]) => h('text', { class: 'wm-name', x, y: y - 92 }, name)), this.marks);

    const group = (label, key, values, text) => {
      const buttons = values.map((v) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.now[key] = v; this.changed(); } }, text(v));
        this.toggles.push([b, key, v]);
        return b;
      });
      return h('div', {}, h('span', { class: 'wm-label' }, label), h('div', { class: 'wm-buttons', role: 'group', 'aria-label': label }, ...buttons));
    };
    this.toggles = [];
    this.verdict = h('p', { class: 'wm-verdict', role: 'status' });
    this.figures = h('tbody');
    const sample = (...kids) => h('svg', { viewBox: '-20 -20 40 40', 'aria-hidden': 'true' }, ...kids);
    const keyOf = (icon, text) => h('span', {}, icon, text);
    this.append(h('div', { class: 'wm-grid' },
      h('div', {}, h('div', { class: 'wm-map' }, this.map),
        h('div', { class: 'wm-key' },
          keyOf(sample(h('circle', { class: 'wm-start', r: 14 })), 'start, note 0'),
          keyOf(sample(h('path', { class: 'wm-dot seen', 'stroke-width': 20, d: 'M0 0h.01' })), 'compared'),
          keyOf(sample(h('circle', { class: 'wm-hit', r: 14 })), 'result'),
          keyOf(sample(h('circle', { class: 'wm-miss', r: 14 })), 'nearer, and missed'))),
      h('div', { class: 'wm-side' },
        group('Length of the list', 'ef', [1, 5, 10, 20], (v) => (v === 1 ? '1, greedy' : String(v))),
        group('Links that a new note makes', 'M', [1, 3, 8], String),
        h('div', { class: 'wm-buttons' }, h('button', { type: 'button', class: 'btn', onclick: () => this.moveTo(HARD) }, 'Ask a hard question')),
        this.verdict, h('table', {}, this.figures))));
    this.draw();
  }

  get value() { return this.now ? JSON.stringify(this.now) : undefined; }

  moveTo([x, y]) {
    this.now.place = [Math.min(990, Math.max(10, Math.round(x))), Math.min(990, Math.max(10, Math.round(y)))];
    this.changed();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { place, ef, M } = this.now;
    const graph = graphOf(M);
    const record = [];
    const run = search(graph, place, ef, record);
    const wanted = Math.min(5, ef);
    const truth = exact(graph, place, wanted);
    const found = run.list.slice(0, wanted);
    const right = found.filter((n) => truth.includes(n)).length;
    const stood = record.filter((r) => 'here' in r);

    this.layers.links.setAttribute('d', linksPath(graph));
    this.layers.dots.setAttribute('d', dotsPath(graph, graph.places.keys()));
    this.layers.seen.setAttribute('d', dotsPath(graph, run.seen));
    this.layers.road.setAttribute('d', stood.flatMap((r) => r.fresh.map(([, n]) => line(graph, r.here, n))).join(''));
    const ring = (cls, n, r) => h('circle', { class: cls, cx: graph.places[n][0], cy: graph.places[n][1], r });
    this.marks.replaceChildren(ring('wm-start', graph.start, 20),
      ...truth.filter((n) => !found.includes(n)).map((n) => ring('wm-miss', n, 17)),
      ...found.map((n) => ring('wm-hit', n, 13)),
      h('path', { class: 'wm-q', d: `M${place[0] - 24} ${place[1]}h48M${place[0]} ${place[1] - 24}v48` }));

    this.toggles.forEach(([b, key, v]) => b.setAttribute('aria-pressed', String(this.now[key] === v)));
    const says = wanted === 1 ? (right ? 'the nearest note found' : 'the nearest note missed') : `${right} of the ${wanted} nearest found`;
    this.verdict.replaceChildren('Your question: ', h('span', { class: right === wanted ? 'ok' : 'bad' }, says), `, ${run.compared} of 300 compared.`);
    this.map.setAttribute('aria-label', `Map of the notes. Click to ask at a place, or move the question with the arrow keys. ${this.verdict.textContent}`);
    const all = scoreOf(M, ef);
    const rows = [
      ['Nearest note found, 40 test questions', `${all.first} of 40`],
      ['Recall@5, the same 40', ef < 5 ? 'needs a list of 5' : all.recall.toFixed(3)],
      ['Compared for one, on average', String(Math.round(all.compared))],
      ['Most links on one note', String(Math.max(...graph.links.map((l) => l.length)))],
    ];
    this.figures.replaceChildren(...rows.map(([name, v]) => h('tr', {}, h('th', { scope: 'row' }, name), h('td', {}, v))));
  }
}

/* ---------- flow: one-walk ---------- */

const real = (d) => String(Math.round(Math.sqrt(d)));

function oneWalk(input) {
  const { place, ef, M } = input ? JSON.parse(input) : START;
  const graph = graphOf(M);
  const record = [];
  const run = search(graph, place, ef, record);
  const stood = record.filter((r) => 'here' in r);
  const stop = record.find((r) => 'stop' in r);
  const [nearest] = exact(graph, place, 1);
  const far = (n) => distance(place, graph.places[n]);
  const SIDE = 320;

  const picture = (api, upTo, { ring = null, fresh = [], results = [], missed = null } = {}) => {
    const left = api.narrow ? 20 : 8;
    const put = ([x, y]) => [+(left + (x / 1000) * SIDE).toFixed(1), +(8 + (y / 1000) * SIDE).toFixed(1)];
    api.h('rect', { class: 'wm-bg', x: left, y: 8, width: SIDE, height: SIDE, rx: 8 });
    api.h('path', { class: 'wm-links', style: 'stroke-width:.8', d: linksPath(graph, put) });
    api.h('path', { class: 'wm-dot', 'stroke-width': 3.5, d: dotsPath(graph, graph.places.keys(), put) });
    const seen = new Set([graph.start, ...stood.slice(0, upTo).flatMap((r) => r.fresh.map((f) => f[1]))]);
    api.h('path', { class: 'wm-dot seen', 'stroke-width': 5.5, d: dotsPath(graph, seen, put) });
    if (ring != null && fresh.length) api.h('path', { class: 'wm-road thin', d: fresh.map((n) => line(graph, ring, n, put)).join('') });
    const mark = (cls, n, r, id) => { const [cx, cy] = put(graph.places[n]); api.h('circle', { 'data-id': id, class: cls, style: 'stroke-width:2', cx, cy, r }); };
    results.forEach((n) => mark('wm-hit', n, 5, `hit-${n}`));
    if (missed != null) mark('wm-miss', missed, 7, 'missed');
    if (ring != null) { mark('wm-start', ring, 8, 'here'); const [x, y] = put(graph.places[ring]); api.h('text', { class: 'wm-num', x, y: y - 12 }, ring); }
    const [x, y] = put(place);
    api.h('path', { 'data-id': 'question', class: 'wm-q', style: 'stroke-width:2.5', d: `M${x - 8} ${y}h16M${x} ${y - 8}v16` });
  };
  const say = (api, lines) => lines.forEach((text, i) => api.text(`line-${i}`, api.narrow ? 20 : 352, (api.narrow ? 356 : 40) + i * 26, text, { k: null, muted: i > 0 }));

  const SHOWN = 6;
  const steps = [{
    caption: `Every search starts on note ${graph.start}. The cross is the question.`,
    why: 'The start is always the same. It was the first note to arrive.',
    render: (l, api) => { picture(api, 0, { ring: graph.start }); say(api, [`Note ${graph.start}`, `distance to the question: ${real(far(graph.start))}`, 'compared so far: 1 of 300']); },
    data: { here: graph.start, distance: Math.round(Math.sqrt(far(graph.start))) },
  }];
  stood.slice(0, SHOWN).forEach((r, i) => {
    const sorted = [...r.fresh].sort((a, b) => a[0] - b[0]);
    const known = graph.links[r.here].length - r.fresh.length;
    const next = stood[i + 1]?.here;
    const choices = [...new Set([next, ...sorted.slice(0, 4).map((f) => f[1])])].map((n) => `note ${n}`).sort();
    steps.push({
      caption: r.fresh.length ? `Note ${r.here}: compare the ${r.fresh.length} linked ${r.fresh.length === 1 ? 'note' : 'notes'} not seen before.` : `Note ${r.here}: everything linked to it was seen before.`,
      why: i === 0 ? 'Only linked notes are looked at. The rest of the map stays dark.' : `Its other ${known} ${known === 1 ? 'link leads' : 'links lead'} to notes that were already compared.`,
      render: (l, api) => {
        picture(api, i + 1, { ring: r.here, fresh: r.fresh.map((f) => f[1]) });
        say(api, [`On note ${r.here}, distance ${real(far(r.here))}`, ...sorted.slice(0, 4).map(([d, n]) => `note ${n}: ${real(d)}`), ...(sorted.length > 4 ? [`and ${sorted.length - 4} farther ones`] : []), `the list: ${r.list.slice(0, 5).join(', ')}${r.list.length > 5 ? ' …' : ''}`, `compared so far: ${r.compared} of 300`]);
      },
      data: { here: r.here, compared: r.compared, list: r.list },
    });
    if (i === 0 && next != null && choices.length > 1) {
      steps.push({
        caption: `Step to note ${next}: the nearest one that is still open.`,
        why: 'Nobody told the walk where the question is on the map. It only knows that this note is nearer.',
        render: (l, api) => { picture(api, 1, { ring: next }); say(api, [`Now on note ${next}`, `distance ${real(far(next))}, before it was ${real(far(r.here))}`]); },
        data: { here: next },
        ask: { q: 'Which note does the walk step to?', choices, accept: `note ${next}`, reveal: `Note ${next}. Of the notes that are open, it has the smallest distance: ${real(far(next))}.` },
      });
    }
  });
  const rest = stood.length - SHOWN;
  if (rest > 0) {
    const last = stood.at(-1);
    steps.push({
      caption: `${rest} more ${rest === 1 ? 'note' : 'notes'}, in the same way.`,
      why: `The list holds ${ef}. While an open note is nearer than the worst on the list, the walk goes on.`,
      render: (l, api) => { picture(api, stood.length, { ring: last.here }); say(api, [`Stood on ${stood.length} notes`, `compared: ${run.compared} of 300`]); },
      data: { stoodOn: stood.length, compared: run.compared },
    });
  }
  const worst = run.list.at(-1);
  steps.push({
    caption: stop ? 'Stop. The nearest open note is farther away than everything on the list.' : 'Stop. No open note is left.',
    why: ef === 1 ? 'With a list of 1 this means: no linked note is nearer than the one it stands on.' : `The list is full with ${ef}, and nothing that is open can improve it.`,
    render: (l, api) => { picture(api, stood.length, { results: run.list.slice(0, 5) }); say(api, ['The walk ends', ...(stop ? [`nearest open: note ${stop.stop}, ${real(far(stop.stop))}`] : []), `worst on the list: note ${worst}, ${real(far(worst))}`, `compared: ${run.compared} of 300`]); },
    data: { results: run.list.slice(0, 5), compared: run.compared },
  });
  const ok = run.list[0] === nearest;
  steps.push({
    caption: ok ? `Right: note ${nearest} is the nearest of all 300.` : `Wrong: note ${nearest} is nearer, and the walk never saw a way to it.`,
    why: ok ? `Found with ${run.compared} comparisons. A look at every note costs 300.` : 'Each linked note was farther away, so the walk stopped at a place that only looks like the end.',
    render: (l, api) => { picture(api, stood.length, { results: [run.list[0]], missed: ok ? null : nearest }); say(api, [`found: note ${run.list[0]}, distance ${real(far(run.list[0]))}`, `the truth: note ${nearest}, distance ${real(far(nearest))}`]); },
    data: { found: run.list[0], truth: nearest },
    ask: { q: `The walk returns note ${run.list[0]}. Is it really the nearest of all 300?`, choices: ['yes', 'no'], accept: ok ? 'yes' : 'no', reveal: ok ? 'Yes. We checked against all 300 notes. The walk itself cannot know that.' : `No. Note ${nearest} is at ${real(far(nearest))}, note ${run.list[0]} at ${real(far(run.list[0]))}. The walk itself cannot know that.` },
  });
  return { height: 336, steps };
}

if (!customElements.get('walk-map')) customElements.define('walk-map', WalkMap);
window.LA.flows.register('one-walk', oneWalk);
