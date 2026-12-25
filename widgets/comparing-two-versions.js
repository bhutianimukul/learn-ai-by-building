// "Trusting the number 3: is B really better than A?": the <paired-lab> and the flow "coin-split".
// The grades and pairedTable, signTest, pairedBootstrap, separateBootstrap and middle95 are ports of code/_lib/paired.py.
// If that file changes, change this copy. The grades are real, until the reader edits them. No model runs. The random
// numbers come from another generator than Python's, so an end of a range can differ from a cell's by a point or so.

/* ---------- the grades (copied) ---------- */

const bits = (text) => [...text].map(Number);
const FAMILY = ('acco3 ship4 bill1 acco2 ship2 ship3 acco2 bill5 ship5 bug1 bill1 bug4 bug2 bug1 ship3 ship2 bill5 ship3 '
  + 'acco3 bug2 acco4 ship3 bug4 ship3 acco5 acco3 acco1 bug3 bug2 acco3 bill1 ship1 bug3 acco1 acco1 bug1 '
  + 'bill3 bug5 ship5 acco5 acco4 bill2 bug3 bill2 bug2 acco5 bill4 bill4 acco5 ship2 acco2 acco4 acco1 bill3 '
  + 'acco3 acco1 bug3 acco2 bill1 bill2 acco4 bug5 bill5 bill5 ship2 ship4 ship4 bill3 ship1 ship1 bill4 bug5 '
  + 'bug2 acco5 bill5 acco2 bug4 bill3 acco4 ship5 bug4 ship5 bug3 bug1 ship4 ship1 ship4 bug1 bill2 bug5 ship5 '
  + 'bill4 bill3 bill1 bug4 bill2 ship2 bug5 ship1 bill4').split(' ');
const FIRST = {
  BM25: bits('111011111100100001010110101110'),
  meaning: bits('111111111111111100100011001111'),
  hybrid: bits('111111111111110000000110101111'),
};
export const SETS = {
  prompts: { button: 'Prompt A → prompt B', a: 'prompt A', b: 'prompt B', thing: 'message', order: FAMILY,
    A: bits('0000001000001000001110000011000110100001101000001010001011000000000010000100100000101001000000000000'),
    B: bits('0001001000001000001100001101110110010001001001001110001001000000000010010101100010011001010000001000') },
  meaning: { button: 'BM25 → meaning', a: 'BM25', b: 'meaning', thing: 'question', A: FIRST.BM25, B: FIRST.meaning },
  hybrid: { button: 'Meaning → hybrid', a: 'meaning', b: 'hybrid', thing: 'question', A: FIRST.meaning, B: FIRST.hybrid },
};

/* ---------- the arithmetic ---------- */

