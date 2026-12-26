// "Better RAG 8: multimodal documents" lesson: the <page-search> and the flow "maxsim-two-pages".
// The pages, drawings, questions and both searches are ports of code/_lib/page_pictures.py, and the font, the toy scan
// and the toy OCR of code/_lib/scan_table.py. If those files change, change this copy too. No model runs here.
import { bestFirst, bm25Scores, buildIndex } from './handbook-search.js';

/* ---------- the font (copied from scan_table.py) ---------- */

const GLYPHS = Object.fromEntries(`
0 .###. #...# #..## #.#.# ##..# #...# .###.
1 ..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.
2 .###. #...# ....# ...#. ..#.. .#... #####
3 .###. #...# ....# ..##. ....# #...# .###.
4 ...#. ..##. .#.#. #..#. ##### ...#. ...#.
5 ##### #.... ####. ....# ....# #...# .###.
6 ..##. .#... #.... ####. #...# #...# .###.
7 ##### ....# ...#. ..#.. .#... .#... .#...
8 .###. #...# #...# .###. #...# #...# .###.
9 .###. #...# #...# .#### ....# ...#. .##..
. ..... ..... ..... ..... ..... .##.. .##..
A .###. #...# #...# ##### #...# #...# #...#
B ####. #...# #...# ####. #...# #...# ####.
C .###. #...# #.... #.... #.... #...# .###.
D ####. #...# #...# #...# #...# #...# ####.
E ##### #.... #.... ####. #.... #.... #####
F ##### #.... #.... ####. #.... #.... #....
G .###. #...# #.... #.### #...# #...# .###.
H #...# #...# #...# ##### #...# #...# #...#
I .###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.
J ..### ...#. ...#. ...#. ...#. #..#. .##..
K #...# #..#. #.#.. ##... #.#.. #..#. #...#
L #.... #.... #.... #.... #.... #.... #####
M #...# ##.## #.#.# #.#.# #...# #...# #...#
N #...# #...# ##..# #.#.# #..## #...# #...#
O .###. #...# #...# #...# #...# #...# .###.
P ####. #...# #...# ####. #.... #.... #....
R ####. #...# #...# ####. #.#.. #..#. #...#
S .#### #.... #.... .###. ....# ....# ####.
T ##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..
U #...# #...# #...# #...# #...# #...# .###.
V #...# #...# #...# #...# #...# .#.#. ..#..
X #...# #...# .#.#. ..#.. .#.#. #...# #...#
Y #...# #...# #...# .#.#. ..#.. ..#.. ..#..
Z ##### ....# ...#. ..#.. .#... #.... #####
`.trim().split('\n').map((line) => { const [ch, ...rows] = line.split(' '); return [ch, rows]; }));
GLYPHS[' '] = Array(7).fill('.....');
const BOX_W = 6, BOX_H = 8;

/* ---------- pages and drawings (copied from page_pictures.py) ---------- */

