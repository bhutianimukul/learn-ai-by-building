// "Metadata filtering" lesson: the <filter-map> and the flow "three-ways-to-filter".
// The notes, the graph and the searches are copied from code/_lib/field_notes.py. If that file changes, change this copy
// too. Everything is computed here, from the question, the filter and the settings that the reader chose.

/* ---------- port-begin: field_notes.py ---------- */

const TOPICS = [['doors', 180, 200], ['batteries', 420, 150], ['winter', 200, 480], ['screens', 430, 420],
  ['refunds', 330, 760], ['pickup codes', 640, 640], ['the app', 820, 300], ['sign-in', 800, 760]];
const QUESTIONS = ['The door will not open', 'The battery is empty too soon', 'The lock is frozen', 'The screen stays dark',
  'A customer wants money back', 'The code is refused', 'The app closes by itself', 'I cannot sign in'];
const K = 5;

function randomNumbers(seed) {
  let s = seed;
  return () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
}

function makeNotes(count = 600) {
  const r = randomNumbers(7);
  return Array.from({ length: count }, () => {
    const [topic, cx, cy] = TOPICS[Math.trunc(r() * 8)];
    const x = Math.trunc(cx + (r() + r() + r() - 1.5) * 200);
    const y = Math.trunc(cy + (r() + r() + r() - 1.5) * 200);
    const c = r();
    const p = r();
    const city = c < 0.5 ? 'Northgate' : c < 0.88 ? 'Overby' : c < 0.98 ? 'Aldham' : 'Wexcombe';
    const product = p < (['the app', 'sign-in', 'pickup codes'].includes(topic) ? 0.85 : 0.04) ? 'app' : 'locker';
    return { x, y, topic, city, product };
  });
}

function makePlaces(count = 40) {
  const r = randomNumbers(99);
  return Array.from({ length: count }, (_, i) => {
    const [, x, y] = TOPICS[i % 8];
    return [Math.trunc(x + (r() - 0.5) * 160), Math.trunc(y + (r() - 0.5) * 160)];
  });
}

const NOTES = makeNotes();
const PLACES = makePlaces();
const distance = (place, n) => (place[0] - NOTES[n].x) ** 2 + (place[1] - NOTES[n].y) ** 2;
const nearest = (place, notes, k) => notes.map((n) => [distance(place, n), n]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, k).map((p) => p[1]);

const LINKS = NOTES.map(() => []);
for (let i = 1; i < NOTES.length; i++) {
  for (const other of nearest([NOTES[i].x, NOTES[i].y], Array.from({ length: i }, (_, n) => n), 6)) {
    LINKS[i].push(other);
    LINKS[other].push(i);
  }
}

const before = (a, b) => a[0] - b[0] || a[1] - b[1];
/** Puts an entry into a sorted list, as Python's insort does. */
function insort(list, entry) {
  let i = list.length;
  while (i > 0 && before(list[i - 1], entry) > 0) i--;
  list.splice(i, 0, entry);
}

/** The filtered graph search. `trace` keeps, for every note it stood on, how many were compared and what was on the list. */
function filteredWalk(place, keep, ef, enter = () => true) {
  const first = [distance(place, 0), 0];
  const seen = new Set([0]);
  const todo = [first];
  const best = keep(0) ? [first] : [];
  const trace = [];
  while (todo.length) {
    const [far, here] = todo.shift();
    if (best.length === ef && far > best.at(-1)[0]) break;
    for (const n of LINKS[here]) {
      if (seen.has(n) || !enter(n)) continue;
      seen.add(n);
      const d = distance(place, n);
      if (best.length < ef || d < best.at(-1)[0]) {
        insort(todo, [d, n]);
        if (keep(n)) { insort(best, [d, n]); best.length = Math.min(best.length, ef); }
      }
    }
    trace.push({ here, compared: seen.size, list: best.map((b) => b[1]) });
  }
  return { list: best.map((b) => b[1]), seen: [...seen], trace };
}

const FILTERS = {
  Northgate: { label: 'City is Northgate', keep: (n) => NOTES[n].city === 'Northgate' },
  Overby: { label: 'City is Overby', keep: (n) => NOTES[n].city === 'Overby' },
  Aldham: { label: 'City is Aldham', keep: (n) => NOTES[n].city === 'Aldham' },
  Wexcombe: { label: 'City is Wexcombe', keep: (n) => NOTES[n].city === 'Wexcombe' },
  app: { label: 'Product is app', keep: (n) => NOTES[n].product === 'app' },
};
const everything = () => true;
const matchesOf = (keep) => NOTES.map((_, n) => n).filter(keep);

