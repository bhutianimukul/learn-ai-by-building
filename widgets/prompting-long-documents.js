// "Prompting 4: long documents" lesson: the <position-lab> and the flow "moving-note".
// The notes and the replies come from code/_lib/long_runs.py, which holds RECORDINGS of two small models. The marks,
// the counts and "copied from" are computed by that file's own functions, in the page's Python: nothing here stores a
// reply or a result, so the box and the lesson's cells cannot disagree. No model runs here.
import { getLA } from '../js/py/client.js';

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

/* ---------- the recordings and their scores, in Python ---------- */

const MARK = '\u001eLAB';
// Python's output is cut at 200,000 characters, and many replies repeat, so each different text is sent once.
const HARNESS = String.raw`
import json as _json
_texts = {}
def _row(runs, key, qid, p):
    text = reply(key, qid, p, runs)
    return [_texts.setdefault(text, len(_texts)), has(BY_ID[qid]["answer"], text), source_of(text, ids_in(key, qid, p))]
def _pack():
    keys = [k for k in POSITIONS if k not in ("closed", "oracle")]
    both = {"small": RUNS, "large": RUNS_17}
    runs = {m: {k: {q: [_row(r, k, q, p) for p in POSITIONS[k]] for q in IDS} for k in keys} for m, r in both.items()}
    return {
        "models": {"small": MODEL, "large": MODEL_17}, "notes": NOTES, "end": END, "tokens": TOKENS_IN,
        "places": {k: POSITIONS[k] for k in keys}, "others": {q: others(q) for q in IDS}, "cut": CUT_17,
        "runs": runs, "texts": list(_texts),
        "right": {m: {k: [recall(k, p, r) for p in POSITIONS[k]] for k in keys} for m, r in both.items()},
    }
print("\x1eLAB" + _json.dumps(_pack(), ensure_ascii=False))
`;

let tape = null; // the recordings with their scores, once Python has made them

async function readTape(onStatus) {
  const [LA, code] = await Promise.all([getLA(), fetch(new URL('../code/_lib/long_runs.py', import.meta.url), { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error('The recording could not be loaded.');
    return r.text();
  })]);
  const result = await LA.py.run(HARNESS, { setup: [{ label: 'supplied long_runs.py', code }], onStatus });
  if (result.stopped) throw new Error('Python was stopped before it had scored the replies.');
  const json = result.stdout.split(MARK)[1];
  if (!json) throw new Error(result.error?.message || 'Python gave no answer.');
  return JSON.parse(json);
}
const pythonStatus = (s) => (s.startsWith('Waiting') ? s : s === 'Running…' ? 'Scoring the replies…' : 'Starting Python. The first time takes a few seconds…');

/* ---------- which model, which machine ---------- */

// From the comments in long_runs.py. The larger model's layouts did not all get the same processor.
const PROCESSOR = {
  'plain-20': 'Intel Xeon 6973P-C', 'plain-5': 'Intel Xeon 6973P-C', 'qfirst-20': 'AMD EPYC 9V45',
  'both-20': 'AMD EPYC 9V45', 'tagged-20': 'AMD EPYC 9V45', 'quotes-20': 'AMD EPYC 9V74',
};
const MODELS = {
  small: { short: '135M', where: () => 'in a desktop browser', caveat: 'The 1.7B recording was made on other machines, so a small gap between the two models means nothing.' },
  large: { short: '1.7B', where: (key) => `on a GitHub test machine (CPU, ${PROCESSOR[key]})`,
    caveat: 'The 1.7B layouts ran on three kinds of processor, and the 135M recording on another machine. A gap of a few replies between layouts or models means nothing, so nothing here is ranked.' },
};
const LAYOUTS = {
  'plain-20': 'notes, then question', 'qfirst-20': 'question, then notes', 'both-20': 'question, notes, question again',
  'tagged-20': 'tags', 'quotes-20': 'tags + quote first', 'plain-5': '5 notes, then question',
};
const day = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const nth = (n) => `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n] ?? 'th'}`; // places here are 1, 3, 5, 10, 15, 20
const sum = (list) => list.reduce((a, b) => a + b, 0);

/* ---------- the prompt, rebuilt from its parts ---------- */

/** The ids of the k notes, with the note that answers `qid` at `place` (1 = first), as pick() in long_runs.py. */
function pick(others, qid, k, place) {
  const ids = others.slice(0, k - 1);
  ids.splice(place - 1, 0, qid);
  return ids;
}

