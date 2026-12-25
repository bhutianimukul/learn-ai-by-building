// "Choosing a model" lesson: the <choice-board> and the flow "choose-model".
// The messages, the candidates and every answer come from code/_lib/model_choice.py, run in the page's Python.
// Nothing here knows what a candidate will say. This file only counts the answers and applies the reader's limits,
// with the same arithmetic as run_one and decide in the lesson's steps 2 and 3.
import { getLA } from '../js/py/client.js';

const MAX_MESSAGES = 40;
const MIN_MESSAGES = 4;
// Settings the reader starts with. The stand-in's price comes from Python (HOSTED_PRICE).
const SETTINGS = { bar: 70, minHinglish: 3, maxSlowest: 2, dataMayLeave: true, needsContext: 2000, own: { rules: 0, bayes: 0 } };
const PRICES = [ // list prices, checked 2026-12-25 (Anthropic, models overview)
  { button: 'Claude Haiku 5.5 price', label: 'Claude Haiku 5.5 list price', input: 0.10, output: 0.50 },
  { button: 'Claude Opus 5.6 price', label: 'Claude Opus 5.6 list price', input: 4, output: 20 },
];

const num = (n) => Number(n).toLocaleString('en-US');
const count = (n, one) => `${num(n)} ${one}${n === 1 ? '' : 's'}`;
const usd = (x) => (x === 0 ? '$0' : `$${x < 0.1 ? x.toFixed(4) : x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
const secs = (s) => `${s.toFixed(2)} s`;
const blank = (text) => !text.trim();
const copy = (v) => JSON.parse(JSON.stringify(v));
const and = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);
const capital = (s) => s[0].toUpperCase() + s.slice(1);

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

/* ---------- the candidates, in Python ---------- */

const MARK = '\u001eBOARD';
const HARNESS = String.raw`
import json as _json

def _ask(candidate, text):
    start = CLOCK()
    answer = candidate["answer"](text)
    return {**answer, "seconds": round(CLOCK() - start, 6)}

_texts = [ex["text"] for ex in EXAMPLES] if TEXTS is None else TEXTS
print("\x1eBOARD" + _json.dumps({
    "examples": EXAMPLES, "labels": LABELS, "kinds": KINDS,
    "candidates": [{k: c[k] for k in ("name", "price", "hosted", "context")} for c in CANDIDATES],
    "answers": {t: {c["name"]: _ask(c, t) for c in CANDIDATES} for t in _texts},
}, ensure_ascii=False))
`;

let libraries;
function loadLibraries() {
  libraries ??= Promise.all(['llm', 'model_choice'].map(async (name) => {
    const r = await fetch(new URL(`../code/_lib/${name}.py`, import.meta.url), { cache: 'no-cache' });
    if (!r.ok) throw new Error(`The supplied code ${name}.py could not be loaded.`);
    return { label: `supplied ${name}.py`, code: await r.text() };
  }));
  libraries.catch(() => { libraries = null; });
  return libraries;
}

/** texts: a list, or null for the lesson's own twenty. No key is passed: the third candidate is always the stand-in. */
async function runCandidates(texts, onStatus) {
  const [LA, libs] = await Promise.all([getLA(), loadLibraries()]);
  const result = await LA.py.run(HARNESS, {
    setup: [...libs, { label: 'the texts', code: `import json\nTEXTS = json.loads(${JSON.stringify(JSON.stringify(texts))})` }],
    onStatus,
  });
  if (result.stopped) throw new Error('Python was stopped before the candidates answered.');
  const json = result.stdout.split(MARK)[1];
  if (!json) throw new Error(result.error?.message || 'Python gave no answer.');
  return JSON.parse(json);
}

/* ---------- counting and deciding ---------- */

// The hard limits, in the order of why_out in step 3.
const GATES = [
  { id: 'g-data', reason: 'sends data outside', fails: (row, s) => row.hosted && !s.dataMayLeave },
  { id: 'g-lang', reason: 'fails Hinglish', fails: (row, s) => row.hinglish < s.minHinglish },
  { id: 'g-time', reason: 'too slow', fails: (row, s) => row.slowest > s.maxSlowest },
  { id: 'g-context', reason: 'context too small', fails: (row, s) => row.context != null && row.context < s.needsContext },
];

function evaluate({ examples, answers, candidates, settings }) {
  const total = examples.length;
  const ofHinglish = examples.filter((ex) => ex.kind === 'hinglish').length;
  const s = { ...settings, minHinglish: Math.min(settings.minHinglish, ofHinglish) };
  const rows = candidates.map((c) => {
    const got = examples.map((ex) => answers[ex.text]?.[c.name]);
    const passes = examples.map((ex, i) => got[i]?.label === ex.label);
    const ran = got.filter(Boolean);
    const price = c.hosted ? s.price : c.price;
    const dollars = ran.reduce((sum, a) => sum + (a.input_tokens * price.input + a.output_tokens * price.output) / 1_000_000, 0);
    const row = {
      name: c.name, hosted: c.hosted, context: c.context, total, passes,
      got: got.map((a) => a?.label ?? null),
      passed: passes.filter(Boolean).length,
      hinglish: examples.filter((ex, i) => ex.kind === 'hinglish' && passes[i]).length,
      cost: dollars / total * 1000 + (s.own[c.name] ?? 0),
      slowest: Math.max(0, ...ran.map((a) => a.seconds)),
      mean: ran.reduce((sum, a) => sum + a.seconds, 0) / (ran.length || 1),
    };
    row.fallsAt = GATES.findIndex((g) => g.fails(row, s)); // the first gate that stops it, or -1
    row.reasons = GATES.filter((g) => g.fails(row, s)).map((g) => g.reason);
    if (!row.reasons.length && row.passed / total < s.bar / 100) {
      row.reasons = [`below the bar: ${row.passed}/${total}`];
      row.fallsAt = GATES.length;
    }
    return row;
  });
  const left = rows.filter((r) => !r.reasons.length);
  const winner = left.reduce((best, r) => (!best || r.cost < best.cost || (r.cost === best.cost && r.slowest < best.slowest) ? r : best), null);
  const tied = left.filter((r) => r !== winner && r.cost === winner.cost && r.slowest === winner.slowest);
  let needed = 0;
  while (needed / total < s.bar / 100) needed++;
  return { rows, left, winner, tied, total, ofHinglish, needed, settings: s };
}

/* ---------- <choice-board> ---------- */

const CSS = `
.part > choice-board { max-width: var(--wide); clear: right; }
choice-board { display: block; scroll-margin-top: 5rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
choice-board :is(p, table, ol, fieldset) { margin: 0; }
choice-board section { padding: var(--box); }
choice-board section + section { border-top: 1px solid var(--line); }
choice-board .cb-h { margin: 0 0 .9rem; font-size: 1.0625rem; }
choice-board .cb-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
choice-board .cb-wait { min-height: 11rem; }
choice-board .cb-verdict { margin: .9rem 0 .5rem; }
choice-board .cb-result :is(th, td) { padding: .5rem 1rem .5rem 0; }
choice-board .cb-result tbody th { color: var(--text); }
choice-board .cb-result .n { text-align: right; white-space: nowrap; }
choice-board .cb-win { color: var(--accent); font-weight: 600; }
choice-board .cb-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem 2.5rem; align-items: start; }
choice-board :is(label, legend) { display: block; padding: 0; margin-bottom: .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
choice-board output { color: var(--text); font-variant-numeric: tabular-nums; }
choice-board fieldset { min-width: 0; padding: 0; border: 0; }
choice-board input[type=range] { width: 100%; height: 2rem; margin: 0; }
choice-board input[type=number] { width: 100%; font-variant-numeric: tabular-nums; }
choice-board .cb-check { display: flex; align-items: center; gap: .65rem; min-height: 2.75rem; margin: 0; color: var(--text); font-size: .9375rem; cursor: pointer; }
choice-board .cb-check input { flex: none; width: 1.125rem; height: 1.125rem; margin: 0; }
choice-board .cb-full { grid-column: 1 / -1; }
choice-board .cb-pair { display: grid; grid-template-columns: 1fr 1fr; gap: .75rem; max-width: 24rem; }
choice-board .cb-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem .75rem; }
choice-board .cb-top { justify-content: space-between; margin-bottom: .9rem; }
choice-board .cb-top .cb-h { margin: 0; }
choice-board :is(.cb-pair, .cb-row) + :is(.cb-note, .cb-row) { margin-top: .5rem; }
choice-board .cb-score { margin-bottom: .75rem; font-size: .9375rem; font-variant-numeric: tabular-nums; }
choice-board .cb-list { max-height: 27rem; overflow-y: auto; padding: 0; border-block: 1px solid var(--line); list-style: none; scrollbar-width: thin; }
choice-board .cb-line { display: grid; grid-template-columns: 1.6rem minmax(0, 1fr) 6.75rem 7.25rem repeat(3, 5.1rem) 5rem; gap: .5rem; align-items: center; padding: .4rem .25rem .4rem 0; }
choice-board li.cb-line { margin: 0; border-top: 1px solid var(--line); }
choice-board li.cb-line:first-child { border-top: 0; }
choice-board .cb-line select { width: 100%; min-width: 0; padding-inline: .5rem; font-size: .875rem; }
choice-board .cb-line .cb-text { field-sizing: content; width: 100%; min-height: 2.5rem; margin: 0; padding: .5rem; font-size: .875rem; line-height: 1.4; resize: none; }
choice-board .cb-line .btn { min-height: 2.25rem; font-size: .875rem; }
choice-board .cb-heads { color: var(--muted); font-size: .8125rem; }
choice-board .cb-n { color: var(--muted); font-size: .8125rem; text-align: right; font-variant-numeric: tabular-nums; }
choice-board .cb-mark { font-size: .8125rem; white-space: nowrap; }
choice-board .cb-mark.ok { color: var(--ok); }
choice-board .cb-mark.bad { color: var(--bad); }
choice-board .cb-mark b { display: none; color: var(--muted); font-weight: 400; }
choice-board .cb-unrun { grid-column: span 3; color: var(--muted); font-size: .8125rem; }
choice-board .cb-tools { margin-top: .9rem; }
choice-board .cb-status:empty { display: none; }
@container (max-width: 760px) {
  choice-board .cb-fields { grid-template-columns: minmax(0, 1fr); }
  choice-board .cb-heads { display: none; }
  choice-board .cb-line { grid-template-columns: 1.4rem repeat(6, minmax(0, 1fr)); gap: .45rem; padding-block: .75rem; }
  choice-board .cb-text { grid-column: 2 / -1; }
  choice-board .cb-label { grid-column: 2 / span 3; }
  choice-board .cb-kind { grid-column: span 3; }
  choice-board .cb-mark { grid-column: span 2; }
  choice-board .cb-kind + .cb-mark { grid-column: 2 / span 2; }
  choice-board .cb-mark b { display: block; }
  choice-board .cb-unrun { grid-column: 2 / -1; }
  choice-board .cb-line .btn { grid-column: 2 / -1; justify-self: start; padding-left: 0; }
}
@container (max-width: 560px) {
  choice-board .cb-result { font-size: .875rem; }
  choice-board .cb-result tr { display: grid; grid-template-columns: 1.25fr 1fr 1.35fr 1fr 1fr; border-bottom: 1px solid var(--line); }
  choice-board .cb-result :is(th, td) { padding: .5rem .3rem .3rem 0; border: 0; }
  choice-board .cb-result .status { grid-column: 1 / -1; padding: 0 0 .55rem; }
  choice-board .cb-result thead .status { display: none; }
}
.cm-plain { fill: #6f6d66; } .cm-negation { fill: #8d7fa8; } .cm-hinglish { fill: #5f94a3; } .cm-two { fill: #a08a5f; }
.cm-bad { fill: var(--bad); }
.cm-x { fill: none; stroke: #17130a; stroke-width: 1.75; stroke-linecap: round; }
.cm-track { fill: #2b2b2e; } .cm-time { fill: var(--text); } .cm-mean { stroke: var(--bg); stroke-width: 2; }
.cm-limit { stroke: var(--text); stroke-width: 1.5; stroke-dasharray: 3 2; }
.ft.cm-why { fill: var(--bad); }`;
if (!document.getElementById('choice-board-css')) document.head.append(h('style', { id: 'choice-board-css' }, CSS));

class ChoiceBoard extends HTMLElement {
  connectedCallback() {
    if (this.body) return;
    this.uid = `cb-${Math.random().toString(36).slice(2, 8)}`;
    this.answers = {}; // text -> {candidate: {label, input_tokens, output_tokens, seconds}}
    this.status = h('p', { class: 'cb-note cb-status', role: 'status' });
    this.body = h('div');
    this.append(this.body);
    this.waiting('The three candidates sort the messages when you reach this board.');
    // Python starts when the reader is about to see the board, not when the page opens.
    this.io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { this.io.disconnect(); this.start(); } }, { rootMargin: '400px' });
    this.io.observe(this);
  }

  disconnectedCallback() { queueMicrotask(() => { if (!this.isConnected) this.io?.disconnect(); }); }

  waiting(text, again) {
    this.status.textContent = text;
    this.body.replaceChildren(h('section', { class: 'cb-wait', 'aria-label': 'Decision board' }, h('h4', { class: 'cb-h' }, 'Decision board'), this.status,
      again ? h('p', { class: 'cb-tools' }, h('button', { type: 'button', class: 'btn', onclick: () => this.start() }, 'Try again')) : ''));
  }

  say(s) {
    this.status.textContent = s.startsWith('Waiting') ? s : s === 'Running…' ? 'The candidates are sorting the messages…' : 'Starting Python. The first time takes a few seconds…';
  }

  /** The first run: the lesson's own messages, straight from the Python file. */
  async start() {
    this.waiting('');
    this.say('');
    try {
      const { answers, ...from } = await runCandidates(null, (s) => this.say(s));
      this.from = from;
      Object.assign(this.answers, answers);
    } catch (e) {
      this.waiting(`The candidates could not run. ${e.message}`, true);
      return;
    }
    this.status.textContent = '';
    this.reset();
    // Not a change by the reader: this event feeds the flow without ticking Play.
    this.dispatchEvent(new CustomEvent('flow:input', { detail: this.value }));
  }

  reset() {
    this.examples = copy(this.from.examples);
    this.settings = { ...copy(SETTINGS), price: { ...this.from.candidates.find((c) => c.hosted).price } };
    this.build();
  }

  get value() {
    if (!this.examples) return JSON.stringify({ starting: true });
    const texts = new Set(this.examples.map((ex) => ex.text));
    return JSON.stringify({
      examples: this.examples, settings: this.settings, candidates: this.from.candidates, kinds: this.from.kinds,
      answers: Object.fromEntries(Object.entries(this.answers).filter(([t]) => texts.has(t))),
    });
  }

  emit() { this.dispatchEvent(new Event('input', { bubbles: true })); }
  get unrun() { return [...new Set(this.examples.map((ex) => ex.text).filter((t) => !blank(t) && !this.answers[t]))]; }
  get hinglishCount() { return this.examples.filter((ex) => ex.kind === 'hinglish').length; }

  /* ----- building ----- */

  build() {
    this.resultBody = h('tbody', { role: 'rowgroup' });
    this.verdict = h('p', { class: 'cb-verdict' });
    const heads = [['candidate'], ['passed', 'n'], ['$ per 1,000', 'n'], ['slowest', 'n'], ['mean', 'n'], ['status', 'status']];
    const result = h('section', { 'aria-label': 'Result' },
      h('h4', { class: 'cb-h' }, 'Result'),
      h('table', { class: 'cb-result', role: 'table' },
        h('thead', { role: 'rowgroup' }, h('tr', { role: 'row' }, ...heads.map(([t, c]) => h('th', { scope: 'col', role: 'columnheader', class: c }, t)))),
        this.resultBody),
      this.verdict,
      h('p', { class: 'cb-note' }, 'None of these is a language model, and no real model was run. stand-in: rules where a hosted model would go. Its tokens are estimated and its delays are simulated.'));

    this.score = h('p', { class: 'cb-score', 'aria-live': 'polite' });
    this.list = h('ol', { class: 'cb-list', tabindex: '0', 'aria-label': 'The messages, with the queue a person chose and what each candidate answered' });
    this.addButton = h('button', { type: 'button', class: 'btn', onclick: () => this.addMessage() }, 'Add a message');
    this.runButton = h('button', { type: 'button', class: 'btn', onclick: () => this.run() }, 'Run the candidates');
    const messages = h('section', { 'aria-label': 'Messages' },
      h('h4', { class: 'cb-h' }, 'Messages'), this.score,
      h('div', { class: 'cb-line cb-heads', 'aria-hidden': 'true' }, ...['', 'message', 'label', 'kind', ...this.from.candidates.map((c) => c.name), ''].map((t) => h('span', {}, t))),
      this.list,
      h('div', { class: 'cb-row cb-tools' }, this.addButton, this.runButton, this.status));
    this.lines = [];
    this.examples.forEach((ex) => this.addLine(ex));
    this.body.replaceChildren(result, this.buildSettings(), messages);
    this.draw();
  }

  buildSettings() {
    const s = this.settings;
    const id = (name) => `${this.uid}-${name}`;
    /** What is shown is what is used: an empty or odd entry goes back to the last good value on leaving the field. */
    const number = (name, get, set, { step = 'any', whole = false } = {}) => {
      const field = h('input', { type: 'number', id: id(name), min: 0, max: 1e9, step, value: get(), inputmode: whole ? 'numeric' : 'decimal' });
      field.sync = () => { field.value = get(); };
      field.addEventListener('input', () => {
        const v = Number(field.value);
        if (field.value === '' || !Number.isFinite(v) || v < 0) return;
        set(Math.min(Number(field.max), whole ? Math.trunc(v) : v));
        this.draw();
      });
      field.addEventListener('change', field.sync);
      return field;
    };
    const labelled = (name, text, control) => h('div', {}, h('label', { for: id(name) }, ...[].concat(text)), control);
    const note = (text) => h('p', { class: 'cb-note' }, text);

    this.barShown = h('output', { for: id('bar') });
    this.barField = h('input', { type: 'range', id: id('bar'), min: 0, max: 100, step: 5, value: s.bar, oninput: () => { s.bar = Number(this.barField.value); this.draw(); } });
    this.hinglishField = number('hinglish', () => Math.min(s.minHinglish, this.hinglishCount), (v) => { s.minHinglish = v; }, { step: 1, whole: true });
    const leave = h('input', { type: 'checkbox', checked: s.dataMayLeave, oninput: () => { s.dataMayLeave = leave.checked; this.draw(); } });
    const priceIn = number('in', () => s.price.input, (v) => { s.price.input = v; });
    const priceOut = number('out', () => s.price.output, (v) => { s.price.output = v; });
    this.priceNote = note('');
    const own = this.from.candidates.filter((c) => !c.hosted).map((c) =>
      labelled(`own-${c.name}`, c.name, number(`own-${c.name}`, () => s.own[c.name] ?? 0, (v) => { s.own[c.name] = v; })));
    const priceButtons = PRICES.map((p) => h('button', { type: 'button', class: 'btn', onclick: () => {
      s.price = { input: p.input, output: p.output };
      priceIn.sync();
      priceOut.sync();
      this.draw();
      this.emit();
    } }, p.button));
    const resetButton = h('button', { type: 'button', class: 'btn cb-reset', onclick: () => {
      this.reset();
      this.querySelector('.cb-reset').focus({ preventScroll: true });
      this.emit();
    } }, 'Reset');

    return h('section', { 'aria-label': 'Limits, bar and prices' },
      h('div', { class: 'cb-row cb-top' }, h('h4', { class: 'cb-h' }, 'Limits, bar and prices'), resetButton),
      h('div', { class: 'cb-fields' },
        labelled('bar', ['quality bar: ', this.barShown], this.barField),
        labelled('hinglish', 'Hinglish messages that must pass', this.hinglishField),
        labelled('slowest', 'slowest call allowed (seconds)', number('slowest', () => s.maxSlowest, (v) => { s.maxSlowest = v; }, { step: 0.5 })),
        labelled('context', 'tokens the longest input needs', number('context', () => s.needsContext, (v) => { s.needsContext = v; }, { whole: true })),
        h('label', { class: 'cb-check cb-full' }, leave, 'customer text may leave our servers'),
        h('fieldset', {}, h('legend', {}, 'stand-in price, $ per million tokens'),
          h('div', { class: 'cb-pair' }, labelled('in', 'input', priceIn), labelled('out', 'output', priceOut)),
          h('div', { class: 'cb-row' }, ...priceButtons), this.priceNote),
        h('fieldset', {}, h('legend', {}, 'own-server cost, $ per 1,000 calls'),
          h('div', { class: 'cb-pair' }, ...own), note('Running your own code is not free. Put your estimate here.'))));
  }

  addLine(ex) {
    const select = (options, key, cls) => {
      const n = h('select', { class: cls, oninput: () => { ex[key] = n.value; this.draw(); } }, ...options.map((o) => h('option', { value: o }, o)));
      n.value = ex[key];
      return n;
    };
    const number = h('span', { class: 'cb-n' });
    // A textarea, so that a long message wraps and can be read whole. It still holds one line: Enter runs.
    const text = h('textarea', { class: 'cb-text', rows: 2, maxlength: 300, autocomplete: 'off',
      oninput: () => { ex.text = text.value.replace(/\s*\n\s*/g, ' '); this.draw(); },
      onchange: () => { text.value = ex.text; },
      onkeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); this.run(); } } });
    text.value = ex.text;
    const label = select(this.from.labels, 'label', 'cb-label');
    const kind = select(this.from.kinds, 'kind', 'cb-kind');
    const remove = h('button', { type: 'button', class: 'btn ghost', onclick: () => this.removeLine(ex) }, 'Remove');
    const row = h('li', { class: 'cb-line' }, number, text, label, kind, remove);
    this.lines.push({ ex, row, number, text, label, kind, remove, marks: [] });
    this.list.append(row);
  }

  addMessage() {
    const ex = { text: '', label: 'other', kind: 'plain' };
    this.examples.push(ex);
    this.addLine(ex);
    this.draw();
    this.list.scrollTop = this.list.scrollHeight;
    this.lines.at(-1).text.focus({ preventScroll: true });
    this.emit();
  }

  removeLine(ex) {
    if (this.examples.length <= MIN_MESSAGES) return;
    const i = this.examples.indexOf(ex);
    this.examples.splice(i, 1);
    this.lines.splice(i, 1)[0].row.remove();
    this.draw();
    const next = this.lines[Math.min(i, this.lines.length - 1)];
    (next.remove.disabled ? this.addButton : next.remove).focus({ preventScroll: true });
    this.emit();
  }

  async run() {
    const texts = this.unrun;
    if (this.busy || !texts.length) return;
    this.busy = true;
    this.draw();
    let problem = '';
    try {
      Object.assign(this.answers, (await runCandidates(texts, (s) => this.say(s))).answers);
    } catch (e) { problem = `The candidates could not run. ${e.message} Press the button to try again.`; }
    this.busy = false;
    this.status.textContent = problem || `Done: ${count(texts.length, 'message')} sorted by all three.`;
    this.draw();
    this.emit();
  }

  /* ----- drawing ----- */

  draw() {
    const now = evaluate({ examples: this.examples, answers: this.answers, candidates: this.from.candidates, settings: this.settings });
    const { rows, winner, tied, total } = now;

    this.resultBody.replaceChildren(...rows.map((r) => h('tr', { role: 'row' },
      h('th', { scope: 'row', role: 'rowheader' }, r.name),
      ...[`${r.passed}/${total}`, usd(r.cost), secs(r.slowest), secs(r.mean)].map((t) => h('td', { class: 'n', role: 'cell' }, t)),
      h('td', { role: 'cell', class: `status${r === winner ? ' cb-win' : ''}` }, r === winner ? 'winner' : r.reasons.length ? `out: ${r.reasons.join(', ')}` : 'still in'))));
    this.verdict.textContent = !winner ? 'No candidate passes. That is a result: improve a candidate, find another, or change a limit knowingly.'
      : `Winner: ${winner.name}. Cheapest of the candidates that pass every limit and the bar.${tied.length ? ' Tie on cost and speed: the first listed wins.' : ''}`;
    const score = `${winner ? `Winner: ${winner.name}` : 'No winner'} · ${rows.map((r) => `${r.name} ${r.passed}/${total}`).join(' · ')}`;
    if (this.score.textContent !== score) this.score.textContent = score;

    this.barShown.textContent = `${this.settings.bar}% = ${now.needed} of ${total}`;
    this.barField.setAttribute('aria-valuetext', this.barShown.textContent);
    this.hinglishField.max = now.ofHinglish;
    if (document.activeElement !== this.hinglishField) this.hinglishField.sync();
    const { price } = this.settings;
    const known = PRICES.find((p) => p.input === price.input && p.output === price.output);
    this.priceNote.textContent = `${known ? `${known.label}. ` : ''}A price changes the cost column only. The answers are still the stand-in’s.`;

    this.lines.forEach((line, i) => {
      const { ex, row, number, text, label, kind, remove } = line;
      number.textContent = i + 1;
      text.setAttribute('aria-label', `Message ${i + 1}`);
      label.setAttribute('aria-label', `Label of message ${i + 1}`);
      kind.setAttribute('aria-label', `Kind of message ${i + 1}`);
      remove.setAttribute('aria-label', `Remove message ${i + 1}`);
      remove.disabled = this.examples.length <= MIN_MESSAGES;
      line.marks.forEach((m) => m.remove());
      line.marks = blank(ex.text) ? [h('span', { class: 'cb-unrun' }, 'Write the message first.')]
        : !this.answers[ex.text] ? [h('span', { class: 'cb-unrun' }, 'not run')]
          : rows.map((r) => h('span', {
            class: `cb-mark ${r.passes[i] ? 'ok' : 'bad'}`, role: 'img',
            'aria-label': r.passes[i] ? `${r.name}: right` : `${r.name}: wrong, answered ${r.got[i]}`,
          }, h('b', {}, r.name), r.passes[i] ? '✓' : `✗ ${r.got[i]}`));
      line.marks.forEach((m) => row.insertBefore(m, remove));
    });
    this.addButton.disabled = this.examples.length >= MAX_MESSAGES;
    this.runButton.disabled = !!this.busy || !this.unrun.length;
  }
}

/* ---------- flow: choose-model ---------- */

const KIND_CLASS = { plain: 'cm-plain', negation: 'cm-negation', hinglish: 'cm-hinglish', 'two issues': 'cm-two' };
const kindName = (kind) => (kind === 'hinglish' ? 'Hinglish' : kind);
const CHIP = { rules: 'c-rules', bayes: 'c-bayes', 'stand-in': 'c-standin' };
const TIME = 2; // the latency gate
const BAR = GATES.length; // the place after the four gates
const WIN = BAR + 1;

/** Words broken into lines of at most n letters, for the narrow drawing. */
const wrap = (s, n) => s.split(' ').reduce((lines, w) => {
  if (lines.length && `${lines.at(-1)} ${w}`.length <= n) lines[lines.length - 1] += ` ${w}`; else lines.push(w);
  return lines;
}, []);

function chooseFlow(input) {
  const state = JSON.parse(input ?? '{"starting": true}');
  const wait = (text) => { throw Object.assign(new Error(text), { notReady: true }); };
  if (state.starting) wait('This starts when the three candidates on the board have sorted the messages.');
  const { examples, answers, kinds } = state;
  if (examples.some((ex) => !answers[ex.text])) wait('Press Run the candidates on the board first.');

  const { rows, left, total, winner, tied, needed, ofHinglish, settings: s } = evaluate(state);
  const names = (list) => and(list.map((r) => r.name));
  const inBefore = (stage) => rows.filter((r) => r.fallsAt < 0 || r.fallsAt >= stage);
  const reasonAt = (r) => (r.fallsAt === BAR ? r.reasons[0] : GATES[r.fallsAt].reason);
  const usedKinds = kinds.filter((k) => examples.some((ex) => ex.kind === k));

  /* ----- the first frame: messages and three lanes ----- */

  // shown: how many candidates have answered.
  const lanes = (shown) => (layer, api) => {
    const { narrow } = api;
    const perRow = narrow ? 20 : total;
    const step = narrow ? 17 : Math.min(22, 440 / total);
    const size = step - 4;
    const deep = Math.ceil(total / perRow);
    const x0 = narrow ? 10 : 130;
    const at = (i, y) => ({ x: x0 + (i % perRow) * step, y: y + Math.floor(i / perRow) * step });
    const square = (id, k, p, kind, bad, unseen) => {
      const g = api.g({ 'data-id': id, 'data-k': k, opacity: unseen ? 0 : null });
      g.append(api.h('rect', { x: p.x, y: p.y, width: size, height: size, rx: 3, class: bad ? 'cm-bad' : KIND_CLASS[kind] }));
      if (!bad) return;
      const [a, b] = [size * 0.28, size * 0.72];
      g.append(api.h('path', { class: 'cm-x', d: `M ${p.x + a} ${p.y + a} L ${p.x + b} ${p.y + b} M ${p.x + b} ${p.y + a} L ${p.x + a} ${p.y + b}` }));
    };

    const top = 28;
    api.text('messages', 10, narrow ? 16 : top + size - 3, count(total, 'message'), { muted: true });
    examples.forEach((ex, i) => square(`m${i + 1}`, `m${i + 1}`, at(i, top), ex.kind));
    const legend = top + deep * step + 8;
    usedKinds.forEach((kind, i) => {
      const x = narrow ? 10 + (i % 2) * 130 : x0 + i * 110;
      const y = legend + (narrow ? Math.floor(i / 2) * 22 : 0);
      api.h('rect', { x, y, width: 12, height: 12, rx: 3, class: KIND_CLASS[kind] });
      api.text(`kind-${i}`, x + 18, y + 11, kindName(kind), { muted: true });
    });

    const first = legend + (narrow ? 58 : 38);
    const laneH = narrow ? 36 + deep * step + 44 : 54; // about as tall as the gates, so the box does not look empty
    rows.forEach((r, j) => {
      const y = first + j * laneH;
      if (j < shown) {
        api.box(CHIP[r.name], 10, y, narrow ? 84 : 104, narrow ? 28 : 36, r.name, { on: j === shown - 1 });
        const cost = `${usd(r.cost)}, ${secs(r.slowest)}`;
        if (narrow) api.text(`n-${r.name}`, 350, y + 19, `${r.passed}/${total} · ${cost}`, { anchor: 'end' });
        else {
          api.text(`n-${r.name}`, 590, y + 15, `${r.passed}/${total} pass`);
          api.text(`cost-${r.name}`, 590, y + 34, cost, { muted: true });
        }
        const lane = narrow ? y + 36 : y + (36 - size) / 2;
        examples.forEach((ex, i) => square(`${r.name}-${i + 1}`, r.passes[i] ? null : `${r.name}-${i + 1}`, at(i, lane), ex.kind, !r.passes[i]));
      } else if (j === shown) { // unseen on top of the messages, ready to travel down
        examples.forEach((ex, i) => square(`${r.name}-${i + 1}`, null, at(i, top), ex.kind, false, true));
      }
    });
  };

  /* ----- the second frame: gates, bar, winner ----- */

  const boxes = [
    ['g-data', '1. data', s.dataMayLeave ? 'may leave' : 'must stay'],
    ['g-lang', '2. language', `${s.minHinglish} of ${ofHinglish} pass`],
    ['g-time', '3. latency', `up to ${num(s.maxSlowest)} s`],
    ['g-context', '4. context', num(s.needsContext)],
    ['g-bar', 'the bar', `${needed} of ${total}`],
    ['win', 'winner', null],
  ];
  const scale = Math.max(s.maxSlowest, ...rows.map((r) => r.slowest)) * 1.12 || 1;

  const gates = (stage) => (layer, api) => {
    const { narrow } = api;
    const w = narrow ? 74 : 108;
    // Stages run left to right on a wide screen and top to bottom on a narrow one.
    const cell = (col, j) => (narrow ? { x: 122 + j * 80, y: 8 + col * 92 } : { x: 6 + col * 120, y: 76 + j * 84 });
    const under = (id, p, y, text, o) => (narrow ? wrap(text, 11) : [text]).forEach((t, i) => api.text(`${id}-${i}`, p.x + w / 2, p.y + y + i * 16, t, { anchor: 'middle', ...o }));
    boxes.forEach(([id, label, sub], col) => {
      const p = narrow ? { x: 4, y: 8 + col * 92 } : { x: 6 + col * 120, y: 10 };
      api.box(id, p.x, p.y, 108, 46, label, { sub: id === 'win' && stage === WIN ? winner?.name ?? 'nobody' : sub, on: col === stage, dim: col > stage });
    });

    rows.forEach((r, j) => {
      const fell = r.fallsAt >= 0 && r.fallsAt <= stage;
      const col = fell ? r.fallsAt : stage === WIN && r !== winner ? BAR : stage;
      const p = cell(col, j);
      const timing = stage === TIME;
      api.box(CHIP[r.name], p.x, p.y, w, 40, r.name, { sub: `${r.passed}/${total}`, dim: fell, on: stage === WIN && r === winner });
      if (fell && !(timing && col === TIME)) under(`why-${r.name}`, p, 57, reasonAt(r), { cls: 'cm-why' });
      else if (stage === WIN && r !== winner) under(`why-${r.name}`, p, 57, r.cost > winner.cost ? 'costs more' : r.slowest > winner.slowest ? 'slower' : 'tie, listed later', { muted: true });
      if (!timing) return;
      // The slowest call and the mean, against the limit.
      const late = fell && col !== TIME; // already out, shown for comparison
      const over = r.slowest > s.maxSlowest;
      const q = cell(TIME, j);
      const x = (v) => q.x + (v / scale) * w;
      const g = api.g({ 'data-id': `time-${r.name}`, opacity: late ? 0.55 : null });
      g.append(
        api.h('rect', { x: q.x, y: q.y + 44, width: w, height: 7, rx: 2, class: 'cm-track' }),
        api.h('rect', { x: q.x, y: q.y + 44, width: Math.max(2, x(r.slowest) - q.x), height: 7, rx: 2, class: over ? 'cm-bad' : 'cm-time' }),
        api.h('path', { d: `M ${x(s.maxSlowest)} ${q.y + 41} V ${q.y + 54}`, class: 'cm-limit' }));
      if (r.mean > 0) g.append(api.h('path', { d: `M ${x(r.mean)} ${q.y + 44} V ${q.y + 51}`, class: 'cm-mean' }));
      under(`secs-${r.name}`, q, 68, `${over ? (late ? 'also fails: ' : 'too slow: ') : ''}${secs(r.slowest)}`, over ? { cls: 'cm-why' } : { muted: true });
    });
  };

  /* ----- the steps ----- */

  // What a reader may open on a candidate at this stage. Nothing about a later stage.
  const facts = (r, stage) => ({
    candidate: r.name, passed: `${r.passed} of ${total}`, dollars_per_1000: Number(r.cost.toFixed(4)), slowest_s: r.slowest, mean_s: Number(r.mean.toFixed(2)),
    ...(r.fallsAt >= 0 && r.fallsAt <= stage ? { out: reasonAt(r) } : {}),
  });
  const chips = (stage) => Object.fromEntries(rows.map((r) => [CHIP[r.name], facts(r, stage)]));
  const each = (fn) => Object.fromEntries(rows.map((r) => [r.name, fn(r)]));
  const dropped = (stage) => {
    const list = rows.filter((r) => r.fallsAt === stage);
    if (list.length) return list.length === 1 ? `one drops out: ${list[0].name}` : `${names(list)} drop out`;
    return inBefore(stage).length ? 'nobody drops out' : 'nobody is left to test';
  };
  /** Candidate names stay in lower case, as on the board. */
  const sentence = (text) => `${/^(nobody|one) /.test(text) ? capital(text) : text}.`;

  const steps = [{
    caption: `${count(total, 'message')}, each with the queue a person chose.`,
    why: 'The colour is the kind of message. No candidate sees the kind.',
    render: lanes(0),
    data: Object.fromEntries(examples.map((ex, i) => [`m${i + 1}`, { text: ex.text, label: ex.label, kind: ex.kind }])),
  }];
  rows.forEach((r, j) => {
    const failures = total - r.passed;
    const misses = usedKinds.map((k) => [examples.filter((ex, i) => ex.kind === k && !r.passes[i]).length, k === 'two issues' ? 'with two issues' : kindName(k)]).filter(([n]) => n).map(([n, k]) => `${n} ${k}`);
    const wrong = rows.slice(0, j + 1).flatMap((q) => examples.map((ex, i) => [`${q.name}-${i + 1}`, { text: ex.text, wanted: ex.label, got: q.got[i] }]).filter((_, i) => !q.passes[i]));
    steps.push({
      caption: `${r.name} answers all ${total}: ${r.passed} pass.${r.hosted ? ` It costs ${usd(r.cost)} per 1,000 and its slowest call took ${secs(r.slowest)}.` : ''}`,
      why: `${failures ? `The ${failures === 1 ? 'failure' : `${failures} failures`}: ${misses.join(', ')}.` : 'No failures.'}${r.hosted ? ' Estimated tokens at the price you set. Simulated delays.' : ''}`,
      render: lanes(j + 1),
      data: { ...Object.fromEntries(rows.slice(0, j + 1).map((q) => [CHIP[q.name], facts(q, -1)])), ...Object.fromEntries(wrong) },
    });
  });

  steps.push({
    caption: 'Gate 1, the data rule: may customer text leave your servers?',
    why: s.dataMayLeave ? 'You said yes, so nobody drops out.' : `You said no: ${dropped(0)}.`,
    render: gates(0),
    data: { ...chips(0), 'g-data': { customer_text_may_leave: s.dataMayLeave } },
  });

  const before = inBefore(1);
  const after = inBefore(2);
  const setName = (list) => (!list.length ? 'none' : list.length === rows.length ? 'all three' : list.length === 1 ? `only ${list[0].name}` : names(list));
  let ask;
  if (before.length && s.minHinglish > 0) {
    const [a, b] = before;
    const choices = [[before, [b], [a, b], []], [before, [a], [b], []], [before, []]][3 - before.length].map(setName);
    if (!choices.includes(setName(after))) choices[2] = setName(after);
    ask = {
      q: `Gate 2: at least ${s.minHinglish} of the ${ofHinglish} Hinglish messages must pass. Which candidates are still in after it?`,
      choices, accept: [setName(after)],
      reveal: `${and(rows.map((r) => `${r.name} passed ${r.hinglish} of ${ofHinglish}`))}.`,
    };
  }
  steps.push({
    caption: `Gate 2, language: ${dropped(1)}.`,
    why: s.minHinglish > 0 ? `At least ${s.minHinglish} of ${ofHinglish} Hinglish messages must pass.` : 'You ask for no Hinglish message to pass, so this gate stops nobody.',
    ask,
    render: gates(1),
    data: { ...chips(1), 'g-lang': { must_pass: s.minHinglish, passed: each((r) => `${r.hinglish} of ${ofHinglish}`) } },
  });
  steps.push({
    caption: `Gate 3, latency: the slowest call may take ${num(s.maxSlowest)} s. ${sentence(dropped(TIME))}`,
    why: 'Bar: the slowest call. Notch in the bar: the mean. Dashed line: your limit.',
    render: gates(TIME),
    data: { ...chips(TIME), 'g-time': { limit_s: s.maxSlowest, slowest_s: each((r) => r.slowest), mean_s: each((r) => Number(r.mean.toFixed(2))) } },
  });
  steps.push({
    caption: `Gate 4, context: the longest input needs ${count(s.needsContext, 'token')}. ${sentence(dropped(3))}`,
    why: 'rules and bayes have no such limit. The stand-in has the limit of the hosted model it stands for.',
    render: gates(3),
    data: { ...chips(3), 'g-context': { needed: s.needsContext, holds: each((r) => r.context ?? 'no limit') } },
  });
  steps.push({
    caption: `The bar: ${s.bar}% is ${needed} of ${total}. ${sentence(dropped(BAR))}`,
    render: gates(BAR),
    data: { ...chips(BAR), 'g-bar': { bar: `${s.bar}%`, needed: `${needed} of ${total}` } },
  });
  const costs = and(left.map((r) => `${r.name} ${usd(r.cost)}`));
  const reveal = !winner ? 'Nobody: no candidate passes every limit and the bar.'
    : left.length === 1 ? `${winner.name}: it is the only candidate left. With more than one left, the cheapest wins, then the fastest.`
      : `${winner.name}. Cost per 1,000 messages: ${costs}. ${tied.length ? 'The best of them tie on cost and on speed, so the first listed wins.'
        : left.some((r) => r !== winner && r.cost === winner.cost) ? 'On equal cost, the fastest wins.' : 'The cheapest wins.'}`;
  const out = rows.filter((r) => r.reasons.length);
  steps.push({
    caption: winner ? `Winner: ${winner.name}.` : 'No winner. No candidate passes every limit and the bar.',
    why: out.map((r) => `${r.name}: ${r.reasons.join(', ')}.`).join(' ') || 'Every candidate passed the limits and the bar. Cost and speed decided.',
    ask: { q: 'Who wins?', choices: [...rows.map((r) => r.name), 'nobody'], accept: [winner?.name ?? 'nobody'], reveal },
    render: gates(WIN),
    data: { ...chips(WIN), win: { winner: winner?.name ?? null, out: Object.fromEntries(out.map((r) => [r.name, r.reasons])) } },
  });
  return { height: 300, steps };
}

if (!customElements.get('choice-board')) customElements.define('choice-board', ChoiceBoard);
window.LA.flows.register('choose-model', chooseFlow);
