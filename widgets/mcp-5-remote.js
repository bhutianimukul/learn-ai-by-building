// "MCP 5: a remote server" lesson: the <mcp-gate> and the flow "mcp-front-door".
// frontDoor() is a copy of front_door() in code/_lib/mcp_remote.py, with the desk behind it. If that file changes, change
// this copy too. No request leaves the page: an HTTP request is an object here, and the tokens are names in a table.

/* ---------- copied from mcp_remote.py and mcp_messages.py ---------- */

const VERSION = '2026-07-28';
const VERSION_KEY = 'io.modelcontextprotocol/protocolVersion';
const URL_HERE = 'https://desk.example/mcp';
const METADATA_URL = 'https://desk.example/.well-known/oauth-protected-resource/mcp';
const NAMED = { 'tools/call': 'name', 'prompts/get': 'name', 'resources/read': 'uri' };
const DEPLOYS = { checkout: 'v412, today 09:40', billing: 'v88, 3 days ago', search: 'v230, yesterday 16:05' };
const NOW = 1000;
const TOKENS = {
  ana: { aud: URL_HERE, scope: 'deploys:read', exp: 2000 },
  boss: { aud: URL_HERE, scope: 'deploys:read deploys:restart', exp: 2000 },
  old: { aud: URL_HERE, scope: 'deploys:read', exp: 900 },
  mail: { aud: 'https://mail.example/mcp', scope: 'deploys:read', exp: 2000 },
};
const NEEDS = { restart_service: 'deploys:restart' };
const ORIGINS = ['https://app.example'];
const INPUT = { type: 'object', properties: { service: { type: 'string', description: 'One service, such as checkout' } }, required: ['service'] };
const LIST = [
  { name: 'last_deploy', description: 'Get the version and time of the last deploy of one service.', inputSchema: INPUT },
  { name: 'restart_service', description: 'Restart one service.', inputSchema: INPUT },
];
const has = (o, k) => Object.hasOwn(o, k);
const pyText = (v) => (v == null ? 'None' : `'${v}'`);

/** The checks, in order. The number of the one that stopped a request is `stop`; 4 means that the desk answered. */
const CHECKS = [
  { name: 'web page', question: 'Does Origin name a foreign web page?' },
  { name: 'who?', question: 'Is there a good token, made for this server?' },
  { name: 'header = body', question: 'Do the headers repeat the body correctly?' },
  { name: 'allowed?', question: 'Does the token allow this tool?' },
  { name: 'desk', question: 'The tool runs.' },
];

function mismatch(headers, message) {
  const { params, method } = message;
  const wanted = { 'mcp-protocol-version': params._meta[VERSION_KEY], 'mcp-method': method };
  if (has(NAMED, method)) wanted['mcp-name'] = params[NAMED[method]];
  for (const [name, value] of Object.entries(wanted)) {
    if (headers[name] !== value) return `Header mismatch: ${name} is ${pyText(headers[name])} and the body says ${pyText(value)}`;
  }
  return null;
}

function desk({ id, method, params }) {
  const result = (fields) => ({ jsonrpc: '2.0', id, result: { resultType: 'complete', ...fields } });
  if (method === 'tools/list') return result({ tools: LIST, ttlMs: 300000, cacheScope: 'public' });
  const { service } = params.arguments;
  const say = (text, isError) => result({ content: [{ type: 'text', text }], isError });
  if (!has(DEPLOYS, service)) return say(`no service named ${service}. Known services: ${Object.keys(DEPLOYS).join(', ')}`, true);
  return say(params.name === 'last_deploy' ? DEPLOYS[service] : `${service} restarted`, false);
}

/** headers has lower-case names. Returns {status, stop, challenge?, body?}. */
function frontDoor({ headers, message }) {
  const challenge = (status, stop, error, scope) => ({ status, stop, challenge: `Bearer ${error ? `error="${error}", ` : ''}scope="${scope}", resource_metadata="${METADATA_URL}"` });
  if (has(headers, 'origin') && !ORIGINS.includes(headers.origin)) return { status: 403, stop: 0, body: 'Origin not allowed' };
  if (!headers.authorization) return challenge(401, 1, null, 'deploys:read');
  const name = headers.authorization.replace(/^Bearer /, '');
  const token = has(TOKENS, name) ? TOKENS[name] : null;
  if (!token || token.aud !== URL_HERE || token.exp <= NOW) return challenge(401, 1, 'invalid_token', 'deploys:read');
  const wrong = mismatch(headers, message);
  if (wrong) return { status: 400, stop: 2, body: { jsonrpc: '2.0', id: message.id, error: { code: -32020, message: wrong } } };
  const needed = (message.method === 'tools/call' && NEEDS[message.params.name]) || 'deploys:read';
  if (!token.scope.split(' ').includes(needed)) return challenge(403, 3, 'insufficient_scope', needed);
  return { status: 200, stop: 4, body: desk(message) };
}

