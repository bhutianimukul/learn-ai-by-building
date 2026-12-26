// "Vector search by brute force" lesson: the <scan-timer> and the flow "scan-rows".
// The scan is a plain JavaScript loop on one thread. It is timed here, in the reader's browser, on random rows. Sizes above
// the largest measured one are never built: their time is computed from it, and the table says so.

/* ---------- port-begin ---------- */

/** n rows of d numbers, 32 bits each, every row of length 1. */
function makeRows(n, d, seed) {
  const rows = new Float32Array(n * d);
  let s = seed;
  for (let start = 0; start < rows.length; start += d) {
    let sum = 0;
    for (let j = start; j < start + d; j++) { s = (s * 48271) % 2147483647; const v = s / 2147483647 - 0.5; rows[j] = v; sum += v * v; }
    const length = Math.sqrt(sum);
    for (let j = start; j < start + d; j++) rows[j] /= length;
  }
  return rows;
}

/** One dot product per row, and a list of the k best so far. Returns [[score, row], ...], best first. */
function scan(rows, q, n, d, k) {
  const best = [];
  for (let i = 0, at = 0; i < n; i++) {
    let a = 0, b = 0, c = 0, e = 0, j = 0; // four sums side by side: faster than one
    for (; j + 3 < d; j += 4, at += 4) { a += rows[at] * q[j]; b += rows[at + 1] * q[j + 1]; c += rows[at + 2] * q[j + 2]; e += rows[at + 3] * q[j + 3]; }
    for (; j < d; j++, at++) a += rows[at] * q[j];
    const score = a + b + c + e;
    if (best.length < k || score > best[best.length - 1][0]) {
      let place = best.length;
      while (place > 0 && best[place - 1][0] < score) place--;
      best.splice(place, 0, [score, i]);
      if (best.length > k) best.pop();
    }
  }
  return best;
}

/** Milliseconds for one call: the quickest of three measurements, each long enough for a coarse clock. */
function clock(work, atLeast = 40) {
  let best = Infinity;
  for (let round = 0; round < 3; round++) {
    let calls = 0;
    const start = performance.now();
    do { work(); calls++; } while (performance.now() - start < atLeast);
    best = Math.min(best, (performance.now() - start) / calls);
  }
  return best;
}

/* ---------- port-end ---------- */

const DIMS = { 128: [1000, 30000, 90000], 384: [1000, 10000, 30000], 768: [1000, 5000, 15000], 1536: [1000, 2500, 7500] };
const TARGETS = [100000, 1000000, 10000000];
const K = 3;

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
const whole = (n) => Math.round(n).toLocaleString('en-US');
const size = (bytes) => (bytes < 1e9 ? `${(bytes / 1e6).toFixed(bytes < 1e8 ? 1 : 0)} MB` : `${(bytes / 1e9).toFixed(bytes < 1e10 ? 2 : 1)} GB`);
const time = (ms) => (ms < 1000 ? `${ms.toFixed(ms < 10 ? 2 : ms < 100 ? 1 : 0)} ms` : `${(ms / 1000).toFixed(1)} s`);

const CSS = `
.part > scan-timer { max-width: var(--wide); clear: right; }
scan-timer { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
scan-timer section { padding: var(--box); }
scan-timer section + section { border-top: 1px solid var(--line); }
scan-timer p { margin: 0; line-height: 1.55; }
scan-timer .st-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
scan-timer .st-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
scan-timer .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 -3px 0 var(--text); }
scan-timer .st-state { margin-top: .9rem; color: var(--muted); font-size: .9375rem; }
scan-timer table { width: 100%; margin: .75rem 0 0; border-collapse: collapse; font-size: .9375rem; line-height: 1.4; }
scan-timer th, scan-timer td { padding: .45rem .5rem .45rem 0; border: 0; border-top: 1px solid var(--line); background: none; font-weight: 400; text-align: right; font-variant-numeric: tabular-nums; }
scan-timer thead th { border-top: 0; color: var(--muted); font-size: .8125rem; }
scan-timer :is(th, td):first-child { text-align: left; }
scan-timer td:nth-child(3) { font-weight: 600; }
scan-timer .st-how { color: var(--muted); }
scan-timer .st-how.real { color: var(--ok); }
scan-timer input[type=range] { width: 100%; margin: .2rem 0 .6rem; }
scan-timer .st-verdict { font-weight: 600; }
.st-list { fill: none; stroke: var(--line); stroke-dasharray: 4 4; }
@container (max-width: 480px) {
  scan-timer th, scan-timer td { padding-right: .3rem; font-size: .875rem; }
}`;
if (!document.getElementById('scan-timer-css')) document.head.append(h('style', { id: 'scan-timer-css' }, CSS));

