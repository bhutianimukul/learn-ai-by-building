// "Access control per user" lesson: the <acl-box> and the flow "search-as-user".
// The documents, users and policy are read from code/_lib/handbook.py and access.py, the files the Python cells use.
// The search is a port of access.py on top of the BM25 of handbook-search.js. No model runs here.
import { buildIndex, cut, h, jsonBlock, tokenize } from './handbook-search.js';

/* ---------- the port of access.py ---------- */

const K1 = 1.2;
const B = 0.75;
const COURIER_PAGES = ['parcel-size', 'courier-accounts'];

/** Everything the box needs, from the text of the two Python files. */
export function prepare(handbookText, accessText) {
  const pages = jsonBlock(handbookText, 'DOCS').map((d) => ({ id: d.id, title: d.title, text: d.text, readers: COURIER_PAGES.includes(d.id) ? ['staff', 'couriers'] : ['staff'] }));
  // Two handbook pages can share a title when one is outdated, so the year goes with it.
  const twins = new Map(jsonBlock(handbookText, 'DOCS').map((d, _, all) => [d.id, all.some((o) => o.id !== d.id && o.title === d.title) ? `${d.title} (${d.updated.slice(0, 4)})` : d.title]));
  const docs = new Map([...pages, ...jsonBlock(accessText, 'PRIVATE')].map((d) => [d.id, { ...d, label: twins.get(d.id) ?? d.title }]));
  const users = jsonBlock(accessText, 'PRINCIPALS');
  const policy = jsonBlock(accessText, 'POLICY');
  const index = buildIndex(new Map([...docs].map(([id, d]) => [id, `${d.title}. ${d.text}`])));
  return { docs, users, policy, index, everyWord: [...index.postings.keys()].join(' ') };
}

export const canRead = (data, user, id) => data.docs.get(id).readers.some((r) => data.users[user].includes(r));

/** [{id, score}], best first. `test` decides which documents are opened at all. */
export function scored({ index }, question, test = () => true) {
  const scores = new Map();
  for (const word of tokenize(question)) {
    const list = index.postings.get(word) ?? new Map();
    const idf = Math.log(1 + (index.lengths.size - list.size + 0.5) / (list.size + 0.5));
    for (const [id, count] of list) {
      if (!test(id)) continue;
      const part = idf * (count / (count + K1 * (1 - B + (B * index.lengths.get(id)) / index.average)));
      scores.set(id, (scores.get(id) ?? 0) + part);
    }
  }
  return [...scores].map(([id, score]) => ({ id, score })).sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1));
}

export const FILTERS = { none: 'No filter', after: 'After the best 3 are chosen', inside: 'Inside the search' };

/** The ids that reach the prompt. */
export function searchAs(data, user, question, filter, k = 3) {
  const mine = (id) => canRead(data, user, id);
  if (filter === 'inside') return scored(data, question, mine).slice(0, k).map((r) => r.id);
  const best = scored(data, question).slice(0, k).map((r) => r.id);
  return filter === 'after' ? best.filter(mine) : best;
}

function allowedByHand({ docs, policy }, user) {
  if (user === 'kit') return new Set(COURIER_PAGES);
  return new Set([...docs.keys()].filter((id) => !policy[id] || policy[id].includes(user)));
}

/** One question with every word, for every user: how many documents came back against the policy, and how many were held back. */
export function audit(data, filter) {
  let leaks = 0;
  let missing = 0;
  for (const user of Object.keys(data.users)) {
    const got = new Set(searchAs(data, user, data.everyWord, filter, data.docs.size));
    const may = allowedByHand(data, user);
    leaks += [...got].filter((id) => !may.has(id)).length;
    missing += [...may].filter((id) => !got.has(id)).length;
  }
  return { leaks, missing };
}

/* ---------- the files ---------- */

let loading;
function load() {
  const read = async (file) => {
    const r = await fetch(new URL(`../code/_lib/${file}`, import.meta.url));
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  };
  loading ??= Promise.all([read('handbook.py'), read('access.py')]).then((t) => prepare(...t)).catch((e) => { loading = undefined; throw e; });
  return loading;
}
let ready = null;      // the prepared data, once read: the flow is drawn without waiting

/* ---------- <acl-box> ---------- */

const PEOPLE = { ana: 'Ana, support agent', ben: 'Ben, leads support', dan: 'Dan, people team', omar: 'Omar, engineer', kit: 'Kit, outside courier' };
const nameOf = (user) => PEOPLE[user].split(',')[0];
const EXAMPLES = ['What is my salary?', 'Will the Tarn depot close?', 'shouted', 'How do I restart a BX-200?'];
const SHOWN = 6;
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

