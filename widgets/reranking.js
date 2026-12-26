// "Reranking" lesson: the <rerank-lab> box and the flow "rerank-steps".
// BM25 runs here (handbook-search.js). The cosines and the cross-encoder's scores are the recording in code/_lib/pair_scores.py.
import { bestFirst, bm25Scores, buildIndex, cut, h, jsonBlock } from './handbook-search.js';

const START = 'he1';
const DEPTHS = [0, 5, 10, 20, 50, 82];
const SHOWN = 5;

/* ---------- the searches, as in pieces.py, fusion.py and rerank.py ---------- */

const flat = (s) => s.trim().split(/\s+/).join(' ');

export function prepare(piecesText, scoresText) {
  const pieces = new Map(Object.entries(jsonBlock(scoresText, 'SCORED')));
  const ids = [...pieces.keys()];
  const cosine = jsonBlock(scoresText, 'COSINE');
  const cross = jsonBlock(scoresText, 'CROSS');
  const extra = jsonBlock(piecesText, '_EXTRA');
  const index = buildIndex(pieces);
  const flats = ids.map((id) => [id, flat(pieces.get(id))]);
  const right = (q) => (q.needs ? new Set(q.needs.flatMap((need) => flats.filter(([, t]) => need.some((f) => t.includes(flat(f)))).map(([id]) => id))) : new Set(q.new ? [q.new] : []));
  const ready = (q) => {
    const points = new Map();
    for (const ranking of [bestFirst(bm25Scores(q.text, index)), bestFirst(new Map(ids.map((id, i) => [id, cosine[q.id][i]])))]) {
      ranking.forEach((id, i) => points.set(id, (points.get(id) ?? 0) + 1 / (61 + i)));
    }
    return { ...q, right: right(q), first: bestFirst(points), score: new Map(ids.map((id, i) => [id, cross[q.id][i]])) };
  };
  const all = (list) => list.map(ready);
  return { pieces, timing: jsonBlock(scoresText, 'TIMING'), asks: all(jsonBlock(piecesText, 'ASKS')), none: all(extra.none), outdated: all(extra.outdated) };
}

/** The first `depth` in the order of the cross-encoder, then the rest. Equal scores keep the old order. */
export const rerank = (q, depth) => [...q.first.slice(0, depth).sort((a, b) => q.score.get(b) - q.score.get(a)), ...q.first.slice(depth)];
export const placeOf = (ranking, q) => ranking.findIndex((id) => q.right.has(id)) + 1;      // 0: nothing is right
export function report(find, questions) {
  const places = questions.map((q) => placeOf(find(q), q));
  return { mrr: places.reduce((s, p) => s + (p ? 1 / p : 0), 0) / places.length, first: places.filter((p) => p === 1).length, five: places.filter((p) => p && p <= 5).length };
}
const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

let loading;
function load() {
  const get = async (file) => {
    const r = await fetch(new URL(`../code/_lib/${file}`, import.meta.url));
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  };
  loading ??= Promise.all(['pieces.py', 'pair_scores.py'].map(get)).then((t) => prepare(...t)).catch((e) => { loading = undefined; throw e; });
  return loading;
}

/** "incident-runbook#7" -> its last heading. A short document -> its title. */
export function nameOf(pieces, id) {
  const text = pieces.get(id);
  const title = id.includes('#') ? text.split('\n')[0].split(' > ').at(-1) : text.split('. ')[0];
  return id.endsWith('-2024') || id.endsWith('-2025') ? `${title} (old)` : title;
}
const bodyOf = (pieces, id) => { const t = pieces.get(id); return flat(id.includes('#') ? t.slice(t.indexOf('\n')) : t.slice(t.indexOf('. ') + 2)).replaceAll(/\|[-|]+\|/g, ''); };

/* ---------- <rerank-lab> ---------- */

