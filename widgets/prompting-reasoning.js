// "Prompting 3: reasoning" lesson: the <reason-lab> and the flow "tokens-before-answer".
// The problems and the replies come from code/_lib/reasoning_runs.py, which holds a RECORDING of Qwen3-0.6B. The answers
// found and the totals are computed by that file's own parser and score, in the page's Python: nothing here stores a
// reply or a result, so the box and the lesson's cells cannot disagree. No model runs here.
import { getLA } from '../js/py/client.js';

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
const num = (n) => n.toLocaleString('en-US', { maximumFractionDigits: 3 });
const tokens = (n) => `${num(n)} token${n === 1 ? '' : 's'}`;

/* ---------- the recording and its scores, in Python ---------- */

const MARK = '\u001eLAB';
const HARNESS = String.raw`
import json as _json
print("\x1eLAB" + _json.dumps({
    "model": MODEL, "modes": MODES, "kinds": KINDS, "limits": LIMITS, "problems": PROBLEMS,
    "runs": {m: {p["id"]: {**RUNS[m][p["id"]], "answer": final_answer(RUNS[m][p["id"]]["reply"]),
                           "right": is_right(RUNS[m][p["id"]], p)} for p in PROBLEMS} for m in MODES},
    "totals": [{m: score(m, k) for m in MODES} for k in KINDS + [None]],
}, ensure_ascii=False))
`;

let tape = null; // the recording with its scores, once Python has made them

async function readTape(onStatus) {
  const [LA, code] = await Promise.all([getLA(), fetch(new URL('../code/_lib/reasoning_runs.py', import.meta.url), { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error('The recording could not be loaded.');
    return r.text();
  })]);
  const result = await LA.py.run(HARNESS, { setup: [{ label: 'supplied reasoning_runs.py', code }], onStatus });
  if (result.stopped) throw new Error('Python was stopped before it had scored the replies.');
  const json = result.stdout.split(MARK)[1];
  if (!json) throw new Error(result.error?.message || 'Python gave no answer.');
  return JSON.parse(json);
}
const pythonStatus = (s) => (s.startsWith('Waiting') ? s : s === 'Running…' ? 'Scoring the replies…' : 'Starting Python. The first time takes a few seconds…');

/** A think reply in two parts: the thinking without its tags, and what a user would see. */
function parts(reply) {
  const [thinking, ...rest] = reply.replace(/^\s*<think>/, '').split('</think>');
  return { thinking: thinking.trim(), seen: rest.join('</think>').trim() };
}

/* ---------- <reason-lab> ---------- */

const DONE = {
  direct: ['Reply started with ', h('code', {}, 'Answer:'), ', first line kept.'],
  steps: ['Prompt adds: ', h('code', {}, 'Work it out step by step. Then write the last line as: Answer: <number>')],
  think: ['Thinking mode on, told to output only the final number. Greedy decoding, against its makers’ advice, and stopped at 1,000 tokens: these results are this setup’s.'],
};

