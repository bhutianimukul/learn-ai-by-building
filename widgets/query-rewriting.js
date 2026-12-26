// "Query rewriting" lesson: the <rewrite-lab> box and the flow "rewrite-steps".
// The replies and all similarities are recordings: code/_lib/rewrite_replies.py and pair_scores.py. Parsing, joining and counting run here.
import { bestFirst, cut, h, jsonBlock } from './handbook-search.js';
import { nameOf } from './reranking.js';

const START = 'he4';
const SHOWN = 5;
const WAYS = [['asked', 'as asked'], ['multi', 'multi-query'], ['hyde', 'HyDE'], ['both', 'HyDE + question'], ['split', 'split']];
const LABEL = Object.fromEntries(WAYS);

/* ---------- as in rewrites.py, fusion.py, pieces.py and query_ways.py ---------- */

const flat = (s) => s.trim().split(/\s+/).join(' ');
const LINE = /^\s*(?:(?:[-*•]|\d+[.)])\s+)?["“]?(.*?)["”]?\s*$/;
export const readLines = (reply, most) => [...new Set(reply.split('\n').map((l) => l.match(LINE)[1]).filter((l) => l && !l.endsWith(':')))].slice(0, most);

export function fuse(rankings) {
  const points = new Map();
  for (const ranking of rankings) ranking.forEach((id, i) => points.set(id, (points.get(id) ?? 0) + 1 / (61 + i)));
  return bestFirst(points);
}
export const takeTurns = (rankings) => [...new Set(rankings[0].flatMap((_, i) => rankings.map((r) => r[i])))];

export function prepare(piecesText, scoresText, repliesText) {
  const pieces = new Map(Object.entries(jsonBlock(scoresText, 'SCORED')));
  const ids = [...pieces.keys()];
  const cosine = jsonBlock(scoresText, 'COSINE');
  const near = jsonBlock(repliesText, 'NEAR');
  const replies = jsonBlock(repliesText, 'REPLIES');
  const flats = ids.map((id) => [id, flat(pieces.get(id))]);
  const asks = jsonBlock(piecesText, 'ASKS').map((q) => ({ ...q, right: q.needs.map((need) => new Set(flats.filter(([, t]) => need.some((f) => t.includes(flat(f)))).map(([id]) => id))) }));
  return { pieces, ids, cosine, near, replies, asks };
}

/** One question and one way: what the model wrote, every search with its ranking, and the joined ranking. */
export function run(data, q, way) {
  const numbers = (text) => (text === q.text ? data.cosine[q.id] : data.near[text]);
  const rank = (row) => bestFirst(new Map(data.ids.map((id, i) => [id, row[i]])));
  const search = (text, role) => ({ text, role, ranking: rank(numbers(text)) });
  const own = search(q.text, 'question');
  if (way === 'asked') return { q, way, reply: null, searches: [own], order: own.ranking };
  const [reply, tokens, ms] = data.replies[q.split][way === 'both' ? 'hyde' : way][q.id];
  if (way === 'hyde' || way === 'both') {
    const passage = search(reply.trim(), 'made up');
    if (way === 'hyde') return { q, way, reply, tokens, ms, searches: [passage], order: passage.ranking };
    const [a, b] = [numbers(q.text), numbers(reply.trim())];
    return { q, way, reply, tokens, ms, searches: [own, passage], order: rank(a.map((x, i) => x / 10000 + b[i] / 10000)) };      // the same rounding as in Python, so the same ties
  }
  let lines = readLines(reply, way === 'multi' ? 3 : 4);
  if (!lines.length) lines = [q.text];
  const texts = way === 'multi' ? [...new Set([q.text, ...lines])] : lines;
  const searches = texts.map((t) => search(t, t === q.text ? 'question' : way === 'multi' ? 'wording' : 'part'));
  const lists = searches.map((s) => s.ranking);
  return { q, way, reply, tokens, ms, searches, order: way === 'multi' ? fuse(lists) : takeTurns(lists) };
}

