// "GraphRAG" lesson: the <note-graph> box and the flow "note-graph-walk".
// build, walk, path and notesOf are ports of code/_lib/visit_graph.py, and the notes and facts are read from that file.
import { h, jsonBlock } from './handbook-search.js';

/* ---------- visit_graph.py ---------- */

const ALIASES = { 'Corvin Metals Ltd': 'Corvin Metals' };

export function build(facts, merge) {
  const same = (name) => (merge ? ALIASES[name] ?? name : name);
  const graph = new Map();
  const add = (name, link) => { if (!graph.has(name)) graph.set(name, []); graph.get(name).push(link); };
  for (const [s, relation, o, note] of facts) {
    const fact = [same(s), relation, same(o), note];
    add(fact[0], [fact[2], fact]);
    add(fact[2], [fact[0], fact]);
  }
  return graph;
}

/** Map of name -> {hop, before, fact}, nearest first. */
export function walk(graph, start, hops) {
  const found = new Map([[start, { hop: 0, before: null, fact: null }]]);
  let edge = [start];
  for (let hop = 1; hop <= hops; hop++) {
    const following = [];
    for (const name of edge) {
      for (const [neighbour, fact] of graph.get(name) ?? []) {
        if (found.has(neighbour)) continue;
        found.set(neighbour, { hop, before: name, fact });
        following.push(neighbour);
      }
    }
    edge = following;
  }
  return found;
}

export const notesOf = (found) => [...new Set([...found.values()].filter((f) => f.fact).map((f) => f.fact[3]))].sort();
export function path(found, name) {
  const facts = [];
  for (let at = found.get(name); at.fact; at = found.get(at.before)) facts.unshift(at.fact);
  return facts;
}

/* ---------- the drawing, 360 wide: places, parts, makers, warranties ---------- */

const PLACES = ['Mill Lane', 'Harbour Street', 'Station Road', 'University', 'Market Square'];
const YEARS = ['1 year', '3 years', '2 years'];
const W = { place: 92, part: 66, maker: 98, year: 48 };
const COLUMN = { place: 2, part: 116, maker: 204, year: 310 };
const SPOTS = {
  'Mill Lane': ['place', 24], 'Harbour Street': ['place', 72], 'Station Road': ['place', 120], University: ['place', 168], 'Market Square': ['place', 216],
  'L-9 latch': ['part', 24], 'P-4 board': ['part', 88], 'M-2 modem': ['part', 152], 'L-7 latch': ['part', 216],
  'BX-210': ['part', 268], 'BX-200': ['part', 300],
  'Corvin Metals': ['maker', 24], 'Corvin Metals Ltd': ['maker', 62], 'Halden Electric': ['maker', 120], Dorn: ['maker', 216],
  '1 year': ['year', 24], '3 years': ['year', 120], '2 years': ['year', 216],
};
const SHORT = { 'Corvin Metals Ltd': 'Corvin M. Ltd' };
const HIGH = 26;
export const HEIGHT = 322;
/** Centre and size of a name's box. */
export const spot = (name) => { const [column, y] = SPOTS[name]; return { x: COLUMN[column], y, w: W[column], cx: COLUMN[column] + W[column] / 2 }; };

/** Every link once: [a, b]. */
export function linksOf(graph) {
  const seen = new Map();
  for (const links of graph.values()) for (const [, f] of links) seen.set(`${f[0]}|${f[2]}`, [f[0], f[2]]);
  return [...seen.values()];
}
/** The line between two boxes: from the side of one to the side of the other. */
export function line(a, b) {
  const [p, q] = [spot(a), spot(b)].sort((m, n) => m.x - n.x);
  return { x1: p.x + p.w, y1: p.y, x2: q.x, y2: q.y };
}
const used = (found, a, b) => found.get(a)?.before === b || found.get(b)?.before === a;

/* ---------- <note-graph> ---------- */

