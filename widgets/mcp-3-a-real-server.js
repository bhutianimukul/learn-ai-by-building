// "MCP 3: a real server" lesson: the <mcp-desk> and the flow "mcp-three-doors".
// The server is a copy of make_desk() and MiniServer in code/_lib/mcp_kit.py. If that file changes, change this copy too.
// It is our hand-made server, not the official SDK, and no model runs: the reader plays the model, the app and the user.

/* ---------- copied from mcp_kit.py and mcp_messages.py ---------- */

const DEPLOYS = { checkout: 'v412, today 09:40', billing: 'v88, 3 days ago', search: 'v230, yesterday 16:05' };
const RUNBOOKS = {
  checkout: '1. Look at the last deploy.\n2. If it is less than one hour old, roll it back.\n3. If not, check the payment provider.',
  billing: '1. Pause the invoice job.\n2. Tell the finance channel.',
};
const ERRORS = { checkout: ['10:02 timeout from payments', '10:04 timeout from payments', '10:09 empty basket', '10:11 timeout from payments'], billing: [] };
const has = (o, k) => Object.hasOwn(o, k);

/** How Python prints a string in quotes. */
function repr(s) {
  const quote = s.includes("'") && !s.includes('"') ? '"' : "'";
  return quote + s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\t/g, '\\t').replaceAll(quote, `\\${quote}`) + quote;
}
class Told extends Error {}      // ToolError and ResourceNotFoundError: the message may leave the server

const STRING = { type: 'string' };
const TOOLS = {
  last_deploy: { schema: { type: 'object', properties: { service: STRING }, required: ['service'] },
    run({ service }) {
      if (!has(DEPLOYS, service)) throw new Told(`No service named ${repr(service)}. Known services: ${Object.keys(DEPLOYS).join(', ')}.`);
      return DEPLOYS[service];
    } },
  recent_errors: { schema: { type: 'object', properties: { service: STRING, limit: { type: 'integer', default: 3 } }, required: ['service'] },
    run({ service, limit = 3 }) {
      if (!has(ERRORS, service)) throw new Error(`KeyError: ${repr(service)}`);
      return ERRORS[service].slice(-limit).join('\n') || 'no errors';
    } },
};
const RESOURCES = {
  'runbook://{service}': ({ service }) => {
    if (!has(RUNBOOKS, service)) throw new Told(`No runbook for ${repr(service)}.`);
    return RUNBOOKS[service];
  },
  'services://all': () => Object.keys(DEPLOYS).join('\n'),
};
const PROMPTS = {
  incident: { description: 'Start an incident review for one service.', needs: ['service', 'symptom'],
    run: ({ service, symptom }) => `The service ${service} has a problem: ${symptom}. Check the last deploy and the newest errors first. Then say what to try.` },
};

function wrongArguments(args, schema) {
  const fits = { string: (v) => typeof v === 'string', integer: Number.isInteger };
  for (const name of schema.required) if (!has(args, name)) return `missing argument '${name}'`;
  for (const [name, value] of Object.entries(args)) {
    if (!has(schema.properties, name)) return `unknown argument '${name}'`;
    if (!fits[schema.properties[name].type](value)) return `'${name}' must be of type ${schema.properties[name].type}`;
  }
  return null;
}

