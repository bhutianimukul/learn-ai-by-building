// "Saying I don't know" lesson: the <idk-lab> box and the flow "idk-gates".
// The search and all counts are computed here. The replies are recorded (code/_lib/cited_runs.py).
import { cut, h } from './handbook-search.js';
import { cost, isRefusal, judge, KINDS, loadCited, tally } from './cited-data.js';

const TOP = 8;            // the right end of the scale; the highest score of the 36 questions is 7.46
const MARKS = { 'answered right': '✓', 'answered wrong': '✗', 'refused rightly': '–', 'refused wrongly': '!' };
const slug = (kind) => kind.replace(' ', '-');

const CSS = `
.part > idk-lab { max-width: var(--wide); clear: right; }
idk-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
idk-lab :is(p, fieldset, blockquote, dl, dd) { margin: 0; padding: 0; border: 0; min-width: 0; }
idk-lab section { display: grid; gap: .8rem; padding: var(--box); min-width: 0; }
idk-lab section + section { border-top: 1px solid var(--line); }
idk-lab .ik-label, idk-lab legend { display: block; margin-bottom: .3rem; padding: 0; font-weight: 600; }
idk-lab .ik-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
idk-lab .ik-error { color: var(--bad); }
idk-lab .ik-choices { display: flex; flex-wrap: wrap; gap: .3rem 1.4rem; }
idk-lab .ik-choices label { display: flex; align-items: center; gap: .5rem; min-height: 2.75rem; cursor: pointer; }
idk-lab input[type=range] { width: 100%; min-height: 2.75rem; margin: 0; accent-color: var(--accent); }
idk-lab :is(select, input[type=text]) { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
idk-lab .ik-plot { position: relative; margin: 0 .7rem; }
idk-lab .ik-row { position: relative; height: 4.6rem; border-bottom: 1px solid var(--line); }
idk-lab .ik-dot { position: absolute; width: 1.35rem; height: 1.35rem; margin-left: -.675rem; box-sizing: border-box; border: 1.5px solid currentColor; border-radius: 50%; background: var(--surface); font: 700 .8rem/1.15rem var(--mono); text-align: center; }
idk-lab .ik-dot.answered-right { color: var(--ok); }
idk-lab .ik-dot.answered-wrong { color: var(--bad); }
idk-lab .ik-dot.refused-rightly { color: var(--muted); }
idk-lab .ik-dot.refused-wrongly { color: var(--muted); border-style: dashed; }
idk-lab .ik-dot.chosen { outline: 2px solid var(--text); outline-offset: 2px; z-index: 2; }
idk-lab .ik-line { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: var(--accent); }
idk-lab .ik-counts { display: grid; grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr)); gap: .6rem 1rem; }
idk-lab .ik-counts dt { color: var(--muted); font-size: .875rem; }
idk-lab .ik-counts dd { font-size: 1.35rem; font-weight: 600; }
idk-lab blockquote { padding: .1rem 0 .1rem .9rem; border-left: 3px solid var(--accent); line-height: 1.55; overflow-wrap: anywhere; }`;
if (!document.getElementById('idk-lab-css')) document.head.append(h('style', { id: 'idk-lab-css' }, CSS));

let last = null;

