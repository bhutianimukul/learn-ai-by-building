// "Getting data in 2: tables, scans, OCR and vision models": the <scan-lab> and the flow "scan-to-cells".
// The table, the font, the toy scan and the toy OCR are copied from code/_lib/scan_table.py. If that file changes, change
// this copy too. The OCR really reads the pixels: nobody typed its mistakes. No model runs here.

/* ---------- the table and the font (copied) ---------- */

export const COLUMNS = ['SIZE', 'DAY 8', 'DAY 15', 'DAY 22', 'MAX KG'];
export const TRUTH = [['SMALL', '2.00', '4.00', '6.00', '5'], ['MEDIUM', '3.50', '7.00', '10.50', '15'],
  ['LARGE', '5.00', '10.00', '15.00', '30'], ['COLD', '8.00', '', '', '10']];
const PRINTED = [
  'SIZE    DAY 8  DAY 15  DAY 22  MAX KG',
  'SMALL    2.00    4.00    6.00       5',
  'MEDIUM   3.50    7.00   10.50      15',
  'LARGE    5.00   10.00   15.00      30',
  'COLD     8.00                      10'];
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

/* ---------- the toy scan ---------- */

const slope = (x, tilt) => Math.floor(x * Math.tan((tilt * Math.PI) / 180) + 0.5);

export function scan({ lines = PRINTED, sharpness, speckle = 0, tilt = 0, seed = 1 }) {
  const width = Math.max(...lines.map((l) => l.length)) * BOX_W * sharpness;
  const height = lines.length * BOX_H * sharpness + (tilt > 0 ? slope(width - 1, tilt) : 0);
  const picture = Array.from({ length: height }, () => new Uint8Array(width));
  lines.forEach((line, r) => [...line].forEach((ch, c) => GLYPHS[ch].forEach((row, gy) => [...row].forEach((dot, gx) => {
    if (dot !== '#') return;
    for (let y = 0; y < sharpness; y++) for (let x = 0; x < sharpness; x++) {
      const px = (c * BOX_W + gx) * sharpness + x;
      picture[(r * BOX_H + gy) * sharpness + y + slope(px, tilt)][px] = 1;
    }
  }))));
  if (speckle) {
    let x = (seed * 7919) % 2147483647 || 1;
    for (const row of picture) for (let i = 0; i < width; i++) {
      x = (x * 48271) % 2147483647;
      if (x / 2147483647 < speckle) row[i] = 1 - row[i];
    }
  }
  return picture;
}

export function straighten(picture, tilt) {
  const height = picture.length, width = picture[0].length;
  const out = Array.from({ length: height }, () => new Uint8Array(width));
  for (let x = 0; x < width; x++) {
    const drop = slope(x, tilt);
    for (let y = 0; y < height; y++) if (y + drop >= 0 && y + drop < height) out[y][x] = picture[y + drop][x];
  }
  return out;
}

export function findTilt(picture) {
  let best = 0, top = -1;
  for (let i = 0; i < 13; i++) {
    const ink = straighten(picture, i / 4).map((row) => row.reduce((a, b) => a + b, 0));
    const mean = ink.reduce((a, b) => a + b, 0) / ink.length;
    const sharp = ink.reduce((a, v) => a + (v - mean) ** 2, 0) / ink.length;
    if (sharp > top) { top = sharp; best = i / 4; }
  }
  return best;
}

/* ---------- the toy OCR ---------- */

const KNOWN = new Map();
function known(sharpness) {
  if (!KNOWN.has(sharpness)) KNOWN.set(sharpness, Object.keys(GLYPHS).map((ch) => [ch, scan({ lines: [ch], sharpness }).flatMap((r) => [...r])]));
  return KNOWN.get(sharpness);
}
const box = (picture, r, c, s) => picture.slice(r * BOX_H * s, (r + 1) * BOX_H * s).flatMap((row) => [...row.slice(c * BOX_W * s, (c + 1) * BOX_W * s)]);