const CSS = `
.part > acl-box { max-width: var(--wide); clear: right; }
acl-box { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
acl-box :is(p, ol, fieldset) { margin: 0; padding: 0; list-style: none; border: 0; min-width: 0; }
acl-box li { margin: 0; }
acl-box section { padding: var(--box); }
acl-box section + section { border-top: 1px solid var(--line); }
.part acl-box h4 { margin: 0 0 .6rem; }
acl-box .ac-form { display: grid; gap: 1.1rem; }
acl-box .ac-label, acl-box legend { display: block; margin-bottom: .4rem; padding: 0; font-weight: 600; }
acl-box :is(select, input[type=text]) { box-sizing: border-box; width: 100%; min-height: 2.75rem; margin: 0; }
acl-box .ac-top { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); gap: 1.1rem; }
acl-box .ac-chips { display: flex; flex-wrap: wrap; gap: .5rem; }
acl-box .ac-chips .btn { font-weight: 400; font-size: .875rem; min-height: 2.75rem; }
acl-box .ac-ways { display: grid; gap: .5rem; grid-template-columns: repeat(3, minmax(0, 1fr)); }
acl-box .ac-ways label { display: flex; align-items: center; gap: .5rem; min-height: 2.75rem; padding: .3rem .8rem; box-sizing: border-box; border: 1px solid var(--line); border-radius: var(--radius); line-height: 1.35; cursor: pointer; }
acl-box .ac-ways label:has(:checked) { border-color: var(--accent); }
acl-box .ac-ways label:has(:focus-visible) { outline: 2px solid var(--accent); outline-offset: 2px; }
acl-box .ac-ways input { flex: none; }
acl-box .ac-cols { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
acl-box .ac-cols section + section { border-top: 0; border-left: 1px solid var(--line); }
acl-box .ac-list li { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 .8rem; padding: .45rem 0; line-height: 1.45; }
acl-box .ac-list li + li { border-top: 1px solid var(--line); }
acl-box .ac-list small { color: var(--muted); font-size: .8125rem; white-space: nowrap; }
acl-box .ac-list small.no { color: var(--bad); }
acl-box .ac-list p { grid-column: 1 / -1; color: var(--muted); font-size: .875rem; line-height: 1.5; overflow-wrap: anywhere; }
acl-box .ac-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
acl-box .ac-verdict { font-weight: 600; line-height: 1.5; }
acl-box .ac-verdict + .ac-note { margin-top: .4rem; }
acl-box .ac-audit { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem 1rem; }
acl-box .ac-audit p { flex: 1 1 16rem; line-height: 1.5; }
acl-box .bad { color: var(--bad); } acl-box .ok { color: var(--ok); }
@container (max-width: 640px) {
  acl-box :is(.ac-top, .ac-ways, .ac-cols) { grid-template-columns: minmax(0, 1fr); }
  acl-box .ac-cols section + section { border-top: 1px solid var(--line); border-left: 0; }
  acl-box .ac-chips { display: grid; }
  acl-box .ac-chips .btn { justify-content: start; text-align: left; }
}
.fb.ac-no { stroke: var(--bad); stroke-dasharray: 5 4; } .ft.ac-no { fill: var(--bad); }`;
if (!document.getElementById('acl-box-css')) document.head.append(h('style', { id: 'acl-box-css' }, CSS));