const CSS = `
note-graph { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
note-graph :is(p, fieldset, ul) { margin: 0; padding: 0; border: 0; }
note-graph section { padding: var(--box); }
note-graph section + section { border-top: 1px solid var(--line); }
note-graph .ng-set { display: grid; gap: .5rem; }
note-graph fieldset { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1rem; min-width: 0; }
note-graph legend { padding: 0; font-weight: 600; }
note-graph label { display: inline-flex; align-items: center; gap: .5rem; min-height: 2.75rem; }
note-graph select { min-height: 2.75rem; padding: 0 .6rem; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); color: var(--text); font: inherit; }
note-graph svg { display: block; width: 100%; max-width: 34rem; margin: 0 auto; height: auto; }
note-graph svg text { font: 11.5px var(--sans); fill: var(--muted); text-anchor: middle; dominant-baseline: central; }
note-graph svg rect { fill: var(--bg); stroke: var(--line); }
note-graph svg line { stroke: var(--line); stroke-width: 1.2; }
note-graph svg .ng-on rect { stroke: var(--text); }
note-graph svg .ng-on text { fill: var(--text); }
note-graph svg .ng-start rect { stroke: var(--accent); stroke-width: 2; }
note-graph svg line.ng-on { stroke: var(--accent); stroke-width: 2; }
note-graph .ng-say { font-weight: 600; font-variant-numeric: tabular-nums; }
note-graph ul { list-style: none; margin-top: .8rem; display: grid; gap: .5rem; }
note-graph li { margin: 0; color: var(--muted); font-size: .9375rem; line-height: 1.5; }
note-graph li.ng-on { color: var(--text); }
note-graph .ng-id { font-family: var(--mono); font-size: .8125rem; }
note-graph .ng-note { color: var(--muted); font-size: .875rem; line-height: 1.5; margin-top: .8rem; }`;
if (!document.getElementById('note-graph-css')) document.head.append(h('style', { id: 'note-graph-css' }, CSS));

const svg = (tag, attrs, ...kids) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};

let last = null;

class NoteGraph extends HTMLElement {
  async connectedCallback() {
    if (this.pick) return;
    this.pick = { start: 'Mill Lane', hops: 1, merge: true };
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const status = h('p', { class: 'ng-note', role: 'status' }, 'Loading the notes…');
    const wait = h('section', {}, status);
    this.append(wait);
    try {
      const r = await fetch(new URL('../code/_lib/visit_graph.py', import.meta.url));
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const text = await r.text();
      this.notes = jsonBlock(text, 'NOTES');
      this.facts = jsonBlock(text, 'FACTS');
    } catch {
      status.textContent = 'The notes could not be loaded. Check your connection and reload the page.';
      return;
    }
    wait.remove();
    this.setUp();
    this.draw();
  }

  get value() { return JSON.stringify(this.pick ?? {}); }

  setUp() {
    const uid = `ng-${Math.random().toString(36).slice(2, 8)}`;
    const change = (key, v) => { this.pick[key] = v; this.draw(); };
    this.picture = h('div', {});
    this.say = h('p', { class: 'ng-say', role: 'status' });
    this.list = h('ul', {});
    this.append(
      h('section', { 'aria-label': 'Settings' }, h('div', { class: 'ng-set' },
        h('label', {}, 'Start at', h('select', { onchange: (e) => change('start', e.target.value) }, ...PLACES.map((p) => h('option', { value: p }, p)))),
        h('fieldset', {}, h('legend', {}, 'Steps'), ...[1, 2, 3, 4, 5].map((n) => h('label', {}, h('input', { type: 'radio', name: uid, checked: n === 1, onchange: () => change('hops', n) }), String(n)))),
        h('label', {}, h('input', { type: 'checkbox', checked: true, onchange: (e) => change('merge', e.target.checked) }), 'merge the two spellings of Corvin Metals'))),
      h('section', { 'aria-label': 'The graph' }, this.picture),
      h('section', { 'aria-label': 'The notes behind the walk' }, this.say, this.list,
        h('p', { class: 'ng-note' }, 'Notes and facts are invented and written for this page. No model extracted them.')));
  }

