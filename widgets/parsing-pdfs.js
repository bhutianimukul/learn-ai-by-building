// "Getting data in 1: PDFs": the <page-lab> and the flow "bytes-to-text".
// The guide, the orders, the repeat rule and the joining rule are copied from code/_lib/paper_page.py. If that file
// changes, change this copy too. The byte counts in STORED were printed by the same file. No model runs here.

/* ---------- the guide, as paper_page.py draws it ---------- */

const HEADER = 'Brindle Lockers: depot guide';
const LEFT = 72, RIGHT = 324, TOP = 700, LINE = 16;
const P1L = ['1. Parcels that are not collected', 'A parcel stays in its locker for 7 days.', 'On day 5 the customer gets a re-',
  'minder by SMS. On day 8 a driver takes', 'the parcel back to the depot. The depot', 'keeps it for 21 more days.'];
const P1R = ['2. Doors that stick', 'Clean the hinge first. If the door still', 'sticks, lower the power of the motor',
  'to 60 percent and try again. Never lift', 'a door with a tool. Report the locker if'];
const P2L = ['it sticks 3 times in one week.', '3. Heavy parcels', 'One person may lift up to 15 kg. A par-',
  'cel between 15 and 30 kg needs two', 'people. Above 30 kg, refuse the parcel', 'and call the depot.'];
const P2R = ['4. Keys', 'A driver signs for each depot key.', 'A copy is not allowed. A lost key',
  'must be reported within 2 hours. The self-', 'service lockers need no key.'];
const TABLE_X = [72, 200, 330, 450];
const TABLE = [['Size', 'Day 8', 'Day 15', 'Day 22'], ['Small', '2.00', '4.00', '6.00'],
  ['Medium', '3.50', '7.00', '10.50'], ['Large', '5.00', '10.00', '15.00']];
export const FACTS = ['A parcel stays in its locker for 7 days.', 'On day 5 the customer gets a reminder by SMS.',
  'On day 8 a driver takes the parcel back to the depot.',
  'If the door still sticks, lower the power of the motor to 60 percent and try again.',
  'Report the locker if it sticks 3 times in one week.', 'A parcel between 15 and 30 kg needs two people.',
  'A lost key must be reported within 2 hours.', 'The self-service lockers need no key.'];

const column = (lines, x) => lines.map((text, i) => [x, TOP - i * LINE, text]);
const furniture = (n) => [[LEFT, 750, HEADER], [LEFT, 40, `Page ${n} of 3`]];
export const PAGES = [
  [...column(P1L, LEFT), ...column(P1R, RIGHT), ...furniture(1)],
  [...furniture(2), ...column(P2R, RIGHT), ...column(P2L, LEFT)],
  [...furniture(3), [LEFT, TOP, '5. Fees for late collection'],
    ...TABLE.flatMap((row, r) => row.map((cell, c) => [TABLE_X[c], TOP - (r + 1) * LINE, cell]))],
];
const STORED = [[426, 1389], [407, 1251], [265, 1020]]; // bytes in the file, bytes when unzipped

/* ---------- the lesson's steps ---------- */

const topToBottom = (lines) => [...lines].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
const byColumn = (lines) => [...topToBottom(lines.filter((l) => l[0] < 306)), ...topToBottom(lines.filter((l) => l[0] >= 306))];
const ORDERS = { drawn: (lines) => lines, top: topToBottom, column: byColumn };
const shape = ([, y, text]) => `${y}|${text.replace(/\d+/g, '#')}`;
const COUNT = new Map();
for (const page of PAGES) for (const s of new Set(page.map(shape))) COUNT.set(s, (COUNT.get(s) ?? 0) + 1);
const repeats = (line) => COUNT.get(shape(line)) >= PAGES.length;

/** The lines of one page in the order the parser reads them. */
export const read = (page, { order, drop }) => ORDERS[order](drop ? PAGES[page].filter((l) => !repeats(l)) : PAGES[page]);
export function toText(lines, join) {
  let text = '';
  for (const [, , line] of lines) {
    if (join && text.endsWith('-') && /^[a-z]/.test(line)) text = text.slice(0, -1) + line;
    else text += (text ? ' ' : '') + line;
  }
  return text;
}
export function factsIn(settings) {
  const text = toText(PAGES.flatMap((_, p) => read(p, settings)), settings.join);
  return FACTS.map((f) => text.includes(f));
}

