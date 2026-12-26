// "Classical ML 9: time series" lesson: the <cut-bench> and the flow "two-weeks-ahead".
// DAYS and the three methods are copied from code/_lib/day_counts.py. If that file changes, change this copy too.
// Every forecast is computed here from the days before the reader's cut.

/* ---------- logic: start ---------- */

const DAYS = [208, 218, 212, 204, 193, 163, 150, 198, 217, 220, 219, 202, 170, 163, 205, 226, 228, 237, 215, 176, 177, 222, 235, 231, 231, 227, 188, 178, 222, 240, 240, 241, 229, 198, 184, 236, 248, 240, 242, 232, 210, 190, 246, 255, 252, 242, 248, 203, 202, 241, 255, 269, 267, 241, 204, 205, 260, 266, 270, 259, 260, 226, 209, 254, 267, 280, 262, 262, 220, 218, 269, 279, 291, 282, 278, 232, 223, 279, 269, 289, 287, 270, 243, 230];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const JUMP = { start: 60, extra: 60 };

const daysOf = (jump) => DAYS.map((v, d) => v + (jump && d >= JUMP.start ? JUMP.extra : 0));
const mae = (truth, guesses) => truth.reduce((sum, t, i) => sum + Math.abs(t - guesses[i]), 0) / truth.length;

function solve(table, right) {
  const n = right.length;
  const rows = table.map((r, i) => [...r, right[i]]);
  for (let i = 0; i < n; i += 1) {
    let best = i;
    for (let r = i; r < n; r += 1) if (Math.abs(rows[r][i]) > Math.abs(rows[best][i])) best = r;
    [rows[i], rows[best]] = [rows[best], rows[i]];
    for (let r = 0; r < n; r += 1) {
      if (r === i) continue;
      const factor = rows[r][i] / rows[i][i];
      rows[r] = rows[r].map((a, k) => a - factor * rows[i][k]);
    }
  }
  return rows.map((r, i) => r[n] / r[i]);
}
const calendarRow = (day) => [day, ...WEEKDAYS.map((_, w) => (day % 7 === w ? 1 : 0))];
function calendarWeights(known) {
  const rows = known.map((_, d) => calendarRow(d));
  const columns = rows[0].map((_, i) => i);
  const table = columns.map((i) => columns.map((j) => rows.reduce((s, r) => s + r[i] * r[j], 0)));
  return solve(table, columns.map((i) => rows.reduce((s, r, d) => s + r[i] * known[d], 0)));
}
const range = (n) => Array.from({ length: n }, (_, i) => i);
const METHODS = {
  naive: { name: 'Repeat the last day', run: (known, ahead) => range(ahead).map(() => known.at(-1)) },
  seasonal: { name: 'Repeat the last week', run: (known, ahead) => range(ahead).map((k) => known[known.length - 7 + (k % 7)]) },
  regression: {
    name: 'Regression on the calendar',
    run(known, ahead) {
      const w = calendarWeights(known);
      return range(ahead).map((k) => calendarRow(known.length + k).reduce((s, x, i) => s + x * w[i], 0));
    },
  },
};
/** Everything that follows from the reader's cut. */
function forecastAll({ cut, ahead, jump }) {
  const days = daysOf(jump);
  const known = days.slice(0, cut);
  const truth = days.slice(cut, cut + ahead);
  const guesses = Object.fromEntries(Object.entries(METHODS).map(([key, m]) => [key, m.run(known, ahead)]));
  const scores = Object.fromEntries(Object.entries(guesses).map(([key, g]) => [key, mae(truth, g)]));
  return { days, known, truth, guesses, scores };
}

/* ---------- logic: end ---------- */

