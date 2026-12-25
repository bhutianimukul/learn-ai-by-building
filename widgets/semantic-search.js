// "Semantic search with embeddings" lesson: the <meaning-search> box and the flow "meaning-rank".
// Documents come from code/_lib/handbook.py and recorded embeddings from code/_lib/handbook_vectors.py, the files the Python
// cells use. A question that is not in the recording is embedded by the same model in the browser, after the reader presses Load.
import { localModel } from '../js/local-model.js';

const KIND = 'embed';
const SHOWN = 5;

/* ---------- search, as in semantic.py ---------- */

function normalise(v) {
  const size = Math.hypot(...v);
  return Float64Array.from(v, (x) => x / size);
}
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };

/** Every document with its cosine similarity to the question, best first. Rows must have length 1. */
function rank(question, rows) {
  const q = normalise(question);
  return [...rows].map(([id, row]) => ({ id, score: dot(row, q) })).sort((a, b) => b.score - a.score);
}

/* ---------- the files ---------- */

async function readJson(file, name) {
  const r = await fetch(new URL(`../code/_lib/${file}`, import.meta.url));
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const json = (await r.text()).match(new RegExp(`^${name} = json\\.loads\\(r"""([\\s\\S]*?)"""\\)`, 'm'))?.[1];
  if (!json) throw new Error(`no ${name} in ${file}`);
  return JSON.parse(json);
}
const fullText = (d) => `${d.title}. ${d.text}`;

/* ---------- small helpers ---------- */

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
const minus = (s) => (Number(s) === 0 ? s.replace('-', '') : s.replace('-', '−'));
const two = (x) => minus(x.toFixed(2));
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
/** Where a score sits on the line from −0.2 to 1, between 0 and 1. */
const LOW = -0.2;
const along = (score) => Math.min(1, Math.max(0, (score - LOW) / (1 - LOW)));
const EXAMPLES = ['My computer was taken from my bag on the train', 'The doors are frozen shut', 'What does error E41 mean?', 'How large a refund can a support agent approve?', 'Who won the football match yesterday?'];

/* ---------- <meaning-search> ---------- */

const CSS = `
.part > meaning-search { max-width: var(--wide); clear: right; }
meaning-search { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
meaning-search :is(p, ol) { margin: 0; padding: 0; list-style: none; }
meaning-search li { margin: 0; }
meaning-search [hidden] { display: none !important; }
meaning-search section { padding: var(--box); }
meaning-search section + section { border-top: 1px solid var(--line); }
.part meaning-search h4 { margin: 0 0 .6rem; }
meaning-search .ms-label { display: block; margin-bottom: .4rem; font-weight: 600; }
meaning-search .ms-ask { display: flex; flex-wrap: wrap; gap: .6rem; }
meaning-search .ms-ask input { flex: 1 1 14rem; box-sizing: border-box; min-width: 0; min-height: 2.75rem; margin: 0; }
meaning-search .ms-ask .btn { min-height: 2.75rem; }
meaning-search .ms-buttons { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .7rem; }
meaning-search .ms-buttons .btn { font-weight: 400; font-size: .875rem; }
meaning-search .ms-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
meaning-search .ms-error { color: var(--bad); font-size: .9375rem; line-height: 1.5; }
meaning-search .ms-error:empty { display: none; }
meaning-search .ms-load { display: grid; gap: .6rem; justify-items: start; }
meaning-search .ms-line { position: relative; height: 34px; margin: .25rem 6px 0; border-bottom: 1px solid var(--control); }
meaning-search .ms-line i { position: absolute; bottom: 2px; width: 3px; height: 16px; margin-left: -1px; border-radius: 1px; background: var(--muted); opacity: .75; }
meaning-search .ms-line i.top { height: 28px; background: var(--accent); opacity: 1; }
meaning-search .ms-scale { display: flex; justify-content: space-between; margin: .25rem 0 0; font-variant-numeric: tabular-nums; }
meaning-search .ms-hits > li { padding: .7rem 0; border-top: 1px solid var(--line); }
meaning-search .ms-hits > li:first-child { padding-top: .2rem; border-top: 0; }
meaning-search .ms-top { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 1rem; line-height: 1.5; }
meaning-search .ms-top .s { font-weight: 600; font-variant-numeric: tabular-nums; }
meaning-search details { margin-top: .2rem; font-size: .9375rem; line-height: 1.55; }
meaning-search summary { padding: .25rem 0; color: var(--muted); font-size: .875rem; cursor: pointer; }
@container (max-width: 480px) {
  meaning-search .ms-buttons { display: grid; }
  meaning-search .ms-buttons .btn { justify-content: start; text-align: left; }
  meaning-search :is(.ms-ask, .ms-load) .btn { width: 100%; }
}
.ms-dot { fill: var(--muted); } .ms-dot.on { fill: var(--accent); }
.ms-axis { stroke: var(--control); stroke-width: 1; }`;
if (!document.getElementById('meaning-search-css')) document.head.append(h('style', { id: 'meaning-search-css' }, CSS));

