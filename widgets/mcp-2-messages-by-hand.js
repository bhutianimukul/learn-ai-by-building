// "MCP 2: the messages by hand" lesson: the <mcp-wire> and the flow "mcp-exchange".
// The server and the checklist are a port of code/_lib/mcp_messages.py (one tool, one version). If that file changes,
// change this copy too. The rules are quoted from the MCP specification 2026-07-28, read on 2026-12-26.
// No model runs here. The reader writes the request, and the server below really answers it.

/* ---------- the port (pure: compared with the Python by a script) ---------- */

const VERSION = '2026-07-28';
const META = 'io.modelcontextprotocol/';
const [VERSION_KEY, CAPABILITIES_KEY, CLIENT_KEY, SERVER_KEY] = ['protocolVersion', 'clientCapabilities', 'clientInfo', 'serverInfo'].map((k) => META + k);
const DEPLOYS = { checkout: 'v412, today 09:40', billing: 'v88, 3 days ago', search: 'v230, yesterday 16:05' };
const LAST_DEPLOY = {
  name: 'last_deploy',
  description: 'Get the version and time of the last deploy of one service.',
  inputSchema: { type: 'object', properties: { service: { type: 'string', description: 'One service, such as checkout' } }, required: ['service'] },
};
const has = (o, k) => Object.hasOwn(o, k);
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const goodId = (id) => typeof id === 'string' || Number.isInteger(id);
/** json.dumps: a space after each comma and colon, other letters as \uXXXX. */
function dumps(v) {
  if (Array.isArray(v)) return `[${v.map(dumps).join(', ')}]`;
  if (isObject(v)) return `{${Object.entries(v).map(([k, x]) => `${dumps(k)}: ${dumps(x)}`).join(', ')}}`;
  return JSON.stringify(v).replace(/[\u007f-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

function request(id, method, params = {}, version = VERSION) {
  const meta = { [VERSION_KEY]: version, [CLIENT_KEY]: { name: 'tiny-client', version: '1.0.0' }, [CAPABILITIES_KEY]: {} };
  return { jsonrpc: '2.0', id, method, params: { ...params, _meta: meta } };
}
/** id undefined: the request's id could not be read, so the field is left out. */
const errorMessage = (id, code, message, data) => ({ jsonrpc: '2.0', ...(id === undefined ? {} : { id }), error: { code, message, ...(data ? { data } : {}) } });

/** What the server does with one line: the answer (or null), and how many of the five checks it passed. */
function serve(line) {
  let m;
  try { m = JSON.parse(line); } catch { return { reply: errorMessage(undefined, -32700, 'Parse error'), passed: 0 }; }
  if (!isObject(m) || m.jsonrpc !== '2.0' || typeof m.method !== 'string') {
    return { reply: errorMessage(isObject(m) && goodId(m.id) ? m.id : undefined, -32600, 'Invalid Request'), passed: 1 };
  }
  if (!has(m, 'id')) return { reply: null, passed: 2 };
  const { id, method } = m;
  if (!goodId(id)) return { reply: errorMessage(undefined, -32600, 'Invalid Request: the id must be a string or an integer'), passed: 1 };
  const params = has(m, 'params') ? m.params : {};
  const meta = isObject(params) ? params._meta : null;
  if (!isObject(meta) || typeof meta[VERSION_KEY] !== 'string' || !isObject(meta[CAPABILITIES_KEY])) {
    return { reply: errorMessage(id, -32602, `Missing required _meta fields. This server supports ${VERSION}`, { supported: [VERSION] }), passed: 2 };
  }
  if (meta[VERSION_KEY] !== VERSION) {
    return { reply: errorMessage(id, -32022, 'Unsupported protocol version', { supported: [VERSION], requested: meta[VERSION_KEY] }), passed: 3 };
  }
  const refuse = (code, message) => ({ reply: errorMessage(id, code, message), passed: 4 });
  const done = (fields) => ({ reply: { jsonrpc: '2.0', id, result: { resultType: 'complete', ...fields, _meta: { [SERVER_KEY]: { name: 'tiny-server', version: '1.0.0' } } } }, passed: 5 });
  if (method === 'server/discover') return done({ supportedVersions: [VERSION], capabilities: { tools: {} }, ttlMs: 3600000, cacheScope: 'public' });
  if (method === 'tools/list') return done({ tools: [LAST_DEPLOY], ttlMs: 300000, cacheScope: 'public' });
  if (method !== 'tools/call') return refuse(-32601, `Method not found: ${method}`);
  const args = has(params, 'arguments') ? params.arguments : {};
  if (typeof params.name !== 'string' || !isObject(args)) return refuse(-32602, 'tools/call needs a name, and arguments must be an object');
  if (params.name !== 'last_deploy') return refuse(-32602, `Unknown tool: ${params.name}`);
  const service = args.service;
  const wrong = !has(args, 'service') ? "missing argument 'service'"
    : typeof service !== 'string' ? `'service' must be a string, got ${dumps(service)}`
      : !has(DEPLOYS, service) ? `no service named ${service}. Known services: ${Object.keys(DEPLOYS).join(', ')}` : null;
  return done({ content: [{ type: 'text', text: wrong ?? DEPLOYS[service] }], isError: wrong !== null });
}

/** The rules as a checklist: [holds, MUST or SHOULD, the rule, the sentence, the page]. */
function review(message, asked) {
  const out = [];
  const rule = (holds, level, text, quote, page = 'basic') => out.push([Boolean(holds), level, text, quote, page]);
  if (!isObject(message)) {
    rule(false, 'MUST', 'one JSON object', 'Each message is a single JSON-RPC request, notification, or response.', 'basic/transports/stdio');
    return out;
  }
  rule(message.jsonrpc === '2.0', 'MUST', 'jsonrpc is "2.0"', 'All messages between MCP clients and servers MUST follow the JSON-RPC 2.0 specification.');
  if (has(message, 'method')) {
    if (!has(message, 'id')) {
      rule(true, 'MUST', 'no id: this is a notification, and nobody answers it', 'Notifications MUST NOT include an ID.');
      return out;
    }
    rule(goodId(message.id), 'MUST', 'the id is a string or an integer', 'Requests MUST include a string or integer ID.');
    const params = isObject(message.params) ? message.params : {};
    const meta = isObject(params._meta) ? params._meta : {};
    rule(typeof meta[VERSION_KEY] === 'string' && isObject(meta[CAPABILITIES_KEY]), 'MUST', "_meta has the protocol version and the client's capabilities",
      'A request missing any required field is malformed; the server MUST reject it with JSON-RPC error code -32602 (Invalid params).');
    rule(has(meta, CLIENT_KEY), 'SHOULD', '_meta names the client', 'Clients SHOULD include io.modelcontextprotocol/clientInfo on every request unless specifically configured not to do so.');
    if (message.method === 'tools/call') rule(typeof params.name === 'string', 'MUST', "params has the tool's name", 'CallToolRequestParams: "required": ["_meta", "name"]', 'schema');
    return out;
  }
  const known = isObject(asked) && goodId(asked.id);
  if (has(message, 'error')) {
    const body = message.error;
    rule(known ? message.id === asked.id : !has(message, 'id'), 'MUST', known ? 'the id of the request' : "no id: the request's id could not be read",
      'Error responses MUST include the same ID as the request they correspond to (except in error cases where the ID could not be read due to a malformed request).');
    rule(Number.isInteger(body.code) && typeof body.message === 'string', 'MUST', 'a whole-number code and a message', 'Error responses MUST include an error field with a code and message.');
    return out;
  }
  const body = isObject(message.result) ? message.result : {};
  rule(known && message.id === asked.id, 'MUST', 'the id of the request', 'Result responses MUST include the same ID as the request they correspond to.');
  rule(has(body, 'resultType'), 'MUST', 'resultType is there', 'The result MUST include a resultType field to indicate the type of the result.');
  if (known && ['server/discover', 'tools/list'].includes(asked.method) && body.resultType === 'complete') {
    rule(Number.isInteger(body.ttlMs) && ['public', 'private'].includes(body.cacheScope), 'MUST', 'ttlMs and cacheScope are there',
      'Servers MUST include caching hints on results with resultType: "complete" returned by the following operations', 'server/utilities/caching');
  }
  if (known && asked.method === 'tools/call' && body.resultType === 'complete') rule(Array.isArray(body.content), 'MUST', 'content is a list', 'CallToolResult: "required": ["content", "resultType"]', 'schema');
  rule(has(body._meta ?? {}, SERVER_KEY), 'SHOULD', '_meta names the server', "Servers SHOULD include the following io.modelcontextprotocol/* field in every result's _meta");
  return out;
}

/* ---------- the messages behind the buttons ---------- */

const CALL = { name: 'last_deploy', arguments: { service: 'checkout' } };
const PRESETS = {
  'Call a tool': () => request(1, 'tools/call', CALL),
  'List tools': () => request(2, 'tools/list'),
  Discover: () => request('discover-1', 'server/discover'),
  'Unknown tool': () => request(3, 'tools/call', { name: 'delete_all', arguments: {} }),
  'No _meta': () => ({ jsonrpc: '2.0', id: 4, method: 'tools/list', params: {} }),
  'Other version': () => request(5, 'tools/list', {}, '1900-01-01'),
  'Old client': () => ({ jsonrpc: '2.0', id: 6, method: 'initialize', params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'old-client', version: '1.0' } } }),
  Notification: () => ({ jsonrpc: '2.0', method: 'notifications/initialized' }),
};
const parse = (text) => { try { return JSON.parse(text); } catch { return undefined; } };
/** What goes on the wire: one line. Text that is not JSON is sent as it is, without its line breaks. */
const oneLine = (text) => { const m = parse(text); return m === undefined ? text.replace(/\s*\n\s*/g, ' ') : dumps(m); };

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
.part > mcp-wire { max-width: var(--wide); clear: right; }
mcp-wire { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
mcp-wire p { margin: 0; }
mcp-wire .mx-top { padding: var(--box); border-bottom: 1px solid var(--line); }
mcp-wire .mx-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
mcp-wire .mx-row { display: flex; flex-wrap: wrap; gap: .5rem; }
mcp-wire .mx-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
mcp-wire .mx-two > section { min-width: 0; padding: var(--box); }
mcp-wire .mx-two > section + section { border-left: 1px solid var(--line); }
.part mcp-wire h4 { margin: 0 0 .7rem; }
mcp-wire textarea { min-height: 20rem; margin: 0 0 .75rem; font: 400 .8125rem/1.55 var(--mono); field-sizing: content; resize: vertical; }
mcp-wire pre { margin: 0 0 .9rem; background: var(--bg); font-size: .8125rem; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; }
mcp-wire .mx-note { color: var(--muted); font-size: .875rem; line-height: 1.5; min-height: 1.5em; margin-bottom: .6rem; }
mcp-wire .mx-kind { font-weight: 600; margin-bottom: .7rem; }
mcp-wire ul { margin: .9rem 0 0; padding: 0; list-style: none; }
mcp-wire li { margin: 0; padding: .55rem 0; border-top: 1px solid var(--line); font-size: .9375rem; line-height: 1.5; }
mcp-wire li small { display: block; color: var(--muted); font-size: .8125rem; line-height: 1.5; }
mcp-wire .mx-level { color: var(--muted); font-size: .75rem; }
mcp-wire .ok { color: var(--ok); } mcp-wire .bad { color: var(--bad); }
mcp-wire details { padding: .9rem var(--box); border-top: 1px solid var(--line); }
mcp-wire details pre { margin: .7rem 0 0; }
@container (max-width: 700px) {
  mcp-wire .mx-two { grid-template-columns: minmax(0, 1fr); }
  mcp-wire .mx-two > section + section { border-left: 0; border-top: 1px solid var(--line); }
}
.fb.mx-err { stroke: var(--bad); } .ft.mx-err { fill: var(--bad); } .ft.mx-ok { fill: var(--ok); }
.mx-lane { fill: none; stroke: var(--line); }`;

const kindOf = (reply) => (reply === null ? 'nothing' : has(reply, 'error') ? 'an error' : reply.result.isError ? 'a result with isError: true' : 'a result');
const SAID = {
  nothing: 'No answer. A message without an id is a notification.',
  'an error': 'An error: this message could not be served. It is for the program.',
  'a result with isError: true': 'A result with isError: true. The tool was reached and failed. It is for the model.',
  'a result': 'A result.',
};

class McpWire extends HTMLElement {
  connectedCallback() {
    if (this.area) return;
    if (!document.getElementById('mcp-wire-css')) document.head.append(h('style', { id: 'mcp-wire-css' }, CSS));
    const id = `mx-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.sent = null;
    this.area = h('textarea', { id, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-describedby': `${id}-n`, oninput: () => this.edited() });
    this.note = h('p', { class: 'mx-note', id: `${id}-n`, role: 'status' });
    this.sentRules = h('ul', { 'aria-label': 'Rules for the request' });
    this.kind = h('p', { class: 'mx-kind', role: 'status' });
    this.answer = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'The server’s answer, as JSON' });
    this.answerRules = h('ul', { 'aria-label': 'Rules for the answer' });
    this.lines = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'The lines on the wire' });
    this.append(
      h('div', { class: 'mx-top' }, h('span', { class: 'mx-label' }, 'Start from a message'),
        h('div', { class: 'mx-row', role: 'group', 'aria-label': 'Start from a message' },
          ...Object.entries(PRESETS).map(([label, make]) => h('button', { type: 'button', class: 'btn', onclick: () => { this.load(make()); this.send(); } }, label)))),
      h('div', { class: 'mx-two' },
        h('section', { 'aria-label': 'The client' }, h('h4', {}, 'You, the client'), h('label', { class: 'mx-label', for: id }, 'Your message. Edit anything.'), this.area, this.note,
          h('button', { type: 'button', class: 'btn primary', onclick: () => this.send() }, 'Send'), this.sentRules),
        h('section', { 'aria-label': 'The server' }, h('h4', {}, 'The server'), this.kind, this.answer, this.answerRules)),
      h('details', {}, h('summary', {}, 'On the wire: one line each way'), this.lines));
    this.load(PRESETS['Call a tool']());
  }

  /** The last exchange, for the flow. */
  get value() { return this.sent ? JSON.stringify(this.sent) : undefined; }

  load(message) { this.area.value = JSON.stringify(message, null, 2); this.edited(); }

  edited() {
    this.note.textContent = parse(this.area.value) === undefined ? 'This is not valid JSON. You can send it and see what a server says.' : '';
    // An answer belongs to one message. After an edit it would stand beside a message it does not answer.
    this.kind.textContent = 'Nothing sent yet.';
    this.answer.hidden = true;
    this.lines.textContent = 'Nothing sent yet.';
    this.sentRules.replaceChildren();
    this.answerRules.replaceChildren();
  }

  send() {
    const line = oneLine(this.area.value);
    const asked = parse(line);
    const { reply } = serve(line);
    this.sent = { line };
    this.kind.textContent = SAID[kindOf(reply)];
    this.answer.hidden = reply === null;
    this.answer.textContent = reply ? JSON.stringify(reply, null, 2) : '';
    this.lines.textContent = `→ ${line}\n${reply ? `← ${dumps(reply)}` : '(no line comes back)'}`;
    const items = (rules) => rules.map(([holds, level, text, quote, page]) => h('li', {},
      h('span', { class: holds ? 'ok' : 'bad', role: 'img', 'aria-label': holds ? 'holds' : 'broken' }, holds ? '✓' : '✗'), ` ${text} `, h('span', { class: 'mx-level' }, level),
      h('small', {}, `“${quote}” `, h('a', { href: `https://modelcontextprotocol.io/specification/2026-07-28/${page}`, target: '_blank', rel: 'noopener' }, page))));
    this.sentRules.replaceChildren(...(asked === undefined ? [h('li', {}, h('span', { class: 'bad' }, '✗ '), 'Not JSON, so there is nothing to check.')] : items(review(asked))));
    this.answerRules.replaceChildren(...(reply ? items(review(reply, asked)) : []));
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: mcp-exchange ---------- */

const CHECKS = ['is it JSON?', 'is it a request?', '_meta complete?', 'version known?', 'can I serve it?'];
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

function mcpExchange(input) {
  if (!input) throw Object.assign(new Error('Press Send above first.'), { notReady: true });
  const { line } = JSON.parse(input);
  const asked = parse(line);
  const { reply, passed } = serve(line);
  const kind = kindOf(reply);
  const name = isObject(asked) && typeof asked.method === 'string' ? asked.method : 'not a request';
  const idText = isObject(asked) && goodId(asked.id) ? `id ${asked.id}` : 'no id';
  const good = kind === 'a result';

  const lanes = (api) => {
    const L = api.narrow ? { client: [6, 6, 348, 96], server: [6, 150, 348, 246] } : { client: [6, 30, 230, 220], server: [430, 6, 284, 268] };
    for (const [key, label] of [['client', 'client'], ['server', 'server']]) {
      const [x, y, width, height] = L[key];
      api.h('rect', { 'data-id': `lane-${key}`, class: 'mx-lane', x, y, width, height, rx: 10 });
      api.text(`name-${key}`, x + 12, y + 24, label, { muted: true });
    }
    return L;
  };
  /** Draw the first `upto` checks. The one that failed is red. */
  const gates = (api, L, upto) => {
    const [x, y] = [L.server[0] + 14, L.server[1] + 38];
    const failed = reply && has(reply, 'error') ? passed : -1;
    for (let i = 0; i < upto; i++) {
      const bad = i === failed;
      api.box(`gate-${i}`, x, y + i * 40, 178, 32, CHECKS[i], { k: null, cls: bad ? 'mx-err' : '' });
      api.text(`gate-t-${i}`, x + 192, y + i * 40 + 21, bad ? 'no' : 'yes', { cls: bad ? 'mx-err' : 'mx-ok' });
    }
  };
  const packet = (api, x, y, label, sub, o = {}) => api.box('packet', x, y, api.narrow ? 200 : 190, 46, cut(label, 22), { sub: cut(sub, 24), on: true, k: 'message', ...o });
  const atClient = (api) => (api.narrow ? [80, 44] : [26, 120]);

  const written = (layer, api) => { lanes(api); packet(api, ...atClient(api), name, idText); };
  const travels = (layer, api) => {
    const L = lanes(api);
    if (api.narrow) { api.arrow('way', 180, 104, 180, 148, { label: 'stdin, one line', lx: 12, ly: 5, anchor: 'start' }); packet(api, 80, 196, name, idText); }
    else { api.arrow('way', 238, 143, 428, 143, { label: 'stdin, one line' }); packet(api, L.server[0] + 46, 120, name, idText); }
  };
  const checked = (upto) => (layer, api) => { gates(api, lanes(api), upto); };
  const returned = (layer, api) => {
    const L = lanes(api);
    gates(api, L, Math.min(5, reply && has(reply, 'error') ? passed + 1 : passed));
    if (!reply) return;
    if (api.narrow) api.arrow('way', 180, 148, 180, 104, { label: 'stdout, one line', lx: 12, ly: 5, anchor: 'start' });
    else api.arrow('way', 428, 143, 238, 143, { label: 'stdout, one line' });
    const sub = has(reply, 'error') ? `code ${reply.error.code}` : reply.result.content ? reply.result.content[0].text : `resultType ${reply.result.resultType}`;
    packet(api, ...atClient(api), has(reply, 'id') ? `${has(reply, 'error') ? 'error' : 'result'}, id ${reply.id}` : 'error, no id', sub, { cls: good ? '' : 'mx-err', on: good });
  };

  const steps = [
    { caption: `The client writes one line: ${cut(name, 28)}.`, why: 'This can be the first line ever sent to this server.', render: written, data: { message: asked ?? line } },
    { caption: 'The line arrives on the server’s standard input.', why: 'A line break ends the message.', render: travels, data: { message: asked ?? line } },
  ];
  const stop = reply && has(reply, 'error') ? passed : 9;
  steps.push(passed === 2 && !reply
    ? { caption: 'It is JSON, and it has no id: a notification.', why: '“The receiver MUST NOT send a response.”', render: checked(2), data: { id: 'none' } }
    : { caption: stop === 0 ? 'The line is not JSON. The server stops here.' : stop === 1 ? 'It is JSON, and not a request. The server stops here.' : 'It is JSON, and it is a request.', render: checked(Math.min(2, stop + 1)), data: { id: isObject(asked) ? asked.id ?? 'none' : 'not readable' } });
  if (reply && stop > 1) {
    const meta = isObject(asked.params) && isObject(asked.params._meta) ? asked.params._meta : {};
    steps.push({
      caption: stop === 2 ? '_meta is not complete. The server stops here.' : stop === 3 ? 'The version is not one this server speaks. It stops here.' : '_meta is complete, and the version is known.',
      why: 'Both checks read this message and nothing else.', render: checked(Math.min(4, stop + 1)), data: { _meta: meta },
      ask: { q: 'For the next checks, how many earlier messages does the server look up?', kind: 'number', accept: 0, reveal: 'None. Everything it needs is in this one message.' },
    });
  }
  if (reply && stop > 3) {
    steps.push({ caption: stop === 4 ? 'The server cannot serve this method or this tool.' : asked.method === 'tools/call' ? 'The method is known. The server runs the tool.' : 'The method is known. The server does the work.', render: checked(5), data: { method: asked.method } });
  }
  steps.push({
    caption: reply ? `Back comes ${kind}${has(reply, 'id') ? `, with id ${reply.id}` : ''}.` : 'Nothing comes back, and that is correct.',
    why: SAID[kind], render: returned, data: reply ? { message: reply } : { answer: 'none' },
    ask: { q: 'What does the client get back?', choices: ['a result', 'a result with isError: true', 'an error', 'nothing'], accept: kind, reveal: SAID[kind] },
  });
  return { height: 280, steps };
}

if (!customElements.get('mcp-wire')) customElements.define('mcp-wire', McpWire);
window.LA.flows.register('mcp-exchange', mcpExchange);
