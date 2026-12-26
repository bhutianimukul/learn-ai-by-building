// "RAG today 3: long context and prompt caching" lesson: the <whole-or-search> map and the flow "six-questions".
// Prices, formulas and the three token counts are copied from code/_lib/whole_corpus.py. If that file changes, change this
// copy too. No request is sent: everything is arithmetic on what the reader chose.

/* ---------- port-begin: whole_corpus.py ---------- */

const PRICES = {
  'Claude Sonnet 5.6': { input: 2, write_5m: 2.5, write_1h: 4, read: 0.1 },
  'Claude Opus 5.6': { input: 4, write_5m: 5, write_1h: 8, read: 0.2 },
  'Claude Haiku 5.5': { input: 0.1, write_5m: 0.125, write_1h: 0.2, read: 0.01 },
};
const HAIKU_LONG = { input: 0.5, write_5m: 0.625, write_1h: 1, read: 0.05 };
const QUESTION = 10.333333333333334; // tokens of a question, on average over the 30 of the handbook
const SEARCH = 268.46666666666664; // rules, 3 pages and the question, on average
const WHOLE = 1761; // the rules and all 25 pages

/** The price list for a prompt of this length. Haiku 5.5 has a second one above 100,000 tokens. */
const priceFor = (model, size) => (model === 'Claude Haiku 5.5' && size + QUESTION > 100000 ? HAIKU_LONG : PRICES[model]);
const warmShare = (perHour, lifetime) => 1 - Math.exp((-perHour * lifetime) / 60);
const writePrice = (price, lifetime) => (lifetime === 5 ? price.write_5m : price.write_1h);
function tokenPrice(perHour, lifetime, price) {
  const warm = warmShare(perHour, lifetime);
  return warm * price.read + (1 - warm) * writePrice(price, lifetime);
}
// Costs are in dollars per million questions, which is the same number as tokens × dollars per million tokens.
const wholeCost = (size, perHour, lifetime, price) => size * tokenPrice(perHour, lifetime, price) + QUESTION * price.input;
const searchCost = (price) => SEARCH * price.input;

function arrivals(perHour, count, seed = 7) {
  let [minute, s] = [0, seed];
  return Array.from({ length: count }, () => {
    const now = minute;
    s = (s * 48271) % 2147483647;
    minute += (-Math.log(s / 2147483647) * 60) / perHour;
    return now;
  });
}

/* ---------- port-end ---------- */

const RATE = [0.5, 1000];
const SIZE = [1000, 1000000];

/** The lowest traffic at which everything is the cheaper input, or null when no traffic is enough. */
function borderRate(size, model, lifetime) {
  const price = priceFor(model, size);
  const limit = searchCost(PRICES[model]);
  if (wholeCost(size, 1e6, lifetime, price) >= limit) return null;
  let [lo, hi] = [1e-3, 1e6];
  for (let i = 0; i < 60; i++) {
    const mid = Math.sqrt(lo * hi);
    if (wholeCost(size, mid, lifetime, price) >= limit) lo = mid; else hi = mid;
  }
  return hi;
}

