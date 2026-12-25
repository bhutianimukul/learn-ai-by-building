// "Is this worth building?" lesson: the <worth-calc> and the flow "worth-ledger".
// The three invented ideas and every result come from code/_lib/worth.py, run in the page's Python on the reader's numbers.
// This file holds no numbers of its own: it collects the inputs, runs Python again after every change, and draws.
import { getLA } from '../js/py/client.js';

const LIBRARY = 'worth';
const TOO_MANY = 1_000_000; // beyond this the examples line says "more than"
const NEAR = '400px'; // Python starts when the calculator is this close to the screen

/* ---------- small helpers ---------- */

const MINUS = '\u2212';
const signOf = (x) => (x < 0 ? MINUS : '');
const num = (x, digits = 2) => signOf(x) + Math.abs(x).toLocaleString('en-US', { maximumFractionDigits: digits });
/** Whole dollars, for totals: −$9,800. */
const dollars = (x) => { const r = Math.abs(x % 1) === 0.5 ? 2 * Math.round(x / 2) : Math.round(x); /* a half goes to the even number, as in Python */ return `${signOf(r)}$${num(Math.abs(r))}`; };
/** The same with a plus sign: +$7,400. */
const signed = (x) => (Math.round(x) > 0 ? '+' : '') + dollars(x);
/** A price: $3, $1.50, $0.05, $0.0025. */
const price = (x) => `$${x.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(x) ? 0 : 2, maximumFractionDigits: 4 })}`;
const share = (x) => `${num(x * 100, 1)}%`; // as the reader typed it: 92%, 92.5%
// These two are rounded in Python, so that they always agree with what the lesson's cells print (31.25 is 31.2 there).
const months = (r) => (r.payback == null ? 'never' : `${r.text.payback} months`);
const breakEvenText = (r) => (r.break_even == null ? 'none' : r.break_even > 1 ? 'above 100%' : r.text.break_even);
const tone = (x) => (Math.round(x) > 0 ? 'ok' : Math.round(x) < 0 ? 'bad' : '');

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

/* ---------- the sums, in Python ---------- */

const MARK = '\u001eWORTH';
// per_request, monthly_net, break_even, payback_months and examples_needed are the lesson's own, from worth.py.
// The ledger lines are the terms of per_request times the volume, and must add up to monthly_net.
const HARNESS = String.raw`
import json as _json

def _report(idea):
    volume, p = idea["volume"], idea["p_right"]
    right, wrong = volume * p, volume * (1 - p)
    stopped = wrong * idea["catch_rate"] if idea["checked"] else 0
    through = wrong - stopped
    lines = {
        "gain": right * idea["value_right"],
        "harm": through * idea["cost_wrong"],
        "review": volume * idea["review_cost"] if idea["checked"] else 0,
        "run": volume * idea["run_cost"],
    }
    month = monthly_net(idea)
    total = lines["gain"] - lines["harm"] - lines["review"] - lines["run"]
    assert abs(total - month) <= 1e-9 * (1 + sum(lines.values())), "The ledger lines do not add up to monthly_net."
    month = round(month, 6)                     # 0.9 * 2 - 0.1 * 18 is not exactly 0 in floating point
    try:
        even = break_even(idea)
    except ZeroDivisionError:                   # a right answer earns nothing and a wrong one costs nothing
        even = None
    needed = None
    if even is not None and abs(p - even) > 1e-9:
        needed = examples_needed(idea)
    payback = payback_months(idea) if month > 0 else None
    return {
        "slide": volume * idea["value_right"], "month": month,
        "payback": payback, "break_even": even, "needed": needed,
        "text": {"payback": None if payback is None else f"{payback:,.1f}", "break_even": None if even is None else f"{even:.1%}"},
        "counts": {k: round(v, 6) for k, v in {"right": right, "wrong": wrong, "stopped": stopped, "through": through}.items()},
        "lines": {k: round(v, 6) for k, v in lines.items()},
    }

_now = {key: {**idea, **CHANGES.get(key, {})} for key, idea in IDEAS.items()}
print("\x1eWORTH" + _json.dumps({"ideas": IDEAS, "reports": {key: _report(idea) for key, idea in _now.items()}}))
`;

let library;
function loadLibrary() {
  library ??= fetch(new URL(`../code/_lib/${LIBRARY}.py`, import.meta.url), { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error(`The supplied code ${LIBRARY}.py could not be loaded.`);
    return r.text();
  });
  library.catch(() => { library = null; });
  return library;
}

/** changes: {ideaKey: {assumption: value}}. Returns the ideas as the file has them, and one report for each with the changes applied. */
async function calculate(changes, onStatus) {
  const [LA, code] = await Promise.all([getLA(), loadLibrary()]);
  const result = await LA.py.run(HARNESS, {
    setup: [
      { label: `supplied ${LIBRARY}.py`, code },
      { label: 'your numbers', code: `import json\nCHANGES = json.loads(${JSON.stringify(JSON.stringify(changes))})` },
    ],
    onStatus,
  });
  if (result.stopped) throw new Error('Python was stopped.');
  const json = result.stdout.split(MARK)[1];
  if (!json) throw new Error(result.error?.message || 'Python gave no answer.');
  return JSON.parse(json);
}

/* ---------- <worth-calc> ---------- */

