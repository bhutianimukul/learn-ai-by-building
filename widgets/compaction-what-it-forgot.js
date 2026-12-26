// "Compaction 2: test what it forgot": the <forget-lab> and the flow "one-fact-kept".
// The conversation comes from code/_lib/compaction.py, the facts and questions from code/_lib/forget_quiz.py, the files the
// Python cells use. The first part is the JavaScript twin of forget_quiz.py: planting, the rule-based stand-in that takes the
// quiz, and the grading. No model runs here.
import { makeWorld, readData } from './compaction-build-it.js';

/* ---------- the quiz, as in forget_quiz.py ---------- */

export function makeQuiz(data, quiz) {
  // The ten logs, read in a window that holds everything: the task, and ten times a request and its log.
  const world = makeWorld({ ...data, window: 1e9 });
  const full = world.run({ at: 1e9, keep: 0 }).trace.at(-1).list;
  const conversation = structuredClone(full);
  for (const fact of quiz.facts) {
    for (const [turn, who, text] of fact.said) {
      const [request, answer] = [conversation[2 * turn - 1], conversation[2 * turn]];
      if (who === 'user') answer.content.push({ type: 'text', text });
      else if (who === 'assistant') request.content[0].text = `${text}\n${request.content[0].text}`;
      else answer.content[0].content += `\n${text}`;
    }
  }
  const TAIL = 2; // the last request and its log stay word for word: they fit in 500 tokens, two more do not
  const ignore = new Set(quiz.ignore.split(' '));
  const strip = (w) => w.replace(/^[./-]+|[./-]+$/g, '');
  const words = (text) => new Set((text.toLowerCase().match(/[a-z0-9][a-z0-9./-]*/g) ?? []).map(strip).filter((w) => !ignore.has(w)));
  const sentences = (messages) => messages.flatMap((m) => m.content).filter((b) => b.type !== 'tool_use')
    .flatMap((b) => (b.type === 'tool_result' ? b.content : b.text).split(/\n|(?<=\.) /)).filter(Boolean);
  const shared = (question, sentence) => { const has = words(sentence); return [...words(question)].filter((w) => has.has(w)); };
  const ask = (messages, question) => {
    let [best, score] = [quiz.unknown, 2];
    for (const s of sentences(messages)) {
      const n = shared(question, s).length;
      if (n >= score) [best, score] = [s, n];
    }
    return best;
  };
  const grade = (answer, fact) => (answer === quiz.unknown ? 'lost' : fact.accept.some((t) => answer.includes(t)) ? 'kept' : 'wrong');

  const old = conversation.slice(1, -TAIL);
  const findings = old.flatMap((m) => m.content).filter((b) => b.type === 'text').flatMap((b) => b.text.split('\n')).filter((l) => l.startsWith('Finding: '));
  const userSaid = old.filter((m) => m.role === 'user').flatMap((m) => m.content).filter((b) => b.type === 'text').map((b) => b.text);
  /** The window after a compaction with this summary. */
  const compactWith = (text, pins) => {
    const summary = [data.head, text, ...(pins ? [quiz.said_head, ...userSaid] : [])].join('\n');
    return [{ role: 'user', content: [conversation[0].content[0], { type: 'text', text: summary }] }, ...conversation.slice(-TAIL)];
  };
  const known = new Map([[quiz.said_head, quiz.said_head_count]]);
  for (const [name, text] of Object.entries(quiz.summaries)) text.split('\n').forEach((l, i) => known.set(l, quiz.summary_counts[name][i]));
  for (const f of quiz.facts) f.said.forEach(([, , text], i) => known.set(text, quiz.said_counts[f.id][i]));
  const count = (text) => {
    const lines = text.split('\n');
    return lines.reduce((sum, l) => sum + (known.get(l) ?? world.count(l)), 0) + lines.slice(0, -1).filter((l) => !l.endsWith('.')).length;
  };
  const run = (messages) => quiz.facts.map((fact) => { const answer = ask(messages, fact.question); return { fact, answer, result: grade(answer, fact) }; });
  return { data, quiz, conversation, summaries: { findings: findings.join('\n'), ...quiz.summaries }, compactWith, count, ask, grade, shared, run };
}

