// "Classical ML 2: logistic regression" lesson: the <yesno-bench> and the flow "call-to-decision".
// The calls are drawn by the same generator as in code/_lib/yes_no.py, so both have the same 120 rows.
// Everything shown is computed from the reader's weights, threshold and selected call.

/* ---------- logic: start ---------- */

const sigmoid = (x) => (x >= 0 ? 1 / (1 + Math.exp(-x)) : Math.exp(x) / (1 + Math.exp(x)));

function dice(seed) {
  let state = seed;
  return () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
}
/** One decimal, a tie going to the even digit. The generator never lands on an exact tie here. */
const tenth = (x) => Number(x.toFixed(1));

function makeCalls(count, seed) {
  const roll = dice(seed);
  return Array.from({ length: count }, () => {
    const length = tenth(6 * roll());
    const attached = tenth(8 * roll());
    return { length, attached, y: roll() < sigmoid(-7 + 0.8 * length + 0.9 * attached) ? 1 : 0 };
  });
}
const CALLS = makeCalls(120, 6);
const RATE = 0.2;
const scoreOf = (c, [b, u, v]) => b + u * c.length + v * c.attached;
const probOf = (c, w) => sigmoid(scoreOf(c, w));

function train(weights, steps) {
  let w = weights;
  for (let k = 0; k < steps; k += 1) {
    const g = [0, 0, 0];
    for (const c of CALLS) {
      const miss = probOf(c, w) - c.y;
      g[0] += miss; g[1] += miss * c.length; g[2] += miss * c.attached;
    }
    w = w.map((x, j) => x - (RATE * g[j]) / CALLS.length);
  }
  return w;
}
const lossOf = (w) => -CALLS.reduce((t, c) => t + Math.log(sigmoid(c.y ? scoreOf(c, w) : -scoreOf(c, w))), 0) / CALLS.length;

function outcomes(w, threshold) {
  const out = { caught: 0, missed: 0, needless: 0, passed: 0 };
  for (const c of CALLS) {
    const yes = probOf(c, w) >= threshold;
    out[yes ? (c.y ? 'caught' : 'needless') : (c.y ? 'missed' : 'passed')] += 1;
  }
  return out;
}

/* ---------- logic: end ---------- */

const num = (x, d = 2) => String(Number(x.toFixed(d)) + 0).replace('-', '−');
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
const s = (tag, attrs = {}, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};

const CSS = `
.part > yesno-bench { max-width: var(--wide); clear: right; }
yesno-bench { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
yesno-bench p { margin: 0; }
yesno-bench .yn-body { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 1.5rem; padding: var(--box); }
yesno-bench .yn-side { display: grid; gap: 1.1rem; align-content: start; min-width: 0; }
yesno-bench .yn-label { display: block; margin-bottom: .3rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
yesno-bench .yn-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
yesno-bench input[type=range] { width: 100%; }
yesno-bench svg { display: block; width: 100%; height: auto; }
yesno-bench svg text { fill: var(--muted); font: 400 12px var(--sans); }
yesno-bench .yn-axis { stroke: var(--line); }
yesno-bench .yn-line { stroke: var(--accent); stroke-width: 2; }
yesno-bench .yn-half { stroke: var(--muted); stroke-dasharray: 4 4; }
yesno-bench .yn-fine { fill: none; stroke: var(--muted); stroke-width: 1.5; }
yesno-bench .yn-rejected { fill: var(--text); }
yesno-bench .yn-ring { fill: none; stroke: var(--accent); stroke-width: 2.5; }
yesno-bench .yn-read { padding: .8rem .9rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .9375rem/1.7 var(--mono); overflow-wrap: anywhere; }
yesno-bench table { width: 100%; margin: 0; }
yesno-bench :is(th, td) { padding: .35rem .5rem; text-align: left; font-size: .9375rem; }
@container (max-width: 640px) { yesno-bench .yn-body { grid-template-columns: minmax(0, 1fr); } }`;

const W = 400;
const H = 340;
const px = (x) => 34 + (x / 6) * (W - 48);
const py = (y) => H - 36 - (y / 8) * (H - 50);
const fresh = () => ({ w: [0, 0, 0], steps: 0, threshold: 0.5, call: 5 });