/** The parts of one recorded prompt, top to bottom. Every `lead` and `text` joined is the exact message that was sent. */
function promptParts(data, key, qid, place) {
  const [layout, k] = key.split('-');
  const byId = Object.fromEntries(data.notes.map((n) => [n.id, n]));
  const tagged = layout === 'tagged' || layout === 'quotes';
  const ask = (end) => `Question: ${byId[qid].question}\n${data.end[end]}`;
  const parts = [];
  if (layout === 'qfirst' || layout === 'both') parts.push({ kind: 'question', lead: '', text: ask('below') });
  pick(data.others[qid], qid, Number(k), place).forEach((id, i) => {
    const { source, text } = byId[id];
    parts.push(tagged
      ? { kind: 'note', id, n: i + 1, lead: i ? '\n' : '<documents>\n', text: `<document index="${i + 1}">\n<source>${source}</source>\n<document_content>\n${text}\n</document_content>\n</document>` }
      : { kind: 'note', id, n: i + 1, lead: i ? '\n\n' : `${parts.length ? '\n\n' : ''}Notes from the team handbook:\n\n`, text });
  });
  if (layout !== 'qfirst') parts.push({ kind: 'question', lead: tagged ? '\n</documents>\n\n' : '\n\n', text: ask(tagged ? layout : 'plain') });
  return parts;
}

/** One recorded reply with its marks. */
function look(data, model, key, qid, place) {
  const [text, right, source] = data.runs[model][key][qid][data.places[key].indexOf(place)];
  const cut = model === 'large' && data.cut.some(([k, q, p]) => k === key && q === qid && p === place);
  return { reply: data.texts[text], right, source, cut };
}

/** Where to stand after a change of layout: first stays first, last stays last, anything else goes to the middle. */
function samePlace(from, to, place) {
  if (to.includes(place) && from.length === to.length) return place;
  if (place === from[0]) return to[0];
  return place === from.at(-1) ? to.at(-1) : to[(to.length - 1) / 2];
}

/* ---------- <position-lab> ---------- */

const CSS = `
.part > position-lab { max-width: var(--wide); clear: right; }
position-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
position-lab :is(p, fieldset, pre, ol) { margin: 0; }
position-lab section { min-width: 0; padding: var(--box); }
position-lab section + section { border-top: 1px solid var(--line); }
.part position-lab h4 { margin: 0 0 .5rem; }
position-lab .pl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
position-lab .pl-wait { min-height: 14rem; }
position-lab .pl-gap { margin-top: 1rem; }
position-lab fieldset { min-width: 0; margin-top: 1rem; padding: 0; border: 0; }
position-lab :is(legend, .pl-label) { display: block; margin: 0 0 .35rem; padding: 0; color: var(--muted); font-size: .875rem; line-height: 1.4; }
position-lab .pl-chips { display: flex; flex-wrap: wrap; gap: .4rem; }
position-lab input[type=radio] { position: absolute; opacity: 0; pointer-events: none; }
position-lab .pl-chips label { display: inline-flex; align-items: center; justify-content: center; min-width: 2.75rem; min-height: 2.5rem; padding: .3rem .75rem; border: 1px solid var(--control); border-radius: 8px; color: var(--muted); font-size: .875rem; line-height: 1.3; cursor: pointer; }
position-lab .pl-chips label:hover { border-color: var(--text); }
position-lab .pl-chips label:has(:checked) { border-color: var(--text); background: #2e2e32; color: var(--text); font-weight: 600; }
position-lab label:has(:focus-visible) { outline: 2px solid var(--text); outline-offset: 2px; }
position-lab .pl-question { margin-top: .6rem; line-height: 1.5; }
position-lab .pl-pair { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 22rem); padding: 0; }
position-lab .pl-pair > div { min-width: 0; padding: var(--box); }
position-lab .pl-pair > div + div { border-left: 1px solid var(--line); }
position-lab pre { padding: .75rem .8rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .8125rem/1.6 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
position-lab .pl-reply { min-height: 7rem; margin: .6rem 0; }
position-lab .pl-mark { font-weight: 600; }
position-lab .ok { color: var(--ok); }
position-lab .bad { color: var(--bad); }
position-lab .pl-stack { display: grid; gap: 2px; margin-top: .6rem; padding: 0; list-style: none; }
position-lab .pl-stack li { min-width: 0; margin: 0; border: 1px solid var(--line); border-radius: 5px; background: var(--bg); }
position-lab .pl-stack li.pl-gold { border: 2px solid var(--accent); }
position-lab .pl-stack li.pl-q { border-color: var(--control); background: #2e2e32; }
position-lab .pl-stack summary { display: flex; flex-wrap: wrap; align-items: center; gap: 0 .6rem; min-height: 1.6rem; padding: 0 .6rem; font: 400 .8125rem/1.6 var(--mono); }
position-lab .pl-stack summary:focus-visible { outline: 2px solid var(--text); outline-offset: 1px; }
position-lab .pl-stack .pl-n { width: 1.3rem; color: var(--muted); text-align: right; }
position-lab .pl-stack .pl-tag { font: 600 .8125rem/1.6 var(--sans); }
position-lab .pl-stack pre { border-width: 1px 0 0; border-radius: 0; }
position-lab table { width: 100%; max-width: 34rem; margin: .6rem 0 0; table-layout: fixed; }
position-lab :is(th, td) { padding: .35rem .2rem; border: 0; text-align: center; font-weight: 400; vertical-align: bottom; font-variant-numeric: tabular-nums; }
position-lab thead th { color: var(--muted); font-size: .875rem; }
position-lab td b { display: block; font-weight: 600; }
position-lab td i { display: block; width: 60%; min-height: 1px; margin: .2rem auto 0; border-radius: 2px 2px 0 0; background: var(--control); }
position-lab .pl-here { background: #2e2e32; }
position-lab thead .pl-here { color: var(--text); font-weight: 600; }
position-lab td.pl-here i { background: var(--text); }
@container (max-width: 700px) {
  position-lab .pl-pair { grid-template-columns: minmax(0, 1fr); }
  position-lab .pl-pair > div + div { border-top: 1px solid var(--line); border-left: 0; }
}
.ft.pl-ok { fill: var(--ok); } .ft.pl-bad { fill: var(--bad); }
.pl-bar { fill: var(--control); }`;
if (!document.getElementById('position-lab-css')) document.head.append(h('style', { id: 'position-lab-css' }, CSS));

