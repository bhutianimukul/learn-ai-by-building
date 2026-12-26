// "MCP 8: old against new" lesson: the <era-desk> and the flow "who-can-talk".
// The pairs and the signs are copied from code/_lib/mcp_eras.py, where the pairs come from real messages between our own
// servers and clients. If that file changes, change this copy too. Nothing connects to a real server.

export const OLD_SIGNS = [
  [/["`']initialize["`']|\.initialize\(/, 'the initialize handshake'], [/notifications\/initialized/, 'notifications/initialized'],
  [/mcp-session-id/i, 'the header Mcp-Session-Id'], [/last-event-id/i, 'resuming with Last-Event-ID'],
  [/logging\/setLevel/, 'logging/setLevel'], [/resources\/(un)?subscribe/, 'resources/subscribe'],
  [/mcp\.server\.fastmcp/, 'the import mcp.server.fastmcp (Python SDK 1)'],
];
export const NEW_SIGNS = [
  [/server\/discover/, 'server/discover'], [/io\.modelcontextprotocol\/(protocolVersion|client|server)/, "_meta with the protocol's own keys"],
  [/\bresultType\b/, 'resultType'], [/\binput_required\b/, 'input_required'], [/subscriptions\/listen/, 'subscriptions/listen'],
  [/\bttlMs\b/, 'ttlMs'], [/\bMCPServer\b/, 'MCPServer (Python SDK 2)'],
];
const signs = (text, patterns) => patterns.filter(([p]) => p.test(text)).map(([, name]) => name);
export function dateIt(text) {
  const [old, fresh] = [signs(text, OLD_SIGNS), signs(text, NEW_SIGNS)];
  return [old.length && fresh.length ? 'both: read it' : old.length ? 'old' : fresh.length ? 'new' : 'no sign', old, fresh];
}

const OPEN = ['initialize', 'notifications/initialized'];
/** [does it work, the messages that the client sends] */
export function meet(client, server) {
  if (client === 'new') return [server !== 'old', ['tools/list']];
  if (client === 'old') return server === 'new' ? [false, ['initialize']] : [true, [...OPEN, 'tools/list']];
  return [true, server === 'old' ? ['server/discover', ...OPEN, 'tools/list'] : ['server/discover', 'tools/list']];
}

const SAMPLES = {
  'A 2025 page': 'After successful initialization, the client MUST send an `initialized` notification to indicate it is ready to begin normal operations: { "jsonrpc": "2.0", "method": "notifications/initialized" }',
  'A 2026 page': "Servers MUST implement server/discover. Clients MAY call it before sending any other requests to learn the server's supported versions up front, but are not required to",
  'Code for SDK 1': 'from mcp.server.fastmcp import FastMCP\nmcp = FastMCP("Demo")',
  'The list of changes': 'Make MCP stateless: remove the `initialize`/`notifications/initialized` handshake. Every request now carries its protocol version and client capabilities in `_meta` (`io.modelcontextprotocol/protocolVersion`, `io.modelcontextprotocol/clientCapabilities`).',
  'Advice without code': 'Say in the description of a tool when it should be used, and when not.',
};
const MEANING = {
  old: 'Only old signs. Written for a protocol before 2026-07-28, or for the first SDK.',
  new: 'Only new signs. Now ask where the code keeps what it must remember.',
  'both: read it': 'Signs of both. It may explain the change, or mix two sources. Read it.',
  'no sign': 'No sign. That says nothing about its date.',
};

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
era-desk { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
era-desk p { margin: 0; line-height: 1.5; }
era-desk section { padding: var(--box); min-width: 0; }
era-desk section + section { border-top: 1px solid var(--line); }
era-desk .ed-pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
era-desk fieldset { margin: 0; padding: 0; border: 0; min-width: 0; }
era-desk legend, era-desk .ed-label { display: block; padding: 0; margin: 0 0 .4rem; color: var(--muted); font-size: .875rem; }
era-desk fieldset label { display: flex; gap: .5rem; align-items: center; min-height: 2rem; }
era-desk fieldset input { flex: none; margin: 0; }
era-desk .ed-out { margin-top: .8rem; }
era-desk .ed-ok { color: var(--ok); }
era-desk .ed-bad { color: var(--bad); }
era-desk textarea { display: block; width: 100%; box-sizing: border-box; min-height: 7.5rem; font: .8125rem/1.5 var(--mono); }
era-desk .ed-row { display: flex; flex-wrap: wrap; gap: .5rem; margin: 0 0 .8rem; }
era-desk ul { margin: .5rem 0 0; padding-left: 1.2rem; }
era-desk ul:empty { display: none; }
@container (max-width: 420px) { era-desk .ed-pair { grid-template-columns: minmax(0, 1fr); } }
.fb.ed-err { stroke: var(--bad); } .ft.ed-err { fill: var(--bad); }`;
if (!document.getElementById('era-desk-css')) document.head.append(h('style', { id: 'era-desk-css' }, CSS));

class EraDesk extends HTMLElement {
  connectedCallback() {
    if (this.pick) return;
    const uid = `ed-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, so typing in the text box does not restart it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.pick = { client: 'old', server: 'new' };
    const group = (side) => h('fieldset', {}, h('legend', {}, side === 'client' ? 'The client speaks' : 'The server speaks'),
      ...[['old', 'old: 2025-06-18'], ['new', 'new: 2026-07-28'], ['both', 'both']].map(([era, label]) => h('label', {},
        h('input', { type: 'radio', name: `${uid}-${side}`, value: era, checked: this.pick[side] === era, onchange: () => { this.pick[side] = era; this.showPair(true); } }), label)));
    this.outcome = h('p', { class: 'ed-out', role: 'status' });
    this.box = h('textarea', { id: `${uid}-text`, spellcheck: 'false', oninput: () => this.showText() });
    this.verdict = h('p', { class: 'ed-out', role: 'status' });
    this.found = h('ul');
    this.append(
      h('section', { 'aria-label': 'Client and server' }, h('div', { class: 'ed-pair' }, group('client'), group('server')), this.outcome),
      h('section', { 'aria-label': 'Date a text' },
        h('div', { class: 'ed-row' }, ...Object.entries(SAMPLES).map(([name, text]) => h('button', { type: 'button', class: 'btn', onclick: () => { this.box.value = text; this.showText(); } }, name))),
        h('label', { class: 'ed-label', for: this.box.id }, 'A piece of a tutorial. It stays in your browser'), this.box, this.verdict, this.found));
    this.showPair(false);
    this.showText();
  }

  get value() { return this.pick ? JSON.stringify(this.pick) : undefined; }

  showPair(tell) {
    const [works, sent] = meet(this.pick.client, this.pick.server);
    this.outcome.className = `ed-out ${works ? 'ed-ok' : 'ed-bad'}`;
    this.outcome.textContent = `${works ? 'Works' : 'Fails'}. The client sends: ${sent.join(', ')}.`;
    if (tell) this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  showText() {
    const text = this.box.value;
    const [verdict, old, fresh] = dateIt(text);
    this.verdict.textContent = text.trim() ? `${verdict[0].toUpperCase()}${verdict.slice(1)}. ${MEANING[verdict]}` : 'Paste a text, or press a sample.';
    this.found.replaceChildren(...old.map((s) => h('li', {}, `old: ${s}`)), ...fresh.map((s) => h('li', {}, `new: ${s}`)));
  }
}

/* ---------- flow: who-can-talk ---------- */

const WHY = {
  initialize: 'The old opening. It carries the version once, for the whole connection.',
  'notifications/initialized': 'A notification. Nobody answers it.',
  'server/discover': 'A client that speaks both asks first: who are you?',
};
/** What the server says to one message: [text, is it a failure]. */
function answerTo(method, client, server, saidHello) {
  if (method === 'notifications/initialized') return ['(no answer)', false];
  if (method === 'initialize') return server === 'new' ? ['error: missing _meta', true] : ['version 2025-06-18', false];
  if (method === 'server/discover') return server === 'old' ? ['error: Not initialized', false] : ['I speak 2026-07-28', false];
  return server === 'old' && !saidHello ? ['error: Not initialized', true] : ['the list of tools', false];
}

function whoCanTalk(input) {
  if (!input) throw Object.assign(new Error('Choose a client and a server above first.'), { notReady: true });
  const { client, server } = JSON.parse(input);
  const [works, sent] = meet(client, server);
  const name = { old: '2025-06-18', new: '2026-07-28', both: 'both eras' };
  const scene = (sentText, backText, bad, list) => (layer, api) => {
    const [w, right] = api.narrow ? [128, 226] : [180, 534];
    api.box('client', 6, 14, w, 60, 'client', { sub: name[client], on: Boolean(sentText) && !backText, k: null });
    api.box('server', right, 14, w, 60, 'server', { sub: name[server], on: Boolean(backText), k: null });
    if (sentText) {
      api.arrow('go', 12, 118, api.narrow ? 348 : 708, 118, { on: !backText });
      api.text('go-text', api.narrow ? 180 : 360, 108, sentText, { anchor: 'middle', mono: true, size: 14, k: null });
    }
    if (backText) {
      api.arrow('back', api.narrow ? 348 : 708, 160, 12, 160, { on: true });
      api.text('back-text', api.narrow ? 180 : 360, 150, backText, { anchor: 'middle', mono: true, size: 14, cls: bad ? 'ed-err' : undefined, k: null });
    }
    if (list) api.text('end', api.narrow ? 180 : 360, 200, list, { anchor: 'middle', on: !bad, cls: bad ? 'ed-err' : undefined, k: null });
  };
  const steps = [{ caption: `A client (${name[client]}) meets a server (${name[server]}).`, why: 'The client opens. A server never speaks first.', render: scene(), data: { client: name[client], server: name[server] } }];
  let saidHello = false;
  for (const method of sent) {
    const [text, bad] = answerTo(method, client, server, saidHello);
    const modernTools = method === 'tools/list' && !saidHello;
    steps.push({ caption: `The client sends ${method}.`, why: WHY[method] ?? (saidHello ? 'No version inside: it was agreed in the hello.' : 'The version travels in this request, in _meta.'), render: scene(method), data: { method, 'version travels in': method === 'initialize' ? 'params' : modernTools || method === 'server/discover' ? '_meta' : 'nowhere' } });
    steps.push({ caption: method === 'notifications/initialized' ? 'No answer. The connection is open.' : `The server answers: ${text}.`,
      why: method === 'server/discover' && server === 'old' ? 'Not an error that only new servers know. So the client says hello the old way.' : bad ? 'This client knows no other way to begin.' : undefined,
      render: scene(method, text, bad), data: { answer: text } });
    if (method === 'notifications/initialized') saidHello = true;
  }
  const last = steps.at(-1);
  const [lastText, lastBad] = answerTo(sent.at(-1), client, server, saidHello);
  last.render = scene(sent.at(-1), lastText, lastBad, works ? `works, after ${sent.length} ${sent.length === 1 ? 'message' : 'messages'} from the client` : 'fails');
  return { height: 220, steps };
}

if (!customElements.get('era-desk')) customElements.define('era-desk', EraDesk);
window.LA.flows.register('who-can-talk', whoCanTalk);
