// "Project: the document assistant" lesson: the <doc-assistant> box and the flow "question-to-citation".
// Both searches run here (handbook-search.js). Vectors and replies are recordings, read from code/_lib (cited-data.js).
// retrieveOf() and answerOf() are ports of retrieve() and answer() in code/_lib/assistant_docs.py: change both together.
import { bestFirst, cut, h, loadHandbook, titleOf } from './handbook-search.js';
import { attach, loadCited } from './cited-data.js';

const REFUSAL = 'Not in the documents.';
const K = 2;
const START = 'q12';

/* ---------- the port ---------- */

const fuse = (rankings) => {
  const scores = new Map();
  for (const ranking of rankings) ranking.forEach((id, i) => scores.set(id, (scores.get(id) ?? 0) + 1 / (60 + i + 1)));
  return bestFirst(scores);
};

/** q: {words: [ids], meaning: [ids] or null}. up: does the embedding service answer? */
export function retrieveOf(q, up, k = K) {
  const both = up && q.meaning;
  return { pages: fuse(both ? [q.words, q.meaning] : [q.words]).slice(0, k), mode: both ? 'hybrid' : 'words only' };
}

/** The reply (a recording, or null), the checked rows and what the user reads. */
export function answerOf(q, up, texts) {
  const { pages, mode } = retrieveOf(q, up);
  if (!pages.length) return { pages, mode, reply: null, rows: [], text: REFUSAL };
  if (q.reply == null) return { pages, mode, reply: null, rows: [], text: null };
  const rows = attach(q.reply, new Map(pages.map((id) => [id, texts.get(id)])));
  return { pages, mode, reply: q.reply, rows, text: rows.every((r) => r.ok) ? rows.map((r) => `${r.claim} [${r.id}]`).join(' ') : REFUSAL };
}

export function questionsOf(handbook, cited) {
  const labelled = (kind) => (q) => ({ id: q.id, text: q.text, answers: q.answers, kind, words: q.rankings.words, meaning: q.rankings.meaning, reply: null });
  return [
    ...handbook.questions.map(labelled('labelled')),
    ...handbook.noAnswer.map(labelled('none')),
    ...cited.cases.map((c) => ({ id: c.q.id, text: c.q.text, answers: c.q.answers, kind: 'recorded', words: cited.search(c.q.text).map((x) => x.id), meaning: null, reply: c.replies.norule })),
  ];
}
export const foundOf = (questions, up) => questions.filter((q) => q.kind === 'labelled' && retrieveOf(q, up).pages.some((id) => q.answers.includes(id))).length;

/* ---------- <doc-assistant> ---------- */

const CSS = `
.part > doc-assistant { max-width: var(--wide); clear: right; }
doc-assistant { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
doc-assistant :is(p, ol) { margin: 0; padding: 0; list-style: none; }
doc-assistant li { margin: 0; }
doc-assistant section { padding: var(--box); }
doc-assistant section + section { border-top: 1px solid var(--line); }
.part doc-assistant h4 { margin: 0 0 .5rem; }
doc-assistant .da-label { display: block; margin: 0 0 .4rem; font-weight: 600; }
doc-assistant select { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
doc-assistant .da-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
doc-assistant .da-service { margin-top: 1rem; }
doc-assistant .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
doc-assistant .da-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
doc-assistant .da-lists { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.4rem; }
doc-assistant .da-lists > div { min-width: 0; }
doc-assistant .da-lists li { padding: .4rem 0; border-top: 1px solid var(--line); line-height: 1.4; font-size: .9375rem; overflow-wrap: anywhere; }
doc-assistant .da-lists .right { font-weight: 600; }
doc-assistant .da-read { font-size: 1.0625rem; line-height: 1.6; overflow-wrap: anywhere; }
doc-assistant .da-read + .da-note, doc-assistant .da-note + .da-read { margin-top: .5rem; }
doc-assistant .bad { color: var(--bad); }
@container (max-width: 560px) { doc-assistant .da-lists { grid-template-columns: 1fr; gap: 1.1rem; } }
.fb.da-bad { stroke: var(--bad); } .ft.da-bad { fill: var(--bad); } .fb.da-ok { stroke: var(--ok); } .ft.da-ok { fill: var(--ok); }`;

let data = null;      // {docs, texts, questions}, once the files are read

