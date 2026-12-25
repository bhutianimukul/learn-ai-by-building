// "Chunking" lesson: the <chunk-lab> box and the flow "chunk-search".
// Everything is computed here, from the documents in code/_lib/handbook_long.py, the file the Python cells use.
import { h, cut } from './handbook-search.js';
import { CHUNKERS, best, holds, readLong, where, words } from './chunkers.js';

const DOC_NAMES = { 'incident-runbook': 'Incident runbook', 'leave-policy': 'Leave policy' };
const PLACE = ['1st', '2nd', '3rd'];

const CSS = `
.part > chunk-lab { max-width: var(--wide); clear: right; }
chunk-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
chunk-lab :is(p, ol, fieldset) { margin: 0; padding: 0; list-style: none; border: 0; min-width: 0; }
chunk-lab li { margin: 0; }
chunk-lab section { padding: var(--box); }
chunk-lab section + section { border-top: 1px solid var(--line); }
chunk-lab .cl-label, chunk-lab legend { display: block; margin-bottom: .4rem; padding: 0; font-weight: 600; }
chunk-lab select { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
chunk-lab .cl-form { display: grid; gap: 1.1rem; }
chunk-lab .cl-kinds { display: flex; flex-wrap: wrap; gap: .5rem; }
chunk-lab .cl-kinds label { display: inline-flex; align-items: center; gap: .45rem; min-height: 2.75rem; padding: 0 .8rem; border: 1px solid var(--line); border-radius: var(--radius); cursor: pointer; }
chunk-lab .cl-kinds label:has(:checked) { border-color: var(--accent); }
chunk-lab .cl-kinds label:has(:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
chunk-lab input[type=range] { width: 100%; min-height: 2rem; margin: 0; accent-color: var(--accent); }
chunk-lab .cl-verdict { font-weight: 600; line-height: 1.5; }
chunk-lab .cl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
chunk-lab .cl-error { color: var(--bad); }
chunk-lab .cl-list { max-height: 26rem; overflow: auto; overscroll-behavior: contain; padding: .25rem .5rem .25rem 0; position: relative; }
chunk-lab .cl-list:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
chunk-lab .cl-list li { margin: 0 0 .5rem; padding: .55rem .75rem .65rem; border: 1px solid var(--line); border-left-width: 3px; border-radius: 4px; }
chunk-lab .cl-list li.top { border-left-color: var(--accent); }
chunk-lab .cl-head { display: flex; justify-content: space-between; gap: 1rem; color: var(--muted); font-size: .8125rem; font-variant-numeric: tabular-nums; }
chunk-lab .top .cl-head b { color: var(--accent); font-weight: 600; }
chunk-lab .cl-text { margin-top: .25rem; white-space: pre-wrap; overflow-wrap: anywhere; font-size: .875rem; line-height: 1.5; }
chunk-lab mark { background: transparent; color: inherit; text-decoration: underline; text-decoration-color: var(--ok); text-decoration-thickness: 2px; text-underline-offset: 3px; }
chunk-lab mark.half { text-decoration-color: var(--bad); text-decoration-style: wavy; text-decoration-thickness: 1px; }
.cl-cell { fill: var(--surface); stroke: var(--control); stroke-width: 1; }
.cl-cell.top { stroke: var(--accent); stroke-width: 2; }
.cl-ev { fill: var(--ok); }`;
if (!document.getElementById('chunk-lab-css')) document.head.append(h('style', { id: 'chunk-lab-css' }, CSS));

let last = null; // what the box shows now, for the flow

/** Splits a chunk's text into plain strings and <mark>s: whole pieces of evidence, and halves left by a cut. */
function marked(text, evidence) {
  const spans = [];
  for (const piece of evidence) {
    const at = text.indexOf(piece);
    if (at >= 0) { spans.push([at, at + piece.length, '']); continue; }
    const gaps = [...piece.matchAll(/\s+/g)].map((m) => m.index);
    const head = gaps.filter((g) => g > 11).reverse().find((g) => text.endsWith(piece.slice(0, g)));
    const tail = gaps.find((g) => piece.length - g > 12 && text.startsWith(piece.slice(g).trimStart()));
    if (head) spans.push([text.length - head, text.length, 'half']);
    if (tail) spans.push([0, piece.slice(tail).trimStart().length, 'half']);
  }
  spans.sort((a, b) => a[0] - b[0]);
  const out = [];
  let from = 0;
  for (const [a, b, cls] of spans) {
    if (a < from) continue;
    out.push(text.slice(from, a), h('mark', { class: cls || null, title: cls ? 'part of the evidence, cut here' : 'evidence' }, text.slice(a, b)));
    from = b;
  }
  return [...out, text.slice(from)];
}

