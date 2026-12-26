// "Faithfulness" lesson: the <claim-lab> box and the flow "claim-check".
// The replies and the passages are recordings. The check is computed here, on the recorded reply or on the reader's own text.
// The rules are a copy of code/_lib/faithful.py: if that file changes, change this copy too. No model runs here.
import { h } from './handbook-search.js';
import { loadRuns } from './rag-data.js';

/* ---------- the word check, as in faithful.py ---------- */

const REFUSAL = 'not in the documents';
const STOP = new Set(('a an the and or of to in on at for from with by is are was be been being it its this that these those you your '
  + 'they we our as if then than can could should must may will would do does did not no yes how when').split(' '));

export function splitClaims(reply, finished = true) {
  let pieces = [];
  for (const raw of reply.split(/\r\n|\r|\n/)) {
    const line = raw.replace(/^\s*(\d+\.|[-*])\s+/, '').trim();
    pieces.push(...(line.match(/\S.*?(?:[.!?]["”]?(?=\s|$)|$)/g) ?? []));
  }
  if (!finished) pieces = pieces.slice(0, -1);
  return pieces.filter((p) => !p.endsWith(':') && !p.toLowerCase().includes(REFUSAL));
}
const stem = (word) => {
  const end = ['ing', 'ed', 'es', 's', 'ly'].find((e) => word.endsWith(e) && word.length - e.length >= 3);
  return end ? word.slice(0, -end.length) : word;
};
const hasDigit = (word) => /[0-9]/.test(word);
const TOKEN = /[a-z0-9]+(?:[-:/][a-z0-9]+)*/g;
const keyOf = (w) => (hasDigit(w) ? w : stem(w));
export const keyWords = (text) => new Set((text.toLowerCase().match(TOKEN) ?? []).filter((w) => !STOP.has(w)).map(keyOf));

export function support(claim, passage) {
  const claimed = [...keyWords(claim)];
  const given = keyWords(passage);
  const missing = claimed.filter((w) => !given.has(w));
  if (!claimed.length || missing.some(hasDigit)) return 0;
  return (claimed.length - missing.length) / claimed.length;
}
/** passages: [{source, text}]. The first passage wins a tie. */
export function checkAnswer(reply, passages, finished = true, threshold = 0.7) {
  return splitClaims(reply, finished).map((claim) => {
    let best = 0;
    const scores = passages.map((p) => support(claim, p.text));
    scores.forEach((s, i) => { if (s > scores[best]) best = i; });
    return { claim, source: best, score: scores[best], ok: scores[best] >= threshold };
  });
}
export const faithfulness = (rows) => (rows.length ? rows.filter((r) => r.ok).length / rows.length : null);

/* ---------- the recordings ---------- */

const SHOWN = [
  ['The best 3 documents', ['rag/q01', 'rag/q02', 'rag/q03', 'rag/q04', 'rag/q05', 'rag/q07', 'rag/q08', 'rag/q18', 'rag/q20', 'rag/q23', 'rag/q24', 'rag/q26', 'rag/q27', 'rag/q29', 'rag/n2']],
  ['One wrong document', ['wrong/q10', 'wrong/q25', 'wrong/q27']],
];
const START = 'rag/q01';

/** The passages of a recorded prompt: each starts with "[Document 1: source, updated date]" on its own line. */
export function passagesIn(system) {
  return system.split('\n\n[Document ').slice(1).map((block) => {
    const at = block.indexOf(']\n');
    return { source: block.slice(0, at).replace(/^\d+: /, '').replace(/, updated.*$/, ''), text: block.slice(at + 2) };
  });
}
const tidy = (n) => String(Math.round(n * 100) / 100);
const sizeOf = (rows) => `${rows.filter((r) => r.ok).length} of ${rows.length}`;

const CSS = `
.part > claim-lab { max-width: var(--wide); clear: right; }
claim-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
claim-lab :is(p, ul, ol) { margin: 0; padding: 0; list-style: none; }
claim-lab li { margin: 0; }
claim-lab section { padding: var(--box); }
claim-lab section + section { border-top: 1px solid var(--line); }
claim-lab section[hidden] { display: none; }
.part claim-lab h4 { margin: 0 0 .5rem; }
claim-lab .cl-form { display: grid; gap: 1.1rem; }
claim-lab label { display: block; margin-bottom: .4rem; font-weight: 600; }
claim-lab select { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
claim-lab textarea { width: 100%; min-height: 7rem; margin: 0; box-sizing: border-box; font: inherit; line-height: 1.5; }
claim-lab input[type=range] { width: 100%; min-height: 2rem; }
claim-lab .cl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
claim-lab .cl-error { color: var(--bad); }
claim-lab .cl-row { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem 1rem; margin-top: .5rem; }
claim-lab .cl-claims { display: grid; gap: .5rem; }
claim-lab .cl-claims button { display: grid; grid-template-columns: 1.4rem minmax(0, 1fr) auto; gap: .2rem .6rem; width: 100%; min-height: 2.75rem; padding: .55rem .8rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: inherit; font: inherit; line-height: 1.45; text-align: left; cursor: pointer; }
claim-lab .cl-claims button[aria-pressed=true] { border-color: var(--text); }
claim-lab .cl-claims span { overflow-wrap: anywhere; }
claim-lab .cl-score { color: var(--muted); font-variant-numeric: tabular-nums; }
claim-lab .cl-total { margin-top: .9rem; font-weight: 600; }
claim-lab .cl-miss { margin-top: .5rem; line-height: 1.5; }
claim-lab .cl-docs { display: grid; gap: .8rem; }
claim-lab .cl-docs li { padding-left: .8rem; border-left: 2px solid var(--line); line-height: 1.55; overflow-wrap: anywhere; }
claim-lab .cl-docs li.best { border-left-color: var(--ok); }
claim-lab .cl-docs .src { display: block; color: var(--muted); font-size: .875rem; }
claim-lab mark { background: none; color: var(--ok); text-decoration: underline; text-underline-offset: 3px; }
claim-lab .ok { color: var(--ok); }
claim-lab .bad { color: var(--bad); }
.fb.cl-off { stroke: var(--bad); stroke-dasharray: 4 3; } .ft.cl-off { fill: var(--bad); }`;
if (!document.getElementById('claim-lab-css')) document.head.append(h('style', { id: 'claim-lab-css' }, CSS));

let last = null;

class ClaimLab extends HTMLElement {
  connectedCallback() {
    if (this.pick) return;
    const id = `cl-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own event only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.pick = h('select', { id: `${id}-q`, onchange: () => this.load() });
    this.area = h('textarea', { id: `${id}-a`, rows: 5, spellcheck: 'false', oninput: () => { this.chosen = 0; this.show(); } });
    this.bar = h('input', { type: 'range', id: `${id}-t`, min: 0.4, max: 1, step: 0.1, value: 0.7, oninput: () => this.show() });
    this.barLabel = h('label', { for: `${id}-t` });
    this.status = h('p', { class: 'cl-note', role: 'status' }, 'Reading the recording…');
    this.list = h('ul', { class: 'cl-claims' });
    this.total = h('p', { class: 'cl-total', role: 'status' });
    this.missing = h('p', { class: 'cl-miss' });
    this.docs = h('ol', { class: 'cl-docs' });
    this.result = h('section', { 'aria-label': 'Claims', hidden: true }, h('h4', {}, 'Claims'), this.list, this.missing, this.total);
    this.given = h('section', { 'aria-label': 'Passages', hidden: true }, h('h4', {}, 'What the model could read'), this.docs);
    this.append(
      h('section', { class: 'cl-form', 'aria-label': 'Reply' },
        h('div', {}, h('label', { for: `${id}-q` }, 'Question'), this.pick),
        h('div', {}, h('label', { for: `${id}-a` }, 'Reply (you can edit it)'), this.area,
          h('div', { class: 'cl-row' }, this.status, h('button', { type: 'button', class: 'btn ghost', onclick: () => this.load() }, 'Reset'))),
        h('div', {}, this.barLabel, this.bar)),
      this.result, this.given);
    this.start();
  }

  get value() { return this.area?.value ?? ''; }

  async start() {
    try {
      this.data = await loadRuns();
    } catch {
      this.status.textContent = 'The recording could not be read. Reload the page to try again.';
      this.status.classList.add('cl-error');
      return;
    }
    const text = (name) => this.data.questions.find((q) => q.id === name.split('/')[1]).text;
    this.pick.append(...SHOWN.map(([label, names]) => h('optgroup', { label }, ...names.map((name) => h('option', { value: name }, text(name))))));
    this.pick.value = this.getAttribute('reply') ?? START;
    this.load();
  }

  /** The recorded reply, untouched. */
  load() {
    if (!this.data) return;
    this.run = this.data.runs.get(this.pick.value);
    this.passages = passagesIn(this.run.messages[0].content);
    this.area.value = this.run.reply;
    this.chosen = 0;
    this.show();
  }

  show() {
    if (!this.run) return;
    const threshold = Math.round(Number(this.bar.value) * 10) / 10;
    const edited = this.area.value !== this.run.reply;
    const rows = checkAnswer(this.area.value, this.passages, edited || this.run.ended, threshold);
    this.status.textContent = edited ? 'Edited by you.' : `Recorded reply of SmolLM2-1.7B-Instruct.${this.run.ended ? '' : ' The limit of 80 tokens cut it, so its last piece is not checked.'}`;
    this.barLabel.textContent = `Supported means at least ${tidy(threshold)} of the key words`;
    this.list.replaceChildren(...rows.map((r, i) => h('li', {}, h('button', { type: 'button', 'aria-pressed': String(i === this.chosen), onclick: () => { this.chosen = i; this.show(); this.list.querySelectorAll('button')[i]?.focus(); } },
      h('span', { class: r.ok ? 'ok' : 'bad', role: 'img', 'aria-label': r.ok ? 'supported' : 'not supported' }, r.ok ? '✓' : '✗'), h('span', {}, r.claim), h('span', { class: 'cl-score' }, tidy(r.score))))));
    const row = rows[this.chosen];
    const given = row ? keyWords(this.passages[row.source].text) : new Set();
    const lost = row ? [...keyWords(row.claim)].filter((w) => !given.has(w)) : [];
    this.missing.textContent = !row ? '' : !lost.length ? `Every key word of claim ${this.chosen + 1} is in ${this.passages[row.source].source}.`
      : `Claim ${this.chosen + 1}: not in ${this.passages[row.source].source}: ${lost.join(', ')}.${lost.some(hasDigit) ? ' A missing number makes the score 0.' : ''}`;
    const f = faithfulness(rows);
    this.total.textContent = f === null ? 'No claims, so there is no faithfulness to compute.' : `Faithfulness: ${sizeOf(rows)} claims supported = ${tidy(f)}`;
    this.docs.replaceChildren(...this.passages.map((p, i) => h('li', { class: row?.source === i ? 'best' : '' },
      h('span', { class: 'src' }, `${p.source}${row?.source === i ? ' · best match for the chosen claim' : ''}`), ...(row?.source === i ? this.marked(p.text, keyWords(row.claim)) : [p.text]))));
    this.result.hidden = this.given.hidden = false;
    last = { rows, passages: this.passages, threshold, edited };
    this.dispatchEvent(new CustomEvent('flow:input', { detail: last, bubbles: true }));
  }

  /** The passage as text, with the claim's key words underlined. */
  marked(text, wanted) {
    const out = [];
    let from = 0;
    for (const m of text.matchAll(/[a-z0-9]+(?:[-:/][a-z0-9]+)*/gi)) {
      const w = m[0].toLowerCase();
      if (STOP.has(w) || !wanted.has(keyOf(w))) continue;
      out.push(text.slice(from, m.index), h('mark', {}, m[0]));
      from = m.index + m[0].length;
    }
    return [...out, text.slice(from)];
  }
}

/* ---------- flow: claim-check ---------- */

function wrap(text, width, max) {
  const out = [''];
  for (const w of text.replace(/\s+/g, ' ').trim().split(' ')) {
    const next = `${out.at(-1)} ${w}`.trim();
    if (next.length <= width || !out.at(-1)) out[out.length - 1] = next; else out.push(w);
  }
  if (out.length > max) { out.length = max; out[max - 1] = `${out[max - 1].slice(0, width - 2)} …`; }
  return out.map((line) => (line.length > width ? `${line.slice(0, width - 1)}…` : line)).join('\n');
}

function claimCheck(input) {
  const now = input?.rows ? input : last;
  if (!now) throw Object.assign(new Error('The box above is still reading the recording.'), { notReady: true });
  const { passages, threshold } = now;
  if (!now.rows.length) throw Object.assign(new Error('This reply makes no claim, so there is nothing to check. Choose another one, or write a sentence.'), { notReady: true });
  const rows = now.rows.slice(0, 5);
  const more = now.rows.length - rows.length;
  const good = rows.filter((r) => r.ok).length;
  const rowsAt = (api) => (api.narrow ? { h: 46, gap: 54, chars: 36 } : { h: 36, gap: 44, chars: 84 });

  /** All claims as rows. Those already checked carry their verdict, which is the colour and the sign of the row. */
  const list = (checked) => (layer, api) => {
    const s = rowsAt(api);
    rows.forEach((r, i) => {
      const done = i < checked;
      api.box(`c${i}`, 10, 10 + i * s.gap, api.W - 54, s.h, wrap(r.claim, s.chars, api.narrow ? 2 : 1), { size: 13, on: done && r.ok, cls: done && !r.ok ? 'cl-off' : '', k: `claim ${i + 1}` });
      if (done) api.text(`v${i}`, api.W - 24, 10 + i * s.gap + s.h / 2 + 6, r.ok ? '✓' : '✗', { anchor: 'middle', size: 18, cls: r.ok ? '' : 'cl-off' });
    });
  };
  /** One claim at the top, its key words below. A word that the best passage lacks has a broken red edge. */
  const words = (i) => (layer, api) => {
    const r = rows[i];
    const s = rowsAt(api);
    api.box(`c${i}`, 10, 10, api.W - 54, s.h, wrap(r.claim, s.chars, api.narrow ? 2 : 1), { size: 13, k: `claim ${i + 1}` });
    const given = keyWords(passages[r.source].text);
    let [x, y] = [10, s.h + 28];
    [...keyWords(r.claim)].slice(0, api.narrow ? 12 : 16).forEach((w, j) => {
      const width = w.length * 8.5 + 20;
      if (x + width > api.W - 10) { x = 10; y += 40; }
      api.box(`w${j}`, x, y, width, 32, w, { size: 13, mono: true, on: given.has(w), cls: given.has(w) ? '' : 'cl-off', k: 'missing' });
      x += width + 8;
    });
    api.text('src', 10, y + 62, `best passage: ${passages[r.source].source}`, { muted: true, size: 14 });
    api.text('sum', 10, y + 88, `score ${tidy(r.score)}, needed ${tidy(threshold)}: ${r.ok ? 'supported' : 'not supported'}`, { size: 15, cls: r.ok ? '' : 'cl-off' });
  };
  const claimData = Object.fromEntries(rows.map((r, i) => [`claim ${i + 1}`, r.claim]));
  return {
    height: 250,
    steps: [
      { caption: rows.length === 1 && !more ? 'Split: this reply makes one claim.' : `Split: ${now.rows.length} claims.${more ? ` The first ${rows.length} are shown.` : ''}`, why: 'One sentence or list item is one claim. Each can be right or wrong alone.', render: list(0), data: claimData },
      ...rows.map((r, i) => {
        const lost = [...keyWords(r.claim)].filter((w) => !keyWords(passages[r.source].text).has(w));
        return { caption: `Claim ${i + 1}: ${r.ok ? 'supported' : 'not supported'}, as far as words can tell.`, why: lost.some(hasDigit) ? 'A number of the claim is in none of its best passage, so the score is 0.' : 'Broken red edge: a key word that the passage does not have.', render: words(i), data: { [`claim ${i + 1}`]: r.claim, missing: lost.length ? lost : 'nothing' } };
      }),
      { caption: more ? `Of the ${rows.length} shown, ${good} are supported.` : `${good} ÷ ${rows.length} = ${tidy(good / rows.length)}. That is the faithfulness of this reply.`, why: 'It says that the passages support the reply. It does not say that the passages are right.', render: list(rows.length), data: claimData,
        ask: { q: `How many of the ${rows.length} claims were supported?`, kind: 'number', accept: good, reveal: `${good} of ${rows.length}.` } },
    ],
  };
}

if (!customElements.get('claim-lab')) customElements.define('claim-lab', ClaimLab);
window.LA.flows.register('claim-check', claimCheck);