const CSS = `
.part > worth-calc { max-width: var(--wide); clear: right; }
worth-calc { display: block; scroll-margin-top: 7.5rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
worth-calc :is(p, table, dl) { margin: 0; }
worth-calc section { padding: var(--box); min-width: 0; }
worth-calc section + section, worth-calc .wc-two { border-top: 1px solid var(--line); }
worth-calc .wc-top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem 1rem; margin-bottom: .6rem; }
worth-calc h4.wc-h { margin: 0; font-size: 1.0625rem; }
worth-calc .wc-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
worth-calc .wc-wait { min-height: 11rem; }
worth-calc .wc-wait > * + * { margin-top: .75rem; }
worth-calc .wc-table { margin-top: .75rem; }
worth-calc .wc-table :is(th, td) { padding: .4rem 1rem .4rem 0; vertical-align: middle; }
worth-calc .wc-table tr:last-child > * { border-bottom: 0; }
worth-calc .wc-table .n { text-align: right; white-space: nowrap; }
worth-calc .wc-table td b { display: none; color: var(--muted); font-size: .8125rem; font-weight: 400; }
worth-calc .wc-pick { justify-content: flex-start; min-width: 10.5rem; }
worth-calc .wc-pick[aria-pressed=true] { border-color: var(--accent); }
worth-calc .wc-two { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); }
worth-calc .wc-two section + section { border-top: 0; border-left: 1px solid var(--line); }
worth-calc .wc-fields { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1rem 1.5rem; margin-top: 1.1rem; align-items: end; }
worth-calc .wc-full { grid-column: 1 / -1; }
worth-calc .wc-label { display: flex; justify-content: space-between; align-items: flex-end; gap: .75rem; margin-bottom: .35rem; color: var(--text); font-size: .875rem; line-height: 1.35; }
worth-calc .wc-tag { flex: none; color: var(--muted); font-size: .8125rem; font-style: italic; }
worth-calc .wc-field.off { opacity: .45; }
worth-calc input[type=number] { width: 100%; font-variant-numeric: tabular-nums; }
worth-calc .wc-slide { display: grid; grid-template-columns: minmax(0, 1fr) 5.5rem; gap: .9rem; align-items: center; }
worth-calc input[type=range] { width: 100%; height: 2.5rem; margin: 0; }
worth-calc .wc-check { display: flex; align-items: center; gap: .65rem; min-height: 2.5rem; font-size: .9375rem; cursor: pointer; }
worth-calc .wc-check input { flex: none; width: 1.125rem; height: 1.125rem; margin: 0; }
worth-calc .wc-lines { margin-top: .9rem; font-size: .9375rem; font-variant-numeric: tabular-nums; }
worth-calc .wc-lines > div { display: flex; justify-content: space-between; gap: 1rem; padding: .45rem 0; border-bottom: 1px solid var(--line); }
worth-calc .wc-lines :is(dt, dd) { margin: 0; }
worth-calc .wc-lines dd { white-space: nowrap; }
worth-calc .wc-month { margin: .9rem 0 .2rem; font-size: 2rem; font-weight: 620; line-height: 1.15; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
worth-calc .wc-month small { color: var(--muted); font-size: .9375rem; font-weight: 400; letter-spacing: 0; }
worth-calc .wc-bar { margin: 1.4rem 0 .6rem; font-size: .8125rem; line-height: 1.4; font-variant-numeric: tabular-nums; }
worth-calc .wc-bar .at { position: relative; width: max-content; }
worth-calc .wc-track { position: relative; height: 1rem; margin: .3rem 0; border-radius: 3px; background: color-mix(in srgb, var(--bad) 32%, var(--surface)); overflow: hidden; }
worth-calc .wc-track i { position: absolute; inset-block: 0; }
worth-calc .wc-earns { right: 0; background: color-mix(in srgb, var(--ok) 38%, var(--surface)); }
worth-calc .wc-track .assumed { width: 3px; margin-left: -1.5px; background: var(--text); }
worth-calc .wc-track .even { width: 0; margin-left: -1px; border-left: 2px dashed var(--text); }
worth-calc .wc-ends { display: flex; justify-content: space-between; color: var(--muted); }
worth-calc .wc-live { display: none; }
worth-calc .wc-status:empty { display: none; }
worth-calc .wc-status { padding: 0 var(--box) var(--box); }
@container (max-width: 760px) {
  worth-calc .wc-two { grid-template-columns: minmax(0, 1fr); }
  worth-calc .wc-two section + section { border-left: 0; border-top: 1px solid var(--line); }
  /* The result is below the controls here, so the month stays in sight while a control moves. */
  worth-calc .wc-live { position: sticky; bottom: 0; z-index: 2; display: flex; justify-content: space-between; gap: 1rem; margin: 1rem calc(var(--box) * -1) calc(var(--box) * -1); padding: .6rem var(--box); border-top: 1px solid var(--line); background: var(--surface); font-size: .9375rem; font-variant-numeric: tabular-nums; }
}
@container (max-width: 560px) {
  worth-calc .wc-table thead { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  worth-calc .wc-table, worth-calc .wc-table tbody { display: block; }
  worth-calc .wc-table tr { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: .5rem .75rem; padding: .9rem 0; border-bottom: 1px solid var(--line); }
  worth-calc .wc-table tr:last-child { border-bottom: 0; padding-bottom: 0; }
  worth-calc .wc-table :is(th, td) { grid-column: span 2; padding: 0; border: 0; }
  worth-calc .wc-table th { grid-column: 1 / -1; }
  worth-calc .wc-table .n { text-align: left; }
  worth-calc .wc-table .big { grid-column: span 3; }
  worth-calc .wc-table td b { display: block; }
  worth-calc .wc-pick { width: 100%; }
  worth-calc .wc-fields { gap: 1rem; }
}
.wl-hit { fill: transparent; }
.wl-rule { stroke: var(--line); stroke-width: 1; }
.wl-sum { stroke: var(--control); stroke-width: 1.5; }
.ft.wl-ok { fill: var(--ok); } .ft.wl-bad { fill: var(--bad); }
.ft.wl-total { font-size: 22px; font-weight: 620; }
.wl-loses { fill: var(--bad); opacity: .3; } .wl-earns { fill: var(--ok); opacity: .35; }
.wl-mark { stroke: var(--text); stroke-width: 3; } .wl-even { stroke: var(--text); stroke-width: 2; stroke-dasharray: 5 4; }
.wl-zero { stroke: var(--control); stroke-width: 1.25; stroke-dasharray: 4 4; }
.wl-path { fill: none; stroke: var(--text); stroke-width: 2.5; stroke-linecap: round; }
.wl-dot { fill: var(--accent); }`;
if (!document.getElementById('worth-calc-css')) document.head.append(h('style', { id: 'worth-calc-css' }, CSS));

