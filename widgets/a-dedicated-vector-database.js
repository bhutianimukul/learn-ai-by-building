// "A dedicated vector database" lesson: the <qdrant-box> box and the flow "qdrant-request".
// A port of the query part of code/_lib/tiny_qdrant.py, a stand-in. No Qdrant is involved. The data comes from the same files the cells use.
import { cut, h, jsonBlock, titleOf } from './handbook-search.js';

/* ---------- tiny_qdrant.py, the query ---------- */

const OUTDATED = new Set(['refund-policy-2024', 'on-call-2025']);
const unit = (v) => { const size = Math.sqrt(v.reduce((s, x) => s + x * x, 0)); return v.map((x) => x / size); };
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const agree = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] > 0 === b[i] > 0) n++; return n; };

export function prepare(handbookText, vectorsText) {
  const vectors = jsonBlock(vectorsText, 'VECTORS');
  const docs = new Map(jsonBlock(handbookText, 'DOCS').map((d) => [d.id, d]));
  const points = [...docs.values()].map((d) => ({ doc: d.id, team: d.team, current: !OUTDATED.has(d.id), vector: unit(vectors[`${d.title}. ${d.text}`]) }));
  const questions = jsonBlock(handbookText, 'QUESTIONS').map((q) => ({ id: q.id, text: q.text, answers: q.answers, vector: unit(vectors[q.text]) }));
  return { docs, points, questions };
}

/** choice: {team: '' or a name, current: bool, bits: bool, over: 0 for no rescoring, else the factor}. Limit 3. */
export function answer(points, vector, { team, current, bits, over }) {
  const order = (key) => (a, b) => b[key] - a[key] || (a.doc < b.doc ? -1 : 1);
  const passed = points.filter((p) => (!current || p.current) && (!team || p.team === team)).map((p) => ({ ...p, exact: dot(vector, p.vector), same: agree(vector, p.vector) }));
  const exact = [...passed].sort(order('exact')).slice(0, 3);
  if (!bits) return { passed, exact, rough: [], result: exact, read: passed.length };
  const rough = [...passed].sort(order('same')).slice(0, 3 * (over || 1));
  return { passed, exact, rough, result: over ? [...rough].sort(order('exact')).slice(0, 3) : rough, read: over ? rough.length : 0 };
}

export function request({ team, current, bits, over }) {
  const must = [];
  if (current) must.push({ key: 'current', match: { value: true } });
  if (team) must.push({ key: 'team', match: { value: team } });
  const body = { query: '[… 384 numbers …]', limit: 3, with_payload: true };
  if (must.length) body.filter = { must };
  if (bits) body.params = { quantization: over ? { rescore: true, oversampling: over } : { rescore: false } };
  return body;
}

let loading;
function load() {
  loading ??= Promise.all(['handbook.py', 'handbook_vectors.py'].map(async (file) => {
    const r = await fetch(new URL(`../code/_lib/${file}`, import.meta.url));
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  })).then((t) => prepare(...t)).catch((e) => { loading = undefined; throw e; });
  return loading;
}

/* ---------- <qdrant-box> ---------- */

const TEAMS = ['', 'support', 'field', 'engineering', 'people'];
const FIRST = 'q25';

const CSS = `
.part > qdrant-box { max-width: var(--wide); clear: right; }
qdrant-box { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
qdrant-box :is(p, fieldset, ol, pre) { margin: 0; padding: 0; border: 0; }
qdrant-box section { padding: var(--box); min-width: 0; }
qdrant-box section + section { border-top: 1px solid var(--line); }
.part qdrant-box h4 { margin: 0 0 .5rem; }
qdrant-box .qb-set { display: grid; gap: .4rem; }
qdrant-box label.qb-ask { display: grid; gap: .3rem; font-weight: 600; }
qdrant-box select { width: 100%; min-width: 0; min-height: 2.75rem; padding: 0 .6rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--bg); color: var(--text); font: inherit; font-weight: 400; }
qdrant-box fieldset { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1.1rem; min-width: 0; }
qdrant-box legend { padding: 0; font-weight: 600; }
qdrant-box :is(fieldset label, label.qb-tick) { display: inline-flex; align-items: center; gap: .4rem; min-height: 2.75rem; }
qdrant-box fieldset:disabled { opacity: .5; }
qdrant-box .qb-two { display: grid; grid-template-columns: 1fr 1fr; border-top: 1px solid var(--line); }
qdrant-box .qb-two section + section { border-top: 0; border-left: 1px solid var(--line); }
qdrant-box pre { overflow-x: auto; background: none; font-family: var(--mono); font-size: .8125rem; line-height: 1.5; white-space: pre-wrap; overflow-wrap: anywhere; }
qdrant-box ol { list-style: none; display: grid; gap: .55rem; }
qdrant-box li { display: grid; gap: .05rem; }
qdrant-box .qb-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
qdrant-box .qb-sum { margin-top: .8rem; }
@container (max-width: 600px) { qdrant-box .qb-two { grid-template-columns: 1fr; } qdrant-box .qb-two section + section { border-left: 0; border-top: 1px solid var(--line); } }`;
if (!document.getElementById('qdrant-box-css')) document.head.append(h('style', { id: 'qdrant-box-css' }, CSS));

