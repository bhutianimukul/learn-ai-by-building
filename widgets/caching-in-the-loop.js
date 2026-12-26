// "Caching inside the loop" lesson: the <loop-cache> bars and the flow "cache-walk".
// The session, the rules and the prices are a copy of code/_lib/loop_cache.py. If that file changes, change this copy too.
// No request is sent: everything is arithmetic on an invented session.

/* ---------- port-begin: loop_cache.py ---------- */

const HEAD = [['tools', 'v1', 12000], ['system', 'v1', 4000], ['project', 'v1', 2000]];
const ADDED = [600, 4200, 900, 7800, 1500, 3000, 500, 5200, 1100, 2400];
const LOOK_BACK = 20;
const PRICES = {
  'Opus 5.6': { input: 4, w5: 5, w60: 8, read: 0.2 },
  'Sonnet 5.6': { input: 2, w5: 2.5, w60: 4, read: 0.1 },
  'Haiku 5.5': { input: 0.1, w5: 0.125, w60: 0.2, read: 0.01 },
};
const size = (blocks) => blocks.reduce((sum, b) => sum + b[2], 0);
const calmSession = () => ADDED.map((_, n) => [...HEAD, ...ADDED.slice(0, n + 1).map((t, i) => [`turn ${i + 1}`, 'v1', t])]);

/** The ten requests after an event at turn `at`. */
function requestsFor(event, at) {
  const edit = (name) => (r, turn) => r.map((b) => (b[0] === name && turn >= at ? [b[0], 'v2', b[2]] : b));
  const place = HEAD.length + at - 1;
  const change = {
    tools: edit('tools'),
    project: edit('project'),
    system: edit('system'),
    clock: (r, turn) => r.map((b) => (b[0] === 'system' ? [b[0], `10:${String(turn).padStart(2, '0')}`, b[2]] : b)),
    note: (r, turn) => (turn >= at ? [...r.slice(0, place), ['note', 'The mode is now: plan only.', 100], ...r.slice(place)] : r),
    compact: (r, turn) => (turn >= at ? [...HEAD, ['summary', 'v1', 1500], ...r.slice(place)] : r),
  }[event];
  return change ? calmSession().map((r, i) => change(r, i + 1)) : calmSession();
}

function run({ event, at, lifetime }) {
  const entries = new Map();
  const key = (model, blocks, end) => `${model}|${JSON.stringify(blocks.slice(0, end))}`;
  return requestsFor(event, at).map((blocks, i) => {
    const turn = i + 1;
    const model = turn !== at ? 'Opus 5.6' : { sonnet: 'Sonnet 5.6', haiku: 'Haiku 5.5' }[event] || 'Opus 5.6';
    const minute = turn + (event === 'pause' && turn >= at ? 10 : 0);
    const marks = [2, blocks.length];
    let found = 0;
    let looked = 0;
    for (const mark of [...marks].reverse()) {
      for (let end = mark; end > Math.max(0, mark - LOOK_BACK) && !found; end--) {
        looked++;
        const used = entries.get(key(model, blocks, end));
        if (used !== undefined && minute - used < lifetime) found = end;
      }
      if (found) break;
    }
    for (const end of marks) if (end >= found || entries.has(key(model, blocks, end))) entries.set(key(model, blocks, end), minute);
    if (found) entries.set(key(model, blocks, found), minute);
    const [read, written] = [size(blocks.slice(0, found)), size(blocks.slice(found))];
    const p = PRICES[model];
    return { turn, blocks, model, found, looked, minute, sent: size(blocks), read, written, dollars: (read * p.read + written * (lifetime === 5 ? p.w5 : p.w60)) / 1e6 };
  });
}

/* ---------- port-end ---------- */

const EVENTS = [
  ['none', 'nothing changes'], ['note', 'a message tells it'], ['tools', 'a tool changes'], ['system', 'the system prompt is edited'],
  ['project', "the project's rules change"], ['clock', 'a clock in the system prompt'], ['pause', 'a break of ten minutes'],
  ['sonnet', 'this turn on Sonnet 5.6'], ['haiku', 'this turn on Haiku 5.5'], ['compact', 'compaction'],
];
const START = { event: 'none', at: 6, lifetime: 5, turn: 6 };
const n0 = (n) => Math.round(n).toLocaleString('en-US');
const usd = (n) => `$${n.toFixed(3)}`;
const totalOf = (rows, k) => rows.reduce((s, r) => s + r[k], 0);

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