// The controls, in the order of the ledger. pct: the reader types a percentage, Python gets a share.
const FIELDS = [
  { key: 'volume', label: 'Requests a month', whole: true },
  { key: 'value_right', label: 'Value of a right answer, $' },
  { key: 'p_right', label: 'Share right', pct: true, min: 50, full: true },
  { key: 'cost_wrong', label: 'Cost of a wrong answer, $' },
  { key: 'run_cost', label: 'Running cost per request, $' },
  { key: 'checked', label: 'A person checks every answer', check: true, full: true },
  { key: 'catch_rate', label: 'Share of wrong answers the person stops', pct: true, min: 0, full: true, needsCheck: true },
  { key: 'review_cost', label: 'Cost of one check, $', needsCheck: true },
  { key: 'build_cost', label: 'Build cost, $' },
];
const VALUES = FIELDS.map((f) => f.key);

class WorthCalc extends HTMLElement {
  connectedCallback() {
    if (this.body) return;
    this.uid = `wc-${Math.random().toString(36).slice(2, 8)}`;
    this.status = h('p', { class: 'wc-note wc-status', role: 'status' });
    this.body = h('div');
    this.append(this.body, this.status);
    this.waiting('The calculator starts when you reach it.');
    this.io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { this.io.disconnect(); this.start(); } }, { rootMargin: NEAR });
    this.io.observe(this);
  }

  disconnectedCallback() { queueMicrotask(() => { if (!this.isConnected) this.io?.disconnect(); }); }

  waiting(text, again) {
    this.message = h('p', { class: 'wc-note', role: 'status' }, text);
    this.body.replaceChildren(h('section', { class: 'wc-wait', 'aria-label': 'Calculator' }, h('h4', { class: 'wc-h' },'Three ideas'), this.message,
      again ? h('p', {}, h('button', { type: 'button', class: 'btn', onclick: () => this.start() }, 'Try again')) : null));
  }

  async start() {
    this.waiting('Starting Python. The first time takes a few seconds…');
    try {
      const { ideas, reports } = await calculate({}, (s) => { this.message.textContent = s.startsWith('Waiting') ? s : 'Starting Python. The first time takes a few seconds…'; });
      this.ideas = ideas;
      this.reports = reports;
    } catch (e) {
      this.waiting(`The calculator could not start. ${e.message}`, true);
      return;
    }
    this.fresh();
    this.key = Object.keys(this.ideas)[0];
    this.snapshot();
    this.build();
    // Not a change by the reader: this event feeds the flow without ticking Play.
    this.dispatchEvent(new CustomEvent('flow:input', { detail: this.value }));
  }

  /** The reader's copy of every idea, as the Python file has it. */
  fresh() { this.now = Object.fromEntries(Object.entries(this.ideas).map(([k, idea]) => [k, Object.fromEntries(VALUES.map((v) => [v, idea[v]]))])); }

  /** What the flow reads: the inputs and the results that belong to them, never one without the other. */
  snapshot(values = this.now) {
    const { key } = this;
    this.shown = JSON.stringify({ key, name: this.ideas[key].name, ...values[key], report: this.reports[key] });
  }
  get value() { return this.shown ?? JSON.stringify({ starting: true }); }

  /** Runs Python on the current numbers. While a run is going, later changes wait for one more run with the latest numbers. */
  async update() {
    this.stale = true;
    if (this.running) return;
    this.running = true;
    while (this.stale) {
      this.stale = false;
      const values = structuredClone(this.now);
      try {
        this.reports = (await calculate(values, (s) => { this.status.textContent = s === 'Running…' ? '' : s.startsWith('Waiting') ? 'The results follow when the running cell has finished.' : s; })).reports;
        this.status.textContent = '';
        this.snapshot(values);
        this.draw();
      } catch (e) {
        this.status.textContent = `The results above are from before your last change. ${e.message} Change a number to try again.`;
      }
    }
    this.running = false;
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  choose(key) {
    if (key === this.key) return;
    this.key = key;
    this.buildControls();
    this.draw();
    this.update();
  }

  /* ----- building ----- */

  build() {
    const heads = [['Idea', ''], ['On the slide', 'n'], ['In the ledger', 'n'], ['Payback', 'n'], ['Share right', 'n'], ['Break-even', 'n']];
    this.rows = {};
    const tbody = h('tbody', { role: 'rowgroup' });
    for (const [key, idea] of Object.entries(this.ideas)) {
      const pick = h('button', { type: 'button', class: 'btn wc-pick', onclick: () => this.choose(key) }, idea.name);
      const cells = heads.slice(1).map(([, c], i) => h('td', { class: `${c}${i < 2 ? ' big' : ''}`, role: 'cell' }));
      tbody.append(h('tr', { role: 'row' }, h('th', { scope: 'row', role: 'rowheader' }, pick), ...cells));
      this.rows[key] = { pick, cells, heads: heads.slice(1).map(([t]) => t) };
    }
    const reset = h('button', { type: 'button', class: 'btn', onclick: () => { this.fresh(); this.buildControls(); this.update(); } }, 'Reset');
    this.controls = h('section', { 'aria-label': 'The assumptions of the chosen idea' });
    this.result = h('section', { 'aria-label': 'The result' });
    this.body.replaceChildren(
      h('section', { 'aria-label': 'All three ideas' },
        h('div', { class: 'wc-top' }, h('h4', { class: 'wc-h' },'Three ideas, one month'), reset),
        h('p', { class: 'wc-note' }, 'Invented numbers. The ideas describe no real company. Choose one to change its numbers.'),
        h('table', { class: 'wc-table', role: 'table' },
          h('thead', { role: 'rowgroup' }, h('tr', { role: 'row' }, ...heads.map(([t, c]) => h('th', { scope: 'col', role: 'columnheader', class: c }, t)))), tbody)),
      h('div', { class: 'wc-two' }, this.controls, this.result));
    this.buildControls();
    this.buildResult();
    this.draw();
  }

  buildControls() {
    const idea = this.ideas[this.key];
    const values = this.now[this.key];
    this.fields = FIELDS.map((f) => {
      const id = `${this.uid}-${f.key}`;
      const set = (v) => { values[f.key] = v; this.marks(); this.update(); };
      if (f.check) {
        const box = h('input', { type: 'checkbox', checked: values.checked, onchange: () => set(box.checked) });
        return { ...f, node: h('label', { class: 'wc-check wc-full' }, box, f.label), inputs: [box] };
      }
      const [min, max] = f.pct ? [f.min, 100] : [0, 1e9];
      // Typed and stored differ only for percentages. Rounding keeps 0.92 from showing as 92.00000000000001.
      const shown = () => (f.pct ? Number((values[f.key] * 100).toFixed(6)) : values[f.key]);
      const whole = f.whole || f.pct;
      const field = h('input', { type: 'number', id, min, max, step: whole ? 1 : 'any', value: shown(), inputmode: whole ? 'numeric' : 'decimal' });
      const slider = f.pct ? h('input', { type: 'range', min, max, step: 1, value: shown(), 'aria-label': f.label, 'aria-valuetext': share(values[f.key]) }) : null;
      const take = (raw) => {
        const v = whole ? Math.trunc(Number(raw)) : Number(raw);
        if (raw === '' || !Number.isFinite(v) || v < min || v > max) return false;
        if (slider) { slider.value = v; slider.setAttribute('aria-valuetext', `${v}%`); }
        set(f.pct ? v / 100 : v);
        return true;
      };
      field.addEventListener('input', () => take(field.value));
      field.addEventListener('change', () => { field.value = shown(); }); // an empty or impossible entry goes back to the last good one
      slider?.addEventListener('input', () => { if (take(slider.value)) field.value = shown(); });
      const tag = h('span', { class: 'wc-tag' });
      const label = h('label', { class: 'wc-label', for: id }, h('span', {}, f.pct ? `${f.label}, %` : f.label), tag);
      const node = h('div', { class: `wc-field${f.full ? ' wc-full' : ''}` }, label, slider ? h('div', { class: 'wc-slide' }, slider, field) : field);
      return { ...f, node, tag, inputs: [field, slider].filter(Boolean) };
    });
    this.live = h('p', { class: 'wc-live', 'aria-hidden': 'true' });
    this.controls.replaceChildren(
      h('div', { class: 'wc-top' }, h('h4', { class: 'wc-h' },idea.name)),
      h('p', {}, idea.what),
      h('div', { class: 'wc-fields' }, ...this.fields.map((f) => f.node)),
      h('p', { class: 'wc-note', style: 'margin-top:1rem' }, 'In this invented story, “measured” was read from a log or an invoice, and “guess” was measured by nobody.'),
      this.live);
    this.marks();
  }

  /** The quiet tags beside the controls, and which controls apply. */
  marks() {
    const idea = this.ideas[this.key];
    const values = this.now[this.key];
    for (const f of this.fields) {
      if (f.tag) f.tag.textContent = values[f.key] === idea[f.key] ? idea.known[f.key] ?? '' : 'changed by you';
      if (!f.needsCheck) continue;
      f.node.classList.toggle('off', !values.checked);
      f.inputs.forEach((n) => { n.disabled = !values.checked; });
    }
  }

  buildResult() {
    this.out = Object.fromEntries(['name', 'month', 'payback', 'examples', 'assumed', 'even'].map((k) => [k, h('span')]));
    this.lines = Object.fromEntries([['gain', 'Right answers earn'], ['harm', 'Wrong answers that get through cost'], ['review', 'Checking costs'], ['run', 'Running costs']]
      .map(([k, label]) => { const amount = h('dd'); return [k, { amount, row: h('div', {}, h('dt', {}, label), amount) }]; }));
    this.monthLine = h('p', { class: 'wc-month', 'aria-live': 'polite' }, this.out.month, h('small', {}, ' a month'));
    this.bar = {
      assumedAt: h('div', { class: 'at' }, this.out.assumed), evenAt: h('div', { class: 'at' }, this.out.even),
      earns: h('i', { class: 'wc-earns' }), assumed: h('i', { class: 'assumed' }), even: h('i', { class: 'even' }),
    };
    const { assumedAt, evenAt, earns, assumed, even } = this.bar;
    this.result.replaceChildren(
      h('h4', { class: 'wc-h' },this.out.name),
      h('dl', { class: 'wc-lines' }, ...Object.values(this.lines).map((l) => l.row)),
      this.monthLine,
      h('p', {}, this.out.payback),
      h('div', { class: 'wc-bar' }, assumedAt, h('div', { class: 'wc-track', 'aria-hidden': 'true' }, earns, even, assumed), evenAt,
        h('div', { class: 'wc-ends' }, h('span', {}, '0% right'), h('span', {}, '100%'))),
      h('p', { class: 'wc-note' }, this.out.examples));
  }

  /* ----- drawing ----- */

  draw() {
    for (const [key, { pick, cells, heads }] of Object.entries(this.rows)) {
      const r = this.reports[key];
      pick.setAttribute('aria-pressed', String(key === this.key));
      [dollars(r.slide), dollars(r.month), months(r), share(this.now[key].p_right), breakEvenText(r)]
        .forEach((text, i) => cells[i].replaceChildren(h('b', {}, heads[i]), h('span', { class: i === 1 ? tone(r.month) : null }, text)));
    }

    const { out, bar } = this;
    const idea = this.ideas[this.key];
    const v = this.now[this.key];
    const r = this.reports[this.key];
    out.name.textContent = `${idea.name}: the ledger for one month`;
    for (const [k, { amount }] of Object.entries(this.lines)) amount.textContent = signed(k === 'gain' ? r.lines[k] : -r.lines[k]);
    out.month.textContent = signed(r.month);
    out.month.className = tone(r.month);
    out.payback.textContent = r.payback == null ? `Payback: never. The ${price(v.build_cost)} build cost does not come back.` : `Payback: ${months(r)} to earn back the ${price(v.build_cost)} build cost.`;
    this.live.replaceChildren(h('span', {}, 'The month: ', h('strong', { class: tone(r.month) }, signed(r.month))), h('span', {}, `break-even ${breakEvenText(r)}`));

    const place = (node, x) => { node.style.left = `${x * 100}%`; node.style.transform = `translateX(-${x * 100}%)`; };
    const even = Math.min(1, r.break_even ?? 1); // without a break-even nothing on the bar earns
    out.assumed.textContent = `assumed ${share(v.p_right)}`;
    place(bar.assumedAt, v.p_right);
    out.even.textContent = `break-even ${breakEvenText(r)}`;
    place(bar.evenAt, even);
    bar.assumed.style.left = `${v.p_right * 100}%`;
    bar.even.style.left = `${even * 100}%`;
    bar.even.hidden = r.break_even == null;
    bar.earns.style.left = `${even * 100}%`;
    out.examples.textContent = examplesText(r, v.p_right, idea.examples);
  }
}

