// "Clustering" lesson: <cluster-bench> and the flow "rounds-of-k-means".
// The data and k-means are a copy of code/_lib/four_kinds.py. If that file changes, change this copy too.
// Everything drawn here is a real run on the reader's settings.

/* ---------- the port (copied from four_kinds.py) ---------- */

const PLANTED = [[210, 0.16, 60], [260, 0.72, 30], [690, 0.24, 45], [760, 0.82, 25]];

function dice(seed) {
  let state = seed * 7919 + 1;
  return () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
}
const ACCOUNTS = (() => {
  const roll = dice(5);
  const rows = [];
  for (const [calls, night, count] of PLANTED) {
    for (let i = 0; i < count; i += 1) {
      const a = calls + (roll() + roll() + roll() - 1.5) * 190;
      const b = night + (roll() + roll() + roll() - 1.5) * 0.2;
      rows.push([Math.floor(a), Math.floor(100 * Math.min(1, Math.max(0, b))) / 100]);
    }
  }
  return rows;
})();
const EVEN = (() => { const roll = dice(1); return Array.from({ length: 160 }, () => { const a = roll(); return [a, roll()]; }); })();

function standardise(rows) {
  const spec = [0, 1].map((j) => {
    const average = rows.reduce((s, r) => s + r[j], 0) / rows.length;
    return [average, Math.sqrt(rows.reduce((s, r) => s + (r[j] - average) ** 2, 0) / rows.length)];
  });
  return rows.map((r) => r.map((v, j) => (v - spec[j][0]) / spec[j][1]));
}
const distance2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
const assign = (rows, centres) => rows.map((row) => {
  let [best, near] = [0, Infinity];
  centres.forEach((c, i) => { const d = distance2(row, c); if (d < near) [best, near] = [i, d]; });
  return best;
});
const inertia = (rows, centres, labels) => rows.reduce((sum, row, i) => sum + distance2(row, centres[labels[i]]), 0);

function pickRows(rows, k, seed) {
  const roll = dice(seed);
  const left = [...rows];
  return Array.from({ length: k }, () => left.splice(Math.floor(roll() * left.length), 1)[0]);
}

/** The run with every round kept: rounds[0] holds the starting centres, then one entry per round. */
export function kmeans(rows, k, seed) {
  let centres = pickRows(rows, k, seed);
  let labels = null;
  const rounds = [{ centres, labels: assign(rows, centres), moved: 0 }];
  rounds[0].cost = inertia(rows, centres, rounds[0].labels);
  for (;;) {
    const next = assign(rows, centres);
    if (labels && next.every((l, i) => l === labels[i])) return { centres, labels, cost: inertia(rows, centres, labels), rounds };
    const moved = labels ? next.filter((l, i) => l !== labels[i]).length : rows.length;
    labels = next;
    centres = centres.map((old, c) => {
      const mine = rows.filter((_, i) => labels[i] === c);
      return mine.length ? [0, 1].map((j) => mine.reduce((s, r) => s + r[j], 0) / mine.length) : old;
    });
    rounds.push({ centres, labels, moved, cost: inertia(rows, centres, labels) });
  }
}

export function silhouette(rows, labels) {
  const sizes = {};
  for (const l of labels) sizes[l] = (sizes[l] ?? 0) + 1;
  const names = Object.keys(sizes).map(Number);
  if (names.length < 2) return null;
  let total = 0;
  rows.forEach((row, i) => {
    const label = labels[i];
    if (sizes[label] === 1) return;
    const far = {};
    rows.forEach((other, j) => { far[labels[j]] = (far[labels[j]] ?? 0) + Math.sqrt(distance2(row, other)); });
    const own = far[label] / (sizes[label] - 1);
    const next = Math.min(...names.filter((c) => c !== label).map((c) => far[c] / sizes[c]));
    total += (next - own) / Math.max(own, next);
  });
  return total / rows.length;
}

const FIRST = { data: 'accounts', units: 'standardised', k: 4, seed: 1 };
/** shown: the rows as drawn (always the original numbers). rows: what k-means sees. */
const rowsFor = ({ data, units }) => {
  const shown = data === 'accounts' ? ACCOUNTS : EVEN;
  return { shown, rows: units === 'raw' ? shown : standardise(shown) };
};
const kept = new Map();
export function solve(setting) {
  const key = JSON.stringify(setting);
  if (!kept.has(key)) {
    const { shown, rows } = rowsFor(setting);
    const out = kmeans(rows, setting.k, setting.seed);
    // The centres in the original units: the drawing must not depend on the scaling.
    const back = standardiseBack(shown, rows);
    kept.set(key, { ...out, shown, score: silhouette(rows, out.labels), rounds: out.rounds.map((r) => ({ ...r, places: r.centres.map(back) })) });
  }
  return kept.get(key);
}
function standardiseBack(shown, rows) {
  if (shown === rows) return (c) => c;
  const spec = [0, 1].map((j) => {
    const average = shown.reduce((s, r) => s + r[j], 0) / shown.length;
    return [average, Math.sqrt(shown.reduce((s, r) => s + (r[j] - average) ** 2, 0) / shown.length)];
  });
  return (c) => c.map((v, j) => v * spec[j][1] + spec[j][0]);
}