/** Position of each fact: 1 is the best place. */
export const placesOf = (ranking, q) => q.right.map((set) => ranking.findIndex((id) => set.has(id)) + 1);
export const shareOf = (ranking, q) => placesOf(ranking, q).filter((p) => p <= SHOWN).length / q.right.length;

export function board(data, split) {
  const questions = data.asks.filter((q) => q.split === split);
  const before = questions.map((q) => shareOf(run(data, q, 'asked').order, q));
  return Object.fromEntries(WAYS.map(([way]) => {
    const after = questions.map((q) => shareOf(run(data, q, way).order, q));
    return [way, { share: after.reduce((s, x) => s + x, 0) / after.length, helped: after.filter((x, i) => x > before[i]).length, hurt: after.filter((x, i) => x < before[i]).length }];
  }));
}

const factWords = (places) => (places.length === 1 ? `place ${places[0]}` : `places ${places.join(' and ')}`);
const verdict = (before, after) => (after > before ? 'better' : after < before ? 'worse' : 'the same');

let loading;
function load() {
  const get = async (file) => {
    const r = await fetch(new URL(`../code/_lib/${file}`, import.meta.url));
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  };
  loading ??= Promise.all(['pieces.py', 'pair_scores.py', 'rewrite_replies.py'].map(get)).then((t) => prepare(...t)).catch((e) => { loading = undefined; throw e; });
  return loading;
}

/* ---------- <rewrite-lab> ---------- */

const CSS = `
.part > rewrite-lab { max-width: var(--wide); clear: right; }
rewrite-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
rewrite-lab :is(p, ol, ul, fieldset) { margin: 0; padding: 0; border: 0; list-style: none; }
rewrite-lab li { margin: 0; }
rewrite-lab [hidden] { display: none !important; }
rewrite-lab section { padding: var(--box); }
rewrite-lab section + section { border-top: 1px solid var(--line); }
.part rewrite-lab h4 { margin: 0 0 .5rem; }
rewrite-lab .rw-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
rewrite-lab .rw-error { color: var(--bad); }
rewrite-lab .rw-label { display: block; margin-bottom: .4rem; font-weight: 600; }
rewrite-lab select { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
rewrite-lab fieldset { display: flex; flex-wrap: wrap; align-items: center; gap: .2rem 1rem; margin-top: .7rem; }
rewrite-lab fieldset label { display: inline-flex; align-items: center; gap: .45rem; min-height: 2.75rem; }
rewrite-lab .rw-searches li { display: grid; grid-template-columns: 1fr auto; gap: .2rem 1rem; padding: .5rem 0; border-top: 1px solid var(--line); line-height: 1.45; font-size: .9375rem; }
rewrite-lab .rw-searches span { min-width: 0; overflow-wrap: anywhere; }
rewrite-lab .rw-searches small { display: block; color: var(--muted); font-size: .8125rem; }
rewrite-lab .rw-searches b { font-variant-numeric: tabular-nums; white-space: nowrap; }
rewrite-lab .in5 { color: var(--accent); }
rewrite-lab .rw-lists { display: grid; grid-template-columns: 1fr 1fr; gap: 1.4rem; margin-top: .9rem; }
rewrite-lab .rw-lists > div { min-width: 0; }
rewrite-lab .rw-lists li { padding: .4rem 0; border-top: 1px solid var(--line); line-height: 1.4; font-size: .9375rem; overflow-wrap: anywhere; }
rewrite-lab .rw-lists .right { color: var(--accent); font-weight: 600; }
rewrite-lab .rw-board { display: grid; grid-template-columns: 1.7fr repeat(4, 1fr); gap: .4rem .6rem; font-variant-numeric: tabular-nums; margin-top: .6rem; }
rewrite-lab .rw-board .v { font-weight: 600; }
rewrite-lab .rw-board .on { color: var(--accent); }
@container (max-width: 560px) { rewrite-lab .rw-lists { grid-template-columns: 1fr; gap: 1.2rem; } rewrite-lab .rw-board { font-size: .875rem; gap: .4rem; } }`;
if (!document.getElementById('rewrite-lab-css')) document.head.append(h('style', { id: 'rewrite-lab-css' }, CSS));