class ChunkLab extends HTMLElement {
  connectedCallback() {
    if (this.list) return;
    const id = `cl-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.question = h('select', { id: `${id}-q`, onchange: () => this.show(true) });
    this.size = h('input', { type: 'range', id: `${id}-s`, min: 30, max: 300, step: 10, value: this.getAttribute('size') ?? 60, oninput: () => this.show(false), onchange: () => this.show(true) });
    this.sizeLabel = h('label', { class: 'cl-label', for: `${id}-s` });
    const start = this.getAttribute('chunker') ?? 'fixed';
    this.kinds = h('fieldset', {}, h('legend', {}, 'Cut the documents'),
      h('div', { class: 'cl-kinds' }, ...Object.entries(CHUNKERS).map(([name, c]) => h('label', {}, h('input', { type: 'radio', name: `${id}-k`, value: name, checked: name === start, onchange: () => this.show(true) }), c.label))));
    this.verdict = h('p', { class: 'cl-verdict', role: 'status' }, 'Reading the documents…');
    this.note = h('p', { class: 'cl-note' });
    this.list = h('ol', { class: 'cl-list', tabindex: 0, 'aria-label': 'The chunks, in the order of the document' });
    this.append(
      h('section', { class: 'cl-form', 'aria-label': 'Settings' },
        h('div', {}, h('label', { class: 'cl-label', for: `${id}-q` }, 'Question'), this.question), this.kinds,
        h('div', {}, this.sizeLabel, this.size)),
      h('section', { 'aria-label': 'Result' }, this.verdict, this.note),
      h('section', { 'aria-label': 'Chunks' }, this.list));
    this.start();
  }

  get value() { return this.question?.value ?? ''; }

  async start() {
    try {
      const r = await fetch(new URL('../code/_lib/handbook_long.py', import.meta.url));
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      Object.assign(this, { data: readLong(await r.text()) });
    } catch {
      this.verdict.textContent = 'The documents could not be read. Reload the page to try again.';
      this.verdict.classList.add('cl-error');
      return;
    }
    this.question.append(...this.data.questions.map((q) => h('option', { value: q.id }, q.text)));
    this.question.value = this.getAttribute('question') ?? 'c12';
    this.show(true);
  }

  show(settled) {
    const size = Number(this.size.value);
    this.sizeLabel.textContent = `At most ${size} words in a chunk`;
    if (!this.data) return;
    const { docs, questions } = this.data;
    const question = questions.find((q) => q.id === this.question.value);
    const name = this.kinds.querySelector(':checked').value;
    const chunks = [];
    const owner = [];
    for (const [doc, text] of Object.entries(docs)) for (const c of CHUNKERS[name].cut(text, size)) { chunks.push(c); owner.push(doc); }
    const top = best(chunks, question);
    const ok = holds(top.map((i) => chunks[i]), question);
    const reachable = holds(chunks, question);
    const read = top.reduce((s, i) => s + words(chunks[i]), 0);
    this.verdict.textContent = ok ? 'The best 3 chunks hold everything a reader needs.'
      : reachable ? 'The best 3 chunks do not hold the answer. Other chunks do.'
        : 'No search can find this answer: the cuts have taken it apart.';
    this.note.textContent = `${chunks.length} chunks from two documents. The best 3, by BM25, have ${read} words. Green line: what a reader needs. Red wave: a piece of it, cut.`;
    this.list.replaceChildren(...chunks.flatMap((text, i) => {
      if (owner[i] !== question.doc) return [];
      const place = top.indexOf(i);
      return [h('li', { class: place >= 0 ? 'top' : null, 'data-i': i },
        h('div', { class: 'cl-head' }, h('span', {}, `chunk ${i} · ${words(text)} words`), place >= 0 ? h('b', {}, `found ${PLACE[place]}`) : null),
        h('div', { class: 'cl-text' }, ...marked(text, question.evidence)))];
    }));
    const target = this.list.querySelector('mark')?.closest('li');
    if (target) this.list.scrollTop = Math.max(0, target.offsetTop - 60);
    last = { question, name, size, chunks, top, ok, reachable, where: where(chunks, question) };
    if (settled) this.dispatchEvent(new CustomEvent('flow:input', { detail: last, bubbles: true }));
  }
}

/* ---------- flow: chunk-search ---------- */

function chunkSearch(input) {
  const run = input?.chunks ? input : last;
  if (!run) throw Object.assign(new Error('The box above is still reading the documents.'), { notReady: true });
  const { question, name, size, chunks, top, ok, reachable } = run;
  const pieces = question.evidence;
  const inTop = pieces.map((_, p) => top.filter((i) => run.where[p].includes(i)));
  const together = ['table', 'heading'].includes(question.kind);
  const wrap = (text, width) => {
    const out = [''];
    for (const w of text.split(' ')) if (`${out.at(-1)} ${w}`.trim().length <= width || !out.at(-1)) out[out.length - 1] = `${out.at(-1)} ${w}`.trim(); else out.push(w);
    return out.length > 3 ? [...out.slice(0, 2), `${out[2]}…`] : out;
  };

  /** One cell per chunk, as wide as it has words, in rows. */
  const cells = (api) => {
    const total = chunks.reduce((s, c) => s + words(c), 0);
    const rows = api.narrow ? 7 : 4;
    const scale = (api.W - 30) / (total / rows) * 0.92;
    let x = 10;
    let y = 36;
    return chunks.map((c, i) => {
      const w = Math.max(5, words(c) * scale - 3);
      if (x + w > api.W - 8) { x = 10; y += 32; }
      const cell = { i, x, y, w };
      x += w + 3;
      return cell;
    });
  };
  const grid = (lit) => (layer, api) => {
    const all = cells(api);
    api.text('head', 10, 20, `${chunks.length} chunks, ${CHUNKERS[name].label.toLowerCase()}, up to ${size} words`, { muted: true });
    for (const { i, x, y, w } of all) {
      const on = lit && top.includes(i);
      api.h('rect', { 'data-id': `c${i}`, class: `cl-cell${on ? ' top' : ''}`, x, y, width: w, height: 24, rx: 3, opacity: lit && !on ? 0.4 : 1 });
      pieces.forEach((_, p) => { if (run.where[p].includes(i)) api.h('circle', { 'data-id': `e${p}-${i}`, class: 'cl-ev', cx: x + w / 2 + (pieces.length > 1 ? (p ? 5 : -5) : 0), cy: y + 12, r: 3.5 }); });
    }
    api.text('key', 10, all.at(-1).y + 50, lit ? 'outlined: the best 3 for the question' : 'green dot: a whole piece of the evidence', { muted: true });
  };
  const need = (layer, api) => {
    const w = api.W - 20;
    const chars = api.narrow ? 38 : 80;
    api.box('q', 10, 10, w, 62, wrap(question.text, chars).join('\n'), { size: 14 });
    pieces.forEach((p, i) => api.box(`p${i}`, 10, 92 + i * 84, w, 70, wrap(p, chars).join('\n'), { on: true, size: 13 }));
  };
  const verdict = (layer, api) => {
    const w = api.W - 20;
    const chars = api.narrow ? 34 : 76;
    pieces.forEach((p, i) => {
      const got = inTop[i];
      api.box(`p${i}`, 10, 10 + i * 84, w, 70, cut(p, chars), { on: got.length > 0, dim: !got.length, size: 13, sub: got.length ? `whole in chunk ${got.join(' and ')}` : 'not whole in any of the 3', k: 'evidence' });
    });
    api.text('v', 10, 34 + pieces.length * 84, ok ? 'A reader can answer.' : together && inTop.every((l) => l.length) ? 'Both are there, but apart.' : 'A reader cannot answer.', { size: 17 });
  };
  const count = inTop.filter((l) => l.length).length;
  return {
    height: 250,
    steps: [
      { caption: `What a reader needs: ${pieces.length === 1 ? 'one piece' : `${pieces.length} pieces`} of the document.`, why: together ? 'Both must be in the same chunk, or the reader cannot tell that they belong together.' : null, render: need, data: { evidence: pieces } },
      { caption: 'Cut. Now see where the pieces went.', why: reachable ? 'A piece that a cut goes through has no dot.' : 'No choice of chunks can bring the evidence back.', render: grid(false), data: { chunks: chunks.length, words: chunks.map(words) } },
      { caption: 'Search. The best 3 chunks go to the reader.', why: 'Nothing outside these three will be read.', render: grid(true), data: { best: top } },
      { caption: ok ? 'Everything is there.' : 'The search worked. The chunk did not.', why: ok ? null : 'Look at what is missing, and at where the cut fell.', render: verdict, data: { evidence: pieces.map((p, i) => ({ piece: p, inChunks: inTop[i] })) },
        ask: { q: `Of the ${pieces.length === 1 ? 'one piece' : `${pieces.length} pieces`} of evidence, how many are whole in the best 3?`, kind: 'number', accept: count, reveal: `${count} of ${pieces.length}.` } },
    ],
  };
}

if (!customElements.get('chunk-lab')) customElements.define('chunk-lab', ChunkLab);
window.LA.flows.register('chunk-search', chunkSearch);