/* ---------- small helpers ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null) n.setAttribute(k, v);
  }
  n.append(...kids);
  return n;
};
const svg = (tag, attrs = {}, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};
const amount = (v) => (v >= 1000 ? Math.round(v).toLocaleString('en') : v.toFixed(1));
const top = (data) => (data === 'accounts' ? 1000 : 1);

const CSS = `
.part > cluster-bench { max-width: var(--wide); clear: right; }
cluster-bench { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: var(--box); }
cluster-bench p { margin: 0; }
cluster-bench .cb-set { display: flex; flex-wrap: wrap; gap: .75rem 1.25rem; margin-bottom: 1rem; }
cluster-bench label { display: block; color: var(--muted); font-size: .875rem; line-height: 1.5; }
cluster-bench select { display: block; margin-top: .2rem; min-width: 7rem; }
cluster-bench svg { display: block; width: 100%; height: auto; }
cluster-bench svg text { fill: var(--muted); font: 13px var(--sans); }
cluster-bench .cb-read { margin-top: .75rem; line-height: 1.65; }
.cb-dot { fill: var(--text); }
.cb-tie { stroke: var(--muted); stroke-width: 1; stroke-opacity: .45; fill: none; }
.cb-axis { stroke: var(--line); fill: none; }
.cb-centre { fill: var(--accent); stroke: var(--surface); stroke-width: 2; }
svg text.cb-name { fill: var(--bg); font: 600 12px var(--sans); }`;

/* ---------- <cluster-bench> ---------- */

const Base = globalThis.HTMLElement ?? class {};
class ClusterBench extends Base {
  connectedCallback() {
    if (this.setting) return;
    this.setting = { ...FIRST };
    // The flow listens to this element's own events, not to those of the fields inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const pick = (field, label, options) => {
      const box = el('select', { onchange: () => { this.setting[field] = typeof FIRST[field] === 'number' ? Number(box.value) : box.value; this.changed(); } },
        ...options.map(([v, text]) => el('option', { value: v }, text)));
      box.value = String(this.setting[field]);
      return el('label', {}, label, box);
    };
    this.chart = el('div');
    this.read = el('p', { class: 'cb-read', role: 'status' });
    this.append(el('div', { class: 'cb-set' },
      pick('data', 'Data', [['accounts', 'accounts'], ['even', 'no groups']]),
      pick('units', 'Units', [['standardised', 'standardised'], ['raw', 'raw']]),
      pick('k', 'Clusters (k)', [1, 2, 3, 4, 5, 6, 7, 8].map((v) => [v, String(v)])),
      pick('seed', 'Random start', Array.from({ length: 12 }, (_, i) => [i + 1, String(i + 1)]))), this.chart, this.read);
    this.wide = this.clientWidth >= 560;
    new ResizeObserver(() => {
      const wide = this.clientWidth >= 560;
      if (wide !== this.wide) { this.wide = wide; this.draw(); }
    }).observe(this);
    this.draw();
  }

  get value() { return this.setting ? JSON.stringify(this.setting) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { setting } = this;
    const run = solve(setting);
    const [W, H] = this.wide ? [680, 380] : [350, 320];
    const [left, right, up, low] = [40, W - 12, 24, H - 28];
    const most = top(setting.data);
    const X = (v) => left + (v / most) * (right - left);
    const Y = (v) => low - v * (low - up);
    const places = run.rounds.at(-1).places;
    const sizes = places.map((_, c) => run.labels.filter((l) => l === c).length);
    const words = `Inertia ${amount(run.cost)} after ${run.rounds.length - 1} rounds. ${run.score === null ? 'With one cluster there is no silhouette.' : `Silhouette ${run.score.toFixed(3)}.`} Sizes: ${sizes.map((n, c) => `cluster ${c + 1} has ${n}`).join(', ')}.`;
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `160 dots, each tied to one of ${setting.k} centres. ${words}` });
    s.append(svg('path', { class: 'cb-axis', d: `M${left} ${up}V${low}H${right}` }),
      svg('text', { x: 4, y: 14 }, setting.data === 'accounts' ? 'share of calls at night' : 'second number'),
      svg('text', { x: right, y: H - 8, 'text-anchor': 'end' }, setting.data === 'accounts' ? `calls per day, up to ${most.toLocaleString('en')}` : 'first number, 0 to 1'),
      svg('text', { x: 34, y: up + 5, 'text-anchor': 'end' }, '1'), svg('text', { x: 34, y: low + 4, 'text-anchor': 'end' }, '0'));
    s.append(svg('path', { class: 'cb-tie', d: run.shown.map((r, i) => { const p = places[run.labels[i]]; return `M${X(r[0]).toFixed(1)} ${Y(r[1]).toFixed(1)}L${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`; }).join('') }));
    for (const r of run.shown) s.append(svg('circle', { class: 'cb-dot', cx: X(r[0]).toFixed(1), cy: Y(r[1]).toFixed(1), r: 2.6 }));
    places.forEach((p, c) => s.append(svg('circle', { class: 'cb-centre', cx: X(p[0]), cy: Y(p[1]), r: 10 }),
      svg('text', { class: 'cb-name', x: X(p[0]), y: Y(p[1]) + 4, 'text-anchor': 'middle' }, String(c + 1))));
    this.chart.replaceChildren(s);
    this.read.textContent = words;
  }
}