let last = null; // what the box shows now: {now, before, pieces}

class RewriteLab extends HTMLElement {
  connectedCallback() {
    if (this.picker) return;
    const id = `rw-${Math.random().toString(36).slice(2, 8)}`;
    // Only our own flow:input tells the player that something changed.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.way = 'multi';
    this.state = h('p', { class: 'rw-note' }, 'Reading the recorded replies…');
    this.picker = h('select', { id, onchange: () => this.draw() });
    this.outcome = h('p', { role: 'status' });
    this.wrote = h('p', { class: 'rw-note' });
    this.searches = h('ul', { class: 'rw-searches' });
    this.lists = h('div', { class: 'rw-lists' });
    this.counts = h('div', { class: 'rw-board', role: 'table', 'aria-label': 'Every way over all questions' });
    this.main = h('div', { hidden: true },
      h('section', { 'aria-label': 'Question and way' }, h('label', { class: 'rw-label', for: id }, 'Question'), this.picker,
        h('fieldset', { 'aria-label': 'How the question is rewritten' },
          ...WAYS.map(([way, label]) => h('label', {}, h('input', { type: 'radio', name: `${id}-way`, value: way, checked: way === this.way, onchange: () => { this.way = way; this.draw(); } }), label)))),
      h('section', { 'aria-label': 'What is searched' }, h('h4', {}, 'What is searched, and where it finds the facts'), this.wrote, this.searches),
      h('section', { 'aria-label': 'Results' }, this.outcome, this.lists),
      h('section', { 'aria-label': 'All questions' }, h('h4', {}, 'All questions: facts in the first five'), h('p', { class: 'rw-note' }, 'Average share for 32 practice and 32 held-out questions. Helped and hurt: held-out questions, against “as asked”.'), this.counts));
    this.append(h('section', {}, this.state), this.main);
    this.start();
  }

  get value() { return last?.now.q.text ?? ''; }

  async start() {
    try {
      this.data = await load();
    } catch {
      this.state.className = 'rw-error';
      this.state.setAttribute('role', 'alert');
      this.state.textContent = 'The recorded replies could not be read. Reload the page to try again.';
      return;
    }
    const { asks } = this.data;
    const group = (label, split, kinds) => h('optgroup', { label }, ...asks.filter((q) => q.split === split && kinds.includes(q.kind)).map((q) => h('option', { value: q.id, selected: q.id === START }, q.text)));
    const one = ['everyday', 'code', 'words'];
    this.picker.replaceChildren(group('Held out: one fact', 'held', one), group('Held out: two facts', 'held', ['two']), group('Practice: one fact', 'practice', one), group('Practice: two facts', 'practice', ['two']));
    this.totals = { practice: board(this.data, 'practice'), held: board(this.data, 'held') };
    this.state.textContent = 'The replies of SmolLM2 1.7B and all similarities are a recording. Joining and counting run on your device.';
    this.main.hidden = false;
    this.draw();
  }

