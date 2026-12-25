// "RAG from scratch" lesson: the <rag-lab> box and the flow "rag-run".
// Every prompt and every reply shown is a recording. The mark is computed here from the reply, by the rules of code/_lib/rag.py.
import { cut, h } from './handbook-search.js';
import { loadRuns } from './rag-data.js';

const WAYS = {
  rag: 'The best 3 documents',
  alone: 'No documents',
  wrong: 'One wrong document',
  norule: 'Best 3, without the rule “Not in the documents”',
  nodate: 'Best 3, without their dates',
};
const START = 'q04';

/** What happened, in one sentence, and which part is to blame: "search", "model" or null. */
function judge(run, question) {
  const { label, sources, way } = run;
  const found = sources.some((s) => question.answers.includes(s));
  if (!question.answers.length) {
    return label === 'not found' ? { text: 'No document answers this question, and the model says so.', blame: null }
      : { text: 'No document answers this question. The model made something up.', blame: 'model' };
  }
  if (way === 'alone') {
    return label === 'not found' ? { text: 'The model had nothing to read, and says that it does not know.', blame: null }
      : label === 'right' ? { text: 'The reply contains the right fact. The model had nothing to read, so it is a lucky guess.', blame: null }
        : { text: 'The model had nothing to read. It answered anyway, and the handbook’s fact is not in the reply.', blame: 'model' };
  }
  if (!found) {
    return label === 'not found' ? { text: 'The search missed the right document. The model noticed that the answer was not there.', blame: 'search' }
      : { text: 'The search missed the right document, and the model answered all the same.', blame: 'search' };
  }
  return {
    right: { text: 'The right document was in the prompt, and its fact is in the reply.', blame: null },
    old: { text: 'Both versions were in the prompt. The model used the old one.', blame: 'model' },
    'not found': { text: 'The right document was in the prompt. The model says that it is not.', blame: 'model' },
    other: { text: 'The right document was in the prompt. The fact is not in the reply.', blame: 'model' },
  }[label];
}

const CSS = `
.part > rag-lab { max-width: var(--wide); clear: right; }
rag-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
rag-lab :is(p, ol, fieldset, blockquote) { margin: 0; padding: 0; list-style: none; border: 0; min-width: 0; }
rag-lab li { margin: 0; }
rag-lab section { padding: var(--box); }
rag-lab section + section { border-top: 1px solid var(--line); }
rag-lab section[hidden] { display: none; }
.part rag-lab h4 { margin: 0 0 .5rem; }
rag-lab .rl-label, rag-lab legend { display: block; margin-bottom: .4rem; padding: 0; font-weight: 600; }
rag-lab select { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
rag-lab .rl-form { display: grid; gap: 1.1rem; }
rag-lab .rl-ways { display: grid; gap: .5rem; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); }
rag-lab .rl-ways label { display: flex; align-items: center; gap: .5rem; min-height: 2.75rem; padding: .3rem .8rem; box-sizing: border-box; border: 1px solid var(--line); border-radius: var(--radius); line-height: 1.35; cursor: pointer; }
rag-lab .rl-ways label:has(:checked) { border-color: var(--accent); }
rag-lab .rl-ways label:has(:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
rag-lab .rl-ways label:has(:disabled) { color: var(--muted); cursor: not-allowed; }
rag-lab .rl-ways input { flex: none; }
rag-lab .rl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
rag-lab .rl-error { color: var(--bad); }
rag-lab .rl-docs li { padding: .3rem 0; line-height: 1.5; }
rag-lab .rl-docs .yes { color: var(--ok); }
rag-lab .rl-reply { padding: .1rem 0 .1rem .9rem; border-left: 3px solid var(--accent); white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.55; }
rag-lab .rl-judge { margin-top: .8rem; font-weight: 600; line-height: 1.5; }
rag-lab details { margin-top: .6rem; }
rag-lab summary { padding: .4rem 0; cursor: pointer; }
rag-lab pre { max-height: 20rem; margin: .4rem 0 0; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; font-size: .8125rem; line-height: 1.5; }`;
if (!document.getElementById('rag-lab-css')) document.head.append(h('style', { id: 'rag-lab-css' }, CSS));

