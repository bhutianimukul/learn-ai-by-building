// "Design: showing uncertainty" lesson: the <three-screens> box and the flow "screen-signals".
// The search and all counts are computed here. The answers are recorded (code/_lib/cited_runs.py, read by cited-data.js).
// The functions of the first part are ports of code/8-building/ux-showing-uncertainty.py. Change both together.
import { cut, h } from './handbook-search.js';
import { isRight, loadCited } from './cited-data.js';

/* ---------- the three screens ---------- */

export const LIMIT = 3.53;

export const rowsOf = ({ cases, texts }) => cases.map((c) => {
  const passage = texts.get(c.docs[0]);
  return { id: c.q.id, question: c.q.text, answer: c.replies.norule, right: isRight(c.q, c.replies.norule), score: c.score, name: passage.slice(0, passage.indexOf('. ')), passage, practice: c.practice };
});
/** [right, total] of the rows on one side of the limit. */
export function trackRecord(rows, strong, limit = LIMIT) {
  const side = rows.filter((r) => (r.score >= limit) === strong);
  return [side.filter((r) => r.right).length, side.length];
}
/** The note and the signal that each screen adds to the same answer. */
export function screensFor(row, practice, limit = LIMIT) {
  const strong = row.score >= limit;
  const [right, total] = trackRecord(practice, strong, limit);
  const times = total ? `Answers like this one were right ${right} of ${total} times.` : 'We have no practice answers like this one.';
  return [
    { key: 'bare', name: 'Bare', note: '', signal: 'none' },
    { key: 'source', name: 'With a source', note: `Source: ${row.name}`, signal: 'go' },
    { key: 'confidence', name: 'With confidence', note: `${strong ? 'Good' : 'Weak'} match. ${times}${strong ? '' : ' Check it before you use it.'}`, signal: strong ? 'go' : 'check' },
  ];
}
/** For each screen: wrong answers it backs, wrong ones it is silent on, wrong and right ones with a warning. */
export function countAll(rows, practice, limit = LIMIT) {
  const n = {};
  for (const row of rows) {
    for (const s of screensFor(row, practice, limit)) {
      const c = (n[s.key] ??= { backed: 0, silent: 0, warned: 0, nagged: 0 });
      if (!row.right) c[{ go: 'backed', none: 'silent', check: 'warned' }[s.signal]] += 1;
      else if (s.signal === 'check') c.nagged += 1;
    }
  }
  return n;
}
export const misleading = (c, price) => price * (c.backed + c.silent) + c.nagged;

/* ---------- <three-screens> ---------- */

const SAYS = { none: 'This screen says nothing about it', go: 'This screen backs it', check: 'This screen warns' };
const TOP = 8;

const CSS = `
.part > three-screens { max-width: var(--wide); clear: right; }
three-screens { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
three-screens :is(p, dl, dd) { margin: 0; }
three-screens section { display: grid; gap: .9rem; padding: var(--box); min-width: 0; }
three-screens section + section { border-top: 1px solid var(--line); }
three-screens label { display: block; margin-bottom: .3rem; font-weight: 600; }
three-screens select { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
three-screens input[type=range] { width: 100%; min-height: 2.75rem; margin: 0; accent-color: var(--accent); }
three-screens .ts-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
three-screens .ts-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(15rem, 100%), 1fr)); gap: .8rem; }
three-screens .ts-card { display: flex; flex-direction: column; gap: .6rem; min-width: 0; padding: .9rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); line-height: 1.5; overflow-wrap: anywhere; }
.part three-screens .ts-card h4 { margin: 0; color: var(--muted); font-size: .875rem; }
three-screens .ts-added { padding-top: .5rem; border-top: 1px solid var(--line); font-size: .9375rem; }
three-screens .ts-says { margin-top: auto; color: var(--muted); font-size: .875rem; }
three-screens .ok { color: var(--ok); }
three-screens .bad { color: var(--bad); }
three-screens .ts-truth { padding-left: .9rem; border-left: 3px solid var(--line); line-height: 1.55; }
three-screens table { width: 100%; margin: 0; border-collapse: collapse; font-size: .9375rem; }
three-screens :is(th, td) { padding: .5rem .4rem; border-bottom: 1px solid var(--line); text-align: right; vertical-align: bottom; line-height: 1.35; }
three-screens :is(th, td):first-child { padding-left: 0; text-align: left; }
three-screens thead th { color: var(--muted); font-size: .8125rem; font-weight: 500; }
.fb.ts-check { stroke: var(--accent); } .fb.ts-go { stroke: var(--text); } .fb.ts-none { stroke-dasharray: 5 4; }
.ft.ts-ok { fill: var(--ok); } .ft.ts-bad { fill: var(--bad); }`;

let last = null;          // what the flow draws: the reader's question and limit

