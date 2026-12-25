// "Trusting the number 2: repeated runs, pass@k and pass^k": the <runs-lab> and the flow "k-attempts".
// TASKS, RATES, the first RUNS, passAt, passHat and report are ports of code/_lib/repeats.py. If that file changes,
// change this copy. The agents are STAND-INS: weighted coins with chances we chose. No model runs. "Run again" uses
// another random generator than Python's, so those attempts are not the ones of any cell.

/* ---------- the stand-ins (copied) ---------- */

export const TASKS = ['track an order', 'change an address', 'cancel an order', 'refund one item',
  'refund two items', 'swap a size', 'split a delivery', 'merge two accounts'];
export const AGENTS = {
  steady: { button: 'Steady', says: '75% on every task', rates: Array(8).fill(0.75),
    runs: '1011111001 1111101111 1111111110 0010111110 0011101011 1110111110 1011111011 1010111101' },
  mixed: { button: 'Mixed', says: 'easy tasks and hard ones, 75% on average', rates: [1, 1, 0.95, 0.9, 0.8, 0.6, 0.5, 0.25],
    runs: '1111111111 1111111111 1111111111 0110111111 0011101011 1110110110 1000101011 0010100101' },
  split: { button: 'Split', says: 'six tasks always, two never', rates: [1, 1, 1, 1, 1, 1, 0, 0],
    runs: '1111111111 1111111111 1111111111 1111111111 1111111111 1111111111 0000000000 0000000000' },
};
const N = 10;
export const firstRuns = (agent) => AGENTS[agent].runs.split(' ').map((row) => [...row].map(Number));

/* ---------- the arithmetic ---------- */

