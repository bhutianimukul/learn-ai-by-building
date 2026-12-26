// "Production RAG: caching and cost" lesson: the <rag-bill> box and the flow "rag-cache-path".
// A port of code/_lib/rag_bill.py. The pages come from the same handbook file the cells use. No model is called.
import { bestFirst, bm25Scores, buildIndex, h, jsonBlock } from './handbook-search.js';

/* ---------- rag_bill.py ---------- */

const PRICES = { embed: 0.02, rerank: 0.05, input: 2, output: 10 };
const TOKENS = { question: 12, rules: 300, page: 500, candidates: 20, pages: 3, reply: 150 };
const EDITS = [[30, 'parcel-size'], [60, 'refund-policy'], [90, 'on-call']];
const POPULAR = ['How large a refund can a support agent approve?', 'What does error E41 mean?', 'What does error E17 mean?',
  'How do I restart a BX-210?', 'How do I restart a BX-200?', 'How long does a pickup code work?',
  'What is the largest parcel weight?', 'When is phone support open?', 'How quickly must I acknowledge a page?',
  'How do I rotate a partner API key?', 'When is the parcel database backed up?', 'What counts as a SEV2 incident?',
  'Which battery is part BT-7704?', 'How many days of holiday do I get?', 'The doors are frozen shut',
  'On which day does the on-call week start?'];
const STEPS = ['embed', 'rerank', 'answer'];

export const cost = (step) => ({
  embed: TOKENS.question * PRICES.embed,
  rerank: TOKENS.candidates * (TOKENS.question + TOKENS.page) * PRICES.rerank,
  answer: (TOKENS.rules + TOKENS.pages * TOKENS.page + TOKENS.question) * PRICES.input + TOKENS.reply * PRICES.output,
})[step] / 1e6;
const clean = (text) => text.replace(/\s+/g, ' ').trim().replace(/\?+$/, '').trim().toLowerCase();
const pageVersion = (page, hour) => 1 + EDITS.filter(([at, p]) => p === page && hour >= at).length;
const indexVersion = (hour) => 1 + EDITS.filter(([at]) => hour >= at).length;

export function makeWeek(oneOff = 0.45, count = 1000, hours = 120, seed = 11) {
  const next = () => { seed = (seed * 48271) % 2147483647; return seed / 2147483647; };
  const weights = POPULAR.map((_, i) => 1 / (i + 1));
  let total = 0;
  for (const w of weights) total += w;
  return Array.from({ length: count }, (_, n) => {
    let at = next() * total;
    let i = 0;
    for (; i < weights.length; i++) { at -= weights[i]; if (at <= 0) break; }
    let text = POPULAR[Math.min(i, weights.length - 1)];
    if (next() < oneOff) text += ` My parcel is ${40000 + n}.`;
    else if (next() < 0.3) text = `${text.toLowerCase().replace(/\?+$/, '')} `;
    return { hour: Math.floor((n * hours) / count), text };
  });
}

export function makeSearch(handbookText) {
  const index = buildIndex(new Map(jsonBlock(handbookText, 'DOCS').map((d) => [d.id, `${d.title}. ${d.text}`])));
  const found = new Map();
  return (text) => {
    if (!found.has(text)) found.set(text, bestFirst(bm25Scores(text, index)).slice(0, TOKENS.pages));
    return found.get(text);
  };
}

/** on: {embed, search, answer, early}. hours: the lifetime of an early entry, or null. */
export function runWeek(week, search, on, hours = null) {
  const stores = { embed: new Set(), search: new Map(), answer: new Set(), early: new Map() };
  const report = { embed: 0, rerank: 0, answer: 0, hits: { embed: 0, search: 0, answer: 0, early: 0 }, stale: 0 };
  for (const q of week) {
    const k = clean(q.text);
    const old = on.early ? stores.early.get(k) : null;
    if (old && (hours === null || q.hour - old.hour < hours)) {
      report.hits.early++;
      if (old.pages.some(([p, v]) => pageVersion(p, q.hour) !== v)) report.stale++;
      continue;
    }
    const place = `${k}|${indexVersion(q.hour)}`;
    let pages = on.search ? stores.search.get(place) : null;
    if (pages) report.hits.search++;
    else {
      if (on.embed && stores.embed.has(k)) report.hits.embed++;
      else { report.embed++; stores.embed.add(k); }
      report.rerank++;
      pages = search(q.text);
      stores.search.set(place, pages);
    }
    const sources = pages.map((p) => [p, pageVersion(p, q.hour)]);
    const key = `${k}|${JSON.stringify(sources)}`;
    if (on.answer && stores.answer.has(key)) report.hits.answer++;
    else { report.answer++; stores.answer.add(key); }
    stores.early.set(k, { hour: q.hour, pages: sources });
  }
  report.dollars = STEPS.reduce((s, x) => s + report[x] * cost(x), 0);
  return report;
}

/* ---------- <rag-bill> ---------- */