/** One line as the pieces of its TJ list: text, and numbers that move the pen. */
export function pieces(line) {
  const out = [];
  line.split(' ').forEach((w, i) => {
    if (i) out.push(-278);
    const at = w.indexOf('ck', 1);
    if (w.length > 1 && 'ATVWY'.includes(w[0])) out.push(w[0], 74, w.slice(1));
    else if (at > 0) out.push(w.slice(0, at + 1), -15, w.slice(at + 1));
    else out.push(w);
  });
  return out;
}

/* ---------- <page-lab> ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids);
  return n;
};
const svg = (tag, attrs, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};

const CSS = `
.part > page-lab { max-width: var(--wide); clear: right; }
page-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
page-lab section { padding: var(--box); }
page-lab section + section { border-top: 1px solid var(--line); }
page-lab .pl-controls { display: flex; flex-wrap: wrap; gap: 1rem 2rem; align-items: end; }
page-lab .pl-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
page-lab .pl-row { display: flex; flex-wrap: wrap; gap: .5rem; }
page-lab .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
page-lab .pl-two { display: grid; grid-template-columns: minmax(0, 23rem) minmax(0, 1fr); gap: 1.25rem 1.75rem; }
page-lab svg { display: block; width: 100%; height: auto; }
page-lab .pl-paper { fill: var(--bg); stroke: var(--line); }
page-lab .pl-bar { fill: var(--line); stroke: var(--control); }
page-lab .pl-bar.r { stroke-dasharray: 4 3; }
page-lab .pl-gone { opacity: .35; }
page-lab svg text { fill: var(--text); font: 600 12px var(--sans); }
page-lab .pl-path { fill: none; stroke: var(--muted); stroke-width: 1; opacity: .6; }
page-lab .pl-text { margin: 0; font-size: .9375rem; line-height: 1.75; overflow-wrap: anywhere; }
page-lab .pl-text sup { color: var(--muted); font-size: .6875rem; line-height: 0; }
page-lab .pl-text .r { text-decoration: underline dotted var(--control); text-underline-offset: .25em; }
page-lab .pl-note { margin: .6rem 0 0; color: var(--muted); font-size: .875rem; line-height: 1.5; }
page-lab .pl-score { margin: 0 0 .5rem; font-weight: 600; }
page-lab ul { margin: 0; padding: 0; list-style: none; font-size: .9375rem; line-height: 1.6; }
page-lab li { margin: 0; padding-left: 1.5rem; text-indent: -1.5rem; }
page-lab .ok { color: var(--ok); } page-lab .bad { color: var(--bad); }
@container (max-width: 700px) { page-lab .pl-two { grid-template-columns: minmax(0, 1fr); } }
.pb-page { fill: none; stroke: var(--line); }`;

class PageLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { page: 1, order: 'top', drop: false, join: false };
    this.buttons = [];
    const pick = (label, field, options) => el('div', {}, el('span', { class: 'pl-label' }, label),
      el('div', { class: 'pl-row', role: 'group', 'aria-label': label }, ...options.map(([value, name]) => {
        const b = el('button', { type: 'button', class: 'btn', onclick: () => {
          this.state[field] = value === 'toggle' ? !this.state[field] : value;
          this.draw();
          this.dispatchEvent(new Event('input', { bubbles: true }));
        } }, name);
        this.buttons.push(() => b.setAttribute('aria-pressed', String(value === 'toggle' ? this.state[field] : this.state[field] === value)));
        return b;
      })));
    const fix = el('div', {}, el('span', { class: 'pl-label' }, 'Clean up'), el('div', { class: 'pl-row' }));
    for (const g of [pick('Drop', 'drop', [['toggle', 'drop repeated lines']]), pick('Join', 'join', [['toggle', 'join split words']])]) fix.lastChild.append(g.lastChild);
    this.paper = svg('svg', { viewBox: '0 0 360 262', role: 'img' });
    this.out = el('p', { class: 'pl-text' });
    this.score = el('p', { class: 'pl-score', role: 'status' });
    this.list = el('ul');
    this.append(
      el('section', {}, el('div', { class: 'pl-controls' },
        pick('Page', 'page', [[0, '1'], [1, '2'], [2, '3 (table)']]),
        pick('Order', 'order', [['drawn', 'as drawn'], ['top', 'top to bottom'], ['column', 'by column']]), fix)),
      el('section', { class: 'pl-two' },
        el('div', {}, this.paper, el('p', { class: 'pl-note' }, 'Not to scale. A dashed bar is right of the middle. A faded bar was dropped.')),
        el('div', {}, el('span', { class: 'pl-label' }, 'The text that comes out of this page'), this.out)),
      el('section', {}, this.score, this.list));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  draw() {
    const { page, join } = this.state;
    this.buttons.forEach((sync) => sync());
    const lines = read(page, this.state);
    const at = ([x, y]) => [18 + (x - 72) * 0.64, y === 750 ? 12 : y === 40 ? 230 : 48 + ((TOP - y) / LINE) * 28];
    const wide = (text) => Math.max(38, text.length * 3.7);
    const parts = [svg('rect', { class: 'pl-paper', x: 1, y: 1, width: 358, height: 260, rx: 6 })];
    parts.push(svg('path', { class: 'pl-path', d: lines.map((l, i) => { const [x, y] = at(l); return `${i ? 'L' : 'M'}${x + 10} ${y + 10}`; }).join(' ') }));
    for (const l of PAGES[page]) {
      const n = lines.indexOf(l), [x, y] = at(l);
      const g = svg('g', { class: n < 0 ? 'pl-gone' : '' });
      g.append(svg('rect', { class: `pl-bar${l[0] >= 306 ? ' r' : ''}`, x, y, width: wide(l[2]), height: 20, rx: 4 }));
      if (n >= 0) g.append(svg('text', { x: x + 6, y: y + 14 }, String(n + 1)));
      parts.push(g);
    }
    this.paper.replaceChildren(...parts);
    this.paper.setAttribute('aria-label', `Page ${page + 1}: ${lines.length} pieces of text, numbered in reading order.`);
    this.out.replaceChildren(...lines.flatMap((l, i) => {
      const next = lines[i + 1];
      const glued = join && l[2].endsWith('-') && next && /^[a-z]/.test(next[2]);
      return [el('sup', {}, String(i + 1)), el('span', { class: l[0] >= 306 ? 'r' : '' }, glued ? l[2].slice(0, -1) : l[2]), glued ? '' : ' '];
    }));
    const whole = factsIn(this.state);
    this.score.textContent = `Whole guide, with these settings: ${whole.filter(Boolean).length} of 8 facts are in one piece`;
    this.list.replaceChildren(...FACTS.map((f, i) => el('li', {}, el('span', { class: whole[i] ? 'ok' : 'bad', role: 'img', 'aria-label': whole[i] ? 'whole' : 'broken' }, whole[i] ? '✓ ' : '✗ '), f)));
  }
}

/* ---------- flow: bytes-to-text ---------- */

