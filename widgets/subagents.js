// "Subagents": the <subagent-lab> and the flow "one-helper".
// Texts, logs and token counts are read from code/_lib/subagents.py, compaction.py and text_tokens.py, the files the Python
// cells use. The first part is the JavaScript twin of subagents.py: a rule-based stand-in for the model, and the loop that
// runs it for the main agent and for every helper. No model runs here.

/* ---------- counting, as in text_tokens.py ---------- */

/** The JSON between json.loads(r''' and ''') in a Python file. */
export const readData = (py) => JSON.parse(py.slice(py.indexOf("json.loads(r'''") + 15, py.indexOf("''')")));

export function makeCounter(chunks) {
  const table = new Map(chunks.words.split(' ').map((w) => [` ${w}`, 1]));
  ['one', 'two', 'three'].forEach((name, i) => chunks[name].forEach((c) => table.set(c, i + 1)));
  const end = "(?:'(?:[sStTmMdD]|[rR][eE]|[vV][eE]|[lL][lL]))?";
  const chunk = new RegExp(`[^\\r\\nA-Za-z0-9]?[A-Z]*[a-z]+${end}|[^\\r\\nA-Za-z0-9]?[A-Z]+[a-z]*${end}|[0-9]{1,3}| ?[^\\sA-Za-z0-9]+[\\r\\n/]*|\\s*[\\r\\n]+|\\s+(?!\\S)|\\s+`, 'g');
  return (text) => sum((text.match(chunk) ?? []).map((c) => (/^\d+$/.test(c) ? 1 : table.get(c) ?? Math.ceil(c.length / 4))));
}