const mean = (values) => values.reduce((x, y) => x + y, 0) / values.length;
export function pairedTable(a, b) {
  const t = { both: 0, onlyA: 0, onlyB: 0, neither: 0 };
  a.forEach((x, i) => { t[x ? (b[i] ? 'both' : 'onlyA') : b[i] ? 'onlyB' : 'neither'] += 1; });
  return t;
}
/** The chances of 0, 1 ... n heads in n fair tosses. */
export function coins(n) {
  const out = [0.5 ** n];
  for (let k = 1; k <= n; k++) out.push((out[k - 1] * (n - k + 1)) / k);
  return out;
}
export function signTest(wins, losses) {
  const tail = coins(wins + losses).slice(Math.max(wins, losses));
  return Math.min(1, 2 * tail.reduce((x, y) => x + y, 0));
}
/** The smallest winning side that gets n disagreements under 5%. null when no split does. */
export function neededWins(n) {
  for (let w = Math.ceil(n / 2); w <= n; w++) if (signTest(w, n - w) < 0.05) return w;
  return null;
}
/** mulberry32: a small seeded generator of numbers from 0 up to 1. */
function generator(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function middle95(values) {
  const ordered = [...values].sort((x, y) => x - y);
  const cut = Math.round(0.025 * ordered.length);
  return [ordered[cut], ordered[ordered.length - cut - 1]];
}
const RUNS = 2000;
/** Redraw examples, keeping both grades of each. */
export function pairedBootstrap(a, b) {
  const next = generator(26); // chosen so that the first range shown equals the one the page prints
  const gaps = a.map((x, i) => b[i] - x);
  return Array.from({ length: RUNS }, () => { let sum = 0; for (let i = 0; i < gaps.length; i++) sum += gaps[Math.floor(next() * gaps.length)]; return sum / gaps.length; });
}
/** Redraw a and b independently. */
export function separateBootstrap(a, b) {
  const next = generator(12);
  const redraw = (v) => { let sum = 0; for (let i = 0; i < v.length; i++) sum += v[Math.floor(next() * v.length)]; return sum / v.length; };
  return Array.from({ length: RUNS }, () => redraw(b) - redraw(a));
}
/** B's grades in the order of a file that was sorted by template (messages), or in a fixed odd order (questions have no template). */
export function sortedB(key, b) {
  const order = SETS[key].order ?? b.map((_, i) => String((i * 7) % b.length).padStart(3, '0'));
  return b.map((grade, i) => [order[i], i, grade]).sort((x, y) => (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : x[1] - y[1])).map((row) => row[2]);
}

/* ---------- small helpers ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v === true) node.setAttribute(k, '');
    else if (v != null && v !== false) node.setAttribute(k, v);
  }
  node.append(...kids.filter((x) => x != null));
  return node;
};
const s = (tag, attrs, text) => {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text != null) node.textContent = text;
  return node;
};
const share = (x) => `${(100 * x).toFixed(1).replace(/\.0$/, '')}%`;
const signed = (x) => { const t = (100 * x).toFixed(1); return Number(t) > 0 ? `+${t}` : Number(t) === 0 ? '0.0' : t.replace('-', '−'); };
const chance = (p) => (p < 0.0001 ? 'under 0.01%' : `${(100 * p).toFixed(p < 0.01 ? 2 : 1)}%`);
const KINDS = {
  onlyB: ['▲', 'only B right'], onlyA: ['▼', 'only A right'], both: ['=', 'both right'], neither: ['·', 'both wrong'],
};
const kindOf = (x, y) => (x ? (y ? 'both' : 'onlyA') : y ? 'onlyB' : 'neither');

/* ---------- <paired-lab> ---------- */

const CSS = `
.part > paired-lab { max-width: var(--wide); clear: right; }
paired-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
paired-lab section { padding: var(--box); }
paired-lab section + section { border-top: 1px solid var(--line); }
.part paired-lab h4 { margin: 0 0 .6rem; }
paired-lab p { margin: 0; }
paired-lab .pl-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
paired-lab .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
paired-lab .pl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
paired-lab .pl-key { display: flex; flex-wrap: wrap; gap: .2rem 1.1rem; margin: .7rem 0; color: var(--muted); font-size: .875rem; line-height: 1.5; }
paired-lab .pl-key b { font-weight: 400; color: var(--text); }
paired-lab .pl-grid { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 3px; max-width: 30rem; }
paired-lab .pl-cell { min-width: 0; height: 1.875rem; margin: 0; padding: 0; border: 1px solid var(--line); border-radius: 5px; background: var(--bg); color: var(--muted); font: 400 .8125rem/1 var(--sans); cursor: pointer; }
paired-lab .pl-cell:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
paired-lab .pl-cell.onlyB { border-color: var(--ok); color: var(--ok); }
paired-lab .pl-cell.onlyA { border-color: var(--bad); color: var(--bad); }
paired-lab .pl-cell.both { color: var(--text); }
paired-lab .pl-grid.quiet :is(.both, .neither) { opacity: .18; }
paired-lab .pl-tools { margin-top: .9rem; }
paired-lab .pl-say { min-height: 1.6em; margin-top: .7rem; line-height: 1.6; }
paired-lab dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr)); gap: .8rem 1.25rem; margin: 0 0 1rem; }
paired-lab dl div { min-width: 0; }
paired-lab dt { color: var(--muted); font-size: .875rem; line-height: 1.4; }
paired-lab dd { margin: .1rem 0 0; font: 400 1.0625rem/1.4 var(--mono); }
paired-lab svg { display: block; width: 100%; height: auto; }
paired-lab svg text { fill: var(--muted); font: 400 13px/1 var(--sans); }
paired-lab svg .name { fill: var(--text); font-size: 14px; }
paired-lab svg .num { fill: var(--text); font: 400 13px/1 var(--mono); }
paired-lab svg .axis { stroke: var(--line); }
paired-lab svg .zero { stroke: var(--accent); stroke-width: 1.5; stroke-dasharray: 5 4; }
paired-lab svg .bar { fill: var(--text); opacity: .75; }
paired-lab svg .bar.off { opacity: .32; }
paired-lab svg .dot { fill: var(--accent); }
.cs-line { stroke: var(--line); } .cs-a { fill: var(--muted); opacity: .65; } .cs-b { fill: var(--text); opacity: .75; } .cs-coin { fill: var(--muted); opacity: .45; } .cs-tail { fill: var(--accent); } .cs-need { stroke: var(--ok); stroke-width: 1.6; stroke-dasharray: 5 4; }
.ft.cs-yes { fill: var(--ok); } .ft.cs-acc { fill: var(--accent); }`;
if (!document.getElementById('paired-lab-css')) document.head.append(h('style', { id: 'paired-lab-css' }, CSS));

class PairedLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.choices = Object.entries(SETS).map(([key, { button }]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.start(key); this.changed(); } }, button);
      b.dataset.set = key;
      return b;
    });
    this.quietButton = h('button', { type: 'button', class: 'btn', onclick: () => { this.quiet = !this.quiet; this.draw(); } }, 'Dim the agreements');
    this.breakButton = h('button', { type: 'button', class: 'btn', onclick: () => this.breakPairs() }, 'Break the pairs');
    this.key = h('p', { class: 'pl-key' });
    this.grid = h('div', { class: 'pl-grid', role: 'group', 'aria-label': 'One square per example. Arrow keys move, Enter changes B’s grade.', onkeydown: (e) => this.move(e) });
    this.say = h('p', { class: 'pl-say', role: 'status' });
    this.facts = h('dl');
    this.plot = h('div');
    this.append(
      h('section', { 'aria-label': 'The pairs' },
        h('div', { class: 'pl-buttons', role: 'group', 'aria-label': 'What is compared', style: 'margin-bottom:1rem' }, ...this.choices),
        h('h4', {}, 'One square per example'),
        h('p', { class: 'pl-note' }, 'Press a square to change B’s grade on it.'),
        this.key, this.grid,
        h('div', { class: 'pl-buttons pl-tools' }, this.quietButton, this.breakButton,
          h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.start(this.state.set); this.changed(); } }, 'Reset')),
        this.say),
      h('section', { 'aria-label': 'The comparison' },
        h('h4', {}, 'What the pairs say'), this.facts, this.plot,
        h('p', { class: 'pl-note', style: 'margin-top:.8rem' }, 'The bars hold the middle 95% of 2,000 redraws of the difference. The grades come from recordings of earlier lessons until you change one. No model runs.')));
    this.quiet = false;
    this.start('prompts');
    this.draw();
    if (window.ResizeObserver) {
      this.watch = new ResizeObserver(() => { if (this.plot.clientWidth !== this.drawnAt) this.drawPlot(); });
      this.watch.observe(this.plot);
    }
  }

  disconnectedCallback() { this.watch?.disconnect(); }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  start(set) {
    const { A, B, thing } = SETS[set];
    this.state = { set, A: [...A], B: [...B], edited: false, broken: false };
    this.focusAt = 0;
    this.squares = A.map((_, i) => h('button', { type: 'button', class: 'pl-cell', tabindex: i ? -1 : 0, onclick: () => this.flip(i) }));
    this.grid.replaceChildren(...this.squares);
    this.say.textContent = `${A.length} ${thing}s, graded twice.`;
  }

  flip(i) {
    this.state.B[i] = 1 - this.state.B[i];
    this.state.edited = true;
    this.goTo(i);
    this.say.textContent = `${SETS[this.state.set].thing} ${i + 1}: now ${KINDS[kindOf(this.state.A[i], this.state.B[i])][1]}.`.replace(/^./, (c) => c.toUpperCase());
    this.changed();
  }

  breakPairs() {
    const { set, B } = this.state;
    if (this.state.broken) return;
    this.state.B = sortedB(set, B);
    this.state.broken = true;
    this.say.textContent = 'B’s file was put in another order. The same grades now sit beside the wrong examples. Reset undoes it.';
    this.changed();
  }

  goTo(i) {
    this.squares[this.focusAt].tabIndex = -1;
    this.focusAt = i;
    this.squares[i].tabIndex = 0;
  }

  move(e) {
    const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 10, ArrowUp: -10 }[e.key];
    if (!step) return;
    e.preventDefault();
    const to = this.focusAt + step;
    if (to < 0 || to >= this.squares.length) return;
    this.goTo(to);
    this.squares[to].focus();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { set, A, B, broken } = this.state;
    const { a, b, thing } = SETS[set];
    this.choices.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.set === set)));
    this.quietButton.setAttribute('aria-pressed', String(this.quiet));
    this.breakButton.disabled = broken;
    this.grid.classList.toggle('quiet', this.quiet);
    this.squares.forEach((square, i) => {
      const kind = kindOf(A[i], B[i]);
      square.className = `pl-cell ${kind}`;
      square.textContent = KINDS[kind][0];
      square.setAttribute('aria-label', `${thing} ${i + 1}: ${KINDS[kind][1]}`);
    });
    const t = pairedTable(A, B);
    this.key.replaceChildren(...Object.entries(KINDS).map(([kind, [mark, text]]) => h('span', {}, `${mark} ${text}: `, h('b', {}, String(t[kind])))));
    const n = t.onlyB + t.onlyA;
    const fact = (name, value) => h('div', {}, h('dt', {}, name), h('dd', {}, value));
    this.facts.replaceChildren(
      fact(`A: ${a}`, share(mean(A))), fact(`B: ${b}`, share(mean(B))),
      fact('Disagreements, B to A', `${t.onlyB} to ${t.onlyA}`),
      fact(n ? `${n} fair coins this uneven` : 'Fair coins', n ? chance(signTest(t.onlyB, t.onlyA)) : 'nothing to toss'));
    this.ranges = [['Redraw the pairs', middle95(pairedBootstrap(A, B))], ['Ignore the pairs', middle95(separateBootstrap(A, B))]];
    this.drawPlot();
  }

  drawPlot() {
    const { A, B } = this.state;
    this.drawnAt = this.plot.clientWidth;
    const W = Math.max(280, this.drawnAt || 640);
    const gap = mean(B) - mean(A);
    const reach = Math.min(1, Math.max(0.3, ...this.ranges.flatMap(([, r]) => r.map(Math.abs))) * 1.1);
    const [left, right] = [8, W - 8];
    const x = (v) => (left + right) / 2 + (v / reach) * ((right - left) / 2);
    const H = 24 + 50 * 2 + 22;
    const words = this.ranges.map(([name, [low, high]]) => `${name}: ${signed(low)} to ${signed(high)} points`);
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `B minus A is ${signed(gap)} points. ${words.join('. ')}.` });
    svg.append(s('text', { x: left, y: 13 }, `B − A: ${signed(gap)} points`));
    this.ranges.forEach(([name, [low, high]], i) => {
      const y = 26 + i * 50;
      svg.append(s('text', { class: 'name', x: left, y: y + 14 }, name),
        s('text', { class: 'num', x: right, y: y + 14, 'text-anchor': 'end' }, `${signed(low)} to ${signed(high)}`),
        s('line', { class: 'axis', x1: left, x2: right, y1: y + 29, y2: y + 29 }),
        s('rect', { class: `bar${i ? ' off' : ''}`, x: x(low), y: y + 24, width: Math.max(3, x(high) - x(low)), height: 10, rx: 2 }),
        s('circle', { class: 'dot', cx: x(gap), cy: y + 29, r: 4.5 }),
        s('line', { class: 'zero', x1: x(0), x2: x(0), y1: y + 19, y2: y + 40 }));
    });
    svg.append(s('text', { x: left, y: H - 5 }, 'B worse'), s('text', { x: x(0), y: H - 5, 'text-anchor': 'middle' }, 'no difference'), s('text', { x: right, y: H - 5, 'text-anchor': 'end' }, 'B better'));
    this.plot.replaceChildren(svg);
  }
}

