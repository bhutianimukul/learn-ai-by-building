// "MCP 1: why it exists" lesson: the <mcp-wiring> and the flow "mcp-wiring".
// The three tools, the made-up record and the way a call travels are copied from code/_lib/mcp_wiring.py. If that file
// changes, change this copy too. No model runs here: the requests are built from what the reader chose.

/* ---------- the port of mcp_wiring.py (pure: compared with the Python by a script) ---------- */

const RUNBOOKS = { checkout: 'Restart one instance at a time. Watch the queue.', billing: 'Do not restart during the nightly run (01:00 to 02:00).' };
const DEPLOYS = { checkout: 'v412, today 09:40', billing: 'v88, 3 days ago', search: 'v230, yesterday 16:05' };
const TICKETS = { checkout: ['T-71 card payments time out'], billing: [], search: ['T-64 slow results', 'T-69 empty page'] };
const has = (o, k) => Object.hasOwn(o, k);

/** What each tool is really given, what it really answers, and what that means: text and whether it is an error. */
const TOOLS = {
  get_runbook(service) {
    const call = `read_runbook(${JSON.stringify(service)})`;
    return has(RUNBOOKS, service)
      ? { call, answer: JSON.stringify(RUNBOOKS[service]), text: RUNBOOKS[service], bad: false }
      : { call, answer: `KeyError: ${JSON.stringify(service)}`, text: `no runbook for ${service}`, bad: true };
  },
  last_deploy(service) {
    const call = `deploys last --service ${/^[\w.-]+$/.test(service) ? service : JSON.stringify(service)}`;
    return has(DEPLOYS, service)
      ? { call, answer: `exit code 0 · ${DEPLOYS[service]}`, text: DEPLOYS[service], bad: false }
      : { call, answer: `exit code 1 · stderr: no service named ${service}`, text: `no service named ${service}`, bad: true };
  },
  open_tickets(service) {
    const call = `GET /tickets?service=${encodeURIComponent(service)}`;
    return has(TICKETS, service)
      ? { call, answer: `200 · ${JSON.stringify({ tickets: TICKETS[service] })}`, text: TICKETS[service].join('; ') || 'no open tickets', bad: false }
      : { call, answer: `400 · ${JSON.stringify({ error: `unknown service ${service}` })}`, text: `unknown service ${service}`, bad: true };
  },
};

/** One call, all the way there and back. */
function trace(app, tool, service) {
  const native = TOOLS[tool](service);
  const { text, bad } = native;
  const chat = app === 'chat';
  return {
    request: chat
      ? { type: 'tool_use', id: 'toolu_1', name: tool, input: { service } }
      : { type: 'function_call', id: 'fc_1', call_id: 'call_1', name: tool, arguments: `{"service": ${JSON.stringify(service)}}` },
    call: { method: 'tools/call', params: { name: tool, arguments: { service } } },
    native,
    result: { content: [{ type: 'text', text }], isError: bad },
    reply: chat
      ? { type: 'tool_result', tool_use_id: 'toolu_1', content: text, is_error: bad }
      : { type: 'function_call_output', call_id: 'call_1', output: bad ? `Error: ${text}` : text },
  };
}
const pieces = (tools, apps) => ({ hand: tools * apps, protocol: tools + apps });

/* ---------- names in the drawing. The first two apps and the first three tools are the ones you can call ---------- */

