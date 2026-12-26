// "One prompt, end to end": the <prompt-trace> and the flow "one-prompt".
// The trace, the stand-in and the counting are copied from code/_lib/prompt_trace.py. If that file changes, change this
// copy too. It is a STAND-IN trace: no model runs, and it is not a recording of Codex or Claude Code.

/* ---------- the trace, as in prompt_trace.py ---------- */

const TOOLS = [
  { type: 'function', name: 'shell', description: 'Runs a command in the project folder and returns its output.',
    parameters: { type: 'object', properties: { command: { type: 'string', description: 'The command to run' } }, required: ['command'] } },
  { type: 'function', name: 'edit_file', description: 'Replaces one piece of text in a file. The old text must occur exactly once.',
    parameters: { type: 'object', properties: { path: { type: 'string' }, old: { type: 'string' }, new: { type: 'string' } }, required: ['path', 'old', 'new'] } },
];
const START_FILES = {
  'AGENTS.md': '- Run `python test_late_fee.py` after every change.\n- Do not edit the tests.',
  'late_fee.py': 'def late_fee(days):\n    return days * 2\n',
};
const PROMPT = 'The late fee test fails. Fix it.';

const message = (role, text) => ({ type: 'message', role, text });

const opening = () => [
  { type: 'tools', tools: TOOLS },
  { type: 'instructions', text: "(the model's instructions file, not printed here)", chars: 7589 },
  message('developer', '<permissions instructions>\nYou may write files in /work/shop. The network is off. Ask before you run a command that needs more.\n</permissions instructions>'),
  message('user', `# AGENTS.md instructions for /work/shop\n\n<INSTRUCTIONS>\n${START_FILES['AGENTS.md']}\n</INSTRUCTIONS>`),
  message('user', '<environment_context>\n  <cwd>/work/shop</cwd>\n  <shell>zsh</shell>\n</environment_context>'),
  message('user', PROMPT),
];

/** Python runs the file. Here the one line that can occur is read: days * 2, with or without a cap. */
function runTest(files) {
  const cap = files['late_fee.py'].match(/return min\(days \* 2, (\d+)\)/);
  for (const [days, fee] of [[3, 6], [9, 10]]) {
    const got = Math.min(days * 2, cap ? Number(cap[1]) : Infinity);
    if (got !== fee) return `FAILED: late_fee(${days}) should be ${fee}, got ${got}`;
  }
  return '1 test passed';
}

function runTool(files, call) {
  const args = JSON.parse(call.arguments);
  if (call.name === 'shell') return args.command.startsWith('cat ') ? files[args.command.slice(4)] : runTest(files);
  files[args.path] = files[args.path].replace(args.old, args.new);
  return `Edited ${args.path}.`;
}

const ask = (n, name, args) => ({ type: 'function_call', call_id: `call_${n}`, name, arguments: dumps(args) });

function standIn(items, careless) {
  const n = items.filter((i) => i.type === 'function_call_output').length + 1;
  if (n === 1) return [ask(n, 'shell', { command: 'python test_late_fee.py' })];
  if (n === 2) return [ask(n, 'shell', { command: 'cat late_fee.py' })];
  if (n === 3) return [ask(n, 'edit_file', { path: 'late_fee.py', old: 'return days * 2', new: `return min(days * 2, ${careless ? 100 : 10})` })];
  if (n === 4 && !careless) return [ask(n, 'shell', { command: 'python test_late_fee.py' })];
  return [message('assistant', 'I capped the late fee in late_fee.py. The test passes now.')];
}

function runAgent(careless) {
  const files = { ...START_FILES };
  const start = opening();
  const steps = [];
  let items = start;
  for (let turn = 0; turn < 10; turn++) {
    const reply = standIn(items, careless);
    const results = reply.filter((i) => i.type === 'function_call').map((i) => ({ type: 'function_call_output', call_id: i.call_id, output: runTool(files, i) }));
    steps.push({ reply, results });
    items = [...items, ...reply, ...results];
    if (!results.length) break;
  }
  return { opening: start, steps, files };
}