class DocAssistant extends HTMLElement {
  async connectedCallback() {
    if (this.da) return;
    this.da = { id: START, up: true };
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const wait = h('section', {}, h('p', { class: 'da-note', role: 'status' }, 'Reading the handbook and the recordings…'));
    this.append(wait);
    try {
      const [handbook, cited] = await Promise.all([loadHandbook(), loadCited()]);
      data = { docs: handbook.docs, texts: cited.texts, questions: questionsOf(handbook, cited) };
    } catch {
      wait.replaceChildren(h('p', { class: 'bad', role: 'alert' }, 'The handbook could not be read. Reload the page to try again.'));
      return;
    }
    const uid = `da-${Math.random().toString(36).slice(2, 8)}`;
    const group = (kind, label) => h('optgroup', { label }, ...data.questions.filter((q) => q.kind === kind).map((q) => h('option', { value: q.id, selected: q.id === START }, q.text)));
    this.select = h('select', { id: uid, onchange: () => { this.da.id = this.select.value; this.changed(); } },
      group('labelled', 'With a vector: 30 labelled questions'), group('none', 'With a vector: no page answers these'), group('recorded', 'With a recorded reply: 36 questions'));
    this.buttons = [[true, 'answers'], [false, 'down']].map(([up, label]) => h('button', { type: 'button', class: 'btn', 'data-up': String(up), onclick: () => { this.da.up = up; this.changed(); } }, label));
    this.lists = h('div', { class: 'da-lists' });
    this.reading = h('div', { role: 'status' });
    this.count = h('p', { class: 'da-note' });
    wait.replaceWith(
      h('section', { 'aria-label': 'Question' }, h('label', { class: 'da-label', for: uid }, 'Question'), this.select,
        h('p', { class: 'da-label da-service' }, 'The embedding service'), h('div', { class: 'da-buttons', role: 'group', 'aria-label': 'The embedding service' }, ...this.buttons)),
      h('section', { 'aria-label': 'Search' }, this.lists),
      h('section', { 'aria-label': 'Answer' }, h('h4', {}, 'The user reads'), this.reading),
      h('section', { 'aria-label': 'Retrieval eval' }, h('h4', {}, 'All 30 labelled questions'), this.count));
    this.changed();
  }

  get value() { return data && this.da ? JSON.stringify(this.da) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { id, up } = this.da;
    const q = data.questions.find((x) => x.id === id);
    const out = answerOf(q, up, data.texts);
    this.buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.up === String(up))));
    const list = (heading, note, ids) => h('div', {}, h('h4', {}, heading), h('p', { class: 'da-note' }, note), h('ol', {}, ...ids.slice(0, K).map((page, i) => {
      const right = q.answers.includes(page);
      return h('li', { class: right ? 'right' : null }, `${i + 1}. ${titleOf(data.docs, page)}${right ? ' ✓' : ''}`);
    })));
    const meaning = up ? q.meaning : null;
    this.lists.replaceChildren(
      list('By words', 'the best two', q.words),
      list('By meaning', meaning ? 'the best two' : up ? 'no vector was recorded for this question' : 'the service does not answer', meaning ?? []),
      list('Into the prompt', `mode: ${out.mode}`, out.pages));
    const read = [];
    if (out.text === null) {
      read.push(h('p', { class: 'da-read' }, 'The two pages, and no answer.'), h('p', { class: 'da-note' }, 'No reply was recorded for this question with these pages, so there is none to show.'));
    } else {
      read.push(h('p', { class: 'da-read' }, out.text));
      if (out.reply && out.text === REFUSAL) read.push(h('p', { class: 'da-note' }, `The model wrote (a recording): “${out.reply}” The check did not find these words in the two pages.`));
      else if (out.reply) read.push(h('p', { class: 'da-note' }, 'The model’s sentence is a recording. Code checked the words and added the page. Open the page before you believe it.'));
    }
    this.reading.replaceChildren(...read);
    this.count.textContent = `The right page is among the best two for ${foundOf(data.questions, up)} of 30, with the embedding service ${up ? 'answering' : 'down'}.`;
  }
}

/* ---------- flow: question-to-citation ---------- */

