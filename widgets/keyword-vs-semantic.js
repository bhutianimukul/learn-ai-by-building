// "Keyword against semantic" lesson: the <side-by-side> box and the flow "two-rulers".
// Both searches come from handbook-search.js. The judging is a port of code/_lib/side_by_side.py.
// A question that is not in the recording is embedded by the same model in the browser, after the reader presses Load.
import { localModel } from '../js/local-model.js';
import { bestFirst, bm25Scores, buildIndex, cut, h, jsonBlock, titleOf, tokenize } from './handbook-search.js';

const KIND = 'embed';
const SHOWN = 5;
const START = 'The doors are frozen shut';
const NOT_FOUND = 999;
const two = (x) => x.toFixed(2).replace('-', '−');
const shown = (p) => (p === NOT_FOUND ? 'not found' : String(p));

/* ---------- the judging, as in side_by_side.py ---------- */

export const place = (ranking, answers) => { const i = ranking.findIndex((id) => answers.includes(id)); return i < 0 ? NOT_FOUND : i + 1; };
export const winner = (words, meaning) => (words === meaning ? 'tie' : words < meaning ? 'words' : 'meaning');

/** [[word, points]] that one page earned, largest first. The points of a word asked twice are added. */
export function wordPoints(question, id, index) {
  const points = new Map();
  for (const word of tokenize(question)) {
    const p = bm25Scores(word, index).get(id);
    if (p) points.set(word, (points.get(word) ?? 0) + p);
  }
  return [...points].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
}

const unit = (v) => { const size = Math.hypot(...v); return Array.from(v, (x) => x / size); };
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);

/** Both searches over the handbook. `ask(question, vector)`; without a vector the meaning side is null. */
export function makeSides(docs, vectors) {
  const texts = new Map(docs.map((d) => [d.id, `${d.title}. ${d.text}`]));
  const index = buildIndex(texts);
  const rows = new Map([...texts].map(([id, text]) => [id, unit(vectors[text])]));
  return {
    index,
    ask(question, vector = vectors[question]) {
      const words = bm25Scores(question, index);
      const q = vector && unit(vector);
      const meaning = q && new Map([...rows].map(([id, row]) => [id, dot(row, q)]));
      return { words: { scores: words, ranking: bestFirst(words) }, meaning: meaning ? { scores: meaning, ranking: bestFirst(meaning) } : null };
    },
  };
}

async function read(file, ...blocks) {
  const r = await fetch(new URL(`../code/_lib/${file}`, import.meta.url));
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const text = await r.text();
  return blocks.map((name) => jsonBlock(text, name));
}

/* ---------- <side-by-side> ---------- */

const CSS = `
.part > side-by-side { max-width: var(--wide); clear: right; }
side-by-side { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
side-by-side :is(p, ol) { margin: 0; padding: 0; list-style: none; }
side-by-side li { margin: 0; }
side-by-side [hidden] { display: none !important; }
side-by-side section { padding: var(--box); }
side-by-side section + section { border-top: 1px solid var(--line); }
.part side-by-side h4 { margin: 0 0 .5rem; }
side-by-side .sb-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
side-by-side .sb-error { color: var(--bad); }
side-by-side .sb-error:empty { display: none; }
side-by-side label { display: block; margin: 0 0 .4rem; font-weight: 600; }
side-by-side :is(select, input) { width: 100%; min-height: 2.75rem; box-sizing: border-box; font-size: 1rem; }
side-by-side .sb-fields { display: grid; gap: 1rem; }
side-by-side .sb-ask { display: flex; gap: .6rem; }
side-by-side .sb-ask input { flex: 1; min-width: 0; }
side-by-side .sb-lists { display: grid; grid-template-columns: 1fr 1fr; gap: 1.6rem; }
side-by-side .sb-lists > div { min-width: 0; }
side-by-side .sb-lists li { padding: .4rem 0; border-top: 1px solid var(--line); line-height: 1.4; font-size: .9375rem; }
side-by-side .sb-lists small { display: block; color: var(--muted); font-size: .8125rem; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
side-by-side .sb-lists .right { color: var(--accent); font-weight: 600; }
side-by-side .sb-verdict { font-size: 1.0625rem; line-height: 1.5; }
side-by-side .sb-count { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem 1.6rem; font-variant-numeric: tabular-nums; }
side-by-side .sb-count b { font-weight: 600; }
@container (max-width: 560px) { side-by-side .sb-lists { grid-template-columns: 1fr; gap: 1.2rem; } }`;
if (!document.getElementById('side-by-side-css')) document.head.append(h('style', { id: 'side-by-side-css' }, CSS));

let last = null; // what the box shows now, for the flow

