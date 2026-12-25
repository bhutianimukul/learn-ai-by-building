// "Hybrid search" lesson: the <fusion-lab> box and the flow "fusion-steps".
// Both searches run here (handbook-search.js); the fusion is a port of code/_lib/fusion.py.
import { bestFirst, cut, h, loadHandbook, titleOf } from './handbook-search.js';

const START = 'A driver left the company, how do we remove their access?';
const SHOWN = 5;
const DEPTH = 25;
const SIDES = { words: 'BM25', meaning: 'Meaning' };
const four = (x) => x.toFixed(4);

/* ---------- the fusion, as in fusion.py ---------- */

export function fusionScores(rankings, k = 60) {
  const scores = new Map();
  for (const ranking of rankings) ranking.forEach((id, i) => scores.set(id, (scores.get(id) ?? 0) + 1 / (k + i + 1)));
  return scores;
}
export const fuse = (rankings, k = 60) => bestFirst(fusionScores(rankings, k));

/* ---------- <fusion-lab> ---------- */

const CSS = `
.part > fusion-lab { max-width: var(--wide); clear: right; }
fusion-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
fusion-lab :is(p, ol, fieldset) { margin: 0; padding: 0; border: 0; list-style: none; }
fusion-lab li { margin: 0; }
fusion-lab [hidden] { display: none !important; }
fusion-lab section { padding: var(--box); }
fusion-lab section + section { border-top: 1px solid var(--line); }
.part fusion-lab h4 { margin: 0 0 .5rem; }
fusion-lab .fl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
fusion-lab .fl-error { color: var(--bad); }
fusion-lab .fl-label { display: block; margin-bottom: .4rem; font-weight: 600; }
fusion-lab select { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
fusion-lab .fl-set { display: flex; flex-wrap: wrap; gap: .2rem 1.6rem; margin-top: .7rem; }
fusion-lab fieldset { display: flex; flex-wrap: wrap; align-items: center; gap: .2rem 1rem; }
fusion-lab fieldset > span { color: var(--muted); font-size: .875rem; }
fusion-lab .fl-set label { display: inline-flex; align-items: center; gap: .45rem; min-height: 2.75rem; }
fusion-lab .fl-lists { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1.4rem; }
fusion-lab .fl-lists > div { min-width: 0; }
fusion-lab .fl-lists li { padding: .35rem 0; border-top: 1px solid var(--line); line-height: 1.4; font-size: .9375rem; }
fusion-lab .fl-lists li small { display: block; color: var(--muted); font-size: .8125rem; font-variant-numeric: tabular-nums; }
fusion-lab .fl-lists .right { color: var(--accent); font-weight: 600; }
fusion-lab .fl-board { display: grid; grid-template-columns: 1.3fr repeat(3, 1fr); gap: .4rem .6rem; font-variant-numeric: tabular-nums; }
fusion-lab .fl-board .v { font-weight: 600; }
@container (max-width: 560px) { fusion-lab .fl-lists { grid-template-columns: 1fr; gap: 1.2rem; } fusion-lab .fl-board { font-size: .9375rem; } }`;
if (!document.getElementById('fusion-lab-css')) document.head.append(h('style', { id: 'fusion-lab-css' }, CSS));

let last = null; // what the box shows now: {question, answers, rankings, k, titles}

class FusionLab extends HTMLElement {
  connectedCallback() {
    if (this.select) return;
    const id = `fl-${Math.random().toString(36).slice(2, 8)}`;
    // Only our own flow:input tells the player that something changed.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.k = 60;
    this.on = { words: true, meaning: true };
    this.status = h('p', { class: 'fl-note', role: 'status' }, 'Reading the handbook and running both searches…');
    this.select = h('select', { id, onchange: () => this.draw() });
    this.boxes = Object.entries(SIDES).map(([key, name]) => h('label', {}, h('input', { type: 'checkbox', checked: true, onchange: (e) => this.toggle(key, e.target) }), name));
    this.lists = h('div', { class: 'fl-lists' });
    this.board = h('div', { class: 'fl-board', role: 'table', 'aria-label': 'Right document over 30 questions' });
    this.body = h('div', { hidden: true },
      h('section', { 'aria-label': 'Question and settings' }, h('label', { class: 'fl-label', for: id }, 'Question'), this.select,
        h('div', { class: 'fl-set' },
          h('fieldset', { 'aria-label': 'The constant k' }, h('span', {}, 'k'), ...[1, 10, 60].map((k) => h('label', {}, h('input', { type: 'radio', name: `${id}-k`, value: k, checked: k === this.k, onchange: () => { this.k = k; this.draw(); } }), String(k)))),
          h('fieldset', { 'aria-label': 'Searches to join' }, h('span', {}, 'join'), ...this.boxes))),
      h('section', { 'aria-label': 'Results' }, this.lists),
      h('section', { 'aria-label': 'All 30 questions' }, h('h4', {}, 'The right document, over all 30 questions'), this.board));
    this.append(h('section', {}, this.status), this.body);
    this.start();
  }

  get value() { return last?.question ?? ''; }

