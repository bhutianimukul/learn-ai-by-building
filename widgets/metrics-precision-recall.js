// "Classical ML 3: precision, recall and the confusion matrix" lesson: the <count-lab> and the flow "one-threshold".
// fourCounts, measures and curves are ports of code/_lib/four_counts.py, and the scores are read from that file:
// if the functions there change, change this copy too.

/* ---------- the port ---------- */

export function readScores(source) {
  const block = (name) => JSON.parse(source.match(new RegExp(`^${name} = json\\.loads\\(r"""([\\s\\S]*?)"""\\)`, 'm'))[1]);
  const honest = Object.entries(block('HONEST_SCORES')).flatMap(([score, many]) => Array(many).fill(Number(score)));
  return { fraud: block('FRAUD_SCORES'), honest };
}
/** times: every honest payment is counted this often. */
export function fourCounts({ fraud, honest }, threshold, times = 1) {
  const tp = fraud.filter((s) => s >= threshold).length;
  const fp = honest.filter((s) => s >= threshold).length * times;
  return { tp, fp, fn: fraud.length - tp, tn: honest.length * times - fp };
}
const share = (part, whole) => (whole ? part / whole : null);
export const measures = ({ tp, fp, fn, tn }) => ({
  accuracy: share(tp + tn, tp + fp + fn + tn),
  precision: share(tp, tp + fp),
  recall: share(tp, tp + fn),
  fpr: share(fp, fp + tn),
  f1: share(2 * tp, 2 * tp + fp + fn),
});
export function curves(data, times = 1) {
  const roc = [[0, 0]];
  const pr = [];
  for (const t of [...new Set([...data.fraud, ...data.honest])].sort((a, b) => b - a)) {
    const m = measures(fourCounts(data, t, times));
    roc.push([m.fpr, m.recall]);
    pr.push([m.recall, m.precision]);
  }
  return { roc, pr };
}
export const areaUnder = (points) => points.slice(1).reduce((sum, [x, y], i) => sum + ((x - points[i][0]) * (y + points[i][1])) / 2, 0);