/** Every known letter with the number of pixels in which it differs, best first. Ties: the smaller character first. */
function ranked(pixels, sharpness) {
  return known(sharpness).map(([ch, p]) => [p.reduce((n, v, i) => n + (v !== pixels[i]), 0), ch])
    .sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1));
}
export function readLines(picture, sharpness) {
  return PRINTED.map((_, r) => Array.from({ length: picture[0].length / (BOX_W * sharpness) }, (_, c) => ranked(box(picture, r, c, sharpness), sharpness)[0][1]).join(''));
}
const words = (line) => [...line.matchAll(/\S+(?: \S+)*/g)].map((m) => ({ start: m.index, end: m.index + m[0].length, text: m[0] }));
const SPANS = words(PRINTED[0]);
function columnOf({ start, end }) {
  const gaps = SPANS.map((s) => Math.max(s.start - end, start - s.end, 0));
  return gaps.indexOf(Math.min(...gaps));
}
export function toTable(lines, place) {
  return lines.slice(1).map((line) => {
    const row = COLUMNS.map(() => '');
    words(line).forEach((w, i) => {
      const c = place === 'count' ? i : columnOf(w);
      if (c < row.length) row[c] = `${row[c]} ${w.text}`.trim();
    });
    return row;
  });
}
export function lettersRight(lines) {
  let all = 0, right = 0;
  PRINTED.forEach((want, r) => [...want].forEach((ch, i) => { if (ch !== ' ') { all++; right += lines[r][i] === ch; } }));
  return right / all;
}

const START = { sharpness: 1, speckle: 8, tilt: 0, fix: false, place: 'position' };
export function run(state) {
  const raw = scan({ sharpness: state.sharpness, speckle: state.speckle / 100, tilt: state.tilt });
  const angle = state.fix ? findTilt(raw) : 0;
  const picture = state.fix ? straighten(raw, angle) : raw;
  const lines = readLines(picture, state.sharpness);
  const table = toTable(lines, state.place);
  const wrong = table.reduce((n, row, r) => n + row.filter((v, c) => v !== TRUTH[r][c]).length, 0);
  return { picture, angle, lines, table, wrong, letters: lettersRight(lines) };
}

/* ---------- <scan-lab> ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids);
  return n;
};
const percent = (x) => `${(x * 100).toFixed(1).replace(/\.0$/, '')}%`;

const CSS = `
.part > scan-lab { max-width: var(--wide); clear: right; }
scan-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
scan-lab section { padding: var(--box); }
scan-lab section + section { border-top: 1px solid var(--line); }
scan-lab .sl-controls { display: flex; flex-wrap: wrap; gap: 1rem 2rem; align-items: end; }
scan-lab .sl-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
scan-lab .sl-row { display: flex; flex-wrap: wrap; gap: .5rem; }
scan-lab input[type=range] { width: 11rem; max-width: 100%; min-height: 2rem; accent-color: var(--accent); }
scan-lab .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
scan-lab canvas { display: block; width: 100%; max-width: 46rem; height: auto; border-radius: 6px; image-rendering: pixelated; }
scan-lab .sl-scroll { overflow-x: auto; }
scan-lab table { width: 100%; margin: 0; border-collapse: collapse; font: 400 .875rem/1.4 var(--mono); }
scan-lab :is(th, td) { padding: .45rem .35rem; border-bottom: 1px solid var(--line); text-align: left; vertical-align: top; white-space: nowrap; }
scan-lab th { color: var(--muted); font-weight: 400; font-size: .75rem; }
scan-lab td.sl-wrong { color: var(--bad); }
scan-lab td small { display: block; color: var(--muted); font-size: .6875rem; }
scan-lab .sl-score { margin: 0 0 .75rem; font-weight: 600; }
scan-lab .sl-note { margin: .6rem 0 0; color: var(--muted); font-size: .875rem; line-height: 1.5; }
.fb.sl-bad { stroke: var(--bad); } .ft.sl-bad { fill: var(--bad); }
.sl-sheet { fill: #f4f1ea; } .sl-ink { fill: #1b1a18; }`;

class ScanLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { ...START };
    this.syncs = [];
    const changed = (patch) => { Object.assign(this.state, patch); this.draw(); this.dispatchEvent(new Event('input', { bubbles: true })); };
    const pick = (label, field, options) => el('div', {}, el('span', { class: 'sl-label' }, label),
      el('div', { class: 'sl-row', role: 'group', 'aria-label': label }, ...options.map(([value, name]) => {
        const b = el('button', { type: 'button', class: 'btn', onclick: () => changed({ [field]: value }) }, name);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(this.state[field] === value)));
        return b;
      })));
    const slide = (label, field, max, step, unit) => {
      const name = el('span', { class: 'sl-label' });
      const input = el('input', { type: 'range', min: 0, max, step, value: this.state[field], 'aria-label': label,
        oninput: (e) => { e.stopPropagation(); changed({ [field]: Number(input.value) }); }, onchange: (e) => e.stopPropagation() });
      this.syncs.push(() => { name.textContent = `${label}: ${this.state[field]}${unit}`; input.setAttribute('aria-valuetext', `${this.state[field]}${unit}`); });
      return el('label', {}, name, input);
    };
    this.canvas = el('canvas', { role: 'img' });
    this.score = el('p', { class: 'sl-score', role: 'status' });
    this.angle = el('p', { class: 'sl-note' });
    this.grid = el('table');
    this.append(
      el('section', {}, el('div', { class: 'sl-controls' },
        pick('Sharpness', 'sharpness', [[1, '1'], [2, '2'], [3, '3']]),
        slide('Dirt', 'speckle', 20, 1, '%'), slide('Tilt', 'tilt', 2, 0.25, '°'),
        pick('Page', 'fix', [[false, 'as scanned'], [true, 'straighten first']]),
        pick('Put words in columns', 'place', [['position', 'by position'], ['count', 'by count']]))),
      el('section', {}, el('span', { class: 'sl-label' }, 'What the OCR looks at'), this.canvas, this.angle),
      el('section', {}, this.score, el('div', { class: 'sl-scroll', tabindex: 0, role: 'region', 'aria-label': 'The table that was read' }, this.grid)));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  draw() {
    this.syncs.forEach((f) => f());
    const { picture, angle, table, wrong, letters } = run(this.state);
    const w = picture[0].length, height = picture.length;
    this.canvas.width = w;
    this.canvas.height = height;
    const ctx = this.canvas.getContext('2d'), data = ctx.createImageData(w, height);
    picture.forEach((row, y) => row.forEach((p, x) => data.data.set(p ? [27, 26, 24, 255] : [244, 241, 234, 255], (y * w + x) * 4)));
    ctx.putImageData(data, 0, 0);
    this.canvas.setAttribute('aria-label', `The scanned table, ${w} by ${height} pixels, with ${this.state.speckle}% dirt.`);
    this.angle.textContent = `${w} × ${height} pixels.${this.state.fix ? ` Straightened by ${angle}°, the angle it found.` : ''}`;
    this.score.textContent = `Letters right: ${percent(letters)}. Cells right: ${percent(1 - wrong / 20)}, so ${wrong} of 20 wrong.`;
    this.grid.replaceChildren(
      el('thead', {}, el('tr', {}, ...COLUMNS.map((c) => el('th', { scope: 'col' }, c)))),
      el('tbody', {}, ...table.map((row, r) => el('tr', {}, ...row.map((v, c) => (v === TRUTH[r][c] ? el('td', {}, v || '–')
        : el('td', { class: 'sl-wrong' }, `✗ ${v || '–'}`, el('small', {}, `printed: ${TRUTH[r][c] || 'nothing'}`))))))));
  }
}

/* ---------- flow: scan-to-cells ---------- */