/* ---------- <loop-cache> ---------- */

const CSS = `
.part > loop-cache { max-width: var(--wide); clear: right; }
loop-cache { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
loop-cache p { margin: 0; }
loop-cache .lc-controls { display: grid; grid-template-columns: 1.3fr 1fr auto; gap: 1rem; align-items: end; padding: var(--box); border-bottom: 1px solid var(--line); }
loop-cache label, loop-cache .lc-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
loop-cache label b { color: var(--text); font-weight: 600; }
loop-cache select, loop-cache input[type=range] { width: 100%; }
loop-cache .lc-lives { display: flex; gap: .5rem; }
loop-cache .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 -3px 0 var(--text); }
loop-cache .lc-bars { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: .4rem; padding: var(--box) var(--box) .5rem; }
loop-cache .lc-bar { appearance: none; display: grid; grid-template-rows: 11rem auto; gap: .35rem; min-width: 0; padding: .25rem .15rem; border: 1px solid transparent; border-radius: 6px; background: none; color: var(--muted); font: inherit; font-size: .875rem; cursor: pointer; }
loop-cache .lc-bar[aria-pressed=true] { border-color: var(--text); color: var(--text); font-weight: 600; }
loop-cache .lc-stack { display: flex; flex-direction: column; justify-content: flex-end; }
loop-cache .lc-stack i { display: block; transition: height .25s; }
loop-cache .lc-w { background: var(--accent); border-radius: 3px 3px 0 0; }
loop-cache .lc-r { background: var(--ok); opacity: .7; }
loop-cache .lc-key { display: flex; flex-wrap: wrap; gap: .25rem 1.25rem; padding: 0 var(--box) var(--box); color: var(--muted); font-size: .8125rem; }
loop-cache .lc-key i { display: inline-block; width: .7rem; height: .7rem; margin-right: .4rem; border-radius: 2px; }
loop-cache .lc-out { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem 1.5rem; padding: var(--box); border-top: 1px solid var(--line); line-height: 1.5; font-variant-numeric: tabular-nums; }
loop-cache .lc-out b { font-weight: 600; }
loop-cache .lc-soft { color: var(--muted); font-size: .875rem; }
.lc-cell { stroke: var(--line); stroke-width: 1.5; fill: var(--bg); }
.lc-cell.read { fill: var(--ok); fill-opacity: .35; stroke: var(--ok); }
.lc-cell.write { fill: var(--accent); fill-opacity: .3; stroke: var(--accent); }
.lc-cell.bad { stroke: var(--bad); stroke-width: 3; }
.lc-mark { stroke: var(--text); stroke-width: 3; }
@container (max-width: 640px) {
  loop-cache .lc-controls, loop-cache .lc-out { grid-template-columns: minmax(0, 1fr); }
  loop-cache .lc-bars { gap: .1rem; }
}
@media (prefers-reduced-motion: reduce) { loop-cache .lc-stack i { transition: none; } }`;
if (!document.getElementById('loop-cache-css')) document.head.append(h('style', { id: 'loop-cache-css' }, CSS));