  draw() {
    const { asks, pieces } = this.data;
    const q = asks.find((x) => x.id === this.picker.value) ?? asks[0];
    const now = run(this.data, q, this.way);
    const before = run(this.data, q, 'asked');
    const [was, is] = [placesOf(before.order, q), placesOf(now.order, q)];
    this.wrote.textContent = now.reply === null ? 'No model call. The question is searched as it is.' : `The model wrote ${now.tokens} tokens in ${(now.ms / 1000).toFixed(1)} seconds on the recording's server.`;
    this.searches.replaceChildren(...now.searches.map((s) => {
      const places = placesOf(s.ranking, q);
      return h('li', {}, h('span', {}, h('small', {}, s.role), s.text), h('b', { class: places.every((p) => p <= SHOWN) ? 'in5' : null }, factWords(places)));
    }));
    const facts = q.right.length === 1 ? 'The fact' : 'The two facts';
    this.outcome.textContent = this.way === 'asked' ? `${facts}: ${factWords(was)}.` : `${facts}: ${factWords(was)} as asked, ${factWords(is)} with ${LABEL[this.way]}. In the first five: ${verdict(shareOf(before.order, q), shareOf(now.order, q))}.`;
    const right = (id) => q.right.some((set) => set.has(id));
    const list = (heading, ids) => h('div', {}, h('h4', {}, heading), h('ol', {}, ...ids.slice(0, SHOWN).map((id, i) => h('li', { class: right(id) ? 'right' : null }, `${i + 1}. ${nameOf(pieces, id)}${right(id) ? ' ✓' : ''}`))));
    this.lists.replaceChildren(list('As asked', before.order), ...(this.way === 'asked' ? [] : [list(`With ${LABEL[this.way]}`, now.order)]));

    const row = (...kids) => h('div', { role: 'row', style: 'display:contents' }, ...kids);
    const cell = (role, text, cls) => h('div', { role, class: cls }, String(text));
    this.counts.replaceChildren(row(...['', 'practice', 'held out', 'helped', 'hurt'].map((t) => cell('columnheader', t))),
      ...WAYS.map(([way, label]) => {
        const [p, o] = [this.totals.practice[way], this.totals.held[way]];
        const cls = way === this.way ? 'v on' : 'v';
        return row(cell('rowheader', label, way === this.way ? 'on' : null), cell('cell', p.share.toFixed(3), cls), cell('cell', o.share.toFixed(3), cls), cell('cell', way === 'asked' ? '–' : o.helped, cls), cell('cell', way === 'asked' ? '–' : o.hurt, cls));
      }));

    last = { now, before, pieces };
    this.dispatchEvent(new CustomEvent('flow:input', { detail: last, bubbles: true }));
  }
}

/* ---------- flow: rewrite-steps ---------- */

const wrap = (text, n, most) => {
  const out = [''];
  for (const word of flat(text).split(' ')) {
    if (out.at(-1) && (out.at(-1) + word).length >= n) out.push('');
    out[out.length - 1] += `${out.at(-1) ? ' ' : ''}${cut(word, n)}`;
  }
  return out.length > most ? [...out.slice(0, most - 1), cut(`${out[most - 1]} …`, n)] : out;
};

