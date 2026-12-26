// "Classical ML 10: anomaly detection" lesson: the <odd-hours> box and the flow "cut-until-alone".
// The two metrics, the faults, the z-scores and the forest are copied from code/_lib/metric_stream.py. If that file
// changes, change this copy too. Every score is computed here.

/* ---------- logic: start ---------- */

const CLEAN_TRAFFIC = [174,128,94,88,109,133,159,182,252,302,367,411,444,482,480,501,496,473,449,395,376,308,245,212,167,122,124,84,116,130,166,195,239,279,340,397,459,489,487,466,495,479,412,388,350,301,253,215,164,115,130,93,93,120,142,190,257,307,366,406,441,471,495,500,506,471,449,405,349,294,260,193,179,119,89,102,118,137,152,206,253,303,339,393,451,497,485,489,493,473,444,413,345,322,244,192,164,120,121,96,96,129,162,221,244,290,362,414,407,475,499,507,494,479,436,411,376,310,251,222,164,118,109,92,115,139,170,196,249,297,370,409,454,479,494,521,470,482,441,414,353,310,237,198,186,133,110,115,100,126,155,208,261,290,363,396,432,481,486,486,493,473,437,415,346,276,256,201,166,132,111,111,116,132,161,190,257,311,349,394,438,473,514,486,501,465,441,392,348,296,255,206,145,127,93,92,99,128,150,187,271,297,356,375,452,481,485,487,492,489,457,404,355,300,240,192,168,160,113,97,113,131,149,174,260,304,357,418,447,463,501,500,501,471,430,404,349,298,248,206,173,103,109,93,124,141,129,202,257,291,340,400,429,469,497,483,487,483,421,407,365,306,247,198,148,126,97,80,90,143,139,189,240,288,371,412,448,468,487,493,500,470,422,390,350,271,244,194,161,134,127,89,87,135,154,198,250,310,359,405,435,498,486,482,495,468,454,417,344,294,261,187,160,125,116,94,108,106,159,194,264,287,365,410,430,477,499,493,491,451,445,407,347,276,228,200];
const CLEAN_LATENCY = [155,126,124,110,128,126,139,150,182,174,193,200,219,221,224,231,233,220,204,195,193,182,149,150,131,140,121,121,130,125,150,137,166,169,184,199,218,221,225,216,214,215,201,193,197,175,149,145,132,126,138,121,123,136,133,142,165,186,180,188,226,215,224,219,234,220,221,207,179,182,166,151,155,129,113,126,140,145,129,173,154,187,191,208,215,221,236,240,215,219,209,185,184,165,152,153,152,132,137,133,138,131,147,154,166,159,187,195,204,232,227,224,213,213,215,195,189,185,164,163,126,139,120,121,132,128,139,163,161,171,204,204,213,223,237,241,232,217,219,210,189,177,154,152,135,132,138,127,114,141,144,155,164,163,188,206,222,216,230,216,225,221,208,209,200,170,172,147,140,110,122,134,126,130,139,163,148,167,183,200,198,221,225,218,218,221,212,192,186,177,168,144,143,133,122,116,113,141,138,152,158,186,190,193,225,216,207,231,212,209,212,206,199,172,149,156,153,146,118,142,127,117,127,150,164,168,195,217,211,211,230,238,225,218,200,196,197,185,174,137,142,127,117,128,140,144,126,129,172,170,185,200,210,225,212,221,226,221,196,193,191,169,138,154,130,132,130,129,116,128,135,138,154,164,187,192,202,222,206,222,217,218,205,201,186,167,153,138,145,129,139,121,121,144,124,160,173,190,184,222,194,228,217,226,219,214,212,197,182,173,175,157,153,124,134,124,130,117,142,134,164,185,200,207,208,224,217,221,216,203,211,187,194,160,167,146];
const [SPIKE, SLOW_NIGHT, QUIET_DAY, ORDINARY] = [190, 219, 278, 255];
const FAULTS = [[SPIKE, 'A', 'the spike'], [SLOW_NIGHT, 'B', 'the slow night'], [QUIET_DAY, 'C', 'the quiet afternoon']];