/* ---------- flow: coin-split ---------- */

export function coinSplit(input) {
  const state = input ? JSON.parse(input) : { set: 'prompts', A: SETS.prompts.A, B: SETS.prompts.B };
  const { A, B, set } = state;
  const { thing } = SETS[set];
  const t = pairedTable(A, B);
  const [wins, losses, total] = [t.onlyB, t.onlyA, A.length];
  const n = wins + losses;
  if (!n) throw new Error('A and B agree on every example, so there is no coin to toss. Change a square above.');
  const p = signTest(wins, losses);
  const need = neededWins(n);
  const bars = coins(n);
  const most = Math.max(...bars);
  const uneven = (k) => Math.max(k, n - k) >= Math.max(wins, losses);

  const rates = (layer, api) => {
    const [x0, wide] = [api.narrow ? 24 : 150, api.narrow ? 312 : 480];
    [['A', mean(A), 'cs-a'], ['B', mean(B), 'cs-b']].forEach(([name, rate, cls], i) => {
      const y = 50 + i * 76;
      api.text(`rate-${name}`, x0, y, `${name}: ${share(rate)}`, {});
      api.h('line', { 'data-id': `base-${name}`, class: 'cs-line', x1: x0, x2: x0 + wide, y1: y + 23, y2: y + 23 });
      api.h('rect', { 'data-id': `bar-${name}`, class: cls, x: x0, y: y + 12, width: Math.max(2, wide * rate), height: 22, rx: 3 });
    });
  };
  const boxes = (only) => (layer, api) => {
    const [w, hgt] = [api.narrow ? 160 : 210, 64];
    const [x0, y0] = [api.narrow ? 12 : 140, 30];
    [['both', t.both, 'both right', 0, 0], ['onlyA', losses, 'only A right', 1, 0], ['onlyB', wins, 'only B right', 0, 1], ['neither', t.neither, 'both wrong', 1, 1]].forEach(([id, count, label, cx, cy]) => {
      const differs = id.startsWith('only');
      api.box(id, x0 + cx * (w + 14), y0 + cy * (hgt + 14), w, hgt, String(count), { sub: label, on: differs, dim: only && !differs, k: 'table' });
    });
    if (only) api.text('left', api.W / 2, 206, `${n} left: ${wins} for B, ${losses} for A`, { anchor: 'middle', cls: 'cs-acc' });
  };
  const hill = ({ tail = false, line = false }) => (layer, api) => {
    const [left, right, base, top] = [24, api.W - 24, 170, 40];
    const step = (right - left) / (n + 1);
    const width = Math.max(1, Math.min(34, step * 0.8));
    const x = (k) => left + (k + 0.5) * step;
    api.h('line', { 'data-id': 'ground', class: 'cs-line', x1: left, x2: right, y1: base, y2: base });
    bars.forEach((chanceOf, k) => {
      const tall = Math.max(1, (chanceOf / most) * (base - top));
      api.h('rect', { 'data-id': `coin-${k}`, class: tail && uneven(k) ? 'cs-tail' : 'cs-coin', x: x(k) - width / 2, y: base - tall, width, height: tall });
    });
    api.text('low-end', left, base + 20, 'all for A', { muted: true });
    api.text('high-end', right, base + 20, 'all for B', { muted: true, anchor: 'end' });
    const at = Math.min(right - 60, Math.max(left + 60, x(wins)));
    api.text('mine', at, base + 42, `mine: ${wins} to ${losses}`, { anchor: 'middle', cls: 'cs-acc' });
    api.h('path', { 'data-id': 'pointer', class: 'cs-tail', d: `M${x(wins)} ${base + 4} l5 9 l-10 0 z` });
    if (line && need != null) {
      [need - 0.5, n - need + 0.5].forEach((k, i) => api.h('line', { 'data-id': `need-${i}`, class: 'cs-need', x1: x(k), x2: x(k), y1: top - 8, y2: base }));
      api.text('need', api.W / 2, 22, `under 5% from ${need} to ${n - need}`, { anchor: 'middle', cls: 'cs-yes' });
    } else if (line) api.text('need', api.W / 2, 22, 'no split of so few gets under 5%', { anchor: 'middle' });
  };
  const same = wins === losses;

  return {
    height: 240,
    steps: [
      { caption: `Two pass rates on the same ${total} ${thing}s: ${share(mean(A))} and ${share(mean(B))}.`, why: state.edited || state.broken ? 'You changed these grades.' : 'Real grades from an earlier lesson.', render: rates, data: { A: share(mean(A)), B: share(mean(B)) } },
      { caption: 'Put the two grades of each example side by side. There are four kinds of pair.', render: boxes(false), data: { table: t } },
      { caption: `Set the agreements aside. ${n} example${n === 1 ? '' : 's'} can choose between A and B.`, render: boxes(true), data: { forB: wins, forA: losses },
        ask: { q: `Of ${total} ${thing}s, how many say anything about which version is better?`, kind: 'number', accept: n, reveal: `${wins} + ${losses} = ${n}. The other ${total - n} got the same grade twice.` } },
      { caption: `If A and B were equally good, each of the ${n} would be a fair coin.`, why: `The bars show how often ${n} coins give each split.`, render: hill({}), data: { coins: n } },
      { caption: same ? 'Mine is the most even split there is. Every split is at least this uneven.' : `Splits at least as uneven as mine, on both sides: ${chance(p)}.`, why: 'Both sides count, because before the run B could have won or lost.', render: hill({ tail: true }), data: { chance: chance(p) } },
      { caption: p < 0.05 ? `${chance(p)} is under the usual line of 5%. Luck alone is a poor explanation.` : `${chance(p)} is over the usual line of 5%. No clear difference.`,
        why: p < 0.05 ? 'If this was the one test you planned, call it a difference.' : 'That does not mean the two are equal.', render: hill({ tail: true, line: true }), data: { chance: chance(p), needed: need == null ? 'no split is enough' : `${need} to ${n - need}` },
        ...(need != null && n <= 40 ? { ask: { q: `With ${n} disagreements, how many must go to one side to get under 5%?`, kind: 'number', accept: need, reveal: `${need} to ${n - need}: ${chance(signTest(need, n - need))}. One fewer gives ${chance(signTest(need - 1, n - need + 1))}.` } } : {}) },
    ],
  };
}

if (!customElements.get('paired-lab')) customElements.define('paired-lab', PairedLab);
window.LA.flows.register('coin-split', coinSplit);