/** The text Python's json.dumps gives. */
export function dumps(v) {
  if (Array.isArray(v)) return `[${v.map(dumps).join(', ')}]`;
  if (v && typeof v === 'object') return `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${dumps(x)}`).join(', ')}}`;
  return JSON.stringify(v);
}
const sum = (list) => list.reduce((a, b) => a + b, 0);
const nn = (n) => String(n).padStart(2, '0');

/* ---------- the run, as in subagents.py ---------- */

export function makeWorld(sub, compaction, chunks) {
  const count = makeCounter(chunks);
  const logs = new Map(compaction.jobs.map((j) => {
    const at = `2026-12-25T${j.hour}`;
    return [j.job, [`${at}:00:01Z INFO  job=${j.job} started`,
      ...Array.from({ length: j.steps }, (_, i) => `${at}:${nn(i + 1)}:00Z INFO  job=${j.job} step=${i + 1} rows=${j.rows} status=ok`),
      `${at}:${nn(j.steps + 1)}:00Z ${j.end.startsWith('failed') ? 'ERROR' : 'INFO '} job=${j.job} ${j.end}`].join('\n')];
  }));
  const readLog = compaction.tool;
  const asText = (b) => (b.type === 'tool_use' ? dumps({ name: b.name, input: b.input }) : b.type === 'tool_result' ? b.content : b.text);
  const user = (text) => ({ role: 'user', content: [{ type: 'text', text }] });
  const lastText = (messages) => messages.at(-1).content[0].text;
  const mainSystem = (brief, perHelper, atOnce) => sub.main + (perHelper > 1 ? sub.group.replace('{n}', perHelper) : '')
    + (atOnce ? sub.at_once : '') + (brief ? sub.words + brief : '');
  const size = (system, tools, messages) => count(system) + sum(tools.map((t) => count(dumps(t))))
    + sum(messages.flatMap((m) => m.content).map((b) => count(asText(b))));

  const finding = (log, limit) => {
    const [, job, end] = log.match(/job=(\S+) ((?:failed|ok): .*)$/);
    const rows = Number(log.match(/rows=(\d+)/)[1]);
    return `Finding: ${job} ${end}.${limit && end.startsWith('ok') && rows < limit ? ` Flagged: only ${rows} rows per step.` : ''}`;
  };

  /** One call to the model. Everything it knows is in its three arguments. */
  function standIn(system, tools, messages) {
    const task = messages[0].content[0].text;
    const jobs = [...logs.keys()].filter((job) => task.includes(job)).sort((a, b) => task.indexOf(a) - task.indexOf(b));
    const rule = task.match(/fewer than (\d+) rows/);
    const limit = rule ? Number(rule[1]) : null;
    const [asked, toolOf, lines, read] = [[], new Map(), [], []];
    let fresh = [];
    for (const m of messages) {
      fresh = [];
      for (const b of m.content) {
        if (b.type === 'tool_use') {
          toolOf.set(b.id, b);
          asked.push(...[...logs.keys()].filter((job) => dumps(b.input).includes(job)));
        } else if (b.type === 'tool_result') {
          const { name } = toolOf.get(b.tool_use_id);
          if (b.is_error) fresh.push(`I could not do ${name}: ${b.content}`);
          else if (name === 'read_log') { read.push(b.content); fresh.push(finding(b.content, limit)); } else fresh.push(...b.content.split('\n').filter((l) => l.startsWith('Finding: ')));
        }
      }
      lines.push(...fresh);
    }
    const todo = jobs.filter((job) => !asked.includes(job));
    if (!todo.length) {
      return { role: 'assistant', content: [{ type: 'text', text: [...(system.includes('every job') ? [sub.done] : []), ...lines, ...(task.includes('Quote the log') ? read : [])].join('\n') }] };
    }
    const reads = tools[0].name === 'read_log';
    const words = system.split(sub.words)[1] ?? '';
    const step = Number(system.match(/Give each helper (\d+)/)?.[1] ?? 1);
    const groups = [];
    for (let i = 0; i < todo.length; i += step) groups.push(todo.slice(i, i + step));
    const content = reads && fresh.length ? [{ type: 'text', text: fresh.join('\n') }] : [];
    for (const names of system.includes('at once') ? groups : groups.slice(0, 1)) {
      content.push({ type: 'tool_use', id: `toolu_${nn(asked.length + content.length + 1)}`, name: tools[0].name, input: reads ? { job: names[0] } : { task: words.replaceAll('{jobs}', names.join(', ')) } });
    }
    return { role: 'assistant', content };
  }

  /** The whole job with the reader's settings. */
  function run({ who = 'helpers', perHelper = 1, rule = true, quote = false, atOnce = false }) {
    const calls = [];
    const helpers = [];
    const agent = (window, system, tools, first, runTool) => {
      let messages = first;
      for (let i = 0; i < 30; i++) {
        const input = size(system, tools, messages);
        const reply = standIn(system, tools, messages);
        messages = [...messages, reply];
        calls.push({ window, input, output: sum(reply.content.map((b) => count(asText(b)))) });
        const asks = reply.content.filter((b) => b.type === 'tool_use');
        if (!asks.length) break;
        messages = [...messages, { role: 'user', content: asks.map((b) => ({ type: 'tool_result', tool_use_id: b.id, content: runTool(b) })) }];
      }
      return messages;
    };
    const read = (b) => logs.get(b.input.job);
    const delegate = (b) => {
      const window = `helper ${helpers.length + 1}`;
      const h = { window };
      helpers.push(h);
      h.messages = agent(window, sub.helper, [readLog], [user(b.input.task)], read);
      h.report = lastText(h.messages);
      return h.report;
    };
    const brief = sub.brief + (rule ? sub.rule : '') + (quote ? sub.quote : '');
    const alone = who === 'alone';
    const messages = agent('main', mainSystem(alone ? null : brief, alone ? 1 : perHelper, atOnce), [alone ? readLog : sub.delegate], [user(sub.task)], alone ? read : delegate);
    const sizes = (window) => calls.filter((c) => c.window === window).map((c) => c.input);
    helpers.forEach((h) => { h.sizes = sizes(h.window); });
    return { calls, helpers, messages, report: lastText(messages), main: sizes('main'), largest: Math.max(0, ...helpers.map((h) => Math.max(...h.sizes))), all: sum(calls.map((c) => c.input)) };
  }
  return { sub, run, count, asText, logs };
}

/* ---------- <subagent-lab> ---------- */

const num = (n) => Math.round(n).toLocaleString('en-US');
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
.part > subagent-lab { max-width: var(--wide); clear: right; }
subagent-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
subagent-lab section { padding: var(--box); }
subagent-lab section + section { border-top: 1px solid var(--line); }
subagent-lab p { margin: 0; line-height: 1.6; }
.part subagent-lab h4 { margin: 0 0 .75rem; }
subagent-lab .sl-set { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem 2rem; }
subagent-lab .sl-set label { display: block; line-height: 1.5; }
subagent-lab input[type=range] { width: 100%; min-height: 2rem; accent-color: var(--accent); }
subagent-lab select { width: 100%; margin-top: .3rem; }
subagent-lab .sl-bars { display: grid; gap: .45rem; }
subagent-lab .sl-row { display: grid; grid-template-columns: 6rem minmax(0, 1fr) 3.5rem; align-items: center; gap: .75rem; font-size: .9375rem; }
subagent-lab .sl-row > :last-child { text-align: right; font-variant-numeric: tabular-nums; }
subagent-lab .sl-track { height: 1.1rem; border-radius: 3px; background: var(--bg); }
subagent-lab .sl-bar { display: block; height: 100%; border-radius: 3px; background: #86aed3; }
subagent-lab .sl-row.main { padding-bottom: .45rem; }
subagent-lab .sl-row.main .sl-bar { height: 100%; background: #8fcf9b; }
subagent-lab .sl-row.main .sl-track { height: 1.8rem; }
subagent-lab .sl-note { margin-top: 1rem; }
subagent-lab details { margin-top: .4rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
subagent-lab summary { min-height: 2.5rem; padding: .5rem .75rem; cursor: pointer; font-size: .9375rem; }
subagent-lab pre { max-height: 15rem; margin: 0; overflow: auto; border-width: 1px 0 0; border-radius: 0 0 8px 8px; white-space: pre-wrap; overflow-wrap: anywhere; font-size: .8125rem; }
subagent-lab .bad { color: var(--bad); } subagent-lab .ok { color: var(--ok); }
@container (max-width: 560px) { subagent-lab .sl-set { grid-template-columns: minmax(0, 1fr); } subagent-lab .sl-row { grid-template-columns: 4.6rem minmax(0, 1fr) 3rem; gap: .5rem; } }
.slf-frame { fill: none; stroke: var(--control, #6b6962); } .slf-main { fill: #8fcf9b; } .slf-help { fill: #86aed3; } .slf-line { fill: #e6c36a; } .slf-gone { opacity: .22; }`;

