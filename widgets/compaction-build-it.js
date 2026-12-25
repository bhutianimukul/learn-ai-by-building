// "Compaction 1: build it": the <compaction-lab> and the flow "compact-once".
// Task, logs and token counts are read from code/_lib/compaction.py, the file the Python cells use. The functions in the
// first part are the JavaScript twins of the ones in that file: a rule-based stand-in for the model, a rule-based
// stand-in for the call that writes the summary, and the loop. No model runs here.

/* ---------- the run, as in compaction.py ---------- */

/** The JSON between json.loads(r''' and ''') in the Python file. */
export const readData = (py) => JSON.parse(py.slice(py.indexOf("json.loads(r'''") + 15, py.indexOf("''')")));

function dumps(v) {
  if (Array.isArray(v)) return `[${v.map(dumps).join(', ')}]`;
  if (v && typeof v === 'object') return `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${dumps(x)}`).join(', ')}}`;
  return JSON.stringify(v);
}
const sum = (list) => list.reduce((a, b) => a + b, 0);
const REPLY = 200; // tokens kept for each reply of the agent
const MAX_CALLS = 30;

export function makeWorld(data) {
  const nn = (n) => String(n).padStart(2, '0');
  const makeLog = (j) => {
    const at = `2026-12-25T${j.hour}`;
    return [`${at}:00:01Z INFO  job=${j.job} started`,
      ...Array.from({ length: j.steps }, (_, i) => `${at}:${nn(i + 1)}:00Z INFO  job=${j.job} step=${i + 1} rows=${j.rows} status=ok`),
      `${at}:${nn(j.steps + 1)}:00Z ${j.end.startsWith('failed') ? 'ERROR' : 'INFO '} job=${j.job} ${j.end}`].join('\n');
  };
  const logs = Object.fromEntries(data.jobs.map((j) => [j.job, makeLog(j)]));
  const names = data.jobs.map((j) => j.job);
  const next = (job) => `Next I read the log of ${job}.`;
  const asText = (b) => (b.type === 'tool_use' ? dumps({ name: b.name, input: b.input }) : b.type === 'tool_result' ? b.content : b.text);

  const known = new Map();
  for (const key of ['system', 'task', 'head', 'vague', 'done']) known.set(data[key], data.counts[key][0]);
  known.set(dumps(data.tool), data.counts.tool[0]);
  for (const j of data.jobs) {
    [`Finding: ${j.job} ${j.end}.`, next(j.job), dumps({ name: 'read_log', input: { job: j.job } }), ...logs[j.job].split('\n')]
      .forEach((line, i) => known.set(line, data.counts[j.job][i]));
  }
  const count = (text) => {
    const lines = text.split('\n');
    return sum(lines.map((l) => known.get(l) ?? Math.ceil(l.length / 4))) + lines.slice(0, -1).filter((l) => !l.endsWith('.')).length;
  };
  const fixed = count(data.system) + count(dumps(data.tool));
  const messageTokens = (m) => sum(m.content.map((b) => count(asText(b))));
  const requestTokens = (messages) => fixed + sum(messages.map(messageTokens));

  const foundIn = (messages) => new Map(messages.flatMap((m) => m.content).filter((b) => b.type === 'text')
    .flatMap((b) => b.text.split('\n')).filter((l) => l.startsWith('Finding: ')).map((l) => [l.split(' ')[1], l]));

  const checkPairs = (messages) => {
    let waiting = new Set();
    messages.forEach((m, i) => {
      const got = new Set(m.content.filter((b) => b.type === 'tool_result').map((b) => b.tool_use_id));
      const lost = [...got].find((id) => !waiting.has(id));
      if (lost) throw new Error(`message ${i}: tool_result for ${lost}, but the message before it holds no such tool_use`);
      const open = [...waiting].find((id) => !got.has(id));
      if (open) throw new Error(`message ${i}: no tool_result for ${open}`);
      waiting = new Set(m.content.filter((b) => b.type === 'tool_use').map((b) => b.id));
    });
  };
  const num = (n) => n.toLocaleString('en-US');
  const checkFits = (tokens, room) => {
    if (tokens + room > data.window) throw new Error(`${num(tokens)} tokens and ${room} for the reply do not fit in ${num(data.window)}`);
  };

  /** The whole run with the reader's settings: {trace, bill, read, report, error}. */
  function run({ at, keep, summary = 'findings', cut: how = 'safe' }) {
    const [bill, read, trace] = [[], [], []];
    const send = (messages) => {
      const used = requestTokens(messages);
      checkFits(used, REPLY);
      checkPairs(messages);
      const found = foundIn(messages);
      const say = [];
      for (const b of messages.at(-1).content) {
        if (b.type !== 'tool_result') continue;
        const [, job, end] = b.content.match(/job=(\S+) ((?:failed|ok): .*)$/);
        found.set(job, `Finding: ${job} ${end}.`);
        say.push(found.get(job));
      }
      const todo = names.filter((job) => !found.has(job));
      const content = todo.length
        ? [{ type: 'text', text: [...say, next(todo[0])].join('\n') }, { type: 'tool_use', id: `toolu_${nn(bill.length + 1)}`, name: 'read_log', input: { job: todo[0] } }]
        : [{ type: 'text', text: [data.done, ...found.values()].join('\n') }];
      const message = { role: 'assistant', content };
      bill.push({ kind: 'agent', input: used, output: messageTokens(message) });
      return { message, done: !todo.length };
    };
    const summarise = (old) => {
      const text = [data.head, ...(summary === 'findings' ? foundIn(old).values() : [data.vague])].join('\n');
      const used = requestTokens(old);
      checkFits(used, data.summary_room);
      bill.push({ kind: 'summary', input: used, output: count(text) });
      return text;
    };
    const findCut = (messages) => {
      let [cut, used] = [messages.length, 0];
      for (let i = messages.length - 1; i > 0; i--) {
        used += messageTokens(messages[i]);
        if (used > keep) break;
        if (how === 'anywhere' || messages[i].role === 'assistant') cut = i;
      }
      return cut;
    };

    let messages = [{ role: 'user', content: [{ type: 'text', text: data.task }] }];
    let [report, error] = [null, null];
    try {
      for (let call = 1; call <= MAX_CALLS; call++) {
        const step = { call, before: requestTokens(messages), list: messages, compaction: null };
        trace.push(step);
        if (step.before > at) {
          const cut = findCut(messages);
          const [task, ...older] = messages[0].content;
          const old = [...(older.length ? [{ role: 'user', content: older }] : []), ...messages.slice(1, cut)];
          if (old.length) {
            const text = summarise(old);
            step.compaction = { from: messages, cut, text, ...bill.at(-1), kept: sum(messages.slice(cut).map(messageTokens)) };
            messages = [{ role: 'user', content: [task, { type: 'text', text }] }, ...messages.slice(cut)];
            step.list = messages;
          }
        }
        step.after = requestTokens(messages);
        const reply = send(messages);
        messages = [...messages, reply.message];
        if (reply.done) { report = reply.message.content[0].text; break; }
        const { id, input: { job } } = reply.message.content[1];
        read.push(job);
        messages = [...messages, { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: logs[job] }] }];
      }
    } catch (e) { error = e.message; }
    return { trace, bill, read, report, error };
  }
  return { data, run, asText, count, messageTokens, requestTokens, fixed };
}

/* ---------- <compaction-lab> ---------- */

const num = (n) => Math.round(n).toLocaleString('en-US');
const plural = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;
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
.part > compaction-lab { max-width: var(--wide); clear: right; }
compaction-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
compaction-lab section { padding: var(--box); }
compaction-lab section + section { border-top: 1px solid var(--line); }
compaction-lab p { margin: 0; line-height: 1.6; }
.part compaction-lab h4 { margin: 0 0 .75rem; }
compaction-lab .cl-set { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem 2rem; }
compaction-lab .cl-set label, compaction-lab .cl-pick { display: block; line-height: 1.5; }
compaction-lab .cl-set input[type=range], compaction-lab .cl-pick input { width: 100%; min-height: 2rem; accent-color: var(--accent); }
compaction-lab select { width: 100%; margin-top: .3rem; }
compaction-lab .cl-chart { position: relative; display: flex; align-items: flex-end; gap: 2px; height: 11rem; margin-bottom: .5rem; border-bottom: 1px solid var(--control); }
compaction-lab .cl-col { flex: 1 1 0; min-width: 0; max-width: 3.2rem; background: #86aed3; border-radius: 3px 3px 0 0; cursor: pointer; }
compaction-lab .cl-col.gone { background: repeating-linear-gradient(135deg, #86aed3 0 3px, transparent 3px 7px); border-radius: 3px 3px 0 0; }
compaction-lab .cl-pair { flex: 1 1 0; min-width: 0; max-width: 3.2rem; display: flex; flex-direction: column; justify-content: flex-end; height: 100%; cursor: pointer; }
compaction-lab .cl-pair.at { outline: 2px solid var(--accent); outline-offset: 1px; }
compaction-lab .cl-pair .cl-col { flex: none; max-width: none; }
compaction-lab .cl-line { position: absolute; right: 0; left: 0; border-top: 1.5px dashed var(--muted); pointer-events: none; }
compaction-lab .cl-line span { position: absolute; right: 0; bottom: 0; padding: 0 .3rem; background: var(--surface); color: var(--muted); font-size: .75rem; line-height: 1.3; }
compaction-lab .cl-result { margin-top: 1rem; }
compaction-lab .bad { color: var(--bad); } compaction-lab .ok { color: var(--ok); }
compaction-lab .cl-list { display: grid; gap: .3rem; margin-top: .9rem; }
compaction-lab details { border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
compaction-lab details.sum { border-color: var(--accent); }
compaction-lab summary { display: flex; align-items: center; gap: .75rem; min-height: 2.5rem; padding: .3rem .75rem; cursor: pointer; font-size: .9375rem; list-style: none; }
compaction-lab summary::-webkit-details-marker { display: none; }
compaction-lab summary > :first-child { flex: 1; min-width: 0; overflow-wrap: anywhere; }
compaction-lab pre { max-height: 14rem; margin: 0; overflow: auto; border-width: 1px 0 0; border-radius: 0 0 8px 8px; white-space: pre-wrap; overflow-wrap: anywhere; font-size: .8125rem; }
@container (max-width: 560px) { compaction-lab .cl-set { grid-template-columns: minmax(0, 1fr); } compaction-lab .cl-chart { gap: 1px; } }
.clf-fixed { fill: #6d6a63; } .clf-task { fill: #d9d3c5; } .clf-old { fill: #86aed3; } .clf-tail { fill: #8fcf9b; } .clf-sum { fill: #e6c36a; }
.clf-seg { stroke: #0c0c0d; } .clf-frame { fill: none; stroke: var(--control, #6b6962); }
.clf-line { stroke: var(--text, #ebe8e1); stroke-width: 1.5; stroke-dasharray: 5 4; } .clf-ghost { opacity: .3; }`;