class AclBox extends HTMLElement {
  connectedCallback() {
    if (this.query) return;
    const uid = `ac-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.who = h('select', { id: `${uid}-u`, onchange: () => this.show() }, ...Object.entries(PEOPLE).map(([value, label]) => h('option', { value }, label)));
    this.who.value = 'omar';
    this.query = h('input', { type: 'text', id: `${uid}-q`, maxlength: 200, autocomplete: 'off', spellcheck: 'false', oninput: () => this.show() });
    this.query.value = EXAMPLES[0];
    this.radios = Object.keys(FILTERS).map((f) => h('input', { type: 'radio', name: `${uid}-f`, value: f, checked: f === 'none', onchange: () => this.show() }));
    this.all = h('ol', { class: 'ac-list' });
    this.more = h('p', { class: 'ac-note', style: 'margin-top:.5rem' });
    this.got = h('ol', { class: 'ac-list' });
    this.gotTitle = h('h4', {}, 'In the prompt');
    this.verdict = h('p', { class: 'ac-verdict' });
    this.hint = h('p', { class: 'ac-note' });
    this.auditText = h('p', { role: 'status' });
    this.append(
      h('section', { class: 'ac-form', 'aria-label': 'Who asks, and what' },
        h('div', { class: 'ac-top' },
          h('div', {}, h('label', { class: 'ac-label', for: `${uid}-u` }, 'Signed in as'), this.who),
          h('div', {}, h('label', { class: 'ac-label', for: `${uid}-q` }, 'Question'), this.query)),
        h('div', { class: 'ac-chips', role: 'group', 'aria-label': 'Examples' },
          ...EXAMPLES.map((text) => h('button', { type: 'button', class: 'btn', onclick: () => { this.query.value = text; this.show(); } }, text))),
        h('fieldset', {}, h('legend', {}, 'Where permission is checked'), h('div', { class: 'ac-ways' }, ...this.radios.map((r) => h('label', {}, r, h('span', {}, FILTERS[r.value])))))),
      h('div', { class: 'ac-cols' },
        h('section', { 'aria-label': 'All matching documents' }, h('h4', {}, 'What matches, seen by you, the engineer'), this.all, this.more),
        h('section', { 'aria-label': 'In the prompt', 'aria-live': 'polite' }, this.gotTitle, this.got, h('div', { style: 'margin-top:.8rem' }, this.verdict, this.hint))),
      h('section', { class: 'ac-audit', 'aria-label': 'Test' },
        h('button', { type: 'button', class: 'btn', onclick: () => this.test() }, 'Test all 5 users'), this.auditText));
    this.all.append(h('li', {}, 'Reading the documents…'));
    load().then((data) => { ready = data; this.data = data; this.show(); }).catch(() => {
      this.all.replaceChildren(h('li', { class: 'bad' }, 'The documents could not be read. Reload the page to try again.'));
    });
  }

  get filter() { return this.radios.find((r) => r.checked).value; }

  get value() { return this.data ? JSON.stringify({ user: this.who.value, question: this.query.value }) : undefined; }

  show() {
    if (!this.data) return;
    const { data, filter } = this;
    const user = this.who.value;
    const name = nameOf(user);
    const mine = (id) => canRead(data, user, id);
    const every = scored(data, this.query.value);
    const got = searchAs(data, user, this.query.value, filter);
    const row = (id, text) => h('li', {}, h('span', {}, data.docs.get(id).label), h('small', { class: mine(id) ? '' : 'no' }, mine(id) ? `${name} may read` : `not for ${name}`), text && h('p', {}, cut(data.docs.get(id).text, 120)));
    this.all.replaceChildren(...(every.length ? every.slice(0, SHOWN).map((r) => row(r.id)) : [h('li', {}, 'No document has a word of this question.')]));
    this.more.textContent = every.length > SHOWN ? `and ${every.length - SHOWN} more with fewer points` : '';
    this.gotTitle.textContent = `In the prompt for ${name}`;
    this.got.replaceChildren(...(got.length ? got.map((id) => row(id, true)) : [h('li', {}, 'Nothing.')]));
    const leaked = got.filter((id) => !mine(id)).length;
    const possible = Math.min(3, every.filter((r) => mine(r.id)).length);
    this.verdict.className = `ac-verdict ${leaked || got.length < possible ? 'bad' : 'ok'}`;
    this.verdict.textContent = leaked ? `${plural(leaked, 'document')} in the prompt that ${name} may not read.`
      : got.length < possible ? `Nothing leaked, but ${name} gets ${got.length} of the ${possible} that were possible.`
        : possible ? `Everything here is for ${name}.` : `There is nothing on this for ${name}.`;
    this.hint.textContent = leaked ? 'Whatever is in the prompt can be in the reply.'
      : got.length < possible ? 'Documents that were removed had taken the places. The gap also shows that something is hidden.' : '';
    this.auditText.textContent = '';
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  test() {
    if (!this.data) return;
    const { leaks, missing } = audit(this.data, this.filter);
    const good = !leaks && !missing;
    this.auditText.replaceChildren(h('span', { class: good ? 'ok' : 'bad' }, `${FILTERS[this.filter]}: ${plural(leaks, 'leak')}, ${missing} wrongly missing.`),
      ' One question with every word of every document, asked as each user, with no limit on results.');
  }
}

/* ---------- flow: search-as-user ---------- */

function searchAsUser(input) {
  if (!input || !ready) throw Object.assign(new Error('The documents are still loading.'), { notReady: true });
  const { user, question } = JSON.parse(input);
  const name = nameOf(user);
  const mine = (id) => canRead(ready, user, id);
  const every = scored(ready, question);
  if (!every.length) throw Object.assign(new Error('No document has a word of this question. Try another one above.'), { notReady: true });
  const rows = every.slice(0, 6).map((r) => r.id);
  const allowed = every.filter((r) => mine(r.id)).map((r) => r.id);
  const best = allowed.slice(0, 3);
  const afterCut = searchAs(ready, user, question, 'after');
  const readable = rows.filter(mine).length;
  const title = (id, n) => cut(ready.docs.get(id).label, n);

  // Wide: the ranking on the left, the prompt on the right. Narrow: the prompt under the ranking.
  const spot = (api, i) => ({ x: 8, y: 40 + i * 42, w: api.narrow ? 344 : 320 });
  const slot = (api, i) => (api.narrow ? { x: 8, y: 334 + i * 42, w: 344 } : { x: 392, y: 40 + i * 42, w: 320 });
  const heads = (api, left, right) => {
    api.text('left', 8, 24, left, { muted: true });
    if (right) api.text('right', api.narrow ? 8 : 392, api.narrow ? 318 : 24, right, { muted: true });
  };
  const doc = (api, id, at, opts = {}) => api.box(`doc-${id}`, at.x, at.y, at.w, 34, title(id, api.narrow ? 36 : 34), { k: 'documents', size: 14, ...opts });

  const asked = (layer, api) => {
    const w = api.narrow ? 344 : 340;
    api.box('who', 8, 40, w, 52, name, { sub: `from the login: ${ready.users[user].length} principals`, on: true, k: 'principals' });
    api.box('question', api.narrow ? 8 : 372, api.narrow ? 108 : 40, w, 52, cut(question, 38), { sub: 'from the text box', k: 'question' });
    ready.users[user].forEach((p, i) => api.text(`p-${i}`, 20, (api.narrow ? 192 : 124) + i * 24, p, { mono: true }));
  };
  const ranked = (marks) => (layer, api) => {
    heads(api, marks ? `the search meets them in this order` : 'all matches, best first');
    rows.forEach((id, i) => doc(api, id, spot(api, i), marks && !mine(id) ? { cls: 'ac-no', dim: true } : { on: marks }));
  };
  const chosen = (list, left, head) => (layer, api) => {
    heads(api, left, head);
    rows.filter((id) => !list.includes(id)).forEach((id) => doc(api, id, spot(api, rows.indexOf(id)), mine(id) ? { dim: true } : { cls: 'ac-no', dim: true }));
    list.forEach((id, i) => doc(api, id, slot(api, i), { on: true }));
    if (!list.length) api.text('empty', api.narrow ? 8 : 392, api.narrow ? 356 : 62, 'nothing');
  };

  return {
    height: 300,
    steps: [
      { caption: `The question is text. Who asks is not: ${name} comes from the login.`, why: 'Never take the user from the question, or from anything a model wrote.', render: asked, data: { principals: ready.users[user], question } },
      { caption: every.length > rows.length ? `${every.length} documents share a word with the question. The first ${rows.length} are drawn.` : `${plural(every.length, 'document')} ${every.length === 1 ? 'shares' : 'share'} a word with the question.`,
        why: 'This list exists only for you. No user should ever see it.', render: ranked(false), data: { documents: rows } },
      { caption: `${name} may read ${readable} of these ${rows.length}. The search skips the others before it gives them points.`, render: ranked(true),
        data: { documents: Object.fromEntries(rows.map((id) => [id, { readers: ready.docs.get(id).readers, [`${name} may read`]: mine(id) }])) },
        ask: { q: `How many of the ${rows.length} drawn documents may ${name} read?`, kind: 'number', accept: readable, reveal: `${readable}. A document is readable when one of its readers is one of ${name}'s principals.` } },
      { caption: best.length ? `The best ${best.length === 1 ? 'one' : best.length} that ${name} may read ${best.length === 1 ? 'goes' : 'go'} into the prompt.` : `Nothing is left for ${name}, so the prompt gets no document.`,
        render: chosen(best, 'skipped, or not needed', `in the prompt for ${name}`), data: { documents: best } },
      { caption: `The other order: cut to 3 first, then check. ${afterCut.length === best.length ? 'The same number is left' : `${afterCut.length} ${afterCut.length === 1 ? 'is' : 'are'} left`}.`,
        why: afterCut.length === best.length ? 'Here both orders agree. Try Omar and “What is my salary?”.' : 'Documents that nobody could show had taken the places.',
        render: chosen(afterCut, 'removed, or below the cut', 'left after the check'), data: { documents: afterCut },
        ask: { q: `Suppose the search first took the best 3 of all, and removed what ${name} may not read afterwards. How many would be left?`, kind: 'number', accept: afterCut.length, reveal: `${afterCut.length}. Look at the first three rows of the ranking, and count the ones ${name} may read.` } },
    ],
  };
}

if (!customElements.get('acl-box')) customElements.define('acl-box', AclBox);
window.LA.flows.register('search-as-user', searchAsUser);