let WORLD = null;
const START = { who: 'helpers', perHelper: 1, rule: true, quote: false };
const fetchData = async (name) => {
  const answer = await fetch(new URL(`../code/_lib/${name}.py`, import.meta.url));
  if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
  return readData(await answer.text());
};

class SubagentLab extends HTMLElement {
  async connectedCallback() {
    if (this.state) return;
    this.state = { ...START };
    try {
      WORLD ??= makeWorld(...await Promise.all(['subagents', 'compaction', 'text_tokens'].map(fetchData)));
    } catch (e) {
      this.append(h('section', {}, h('p', {}, 'The task could not be loaded. Reload the page to try again.')));
      console.warn(e);
      return;
    }
    this.fields = [];
    const choose = (field, label, options) => {
      const input = h('select', { onchange: () => { this.state[field] = JSON.parse(input.value); this.changed(); } }, ...options.map(([value, text]) => h('option', { value: JSON.stringify(value) }, text)));
      this.fields.push(() => { input.value = JSON.stringify(this.state[field]); input.disabled = field !== 'who' && this.state.who === 'alone'; });
      return h('label', {}, label, input);
    };
    const shown = h('b');
    const slider = h('input', { type: 'range', min: 1, max: 10, step: 1, oninput: () => { this.state.perHelper = Number(slider.value); this.changed(); } });
    this.fields.push(() => { slider.value = this.state.perHelper; shown.textContent = this.state.perHelper; slider.disabled = this.state.who === 'alone'; });
    this.bars = h('div', { class: 'sl-bars' });
    this.sums = h('p', { class: 'sl-note', role: 'status' });
    this.verdict = h('p', { role: 'status' });
    this.texts = h('div');
    this.append(
      h('section', { 'aria-label': 'Settings' }, h('div', { class: 'sl-set' },
        choose('who', 'Who reads the logs', [['helpers', 'helpers, through delegate'], ['alone', 'the main agent alone']]),
        h('label', {}, 'Logs per helper ', shown, slider),
        choose('quote', 'Each helper replies with', [[false, 'one line per job'], [true, 'one line, and the log quoted']]),
        choose('rule', 'The user’s rule about 100 rows', [[true, 'is in the brief'], [false, 'was left out of the brief']])),
      h('button', { type: 'button', class: 'btn', style: 'margin-top:1rem', onclick: () => { this.state = { ...START }; this.changed(); } }, 'Reset')),
      h('section', { 'aria-label': 'Window sizes' }, h('h4', {}, 'The largest request of each window, in tokens'), this.bars, this.sums),
      h('section', { 'aria-label': 'The report' }, h('h4', {}, 'What the user gets'), this.verdict, this.texts));
    this.changed();
  }