class LoopCache extends HTMLElement {
  connectedCallback() {
    if (this.now) return;
    this.now = { ...START };
    const uid = `lc-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.pick = h('select', { id: `${uid}-event`, onchange: () => this.set({ event: this.pick.value, turn: this.now.at }) }, ...EVENTS.map(([v, name]) => h('option', { value: v }, name)));
    this.when = h('input', { id: `${uid}-at`, type: 'range', min: 2, max: 10, step: 1, oninput: () => this.set({ at: +this.when.value, turn: +this.when.value }) });
    this.whenLabel = h('label', { for: `${uid}-at` });
    this.lives = [[5, '5 min'], [60, '1 hour']].map(([v, name]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => this.set({ lifetime: v }) }, name);
      b.minutes = v;
      return b;
    });
    this.bars = ADDED.map((_, i) => {
      const [w, r] = [h('i', { class: 'lc-w' }), h('i', { class: 'lc-r' })];
      const b = h('button', { type: 'button', class: 'lc-bar', onclick: () => this.set({ turn: i + 1 }) }, h('span', { class: 'lc-stack', 'aria-hidden': 'true' }, w, r), h('span', {}, String(i + 1)));
      return { b, w, r };
    });
    this.one = h('div', {});
    this.all = h('div', { role: 'status' });
    this.append(
      h('div', { class: 'lc-controls' },
        h('div', {}, h('label', { for: this.pick.id }, 'What happens'), this.pick),
        h('div', {}, this.whenLabel, this.when),
        h('div', {}, h('span', { class: 'lc-label' }, 'An entry lives'), h('div', { class: 'lc-lives', role: 'group', 'aria-label': 'Lifetime of an entry' }, ...this.lives))),
      h('div', { class: 'lc-bars', role: 'group', 'aria-label': 'Ten turns. Choose one' }, ...this.bars.map((x) => x.b)),
      h('div', { class: 'lc-key' }, h('span', {}, h('i', { class: 'lc-r' }), 'read'), h('span', {}, h('i', { class: 'lc-w' }), 'written'), h('span', {}, 'one bar is one turn, its height the tokens sent')),
      h('div', { class: 'lc-out' }, this.one, this.all));
    this.draw();
  }

  get value() { return this.now ? JSON.stringify(this.now) : undefined; }

  set(change) {
    Object.assign(this.now, change);
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { event, at, lifetime, turn } = this.now;
    const rows = run(this.now);
    const calm = run({ event: 'none', at, lifetime: 5 });
    this.pick.value = event;
    this.when.value = at;
    this.when.disabled = event === 'none' || event === 'clock';
    this.whenLabel.replaceChildren(...(event === 'clock' ? ['On every turn'] : ['Before turn ', h('b', {}, String(at))]));
    this.lives.forEach((b) => b.setAttribute('aria-pressed', String(b.minutes === lifetime)));
    this.bars.forEach(({ b, w, r }, i) => {
      const row = rows[i];
      w.style.height = `${(row.written / 45300) * 100}%`;
      r.style.height = `${(row.read / 45300) * 100}%`;
      b.setAttribute('aria-pressed', String(i + 1 === turn));
      b.setAttribute('aria-label', `Turn ${i + 1}: ${n0(row.read)} tokens read, ${n0(row.written)} written`);
    });
    const row = rows[turn - 1];
    this.one.replaceChildren(
      h('p', {}, h('b', {}, `Turn ${turn}`), ` sends ${n0(row.sent)} tokens: ${n0(row.read)} read, ${n0(row.written)} written.`),
      h('p', { class: 'lc-soft' }, `Input of this turn: ${usd(row.dollars)} on Claude ${row.model}.`));
    const [cost, base, plain] = [totalOf(rows, 'dollars'), totalOf(calm, 'dollars'), (totalOf(rows, 'sent') * 4) / 1e6];
    const more = Math.round((cost / base - 1) * 100);
    this.all.replaceChildren(
      h('p', {}, h('b', {}, `Session: ${usd(cost)}`), `, ${((totalOf(rows, 'read') / totalOf(rows, 'sent')) * 100).toFixed(1)}% of the tokens read.`),
      h('p', { class: 'lc-soft' }, `${more === 0 ? 'About the same as' : `${Math.abs(more)}% ${more > 0 ? 'more' : 'less'} than`} the calm session with 5 minutes (${usd(base)}). Without any cache: ${usd(plain)}.`));
  }
}

/* ---------- flow: cache-walk ---------- */

const SHORT = { tools: 'T', system: 'S', project: 'P', note: '!', summary: 'Σ' };
const short = (b) => SHORT[b[0]] || b[0].slice(5);
const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
const NAMES = { tools: 'the tools', system: 'the system prompt', project: "the project's rules", note: 'the note', summary: 'the summary' };
const nameOf = (b) => NAMES[b[0]] || b[0];

function cacheWalk(input) {
  const now = input ? JSON.parse(input) : { ...START };
  const rows = run(now);
  const row = rows[now.turn - 1];
  const before = rows[now.turn - 2];
  const { blocks, found } = row;
  const price = PRICES[row.model];
  const writePrice = now.lifetime === 5 ? price.w5 : price.w60;
  let differs = -1;
  if (before) differs = blocks.findIndex((b, i) => !same(b, before.blocks[i]));
  const otherModel = before && before.model !== row.model;
  const expired = before && row.minute - before.minute >= now.lifetime;
  const lastEntry = before ? before.blocks.length : 0;

  const line = (api, id, y, list, look) => {
    const step = Math.min(44, (api.W - 24) / Math.max(blocks.length, lastEntry));
    list.forEach((b, i) => {
      api.h('rect', { 'data-id': `${id}-${i}`, x: 12 + i * step, y, width: step - 3, height: 34, rx: 4, class: `lc-cell ${look ? look(i) : ''}` });
      api.text(`${id}-t${i}`, 12 + i * step + (step - 3) / 2, y + 22, short(b), { anchor: 'middle', size: 13 });
    });
    return (end) => 12 + end * step - 1.5;
  };
  const legend = (api, y) => api.text('legend', 12, y, api.narrow ? 'T tools · S system · P project · 1… turns' : 'T tools · S system prompt · P project’s rules · 1, 2, … turns · ! note · Σ summary', { muted: true, size: 13 });
  const picture = ({ previous, look, marks, bad, bill }) => (layer, api) => {
    api.text('a', 12, 22, `turn ${now.turn} sends`, { on: true });
    const x = line(api, 'now', 36, blocks, look);
    if (marks) for (const m of [2, blocks.length]) api.h('line', { 'data-id': `mark-${m === 2 ? 'a' : 'b'}`, x1: x(m), x2: x(m), y1: 29, y2: 77, class: 'lc-mark' });
    if (previous && before) {
      api.text('b', 12, 108, `the last request, turn ${now.turn - 1}${otherModel ? `, on ${before.model}` : ''}${expired ? `, ${row.minute - before.minute} minutes ago` : ''}`, { muted: true });
      line(api, 'old', 120, before.blocks, (i) => (bad && i === differs && differs < lastEntry ? 'bad' : ''));
    }
    if (bill) {
      const parts = [['read', row.read, price.read], ['written', row.written, writePrice]];
      parts.forEach(([name, tokens, p], i) => {
        const y = 112 + i * 56;
        api.text(`${name}-n`, 12, y, `${name}: ${n0(tokens)} × $${p} a million`, { k: name });
        api.text(`${name}-v`, api.W - 12, y, `$${((tokens * p) / 1e6).toFixed(4)}`, { anchor: 'end', k: name });
        api.h('rect', { 'data-id': `${name}-b`, x: 12, y: y + 10, width: Math.max(2, ((tokens * p) / 1e6 / row.dollars) * (api.W - 24)), height: 9, rx: 3, fill: i ? 'var(--accent)' : 'var(--ok)' });
      });
    }
    legend(api, bill ? 226 : previous && before ? 182 : 100);
  };
  const colour = (i) => (i < found ? 'read' : 'write');
  const why = !before ? 'It is the first request. There is nothing to read.'
    : otherModel ? `${before.model} made the last entry. ${row.model} has a cache of its own.${found ? ' But an older entry of its own is still alive.' : ''}`
      : expired ? `The last entry is ${row.minute - before.minute} minutes old and lived ${now.lifetime}.`
        : differs < lastEntry ? `The first difference is ${nameOf(blocks[differs])}. No start that goes past it is stored.`
          : `Everything the last request held is still the start of this one.`;
  const choices = [...new Set([0, 16000, row.read, before ? before.sent : row.sent])].sort((a, b) => a - b).map(n0);
  return {
    height: 240,
    steps: [
      { caption: `Turn ${now.turn} sends ${blocks.length} blocks, ${n0(row.sent)} tokens. Two of them carry a mark.`, why: 'The model has no memory. Everything goes over again.', render: picture({ marks: true }), data: { sent: row.sent } },
      ...(before ? [{ caption: 'What could be stored? The last request left an entry at each of its marks.', why: 'An entry is the exact start up to a mark, not a single block.', render: picture({ previous: true, marks: true }), data: { last: before.sent } }] : []),
      { caption: found ? `The longest stored start has ${found} blocks.` : 'No stored start is found.', why, render: picture({ previous: true, look: colour, bad: true }), data: { positions: row.looked, found },
        ask: before && choices.length > 1 ? { q: `How many tokens can turn ${now.turn} read?`, choices, accept: n0(row.read), reveal: why } : undefined },
      { caption: `${n0(row.read)} read, ${n0(row.written)} written: ${usd(row.dollars)}.`, why: `On Claude ${row.model} a written token costs ${Math.round(writePrice / price.read)} times as much as a read one.`, render: picture({ look: colour, bill: true }), data: { read: row.read, written: row.written } },
      { caption: 'Both marks are entries now. The next turn starts from here.', why: 'Each use also starts the lifetime again.', render: picture({ look: () => 'read', marks: true }), data: { stored: row.sent } },
    ],
  };
}

if (!customElements.get('loop-cache')) customElements.define('loop-cache', LoopCache);
window.LA.flows.register('cache-walk', cacheWalk);