const num = (x, d = 1) => (Number(x.toFixed(d)) + 0).toFixed(d).replace('-', '−');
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
.part > cut-bench { max-width: var(--wide); clear: right; }
cut-bench { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
cut-bench p { margin: 0; }
cut-bench .ts-body { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 1.5rem; padding: var(--box); }
cut-bench .ts-side { display: grid; gap: 1.1rem; align-content: start; min-width: 0; }
cut-bench .ts-label { display: block; margin-bottom: .3rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
cut-bench .ts-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
cut-bench .btn[aria-pressed=true] { border-color: var(--text); background: var(--line); }
cut-bench input[type=range] { width: 100%; }
cut-bench svg { display: block; width: 100%; height: auto; }
cut-bench svg text { fill: var(--muted); font: 400 12px var(--sans); }
cut-bench .ts-axis { stroke: var(--line); }
cut-bench .ts-cut { stroke: var(--muted); stroke-dasharray: 4 4; }
cut-bench .ts-known { fill: none; stroke: var(--muted); stroke-width: 1.5; }
cut-bench .ts-truth { fill: var(--text); }
cut-bench .ts-guess { fill: none; stroke: var(--accent); stroke-width: 2; }
cut-bench table { width: 100%; margin: 0; border-collapse: collapse; font-size: .9375rem; }
cut-bench :is(th, td) { padding: .35rem 0; border-bottom: 1px solid var(--line); text-align: left; font-weight: 400; }
cut-bench td { text-align: right; font-family: var(--mono); }
cut-bench tr.on { color: var(--accent); }
@container (max-width: 640px) { cut-bench .ts-body { grid-template-columns: minmax(0, 1fr); } }`;

const W = 360;
const H = 230;
const [LOW, HIGH] = [130, 370];
const px = (day) => 32 + (day / 83) * (W - 42);
const py = (v) => H - 26 - ((v - LOW) / (HIGH - LOW)) * (H - 40);
const fresh = () => ({ cut: 70, ahead: 14, jump: false, method: 'naive' });

class CutBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('cut-bench-css')) document.head.append(h('style', { id: 'cut-bench-css' }, CSS));
    const uid = `ts-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = fresh();
    const slider = (key, text, min, max) => {
      const input = h('input', { id: `${uid}-${key}`, type: 'range', min, max, step: 1, oninput: () => { this.state[key] = Number(input.value); this.changed(); } });
      const shown = h('output', { for: input.id });
      return { key, input, shown, row: h('div', {}, h('label', { class: 'ts-label', for: input.id }, text, ' ', shown), input) };
    };
    this.sliders = [slider('cut', 'Days you know:', 28, 70), slider('ahead', 'Days to forecast:', 1, 14)];
    this.picks = Object.entries(METHODS).map(([key, m]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state.method = key; this.changed(); } }, m.name);
      b.dataset.method = key;
      return b;
    });
    this.jumpBox = h('input', { type: 'checkbox', id: `${uid}-jump`, onchange: () => { this.state.jump = this.jumpBox.checked; this.changed(); } });
    this.plot = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img' });
    this.rows = h('tbody');
    this.say = h('p', { role: 'status' });
    this.append(h('div', { class: 'ts-body' },
      h('div', { class: 'ts-side' }, this.plot, this.say),
      h('div', { class: 'ts-side' },
        h('div', {}, h('span', { class: 'ts-label' }, 'Forecast to draw'), h('div', { class: 'ts-buttons', role: 'group', 'aria-label': 'Forecast to draw' }, ...this.picks)),
        ...this.sliders.map((x) => x.row),
        h('label', { for: this.jumpBox.id }, this.jumpBox, ' A new customer adds 60 a day from day 60'),
        h('table', {}, h('caption', { class: 'ts-label', style: 'text-align:left' }, 'Average miss, thousands of requests'), this.rows),
        h('div', { class: 'ts-buttons' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = fresh(); this.changed(); } }, 'Reset')))));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { cut, ahead, jump, method } = this.state;
    const { days, known, truth, guesses, scores } = forecastAll(this.state);
    for (const x of this.sliders) { x.input.value = this.state[x.key]; x.shown.textContent = String(this.state[x.key]); }
    this.picks.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.method === method)));
    this.jumpBox.checked = jump;
    const line = (values, from) => values.map((v, i) => `${i ? 'L' : 'M'}${px(from + i).toFixed(1)} ${py(v).toFixed(1)}`).join(' ');
    const cutX = px(cut - 0.5);
    this.plot.replaceChildren(
      s('line', { class: 'ts-axis', x1: 32, x2: W - 8, y1: py(LOW), y2: py(LOW) }),
      ...[150, 250, 350].flatMap((v) => [s('text', { x: 27, y: py(v) + 4, 'text-anchor': 'end' }, String(v))]),
      ...[0, 28, 56].map((d) => s('text', { x: px(d), y: H - 8, 'text-anchor': d ? 'middle' : 'start' }, `day ${d}`)),
      s('line', { class: 'ts-cut', x1: cutX, x2: cutX, y1: 12, y2: py(LOW) }),
      s('text', { x: cutX - 6, y: 18, 'text-anchor': 'end' }, 'known'),
      s('path', { class: 'ts-known', d: line(days.slice(0, cut), 0) }),
      s('path', { class: 'ts-guess', d: line([known.at(-1), ...guesses[method]], cut - 1) }),
      ...truth.map((v, i) => s('circle', { class: 'ts-truth', cx: px(cut + i), cy: py(v), r: 2.6 })),
    );
    this.plot.setAttribute('aria-label', `${cut} known days as a line, then ${ahead} true days as dots, with the forecast "${METHODS[method].name}" drawn over them. Its average miss is ${num(scores[method])}.`);
    this.rows.replaceChildren(...Object.entries(METHODS).map(([key, m]) => h('tr', { class: key === method ? 'on' : null }, h('th', { scope: 'row' }, m.name), h('td', {}, num(scores[key])))));
    const best = Object.keys(METHODS).reduce((a, b) => (scores[b] < scores[a] ? b : a));
    this.say.textContent = `The last known day is a ${WEEKDAYS[(cut - 1) % 7]}. Smallest miss here: ${METHODS[best].name.toLowerCase()}.`;
  }
}

