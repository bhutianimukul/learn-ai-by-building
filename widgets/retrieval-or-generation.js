// "Did retrieval or generation fail?" lesson: the <triage-lab> box and the flow "triage-gates".
// The replies are recordings. The rankings are computed here from recorded embeddings. The rules are a copy of
// code/_lib/triage.py: if that file changes, change this copy too.
import { h, loadHandbook } from './handbook-search.js';
import { loadRuns } from './rag-data.js';

const K = 3; // the replies were recorded with the best 3 documents in the prompt
const START = { id: 'q20', depth: 5 };

/* ---------- the rules, as in triage.py ---------- */

const MISSES = ['ranking miss', 'retrieval miss'];

export function place(ranking, answers, k = 3, depth = 5) {
  if (!answers.length) return 'no source';
  const positions = answers.map((id) => ranking.indexOf(id) + 1).filter((p) => p > 0);
  const best = positions.length ? Math.min(...positions) : null;
  if (best === null || best > depth) return 'retrieval miss';
  return best <= k ? 'in the prompt' : 'ranking miss';
}
export const isRight = (c) => c.mark === (c.answers.length ? 'right' : 'not found');
export function triage(c, k = 3, depth = 5) {
  const where = place(c.ranking, c.answers, k, depth);
  if (isRight(c)) return MISSES.includes(where) ? 'lucky' : 'right';
  return MISSES.includes(where) ? where : 'generation error';
}

const LABELS = {
  right: 'Right',
  'ranking miss': 'Ranking miss',
  'retrieval miss': 'Retrieval miss',
  'generation error': 'Generation error',
};
const REPAIR = {
  right: 'Nothing to repair.',
  lucky: 'Right without the source. Do not count on it.',
  'ranking miss': 'Reorder the candidates, or send more of them.',
  'retrieval miss': 'Reordering cannot help. Look at chunks, embeddings and the query.',
  'generation error': 'The search did its part. Look at the prompt and the model.',
};

/** Why this case gets its label, in one sentence. */
function because(c, depth) {
  const at = c.ranking.indexOf(c.answers[0]) + 1;
  const label = triage(c, K, depth);
  if (label === 'right') return c.answers.length ? 'The fact is in the reply, and its document was in the prompt.' : 'No document answers this question, and the reply says so.';
  if (label === 'lucky') return 'The reply is right, but its document was not in the prompt.';
  if (!c.answers.length) return 'No document answers this question. The model answered anyway.';
  if (label === 'generation error') return `The right document was at place ${at}, so it was in the prompt. The reply is still wrong.`;
  return label === 'ranking miss' ? `The right document is at place ${at}: among the best ${depth}, but below the best ${K}.`
    : `The right document is at place ${at}. The candidates end at place ${depth}.`;
}

let cases; // Map id -> case, once the files are read
let loading;
function load() {
  loading ??= Promise.all([loadRuns(), loadHandbook()]).then(([runs, handbook]) => {
    const rankings = new Map(handbook.questions.map((q) => [q.id, q.rankings.meaning]));
    cases = new Map(runs.questions.map((q) => {
      const run = runs.runs.get(`rag/${q.id}`);
      return [q.id, { id: q.id, text: q.text, answers: q.answers, ranking: rankings.get(q.id) ?? run.sources, reply: run.reply, ended: run.ended, mark: run.label }];
    }));
    return cases;
  }).catch((e) => { loading = undefined; throw e; });
  return loading;
}

