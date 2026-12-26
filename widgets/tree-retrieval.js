// "Tree and page-index retrieval" lesson: the <page-tree> box and the flow "page-tree-walk".
// A port of code/_lib/page_tree.py. Documents, questions and summaries are read from the same Python files the cells use.
// The chooser is a rule about shared words (BM25), a stand-in for a model.
import { bestFirst, bm25Scores, buildIndex, h, jsonBlock } from './handbook-search.js';
import { holds, readLong } from './chunkers.js';

/* ---------- page_tree.py ---------- */

export const tokens = (text) => Math.ceil(text.length / 4);

export function makeTree(docs, summaries) {
  const top = { id: 'handbook', title: 'Handbook', summary: '', text: '', nodes: [] };
  for (const [id, text] of Object.entries(docs)) {
    const [intro, ...parts] = text.split(/^## /m);
    const cutTitle = (s) => { const i = s.indexOf('\n'); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1)]; };
    const [title, body] = cutTitle(intro);
    top.nodes.push({
      id, title: title.replace(/^[# ]+/, ''), summary: summaries[id] ?? '', text: body.trim(),
      nodes: parts.map((part, i) => { const [t, b] = cutTitle(part); const nid = `${id}/${i + 1}`; return { id: nid, title: t.trim(), summary: summaries[nid] ?? '', text: b.trim(), nodes: [] }; }),
    });
  }
  return top;
}
export function card(node, style) {
  if (style === 'numbers') return node.id.includes('/') ? `Section ${node.id.split('/').pop()}` : node.title;
  return style === 'titles' ? node.title : `${node.title}. ${node.summary}`;
}
export const menu = (node, style) => node.nodes.map((c) => `[${c.id}] ${card(c, style)}`).join('\n');
export const byWords = (question, cards) => bestFirst(bm25Scores(question, buildIndex(cards)));
export const sectionText = (node) => `${node.title}\n${node.text}`;

/** {opened: [node], levels: [[node]], cost}. levels[0] is the root, levels[n] what was picked after n choices. */
export function navigate(tree, question, width, style) {
  const opened = [];
  const levels = [];
  let cost = 0;
  let level = [tree];
  while (level.length) {
    levels.push(level);
    const following = [];
    for (const node of level) {
      if (!node.nodes.length) { opened.push(node); continue; }
      cost += tokens(menu(node, style));
      const known = new Map(node.nodes.map((c) => [c.id, c]));
      following.push(...byWords(question, node.nodes.map((c) => [c.id, card(c, style)])).filter((id) => known.has(id)).map((id) => known.get(id)).slice(0, width));
    }
    level = following;
  }
  return { opened, levels, cost };
}

/** Reads the two Python files into {tree, questions}. */
export function prepare(longSource, treeSource) {
  const { docs, questions } = readLong(longSource);
  return { tree: makeTree(docs, jsonBlock(treeSource, 'SUMMARIES')), questions };
}

/* ---------- <page-tree> ---------- */

const CSS = `
page-tree { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
page-tree :is(p, fieldset, ul) { margin: 0; padding: 0; border: 0; }
page-tree section { padding: var(--box); }
page-tree section + section { border-top: 1px solid var(--line); }
page-tree .pt-set { display: grid; gap: .5rem; }
page-tree fieldset { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1rem; min-width: 0; }
page-tree legend { padding: 0; font-weight: 600; }
page-tree label { display: inline-flex; align-items: center; gap: .4rem; min-height: 2.75rem; }
page-tree .pt-ask { display: grid; gap: .3rem; font-weight: 600; }
page-tree select { width: 100%; min-width: 0; min-height: 2.75rem; padding: 0 .6rem; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); color: var(--text); font: inherit; font-weight: 400; text-overflow: ellipsis; }
page-tree ul { list-style: none; }
page-tree ul ul { margin: .2rem 0 .8rem .4rem; border-left: 1px solid var(--line); padding-left: .8rem; }
page-tree li { margin: 0; }
page-tree .pt-node { display: block; padding: .3rem .5rem; border-left: 3px solid transparent; color: var(--muted); font-size: .9375rem; line-height: 1.45; }
page-tree .pt-open { border-left-color: var(--accent); color: var(--text); background: var(--bg); }
page-tree .pt-title { font-weight: 600; }
page-tree .pt-tag { font-size: .8125rem; white-space: nowrap; }
page-tree .pt-has { color: var(--ok); }
page-tree .pt-say { font-weight: 600; font-variant-numeric: tabular-nums; }
page-tree .pt-note { color: var(--muted); font-size: .875rem; line-height: 1.5; margin-top: .5rem; }`;
if (!document.getElementById('page-tree-css')) document.head.append(h('style', { id: 'page-tree-css' }, CSS));

let last = null;

class PageTree extends HTMLElement {
  async connectedCallback() {
    if (this.pick) return;
    this.pick = { q: 'c13', width: 1, style: 'both' };
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const status = h('p', { class: 'pt-note', role: 'status' }, 'Loading the two documents…');
    const wait = h('section', {}, status);
    this.append(wait);
    try {
      const texts = await Promise.all(['handbook_long.py', 'page_tree.py'].map(async (file) => {
        const r = await fetch(new URL(`../code/_lib/${file}`, import.meta.url));
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.text();
      }));
      this.docTree = prepare(...texts);
    } catch {
      status.textContent = 'The documents could not be loaded. Check your connection and reload the page.';
      return;
    }
    wait.remove();
    this.setUp();
    this.draw();
  }

  get value() { return JSON.stringify(this.pick ?? {}); }

  setUp() {
    const uid = `pt-${Math.random().toString(36).slice(2, 8)}`;
    const change = (key, v) => { this.pick[key] = v; this.draw(); };
    const radios = (legend, key, options) => h('fieldset', {}, h('legend', {}, legend), ...options.map(([v, label]) => h('label', {},
      h('input', { type: 'radio', name: `${uid}-${key}`, checked: v === this.pick[key], onchange: () => change(key, v) }), label)));
    this.say = h('p', { class: 'pt-say', role: 'status' });
    this.cost = h('p', { class: 'pt-note' });
    this.list = h('ul', {});
    this.append(
      h('section', { 'aria-label': 'Settings' }, h('div', { class: 'pt-set' },
        h('label', { class: 'pt-ask' }, 'Question', h('select', { onchange: (e) => change('q', e.target.value) },
          ...this.docTree.questions.map((q) => h('option', { value: q.id, selected: q.id === this.pick.q }, q.text)))),
        radios('Open', 'width', [[1, '1 per level'], [2, '2 per level']]),
        radios('Entries', 'style', [['both', 'titles and summaries'], ['titles', 'titles only'], ['numbers', 'numbers only']]))),
      h('section', { 'aria-label': 'The result' }, this.say, this.cost),
      h('section', { 'aria-label': 'The tree' }, this.list,
        h('p', { class: 'pt-note' }, 'The chooser is a rule that counts shared words, not a model. The summaries were written for this page.')));
  }

  draw() {
    const { tree, questions } = this.docTree;
    const { width, style } = this.pick;
    const q = questions.find((x) => x.id === this.pick.q);
    const { opened, levels, cost } = navigate(tree, q.text, width, style);
    const taken = new Set(levels.flat().map((n) => n.id));
    const found = holds(opened.map(sectionText), q);
    const node = (n) => h('span', { class: `pt-node${taken.has(n.id) ? ' pt-open' : ''}` }, h('span', { class: 'pt-title' }, style === 'numbers' ? card(n, style) : n.title),
      style === 'both' && n.summary ? ` ${n.summary}` : '', taken.has(n.id) ? h('span', { class: 'pt-tag' }, n.nodes.length ? ' · opened' : ' · read') : '',
      !n.nodes.length && holds([sectionText(n)], q) ? h('span', { class: 'pt-tag pt-has' }, ' · holds the answer') : '');
    this.list.replaceChildren(...tree.nodes.map((doc) => h('li', {}, node(doc), taken.has(doc.id) ? h('ul', {}, ...doc.nodes.map((s) => h('li', {}, node(s)))) : null)));
    this.say.textContent = found ? 'Found: the answer is in what was read.' : opened.length ? 'Missed: the answer is not in what was read.' : 'Missed: no entry shares a word with the question, so nothing was opened.';
    const read = opened.reduce((s, n) => s + tokens(sectionText(n)), 0);
    this.cost.textContent = `About ${cost + read} tokens: ${cost} for menus and ${read} for sections. Both documents in full: 2,601.`;
    last = { tree, q, width, style };
    this.dispatchEvent(new CustomEvent('flow:input', { detail: last, bubbles: true }));
  }
}

/* ---------- flow: page-tree-walk ---------- */

export function pageTreeWalk(input) {
  const run = input?.tree ? input : last;
  if (!run) throw Object.assign(new Error('The box above is still loading.'), { notReady: true });
  const { tree, q, width, style } = run;
  const { opened, levels } = navigate(tree, q.text, width, style);
  const found = holds(opened.map(sectionText), q);
  const TOP = 118;
  const ROW = 36;
  const name = (n) => (style === 'numbers' ? card(n, style) : n.title);
  /** n: how many choices were made. end: show the verdict. */
  const draw = (n, end) => (layer, api) => {
    const k = api.W / 360;
    const size = api.narrow ? 11.5 : 14;
    const picked = new Set(levels.slice(1, n + 1).flat().map((x) => x.id));
    api.box('root', 90 * k, 8, 180 * k, 30, 'Handbook', { size, on: n === 0, k: null });
    tree.nodes.forEach((doc, d) => {
      const x = (4 + d * 180) * k;
      const mid = x + 86 * k;
      const isOpen = picked.has(doc.id);
      api.arrow(`a-${doc.id}`, (150 + d * 60) * k, 40, mid, 60, { on: isOpen, dim: n > 0 && !isOpen, k: null });
      api.box(doc.id, x, 62, 172 * k, 32, name(doc), { size, on: isOpen && n === 1, dim: n > 0 && !isOpen, k: null });
      doc.nodes.forEach((s, i) => {
        const has = end && holds([sectionText(s)], q);
        api.box(s.id, x, TOP + i * ROW, 172 * k, 28, has ? `✓ ${name(s)}` : name(s), { size: has && api.narrow ? 10.5 : size, on: picked.has(s.id), dim: !picked.has(s.id) && !has && (n !== 1 || !isOpen), k: null });
      });
    });
  };
  const names = (list) => list.map((x) => name(x)).join(', ');
  const steps = [{ caption: `“${q.text}”`, why: 'The chooser sees two entries: one per document.', render: draw(0), data: { question: q.text } }];
  if (!levels[1]) {
    steps.push({ caption: 'No entry shares a word with the question.', why: 'The rule cannot choose, so nothing is opened. A model could still guess.', render: draw(0, true), data: { opened: [] } });
    return { height: TOP + 8 * ROW, steps };
  }
  steps.push({ caption: `Opened: ${names(levels[1])}.`, why: 'Now it sees only the sections below. Everything else is out of sight.', render: draw(1), data: { opened: levels[1].map((x) => x.id) } });
  if (levels[2]) steps.push({ caption: `Read: ${names(levels[2])}.`, why: `Best match among the entries of ${levels[1].length === 1 ? 'this document' : 'each document'}.`, render: draw(2), data: { read: levels[2].map((x) => x.id) } });
  steps.push({
    caption: found ? 'The answer is in what was read.' : opened.length ? 'The answer was in another section.' : 'No section entry shares a word with the question.',
    why: found ? 'The way is the evidence: a person can check it.' : 'Nothing in the walk notices this. ✓ marks the section with the answer.',
    render: draw(2, true), data: { found },
    ask: { q: 'Is the answer in what was read?', kind: 'text', choices: ['yes', 'no'], accept: found ? 'yes' : 'no', reveal: found ? 'Yes.' : 'No. The walk took a wrong turn, or had nothing to choose by, and it does not go back.' },
  });
  return { height: TOP + 8 * ROW, steps };
}

if (!customElements.get('page-tree')) customElements.define('page-tree', PageTree);
window.LA.flows.register('page-tree-walk', pageTreeWalk);