/** The two ends of the line "score = cut" inside the picture, or null when it is outside. */
function ends([b, u, v], cut) {
  const found = [];
  const add = (x, y) => { if (x >= -1e-9 && x <= 6 + 1e-9 && y >= -1e-9 && y <= 8 + 1e-9) found.push([x, y]); };
  if (Math.abs(v) > 1e-9) for (const x of [0, 6]) add(x, (cut - b - u * x) / v);
  if (Math.abs(u) > 1e-9) for (const y of [0, 8]) add((cut - b - v * y) / u, y);
  if (found.length < 2) return null;
  found.sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  return [found[0], found.at(-1)];
}

class YesnoBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('yesno-bench-css')) document.head.append(h('style', { id: 'yesno-bench-css' }, CSS));
    const uid = `yn-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = fresh();

    const slider = (key, text, min, max, step) => {
      const input = h('input', { id: `${uid}-${key}`, type: 'range', min, max, step, oninput: () => { this.state[key] = Number(input.value); this.changed(); } });
      const shown = h('output', { for: input.id });
      return { input, shown, row: h('div', {}, h('label', { class: 'yn-label', for: input.id }, text, ' ', shown), input) };
    };
    this.cut = slider('threshold', 'Threshold:', 0.02, 0.98, 0.01);
    this.pick = slider('call', 'Call:', 1, CALLS.length, 1);
    this.plot = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img' });
    this.read = h('div', { class: 'yn-read' });
    this.picked = h('div', { class: 'yn-read', role: 'status' });
    this.cells = Object.fromEntries(['caught', 'missed', 'needless', 'passed'].map((k) => [k, h('td')]));
    const { caught, missed, needless, passed } = this.cells;

    this.append(h('div', { class: 'yn-body' },
      h('div', { class: 'yn-side' }, this.plot,
        h('p', { class: 'yn-label' }, '▲ rejected   ○ fine. Solid line: your threshold. Dashed: 0.5.')),
      h('div', { class: 'yn-side' },
        h('div', { class: 'yn-buttons' },
          h('button', { type: 'button', class: 'btn primary', onclick: () => { this.state.w = train(this.state.w, 100); this.state.steps += 100; this.changed(); } }, 'Train 100 steps'),
          h('button', { type: 'button', class: 'btn', onclick: () => { this.state.w = train(this.state.w, 1000); this.state.steps += 1000; this.changed(); } }, '1,000 steps'),
          h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = fresh(); this.changed(); } }, 'Reset')),
        this.read,
        this.cut.row,
        h('table', {},
          h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', { scope: 'col' }, 'was rejected'), h('th', { scope: 'col' }, 'was fine'))),
          h('tbody', {},
            h('tr', {}, h('th', { scope: 'row' }, 'says yes'), caught, needless),
            h('tr', {}, h('th', { scope: 'row' }, 'says no'), missed, passed))),
        this.pick.row,
        this.picked)));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { w, steps, threshold, call } = this.state;
    this.cut.input.value = threshold;
    this.cut.shown.textContent = num(threshold);
    this.pick.input.value = call;
    this.pick.shown.textContent = `${call} of ${CALLS.length}`;
    const c = CALLS[call - 1];
    const p = probOf(c, w);

    const mark = (one) => {
      const [x, y] = [px(one.length), py(one.attached)];
      return one.y ? s('path', { class: 'yn-rejected', d: `M${x} ${y - 5} L${x + 5} ${y + 4} L${x - 5} ${y + 4} Z` })
        : s('circle', { class: 'yn-fine', cx: x, cy: y, r: 4 });
    };
    const line = (cut, cls) => {
      const e = ends(w, cut);
      return e ? [s('line', { class: cls, x1: px(e[0][0]), y1: py(e[0][1]), x2: px(e[1][0]), y2: py(e[1][1]) })] : [];
    };
    const mine = line(Math.log(threshold / (1 - threshold)), 'yn-line');
    this.plot.replaceChildren(
      s('line', { class: 'yn-axis', x1: 34, y1: py(0), x2: W - 10, y2: py(0) }),
      s('line', { class: 'yn-axis', x1: 34, y1: py(0), x2: 34, y2: 10 }),
      ...[0, 2, 4, 6].map((x) => s('text', { x: px(x), y: H - 20, 'text-anchor': 'middle' }, String(x))),
      ...[2, 4, 6, 8].map((y) => s('text', { x: 28, y: py(y) + 4, 'text-anchor': 'end' }, String(y))),
      s('text', { x: W - 12, y: H - 4, 'text-anchor': 'end' }, 'question, hundreds of words'),
      s('text', { x: 40, y: 12 }, 'attached, thousands of tokens'),
      ...(threshold === 0.5 ? [] : line(0, 'yn-half')),
      ...mine,
      ...CALLS.map(mark),
      s('circle', { class: 'yn-ring', cx: px(c.length), cy: py(c.attached), r: 9 }),
    );
    const o = outcomes(w, threshold);
    this.plot.setAttribute('aria-label', `120 calls by question length and attached text. ${mine.length ? 'A line separates yes from no.' : 'No line is inside the picture yet.'} At a threshold of ${num(threshold)}, ${o.missed} rejected calls are missed and ${o.needless} fine calls are flagged.`);
    this.read.replaceChildren(...[
      `after ${steps.toLocaleString('en')} steps`,
      `score = ${num(w[0])} + ${num(w[1])} × length + ${num(w[2])} × attached`,
      `loss = ${num(lossOf(w), 3)}`,
      ...(mine.length ? [] : [steps ? 'no line inside the picture' : 'all weights are 0: every call gets 0.5']),
    ].map((t) => h('div', {}, t)));
    for (const [k, cell] of Object.entries(this.cells)) cell.textContent = String(o[k]);
    const yes = p >= threshold;
    this.picked.replaceChildren(...[
      `${num(c.length * 100, 0)} words, ${num(c.attached * 1000, 0)} tokens attached`,
      `probability of a rejection: ${num(p)}`,
      `says ${yes ? 'yes' : 'no'}. It was ${c.y ? 'rejected' : 'fine'}: ${yes === Boolean(c.y) ? 'right' : 'wrong'}`,
    ].map((t) => h('div', {}, t)));
  }
}

/* ---------- flow: call-to-decision ---------- */

function callToDecision(input) {
  const st = input ? JSON.parse(input) : fresh();
  if (!st.steps) throw Object.assign(new Error('Press Train 100 steps above first. Before that, every weight is 0.'), { notReady: true });
  const { w, threshold } = st;
  const c = CALLS[st.call - 1];
  const parts = [w[1] * c.length, w[2] * c.attached];
  const total = scoreOf(c, w);
  const p = sigmoid(total);
  const yes = p >= threshold;
  const right = yes === Boolean(c.y);
  const miss = p - c.y;

  const draw = (show) => (layer, api) => {
    const at = api.narrow
      ? { a: [12, 14], b: [186, 14], k: [12, 104], t: [186, 104], p: [12, 194], d: [186, 194], y: [12, 284] }
      : { a: [14, 16], b: [14, 96], k: [14, 176], t: [220, 96], p: [390, 96], d: [560, 96], y: [560, 196] };
    const [bw, bh] = api.narrow ? [162, 62] : [146, 58];
    api.box('a', ...at.a, bw, bh, show.votes ? `${num(w[1])} × ${num(c.length)} = ${num(parts[0])}` : num(c.length), { sub: 'length', on: show.at === 'votes', size: 14 });
    api.box('b', ...at.b, bw, bh, show.votes ? `${num(w[2])} × ${num(c.attached)} = ${num(parts[1])}` : num(c.attached), { sub: 'attached', on: show.at === 'votes', size: 14 });
    if (show.votes) api.box('k', ...at.k, bw, bh, num(w[0]), { sub: 'constant', on: show.at === 'votes', size: 14 });
    if (show.total) api.box('t', ...at.t, bw, bh, num(total), { sub: 'score', on: show.at === 'total' });
    if (show.p) api.box('p', ...at.p, bw, bh, num(p), { sub: 'probability', on: show.at === 'p' });
    if (show.d) api.box('d', ...at.d, bw, bh, yes ? 'yes, escalate' : 'no', { sub: `threshold ${num(threshold)}`, on: show.at === 'd', size: 14 });
    if (show.y) api.box('y', ...at.y, bw, bh, c.y ? 'rejected' : 'fine', { sub: right ? 'the call was right' : 'the call was wrong', on: show.at === 'y', size: 14 });
    if (!api.narrow) {
      if (show.total) [[at.a, 40], [at.b, 0], [at.k, -40]].forEach(([from], i) => api.arrow(`v${i}`, from[0] + bw + 3, from[1] + bh / 2, at.t[0] - 4, at.t[1] + bh / 2, {}));
      if (show.p) api.arrow('tp', at.t[0] + bw + 3, at.t[1] + bh / 2, at.p[0] - 4, at.p[1] + bh / 2, {});
      if (show.d) api.arrow('pd', at.p[0] + bw + 3, at.p[1] + bh / 2, at.d[0] - 4, at.d[1] + bh / 2, {});
    } else {
      if (show.total) api.arrow('kt', at.k[0] + bw, at.k[1] + bh / 2, at.t[0] - 2, at.t[1] + bh / 2, {});
      if (show.p) api.arrow('tp', at.t[0] + 20, at.t[1] + bh + 2, at.p[0] + bw - 20, at.p[1] - 3, {});
      if (show.d) api.arrow('pd', at.p[0] + bw, at.p[1] + bh / 2, at.d[0] - 2, at.d[1] + bh / 2, {});
    }
  };
  const seen = { a: `length ${num(c.length)} hundred words`, b: `attached ${num(c.attached)} thousand tokens` };
  const voted = { ...seen, k: `constant ${num(w[0])}` };
  const all = { ...voted, t: `score ${num(total)}`, p: `probability ${num(p)}` };
  return {
    height: 290,
    steps: [
      { caption: `Call ${st.call}: ${num(c.length)} hundred words, ${num(c.attached)} thousand tokens attached.`, render: draw({}), data: seen },
      { caption: 'Each number times its weight is a vote. The constant votes too.', render: draw({ votes: true, at: 'votes' }), data: voted },
      { caption: `Add the votes: the score is ${num(total)}.`, why: total >= 0 ? 'Above zero: it leans to yes.' : 'Below zero: it leans to no.', render: draw({ votes: true, total: true, at: 'total' }), data: { ...voted, t: `score ${num(total)}` } },
      {
        caption: `The sigmoid turns it into ${num(p)}.`, why: '1 ÷ (1 + exp(−score)).', render: draw({ votes: true, total: true, p: true, at: 'p' }), data: all,
        ask: { q: `The score is ${num(total)}. Is the probability above or below 0.5?`, choices: ['above', 'below'], accept: p >= 0.5 ? 'above' : 'below', reveal: 'A score of 0 is exactly 0.5. The sign of the score tells you the side.' },
      },
      {
        caption: `${num(p)} against the threshold ${num(threshold)}: ${yes ? 'yes, send it to the strong model' : 'no, the cheap model answers'}.`, render: draw({ votes: true, total: true, p: true, d: true, at: 'd' }), data: { ...all, d: `threshold ${num(threshold)}` },
        ask: { q: `Your threshold is ${num(threshold)}. What does your code do with a probability of ${num(p)}?`, choices: ['escalate', 'keep the cheap model'], accept: yes ? 'escalate' : 'keep the cheap model', reveal: 'No weight is involved in this step. It is one comparison in your code.' },
      },
      {
        caption: `It was ${c.y ? 'rejected' : 'fine'}, so the ${yes ? 'yes' : 'no'} was ${right ? 'right' : 'wrong'}.`,
        why: `In training this call pulls with ${num(p)} − ${c.y} = ${num(miss)}.${Math.abs(miss) < 0.1 ? ' That is hardly a pull.' : ''}`,
        render: draw({ votes: true, total: true, p: true, d: true, y: true, at: 'y' }), data: { ...all, d: `threshold ${num(threshold)}`, y: `miss ${num(miss)}` },
      },
    ],
  };
}

if (!customElements.get('yesno-bench')) customElements.define('yesno-bench', YesnoBench);
window.LA.flows.register('call-to-decision', callToDecision);