const CSS = `
.part > rerank-lab { max-width: var(--wide); clear: right; }
rerank-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
rerank-lab :is(p, ol, fieldset) { margin: 0; padding: 0; border: 0; list-style: none; }
rerank-lab li { margin: 0; }
rerank-lab [hidden] { display: none !important; }
rerank-lab section { padding: var(--box); }
rerank-lab section + section { border-top: 1px solid var(--line); }
.part rerank-lab h4 { margin: 0 0 .5rem; }
rerank-lab .rl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
rerank-lab .rl-error { color: var(--bad); }
rerank-lab .rl-label { display: block; margin-bottom: .4rem; font-weight: 600; }
rerank-lab select { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
rerank-lab fieldset { display: flex; flex-wrap: wrap; align-items: center; gap: .2rem 1rem; margin-top: .7rem; }
rerank-lab fieldset > span { color: var(--muted); font-size: .875rem; }
rerank-lab fieldset label { display: inline-flex; align-items: center; gap: .45rem; min-height: 2.75rem; }
rerank-lab .rl-lists { display: grid; grid-template-columns: 1fr 1fr; gap: 1.4rem; margin-top: .9rem; }
rerank-lab .rl-lists > div { min-width: 0; }
rerank-lab .rl-lists li { padding: .45rem 0; border-top: 1px solid var(--line); line-height: 1.4; font-size: .9375rem; }
rerank-lab .rl-lists small { display: block; color: var(--muted); font-size: .8125rem; font-weight: 400; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
rerank-lab .rl-lists .right { color: var(--accent); font-weight: 600; }
rerank-lab .rl-board { display: grid; grid-template-columns: 1.6fr repeat(3, 1fr); gap: .4rem .6rem; font-variant-numeric: tabular-nums; }
rerank-lab .rl-board .v { font-weight: 600; }
@container (max-width: 560px) { rerank-lab .rl-lists { grid-template-columns: 1fr; gap: 1.2rem; } rerank-lab .rl-board { font-size: .9375rem; } }`;
if (!document.getElementById('rerank-lab-css')) document.head.append(h('style', { id: 'rerank-lab-css' }, CSS));

let last = null; // what the box shows now: {q, depth, pieces}

class RerankLab extends HTMLElement {
  connectedCallback() {
    if (this.picker) return;
    const id = `rl-${Math.random().toString(36).slice(2, 8)}`;
    // Only our own flow:input tells the player that something changed.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.depth = 10;
    this.state = h('p', { class: 'rl-note' }, 'Reading the recorded scores…');
    this.picker = h('select', { id, onchange: () => this.draw() });
    this.outcome = h('p', { role: 'status' });
    this.lists = h('div', { class: 'rl-lists' });
    this.board = h('div', { class: 'rl-board', role: 'table', 'aria-label': 'The 24 held-out questions that ask for one fact' });
    this.main = h('div', { hidden: true },
      h('section', { 'aria-label': 'Question and depth' }, h('label', { class: 'rl-label', for: id }, 'Question'), this.picker,
        h('fieldset', { 'aria-label': 'How many pieces the careful model reads' }, h('span', {}, 'pieces reranked'),
          ...DEPTHS.map((n) => h('label', {}, h('input', { type: 'radio', name: `${id}-n`, value: n, checked: n === this.depth, onchange: () => { this.depth = n; this.draw(); } }), n === 0 ? 'none' : n === 82 ? 'all 82' : String(n))))),
      h('section', { 'aria-label': 'Results' }, this.outcome, this.lists),
      h('section', { 'aria-label': 'All held-out questions' }, h('h4', {}, 'The right piece, over the 24 held-out questions that ask for one fact'), this.board));
    this.append(h('section', {}, this.state), this.main);
    this.start();
  }

  get value() { return last?.q.text ?? ''; }

  async start() {
    try {
      this.data = await load();
    } catch {
      this.state.className = 'rl-error';
      this.state.setAttribute('role', 'alert');
      this.state.textContent = 'The recorded scores could not be read. Reload the page to try again.';
      return;
    }
    const { asks, none, outdated } = this.data;
    this.all = [...asks, ...none, ...outdated];
    const group = (label, list) => h('optgroup', { label }, ...list.map((q) => h('option', { value: q.id, selected: q.id === START }, q.text)));
    this.picker.replaceChildren(group('Held out: one fact', asks.filter((q) => q.split === 'held' && q.kind !== 'two')), group('Held out: two facts', asks.filter((q) => q.split === 'held' && q.kind === 'two')),
      group('Practice', asks.filter((q) => q.split === 'practice')), group('No piece answers these', none), group('An old and a new version disagree', outdated));
    this.state.textContent = 'Keyword search runs on your device. The scores of both models are a recording.';
    this.main.hidden = false;
    this.draw();
  }