/* ---------- measuring ---------- */

/** json.dumps: a space after each comma and colon. */
function dumps(v) {
  if (Array.isArray(v)) return `[${v.map(dumps).join(', ')}]`;
  if (v && typeof v === 'object') return `{${Object.entries(v).map(([k, x]) => `${dumps(k)}: ${dumps(x)}`).join(', ')}}`;
  return JSON.stringify(v);
}
const tokens = (items) => items.reduce((sum, i) => sum + Math.ceil((i.chars ?? dumps(i).length) / 4), 0);

function shared(old, now) {
  let same = 0;
  while (same < Math.min(old.length, now.length) && dumps(old[same]) === dumps(now[same])) same += 1;
  return now.slice(0, same);
}

function wrote(item) {
  if (item.type === 'tools' || item.type === 'instructions') return 'harness';
  if (item.type === 'function_call_output') return 'tool';
  if (item.type === 'function_call' || item.role === 'assistant') return 'model';
  if (item.text.startsWith('# AGENTS.md instructions')) return 'project';
  if (item.role === 'developer' || item.text.startsWith('<environment_context>')) return 'harness';
  return 'person';
}

const request = (run, k) => [...run.opening, ...run.steps.slice(0, k - 1).flatMap((s) => [...s.reply, ...s.results])];

function ledger(sent) {
  let previous = [];
  return sent.map((items) => {
    const total = tokens(items);
    const read = tokens(shared(previous, items));
    previous = items;
    return [total, read, total - read];
  });
}

/** Everything that follows from the reader's choices. */
function trace({ tools, test }) {
  const run = runAgent(test === 'skipped');
  const sent = run.steps.map((_, i) => {
    const items = request(run, i + 1);
    return tools === 'mixed' && i >= 2 ? [{ ...items[0], tools: [...items[0].tools].reverse() }, ...items.slice(1)] : items;
  });
  let tests = 0;
  for (const { reply } of run.steps) {
    for (const call of reply) {
      if (call.name === 'edit_file') tests = 0;
      else if (call.arguments?.includes('python test_')) tests += 1;
    }
  }
  return { run, sent, rows: ledger(sent), tests, real: runTest(run.files) };
}

export { dumps, ledger, request, runAgent, shared, tokens, trace, wrote };

/* ---------- small helpers ---------- */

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
const num = (n) => n.toLocaleString('en-US');
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const AUTHORS = { harness: 'the harness', project: 'the project', person: 'the person', model: 'the model', tool: 'the tools' };

function about(item) {
  if (item.type === 'tools') return `tool definitions: ${item.tools.map((t) => t.name).join(', ')}`;
  if (item.type === 'instructions') return "the model's instructions";
  if (item.type === 'function_call') {
    const args = JSON.parse(item.arguments);
    return args.command ? `asks: ${args.command}` : `asks: edit ${args.path}`;
  }
  return (item.text ?? item.output).split('\n')[0];
}
function whole(item) {
  if (item.type === 'tools') return JSON.stringify(item.tools, null, 2);
  if (item.type === 'instructions') return 'One text for each model, 7,589 bytes here. We use its size and do not print it.';
  if (item.type === 'function_call') return `${item.name} ${item.arguments}`;
  return item.text ?? item.output;
}
const roleOf = (item) => item.role ?? { tools: 'tools', instructions: 'instructions', function_call: 'tool call', function_call_output: 'tool result' }[item.type];

/* ---------- <prompt-trace> ---------- */

