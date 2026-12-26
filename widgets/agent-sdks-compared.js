// "One agent, three SDKs" lesson: the <sdk-bench> and the flow "sdk-run".
// The tools, the stand-in model, the defaults and the loop are copied from code/_lib/sdk_desk.py. If that file
// changes, change this copy too. No SDK and no model runs here: three stand-ins with documented defaults.

/* ---------- logic (copied) ---------- */

const QUESTION = 'Where is order 1042, and when does it arrive?';
const HIDDEN = 'An error occurred while running the tool.';
const HOST_ERROR = 'no answer from db-7.internal after 5 s';
const SDKS = {
  openai: { name: 'OpenAI Agents SDK', limit: 10, atLimit: 'raise', toolError: 'hide' },
  claude: { name: 'Claude Agent SDK', limit: null, atLimit: 'return', toolError: 'show' },
  pydantic: { name: 'Pydantic AI', limit: 50, atLimit: 'raise', toolError: 'raise' },
};

/** The stand-in model: rules, not AI. It repeats what the tools said. */
function standIn(messages) {
  const told = messages.filter((m) => m.role === 'tool').map((m) => m.text);
  if (told.length === 0) return { role: 'assistant', call: 'order_status', args: '1042' };
  if (told.length === 1) return { role: 'assistant', call: 'parcel_eta', args: 'P-77' };
  return { role: 'assistant', text: told.join(' ') };
}

/** One run. `limit` undefined means the SDK's default. Returns the ending and every event on the way. */
function runSdk(key, { down = false, limit } = {}) {
  const sdk = SDKS[key];
  const max = limit === undefined ? sdk.limit : limit;
  const messages = [{ role: 'user', text: QUESTION }];
  const events = [];
  let calls = 0;
  const end = (kind, status, received, answer = null) => ({ key, kind, status, received, answer, calls, events, messages });
  for (;;) {
    if (max != null && calls >= max) {
      if (sdk.atLimit === 'return') return end('returned', 'stopped', "subtype='error_max_turns', result=None");
      return end('raised', 'stopped', key === 'openai' ? 'MaxTurnsExceeded' : 'UsageLimitExceeded');
    }
    calls += 1;
    const reply = standIn(messages);
    events.push({ type: 'model', n: calls, sent: messages.length, reply });
    messages.push(reply);
    if (reply.text !== undefined) return end('returned', 'answered', reply.text, reply.text);
    let text = reply.call === 'order_status' ? 'Order 1042 has shipped as parcel P-77.' : 'Parcel P-77 arrives on Tuesday.';
    const failed = down && reply.call === 'parcel_eta';
    if (failed) {
      if (sdk.toolError === 'raise') {
        events.push({ type: 'tool', name: reply.call, failed, told: null });
        return end('raised', 'failed', `TimeoutError: ${HOST_ERROR}`);
      }
      text = sdk.toolError === 'hide' ? HIDDEN : HOST_ERROR;
    }
    events.push({ type: 'tool', name: reply.call, failed, told: text });
    messages.push({ role: 'tool', text });
  }
}