/* ---------- <forget-lab> ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};

const CSS = `
.part > forget-lab { max-width: var(--wide); clear: right; }
forget-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
forget-lab section { padding: var(--box); }
forget-lab section + section { border-top: 1px solid var(--line); }
forget-lab p { margin: 0; line-height: 1.6; }
forget-lab .fl-pick { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: .8rem; }
forget-lab textarea { display: block; width: 100%; min-height: 11rem; margin-top: .3rem; resize: vertical; font: inherit; font-size: .9375rem; line-height: 1.55; }
forget-lab .fl-check { display: flex; align-items: center; gap: .6rem; min-height: 2.75rem; margin-top: .4rem; }
forget-lab .fl-check input { width: 1.15rem; height: 1.15rem; accent-color: var(--accent); }
forget-lab .fl-rows { display: grid; margin-top: .8rem; }
forget-lab .fl-row { display: grid; grid-template-columns: 1.4rem minmax(0, 1fr) 4rem; gap: .1rem .6rem; align-items: start; padding: .6rem 0; border-top: 1px solid var(--line); cursor: pointer; font-size: .9375rem; line-height: 1.5; }
forget-lab .fl-row input { width: 1rem; height: 1rem; margin-top: .25rem; accent-color: var(--accent); }
forget-lab .fl-row small { grid-column: 2 / -1; color: var(--muted); font-size: .875rem; overflow-wrap: anywhere; }
forget-lab .fl-row b { text-align: right; }
forget-lab .kept { color: var(--ok); } forget-lab .lost { color: var(--muted); } forget-lab .wrong { color: var(--bad); }
.flf-cell { fill: #86aed3; } .flf-user { fill: #d9d3c5; } .flf-sum { fill: #e6c36a; } .flf-tail { fill: #8fcf9b; } .flf-old { opacity: .18; }
.flf-mark { fill: none; stroke: var(--accent, #e6c36a); stroke-width: 2.5; }
.ft.fl-wrong { fill: var(--bad); } .ft.fl-kept { fill: var(--ok); }`;

const LABELS = { story: 'A story', findings: 'Findings only', state: 'State', handover: 'Handover' };
let Q = null;

class ForgetLab extends HTMLElement {
  async connectedCallback() {
    if (this.state) return;
    this.state = { text: '', pins: false, fact: 'limit' };
    if (!document.getElementById('forget-lab-css')) document.head.append(h('style', { id: 'forget-lab-css' }, CSS));
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    try {
      if (!Q) {
        const [a, b] = await Promise.all(['compaction', 'forget_quiz'].map(async (name) => {
          const answer = await fetch(new URL(`../code/_lib/${name}.py`, import.meta.url));
          if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
          return readData(await answer.text());
        }));
        Q = makeQuiz(a, b);
      }
    } catch (e) {
      this.append(h('section', {}, h('p', {}, 'The conversation could not be loaded. Reload the page to try again.')));
      console.warn(e);
      return;
    }
    this.state.text = Q.summaries.story;
    this.box = h('textarea', { spellcheck: 'false', oninput: () => { this.state.text = this.box.value; this.draw(); } });
    this.pin = h('input', { type: 'checkbox', onchange: () => { this.state.pins = this.pin.checked; this.draw(); } });
    this.sum = h('p', { role: 'status' });
    this.rows = h('div', { class: 'fl-rows', role: 'radiogroup', 'aria-label': 'The ten questions. The chosen one is shown in the player below.' });
    this.append(
      h('section', { 'aria-label': 'The summary' },
        h('div', { class: 'fl-pick' }, ...Object.entries(LABELS).map(([key, label]) => h('button', { type: 'button', class: 'btn', onclick: () => { this.state.text = Q.summaries[key]; this.box.value = this.state.text; this.draw(); } }, label))),
        h('label', {}, 'The summary. Change it, or write your own.', this.box),
        h('label', { class: 'fl-check' }, this.pin, h('span', {}, 'Also copy what the user said, word for word'))),
      h('section', { 'aria-label': 'The quiz' }, this.sum, this.rows));
    this.box.value = this.state.text;
    this.draw();
  }

  get value() { return Q && this.state ? JSON.stringify(this.state) : undefined; }

  draw() {
    const after = Q.compactWith(this.state.text, this.state.pins);
    const results = Q.run(after);
    const n = (kind) => results.filter((r) => r.result === kind).length;
    this.sum.replaceChildren(h('b', {}, `${n('kept')} of 10 kept`), `, ${n('lost')} lost, ${n('wrong')} wrong. The summary has ${Q.count(after[0].content[1].text)} tokens. The conversation had ${Q.conversation.flatMap((m) => m.content).length} parts, and the window after it has ${after.flatMap((m) => m.content).length}.`);
    const focused = this.rows.contains(document.activeElement);
    this.rows.replaceChildren(...results.map(({ fact, answer, result }) => h('label', { class: 'fl-row' },
      h('input', { type: 'radio', name: 'forget-fact', checked: fact.id === this.state.fact, onchange: () => { this.state.fact = fact.id; this.tell(); } }),
      h('span', {}, fact.question), h('b', { class: result }, result), h('small', {}, `“${answer}”`))));
    if (focused) this.rows.querySelector('input:checked')?.focus();
    this.tell();
  }

  tell() { this.dispatchEvent(new Event('input', { bubbles: true })); }
}

/* ---------- flow: one-fact-kept ---------- */