const h = (tag, attrs = {}, ...kids) => {
  const n = ['svg', 'path', 'circle', 'g', 'text', 'rect', 'line'].includes(tag) ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const whole = (n) => Math.round(n).toLocaleString('en-US');
const money = (n) => (n < 10 ? `$${n.toFixed(2)}` : `$${whole(n)}`);
const rateText = (r) => (r < 10 ? String(+r.toFixed(1)) : whole(r));
/** Two leading digits, so that a slider gives numbers that are easy to say. */
const tidy = (x) => Number(x.toPrecision(2));
const toLog = (x, [lo, hi]) => Math.log(x / lo) / Math.log(hi / lo);
const fromLog = (t, [lo, hi]) => lo * (hi / lo) ** t;

/* ---------- <whole-or-search> ---------- */

const CSS = `
.part > whole-or-search { max-width: var(--wide); clear: right; }
whole-or-search { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
whole-or-search .ws-grid { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); }
whole-or-search .ws-map { padding: .75rem; min-width: 0; }
whole-or-search .ws-side { display: grid; gap: 1rem; align-content: start; padding: var(--box); border-left: 1px solid var(--line); }
whole-or-search svg { display: block; width: 100%; height: auto; cursor: crosshair; touch-action: manipulation; }
whole-or-search p { margin: 0; }
whole-or-search label, whole-or-search .ws-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
whole-or-search label b { color: var(--text); font-weight: 600; }
whole-or-search select, whole-or-search input[type=range] { width: 100%; }
whole-or-search .ws-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
whole-or-search .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 -3px 0 var(--text); }
whole-or-search .ws-verdict { font-weight: 600; line-height: 1.5; }
whole-or-search .ws-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
whole-or-search .ws-bars { display: grid; gap: .55rem; padding: var(--box); border-top: 1px solid var(--line); }
whole-or-search .ws-row { display: grid; grid-template-columns: 11rem minmax(0, 1fr) 6rem; gap: .75rem; align-items: center; font-size: .9375rem; line-height: 1.4; }
whole-or-search .ws-row b { text-align: right; font-variant-numeric: tabular-nums; font-weight: 600; }
whole-or-search .ws-bar { height: .75rem; min-width: 2px; border-radius: 3px; background: var(--control); }
whole-or-search .ws-row.best .ws-bar { background: var(--ok); }
.ws-bg { fill: var(--bg); } .ws-area { fill: var(--ok); opacity: .2; } .ws-edge { fill: none; stroke: var(--ok); stroke-width: 3; }
.ws-line { stroke: var(--line); } .ws-tick { fill: var(--muted); font: 15px var(--sans); } .ws-name { fill: var(--text); font: 17px var(--sans); }
.ws-dot { fill: var(--accent); stroke: var(--bg); stroke-width: 3; }
.ws-life { stroke: var(--ok); stroke-width: 10; stroke-linecap: butt; opacity: .55; }
@container (max-width: 700px) {
  whole-or-search .ws-grid { grid-template-columns: minmax(0, 1fr); }
  whole-or-search .ws-side { border-left: 0; border-top: 1px solid var(--line); }
  whole-or-search .ws-row { grid-template-columns: minmax(0, 1fr) auto; gap: .2rem .75rem; }
  whole-or-search .ws-row .ws-track { grid-column: 1 / -1; grid-row: 2; }
  .ws-tick { font-size: 20px; } .ws-name { font-size: 22px; }
}`;
if (!document.getElementById('whole-or-search-css')) document.head.append(h('style', { id: 'whole-or-search-css' }, CSS));

const BOX = { x: 70, y: 16, w: 510, h: 370 };
const px = (size) => BOX.x + toLog(size, SIZE) * BOX.w;
const py = (rate) => BOX.y + (1 - toLog(rate, RATE)) * BOX.h;

class WholeOrSearch extends HTMLElement {
  connectedCallback() {
    if (this.now) return;
    this.now = { size: WHOLE, perHour: 60, lifetime: 5, model: 'Claude Sonnet 5.6' };
    const uid = `ws-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });

    this.area = h('path', { class: 'ws-area' });
    this.edge = h('path', { class: 'ws-edge' });
    this.dot = h('circle', { class: 'ws-dot', r: 10 });
    const ticks = [[1000, '1,000'], [10000, '10,000'], [100000, '100,000'], [1000000, '1 million']].map(([v, name]) => h('g', {},
      h('line', { class: 'ws-line', x1: px(v), x2: px(v), y1: BOX.y, y2: BOX.y + BOX.h }),
      h('text', { class: 'ws-tick', x: px(v), y: BOX.y + BOX.h + 24, 'text-anchor': v === 1000000 ? 'end' : 'middle' }, name)));
    const rates = [1, 10, 100, 1000].map((v) => h('g', {},
      h('line', { class: 'ws-line', x1: BOX.x, x2: BOX.x + BOX.w, y1: py(v), y2: py(v) }),
      h('text', { class: 'ws-tick', x: BOX.x - 8, y: py(v) + 6, 'text-anchor': 'end' }, whole(v))));
    this.map = h('svg', { viewBox: '0 0 600 445', role: 'img', onclick: (e) => {
      const r = this.map.getBoundingClientRect();
      const [x, y] = [((e.clientX - r.left) / r.width) * 600, ((e.clientY - r.top) / r.height) * 445];
      const inside = (v) => Math.min(1, Math.max(0, v));
      this.now.size = tidy(fromLog(inside((x - BOX.x) / BOX.w), SIZE));
      this.now.perHour = tidy(fromLog(inside(1 - (y - BOX.y) / BOX.h), RATE));
      this.changed();
    } },
    h('rect', { class: 'ws-bg', x: BOX.x, y: BOX.y, width: BOX.w, height: BOX.h }), this.area, ...ticks, ...rates, this.edge,
    h('text', { class: 'ws-name', x: BOX.x + 10, y: BOX.y + 24 }, 'everything'),
    h('text', { class: 'ws-name', x: BOX.x + BOX.w - 10, y: BOX.y + 24, 'text-anchor': 'end' }, 'search'),
    h('text', { class: 'ws-tick', x: BOX.x + BOX.w / 2, y: 438, 'text-anchor': 'middle' }, 'tokens in the library'),
    h('text', { class: 'ws-tick', x: 16, y: BOX.y + BOX.h / 2, 'text-anchor': 'middle', transform: `rotate(-90 16 ${BOX.y + BOX.h / 2})` }, 'questions an hour'), this.dot);

    const slider = (key, range) => {
      const label = h('label', { for: `${uid}-${key}` });
      const input = h('input', { id: `${uid}-${key}`, type: 'range', min: 0, max: 200, step: 1, oninput: () => { this.now[key] = tidy(fromLog(input.value / 200, range)); this.changed(); } });
      return { label, input, range, row: h('div', {}, label, input) };
    };
    this.size = slider('size', SIZE);
    this.rate = slider('perHour', RATE);
    this.model = h('select', { id: `${uid}-model`, onchange: () => { this.now.model = this.model.value; this.changed(); } }, ...Object.keys(PRICES).map((m) => h('option', { value: m }, m)));
    this.lives = [[5, '5 minutes'], [60, '1 hour']].map(([value, name]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.now.lifetime = value; this.changed(); } }, name);
      b.minutes = value;
      return b;
    });
    this.verdict = h('p', { class: 'ws-verdict', role: 'status' });
    this.note = h('p', { class: 'ws-note' });
    this.bars = h('div', { class: 'ws-bars' });
    this.append(
      h('div', { class: 'ws-grid' }, h('div', { class: 'ws-map' }, this.map),
        h('div', { class: 'ws-side' }, this.size.row,
          h('button', { type: 'button', class: 'btn', onclick: () => { this.now.size = WHOLE; this.changed(); } }, `The handbook: ${whole(WHOLE)} tokens`),
          this.rate.row,
          h('div', {}, h('span', { class: 'ws-label' }, 'Lifetime of the cache'), h('div', { class: 'ws-buttons', role: 'group', 'aria-label': 'Lifetime of the cache' }, ...this.lives)),
          h('div', {}, h('label', { for: this.model.id }, 'Model (prices of 26 December 2026)'), this.model),
          this.verdict, this.note)),
      this.bars);
    this.draw();
  }

  get value() { return this.now ? JSON.stringify(this.now) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { size, perHour, lifetime, model } = this.now;
    const price = priceFor(model, size);
    const search = searchCost(PRICES[model]);
    const cached = wholeCost(size, perHour, lifetime, price);
    const plain = (size + QUESTION) * price.input;
    const warm = warmShare(perHour, lifetime);

    const points = [];
    for (let i = 0; i <= 120; i++) {
      const at = fromLog(i / 120, SIZE);
      const rate = borderRate(at, model, lifetime);
      if (rate === null || rate > RATE[1]) break;
      points.push(`${px(at).toFixed(1)} ${Math.min(BOX.y + BOX.h, py(rate)).toFixed(1)}`);
    }
    const last = points.length ? points.at(-1).split(' ')[0] : BOX.x;
    this.edge.setAttribute('d', points.length ? `M${points.join('L')}L${last} ${BOX.y}` : '');
    this.area.setAttribute('d', points.length ? `M${BOX.x} ${BOX.y}L${points.join('L')}L${last} ${BOX.y}Z` : '');
    this.dot.setAttribute('cx', px(size));
    this.dot.setAttribute('cy', py(perHour));

    for (const [s, v, text] of [[this.size, size, `Tokens in the library: ${whole(size)}`], [this.rate, perHour, `Questions an hour: ${rateText(perHour)}`]]) {
      s.input.value = Math.round(toLog(v, s.range) * 200);
      s.input.setAttribute('aria-valuetext', text);
      const [name, number] = text.split(': ');
      s.label.replaceChildren(`${name}: `, h('b', {}, number));
    }
    this.model.value = model;
    this.lives.forEach((b) => b.setAttribute('aria-pressed', String(b.minutes === lifetime)));

    const better = cached < search;
    const times = better ? search / cached : cached / search;
    this.verdict.textContent = times < 1.05 ? 'A draw: both inputs cost about the same.'
      : better ? `Everything is cheaper. Search costs ${times.toFixed(1)} times as much.` : `Search is cheaper. Everything costs ${times < 10 ? times.toFixed(1) : whole(times)} times as much.`;
    this.note.textContent = `${Math.round(warm * 100)}% of the questions find the cache alive.${price === HAIKU_LONG ? ' Over 100,000 tokens, this model uses its dearer price list.' : ''}`;
    this.map.setAttribute('aria-label', `Map of library size and questions an hour. ${this.verdict.textContent}`);

    const rows = [['Search, 3 pages', search], ['Everything, no cache', plain], ['Everything, cached', cached]];
    const most = Math.max(...rows.map((r) => r[1]));
    const least = Math.min(...rows.map((r) => r[1]));
    this.bars.replaceChildren(h('p', { class: 'ws-note' }, 'Input for a million questions, on average'),
      ...rows.map(([name, v]) => h('div', { class: `ws-row${v === least ? ' best' : ''}` }, h('span', {}, name),
        h('div', { class: 'ws-track' }, h('div', { class: 'ws-bar', style: `width:${((v / most) * 100).toFixed(2)}%` })), h('b', {}, money(v)))));
  }
}

/* ---------- flow: six-questions ---------- */

function sixQuestions(input) {
  const { size, perHour, lifetime, model } = input ? JSON.parse(input) : { size: WHOLE, perHour: 60, lifetime: 5, model: 'Claude Sonnet 5.6' };
  const price = priceFor(model, size);
  const search = searchCost(PRICES[model]);
  const times = arrivals(perHour, 6);
  let sum = 0;
  const seen = times.map((t, i) => {
    const gap = i ? t - times[i - 1] : null;
    const warm = i > 0 && gap < lifetime;
    const cost = size * (warm ? price.read : writePrice(price, lifetime)) + QUESTION * price.input;
    sum += cost;
    return { t, gap, warm, cost, average: sum / (i + 1) };
  });
  const end = times[5] + lifetime;
  const minutes = (m) => (m < 1 ? `${Math.max(1, Math.round(m * 60))} seconds` : m < 120 ? `${m.toFixed(1)} minutes` : `${(m / 60).toFixed(1)} hours`);
  const most = Math.max(search, ...seen.map((s) => s.average), ...seen.map((s) => s.cost));

  const draw = (k) => (layer, api) => {
    const [left, right] = [16, api.W - 16];
    const x = (t) => left + (t / end) * (right - left);
    const now = seen[k];
    api.text('head', left, 24, 'the cache is alive', { muted: true });
    api.h('line', { 'data-id': 'axis', x1: left, x2: right, y1: 62, y2: 62, class: 'ws-line' });
    seen.slice(0, k + 1).forEach((s, i) => {
      const until = i < k ? Math.min(s.t + lifetime, times[i + 1]) : s.t + lifetime;
      api.h('line', { 'data-id': `life-${i}`, class: 'ws-life', x1: x(s.t), x2: x(until), y1: 62, y2: 62 });
      api.h('circle', { 'data-id': `q-${i}`, class: 'ws-dot', cx: x(s.t), cy: 62, r: i === k ? 9 : 5 });
    });
    api.text('clock', left, 96, `question ${k + 1}, at ${minutes(now.t || 0)}`.replace('at 1 seconds', 'at the start'), { on: true });
    const top = 116;
    const w = api.narrow ? api.W - 32 : 330;
    api.box('library', left, top, w, 54, `library: ${now.warm ? 'read' : 'written'}`, { sub: `${whole(size)} tokens × $${now.warm ? price.read : writePrice(price, lifetime)}`, on: now.warm, k: 'usage' });
    api.box('question', api.narrow ? left : left + w + 12, api.narrow ? top + 62 : top, api.narrow ? w : right - left - w - 12, 54, 'question: fresh', { sub: `about 10 tokens × $${price.input}`, k: 'usage' });
    const y = api.narrow ? top + 150 : top + 88;
    const bar = (id, row, name, value, on) => {
      api.text(`${id}-name`, left, y + row * 46, name, { muted: !on });
      api.text(`${id}-value`, right, y + row * 46, money(value), { anchor: 'end', on, k: 'average' });
      api.h('rect', { 'data-id': `${id}-bar`, x: left, y: y + row * 46 + 8, width: Math.max(2, (value / most) * (right - left)), height: 9, rx: 3, fill: on ? 'var(--ok)' : 'var(--control)' });
    };
    bar('all', 0, 'everything, average so far', now.average, now.average < search);
    bar('one', 1, 'search', search, search <= now.average);
  };
  // The question goes to the first cold question after the start, or to the second one when all are warm.
  const cold = seen.findIndex((s, i) => i > 0 && !s.warm);
  const asked = cold > 0 ? cold : 1;
  return {
    height: 300,
    steps: [
      ...seen.map((s, k) => ({
        caption: k === 0 ? 'The first question finds no cache. The whole library is written.' : `${minutes(s.gap)} later: the library is ${s.warm ? 'read' : 'written again'}.`,
        why: s.warm ? 'Reading also starts the lifetime again.' : k ? `The last question was more than ${minutes(lifetime)} ago.`.replace('60.0 minutes', '1 hour').replace('5.0', '5') : 'Costs are dollars for a million questions like this one.',
        render: draw(k),
        data: { usage: { library: `${whole(size)} tokens, ${s.warm ? 'read' : 'written'}`, cost: money(s.cost) }, average: money(s.average) },
        ask: k === asked ? { q: `The next question comes ${minutes(s.gap)} after the last one. The lifetime is ${lifetime === 5 ? '5 minutes' : '1 hour'}. What happens to the library?`, choices: ['it is read', 'it is written again'], accept: s.warm ? 'it is read' : 'it is written again', reveal: s.warm ? 'The cache was still alive.' : 'The cache had expired, so everything is written again, at the write price.' } : undefined,
      })),
      { caption: `After six questions: ${money(seen[5].average)} on average, against ${money(search)} for a search.`,
        why: 'The first write still weighs a lot after only six questions. The map shows the average in the long run.', render: draw(5), data: { usage: seen.map((s) => (s.warm ? 'read' : 'written')), average: money(seen[5].average) } },
    ],
  };
}

if (!customElements.get('whole-or-search')) customElements.define('whole-or-search', WholeOrSearch);
window.LA.flows.register('six-questions', sixQuestions);
