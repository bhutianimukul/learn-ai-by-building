// "MCP 4: Inspector, Claude Code and Codex" lesson: the <mcp-bench> and the flow "mcp-ladder".
// start() and climb() are copies of the functions with the same names in code/_lib/mcp_connect.py. If that file changes,
// change this copy too. It is a toy computer: no process starts, no model runs, and it is not the MCP Inspector.

/* ---------- copied from mcp_connect.py, mcp_kit.py and mcp_messages.py ---------- */

const DEPLOYS = { checkout: 'v412, today 09:40', billing: 'v88, 3 days ago', search: 'v230, yesterday 16:05' };
const ERRORS = { checkout: ['10:02 timeout from payments', '10:04 timeout from payments', '10:09 empty basket', '10:11 timeout from payments'], billing: [] };
const RIGHT_TOKEN = 't-123';
const FILES = ['/work/desk/server.py', '/work/desk/noisy.py'];
const PLACES = {
  shell: { label: 'you, in your shell', cwd: '/work/desk', env: { DESK_TOKEN: RIGHT_TOKEN }, passes: true },
  agent: { label: 'the coding agent', cwd: '/work/shop', env: { DESK_TOKEN: RIGHT_TOKEN }, passes: false },
};
const RUNGS = ['start', 'connect', 'list', 'call', 'model'];
const TOOLS = ['last_deploy', 'recent_errors'];
const has = (o, k) => Object.hasOwn(o, k);

/** How Python prints a string in quotes. */
function repr(s) {
  const quote = s.includes("'") && !s.includes('"') ? '"' : "'";
  return quote + s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\t/g, '\\t').replaceAll(quote, `\\${quote}`) + quote;
}

/** What the tool says: {text, failed}. */
function callTool(tool, service, token) {
  const failed = (text) => ({ text: `Error executing tool ${tool}${text ? `: ${text}` : ''}`, failed: true });
  if (tool === 'last_deploy') {
    if (token !== RIGHT_TOKEN) return failed('the deploy service refused the token.');
    if (!has(DEPLOYS, service)) return failed(`No service named ${repr(service)}. Known services: ${Object.keys(DEPLOYS).join(', ')}.`);
    return { text: DEPLOYS[service], failed: false };
  }
  if (!has(ERRORS, service)) return failed('');                       // a crash: its reason stays in the server's log
  return { text: ERRORS[service].slice(-3).join('\n') || 'no errors', failed: false };
}

/** The first broken step and what was seen there. token: the text in the entry, or '' when the entry does not name it. */
function climb({ place, file, token, tool, service }) {
  const { cwd, env, passes } = PLACES[place];
  const path = file.startsWith('/') ? file : `${cwd}/${file}`;
  if (!FILES.includes(path)) return { rung: 'start', seen: `can't open file '${path}': No such file or directory` };
  const given = token ? token.replace(/\$\{(\w+)\}/g, (whole, name) => (has(env, name) ? env[name] : whole)) : passes ? env.DESK_TOKEN : '';
  if (!given) return { rung: 'start', seen: 'DESK_TOKEN is not set' };
  if (path.endsWith('noisy.py')) return { rung: 'connect', seen: "the first line is not JSON: 'Deploy desk is starting'" };
  if (!TOOLS.includes(tool)) return { rung: 'list', seen: `${tool} is not in [${TOOLS.map(repr).join(', ')}]` };
  const { text, failed } = callTool(tool, service, given);
  if (failed) return { rung: 'call', seen: text };
  return { rung: 'model', seen: 'the server works. Look at what the model reads', result: text };
}

/* ---------- the element ---------- */