  get value() { return WORLD && this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.fields.forEach((f) => f());
    const out = WORLD.run(this.state);
    const alone = WORLD.run({ who: 'alone' });
    const main = Math.max(...out.main);
    const top = Math.max(4200, main, out.largest);
    const row = (name, tokens, cls = '') => h('div', { class: `sl-row ${cls}` }, h('span', {}, name), h('span', { class: 'sl-track', 'aria-hidden': 'true' }, h('span', { class: 'sl-bar', style: `width:${(tokens / top) * 100}%` })), h('span', {}, num(tokens)));
    this.bars.replaceChildren(row('main agent', main, 'main'), ...out.helpers.map((x) => row(x.window, Math.max(...x.sizes))));
    const single = Math.max(...alone.main);
    const change = Math.round((1 - main / single) * 100);
    this.sums.textContent = `${num(out.all)} input tokens in ${out.calls.length} requests, all windows together. ${this.state.who === 'alone' ? 'Nothing is handed over.'
      : `The main window is ${change >= 0 ? `${change}% smaller` : `${-change}% larger`} than for an agent alone (${num(single)}).`}`;
    const same = out.report === alone.report;
    this.verdict.replaceChildren(same ? h('b', { class: 'ok' }, 'Complete. ') : h('b', { class: 'bad' }, 'Not complete. '),
      same ? 'The failures, and the one job that ended ok with too few rows.' : 'refund-match is reported as ok. It had only 75 rows per step, and the user asked to flag that. No error was shown.');
    const part = (label, text) => h('details', {}, h('summary', {}, `${label} · ${num(WORLD.count(text))} tokens`), h('pre', { tabindex: '0' }, text));
    const first = out.helpers[0];
    this.texts.replaceChildren(part('The final report', out.report), ...(first ? [part('The brief of helper 1', first.messages[0].content[0].text), part('What helper 1 sent back', first.report)] : []));
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: one-helper ---------- */

export function oneHelper(input, world = WORLD) {
  if (!input || !world) throw Object.assign(new Error('Waiting for the box above.'), { notReady: true });
  const state = JSON.parse(input);
  if (state.who === 'alone') throw Object.assign(new Error('The main agent works alone, so nothing is handed over. Choose helpers in the box above.'), { notReady: true });
  const out = world.run(state);
  const [helper] = out.helpers;
  const ask = world.asText(out.messages[1].content[0]);
  const askTokens = world.count(ask);
  const reportTokens = world.count(helper.report);
  const before = out.main[0];
  const [start, end] = [helper.sizes[0], helper.sizes.at(-1)];
  const after = before + askTokens + reportTokens;
  const jobs = helper.messages[0].content[0].text.match(/Read the log of (.*?)\./)[1];
  const many = jobs.includes(',');
  const top = Math.max(600, end, after);

  // Two windows as columns that fill from the bottom. parts: [id, class, tokens, label, key]
  const draw = (main, right, { gone = false, note } = {}) => (layer, api) => {
    const w = api.narrow ? 132 : 190;
    const [x1, x2] = api.narrow ? [14, 214] : [110, 420];
    const [y, height] = [44, 230];
    const column = (x, title, parts, dim) => {
      api.text(`t-${title}`, x + w / 2, 28, title, { anchor: 'middle', dim });
      api.h('rect', { 'data-id': `f-${title}`, class: `slf-frame${dim ? ' slf-gone' : ''}`, x, y, width: w, height, rx: 8 });
      let at = y + height;
      for (const [id, cls, tokens, label, key] of parts) {
        const tall = Math.max(5, (tokens / top) * height);
        at -= tall;
        api.h('rect', { 'data-id': id, 'data-k': key, class: `slf-${cls}${dim && id !== 'back' ? ' slf-gone' : ''}`, x: x + 4, y: at, width: w - 8, height: tall - 1, rx: 2 });
        if (tall > 17 && label) api.h('text', { 'data-id': `l-${id}`, x: x + w / 2, y: at + tall / 2 + 4, 'text-anchor': 'middle', 'font-size': api.narrow ? 11 : 13, style: 'fill:#0c0c0d', opacity: dim ? 0.3 : 1 }, label);
      }
    };
    column(x1, 'main agent', main, false);
    column(x2, 'helper 1', right, gone);
    if (note) api.text('note', 14, y + height + 28, note, { muted: true });
  };
  const base = ['m0', 'main', before, 'task, tool'];
  const request = ['ask', 'line', askTokens, 'the request', 'request'];
  const brief = ['h0', 'help', start, 'brief, tool', 'brief'];
  const reading = ['h1', 'help', end - start, many ? 'the logs' : 'the log'];
  const steps = [
    { caption: `The main agent has ${num(before)} tokens: system prompt, one tool, the task.`, why: 'It has no tool that reads logs. It can only ask for help.', render: draw([base], [], { note: 'the helper does not exist yet' }), data: { main: before } },
    { caption: `It asks for the tool delegate. The request is ${num(askTokens)} tokens.`, why: 'In a real product the model writes this text. Here the stand-in copies it from its system prompt.', render: draw([base, request], [], { note: `the brief is about ${many ? 'several jobs' : jobs}` }), data: { request: ask } },
    { caption: `Your program starts a helper with an empty list. First request: ${num(start)} tokens.`, why: 'Its own system prompt, its own tool, and the brief. The user’s message is not there.',
      ask: { q: 'Can the helper read what the user wrote to the main agent?', choices: ['Yes', 'No'], accept: 'No', reveal: 'No. It has only the brief. A rule that is not in the brief does not exist for the helper.' },
      render: draw([base, request], [brief]), data: { brief: helper.messages[0].content[0].text } },
    { caption: `The helper reads ${many ? 'its logs' : 'the log'}. Its window grows to ${num(end)} tokens.`, why: 'The main agent’s window does not move.', render: draw([base, request], [brief, reading]), data: { helper: end, main: before + askTokens } },
    { caption: `Only its last message goes back: ${num(reportTokens)} tokens. The rest is thrown away.`, why: state.quote ? 'This helper quotes what it read, so the log comes back after all.' : 'The report becomes the result of the tool request.',
      ask: { q: `The main list was ${num(before)}, and the request ${num(askTokens)}. The report is ${num(reportTokens)}. How large is the next request of the main agent?`, kind: 'number', accept: after, tolerance: 5, reveal: `${num(before)} + ${num(askTokens)} + ${num(reportTokens)} = ${num(after)}.` },
      render: draw([base, request, ['back', 'line', reportTokens, 'the report', 'report']], [brief, reading], { gone: true }), data: { report: helper.report, main: after } },
  ];
  if (out.helpers.length > 1) {
    steps.push({ caption: `After ${out.helpers.length} helpers the main window is ${num(Math.max(...out.main))} tokens.`, why: `All windows together were sent ${num(out.all)} input tokens.`,
      render: (layer, api) => {
        const [x, w, rh] = [api.narrow ? 74 : 110, api.W - (api.narrow ? 130 : 200), 21];
        const most = Math.max(...out.main, out.largest);
        [['main', Math.max(...out.main), 'main'], ...out.helpers.map((p) => [p.window, Math.max(...p.sizes), 'help'])].forEach(([name, tokens, cls], i) => {
          api.text(`n-${i}`, x - 8, 27 + i * rh, name, { anchor: 'end', size: 12 });
          api.h('rect', { 'data-id': `b-${i}`, class: `slf-${cls}`, x, y: 15 + i * rh, width: (tokens / most) * w, height: rh - 6, rx: 2 });
          api.text(`v-${i}`, x + (tokens / most) * w + 6, 27 + i * rh, num(tokens), { size: 12 });
        });
      }, data: { main: Math.max(...out.main), 'all input': out.all } });
  }
  return { height: 300, steps };
}

/* ---------- start ---------- */

if (typeof document !== 'undefined') {
  if (!document.getElementById('subagent-lab-css')) document.head.append(h('style', { id: 'subagent-lab-css' }, CSS));
  if (!customElements.get('subagent-lab')) customElements.define('subagent-lab', SubagentLab);
  window.LA.flows.register('one-helper', oneHelper);
}