/* ---------- flow: two-weeks-ahead ---------- */

function twoWeeksAhead(input) {
  const state = input ? JSON.parse(input) : fresh();
  const { cut, ahead } = state;
  const { known, truth, guesses, scores } = forecastAll(state);
  const shown = Math.min(7, ahead);
  const growth = calendarWeights(known)[0];
  const names = range(7).map((i) => WEEKDAYS[(cut + i) % 7]);
  const lastWeek = known.slice(-7);
  const rows = [
    { id: 'known', label: 'the last known week', values: lastWeek.map(String) },
    { id: 'naive', label: 'repeat the last day', values: guesses.naive.slice(0, shown).map(String) },
    { id: 'seasonal', label: 'repeat the last week', values: guesses.seasonal.slice(0, shown).map(String) },
    { id: 'regression', label: 'regression', values: guesses.regression.slice(0, shown).map((v) => num(v, 0)) },
    { id: 'truth', label: 'what happened', values: truth.slice(0, shown).map(String) },
  ];
  // One line per row: its label above, seven columns below. The columns are the same weekdays in every row.
  const draw = (upTo, extra) => (layer, api) => {
    const [left, step] = api.narrow ? [28, 50] : [230, 72];
    const pitch = api.narrow ? 52 : 40;
    names.forEach((n, i) => api.text(`day-${i}`, left + i * step, 20, n, { anchor: 'middle', muted: true, size: 13 }));
    rows.slice(0, upTo).forEach((r, j) => {
      const y = api.narrow ? 66 + j * pitch : 56 + j * pitch;
      const now = j === upTo - 1;
      api.text(`label-${r.id}`, 10, api.narrow ? y - 20 : y, r.label, { muted: !now, size: 13 });
      r.values.forEach((v, i) => api.text(`${r.id}-${i}`, left + i * step, y, v, { anchor: 'middle', mono: true, on: now && !extra, size: 14, k: r.id }));
    });
    (extra || []).forEach((t, i) => api.text(`extra-${i}`, 10, (api.narrow ? 306 : 256) + i * 24, t, { mono: true, size: 13, on: i === 0, k: 'scores' }));
  };
  const seen = (n) => Object.fromEntries(rows.slice(0, n).map((r) => [r.id, r.values.join(', ')]));
  const first = names[0];
  const missOf = (key) => Math.abs(truth[0] - guesses[key][0]);
  const order = Object.keys(METHODS).sort((a, b) => scores[a] - scores[b]);
  const short = { naive: 'last day', seasonal: 'last week', regression: 'regression' };
  const more = ahead > 7 ? ` The first 7 of ${ahead} days are shown.` : '';
  return {
    height: 330,
    steps: [
      { caption: `You know ${cut} days. These are the last seven.`, why: 'The columns line up by weekday, so the next week falls under them.', render: draw(1), data: seen(1) },
      { caption: `Repeat the last day: ${known.at(-1)}, every day.`, why: more.trim(), render: draw(2), data: seen(2),
        ask: { q: 'You repeat the last known day. What is the forecast for every coming day?', kind: 'number', accept: known.at(-1), reveal: `${known.at(-1)}, the last number of the row.` } },
      { caption: 'Repeat the last week: every day copies the same weekday.', render: draw(3), data: seen(3),
        ask: { q: `You repeat the last week. What is the forecast for the coming ${first}?`, kind: 'number', accept: lastWeek[0], reveal: `${lastWeek[0]}, the last known ${first}.` } },
      { caption: `The regression adds growth: ${num(growth, 2)} a day.`, why: `Fitted on the ${cut} known days only: one growth, and one level per weekday.`, render: draw(4), data: seen(4) },
      { caption: 'The days arrive. Now, and only now, you can score.', why: `On ${first} the three miss by ${num(missOf('naive'), 0)}, ${num(missOf('seasonal'), 0)} and ${num(missOf('regression'), 0)}.`, render: draw(5), data: seen(5) },
      { caption: `Average the misses over ${ahead === 1 ? 'the one day' : `all ${ahead} days`}.`, why: 'One cut is one story. The code cells repeat it for many cuts.',
        render: draw(5, order.map((key) => `${short[key]}: average miss ${num(scores[key])}`)), data: { ...seen(5), scores: order.map((key) => `${short[key]} ${num(scores[key])}`).join(', ') } },
    ],
  };
}

if (!customElements.get('cut-bench')) customElements.define('cut-bench', CutBench);
window.LA.flows.register('two-weeks-ahead', twoWeeksAhead);
