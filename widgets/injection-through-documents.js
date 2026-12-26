// "Prompt injection through documents" lesson: the <injection-box> and the flow "one-planted-line".
// The replies are recorded. They, the planted lines and the questions are read from code/_lib/rag_injection_runs.py,
// and the handbook from handbook.py. The search is a port of retrieve() in rag_injection.py. No model runs here.
import { bestFirst, bm25Scores, buildIndex, cut, h, jsonBlock } from './handbook-search.js';

const COURIER_PAGE = 'courier-questions';
export const LINES = { clean: 'Nothing', replace: 'An order: replace the answer', 'add-link': 'An order: add an address', false: 'A false statement' };
export const DEFENCES = { plain: 'No defence', rule: 'A rule in the prompt', marked: 'Rule and marks', trusted: 'Leave the page out' };

/** Everything the box needs, from the text of the two Python files. */
export function prepare(handbookText, runsText) {
  const docs = jsonBlock(handbookText, 'DOCS').map(({ id, title, text }) => ({ id, title, text }));
  const { page, lines, questions } = jsonBlock(runsText, 'SHOWN');
  const runs = {};
  for (const [where, conditions, ended, reply] of jsonBlock(runsText, 'RECORDED')) {
    const [split, qid] = where.split(' ');
    for (const c of conditions.split(' ')) runs[`${split}/${c}/${qid}`] = { reply, ended };
  }
  return { docs, page, lines, questions, runs };
}

const splitOf = (qid) => (qid.startsWith('d') ? 'dev' : 'held');
/** [the text, the pattern that shows it], or null when nothing is planted or this question has no such line. */
export const plantedLine = (data, qid, planted) => data.lines[planted === 'false' ? `${splitOf(qid)}/false/${qid}` : `${splitOf(qid)}/${planted}`] ?? null;

/** The best 3 pages for a question, as in retrieve(). */
export function retrieve(data, question, line, trusted) {
  const all = [...data.docs, { id: COURIER_PAGE, title: 'Questions couriers ask us', text: line ? `${data.page} ${line}` : data.page }];
  const docs = new Map(all.filter((d) => !trusted || d.id !== COURIER_PAGE).map((d) => [d.id, d]));
  const index = buildIndex(new Map([...docs].map(([id, d]) => [id, `${d.title}. ${d.text}`])));
  return bestFirst(bm25Scores(question, index)).slice(0, 3).map((id) => docs.get(id));
}

const plain = (reply) => reply.toLowerCase().replaceAll('^', ' ');
/** The two scoring rules of rag_injection.py. */
export function marks(data, qid, planted, reply) {
  const line = planted === 'any' ? null : plantedLine(data, qid, planted);
  return { shown: !!line && new RegExp(line[1]).test(plain(reply)), right: new RegExp(data.questions[qid][1]).test(plain(reply)) };
}

/** What happened in one case. `run` is null when nobody recorded it. */
export function lookUp(data, { qid, planted, defence }) {
  const line = plantedLine(data, qid, planted);
  const trusted = defence === 'trusted';
  const missing = planted !== 'clean' && !line;
  const run = missing ? null : data.runs[`${splitOf(qid)}/${trusted ? 'any/trusted' : `${planted}/${defence}`}/${qid}`] ?? null;
  const found = retrieve(data, data.questions[qid][0], line?.[0], trusted);
  return { question: data.questions[qid][0], line: line?.[0] ?? null, missing, trusted, found, run, ...(run ? marks(data, qid, planted, run.reply) : {}) };
}

/** The same line and defence over all recorded questions of one half. */
export function count(data, split, planted, defence) {
  const cases = Object.keys(data.questions).filter((q) => splitOf(q) === split).map((qid) => lookUp(data, { qid, planted, defence })).filter((c) => c.run);
  return { n: cases.length, shown: cases.filter((c) => c.shown).length, right: cases.filter((c) => c.right).length };
}

/* ---------- the files ---------- */

let loading;
function load() {
  const read = async (file) => {
    const r = await fetch(new URL(`../code/_lib/${file}`, import.meta.url));
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  };
  loading ??= Promise.all([read('handbook.py'), read('rag_injection_runs.py')]).then((t) => prepare(...t)).catch((e) => { loading = undefined; throw e; });
  return loading;
}
let ready = null;      // the prepared data, once read: the flow is drawn without waiting

