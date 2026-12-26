// "Better RAG 5: parent and child chunks" lesson: the <family-lab> and the flow "small-to-big".
// makeParents, makeChildren, smallToBig and autoMerge are ports of code/_lib/parent_child.py: if that file changes,
// change this copy too. The documents and questions are read from code/_lib/handbook_long.py, the file the cells use.
import { bestFirst, bm25Scores, buildIndex } from './handbook-search.js';
import { bySentence, holds, readLong, sections, words } from './chunkers.js';

/* ---------- the port ---------- */

const two = (n) => String(n).padStart(2, '0');

export function makeParents(docs) {
  const parents = new Map();
  for (const [doc, text] of Object.entries(docs)) sections(text).forEach(([path, body], i) => parents.set(`${doc}/${two(i)}`, `${path}\n${body}`));
  return parents;
}
export function makeChildren(parents, size) {
  const kids = new Map();
  for (const [pid, text] of parents) {
    const cut = text.indexOf('\n');
    bySentence(text.slice(cut + 1), size).forEach((piece, i) => kids.set(`${pid}#${two(i)}`, { parent: pid, text: `${text.slice(0, cut)}\n${piece}` }));
  }
  return kids;
}
export const findChildren = (question, kids, k) => bestFirst(bm25Scores(question, buildIndex([...kids].map(([id, kid]) => [id, kid.text])))).slice(0, k);
export const smallToBig = (hits, kids) => [...new Set(hits.map((id) => kids.get(id).parent))];
export const familyOf = (pid, kids) => [...kids.keys()].filter((id) => kids.get(id).parent === pid);
export function autoMerge(hits, kids, ratio = 0.5) {
  return [...new Set(hits.map((id) => {
    const pid = kids.get(id).parent;
    const family = familyOf(pid, kids);
    return hits.filter((c) => family.includes(c)).length / family.length > ratio ? pid : id;
  }))];
}

/** Everything the page shows for one setting. */
export function runFamily(data, { q, size, k, ratio }) {
  const question = data.questions.find((x) => x.id === q);
  const parents = makeParents(data.docs);
  const kids = makeChildren(parents, size);
  const hits = findChildren(question.text, kids, k);
  const sent = autoMerge(hits, kids, ratio);
  const texts = sent.map((id) => parents.get(id) ?? kids.get(id).text);
  return { question, parents, kids, hits, sent, texts, ok: holds(texts, question), words: texts.reduce((s, t) => s + words(t), 0) };
}

/* ---------- <family-lab> ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids.filter((x) => x != null));
  return n;
};
const START = { q: 'c10', size: 60, k: 3, ratio: 1 };
const RULES = [
  [1, 'Only the children found'],
  [0.5, 'The parent, if more than half of its children were found'],
  [0.25, 'The parent, if more than a quarter were found'],
  [0, 'Always the parent'],
];
const nameOf = (pid, parents) => parents.get(pid).split('\n', 1)[0].split(' > ').at(-1);
const partOf = (id) => Number(id.split('#')[1]) + 1;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

const CSS = `
.part > family-lab { max-width: var(--wide); clear: right; }
family-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
family-lab :is(p, fieldset) { margin: 0; padding: 0; border: 0; min-width: 0; }
family-lab section { padding: var(--box); }
family-lab section + section { border-top: 1px solid var(--line); }
family-lab .fl-form { display: grid; gap: 1.1rem; }
family-lab .fl-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem 1.75rem; }
family-lab .fl-label, family-lab legend { display: block; margin-bottom: .4rem; padding: 0; font-weight: 600; }
family-lab select { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
family-lab input[type=range] { width: 100%; min-height: 2rem; margin: 0; accent-color: var(--accent); }
family-lab .fl-rule { display: flex; align-items: center; gap: .6rem; min-height: 2.5rem; cursor: pointer; line-height: 1.4; }
family-lab .fl-says { font-weight: 600; line-height: 1.5; }
family-lab .fl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; margin-top: .3rem; }
family-lab .fl-parents { max-height: 28rem; overflow: auto; overscroll-behavior: contain; }
family-lab .fl-parents:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
family-lab .fl-parent + .fl-parent { margin-top: 1.4rem; }
family-lab .fl-name { font-weight: 600; margin-bottom: .4rem; }
family-lab .fl-name span { color: var(--muted); font-weight: 400; font-size: .875rem; }
family-lab .fl-kid { margin-top: .4rem; padding: .3rem .75rem .45rem; border-left: 3px solid var(--line); }
family-lab .fl-kid.found { border-left-color: var(--accent); }
family-lab .fl-kid small { color: var(--muted); font-size: .8125rem; }
family-lab .fl-kid.found small b { color: var(--accent); font-weight: 600; }
family-lab .fl-kid div { white-space: pre-wrap; overflow-wrap: anywhere; font-size: .875rem; line-height: 1.5; }
family-lab .fl-kid:not(.sent) div { color: var(--muted); }
family-lab mark { background: transparent; color: inherit; text-decoration: underline; text-decoration-color: var(--ok); text-decoration-thickness: 2px; text-underline-offset: 3px; }
@container (max-width: 560px) { family-lab .fl-two { grid-template-columns: minmax(0, 1fr); } }`;

let DATA;
let loading;
const load = () => {
  loading ??= fetch(new URL('../code/_lib/handbook_long.py', import.meta.url)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })
    .then((t) => { DATA = readLong(t); return DATA; }).catch((e) => { loading = undefined; throw e; });
  return loading;
};

/** The text, with every whole piece of the evidence in a <mark>. */
function marked(text, evidence) {
  const spans = evidence.map((p) => [text.indexOf(p), p.length]).filter(([at]) => at >= 0).sort((a, b) => a[0] - b[0]);
  const out = [];
  let from = 0;
  for (const [at, len] of spans) if (at >= from) { out.push(text.slice(from, at), el('mark', { title: 'evidence' }, text.slice(at, at + len))); from = at + len; }
  return [...out, text.slice(from)];
}