const CSS = `
.part > rag-bill { max-width: var(--wide); clear: right; }
rag-bill { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
rag-bill :is(p, fieldset, dl, dd) { margin: 0; padding: 0; border: 0; }
rag-bill section { padding: var(--box); }
rag-bill section + section { border-top: 1px solid var(--line); }
rag-bill .rb-set { display: grid; gap: .5rem; }
rag-bill fieldset { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.1rem; min-width: 0; }
rag-bill fieldset:disabled { opacity: .5; }
rag-bill legend { padding: 0; font-weight: 600; }
rag-bill label { display: inline-flex; align-items: center; gap: .4rem; min-height: 2.75rem; }
rag-bill .rb-row { display: grid; grid-template-columns: 6.5rem 1fr 4rem; align-items: center; gap: .7rem; margin-top: .5rem; font-variant-numeric: tabular-nums; }
rag-bill .rb-row > :last-child { text-align: right; }
rag-bill .rb-bar { display: flex; height: 1.4rem; background: var(--bg); border-radius: 4px; overflow: hidden; }
rag-bill .rb-bar span { display: block; height: 100%; }
rag-bill .rb-answer { background: var(--accent); }
rag-bill .rb-before .rb-answer { background: var(--muted); }
rag-bill .rb-rerank { background: var(--text); opacity: .7; }
rag-bill dl { display: grid; grid-template-columns: repeat(4, 1fr); gap: .8rem 1.2rem; margin-top: 1.2rem; }
rag-bill dt { color: var(--muted); font-size: .875rem; }
rag-bill dd { font-size: 1.25rem; font-weight: 600; font-variant-numeric: tabular-nums; }
rag-bill .rb-bad { color: var(--bad); }
rag-bill .rb-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
@container (max-width: 560px) { rag-bill dl { grid-template-columns: 1fr 1fr; } rag-bill .rb-row { grid-template-columns: 1fr auto; } rag-bill .rb-bar { grid-column: 1 / -1; grid-row: 2; } }`;
if (!document.getElementById('rag-bill-css')) document.head.append(h('style', { id: 'rag-bill-css' }, CSS));

let last = null;

class RagBill extends HTMLElement {
  async connectedCallback() {
    if (this.on) return;
    this.on = { embed: false, search: false, answer: false, early: false };
    this.life = null;
    this.share = 0.45;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const status = h('p', { class: 'rb-note', role: 'status' }, 'Loading the handbook…');
    const wait = h('section', {}, status);
    this.append(wait);
    try {
      const r = await fetch(new URL('../code/_lib/handbook.py', import.meta.url));
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      this.search = makeSearch(await r.text());
    } catch {
      status.textContent = 'The handbook could not be loaded. Check your connection and reload the page.';
      return;
    }
    wait.remove();
    this.build();
    this.draw();
  }

  get value() { return JSON.stringify({ ...this.on, life: this.life, share: this.share }); }

  build() {
    const uid = `rb-${Math.random().toString(36).slice(2, 8)}`;
    const tick = (key, label) => h('label', {}, h('input', { type: 'checkbox', onchange: (e) => { this.on[key] = e.target.checked; this.draw(); } }), label);
    const radios = (legend, key, options) => h('fieldset', {}, h('legend', {}, legend), ...options.map(([v, label]) => h('label', {},
      h('input', { type: 'radio', name: `${uid}-${key}`, checked: v === this[key], onchange: () => { this[key] = v; this.draw(); } }), label)));
    this.lives = radios('Lifetime of an answer before the search', 'life', [[6, '6 hours'], [24, '24 hours'], [null, 'for ever']]);
    this.bars = h('div', {});
    this.figures = h('dl', { role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Settings' }, h('div', { class: 'rb-set' },
        h('fieldset', {}, h('legend', {}, 'Caches'), tick('embed', 'embeddings'), tick('search', 'search'), tick('answer', 'answers, after the search'), tick('early', 'answers, before the search')),
        this.lives,
        radios('Asked only once', 'share', [[0.2, '20%'], [0.45, '45%'], [0.7, '70%']]))),
      h('section', { 'aria-label': 'The bill' }, this.bars, this.figures),
      h('section', {}, h('p', { class: 'rb-note' }, 'Long part of the bar: the answer model. Short part at its end: the reranker. Embeddings are too small to see. 1,000 invented questions in five days, three page edits, prices of 26 December 2026.')));
  }

  draw() {
    const week = makeWeek(this.share);
    const none = runWeek(week, this.search, {});
    const now = runWeek(week, this.search, this.on, this.life);
    this.lives.disabled = !this.on.early;
    const row = (name, r, cls) => h('div', { class: `rb-row ${cls}` }, h('span', {}, name),
      h('div', { class: 'rb-bar', 'aria-hidden': 'true' }, ...['answer', 'rerank'].map((s) => h('span', { class: `rb-${s}`, style: `width:${(100 * r[s] * cost(s)) / none.dollars}%` }))),
      h('span', {}, `$${r.dollars.toFixed(2)}`));
    this.bars.replaceChildren(row('No cache', none, 'rb-before'), row('Your caches', now, ''));
    const figure = (name, value, bad) => h('div', {}, h('dt', {}, name), h('dd', { class: bad ? 'rb-bad' : null }, value));
    this.figures.replaceChildren(figure('Saved', `${Math.round(100 * (1 - now.dollars / none.dollars))}%`), figure('Answers paid', now.answer.toLocaleString('en-US')),
      figure('Searches paid', now.rerank.toLocaleString('en-US')), figure('Stale answers', String(now.stale), now.stale > 0));
    last = { on: { ...this.on }, life: this.life };
    this.dispatchEvent(new CustomEvent('flow:input', { detail: last, bubbles: true }));
  }
}