/* ---------- <count-lab> ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids.filter((x) => x != null));
  return n;
};
const svg = (tag, attrs = {}, ...kids) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
const START = { threshold: 0.5, times: 1 };
const num = (x) => x.toLocaleString('en-US');
const percent = (x) => (x == null ? 'none' : `${(x * 100).toFixed(1)}%`);

const CSS = `
.part > count-lab { max-width: var(--wide); clear: right; }
count-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
count-lab section { padding: var(--box); }
count-lab section + section { border-top: 1px solid var(--line); }
count-lab .co-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.25rem 2rem; align-items: start; }
count-lab label { display: block; margin: 0 0 .35rem; font-weight: 600; }
count-lab input[type=range] { width: 100%; min-height: 2rem; margin: 0; accent-color: var(--accent); }
count-lab select { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
count-lab svg { display: block; width: 100%; max-width: 27rem; height: auto; }
count-lab svg text { fill: var(--muted); font-size: 13px; }
count-lab .co-fraud { fill: var(--accent); }
count-lab .co-honest { fill: var(--muted); opacity: .55; }
count-lab .co-cut { stroke: var(--text); stroke-width: 1.5; }
count-lab .co-axis { stroke: var(--line); fill: none; }
count-lab .co-curve { stroke: var(--text); stroke-width: 1.75; fill: none; stroke-linejoin: round; }
count-lab .co-here { fill: var(--accent); stroke: var(--surface); stroke-width: 2; }
count-lab table { width: 100%; margin: 0; border-collapse: collapse; font-variant-numeric: tabular-nums; }
count-lab :is(th, td) { padding: .45rem .5rem; border: 1px solid var(--line); text-align: left; font-weight: 400; vertical-align: top; }
count-lab th { color: var(--muted); font-size: .875rem; }
count-lab td b { display: block; font-size: 1.25rem; font-weight: 600; }
count-lab td small { color: var(--muted); font-size: .8125rem; }
count-lab dl { display: grid; grid-template-columns: 1fr auto; gap: .35rem 1rem; margin: 0; font-variant-numeric: tabular-nums; }
count-lab dt { margin: 0; }
count-lab dt span { color: var(--muted); font-size: .875rem; }
count-lab dd { margin: 0; text-align: right; font-weight: 600; }
@container (max-width: 560px) { count-lab .co-two { grid-template-columns: minmax(0, 1fr); } }`;

let DATA;
let loading;
const load = () => {
  loading ??= fetch(new URL('../code/_lib/four_counts.py', import.meta.url)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })
    .then((t) => { DATA = readScores(t); return DATA; }).catch((e) => { loading = undefined; throw e; });
  return loading;
};
const binOf = (s) => Math.min(19, Math.floor(s * 20 + 1e-9));

/** Fraud as single dots above the line, honest payments as bars below it. */
function strip(data, threshold) {
  const x = (s) => 12 + s * 336;
  const out = svg('svg', { viewBox: '0 0 360 200', role: 'img', 'aria-label': `Scores of 20 frauds and ${data.honest.length} honest payments, cut at ${threshold.toFixed(2)}` });
  const seen = Array(20).fill(0);
  for (const s of data.fraud) { const b = binOf(s); out.append(svg('circle', { class: 'co-fraud', cx: x((b + 0.5) / 20), cy: 82 - seen[b] * 11, r: 4.5 })); seen[b] += 1; }
  const bars = Array(20).fill(0);
  for (const s of data.honest) bars[binOf(s)] += 1;
  const top = Math.max(...bars);
  bars.forEach((n, b) => { if (n) out.append(svg('rect', { class: 'co-honest', x: x(b / 20) + 1.5, y: 94, width: 13.8, height: Math.max(1.5, (n / top) * 66) })); });
  const put = (tx, ty, str, anchor = 'start') => { const t = svg('text', { x: tx, y: ty, 'text-anchor': anchor }); t.textContent = str; out.append(t); };
  out.append(svg('path', { class: 'co-axis', d: 'M12 91 H348' }), svg('path', { class: 'co-cut', d: `M${x(threshold)} 22 V166` }));
  put(12, 14, 'one dot: one fraud');
  put(348, 14, threshold > 0.99 ? '' : 'flagged: right of the line', 'end');
  put(12, 180, '0');
  put(180, 180, 'score', 'middle');
  put(348, 180, '1', 'end');
  put(348, 158, 'bars: honest payments', 'end');
  return out;
}

/** Two small plots: ROC and precision-recall, with the current threshold as a dot. */
function plots({ roc, pr }, m) {
  const out = svg('svg', { viewBox: '0 0 360 206', role: 'img', 'aria-label': `Left, recall against false positive rate. Right, precision against recall. At this threshold: recall ${percent(m.recall)}, false positive rate ${percent(m.fpr)}, precision ${percent(m.precision)}.` });
  const plot = (left, points, here, title, under) => {
    const at = ([a, b]) => [left + a * 150, 176 - b * 150];
    out.append(svg('rect', { class: 'co-axis', x: left, y: 26, width: 150, height: 150 }), svg('path', { class: 'co-curve', d: points.map((p, i) => `${i ? 'L' : 'M'}${at(p).map((v) => v.toFixed(1)).join(' ')}`).join('') }));
    if (here.every((v) => v != null)) out.append(svg('circle', { class: 'co-here', cx: at(here)[0], cy: at(here)[1], r: 6 }));
    for (const [str, y] of [[title, 16], [under, 196]]) { const t = svg('text', { x: left, y }); t.textContent = str; out.append(t); }
  };
  plot(8, roc, [m.fpr, m.recall], 'ROC: up is recall', 'right: false pos. rate');
  plot(202, pr, [m.recall, m.precision], 'PR: up is precision', 'right: recall');
  return out;
}