let last = null;

class QdrantBox extends HTMLElement {
  async connectedCallback() {
    if (this.choice) return;
    this.choice = { team: '', current: false, bits: false, over: 0 };
    this.question = FIRST;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const status = h('p', { class: 'qb-note', role: 'status' }, 'Loading the 25 documents…');
    const wait = h('section', {}, status);
    this.append(wait);
    try {
      this.world = await load();
    } catch {
      status.textContent = 'The documents could not be loaded. Check your connection and reload the page.';
      return;
    }
    wait.remove();
    this.build();
    this.draw();
  }

  get value() { return JSON.stringify({ question: this.question, ...this.choice }); }

  build() {
    const uid = `qb-${Math.random().toString(36).slice(2, 8)}`;
    const radios = (legend, key, options) => h('fieldset', {}, h('legend', {}, legend), ...options.map(([v, label]) => h('label', {},
      h('input', { type: 'radio', name: `${uid}-${key}`, checked: v === this.choice[key], onchange: () => { this.choice[key] = v; this.draw(); } }), label)));
    const select = h('select', { onchange: (e) => { this.question = e.target.value; this.draw(); } },
      ...this.world.questions.map((q) => h('option', { value: q.id, selected: q.id === FIRST }, q.text)));
    this.again = radios('Read originals again', 'over', [[0, 'no'], [1, '1×'], [2, '2×'], [3, '3×'], [4, '4×']]);
    this.sent = h('pre', { tabindex: 0, role: 'region', 'aria-label': 'The request as JSON' });
    this.list = h('ol', {});
    this.sum = h('p', { class: 'qb-note qb-sum', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Settings' }, h('div', { class: 'qb-set' },
        h('label', { class: 'qb-ask' }, 'Question', select),
        radios('Team', 'team', TEAMS.map((t) => [t, t || 'any'])),
        h('label', { class: 'qb-tick' }, h('input', { type: 'checkbox', onchange: (e) => { this.choice.current = e.target.checked; this.draw(); } }), 'current only'),
        radios('Compressed copy', 'bits', [[false, 'none'], [true, '1 bit a number']]),
        this.again)),
      h('div', { class: 'qb-two' },
        h('section', {}, h('h4', {}, 'The request'), h('p', { class: 'qb-note' }, 'POST /collections/handbook/points/query'), this.sent),
        h('section', {}, h('h4', {}, 'The answer'), this.list, this.sum)),
      h('section', {}, h('p', { class: 'qb-note' }, 'Answered by a stand-in on your device, not by Qdrant. 25 documents, recorded embeddings.')));
  }

  draw() {
    const { docs, points, questions } = this.world;
    const { choice } = this;
    const q = questions.find((x) => x.id === this.question);
    const run = answer(points, q.vector, choice);
    this.again.disabled = !choice.bits;
    this.sent.textContent = JSON.stringify(request(choice), null, 2).replace('"[… 384 numbers …]"', '[… 384 numbers …]');
    this.list.replaceChildren(...run.result.map((p, i) => h('li', {},
      h('span', {}, `${i + 1}. ${titleOf(docs, p.doc)}`),
      h('span', { class: 'qb-note' }, `${choice.bits && !choice.over ? `same sign in ${p.same} of 384` : `score ${p.exact.toFixed(2)}`} · ${p.team} · ${p.current ? 'current' : 'outdated'}`))));
    const kept = run.exact.filter((e) => run.result.some((r) => r.doc === e.doc)).length;
    this.sum.textContent = `${run.passed.length} of 25 points passed the filter. ${choice.bits ? `${kept} of the ${run.exact.length} exact results are here. Originals read: ${run.read}.` : 'No compression, so this is the exact result.'}`;
    last = { ...run, all: points.map((p) => p.doc), choice: { ...choice }, text: q.text, kept, name: (p) => titleOf(docs, p.doc) };
    this.dispatchEvent(new CustomEvent('flow:input', { detail: last, bubbles: true }));
  }
}

/* ---------- flow: qdrant-request ---------- */