/** From the reader's choices to a request. named: 'same', 'none' or a name of their own for the header Mcp-Name. */
function build({ token, origin, action, named }) {
  const list = action === 'tools/list';
  const params = { ...(list ? {} : { name: action, arguments: { service: 'checkout' } }), _meta: { [VERSION_KEY]: VERSION } };
  const message = { jsonrpc: '2.0', id: 1, method: list ? 'tools/list' : 'tools/call', params };
  const headers = { 'mcp-protocol-version': VERSION, 'mcp-method': message.method };
  const name = named === 'same' ? params.name : named === 'none' ? undefined : named;
  if (name) headers['mcp-name'] = name;
  if (token) headers.authorization = `Bearer ${token}`;
  if (origin) headers.origin = origin;
  return { headers, message };
}

/* ---------- the element ---------- */

const NEXT = {
  0: 'A browser sent this for a page that is not on the list. Nothing else was looked at.',
  1: 'The client can now follow resource_metadata, log in, and send the same request again with a token.',
  2: 'Header and body name different things, or a header is missing. Nobody can say which one is meant.',
  3: 'The token is good and does not allow this. The client can ask the user for the scope named here.',
};
const SPELL = { 'mcp-protocol-version': 'MCP-Protocol-Version', 'mcp-method': 'Mcp-Method', 'mcp-name': 'Mcp-Name', authorization: 'Authorization', origin: 'Origin' };
const LINES = { 200: 'OK', 400: 'Bad Request', 401: 'Unauthorized', 403: 'Forbidden' };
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
.part > mcp-gate { max-width: var(--wide); clear: right; }
mcp-gate { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
mcp-gate section { padding: var(--box); min-width: 0; }
mcp-gate section + section, mcp-gate .mg-two + section { border-top: 1px solid var(--line); }
mcp-gate p { margin: 0; line-height: 1.5; }
.part mcp-gate h4 { margin: 0 0 .5rem; }
mcp-gate .mg-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .75rem 1rem; margin-bottom: 1rem; }
mcp-gate .mg-form label { display: block; margin-bottom: .3rem; color: var(--muted); font-size: .875rem; }
mcp-gate .mg-form select { width: 100%; min-width: 0; margin: 0; }
mcp-gate .mg-two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); border-top: 1px solid var(--line); }
mcp-gate .mg-two > section + section { border-top: 0; border-left: 1px solid var(--line); }
mcp-gate pre { margin: 0; background: var(--bg); white-space: pre-wrap; overflow-wrap: anywhere; }
mcp-gate .mg-note { margin-top: .6rem; color: var(--muted); font-size: .875rem; }
mcp-gate .bad { color: var(--bad); }
@container (max-width: 680px) {
  mcp-gate :is(.mg-two, .mg-form) { grid-template-columns: minmax(0, 1fr); }
  mcp-gate .mg-two > section + section { border-left: 0; border-top: 1px solid var(--line); }
}
.fb.mg-err { stroke: var(--bad); } .ft.mg-err { fill: var(--bad); }`;

class McpGate extends HTMLElement {
  connectedCallback() {
    if (this.controls) return;
    if (!document.getElementById('mcp-gate-css')) document.head.append(h('style', { id: 'mcp-gate-css' }, CSS));
    const uid = `mg-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own event only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.controls = {};
    const field = (name, label, options) => {
      const control = h('select', { id: `${uid}-${name}` }, ...options.map(([value, text]) => h('option', { value }, text ?? value)));
      this.controls[name] = control;
      return h('div', {}, h('label', { for: control.id }, label), control);
    };
    this.asked = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'The request' });
    this.answered = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'The answer' });
    this.verdictLine = h('p', { role: 'status' });
    this.nextLine = h('p', { class: 'mg-note' });
    this.outcome = h('div', { hidden: true },
      h('div', { class: 'mg-two' },
        h('section', { 'aria-label': 'Request' }, h('h4', {}, 'What arrives'), this.asked),
        h('section', { 'aria-label': 'Answer' }, h('h4', {}, 'What goes back'), this.answered)),
      h('section', { 'aria-label': 'What it means' }, this.verdictLine, this.nextLine,
        h('p', { class: 'mg-note' }, 'Content-Type, Accept and _meta are left out in both boxes.')));
    this.append(h('section', { 'aria-label': 'You write the request' },
      h('div', { class: 'mg-form' },
        field('token', 'token', [['', 'none'], ['ana', 'Ana: may read'], ['boss', 'boss: may read and restart'], ['old', 'old: ended yesterday'], ['mail', 'mail: made for the mail server']]),
        field('action', 'in the body', [['last_deploy', 'tools/call last_deploy'], ['restart_service', 'tools/call restart_service'], ['tools/list']]),
        field('named', 'header Mcp-Name', [['same', 'the same as the body'], ['last_deploy'], ['restart_service'], ['none', 'left out']]),
        field('origin', 'header Origin', [['', 'none: not a browser'], ['https://app.example', 'https://app.example (allowed)'], ['https://evil.example']])),
      h('button', { type: 'button', class: 'btn primary', onclick: () => this.send() }, 'Send')), this.outcome);
  }

  get value() { return this.last ? JSON.stringify(this.last) : undefined; }

  send() {
    this.last = Object.fromEntries(Object.entries(this.controls).map(([name, control]) => [name, control.value]));
    const http = build(this.last);
    const reply = frontDoor(http);
    const { _meta, ...params } = http.message.params;
    this.asked.textContent = [`POST ${URL_HERE}`, ...Object.entries(http.headers).map(([name, value]) => `${SPELL[name]}: ${value}`), '',
      JSON.stringify({ method: http.message.method, ...(Object.keys(params).length ? { params } : {}) }, null, 2)].join('\n');
    this.answered.textContent = [`${reply.status} ${LINES[reply.status]}`, ...(reply.challenge ? [`WWW-Authenticate: ${reply.challenge}`] : []),
      ...(reply.body ? ['', typeof reply.body === 'string' ? reply.body : JSON.stringify(reply.body, null, 2)] : [])].join('\n');
    const passed = reply.stop === 4;
    this.verdictLine.className = passed ? '' : 'bad';
    this.verdictLine.textContent = passed ? 'All four checks passed. The desk answered.' : `Stopped at check ${reply.stop + 1} of 4: ${CHECKS[reply.stop].question}`;
    this.nextLine.textContent = passed ? (this.last.action === 'restart_service' ? 'In this toy, checkout has now been restarted.' : 'The next request is checked again from the start.') : NEXT[reply.stop];
    this.outcome.hidden = false;
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: mcp-front-door ---------- */

function door(input) {
  if (!input) throw Object.assign(new Error('Press Send above first.'), { notReady: true });
  const choice = JSON.parse(input);
  const http = build(choice);
  const { headers, message } = http;
  const reply = frontDoor(http);
  const { stop, status } = reply;
  const what = message.params.name ?? message.method;
  const looksAt = [
    headers.origin ?? 'no Origin', headers.authorization ?? 'no token', `${headers['mcp-name'] ?? 'no name'} / ${message.params.name ?? 'no name'}`,
    choice.token && has(TOKENS, choice.token) ? TOKENS[choice.token].scope : '-', what,
  ];

  /* Five stops from left to right, or from top to bottom on a phone. at: where the request is (-1: outside). */
  const scene = (at, back) => (layer, api) => {
    const spot = (i) => (api.narrow ? { x: 126, y: 14 + i * 68, w: 224, h: 52 } : { x: 6 + i * 143, y: 96, w: 136, h: 58 });
    CHECKS.forEach((check, i) => {
      const s = spot(i);
      const stopped = i === stop && i < 4 && at >= stop;
      api.box(`check-${i}`, s.x, s.y, s.w, s.h, check.name, { sub: i <= at ? cut(looksAt[i], api.narrow ? 30 : 19) : ' ', size: 15, on: i === at && !stopped, dim: i > at, cls: stopped ? 'mg-err' : '', k: i <= at ? check.name : null });
    });
    const s = spot(Math.max(at, 0));
    const outside = at < 0;
    if (!back) {
      if (api.narrow) api.box('request', 6, s.y + 6, 106, 40, cut(what, 15), { size: 12, on: true, k: null });
      else api.box('request', s.x, outside ? 14 : 30, 136, 40, cut(what, 17), { size: 13, on: true, k: null });
    } else {
      const label = `${status} ${LINES[status]}`;
      if (api.narrow) api.box('reply', 6, s.y + 1, 106, 50, `${status}`, { sub: LINES[status], size: 15, on: status === 200, cls: status === 200 ? '' : 'mg-err', k: 'answer' });
      else api.box('reply', Math.min(Math.max(s.x - 13, 6), 552), 184, 162, 44, label, { size: 15, on: status === 200, cls: status === 200 ? '' : 'mg-err', k: 'answer' });
    }
  };
  const seen = (at) => Object.fromEntries(CHECKS.slice(0, at + 1).map((check, i) => [check.name, looksAt[i]]));
  const good = ['No foreign web page.', 'A good token for this server.', 'Header and body agree.', 'The token allows it.', 'The tool runs.'];
  const steps = [{ caption: `A request arrives: ${what}.`, why: 'It has to bring everything with it. The server remembers no earlier one.', render: scene(-1, false), data: { request: { headers, method: message.method } } }];
  for (let i = 0; i <= stop; i += 1) {
    steps.push({ caption: i < stop || stop === 4 ? good[i] : `Check ${i + 1} stops it.`, why: i < 4 ? CHECKS[i].question : null, render: scene(i, false), data: seen(i) });
  }
  const why = stop === 4 ? 'All checks passed. The next request starts at the first check again.' : NEXT[stop];
  steps.push({
    caption: `${status} ${LINES[status]} goes back.`, why, render: scene(stop, true),
    data: { ...seen(stop), answer: reply.challenge ? { status, 'WWW-Authenticate': reply.challenge } : { status, body: reply.body } },
    ask: { q: 'Which status goes back?', choices: ['200', '400', '401', '403'], accept: String(status), reveal: why },
  });
  return { height: 250, steps };
}

if (!customElements.get('mcp-gate')) customElements.define('mcp-gate', McpGate);
window.LA.flows.register('mcp-front-door', door);