function stream(clean) {
  const [traffic, latency] = [[...CLEAN_TRAFFIC], [...CLEAN_LATENCY]];
  if (!clean) {
    latency[SPIKE] = 420;
    latency[SLOW_NIGHT] = 215;
    [traffic[QUIET_DAY], latency[QUIET_DAY]] = [120, 130];
  }
  return { traffic, latency };
}
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const median = (v) => {
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
function zScores(v) {
  const m = mean(v);
  const sd = Math.sqrt(v.reduce((a, x) => a + (x - m) ** 2, 0) / (v.length - 1));
  return v.map((x) => (x - m) / sd);
}
function robustZ(v) {
  const m = median(v);
  const spread = median(v.map((x) => Math.abs(x - m)));
  return v.map((x) => (0.6745 * (x - m)) / spread);
}
function againstSameHour(v) {
  const usual = Array.from({ length: 24 }, (_, h) => median(v.filter((_x, i) => i % 24 === h)));
  return v.map((x, i) => x - usual[i % 24]);
}
function dice(seed) {
  let state = seed;
  return () => { state = (state * 1664525 + 1013904223) % 2 ** 32; return state / 2 ** 32; };
}
function averagePath(n) {
  if (n < 2) return 0;
  return n === 2 ? 1 : 2 * (Math.log(n - 1) + 0.5772156649) - (2 * (n - 1)) / n;
}
function grow(rows, limit, roll, depth = 0) {
  if (depth >= limit || rows.length <= 1) return rows.length;
  const column = Math.floor(roll() * rows[0].length);
  const values = rows.map((r) => r[column]);
  const [low, high] = [Math.min(...values), Math.max(...values)];
  if (low === high) return rows.length;
  const cut = low + roll() * (high - low);
  const left = grow(rows.filter((r) => r[column] < cut), limit, roll, depth + 1);
  return { column, cut, left, right: grow(rows.filter((r) => r[column] >= cut), limit, roll, depth + 1) };
}
function pathLength(row, tree) {
  let cuts = 0;
  while (typeof tree === 'object') { tree = row[tree.column] < tree.cut ? tree.left : tree.right; cuts += 1; }
  return cuts + averagePath(tree);
}
function sample(rows, size, roll) {
  const out = [...rows];
  for (let i = 0; i < size; i += 1) {
    const j = i + Math.floor(roll() * (out.length - i));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out.slice(0, size);
}
/** Average path and score of every row. */
function forest(rows, trees = 100, size = 256, seed = 1) {
  const roll = dice(seed);
  const n = Math.min(size, rows.length);
  const limit = Math.ceil(Math.log2(n));
  const grown = Array.from({ length: trees }, () => grow(sample(rows, n, roll), limit, roll));
  const paths = rows.map((r) => mean(grown.map((t) => pathLength(r, t))));
  return { paths, scores: paths.map((p) => 2 ** (-p / averagePath(n))) };
}
const zip = (a, b) => a.map((x, i) => [x, b[i]]);
const DETECTORS = {
  z: { name: 'z-score of latency', run: ({ latency }) => zScores(latency).map(Math.abs) },
  hour: { name: 'latency against the same hour', run: ({ latency }) => robustZ(againstSameHour(latency)).map(Math.abs) },
  forest: { name: 'forest on traffic and latency', run: ({ traffic, latency }) => forest(zip(traffic, latency)).scores },
  forestHour: { name: 'forest against the same hour', run: ({ traffic, latency }) => forest(zip(againstSameHour(traffic), againstSameHour(latency))).scores },
};
const topOf = (scores, k) => scores.map((_, i) => i).sort((a, b) => scores[b] - scores[a] || a - b).slice(0, k);

/* ---------- logic: end ---------- */

const cache = new Map();
/** Scores depend only on the detector and on which stream is shown, so each is computed once. */
function scoresOf(detector, clean) {
  const key = `${detector}-${clean}`;
  if (!cache.has(key)) cache.set(key, DETECTORS[detector].run(stream(clean)));
  return cache.get(key);
}
const clock = (hour) => `day ${Math.floor(hour / 24)}, ${String(hour % 24).padStart(2, '0')}:00`;
const num = (x, d = 1) => x.toFixed(d).replace('-', '−');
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
.part > odd-hours { max-width: var(--wide); clear: right; }
odd-hours { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
odd-hours p { margin: 0; }
odd-hours .an-body { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 1.5rem; padding: var(--box); }
odd-hours .an-side { display: grid; gap: 1.1rem; align-content: start; min-width: 0; }
odd-hours .an-label { display: block; margin-bottom: .3rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
odd-hours .an-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
odd-hours .btn[aria-pressed=true] { border-color: var(--text); background: var(--line); }
odd-hours input[type=range] { width: 100%; }
odd-hours svg { display: block; width: 100%; height: auto; }
odd-hours svg text { fill: var(--muted); font: 400 12px var(--sans); }
odd-hours svg text.an-fault { fill: var(--text); font-weight: 600; }
odd-hours .an-axis { stroke: var(--line); }
odd-hours .an-line { fill: none; stroke: var(--muted); stroke-width: 1.2; }
odd-hours .an-flag { fill: none; stroke: var(--accent); stroke-width: 2; }
odd-hours .an-say { font-weight: 600; }
odd-hours .an-list { color: var(--muted); font-size: .875rem; line-height: 1.6; }
@container (max-width: 640px) { odd-hours .an-body { grid-template-columns: minmax(0, 1fr); } }
.an-point { fill: var(--muted); } .an-point.out { opacity: .22; } .an-point.me { fill: var(--accent); }
.an-box { fill: none; stroke: var(--text); stroke-width: 1.5; } .an-cut { stroke: var(--accent); stroke-width: 2; stroke-dasharray: 5 4; }
.an-frame { fill: none; stroke: var(--line); }`;
if (!document.getElementById('odd-hours-css')) document.head.append(h('style', { id: 'odd-hours-css' }, CSS));

const W = 360;
const H = 262;
const px = (i) => 30 + (i / 335) * (W - 40);
const pTraffic = (v) => 108 - ((v - 60) / 480) * 76;
const pLatency = (v) => 234 - ((v - 90) / 350) * 100;
const fresh = () => ({ detector: 'z', k: 3, clean: false, hour: SPIKE });

class OddHours extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    const uid = `an-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = fresh();
    const picks = (field, options) => options.map(([value, label]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, label);
      b.sync = () => b.setAttribute('aria-pressed', String(this.state[field] === value));
      return b;
    });
    this.detectors = picks('detector', Object.entries(DETECTORS).map(([key, d]) => [key, d.name]));
    this.hours = picks('hour', [[SPIKE, 'A'], [SLOW_NIGHT, 'B'], [QUIET_DAY, 'C'], [ORDINARY, 'an ordinary hour']]);
    this.budget = h('input', { id: `${uid}-k`, type: 'range', min: 1, max: 20, step: 1, oninput: () => { this.state.k = Number(this.budget.value); this.changed(); } });
    this.shown = h('output', { for: this.budget.id });
    this.cleanBox = h('input', { id: `${uid}-c`, type: 'checkbox', onchange: () => { this.state.clean = this.cleanBox.checked; this.changed(); } });
    this.plot = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img' });
    this.say = h('p', { class: 'an-say', role: 'status' });
    this.list = h('p', { class: 'an-list' });
    const group = (label, buttons) => h('div', {}, h('span', { class: 'an-label' }, label), h('div', { class: 'an-buttons', role: 'group', 'aria-label': label }, ...buttons));
    this.append(h('div', { class: 'an-body' },
      h('div', { class: 'an-side' }, this.plot, this.say, this.list),
      h('div', { class: 'an-side' },
        group('Detector', this.detectors),
        h('div', {}, h('label', { class: 'an-label', for: this.budget.id }, 'Hours to flag, the oddest first: ', this.shown), this.budget),
        h('label', { for: this.cleanBox.id }, this.cleanBox, ' Remove the three faults'),
        group('Hour for the player below', this.hours),
        h('div', { class: 'an-buttons' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = fresh(); this.changed(); } }, 'Reset')))));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { detector, k, clean } = this.state;
    [...this.detectors, ...this.hours].forEach((b) => b.sync());
    this.budget.value = k;
    this.shown.textContent = String(k);
    this.cleanBox.checked = clean;
    const { traffic, latency } = stream(clean);
    const flagged = topOf(scoresOf(detector, clean), k);
    const line = (values, y) => values.map((v, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
    const faults = clean ? [] : FAULTS;
    const found = faults.filter(([hour]) => flagged.includes(hour));
    this.plot.replaceChildren(
      s('text', { x: 30, y: 14 }, 'traffic, requests a second'),
      s('text', { x: 30, y: 128 }, 'latency, ms'),
      ...[100, 500].map((v) => s('text', { x: 26, y: pTraffic(v) + 4, 'text-anchor': 'end' }, String(v))),
      ...[100, 400].map((v) => s('text', { x: 26, y: pLatency(v) + 4, 'text-anchor': 'end' }, String(v))),
      s('line', { class: 'an-axis', x1: 30, x2: W - 10, y1: 238, y2: 238 }),
      ...[0, 7].map((d) => s('text', { x: px(d * 24), y: 256, 'text-anchor': d ? 'end' : 'start' }, `day ${d}`)), // "end" keeps it clear of the letter A
      s('path', { class: 'an-line', d: line(traffic, pTraffic) }),
      s('path', { class: 'an-line', d: line(latency, pLatency) }),
      ...flagged.flatMap((i) => [s('circle', { class: 'an-flag', cx: px(i), cy: pTraffic(traffic[i]), r: 4.5 }), s('circle', { class: 'an-flag', cx: px(i), cy: pLatency(latency[i]), r: 4.5 })]),
      ...faults.map(([hour, letter]) => s('text', { class: 'an-fault', x: px(hour), y: 256, 'text-anchor': 'middle' }, letter)),
    );
    this.plot.setAttribute('aria-label', `Two weeks of hourly traffic and latency. ${flagged.length} hours are flagged: ${flagged.map(clock).join('; ')}.`);
    const others = flagged.length - found.length;
    const rest = `${others} normal ${others === 1 ? 'hour' : 'hours'} flagged.`;
    this.say.textContent = clean ? `Nothing is wrong in this stream. ${rest}` : `Faults found: ${found.length} of 3${found.length ? ` (${found.map((f) => f[1]).join(', ')})` : ''}. ${rest}`;
    this.list.textContent = `Oddest first: ${flagged.slice(0, 6).map((i) => `${clock(i)}${faults.filter((f) => f[0] === i).map((f) => ` (${f[1]})`).join('')}`).join(' · ')}${k > 6 ? ' …' : ''}`;
  }
}

/* ---------- flow: cut-until-alone ---------- */

function cutUntilAlone(input) {
  const state = input ? JSON.parse(input) : fresh();
  const { hour, clean } = state;
  const { traffic, latency } = stream(clean);
  const all = zip(traffic, latency);
  const me = all[hour];
  const roll = dice(7);
  const rows = [me, ...sample(all.filter((_, i) => i !== hour), 63, roll)];
  const limit = 6;
  // One random tree, but only the side that holds the chosen hour.
  const stages = [{ inside: rows.map(() => true), box: [[60, 540], [90, 440]], left: rows.length }];
  while (stages.length <= limit && stages.at(-1).left > 1) {
    const now = stages.at(-1);
    const held = rows.filter((_, i) => now.inside[i]);
    const column = Math.floor(roll() * 2);
    const values = held.map((r) => r[column]);
    const [low, high] = [Math.min(...values), Math.max(...values)];
    if (low === high) break;
    const cut = low + roll() * (high - low);
    const below = me[column] < cut;
    const inside = rows.map((r, i) => now.inside[i] && (r[column] < cut) === below);
    const box = now.box.map((side, c) => (c === column ? (below ? [side[0], cut] : [cut, side[1]]) : side));
    stages.push({ inside, box, column, cut, before: now.box, below, left: inside.filter(Boolean).length });
  }
  const last = stages.at(-1);
  const alone = last.left === 1;
  const cuts = stages.length - 1;
  const { paths, scores } = forestOf(clean);
  const [path, score, ordinary] = [paths[hour], scores[hour], averagePath(256)];
  const fault = clean ? null : FAULTS.find((f) => f[0] === hour);
  const who = `${clock(hour)}${fault ? `, ${fault[2]}` : ''}`;

  const place = (api) => {
    const [x0, y0, w, height] = api.narrow ? [44, 14, 306, 226] : [60, 14, 640, 250];
    return { x0, y0, w, height, x: (v) => x0 + ((v - 60) / 480) * w, y: (v) => y0 + height - ((v - 90) / 350) * height };
  };
  const draw = (k, lines = []) => (layer, api) => {
    const p = place(api);
    const stage = stages[k];
    api.h('rect', { 'data-id': 'frame', class: 'an-frame', x: p.x0, y: p.y0, width: p.w, height: p.height });
    api.text('x-name', p.x0 + p.w, p.y0 + p.height + 18, 'traffic →', { anchor: 'end', muted: true, size: 13 });
    api.text('y-name', p.x0 + 6, p.y0 + 16, 'latency ↑', { muted: true, size: 13 });
    rows.forEach((r, i) => { if (i) api.h('circle', { 'data-id': `p-${i}`, class: `an-point${stage.inside[i] ? '' : ' out'}`, cx: p.x(r[0]), cy: p.y(r[1]), r: 3 }); });
    if (k) {
      const [[a, b], [c, d]] = stage.box;
      api.h('rect', { 'data-id': 'box', class: 'an-box', x: p.x(a), y: p.y(d), width: p.x(b) - p.x(a), height: p.y(c) - p.y(d) });
      const [[ba, bb], [bc, bd]] = stage.before;
      const ends = stage.column === 0 ? [p.x(stage.cut), p.y(bc), p.x(stage.cut), p.y(bd)] : [p.x(ba), p.y(stage.cut), p.x(bb), p.y(stage.cut)];
      api.h('line', { 'data-id': 'cut', class: 'an-cut', x1: ends[0], y1: ends[1], x2: ends[2], y2: ends[3] });
    }
    api.h('circle', { 'data-id': 'me', class: 'an-point me', cx: p.x(me[0]), cy: p.y(me[1]), r: 5.5 });
    const y = p.y0 + p.height + 42;
    api.text('left', p.x0, y, `hours in the box: ${stage.left}`, { mono: true, size: 14, on: k > 0, k: 'left' });
    lines.forEach((t, i) => api.text(`line-${i}`, p.x0, y + 24 * (i + 1), t, { mono: true, size: 13, on: i === lines.length - 1, k: 'score' }));
  };
  const metric = ['traffic', 'latency'];
  return {
    height: 350,
    steps: [
      { caption: `64 hours: ${who}, and 63 picked at random.`, why: `Yours is the bright one: traffic ${me[0]}, latency ${me[1]}.`, render: draw(0), data: { left: 64 } },
      ...stages.slice(1).map((stage, i) => ({
        caption: `Cut ${i + 1}: ${metric[stage.column]} at ${num(stage.cut, 0)}. Keep the side with your hour.`,
        why: stage.left === 1 ? 'Your hour is alone.' : `${stage.left} hours are left in the box.`,
        render: draw(i + 1), data: { left: stage.left },
        ...(i === 0 ? { ask: { q: 'Each cut picks a metric and a place by chance. Will your hour be alone after at most 6 cuts?', choices: ['yes', 'no'], accept: alone ? 'yes' : 'no', reveal: alone ? `It takes ${cuts}.` : `After ${cuts} cuts ${last.left} hours are still together.` } } : {}),
      })),
      {
        caption: `One tree is luck. 100 trees say ${num(path)} cuts on average.`, why: `An ordinary hour needs about ${num(ordinary)} in trees grown on 256 hours.`,
        render: draw(cuts, [`score = 2^(−${num(path)} ÷ ${num(ordinary)})`, `      = ${num(score, 2)}`]), data: { left: last.left, score: num(score, 2) },
        ask: { q: `100 trees need ${num(path)} cuts for your hour on average. An ordinary hour needs ${num(ordinary)}. Is its score above 0.5?`, choices: ['yes', 'no'], accept: score > 0.5 ? 'yes' : 'no', reveal: 'Fewer cuts than an ordinary hour gives a score above 0.5. More cuts gives a score below it.' },
      },
    ],
  };
}
/** The forest of the last step: trees on 256 hours, traffic and latency as they are. */
function forestOf(clean) {
  const key = `paths-${clean}`;
  if (!cache.has(key)) { const { traffic, latency } = stream(clean); cache.set(key, forest(zip(traffic, latency))); }
  return cache.get(key);
}

if (!customElements.get('odd-hours')) customElements.define('odd-hours', OddHours);
window.LA.flows.register('cut-until-alone', cutUntilAlone);