function questionToCitation(input) {
  if (!data || !input) throw Object.assign(new Error('The recordings are still loading.'), { notReady: true });
  const { id, up } = JSON.parse(input);
  const q = data.questions.find((x) => x.id === id);
  const out = answerOf(q, up, data.texts);
  const meaning = up ? q.meaning : null;
  const names = ['by words', 'by meaning', 'joined', 'model', 'check', 'user'];
  const scene = (now, subs = {}, state = {}) => (layer, api) => {
    const at = (i) => (api.narrow
      ? [[8, 10], [184, 10], [8, 104], [184, 104], [8, 198], [184, 198]][i]
      : [[8, 14], [8, 120], [248, 67], [488, 14], [488, 120], [248, 184]][i]);
    const w = api.narrow ? 168 : 224;
    const hh = 72;
    if (!api.narrow) {
      const line = (key, a, b, from) => api.arrow(key, ...a, ...b, { dim: now < from, k: null });
      line('a0', [232, 50], [245, 88], 2);
      line('a1', [232, 156], [245, 118], 2);
      line('a2', [472, 90], [485, 56], 3);
      line('a3', [600, 86], [600, 117], 4);
      line('a4', [488, 176], [475, 206], 5);
    }
    names.forEach((label, i) => {
      const [x, y] = at(i);
      const waiting = i > now && !(now === 0 && i === 1);
      api.box(`s${i}`, x, y, w, hh, label, { on: (i === now || (now === 0 && i === 1)) && !state[i], dim: waiting, sub: subs[i] && cut(subs[i], api.narrow ? 22 : 30), cls: state[i] ? `da-${state[i]}` : '', k: null });
    });
  };
  const short = { 0: q.words[0] ?? 'nothing', 1: meaning ? meaning[0] : 'no vector' };
  const right = out.pages.some((p) => q.answers.includes(p));
  const steps = [
    { caption: `“${q.text}” goes to both halves.`, why: meaning ? `First by words: ${q.words[0] ?? 'nothing'}. First by meaning: ${meaning[0]}.` : `First by words: ${q.words[0] ?? 'nothing'}. The other half has no vector for the question.`,
      render: scene(0, short, meaning ? {} : { 1: 'bad' }), data: { words: q.words.slice(0, 3), meaning: meaning ? meaning.slice(0, 3) : 'no vector' } },
    { caption: `Two pages go on: ${out.pages.join(' and ') || 'none'}.`, why: `The mode is “${out.mode}”. It stays with the answer to the end.`,
      render: scene(2, { ...short, 2: out.mode }, { ...(meaning ? {} : { 1: 'bad' }) }), data: { pages: out.pages, mode: out.mode },
      ask: q.answers.length ? { q: 'Will the right page be among the best two?', choices: ['yes', 'no'], accept: right ? 'yes' : 'no', reveal: `Right page: ${q.answers.join(' or ')}. The best two: ${out.pages.join(', ')}.` } : undefined },
  ];
  const before = { ...short, 2: out.mode };
  const marks = meaning ? {} : { 1: 'bad' };
  if (out.reply === null) {
    steps.push({ caption: 'Here the page stops: no reply was recorded for this question.', why: 'The service returns the two pages and says that it has no answer. In your service, the model is called here.',
      render: scene(3, { ...before, 3: 'no recording' }, marks), data: { reply: null } });
    return { height: 270, steps };
  }
  const passed = out.text !== REFUSAL;
  steps.push({ caption: `The model wrote (a recording): “${out.reply}”`, why: 'It has read the two pages and nothing else of the handbook. It was not asked for a source.', render: scene(3, { ...before, 3: 'one reply' }, marks), data: { reply: out.reply } });
  const row = out.rows.find((r) => !r.ok) ?? out.rows[0];
  const percent = `${Math.round(row.share * 100)}%`;
  steps.push({ caption: `The check finds ${percent} of the sentence’s key words in ${row.id}${row.numbers.length ? `, and not the number ${row.numbers.join(', ')}` : ''}.`, why: `It needs 65%, and every number. So the sentence ${passed ? 'passes' : 'fails'}.`,
    render: scene(4, { ...before, 3: 'one reply', 4: passed ? 'supported' : 'no support' }, { ...marks, 4: passed ? 'ok' : 'bad' }), data: { sentence: row.claim, page: row.id, words_found: percent, numbers_missing: row.numbers } });
  steps.push({ caption: `The user reads: “${out.text}”`, why: passed ? 'The page is really there. Whether the sentence is true, only the page can tell.' : 'A refusal is worth more than a sentence without a source.',
    render: scene(5, { ...before, 3: 'one reply', 4: passed ? 'supported' : 'no support', 5: passed ? 'answer + page' : 'a refusal' }, { ...marks, 4: passed ? 'ok' : 'bad' }), data: { answer: out.text, mode: out.mode } });
  return { height: 270, steps };
}

if (!document.getElementById('doc-assistant-css')) document.head.append(h('style', { id: 'doc-assistant-css' }, CSS));
if (!customElements.get('doc-assistant')) customElements.define('doc-assistant', DocAssistant);
window.LA.flows.register('question-to-citation', questionToCitation);