let last = null; // the latest finished search: {question, vector, ranking, titles, source}

class MeaningSearch extends HTMLElement {
  connectedCallback() {
    if (this.field) return;
    const id = `ms-${Math.random().toString(36).slice(2, 8)}`;
    // Typing is not news for the flow player. Only a finished search is.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.vectors = new Map(); // text -> embedding: the recording, and what the model adds
    this.recorded = new Set();
    this.rows = null; // document id -> row of length 1
    this.turn = 0;

    this.field = h('input', { type: 'text', id, maxlength: 200, autocomplete: 'off', value: this.getAttribute('query') ?? EXAMPLES[0] });
    this.status = h('p', { class: 'ms-note', role: 'status' }, 'Reading the handbook…');
    this.error = h('p', { class: 'ms-error', role: 'alert' });
    this.loadButton = h('button', { type: 'button', class: 'btn primary', onclick: () => this.load() }, `Load the embedding model (about ${localModel.info(KIND).sizeMB} MB, first visit only)`);
    this.loadNote = h('p', { class: 'ms-note' });
    this.loadPanel = h('section', { class: 'ms-load', 'aria-label': 'The model', hidden: true }, this.loadNote, this.loadButton);
    this.line = h('div', { class: 'ms-line', 'aria-hidden': 'true' });
    this.hits = h('ol', { class: 'ms-hits' });
    this.found = h('section', { 'aria-label': 'Results', hidden: true },
      h('h4', {}, 'All 25 scores'), this.line,
      h('p', { class: 'ms-note ms-scale', 'aria-hidden': 'true' }, h('span', {}, '−0.2'), h('span', {}, 'cosine similarity'), h('span', {}, '1')),
      h('h4', { style: 'margin-top:1.1rem' }, `Best ${SHOWN}`), this.hits);
    this.append(
      h('section', { 'aria-label': 'Question' },
        h('form', { onsubmit: (e) => { e.preventDefault(); this.search(); } }, h('label', { class: 'ms-label', for: id }, 'Search the handbook by meaning'),
          h('div', { class: 'ms-ask' }, this.field, h('button', { type: 'submit', class: 'btn primary' }, 'Search'))),
        h('div', { class: 'ms-buttons' }, ...EXAMPLES.map((q) => h('button', { type: 'button', class: 'btn', onclick: () => { this.field.value = q; this.search(); } }, q))),
        h('div', { style: 'margin-top:.8rem' }, this.status, this.error)),
      this.loadPanel, this.found);
    this.start();
  }

  get value() { return this.field?.value ?? ''; }

  async start() {
    try {
      const [docs, vectors] = await Promise.all([readJson('handbook.py', 'DOCS'), readJson('handbook_vectors.py', 'VECTORS')]);
      this.docs = new Map(docs.map((d) => [d.id, d]));
      for (const [text, v] of Object.entries(vectors)) { this.vectors.set(text, v); this.recorded.add(text); }
    } catch {
      this.status.textContent = '';
      this.error.textContent = 'The handbook could not be read. Reload the page to try again.';
      return;
    }
    this.search();
  }

  /** Embeds what is not known yet. Returns false when that needs the model and it is not loaded. */
  async know(texts) {
    const missing = texts.filter((t) => !this.vectors.has(t));
    if (!missing.length) return true;
    if (!localModel.isReady(KIND)) return false;
    for (const [i, t] of missing.entries()) {
      if (missing.length > 1) this.status.textContent = `The model reads text ${i + 1} of ${missing.length}…`;
      this.vectors.set(t, (await localModel.embed([t]))[0]);
    }
    return true;
  }