const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

export function scanToCells(input) {
  const state = input ? JSON.parse(input) : START;
  const { picture, lines, table } = run(state);
  const s = state.sharpness;
  const bad = table.findIndex((row, r) => row.some((v, c) => v !== TRUTH[r][c]));
  const r = bad < 0 ? 3 : bad;                                       // the first row with a mistake, or COLD
  const line = lines[r + 1], printed = PRINTED[r + 1].padEnd(line.length);
  const miss = [...line].findIndex((ch, i) => ch !== printed[i] && printed[i] !== ' ');
  const c = miss < 0 ? 0 : miss;
  const pixels = box(picture, r + 1, c, s), best = ranked(pixels, s).slice(0, 3);
  const found = words(line), show = (ch) => (ch === ' ' ? 'blank' : ch);
  const wrongHere = table[r].filter((v, i) => v !== TRUTH[r][i]).length;

  const dots = (api, id, list, across, x, y, size) => {
    const down = list.length / across;
    const g = api.g({ 'data-id': id });
    const add = (tag, a) => { const n = api.h(tag, a); if (n && g && n !== g) g.append?.(n); };
    add('rect', { class: 'sl-sheet', x, y, width: across * size, height: down * size });
    add('path', { class: 'sl-ink', d: list.map((p, i) => (p ? `M${(x + (i % across) * size).toFixed(2)} ${(y + Math.floor(i / across) * size).toFixed(2)}h${size}v${size}h-${size}z` : '')).join('') || 'M0 0' });
  };
  const strip = picture.slice((r + 1) * BOX_H * s, (r + 2) * BOX_H * s);
  const row = (layer, api) => {
    const size = (api.W - 20) / strip[0].length;
    dots(api, 'strip', strip.flatMap((p) => [...p]), strip[0].length, 10, 40, size);
    api.text('strip-name', 10, 28, `the row "${TRUTH[r][0]}", as pixels`, { muted: true, k: null });
  };
  const letter = (layer, api) => {
    const size = (api.narrow ? 11 : 14) / s, step = api.narrow ? 88 : 150, x0 = api.narrow ? 6 : 60;
    dots(api, 'seen', pixels, BOX_W * s, x0, 40, size);
    api.text('seen-name', x0, 28, 'scanned', { muted: true, k: null });
    best.forEach(([off, ch], i) => {
      const x = x0 + step * (i + 1);
      dots(api, `cand-${i}`, known(s).find(([k]) => k === ch)[1], BOX_W * s, x, 40, size);
      api.text(`cand-name-${i}`, x, 28, show(ch), { on: i === 0, k: null });
      api.text(`cand-off-${i}`, x, api.narrow ? 150 : 174, `${off} differ`, { muted: i > 0, size: 13, k: null });
    });
  };
  const place = (placed, marked) => (layer, api) => {
    const unit = (api.W - 20) / line.length, colW = (api.W - 20) / 5;
    COLUMNS.forEach((name, i) => api.text(`head-${i}`, placed ? 10 + i * colW + colW / 2 : 10 + ((SPANS[i].start + SPANS[i].end) / 2) * unit, 30, name, { anchor: 'middle', muted: true, size: api.narrow ? 11 : 14, k: null }));
    const seen = COLUMNS.map(() => 0);
    found.forEach((w, i) => {
      if (!placed) { api.box(`word-${i}`, 10 + w.start * unit, 60, Math.max((w.end - w.start) * unit, 8), 34, cut(w.text, Math.max(1, w.end - w.start)), { size: api.narrow ? 11 : 14, on: true, k: null }); return; }
      const col = state.place === 'count' ? i : columnOf(w);
      if (col > 4) return;
      const off = marked && table[r][col] !== TRUTH[r][col];
      api.box(`word-${i}`, 12 + col * colW, 60 + 38 * seen[col]++, colW - 4, 34, cut(w.text, api.narrow ? 8 : 14), { size: api.narrow ? 12 : 14, on: !off, cls: off ? 'sl-bad' : '', k: null });
    });
    if (marked) TRUTH[r].forEach((v, i) => api.text(`truth-${i}`, 10 + i * colW + colW / 2, 60 + 38 * Math.max(1, ...seen) + 22, v || 'empty', { anchor: 'middle', muted: v === table[r][i], size: api.narrow ? 12 : 14, cls: v === table[r][i] ? '' : 'sl-bad', k: null }));
  };

  return {
    height: 230,
    steps: [
      { caption: `One row of your scan: ${strip[0].length} × ${strip.length} pixels.`, why: 'To the program this is ink and paper, nothing else.', render: row, data: { printed: PRINTED[r + 1] } },
      { caption: `Letter ${c + 1} is closest to ${show(best[0][1])}.`, why: miss < 0 ? 'It is right. The runners-up are further away.' : `The page says ${printed[c]}. The program does not know that.`,
        render: letter, data: { candidates: best.map(([off, ch]) => ({ letter: show(ch), pixels_that_differ: off })) },
        ask: { q: `The page has "${printed[c]}" at place ${c + 1}. Which letter will the program choose?`, choices: best.map(([, ch]) => show(ch)).sort(), accept: show(best[0][1]), kind: 'text', reveal: `${show(best[0][1])}: only ${best[0][0]} pixels differ.` } },
      { caption: `The row becomes ${found.length} words, each with a place.`, render: place(false, false), data: { words: found } },
      { caption: state.place === 'count' ? 'By count: first word, first column, and so on.' : 'By position: each word goes under the nearest header.', render: place(true, false), data: { row: table[r] } },
      { caption: wrongHere ? `Compared with the page: ${wrongHere} of 5 cells wrong.` : 'Compared with the page: all 5 cells right.', why: 'The lower line is what is printed. In production you do not have it.',
        render: place(true, true), data: { read: table[r], printed: TRUTH[r] } },
    ],
  };
}

if (typeof window !== 'undefined') {
  if (!document.getElementById('scan-lab-css')) document.head.append(el('style', { id: 'scan-lab-css' }, CSS));
  if (!customElements.get('scan-lab')) customElements.define('scan-lab', ScanLab);
  window.LA.flows.register('scan-to-cells', scanToCells);
}