function examplesText(r, p, have) {
  const exist = `${num(have)} exist`;
  if (r.break_even == null) return 'There is no break-even here: right answers earn nothing and wrong ones cost nothing.';
  if (Math.abs(p - r.break_even) <= 1e-9) return `The two are equal, so no number of examples can tell them apart. ${num(have)} exist.`;
  if (p <= 0 || p >= 1) return `At ${share(p)} right the rule for counting examples does not work. ${num(have)} examples exist.`;
  if (r.needed > TOO_MANY) return `Telling the assumed share from break-even needs more than ${num(TOO_MANY)} checked examples; ${exist}.`;
  return `Telling the assumed share from break-even needs about ${num(r.needed)} checked ${r.needed === 1 ? 'example' : 'examples'}; ${exist}.${r.needed < 30 ? ' The rule is rough for so few: use a few dozen.' : ''}`;
}

/* ---------- flow: worth-ledger ---------- */

// The ledger in words, not in Python: the reader writes these lines as code in Step 1, after this flow.
// Every line is 34 characters or fewer, so the panel sits beside the drawing.
const CODE = `right = requests × share right
wrong = requests − right
if a person checks:
    wrong = the wrong they miss
    check = requests × one check
else:
    check = 0
earn  = right × value of right
harm  = wrong × cost of wrong
run   = requests × running cost
month = earn − harm − check − run`;