  async search() {
    const question = this.field.value.trim();
    this.error.textContent = '';
    if (!this.docs) return;
    if (!question) { this.status.textContent = 'Type a question first.'; return; }
    const turn = ++this.turn;
    try {
      const docs = [...this.docs.values()];
      if (!await this.know([...docs.map(fullText), question])) {
        if (turn !== this.turn) return;
        this.status.textContent = '';
        this.found.hidden = true;
        this.loadPanel.hidden = false;
        this.loadNote.textContent = docs.every((d) => this.vectors.has(fullText(d)))
          ? 'This question is not in the recording, so the model has to read it. It runs in your browser. Nothing you type is sent anywhere.'
          : 'The model has to read the 25 documents and your question. It runs in your browser. Nothing you type is sent anywhere.';
        return;
      }
      if (turn !== this.turn) return; // a newer search has started
      this.rows ??= new Map(docs.map((d) => [d.id, normalise(this.vectors.get(fullText(d)))]));
      const vector = this.vectors.get(question);
      const ranking = rank(vector, this.rows);
      const source = this.recorded.has(question) ? 'The embeddings are a recording of the model.' : 'The model read this question in your browser.';
      last = { question, vector: Array.from(vector), ranking, titles: new Map(docs.map((d) => [d.id, d.title])), source };
      this.loadPanel.hidden = true;
      this.show(last);
      this.dispatchEvent(new CustomEvent('flow:input', { detail: last, bubbles: true }));
    } catch (e) {
      if (turn !== this.turn) return;
      this.status.textContent = '';
      this.error.textContent = `The search failed: ${e.message}`;
    }
  }

  async load() {
    this.loadButton.disabled = true;
    this.error.textContent = '';
    try {
      await localModel.load(KIND, { onProgress: (p) => { this.loadNote.textContent = p.text; } });
      this.loadPanel.hidden = true;
      await this.search();
    } catch (e) {
      this.loadNote.textContent = '';
      this.error.textContent = e.message;
    } finally {
      this.loadButton.disabled = false;
    }
  }

  show({ ranking, source }) {
    this.status.textContent = `${ranking.length} documents scored. ${source}`;
    this.line.replaceChildren(...ranking.map((r, i) => h('i', { class: i ? '' : 'top', style: `left:${100 * along(r.score)}%` })).reverse());
    this.hits.replaceChildren(...ranking.slice(0, SHOWN).map((r) => {
      const d = this.docs.get(r.id);
      return h('li', {},
        h('div', { class: 'ms-top' }, h('span', {}, d.title, h('span', { class: 'ms-note' }, ` · updated ${d.updated}`)), h('span', { class: 's' }, two(r.score))),
        h('details', {}, h('summary', {}, 'Read it'), d.text));
    }));
    this.found.hidden = false;
  }
}

/* ---------- flow: meaning-rank ---------- */