const CSS = `
.part > reason-lab { max-width: var(--wide); clear: right; }
reason-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
reason-lab :is(p, fieldset, pre) { margin: 0; }
reason-lab section { padding: var(--box); }
reason-lab section + section { border-top: 1px solid var(--line); }
.part reason-lab h4 { margin: 0 0 .35rem; font: 600 1rem/1.4 var(--mono); }
reason-lab .rl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
reason-lab .rl-wait { min-height: 14rem; }
reason-lab .rl-gap { margin-top: 1rem; }
reason-lab fieldset { min-width: 0; padding: 0; border: 0; }
reason-lab .rl-kinds { display: grid; gap: .5rem; margin-top: 1rem; }
reason-lab .rl-kind { display: grid; grid-template-columns: 6rem minmax(0, 1fr); gap: .5rem; align-items: center; }
reason-lab .rl-kind > span { color: var(--muted); font-size: .875rem; }
reason-lab .rl-chips { display: flex; flex-wrap: wrap; gap: .4rem; }
reason-lab input[type=radio] { position: absolute; opacity: 0; pointer-events: none; }
reason-lab .rl-chips label { display: inline-flex; align-items: center; min-height: 2.5rem; padding: .3rem .75rem; border: 1px solid var(--control); border-radius: 8px; color: var(--muted); font: 400 .875rem/1.3 var(--mono); cursor: pointer; }
reason-lab .rl-chips label:hover { border-color: var(--text); }
reason-lab .rl-chips label:has(:checked) { border-color: var(--text); background: #2e2e32; color: var(--text); font-weight: 600; }
reason-lab label:has(:focus-visible) { outline: 2px solid var(--text); outline-offset: 2px; }
reason-lab .rl-question { min-height: 4.5em; line-height: 1.5; }
reason-lab .rl-ways { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); padding: 0; }
reason-lab .rl-way { display: grid; grid-template-rows: subgrid; grid-row: span 5; align-content: start; gap: .6rem; min-width: 0; padding: var(--box); }
reason-lab .rl-way + .rl-way { border-left: 1px solid var(--line); }
reason-lab .rl-found { font-variant-numeric: tabular-nums; }
reason-lab .ok { color: var(--ok); }
reason-lab .bad { color: var(--bad); }
reason-lab .rl-found .bad { font-weight: 700; }
reason-lab .rl-bar { display: flex; height: 10px; margin-bottom: .35rem; overflow: hidden; border-radius: 3px; background: var(--bg); }
reason-lab .rl-bar i { flex: none; min-width: 2px; background: var(--text); }
reason-lab .rl-bar i.rl-thinking { min-width: 0; background: var(--control); }
reason-lab pre { padding: .75rem .8rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .8125rem/1.6 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
reason-lab .rl-reply { min-width: 0; }
reason-lab .rl-reply > * + * { margin-top: .6rem; }
reason-lab .rl-ours, reason-lab .rl-thought { color: var(--muted); }
reason-lab .rl-thought:not(.open) span { display: -webkit-box; overflow: hidden; -webkit-box-orient: vertical; -webkit-line-clamp: 4; }
reason-lab table { margin: .6rem 0 0; }
reason-lab :is(th, td) { padding: .5rem .6rem; border-top: 1px solid var(--line); text-align: left; font-weight: 400; }
reason-lab thead th { border-top: 0; color: var(--muted); font: 400 .8125rem/1.4 var(--mono); }
reason-lab tr.rl-here { background: #2e2e32; }
reason-lab tr.rl-here :is(th, td) { font-weight: 600; }
reason-lab td span { white-space: nowrap; }
@container (max-width: 700px) {
  reason-lab .rl-kind { grid-template-columns: minmax(0, 1fr); gap: .25rem; }
  reason-lab .rl-ways { grid-template-columns: minmax(0, 1fr); }
  reason-lab .rl-way { grid-template-rows: none; grid-row: auto; }
  reason-lab .rl-way + .rl-way { border-top: 1px solid var(--line); border-left: 0; }
}
@container (max-width: 480px) {
  reason-lab :is(th, td) { padding: .5rem .3rem; font-size: .875rem; }
  reason-lab td .rl-dot { display: none; }
  reason-lab td span { display: block; }
}
.ft.rl-ok { fill: var(--ok); } .ft.rl-bad { fill: var(--bad); }
.rl-full { fill: var(--text); } .rl-muted { fill: var(--control); }`;
if (!document.getElementById('reason-lab-css')) document.head.append(h('style', { id: 'reason-lab-css' }, CSS));

const mark = (right) => h('span', { class: right ? 'ok' : 'bad', role: 'img', 'aria-label': right ? 'right' : 'wrong' }, right ? '✓' : '✗');

