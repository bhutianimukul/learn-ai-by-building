// "Tool calling" lesson: the <tool-wire> and the flow "tool-round-trip".
// The two replies, the tools, the validator and the pairing rules are copied from code/_lib/tool_calls.py. If that file
// changes, change this copy too. The replies are the vendors' DOCUMENTED EXAMPLES. No model runs here: everything after
// the reply is computed from what the reader chose.

/* ---------- the vendors' documented examples (copied) ---------- */

const ANTHROPIC_RESPONSE = {
  id: 'msg_01Aq9w938a90dw8q',
  model: 'claude-opus-5-6',
  stop_reason: 'tool_use',
  role: 'assistant',
  content: [
    { type: 'text', text: "I'll check the current weather in San Francisco for you." },
    { type: 'tool_use', id: 'toolu_01A09q90qw90lq917835lq9', name: 'get_weather', input: { location: 'San Francisco, CA', unit: 'celsius' } },
  ],
};
const OPENAI_OUTPUT = [
  { id: 'fc_12345xyz', call_id: 'call_12345xyz', type: 'function_call', name: 'get_weather', arguments: '{"location":"Paris, France"}' },
  { id: 'fc_67890abc', call_id: 'call_67890abc', type: 'function_call', name: 'get_weather', arguments: '{"location":"Bogotá, Colombia"}' },
  { id: 'fc_99999def', call_id: 'call_99999def', type: 'function_call', name: 'send_email', arguments: '{"to":"bob@email.com","body":"Hi bob"}' },
];

/* ---------- the two tools ---------- */

const WEATHER = { 'Paris, France': 15, 'Bogotá, Colombia': 18, 'San Francisco, CA': 15 };
const TOOLS = [
  {
    name: 'get_weather',
    description: 'Get the current weather in a given location',
    input_schema: {
      type: 'object',
      properties: {
        location: { type: 'string', description: 'The city and state, e.g. San Francisco, CA' },
        unit: { type: 'string', enum: ['celsius', 'fahrenheit'], description: "The unit of temperature, either 'celsius' or 'fahrenheit'" },
      },
      required: ['location'],
    },
  },
  {
    name: 'send_email',
    description: 'Send a plain-text email to one address. It is sent at once and cannot be recalled.',
    input_schema: {
      type: 'object',
      properties: {
        to: { type: 'string', description: 'One email address, e.g. bob@email.com' },
        body: { type: 'string', description: 'The text of the email' },
      },
      required: ['to', 'body'],
    },
  },
];
const SCHEMAS = Object.fromEntries(TOOLS.map((t) => [t.name, t.input_schema]));
const WRITES = new Set(['send_email']);

/** Each tool returns its text or throws. `outbox` is the side effect you can count. */
const FUNCTIONS = {
  get_weather({ location, unit = 'celsius' }) {
    if (!Object.hasOwn(WEATHER, location)) {
      const near = Object.keys(WEATHER).find((name) => name.toLowerCase().includes(location.toLowerCase()));
      throw new Error(`no weather for "${location}".${near ? ` did you mean "${near}"?` : ` Known locations: ${Object.keys(WEATHER).join('; ')}.`}`);
    }
    const c = WEATHER[location];
    return `${unit === 'fahrenheit' ? Math.round((c * 9) / 5 + 32) : c} degrees ${unit}`;
  },
  send_email({ to, body }, outbox) {
    if (!to.includes('@')) throw new Error(`"${to}" is not an email address. Pass an address such as bob@email.com.`);
    outbox.push({ to, body });
    return `Email sent to ${to}.`;
  },
};
const DOWN = {
  get_weather: 'ConnectionError: the weather service API is not available (HTTP 500)', // the error text of Anthropic's own example
  send_email: 'ConnectionError: the mail server is not available',
};