function meaningRank(input) {
  const run = input?.ranking ? input : last;
  if (!run) throw Object.assign(new Error('Search for something in the box above first.'), { notReady: true });
  const { question, vector, ranking, titles, source } = run;
  const n = ranking.length;
  const few = vector.slice(0, 3).map(two).join(', ');

  const lines = (text, width) => {
    const out = [''];
    for (const word of text.split(' ')) {
      if (`${out.at(-1)} ${word}`.trim().length <= width || !out.at(-1)) out[out.length - 1] = `${out.at(-1)} ${word}`.trim(); else out.push(word);
    }
    return (out.length > 3 ? [...out.slice(0, 2), `${cut(out[2], width - 1)}…`] : out).join('\n');
  };
  const read = (layer, api) => {
    if (api.narrow) {
      api.box('q', 20, 10, 320, 74, lines(question, 34), { size: 14, k: 'question' });
      api.arrow('a1', 180, 86, 180, 112, {});
      api.box('model', 90, 116, 180, 44, 'embedding model', {});
      api.arrow('a2', 180, 162, 180, 188, {});
      api.box('v', 50, 192, 260, 50, `${few}, …`, { on: true, mono: true, sub: `${vector.length} numbers`, k: 'vector' });
    } else {
      api.box('q', 10, 60, 230, 84, lines(question, 26), { size: 14, k: 'question' });
      api.arrow('a1', 244, 102, 276, 102, {});
      api.box('model', 280, 78, 160, 48, 'embedding model', {});
      api.arrow('a2', 444, 102, 476, 102, {});
      api.box('v', 480, 74, 230, 56, `${few}, …`, { on: true, mono: true, sub: `${vector.length} numbers`, k: 'vector' });
    }
  };
  const product = (layer, api) => {
    const y = 20;
    const w = api.narrow ? 150 : 260;
    api.box('D', 10, y, w, 150, 'D', { sub: `${n} rows × ${vector.length}`, k: 'shapes' });
    for (let i = 1; i < 6; i++) api.h('line', { class: 'ms-axis', x1: 22, y1: y + i * 9, x2: 10 + w - 12, y2: y + i * 9, opacity: 0.5 });
    api.text('at', 10 + w + 14, y + 80, '@', { size: 20 });
    const qx = 10 + w + 42;
    api.box('v', qx, y, api.narrow ? 56 : 110, 150, 'q', { on: true, sub: String(vector.length), k: 'shapes' });
    const ex = qx + (api.narrow ? 56 : 110);
    api.text('eq', ex + 12, y + 80, '=', { size: 20 });
    api.box('s', ex + 34, y, api.narrow ? 60 : 110, 150, String(n), { sub: 'scores', k: 'shapes' });
  };
  const X = (api, score) => 20 + along(score) * (api.W - 40);
  const axis = (api, y) => {
    api.h('line', { 'data-id': 'axis', class: 'ms-axis', x1: 20, y1: y, x2: api.W - 20, y2: y });
    for (const s of [0, 0.5, 1]) api.text(`tick-${s}`, X(api, s), y + 22, String(s), { anchor: 'middle', muted: true });
  };
  const line = (layer, api) => {
    axis(api, 90);
    ranking.forEach((r, i) => api.h('circle', { 'data-id': `d-${r.id}`, class: 'ms-dot', cx: X(api, r.score), cy: 82 - (i % 4) * 12, r: 4.5 }));
    api.text('hint', 20, 24, 'one dot is one document', { muted: true });
  };
  const sorted = (layer, api) => {
    axis(api, 90);
    ranking.forEach((r, i) => {
      const top = i < 3;
      api.h('circle', { 'data-id': `d-${r.id}`, class: `ms-dot${top ? ' on' : ''}`, cx: top ? 24 : X(api, r.score), cy: top ? 145 + i * 34 : 82 - (i % 4) * 12, r: 4.5, opacity: top ? 1 : 0.4 });
      if (top) api.text(`top-${i}`, 40, 150 + i * 34, `${two(r.score)}  ${cut(titles.get(r.id), api.narrow ? 34 : 60)}`, { k: 'top' });
    });
  };
  return {
    height: 260,
    steps: [
      { caption: 'The model reads the question once.', why: source, render: read, data: { question, vector: `[${vector.slice(0, 8).map((x) => x.toFixed(3)).join(', ')}, … ${vector.length} numbers]` } },
      { caption: `One matrix product gives ${n} scores.`, why: 'The documents were read earlier. No document text is touched now.', render: product,
        data: { shapes: { D: [n, vector.length], q: [vector.length], scores: [n] } },
        ask: { q: `D holds one row for each of the ${n} documents. How many scores does D @ q give?`, kind: 'number', accept: n, reveal: `${n}: one dot product for each row. Keyword search scores only documents that share a word.` } },
      { caption: 'Every document has a score, near or far.', why: `Lowest ${two(ranking.at(-1).score)}, highest ${two(ranking[0].score)}.`, render: line, data: { scores: Object.fromEntries(ranking.map((r) => [r.id, Number(r.score.toFixed(3))])) } },
      { caption: 'Sort, and keep the best three.', why: 'There are always a best three, even when nothing fits.', render: sorted, data: { top: ranking.slice(0, 3).map((r) => ({ id: r.id, score: Number(r.score.toFixed(3)) })) } },
    ],
  };
}

if (!customElements.get('meaning-search')) customElements.define('meaning-search', MeaningSearch);
window.LA.flows.register('meaning-rank', meaningRank);