/* ---------- flow: rag-cache-path ---------- */

/** What the same question pays on Monday, one hour later, and `later` hours later, after its page was edited. */
export function threeVisits({ on, life }) {
  const seen = { embed: false, search: 0, answer: 0, early: null };
  return [[9, 1, 'Monday, 9:00'], [10, 1, 'Monday, 10:00'], [70, 2, 'Wednesday, page edited']].map(([hour, version, when]) => {
    const v = { when, version, early: null, embed: 'pay', search: 'pay', answer: 'pay', served: version, paid: 0 };
    if (on.early && seen.early && (life === null || hour - seen.early.hour < life)) {
      Object.assign(v, { early: 'hit', embed: 'skip', search: 'skip', answer: 'skip', served: seen.early.version });
      return v;
    }
    if (on.early) v.early = 'miss';
    if (on.search && seen.search === version) Object.assign(v, { search: 'hit', embed: 'skip' });
    else if (on.embed && seen.embed) v.embed = 'hit';
    if (on.answer && seen.answer === version) v.answer = 'hit';
    v.paid = (v.embed === 'pay' ? cost('embed') : 0) + (v.search === 'pay' ? cost('rerank') : 0) + (v.answer === 'pay' ? cost('answer') : 0);
    Object.assign(seen, { embed: true, search: version, answer: version, early: { hour, version } });
    return v;
  });
}

export function ragCachePath(input) {
  const run = input?.on ? input : last;
  if (!run) throw Object.assign(new Error('The box above is still loading.'), { notReady: true });
  const visits = threeVisits(run);
  const WORD = { pay: 'paid', hit: 'from the cache', skip: 'not needed', miss: 'not found' };
  const cents = (d) => (d < 0.000001 ? 'nothing' : `${(d * 100).toFixed(3)} cents`);
  const draw = (v) => (layer, api) => {
    const rows = [['early', 'answer, by question only'], ['embed', 'embed the question'], ['search', 'search and rerank'], ['answer', 'answer, by question + pages']].filter(([k]) => k !== 'early' || v.early);
    api.text('when', 10, 22, `${v.when} · refund page v${v.version}`, { size: 14, muted: true });
    rows.forEach(([k, label], i) => {
      const y = 36 + i * 62;
      api.box(k, 10, y, api.W - 20, 46, label, { size: 14, sub: WORD[v[k]], on: v[k] === 'pay', dim: v[k] === 'skip', k: null });
      if (i < rows.length - 1) api.arrow(`a-${k}`, api.W / 2, y + 47, api.W / 2, y + 61, { dim: v[rows[i + 1][0]] === 'skip' });
    });
    const y = 36 + rows.length * 62 + 12;
    api.text('paid', 10, y, `paid: ${cents(v.paid)}`, { size: 15 });
    api.text('served', 10, y + 26, `the answer rests on v${v.served}${v.served === v.version ? '' : ': STALE'}`, { size: 15, on: v.served !== v.version });
  };
  const say = (v, i) => {
    if (v.served !== v.version) return ['The page changed, and the old answer goes out.', 'The key holds only the question, so the cache cannot know.'];
    if (i === 0) return ['The first time, everything is paid.', 'There is nothing in any cache yet.'];
    if (v.answer !== 'pay') return [v.early === 'hit' ? 'The same question: nothing runs at all.' : 'The same question: the model does not run.', v.early === 'hit' ? 'Not even the search.' : v.search === 'pay' ? 'The search ran and found the same pages in the same version.' : 'The pages are the same, in the same version.'];
    if (i === 1) return ['The same question, and the model is paid again.', 'No answer cache is ticked above.'];
    return ['The page is v2, so the model reads it again.', run.on.answer ? 'The key holds the version, so the old entry no longer fits.' : 'Without an answer cache it always does.'];
  };
  const accept = visits[2].served;
  return { height: 330, steps: visits.map((v, i) => {
    const [caption, why] = say(v, i);
    return { caption, why, render: draw(v), data: { when: v.when, paid_dollars: Number(v.paid.toFixed(6)), page_version: v.version, answer_rests_on: v.served },
      ...(i === 2 ? { ask: { q: 'Somebody edited the page: it is now version 2. On which version does the next answer rest?', kind: 'number', accept, reveal: accept === 2 ? 'Version 2. The current page reaches the reader.' : 'Version 1. The cache in front answers before anybody looks at the page.' } } : {}) };
  }) };
}

if (!customElements.get('rag-bill')) customElements.define('rag-bill', RagBill);
window.LA.flows.register('rag-cache-path', ragCachePath);