/* ---------- page ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const CSS = `
.part > sdk-bench { max-width: var(--wide); clear: right; }
sdk-bench { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
sdk-bench section { padding: var(--box); }
sdk-bench section + section { border-top: 1px solid var(--line); }
sdk-bench p, sdk-bench dl, sdk-bench dd { margin: 0; }
.part sdk-bench h4 { margin: 0 0 .7rem; font-size: 1rem; }
sdk-bench .sb-switches { display: flex; flex-wrap: wrap; gap: 1rem 2.5rem; }
sdk-bench .sb-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
sdk-bench .sb-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
sdk-bench .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
sdk-bench .sb-columns { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; }
sdk-bench .sb-column { min-width: 0; padding: .9rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
sdk-bench dt { margin-top: .75rem; color: var(--muted); font-size: .8125rem; }
sdk-bench dd { line-height: 1.5; overflow-wrap: anywhere; }
sdk-bench dd.code { font: 400 .875rem/1.5 var(--mono); }
sdk-bench .ok { color: var(--ok); }
sdk-bench .bad { color: var(--bad); }
sdk-bench .sb-note { margin-top: .9rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
@container (max-width: 700px) { sdk-bench .sb-columns { grid-template-columns: minmax(0, 1fr); } }
.sb-lane { fill: none; stroke: var(--line); }
.fb.sb-err { stroke: var(--bad); } .ft.sb-err { fill: var(--bad); }`;
if (!document.getElementById('sdk-bench-css')) document.head.append(h('style', { id: 'sdk-bench-css' }, CSS));

class SdkBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { down: false, limit: 'default', sdk: 'openai' };
    this.buttons = [];
    const group = (label, field, options) => h('div', {}, h('span', { class: 'sb-label' }, label),
      h('div', { class: 'sb-buttons', role: 'group', 'aria-label': label }, ...options.map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, text);
        this.buttons.push([b, field, value]);
        return b;
      })));
    this.columns = h('div', { class: 'sb-columns', role: 'status' });
    this.append(
      h('section', {}, h('div', { class: 'sb-switches' },
        group('The parcel service', 'down', [[false, 'works'], [true, 'is down']]),
        group('Your limit', 'limit', [['default', "the SDK's default"], [2, '2 model calls'], [3, '3 model calls']]))),
      h('section', {}, h('p', { class: 'sb-label' }, `Question: ${QUESTION}`), this.columns,
        h('p', { class: 'sb-note' }, 'Stand-ins with documented defaults. The model is a script that repeats what the tools said.')),
      h('section', {}, group('Show in the player below', 'sdk', Object.entries(SDKS).map(([k, s]) => [k, s.name]))));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { down, limit } = this.state;
    for (const [b, field, value] of this.buttons) b.setAttribute('aria-pressed', String(this.state[field] === value));
    this.columns.replaceChildren(...Object.keys(SDKS).map((key) => {
      const r = runSdk(key, { down, limit: limit === 'default' ? undefined : limit });
      const second = r.events.filter((e) => e.type === 'tool')[1];
      const told = !second ? 'never got that far' : second.told ?? 'nothing. The run is over';
      return h('div', { class: 'sb-column' }, h('h4', {}, SDKS[key].name),
        h('dl', {},
          h('dt', {}, 'Model calls'), h('dd', {}, String(r.calls)),
          h('dt', {}, 'About the parcel, the model was told'), h('dd', {}, told),
          h('dt', {}, r.kind === 'raised' ? 'Your code gets an exception' : 'Your code gets a return value'),
          h('dd', { class: `code ${r.status === 'answered' ? '' : 'bad'}` }, r.received)));
    }));
  }
}

/* ---------- flow: sdk-run ---------- */

function wrap(text, width, lines) {
  const out = [''];
  for (const word of text.split(' ')) {
    const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
    if (next.length <= width || !out.at(-1)) out[out.length - 1] = next; else out.push(word);
  }
  const kept = out.slice(0, lines);
  if (out.length > lines) kept[lines - 1] = `${kept[lines - 1].slice(0, width - 1)}…`;
  return kept;
}

