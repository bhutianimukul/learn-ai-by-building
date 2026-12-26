// "Citations" lesson: the <cite-lab> box and the flow "cite-check".
// Every verdict is computed here from the text in the box, by the rules of code/_lib/cite_check.py.
import { cut, h } from './handbook-search.js';
import { attach, checkAnswer, ENOUGH, loadCited } from './cited-data.js';

const WRITTEN = {
  question: 'How long does a pickup code work, and can it be extended?',
  answer: 'A pickup code works for 72 hours after delivery. [code-expired] An agent can extend it twice, by 48 hours. [code-expired] The customer pays nothing for this. [pricing-policy] Never read a code out over the phone.',
};
const RECORDED = ['a03', 'a09', 'a13', 'u01', 'u03', 'u09'];
const MARKS = { ok: '✓', 'no citation': '?', 'unknown id': '✗', 'not supported': '✗' };

const CSS = `
.part > cite-lab { max-width: var(--wide); clear: right; }
cite-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
cite-lab :is(p, ol) { margin: 0; padding: 0; list-style: none; min-width: 0; }
cite-lab section { display: grid; gap: .8rem; padding: var(--box); min-width: 0; }
cite-lab section + section { border-top: 1px solid var(--line); }
cite-lab .ck-label { display: block; margin-bottom: .3rem; font-weight: 600; }
cite-lab select { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
cite-lab textarea { width: 100%; min-height: 9rem; box-sizing: border-box; padding: .7rem .8rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--bg); color: var(--text); font: inherit; line-height: 1.5; resize: vertical; }
cite-lab button { justify-self: start; min-height: 2.75rem; }
cite-lab .ck-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
cite-lab .ck-error { color: var(--bad); }
cite-lab .ck-rows li { margin: 0; padding: .7rem 0; line-height: 1.5; overflow-wrap: anywhere; }
cite-lab .ck-rows li + li { border-top: 1px solid var(--line); }
cite-lab .ck-verdict { display: block; font-weight: 600; }
cite-lab .good { color: var(--ok); }
cite-lab .bad { color: var(--bad); }
cite-lab code { overflow-wrap: anywhere; }
cite-lab summary { min-height: 2.75rem; display: flex; align-items: center; cursor: pointer; }
cite-lab summary::before { content: '▸'; margin-right: .5rem; }
cite-lab details[open] > summary::before { content: '▾'; }
cite-lab details p { padding: .4rem 0; line-height: 1.5; }`;
if (!document.getElementById('cite-lab-css')) document.head.append(h('style', { id: 'cite-lab-css' }, CSS));

/** Why a sentence got its verdict, in one line. */
function reason(row) {
  if (row.verdict === 'no citation') return 'No id in square brackets belongs to this sentence.';
  if (row.verdict === 'unknown id') return `${row.unknown.join(', ')} was not in the prompt.`;
  const found = `${Math.round(row.share * row.words.length)} of ${row.words.length} key words are in the document`;
  if (row.numbers.length) return `${found}. Missing number or code: ${row.numbers.join(', ')}.`;
  return `${found}: ${row.share.toFixed(2)}, and ${ENOUGH} is enough.${row.lacking.length ? ` Not there: ${row.lacking.join(', ')}.` : ''}`;
}

let last = null;