  async start() {
    try {
      this.data = await loadHandbook();
    } catch {
      this.status.className = 'fl-error';
      this.status.textContent = 'The handbook could not be read. Reload the page to try again.';
      return;
    }
    this.all = [...this.data.questions, ...this.data.noAnswer];
    const option = (q) => h('option', { value: q.id, selected: q.text === START }, q.text);
    this.select.replaceChildren(h('optgroup', { label: 'The 30 labelled questions' }, ...this.data.questions.map(option)), h('optgroup', { label: 'No page answers these' }, ...this.data.noAnswer.map(option)));
    this.body.hidden = false;
    this.draw();
  }

  /** At least one search stays on. */
  toggle(key, box) {
    const other = key === 'words' ? 'meaning' : 'words';
    if (!box.checked && !this.on[other]) { box.checked = true; return; }
    this.on[key] = box.checked;
    this.draw();
  }

  join(q) {
    return fuse(Object.keys(SIDES).filter((s) => this.on[s]).map((s) => q.rankings[s].slice(0, DEPTH)), this.k);
  }

  draw() {
    const { docs, questions } = this.data;
    const q = this.all.find((x) => x.id === this.select.value) ?? this.all[0];
    const sides = Object.keys(SIDES).filter((s) => this.on[s]);
    this.status.textContent = 'Both searches ran on your device. The embeddings are a recording.';
    const place = (id, s) => q.rankings[s].indexOf(id) + 1 || '–';
    const points = fusionScores(sides.map((s) => q.rankings[s].slice(0, DEPTH)), this.k);
    const list = (title, note, ids, small) => h('div', {}, h('h4', {}, title), h('p', { class: 'fl-note' }, note),
      h('ol', {}, ...ids.slice(0, SHOWN).map((id, i) => {
        const right = q.answers.includes(id);
        return h('li', { class: right ? 'right' : null }, `${i + 1}. ${titleOf(docs, id)}${right ? ' ✓' : ''}`, h('small', {}, small(id)));
      })));
    const where = (ids) => { const p = ids.findIndex((id) => q.answers.includes(id)) + 1; return q.answers.length ? `right page: ${p || 'not returned'}` : 'no page is right'; };
    const joined = this.join(q);
    this.lists.replaceChildren(
      list('BM25', this.on.words ? where(q.rankings.words) : 'switched off', this.on.words ? q.rankings.words : [], (id) => `score ${q.scores.words.get(id).toFixed(2)}`),
      list('Meaning', this.on.meaning ? where(q.rankings.meaning) : 'switched off', this.on.meaning ? q.rankings.meaning : [], (id) => `cosine ${q.scores.meaning.get(id).toFixed(2)}`),
      list('Joined', where(joined), joined, (id) => `${four(points.get(id))} from ${sides.map((s) => `${SIDES[s]} ${place(id, s)}`).join(', ')}`));

    const count = (find, n) => questions.filter((x) => { const p = find(x).indexOf(x.answers[0]); return p >= 0 && p < n; }).length;
    const row = (...kids) => h('div', { role: 'row', style: 'display:contents' }, ...kids);
    const cell = (role, text, cls) => h('div', { role, class: cls }, String(text));
    const line = (name, find) => row(cell('rowheader', name), ...[1, 3, 5].map((n) => cell('cell', count(find, n), 'v')));
    this.board.replaceChildren(row(cell('columnheader', ''), cell('columnheader', 'first'), cell('columnheader', 'in 3'), cell('columnheader', 'in 5')),
      line('BM25', (x) => x.rankings.words), line('Meaning', (x) => x.rankings.meaning), line('Joined', (x) => this.join(x)));

    last = { question: q.text, answers: q.answers, k: this.k, sides, rankings: Object.fromEntries(sides.map((s) => [s, q.rankings[s].slice(0, DEPTH)])), titles: Object.fromEntries([...docs.keys()].map((id) => [id, titleOf(docs, id)])) };
    this.dispatchEvent(new CustomEvent('flow:input', { detail: last, bubbles: true }));
  }
}

/* ---------- flow: fusion-steps ---------- */