function sdkRun(input) {
  const state = input ? JSON.parse(input) : { down: false, limit: 'default', sdk: 'openai' };
  const { down, sdk: key } = state;
  const limit = state.limit === 'default' ? undefined : state.limit;
  const run = runSdk(key, { down, limit });
  const { name } = SDKS[key];

  // Three lanes: your code, the SDK, the model. Side by side, or one above the other on a phone.
  const lanes = (api) => {
    const L = api.narrow
      ? { you: [6, 6, 348, 112], sdk: [6, 134, 348, 128], model: [6, 278, 348, 92] }
      : { you: [6, 6, 216, 190], sdk: [252, 6, 216, 190], model: [498, 6, 216, 190] };
    for (const [lane, label] of [['you', 'your code'], ['sdk', name], ['model', 'the model (a script)']]) {
      const [x, y, width, height] = L[lane];
      api.h('rect', { 'data-id': `lane-${lane}`, class: 'sb-lane', x, y, width, height, rx: 10 });
      api.text(`name-${lane}`, x + 12, y + 22, label, { muted: true });
    }
    return L;
  };
  const card = (api, L, lane, title, text, { bad = false, k = 'card' } = {}) => {
    const [x, y, w] = L[lane];
    api.box('card', x + 10, y + 34, w - 20, 40, title, { on: !bad, cls: bad ? 'sb-err' : '', mono: true, k, size: 14 });
    if (text) wrap(text, api.narrow ? 42 : 27, api.narrow ? 2 : 4).forEach((line, i) => api.text(`say-${i}`, x + 12, y + 94 + i * 19, line, { cls: bad ? 'sb-err' : '', k }));
  };
  const link = (api, from, to) => {
    if (api.narrow) {
      const ys = { 'you-sdk': [119, 132], 'sdk-you': [133, 120], 'sdk-model': [263, 276], 'model-sdk': [277, 264] }[`${from}-${to}`];
      api.arrow('go', 180, ys[0], 180, ys[1], { on: true });
    } else {
      const xs = { 'you-sdk': [223, 250], 'sdk-you': [251, 224], 'sdk-model': [469, 496], 'model-sdk': [497, 470] }[`${from}-${to}`];
      api.arrow('go', xs[0], 60, xs[1], 60, { on: true });
    }
  };

  const steps = [{
    caption: 'Your code makes one call. Then it waits.',
    render: (layer, api) => { const L = lanes(api); card(api, L, 'you', 'run(question)', QUESTION, { k: 'question' }); link(api, 'you', 'sdk'); },
    data: { question: QUESTION },
  }];
  for (const e of run.events) {
    if (e.type === 'model') {
      const says = e.reply.text ?? `Please run ${e.reply.call}("${e.reply.args}").`;
      const step = {
        caption: `Model call ${e.n}: the SDK sends ${plural(e.sent, 'message')}.`,
        why: e.reply.text ? 'The reply is text, so the loop is over.' : 'The reply asks for a tool.',
        render: (layer, api) => { const L = lanes(api); card(api, L, 'model', e.reply.text ? 'an answer' : 'a request', says, { k: 'reply' }); link(api, 'sdk', 'model'); },
        data: { reply: says },
      };
      if (e.n === 3) {
        step.ask = { q: 'How many messages does the third model call carry?', kind: 'number', accept: e.sent,
          reveal: `${e.sent}: the question, two requests and two tool results. All of it is sent again.` };
      }
      steps.push(step);
    } else {
      const text = e.told ?? 'Not caught. The error leaves the run.';
      const step = {
        caption: e.failed ? `${e.name} raises an error. Here the default decides.` : `The SDK runs your function ${e.name}.`,
        why: e.failed ? { hide: 'It sends a fixed sentence in place of the error.', show: 'It sends the raw message to the model.', raise: 'It sends nothing to the model.' }[SDKS[key].toolError] : '',
        render: (layer, api) => { const L = lanes(api); card(api, L, 'sdk', e.name, text, { bad: e.failed, k: 'result' }); },
        data: { result: text },
      };
      if (e.failed) {
        const right = { hide: 'A fixed sentence', show: 'The raw error message', raise: 'Nothing. The run ends' }[SDKS[key].toolError];
        step.ask = { q: `The parcel service is down. What does the model read next, in the ${name}?`, choices: ['A fixed sentence', 'The raw error message', 'Nothing. The run ends'], accept: right, reveal: `${right}. That is this SDK's default.` };
      }
      steps.push(step);
    }
  }
  const good = run.status === 'answered';
  steps.push({
    caption: good ? 'Your code gets the answer.' : run.kind === 'raised' ? 'Your code gets an exception.' : 'Your helper returns a result with no answer in it.',
    why: good ? `${plural(run.calls, 'model call')} in all.` : run.status === 'stopped' ? `The limit was ${run.calls} model calls.` : 'The run ended at the failed tool.',
    render: (layer, api) => { const L = lanes(api); card(api, L, 'you', run.kind === 'raised' ? 'an exception' : 'a result', run.received, { bad: !good, k: 'received' }); link(api, 'sdk', 'you'); },
    data: { received: run.received },
  });
  return { height: 210, steps };
}

if (!customElements.get('sdk-bench')) customElements.define('sdk-bench', SdkBench);
window.LA.flows.register('sdk-run', sdkRun);
