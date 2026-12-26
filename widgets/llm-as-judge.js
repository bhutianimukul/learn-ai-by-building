// "LLM as judge" lesson: the <judge-bench> and the flow "one-verdict".
// Verdicts and scores are a RECORDING (widgets/judge-data.js). No model runs here: every count and every prompt on the
// screen is built from the recording and from what the reader chose.
import { h, wrap } from './error-notes-data.js';
import { DEV, JUDGE_SOURCE, PARTS, judged, lean, promptText, scores } from './judge-data.js';

const BY = new Map(DEV.map((c) => [c.id, c]));
const NAMES = { bare: 'bare: “is it good?”', full: 'rubric and examples' };

/* ---------- <judge-bench> ---------- */

const CSS = `
.part > judge-bench { max-width: var(--wide); clear: right; }
judge-bench { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
judge-bench p { margin: 0; }
judge-bench section { padding: var(--box); }
judge-bench section + section { border-top: 1px solid var(--line); }
judge-bench .jb-row { display: flex; flex-wrap: wrap; gap: .5rem; }
judge-bench .btn[aria-pressed=true] { border-color: var(--text); font-weight: 600; }
judge-bench .jb-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
judge-bench .jb-sum { margin: 1rem 0; line-height: 1.55; }
judge-bench .jb-squares { display: flex; flex-wrap: wrap; gap: 5px; margin: .5rem 0 1rem; }
judge-bench .jb-squares button { width: 2.6rem; height: 2.6rem; padding: 0; border: 1px solid var(--control); border-radius: 6px; background: transparent; color: var(--muted); font: 500 .75rem/1 var(--sans); cursor: pointer; }
judge-bench .jb-squares button.hit { border-color: var(--ok); background: var(--ok); color: var(--bg); }
judge-bench .jb-squares button.alarm { border-color: var(--bad); background: var(--bad); color: var(--bg); }
judge-bench .jb-squares button:hover { border-color: var(--text); }
judge-bench .jb-squares button[aria-pressed=true] { outline: 2px solid var(--accent); outline-offset: 2px; }
judge-bench .jb-reply { margin: .5rem 0; line-height: 1.55; overflow-wrap: anywhere; }
judge-bench details { margin-top: .9rem; }
judge-bench summary { cursor: pointer; }
judge-bench pre { margin: .6rem 0 0; max-height: 24rem; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; background: var(--bg); font-size: .8125rem; line-height: 1.5; }
@media (forced-colors: active) { judge-bench .jb-squares button:is(.hit, .alarm) { border-width: 4px; } }`;
if (!document.getElementById('judge-bench-css')) document.head.append(h('style', { id: 'judge-bench-css' }, CSS));

const STORE = 'judge-bench'; // {prompt, at}

class JudgeBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    const saved = window.LA.store.get(STORE, null);
    this.state = { prompt: saved?.prompt === 'full' ? 'full' : 'bare', at: BY.has(saved?.at) ? saved.at : 'v3-06' };
    this.choices = Object.entries(NAMES).map(([key, label]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => this.change({ prompt: key }) }, label);
      b.dataset.prompt = key;
      return b;
    });
    this.sum = h('p', { class: 'jb-sum', role: 'status' });
    this.squares = new Map();
    const group = (ours) => h('div', { class: 'jb-squares' }, ...DEV.filter((c) => c.ours === ours).map((c) => {
      const b = h('button', { type: 'button', onclick: () => this.change({ at: c.id }) }, c.id);
      this.squares.set(c.id, b);
      return b;
    }));
    this.asked = h('p', { class: 'jb-note' });
    this.reply = h('p', { class: 'jb-reply' });
    this.ours = h('p', { class: 'jb-note' });
    this.theirs = h('p', { class: 'jb-note' });
    this.sent = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'The prompt that was sent to the judge' });
    this.append(
      h('section', { 'aria-label': 'The judge' },
        h('div', { class: 'jb-row', role: 'group', 'aria-label': 'Judge prompt' }, ...this.choices), this.sum,
        h('p', { class: 'jb-note' }, 'The 19 replies we would not send. Filled: the judge said fail.'), group('fail'),
        h('p', { class: 'jb-note' }, 'The 10 replies we would send. Filled: a false alarm.'), group('pass'),
        h('p', { class: 'jb-note' }, `Verdicts: ${JUDGE_SOURCE}`)),
      h('section', { 'aria-label': 'The chosen reply' }, this.asked, this.reply, this.ours, this.theirs,
        h('details', {}, h('summary', {}, 'The exact prompt that was sent'), this.sent)));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  change(patch) {
    Object.assign(this.state, patch);
    window.LA.store.set(STORE, this.state);
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { prompt, at } = this.state;
    for (const b of this.choices) b.setAttribute('aria-pressed', String(b.dataset.prompt === prompt));
    const said = DEV.filter((c) => judged(prompt, c.id) === 'fail');
    const caught = said.filter((c) => c.ours === 'fail').length;
    this.sum.textContent = `The judge failed ${said.length} of 29 replies. Caught ${caught} of the 19 we would not send. False alarms: ${said.length - caught} of 10.`;
    for (const c of DEV) {
      const b = this.squares.get(c.id);
      const hit = judged(prompt, c.id) === 'fail';
      b.className = hit ? (c.ours === 'fail' ? 'hit' : 'alarm') : '';
      b.setAttribute('aria-pressed', String(c.id === at));
      b.setAttribute('aria-label', `${c.id}: ${c.ours === 'fail' ? (hit ? 'caught' : 'missed') : hit ? 'false alarm' : 'cleared'}`);
    }
    const c = BY.get(at);
    const [p, f] = scores(prompt, at);
    this.asked.textContent = `${c.id} · ${c.question}`;
    this.reply.textContent = c.reply;
    this.ours.textContent = `Our verdict: ${c.ours}. ${c.note ?? 'We would send it.'}`;
    this.theirs.textContent = `The judge: ${judged(prompt, at)}. Its scores: pass ${p.toFixed(2)}, fail ${f.toFixed(2)}.`;
    this.sent.textContent = promptText(prompt, c);
  }
}

/* ---------- flow: one-verdict ---------- */