/* ---------- <scan-timer> ---------- */

class ScanTimer extends HTMLElement {
  connectedCallback() {
    if (this.now) return;
    this.now = { d: 384, asked: 0, target: 1000000, traffic: 5, measured: null, scores: null, best: null };
    this.uid = `st-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });

    const pick = (field, options, then) => options.map(([value, text]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.now[field] = value; then(); } }, text);
      b.sync = () => b.setAttribute('aria-pressed', String(this.now[field] === value));
      return b;
    });
    const group = (text, buttons) => h('div', {}, h('span', { class: 'st-label' }, text), h('div', { class: 'st-row', role: 'group', 'aria-label': text }, ...buttons));
    const dims = pick('d', Object.keys(DIMS).map((d) => [Number(d), whole(d)]), () => { this.now.measured = null; this.now.scores = null; this.changed(); });
    const targets = pick('target', TARGETS.map((n) => [n, whole(n)]), () => this.changed());
    this.picks = [...dims, ...targets];
    this.go = h('button', { type: 'button', class: 'btn primary', onclick: () => this.measure() }, 'Time the scan');
    this.state = h('p', { class: 'st-state', role: 'status' });
    this.figures = h('tbody');
    this.trafficLabel = h('label', { class: 'st-label', for: `${this.uid}-t` });
    this.slider = h('input', { type: 'range', id: `${this.uid}-t`, min: 1, max: 100, step: 1, value: this.now.traffic,
      oninput: () => { this.now.traffic = Number(this.slider.value); this.changed(); } });
    this.verdict = h('p', { class: 'st-verdict', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Measure' }, group('Numbers per row', dims), h('div', { class: 'st-row', style: 'margin-top:1rem' }, this.go), this.state,
        h('table', {}, h('thead', {}, h('tr', {}, ...['Rows', 'Memory', 'One question', ''].map((t) => h('th', { scope: 'col' }, t)))), this.figures)),
      h('section', { 'aria-label': 'Compute' }, group('Rows you expect to have', targets), h('div', { style: 'margin-top:1rem' }, this.trafficLabel, this.slider), this.verdict));
    this.draw();
  }

  get value() { return this.now ? JSON.stringify({ d: this.now.d, scores: this.now.scores }) : undefined; }

  async measure() {
    const { now } = this;
    const { d } = now;
    this.go.disabled = true;
    const pause = () => new Promise((done) => { setTimeout(done, 30); }); // let the page show the text
    try {
      const sizes = DIMS[d];
      now.asked += 1;
      this.state.textContent = `Making ${whole(sizes[2])} random rows…`;
      await pause();
      const rows = makeRows(sizes[2], d, 7);
      const q = makeRows(1, d, 1000 + now.asked);
      const measured = [];
      for (const n of sizes) {
        this.state.textContent = `Timing ${whole(n)} rows…`;
        await pause();
        measured.push([n, clock(() => scan(rows, q, n, d, 10))]);
      }
      if (now.d !== d) return; // the reader changed the size meanwhile
      now.measured = measured;
      now.best = scan(rows, q, sizes[2], d, K);
      now.scores = Array.from({ length: 8 }, (_, i) => scan(rows.subarray(i * d, (i + 1) * d), q, 1, d, 1)[0][0]);
    } catch (error) {
      this.state.textContent = `This did not work: ${error.message}`;
      return;
    } finally {
      this.go.disabled = false;
    }
    this.changed();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { d, measured, target, traffic, best, asked } = this.now;
    this.picks.forEach((b) => b.sync());
    const [last, lastMs] = measured?.at(-1) ?? [];
    const computed = (n) => (lastMs * n) / last;
    const row = (n, ms, how) => h('tr', {}, h('td', {}, whole(n)), h('td', {}, size(n * d * 4)), h('td', {}, ms == null ? '…' : time(ms)), h('td', { class: `st-how${how === 'measured' ? ' real' : ''}` }, how));
    this.figures.replaceChildren(
      ...DIMS[d].map((n, i) => row(n, measured?.[i][1], measured ? 'measured' : 'not yet')),
      row(target, measured ? computed(target) : null, 'computed'));
    this.state.textContent = measured
      ? `Question ${asked}. Best three of ${whole(last)} rows: ${best.map(([s, i]) => `row ${whole(i)} (${s.toFixed(3)})`).join(', ')}.`
      : 'Nothing was timed yet. It takes about a second.';
    this.trafficLabel.textContent = `Questions per second at your busiest: ${traffic}`;
    if (!measured) { this.verdict.textContent = 'Time the scan first.'; return; }
    const ms = computed(target);
    const busy = (ms * traffic) / 1000;
    this.verdict.textContent = `${whole(target)} rows: ${time(ms)} for one question, and ${busy < 0.1 ? 'less than 0.1' : busy.toFixed(1)} cores busy all the time. Computed from your ${whole(last)} rows, for this simple loop.`;
  }
}

/* ---------- flow: scan-rows ---------- */

function scanRows(input) {
  const { d, scores } = input ? JSON.parse(input) : {};
  if (!scores) throw Object.assign(new Error('Press Time the scan above first.'), { notReady: true });
  const show = (s) => s.toFixed(3);

  // The list after each row: [score, row], best first.
  const lists = [[]];
  scores.forEach((s, i) => lists.push([...lists[i], [s, i]].sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, K)));
  const enters = (i) => lists[i + 1].some(([, r]) => r === i);

  const draw = (upTo) => (layer, api) => {
    const [left, right, width] = api.narrow ? [12, 196, 150] : [90, 440, 180];
    api.text('head-rows', left, 20, 'the first 8 rows', { muted: true, k: null });
    api.text('head-list', right, 20, 'the best 3 so far', { muted: true, k: null });
    scores.forEach((s, i) => {
      const y = 32 + i * 36;
      const kept = lists[upTo].findIndex(([, r]) => r === i);
      api.box(`row-${i}`, left, y, width, 30, i < upTo ? `row ${i}   ${show(s)}` : `row ${i}`, { on: i === upTo - 1, dim: i < upTo && kept < 0 && i !== upTo - 1, k: null });
    });
    for (let slot = 0; slot < K; slot++) {
      const y = 32 + slot * 44;
      api.h('rect', { class: 'st-list', x: right, y, width, height: 36, rx: 8 });
      const entry = lists[upTo][slot];
      if (entry) api.box(`kept-${entry[1]}`, right, y, width, 36, `row ${entry[1]}   ${show(entry[0])}`, { on: entry[1] === upTo - 1, k: null });
    }
    if (upTo) api.text('work', right, 32 + K * 44 + 28, `numbers read: ${whole(upTo * d)}`, { muted: true, k: null });
  };

  // The question comes at the first row after the list is full that is not trivially the best or worst by position.
  return {
    height: 330,
    steps: [
      { caption: `Your question has ${whole(d)} numbers. So has every row.`, why: 'These are the first eight rows of the ones you just timed.', render: draw(0), data: { numbers: d, list: [] } },
      ...scores.map((s, i) => {
        const weakest = lists[i].at(-1);
        const full = lists[i].length === K;
        return {
          caption: !full ? `Row ${i}: ${show(s)}. The list has room, so it goes in.` : enters(i) ? `Row ${i}: ${show(s)}. Better than the weakest in the list, so it goes in.` : `Row ${i}: ${show(s)}. Not better than the weakest. Forgotten.`,
          why: i === 0 ? 'The score is the dot product: multiply number by number, add up.' : full && enters(i) ? `Row ${weakest[1]} with ${show(weakest[0])} falls out.` : '',
          render: draw(i + 1), data: { row: i, score: s, list: lists[i + 1].map(([v, r]) => ({ row: r, score: v })) },
          ...(i === K ? { ask: { q: `Row ${i} scores ${show(s)}. The weakest of the three in the list has ${show(weakest[0])}. Does row ${i} go in?`, choices: ['Yes', 'No'], accept: enters(i) ? 'Yes' : 'No',
            reveal: enters(i) ? 'Yes. It is higher than the weakest, which falls out.' : 'No. One comparison, and the row is forgotten. For most rows of a long scan that is all that happens.' } } : {}),
        };
      }),
      { caption: 'All eight were read. The list is exact.', why: 'Nothing was skipped, so nothing can be missed. With a million rows the list still has three entries.', render: draw(8), data: { list: lists[8].map(([v, r]) => ({ row: r, score: v })) },
        ask: { q: 'How many of the eight rows could the scan have skipped and still be sure?', kind: 'number', accept: 0, reveal: 'None. A row that was not read could have been the best. An index skips rows, and that is why it can be wrong.' } },
    ],
  };
}

if (!customElements.get('scan-timer')) customElements.define('scan-timer', ScanTimer);
window.LA.flows.register('scan-rows', scanRows);