const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
class FamilyLab extends Base {
  connectedCallback() {
    if (this.settings) return;
    this.settings = { ...START };
    const uid = `fl-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const ask = el('select', { id: `${uid}-q`, onchange: () => this.change('q', ask.value) });
    this.labels = [];
    const slide = (field, words_, min, max, step) => {
      const label = el('label', { class: 'fl-label', for: `${uid}-${field}` });
      const range = el('input', { id: `${uid}-${field}`, type: 'range', min, max, step, value: START[field], oninput: () => this.change(field, Number(range.value)) });
      this.labels.push(() => { label.textContent = words_(this.settings[field]); });
      return el('div', {}, label, range);
    };
    const rules = el('fieldset', {}, el('legend', {}, 'What goes to the model'), ...RULES.map(([ratio, label]) => {
      const radio = el('input', { type: 'radio', name: `${uid}-r`, value: ratio, onchange: () => this.change('ratio', ratio) });
      radio.checked = ratio === START.ratio;
      return el('label', { class: 'fl-rule' }, radio, el('span', {}, label));
    }));
    this.says = el('p', { class: 'fl-says' }, 'Reading the documents…');
    this.note = el('p', { class: 'fl-note' });
    this.view = el('div', { class: 'fl-parents', tabindex: 0, role: 'region', 'aria-label': 'The sections in play, with their children' });
    this.append(
      el('section', { class: 'fl-form' }, el('div', {}, el('label', { class: 'fl-label', for: ask.id }, 'Question'), ask),
        el('div', { class: 'fl-two' }, slide('size', (v) => `A child has up to ${v} words`, 15, 90, 15), slide('k', (v) => `Take the best ${v === 1 ? 'child' : `${v} children`}`, 1, 6, 1)), rules),
      el('section', { role: 'status' }, this.says, this.note),
      el('section', {}, this.view));
    this.labels.forEach((f) => f());
    load().then((data) => {
      ask.append(...data.questions.map((q) => el('option', { value: q.id }, q.text)));
      ask.value = START.q;
      this.change();
    }).catch(() => { this.says.textContent = 'The documents could not be read. Reload the page to try again.'; });
  }

  get value() { return this.settings && DATA ? JSON.stringify(this.settings) : undefined; }

  change(field, value) {
    if (field) this.settings[field] = value;
    this.labels.forEach((f) => f());
    if (!DATA) return;
    const r = runFamily(DATA, this.settings);
    this.says.textContent = r.ok ? 'Everything a reader needs was sent.' : 'The answer was not sent, or not all of it.';
    const whole = r.sent.filter((id) => r.parents.has(id)).length;
    this.note.textContent = `${r.words} words sent: ${plural(whole, 'whole section', 'whole sections')} and ${plural(r.sent.length - whole, 'child', 'children')}. The search looked at ${r.kids.size} children. Underlined: the evidence. Grey: not sent.`;
    const shown = smallToBig(r.hits, r.kids);
    // The section with the evidence is shown even when the search missed it.
    for (const pid of r.parents.keys()) if (!shown.includes(pid) && pid.startsWith(`${r.question.doc}/`) && holds([r.parents.get(pid)], r.question)) shown.push(pid);
    this.view.replaceChildren(...shown.map((pid) => {
      const family = familyOf(pid, r.kids);
      return el('div', { class: 'fl-parent' },
        el('p', { class: 'fl-name' }, nameOf(pid, r.parents), ' ', el('span', {}, `${family.filter((id) => r.hits.includes(id)).length} of ${family.length} children found${r.sent.includes(pid) ? ', whole section sent' : ''}`)),
        ...family.map((id) => {
          const found = r.hits.indexOf(id) + 1;
          const sent = r.sent.includes(pid) || r.sent.includes(id);
          return el('div', { class: `fl-kid${found ? ' found' : ''}${sent ? ' sent' : ''}` },
            el('small', {}, `child ${partOf(id)}`, found ? el('b', {}, ` · found, place ${found}`) : null, sent ? ' · sent' : ' · not sent'),
            el('div', {}, ...marked(r.kids.get(id).text.split('\n').slice(1).join('\n'), r.question.evidence)));
        }));
    }));
    this.view.scrollTop = 0;
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: small-to-big ---------- */

export function smallToBigFlow(input, data = DATA) {
  if (!input || !data) throw Object.assign(new Error('The box above is still reading the documents.'), { notReady: true });
  const settings = JSON.parse(input);
  const r = runFamily(data, settings);
  const parents = smallToBig(r.hits, r.kids);
  const short = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
  const share = (pid) => { const f = familyOf(pid, r.kids); return [f.filter((id) => r.hits.includes(id)).length, f.length]; };
  const rowY = (i) => 34 + i * 58;
  const middle = (pid) => { const rows = r.hits.flatMap((id, i) => (r.kids.get(id).parent === pid ? [i] : [])); return rowY(rows[0]); };
  const at = (api) => (api.narrow ? { left: 8, right: 196, w: 156, chars: 19 } : { left: 30, right: 410, w: 280, chars: 34 });
  const kidsBoxes = (api, mark) => {
    const p = at(api);
    api.text('head-l', p.left, 20, 'children', { muted: true, k: null });
    r.hits.forEach((id, i) => api.box(id, p.left, rowY(i), p.w, 46, short(nameOf(r.kids.get(id).parent, r.parents), p.chars), { size: 13, sub: `child ${partOf(id)}, ${words(r.kids.get(id).text)} words`, on: mark(id), dim: !mark(id), k: null }));
  };
  const parentBoxes = (api, sub, mark) => {
    const p = at(api);
    api.text('head-r', p.right, 20, 'parents', { muted: true, k: null });
    parents.forEach((pid) => api.box(pid, p.right, middle(pid), p.w, 46, short(nameOf(pid, r.parents), p.chars), { size: 13, sub: sub(pid), on: mark(pid), dim: !mark(pid), k: null }));
    r.hits.forEach((id, i) => api.arrow(`to-${id}`, p.left + p.w + 2, rowY(i) + 23, p.right - 3, middle(r.kids.get(id).parent) + 23, { k: null }));
  };
  const both = (sub, markParent, markKid = () => true) => (layer, api) => { kidsBoxes(api, markKid); parentBoxes(api, sub, markParent); };
  const rule = settings.ratio === 0 ? 'any child' : settings.ratio === 1 ? 'never: children only' : `more than ${settings.ratio * 100}% of the children`;
  const merged = parents.filter((pid) => r.sent.includes(pid));
  return {
    height: 60 + r.hits.length * 58,
    steps: [
      { caption: `The question is compared with ${r.kids.size} children. These ${r.hits.length === 1 ? 'is the best one' : `${r.hits.length} are the best`}.`.replace('These is', 'This is'), why: short(r.question.text, 80), render: (layer, api) => kidsBoxes(api, () => true), data: { found: r.hits } },
      { caption: `Each child carries the id of its parent. ${plural(r.hits.length, 'child', 'children')}, ${plural(parents.length, 'parent', 'parents')}.`, why: 'A parent that was found twice is fetched once. No search is needed here: it is a lookup by id.', render: both((pid) => `${words(r.parents.get(pid))} words`, () => true), data: { parents },
        ask: { q: 'How many different parents do these children have?', kind: 'number', accept: parents.length, reveal: `${parents.length}. Children of the same section share one parent.` } },
      { caption: `The rule: send the parent for ${rule}.`.replace('send the parent for never: children only', 'never send a parent'), why: 'Found children, divided by all children of that parent.', render: both((pid) => { const [a, b] = share(pid); return `${a} of ${b} = ${Math.round((100 * a) / b)}%`; }, (pid) => merged.includes(pid), (id) => r.sent.includes(id)), data: { shares: Object.fromEntries(parents.map((pid) => [pid, share(pid).join(' of ')])) } },
      { caption: `${plural(r.sent.length, 'text goes', 'texts go')} to the model: ${r.words} words.`, why: r.ok ? 'They hold everything a reader needs.' : 'They do not hold the whole answer. Try another rule in the box above.', render: both((pid) => (merged.includes(pid) ? `sent, ${words(r.parents.get(pid))} words` : 'not sent'), (pid) => merged.includes(pid), (id) => r.sent.includes(id)), data: { sent: r.sent, words: r.words },
        ask: { q: 'Does the model now get the whole answer?', kind: 'text', choices: ['yes', 'no'], accept: r.ok ? 'yes' : 'no', reveal: r.ok ? 'Yes. All the evidence is in the texts that are sent.' : 'No. At least one piece of the evidence was not sent, or stands apart from its heading or header row.' } },
    ],
  };
}

if (typeof window !== 'undefined') {
  if (!document.getElementById('family-lab-css')) document.head.append(el('style', { id: 'family-lab-css' }, CSS));
  if (!customElements.get('family-lab')) customElements.define('family-lab', FamilyLab);
  window.LA.flows.register('small-to-big', (input) => smallToBigFlow(input));
}