export function rewriteSteps(input) {
  const state = input?.now ? input : last;
  if (!state) throw Object.assign(new Error('Pick a question in the box above first.'), { notReady: true });
  const { now, before, pieces } = state;
  if (now.way === 'asked') throw Object.assign(new Error('Choose a way to rewrite in the box above.'), { notReady: true });
  const { q, way } = now;
  const right = (id) => q.right.some((set) => set.has(id));
  const [was, is] = [placesOf(before.order, q), placesOf(now.order, q)];
  const result = verdict(shareOf(before.order, q), shareOf(now.order, q));
  const PX = 7.4;      // width of one letter at size 13

  // Boxes with text, one under the other. Returns the next free y.
  const stack = (api, items, top, width) => {
    let y = top;
    for (const { key, note, text, on, places } of items) {
      const lines = wrap(text, Math.floor((width - 20) / PX), 2);
      const tall = 18 + lines.length * 18;
      if (note) { api.text(`n-${key}`, 10, y + 10, note, { size: 13, muted: true }); y += 18; }
      api.box(`t-${key}`, 10, y, width, tall, lines.join('\n'), { size: 13, on, k: 'searches' });
      if (places) api.box(`p-${key}`, 10 + width + 10, y, 72, tall, places.join(' · '), { mono: true, size: 13, on: places.every((p) => p <= SHOWN), k: 'places' });
      y += tall + 10;
    }
    return y;
  };
  const items = (withPlaces) => now.searches.map((s, i) => ({ key: i, text: s.text, on: s.role !== 'question', places: withPlaces ? placesOf(s.ranking, q) : null }));
  const topFive = (order, key) => (layer, api) => {
    api.text('head', 10, 22, key, { size: 14, muted: true });
    order.slice(0, SHOWN).forEach((id, i) => api.box(`r-${id}`, 10, 34 + i * 46, api.W - 20, 38, `${i + 1}.  ${cut(nameOf(pieces, id), api.narrow ? 34 : 70)}${right(id) ? ' ✓' : ''}`, { size: api.narrow ? 12 : 14, on: right(id), k: 'pieces' }));
  };
  const names = (order) => order.slice(0, SHOWN).map((id, i) => `${i + 1}. ${nameOf(pieces, id)}`);
  const wrote = { multi: 'The model writes other wordings.', hyde: 'The model makes up an answer.', both: 'The model makes up an answer.', split: now.searches.length > 1 ? 'The model writes one question per part.' : 'The model was asked for the parts. One line came back.' }[way];
  const joined = now.searches.length === 1 ? 'There is one list, so nothing is joined.' : { multi: 'The lists are joined by position. A piece that is high in several lists wins.', both: 'The two similarities of each piece are added, and the pieces sorted.', split: 'The lists take turns: the best of each, then the second of each.' }[way];
  const choices = ['better', 'the same', 'worse'];
  return {
    height: 300,
    steps: [
      { caption: `As asked, the search finds ${q.right.length === 1 ? 'the fact' : 'the two facts'} at ${factWords(was)}.`, why: `“${q.text}” A ✓ marks a piece with a fact.`, render: topFive(before.order, 'first five, as asked'), data: { question: q.text, first_five: names(before.order), places: was } },
      { caption: wrote, why: `${now.tokens} tokens, ${(now.ms / 1000).toFixed(1)} seconds on the recording's server. No search has started yet.`,
        render: (layer, api) => { stack(api, [{ key: 'q', note: 'question', text: q.text }, ...now.searches.filter((s) => s.role !== 'question').map((s, i) => ({ key: `w${i}`, note: i ? '' : 'the model wrote', text: s.text, on: true }))], 10, api.W - 20); if (now.searches.every((s) => s.role === 'question')) api.text('same', 10, 90, 'the model repeated the question', { size: 13, muted: true }); }, data: { reply: now.reply } },
      { caption: now.searches.length > 1 ? `${now.searches.length} searches, each with its own list.` : now.searches[0].role === 'question' ? 'One search: the question itself.' : 'One search, with the new text.', why: `On the right: where that search finds ${q.right.length === 1 ? 'the fact' : 'each fact'}. 1 is the top.`,
        render: (layer, api) => { api.text('head', 10, 22, 'searched', { size: 14, muted: true }); api.text('head2', api.W - 82, 22, 'place', { size: 14, muted: true }); stack(api, items(true), 34, api.W - 102); }, data: { searches: now.searches.map((s) => ({ text: s.text, places: placesOf(s.ranking, q) })) } },
      { caption: `${joined} Result: ${result}.`, why: `As asked: ${factWords(was)}. With ${LABEL[way]}: ${factWords(is)}. Only the first five go into the prompt.`, render: topFive(now.order, `first five, ${LABEL[way]}`), data: { first_five: names(now.order), places: is, result },
        ask: { q: 'How many facts are in the first five now, compared with the question as asked?', choices: choices.map((c) => ({ better: 'more', worse: 'fewer' })[c] ?? c), accept: { better: 'more', worse: 'fewer' }[result] ?? result, reveal: `As asked: ${factWords(was)}. Now: ${factWords(is)}.` } },
    ],
  };
}

if (!customElements.get('rewrite-lab')) customElements.define('rewrite-lab', RewriteLab);
window.LA.flows.register('rewrite-steps', rewriteSteps);