class SideBySide extends HTMLElement {
  connectedCallback() {
    if (this.pick) return;
    const uid = `sb-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.count = new Map(); // question -> winner
    this.typed = new Map(); // question -> embedding made in this browser
    this.chosen = new Map(); // typed question -> the page the reader calls right
    this.question = START;
    this.status = h('p', { class: 'sb-note', role: 'status' }, 'Reading the handbook…');
    this.error = h('p', { class: 'sb-error', role: 'alert' });
    this.pick = h('select', { id: `${uid}-q`, onchange: () => { if (this.pick.value) this.ask(this.pick.value); } });
    this.field = h('input', { id: `${uid}-t`, type: 'text', maxlength: 200, autocomplete: 'off' });
    this.rightPage = h('select', { id: `${uid}-r`, onchange: () => { this.chosen.set(this.question, this.rightPage.value); this.draw(); } });
    this.loadButton = h('button', { type: 'button', class: 'btn primary', onclick: () => this.load() }, `Load the embedding model (about ${localModel.info(KIND).sizeMB} MB, first visit only)`);
    this.loadNote = h('p', { class: 'sb-note', style: 'margin-bottom:.6rem' });
    this.loadPanel = h('div', { hidden: true }, this.loadNote, this.loadButton);
    this.lists = h('div', { class: 'sb-lists' });
    this.verdict = h('p', { class: 'sb-verdict', role: 'status' });
    this.counts = h('div', { class: 'sb-count' });
    this.body = h('div', { hidden: true },
      h('section', { 'aria-label': 'Question' }, h('div', { class: 'sb-fields' },
        h('div', {}, h('label', { for: `${uid}-q` }, 'Pick a labelled question'), this.pick),
        h('form', { onsubmit: (e) => { e.preventDefault(); const q = this.field.value.trim(); if (q) this.ask(q); } },
          h('label', { for: `${uid}-t` }, 'Or type your own'), h('div', { class: 'sb-ask' }, this.field, h('button', { type: 'submit', class: 'btn primary' }, 'Search'))),
        h('div', {}, h('label', { for: `${uid}-r` }, 'The right page'), this.rightPage))),
      h('section', { 'aria-label': 'Results' }, h('p', { class: 'sb-note', style: 'margin-bottom:.9rem' }, 'Question: ', this.asked = h('span', {})), this.lists, h('div', { style: 'margin-top:1rem' }, this.loadPanel)),
      h('section', { 'aria-label': 'Verdict' }, this.verdict),
      h('section', { 'aria-label': 'Your count' }, h('h4', {}, 'Your count so far'), this.counts));
    this.append(h('section', {}, this.status, this.error), this.body);
    this.start();
  }

  get value() { return this.question ?? ''; }

  async start() {
    try {
      const [[docs, questions], [vectors]] = await Promise.all([read('handbook.py', 'DOCS', 'QUESTIONS'), read('handbook_vectors.py', 'VECTORS')]);
      this.docs = new Map(docs.map((d) => [d.id, d]));
      this.labelled = new Map(questions.map((q) => [q.text, q]));
      this.sides = makeSides(docs, vectors);
      this.recorded = vectors;
    } catch {
      this.status.textContent = '';
      this.error.textContent = 'The handbook could not be read. Reload the page to try again.';
      return;
    }
    const kinds = { words: 'Uses the page’s own words', meaning: 'Says it in other words', version: 'Two pages look right' };
    this.pick.append(h('option', { value: '' }, 'Your own question'), ...Object.entries(kinds).map(([kind, label]) => h('optgroup', { label }, ...[...this.labelled.values()].filter((q) => q.kind === kind).map((q) => h('option', { value: q.text }, q.text)))));
    this.rightPage.append(h('option', { value: '' }, 'Choose a page'), ...[...this.docs.keys()].map((id) => h('option', { value: id }, titleOf(this.docs, id))));
    this.body.hidden = false;
    this.ask(START);
  }

  async ask(question) {
    this.question = question;
    this.error.textContent = '';
    this.loadPanel.hidden = true;
    if (!this.vectorFor(question) && localModel.isReady(KIND)) await this.embed(question);
    if (question === this.question) this.draw();
  }

  vectorFor(question) { return this.typed.get(question) ?? (Object.hasOwn(this.recorded, question) ? this.recorded[question] : undefined); }

  async embed(question) {
    try { this.typed.set(question, Array.from((await localModel.embed([question]))[0])); } catch (e) { this.error.textContent = `The model could not read the question: ${e.message}`; }
  }

  async load() {
    this.loadButton.disabled = true;
    this.error.textContent = '';
    try {
      await localModel.load(KIND, { onProgress: (p) => { this.loadNote.textContent = p.text; } });
      await this.ask(this.question);
    } catch (e) {
      this.error.textContent = e.message;
    } finally {
      this.loadButton.disabled = false;
    }
  }

  draw() {
    const { question, docs } = this;
    const label = this.labelled.get(question);
    const right = label ? label.answers[0] : this.chosen.get(question) || '';
    const run = this.sides.ask(question, this.vectorFor(question));
    this.pick.value = label ? question : '';
    this.rightPage.value = right;
    this.rightPage.disabled = Boolean(label);
    this.asked.textContent = `“${question}”`;
    this.status.textContent = this.typed.has(question) ? 'Both searches ran on your device. The model read this question in your browser.' : 'Both searches ran on your device. The embeddings of the handbook are a recording.';

    const list = (title, side, empty, small) => h('div', {}, h('h4', {}, title), side && side.ranking.length
      ? h('ol', {}, ...side.ranking.slice(0, SHOWN).map((id, i) => h('li', { class: id === right ? 'right' : null }, `${i + 1}. ${titleOf(docs, id)}${id === right ? ' ✓' : ''}`, h('small', {}, small(id)))))
      : h('p', { class: 'sb-note' }, empty));
    this.lists.replaceChildren(
      list('Words (BM25)', run.words, 'No page shares a word with this question.', (id) => `${two(run.words.scores.get(id))} = ${wordPoints(question, id, this.sides.index).slice(0, 4).map(([w, p]) => `${w} ${two(p)}`).join(' + ')}${wordPoints(question, id, this.sides.index).length > 4 ? ' + …' : ''}`),
      list('Meaning (cosine)', run.meaning, 'The model has not read this question yet.', (id) => `cosine ${two(run.meaning.scores.get(id))}`));
    this.loadPanel.hidden = Boolean(run.meaning);
    if (!run.meaning && !this.loadButton.disabled) this.loadNote.textContent = 'This question is not in the recording, so the model has to read it. It runs in your browser. Nothing you type is sent anywhere.';

    if (run.meaning && right) {
      const w = place(run.words.ranking, [right]);
      const m = place(run.meaning.ranking, [right]);
      const won = winner(w, m);
      this.count.set(question, won);
      this.verdict.replaceChildren(h('b', {}, { words: 'Words win.', meaning: 'Meaning wins.', tie: 'A tie.' }[won]), ` The right page is at place ${shown(w)} by words and ${shown(m)} by meaning.`.replace('place not found', 'no place'));
      last = { question, right, title: titleOf(docs, right), w, m, won, points: wordPoints(question, right, this.sides.index), score: run.words.scores.get(right) ?? 0,
        cosine: run.meaning.scores.get(right), returned: run.words.ranking.length,
        topWords: run.words.ranking.length ? { title: titleOf(docs, run.words.ranking[0]), score: run.words.scores.get(run.words.ranking[0]) } : null,
        topMeaning: { title: titleOf(docs, run.meaning.ranking[0]), score: run.meaning.scores.get(run.meaning.ranking[0]) } };
    } else {
      this.verdict.textContent = run.meaning ? 'Choose the right page to see who wins.' : 'Load the model to compare both sides.';
      last = null;
    }
    const n = (side) => [...this.count.values()].filter((x) => x === side).length;
    this.counts.replaceChildren(h('span', {}, 'words ', h('b', {}, String(n('words')))), h('span', {}, 'meaning ', h('b', {}, String(n('meaning')))), h('span', {}, 'ties ', h('b', {}, String(n('tie')))),
      h('button', { type: 'button', class: 'btn', onclick: () => { this.count.clear(); this.draw(); } }, 'Start again'));
    this.dispatchEvent(new CustomEvent('flow:input', { detail: last ?? { waiting: true }, bubbles: true }));
  }
}

/* ---------- flow: two-rulers ---------- */

export function twoRulers(input) {
  const run = input?.title ? input : input?.waiting ? null : last;
  if (!run) throw Object.assign(new Error('Pick a question in the box above, with a right page.'), { notReady: true });
  const { question, title, w, m, won, points, score, cosine, returned, topWords, topMeaning } = run;
  const top = points.slice(0, 5);
  const rest = points.slice(5).reduce((s, [, p]) => s + p, 0);
  const wrap = (text, width) => {
    const out = [''];
    for (const word of text.split(' ')) if (!out.at(-1) || `${out.at(-1)} ${word}`.length <= width) out[out.length - 1] = `${out.at(-1)} ${word}`.trim(); else out.push(word);
    return (out.length > 3 ? [...out.slice(0, 2), cut(`${out[2]} …`, width)] : out).join('\n');
  };
  const start = (layer, api) => {
    api.box('q', 10, 10, api.W - 20, 76, wrap(`“${question}”`, api.narrow ? 36 : 80), { size: 14, k: 'question' });
    api.box('page', 10, 120, api.W - 20, 48, cut(title, api.narrow ? 36 : 70), { on: true, sub: 'the right page', k: 'page' });
  };
  const barMax = Math.max(1.5, ...top.map(([, p]) => p));
  const words = (layer, api) => {
    api.text('head', 10, 22, w === NOT_FOUND ? 'No word in common' : `Words the page shares: ${two(score)} points`, { size: 15 });
    if (!top.length) api.text('none', 10, 60, 'BM25 does not return this page.', { muted: true });
    const x0 = api.narrow ? 110 : 150;
    top.forEach(([word, p], i) => {
      const y = 40 + i * 34;
      api.text(`w-${i}`, 10, y + 18, cut(word, 13), { mono: true, size: 13 });
      api.box(`b-${i}`, x0, y, Math.max(6, (p / barMax) * (api.W - x0 - 70)), 24, '', { on: i === 0, k: 'points' });
      api.text(`p-${i}`, api.W - 10, y + 18, two(p), { anchor: 'end', size: 13 });
    });
    if (rest) api.text('rest', 10, 40 + top.length * 34 + 16, `and ${two(rest)} from other words`, { muted: true, size: 13 });
  };
  const meaning = (layer, api) => {
    const X = (c) => 20 + Math.max(0, Math.min(1, c)) * (api.W - 40);
    api.text('head', 10, 22, `The page’s cosine: ${two(cosine)}`, { size: 15 });
    api.arrow('axis', 20, 100, api.W - 20, 100, { dim: true });
    api.text('zero', 20, 124, '0', { anchor: 'middle', muted: true, size: 13 });
    api.text('one', api.W - 20, 124, '1', { anchor: 'middle', muted: true, size: 13 });
    if (m !== 1) api.box('best', X(topMeaning.score) - 7, 82, 14, 36, '', { k: 'cosines' });
    api.box('page', X(cosine) - 7, 72, 14, 56, '', { on: true, k: 'cosines' });
    api.text('leg', 10, 160, m === 1 ? 'No page is closer to the question.' : `Closest: ${cut(topMeaning.title, api.narrow ? 24 : 60)} (${two(topMeaning.score)})`, { muted: true, size: 13 });
  };
  const verdict = (layer, api) => {
    const bw = api.narrow ? 160 : 320;
    api.box('W', 10, 20, bw, 84, w === NOT_FOUND ? 'not found' : `place ${w}`, { sub: 'words', on: won === 'words', dim: won === 'meaning', k: 'places', size: 17 });
    api.box('M', api.W - 10 - bw, 20, bw, 84, `place ${m}`, { sub: 'meaning', on: won === 'meaning', dim: won === 'words', k: 'places', size: 17 });
    api.text('v', api.W / 2, 142, { words: 'Words win', meaning: 'Meaning wins', tie: 'A tie' }[won], { anchor: 'middle', size: 17 });
  };
  const places = { words: w === NOT_FOUND ? 'not found' : w, meaning: m };
  const names = { words: 'Words', meaning: 'Meaning', tie: 'A tie' };
  return {
    height: 230,
    steps: [
      { caption: 'One question, one page that answers it.', why: 'The page was marked as right before the search.', render: start, data: { question, page: title } },
      { caption: w === NOT_FOUND ? 'By words: nothing in common.' : `By words: ${two(score)} points, place ${w} of ${returned} returned.`, why: w > 1 && topWords ? `First is “${topWords.title}” with ${two(topWords.score)}.` : 'No page has more points.', render: words, data: { points: Object.fromEntries(points.map(([word, p]) => [word, Number(p.toFixed(2))])) } },
      { caption: `By meaning: cosine ${two(cosine)}.`, why: 'The whole question is one point. No single word can be read off.', render: meaning, data: { cosines: { rightPage: Number(cosine.toFixed(3)), best: Number(topMeaning.score.toFixed(3)) } } },
      { caption: won === 'tie' ? 'Same place on both sides.' : `${names[won]} put it higher.`, why: 'Points and cosines have different units. Only the places can be compared.', render: verdict, data: { places },
        ask: { q: `Words: ${w === NOT_FOUND ? 'not found' : `place ${w}`}. Meaning: ${m === 1 ? 'no page is closer' : `place ${m}`}. Who wins?`, choices: ['Words', 'Meaning', 'A tie'], accept: names[won], reveal: 'The smaller place wins, and a page that was not found loses to any place.' } },
    ],
  };
}

if (!customElements.get('side-by-side')) customElements.define('side-by-side', SideBySide);
window.LA.flows.register('two-rulers', twoRulers);