const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
class CountLab extends Base {
  connectedCallback() {
    if (this.settings) return;
    this.settings = { ...START };
    const uid = `co-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.cutLabel = el('label', { for: `${uid}-t` });
    const range = el('input', { id: `${uid}-t`, type: 'range', min: 0.01, max: 1, step: 0.01, value: START.threshold, oninput: () => this.change('threshold', Number(range.value)) });
    const many = el('select', { id: `${uid}-n`, onchange: () => this.change('times', Number(many.value)) }, el('option', { value: 1 }, '380 honest payments, 20 frauds'), el('option', { value: 10 }, '3,800 honest payments, 20 frauds'));
    this.stripBox = el('div', {}, 'Reading the scores…');
    this.plotBox = el('div', {});
    this.cells = Object.fromEntries(['tp', 'fn', 'fp', 'tn'].map((k) => [k, el('b', {}, '')]));
    const cell = (k, name) => el('td', {}, this.cells[k], el('small', {}, name));
    const table = el('table', {}, el('thead', {}, el('tr', {}, el('td', {}), el('th', { scope: 'col' }, 'flagged'), el('th', { scope: 'col' }, 'let through'))),
      el('tbody', {}, el('tr', {}, el('th', { scope: 'row' }, 'fraud'), cell('tp', 'true positives'), cell('fn', 'false negatives')),
        el('tr', {}, el('th', { scope: 'row' }, 'honest'), cell('fp', 'false positives'), cell('tn', 'true negatives'))));
    this.list = el('dl', {});
    this.append(el('section', { class: 'co-two' }, el('div', {}, this.cutLabel, range), el('div', {}, el('label', { for: many.id }, 'The traffic'), many)),
      el('section', { class: 'co-two' }, this.stripBox, table), el('section', { class: 'co-two' }, this.list, this.plotBox));
    this.change();
    load().then(() => this.change()).catch(() => { this.stripBox.textContent = 'The scores could not be read. Reload the page to try again.'; });
  }

  get value() { return this.settings && DATA ? JSON.stringify(this.settings) : undefined; }

  change(field, value) {
    if (field) this.settings[field] = value;
    const { threshold, times } = this.settings;
    this.cutLabel.textContent = `Flag from a score of ${threshold.toFixed(2)}`;
    if (!DATA) return;
    const c = fourCounts(DATA, threshold, times);
    const m = measures(c);
    for (const k of Object.keys(this.cells)) this.cells[k].textContent = num(c[k]);
    const lines = [['Recall', `${c.tp} of ${c.tp + c.fn} frauds`, m.recall], ['Precision', `${c.tp} of ${num(c.tp + c.fp)} flags`, m.precision], ['False positive rate', `${num(c.fp)} of ${num(c.fp + c.tn)} honest`, m.fpr], ['Accuracy', `${num(c.tp + c.tn)} of ${num(c.tp + c.fp + c.fn + c.tn)} right`, m.accuracy], ['F1', 'recall and precision in one', m.f1]];
    this.list.replaceChildren(...lines.flatMap(([name, how, v]) => [el('dt', {}, `${name} `, el('span', {}, how)), el('dd', {}, name === 'F1' ? v.toFixed(2) : percent(v))]));
    this.stripBox.replaceChildren(strip(DATA, threshold));
    this.plotBox.replaceChildren(plots(curves(DATA, times), m));
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: one-threshold ---------- */

export function oneThreshold(input, data = DATA) {
  if (!input || !data) throw Object.assign(new Error('The box above is still reading the scores.'), { notReady: true });
  const { threshold, times } = JSON.parse(input);
  const c = fourCounts(data, threshold, times);
  const m = measures(c);
  const flags = c.tp + c.fp;
  const honest = c.fp + c.tn;
  const all = honest + c.tp + c.fn;
  const cells = [['tp', 'caught', 0, 0], ['fn', 'missed', 1, 0], ['fp', 'false alarms', 0, 1], ['tn', 'left alone', 1, 1]];
  /** shown: which cells have a number. lit: which cells are in the fraction. under: a line below. */
  const draw = (shown, lit, under) => (layer, api) => {
    const w = api.narrow ? 160 : 250;
    const x0 = api.narrow ? 14 : 100;
    const x = (col) => x0 + col * (w + 12);
    api.text('h0', x(0), 18, 'flagged', { muted: true, k: null });
    api.text('h1', x(1), 18, 'let through', { muted: true, k: null });
    [`fraud: ${c.tp + c.fn}`, `honest: ${num(honest)}`].forEach((t, row) => api.text(`r${row}`, x0, 44 + row * 92, t, { muted: true, k: null }));
    for (const [key, name, col, row] of cells) api.box(key, x(col), 52 + row * 92, w, 54, shown.includes(key) ? num(c[key]) : '?', { sub: name, on: lit.includes(key), dim: lit.length > 0 && !lit.includes(key), k: null });
    if (under) api.text('under', x0, 232, under, { k: null });
  };
  const every = ['tp', 'fn', 'fp', 'tn'];
  const rounded = (v) => Math.round(v * 100);
  const always = honest / all;
  return {
    height: 250,
    steps: [
      { caption: `${num(all)} payments. The rule: flag every score from ${threshold.toFixed(2)}.`, why: 'Two questions for each payment. Was it fraud? Was it flagged? That gives four boxes.', render: draw([], []), data: { threshold } },
      { caption: `The ${c.tp + c.fn} frauds go into the upper row: ${c.tp} caught, ${c.fn} missed.`, render: draw(['tp', 'fn'], ['tp', 'fn']), data: { tp: c.tp, fn: c.fn } },
      { caption: `The ${num(honest)} honest ones go into the lower row: ${num(c.fp)} flagged by mistake.`, render: draw(every, ['fp', 'tn']), data: { fp: c.fp, tn: c.tn } },
      { caption: `Recall reads the upper row: ${c.tp} of ${c.tp + c.fn} = ${rounded(m.recall)}%.`, why: 'Of all frauds, how many did we catch?', render: draw(every, ['tp', 'fn'], `${c.tp} / (${c.tp} + ${c.fn})`), data: { recall: m.recall.toFixed(3) },
        ask: { q: 'What is the recall, in percent?', kind: 'number', accept: rounded(m.recall), tolerance: 1, reveal: `${c.tp} of ${c.tp + c.fn} frauds: ${rounded(m.recall)}%.` } },
      flags
        ? { caption: `Precision reads the left column: ${c.tp} of ${num(flags)} = ${rounded(m.precision)}%.`, why: 'Of all flags, how many are right?', render: draw(every, ['tp', 'fp'], `${c.tp} / (${c.tp} + ${num(c.fp)})`), data: { precision: m.precision.toFixed(3) },
          ask: { q: 'What is the precision, in percent?', kind: 'number', accept: rounded(m.precision), tolerance: 1, reveal: `${c.tp} of ${num(flags)} flags: ${rounded(m.precision)}%.` } }
        : { caption: 'Nothing is flagged, so precision does not exist.', why: '0 of 0 is not 0 and not 100%.', render: draw(every, ['tp', 'fp'], '0 / 0'), data: { precision: 'none' } },
      { caption: `Accuracy takes both right boxes: ${percent(m.accuracy)}.`, why: `A rule that never flags anything would score ${percent(always)} here.`, render: draw(every, ['tp', 'tn'], `(${c.tp} + ${num(c.tn)}) / ${num(all)}`), data: { accuracy: m.accuracy.toFixed(3) } },
    ],
  };
}

if (typeof window !== 'undefined') {
  if (!document.getElementById('count-lab-css')) document.head.append(el('style', { id: 'count-lab-css' }, CSS));
  if (!customElements.get('count-lab')) customElements.define('count-lab', CountLab);
  window.LA.flows.register('one-threshold', (input) => oneThreshold(input));
}