  draw() {
    const { start, hops, merge } = this.pick;
    const graph = build(this.facts, merge);
    const found = walk(graph, start, hops);
    const notes = notesOf(found);
    const years = YEARS.filter((y) => found.has(y));
    const picture = svg('svg', { viewBox: `0 0 360 ${HEIGHT}`, role: 'img', 'aria-label': `From ${start} with ${hops} steps: ${[...found.keys()].slice(1).join(', ')}` });
    const links = linksOf(graph).map(([a, b]) => [used(found, a, b), line(a, b)]).sort((a, b) => a[0] - b[0]);
    for (const [on, at] of links) picture.append(svg('line', { ...at, class: on ? 'ng-on' : null }));
    for (const name of graph.keys()) {
      const { x, y, w, cx } = spot(name);
      picture.append(svg('g', { class: name === start ? 'ng-on ng-start' : found.has(name) ? 'ng-on' : null },
        svg('rect', { x, y: y - HIGH / 2, width: w, height: HIGH, rx: 5 }), svg('text', { x: cx, y }, SHORT[name] ?? name)));
    }
    this.picture.replaceChildren(picture);
    const answer = years.length ? `Warranty reached: ${years.join(' and ')}.` : 'No warranty reached.';
    this.say.textContent = `${notes.length} of ${Object.keys(this.notes).length} notes collected. ${answer}`;
    this.list.replaceChildren(...notes.map((id) => h('li', { class: 'ng-on' }, h('span', { class: 'ng-id' }, id), ` ${this.notes[id]}`)));
    last = { facts: this.facts, start, hops, merge };
    this.dispatchEvent(new CustomEvent('flow:input', { detail: last, bubbles: true }));
  }
}

/* ---------- flow: note-graph-walk ---------- */

export function noteGraphWalk(input) {
  const run = input?.facts ? input : last;
  if (!run) throw Object.assign(new Error('The box above is still loading.'), { notReady: true });
  const { facts, start, hops, merge } = run;
  const graph = build(facts, merge);
  const walks = Array.from({ length: hops + 1 }, (_, n) => walk(graph, start, n));
  const draw = (n) => (layer, api) => {
    const k = api.W / 360;
    const found = walks[n];
    for (const [a, b] of linksOf(graph)) {
      const at = line(a, b);
      const on = used(found, a, b);
      api.h('line', { 'data-id': `l-${a}-${b}`, x1: at.x1 * k, y1: at.y1, x2: at.x2 * k, y2: at.y2, stroke: on ? 'var(--accent)' : 'var(--line)', 'stroke-width': on ? 2 : 1 });
    }
    for (const name of graph.keys()) {
      const { x, y, w } = spot(name);
      api.box(`n-${name}`, x * k, y - HIGH / 2, w * k, HIGH, SHORT[name] ?? name, { size: api.narrow ? 11.5 : 14, on: name === start || found.get(name)?.hop === n, dim: !found.has(name), k: null });
    }
  };
  const steps = walks.map((found, n) => {
    const fresh = [...found].filter(([, f]) => f.hop === n).map(([name]) => name);
    const notes = notesOf(found);
    const data = { step: n, new_names: fresh, notes_so_far: notes };
    if (n === 0) return { caption: `Start at ${start}, the name in the question.`, why: 'Nothing is collected yet.', render: draw(0), data };
    const year = fresh.filter((name) => YEARS.includes(name));
    const step = {
      caption: fresh.length ? `Step ${n}: ${fresh.length} new name${fresh.length === 1 ? '' : 's'}, ${notes.length} notes so far.` : `Step ${n}: nothing new.`,
      why: year.length ? path(found, year[0]).map((f) => `${f[0]} → ${f[2]} (${f[3]})`).join(', then ') : `New: ${fresh.join(', ') || 'none'}.`,
      render: draw(n), data,
    };
    if (n === Math.min(2, hops)) {
      const before = notesOf(walks[n - 1]).length;
      step.ask = { q: `${before} notes are collected so far. How many after step ${n}?`, kind: 'number', accept: notes.length, tolerance: 0, reveal: `${notes.length}. Each new name brings the note in which its fact was written, and notes already collected do not count twice.` };
    }
    return step;
  });
  return { height: HEIGHT, steps };
}

if (!customElements.get('note-graph')) customElements.define('note-graph', NoteGraph);
window.LA.flows.register('note-graph-walk', noteGraphWalk);