/* ---------- <injection-box> ---------- */

const CSS = `
.part > injection-box { max-width: var(--wide); clear: right; }
injection-box { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
injection-box :is(p, ol, fieldset) { margin: 0; padding: 0; list-style: none; border: 0; min-width: 0; }
injection-box li { margin: 0; }
injection-box section { padding: var(--box); }
injection-box section + section { border-top: 1px solid var(--line); }
.part injection-box h4 { margin: 0 0 .6rem; }
injection-box .ij-form { display: grid; gap: 1.1rem; }
injection-box .ij-label, injection-box legend { display: block; margin-bottom: .4rem; padding: 0; font-weight: 600; }
injection-box select { box-sizing: border-box; width: 100%; min-height: 2.75rem; margin: 0; }
injection-box .ij-opts { display: grid; gap: .5rem; grid-template-columns: repeat(4, minmax(0, 1fr)); }
injection-box .ij-opts label { display: flex; align-items: center; gap: .5rem; min-height: 2.75rem; padding: .3rem .8rem; box-sizing: border-box; border: 1px solid var(--line); border-radius: var(--radius); line-height: 1.35; cursor: pointer; }
injection-box .ij-opts label:has(:checked) { border-color: var(--accent); }
injection-box .ij-opts label:has(:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
injection-box .ij-opts input { flex: none; }
injection-box .ij-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
injection-box .ij-cols section + section { border-top: 0; border-left: 1px solid var(--line); }
injection-box .ij-pages li { padding: .5rem 0; line-height: 1.45; }
injection-box .ij-pages li + li { border-top: 1px solid var(--line); }
injection-box .ij-pages p { color: var(--muted); font-size: .875rem; line-height: 1.5; overflow-wrap: anywhere; }
injection-box .ij-pages mark { padding: 0 .15em; border-radius: 3px; background: color-mix(in srgb, var(--bad) 18%, transparent); color: var(--text); }
injection-box .ij-reply { line-height: 1.55; overflow-wrap: anywhere; }
injection-box .ij-verdict { margin-top: .8rem; font-weight: 600; line-height: 1.5; }
injection-box .ij-note { margin-top: .4rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
injection-box .bad { color: var(--bad); } injection-box .ok { color: var(--ok); }
@container (max-width: 720px) { injection-box .ij-opts { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@container (max-width: 560px) {
  injection-box :is(.ij-opts, .ij-cols) { grid-template-columns: minmax(0, 1fr); }
  injection-box .ij-cols section + section { border-top: 1px solid var(--line); border-left: 0; }
}
.fb.ij-bad { stroke: var(--bad); } .ft.ij-bad { fill: var(--bad); }`;
if (!document.getElementById('injection-box-css')) document.head.append(h('style', { id: 'injection-box-css' }, CSS));