function fusionSteps(input) {
  const run = input?.rankings ? input : last;
  if (!run) throw Object.assign(new Error('Pick a question in the box above first.'), { notReady: true });
  const { question, answers, k, sides, rankings, titles } = run;
  if (sides.length < 2) throw Object.assign(new Error('Switch both searches on to see them joined.'), { notReady: true });
  const points = fusionScores(sides.map((s) => rankings[s]), k);
  const order = bestFirst(points);
  // Follow the winner and the page to beat it: the right page, or the runner-up when the right page won.
  const right = answers.find((id) => points.has(id));
  const pair = [order[0], right && right !== order[0] ? right : order[1]].filter(Boolean);
  const mark = (id) => (answers.includes(id) ? ' ✓' : '');
  const at = (id, s) => rankings[s].indexOf(id) + 1;
  const share = (id, s) => (at(id, s) ? 1 / (k + at(id, s)) : 0);
  const formula = (id, s) => (at(id, s) ? `1/${k + at(id, s)}` : '0');
  const H = 34;

  // The first three of a list, and below them any page we follow that sits further down.
  const rows = (s) => [...new Set([...rankings[s].slice(0, 3), ...pair.filter((id) => at(id, s) > 3)])];
  const column = (api, s, i, lit) => {
    const w = api.narrow ? 340 : 340;
    const x = api.narrow ? 10 : 10 + i * 360;
    const y0 = api.narrow ? 22 + i * 224 : 22;
    api.text(`h-${s}`, x, y0, SIDES[s], { size: 15 });
    rows(s).forEach((id, r) => {
      api.box(`${s}-${id}`, x, y0 + 12 + r * (H + 5), w, H, `${at(id, s)}.  ${cut(titles[id], 36)}${mark(id)}`, { size: 13, on: lit && pair.includes(id), dim: lit && !pair.includes(id), k: 'positions' });
    });
  };
  const lists = (lit) => (layer, api) => sides.forEach((s, i) => column(api, s, i, lit));
  const sums = (done) => (layer, api) => pair.forEach((id, i) => {
    const y = 20 + i * 122;
    api.text(`n-${id}`, 14, y, `${cut(titles[id], api.narrow ? 36 : 60)}${mark(id)}`, { size: 15 });
    const w = api.narrow ? 100 : 170;
    const gap = api.narrow ? 14 : 34;
    sides.forEach((s, j) => {
      api.box(`${s}-${id}`, 10 + j * (w + gap), y + 12, w, 62, formula(id, s), { sub: at(id, s) ? `${SIDES[s]} ${at(id, s)}` : `not in ${SIDES[s]}`, dim: !at(id, s), mono: true, k: 'points' });
      if (j) api.text(`plus-${id}`, 10 + j * (w + gap) - gap / 2, y + 49, '+', { anchor: 'middle', size: 17 });
    });
    if (done) {
      const x = 10 + 2 * (w + gap);
      api.text(`eq-${id}`, x - gap / 2, y + 49, '=', { anchor: 'middle', size: 17 });
      api.box(`sum-${id}`, x, y + 12, api.narrow ? 104 : 190, 62, four(points.get(id)), { on: i === 0, mono: true, k: 'points' });
    }
  });
  const final = (layer, api) => {
    const shown = [...new Set([...order.slice(0, 4), ...pair])];
    shown.forEach((id, i) => {
      const y = 14 + i * 40;
      const place = order.indexOf(id) + 1;
      api.box(`${sides[0]}-${id}`, 10, y, api.W - 20, H, `${place}.  ${cut(titles[id], api.narrow ? 28 : 56)}${mark(id)}   ${four(points.get(id))}`, { size: 13, on: answers.length ? answers.includes(id) : i === 0, k: 'joined' });
    });
  };
  const positions = Object.fromEntries(pair.map((id) => [id, Object.fromEntries(sides.map((s) => [s, at(id, s) || null]))]));
  const pointData = Object.fromEntries(pair.map((id) => [id, Object.fromEntries(sides.map((s) => [s, Number(share(id, s).toFixed(4))]))]));
  const place = right ? order.indexOf(right) + 1 : 0;
  return {
    height: 300,
    steps: [
      { caption: 'Two searches, two orders. The scores are dropped.', why: `“${question}”`, render: lists(false), data: { question, positions: Object.fromEntries(sides.map((s) => [s, rankings[s].slice(0, 5)])) } },
      { caption: 'Follow two pages through both lists.', why: right ? 'The check mark is the page that answers the question.' : 'No page answers this question. The lists come back all the same.', render: lists(true), data: { positions } },
      { caption: `Each position gives 1 / (${k} + position).`, why: 'A page that is missing from a list gets 0 from it.', render: sums(false), data: { points: pointData } },
      { caption: `Add. The larger sum is ${four(points.get(pair[0]))}.`, why: k === 1 ? 'With k = 1 a first place counts a lot.' : `With k = ${k} neighbouring positions earn nearly the same, so being high in both lists wins.`, render: sums(true), data: { points: pointData, sums: Object.fromEntries(pair.map((id) => [id, Number(points.get(id).toFixed(4))])) },
        ask: { q: 'Which of the two pages gets the larger sum?', choices: pair.map((id) => titles[id]).sort(), accept: titles[pair[0]], reveal: `${titles[pair[0]]}: ${sides.map((s) => formula(pair[0], s)).join(' + ')} against ${sides.map((s) => formula(pair[1], s)).join(' + ')}.` } },
      { caption: right ? `Sorted. The right page is at position ${place}.` : 'Sorted. A full list, and nothing in it fits.', why: right ? `It was at ${at(right, 'words') || 'no position'} by words and at ${at(right, 'meaning')} by meaning.` : 'The points come from positions, so they cannot say that nothing fits.', render: final, data: { joined: order.slice(0, 5).map((id) => ({ id, points: Number(points.get(id).toFixed(4)) })) } },
    ],
  };
}

if (!customElements.get('fusion-lab')) customElements.define('fusion-lab', FusionLab);
window.LA.flows.register('fusion-steps', fusionSteps);