const SAMPLE = ['A parcel stays in its locker for 7 days.', 'it sticks 3 times in one week.', HEADER];
const ORDER_NAMES = { drawn: 'as drawn', top: 'top to bottom', column: 'by column' };

export function bytesToText(input) {
  const state = input ? JSON.parse(input) : { page: 1, order: 'top', drop: false, join: false };
  const { page } = state;
  const lines = PAGES[page];
  const all = read(page, { ...state, drop: false }), kept = read(page, state);
  const rank = (l) => topToBottom(lines.filter((o) => o[0] === l[0] && !repeats(o))).indexOf(l) + 1;
  const name = (l) => (l[1] === 750 ? 'head' : l[1] === 40 ? 'foot' : page === 2 ? (l[1] === TOP ? 'title' : l[2]) : `${l[0] < 306 ? 'L' : 'R'}${rank(l)}`);
  const parts = pieces(SAMPLE[page]);
  const gaps = parts.filter((p) => p === -278).length;
  const text = toText([[0, 0, SAMPLE[page]]]);
  const [stored, unzipped] = STORED[page];
  const chipW = page === 2 ? 52 : 44;

  const home = ([x, y]) => [20 + (x - 72) * 0.66, y === 750 ? 12 : y === 40 ? 214 : 48 + ((TOP - y) / LINE) * 27];
  const paper = (api) => api.h('rect', { 'data-id': 'paper', class: 'pb-page', x: 6, y: 4, width: 346, height: 238, rx: 8 });
  const list = (api) => (api.narrow ? [8, 284] : [376, 40]);
  const chips = (order) => (layer, api) => {
    paper(api);
    const [x0, y0] = list(api), per = Math.floor(340 / (chipW + 4));
    if (order) api.text('list-name', x0, y0 - 10, `the text, ${ORDER_NAMES[state.order]}`, { muted: true, k: null });
    for (const l of lines) {
      const i = order ? order.indexOf(l) : -1;
      const [x, y] = i < 0 ? home(l) : [x0 + (i % per) * (chipW + 4), y0 + Math.floor(i / per) * 30];
      api.box(`chip-${lines.indexOf(l)}`, x, y, chipW, 23, name(l), { size: 13, dim: Boolean(order) && i < 0, on: i >= 0, k: null });
    }
  };
  const tokens = (joined) => (layer, api) => {
    let x = 14, y = 40;
    parts.forEach((p, i) => {
      const s = String(p), w = s.length * 9 + 14;
      if (x + w > api.W - 10) { x = 14; y += 44; }
      const number = typeof p === 'number';
      if (!joined || !number) api.box(`tok-${i}`, x, y, w, 30, s, { size: 14, mono: true, on: !number, dim: number, k: null });
      x += joined && number ? (p === -278 ? 14 : -4) : w + 4;
    });
  };
  const nextAfter = all[0];
  const second = all[1];

  return {
    height: 250,
    steps: [
      { caption: `Page ${page + 1} is stored as ${stored} bytes.`, why: `Unzipped, they are ${unzipped} bytes of drawing commands: ${lines.length} pieces of text.`,
        data: { stored, unzipped, pieces: lines.length },
        render: (layer, api) => {
          const cx = api.W / 2;
          if (api.narrow) {
            api.box('zip', cx - 90, 20, 180, 54, `${stored} bytes`, { sub: 'compressed', k: 'stored' });
            api.arrow('un', cx, 78, cx, 126, { label: 'zlib', lx: 24 });
            api.box('cmd', cx - 110, 130, 220, 54, `${lines.length} commands`, { sub: 'go here, draw this', on: true, k: 'pieces' });
          } else {
            api.box('zip', 90, 70, 180, 60, `${stored} bytes`, { sub: 'compressed', k: 'stored' });
            api.arrow('un', 276, 100, 404, 100, { label: 'zlib' });
            api.box('cmd', 410, 70, 220, 60, `${lines.length} commands`, { sub: 'go here, draw this', on: true, k: 'pieces' });
          }
        } },
      { caption: 'One command: text, and moves of the pen between the pieces.', why: 'The numbers are in thousandths of the font size.', render: tokens(false), data: { list: parts } },
      { caption: 'Big moves become spaces. Small ones are kerning.', render: tokens(true), data: { text },
        ask: { q: 'How many of those numbers are spaces between words?', kind: 'number', accept: gaps, reveal: `${gaps}. Each one near -278 is a space. The small ones sit inside a word.` } },
      { caption: 'Every piece has a place on the page. Nothing says which comes first.',
        why: page === 2 ? 'head and foot are the header and the page number.' : 'L is the left column, R the right one. head and foot are the header and the page number.',
        render: chips(null), data: { first_drawn: lines.slice(0, 3).map(([x, y, t]) => ({ x, y, text: t })) } },
      { caption: `Your order: ${ORDER_NAMES[state.order]}.`, render: chips(all), data: { text: toText(all, false) },
        ask: { q: `The first piece read is ${name(nextAfter)}. Which comes second?`, kind: 'text', choices: [...new Set([name(second), ...lines.map(name).filter((n) => n !== name(nextAfter))])].slice(0, 4).sort(), accept: name(second), reveal: `${name(second)}: "${second[2]}"` } },
      { caption: state.drop ? 'The header and the page number are on all 3 pages, so they go.' : 'You kept the repeated lines: head and foot stay in the text.', render: chips(kept), data: { text: toText(kept, state.join) } },
      { caption: `${factsIn(state).filter(Boolean).length} of 8 facts are whole in the full guide.`, why: page === 2 && state.order === 'column' ? 'And this table lost its rows: each size is far from its later fees.' : '',
        render: chips(kept), data: { broken: FACTS.filter((_, i) => !factsIn(state)[i]) } },
    ],
  };
}

if (typeof window !== 'undefined') {
  if (!document.getElementById('page-lab-css')) document.head.append(el('style', { id: 'page-lab-css' }, CSS));
  if (!customElements.get('page-lab')) customElements.define('page-lab', PageLab);
  window.LA.flows.register('bytes-to-text', bytesToText);
}