let last = null;

class RagLab extends HTMLElement {
  connectedCallback() {
    if (this.question) return;
    const id = `rl-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.question = h('select', { id: `${id}-q`, onchange: () => this.show() });
    this.radios = Object.keys(WAYS).map((way) => h('input', { type: 'radio', name: `${id}-w`, value: way, checked: way === 'rag', onchange: () => this.show() }));
    this.status = h('p', { class: 'rl-note', role: 'status' }, 'Reading the recording…');
    this.docs = h('ol', { class: 'rl-docs' });
    this.prompt = h('pre', { tabindex: 0 });
    this.size = h('span', {});
    this.reply = h('blockquote', { class: 'rl-reply' });
    this.verdict = h('p', { class: 'rl-judge' });
    this.found = h('section', { 'aria-label': 'What the model was given', hidden: true }, h('h4', {}, 'In the prompt'), this.docs,
      h('details', {}, h('summary', {}, 'Read the exact prompt ', this.size), this.prompt));
    this.answer = h('section', { 'aria-label': 'Reply', 'aria-live': 'polite', hidden: true }, h('h4', {}, 'The model replied'), this.reply, this.verdict);
    this.append(
      h('section', { class: 'rl-form', 'aria-label': 'Question' },
        h('div', {}, h('label', { class: 'rl-label', for: `${id}-q` }, 'Question'), this.question),
        h('fieldset', {}, h('legend', {}, 'What the model gets to read'), h('div', { class: 'rl-ways' }, ...this.radios.map((r) => h('label', {}, r, h('span', {}, WAYS[r.value]))))),
        this.status),
      this.found, this.answer);
    this.start();
  }

  get value() { return this.question?.value ?? ''; }

  async start() {
    try {
      this.data = await loadRuns();
    } catch {
      this.status.textContent = 'The recording could not be read. Reload the page to try again.';
      this.status.classList.add('rl-error');
      return;
    }
    const group = (label, list) => h('optgroup', { label }, ...list.map((q) => h('option', { value: q.id }, q.text)));
    this.question.append(group('The handbook answers these', this.data.questions.filter((q) => q.answers.length)), group('No document answers these', this.data.questions.filter((q) => !q.answers.length)));
    this.question.value = this.getAttribute('question') ?? START;
    this.show();
  }

  show() {
    if (!this.data) return;
    const { questions, runs } = this.data;
    const question = questions.find((q) => q.id === this.question.value);
    for (const r of this.radios) r.disabled = !runs.has(`${r.value}/${question.id}`);
    if (this.radios.find((r) => r.checked).disabled) this.radios[0].checked = true;
    const way = this.radios.find((r) => r.checked).value;
    const run = runs.get(`${way}/${question.id}`);
    const verdict = judge(run, question);
    this.status.textContent = 'Recorded replies of SmolLM2-1.7B-Instruct, a small open model. Ways that were not recorded for this question are switched off.';
    this.docs.replaceChildren(...(run.sources.length ? run.sources.map((s, i) => h('li', {}, `${i + 1}. ${s}`, question.answers.includes(s) ? h('span', { class: 'yes' }, ' ✓ holds the answer') : null)) : [h('li', { class: 'rl-note' }, 'Only the question.')]));
    this.prompt.textContent = run.messages.map((m) => `${m.role.toUpperCase()}\n${m.content}`).join('\n\n');
    this.size.textContent = `(${run.messages.reduce((n, m) => n + m.content.split(/\s+/).length, 0)} words)`;
    this.reply.textContent = run.reply + (run.ended ? '' : ' …');
    this.verdict.textContent = verdict.text + (run.ended ? '' : ' The limit of 80 tokens cut the reply.');
    this.found.hidden = this.answer.hidden = false;
    last = { question, run, verdict };
    this.dispatchEvent(new CustomEvent('flow:input', { detail: last, bubbles: true }));
  }
}

/* ---------- flow: rag-run ---------- */

function ragRun(input) {
  const now = input?.run ? input : last;
  if (!now) throw Object.assign(new Error('The box above is still reading the recording.'), { notReady: true });
  const { question, run, verdict } = now;
  const wrap = (text, width, max = 3) => {
    const out = [''];
    for (const w of text.replace(/\s+/g, ' ').split(' ')) if (`${out.at(-1)} ${w}`.trim().length <= width || !out.at(-1)) out[out.length - 1] = `${out.at(-1)} ${w}`.trim(); else out.push(w);
    return (out.length > max ? [...out.slice(0, max - 1), cut(`${out[max - 1]}  …`, width)] : out).join('\n');
  };
  const chars = (api) => (api.narrow ? 36 : 78);
  const q = (api) => api.box('q', 10, 10, api.W - 20, 54, wrap(question.text, chars(api), 2), { size: 14, k: 'question' });
  const holds = (s) => question.answers.includes(s);
  const docs = (api, y) => run.sources.forEach((s, i) => api.box(`d${i}`, 10, y + i * 44, api.W - 20, 36, `${i + 1}. ${s}`, { on: holds(s), size: 13, k: 'documents' }));
  const rule = run.way === 'alone' ? 'one instruction, no documents' : run.way === 'norule' ? 'rules, without “Not in the documents”' : 'rules, with “Not in the documents”';
  const system = run.messages[0].content;
  const wordsIn = run.messages.reduce((n, m) => n + m.content.split(/\s+/).length, 0);
  const search = {
    caption: run.sources.length === 1 ? 'Imagine that the search returned this one.' : 'Search: the 3 nearest documents.',
    why: run.sources.some(holds) ? 'The outlined one holds the answer.' : question.answers.length ? 'None of them holds the answer.' : 'There are always three, even when nothing answers.',
    render: (layer, api) => { q(api); docs(api, 84); }, data: { question: question.text, documents: run.sources },
  };
  const steps = [
    { caption: 'A question arrives.', why: 'The model has never seen this handbook.', render: (layer, api) => q(api), data: { question: question.text } },
    ...(run.sources.length ? [search] : []),
    { caption: `The prompt: ${wordsIn} words, for a question of ${question.text.split(/\s+/).length}.`, why: 'This text is all that the model gets.',
      render: (layer, api) => { api.box('r', 10, 10, api.W - 20, 36, rule, { size: 13, k: 'system' }); docs(api, 56); api.box('q', 10, 56 + run.sources.length * 44, api.W - 20, 54, wrap(question.text, chars(api), 2), { size: 14, k: 'question' }); },
      data: { system, question: question.text } },
    { caption: 'The model writes.', why: 'A recorded reply, picked greedily: always the most likely next token.', render: (layer, api) => { api.box('a', 10, 10, api.W - 20, 116, wrap(run.reply, chars(api), 5), { on: true, size: 14, k: 'reply' }); }, data: { reply: run.reply } },
    { caption: verdict.text, why: run.way === 'alone' ? 'Nothing was searched here. This is the model from memory.' : verdict.blame === 'search' ? 'Repair the search first. A better model cannot read what it was not given.' : verdict.blame === 'model' ? 'A better search would not change this.' : 'Read the reply yourself as well: a pattern only looks for the fact.',
      render: (layer, api) => {
        const w = (api.W - 40) / 2;
        api.box('s1', 10, 10, w, 56, 'search', { dim: verdict.blame !== 'search', on: verdict.blame === 'search', k: null });
        api.arrow('ar', 14 + w, 38, 26 + w, 38, {});
        api.box('s2', 30 + w, 10, w, 56, 'model', { dim: verdict.blame !== 'model', on: verdict.blame === 'model', k: null });
        api.text('b', 10, 104, verdict.blame ? `The ${verdict.blame} failed here.` : 'No failure to repair here.', { size: 17 });
      },
      data: { mark: run.label, blame: verdict.blame ?? 'nothing' },
      ask: { q: 'Which part failed?', choices: ['the search', 'the model', 'neither'], accept: verdict.blame ? `the ${verdict.blame}` : 'neither', reveal: verdict.text } },
  ];
  return { height: 240, steps };
}

if (!customElements.get('rag-lab')) customElements.define('rag-lab', RagLab);
window.LA.flows.register('rag-run', ragRun);