class PositionLab extends HTMLElement {
  connectedCallback() {
    if (this.body) return;
    this.uid = `pl-${Math.random().toString(36).slice(2, 8)}`;
    this.state = { model: 'small', qid: 'wifi', key: 'plain-20', place: 1 };
    // The flow follows this element's own events only, not those of the controls inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.status = h('p', { class: 'pl-note', role: 'status' });
    this.body = h('div');
    this.append(this.body);
    this.waiting('The recording is scored when you reach this box.');
    // Python starts when the reader is about to see the box, not when the page opens. The margin is large
    // because the player that needs this data sits above the box, and the reader reaches it first.
    this.io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { this.io.disconnect(); this.start(); } }, { rootMargin: '1600px' });
    this.io.observe(this);
  }

  disconnectedCallback() { queueMicrotask(() => { if (!this.isConnected) this.io?.disconnect(); }); }

  /** The id of the chosen question, for the flow. */
  get value() { return this.state?.qid; }

  waiting(text, again) {
    this.status.textContent = text;
    this.body.replaceChildren(h('section', { class: 'pl-wait', 'aria-label': 'Recording' }, this.status,
      again ? h('p', { class: 'pl-gap' }, h('button', { type: 'button', class: 'btn', onclick: () => this.start() }, 'Try again')) : null));
  }

  async start() {
    this.waiting('Starting Python. The first time takes a few seconds…');
    try { tape ??= await readTape((s) => { this.status.textContent = pythonStatus(s); }); } catch (e) {
      this.waiting(`The recording could not be scored. ${e.message}`, true);
      return;
    }
    this.build();
    this.dispatchEvent(new CustomEvent('flow:input', { detail: this.value })); // feeds the flow without ticking Play
  }

  set(patch) {
    const before = this.state;
    this.state = { ...before, ...patch };
    const [from, to] = [tape.places[before.key], tape.places[this.state.key]];
    if (from !== to) this.state.place = samePlace(from, to, this.state.place);
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  /** One group of radio buttons. The arrow keys move inside it, as in any radio group. */
  radios(field, options) {
    return h('div', { class: 'pl-chips' }, ...options.map(([value, label]) => h('label', {},
      h('input', { type: 'radio', name: `${this.uid}-${field}`, value, checked: value === this.state[field], onchange: () => this.set({ [field]: value }) }), label)));
  }

  build() {
    const id = `${this.uid}-q`;
    const select = h('select', { id, onchange: () => this.set({ qid: select.value }) },
      ...tape.notes.map((n) => h('option', { value: n.id, selected: n.id === this.state.qid }, n.id)));
    this.header = h('p', { class: 'pl-note', role: 'status' });
    this.caveat = h('p', { class: 'pl-note' });
    this.question = h('p');
    this.wanted = h('p', { class: 'pl-note' });
    this.places = h('fieldset');
    this.mark = h('p', { class: 'pl-mark' });
    this.reply = h('pre', { class: 'pl-reply' });
    this.from = h('p');
    this.size = h('p', { class: 'pl-note' });
    this.stack = h('ol', { class: 'pl-stack' });
    this.counted = h('p', { class: 'pl-note' });
    this.counts = h('table');
    this.body.replaceChildren(
      h('section', { 'aria-label': 'Choose a recording' },
        this.header,
        h('fieldset', {}, h('legend', {}, 'Model'), this.radios('model', Object.entries(MODELS).map(([m, { short }]) => [m, short]))),
        h('div', { class: 'pl-gap' }, h('label', { class: 'pl-label', for: id }, 'Question'), select,
          h('div', { class: 'pl-question', 'aria-live': 'polite' }, this.question, this.wanted)),
        h('fieldset', {}, h('legend', {}, 'Layout'), this.radios('key', Object.entries(LAYOUTS))),
        this.places),
      h('section', { class: 'pl-pair', 'aria-label': 'Reply and prompt' },
        h('div', {}, h('h4', {}, 'The recorded reply'), h('div', { role: 'status' }, this.mark), this.reply, h('div', { 'aria-live': 'polite' }, this.from),
          h('p', { class: 'pl-note pl-gap' }, '“Copied” means that the reply and a note share at least two runs of three words. The code decides it, not a person.')),
        h('div', {}, h('h4', {}, 'The prompt, top to bottom'), this.size, this.stack)),
      h('section', { 'aria-label': 'Counts' },
        h('h4', {}, 'All 24 questions: how many right at each place'), this.counted, this.counts, h('div', { class: 'pl-gap' }, this.caveat)));
    this.draw();
  }

  draw() {
    const { model, qid, key, place } = this.state;
    const info = tape.models[model];
    const { short, where, caveat } = MODELS[model];
    const places = tape.places[key];
    const note = tape.notes.find((n) => n.id === qid);
    const { reply, right, source, cut } = look(tape, model, key, qid, place);
    const limit = key.startsWith('quotes') ? info.new_tokens_quotes : info.new_tokens;
    const set = (node, text) => { if (node.textContent !== text) node.textContent = text; };

    set(this.header, `Recording: ${info.name}, run ${where(key)} on ${day(info.recorded)}, always the most likely next token, at most ${limit} new tokens. Not Claude or GPT.`);
    set(this.caveat, caveat);
    set(this.question, note.question);
    set(this.wanted, `right answer: ${note.answer}`);

    if (this.drawnPlaces !== places) {
      this.drawnPlaces = places;
      this.places.replaceChildren(h('legend', {}, 'Place of the note with the answer'), this.radios('place', places.map((p) => [p, String(p)])));
    }

    this.mark.className = `pl-mark ${right ? 'ok' : 'bad'}`;
    set(this.mark, `${right ? '✓ Right: it contains' : '✗ Wrong: it does not contain'} “${note.answer}”.`);
    set(this.reply, reply);
    const parts = promptParts(tape, key, qid, place);
    const from = parts.find((p) => p.n === source && p.kind === 'note');
    set(this.from, `${source == null ? 'Not copied from any note.' : source === place ? `Copied from the note with the answer (note ${source}).` : `Copied from note ${source}, “${from.id}”, which does not hold the answer.`}${cut ? ' The reply was cut by the token limit.' : ''}`);

    const [low, high] = tape.tokens[key];
    set(this.size, `${low.toLocaleString('en-US')} to ${high.toLocaleString('en-US')} tokens, depending on the question. Open a bar to read that part.`);
    this.stack.replaceChildren(...parts.map((p) => {
      const gold = p.id === qid;
      return h('li', { class: p.kind === 'question' ? 'pl-q' : gold ? 'pl-gold' : null }, h('details', {},
        h('summary', {},
          p.kind === 'note' ? h('span', { class: 'pl-n' }, String(p.n)) : null,
          h('span', {}, p.kind === 'note' ? p.id : 'the question'),
          gold ? h('span', { class: 'pl-tag' }, 'has the answer') : null,
          p.n && p.n === source ? h('span', { class: 'pl-tag' }, '← copied') : null),
        h('pre', {}, p.text)));
    }));

    const row = tape.right[model][key];
    set(this.counted, `${short}, ${where(key)}. Layout: ${LAYOUTS[key]}. Each count is out of 24.`);
    const here = (p) => (p === place ? 'pl-here' : null);
    this.counts.replaceChildren(
      h('thead', {}, h('tr', {}, ...places.map((p) => h('th', { scope: 'col', class: here(p), 'aria-current': p === place ? 'true' : null }, nth(p))), h('th', { scope: 'col' }, 'total'))),
      h('tbody', {}, h('tr', {}, ...row.map((n, i) => h('td', { class: here(places[i]) }, h('b', {}, String(n)), h('i', { 'aria-hidden': 'true', style: `height:${n * 2}px` }))),
        h('td', {}, `${sum(row)} of ${24 * row.length}`))));
  }
}