const CELL = 8, COLS = 4, ROWS = 6, PATCH_W = CELL * BOX_W, PATCH_H = BOX_H;
const bars = (heights) => Array.from({ length: PATCH_H }, (_, y) => Array.from({ length: PATCH_W }, (_, x) => (x % 8 < 6 && heights[Math.floor(x / 8)] >= 8 - y ? 1 : 0)));
const art = (text) => text.trim().split(/\s+/).map((r) => [...r.padEnd(PATCH_W, '.')].map((c) => (c === '#' ? 1 : 0)));
const KEY = art(`
...######.......................................
..##....##......................................
.##......##.....................................
.##......################################.......
.##......################################.......
..##....##....................##..##..##........
...######.....................##..##..##........
................................................`);
const LORRY = art(`
.############################...................
.############################.########..........
.############################.##....###.........
.############################.##.....###........
.############################.##########........
.############################.##########........
....####............####........####............
....####............####........####............`);
const DRAWINGS = { '[UP]': bars([2, 2, 4, 5, 7, 8]), '[DOWN]': bars([8, 6, 6, 4, 2, 1]), '[KEY]': KEY, '[LORRY]': LORRY };
const SKETCHES = { rising: bars([1, 3, 4, 6, 6, 8]), falling: bars([8, 7, 5, 4, 3, 1]), key: KEY, lorry: LORRY };
const PAGES = {
  p1: [['FEES', 'FOR', 'LATE', 'PARCELS'], ['SMALL', 'LOCKER', '2.00'], ['LARGE', 'LOCKER', '5.00'], ['COLD', 'LOCKER', '8.00'], ['PAY', 'AT', 'THE', 'DEPOT'], []],
  p2: [['LATE', 'PARCELS', 'NORTH'], ['[UP]'], ['JAN', 'TO', 'JUNE'], [], [], []],
  p3: [['LATE', 'PARCELS', 'SOUTH'], ['[DOWN]'], ['JAN', 'TO', 'JUNE'], [], [], []],
  p4: [['DOOR', 'STICKS'], ['CLEAN', 'THE', 'HINGE'], ['THEN', 'SET', 'MOTOR', 'TO 60'], ['CODE', 'E17'], [], []],
  p5: [['LOST', 'KEYS'], ['REPORT', 'IN', '2', 'HOURS'], ['NO', 'COPIES'], [], [], []],
  p6: [['MOTOR', 'BOX'], ['OPENS', 'BY', '[KEY]'], ['TURN', 'LEFT', '2', 'TIMES'], [], [], []],
  p7: [['MAINS', 'CUT'], ['BATTERY', 'LASTS', '6', 'HOURS'], ['CODE', 'E11'], [], [], []],
  p8: [['DAMAGED', 'PARCELS'], ['PHOTO', 'FIRST'], ['THEN', '[LORRY]', 'TO', 'DEPOT'], [], [], []],
  p9: ['THE DEPOT IS OPEN FROM 8 TO 18', 'ON SUNDAY IT IS CLOSED', 'RING THE BELL AT THE SIDE GATE', [], [], []],
};
const ABOUT = { p1: 'fees', p2: 'late parcels, north', p3: 'late parcels, south', p4: 'a door that sticks', p5: 'lost keys', p6: 'the motor box', p7: 'power cut', p8: 'damaged parcels', p9: 'opening hours' };
export const QUESTIONS = [
  ['q1', 'What is the fee for a cold locker?', 'p1'], ['q2', 'What does a large locker cost?', 'p1'],
  ['q3', 'Where are late parcels rising?', 'p2'], ['q4', 'Where are late parcels falling?', 'p3'],
  ['q5', 'What do I clean when a door sticks?', 'p4'], ['q6', 'What does code E17 mean?', 'p4'],
  ['q7', 'Who do I report lost keys to?', 'p5'], ['q8', 'Which key opens the motor box?', 'p6'],
  ['q9', 'How long does the battery last?', 'p7'], ['q10', 'What does code E11 mean?', 'p7'],
  ['q11', 'Do damaged parcels need a photo?', 'p8'], ['q12', 'What goes away by lorry?', 'p8'],
  ['q13', 'When is the depot open?', 'p9'], ['q14', 'Is the depot closed on Sunday?', 'p9'],
  ['x1', 'What does code E19 mean?', null],
];

/* ---------- the port ---------- */