/** The placeholder values when the URI fits the template, else null. */
function match(template, uri) {
  const pattern = template.split(/(\{\w+\})/).map((p) => (p.startsWith('{') ? `(?<${p.slice(1, -1)}>[^/]+)` : p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('');
  const found = uri.match(new RegExp(`^(?:${pattern})$`));
  return found ? { ...found.groups } : null;
}

/** One request to the server. ran: did one of our functions run? body: the result or the error, without _meta. */
function serve(method, params) {
  const result = (fields, ran) => ({ ran, body: { result: { resultType: 'complete', ...fields } } });
  const error = (message, ran, data) => ({ ran, body: { error: { code: -32602, message, ...(data ? { data } : {}) } } });
  if (method === 'tools/call') {
    const { name, arguments: args = {} } = params;
    if (!has(TOOLS, name)) return error(`Unknown tool: ${name}`, false);
    const say = (text, isError, ran, log) => ({ ...result({ content: [{ type: 'text', text }], isError }, ran), log });
    const wrong = wrongArguments(args, TOOLS[name].schema);
    if (wrong) return say(`Error executing tool ${name}: ${wrong}`, true, false);
    try { return say(TOOLS[name].run(args), false, true); } catch (e) {
      return e instanceof Told ? say(`Error executing tool ${name}: ${e.message}`, true, true) : say(`Error executing tool ${name}`, true, true, `ERROR Tool '${name}' raised ${e.message}`);
    }
  }
  if (method === 'resources/read') {
    for (const [template, run] of Object.entries(RESOURCES)) {
      const values = match(template, params.uri);
      if (!values) continue;
      try { return result({ contents: [{ uri: params.uri, mimeType: 'text/plain', text: run(values) }], ttlMs: 0, cacheScope: 'private' }, true); } catch (e) { return error(e.message, true, { uri: params.uri }); }
    }
    return error('Resource not found', false, { uri: params.uri });
  }
  const { name, arguments: args = {} } = params;
  const missing = PROMPTS[name].needs.filter((n) => !has(args, n));
  if (missing.length) return error(`Missing required arguments: ${missing.join(', ')}`, false);
  return result({ description: PROMPTS[name].description, messages: [{ role: 'user', content: { type: 'text', text: PROMPTS[name].run(args) } }] }, true);
}

/* ---------- the three doors ---------- */

const DOORS = {
  tool: { label: 'Tool', who: 'the model', method: 'tools/call', lands: 'a tool result, for the model' },
  resource: { label: 'Resource', who: 'the app', method: 'resources/read', lands: 'context that the app attaches' },
  prompt: { label: 'Prompt', who: 'the user', method: 'prompts/get', lands: 'a message from the user' },
};
const textOf = ({ result, error }) => (error ? error.message : (result.content?.[0] ?? result.contents?.[0] ?? result.messages[0].content).text);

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
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

const CSS = `
.part > mcp-desk { max-width: var(--wide); clear: right; }
mcp-desk { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
mcp-desk p { margin: 0; }
mcp-desk section { padding: var(--box); min-width: 0; }
mcp-desk section + section { border-top: 1px solid var(--line); }
.part mcp-desk h4 { margin: 0 0 .5rem; }
mcp-desk .md-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
mcp-desk .md-doors { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: 1rem; }
mcp-desk .btn[aria-pressed=true] { border-color: var(--text); }
mcp-desk .md-form { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .75rem 1rem; margin: .9rem 0 1rem; }
mcp-desk .md-form label { display: block; margin-bottom: .3rem; color: var(--muted); font-size: .875rem; }
mcp-desk .md-form :is(input, select) { width: 100%; min-width: 0; margin: 0; }
mcp-desk .md-two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); border-top: 1px solid var(--line); }
mcp-desk .md-two > section + section { border-top: 0; border-left: 1px solid var(--line); }
mcp-desk pre { margin: 0; background: var(--bg); overflow-x: auto; }
mcp-desk .md-landed { margin-top: .5rem; padding: .7rem .9rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); white-space: pre-wrap; overflow-wrap: anywhere; line-height: 1.5; }
mcp-desk .bad { color: var(--bad); }
@container (max-width: 680px) {
  mcp-desk :is(.md-two, .md-form) { grid-template-columns: minmax(0, 1fr); }
  mcp-desk .md-two > section + section { border-left: 0; border-top: 1px solid var(--line); }
}
.fb.md-err { stroke: var(--bad); } .ft.md-err { fill: var(--bad); }
.md-lane { fill: none; stroke: var(--line); }`;
if (!document.getElementById('mcp-desk-css')) document.head.append(h('style', { id: 'mcp-desk-css' }, CSS));

class McpDesk extends HTMLElement {
  connectedCallback() {
    if (this.fields) return;
    this.uid = `md-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.fields = {};
    this.doorButtons = Object.entries(DOORS).map(([key, door]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => this.open(key) }, `${door.label}: ${door.who} decides`);
      b.door = key;
      return b;
    });
    this.form = h('div', { class: 'md-form' });
    this.lead = h('p', { class: 'md-note' });
    this.asked = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'The request' });
    this.answered = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'The answer' });
    this.where = h('p', { role: 'status', style: 'line-height:1.5' });
    this.landed = h('div', { class: 'md-landed' });
    this.logged = h('p', { class: 'md-note', style: 'margin-top:.6rem' });
    this.results = h('div', {},
      h('div', { class: 'md-two' },
        h('section', { 'aria-label': 'Request' }, h('h4', {}, 'The client sends'), this.asked),
        h('section', { 'aria-label': 'Answer' }, h('h4', {}, 'The server answers'), this.answered)),
      h('section', { 'aria-label': 'Where the text goes' }, h('h4', {}, 'Where the text goes'), this.where, this.landed, this.logged,
        h('p', { class: 'md-note', style: 'margin-top:.6rem' }, 'Both boxes leave out _meta, which every real request and answer here carries.')));
    this.append(h('section', { 'aria-label': 'You decide' },
      h('div', { class: 'md-doors', role: 'group', 'aria-label': 'What to use' }, ...this.doorButtons), this.lead, this.form,
      h('button', { type: 'button', class: 'btn primary', onclick: () => this.send() }, 'Send')), this.results);
    this.open('tool');
  }

  get value() { return this.sent ? JSON.stringify(this.sent) : undefined; }

  open(door) {
    this.door = door;
    this.doorButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.door === door)));
    const field = (name, value, control) => {
      const id = `${this.uid}-${name}`;
      const node = control ?? h('input', { type: 'text', value, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', onkeydown: (e) => { if (e.key === 'Enter') this.send(); } });
      node.id = id;
      this.fields[name] = node;
      return h('div', {}, h('label', { for: id }, name), node);
    };
    this.fields = {};
    if (door === 'tool') {
      const select = h('select', { onchange: () => { limit.hidden = select.value !== 'recent_errors'; } }, ...Object.keys(TOOLS).map((name) => h('option', { value: name }, name)));
      const limit = field('limit', '');
      limit.querySelector('label').textContent = 'limit (may stay empty)';
      limit.hidden = true;
      this.form.replaceChildren(field('tool', '', select), field('service', 'checkout'), limit);
      this.lead.textContent = 'You are the model. You read the tool list and ask for one.';
    } else if (door === 'resource') {
      this.form.replaceChildren(field('uri', 'runbook://checkout'));
      this.lead.textContent = 'You are the app. You attach a document. There are services://all and runbook://{service}.';
    } else {
      this.form.replaceChildren(field('service', 'checkout'), field('symptom', 'payments time out'));
      this.lead.textContent = 'You are the user. You pick "incident" from a menu and fill in the form.';
    }
    this.sent = null;
    this.results.hidden = true;
  }

  send() {
    const get = (name) => this.fields[name].value;
    let params;
    if (this.door === 'tool') {
      const args = { service: get('service') };
      const limit = get('limit').trim();
      if (get('tool') === 'recent_errors' && limit) args.limit = /^-?\d+(\.\d+)?$/.test(limit) ? Number(limit) : limit;
      params = { name: get('tool'), arguments: args };
    } else if (this.door === 'resource') params = { uri: get('uri').trim() };
    else params = { name: 'incident', arguments: Object.fromEntries(['service', 'symptom'].filter((n) => get(n).trim()).map((n) => [n, get(n)])) };
    this.sent = { door: this.door, params };
    const door = DOORS[this.door];
    const { body, log, ran } = serve(door.method, params);
    const failed = Boolean(body.error) || body.result.isError === true;
    this.asked.textContent = JSON.stringify({ method: door.method, params }, null, 2);
    this.answered.textContent = JSON.stringify(body, null, 2);
    this.where.className = failed ? 'bad' : '';
    this.where.textContent = `${body.error ? `An error, for the app. Nothing reaches ${this.door === 'prompt' ? 'the conversation' : 'the model'} unless the app passes it on.`
      : `It becomes ${door.lands}.`} ${ran ? 'Your function ran.' : 'Your function did not run.'}`;
    this.landed.textContent = textOf(body);
    this.logged.textContent = log ? `In the server's log only: ${log}` : '';
    this.results.hidden = false;
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: mcp-three-doors ---------- */

function threeDoors(input) {
  if (!input) throw Object.assign(new Error('Press Send above first.'), { notReady: true });
  const { door: key, params } = JSON.parse(input);
  const door = DOORS[key];
  const { body, ran, log } = serve(door.method, params);
  const failed = Boolean(body.error) || body.result.isError === true;
  const name = params.name ?? params.uri;
  const text = textOf(body).replace(/\n/g, ' ');

  /* Four stops: who decides, the client, the server, your function. In a row, or one under the other on a phone. */
  const spot = (api, i) => (api.narrow ? { x: 40, y: 10 + i * 84, w: 280, h: 50 } : { x: 8 + i * 180, y: 40, w: 150, h: 58 });
  const stops = [[door.who, 'decides'], ['client', 'in the app'], ['server', 'your program'], ['function', cut(name, 18)]];
  const scene = (upto, back) => (layer, api) => {
    stops.forEach(([label, sub], i) => {
      const s = spot(api, i);
      const off = i === 3 && upto >= 3 && !ran;
      api.box(`stop-${i}`, s.x, s.y, s.w, s.h, label, { sub, dim: i > upto, on: i === upto && !back, k: i === 3 && upto >= 3 ? 'ran' : null, cls: off ? 'md-err' : '' });
    });
    for (let i = 0; i < Math.min(upto, 3); i++) {
      const [a, b] = [spot(api, i), spot(api, i + 1)];
      if (api.narrow) api.arrow(`go-${i}`, 180, a.y + a.h + 3, 180, b.y - 3, { on: !back });
      else api.arrow(`go-${i}`, a.x + a.w + 3, a.y + a.h / 2, b.x - 3, b.y + b.h / 2, { on: !back });
    }
    if (upto >= 1 && !back) api.text('method', api.narrow ? 192 : 360, api.narrow ? 164 : 132, door.method, { mono: true, k: 'request', anchor: api.narrow ? 'start' : 'middle' });
    if (back) {
      const y = api.narrow ? 352 : 166;
      api.box('answer', api.narrow ? 10 : 120, y, api.narrow ? 340 : 480, 56, cut(text, api.narrow ? 40 : 58), { sub: body.error ? `error ${body.error.code}` : back === 2 ? door.lands : failed ? 'isError: true' : 'result', size: 14, on: !failed, cls: failed ? 'md-err' : '', k: 'answer' });
    }
  };
  const why = ran ? (log ? 'It crashed. The text of the crash stays in the server\'s log.' : failed || body.error ? 'It ran, and it said that it could not help.' : 'Plain Python. It knows nothing about MCP.')
    : 'The server checked the request first and refused it.';
  return {
    height: 240,
    steps: [
      { caption: `${door.who[0].toUpperCase()}${door.who.slice(1)} decides to use ${cut(name, 30)}.`, why: 'This is the difference between the three. The rest is nearly the same.', render: scene(0), data: { door: key } },
      { caption: `The client writes one request: ${door.method}.`, render: scene(1), data: { request: { method: door.method, params } } },
      { caption: key === 'resource' ? 'The server looks for a URI or a template that fits.' : 'The server looks the name up and checks the arguments.', why: 'The decorator put the function in this table.', render: scene(2), data: { request: { method: door.method, params } } },
      { caption: ran ? 'Your function runs.' : 'Your function does not run.', why, render: scene(3), data: { ran: ran ? 'yes' : 'no' },
        ask: { q: 'Does your function run for this request?', choices: ['yes', 'no'], accept: ran ? 'yes' : 'no', reveal: why } },
      { caption: body.error ? 'An error goes back.' : failed ? 'A result goes back. It says that the tool failed.' : 'A result goes back.', render: scene(3, 1), data: { answer: body } },
      { caption: body.error ? 'The app has to deal with it.' : `The text becomes ${door.lands}.`, why: body.error ? 'An error is for the program, not for the model.' : key === 'tool' && failed ? 'The model can read it and try again.' : 'The server does not decide this. The kind of thing you registered does.', render: scene(3, 2), data: { answer: body } },
    ],
  };
}

if (!customElements.get('mcp-desk')) customElements.define('mcp-desk', McpDesk);
window.LA.flows.register('mcp-three-doors', threeDoors);