/* ---------- flow: rounds-of-k-means ---------- */

export function roundsFlow(input) {
  const setting = input ? JSON.parse(input) : FIRST;
  const run = solve(setting);
  const last = run.rounds.length - 1;
  // At most five pictures: the start, the first rounds, and the end.
  const shown = [...new Set([0, 1, 2, 3, last])].filter((r) => r <= last).sort((a, b) => a - b);
  const most = top(setting.data);
  const picture = (round) => (layer, api) => {
    const { places, labels } = run.rounds[round];
    const [left, right, up, low] = [20, api.W - 20, 20, api.narrow ? 270 : 300];
    const X = (v) => left + (v / most) * (right - left);
    const Y = (v) => low - v * (low - up);
    api.h('path', { class: 'cb-axis', d: `M${left} ${up}V${low}H${right}` });
    api.h('path', { class: 'cb-tie', d: run.shown.map((r, i) => { const p = places[labels[i]]; return `M${X(r[0]).toFixed(1)} ${Y(r[1]).toFixed(1)}L${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`; }).join('') });
    for (const r of run.shown) api.h('circle', { class: 'cb-dot', cx: X(r[0]).toFixed(1), cy: Y(r[1]).toFixed(1), r: 2.4 });
    places.forEach((p, c) => {
      api.h('circle', { 'data-id': `centre${c}`, 'data-k': 'centres', class: 'cb-centre', cx: X(p[0]), cy: Y(p[1]), r: 11 });
      api.h('text', { 'data-id': `name${c}`, class: 'cb-name', x: X(p[0]), y: Y(p[1]) + 4, 'text-anchor': 'middle' }, String(c + 1));
    });
  };
  const steps = shown.map((round) => {
    const { cost, moved, places } = run.rounds[round];
    const before = round ? run.rounds[round - 1].cost : null;
    const data = { inertia: Number(cost.toPrecision(5)), centres: places.map((p) => p.map((v) => Number(v.toPrecision(3)))) };
    if (round === 0) return { caption: `Start ${setting.seed}: ${setting.k === 1 ? 'one random row is the centre' : `${setting.k} random rows are the centres`}. Inertia ${amount(cost)}.`, why: 'Every dot is tied to its nearest centre, measured in the units you chose.', render: picture(0), data };
    const out = {
      caption: `After round ${round}: inertia ${amount(cost)}.`,
      why: round === 1 ? 'Each centre moved to the average of its dots. Then the dots choose again.' : `${moved} ${moved === 1 ? 'dot' : 'dots'} changed sides in this round. ${round === last ? 'Now nobody wants to change: finished.' : `It was ${amount(before)}.`}`,
      render: picture(round), data,
    };
    if (round === 1) {
      out.ask = { q: 'Now every centre moves to the average of its dots. What can happen to the inertia?', kind: 'text', choices: ['It falls or stays the same', 'It can go up or down', 'It always becomes 0'], accept: 'It falls or stays the same',
        reveal: `From ${amount(before)} to ${amount(cost)}. The average is the place with the smallest sum of squared distances, so this step can never raise the cost.` };
    }
    return out;
  });
  steps.push({
    caption: run.score === null ? `Finished with one cluster: inertia ${amount(run.cost)}.` : `Finished: inertia ${amount(run.cost)}, silhouette ${run.score.toFixed(3)}.`,
    why: 'K-means always finishes with an answer. Try another start with the same k: is there a cheaper one?',
    render: picture(last), data: { inertia: Number(run.cost.toPrecision(5)), silhouette: run.score === null ? 'not defined for k = 1' : Number(run.score.toFixed(3)) },
  });
  return { height: 310, steps };
}

if (globalThis.document) {
  if (!document.getElementById('cluster-bench-css')) document.head.append(el('style', { id: 'cluster-bench-css' }, CSS));
  if (!customElements.get('cluster-bench')) customElements.define('cluster-bench', ClusterBench);
  window.LA.flows.register('rounds-of-k-means', roundsFlow);
}