function draw(lines) {
  const picture = Array.from({ length: lines.length * BOX_H }, () => new Uint8Array(lines[0].length * BOX_W));
  lines.forEach((line, r) => [...line].forEach((ch, c) => GLYPHS[ch].forEach((row, y) => [...row].forEach((dot_, x) => { if (dot_ === '#') picture[r * BOX_H + y][c * BOX_W + x] = 1; }))));
  return picture;
}
export function pagePicture(name, speckle = 0, seed = 1) {
  const lines = PAGES[name];
  const picture = draw(lines.map((line) => (typeof line === 'string' ? line : line.map((c) => (DRAWINGS[c] ? '' : c).padEnd(CELL)).join('')).padEnd(CELL * COLS)));
  lines.forEach((line, r) => { if (typeof line !== 'string') line.forEach((word, c) => (DRAWINGS[word] ?? []).forEach((row, y) => picture[r * PATCH_H + y].set(row, c * PATCH_W))); });
  if (speckle) {
    let x = ((seed * 100 + Number(name.slice(1))) * 7919) % 2147483647 || 1;
    for (const row of picture) for (let i = 0; i < row.length; i++) { x = (x * 48271) % 2147483647; if (x / 2147483647 < speckle) row[i] = 1 - row[i]; }
  }
  return picture;
}
const KNOWN = Object.keys(GLYPHS).map((ch) => [ch, draw([ch]).flatMap((r) => [...r])]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
export function ocr(picture) {
  return Array.from({ length: ROWS }, (_, r) => Array.from({ length: CELL * COLS }, (_, c) => {
    let best = ' ', fewest = Infinity;
    for (const [ch, known] of KNOWN) {
      let n = 0;
      for (let i = 0; i < known.length; i++) if (known[i] !== picture[r * BOX_H + Math.floor(i / BOX_W)][c * BOX_W + (i % BOX_W)]) n++;
      if (n < fewest) { best = ch; fewest = n; }
    }
    return best;
  }).join('').trimEnd()).join('\n');
}
const cut = (picture) => Array.from({ length: ROWS * COLS }, (_, i) => {
  const r = Math.floor(i / COLS), c = i % COLS;
  return picture.slice(r * PATCH_H, (r + 1) * PATCH_H).flatMap((row) => [...row.slice(c * PATCH_W, (c + 1) * PATCH_W)]);
});
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const unit = (v) => { const size = Math.sqrt(dot(v, v)); return size ? v.map((x) => x / size) : v; };
export const encode = (pixels) => { const mean = pixels.reduce((a, b) => a + b, 0) / pixels.length; return unit(pixels.map((p) => p - mean)); };
const SMALL_WORDS = new Set('a an and are at by do does for how i is it long me need of the to what when where which who with mean goes away cost'.split(' '));
export const questionWords = (q) => q.toLowerCase().replace(/^\?+|\?+$/g, '').split(/\s+/).filter((w) => w && !SMALL_WORDS.has(w));
export function encodeWord(word) {
  const printed = encode(draw([word.toUpperCase().padEnd(CELL).slice(0, CELL)]).flatMap((r) => [...r]));
  if (!SKETCHES[word]) return printed;
  const sketch = encode(SKETCHES[word].flat());
  return unit(printed.map((x, i) => x + sketch[i]));
}

let CACHE;
function pagesAt(speckle) {
  if (CACHE?.speckle !== speckle) {
    const names = Object.keys(PAGES);
    const pictures = Object.fromEntries(names.map((n) => [n, pagePicture(n, speckle)]));
    const texts = Object.fromEntries(names.map((n) => [n, ocr(pictures[n])]));
    CACHE = { speckle, pictures, texts, index: buildIndex(Object.entries(texts)), vectors: Object.fromEntries(names.map((n) => [n, cut(pictures[n]).map(encode)])) };
  }
  return CACHE;
}

/** Both searches for one question. `best[page]` holds, for each word, its best patch and the score. */
export function runSearch({ q, dirt }) {
  const [, text, right] = QUESTIONS.find((x) => x[0] === q);
  const data = pagesAt(dirt / 100);
  const words = questionWords(text);
  const vectors = words.map(encodeWord);
  const best = {};
  const sums = new Map();
  for (const [name, patches] of Object.entries(data.vectors)) {
    best[name] = vectors.map((v) => patches.reduce((top, p, i) => { const s = dot(v, p); return s > top.score ? { score: s, patch: i } : top; }, { score: -Infinity, patch: 0 }));
    sums.set(name, best[name].reduce((s, b) => s + b.score, 0));
  }
  const scores = bm25Scores(words.join(' '), data.index);
  const list = (m) => bestFirst(m).map((n) => [n, m.get(n)]);
  return { text, right, words, best, data, byImage: list(sums), byText: list(scores) };
}
const tied = (list) => list.length > 1 && list[0][1] - list[1][1] <= 1e-9;
export const isHit = (list, right) => list.length > 0 && list[0][0] === right && !tied(list);

/* ---------- <page-search> ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids.filter((x) => x != null));
  return n;
};
const pageName = (n) => `page ${n.slice(1)}`;

const CSS = `
.part > page-search { max-width: var(--wide); clear: right; }
page-search { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
page-search p { margin: 0; }
page-search section { padding: var(--box); }
page-search section + section { border-top: 1px solid var(--line); }
page-search .ps-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem 1.75rem; }
page-search .ps-label { display: block; margin-bottom: .4rem; font-weight: 600; }
page-search select { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
page-search input[type=range] { width: 100%; min-height: 2.75rem; margin: 0; accent-color: var(--accent); }
page-search .ps-head { font-weight: 600; }
page-search .ps-says { margin-top: .2rem; font-size: .9375rem; line-height: 1.5; }
page-search .ps-says.good { color: var(--ok); }
page-search .ps-says.bad { color: var(--bad); }
page-search ol { list-style: none; margin: .6rem 0 0; padding: 0; }
page-search li { display: flex; justify-content: space-between; gap: .75rem; padding: .25rem 0; font-size: .9375rem; line-height: 1.45; }
page-search li span:last-child { font-variant-numeric: tabular-nums; }
page-search li:not(:first-child) { color: var(--muted); }
page-search canvas { display: block; width: 100%; height: auto; image-rendering: pixelated; border: 1px solid var(--line); box-sizing: border-box; }
page-search .ps-note { color: var(--muted); font-size: .875rem; line-height: 1.5; margin-top: .5rem; }
page-search pre { margin: .5rem 0 0; padding: .6rem .75rem; overflow-x: auto; font-size: .8125rem; line-height: 1.45; min-height: 8.5rem; box-sizing: border-box; }
@container (max-width: 600px) { page-search .ps-two { grid-template-columns: minmax(0, 1fr); } }`;

const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
class PageSearch extends Base {
  connectedCallback() {
    if (this.settings) return;
    this.settings = { q: 'q3', dirt: 0 };
    this.shown = 'p2';
    const uid = `ps-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const ask = el('select', { id: `${uid}-q`, onchange: () => { this.settings.q = ask.value; this.shown = null; this.update(); } },
      ...QUESTIONS.map(([id, text]) => el('option', { value: id }, text)));
    ask.value = 'q3';
    const dirt = el('input', { id: `${uid}-d`, type: 'range', min: 0, max: 12, step: 1, value: 0, oninput: () => { this.settings.dirt = Number(dirt.value); this.update(); } });
    this.dirtLabel = el('label', { class: 'ps-label', for: dirt.id });
    this.text = el('div', { role: 'status' });
    this.image = el('div', { role: 'status' });
    this.pick = el('select', { id: `${uid}-p`, onchange: () => { this.shown = this.pick.value; this.update(); } }, ...Object.keys(PAGES).map((n) => el('option', { value: n }, `${pageName(n)}: ${ABOUT[n]}`)));
    this.canvas = el('canvas', { width: COLS * PATCH_W * 4, height: ROWS * PATCH_H * 4, role: 'img' });
    this.matches = el('p', { class: 'ps-note' });
    this.read = el('pre', { tabindex: 0, 'aria-label': 'What the OCR read on this page' });
    this.append(
      el('section', { class: 'ps-two' }, el('div', {}, el('label', { class: 'ps-label', for: ask.id }, 'Question'), ask), el('div', {}, this.dirtLabel, dirt)),
      el('section', { class: 'ps-two' }, this.text, this.image),
      el('section', {}, el('label', { class: 'ps-label', for: this.pick.id }, 'Look at a page'), this.pick),
      el('section', { class: 'ps-two' },
        el('div', {}, el('p', { class: 'ps-head' }, 'What the text search gets'), this.read),
        el('div', {}, el('p', { class: 'ps-head', style: 'margin-bottom:.5rem' }, 'What the image search gets'), this.canvas, this.matches)));
    this.update();
  }

  get value() { return this.settings ? JSON.stringify(this.settings) : undefined; }

  update() {
    const r = runSearch(this.settings);
    this.shown ??= r.right ?? r.byImage[0][0];
    this.pick.value = this.shown;
    this.dirtLabel.textContent = `Dirt: ${this.settings.dirt}% of the pixels flipped`;
    this.list(this.text, 'OCR, then text search', r.byText, r.right);
    this.list(this.image, 'Page images, MaxSim', r.byImage, r.right);
    this.read.textContent = r.data.texts[this.shown];
    this.paint(r);
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  list(box, head, ranking, right) {
    const hit = isHit(ranking, right);
    let says;
    if (!right) says = ranking.length ? `No page explains this code. ${pageName(ranking[0][0]).replace('p', 'P')} is offered anyway.` : 'Nothing found. That is right.';
    else if (!ranking.length) says = `Nothing found. Right: ${pageName(right)}.`;
    else if (tied(ranking)) says = `A tie for first place. Right: ${pageName(right)}.`;
    else says = hit ? 'The right page is first.' : `The wrong page is first. Right: ${pageName(right)}.`;
    const good = right ? hit : !ranking.length;
    box.replaceChildren(el('p', { class: 'ps-head' }, head), el('p', { class: `ps-says ${good ? 'good' : 'bad'}` }, says),
      el('ol', {}, ...ranking.slice(0, 3).map(([n, s]) => el('li', {}, el('span', {}, `${pageName(n)}: ${ABOUT[n]}`), el('span', {}, s.toFixed(2))))));
  }

  paint(r) {
    const ctx = this.canvas.getContext('2d');
    const { width, height } = this.canvas;
    ctx.fillStyle = '#f4f1ea';                     // paper, in both themes
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#1b1b1b';
    r.data.pictures[this.shown].forEach((row, y) => row.forEach((p, x) => { if (p) ctx.fillRect(x * 4, y * 4, 4, 4); }));
    ctx.strokeStyle = 'rgba(0, 0, 0, .16)';
    ctx.lineWidth = 1;
    for (let c = 1; c < COLS; c++) { ctx.beginPath(); ctx.moveTo(c * PATCH_W * 4, 0); ctx.lineTo(c * PATCH_W * 4, height); ctx.stroke(); }
    for (let i = 1; i < ROWS; i++) { ctx.beginPath(); ctx.moveTo(0, i * PATCH_H * 4); ctx.lineTo(width, i * PATCH_H * 4); ctx.stroke(); }
    ctx.strokeStyle = '#a85a00';
    ctx.lineWidth = 5;
    for (const { patch } of r.best[this.shown]) ctx.strokeRect((patch % COLS) * PATCH_W * 4 + 3, Math.floor(patch / COLS) * PATCH_H * 4 + 3, PATCH_W * 4 - 6, PATCH_H * 4 - 6);
    const said = r.words.map((w, i) => `${w}: ${r.best[this.shown][i].score.toFixed(2)}, line ${Math.floor(r.best[this.shown][i].patch / COLS) + 1}, patch ${(r.best[this.shown][i].patch % COLS) + 1}`);
    this.matches.textContent = `Framed: the best patch for each word. ${said.join(' · ')}`;
    this.canvas.setAttribute('aria-label', `The picture of ${pageName(this.shown)}, cut into 24 patches. ${said.join('. ')}`);
  }
}

/* ---------- flow: maxsim-two-pages ---------- */

export function maxsimFlow(input) {
  if (!input) throw Object.assign(new Error('The box above is still drawing the pages.'), { notReady: true });
  const r = runSearch(JSON.parse(input));
  const pair = r.byImage.slice(0, 2).map(([n]) => n);
  if (r.right && !pair.includes(r.right)) pair[1] = r.right;       // always show the right page
  const f = (x) => x.toFixed(2);
  const rowY = (i) => 74 + i * 46;
  const at = (api) => (api.narrow ? { word: 8, wordW: 92, x: [112, 236], w: 116 } : { word: 60, wordW: 150, x: [260, 480], w: 180 });
  const sumTo = (n, k) => r.best[n].slice(0, k).reduce((s, b) => s + b.score, 0);
  const table = (upTo, total) => (layer, api) => {
    const p = at(api);
    pair.forEach((n, c) => api.box(`page-${n}`, p.x[c], 10, p.w, 48, pageName(n), { size: 14, sub: n === r.right ? 'the right page' : ' ', k: null }));
    r.words.forEach((w, i) => {
      api.box(`w-${i}`, p.word, rowY(i), p.wordW, 36, w, { size: 14, on: i === upTo - 1 && !total, dim: i >= upTo, k: null });
      if (i < upTo) pair.forEach((n, c) => api.box(`s-${i}-${n}`, p.x[c], rowY(i), p.w, 36, f(r.best[n][i].score), { size: 14, mono: true, on: i === upTo - 1 && !total, k: null }));
    });
    const y = rowY(r.words.length) + 8;
    api.text('sum', p.word, y + 23, total ? 'MaxSim' : 'so far', { muted: !total, k: null });
    pair.forEach((n, c) => api.box(`t-${n}`, p.x[c], y, p.w, 36, f(sumTo(n, upTo)), { size: 15, mono: true, on: total && n === r.byImage[0][0], k: null }));
  };
  const leader = r.byImage[0][0];
  const where = (n, i) => `line ${Math.floor(r.best[n][i].patch / COLS) + 1}, patch ${(r.best[n][i].patch % COLS) + 1}`;
  return {
    height: rowY(r.words.length) + 60,
    steps: [
      { caption: `${r.words.length} ${r.words.length === 1 ? 'word' : 'words'} of the question, two of the nine pages.`, why: r.text, render: table(0, false), data: { words: r.words } },
      ...r.words.map((w, i) => ({
        caption: `"${w}": best patch ${f(r.best[pair[0]][i].score)} on ${pageName(pair[0])}, ${f(r.best[pair[1]][i].score)} on ${pageName(pair[1])}.`,
        why: `${pageName(pair[0]).replace('p', 'P')}: ${where(pair[0], i)}. ${pageName(pair[1]).replace('p', 'P')}: ${where(pair[1], i)}. The other 23 patches are ignored.`,
        render: table(i + 1, false), data: { word: w },
      })),
      { caption: `Of all nine pages, ${pageName(leader)} has the highest sum: ${f(r.byImage[0][1])}.`,
        why: !r.right ? 'And yet no page explains this code. The highest score is only the highest.' : leader === r.right ? 'It is the right page.' : `The right page is ${pageName(r.right)}. The sum does not know that.`,
        render: table(r.words.length, true), data: { ranking: r.byImage.slice(0, 3).map(([n, s]) => `${pageName(n)} ${f(s)}`) },
        ask: { q: 'Which of these two pages gets the higher score?', kind: 'text', choices: pair.map(pageName), accept: pageName(sumTo(pair[0], 99) >= sumTo(pair[1], 99) ? pair[0] : pair[1]), reveal: `${pair.map((n) => `${pageName(n)}: ${f(sumTo(n, 99))}`).join('. ')}.` } },
    ],
  };
}

if (typeof window !== 'undefined') {
  if (!document.getElementById('page-search-css')) document.head.append(el('style', { id: 'page-search-css' }, CSS));
  if (!customElements.get('page-search')) customElements.define('page-search', PageSearch);
  window.LA.flows.register('maxsim-two-pages', maxsimFlow);
}