const PASSED = { start: 'the program is running', connect: 'the first line is a message', list: 'the tool is in the list', call: 'the call gave a result' };
const REPAIR = {
  start: 'The server never spoke. What you see is what it wrote to standard error.',
  connect: 'The program is running and breaks the wire. Nothing may be printed before it serves.',
  list: 'The server is healthy. The name in the request is not one it offers.',
  call: 'The tool answered, with isError true. Read the reason.',
  model: 'Steps 1 to 4 are fine. Whether a model picks this tool is another test.',
};
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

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
.part > mcp-bench { max-width: var(--wide); clear: right; }
mcp-bench { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
mcp-bench section { padding: var(--box); min-width: 0; }
mcp-bench section + section { border-top: 1px solid var(--line); }
mcp-bench p { margin: 0; line-height: 1.5; }
.part mcp-bench h4 { margin: 0 0 .5rem; }
mcp-bench .mb-form { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .75rem 1rem; margin-bottom: 1rem; }
mcp-bench .mb-form label { display: block; margin-bottom: .3rem; color: var(--muted); font-size: .875rem; }
mcp-bench .mb-form :is(input, select) { width: 100%; min-width: 0; margin: 0; }
mcp-bench .mb-note { color: var(--muted); font-size: .875rem; }
mcp-bench ol { margin: 0; padding: 0; list-style: none; }
mcp-bench li { display: grid; grid-template-columns: 7.5rem minmax(0, 1fr); gap: .25rem 1rem; margin: 0; padding: .55rem 0; line-height: 1.45; }
mcp-bench li + li { border-top: 1px solid var(--line); }
mcp-bench li span:last-child { overflow-wrap: anywhere; }
mcp-bench li.skip { color: var(--muted); }
mcp-bench li.bad span { color: var(--bad); }
mcp-bench li.ok span:first-child { color: var(--ok); }
@container (max-width: 680px) { mcp-bench .mb-form { grid-template-columns: minmax(0, 1fr); } }
@container (max-width: 440px) { mcp-bench li { grid-template-columns: minmax(0, 1fr); } }
.fb.mb-err { stroke: var(--bad); } .ft.mb-err { fill: var(--bad); }
.mb-climber { fill: var(--accent); }`;

class McpBench extends HTMLElement {
  connectedCallback() {
    if (this.controls) return;
    if (!document.getElementById('mcp-bench-css')) document.head.append(h('style', { id: 'mcp-bench-css' }, CSS));
    const uid = `mb-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own event only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.controls = {};
    const field = (name, label, control) => {
      control.id = `${uid}-${name}`;
      this.controls[name] = control;
      return h('div', {}, h('label', { for: control.id }, label), control);
    };
    const select = (options) => h('select', {}, ...options.map(([value, text]) => h('option', { value }, text ?? value)));
    this.outcome = h('section', { 'aria-label': 'The ladder', hidden: true });
    this.append(h('section', { 'aria-label': 'The start command' },
      h('div', { class: 'mb-form' },
        field('place', 'who starts it', select(Object.entries(PLACES).map(([key, p]) => [key, `${p.label} (${p.cwd})`]))),
        field('file', 'python3 …', select([['server.py'], ['/work/desk/server.py'], ['/work/desk/noisy.py']])),
        field('token', 'the entry says about DESK_TOKEN', select([['', 'nothing'], ['${DESK_TOKEN}'], ['${DESK_TOKN}', '${DESK_TOKN} (a typing mistake)']])),
        field('tool', 'tool to call', select([['last_deploy'], ['last_deploys'], ['recent_errors']])),
        field('service', 'service', h('input', { type: 'text', value: 'checkout', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', onkeydown: (e) => { if (e.key === 'Enter') this.run(); } }))),
      h('button', { type: 'button', class: 'btn primary', onclick: () => this.run() }, 'Start and climb')), this.outcome);
  }

  get value() { return this.last ? JSON.stringify(this.last) : undefined; }

  run() {
    this.last = Object.fromEntries(Object.entries(this.controls).map(([name, control]) => [name, control.value]));
    const { rung, seen, result } = climb(this.last);
    const stop = RUNGS.indexOf(rung);
    const rows = RUNGS.map((name, i) => {
      const [state, mark, text] = i < stop ? ['ok', '✓', name === 'call' ? `${PASSED.call}: ${result ?? ''}` : PASSED[name]]
        : i > stop ? ['skip', '·', 'not reached']
          : name === 'model' ? ['', '?', 'not tested here'] : ['bad', '✗', seen];
      return h('li', { class: state }, h('span', {}, `${mark} ${i + 1} ${name}`), h('span', {}, text));
    });
    this.outcome.replaceChildren(h('h4', {}, 'The ladder'), h('ol', {}, ...rows), h('p', { class: 'mb-note', role: 'status', style: 'margin-top:.75rem' },
      rung === 'model' ? REPAIR.model : `Broken at step ${stop + 1}, ${rung}. ${REPAIR[rung]}`));
    this.outcome.hidden = false;
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: mcp-ladder ---------- */

function ladder(input) {
  if (!input) throw Object.assign(new Error('Press "Start and climb" above first.'), { notReady: true });
  const run = JSON.parse(input);
  const { rung, seen, result } = climb(run);
  const stop = RUNGS.indexOf(rung);
  const place = PLACES[run.place];
  const command = `python3 ${run.file}`;
  const sends = { start: command, connect: 'server/discover', list: 'tools/list', call: `tools/call ${run.tool}`, model: 'a question from a person' };

  /* Five steps from the bottom to the top. at: the step being tried (-1: still on the ground). done: is its outcome known? */
  const scene = (at, done) => (layer, api) => {
    const x = 40;
    const w = api.narrow ? 312 : 640;
    const y = (i) => 14 + (4 - i) * 62;
    RUNGS.forEach((name, i) => {
      const broken = done && i === stop && name !== 'model';
      const text = i < at || (i === at && done && !broken) ? (name === 'call' ? result.replace(/\n/g, ' / ') : name === 'model' ? 'this page cannot test it' : PASSED[name])
        : broken ? seen : i === at ? `sends: ${sends[name]}` : ' ';
      api.box(`rung-${name}`, x, y(i), w, 50, `${i + 1} ${name}`, { sub: cut(text, api.narrow ? 44 : 88), on: i === at && !broken, dim: i > at, cls: broken ? 'mb-err' : '', k: i <= at ? name : null });
    });
    const ground = y(0) + 74;
    api.text('ground', x, ground + 5, cut(`${command}  in ${place.cwd}`, api.narrow ? 40 : 70), { mono: true, size: api.narrow ? 12 : 14 });
    api.h('circle', { 'data-id': 'climber', class: 'mb-climber', cx: 20, cy: at < 0 ? ground : y(at) + 25, r: 7 });
  };
  const known = (at, done) => Object.fromEntries(RUNGS.slice(0, at + 1).map((name, i) => [name, i < at || done ? (i === stop && name !== 'model' ? `broken: ${seen}` : name === 'model' ? 'not tested' : 'passed') : `sends: ${sends[name]}`]));

  const steps = [{ caption: `${place.label[0].toUpperCase()}${place.label.slice(1)}: the start command runs in ${place.cwd}.`, why: 'Nobody has asked a model anything yet.', render: scene(-1, false), data: { command, folder: place.cwd } }];
  for (let i = 0; i <= stop; i += 1) {
    const name = RUNGS[i];
    const broken = i === stop && name !== 'model';
    const step = {
      caption: broken ? `Step ${i + 1}, ${name}, breaks.` : name === 'model' ? 'Only step 5 is left: the model.' : `Step ${i + 1}, ${name}: ${PASSED[name]}.`,
      why: i === stop ? REPAIR[name] : null,
      render: scene(i, true),
      data: known(i, true),
    };
    if (i === stop) {
      step.ask = name === 'model'
        ? { q: 'All four steps passed. Do we know that a model will use this tool?', choices: ['yes', 'no'], accept: 'no', reveal: REPAIR.model }
        : { q: `Next: step ${i + 1}, ${name}. Does it pass?`, choices: ['it passes', 'it breaks'], accept: 'it breaks', reveal: seen };
    }
    steps.push(step);
  }
  return { height: 350, steps };
}

if (!customElements.get('mcp-bench')) customElements.define('mcp-bench', McpBench);
window.LA.flows.register('mcp-ladder', ladder);