let WORLD = null;
const START = { at: 1800, keep: 500, summary: 'findings', cut: 'safe' };

class CompactionLab extends HTMLElement {
  async connectedCallback() {
    if (this.state) return;
    this.state = { ...START };
    this.pick = 0;
    try {
      if (!WORLD) {
        const answer = await fetch(new URL('../code/_lib/compaction.py', import.meta.url));
        if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
        WORLD = makeWorld(readData(await answer.text()));
      }
    } catch (e) {
      this.append(h('section', {}, h('p', {}, 'The task could not be loaded. Reload the page to try again.')));
      console.warn(e);
      return;
    }
    this.fields = [];
    const slide = (field, label, min, max) => {
      const shown = h('b');
      const input = h('input', { type: 'range', min, max, step: 100, oninput: () => { this.state[field] = Number(input.value); this.changed(); } });
      this.fields.push(() => { input.value = this.state[field]; shown.textContent = num(this.state[field]); });
      return h('label', {}, `${label} `, shown, ' tokens', input);
    };
    const choose = (field, label, options) => {
      const input = h('select', { onchange: () => { this.state[field] = input.value; this.changed(); } }, ...Object.entries(options).map(([value, text]) => h('option', { value }, text)));
      this.fields.push(() => { input.value = this.state[field]; });
      return h('label', {}, label, input);
    };
    this.chart = h('div', { class: 'cl-chart', 'aria-hidden': 'true' });
    this.result = h('p', { class: 'cl-result', role: 'status' });
    this.range = h('input', { type: 'range', min: 1, step: 1, oninput: (e) => { e.stopPropagation(); this.pick = Number(this.range.value) - 1; this.drawPick(); }, onchange: (e) => e.stopPropagation() });
    this.pickLabel = h('span');
    this.about = h('p', { role: 'status', style: 'margin-top:.6rem' });
    this.list = h('div', { class: 'cl-list' });
    this.append(
      h('section', { 'aria-label': 'Settings' }, h('div', { class: 'cl-set' },
        slide('at', 'Compact when a request is over', 600, WORLD.data.window),
        slide('keep', 'Keep the newest messages, up to', 0, 1200),
        choose('summary', 'The summary keeps', { findings: 'every line that starts with “Finding:”', vague: 'one vague sentence' }),
        choose('cut', 'The cut may fall', { safe: 'only before a reply of the model', anywhere: 'between any two messages' })),
      h('button', { type: 'button', class: 'btn', style: 'margin-top:1rem', onclick: () => { this.state = { ...START }; this.pick = 0; this.changed(); } }, 'Reset')),
      h('section', { 'aria-label': 'The run' }, h('h4', {}, 'Tokens in each request'), this.chart,
        h('label', { class: 'cl-pick' }, this.pickLabel, this.range), this.result),
      h('section', { 'aria-label': 'The chosen request' }, this.heading = h('h4'), this.about, this.list));
    this.changed();
  }