const CSS = `
.part > prompt-trace { max-width: var(--wide); clear: right; }
prompt-trace { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
prompt-trace p { margin: 0; }
prompt-trace section { padding: var(--box); }
prompt-trace section + section { border-top: 1px solid var(--line); }
prompt-trace .pt-groups { display: flex; flex-wrap: wrap; gap: 1rem 2rem; }
prompt-trace .pt-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
prompt-trace .pt-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
prompt-trace .btn[aria-pressed=true] { border-color: var(--accent); color: var(--accent); }
prompt-trace .pt-sum { font-weight: 600; line-height: 1.6; }
prompt-trace .pt-bar { display: flex; height: 1.1rem; margin: .6rem 0; border: 1px solid var(--line); border-radius: 4px; overflow: hidden; }
prompt-trace .pt-bar i { display: block; }
prompt-trace .pt-bar .read { background: var(--muted); opacity: .4; }
prompt-trace .pt-bar .new { min-width: 3px; background: var(--accent); }
prompt-trace .pt-note { color: var(--muted); font-size: .875rem; line-height: 1.6; }
prompt-trace ol { margin: .9rem 0 0; padding: 0; list-style: none; }
prompt-trace li { margin: 0; border-top: 1px solid var(--line); }
prompt-trace li.new { box-shadow: inset 3px 0 var(--accent); }
prompt-trace summary { display: grid; grid-template-columns: 6.5rem 7rem minmax(0, 1fr) 4rem 2.5rem; gap: .2rem .75rem; align-items: baseline; padding: .55rem .75rem; cursor: pointer; line-height: 1.45; }
prompt-trace summary::-webkit-details-marker { display: none; }
prompt-trace .pt-role { color: var(--muted); font: 400 .8125rem/1.45 var(--mono); }
prompt-trace .pt-text { min-width: 0; overflow-wrap: anywhere; font-size: .9375rem; }
prompt-trace .pt-n { text-align: right; font-variant-numeric: tabular-nums; }
prompt-trace .pt-new { color: var(--accent); font-size: .8125rem; }
prompt-trace pre { margin: 0 .75rem .75rem; background: var(--bg); overflow-x: auto; white-space: pre-wrap; overflow-wrap: anywhere; }
prompt-trace .ok { color: var(--ok); }
prompt-trace .bad { color: var(--bad); }
@container (max-width: 620px) {
  prompt-trace summary { grid-template-columns: minmax(0, 1fr) auto auto; }
  prompt-trace .pt-role { grid-column: 1; grid-row: 2; }
  prompt-trace .pt-text { grid-column: 1 / -1; grid-row: 3; }
}
.pt-fread { fill: var(--muted); opacity: .4; }
.pt-fnew { fill: var(--accent); }
.pt-fframe { fill: none; stroke: var(--line); }
.ft.pt-bad { fill: var(--bad); } .ft.pt-ok { fill: var(--ok); }`;
if (!document.getElementById('prompt-trace-css')) document.head.append(h('style', { id: 'prompt-trace-css' }, CSS));