class ReasonLab extends HTMLElement {
  connectedCallback() {
    if (this.body) return;
    this.uid = `rl-${Math.random().toString(36).slice(2, 8)}`;
    this.picked = 'tank';
    // The flow follows this element's own events only, not those of the chips inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.status = h('p', { class: 'rl-note', role: 'status' });
    this.body = h('div');
    this.append(this.body);
    this.waiting('The recording is scored when you reach this box.');
    // Python starts when the reader is about to see the box, not when the page opens.
    this.io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { this.io.disconnect(); this.start(); } }, { rootMargin: '400px' });
    this.io.observe(this);
  }

  disconnectedCallback() { queueMicrotask(() => { if (!this.isConnected) this.io?.disconnect(); }); }

  /** The id of the chosen problem, for the flow. */
  get value() { return this.picked; }

  waiting(text, again) {
    this.status.textContent = text;
    this.body.replaceChildren(h('section', { class: 'rl-wait', 'aria-label': 'Recording' }, this.status,
      again ? h('p', { class: 'rl-gap' }, h('button', { type: 'button', class: 'btn', onclick: () => this.start() }, 'Try again')) : null));
  }

  async start() {
    this.waiting('Starting Python. The first time takes a few seconds…');
    try { tape ??= await readTape((s) => { this.status.textContent = pythonStatus(s); }); } catch (e) {
      this.waiting(`The recording could not be scored. ${e.message}`, true);
      return;
    }
    this.build();
    this.dispatchEvent(new CustomEvent('flow:input', { detail: this.value })); // feeds the flow without ticking Play
  }

  build() {
    const { model, kinds, modes, problems, totals } = tape;
    const date = new Date(`${model.recorded}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    const chip = ({ id }) => h('label', {}, h('input', { type: 'radio', name: this.uid, value: id, checked: id === this.picked,
      onchange: () => { this.picked = id; this.draw(); this.dispatchEvent(new Event('input', { bubbles: true })); } }), id);
    this.question = h('p');
    this.wanted = h('p', { class: 'rl-note' });
    this.ways = Object.fromEntries(modes.map((m) => [m, { found: h('p', { class: 'rl-found' }), bill: h('div'), reply: h('div', { class: 'rl-reply' }) }]));
    this.rows = totals.map((row, i) => h('tr', {}, h('th', { scope: 'row' }, kinds[i] ?? `all ${problems.length}`),
      ...modes.map((m) => h('td', {}, h('span', {}, `${row[m].right} of ${row[m].total}`), h('span', { class: 'rl-dot' }, ' · '), h('span', {}, num(row[m].tokens))))));
    this.body.replaceChildren(
      h('section', { 'aria-label': 'Problem' },
        h('p', { class: 'rl-note' }, `Recording: ${model.name}, run in a browser on ${date}, always the most likely next token. Not Claude or GPT.`),
        h('fieldset', {}, h('legend', { class: 'sr-only' }, 'Pick a problem'), h('div', { class: 'rl-kinds' },
          ...kinds.map((kind) => h('div', { class: 'rl-kind', role: 'group', 'aria-label': kind }, h('span', {}, kind),
            h('div', { class: 'rl-chips' }, ...problems.filter((p) => p.kind === kind).map(chip)))))),
        h('div', { class: 'rl-gap rl-question', 'aria-live': 'polite' }, this.question, this.wanted)),
      h('section', { class: 'rl-ways', 'aria-label': 'Three replies' }, ...modes.map((m) => h('div', { class: 'rl-way', role: 'group', 'aria-label': m },
        h('h4', {}, m), h('p', { class: 'rl-note' }, ...DONE[m].map((x) => x.cloneNode?.(true) ?? x)), this.ways[m].found, this.ways[m].bill, this.ways[m].reply))),
      h('section', { 'aria-label': 'Totals' },
        h('p', { class: 'rl-note' }, 'Totals: problems right, then output tokens written. The think column was recorded with a setting the model’s makers advise against, so it shows this setup, not thinking in general.'),
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'kind'), ...modes.map((m) => h('th', { scope: 'col' }, m)))), h('tbody', {}, ...this.rows))));
    this.draw();
  }

  draw() {
    const { modes, kinds, problems, runs } = tape;
    const problem = problems.find((p) => p.id === this.picked);
    const widest = Math.max(...modes.map((m) => runs[m][problem.id].out));
    this.question.textContent = problem.question;
    this.wanted.textContent = `right answer: ${num(problem.answer)}`;
    for (const m of modes) {
      const run = runs[m][problem.id];
      const at = this.ways[m];
      const share = (n) => `width:${(100 * n) / widest}%`;
      at.found.replaceChildren(`answer found: ${run.answer == null ? 'none' : num(run.answer)} `, mark(run.right));
      at.bill.replaceChildren(
        h('div', { class: 'rl-bar', 'aria-hidden': 'true' }, run.thinking ? h('i', { class: 'rl-thinking', style: share(run.thinking) }) : null,
          run.out > run.thinking ? h('i', { style: share(run.out - run.thinking) }) : null),
        h('p', { class: 'rl-note' }, `${num(run.out)} output token${run.out === 1 ? '' : 's'}${run.thinking ? `, ${num(run.thinking)} of them thinking` : ''}`));
      at.reply.replaceChildren(...this.reply(m, run));
    }
    this.rows.forEach((row, i) => row.classList.toggle('rl-here', kinds[i] === problem.kind));
  }

  reply(mode, run) {
    if (mode === 'direct') {
      const empty = !run.reply.trim();
      return [h('pre', {}, h('span', { class: 'rl-ours' }, 'Answer:'), run.reply.trimEnd()),
        h('p', { class: 'rl-note' }, `Grey: written by us.${empty ? ' The model then left the first line empty.' : ''}`)];
    }
    if (mode === 'steps') return [h('pre', {}, run.reply)];
    const { thinking, seen } = parts(run.reply);
    const box = h('pre', { class: 'rl-thought' }, h('span', {}, thinking));
    const toggle = h('button', { type: 'button', class: 'btn', 'aria-expanded': 'false', onclick: () => {
      const open = box.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'Show less' : 'Show all the thinking';
    } }, 'Show all the thinking');
    return [h('p', { class: 'rl-note' }, 'Its thinking:'), box, toggle,
      run.cut ? h('p', { class: 'bad' }, `Stopped at the limit of ${tokens(tape.limits.think)}, still thinking: no answer.`) : h('p', { class: 'rl-note' }, 'Its reply:'),
      run.cut ? null : h('pre', {}, seen)].filter(Boolean);
  }
}

/* ---------- flow: tokens-before-answer ---------- */

function tokensBeforeAnswer(input) {
  if (!tape) throw Object.assign(new Error('This starts when the box above has scored the recording.'), { notReady: true });
  const id = input || 'tank';
  const problem = tape.problems.find((p) => p.id === id);
  if (!problem) throw new Error('Pick one of the 20 problems in the box above.');
  const { modes } = tape;
  const run = Object.fromEntries(modes.map((m) => [m, tape.runs[m][id]]));
  const { direct, steps, think } = run;
  const limit = tape.limits.think;
  // What stands between the question and the answer. The recording does not say where the answer line of `steps` starts.
  const before = { direct: 0, steps: steps.out, think: think.thinking };
  const widest = Math.max(before.steps, before.think);
  const longest = Math.max(...modes.map((m) => run[m].out));
  const found = (r) => (r.answer == null ? 'none' : num(r.answer));

  /** shown: how much of each lane is drawn (0 question, 1 working, 2 answer). now: the lane this step is about. */
  const draw = (shown, now, bars) => (layer, api) => {
    const { narrow, W } = api;
    const x = narrow ? 4 : 10;
    const qw = narrow ? 78 : 110;
    const aw = narrow ? 86 : 110;
    const gap = narrow ? 28 : 40;
    const wx = x + qw + 8;
    const room = W - x - aw - gap - wx; // for the widest working box
    modes.forEach((m, i) => {
      const y = 6 + i * 126; // leaves the space for the bars, so that the lanes stay put
      const on = m === now;
      const r = run[m];
      api.text(`name-${m}`, x, y + 12, m, { mono: true, size: 14, on });
      api.box(`q-${m}`, x, y + 22, qw, 42, 'question', { k: now ? null : 'question', on: !now && !bars, size: narrow ? 13 : 14 });
      const work = Math.max(6, (room * before[m]) / widest);
      if (shown[i] && before[m]) {
        const label = m === 'think' ? 'thinking' : 'working';
        api.box(`work-${m}`, wx, y + 22, work, 42, work > 76 ? label : '', { size: narrow ? 13 : 14, k: on ? (m === 'think' ? 'starts' : 'reply') : null, on });
        api.text(`count-${m}`, wx, y + 82, m === 'think' ? `${tokens(before.think)} of thinking` : `${tokens(before.steps)} in the reply, answer line included`, { muted: true, size: 13 });
      }
      if (shown[i] === 2) {
        const from = before[m] ? wx + work : x + qw;
        api.arrow(`read-${m}`, from + 4, y + 43, from + gap - 4, y + 43, { on, k: null });
        const box = api.box(`a-${m}`, from + gap, y + 22, aw, 42, '', { k: on ? 'answer' : null, on });
        box.append(api.text(null, from + gap + aw / 2, y + 48, r.answer == null ? '✗ no answer' : `${r.right ? '✓' : '✗'} ${found(r)}`, { anchor: 'middle', size: narrow ? 13 : 14, cls: r.right ? 'rl-ok' : 'rl-bad' }));
      }
      if (bars) {
        const long = W - x * 2 - 100;
        const g = api.g({ 'data-id': `bar-${m}`, 'data-k': m });
        const grey = (long * r.thinking) / longest;
        const full = (long * r.out) / longest;
        // A clear strip behind the bar, so that a bar of a few pixels can still be pressed.
        g.append(api.h('rect', { x, y: y + 86, width: W - x * 2, height: 24, fill: 'transparent' }),
          api.h('rect', { x, y: y + 91, width: Math.max(2, full), height: 12, class: 'rl-full' }));
        if (grey) g.append(api.h('rect', { x, y: y + 91, width: grey, height: 12, class: 'rl-muted' }));
        g.append(api.text(null, x + Math.max(2, full) + 8, y + 102, tokens(r.out), { size: 13 }));
      }
    });
  };

  const facts = (r) => ({ reply: r.reply.length > 200 ? `${r.reply.slice(0, 200)}…` : r.reply, answer: r.answer ?? 'none', right: r.right, tokens: r.out });
  const right = modes.filter((m) => run[m].right);
  const cheapest = [...right].sort((a, b) => run[a].out - run[b].out)[0];
  const all = [2, 2, 2];

  return {
    height: 320,
    steps: [
      { caption: 'One question, sent three ways.', why: problem.question, render: draw([0, 0, 0]), data: { question: problem.question } },
      { caption: 'direct: the answer comes at once.', why: 'Nothing was written before it, so it was worked out in one step.', render: draw([2, 0, 0], 'direct'), data: facts(direct) },
      { caption: 'steps: working first, then the answer.', why: 'The box is as wide as the working is long.', render: draw([2, 2, 0], 'steps'), data: facts(steps),
        ask: { q: 'With steps, the model writes its working first. Which can the answer use: the working, or only the question?',
          choices: ['the question and the working', 'only the question'], accept: ['the question and the working'],
          reveal: 'Each token is worked out from all the tokens before it, and the working is now among them.' } },
      { caption: 'think: the same, in a part set aside for thinking.', why: 'The answer is not drawn yet.', render: draw([2, 2, 1], 'think'),
        data: { thinking_tokens: think.thinking, starts: `${parts(think.reply).thinking.slice(0, 200)}…` } },
      { caption: think.cut ? 'think: the limit came before the answer.' : 'think: the answer comes after the thinking.', render: draw(all, 'think'),
        data: { answer: think.answer ?? 'none', right: think.right, tokens: think.out, reached_the_limit: think.cut },
        // The id is in the question, because the right choice changes with the problem.
        ask: { q: `The limit was ${tokens(limit)}. Did the thinking about “${id}” end in time?`, choices: ['yes', 'no'], accept: [think.cut ? 'no' : 'yes'],
          reveal: think.cut ? `It was still thinking at ${tokens(limit)}, so there is no answer, and all ${num(limit)} are billed. The limit was ours, and so was the greedy setting that the model’s makers warn against.` : `It wrote ${tokens(think.thinking)} of thinking, then the answer.` } },
      { caption: 'The bill: every token written, thinking included.', why: 'The lower bars are the output tokens. Grey is thinking.', render: draw(all, null, true), data: Object.fromEntries(modes.map((m) => [m, run[m].out])) },
      { caption: right.length ? `Right here: ${right.join(', ')}. Cheapest right answer: ${cheapest}, ${tokens(run[cheapest].out)}.` : 'Right here: none.',
        why: 'Try a problem of another kind in the box above.', render: draw(all, null, true), data: Object.fromEntries(modes.map((m) => [m, { answer: run[m].answer ?? 'none', right: run[m].right, tokens: run[m].out }])) },
    ],
  };
}

if (!customElements.get('reason-lab')) customElements.define('reason-lab', ReasonLab);
window.LA.flows.register('tokens-before-answer', tokensBeforeAnswer);