class CiteLab extends HTMLElement {
  connectedCallback() {
    if (this.answerBox) return;
    const id = `ck-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.picker = h('select', { id: `${id}-e`, onchange: () => this.load() });
    this.answerBox = h('textarea', { id: `${id}-a`, maxlength: 2000, spellcheck: 'false', oninput: () => this.draw() });
    this.adder = h('button', { type: 'button', class: 'btn', onclick: () => this.addIds() }, 'Let code add the ids');
    this.origin = h('p', { class: 'ck-note', role: 'status' }, 'Reading the recording…');
    this.docsList = h('div', {});
    this.rowsList = h('ol', { class: 'ck-rows', 'aria-live': 'polite' });
    this.summaryLine = h('p', {});
    this.append(
      h('section', { 'aria-label': 'Answer' },
        h('div', {}, h('label', { class: 'ck-label', for: `${id}-e` }, 'Question'), this.picker), this.origin,
        h('div', {}, h('label', { class: 'ck-label', for: `${id}-a` }, 'The answer. Change it as you like.'), this.answerBox), this.adder,
        h('details', {}, h('summary', {}, 'Read the documents in the prompt'), this.docsList)),
      h('section', { 'aria-label': 'Verdicts' }, this.rowsList, this.summaryLine));
    this.start();
  }

  get value() { return this.answerBox?.value ?? ''; }

  async start() {
    try {
      this.store = await loadCited();
    } catch {
      this.origin.textContent = 'The recording could not be read. Reload the page to try again.';
      this.origin.classList.add('ck-error');
      return;
    }
    const cases = RECORDED.map((i) => this.store.cases.find((c) => c.q.id === i));
    this.examples = new Map([['written', { ...WRITTEN, docs: this.store.search(WRITTEN.question).slice(0, 2).map((d) => d.id) }],
      ...cases.map((c) => [c.q.id, { question: c.q.text, answer: c.replies.norule, docs: c.docs, recorded: true }])]);
    this.picker.append(h('optgroup', { label: 'An answer that we wrote' }, h('option', { value: 'written' }, WRITTEN.question)),
      h('optgroup', { label: 'Recorded replies of a small model' }, ...cases.map((c) => h('option', { value: c.q.id }, c.q.text))));
    this.picker.value = this.examples.has(this.getAttribute('example')) ? this.getAttribute('example') : 'written';
    this.load();
  }

  load() {
    const example = this.examples.get(this.picker.value);
    this.given = new Map(example.docs.map((d) => [d, this.store.texts.get(d)]));
    this.origin.textContent = example.recorded ? 'A recorded reply of SmolLM2-1.7B-Instruct. It contains no citation.' : 'We wrote this answer, with four different sentences, to show the checks.';
    this.docsList.replaceChildren(...[...this.given].map(([id, text]) => h('p', {}, h('code', {}, `[${id}]`), ` ${text}`)));
    this.answerBox.value = example.answer;
    this.draw();
  }

  addIds() {
    if (!this.given || !this.answerBox.value.trim()) return;
    this.answerBox.value = attach(this.answerBox.value, this.given).map((r) => `${r.claim} [${r.id}]`).join(' ');
    this.draw();
  }

  draw() {
    if (!this.given) return;
    const text = this.answerBox.value;
    const rows = text.trim() ? checkAnswer(text, this.given) : [];
    this.rowsList.replaceChildren(...rows.map((r) => h('li', {}, r.claim || '(nothing but a citation)', ...r.ids.map((i) => h('code', {}, ` [${i}]`)),
      h('span', { class: `ck-verdict ${r.verdict === 'ok' ? 'good' : 'bad'}` }, `${MARKS[r.verdict]} ${r.verdict}`), h('span', { class: 'ck-note' }, reason(r)))));
    const good = rows.filter((r) => r.verdict === 'ok').length;
    this.summaryLine.textContent = rows.length ? `${good} of ${rows.length} sentence${rows.length === 1 ? '' : 's'} pass${good === 1 ? 'es' : ''}.` : 'Write an answer above.';
    last = { rows, given: this.given };
    this.dispatchEvent(new CustomEvent('flow:input', { detail: last, bubbles: true }));
  }
}

/* ---------- flow: cite-check ---------- */

function citeFlow(input) {
  const now = input?.rows ? input : last;
  if (!now) throw Object.assign(new Error('The box above is still reading the recording.'), { notReady: true });
  const { rows, given } = now;
  if (!rows.length) throw Object.assign(new Error('Write an answer in the box above first.'), { notReady: true });
  const wrap = (text, width, max) => {
    const out = [''];
    for (const w of text.split(/\s+/)) if (!out.at(-1) || `${out.at(-1)} ${w}`.length <= width) out[out.length - 1] = `${out.at(-1)} ${w}`.trim(); else out.push(w);
    return (out.length > max ? [...out.slice(0, max - 1), cut(`${out[max - 1]}  …`, width)] : out).join('\n');
  };
  const shown = rows.slice(0, 4);
  const draw = (upTo) => (layer, api) => shown.forEach((r, i) => {
    const w = api.narrow ? api.W - 20 : 500;
    const y = 10 + i * (api.narrow ? 92 : 62);
    const done = i <= upTo;
    api.box(`s${i}`, 10, y, w, 52, wrap(r.claim, api.narrow ? 38 : 56, 2), { size: 13, on: i === upTo, dim: !done && upTo >= 0, k: `sentence ${i + 1}` });
    if (done) api.text(`v${i}`, api.narrow ? 16 : 524, api.narrow ? y + 72 : y + 31, `${MARKS[r.verdict]} ${r.verdict}`, { size: 15, k: `sentence ${i + 1}` });
  });
  const datum = (r) => ({ sentence: r.claim, ids: r.ids, verdict: r.verdict });
  const known = (upTo) => Object.fromEntries(shown.map((r, i) => [`sentence ${i + 1}`, i <= upTo ? datum(r) : { sentence: r.claim, ids: r.ids }]));
  return {
    height: 20 + shown.length * 62,
    steps: [
      { caption: `Cut the answer into sentences: ${rows.length}.`, why: rows.length > 4 ? 'The first four are drawn.' : 'Each one gets its own verdict.', render: draw(-1), data: known(-1) },
      ...shown.map((r, i) => ({
        caption: `Sentence ${i + 1}: ${r.verdict}.`, why: reason(r), render: draw(i), data: known(i),
        ask: { q: `“${cut(r.claim, 110)}” cites ${r.ids.length ? r.ids.join(', ') : 'nothing'}. In the prompt: ${[...given.keys()].join(', ')}. Which verdict?`, choices: ['ok', 'no citation', 'unknown id', 'not supported'], accept: r.verdict, reveal: reason(r) },
      })),
    ],
  };
}

if (!customElements.get('cite-lab')) customElements.define('cite-lab', CiteLab);
window.LA.flows.register('cite-check', citeFlow);