  get value() { return WORLD && this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.fields.forEach((f) => f());
    this.out = WORLD.run(this.state);
    const { trace, bill, read, report, error } = this.out;
    this.pick = Math.min(this.pick, trace.length - 1);
    this.range.max = trace.length;
    const { window: full } = WORLD.data;
    const tall = Math.max(full, ...trace.map((t) => t.before));
    const line = (tokens, text) => h('div', { class: 'cl-line', style: `bottom:${(tokens / tall) * 100}%` }, h('span', {}, text));
    this.pairs = trace.map((t, i) => {
      const after = t.after ?? t.before;
      return h('div', { class: 'cl-pair', onclick: () => { this.pick = i; this.drawPick(); } },
        t.before > after ? h('div', { class: 'cl-col gone', style: `height:${((t.before - after) / tall) * 100}%` }) : null,
        h('div', { class: 'cl-col', style: `height:${(after / tall) * 100}%` }));
    });
    this.chart.replaceChildren(...this.pairs, line(full, `window ${num(full)}`), this.state.at < full ? line(this.state.at, `compact over ${num(this.state.at)}`) : '');
    const summaries = bill.filter((b) => b.kind === 'summary');
    const again = read.length - new Set(read).size;
    const cost = `${plural(sum(bill.map((b) => b.input)), 'input token')}, ${num(sum(summaries.map((b) => b.input)))} of them in ${plural(summaries.length, 'summary call')}. ${plural(read.length, 'log')} read, ${again ? `${num(again)} of them for a second time or more` : 'each once'}.`;
    this.result.replaceChildren(report ? h('b', { class: 'ok' }, `Finished in ${plural(trace.length, 'request')}. `)
      : h('b', { class: 'bad' }, error ? `Request ${trace.length} was refused: ${error}. ` : `Stopped after ${trace.length} requests without a report. `), cost);
    this.drawPick();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  drawPick() {
    const t = this.out.trace[this.pick];
    this.range.value = this.pick + 1;
    this.pickLabel.textContent = `Request ${this.pick + 1} of ${this.out.trace.length}`;
    this.pairs.forEach((p, i) => p.classList.toggle('at', i === this.pick));
    this.heading.textContent = `Request ${this.pick + 1}: ${num(t.after ?? t.before)} tokens`;
    const c = t.compaction;
    this.about.textContent = c ? `Compacted just before this request: ${num(t.before)} tokens became ${num(t.after)}. The summary call read ${num(c.input)} tokens and wrote ${num(c.output)}.`
      : 'The list of messages, as it is sent. Open one to read it.';
    const part = (label, text, cls) => h('details', { class: cls, open: cls === 'sum' && Boolean(c) }, h('summary', {}, h('span', {}, label), h('span', {}, num(WORLD.count(text)))), h('pre', { tabindex: '0' }, text));
    this.list.replaceChildren(...t.list.flatMap((m) => m.content.map((b) => {
      const text = WORLD.asText(b);
      if (b.type === 'tool_result') return part(`result ${b.tool_use_id}`, text);
      if (b.type === 'tool_use') return part(`asks for the log of ${b.input.job} (${b.id})`, text);
      if (text.startsWith(WORLD.data.head)) return part('the summary', text, 'sum');
      return part(m.role === 'user' ? 'the task' : 'the model says', text);
    })));
  }
}

/* ---------- flow: compact-once ---------- */

export function compactOnce(input, world = WORLD) {
  if (!input || !world) throw Object.assign(new Error('Waiting for the box above.'), { notReady: true });
  const state = JSON.parse(input);
  const { trace, bill, report, error } = world.run(state);
  const step = trace.find((t) => t.compaction && t.after);
  if (!step) throw Object.assign(new Error('With these settings no compaction succeeds, so there is nothing to show. Press Reset in the box above.'), { notReady: true });
  const { data, fixed, messageTokens } = world;
  const c = step.compaction;
  const taskTokens = world.count(data.task);
  const base = fixed + taskTokens;
  const from = c.from.slice(1).map((m, i) => ({ id: `m${i + 1}`, tokens: messageTokens(m), kept: i + 1 >= c.cut }));
  const oldTokens = sum(from.filter((m) => !m.kept).map((m) => m.tokens));
  const n = trace.filter((t) => t.compaction).length;

  const bar = (layer, api, parts, y, note) => {
    const [x, w] = [10, api.W - 20];
    const scale = w / data.window;
    let at = x;
    for (const p of parts) {
      api.h('rect', { 'data-id': p.id, 'data-k': p.k, class: `clf-seg clf-${p.kind}${p.ghost ? ' clf-ghost' : ''}`, x: at, y, width: p.tokens * scale, height: 50 });
      at += p.tokens * scale;
    }
    api.h('rect', { 'data-id': 'frame', class: 'clf-frame', x, y: y - 2, width: w, height: 54, rx: 6 });
    api.h('line', { 'data-id': 'line', class: 'clf-line', x1: x + state.at * scale, x2: x + state.at * scale, y1: y - 8, y2: y + 58 });
    api.text('t-at', x + state.at * scale - 6, y - 14, `compact over ${num(state.at)}`, { anchor: 'end', muted: true });
    api.text('t-note', x, y + 80, note);
  };
  const start = [{ id: 'fixed', kind: 'fixed', tokens: fixed }, { id: 'task', kind: 'task', tokens: taskTokens }];
  const keyed = (tail, ghost) => from.map((m) => ({ id: m.id, kind: m.kept && tail ? 'tail' : 'old', tokens: m.tokens, ghost: ghost && !m.kept }));
  const summary = { id: 'sum', kind: 'sum', tokens: c.output, k: 'summary' };

  const saw = (layer, api) => {
    const [x, w, top, height] = [10, api.W - 20, 40, 130];
    const bw = Math.min(46, w / trace.length);
    trace.forEach((t, i) => {
      const y = (v) => (v / data.window) * height;
      const after = t.after ?? t.before;
      if (t.before > after) api.h('rect', { 'data-id': `cut-${i}`, class: 'clf-seg clf-old clf-ghost', x: x + i * bw, y: top + height - y(t.before), width: bw - 2, height: y(t.before - after) });
      api.h('rect', { 'data-id': `req-${i}`, class: 'clf-seg clf-old', x: x + i * bw, y: top + height - y(after), width: bw - 2, height: y(after) });
    });
    const ly = top + height - (state.at / data.window) * height;
    api.h('line', { 'data-id': 'line', class: 'clf-line', x1: x, x2: x + bw * trace.length, y1: ly, y2: ly });
    api.text('t-note', x, top + height + 24, `${plural(trace.length, 'request')}, ${plural(n, 'compaction')}`);
  };

  return {
    height: 220,
    steps: [
      { caption: `Request ${step.call} would be ${num(step.before)} tokens. The trigger is ${num(state.at)}.`, why: `The window is ${num(data.window)}. There is still room, and that room is needed for the summary call.`,
        render: (l, api) => bar(l, api, [...start, ...keyed(false)], 60, 'grey: system prompt and tool. white: the task. blue: messages'), data: { request: step.before, trigger: state.at } },
      { caption: c.kept ? `The newest ${num(c.kept)} tokens stay word for word. ${num(oldTokens)} tokens are old.` : `Nothing stays word for word. All ${num(oldTokens)} tokens are old.`, why: 'The cut falls just before a reply of the model, so a tool request and its result stay together.',
        ask: { q: 'The last two messages are a tool request and its result. May the cut fall between them?', choices: ['Yes, the result is newer', 'No'], accept: 'No', reveal: 'No. A result without its request breaks the pairing rule, and the API refuses the list.' },
        render: (l, api) => bar(l, api, [...start, ...keyed(true)], 60, 'green stays. blue will be summarised'), data: { keep: state.keep, kept: c.kept, old: oldTokens } },
      { caption: `A separate call reads the old part and writes ${num(c.output)} tokens.`, why: `This call is billed too: ${num(c.input)} tokens in, with the system prompt and the tool. Here a rule writes the summary, not a model.`,
        render: (l, api) => bar(l, api, [...start, ...keyed(true, true)], 60, `summary: ${num(c.output)} tokens`), data: { summary: c.text } },
      { caption: `The new list: the task, the summary, the newest messages. ${num(step.after)} tokens.`, why: 'The agent carries on from this list. For the model, nothing else ever happened.',
        ask: { q: `System prompt, tool and task are ${num(base)} tokens, the summary is ${num(c.output)} and ${num(c.kept)} stay. How many tokens is the next request?`, kind: 'number', accept: step.after, tolerance: 5, reveal: `${num(base)} + ${num(c.output)} + ${num(c.kept)} = ${num(step.after)}.` },
        render: (l, api) => bar(l, api, [...start, summary, ...keyed(true).filter((p) => p.kind === 'tail')], 60, 'yellow: the summary'), data: { summary: c.text, request: step.after } },
      { caption: report ? 'The whole run: up, down, and on to the report.' : error ? 'The whole run. It ended with a refused request.' : 'The whole run. It never reached the report.', why: `${num(sum(bill.map((b) => b.input)))} input tokens in all, summary calls included.`, render: saw, data: { requests: trace.map((t) => t.after ?? t.before) } },
    ],
  };
}

/* ---------- start ---------- */

if (typeof document !== 'undefined') {
  if (!document.getElementById('compaction-lab-css')) document.head.append(h('style', { id: 'compaction-lab-css' }, CSS));
  if (!customElements.get('compaction-lab')) customElements.define('compaction-lab', CompactionLab);
  window.LA.flows.register('compact-once', compactOnce);
}