  draw() {
    const { asks, pieces, timing } = this.data;
    const q = this.all.find((x) => x.id === this.picker.value) ?? this.all[0];
    const { depth } = this;
    const after = rerank(q, depth);
    const [from, to] = [placeOf(q.first, q), placeOf(after, q)];
    const ms = depth ? Math.round(median(timing.practice[String(depth)].ms)) : 0;
    this.outcome.textContent = `${q.right.size ? `First right piece: place ${from}${depth ? `, after reranking ${to}` : ''}. ` : 'No piece answers this question. '}${depth ? `The careful model read ${depth} pieces, about ${ms} ms on the recording's machine.` : 'Nothing was reranked.'}`;
    const list = (title, note, ids, small) => h('div', {}, h('h4', {}, title), h('p', { class: 'rl-note' }, note),
      h('ol', {}, ...ids.slice(0, SHOWN).map((id, i) => h('li', { class: q.right.has(id) ? 'right' : null }, `${i + 1}. ${nameOf(pieces, id)}${q.right.has(id) ? ' ✓' : ''}`, h('small', {}, small(id)), h('small', {}, cut(bodyOf(pieces, id), 96))))));
    this.lists.replaceChildren(
      list('First search', 'BM25 and embeddings, joined', q.first, (id) => (q.first.indexOf(id) < depth ? 'goes to the careful model' : 'below the depth')),
      list('After reranking', depth ? 'sorted by the cross-encoder' : 'switched off', after, (id) => { const was = q.first.indexOf(id) + 1; return was <= depth ? `score ${q.score.get(id).toFixed(2)}, was at ${was}` : `not read, was at ${was}`; }));

    const held = asks.filter((x) => x.split === 'held' && x.kind !== 'two');
    const row = (...kids) => h('div', { role: 'row', style: 'display:contents' }, ...kids);
    const cell = (role, text, cls) => h('div', { role, class: cls }, String(text));
    const line = (name, find) => { const r = report(find, held); return row(cell('rowheader', name), cell('cell', r.mrr.toFixed(3), 'v'), cell('cell', r.first, 'v'), cell('cell', r.five, 'v')); };
    this.board.replaceChildren(row(cell('columnheader', ''), cell('columnheader', 'MRR'), cell('columnheader', 'first'), cell('columnheader', 'in 5')),
      line('First search', (x) => x.first), line(depth ? `Reranked, ${depth}` : 'Reranked, none', (x) => rerank(x, depth)));

    last = { q, depth, pieces };
    this.dispatchEvent(new CustomEvent('flow:input', { detail: last, bubbles: true }));
  }
}

/* ---------- flow: rerank-steps ---------- */