const wrap = (text, width) => {
  const lines = [''];
  for (const w of text.split(' ')) {
    if (lines.at(-1) && lines.at(-1).length + w.length + 1 > width) lines.push('');
    lines[lines.length - 1] += (lines.at(-1) ? ' ' : '') + w;
  }
  return lines;
};

export function oneQuestion(input, q = Q) {
  if (!input || !q) throw Object.assign(new Error('Waiting for the box above.'), { notReady: true });
  const { text, pins, fact: id } = JSON.parse(input);
  const fact = q.quiz.facts.find((f) => f.id === id);
  const after = q.compactWith(text, pins);
  const { answer, result } = q.run(after).find((r) => r.fact.id === id);
  const [turn, who, said] = fact.said.at(-1) ?? { timeout: [1, 'tool', 'ran longer than 36 minutes'], key: [5, 'tool', 'the API key expired on 2026-12-20'] }[id];
  const speaker = { user: 'the user says', assistant: 'the agent writes', tool: 'a log says' }[who];
  const at = who === 'assistant' ? 2 * turn - 1 : 2 * turn;
  const stays = at >= q.conversation.length - 2;
  const words = q.shared(fact.question, answer);
  const last = q.conversation.length - 1;

  const list = (layer, api, gone) => {
    const step = (api.W - 24) / q.conversation.length;
    q.conversation.forEach((m, i) => {
      const old = gone && i > 0 && i < last - 1;
      const kind = i === 0 ? 'flf-user' : gone && !old ? 'flf-tail' : 'flf-cell';
      api.h('rect', { 'data-id': `m${i}`, 'data-k': 'window', class: `${kind}${old ? ' flf-old' : ''}`, x: 12 + i * step, y: 40, width: step - 3, height: 34, rx: 3 });
    });
    if (gone) api.h('rect', { 'data-id': 'sum', 'data-k': 'summary', class: 'flf-sum', x: 12 + step, y: 40, width: 3 * step - 3, height: 34, rx: 3 });
    api.h('rect', { 'data-id': 'mark', class: 'flf-mark', x: 10 + at * step, y: 36, width: step + 1, height: 42, rx: 5 });
    api.text('top', 12, 24, gone ? 'task, summary, newest messages' : 'task, then ten requests and ten logs', { muted: true, size: 13 });
  };
  const para = (api, key, y, str, opts = {}) => wrap(str, api.narrow ? 40 : 84).slice(0, 6).forEach((l, i) => api.text(`${key}-${i}`, 12, y + i * 21, l, { size: 15, ...opts }));
  const told = result === 'kept' ? 'The answer has what we look for.' : result === 'lost' ? 'Nothing in the window is close to the question. The agent can say so, and somebody can help.' : 'It found a sentence that looks right and is not. From the outside this is an answer like any other.';

  return {
    height: 250,
    steps: [
      { caption: `Turn ${turn}: ${speaker} it.`, why: 'One of ten facts that we planted. The frame marks the message.', data: { fact: said, kind: fact.kind },
        render: (l, api) => { list(l, api, false); para(api, 'a', 116, `“${said}”`); } },
      { caption: stays ? 'Compaction. This message is one of the newest, so it stays.' : 'Compaction. The message is gone, and the summary stands in its place.', why: 'Grey: the task. Yellow: the summary. Green: the newest messages.', data: { summary: after[0].content[1].text },
        render: (l, api) => { list(l, api, true); para(api, 'a', 116, stays ? 'This fact tests nothing about the summary.' : 'What the summary does not say, the agent does not know.'); } },
      { caption: 'We ask for the fact.', why: 'The stand-in looks for the sentence that shares the most words with the question.', data: { question: fact.question },
        render: (l, api) => { list(l, api, true); para(api, 'a', 116, fact.question); } },
      { caption: result === 'lost' ? 'It finds nothing.' : 'It copies the best sentence it can find.', why: words.length && result !== 'lost' ? `Shared words: ${words.join(', ')}.` : 'It needs at least two shared words.', data: { question: fact.question, answer },
        render: (l, api) => { list(l, api, true); para(api, 'a', 116, fact.question, { muted: true }); para(api, 'b', 170, `“${answer}”`); } },
      { caption: `Verdict: ${result}.`, why: told, data: { answer, looked_for: fact.accept, verdict: result },
        ask: { q: `We look for: ${fact.accept.map((t) => `“${t}”`).join(' or ')}. The agent said: “${answer.length > 160 ? `${answer.slice(0, 160)}…` : answer}” Which verdict?`, choices: ['kept', 'lost', 'wrong'], accept: result, reveal: told },
        render: (l, api) => { list(l, api, true); para(api, 'b', 116, `“${answer}”`); api.text('v', 12, 238, result, { size: 20, cls: `fl-${result}` }); } },
    ],
  };
}

if (typeof document !== 'undefined') {
  if (!customElements.get('forget-lab')) customElements.define('forget-lab', ForgetLab);
  window.LA.flows.register('one-fact-kept', oneQuestion);
}