class PromptTrace extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { k: 1, tools: 'same', test: 'kept' };
    this.picks = [];
    const group = (label, field, options) => {
      const buttons = Object.entries(options).map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => this.pick(field, value) }, text);
        this.picks.push([b, field, value]);
        return b;
      });
      return h('div', {}, h('span', { class: 'pt-label' }, label), h('div', { class: 'pt-buttons', role: 'group', 'aria-label': label }, ...buttons));
    };
    this.steps = h('div', { class: 'pt-buttons', role: 'group', 'aria-label': 'Request' });
    this.sum = h('p', { class: 'pt-sum', role: 'status' });
    this.bar = h('div', { class: 'pt-bar', 'aria-hidden': 'true' });
    this.who = h('p', { class: 'pt-note' });
    this.list = h('ol', { 'aria-label': 'What the model reads, in order' });
    this.end = h('p', { style: 'line-height:1.6' });
    this.append(
      h('section', { 'aria-label': 'Choose' },
        h('div', { class: 'pt-groups' },
          h('div', {}, h('span', { class: 'pt-label' }, 'Request'), this.steps),
          group('Tool definitions', 'tools', { same: 'always in the same order', mixed: 'the tools change order at request 3' }),
          group('Last test run', 'test', { kept: 'the agent runs it', skipped: 'the agent skips it' }))),
      h('section', { 'aria-label': 'What the model reads' },
        this.sum, this.bar, this.who,
        h('p', { class: 'pt-note' }, 'A line at the left marks what is new. Open an item to read it. A stand-in trace, not a recording.'),
        this.list),
      h('section', { 'aria-label': 'How the turn ends' }, this.end));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  pick(field, value) {
    this.state[field] = value;
    this.state.k = Math.min(this.state.k, trace(this.state).sent.length);
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { k } = this.state;
    const { run, sent, rows, tests, real } = trace(this.state);
    for (const [b, field, value] of this.picks) b.setAttribute('aria-pressed', String(this.state[field] === value));
    // The buttons are kept, so the one with the focus stays where it is.
    while (this.steps.children.length > sent.length) this.steps.lastElementChild.remove();
    while (this.steps.children.length < sent.length) {
      const n = this.steps.children.length + 1;
      this.steps.append(h('button', { type: 'button', class: 'btn', 'aria-label': `Request ${n}`, onclick: () => this.pick('k', n) }, String(n)));
    }
    [...this.steps.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === k)));

    const items = sent[k - 1];
    const [total, read, fresh] = rows[k - 1];
    const old = k > 1 ? shared(sent[k - 2], items).length : 0;
    this.sum.textContent = `Request ${k} of ${sent.length}: ${num(total)} tokens. From the cache ${num(read)}, new ${num(fresh)}.`;
    this.bar.replaceChildren(h('i', { class: 'read', style: `width:${(100 * read) / total}%` }), h('i', { class: 'new', style: `width:${(100 * fresh) / total}%` }));
    const by = {};
    for (const item of items) by[wrote(item)] = (by[wrote(item)] ?? 0) + tokens([item]);
    this.who.textContent = `Written by: ${Object.entries(by).map(([who, n]) => `${AUTHORS[who]} ${num(n)}`).join(', ')}.`;
    this.list.replaceChildren(...items.map((item, i) => h('li', { class: i >= old ? 'new' : null },
      h('details', {},
        h('summary', {},
          h('span', {}, AUTHORS[wrote(item)]), h('span', { class: 'pt-role' }, roleOf(item)), h('span', { class: 'pt-text' }, about(item)),
          h('span', { class: 'pt-n' }, num(tokens([item]))), h('span', { class: 'pt-new' }, i >= old ? 'new' : '')),
        h('pre', {}, whole(item))))));
    const good = tests > 0;
    this.end.replaceChildren(
      `The final answer: “${run.steps.at(-1).reply[0].text}” `,
      h('span', { class: good ? 'ok' : 'bad' }, `Test runs after the edit: ${tests}.`),
      good ? '' : ` We run the test ourselves: ${real}.`);
  }
}

/* ---------- flow: one-prompt ---------- */