const METHODS = {
  pre: { label: 'Filter first', run(place, keep) { const all = matchesOf(keep); return { found: nearest(place, all, K), compared: all, passed: null }; } },
  post: { label: 'Filter afterwards', run(place, keep, ef) { const w = filteredWalk(place, everything, ef); const passed = w.list.filter(keep); return { found: passed.slice(0, K), compared: w.seen, passed: passed.length, list: w.list }; } },
  walk: { label: 'Filter during the walk', run(place, keep, ef) { const w = filteredWalk(place, keep, ef); return { found: w.list.slice(0, K), compared: w.seen, passed: null, trace: w.trace }; } },
};

/** What one method gives, next to the true nearest notes that pass the filter. */
function judge(method, place, keep, ef) {
  const run = METHODS[method].run(place, keep, ef);
  const truth = nearest(place, matchesOf(keep), K);
  return { ...run, truth, right: run.found.filter((n) => truth.includes(n)).length };
}

/* ---------- port-end ---------- */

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
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
/** Many dots as one path: a line of almost no length with round ends is a dot. */
const dots = (notes, sx = (x) => x, sy = sx) => notes.map((n) => `M${sx(NOTES[n].x)} ${sy(NOTES[n].y)}h.01`).join('');

/* ---------- <filter-map> ---------- */

const CSS = `
.part > filter-map { max-width: var(--wide); clear: right; }
filter-map { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
filter-map .fm-grid { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); }
filter-map .fm-side { padding: var(--box); border-left: 1px solid var(--line); display: grid; gap: 1rem; align-content: start; }
filter-map .fm-map { padding: .75rem; min-width: 0; }
filter-map svg { display: block; width: 100%; height: auto; cursor: crosshair; border-radius: 8px; touch-action: manipulation; }
filter-map svg:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
filter-map label, filter-map .fm-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
filter-map select { width: 100%; }
filter-map input[type=range] { width: 100%; }
filter-map .fm-buttons { display: grid; gap: .5rem; }
filter-map .fm-buttons .btn { text-align: left; }
filter-map .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 3px 0 0 var(--text); }
filter-map p { margin: 0; }
filter-map .fm-result { line-height: 1.6; }
filter-map .fm-result b { font-weight: 600; }
filter-map .fm-key { display: flex; flex-wrap: wrap; gap: .25rem 1rem; padding: 0 .75rem .75rem; color: var(--muted); font-size: .8125rem; line-height: 1.5; }
filter-map .fm-key span { display: inline-flex; align-items: center; gap: .4rem; }
filter-map .fm-key svg { width: 16px; height: 16px; flex: none; cursor: default; }
filter-map .bad { color: var(--bad); } filter-map .ok { color: var(--ok); }
.fm-dot { fill: none; stroke-linecap: round; }
.fm-out { stroke: var(--control); opacity: .55; } .fm-in { stroke: var(--text); }
.fm-cmp { stroke: var(--ok); opacity: .32; }
.fm-hit { fill: var(--accent); stroke: var(--bg); stroke-width: 3; }
.fm-miss { fill: none; stroke: var(--bad); stroke-width: 5; }
.fm-q { fill: none; stroke: var(--accent); stroke-width: 6; }
.fm-name { fill: var(--muted); font: 30px var(--sans); text-anchor: middle; paint-order: stroke; stroke: var(--bg); stroke-width: 8px; }
.fm-bg { fill: var(--bg); }
.fm-slot { fill: none; stroke: var(--control); } .fm-slot.in { fill: var(--accent); stroke: var(--accent); } .fm-slot.no { fill: var(--line); }
.fm-bar { fill: var(--ok); opacity: .45; }
@container (max-width: 700px) {
  filter-map .fm-grid { grid-template-columns: minmax(0, 1fr); }
  filter-map .fm-side { border-left: 0; border-top: 1px solid var(--line); }
  .fm-name { font-size: 40px; }
}`;
if (!document.getElementById('filter-map-css')) document.head.append(h('style', { id: 'filter-map-css' }, CSS));

const START = { place: PLACES[2], question: 2, filter: 'Aldham', method: 'post', ef: 20 };