const APPS = ['chat', 'editor', 'terminal', 'phone app'];
const TOOL_NAMES = ['runbooks', 'deploys', 'tickets', 'metrics', 'logs', 'wiki'];
const CALLS = ['get_runbook', 'last_deploy', 'open_tickets'];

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
const svg = (tag, attrs = {}, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const CSS = `
.part > mcp-wiring { max-width: var(--wide); clear: right; }
mcp-wiring { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
mcp-wiring p { margin: 0; }
mcp-wiring section { padding: var(--box); }
mcp-wiring section + section { border-top: 1px solid var(--line); }
.part mcp-wiring h4 { margin: 0 0 .8rem; }
mcp-wiring .mw-controls { display: flex; flex-wrap: wrap; gap: 1rem 2rem; }
mcp-wiring .mw-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
mcp-wiring .mw-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
mcp-wiring .mw-row output { min-width: 1.5rem; text-align: center; font-weight: 600; font-variant-numeric: tabular-nums; }
mcp-wiring .mw-row .step { min-width: 2.75rem; padding-inline: .5rem; }
mcp-wiring .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 12%, transparent); }
mcp-wiring .mw-main { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 1.25rem 2rem; align-items: center; margin-top: 1.25rem; }
mcp-wiring .mw-main svg { display: block; width: 100%; height: auto; }
mcp-wiring .mw-count { font-size: 1.125rem; line-height: 1.6; }
mcp-wiring .mw-count b { font-variant-numeric: tabular-nums; }
mcp-wiring .mw-now { font-weight: 600; }
mcp-wiring .mw-note { margin-top: .6rem; color: var(--muted); font-size: .9375rem; line-height: 1.55; }
mcp-wiring rect { fill: var(--bg); stroke: var(--control); }
mcp-wiring .mw-line { stroke: var(--muted); fill: none; }
mcp-wiring .mw-dot { fill: var(--text); }
mcp-wiring .mw-hot { stroke: var(--bad); } mcp-wiring circle.mw-hot { fill: var(--bad); } mcp-wiring rect.mw-hot { stroke-width: 2; }
mcp-wiring svg text { fill: var(--text); font: 400 13px var(--sans); }
mcp-wiring svg text.soft { fill: var(--muted); font-size: 12px; }
mcp-wiring .mw-fields { display: flex; flex-wrap: wrap; gap: .8rem 1.25rem; margin-bottom: 1rem; }
mcp-wiring .mw-fields > div { flex: 1 1 10rem; min-width: 0; }
mcp-wiring .mw-fields :is(select, input) { width: 100%; }
mcp-wiring ol { margin: 0; padding: 0; list-style: none; }
mcp-wiring li { display: grid; grid-template-columns: 15rem minmax(0, 1fr); gap: .3rem 1rem; align-items: baseline; margin: 0; padding: .6rem 0; border-top: 1px solid var(--line); }
mcp-wiring li code { overflow-wrap: anywhere; white-space: pre-wrap; background: none; padding: 0; font-size: .875rem; line-height: 1.55; }
mcp-wiring li.mw-wire { border-left: 3px solid var(--accent); padding-left: .75rem; }
@container (max-width: 640px) {
  mcp-wiring .mw-main, mcp-wiring li { grid-template-columns: minmax(0, 1fr); }
}`;

class McpWiring extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('mcp-wiring-css')) document.head.append(h('style', { id: 'mcp-wiring-css' }, CSS));
    this.state = { tools: 3, apps: 2, mode: 'hand', changed: null, app: 'chat', tool: 'last_deploy', service: 'checkout' };
    const uid = `mw-${Math.random().toString(36).slice(2, 8)}`;
    // The flow listens for this element's own events, not for those of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const set = (patch) => {
      Object.assign(this.state, patch);
      if (this.state.changed >= this.state.tools) this.state.changed = null;
      this.draw();
      this.dispatchEvent(new Event('input', { bubbles: true }));
    };
    this.steppers = [];
    const stepper = (label, field, max) => {
      const out = h('output', { 'aria-live': 'polite' });
      const less = h('button', { type: 'button', class: 'btn step', 'aria-label': `Fewer ${field}`, onclick: () => { if (this.state[field] > 1) set({ [field]: this.state[field] - 1 }); } }, '−');
      const more = h('button', { type: 'button', class: 'btn step', 'aria-label': `More ${field}`, onclick: () => { if (this.state[field] < max) set({ [field]: this.state[field] + 1 }); } }, '+');
      // aria-disabled and not disabled: a disabled button would drop the keyboard focus at the limit.
      this.steppers.push(() => { out.textContent = this.state[field]; less.setAttribute('aria-disabled', this.state[field] === 1); more.setAttribute('aria-disabled', this.state[field] === max); });
      return h('div', { role: 'group', 'aria-label': label }, h('span', { class: 'mw-label' }, label), h('div', { class: 'mw-row' }, less, out, more));
    };
    this.modes = Object.entries({ hand: 'By hand', protocol: 'One protocol' }).map(([mode, label]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => set({ mode }) }, label);
      b.mode = mode;
      return b;
    });
    this.toolRow = h('div', { class: 'mw-row' });
    this.toolButtons = TOOL_NAMES.map((name, i) => h('button', { type: 'button', class: 'btn', onclick: () => set({ changed: this.state.changed === i ? null : i }) }, name));
    this.toolRow.append(...this.toolButtons);
    this.picture = svg('svg', { role: 'img' });
    this.count = h('p', { class: 'mw-count' });
    this.said = h('p', { class: 'mw-note', role: 'status' });
    const field = (label, control) => { control.id = `${uid}-${label}`; return h('div', {}, h('label', { class: 'mw-label', for: control.id }, label), control); };
    const app = h('select', { onchange: () => set({ app: app.value }) }, h('option', { value: 'chat' }, 'chat (Anthropic’s shape)'), h('option', { value: 'editor' }, 'editor (OpenAI’s shape)'));
    const tool = h('select', { onchange: () => set({ tool: tool.value }) }, ...CALLS.map((c) => h('option', { value: c }, c)));
    const service = h('input', { type: 'text', maxlength: 40, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', oninput: () => set({ service: service.value }) });
    [app.value, tool.value, service.value] = [this.state.app, this.state.tool, this.state.service];
    this.hops = h('ol', {});
    this.append(
      h('section', { 'aria-label': 'Who is connected to what' },
        h('div', { class: 'mw-controls' }, stepper('Tools', 'tools', 6), stepper('Apps', 'apps', 4),
          h('div', { role: 'group', 'aria-label': 'How they are connected' }, h('span', { class: 'mw-label' }, 'How they are connected'), h('div', { class: 'mw-row' }, ...this.modes))),
        h('div', { class: 'mw-main' }, this.picture, h('div', {}, this.count, this.said)),
        h('div', { role: 'group', 'aria-label': 'Change one tool', style: 'margin-top:1.1rem' }, h('span', { class: 'mw-label' }, 'Change one tool'), this.toolRow)),
      h('section', { 'aria-label': 'One call' },
        h('h4', {}, 'One call, there and back'),
        h('div', { class: 'mw-fields' }, field('App', app), field('Tool', tool), field('Service', service)),
        this.hops,
        h('p', { class: 'mw-note' }, 'Computed in this page from a made-up record: checkout, billing and search. Try a service that does not exist. No model wrote the request.')));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  draw() {
    const { tools, apps, mode, changed } = this.state;
    const n = pieces(tools, apps);
    this.steppers.forEach((sync) => sync());
    this.modes.forEach((b) => b.setAttribute('aria-pressed', String(b.mode === mode)));
    this.toolButtons.forEach((b, i) => { b.hidden = i >= tools; b.setAttribute('aria-pressed', String(changed === i)); });
    this.drawPicture();

    const hand = h('span', { class: mode === 'hand' ? 'mw-now' : '' }, `By hand: ${tools} × ${apps} = `, h('b', {}, String(n.hand)));
    const protocol = h('span', { class: mode === 'protocol' ? 'mw-now' : '' }, `One protocol: ${tools} + ${apps} = `, h('b', {}, String(n.protocol)));
    this.count.replaceChildren(hand, h('br'), protocol);
    const gap = n.hand - n.protocol;
    this.said.textContent = changed === null
      ? (gap > 0 ? `The protocol saves ${plural(gap, 'piece')} of code.` : gap === 0 ? 'A tie.' : `The protocol costs ${plural(-gap, 'piece')} more.`)
      : `${TOOL_NAMES[changed]} changed. Pieces to edit: ${apps} by hand, 1 through the protocol. The tool is broken for ${plural(apps, 'app')} until then, either way.`;

    const t = trace(this.state.app, this.state.tool, this.state.service);
    const hop = (label, text, wire) => h('li', { class: wire ? 'mw-wire' : '' }, h('span', { class: 'mw-label' }, label), h('code', {}, typeof text === 'string' ? text : JSON.stringify(text)));
    const between = mode === 'protocol';
    this.hops.replaceChildren(...[
      hop('The app asks, in its own shape', t.request),
      between && hop('Client to server', t.call, true),
      hop(between ? 'The server calls the tool' : 'The adapter calls the tool', t.native.call),
      hop('The tool answers in its own way', t.native.answer),
      between && hop('Server to client', t.result, true),
      hop('The app gets, in its own shape', t.reply),
    ].filter(Boolean));
  }

  /** Apps on the left, tools on the right. A dot is one adapter. A small box is a client or a server. */
  drawPicture() {
    const { tools, apps, mode, changed } = this.state;
    const height = Math.max(tools, apps) * 46 + 8;
    const at = (i, n) => (height / n) * (i + 0.5);
    const node = (x, w, y, text, hot) => [svg('rect', { x, y: y - 15, width: w, height: 30, rx: 7, class: hot ? 'mw-hot' : '' }), svg('text', { x: x + w / 2, y: y + 4.5, 'text-anchor': 'middle' }, text)];
    const out = [];
    if (mode === 'hand') {
      const dots = [];
      for (let a = 0; a < apps; a++) {
        for (let t = 0; t < tools; t++) {
          const [y1, y2, hot] = [at(a, apps), at(t, tools), changed === t ? ' mw-hot' : ''];
          out.push(svg('path', { d: `M84 ${y1} L276 ${y2}`, class: `mw-line${hot}` }));
          dots.push(svg('circle', { cx: 218, cy: y1 + (y2 - y1) * (134 / 192), r: 4.5, class: `mw-dot${hot}` })); // near the tools, where lines are apart
        }
      }
      out.push(...dots);
    } else {
      const mid = height / 2;
      for (let a = 0; a < apps; a++) out.push(svg('path', { d: `M84 ${at(a, apps)} L180 ${mid}`, class: 'mw-line' }), svg('circle', { cx: 108, cy: at(a, apps) + (mid - at(a, apps)) * 0.25, r: 4.5, class: 'mw-dot' }));
      for (let t = 0; t < tools; t++) {
        const hot = changed === t ? ' mw-hot' : '';
        out.push(svg('path', { d: `M276 ${at(t, tools)} L180 ${mid}`, class: `mw-line${hot}` }), svg('circle', { cx: 252, cy: at(t, tools) + (mid - at(t, tools)) * 0.25, r: 4.5, class: `mw-dot${hot}` }));
      }
      out.push(...node(149, 62, mid, 'protocol'));
    }
    for (let a = 0; a < apps; a++) out.push(...node(4, 80, at(a, apps), APPS[a]));
    for (let t = 0; t < tools; t++) out.push(...node(276, 80, at(t, tools), TOOL_NAMES[t], changed === t));
    this.picture.setAttribute('viewBox', `0 0 360 ${height}`);
    this.picture.setAttribute('aria-label', mode === 'hand'
      ? `${plural(apps, 'app')} on the left, ${plural(tools, 'tool')} on the right, a line for every pair: ${tools * apps} adapters.`
      : `${plural(apps, 'app')} and ${plural(tools, 'tool')}, each joined once to the protocol: ${tools + apps} pieces.`);
    this.picture.replaceChildren(...out);
  }
}

/* ---------- flow: mcp-wiring ---------- */

function mcpWiringFlow(input) {
  const s = input ? JSON.parse(input) : { tools: 3, apps: 2, app: 'chat', tool: 'last_deploy', service: 'checkout' };
  const { tools, apps } = s;
  const n = pieces(tools, apps);
  const t = trace(s.app, s.tool, s.service);
  // The call in the last steps uses an app and a tool that are in the drawing.
  const a0 = Math.min(['chat', 'editor'].indexOf(s.app), apps - 1);
  const t0 = CALLS.indexOf(s.tool);
  const shown = a0 === ['chat', 'editor'].indexOf(s.app) && t0 < tools;
  const height = Math.max(tools + 1, apps, 4) * 46 + 16;

  const place = (api, total) => {
    const [w, right, left] = api.narrow ? [82, 274, 4] : [130, 580, 10];
    const at = (i, k) => 8 + ((height - 16) / k) * (i + 0.5);
    return { w, left, right, app: (i) => at(i, apps), tool: (i) => at(i, total), mid: api.narrow ? 180 : 360, midY: height / 2 };
  };
  const nodes = (api, total = tools, on = {}) => {
    const p = place(api, total);
    for (let i = 0; i < apps; i++) api.box(`app-${i}`, p.left, p.app(i) - 17, p.w, 34, APPS[i], { k: null, on: on.app === i });
    for (let i = 0; i < total; i++) api.box(`tool-${i}`, p.right, p.tool(i) - 17, p.w, 34, TOOL_NAMES[i] ?? 'one more', { k: null, on: on.tool === i || i >= tools });
    return p;
  };
  const line = (api, id, x1, y1, x2, y2, on) => api.h('path', { 'data-id': id, class: `fa${on ? ' on' : ''}`, d: `M${x1} ${y1} L${x2} ${y2}` });
  const hub = (api, p) => api.box('hub', p.mid - (api.narrow ? 36 : 56), p.midY - 19, api.narrow ? 72 : 112, 38, 'protocol', { k: null });

  const alone = (layer, api) => { nodes(api); };
  const byHand = (layer, api) => {
    const p = place(api, tools);
    for (let a = 0; a < apps; a++) for (let i = 0; i < tools; i++) line(api, `pair-${a}-${i}`, p.left + p.w, p.app(a), p.right, p.tool(i), false);
    nodes(api);
  };
  const spokes = (on = {}, total = tools) => (layer, api) => {
    const p = place(api, total);
    for (let a = 0; a < apps; a++) line(api, `client-${a}`, p.left + p.w, p.app(a), p.mid, p.midY, on.app === a);
    for (let i = 0; i < total; i++) line(api, `server-${i}`, p.right, p.tool(i), p.mid, p.midY, on.tool === i || i >= tools);
    hub(api, p);
    nodes(api, total, on);
    if (on.packet) {
      const [w, y] = [api.narrow ? 120 : 190, p.midY - 62];
      api.box('packet', p.mid - w / 2, y, w, 30, on.packet, { on: true, k: on.k, mono: !api.narrow, size: 13 });
    }
  };

  const steps = [
    { caption: `${plural(tools, 'tool')}, ${plural(apps, 'app')}, nothing connected.`, why: 'Each tool is called in its own way. Each app has its own message shape.', render: alone, data: { tools, apps } },
    { caption: `By hand: ${plural(n.hand, 'adapter')}, one for every pair.`, why: 'Each one knows an app’s shape and a tool’s way of being called.', render: byHand, data: { by_hand: `${tools} × ${apps} = ${n.hand}` },
      ask: { q: 'Every app connects to every tool. How many adapters?', kind: 'number', accept: n.hand, reveal: `${tools} × ${apps} = ${n.hand}.` } },
    { caption: `One protocol: ${plural(tools, 'server')} and ${plural(apps, 'client')}, ${n.protocol} pieces.`, why: 'The box in the middle is an agreement, not a machine. No message stops there.', render: spokes(), data: { protocol: `${tools} + ${apps} = ${n.protocol}` },
      ask: { q: 'Now each side learns one shared way. How many pieces?', kind: 'number', accept: n.protocol, reveal: `One server for each tool and one client for each app: ${tools} + ${apps} = ${n.protocol}.` } },
  ];
  if (shown) {
    steps.push(
      { caption: `The ${APPS[a0]} asks for ${s.tool}. Its client sends tools/call.`, why: 'The server does not learn which app is asking.', render: spokes({ app: a0, tool: t0, packet: 'tools/call', k: 'call' }), data: { request: t.request, call: t.call } },
      { caption: `The server calls the tool and answers${t.native.bad ? ' with isError: true' : ''}.`, why: `The tool was given: ${t.native.call}`, render: spokes({ app: a0, tool: t0, packet: 'result', k: 'result' }), data: { tool: t.native.call, result: t.result, reply: t.reply } },
    );
  }
  steps.push({ caption: 'One more tool: one more server, and no app changes.', why: `By hand it would be ${plural(apps, 'more adapter')}, one in each app.`, render: spokes({}, tools + 1), data: { by_hand: `+${apps}`, protocol: '+1' },
    ask: { q: 'A new tool arrives. By hand, how many new adapters?', kind: 'number', accept: apps, reveal: `${apps}: one for each app. Through the protocol it is always 1.` } });
  return { height, steps };
}

if (!customElements.get('mcp-wiring')) customElements.define('mcp-wiring', McpWiring);
window.LA.flows.register('mcp-wiring', mcpWiringFlow);