/* ---------- flow: moving-note ---------- */

/** Up to `lines` lines of at most `width` characters, broken at spaces. */
function wrap(text, width, lines) {
  const out = [''];
  for (const word of text.trim().split(/\s+/)) {
    const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
    if (next.length <= width || !out.at(-1)) out[out.length - 1] = next; else out.push(word);
  }
  if (out.length <= lines) return out;
  return [...out.slice(0, lines - 1), `${out[lines - 1].slice(0, width - 1)}…`];
}

function movingNote(input) {
  if (!tape) throw Object.assign(new Error('This starts when the box below has scored the recording.'), { notReady: true });
  const qid = input || 'wifi';
  const note = tape.notes.find((n) => n.id === qid);
  if (!note) throw new Error('Pick one of the 24 questions in the box above.');
  const key = 'plain-20'; // the first experiment, whatever layout the box shows
  const places = tape.places[key];
  const right = { small: tape.right.small[key], large: tape.right.large[key] };
  const first = sum(tape.notes.map(({ id }) => (look(tape, 'small', key, id, 20).source === 1 ? 1 : 0)));
  const seen = (place) => look(tape, 'small', key, qid, place);
  const said = ({ source }, place) => (source == null ? 'not copied from any note' : source === place ? 'copied from the note with the answer' : `copied from note ${source}, the wrong note`);

  /** The stack of notes, and the reply when `shown`. The notes keep their ids, so they travel when the marked one moves. */
  const draw = (place, shown) => (layer, api) => {
    const { narrow } = api;
    const x = narrow ? 44 : 50;
    const w = narrow ? 180 : 230;
    const middle = [];
    let y = 8;
    pick(tape.others[qid], qid, 20, place).forEach((id, i) => {
      const gold = id === qid;
      const tall = gold ? 22 : 9;
      api.box(gold ? 'gold' : `note-${id}`, x, y, w, tall, gold ? 'has the answer' : '', { on: gold, k: gold ? 'note' : null, rx: 3, size: 13 });
      middle.push(y + tall / 2);
      if (gold) api.text('place', x - 8, y + 16, nth(place), { anchor: 'end', size: 13 });
      else if (i === 0 || i === 19) api.text(`end-${i}`, x - 8, y + 9, nth(i + 1), { anchor: 'end', size: 13, muted: true });
      y += tall + 4;
    });
    api.box('question', x, y + 6, w, 28, 'the question', { k: 'question', size: 13 });
    const bottom = y + 34;
    if (!shown) return;
    const { reply, right: good, source } = seen(place);
    const [rx, ry, rw] = narrow ? [4, bottom + 40, 352] : [370, 76, 344];
    const lines = wrap(reply, 41, 5);
    const rh = 5 * 19 + 20; // the same height at every step, so nothing jumps
    if (source != null) {
      if (narrow) api.arrow('link', 316, ry - 4, x + w + 5, middle[source - 1], { k: 'source' });
      else api.arrow('link', rx - 4, ry + rh / 2, x + w + 5, middle[source - 1], { k: 'source' });
    }
    api.text('mark', rx, ry - 12, good ? '✓ right' : '✗ wrong', { k: 'right', cls: good ? 'pl-ok' : 'pl-bad' });
    const box = api.box('reply', rx, ry, rw, rh, '', { k: 'reply' });
    lines.forEach((line, i) => box.append(api.text(null, rx + 10, ry + 24 + i * 19, line, { mono: true, size: 13 })));
    api.text('source', rx, ry + rh + 22, said({ source }, place), { k: 'source', size: 14 });
    api.text('machine', rx, ry + rh + 44, '135M, recorded in a desktop browser', { muted: true, size: 13 });
  };

  /** One row of five bars for each model named: right answers of 24, and this question's mark under each place. */
  const chart = (models) => (layer, api) => {
    const [x, step] = api.narrow ? [6, 70] : [90, 112];
    const wide = api.narrow ? 44 : 64;
    models.forEach((m, j) => {
      const top = 6 + j * 172;
      const floor = top + 126;
      api.text(`title-${m}`, x, top + 14, `${MODELS[m].short}, ${m === 'small' ? 'desktop browser' : 'GitHub test machine'}: right of 24`, { size: 14 });
      right[m].forEach((n, i) => {
        const cx = x + i * step + wide / 2;
        const tall = Math.max(1, n * 3.2);
        api.h('rect', { 'data-id': `bar-${m}-${i}`, 'data-k': 'right_of_24', class: 'pl-bar', x: cx - wide / 2, y: floor - tall, width: wide, height: tall, rx: 2 });
        api.text(`count-${m}-${i}`, cx, floor - tall - 6, String(n), { anchor: 'middle', size: 14 });
        const good = look(tape, m, key, qid, places[i]).right;
        api.text(`mark-${m}-${i}`, cx, floor + 20, `${nth(places[i])} ${good ? '✓' : '✗'}`, { anchor: 'middle', size: 14, cls: good ? 'pl-ok' : 'pl-bad' });
      });
    });
  };
  const facts = (place) => { const { reply, right: good, source } = seen(place); return { reply, right: good, source: said({ source }, place), question: note.question, note: note.text }; };
  const marks = (m) => Object.fromEntries(places.map((p) => [nth(p), look(tape, m, key, qid, p).right]));
  const at = (i) => `${right.small[i]} of 24`;

  return {
    height: 330,
    steps: [
      { caption: 'Twenty notes, then the question. The note with the answer is 1st.', why: note.question, render: draw(1), data: { question: note.question, note: note.text } },
      { caption: 'The reply.', why: 'A recording of SmolLM2-135M-Instruct.', render: draw(1, true), data: facts(1) },
      { caption: 'The note moves to 5th place. Nothing else changes.', render: draw(5, true), data: facts(5) },
      { caption: '10th place.', why: `${at(2)} right at this place.`, render: draw(10, true), data: facts(10),
        ask: { q: `Now the note is 10th. Of the 24 questions, ${right.small[0]} were right at place 1 and ${right.small[1]} at place 5. How many at place 10?`, kind: 'number', accept: right.small[2], reveal: `${at(2)}.` } },
      { caption: '15th place.', why: `${at(3)} right at this place.`, render: draw(15, true), data: facts(15) },
      { caption: '20th place, directly above the question.', why: `${at(4)} right at this place.`, render: draw(20, true), data: facts(20),
        ask: { q: 'Last place: the note is directly above the question. Which note will most of the 24 replies be copied from?',
          choices: ['the 1st note', 'the 20th note, with the answer', 'the 10th note', 'no note'], accept: ['the 1st note'],
          reveal: `The 1st. ${first} of the 24 replies at this place were copied from it, and ${at(4)} was right.` } },
      { caption: 'Five places, one question.', why: `Bars: all 24 questions. ✓ and ✗: the question “${qid}”.`, render: chart(['small']), data: { right_of_24: right.small, this_question: marks('small') } },
      { caption: 'The same prompts on the model twelve times larger.', why: 'A different machine. Only the size of this gap means anything.', render: chart(['small', 'large']),
        data: { right_of_24: { '135M': right.small, '1.7B': right.large }, this_question: { '135M': marks('small'), '1.7B': marks('large') }, '1.7B_ran_on': PROCESSOR[key] } },
    ],
  };
}

if (!customElements.get('position-lab')) customElements.define('position-lab', PositionLab);
window.LA.flows.register('moving-note', movingNote);