/* ---------- the dispatcher, as in tool_calls.py ---------- */

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** json.dumps: a space after each comma and colon. With `ascii`, other letters become \uXXXX, as Python does by default. */
function dumps(v, ascii = false) {
  if (Array.isArray(v)) return `[${v.map((x) => dumps(x, ascii)).join(', ')}]`;
  if (isObject(v)) return `{${Object.entries(v).map(([k, x]) => `${dumps(k, ascii)}: ${dumps(x, ascii)}`).join(', ')}}`;
  const s = JSON.stringify(v);
  return ascii ? s.replace(/[\u007f-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`) : s;
}
const TYPES = {
  string: (v) => typeof v === 'string', number: (v) => typeof v === 'number', integer: Number.isInteger,
  boolean: (v) => typeof v === 'boolean', object: isObject, array: Array.isArray,
};

/** Every way the arguments break the schema. [] means they fit. */
function problems(args, schema) {
  const found = schema.required.filter((name) => !Object.hasOwn(args, name)).map((name) => `missing required argument '${name}'`);
  for (const [name, value] of Object.entries(args)) {
    const spec = Object.hasOwn(schema.properties, name) ? schema.properties[name] : null;
    if (!spec) found.push(`unknown argument '${name}'`);
    else if (!TYPES[spec.type](value)) found.push(`'${name}' must be a ${spec.type}, got ${dumps(value, true)}`);
    else if (spec.enum && !spec.enum.includes(value)) found.push(`'${name}' must be one of [${spec.enum.map((x) => `'${x}'`).join(', ')}], got ${dumps(value, true)}`);
  }
  return found;
}

/** One request, one result, whatever happens. `how` says what became of it: ran, raised, invalid, refused or unknown. */
function runCall(call, outcome, outbox) {
  const { id, name, args } = call;
  const fail = (content, how, found = []) => ({ result: { id, content, is_error: true }, how, found });
  if (!Object.hasOwn(FUNCTIONS, name)) return fail(`Error: no tool named '${name}'. The tools are: ${Object.keys(FUNCTIONS).join(', ')}.`, 'unknown');
  const found = problems(args, SCHEMAS[name]);
  if (found.length) return fail(`Error: ${found.join('; ')}`, 'invalid', found);
  if (outcome === 'refused') {
    return fail(WRITES.has(name) ? `Not executed: ${name} changes something and needs a person's approval.` : 'Not executed: your code refused this call.', 'refused');
  }
  try {
    if (outcome === 'down') throw new Error(DOWN[name]);
    return { result: { id, content: FUNCTIONS[name](args, outbox), is_error: false }, how: 'ran', found };
  } catch (error) {
    return fail(`Error: ${error.message}`, 'raised');
  }
}

/** Everything that follows from the reader's choices. Lists are in the order of the requests, `order` is the finishing order. */
function dispatch({ calls, outcomes, finishedFirst, matchBy }) {
  const outbox = [];
  const order = calls.map((_, i) => i);
  if (finishedFirst === 'last') order.reverse();
  const runs = [];
  for (const i of order) runs[i] = runCall(calls[i], outcomes[i], outbox);
  // By position, the k-th result to finish is given the id of request number k.
  const finished = order.map((i, k) => (matchBy === 'position' ? { ...runs[i].result, id: calls[k].id } : runs[i].result));
  const sent = calls.map((c) => finished.find((r) => r.id === c.id));
  const carries = []; // carries[i]: which request's id the result of request i ended up with
  order.forEach((i, k) => { carries[i] = calls.findIndex((c) => c.id === finished[k].id); });
  return { order, runs, sent, carries, emails: outbox.length, own: sent.every((r, i) => r.content === runs[i].result.content) };
}

/** Three pairing rules that follow from "one result for each request", which both vendors document. true means the rule holds. */
function rules(calls, results) {
  const asked = calls.map((c) => c.id);
  const answered = results.map((r) => r.id);
  return [
    ['one result for every request', asked.every((i) => answered.includes(i))],
    ['no result for an id nobody asked for', answered.every((i) => asked.includes(i))],
    ['no id answered twice', new Set(answered).size === answered.length],
  ];
}

/* ---------- the two wire shapes ---------- */

const VENDORS = {
  openai: {
    button: 'OpenAI: three requests',
    label: "Example from OpenAI's docs. Not a run of a model.",
    calls: () => OPENAI_OUTPUT.map((item) => ({ id: item.call_id, name: item.name, args: JSON.parse(item.arguments) })),
    reply: (calls) => OPENAI_OUTPUT.map((item, i) => ({ ...item, arguments: JSON.stringify(calls[i].args) })),
    answer: (results) => results.map((r) => ({ type: 'function_call_output', call_id: r.id, output: r.content })),
  },
  anthropic: {
    button: 'Anthropic: one request',
    label: "Example from Anthropic's docs. Not a run of a model.",
    calls: () => ANTHROPIC_RESPONSE.content.filter((b) => b.type === 'tool_use').map((b) => ({ id: b.id, name: b.name, args: b.input })),
    reply(calls) {
      const args = new Map(calls.map((c) => [c.id, c.args]));
      return { ...ANTHROPIC_RESPONSE, content: ANTHROPIC_RESPONSE.content.map((b) => (args.has(b.id) ? { ...b, input: args.get(b.id) } : b)) };
    },
    answer: (results) => ({ role: 'user', content: results.map((r) => ({ type: 'tool_result', tool_use_id: r.id, content: r.content, is_error: r.is_error })) }),
  },
};
const EDITED = 'Edited by you.';
const sourceOf = (state) => (state.edited ? EDITED : VENDORS[state.vendor].label);
const OUTCOMES = { works: 'the tool works', down: 'the tool is down', refused: 'your code refuses it' };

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
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const inWords = (n) => ['none', 'one', 'two', 'three', 'four'][n] ?? String(n);

/* ---------- <tool-wire> ---------- */

const CSS = `
.part > tool-wire { max-width: var(--wide); clear: right; }
tool-wire { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
tool-wire :is(p, ul) { margin: 0; }
tool-wire section { padding: var(--box); }
tool-wire section + section { border-top: 1px solid var(--line); }
.part tool-wire h4 { margin: 0; }
tool-wire .tw-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem 1rem; margin-bottom: .6rem; }
tool-wire .tw-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
tool-wire .tw-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
tool-wire .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
tool-wire pre { margin: .6rem 0 0; background: var(--bg); overflow-x: auto; }
tool-wire .tw-call { display: grid; grid-template-columns: 15rem minmax(0, 1fr) 12.5rem; gap: .4rem 1rem; align-items: start; margin-top: .75rem; padding: .8rem .9rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
tool-wire .tw-call > * { min-width: 0; }
tool-wire .tw-name { display: flex; flex-wrap: wrap; align-items: center; gap: .3rem .6rem; font: 600 .9375rem/1.5 var(--mono); }
tool-wire .tw-id { color: var(--muted); font: 400 .8125rem/1.5 var(--mono); overflow-wrap: anywhere; }
tool-wire .tw-tag { padding: 0 .45rem; border: 1px solid var(--line); border-radius: 6px; color: var(--muted); font: 400 .8125rem/1.5 var(--sans); }
tool-wire .tw-tag.writes { border-color: var(--accent); color: var(--accent); }
tool-wire .tw-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
tool-wire textarea { min-height: 2.5rem; margin: 0; padding: .5rem .75rem; font: 400 .875rem/1.5 var(--mono); field-sizing: content; resize: none; }
tool-wire textarea[aria-invalid=true] { border-color: var(--bad); }
tool-wire select { width: 100%; }
tool-wire .tw-wrong { color: var(--bad); font-size: .875rem; line-height: 1.5; }
tool-wire .tw-wrong:empty { display: none; }
tool-wire .tw-switches { display: flex; flex-wrap: wrap; gap: 1rem 2.5rem; margin-bottom: 1.25rem; }
tool-wire .tw-emails { font-weight: 600; }
tool-wire .tw-out { margin-top: 1.1rem; }
tool-wire .tw-rules { margin-top: .9rem; padding: 0; list-style: none; line-height: 1.6; }
tool-wire .tw-rules li { margin: 0; }
tool-wire .tw-own { margin-top: .75rem; padding-top: .75rem; border-top: 1px solid var(--line); line-height: 1.6; }
tool-wire .ok { color: var(--ok); }
tool-wire .bad { color: var(--bad); }
@container (max-width: 760px) {
  tool-wire .tw-call { grid-template-columns: minmax(0, 1fr); gap: .7rem; }
  tool-wire textarea { min-height: 3.75rem; }
}
.fb.tw-err { stroke: var(--bad); } .ft.tw-err { fill: var(--bad); } .ft.tw-ok { fill: var(--ok); } .fa.tw-err { stroke: var(--bad); }
.tw-lane { fill: none; stroke: var(--line); }
.tw-ghost { fill: none; stroke: var(--line); stroke-dasharray: 4 4; }`;
if (!document.getElementById('tool-wire-css')) document.head.append(h('style', { id: 'tool-wire-css' }, CSS));

class ToolWire extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.uid = `tw-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const button = (label, onclick, cls = 'btn') => h('button', { type: 'button', class: cls, onclick }, label);
    const pick = (field, options) => {
      const made = Object.entries(options).map(([value, label]) => {
        const b = button(label, () => { this.state[field] = value; this.changed(); });
        b.sync = () => b.setAttribute('aria-pressed', String(this.state[field] === value));
        return b;
      });
      this.picks.push(...made);
      return made;
    };
    this.picks = [];
    this.vendorButtons = Object.entries(VENDORS).map(([v, { button: label }]) => {
      const b = button(label, () => { if (this.state.vendor !== v) { this.start(v); this.changed(); } });
      b.vendor = v;
      return b;
    });
    const group = (label, buttons) => h('div', {}, h('span', { class: 'tw-label' }, label), h('div', { class: 'tw-buttons', role: 'group', 'aria-label': label }, ...buttons));

    this.source = h('p', { class: 'tw-note', role: 'status' });
    this.reply = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'The reply, as JSON' });
    this.list = h('div');
    this.out = h('div', { class: 'tw-out' });
    this.emails = h('p', { class: 'tw-emails', role: 'status' });
    this.message = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'The message your code sends back, as JSON' });
    this.ruleList = h('ul', { class: 'tw-rules' });
    this.own = h('p', { class: 'tw-own' });
    this.after = h('div', {},
      h('p', { class: 'tw-label', style: 'margin-top:1rem' }, 'The message your code sends back'), this.message, this.ruleList, this.own,
      h('p', { class: 'tw-note', style: 'margin-top:.75rem' }, 'Each change above runs the requests again, from an empty outbox.'));
    this.out.append(this.emails, this.after);

    this.append(
      h('section', { 'aria-label': 'The reply on the wire' },
        h('div', { class: 'tw-buttons', role: 'group', 'aria-label': 'Vendor', style: 'margin-bottom:1.1rem' }, ...this.vendorButtons),
        h('div', { class: 'tw-head' }, h('h4', {}, 'The reply on the wire'), button('Reset', () => { this.start(this.state.vendor); this.changed(); }, 'btn ghost')),
        this.source, this.reply),
      h('section', { 'aria-label': 'The parsed requests' },
        h('h4', {}, 'The parsed requests'),
        h('p', { class: 'tw-note', style: 'margin-top:.4rem' }, 'You can edit the arguments.'),
        this.list),
      h('section', { 'aria-label': 'Run' },
        h('div', { class: 'tw-switches' },
          group('Finished first', pick('finishedFirst', { first: 'the first request', last: 'the last request' })),
          group('Match results to requests by', pick('matchBy', { id: 'id', position: 'position' }))),
        button('Run the requests', () => { this.state.ran = true; this.changed(); }, 'btn primary'),
        this.out));
    this.start('openai');
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  /** The documented example of one vendor, untouched and not run. */
  start(vendor) {
    const calls = VENDORS[vendor].calls();
    this.state = { vendor, edited: false, calls, outcomes: calls.map(() => 'works'), finishedFirst: 'first', matchBy: 'id', ran: false };
    this.list.replaceChildren(...calls.map((call, i) => this.row(call, i)));
  }

  row(call, i) {
    const id = `${this.uid}-${i}`;
    const wrong = h('p', { class: 'tw-wrong', id: `${id}-w`, role: 'status' });
    const area = h('textarea', { id: `${id}-a`, rows: 1, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-describedby': wrong.id,
      oninput: () => {
        let args;
        try { args = JSON.parse(area.value); } catch { /* said below */ }
        const good = isObject(args);
        wrong.textContent = good ? '' : args === undefined ? 'This is not valid JSON.' : 'This is not a JSON object. Arguments need { and } around them.';
        area.setAttribute('aria-invalid', String(!good));
        if (!good || dumps(args) === dumps(this.state.calls[i].args)) return;
        this.state.calls[i] = { ...this.state.calls[i], args };
        this.state.edited = true;
        this.changed();
      } });
    area.value = dumps(call.args);
    const select = h('select', { id: `${id}-s`, onchange: () => { this.state.outcomes[i] = select.value; this.changed(); } },
      ...Object.entries(OUTCOMES).map(([value, label]) => h('option', { value }, label)));
    const writes = WRITES.has(call.name);
    return h('div', { class: 'tw-call', role: 'group', 'aria-label': `Request ${i + 1}: ${call.name}` },
      h('div', {},
        h('div', { class: 'tw-name' }, call.name, h('span', { class: `tw-tag${writes ? ' writes' : ''}` }, writes ? 'changes something' : 'reads')),
        h('div', { class: 'tw-id' }, call.id)),
      h('div', {}, h('label', { class: 'tw-label', for: area.id }, 'Arguments'), area, wrong),
      h('div', {}, h('label', { class: 'tw-label', for: select.id }, 'What happens'), select));
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { state } = this;
    const { calls, vendor, ran } = state;
    const set = (node, text) => { if (node.textContent !== text) node.textContent = text; };
    this.vendorButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.vendor === vendor)));
    this.picks.forEach((b) => b.sync());
    set(this.source, sourceOf(state));
    set(this.reply, JSON.stringify(VENDORS[vendor].reply(calls), null, 2));
    this.after.hidden = !ran;
    if (!ran) { set(this.emails, 'Nothing has run. Emails sent: 0.'); return; }
    const { sent, emails, own } = dispatch(state);
    set(this.emails, `Emails sent: ${emails}`);
    set(this.message, JSON.stringify(VENDORS[vendor].answer(sent), null, 2));
    const mark = (good) => h('span', { class: good ? 'ok' : 'bad', role: 'img', 'aria-label': good ? 'holds' : 'broken' }, good ? '✓' : '✗');
    this.ruleList.replaceChildren(...rules(calls, sent).map(([text, good]) => h('li', {}, mark(good), ` ${text}`)));
    this.own.replaceChildren(mark(own), ' each request got its own result', ...(own ? [] : [h('span', { class: 'bad' }, '. The rules above cannot see this.')]));
  }
}

/* ---------- flow: tool-round-trip ---------- */

const ESTIMATE = Math.ceil([...dumps(TOOLS)].length / 4);

const SAID = {
  ran: (n) => `${n}: arguments fit, the function ran.`,
  raised: (n) => `${n}: the function raised. The error is the result.`,
  invalid: (n) => `${n}: arguments do not fit. The function did not run.`,
  refused: (n) => `${n}: your code refused it. It still gets a result.`,
  unknown: (n) => `${n}: no such tool. The error is the result.`,
};

/** Up to `lines` lines of at most `width` characters, broken at spaces. */
function wrap(text, width, lines) {
  const out = [''];
  for (const word of text.split(' ')) {
    const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
    if (next.length <= width || !out.at(-1)) out[out.length - 1] = next; else out.push(word);
  }
  const kept = out.slice(0, lines).map((s) => cut(s, width));
  if (out.length > lines && !kept[lines - 1].endsWith('…')) kept[lines - 1] = `${kept[lines - 1].slice(0, width - 1)}…`;
  return kept;
}

function toolRoundTrip(input) {
  const state = input ? JSON.parse(input) : null;
  if (!state?.ran) throw Object.assign(new Error('Press Run the requests above first.'), { notReady: true });
  const { calls, vendor } = state;
  const { order, runs, sent, carries } = dispatch(state);
  const n = calls.length;
  const openai = vendor === 'openai';
  const reply = VENDORS[vendor].reply(calls);
  const message = VENDORS[vendor].answer(sent);
  const wrong = carries.filter((to, i) => to !== i).length;
  const tail = (id) => `…${id.slice(-6)}`;

  /* ----- drawing: three lanes, side by side or one above the other. Parts keep their ids, so they travel. ----- */

  const lanes = (api) => {
    const rows = 58 * n;
    const L = api.narrow
      ? { model: [6, 6, 348, 104], code: [6, 132, 348, 200], fn: [6, 354, 348, 92] }
      : { model: [6, 6, 150, Math.max(rows + 56, 130)], code: [186, 6, 348, Math.max(rows + 56, 130)], fn: [564, 6, 150, Math.max(rows + 56, 130)] };
    for (const [key, name] of [['model', 'the model'], ['code', 'your code'], ['fn', 'your functions']]) {
      const [x, y, width, height] = L[key];
      api.h('rect', { 'data-id': `lane-${key}`, class: 'tw-lane', x, y, width, height, rx: 10 });
      api.text(`name-${key}`, x + 12, y + 24, name, { muted: true });
    }
    return L;
  };
  /** Where request i sits, in your code and in your functions. */
  const seat = (api, i) => (api.narrow
    ? { x: 14 + i * 112, y: 166, w: 108, h: 48, fx: 14 + i * 112, fy: 388 }
    : { x: 196, y: 42 + i * 58, w: 126, h: 46, fx: 568, fy: 42 + i * 58 });
  const requestBox = (api, i, { away, bad, on, k = 'calls' } = {}) => {
    const s = seat(api, i);
    if (away) api.h('rect', { class: 'tw-ghost', x: s.x, y: s.y, width: s.w, height: s.h, rx: 8 });
    api.box(`req-${i}`, away ? s.fx : s.x, away ? s.fy : s.y, away && !api.narrow ? 142 : s.w, s.h, calls[i].name, { sub: tail(calls[i].id), on, k, cls: bad ? 'tw-err' : '' });
  };

  const asked = (layer, api) => {
    lanes(api);
    if (api.narrow) {
      api.box('packet', 90, 46, 180, 48, '2 definitions', { on: true, k: 'tools' });
      api.arrow('trip', 180, 172, 180, 98, { label: 'tools', lx: 14, ly: 14, anchor: 'start', k: 'tools' });
      api.text('estimate', 180, 200, `about ${ESTIMATE} tokens (our estimate)`, { anchor: 'middle', k: 'estimate' });
    } else {
      api.box('packet', 14, 60, 134, 46, '2 definitions', { on: true, k: 'tools' });
      api.arrow('trip', 262, 83, 152, 83, { label: 'tools', ly: -9, k: 'tools' });
      api.text('estimate', 274, 88, `about ${ESTIMATE} tokens (our estimate)`, { k: 'estimate' });
    }
  };
  const replied = (layer, api) => {
    lanes(api);
    if (api.narrow) {
      api.arrow('trip', 180, 60, 180, 172, {});
      api.box('packet', 90, 176, 180, 48, plural(n, 'request'), { on: true, k: 'reply' });
    } else {
      api.arrow('trip', 90, 83, 262, 83, {});
      api.box('packet', 266, 60, 170, 46, plural(n, 'request'), { on: true, k: 'reply' });
    }
  };
  const parsed = (layer, api) => {
    lanes(api);
    calls.forEach((_, i) => requestBox(api, i, { on: true }));
  };
  const handled = (k) => (layer, api) => {
    lanes(api);
    const now = order[k];
    calls.forEach((_, i) => { if (i !== now) requestBox(api, i, { k: null }); });
    // Those already handled carry a word, not their result: the next question asks for the count.
    if (!api.narrow) order.slice(0, k).forEach((i) => { const s = seat(api, i); api.text(`done-${i}`, s.x + s.w + 14, s.y + 28, 'handled', { muted: true }); });
    const { how, found, result } = runs[now];
    const away = how === 'ran' || how === 'raised';
    requestBox(api, now, { away, bad: result.is_error, on: !result.is_error, k: 'call' });
    const fits = found.length ? plural(found.length, 'problem') : 'arguments fit';
    const s = seat(api, now);
    const colour = result.is_error ? 'tw-err' : 'tw-ok';
    if (api.narrow) {
      api.text('problems', 16, 242, how === 'unknown' ? 'no such tool' : fits, { k: 'problems' });
      wrap(result.content, 40, 3).forEach((line, j) => api.text(`result-${j}`, 16, 264 + j * 20, line, { k: 'result', cls: colour }));
    } else {
      api.text('problems', s.x + s.w + 14, s.y + 18, how === 'unknown' ? 'no such tool' : fits, { k: 'problems' });
      api.text('result', s.x + s.w + 14, s.y + 38, cut(result.content, 24), { k: 'result', cls: colour });
    }
  };
  const paired = (layer, api) => {
    lanes(api);
    calls.forEach((_, i) => requestBox(api, i, { k: null }));
    // Each result stands by the request that made it. Its line goes to the request whose id it carries.
    runs.forEach(({ result }, i) => {
      const [s, t, off] = [seat(api, i), seat(api, carries[i]), carries[i] !== i];
      const o = { on: !off, cls: off ? 'tw-err' : '' };
      const boxed = { sub: tail(calls[carries[i]].id), cls: result.is_error || off ? 'tw-err' : '', k: 'results' };
      if (api.narrow) {
        api.arrow(`link-${i}`, s.x + s.w / 2, 262, t.x + t.w / 2, t.y + t.h + 3, o);
        api.box(`res-${i}`, s.x, 264, s.w, 62, wrap(result.content, 13, 2).join('\n'), { ...boxed, size: 13 });
      } else {
        api.arrow(`link-${i}`, s.x + s.w + 32, s.y + 23, t.x + t.w + 2, t.y + 23, o);
        api.box(`res-${i}`, s.x + s.w + 34, s.y, 172, s.h, cut(result.content, 20), boxed);
      }
    });
  };
  const answered = (layer, api) => {
    lanes(api);
    const label = '1 message';
    if (api.narrow) {
      api.arrow('trip', 180, 172, 180, 98, {});
      api.box('packet', 90, 46, 180, 48, label, { sub: plural(n, 'result'), on: true, k: 'message' });
    } else {
      api.arrow('trip', 262, 83, 152, 83, {});
      api.box('packet', 14, 60, 134, 46, label, { sub: plural(n, 'result'), on: true, k: 'message' });
    }
  };

  /* ----- the steps ----- */

  return {
    height: 240,
    steps: [
      { caption: 'Your request carried two tool definitions. They are text the model reads.', render: asked,
        data: { tools: TOOLS, estimate: `about ${ESTIMATE} tokens (JSON text ÷ 4, our estimate)` } },
      { caption: n === 1 ? 'The reply is a request. It is text.' : `The reply holds ${n} requests. It is text.`, why: sourceOf(state), render: replied, data: { reply } },
      {
        caption: n === 1 ? 'Parse: 1 request, with an id, a name and arguments.' : `Parse: ${n} requests, each with an id, a name and arguments.`,
        why: openai ? 'The arguments arrived as a string and were parsed as JSON.' : 'The arguments arrived as an object. The text block was skipped.',
        render: parsed, data: { calls },
        ask: { q: 'How many of your functions have run so far?', kind: 'number', accept: 0, reveal: 'None. The reply is only text. Nothing runs until your code runs it.' },
      },
      ...order.map((i, k) => ({
        // Two requests can name the same tool, so the caption says which request this is.
        caption: SAID[runs[i].how](n === 1 ? calls[i].name : `Request ${i + 1}, ${calls[i].name}`), render: handled(k),
        data: { call: calls[i], problems: runs[i].found, result: runs[i].result },
      })),
      {
        caption: wrong ? `${n} results. Each has an id, and ${inWords(wrong)} of them have the wrong one.`
          : n === 1 ? "1 result, carrying its request's id." : `${n} results, each carrying its request's id.`,
        why: wrong ? 'A line goes from each result to the request whose id it carries.' : '',
        render: paired, data: { results: sent },
        ask: { q: 'How many results must go back to the model?', kind: 'number', accept: n, reveal: "One for every request, the failed and refused ones too. Both vendors' docs ask for it." },
      },
      {
        caption: 'One message back to the model. Only now can it write an answer.',
        why: openai ? `OpenAI takes it as ${plural(n, 'item')} in the input list.` : 'Anthropic takes it as one user message.',
        render: answered, data: { message },
      },
    ],
  };
}

if (!customElements.get('tool-wire')) customElements.define('tool-wire', ToolWire);
window.LA.flows.register('tool-round-trip', toolRoundTrip);