// The order in which things appear. A drawing at stage S shows everything up to S.
const [ARRIVE, SPLIT, GAIN, PERSON, HARM, REVIEW, RUN, TOTAL] = [0, 1, 2, 3, 4, 5, 6, 7];

/** Every way to write a dollar total within one dollar. The player's number questions read "-$9,800" as 9800, so this one is a text question. */
function moneyAnswers(x) {
  const out = new Set();
  const add = (v) => {
    const s = v < 0 ? '-' : '';
    const plain = String(Number(Math.abs(v).toFixed(2)));
    const commas = Number(plain).toLocaleString('en-US', { maximumFractionDigits: 2 });
    for (const n of [plain, commas]) for (const t of [`${s}${n}`, `${s}$${n}`, `$${s}${n}`, `${s} ${n}`, `${s} $${n}`]) for (const end of ['', ' dollars', ' a month']) out.add(t + end);
    if (v > 0) for (const n of [plain, commas]) out.add(`+${n}`).add(`+$${n}`);
  };
  add(x);
  for (let v = Math.ceil(x - 1); v <= Math.floor(x + 1); v++) add(v);
  return [...out];
}

function ledgerFlow(input) {
  const s = JSON.parse(input ?? '{"starting": true}');
  if (s.starting) throw Object.assign(new Error('This starts when the calculator above has its first results.'), { notReady: true });
  const { report: r, name } = s;
  const { counts: c, lines } = r;
  const answers = (n) => `${num(n)} ${n === 1 ? 'answer' : 'answers'}`;

  const ledger = [
    { stage: GAIN, id: 'gain', k: 'right answers', label: 'right answers earn', factors: `${num(c.right)} × ${price(s.value_right)}`, amount: lines.gain,
      data: { right: c.right, value: s.value_right, earns: lines.gain } },
    { stage: HARM, id: 'harm', k: 'wrong answers', label: 'wrong answers cost', factors: `${num(c.through)} × ${price(s.cost_wrong)}`, amount: -lines.harm,
      data: { get_through: c.through, cost_of_each: s.cost_wrong, costs: lines.harm } },
    s.checked && { stage: REVIEW, id: 'review', k: 'checking', label: 'checking costs', factors: `${num(s.volume)} × ${price(s.review_cost)}`, amount: -lines.review,
      data: { requests: s.volume, one_check: s.review_cost, costs: lines.review } },
    { stage: RUN, id: 'run', k: 'running', label: 'running costs', factors: `${num(s.volume)} × ${price(s.run_cost)}`, amount: -lines.run,
      data: { requests: s.volume, one_answer: s.run_cost, costs: lines.run } },
  ].filter(Boolean);

  /* ----- the month: requests down a column, dollars into the ledger ----- */

  const month = (stage) => (layer, api) => {
    const { narrow } = api;
    const [bw, bh] = [narrow ? 162 : 156, 46];
    const x = [narrow ? 6 : 8, narrow ? 192 : 188];
    const y = [0, 1, 2, 3].map((i) => 6 + i * (narrow ? 72 : 80));
    const mid = (i) => x[i] + bw / 2;
    const down = (id, i, row, on) => api.arrow(id, mid(i), y[row] + bh + 3, mid(i), y[row + 1] - 3, { on });

    api.box('requests', x[0], y[0], x[1] + bw - x[0], bh, 'requests', { sub: num(s.volume), on: stage === ARRIVE });
    if (stage >= SPLIT) {
      down('a-right', 0, 0);
      down('a-wrong', 1, 0);
      api.box('right', x[0], y[1], bw, bh, 'right', { sub: num(c.right), on: stage === SPLIT || stage === GAIN });
      api.box('wrong', x[1], y[1], bw, bh, 'wrong', { sub: num(c.wrong), on: stage === SPLIT });
    }
    if (stage >= PERSON) {
      const on = stage === PERSON;
      down('a-person', 1, 1);
      if (s.checked) {
        api.box('person', x[1], y[2], bw, bh, 'a person reads', { sub: `stops ${share(s.catch_rate)}`, on: on || stage === REVIEW });
        api.arrow('a-stopped', x[1] - 3, y[2] + bh * 0.75, mid(0), y[3] - 3, {});
        api.box('stopped', x[0], y[3], bw, bh, 'stopped', { sub: num(c.stopped) });
      } else api.box('person', x[1], y[2], bw, bh, 'nobody checks', { sub: 'stops none', dim: !on });
      down('a-through', 1, 2);
      api.box('through', x[1], y[3], bw, bh, 'reach a user', { sub: num(c.through), on: on || stage === HARM });
    }

    // The ledger: beside the column, or under it on a phone.
    const [left, right] = narrow ? [8, 352] : [400, 712];
    const top = narrow ? y[3] + bh + 34 : 22;
    const rowH = narrow ? 48 : 52;
    api.text('ledger', left, top, 'the ledger, one month', { muted: true });
    ledger.forEach((l, i) => {
      if (stage < l.stage) return;
      const ly = top + 12 + i * rowH;
      const g = api.g({ 'data-id': `l-${l.id}`, 'data-k': l.k });
      g.append(
        api.h('rect', { x: left - 4, y: ly, width: right - left + 8, height: rowH - 4, rx: 6, class: 'wl-hit' }),
        api.h('text', { x: left, y: ly + 19, class: `ft${stage === l.stage ? ' on' : ''}` }, l.label),
        api.h('text', { x: left, y: ly + 38, class: 'ft muted' }, l.factors),
        api.h('text', { x: right, y: ly + 19, class: `ft ${l.amount < 0 ? 'wl-bad' : 'wl-ok'}`, 'text-anchor': 'end' }, signed(l.amount)));
      api.h('path', { d: `M ${left} ${ly + rowH - 2} H ${right}`, class: 'wl-rule' });
    });
    if (stage < RUN) return;
    const end = top + 12 + ledger.length * rowH;
    api.h('path', { d: `M ${left} ${end - 2} H ${right}`, class: 'wl-sum' });
    api.text('total-label', left, end + 26, 'the month');
    if (stage === TOTAL) api.text('total', right, end + 28, signed(r.month), { anchor: 'end', k: 'the month', cls: `wl-total wl-${tone(r.month) || 'none'}` });
    else api.text('total', right, end + 26, '?', { anchor: 'end', on: true });
  };

  /* ----- break-even: one line from 0% to 100% right ----- */

  const p = s.p_right;
  const even = r.break_even;
  const scale = (layer, api) => {
    const { narrow, W } = api;
    const [x0, x1] = [narrow ? 12 : 40, W - (narrow ? 12 : 40)];
    const at = (v) => x0 + Math.min(1, v) * (x1 - x0);
    const y = 110;
    const label = (v) => (v < 0.2 ? { x: x0, anchor: 'start' } : v > 0.8 ? { x: x1, anchor: 'end' } : { x: at(v), anchor: 'middle' });
    const cut = at(even ?? 1);
    api.h('rect', { x: x0, y, width: cut - x0, height: 34, class: 'wl-loses' });
    api.h('rect', { x: cut, y, width: x1 - cut, height: 34, class: 'wl-earns' });
    if (cut - x0 > 90) api.text('loses', (x0 + cut) / 2, y + 22, 'loses money', { anchor: 'middle' });
    if (x1 - cut > 90) api.text('earns', (x1 + cut) / 2, y + 22, 'earns money', { anchor: 'middle' });
    api.h('path', { d: `M ${at(p)} ${y - 12} V ${y + 34}`, class: 'wl-mark' });
    const a = label(p);
    api.text('assumed', a.x, y - 22, `assumed ${share(p)}`, { anchor: a.anchor, k: 'assumed' });
    if (even != null) {
      const b = label(even);
      api.h('path', { d: `M ${cut} ${y} V ${y + 46}`, class: 'wl-even' });
      api.text('even', b.x, y + 64, `break-even ${breakEvenText(r)}`, { anchor: b.anchor, on: true, k: 'break-even' });
    }
    api.text('zero', x0, y + 96, '0% right', { muted: true });
    api.text('hundred', x1, y + 96, '100% right', { muted: true, anchor: 'end' });
  };

  /* ----- payback: the money so far, month after month ----- */

  const span = r.payback == null ? 12 : Math.max(1, Math.ceil(r.payback * 1.3)); // months on the axis
  const payback = (layer, api) => {
    const { narrow, W } = api;
    const [x0, x1] = [narrow ? 14 : 40, W - (narrow ? 14 : 40)];
    const [top, bottom] = [52, 220];
    const last = r.month * span - s.build_cost;
    const [hi, lo] = [Math.max(0, last), Math.min(-s.build_cost, last)];
    const X = (m) => x0 + (m / span) * (x1 - x0);
    const Y = (v) => (hi === lo ? top : top + ((hi - v) / (hi - lo)) * (bottom - top));
    api.h('path', { d: `M ${x0} ${Y(0)} H ${x1}`, class: 'wl-zero' });
    api.text('nothing', x0, Y(0) - 10, 'even: build cost earned back', { muted: true });
    api.h('path', { d: `M ${X(0)} ${Y(-s.build_cost)} L ${X(span)} ${Y(last)}`, class: 'wl-path' });
    // Above the line's start when it falls, below it when it rises.
    api.text('spent', x0 + 8, Y(-s.build_cost) + (last < -s.build_cost ? -12 : 24), `spent ${price(s.build_cost)}`, { k: 'build cost' });
    if (r.payback != null) {
      api.h('circle', { cx: X(r.payback), cy: Y(0), r: 6, class: 'wl-dot' });
      api.text('payback', X(r.payback), Y(0) + 28, months(r), { on: true, anchor: 'middle', k: 'payback' });
    } else api.text('payback', x1, Y(last) - 14, 'never', { on: true, anchor: 'end', k: 'payback' });
    api.text('start', x0, bottom + 50, 'start', { muted: true });
    api.text('finish', x1, bottom + 50, `month ${num(span)}`, { muted: true, anchor: 'end' });
  };

  /* ----- the steps ----- */

  /** What may be opened at a stage: nothing about a later one. */
  const known = (stage) => ({
    requests: { a_month: s.volume },
    ...(stage >= SPLIT && { right: { requests: s.volume, share_right: p, right: c.right }, wrong: { requests: s.volume, share_wrong: Number((1 - p).toFixed(6)), wrong: c.wrong } }),
    ...(stage >= PERSON && {
      person: s.checked ? { reads: s.volume, stops_share_of_wrong: s.catch_rate } : 'Nobody reads the answers before they are used.',
      ...(s.checked && { stopped: { wrong: c.wrong, stopped: c.stopped } }),
      through: { wrong: c.wrong, stopped: c.stopped, reach_a_user: c.through },
    }),
    ...Object.fromEntries(ledger.filter((l) => stage >= l.stage).map((l) => [l.k, l.data])),
    ...(stage >= TOTAL && { 'the month': { ...Object.fromEntries(ledger.map((l) => [l.k, l.amount])), month: r.month } }),
  });
  const step = (stage, rest) => ({ render: month(stage), data: known(stage), ...rest });
  const sum = ledger.map((l, i) => (i ? `${l.amount < 0 ? MINUS : '+'} ${dollars(Math.abs(l.amount))}` : dollars(l.amount))).join(' ');

  const points = even == null ? 0 : Math.abs(p - even) * 100;
  const gap = `${points < 0.05 ? 'less than 0.1 points' : `${num(points, 1)} points`}`;
  const side = even == null ? 'There is no break-even: right answers earn nothing and wrong ones cost nothing.'
    : even > 1 ? 'Break-even is above 100%: this loses money even when every answer is right.'
      : points < 1e-6 ? `Assumed ${share(p)}, break-even ${breakEvenText(r)}: exactly on it. The month earns nothing.`
        : `Assumed ${share(p)}, break-even ${breakEvenText(r)}: the idea is ${gap} ${p > even ? 'above' : 'below'}.`;

  const steps = [
    step(ARRIVE, { caption: `${name}: ${num(s.volume)} requests arrive in a month.`, why: 'Invented numbers, as set in the calculator.' }),
    step(SPLIT, {
      caption: `${num(c.right)} right, ${num(c.wrong)} wrong.`, line: [1, 2],
      why: Number.isInteger(c.wrong) ? null : 'An average month, so a count can have a decimal.',
      ask: { q: `${share(p)} are right. How many of the ${num(s.volume)} requests are wrong?`, kind: 'number', accept: c.wrong, tolerance: Number.isInteger(c.wrong) ? null : 0.5,
        reveal: `${num(s.volume)} × ${share(1 - p)} = ${num(c.wrong)} wrong.` },
    }),
    step(GAIN, { caption: `Right answers earn ${num(c.right)} × ${price(s.value_right)} = ${dollars(lines.gain)}.`, line: 8 }),
    step(PERSON, s.checked
      ? { caption: `A person reads every answer and stops ${share(s.catch_rate)} of the wrong ones.`, why: `${num(c.stopped)} stopped. ${answers(c.through)} still ${c.through === 1 ? 'reaches' : 'reach'} a user.${Number.isInteger(c.wrong) && !Number.isInteger(c.through) ? ' This is an average month, so a count can have a decimal.' : ''}`, line: [3, 4] }
      : { caption: 'Nobody checks. Every wrong answer reaches a user.', why: `All ${num(c.through)} get through.`, line: [6, 7] }),
    step(HARM, { caption: `Wrong answers that get through cost ${num(c.through)} × ${price(s.cost_wrong)} = ${dollars(lines.harm)}.`, line: 9 }),
    s.checked && step(REVIEW, { caption: `Checking costs ${num(s.volume)} × ${price(s.review_cost)} = ${dollars(lines.review)}.`, why: 'The person reads the right answers too.', line: 5 }),
    step(RUN, { caption: `Running costs ${num(s.volume)} × ${price(s.run_cost)} = ${dollars(lines.run)}.`, line: 10 }),
    step(TOTAL, {
      caption: `The month: ${signed(r.month)}.`, line: 11,
      ask: { q: 'Add up the ledger. What does the month come to, in dollars? Write a loss with a minus sign.', accept: moneyAnswers(r.month), reveal: `${sum} = ${dollars(r.month)}.` },
    }),
    {
      caption: side, render: scale,
      why: even == null || even > 1 || points < 1e-6 ? null
        : `Break-even is the share right at which the month earns nothing. ${p > even ? 'Above it, more requests earn more.' : 'Below it, more requests lose more.'}`,
      data: { assumed: { share_right: p }, 'break-even': { share_right: even == null ? null : Number(even.toFixed(4)) } },
    },
    {
      caption: r.payback == null ? `Payback: never. It costs ${price(s.build_cost)} to build and earns nothing back.` : `Payback: ${price(s.build_cost)} ÷ ${dollars(r.month)} a month = ${months(r)}.`,
      why: 'The line is the money so far: the build cost first, then one month after another.', render: payback,
      data: { 'build cost': { dollars_once: s.build_cost }, payback: { build_cost: s.build_cost, month: r.month, months: r.payback == null ? 'never' : Number(r.payback.toFixed(2)) } },
    },
  ].filter(Boolean);
  return { code: CODE, steps };
}

if (!customElements.get('worth-calc')) customElements.define('worth-calc', WorthCalc);
window.LA.flows.register('worth-ledger', ledgerFlow);