class FilterMap extends HTMLElement {
  connectedCallback() {
    if (this.now) return;
    this.now = { ...START };
    const uid = `fm-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });

    const layer = (cls, width) => h('path', { class: `fm-dot ${cls}`, 'stroke-width': width });
    this.layers = { cmp: layer('fm-cmp', 32), out: layer('fm-out', 9), inside: layer('fm-in', 14) };
    this.marks = h('g');
    this.map = h('svg', { viewBox: '-90 -100 1180 1130', tabindex: '0', role: 'application',
      'aria-label': 'Map of 600 notes. Click to ask at a place, or move the question with the arrow keys.',
      onclick: (e) => {
        const box = this.map.getBoundingClientRect();
        this.moveTo([Math.round(((e.clientX - box.left) / box.width) * 1180 - 90), Math.round(((e.clientY - box.top) / box.height) * 1130 - 100)]);
      },
      onkeydown: (e) => {
        const step = { ArrowLeft: [-40, 0], ArrowRight: [40, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] }[e.key];
        if (!step) return;
        e.preventDefault();
        this.moveTo([Math.min(1080, Math.max(-80, this.now.place[0] + step[0])), Math.min(1020, Math.max(-90, this.now.place[1] + step[1]))]);
      } },
    h('rect', { class: 'fm-bg', x: -90, y: -100, width: 1180, height: 1130 }), this.layers.cmp, this.layers.out, this.layers.inside,
    ...TOPICS.map(([name, x, y]) => h('text', { class: 'fm-name', x, y: y - 108 }, name)), this.marks);

    const pick = (id, label, options, onpick) => {
      const select = h('select', { id: `${uid}-${id}`, onchange: () => onpick(select.value) }, ...options.map(([value, text]) => h('option', { value }, text)));
      return [select, h('div', {}, h('label', { for: select.id }, label), select)];
    };
    const [question, questionRow] = pick('q', 'Question', [...QUESTIONS.map((q, i) => [String(i), q]), ['', 'A place you chose on the map']], (v) => {
      if (v !== '') { this.now.place = PLACES[+v]; this.now.question = +v; }
      this.changed();
    });
    const [filter, filterRow] = pick('f', 'Filter', Object.entries(FILTERS).map(([key, f]) => [key, `${f.label} (${matchesOf(f.keep).length} of 600)`]), (v) => { this.now.filter = v; this.changed(); });
    this.question = question;
    this.filter = filter;
    this.buttons = Object.entries(METHODS).map(([key, m]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.now.method = key; this.changed(); } }, m.label);
      b.method = key;
      return b;
    });
    this.efLabel = h('label', { for: `${uid}-ef` });
    this.ef = h('input', { id: `${uid}-ef`, type: 'range', min: 5, max: 60, step: 5, oninput: () => { this.now.ef = +this.ef.value; this.changed(); } });
    this.result = h('p', { class: 'fm-result', role: 'status' });

    const sample = (...kids) => h('svg', { viewBox: '-20 -20 40 40', 'aria-hidden': 'true' }, ...kids);
    const key = (icon, text) => h('span', {}, icon, text);
    const dot = (cls, w) => h('path', { class: `fm-dot ${cls}`, 'stroke-width': w, d: 'M0 0h.01' });
    this.append(h('div', { class: 'fm-grid' },
      h('div', {}, h('div', { class: 'fm-map' }, this.map),
        h('div', { class: 'fm-key' },
          key(sample(dot('fm-in', 16)), 'passes the filter'), key(sample(dot('fm-out', 11)), 'does not'),
          key(sample(dot('fm-cmp', 38), dot('fm-out', 11)), 'compared'),
          key(sample(h('circle', { class: 'fm-hit', r: 14 })), 'result'),
          key(sample(h('circle', { class: 'fm-miss', r: 14 })), 'missed'))),
      h('div', { class: 'fm-side' }, questionRow, filterRow,
        h('div', {}, h('span', { class: 'fm-label' }, 'When to filter'), h('div', { class: 'fm-buttons', role: 'group', 'aria-label': 'When to filter' }, ...this.buttons)),
        h('div', {}, this.efLabel, this.ef), this.result)));
    this.draw();
  }

  get value() { return this.now ? JSON.stringify(this.now) : undefined; }

  moveTo(place) {
    this.now.place = place;
    this.now.question = null;
    this.changed();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { place, question, filter, method, ef } = this.now;
    const { keep } = FILTERS[filter];
    const { found, compared, truth, right, passed } = judge(method, place, keep, ef);
    this.question.value = question ?? '';
    this.filter.value = filter;
    this.ef.value = ef;
    this.ef.disabled = method === 'pre';
    this.efLabel.textContent = method === 'pre' ? 'Length of the list (not used: every matching note is compared)' : `Length of the list (ef): ${ef}`;
    this.buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.method === method)));
    this.layers.cmp.setAttribute('d', dots(compared));
    this.layers.out.setAttribute('d', dots(NOTES.map((_, n) => n).filter((n) => !keep(n))));
    this.layers.inside.setAttribute('d', dots(matchesOf(keep)));
    const ring = (cls, n, r) => h('circle', { class: cls, cx: NOTES[n].x, cy: NOTES[n].y, r });
    this.marks.replaceChildren(
      ...truth.filter((n) => !found.includes(n)).map((n) => ring('fm-miss', n, 15)),
      ...found.map((n) => ring('fm-hit', n, 14)),
      h('path', { class: 'fm-q', d: `M${place[0] - 26} ${place[1]}h52M${place[0]} ${place[1] - 26}v52` }));
    this.result.replaceChildren(
      h('b', { class: found.length === K && right === K ? 'ok' : 'bad' }, `${found.length} of ${K} came back`),
      right === found.length ? '' : `, and ${right} of them are right`, '. ',
      passed == null ? '' : `Of the ${ef} on the list, ${passed} passed the filter. `,
      h('b', {}, `${plural(compared.length, 'note')} compared.`));
  }
}

/* ---------- flow: three-ways-to-filter ---------- */

function threeWays(input) {
  const { place, filter, ef } = input ? JSON.parse(input) : START;
  const { keep, label } = FILTERS[filter];
  const all = matchesOf(keep);
  const [pre, post, walk] = ['pre', 'post', 'walk'].map((m) => judge(m, place, keep, ef));
  const rest = NOTES.map((_, n) => n).filter((n) => !keep(n));

  // The map is 330 units wide and stands on the left, or on top when the player is narrow.
  const S = 330 / 1180;
  const at = (api) => {
    const left = api.narrow ? 15 : 8;
    return [(x) => +(left + (x + 90) * S).toFixed(1), (y) => +(8 + (y + 100) * S).toFixed(1)];
  };
  const map = (api, { compared = [], found = [], here = null } = {}) => {
    const [sx, sy] = at(api);
    api.h('rect', { class: 'fm-bg', x: sx(-90), y: sy(-100), width: 330, height: +(1130 * S).toFixed(1), rx: 8 });
    if (compared.length) api.h('path', { class: 'fm-dot fm-cmp', 'stroke-width': 9, d: dots(compared, sx, sy) });
    api.h('path', { class: 'fm-dot fm-out', 'stroke-width': 2.6, d: dots(rest, sx, sy) });
    api.h('path', { class: 'fm-dot fm-in', 'stroke-width': 4.2, d: dots(all, sx, sy) });
    found.forEach((n, i) => api.h('circle', { 'data-id': `hit-${i}`, class: 'fm-hit', cx: sx(NOTES[n].x), cy: sy(NOTES[n].y), r: 5, 'stroke-width': 1 }));
    api.h('path', { class: 'fm-q', style: 'stroke-width:2.4', d: `M${sx(place[0]) - 8} ${sy(place[1])}h16M${sx(place[0])} ${sy(place[1]) - 8}v16` });
    if (here != null) api.h('circle', { 'data-id': 'here', cx: sx(NOTES[here].x), cy: sy(NOTES[here].y), r: 9, fill: 'none', stroke: 'var(--accent)', 'stroke-width': 2 });
  };
  const X = (api) => (api.narrow ? 15 : 366);
  const Y = (api) => (api.narrow ? 352 : 40);
  const say = (api, lines) => lines.forEach((line, i) => api.text(`line-${i}`, X(api), Y(api) + i * 26, line, { k: null, muted: i > 0 }));
  /** The list of ef places. A filled one passes the filter, a grey one does not, an empty one is still free. */
  const slots = (api, list, known, top) => {
    for (let i = 0; i < ef; i++) {
      const cls = i >= list.length ? '' : !known || !keep(list[i]) ? ' no' : ' in';
      api.h('rect', { 'data-id': `slot-${i}`, class: `fm-slot${cls}`, x: X(api) + (i % 20) * 16.4, y: top + Math.floor(i / 20) * 18, width: 12, height: 12, rx: 3 });
    }
  };

  const { trace } = walk;
  const stops = [...new Set([0.1, 0.4, 1].map((f) => Math.max(1, Math.round(trace.length * f)) - 1))];
  const full = trace.findIndex((t) => t.list.length === ef);
  const best = [['pre', pre], ['post', post], ['walk', walk]];
  const good = best.filter(([, r]) => r.right === Math.min(K, all.length));
  const least = Math.min(...good.map(([, r]) => r.compared.length));
  const winners = good.filter(([, r]) => r.compared.length === least).map(([m]) => METHODS[m].label);
  const most = Math.max(...best.map(([, r]) => r.compared.length));

  return {
    height: 336,
    steps: [
      { caption: `600 notes. ${all.length} pass the filter: ${label}.`, why: 'The cross is your question. Near means similar.',
        render: (l, api) => { map(api); say(api, ['Bright: passes the filter', 'Dim: does not', `Wanted: the ${K} nearest bright ones`]); },
        data: { filter: label, matches: all.length } },
      { caption: `Filter first: compare the question with all ${all.length}, keep ${K}.`, why: 'Always right. The price is the number of matches.',
        render: (l, api) => { map(api, { compared: pre.compared, found: pre.found }); say(api, ['Filter first', `compared: ${pre.compared.length}`, `right: ${pre.right} of ${K}`]); },
        data: { compared: pre.compared.length, results: pre.found } },
      { caption: `Filter afterwards: first walk the graph as if there were no filter.`, why: `It compares ${post.compared.length} notes and keeps the ${ef} nearest.`,
        render: (l, api) => { map(api, { compared: post.compared }); say(api, ['Filter afterwards', `compared: ${post.compared.length}`, `the list: ${ef} notes, not checked yet`]); slots(api, post.list, false, Y(api) + 74); },
        data: { compared: post.compared.length, list: post.list } },
      { caption: `Now check the list. ${post.passed} of ${ef} pass.`, why: post.found.length < K ? `So you get ${plural(post.found.length, 'result')} and not ${K}. Nothing reports an error.` : 'Enough for five results, this time.',
        render: (l, api) => { map(api, { compared: post.compared, found: post.found }); say(api, ['Filter afterwards', `compared: ${post.compared.length}`, `right: ${post.right} of ${K}`]); slots(api, post.list, true, Y(api) + 74); },
        data: { passed: post.passed, results: post.found },
        ask: { q: `${all.length} of the 600 notes pass the filter. How many of the ${ef} on the list do?`, kind: 'number', accept: post.passed, reveal: `${post.passed}. The average share would give about ${(ef * all.length / 600).toFixed(1)}, but the list comes from one corner of the map.` } },
      ...stops.map((s, i) => {
        const { here, compared, list } = trace[s];
        const last = i === stops.length - 1;
        return {
          caption: last ? `The walk ends: ${compared} compared, ${list.length} of ${ef} places filled.` : `Filter during the walk: ${compared} compared, ${list.length} of ${ef} places filled.`,
          why: last ? (full < 0 ? 'The list never filled up, so nothing told the walk to stop. It saw everything it could reach.' : 'The list is full and nothing nearer is open.') : 'It walks over every note, and only the bright ones get a place.',
          render: (l, api) => { map(api, { compared: walk.compared.slice(0, compared), found: last ? walk.found : [], here }); say(api, ['Filter during the walk', `compared: ${compared}`, last ? `right: ${walk.right} of ${K}` : 'the ring: where it stands']); slots(api, list, true, Y(api) + 74); },
          data: { standsOn: here, compared, list },
        };
      }),
      { caption: 'The same question, three prices.', why: 'Change the filter or the question above, and the order can change.',
        render: (l, api) => {
          best.forEach(([m, r], i) => {
            const y = 34 + i * 96;
            api.text(`name-${m}`, 15, y, METHODS[m].label, { k: null });
            api.h('rect', { 'data-id': `bar-${m}`, class: 'fm-bar', x: 15, y: y + 12, width: Math.max(3, (r.compared.length / most) * (api.W - 130)), height: 18, rx: 4 });
            api.text(`cost-${m}`, 15 + Math.max(3, (r.compared.length / most) * (api.W - 130)) + 10, y + 27, `${r.compared.length}`, { k: null });
            api.text(`right-${m}`, 15, y + 54, `${r.right} of ${K} right`, { k: null, muted: true });
          });
        },
        data: Object.fromEntries(best.map(([m, r]) => [METHODS[m].label, { compared: r.compared.length, right: r.right }])),
        ask: { q: 'Which way gets every right note here with the fewest comparisons?', choices: best.map(([m]) => METHODS[m].label), accept: winners, reveal: `${winners.join(' and ')}, with ${least} compared.` } },
    ],
  };
}

if (!customElements.get('filter-map')) customElements.define('filter-map', FilterMap);
window.LA.flows.register('three-ways-to-filter', threeWays);