export function qdrantRequest(input) {
  const run = input?.passed ? input : last;
  if (!run) throw Object.assign(new Error('The box above is still loading.'), { notReady: true });
  const { passed, exact, rough, result, read, choice, kept, name } = run;
  const rules = [choice.current && 'current = true', choice.team && `team = ${choice.team}`].filter(Boolean);
  const list = (points, note, lit, title) => (layer, api) => {
    api.text('head', 10, 20, title, { muted: true, size: 13 });
    const max = api.narrow ? 4 : 6;
    points.slice(0, max).forEach((p, i) => api.box(`p-${p.doc}`, 10, 32 + i * 52, api.W - 20, 46, cut(name(p), api.narrow ? 30 : 60), { size: 13, sub: note(p), on: lit(p, i), k: null }));
    if (points.length > max) api.text('more', 10, 32 + max * 52 + 12, `and ${points.length - max} more`, { muted: true, size: 13 });
  };
  const start = (layer, api) => {
    const w = api.W - 20;
    api.box('vec', 10, 20, w, 46, '384 numbers', { sub: 'the query vector: what is near', k: null });
    api.box('rule', 10, 80, w, 46, rules.length ? rules.join(' and ') : 'no filter', { on: rules.length > 0, size: 14, sub: 'must: what is allowed', k: null });
    api.box('par', 10, 140, w, 46, choice.bits ? (choice.over ? `rescore, oversampling ${choice.over}` : 'no rescoring') : 'exact vectors', { size: 14, sub: 'how to compare', k: null });
  };
  const filter = (layer, api) => {
    const cell = (api.W - 20) / 13;
    const inside = new Set(passed.map((p) => p.doc));
    api.text('head', 10, 20, '25 points, bright ones pass', { muted: true, size: 13 });
    run.all.forEach((doc, i) => api.h('rect', { 'data-id': `d-${doc}`, x: 10 + (i % 13) * cell + 2, y: 34 + Math.floor(i / 13) * 44, width: cell - 4, height: 34, rx: 4, fill: inside.has(doc) ? 'var(--accent)' : 'var(--muted)', opacity: inside.has(doc) ? 1 : 0.25 }));
    api.text('n', 10, 150, `${passed.length} of 25 pass`, { size: 16, on: true });
  };
  const steps = [
    { caption: 'One request carries three things.', why: `The question: “${run.text}”`, render: start, data: { filter: rules, limit: 3 } },
    { caption: rules.length ? `The filter leaves ${passed.length} points.` : 'No filter: all 25 points stay.', why: 'Checked on the payload. The vectors play no part here.', render: filter, data: { passed: passed.length } },
  ];
  const isIn = (set) => (p) => set.some((x) => x.doc === p.doc);
  if (choice.bits) {
    steps.push({ caption: `The bits pick ${rough.length} candidate${rough.length === 1 ? '' : 's'}.`, why: choice.over ? `limit 3 × oversampling ${choice.over}${rough.length < 3 * choice.over ? ', and no more points passed' : ''}. Only 48 bytes a point were read.` : 'Without rescoring, these are the answer.', render: list(rough, (p) => `same sign in ${p.same} of 384`, () => false, 'by the compressed copy'), data: { candidates: rough.map((p) => p.doc) } });
    if (choice.over) steps.push({ caption: `Read ${read} original${read === 1 ? '' : 's'} and sort again.`, why: 'Same candidates, exact scores.', render: list([...rough].sort((a, b) => b.exact - a.exact), (p) => `score ${p.exact.toFixed(3)}`, (p, i) => i < 3, 'by the original vectors'), data: { scores: rough.map((p) => Number(p.exact.toFixed(3))) },
      ask: { q: 'How many original vectors does the server read now?', kind: 'number', accept: read, reveal: `${read}: the candidates, and no others.` } });
  } else steps.push({ caption: `Compare the query with ${passed.length} original vectors.`, why: 'The stand-in compares with each. A real server walks a graph when many points pass.', render: list(result, (p) => `score ${p.exact.toFixed(3)}`, () => false, 'the nearest three'), data: { compared: passed.length } });
  steps.push({ caption: choice.bits ? `${kept} of the ${exact.length} exact results came back.` : 'The answer: three points with their payload.', why: choice.bits && kept < exact.length ? `Missing: ${exact.filter((e) => !isIn(result)(e)).map(name).join(', ')}.` : 'The payload tells your code which document to open.', render: list(result, (p) => `${p.team}, ${p.current ? 'current' : 'outdated'}`, () => true, 'the reply'), data: { result: result.map((p) => ({ doc: p.doc, team: p.team, current: p.current })) } });
  return { height: 300, steps };
}

if (!customElements.get('qdrant-box')) customElements.define('qdrant-box', QdrantBox);
window.LA.flows.register('qdrant-request', qdrantRequest);