class ThreeScreens extends HTMLElement {
  connectedCallback() {
    if (this.picker) return;
    if (!document.getElementById('three-screens-css')) document.head.append(h('style', { id: 'three-screens-css' }, CSS));
    const id = `ts-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.open = false;
    this.picker = h('select', { id: `${id}-q`, disabled: true, onchange: () => { this.open = false; this.changed(); } });
    this.cards = h('div', { class: 'ts-cards' });
    this.reveal = h('button', { type: 'button', class: 'btn', disabled: true, 'aria-expanded': 'false', 'aria-controls': `${id}-truth`, onclick: () => { this.open = !this.open; this.draw(); } }, 'Is it right?');
    this.truth = h('div', { id: `${id}-truth`, class: 'ts-truth', role: 'status' });
    this.limit = h('input', { id: `${id}-l`, type: 'range', min: 0, max: TOP, step: 0.01, value: LIMIT, disabled: true, oninput: () => this.changed() });
    this.level = h('output', { for: `${id}-l` }, LIMIT.toFixed(2));
    this.price = h('select', { id: `${id}-p`, disabled: true, onchange: () => this.changed() }, ...[1, 3, 10].map((n) => h('option', { value: n }, n === 1 ? 'as much as one needless warning' : `as much as ${n} needless warnings`)));
    this.record = h('p', { class: 'ts-note', 'aria-live': 'polite' });
    this.body = h('tbody');
    this.wait = h('p', { class: 'ts-note', role: 'status' }, 'Reading the recording…');
    this.append(
      h('section', { 'aria-label': 'One answer on three screens' },
        this.wait,
        h('div', {}, h('label', { for: this.picker.getAttribute('id') }, 'A question'), this.picker),
        this.cards, h('div', {}, this.reveal), this.truth),
      h('section', { 'aria-label': 'All 18 answers' },
        h('div', {}, h('label', { for: `${id}-l` }, 'The confidence screen says "good match" from a score of ', this.level), this.limit),
        this.record,
        h('div', {}, h('label', { for: `${id}-p` }, 'A wrong answer without a warning costs'), this.price),
        h('table', {}, h('thead', {}, h('tr', {}, ...['18 answers, 10 wrong', 'wrong, no warning', 'right, but warned', 'cost'].map((t) => h('th', { scope: 'col' }, t)))), this.body)));
    this.start();
  }

  get value() { return this.rows ? `${this.picker.value} ${this.limit.value}` : ''; }

  async start() {
    let data;
    try {
      data = await loadCited();
    } catch {
      this.wait.textContent = 'The recording could not be read. Reload the page to try again. The cells below work without this box.';
      this.wait.classList.add('bad');
      return;
    }
    const all = rowsOf(data);
    this.practice = all.filter((r) => r.practice);
    this.rows = all.filter((r) => !r.practice);
    this.wait.textContent = 'The search runs here. The answers are a recording of SmolLM2-1.7B-Instruct, a small open model.';
    this.picker.replaceChildren(...this.rows.map((r) => h('option', { value: r.id }, r.question)));
    this.picker.value = 'u06';
    for (const control of [this.picker, this.reveal, this.limit, this.price]) control.disabled = false;
    this.changed();
  }

  changed() {
    if (!this.rows) return;
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const limit = Number(this.limit.value);
    const row = this.rows.find((r) => r.id === this.picker.value);
    last = { row, practice: this.practice, limit };
    this.cards.replaceChildren(...screensFor(row, this.practice, limit).map((s) => h('div', { class: 'ts-card' },
      h('h4', {}, s.name), h('p', {}, row.answer), s.note ? h('p', { class: 'ts-added' }, s.note) : null, h('p', { class: 'ts-says' }, `${SAYS[s.signal]}.`))));
    this.reveal.setAttribute('aria-expanded', String(this.open));
    this.reveal.textContent = this.open ? 'Hide the truth' : 'Is it right?';
    this.truth.hidden = !this.open;
    this.truth.replaceChildren(...(this.open ? [
      h('p', { class: row.right ? 'ok' : 'bad' }, row.right ? '✓ Right. The handbook says so.' : '✗ Wrong. It does not give what the handbook says, or the handbook has no answer.'),
      h('p', {}, `The best document, score ${row.score.toFixed(2)}: “${row.passage}”`)] : []));

    this.level.textContent = limit.toFixed(2);
    const side = (strong) => { const [right, total] = trackRecord(this.practice, strong, limit); return total ? `right ${right} of ${total}` : 'no answers'; };
    this.record.textContent = `On the 18 practice answers: good match ${side(true)}, weak match ${side(false)}.`;
    const counts = countAll(this.rows, this.practice, limit);
    const names = { bare: 'Bare', source: 'Source', confidence: 'Confidence' };
    this.body.replaceChildren(...Object.entries(counts).map(([key, c]) => h('tr', {},
      h('th', { scope: 'row' }, names[key]), h('td', {}, `${c.backed + c.silent}${c.backed ? ` (${c.backed} backed)` : ''}`), h('td', {}, String(c.nagged)), h('td', {}, String(misleading(c, Number(this.price.value)))))));
  }
}

/* ---------- flow: screen-signals ---------- */

function wrap(text, width, max) {
  const out = [''];
  for (const w of text.split(/\s+/)) if (!out.at(-1) || `${out.at(-1)} ${w}`.length <= width) out[out.length - 1] = `${out.at(-1)} ${w}`.trim(); else out.push(w);
  return (out.length > max ? [...out.slice(0, max - 1), cut(`${out[max - 1]}  …`, width)] : out).join('\n');
}

function screenSignals() {
  if (!last) throw Object.assign(new Error('The box above is still reading the recording.'), { notReady: true });
  const { row, practice, limit } = last;
  const strong = row.score >= limit;
  const [right, total] = trackRecord(practice, strong, limit);
  const screens = screensFor(row, practice, limit);
  const warnings = screens.filter((s) => s.signal === 'check').length;
  const word = { none: 'silent', go: 'backs it', check: 'warns' };

  const answer = (api) => api.box('answer', 10, 10, api.W - 20, 58, wrap(row.answer, api.narrow ? 38 : 80, 2), { size: 14, k: 'answer' });
  const seat = (api, i) => (api.narrow ? { x: 10, y: 92 + i * 74, w: 340, h: 62 } : { x: 10 + i * 236, y: 100, w: 228, h: 104 });
  const cards = (api, signals) => screens.forEach((s, i) => {
    const p = seat(api, i);
    api.box(`card-${s.key}`, p.x, p.y, p.w, p.h, wrap(s.note || '(nothing else)', api.narrow ? 42 : 27, api.narrow ? 3 : 5), { size: 13, k: 'screens', cls: signals ? `ts-${s.signal}` : '' });
    if (!api.narrow) api.text(`name-${s.key}`, p.x + p.w / 2, p.y - 10, s.name, { anchor: 'middle', muted: true, size: 14 });
    if (signals && !api.narrow) api.text(`says-${s.key}`, p.x + p.w / 2, p.y + p.h + 24, word[s.signal], { anchor: 'middle', size: 15, k: 'screens' });
  });
  const scale = (api) => {
    const x = (s) => 24 + (Math.min(s, TOP) / TOP) * (api.W - 48);
    api.arrow('axis', 24, 140, api.W - 16, 140, { dim: true, k: null });
    api.h('circle', { cx: x(row.score), cy: 140, r: 7, fill: 'var(--text)', 'data-id': 'dot' });
    api.text('score', Math.min(Math.max(x(row.score), 40), api.W - 40), 122, row.score.toFixed(2), { anchor: 'middle', size: 15, k: 'score' });
    return x;
  };
  return {
    height: 250,
    steps: [
      { caption: 'One recorded answer. All three screens show it.', why: `The question: ${row.question}`, render: (layer, api) => answer(api), data: { question: row.question, answer: row.answer } },
      { caption: `The search found "${row.name}" with a score of ${row.score.toFixed(2)}.`, why: 'It always finds something. This is all that the code knows before anyone checks.', render: (layer, api) => { answer(api); scale(api); }, data: { answer: row.answer, score: Number(row.score.toFixed(2)), source: row.name } },
      { caption: `${strong ? 'At or above' : 'Below'} the limit of ${limit.toFixed(2)}: a ${strong ? 'good' : 'weak'} match.`, why: total ? `On practice, answers on this side were right ${right} of ${total} times.` : 'No practice answer lies on this side, so there is no record to show.',
        render: (layer, api) => { answer(api); const x = scale(api); api.arrow('limit', x(limit), 190, x(limit), 150, { on: true, k: 'limit' }); api.text('limit-name', Math.min(Math.max(x(limit), 60), api.W - 60), 210, `limit ${limit.toFixed(2)}`, { anchor: 'middle', size: 14, k: 'limit' }); },
        data: { answer: row.answer, score: Number(row.score.toFixed(2)), limit, record: `${right} of ${total}` } },
      { caption: 'Each screen adds its own line to the same answer.', render: (layer, api) => { answer(api); cards(api, false); }, data: { answer: row.answer, screens: screens.map(({ name, note }) => ({ name, note })) } },
      { caption: row.right ? 'The answer is right.' : 'The answer is wrong.', why: screens.map((s) => `${s.name}: ${word[s.signal]}`).join(' · '),
        render: (layer, api) => { answer(api); cards(api, true); const y = api.narrow ? 334 : 256; api.text('truth', api.W / 2, y, row.right ? '✓ right' : '✗ wrong', { anchor: 'middle', size: 17, cls: row.right ? 'ts-ok' : 'ts-bad', k: 'truth' }); },
        data: { answer: row.answer, screens: screens.map(({ name, signal }) => ({ name, signal })), truth: row.right ? 'right' : 'wrong' },
        ask: { q: 'How many of the three screens warn the reader?', kind: 'number', accept: warnings, reveal: warnings ? 'One. Only the confidence screen can say "check it".' : 'None. The bare screen is silent, and the other two back the answer.' } },
    ],
  };
}

if (!customElements.get('three-screens')) customElements.define('three-screens', ThreeScreens);
window.LA.flows.register('screen-signals', screenSignals);