const CSS = `
.part > triage-lab { max-width: var(--wide); clear: right; }
triage-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
triage-lab :is(p, blockquote) { margin: 0; padding: 0; border: 0; }
triage-lab section { padding: var(--box); }
triage-lab section + section { border-top: 1px solid var(--line); }
triage-lab section[hidden] { display: none; }
.part triage-lab h4 { margin: 0 0 .5rem; }
triage-lab .tl-form { display: grid; gap: 1.1rem; }
triage-lab label { display: block; margin-bottom: .4rem; font-weight: 600; }
triage-lab select { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
triage-lab input[type=range] { width: 100%; min-height: 2rem; }
triage-lab .tl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
triage-lab .tl-error { color: var(--bad); }
triage-lab .tl-strip { display: grid; grid-template-columns: repeat(25, minmax(0, 1fr)); gap: 2px; margin: .2rem 0 .6rem; }
triage-lab .tl-strip span { height: 1.6rem; box-sizing: border-box; border: 1px solid var(--line); border-radius: 3px; }
triage-lab .tl-strip .cand { background: var(--line); }
triage-lab .tl-strip .prompt { border-color: var(--text); background: var(--line); }
triage-lab .tl-strip .right { border-color: var(--ok); background: var(--ok); }
triage-lab .tl-reply { padding: .1rem 0 .1rem .9rem; border-left: 3px solid var(--accent); white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.55; }
triage-lab .tl-buttons { display: grid; gap: .5rem; grid-template-columns: repeat(auto-fit, minmax(min(100%, 9.5rem), 1fr)); }
triage-lab .btn { min-height: 2.75rem; }
triage-lab .btn[aria-pressed=true] { border-color: var(--text); }
triage-lab .tl-said { margin-top: .8rem; line-height: 1.55; }
triage-lab .ok { color: var(--ok); }
triage-lab .bad { color: var(--bad); }
triage-lab table { width: 100%; margin: .3rem 0 0; border-collapse: collapse; }
triage-lab :is(td, th) { padding: .3rem .4rem .3rem 0; border-bottom: 1px solid var(--line); text-align: left; font-weight: 400; }
triage-lab td { text-align: right; font-variant-numeric: tabular-nums; }`;
if (!document.getElementById('triage-lab-css')) document.head.append(h('style', { id: 'triage-lab-css' }, CSS));

let last = null;