const mean = (values) => values.reduce((x, y) => x + y, 0) / values.length;
const count = (row) => row.reduce((x, y) => x + y, 0);
/** The chance that k attempts picked at random from n, c of them passes, are all passes. 0 when k is above c. */
export function passHat(c, n, k) {
  let share = 1;
  for (let i = 0; i < k; i++) share *= Math.max(0, c - i) / (n - i);
  return share;
}
export const passAt = (c, n, k) => 1 - passHat(n - c, n, k);
export function report(runs, k) {
  const rows = runs.map((r) => [count(r), r.length]);
  return { rate: mean(rows.map(([c, n]) => c / n)), at: mean(rows.map(([c, n]) => passAt(c, n, k))), hat: mean(rows.map(([c, n]) => passHat(c, n, k))) };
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
export function drawRuns(agent, seed) {
  const next = generator(Math.imul(seed + 1, 2654435761));
  return AGENTS[agent].rates.map((p) => Array.from({ length: N }, () => (next() < p ? 1 : 0)));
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

/* ---------- <runs-lab> ---------- */

const CSS = `
.part > runs-lab { max-width: var(--wide); clear: right; }
runs-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
runs-lab section { padding: var(--box); }
runs-lab section + section { border-top: 1px solid var(--line); }
.part runs-lab h4 { margin: 0 0 .6rem; }
runs-lab p { margin: 0; }
runs-lab .rl-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
runs-lab .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
runs-lab .rl-note { margin: .6rem 0 .9rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
runs-lab .rl-row { display: grid; grid-template-columns: 11.5rem minmax(0, 24rem) 4.5rem; gap: .3rem .8rem; align-items: center; margin-bottom: .35rem; }
runs-lab .rl-task { min-height: 1.75rem; margin: 0; padding: .1rem .5rem; border: 1px solid transparent; border-radius: 6px; background: none; color: var(--text); font: 400 .9375rem/1.4 var(--sans); text-align: left; cursor: pointer; }
runs-lab .rl-task:hover { border-color: var(--line); }
runs-lab .rl-task[aria-pressed=true] { border-color: var(--accent); }
runs-lab .rl-cells { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 3px; }
runs-lab .rl-cell { min-width: 0; height: 1.75rem; margin: 0; padding: 0; border: 1px solid var(--line); border-radius: 5px; background: var(--bg); color: var(--ok); font: 400 .875rem/1 var(--sans); cursor: pointer; }
runs-lab .rl-cell.no { border-color: var(--bad); color: var(--bad); }
runs-lab :is(.rl-cell, .rl-task):focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
runs-lab .rl-count { font: 400 .875rem/1.4 var(--mono); color: var(--muted); white-space: nowrap; }
runs-lab input[type=range] { display: block; width: 100%; max-width: 24rem; height: 2.5rem; margin: 0; accent-color: var(--accent); }
runs-lab .rl-label b { font-family: var(--mono); font-weight: 400; }
runs-lab .rl-say { margin: .4rem 0 .9rem; min-height: 3.2em; line-height: 1.6; }
runs-lab svg { display: block; width: 100%; height: auto; }
runs-lab svg text { fill: var(--muted); font: 400 13px/1 var(--sans); }
runs-lab svg .axis { stroke: var(--line); }
runs-lab svg .at { fill: none; stroke: var(--ok); stroke-width: 2.2; }
runs-lab svg .hat { fill: none; stroke: var(--accent); stroke-width: 2.2; }
runs-lab svg .pow { fill: none; stroke: var(--muted); stroke-width: 1.6; stroke-dasharray: 5 4; }
runs-lab svg .k { stroke: var(--text); opacity: .35; }
runs-lab svg .dot-at { fill: var(--ok); } runs-lab svg .dot-hat { fill: var(--accent); }
runs-lab .rl-key { display: flex; flex-wrap: wrap; gap: .2rem 1.2rem; margin-top: .5rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
runs-lab .rl-key i { display: inline-block; width: 1.4rem; margin-right: .4rem; border-top: 2.5px solid; vertical-align: middle; }
@media (max-width: 640px) {
  runs-lab .rl-row { grid-template-columns: minmax(0, 1fr) auto; margin-bottom: .6rem; }
  runs-lab .rl-cells { grid-column: 1 / -1; grid-row: 2; }
}
.ka-line { stroke: var(--line); } .ka-at { fill: none; stroke: var(--ok); stroke-width: 2.2; } .ka-hat { fill: none; stroke: var(--accent); stroke-width: 2.2; } .ka-bar { fill: var(--accent); opacity: .8; } .ka-bar.ok { fill: var(--ok); } .ka-bar.off { fill: var(--muted); opacity: .5; }
.fb.ka-no { stroke: var(--bad); } .ft.ka-no { fill: var(--bad); } .ft.ka-yes { fill: var(--ok); } .ft.ka-acc { fill: var(--accent); }`;
if (!document.getElementById('runs-lab-css')) document.head.append(h('style', { id: 'runs-lab-css' }, CSS));

class RunsLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    const uid = `rl-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.seed = 0;
    this.state = { agent: 'mixed', runs: firstRuns('mixed'), k: 3, task: 4, source: 'first' };
    this.focusAt = [0, 0];
    this.choices = Object.entries(AGENTS).map(([key, { button }]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => this.change({ agent: key, runs: firstRuns(key), source: 'first' }) }, button);
      b.dataset.agent = key;
      return b;
    });
    this.note = h('p', { class: 'rl-note', role: 'status' });
    this.rows = TASKS.map((task, i) => {
      const label = h('button', { type: 'button', class: 'rl-task', onclick: () => this.change({ task: i }) }, task);
      const cells = Array.from({ length: N }, (_, j) => h('button', { type: 'button', class: 'rl-cell', tabindex: i || j ? -1 : 0, onclick: () => this.flip(i, j) }));
      const tally = h('span', { class: 'rl-count' });
      return { label, cells, tally, row: h('div', { class: 'rl-row' }, label, h('div', { class: 'rl-cells' }, ...cells), tally) };
    });
    this.board = h('div', { role: 'group', 'aria-label': 'Ten attempts per task. Arrow keys move, Enter flips an attempt.', onkeydown: (e) => this.move(e) }, ...this.rows.map((r) => r.row));
    this.shownK = h('b');
    this.slider = h('input', { type: 'range', id: `${uid}-k`, min: 1, max: N, step: 1, value: 3, oninput: () => this.change({ k: Number(this.slider.value) }) });
    this.say = h('p', { class: 'rl-say', role: 'status' });
    this.plot = h('div');
    const line = (colour, text) => { const i = h('i'); i.style.borderColor = colour; return h('span', {}, i, text); };
    this.append(
      h('section', { 'aria-label': 'Ten attempts per task' },
        h('div', { class: 'rl-buttons' },
          h('div', { class: 'rl-buttons', role: 'group', 'aria-label': 'Stand-in agent' }, ...this.choices),
          h('button', { type: 'button', class: 'btn', onclick: () => { this.seed += 1; this.change({ runs: drawRuns(this.state.agent, this.seed), source: 'again' }); } }, 'Run again')),
        this.note, this.board,
        h('p', { class: 'rl-note', style: 'margin-bottom:0' }, 'Press a mark to flip that attempt. Press a task to follow it in the player.')),
      h('section', { 'aria-label': 'pass at k and pass hat k' },
        h('label', { class: 'rl-label', for: `${uid}-k` }, 'k, the number of attempts: ', this.shownK), this.slider, this.say, this.plot,
        h('p', { class: 'rl-key' }, line('var(--ok)', 'pass@k'), line('var(--accent)', 'pass^k'), line('var(--muted)', 'average rate to the power k'))));
    this.draw();
    if (window.ResizeObserver) {
      this.watch = new ResizeObserver(() => { if (this.plot.clientWidth !== this.drawnAt) this.drawPlot(); });
      this.watch.observe(this.plot);
    }
  }

  disconnectedCallback() { this.watch?.disconnect(); }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  change(patch) {
    Object.assign(this.state, patch);
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  goTo(i, j) {
    const [a, b] = this.focusAt;
    this.rows[a].cells[b].tabIndex = -1;
    this.rows[i].cells[j].tabIndex = 0;
    this.focusAt = [i, j];
  }

  flip(i, j) {
    this.goTo(i, j);
    this.state.runs[i][j] = 1 - this.state.runs[i][j];
    this.change({ source: 'edited' });
  }

  move(e) {
    const step = { ArrowRight: [0, 1], ArrowLeft: [0, -1], ArrowDown: [1, 0], ArrowUp: [-1, 0] }[e.key];
    if (!step || !e.target.classList.contains('rl-cell')) return;
    e.preventDefault();
    const [i, j] = [this.focusAt[0] + step[0], this.focusAt[1] + step[1]];
    if (i < 0 || j < 0 || i >= TASKS.length || j >= N) return;
    this.goTo(i, j);
    this.rows[i].cells[j].focus();
  }

  draw() {
    const { agent, runs, k, task, source } = this.state;
    this.choices.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.agent === agent)));
    this.note.textContent = `A stand-in, not a model: ${AGENTS[agent].says}. ${{ first: 'These are the attempts of the cells below.', again: 'New attempts of the same stand-in.', edited: 'You changed some attempts.' }[source]}`;
    this.rows.forEach(({ label, cells, tally }, i) => {
      label.setAttribute('aria-pressed', String(i === task));
      cells.forEach((cell, j) => {
        const good = runs[i][j];
        cell.className = `rl-cell${good ? '' : ' no'}`;
        cell.textContent = good ? '✓' : '×';
        cell.setAttribute('aria-label', `${TASKS[i]}, attempt ${j + 1}: ${good ? 'passed' : 'failed'}`);
      });
      tally.textContent = `${count(runs[i])} of ${N}`;
    });
    this.shownK.textContent = String(k);
    this.slider.setAttribute('aria-valuetext', `${k} attempts`);
    const r = report(runs, k);
    this.say.textContent = `Average pass rate ${share(r.rate)}. At least one of ${k} passes: ${share(r.at)}. All ${k} pass: ${share(r.hat)}.`;
    this.drawPlot();
  }

  drawPlot() {
    const { runs, k } = this.state;
    this.drawnAt = this.plot.clientWidth;
    const W = Math.max(280, this.drawnAt || 640);
    const [left, right, top, base] = [40, W - 14, 12, 178];
    const x = (v) => left + ((v - 1) / (N - 1)) * (right - left);
    const y = (v) => base - v * (base - top);
    const all = Array.from({ length: N }, (_, i) => report(runs, i + 1));
    const path = (f) => all.map((r, i) => `${i ? 'L' : 'M'}${x(i + 1).toFixed(1)} ${y(f(r, i + 1)).toFixed(1)}`).join(' ');
    const now = all[k - 1];
    const svg = s('svg', { viewBox: `0 0 ${W} 214`, role: 'img', 'aria-label': `From k = 1 to 10, pass@k goes from ${share(all[0].at)} to ${share(all[9].at)}, and pass^k from ${share(all[0].hat)} to ${share(all[9].hat)}.` });
    [0, 0.5, 1].forEach((v) => svg.append(s('line', { class: 'axis', x1: left, x2: right, y1: y(v), y2: y(v) }), s('text', { x: left - 6, y: y(v) + 4, 'text-anchor': 'end' }, `${100 * v}%`)));
    for (let i = 1; i <= N; i++) svg.append(s('text', { x: x(i), y: base + 20, 'text-anchor': 'middle' }, String(i)));
    svg.append(s('text', { x: (left + right) / 2, y: base + 36, 'text-anchor': 'middle' }, 'k'),
      s('line', { class: 'k', x1: x(k), x2: x(k), y1: top, y2: base }),
      s('path', { class: 'pow', d: path((r, i) => all[0].rate ** i) }),
      s('path', { class: 'at', d: path((r) => r.at) }), s('path', { class: 'hat', d: path((r) => r.hat) }),
      s('circle', { class: 'dot-at', cx: x(k), cy: y(now.at), r: 4.5 }), s('circle', { class: 'dot-hat', cx: x(k), cy: y(now.hat), r: 4.5 }));
    this.plot.replaceChildren(svg);
  }
}

/* ---------- flow: k-attempts ---------- */

export function kAttempts(input) {
  const { runs, k, task } = input ? JSON.parse(input) : { runs: firstRuns('mixed'), k: 3, task: 4 };
  const row = runs[task];
  const n = row.length;
  const c = count(row);
  const hat = passHat(c, n, k);
  const at = passAt(c, n, k);
  const all = report(runs, k);
  const power = all.rate ** k;
  // Pick the k attempts for the drawing: passes first, so the picture shows the case that is counted.
  const chosen = [...row.keys()].sort((a, b) => row[b] - row[a] || a - b).slice(0, k);
  const whole = Array.from({ length: k }, (_, i) => `${Math.max(0, c - i)}/${n - i}`);
  const failed = Array.from({ length: k }, (_, i) => `${Math.max(0, n - c - i)}/${n - i}`);
  const product = (parts, narrow) => { const most = narrow ? 5 : 8; return parts.length > most ? `${parts.slice(0, most - 1).join(' × ')} × … × ${parts.at(-1)}` : parts.join(' × '); };

  const strip = (api, y, marked) => {
    const size = api.narrow ? 30 : 46;
    const x0 = (api.W - n * (size + 4) + 4) / 2;
    row.forEach((good, i) => {
      const lifted = marked?.includes(i);
      api.box(`run-${i}`, x0 + i * (size + 4), y - (lifted ? 14 : 0), size, api.narrow ? 32 : 40, good ? '✓' : '×', { cls: good ? '' : 'ka-no', dim: marked && !lifted, on: lifted && good, k: 'attempts' });
    });
  };
  const bar = (api, id, y, label, value, cls) => {
    const [x0, wide] = [24, api.W - 48];
    api.text(`${id}-name`, x0, y, label, {});
    api.h('line', { 'data-id': `${id}-base`, class: 'ka-line', x1: x0, x2: x0 + wide, y1: y + 20, y2: y + 20 });
    api.h('rect', { 'data-id': id, class: `ka-bar ${cls}`, x: x0, y: y + 10, width: Math.max(2, wide * value), height: 20, rx: 3 });
  };
  const curves = (layer, api) => {
    const [left, right, top, base] = [50, api.W - 20, 24, 190];
    const x = (v) => left + ((v - 1) / (n - 1)) * (right - left);
    const y = (v) => base - v * (base - top);
    [0, 1].forEach((v) => { api.h('line', { 'data-id': `grid-${v}`, class: 'ka-line', x1: left, x2: right, y1: y(v), y2: y(v) }); api.text(`tick-${v}`, left - 8, y(v) + 5, `${100 * v}%`, { muted: true, anchor: 'end' }); });
    const line = (f) => Array.from({ length: n }, (_, i) => `${i ? 'L' : 'M'}${x(i + 1)} ${y(f(report(runs, i + 1)))}`).join(' ');
    api.h('path', { 'data-id': 'c-at', class: 'ka-at', d: line((r) => r.at) });
    api.h('path', { 'data-id': 'c-hat', class: 'ka-hat', d: line((r) => r.hat) });
    api.text('k-1', left, base + 22, 'k = 1', { muted: true });
    api.text('k-n', right, base + 22, `k = ${n}`, { muted: true, anchor: 'end' });
    const ends = report(runs, n);
    api.text('n-at', left, base + 48, `at least one of ${n}: ${share(ends.at)}`, { cls: 'ka-yes' });
    api.text('n-hat', left, base + 70, `all ${n}: ${share(ends.hat)}`, { cls: 'ka-acc' });
  };

  return {
    height: 270,
    steps: [
      { caption: `One task, "${TASKS[task]}", tried ${n} times. ${c} passed.`, why: 'Every attempt starts from the same clean state.', render: (layer, api) => { strip(api, 90); }, data: { attempts: row.map((r) => (r ? 'pass' : 'fail')) } },
      { caption: k === 1 ? 'Pick one attempt at random. How often is it a pass?' : `Pick ${k} of the ${n} attempts at random. How often are all ${k} passes?`, render: (layer, api) => { strip(api, 90, chosen); }, data: { k, passes: c, attempts: n } },
      { caption: `All ${k}: ${product(whole, true)} = ${share(hat)}.`, why: c < k ? `Only ${c} attempts passed, so ${k} passes cannot be picked.` : k > 1 ? 'After one pass is taken, one fewer is left. So both numbers go down.' : '',
        render: (layer, api) => { strip(api, 60, chosen); api.text('product', api.W / 2, 150, product(whole, api.narrow), { anchor: 'middle', size: 15, k: 'chance' }); bar(api, 'hat', 186, `all ${k} pass: ${share(hat)}`, hat, ''); }, data: { chance: share(hat) },
        ask: { q: k === 1 ? `${c} of ${n} attempts passed. What is the chance that one picked attempt is a pass, in percent?` : `The first pick is a pass with chance ${c}/${n}. Then ${n - 1} attempts are left. How many passes are left, if the first pick was one?`, kind: 'number', accept: k === 1 ? (100 * c) / n : Math.max(0, c - 1), reveal: k === 1 ? `${c} ÷ ${n} = ${share(c / n)}.` : c ? `${c} − 1 = ${c - 1}. So the second factor is ${c - 1}/${n - 1}.` : 'None. There was no pass to pick.' } },
      { caption: `At least one of ${k}: 1 − (${product(failed, true)}) = ${share(at)}.`, why: 'Count the picks with no pass at all, and take the rest.',
        render: (layer, api) => { strip(api, 60); bar(api, 'hat', 130, `all ${k} pass: ${share(hat)}`, hat, ''); bar(api, 'at', 196, `at least one passes: ${share(at)}`, at, 'ok'); }, data: { chance: share(at) } },
      { caption: `Do this for all ${runs.length} tasks, then average: ${share(all.hat)} pass all ${k}.`, why: k === 1 ? 'With k = 1 everything is the average pass rate.' : 'Averaging first and taking the power after gives another number.',
        render: (layer, api) => { bar(api, 'hat', 50, `each task first, then average: ${share(all.hat)}`, all.hat, ''); bar(api, 'power', 124, `average first, then power ${k}: ${share(power)}`, power, 'off'); api.text('avg', 24, 206, `average pass rate: ${share(all.rate)}`, { muted: true }); }, data: { eachTaskFirst: share(all.hat), averageFirst: share(power) } },
      { caption: 'As k grows, the two numbers part.', why: 'The upper line asks "can it?". The lower one asks "does it, every time?".', render: curves, data: { [`pass@${n}`]: share(report(runs, n).at), [`pass^${n}`]: share(report(runs, n).hat) } },
    ],
  };
}

if (!customElements.get('runs-lab')) customElements.define('runs-lab', RunsLab);
window.LA.flows.register('k-attempts', kAttempts);