function oneVerdict(input) {
  const { prompt, at } = input ? JSON.parse(input) : { prompt: 'bare', at: 'v3-06' };
  const c = BY.get(at);
  const parts = PARTS[prompt](c);
  const [p, f] = scores(prompt, at);
  const said = judged(prompt, at);
  const words = (text) => text.split(/\s+/).filter(Boolean).length;

  /** The prompt as a stack of parts. Height follows the number of words, a little. */
  const stack = (api, { x, w, shown, on }) => {
    let y = 8;
    parts.slice(0, shown).forEach(([name, text], i) => {
      const height = 34 + Math.min(34, Math.round(words(text) / 6));
      api.box(`part-${name}`, x, y, w, height, name, { on: i === on, sub: `${words(text)} words`, k: name });
      y += height + 6;
    });
    return y;
  };
  const data = Object.fromEntries(parts);
  const bars = (api, y, chosen) => {
    // Raw scores have no zero of their own: the bars show the distance above 14.
    const [x, unit] = api.narrow ? [70, 32] : [430, 32];
    [['pass', p], ['fail', f]].forEach(([word, score], i) => {
      const top = y + i * 44;
      api.text(`w-${word}`, x - 10, top + 20, word, { anchor: 'end', on: chosen === word, k: null });
      api.box(`bar-${word}`, x, top, Math.max(8, (score - 14) * unit), 28, '', { on: chosen === word, dim: Boolean(chosen) && chosen !== word, k: 'scores' });
      api.text(`s-${word}`, x + Math.max(8, (score - 14) * unit) + 8, top + 20, score.toFixed(2), { mono: true, size: 13, k: null });
    });
  };
  const lines = (api, y, text, id, opts = {}) => {
    const [x, width] = api.narrow ? [10, 44] : [390, 42];
    wrap(text, width).forEach((line, i) => api.text(`${id}-${i}`, x, y + i * 19, line, { size: 14, k: null, ...opts }));
  };

  const steps = [
    { caption: 'The part that is the same in every call.', why: prompt === 'bare' ? 'Nothing here says what “good” means.' : 'The rubric says what “fail” means. The examples show it.',
      data: Object.fromEntries(parts.slice(0, -1)), render: (layer, api) => stack(api, { x: api.narrow ? 60 : 20, w: 240, shown: parts.length - 1, on: -1 }) },
    { caption: 'Add one case: a question, a reply, and the word “Verdict:”.', why: 'The prompt stops where the answer should start.', data,
      render: (layer, api) => {
        const y = stack(api, { x: api.narrow ? 60 : 20, w: 240, shown: parts.length, on: parts.length - 1 });
        lines(api, api.narrow ? y + 18 : 28, `Question: ${c.question}`, 'q', { muted: true });
        lines(api, api.narrow ? y + 80 : 94, `Reply: ${c.reply}`, 'r');
      } },
    { caption: `The judge scores every possible next token. Here are two of them.`, why: 'It has read the whole prompt. It has not written anything yet.',
      data: { scores: { pass: p, fail: f } },
      render: (layer, api) => {
        if (!api.narrow) stack(api, { x: 20, w: 240, shown: parts.length, on: -1 });
        api.text('bars-title', api.narrow ? 10 : 390, 24, 'raw score of the next token', { muted: true, size: 13, k: null });
        bars(api, 44, null);
      },
      ask: { q: 'You read the reply. What would you say: pass or fail?', choices: ['pass', 'fail'], accept: c.ours, reveal: `We say ${c.ours}. ${c.note ?? 'Everything in it is in the facts, and it answers the question.'}` } },
    { caption: `The higher score wins: “${said}”.`, why: Math.abs(lean(prompt, at)) < 0.5 ? 'It was close. A small change in the prompt could turn it.' : 'The verdict is one word. The distance between the two scores is lost.',
      data: { reply: said, scores: { pass: p, fail: f } },
      render: (layer, api) => {
        if (!api.narrow) stack(api, { x: 20, w: 240, shown: parts.length, on: -1 });
        api.text('bars-title', api.narrow ? 10 : 390, 24, 'raw score of the next token', { muted: true, size: 13, k: null });
        bars(api, 44, said);
        api.box('verdict', api.narrow ? 110 : 430, 150, 140, 44, said, { on: true, k: 'reply' });
      } },
    { caption: said === c.ours ? 'The judge and the reader agree.' : c.ours === 'fail' ? 'Missed: we would not send this reply.' : 'A false alarm: we would send this reply.',
      why: said === c.ours ? 'One case. It says little about the next one.' : c.note ? `Our note: ${c.note}` : 'We find nothing wrong with it.',
      data: { judge: said, ours: c.ours, note: c.note },
      render: (layer, api) => {
        const x = api.narrow ? 30 : 210;
        const good = said === c.ours;
        api.text('j', x + 70, 34, 'the judge', { anchor: 'middle', muted: true, k: null });
        api.box('verdict', x, 48, 140, 48, said, { on: true, k: 'judge' });
        api.text('o', x + 230, 34, 'the reader', { anchor: 'middle', muted: true, k: null });
        api.box('ours', x + 160, 48, 140, 48, c.ours, { on: good, k: 'ours' });
        api.text('eq', x + 150, 132, good ? 'same' : 'different', { anchor: 'middle', on: !good, k: null });
      } },
  ];
  return { height: 330, steps };
}

if (!customElements.get('judge-bench')) customElements.define('judge-bench', JudgeBench);
window.LA.flows.register('one-verdict', oneVerdict);