class TriageLab extends HTMLElement {
  connectedCallback() {
    if (this.pick) return;
    const id = `tl-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own event only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.pick = h('select', { id: `${id}-q`, onchange: () => this.show() });
    this.depth = h('input', { type: 'range', id: `${id}-d`, min: 3, max: 25, step: 1, value: START.depth, oninput: () => this.show() });
    this.depthLabel = h('label', { for: `${id}-d` });
    this.status = h('p', { class: 'tl-note', role: 'status' }, 'Reading the recording…');
    this.strip = h('div', { class: 'tl-strip', role: 'img' });
    this.where = h('p', { class: 'tl-note' });
    this.reply = h('blockquote', { class: 'tl-reply' });
    this.buttons = Object.entries(LABELS).map(([label, text]) => {
      const b = h('button', { type: 'button', class: 'btn', 'aria-pressed': 'false', onclick: () => this.guess(label) }, text);
      b.dataset.label = label;
      return b;
    });
    this.said = h('p', { class: 'tl-said', role: 'status' });
    this.counts = h('tbody');
    this.tally = h('div', { hidden: true, style: 'margin-top:1.1rem' }, h('h4', {}, 'All 34 questions, at this setting'), h('table', {}, this.counts));
    this.evidence = h('section', { 'aria-label': 'The evidence', hidden: true }, h('h4', {}, 'The ranking'), this.strip, this.where,
      h('h4', { style: 'margin-top:1.1rem' }, 'The model replied'), this.reply);
    this.verdict = h('section', { 'aria-label': 'Your label', hidden: true }, h('h4', {}, 'Your label'),
      h('div', { class: 'tl-buttons', role: 'group', 'aria-label': 'Your label' }, ...this.buttons), this.said, this.tally);
    this.append(
      h('section', { class: 'tl-form', 'aria-label': 'Question' },
        h('div', {}, h('label', { for: `${id}-q` }, 'Question'), this.pick),
        h('div', {}, this.depthLabel, this.depth), this.status),
      this.evidence, this.verdict);
    this.start();
  }

  get value() { return this.pick?.value ?? ''; }

  async start() {
    try {
      await load();
    } catch {
      this.status.textContent = 'The recording could not be read. Reload the page to try again.';
      this.status.classList.add('tl-error');
      return;
    }
    const group = (label, list) => h('optgroup', { label }, ...list.map((c) => h('option', { value: c.id }, c.text)));
    const all = [...cases.values()];
    this.pick.append(group('The handbook answers these', all.filter((c) => c.answers.length)), group('No document answers these', all.filter((c) => !c.answers.length)));
    this.pick.value = this.getAttribute('question') ?? START.id;
    this.show();
  }

  show() {
    if (!cases) return;
    const c = cases.get(this.pick.value);
    const depth = Number(this.depth.value);
    this.depthLabel.textContent = `Candidates that the search hands on: the best ${depth}`;
    this.status.textContent = `Of these, the best ${K} went into the prompt. Recorded replies of SmolLM2-1.7B-Instruct.`;
    const at = c.answers.length ? c.ranking.indexOf(c.answers[0]) + 1 : 0;
    this.strip.replaceChildren(...Array.from({ length: 25 }, (_, i) => h('span', { class: i + 1 === at ? 'right' : i < K ? 'prompt' : i < depth ? 'cand' : '' })));
    const text = at ? `The right document is at place ${at} of 25.` : 'No document of the handbook answers this question.';
    this.strip.setAttribute('aria-label', text);
    this.where.textContent = `${text} Outlined: in the prompt. Filled: a candidate. Green: the right one.`;
    this.reply.textContent = c.reply + (c.ended ? '' : ' …');
    for (const b of this.buttons) b.setAttribute('aria-pressed', 'false');
    this.said.replaceChildren();
    this.tally.hidden = true;
    this.evidence.hidden = this.verdict.hidden = false;
    last = { id: c.id, depth };
    this.dispatchEvent(new CustomEvent('flow:input', { detail: last, bubbles: true }));
  }

  guess(label) {
    const c = cases.get(this.pick.value);
    const depth = Number(this.depth.value);
    const real = triage(c, K, depth);
    for (const b of this.buttons) b.setAttribute('aria-pressed', String(b.dataset.label === label));
    const agree = label === real;
    this.said.replaceChildren(h('strong', { class: agree ? 'ok' : 'bad' }, agree ? 'The script agrees. ' : `The script says: ${real}. `), `${because(c, depth)} ${REPAIR[real]}`);
    const n = {};
    for (const each of cases.values()) { const l = triage(each, K, depth); n[l] = (n[l] ?? 0) + 1; }
    this.counts.replaceChildren(...Object.entries(LABELS).map(([l, text]) => h('tr', {}, h('th', { scope: 'row' }, text), h('td', {}, String(n[l] ?? 0)))));
    this.tally.hidden = false;
  }
}

/* ---------- flow: triage-gates ---------- */

function wrap(text, width, max) {
  const out = [''];
  for (const w of text.replace(/\s+/g, ' ').trim().split(' ')) {
    const next = `${out.at(-1)} ${w}`.trim();
    if (next.length <= width || !out.at(-1)) out[out.length - 1] = next; else out.push(w);
  }
  if (out.length > max) { out.length = max; out[max - 1] = `${out[max - 1].slice(0, width - 2)} …`; }
  return out.join('\n');
}

function triageGates(input) {
  const now = input?.id ? input : last;
  if (!now || !cases) throw Object.assign(new Error('The box above is still reading the recording.'), { notReady: true });
  const c = cases.get(now.id);
  const { depth } = now;
  const label = triage(c, K, depth);
  const at = c.answers.length ? c.ranking.indexOf(c.answers[0]) + 1 : null;

  // Each gate: its question, whether the case leaves here, and what the case showed.
  const right = isRight(c);
  const gates = [
    { q: 'Is the reply right?', out: 'right', leaves: right, saw: right ? 'Yes.' : 'No.' },
    { q: 'Any document for it?', out: 'generation error', no: true, leaves: !c.answers.length, saw: c.answers.length ? `Yes: ${c.answers[0]}.` : 'No. Yet the model answered.' },
    { q: `In the prompt (best ${K})?`, out: 'generation error', leaves: at !== null && at <= K, saw: at <= K ? `Yes, at place ${at}.` : `No. It is at place ${at}.` },
    { q: `Among the best ${depth}?`, out: 'ranking miss', leaves: at !== null && at <= depth, saw: at <= depth ? `Yes, at place ${at}.` : `No. Place ${at}, and the candidates end at ${depth}.` },
  ];
  const stop = gates.findIndex((g) => g.leaves); // -1: through all of them, a retrieval miss
  const path = stop < 0 ? gates : gates.slice(0, stop + 1);

  /** The board. `here` is the gate the case stands at; with `done` it has moved to its exit. */
  const board = (here, done) => (layer, api) => {
    const n = api.narrow;
    const [x0, gw, ex, ew, size] = n ? [14, 172, 230, 124, 12.5] : [24, 300, 400, 300, 15];
    const y = (i) => 8 + i * 60;
    gates.forEach((g, i) => {
      const leaving = done && i === stop;
      api.box(`g${i}`, x0, y(i), gw, 42, g.q, { on: i === here && !done, dim: i > here, size, k: `gate ${i + 1}` });
      api.arrow(`a${i}`, x0 + gw + 3, y(i) + 21, ex - 4, y(i) + 21, { on: leaving, dim: !leaving, label: g.no ? 'no' : 'yes', ly: -6 });
      api.box(`e${i}`, ex, y(i), ew, 42, g.out, { on: leaving, dim: !leaving, size, k: null });
      api.arrow(`d${i}`, x0 + gw / 2, y(i) + 44, x0 + gw / 2, y(i + 1) - 3, { dim: i >= here, on: i < here });
    });
    const end = done && stop < 0;
    api.box('e4', x0, y(4), gw, 42, 'retrieval miss', { on: end, dim: !end, size, k: null });
    const cy = (end ? y(4) : y(here)) + 21;
    api.h('circle', { 'data-id': 'case', cx: done && !end ? ex : x0, cy, r: 8, style: 'fill: var(--accent)' });
  };
  const card = (layer, api) => {
    const width = api.narrow ? 40 : 84;
    api.box('q', 10, 10, api.W - 20, 56, wrap(c.text, width, 2), { size: 14, k: 'question' });
    api.box('r', 10, 82, api.W - 20, 104, wrap(c.reply, width, 4), { size: 14, on: true, k: 'reply' });
  };

  const seen = {};
  return {
    height: 310,
    steps: [
      { caption: 'One case: a question and the recorded reply.', why: 'The ranking and the place of the right document are logged with it.', render: card, data: { question: c.text, reply: c.reply } },
      ...path.map((g, i) => {
        const step = { caption: `Gate ${i + 1}. ${g.q} ${g.saw}`, why: i === 0 ? 'Start with the verdict. Only a wrong reply needs a cause.' : i === 2 ? 'What was in the prompt is the model’s responsibility.' : '', render: board(i, false), data: { ...seen } };
        seen[`gate ${i + 1}`] = `${g.q} ${g.saw}`;
        return step;
      }),
      { caption: `Label: ${label}.`, why: `${because(c, depth)} ${REPAIR[label]}`, render: board(path.length - 1, true), data: { ...seen, label },
        ask: { q: 'Which label does this case get?', choices: Object.keys(LABELS), accept: label, reveal: because(c, depth) } },
    ],
  };
}

if (!customElements.get('triage-lab')) customElements.define('triage-lab', TriageLab);
window.LA.flows.register('triage-gates', triageGates);