class IdkLab extends HTMLElement {
  connectedCallback() {
    if (this.slider) return;
    const id = `ik-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const redraw = () => this.draw();
    const radio = (group, value, label, checked) => h('label', {}, h('input', { type: 'radio', name: `${id}-${group}`, value, checked, onchange: () => { if (group === 'set') this.fill(); this.draw(); } }), h('span', {}, label));
    this.slider = h('input', { id: `${id}-t`, type: 'range', min: 0, max: TOP, step: 0.05, value: 0, oninput: redraw });
    this.level = h('output', { for: `${id}-t` }, '0.00');
    this.wrongCosts = h('select', { id: `${id}-w`, onchange: redraw }, ...[1, 2, 3, 10].map((n) => h('option', { value: n }, n === 1 ? 'the same as a wrong refusal' : `${n} wrong refusals`)));
    this.upper = h('div', { class: 'ik-row', 'aria-hidden': 'true' });
    this.lower = h('div', { class: 'ik-row', 'aria-hidden': 'true' });
    this.lineMark = h('div', { class: 'ik-line', 'aria-hidden': 'true' });
    this.counts = h('dl', { class: 'ik-counts', 'aria-live': 'polite' });
    this.total = h('p', {});
    this.picker = h('select', { id: `${id}-q`, onchange: redraw });
    this.reply = h('blockquote', {});
    this.verdict = h('p', { 'aria-live': 'polite' });
    this.own = h('input', { id: `${id}-o`, type: 'text', maxlength: 300, placeholder: 'What is the capital of Australia?', oninput: redraw });
    this.ownResult = h('p', { 'aria-live': 'polite' }, 'Only the search runs for your own question. No model answers it.');
    this.status = h('p', { class: 'ik-note', role: 'status' }, 'Reading the recording…');
    this.append(
      h('section', { 'aria-label': 'Settings' }, this.status,
        h('div', {}, h('label', { class: 'ik-label', for: `${id}-t` }, 'Refuse when the best score is below ', this.level), this.slider),
        h('fieldset', {}, h('legend', {}, 'The prompt'), h('div', { class: 'ik-choices' }, radio('way', 'norule', 'without a rule', true), radio('way', 'rule', 'with “reply: Not in the documents”', false))),
        h('fieldset', {}, h('legend', {}, 'The questions'), h('div', { class: 'ik-choices' }, radio('set', 'practice', '18 for practice', true), radio('set', 'held', '18 held out (look once, at the end)', false)))),
      h('section', { 'aria-label': 'Result' },
        h('div', { class: 'ik-plot' }, h('p', { class: 'ik-note' }, 'The answer was in the prompt'), this.upper, h('p', { class: 'ik-note' }, 'The answer was not in the prompt'), this.lower, this.lineMark),
        h('p', { class: 'ik-note' }, `Left to right: best BM25 score, 0 to ${TOP}. ${KINDS.map((k) => `${MARKS[k]} ${k}`).join(' · ')}`),
        this.counts,
        h('div', {}, h('label', { class: 'ik-label', for: `${id}-w` }, 'One wrong answer costs'), this.wrongCosts), this.total),
      h('section', { 'aria-label': 'One question' },
        h('div', {}, h('label', { class: 'ik-label', for: `${id}-q` }, 'Look at one question'), this.picker), this.reply, this.verdict),
      h('section', { 'aria-label': 'Your own question' },
        h('div', {}, h('label', { class: 'ik-label', for: `${id}-o` }, 'Or score a question of your own'), this.own), this.ownResult));
    this.start();
  }

  get value() { return this.picker?.value ?? ''; }

  picked(group) { return [...this.querySelectorAll(`input[name$="-${group}"]`)].find((r) => r.checked).value; }

  async start() {
    try {
      this.data = await loadCited();
    } catch {
      this.status.textContent = 'The recording could not be read. Reload the page to try again.';
      this.status.classList.add('ik-error');
      return;
    }
    this.status.textContent = 'The search runs here. The replies are a recording of SmolLM2-1.7B-Instruct, a small open model.';
    this.fill();
    this.draw();
  }

  fill() {
    if (!this.data) return;
    this.cases = this.data.cases.filter((c) => c.practice === (this.picked('set') === 'practice'));
    const group = (label, a) => h('optgroup', { label }, ...this.cases.filter((c) => (c.q.answers.length > 0) === a).map((c) => h('option', { value: c.q.id }, c.q.text)));
    this.picker.replaceChildren(group('A document answers', true), group('No document answers', false));
    this.picker.value = this.cases.find((c) => c.q.id === (this.getAttribute('question') ?? 'u01'))?.q.id ?? this.cases.find((c) => !c.q.answers.length).q.id;
  }

  draw() {
    if (!this.data) return;
    const t = Number(this.slider.value);
    const way = this.picked('way');
    this.level.textContent = t.toFixed(2);
    this.slider.setAttribute('aria-valuetext', `score ${t.toFixed(2)}`);
    this.lineMark.style.left = `${(100 * t) / TOP}%`;
    for (const [row, inPrompt] of [[this.upper, true], [this.lower, false]]) {
      const sorted = this.cases.filter((c) => c.inPrompt === inPrompt).sort((a, b) => a.score - b.score);
      row.replaceChildren(...sorted.map((c, i) => {
        const kind = judge(c, way, t);
        const dot = h('span', { class: `ik-dot ${slug(kind)}${c.q.id === this.picker.value ? ' chosen' : ''}` }, MARKS[kind]);
        dot.style.left = `${(100 * c.score) / TOP}%`;
        dot.style.top = `${0.1 + (i % 3) * 1.45}rem`;
        return dot;
      }));
    }
    const n = tally(this.cases, way, t);
    this.counts.replaceChildren(...KINDS.map((k) => h('div', {}, h('dt', {}, `${MARKS[k]} ${k}`), h('dd', {}, String(n[k])))));
    const w = Number(this.wrongCosts.value);
    this.total.textContent = `Cost: ${n['answered wrong']} × ${w} + ${n['refused wrongly']} = ${cost(n, w)}. Lower is better.`;

    const c = this.cases.find((x) => x.q.id === this.picker.value);
    const kind = judge(c, way, t);
    const stopped = c.score < t;
    this.reply.textContent = stopped ? 'Not in the documents. (Written by our code. The model was not called.)' : c.replies[way];
    this.verdict.textContent = `Best document: ${c.docs[0]}, score ${c.score.toFixed(2)}. ${kind[0].toUpperCase()}${kind.slice(1)}.`;

    const typed = this.own.value.trim();
    const hit = typed ? this.data.search(typed)[0] : null;
    if (!typed) this.ownResult.textContent = 'Only the search runs for your own question. No model answers it.';
    else if (!hit) this.ownResult.textContent = `No document shares a word with it. Score 0: ${t > 0 ? 'refused' : 'a threshold of 0 still sends it to the model'}.`;
    else this.ownResult.textContent = `Best document: ${hit.id}, score ${hit.score.toFixed(2)}. ${hit.score < t ? 'Below the threshold: refused.' : 'It reaches the model.'}`;

    last = { c, t, way, kind, stopped };
    this.dispatchEvent(new CustomEvent('flow:input', { detail: last, bubbles: true }));
  }
}

/* ---------- flow: idk-gates ---------- */

function idkGates(input) {
  const now = input?.c ? input : last;
  if (!now) throw Object.assign(new Error('The box above is still reading the recording.'), { notReady: true });
  const { c, t, way, kind, stopped } = now;
  const wrap = (text, width, max) => {
    const out = [''];
    for (const w of text.split(/\s+/)) if (!out.at(-1) || `${out.at(-1)} ${w}`.length <= width) out[out.length - 1] = `${out.at(-1)} ${w}`.trim(); else out.push(w);
    return (out.length > max ? [...out.slice(0, max - 1), cut(`${out[max - 1]}  …`, width)] : out).join('\n');
  };
  const wide = (api) => (api.narrow ? 36 : 78);
  const question = (api) => api.box('q', 10, 10, api.W - 20, 52, wrap(c.q.text, wide(api), 2), { size: 14, k: 'question' });
  const scale = (api) => {
    const x = (s) => 20 + (s / TOP) * (api.W - 40);
    api.arrow('axis', 20, 128, api.W - 16, 128, { dim: true, k: null });
    api.text('sc', x(c.score), 112, c.score.toFixed(2), { anchor: 'middle', size: 15, k: 'score' });
    api.h('circle', { cx: x(c.score), cy: 128, r: 6, fill: 'var(--text)', 'data-id': 'dot' });
    return x;
  };
  const reply = c.replies[way];
  const final = stopped ? 'Not in the documents.' : reply;
  const show = (text, on) => (layer, api) => { question(api); api.box('a', 10, 78, api.W - 20, 96, wrap(text, wide(api), 4), { on, size: 14, k: 'reply' }); };
  return {
    height: 220,
    steps: [
      { caption: 'A question arrives.', render: (layer, api) => question(api), data: { question: c.q.text } },
      { caption: `Search: the best document is ${c.docs[0]}.`, why: 'There is always a best one. Its score says how well the words fit.', render: (layer, api) => { question(api); scale(api); }, data: { question: c.q.text, score: Number(c.score.toFixed(2)), documents: c.docs } },
      { caption: stopped ? `Gate 1: ${c.score.toFixed(2)} is below ${t.toFixed(2)}. Stop.` : `Gate 1: ${c.score.toFixed(2)} is not below ${t.toFixed(2)}. Go on.`,
        why: stopped ? 'The model is never called, so this refusal costs almost nothing.' : t === 0 ? 'A threshold of 0 stops nothing. Move the slider above.' : 'The words fit well enough. That does not mean that the answer is there.',
        render: (layer, api) => { question(api); const x = scale(api); api.arrow('gate', x(t), 178, x(t), 138, { on: true, k: 'threshold' }); api.text('gl', Math.min(Math.max(x(t), 50), api.W - 50), 198, `refuse below ${t.toFixed(2)}`, { anchor: 'middle', size: 14, k: 'threshold' }); },
        data: { question: c.q.text, score: Number(c.score.toFixed(2)), threshold: t },
        ask: { q: `The score is ${c.score.toFixed(2)} and the threshold ${t.toFixed(2)}. Does the question reach the model?`, choices: ['yes', 'no'], accept: stopped ? 'no' : 'yes', reveal: stopped ? 'No. Code refuses first.' : 'Yes.' } },
      { caption: stopped ? 'Our code writes the refusal.' : isRefusal(reply) ? 'Gate 2: the model takes the way out.' : 'The model answers.', why: stopped ? 'A fixed sentence.' : way === 'rule' ? 'The rule is in the prompt.' : 'The prompt has no rule about missing answers.', render: show(final, true), data: { reply: final } },
      { caption: `${kind[0].toUpperCase()}${kind.slice(1)}.`, why: c.inPrompt ? 'A document in the prompt held the answer.' : 'No document in the prompt held the answer.',
        render: (layer, api) => { show(final, false)(layer, api); api.text('k', 10, 204, `${MARKS[kind]} ${kind}`, { size: 17, k: 'outcome' }); }, data: { reply: final, outcome: kind },
        ask: { q: `The answer was ${c.inPrompt ? '' : 'not '}in the prompt. What is this?`, choices: KINDS, accept: kind, reveal: `${kind[0].toUpperCase()}${kind.slice(1)}.` } },
    ],
  };
}

if (!customElements.get('idk-lab')) customElements.define('idk-lab', IdkLab);
window.LA.flows.register('idk-gates', idkGates);