export function rerankSteps(input) {
  const run = input?.q ? input : last;
  if (!run) throw Object.assign(new Error('Pick a question in the box above first.'), { notReady: true });
  const { q, depth, pieces } = run;
  if (!depth) throw Object.assign(new Error('Choose how many pieces to rerank in the box above.'), { notReady: true });
  const after = rerank(q, depth);
  const was = (id) => q.first.indexOf(id) + 1;
  // Four that are read: the first two, the new winner and the right piece, filled up from the top. And one that is not read.
  const right = q.first.find((id) => q.right.has(id));
  const read = [...new Set([...q.first.slice(0, 2), after[0], ...(right && was(right) <= depth ? [right] : []), ...q.first.slice(0, depth)])].slice(0, 4).sort((a, b) => was(a) - was(b));
  const unread = right && was(right) > depth ? right : q.first[depth];
  const mark = (id) => (q.right.has(id) ? ' ✓' : '');
  const label = (id, n) => `${cut(nameOf(pieces, id), n)}${mark(id)}`;
  const H = 40;
  const y = (i) => 40 + i * (H + 8);
  const sorted = [...read].sort((a, b) => after.indexOf(a) - after.indexOf(b));

  const draw = (order, { scores = false, at, lit }) => (layer, api) => {
    const w = api.narrow ? 236 : 440;
    api.text('head', 10, 22, scores === 'sorted' ? 'after reranking' : `of the first ${depth}, these four`, { size: 14, muted: true });
    order.forEach((id, i) => {
      api.box(`p-${id}`, 10, y(i), w, H, `${at(id)}.  ${label(id, api.narrow ? 22 : 46)}`, { size: api.narrow ? 12 : 14, on: lit?.(id), k: 'pieces' });
      if (scores) api.box(`s-${id}`, 10 + w + 14, y(i), 84, H, q.score.get(id).toFixed(2), { mono: true, size: 14, on: lit?.(id), k: 'scores' });
    });
    if (unread) {
      const yy = y(order.length) + 18;
      api.text('cut', 10, yy + 4, 'below the depth: not read', { size: 13, muted: true });
      api.box(`p-${unread}`, 10, yy + 14, w, H, `${was(unread)}.  ${label(unread, api.narrow ? 22 : 46)}`, { size: api.narrow ? 12 : 14, dim: true, k: 'pieces' });
    }
  };
  const pair = (layer, api) => {
    const w = api.W - 20;
    const show = right && was(right) <= depth ? right : read[0];
    const lines = (text, n) => { const out = ['']; for (const word of text.split(' ')) { if ((out.at(-1) + word).length > n) out.push(''); out[out.length - 1] += `${out.at(-1) ? ' ' : ''}${word}`; } return out; };
    const n = api.narrow ? 40 : 82;
    const question = lines(q.text, n).slice(0, 3);
    const piece = lines(cut(bodyOf(pieces, show), n * 3), n).slice(0, 4);
    api.text('q', 10, 22, 'question', { size: 13, muted: true });
    api.box('question', 10, 30, w, 24 + question.length * 18, question.join('\n'), { size: 13, on: true, k: 'question' });
    const y1 = 30 + 24 + question.length * 18 + 26;
    api.text('t', 10, y1 - 8, `piece: ${label(show, 36)}`, { size: 13, muted: true });
    api.box('piece', 10, y1, w, 24 + piece.length * 18, piece.join('\n'), { size: 13, k: 'piece' });
    const y2 = y1 + 24 + piece.length * 18;
    api.arrow('one', api.W / 2, y2 + 4, api.W / 2, y2 + 34, { on: true });
    api.box(`s-${show}`, api.W / 2 - 50, y2 + 38, 100, H, q.score.get(show).toFixed(2), { mono: true, on: true, k: 'score' });
  };
  const shownPair = right && was(right) <= depth ? right : read[0];
  const scores = Object.fromEntries(read.map((id) => [id, q.score.get(id)]));
  const winner = sorted[0];
  const choices = [...new Set(read.map((id) => `${was(id)}. ${nameOf(pieces, id)}`))];
  return {
    height: 330,
    steps: [
      { caption: `The first search gives an order. The first ${depth} go on.`, why: `“${q.text}”`, render: draw(read, { at: was }), data: { question: q.text, pieces: read.map((id) => `${was(id)}. ${nameOf(pieces, id)}`) } },
      { caption: 'The model reads the question and one piece together. One number comes out.', why: 'The number is recorded. It has no fixed range: higher means a better match.', render: pair, data: { question: q.text, piece: pieces.get(shownPair), score: q.score.get(shownPair) } },
      { caption: `The same for all ${depth} pieces: ${depth} readings for this one question.`, why: 'Nothing can be prepared in advance, because the question is part of what is read.', render: draw(read, { scores: true, at: was }), data: { scores } },
      { caption: `Sort by the score. “${cut(nameOf(pieces, winner), 34)}” is first.`, why: right ? (was(right) <= depth ? `The right piece (✓) went from ${was(right)} to ${after.indexOf(right) + 1}.` : `The right piece (✓) is at ${was(right)}. It was never read, so it cannot move.`) : 'No piece answers this question. One comes first all the same.',
        render: draw(sorted, { scores: 'sorted', at: (id) => after.indexOf(id) + 1, lit: (id) => id === winner }), data: { scores, order: sorted.map((id) => `${after.indexOf(id) + 1}. ${nameOf(pieces, id)}`) },
        ...(choices.length > 1 && { ask: { q: 'Which piece comes first now? The number is its old place.', choices, accept: `${was(winner)}. ${nameOf(pieces, winner)}`, reveal: `It has the highest score, ${q.score.get(winner).toFixed(2)}.` } }) },
    ],
  };
}

if (!customElements.get('rerank-lab')) customElements.define('rerank-lab', RerankLab);
window.LA.flows.register('rerank-steps', rerankSteps);