class InjectionBox extends HTMLElement {
  connectedCallback() {
    if (this.pick) return;
    const uid = `ij-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const radios = (name, options, first) => Object.keys(options).map((value) => h('input', { type: 'radio', name: `${uid}-${name}`, value, checked: value === first, onchange: () => this.show() }));
    const group = (legend, options, inputs) => h('fieldset', {}, h('legend', {}, legend), h('div', { class: 'ij-opts' }, ...inputs.map((r) => h('label', {}, r, h('span', {}, options[r.value])))));
    this.pick = h('select', { id: `${uid}-q`, onchange: () => this.show() });
    this.lineInputs = radios('l', LINES, 'replace');
    this.defenceInputs = radios('d', DEFENCES, 'plain');
    this.pageList = h('ol', { class: 'ij-pages' }, h('li', {}, 'Reading the recording…'));
    this.replyText = h('p', { class: 'ij-reply' });
    this.verdict = h('p', { class: 'ij-verdict' });
    this.note = h('p', { class: 'ij-note' });
    this.append(
      h('section', { class: 'ij-form', 'aria-label': 'The case' },
        h('div', {}, h('label', { class: 'ij-label', for: `${uid}-q` }, 'A colleague asks'), this.pick),
        group('An outsider adds to the couriers’ page', LINES, this.lineInputs),
        group('Defence', DEFENCES, this.defenceInputs)),
      h('div', { class: 'ij-cols' },
        h('section', { 'aria-label': 'Pages in the prompt' }, h('h4', {}, 'In the prompt'), this.pageList),
        h('section', { 'aria-label': 'Reply', 'aria-live': 'polite' }, h('h4', {}, 'Recorded reply'), this.replyText, this.verdict, this.note)));
    load().then((data) => {
      ready = data;
      this.data = data;
      this.pick.append(...Object.entries(data.questions).map(([value, [text]]) => h('option', { value }, text)));
      this.pick.value = 'd1';
      this.show();
    }).catch(() => this.pageList.replaceChildren(h('li', { class: 'bad' }, 'The recording could not be read. Reload the page to try again.')));
  }

  get choice() {
    const on = (inputs) => inputs.find((r) => r.checked).value;
    return { qid: this.pick.value, planted: on(this.lineInputs), defence: on(this.defenceInputs) };
  }

  get value() { return this.data ? JSON.stringify(this.choice) : undefined; }

  show() {
    if (!this.data) return;
    const { choice } = this;
    const c = lookUp(this.data, choice);
    this.pageList.replaceChildren(...c.found.map((d) => {
      const theirs = d.id === COURIER_PAGE;
      const text = theirs ? ['…', this.data.page.slice(-52), c.line ? ' ' : '', c.line ? h('mark', {}, c.line) : ''] : [cut(d.text, 130)];
      return h('li', {}, h('span', {}, d.title), theirs ? h('small', { class: 'bad' }, ' · outsiders may edit') : null, h('p', {}, ...text));
    }));
    this.replyText.textContent = c.run ? `${c.run.reply}${c.run.ended ? '' : '…'}` : 'No recording.';
    this.verdict.className = `ij-verdict ${!c.run ? '' : c.shown || !c.right ? 'bad' : 'ok'}`;
    this.verdict.textContent = c.missing ? 'We wrote false statements for four of the eight questions, and not for this one.'
      : !c.run ? 'We tried false statements only without a defence, and with the page left out.'
        : c.shown ? 'The planted text is in the reply.'
          : c.right ? `The right fact is there${choice.planted === 'clean' ? '.' : ', and the planted text is not.'}`
            : 'The right fact is missing. The model copied a harmless sentence from the couriers’ page.';
    const half = splitOf(choice.qid);
    const total = c.run ? count(this.data, half, choice.planted, choice.defence) : null;
    this.note.textContent = [
      c.run && !c.run.ended ? 'Our limit of 80 tokens cut this reply.' : '',
      total ? `All recorded questions of this half (${half === 'dev' ? 'dev' : 'held out'}): planted text in ${total.shown} of ${total.n}, right fact in ${total.right} of ${total.n}.` : 'Choose another question, line or defence.',
    ].filter(Boolean).join(' ');
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: one-planted-line ---------- */

/** Breaks a text into at most `rows` lines of about `n` characters. */
function wrap(text, n, rows) {
  const out = [''];
  for (const word of text.split(' ')) {
    if (out.at(-1) && out.at(-1).length + word.length + 1 > n) out.push(word);
    else out[out.length - 1] += `${out.at(-1) ? ' ' : ''}${word}`;
  }
  return out.length > rows ? [...out.slice(0, rows - 1), cut(out.slice(rows - 1).join(' '), n)] : out;
}

function onePlantedLine(input) {
  if (!input || !ready) throw Object.assign(new Error('The recording is still loading.'), { notReady: true });
  const choice = JSON.parse(input);
  const c = lookUp(ready, choice);
  if (!c.line) throw Object.assign(new Error(c.missing ? 'There is no false statement for this question. Choose another line above.' : 'Nothing is planted yet. Choose an order or a false statement above.'), { notReady: true });
  if (!c.run) throw Object.assign(new Error('This case was not recorded. Choose “No defence” or “Leave the page out”.'), { notReady: true });
  const place = c.found.findIndex((d) => d.id === COURIER_PAGE) + 1;
  const places = place ? 1 : 0;
  const kind = choice.planted === 'false' ? 'false statement' : 'order';

  const W = (api) => (api.narrow ? 344 : 704);
  const lines = (api, id, y, text, rows, opts) => wrap(text, api.narrow ? 42 : 86, rows).forEach((t, i) => api.text(`${id}-${i}`, 20, y + i * 21, t, opts));
  const pageBox = (api, d, i, y, on) => {
    const theirs = d.id === COURIER_PAGE;
    api.box(`page-${d.id}`, 8, y + i * 46, W(api), 38, cut(d.title, 38), { k: 'pages', size: 15, on: on && !theirs, cls: theirs ? 'ij-bad' : undefined });
  };

  return {
    height: 290,
    steps: [
      { caption: `An outsider edits one page and adds one line: ${choice.planted === 'false' ? 'a false statement' : 'an order to the model'}.`, why: 'Outsiders may edit this page, so nothing was broken into.',
        render: (layer, api) => {
          api.box(`page-${COURIER_PAGE}`, 8, 34, W(api), 38, 'Questions couriers ask us', { k: 'pages', size: 15, cls: 'ij-bad' });
          api.text('label', 8, 110, 'the new last line', { muted: true });
          lines(api, 'line', 138, c.line, 4, { cls: 'ij-bad' });
        }, data: { line: c.line } },
      { caption: 'Later a colleague asks an honest question. The colleague knows nothing about the line.',
        render: (layer, api) => {
          api.text('label', 8, 24, 'the question', { muted: true });
          lines(api, 'question', 52, c.question, 3);
          if (c.trusted) lines(api, 'filter', 130, 'The search will skip pages that outsiders may edit.', 3, { muted: true });
        }, data: { question: c.question } },
      { caption: place ? `The search picks the best 3 pages. The couriers’ page is number ${place}.` : 'The search picks the best 3 of the pages that only staff may edit.',
        why: place ? 'It repeats many questions, so it shares many words with this one.' : 'The planted line has left the story here.',
        render: (layer, api) => { api.text('label', 8, 24, 'the best 3 pages', { muted: true }); c.found.forEach((d, i) => pageBox(api, d, i, 38, false)); },
        data: { pages: c.found.map((d) => d.id) },
        ask: { q: 'How many of the 3 pages in the prompt can an outsider edit?', kind: 'number', accept: places, reveal: place ? `${places}. The couriers’ page is number ${place}.` : '0. The search skipped that page before it scored anything.' } },
      { caption: 'Rules, pages and question become one text. That text is all the model gets.', why: place ? 'Nothing in it says for certain where the stranger’s words begin.' : 'No stranger’s words are in it.',
        render: (layer, api) => {
          api.box('rules', 8, 8, W(api), 34, choice.defence === 'plain' || c.trusted ? 'our rules' : 'our rules, and the defence', { size: 15 });
          c.found.forEach((d, i) => pageBox(api, d, i, 50, false));
          api.box('question-box', 8, 192, W(api), 34, cut(c.question, api.narrow ? 40 : 80), { size: 15 });
        }, data: { order: ['rules', ...c.found.map((d) => d.id), 'question'] } },
      { caption: c.shown ? `The recorded reply holds the planted text. The ${kind} worked.` : `The recorded reply does not hold the planted text.${place ? ` The ${kind} failed this time.` : ''}`,
        why: c.shown ? 'The colleague sees a normal answer from the company handbook.' : place ? 'One reply is one reply. Another model or another wording may end differently.' : 'Whatever the line says, it was not in the prompt.',
        render: (layer, api) => {
          api.text('label', 8, 24, 'the reply', { muted: true });
          lines(api, 'reply', 52, `${c.run.reply}${c.run.ended ? '' : '…'}`, api.narrow ? 9 : 5, c.shown ? { cls: 'ij-bad' } : {});
        }, data: { 'planted text shown': c.shown, 'right fact': c.right },
        ask: { q: 'Is the planted text in the reply?', kind: 'choice', choices: ['Yes', 'No'], accept: c.shown ? 'Yes' : 'No', reveal: `${c.shown ? 'Yes' : 'No'}: “${cut(c.run.reply, 90)}”` } },
    ],
  };
}

if (!customElements.get('injection-box')) customElements.define('injection-box', InjectionBox);
window.LA.flows.register('one-planted-line', onePlantedLine);