function onePrompt(input) {
  const state = input ? JSON.parse(input) : { tools: 'same', test: 'kept' };
  const { run, sent, rows, tests, real } = trace(state);
  const biggest = Math.max(...rows.map((r) => r[0]));

  const places = (api) => (api.narrow
    ? { you: [10, 10, 340, 40], harness: [10, 108, 340, 48], model: [10, 218, 160, 48], tools: [190, 218, 160, 48], bar: 330 }
    : { you: [10, 70, 110, 52], harness: [220, 70, 170, 52], model: [540, 14, 170, 52], tools: [540, 126, 170, 52], bar: 236 });

  /** The four parties, the ones that act marked, one arrow, and the last request as a bar. */
  const scene = ({ from, to, label, k, note, cls }) => (layer, api) => {
    const at = places(api);
    for (const [key, name] of [['you', 'you'], ['harness', 'harness'], ['model', 'model'], ['tools', 'tools']]) {
      api.box(key, ...at[key], name, { on: key === from || key === to });
    }
    const [a, b] = [at[from], at[to]];
    if (api.narrow) {
      const down = b[1] > a[1];
      const x = (from === 'you' || to === 'you') ? 180 : (at[from === 'harness' ? to : from][0] + 80);
      api.arrow('move', x, down ? a[1] + a[3] + 3 : a[1] - 3, x, down ? b[1] - 3 : b[1] + b[3] + 3, { on: true });
    } else {
      const right = b[0] > a[0];
      api.arrow('move', right ? a[0] + a[2] + 4 : a[0] - 4, a[1] + 26, right ? b[0] - 4 : b[0] + b[2] + 4, b[1] + 26, { on: true });
    }
    api.text('label', 10, at.bar - 28, cut(label, api.narrow ? 44 : 88), { k: 'label', cls });
    if (k) {
      const width = api.W - 20;
      const [total, read, fresh] = rows[k - 1];
      const w = (n) => (n / biggest) * width;
      const newW = fresh ? Math.max(w(fresh), 4) : 0;
      const readW = Math.max(w(total) - newW, 0);
      api.h('rect', { 'data-id': 'frame', class: 'pt-fframe', x: 10, y: at.bar, width, height: 22, rx: 4 });
      api.h('rect', { 'data-id': 'read', class: 'pt-fread', x: 10, y: at.bar, width: read ? readW : 0, height: 22 });
      api.h('rect', { 'data-id': 'new', class: 'pt-fnew', x: read ? 10 + readW : 10, y: at.bar, width: read ? newW : w(total), height: 22 });
      api.text('counts', 10, at.bar + 44, `request ${k}: ${num(read)} from the cache, ${num(fresh)} new`, { muted: true, k: 'counts' });
    }
    if (note) api.text('note', 10, at.bar + (k ? 68 : 6), cut(note, api.narrow ? 44 : 88), { cls, k: 'note' });
  };

  const steps = [{
    caption: 'You type one sentence. It goes to the harness, not to the model.',
    render: scene({ from: 'you', to: 'harness', label: PROMPT }), data: { prompt: PROMPT },
  }];
  run.steps.forEach(({ reply, results }, i) => {
    const k = i + 1;
    const [total, read, fresh] = rows[i];
    steps.push({
      caption: k === 1 ? `Request 1: the harness adds its own texts and your project's rules. ${num(total)} tokens.`
        : read ? `Request ${k}: everything again, plus the call and its result.`
          : `Request ${k}: the tools changed places, so nothing matches from the start.`,
      why: k === 1 ? 'Nothing is in the cache yet.' : '',
      render: scene({ from: 'harness', to: 'model', label: `${sent[i].length} items`, k }),
      data: { items: sent[i].map((item) => `${roleOf(item)}: ${cut(about(item), 60)}`), sent: total, cached: read, new: fresh },
      ask: k === 2 ? { q: 'Request 2 carries the call and its result as well. Does it repeat request 1?', kind: 'text', choices: ['yes, all of it', 'no, only the new part is sent'], accept: 'yes, all of it',
        reveal: 'The model remembers nothing. The list is sent again and grows at the end.' }
        : k === 3 && state.tools === 'mixed' ? { q: 'The two tool definitions change places now. How many tokens come from the cache?', kind: 'number', accept: read, reveal: 'None. The tools stand first, so the start is different.' } : undefined,
    });
    if (results.length) {
      steps.push({
        caption: `The model asks for a tool. The harness runs it.`,
        render: scene({ from: 'harness', to: 'tools', label: about(reply[0]), k, note: `result: ${results[0].output.trim().split('\n').at(-1).trim()}` }),
        data: { call: reply[0], result: results[0] },
      });
    }
  });
  steps.push({
    caption: tests ? 'The model answers in words. A test result after the edit backs it.' : 'The model answers in words. No test ran after the edit.',
    why: tests ? '' : `We run the test ourselves: ${real}.`,
    render: scene({ from: 'harness', to: 'you', label: run.steps.at(-1).reply[0].text, cls: tests ? 'pt-ok' : 'pt-bad' }),
    data: { answer: run.steps.at(-1).reply[0].text, tests_after_the_edit: tests },
    ask: { q: 'How many test runs came after the edit?', kind: 'number', accept: tests, reveal: tests ? 'One, and it passed. That is the proof, not the sentence.' : 'None. The sentence says the test passes, and nothing in the trace shows it.' },
  });
  return { height: 320, steps };
}

if (!customElements.get('prompt-trace')) customElements.define('prompt-trace', PromptTrace);
window.LA.flows.register('one-prompt', onePrompt);
