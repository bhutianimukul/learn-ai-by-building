// "Your first API call" lesson: the <request-builder> box and the flow "round-trip".
// Every reply comes from chat() in code/_lib/llm.py, run in the page's Python exactly as an `llm` cell runs it.
// The preview is drawn here before anything is sent. After a send it is compared with the body Python really used.
import { getLA } from '../js/py/client.js';

const MARK = '\u0001request-builder\u0001'; // starts the one line of output that belongs to this widget
const LLM = new URL('../code/_lib/llm.py', import.meta.url);

// US dollars per million tokens, and rupees to the dollar. All read on 2026-12-25.
const PRICES = {
  inr: 92.83,
  models: [
    { id: 'claude-haiku-5-5', provider: 'anthropic', in: 0.10, out: 0.50 },
    { id: 'claude-sonnet-5-6', provider: 'anthropic', in: 2, out: 10 },
    { id: 'claude-opus-5-6', provider: 'anthropic', in: 4, out: 20 },
    { id: 'gpt-6-luna', provider: 'openai', in: 0.10, out: 0.50 },
  ],
  sources: [
    ['Claude Haiku 5.5', 'https://platform.claude.com/docs/en/models/haiku-5-5/overview'],
    ['GPT-6 Luna', 'https://developers.openai.com/api/docs/models/gpt-6-luna'],
  ],
};
const VENDORS = {
  anthropic: {
    name: 'Anthropic', answers: 'Claude via your key', url: 'https://api.anthropic.com/v1/messages', env: 'ANTHROPIC_API_KEY',
    headers: ['content-type: application/json', 'anthropic-version: 2026-10-21'],
    docs: 'https://platform.claude.com/docs/en/api/messages/create',
  },
  openai: {
    name: 'OpenAI', answers: 'GPT via your key', url: 'https://api.openai.com/v1/responses', env: 'OPENAI_API_KEY',
    headers: ['Content-Type: application/json'],
    docs: 'https://developers.openai.com/api/reference/resources/responses/methods/create',
  },
};
const CHEAPEST = ['claude-haiku-5-5', 'gpt-6-luna']; // DEFAULT_MODELS in llm.py: these two are asked for low effort
const DEFAULTS = { model: 'claude-haiku-5-5', system: '', message: 'Say: A model is an HTTP endpoint. You send JSON and you get JSON back.', limit: '200' };
const MAX_LIMIT = 1024;
const OPENAI_MIN = 16;

const modelOf = (id) => PRICES.models.find((m) => m.id === id);
const num = (n) => Number(n).toLocaleString('en-US');
const count = (n, one) => `${num(n)} ${one}${n === 1 ? '' : 's'}`;
const money = (x, digits) => x.toLocaleString('en-US', { minimumSignificantDigits: 2, maximumSignificantDigits: digits });
const price = (x) => `$${x < 1 ? x.toFixed(2) : x}`;
const short = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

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

/* ---------- the request, as llm.py builds it ---------- */

function requestBody({ model, system, message, limit }, shape, lowEffort) {
  const messages = [{ role: 'user', content: message }];
  if (shape === 'openai') {
    return {
      model, max_output_tokens: limit, input: messages, store: false,
      ...(system && { instructions: system }), ...(lowEffort && { reasoning: { effort: 'low' } }),
    };
  }
  return { model, max_tokens: limit, messages, ...(system && { system }), ...(lowEffort && { output_config: { effort: 'low' } }) };
}

/** The key is always the name of an environment variable, never a value. */
function curlCommand(vendor, body) {
  const v = VENDORS[vendor];
  return [`curl ${v.url}`, ...[...v.headers, `Authorization: Bearer $${v.env}`].map((x) => `  -H "${x}"`),
    `  -d '${JSON.stringify(body).replaceAll("'", "'\\''")}'`].join(' \\\n');
}

/* ---------- one call ---------- */

let library;
function loadLibrary() {
  library ??= fetch(LLM).then((r) => {
    if (!r.ok) throw new Error('The supplied code llm.py could not be loaded.');
    return r.text();
  });
  library.catch(() => { library = null; });
  return library;
}

const program = (input) => `
import json
_in = json.loads(${JSON.stringify(JSON.stringify(input))})
try:
    reply = chat([{"role": "user", "content": _in["message"]}], system=_in["system"] or None,
                 model=_in["model"], max_tokens=_in["limit"])
    _out = {k: reply[k] for k in ("text", "usage", "provider", "model", "request", "raw", "stop_reason")}
except LLMError as e:
    _out = {"error": {"status": e.status, "kind": e.kind, "message": e.message}}
print(${JSON.stringify(MARK)} + json.dumps(_out))
`;

/** -> what chat() returned, or {error: {status, kind, message}}, or {stopped} */
async function callModel(LA, input, { signal, onStatus }) {
  const result = await LA.py.run(program(input), {
    setup: [{ label: 'supplied llm.py', code: await loadLibrary() }],
    keys: Object.fromEntries(Object.keys(VENDORS).map((p) => [p, LA.key?.get(p) ?? null])), // read now, kept nowhere
    signal,
    onStatus,
  });
  if (result.stopped) return { stopped: true };
  const line = result.stdout.split('\n').find((l) => l.startsWith(MARK));
  return line ? JSON.parse(line.slice(MARK.length))
    : { error: { status: null, kind: 'python', message: result.error?.message || 'Python gave no answer.' } };
}

/** The raw stop signal: Anthropic's stop_reason, or OpenAI's status with its reason. */
const rawStop = (raw) => raw.stop_reason ?? (raw.status === 'incomplete' ? raw.incomplete_details?.reason : raw.status) ?? 'none';

/** What that signal means for the text: {kind: 'ok'|'cut'|'tool'|'refusal'|'other', value} */
function outcome(raw) {
  const value = rawStop(raw);
  if ('stop_reason' in raw) {
    return { value, kind: { end_turn: 'ok', max_tokens: 'cut', tool_use: 'tool', refusal: 'refusal' }[value] ?? 'other' };
  }
  const items = raw.output ?? [];
  let kind = { completed: 'ok', max_output_tokens: 'cut', content_filter: 'refusal' }[value] ?? 'other';
  if (kind === 'ok') {
    if (items.some((i) => (i.content ?? []).some((p) => p.type === 'refusal'))) kind = 'refusal';
    else if (items.some((i) => i.type === 'function_call')) kind = 'tool';
  }
  return { value, kind };
}

/* ---------- what each field is for ---------- */

const LIMIT_TEXT = 'The most tokens the reply may hold, private thinking included. Writing stops when the count is reached. It is your cap on the cost of one reply.';
const MESSAGES_TEXT = 'The conversation so far. Here it is one message from the user. The endpoint keeps nothing, so the whole conversation goes every time.';
const SYSTEM_TEXT = 'The system prompt: instructions from the developer of the app. A field of its own, not a message.';
const EFFORT_TEXT = 'Added by this course’s client for the cheapest model: think briefly. Thinking is billed as output and counts towards the limit.';
const REQUEST_TEXT = {
  model: (m) => `Which model answers. It also sets the price: this one costs ${price(m.in)} in and ${price(m.out)} out per million tokens.`,
  max_tokens: LIMIT_TEXT, max_output_tokens: LIMIT_TEXT,
  messages: MESSAGES_TEXT, input: MESSAGES_TEXT,
  system: SYSTEM_TEXT, instructions: SYSTEM_TEXT,
  output_config: EFFORT_TEXT, reasoning: EFFORT_TEXT,
  store: 'Added by this course’s client: do not keep this response on OpenAI’s servers. The default is to keep it for at least 30 days.',
};
const TIER = 'Which tier, speed mode and region served the request.';
const CACHE = 'Input written to and read from the prompt cache. Add both to input_tokens for the total input.';
const ANTHROPIC_TEXT = {
  id: 'Names this reply. Log it.',
  type: 'Always “message” for a reply. An error object says “error” here.',
  role: 'Always “assistant”, so the reply can be appended to messages as it is.',
  model: 'The model that answered. It is what you are billed for.',
  content: 'The answer, as a list of blocks. A reply can hold several blocks, and some are not text.',
  'content[i].type': 'What kind of block this is: text, tool_use, thinking. Join the text blocks; never assume block 0 is text.',
  'content[i].text': 'The words. Use them only after reading stop_reason.',
  stop_reason: 'Why the model stopped. end_turn: finished. max_tokens: cut off. refusal: declined. tool_use: it wants a function run. Read this before the text.',
  stop_sequence: 'Which of your own stop strings ended the reply, or null.',
  stop_details: 'For a refusal, the category and an explanation. Otherwise null.',
  usage: 'The token counts you are billed for.',
  'usage.input_tokens': 'Everything you sent, counted in tokens.',
  'usage.output_tokens': 'Everything the model wrote, thinking included. When it equals your limit, the reply was almost certainly cut off: stop_reason says so.',
  'usage.cache_creation_input_tokens': CACHE, 'usage.cache_read_input_tokens': CACHE,
  'usage.output_tokens_details.thinking_tokens': 'How many of the output tokens were private thinking.',
  'usage.service_tier': TIER, 'usage.speed': TIER, 'usage.inference_geo': TIER,
};
const STANDIN_TEXT = {
  ...ANTHROPIC_TEXT,
  model: 'The stand-in’s own name. A real reply names the model.',
  usage: 'The token counts. A real reply bills you for them. Here they are estimates, and nothing is billed.',
  'usage.input_tokens': 'Everything you sent, counted in tokens. An estimate: characters ÷ 4.',
  'usage.output_tokens': 'Everything written, counted in tokens. An estimate: characters ÷ 4.',
  why: 'Only the stand-in has this: its notes on which tool matched your words. No real API sends it.',
};
const OPENAI_TEXT = {
  id: 'Names this reply. Log it.',
  object: 'Always “response”.',
  status: 'completed, or incomplete when the reply was cut off or filtered. Read this before the text.',
  incomplete_details: 'Why it is incomplete, for example max_output_tokens. Null when complete.',
  'incomplete_details.reason': 'Why it is incomplete, for example max_output_tokens.',
  error: 'What went wrong, when the response failed. Otherwise null.',
  model: 'The model that answered. It is what you are billed for.',
  output: 'Everything the model produced, as a list of items: messages, tool requests, reasoning.',
  'output[i].type': 'What kind of item this is: message, function_call, reasoning.',
  'output[i].content[i].type': 'output_text for words, refusal for a refusal.',
  'output[i].content[i].text': 'The words. Use them only after reading status.',
  usage: 'The token counts you are billed for.',
  'usage.input_tokens': 'Everything you sent, counted in tokens.',
  'usage.output_tokens': 'Everything the model wrote, thinking included.',
  'usage.output_tokens_details.reasoning_tokens': 'How many of the output tokens were private thinking.',
  'usage.total_tokens': 'Input and output added together.',
  max_output_tokens: 'The output limit you set, repeated back.',
  store: 'Whether OpenAI keeps this response. This page asks it not to.',
};
const RESPONSE_TEXT = { anthropic: ANTHROPIC_TEXT, standin: STANDIN_TEXT, openai: OPENAI_TEXT };
/** Fields the stand-in does not send, for the closed list under its reply. */
const ALSO = [['id'], ['stop_sequence'], ['stop_details'], ['usage.cache_creation_input_tokens', 'usage.cache_read_input_tokens'],
  ['usage.output_tokens_details.thinking_tokens'], ['usage.service_tier', 'usage.speed', 'usage.inference_geo']];

/* ---------- JSON with keys you can click ---------- */

/** One <div> per line of JSON. `clickable(path)` decides which keys are buttons. */
function jsonLines(value, clickable, pick) {
  const rows = [];
  const row = (depth, ...kids) => rows.push(h('div', { class: 'rb-line', style: `--d: ${depth}` }, ...kids));
  const walk = (v, path, depth, lead, comma) => {
    const list = Array.isArray(v);
    const entries = v && typeof v === 'object' ? Object.entries(v) : [];
    if (!entries.length) { row(depth, ...lead, JSON.stringify(v) + comma); return; }
    row(depth, ...lead, list ? '[' : '{');
    entries.forEach(([k, x], i) => {
      const at = list ? `${path}[${k}]` : path ? `${path}.${k}` : k;
      const name = clickable(at)
        ? h('button', { type: 'button', class: 'rb-key', 'data-path': at, 'aria-pressed': 'false', 'aria-label': `${at}: explain`, onclick: () => pick(at) }, `"${k}"`)
        : `"${k}"`;
      walk(x, at, depth + 1, list ? [] : [name, ': '], i < entries.length - 1 ? ',' : '');
    });
    row(depth, (list ? ']' : '}') + comma);
  };
  walk(value, '', 0, [], '');
  return rows;
}

/* ---------- <request-builder> ---------- */

const CSS = `
.part > request-builder { max-width: var(--wide); }
request-builder { display: block; scroll-margin-top: 5rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
request-builder p { margin: 0; }
request-builder .rb-panes { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); }
request-builder .rb-pane { display: flex; flex-direction: column; gap: 1rem; min-width: 0; padding: var(--box); }
request-builder .rb-pane + .rb-pane { border-left: 1px solid var(--line); }
request-builder .rb-reply { border-top: 1px solid var(--line); }
request-builder .rb-name { font-size: .9375rem; font-weight: 600; }
request-builder label { display: block; margin-bottom: .4rem; color: var(--muted); font-size: .875rem; }
request-builder :is(select, input, textarea) { width: 100%; min-width: 0; margin: 0; }
request-builder textarea { min-height: 4.5rem; padding: .5rem .75rem; line-height: 1.5; }
request-builder .rb-for-limit input { max-width: 9rem; }
request-builder .rb-source { margin-top: .35rem; }
request-builder .rb-problem { margin-top: .35rem; color: var(--bad); font-size: .875rem; }
request-builder .rb-buttons { display: flex; gap: .5rem; }
request-builder .rb-buttons .primary { min-width: 7rem; }
request-builder .rb-muted { color: var(--muted); font-size: .875rem; }
request-builder .rb-cost { font-size: .9375rem; }
request-builder .rb-cost .rb-muted { margin-top: .2rem; }
request-builder .rb-sub { display: flex; align-items: center; justify-content: space-between; gap: .75rem; min-height: 2.25rem; margin-bottom: .35rem; color: var(--muted); font-size: .875rem; }
request-builder .rb-sub .btn { min-height: 2.25rem; padding: .3rem .8rem; font-size: .875rem; }
request-builder .rb-code { margin: 0; padding: .75rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .875rem/1.7 var(--mono); overflow-wrap: anywhere; white-space: pre-wrap; }
request-builder .rb-line { padding-left: calc(var(--d) * 2ch + 2ch); text-indent: -2ch; }
request-builder .rb-key { padding: 0 .1em; border: 0; border-radius: 3px; background: none; color: inherit; font: inherit; text-align: left; text-indent: 0; text-decoration: underline dotted var(--muted); text-underline-offset: .25em; overflow-wrap: anywhere; cursor: pointer; }
request-builder .rb-key:hover { text-decoration: underline var(--text); }
request-builder .rb-key[aria-pressed=true] { background: var(--text); color: var(--bg); text-decoration: none; }
request-builder .rb-explain { margin: .5rem 0; min-height: 3.1em; font-size: .9375rem; line-height: 1.55; overflow-wrap: anywhere; }
request-builder .rb-curl + .rb-muted { margin-top: .5rem; }
request-builder .rb-verdict { font-weight: 600; }
request-builder .rb-verdict:empty { display: none; }
request-builder .rb-also dl { margin: .75rem 0 0; font-size: .875rem; }
request-builder .rb-also dt { font-family: var(--mono); overflow-wrap: anywhere; }
request-builder .rb-also dd { margin: 0 0 .6rem; color: var(--muted); }
request-builder .rb-also summary { font-size: .9375rem; cursor: pointer; }
request-builder .rb-model { padding: .65rem var(--box); border-top: 1px solid var(--line); color: var(--muted); font-size: .875rem; }
@media (pointer: coarse) { request-builder .rb-sub .btn { min-height: 2.75rem; } request-builder .rb-code { line-height: 2; } }
@container (max-width: 700px) {
  request-builder .rb-panes { grid-template-columns: minmax(0, 1fr); }
  request-builder .rb-pane + .rb-pane { border-left: 0; border-top: 1px solid var(--line); }
}`;
if (!document.getElementById('request-builder-css')) document.head.append(h('style', { id: 'request-builder-css' }, CSS));

const muted = (...kids) => h('p', { class: 'rb-muted' }, ...kids);
const away = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text);

class RequestBuilder extends HTMLElement {
  sent = null; // the last send: see `value`
  asked = null; // the draft it was sent from, as text
  problem = null;
  picked = { request: null, response: null };

  connectedCallback() {
    if (this.form) return;
    // Typing is not a send, so those events stay in here. The flow hears only the event fired after a reply.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopImmediatePropagation(); });
    const uid = `rb-${Math.random().toString(36).slice(2, 8)}`;
    const labelled = (name, text, control, ...more) => {
      control.id = `${uid}-${name}`;
      return h('div', { class: `rb-for-${name}` }, h('label', { for: control.id }, text), control, ...more);
    };

    this.model = h('select', {}, ...PRICES.models.map((m) => h('option', { value: m.id }, `${m.id} · ${price(m.in)} / ${price(m.out)}`)));
    this.system = h('input', { type: 'text', autocomplete: 'off', placeholder: 'none' });
    this.message = h('textarea', { rows: 2, maxlength: 4000 });
    this.limit = h('input', { type: 'number', min: 1, max: MAX_LIMIT, step: 1, inputmode: 'numeric', 'aria-describedby': `${uid}-problem` });
    this.limitProblem = h('p', { class: 'rb-problem', id: `${uid}-problem`, 'aria-live': 'polite', hidden: true });
    this.sendButton = h('button', { type: 'submit', class: 'btn primary' }, 'Send');
    this.cost = h('div', { class: 'rb-cost' });
    const source = muted('Price per million tokens, in / out, read on 25 December 2026: ',
      ...PRICES.sources.flatMap(([name, href], i) => [i ? ' · ' : '', away(href, name)]));
    source.classList.add('rb-source');
    this.form = h('form', { class: 'rb-pane', novalidate: true, 'aria-label': 'Build a request', onsubmit: (e) => { e.preventDefault(); this.send(); } },
      h('p', { class: 'rb-name' }, 'Build a request'),
      labelled('model', 'Model', this.model, source),
      labelled('system', 'System prompt', this.system),
      labelled('message', 'Message', this.message),
      labelled('limit', 'Output limit', this.limit, this.limitProblem),
      this.cost,
      h('div', { class: 'rb-buttons' }, this.sendButton, h('button', { type: 'button', class: 'btn', onclick: () => this.reset() }, 'Reset')));

    this.requestJson = h('div', { class: 'rb-code rb-request', role: 'group', 'aria-label': 'Request JSON' });
    this.requestText = h('p', { class: 'rb-explain', 'aria-live': 'polite' });
    this.requestNote = muted();
    this.curl = h('pre', { class: 'rb-code rb-curl', 'aria-label': 'curl command' });
    this.curlNote = muted();
    this.copyButton = h('button', { type: 'button', class: 'btn', 'aria-label': 'Copy the curl command', onclick: () => this.copy() }, 'Copy');
    this.status = h('p', { class: 'rb-muted', role: 'status' });
    this.verdict = h('p', { class: 'rb-verdict' });
    this.live = h('div', { class: 'sr-only', 'aria-live': 'polite' });
    this.reply = h('div');
    this.modelLine = h('p', { class: 'rb-model' });

    this.append(
      h('div', { class: 'rb-panes' }, this.form,
        h('section', { class: 'rb-pane', 'aria-label': 'The request' },
          h('p', { class: 'rb-name' }, 'The request'),
          h('div', {}, h('div', { class: 'rb-sub' }, h('span', {}, 'JSON')), this.requestJson, this.requestText, this.requestNote),
          h('div', {}, h('div', { class: 'rb-sub' }, h('span', {}, 'The same call as a curl command'), this.copyButton), this.curl, this.curlNote))),
      h('section', { class: 'rb-pane rb-reply', 'aria-label': 'The response' },
        h('p', { class: 'rb-name' }, 'The response'), this.status, this.verdict, this.reply),
      this.modelLine, this.live);

    for (const field of [this.model, this.system, this.message, this.limit]) field.addEventListener('input', () => { this.really = null; this.draw(); });
    this.message.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !e.isComposing) { e.preventDefault(); this.send(); }
    });
    this.onKey = () => this.draw();
    document.addEventListener('la:key', this.onKey);
    this.fill();
    this.drawResponse();
  }

  disconnectedCallback() {
    queueMicrotask(() => { if (!this.isConnected) { this.abort?.abort(); document.removeEventListener('la:key', this.onKey); } });
  }

  fill() {
    for (const [name, value] of Object.entries(DEFAULTS)) this[name].value = value;
    this.really = null;
    this.draw();
  }

  /** What the form says now. `limit` is null when it is not a whole number in range. */
  get draft() {
    const model = modelOf(this.model.value);
    const provider = window.LA?.key?.get(model.provider) ? model.provider : 'standin'; // the rule of _pick_provider in llm.py
    const typed = this.limit.value.trim();
    const limit = /^\d+$/.test(typed) && +typed >= 1 && +typed <= MAX_LIMIT ? +typed : null;
    return { model: model.id, system: this.system.value.trim() ? this.system.value : '', message: this.message.value, limit, provider };
  }

  get value() { return JSON.stringify({ draft: this.form ? this.draft : null, sent: this.sent }); }
  emit() { this.dispatchEvent(new Event('input', { bubbles: true })); }

  limitError(d) {
    if (d.limit == null) return `A whole number from 1 to ${MAX_LIMIT}.`;
    return d.provider === 'openai' && d.limit < OPENAI_MIN ? `OpenAI’s minimum is ${OPENAI_MIN}.` : '';
  }

  /** The body chat() will build for the provider that will answer. The stand-in reads Anthropic's format. */
  preview(d) {
    return requestBody(d, d.provider === 'openai' ? 'openai' : 'anthropic', d.provider !== 'standin' && CHEAPEST.includes(d.model));
  }

  /* ----- actions ----- */

  async send() {
    const d = this.draft;
    if (this.abort || !d.message.trim() || this.limitError(d)) return;
    const abort = (this.abort = new AbortController());
    const body = this.preview(d);
    const hadFocus = document.activeElement === this.sendButton;
    this.problem = null;
    this.waiting = 'Starting Python…';
    this.draw();
    this.drawResponse();
    let reply;
    try {
      reply = await callModel(await getLA(), d, {
        signal: abort.signal,
        onStatus: (s) => {
          if (this.abort !== abort) return;
          this.waiting = s === 'Running…' ? 'Waiting for the reply…' : s;
          this.status.textContent = this.waiting;
        },
      });
    } catch (e) { reply = { error: { status: null, kind: 'page', message: e.message } }; }
    if (this.abort !== abort) return; // Reset was pressed meanwhile
    this.abort = null;
    this.waiting = null;
    this.asked = JSON.stringify(d);
    this.picked.response = null;
    const about = { provider: reply.provider ?? d.provider, limit: d.limit, model_asked: d.model };
    if (reply.stopped) {
      this.sent = null;
      this.problem = 'Python was stopped before an answer came. Send again.';
    } else if (reply.error) {
      this.sent = { request: body, raw: null, error: reply.error, usage: null, stop_reason: null, ...about };
    } else {
      this.sent = { request: reply.request, raw: reply.raw, error: null, usage: reply.usage, stop_reason: rawStop(reply.raw), ...about };
      const same = (b) => JSON.stringify(reply.provider === 'standin' ? { ...b, model: '' } : b);
      if (same(body) !== same(reply.request)) { // the Python is the truth
        console.warn('request-builder: the preview differs from the body llm.py sent. Showing the one it sent.');
        if (JSON.stringify(this.draft) === this.asked) this.really = reply.request;
      }
    }
    this.draw();
    this.drawResponse();
    this.live.textContent = this.verdict.textContent || this.problem;
    if (hadFocus && document.activeElement === document.body) this.sendButton.focus({ preventScroll: true });
    // Another reply starts the flow again at its first step.
    document.querySelectorAll('flow-player[flow="round-trip"]').forEach((p) => p.restart?.());
    this.emit();
  }

  reset() {
    const running = this.abort;
    this.abort = null;
    running?.abort();
    this.waiting = this.problem = this.sent = this.asked = null;
    this.picked = { request: null, response: null };
    this.live.textContent = '';
    this.fill();
    this.drawResponse();
    this.emit();
  }

  async copy() {
    try {
      await navigator.clipboard.writeText(this.curl.textContent);
      this.copyButton.textContent = 'Copied';
    } catch {
      getSelection().selectAllChildren(this.curl); // no clipboard here: leave it selected for the keyboard
      this.copyButton.textContent = 'Press Ctrl or Cmd + C';
    }
    clearTimeout(this.copied);
    this.copied = setTimeout(() => { this.copyButton.textContent = 'Copy'; }, 2000);
  }

  /* ----- drawing: the form and the request ----- */

  draw() {
    const d = this.draft;
    const model = modelOf(d.model);
    const standin = d.provider === 'standin';
    const problem = this.limitError(d);
    this.limitProblem.hidden = !problem;
    this.limitProblem.textContent = problem;
    this.limit.setAttribute('aria-invalid', String(!!problem));
    this.sendButton.disabled = !!this.abort || !!problem || !d.message.trim();
    this.sendButton.textContent = this.abort ? 'Sending…' : 'Send';

    // The worst case: all of the input, and a reply that fills the limit.
    const inputs = Math.ceil([...(d.system + d.message)].length / 4);
    const usd = (inputs * model.in + d.limit * model.out) / 1e6;
    const most = `at most about $${money(usd, 3)} (₹${money(usd * PRICES.inr, 2)})`;
    const estimate = 'An estimate: 4 characters are counted as one token.';
    this.cost.replaceChildren(...[
      standin ? h('p', {}, 'No key for this model: the stand-in will answer in its place. The stand-in is free.')
        : problem ? null : h('p', {}, `This request can cost ${most}.`),
      problem ? null : muted(standin ? `With a key, ${most}. ${estimate}` : estimate),
    ].filter(Boolean));

    const body = this.really ?? this.preview(d);
    if (!(this.picked.request in body)) this.picked.request = null;
    this.requestJson.replaceChildren(...jsonLines(body, (path) => path in body, (path) => this.pick('request', path)));
    this.explain('request');

    // The stand-in reads Anthropic's format only. A command for an OpenAI model still has to be one OpenAI accepts.
    const translate = standin && model.provider === 'openai';
    this.requestNote.hidden = !standin;
    this.requestNote.replaceChildren('The stand-in receives this body with its own name in ', h('code', {}, 'model'), '.',
      translate ? ' It reads Anthropic’s format only. The command below makes the same request in OpenAI’s format.' : '');
    this.curl.textContent = curlCommand(model.provider, translate ? requestBody(d, 'openai', true) : body);
    this.curlNote.replaceChildren(h('code', {}, `$${VENDORS[model.provider].env}`),
      ' is a placeholder. Your shell fills it in from the environment. This page never prints a key.',
      translate && d.limit != null && d.limit < OPENAI_MIN ? ` OpenAI’s minimum output limit is ${OPENAI_MIN}, so it would refuse this command.` : '');

    this.drawModel(d.provider, model.provider);
    if (this.sent && !this.abort) this.drawStatus();
  }

  /** The same line an `llm` cell shows, for the model chosen in the form. */
  drawModel(provider, wanted) {
    const used = provider !== 'standin';
    const otherKey = !used && Object.keys(VENDORS).some((p) => window.LA?.key?.get(p));
    const link = h('a', { href: '#/settings', onclick: (e) => {
      const box = document.querySelector(`api-key[provider="${wanted}"]`);
      if (!box) return; // no key box for this vendor on the page: go to Settings
      e.preventDefault();
      box.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      box.querySelector('input')?.focus({ preventScroll: true });
    } }, used ? 'Change key' : 'Use a real model');
    this.modelLine.replaceChildren(`Model: ${used ? VENDORS[wanted].answers : `stand-in (no ${otherKey ? `${VENDORS[wanted].name} ` : ''}key)`} · `, link);
  }

  pick(panel, path) {
    this.picked[panel] = this.picked[panel] === path ? null : path;
    this.explain(panel);
  }

  /** Marks the chosen key and writes what it is for under the JSON. */
  explain(panel) {
    const path = this.picked[panel];
    const [json, out] = panel === 'request' ? [this.requestJson, this.requestText] : [this.responseJson, this.responseText];
    json.querySelectorAll('.rb-key').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.path === path)));
    if (path == null) {
      out.replaceChildren(h('span', { class: 'rb-muted' }, 'Select a field name to see what it is for.'));
      return;
    }
    let text;
    if (panel === 'request') {
      text = REQUEST_TEXT[path];
      if (typeof text === 'function') text = text(modelOf(this.model.value));
    } else text = RESPONSE_TEXT[this.sent.provider][path.replace(/\[\d+\]/g, '[i]')];
    const { docs } = VENDORS[this.sent?.provider] ?? VENDORS.anthropic;
    out.replaceChildren(h('code', {}, path), ': ',
      ...(text ? [text] : ['Not covered in this lesson. See the ', away(docs, 'API reference'), '.']));
  }

  /* ----- drawing: the response ----- */

  drawResponse() {
    const { sent } = this;
    this.verdict.textContent = '';
    if (this.waiting || this.problem || !sent) {
      this.status.textContent = this.waiting || this.problem || 'Press Send.';
      this.reply.replaceChildren();
      return;
    }
    this.drawStatus();
    if (sent.error) {
      const { status, kind, message } = sent.error;
      this.verdict.style.color = 'var(--bad)';
      this.verdict.textContent = status == null ? `No reply came back, and no status (${kind}).` : `No reply came back. Status ${status} (${kind}).`;
      this.reply.replaceChildren(h('p', {}, message), muted('There is no stop reason and no usage to read.'));
      return;
    }
    const { kind, value } = outcome(sent.raw);
    this.verdict.style.color = kind === 'ok' ? 'var(--ok)' : 'var(--bad)';
    this.verdict.textContent = {
      ok: 'Finished. The text can be used.',
      cut: 'Cut off by the output limit. This text is not a finished answer.',
      tool: 'The model wants a tool run.',
      refusal: 'Refused. Show no partial text.',
    }[kind] ?? `Stop reason ${value}: treat as not usable.`;
    this.responseJson = h('div', { class: 'rb-code rb-response', role: 'group', 'aria-label': 'Response JSON' },
      ...jsonLines(sent.raw, () => true, (path) => this.pick('response', path)));
    this.responseText = h('p', { class: 'rb-explain', 'aria-live': 'polite' });
    const also = sent.provider === 'standin' ? h('details', { class: 'rb-also' }, h('summary', {}, 'Fields a real response also has'),
      h('dl', {}, ...ALSO.flatMap((paths) => [h('dt', {}, paths.join(', ')), h('dd', {}, ANTHROPIC_TEXT[paths[0]])])),
      muted('From ', away(VENDORS.anthropic.docs, 'Anthropic’s API reference'), ', not in this reply.')) : null;
    this.reply.replaceChildren(...[this.responseJson, this.responseText, also].filter(Boolean));
    this.explain('response');
  }

  /** Where the reply came from, and whether the form has changed since. */
  drawStatus() {
    const { sent } = this;
    const from = sent.error ? '' : sent.provider === 'standin'
      ? 'No network was used. The stand-in answered inside this page, so there is no HTTP status, no headers and no request ID.'
      : 'Status 200. llm.py does not keep the response headers, so the request ID is not shown.';
    const old = JSON.stringify(this.draft) === this.asked ? '' : 'This belongs to the last request you sent. Press Send for a new one.';
    this.status.textContent = [old, from].filter(Boolean).join(' ');
  }
}
if (!customElements.get('request-builder')) customElements.define('request-builder', RequestBuilder);

/* ---------- flow: round-trip ---------- */

const flowCode = (limit, messages, field, done) => `body = {"model": m,
        "${limit}": n,
        "${messages}}
r = post(URL, headers, body)
if r.status != 200:
    raise Failed(r)
if r["${field}"] != "${done}":
    raise NotFinished(r)
text = text_of(r)`;

const WRONG_KEY = {
  what: 'What Anthropic answered to a made-up key on 2026-12-25, with status 401',
  body: { type: 'error', error: { type: 'authentication_error', message: 'invalid x-api-key' }, request_id: 'req_011CiMzpj7cmGveC9XPTGCSi' },
};
const OVER_LIMIT = {
  what: 'What Anthropic documents for an account over its tier’s monthly spend cap: status 429 and no retry-after header. The message text and the request_id are left out here',
  body: { type: 'error', error: { type: 'rate_limit_error', details: { error_code: 'enforced_spend_limit_reached' } } },
};
/** name, key of its data, and what is known about it */
const STATIONS = [
  ['key', 'wrong_key', '401: Documented', 'order: Inferred'],
  ['limits', 'over_limit', '429: Documented', 'order: Not public'],
  ['tokens', 'input_tokens', 'count: Documented', 'template: Not public'],
  ['model', null, 'checks: Documented', 'machines: Not public'],
];

function roundTripFlow(input) {
  let sent = null;
  try { sent = JSON.parse(input ?? '{}').sent; } catch { /* treated as nothing sent */ }
  if (!sent) throw Object.assign(new Error('Press Send in the request builder first.'), { notReady: true });

  const { request, raw, usage, error, limit } = sent;
  const openai = sent.provider === 'openai';
  const standin = sent.provider === 'standin';
  const vendor = VENDORS[openai ? 'openai' : 'anthropic'];
  const path = new URL(vendor.url).pathname;
  const bytes = new TextEncoder().encode(JSON.stringify(request)).length;
  const headers = { ...Object.fromEntries(vendor.headers.map((x) => x.split(': '))), authorization: 'Bearer [your key: never shown]' };
  const headerCount = Object.keys(headers).length;
  const message = (request.messages ?? request.input)[0].content;
  const system = request.system ?? request.instructions;
  const end = raw && outcome(raw);
  const text = (raw?.content ?? raw?.output?.flatMap((i) => i.content ?? []) ?? []).map((b) => b.text ?? '').join('');
  const rows = [
    ['model', standin ? 'the stand-in' : request.model],
    [openai ? 'max_output_tokens' : 'max_tokens', num(limit)],
    [openai ? 'input' : 'messages', '1 user message'],
    ...(system ? [[openai ? 'instructions' : 'system', short(system, 18)]] : []),
  ];
  const fields = [raw?.id ? 'id, model' : 'model', openai ? 'output' : 'content', openai ? 'status' : 'stop_reason', 'usage'];

  // where: 'code', 'out', 0 to 3 (a station at the vendor), 'edge', 'back' or 'home'. stopped: why it goes no further.
  const draw = (where, stopped) => (layer, api) => {
    const { narrow } = api;
    const code = narrow ? { x: 4, y: 24, w: 352, h: 146 } : { x: 10, y: 30, w: 196, h: 372 };
    const vend = narrow ? { x: 4, y: 270, w: 352, h: 344 } : { x: 354, y: 30, w: 358, h: 372 };
    const lane = { x: vend.x + 8, w: 144 }; // the envelope stops here, beside a station
    const station = (i) => ({ x: vend.x + 160, y: vend.y + 8 + i * (narrow ? 84 : 91), w: vend.w - 168, h: narrow ? 78 : 83 });
    const coloured = (id, x, y, str, colour, o) => api.text(id, x, y, str, o).setAttribute('style', `fill: var(${colour})`);

    // The two sides.
    api.text('code-name', code.x, code.y - 10, 'your code', { muted: true });
    layer.append(api.box(null, code.x, code.y, code.w, code.h, '', { k: null, rx: 10 }));
    api.text('vendor-name', narrow ? vend.x + vend.w : vend.x, vend.y - 10,
      standin ? 'the vendor, for a real call' : `the vendor: ${vendor.name}`, { muted: true, anchor: narrow ? 'end' : null });
    layer.append(api.box(null, vend.x, vend.y, vend.w, vend.h, '', { k: null, rx: 10 }));
    STATIONS.forEach(([name, k, ...known], i) => {
      const b = station(i);
      const g = api.box(`station-${name}`, b.x, b.y, b.w, b.h, '', { on: where === i, k });
      [`${i + 1} · ${name}`, ...known].forEach((t, j) => g.append(api.h('text', {
        x: b.x + 10, y: b.y + 23 + j * 21, class: j ? 'ft muted' : 'ft', style: j ? 'font-style: italic' : null }, t)));
    });

    // The body, before it leaves.
    if (where === 'code') {
      rows.forEach(([name, value], i) => {
        const at = narrow ? { x: code.x + 8 + (i % 2) * 172, y: code.y + 12 + Math.floor(i / 2) * 64, w: 164 } : { x: code.x + 10, y: code.y + 14 + i * 66, w: 176 };
        api.box(`row-${i}`, at.x, at.y, at.w, 54, name, { sub: value, k: 'body', on: true });
      });
      return;
    }

    if (where !== 'home') api.text('waiting', code.x + code.w / 2, code.y + code.h / 2 + 5, stopped ? 'raises Failed(r)' : 'waits for r', { muted: true, anchor: 'middle' });

    // The envelope: small on the way out, with the four parts of a reply on the way back.
    const reply = where === 'back' || where === 'home';
    const e = {
      out: narrow ? { x: 104, y: 180 } : { x: 209, y: 150 },
      edge: narrow ? { x: 104, y: 180 } : { x: 209, y: 150 },
      back: narrow ? { x: 60, y: 176 } : { x: 209, y: 120 },
      home: narrow ? { x: code.x + 56, y: code.y + 8 } : { x: code.x + 27, y: code.y + 14 },
    }[where] ?? { x: lane.x, y: station(where).y + (where === 3 ? 0 : 6) };
    e.w = reply && narrow ? 240 : 142;
    e.h = reply ? (narrow ? 60 : 118) : where === 3 ? 34 : 54;
    const g = api.g({ 'data-id': 'envelope', 'data-k': { out: 'url', back: 'response', home: 'stop_reason' }[where], class: 'fbox' });
    g.append(api.h('rect', { x: e.x, y: e.y, width: e.w, height: e.h, rx: 8, class: 'fb on' }));
    const write = (x, y, str, cls = 'ft', style = null) => g.append(api.h('text', { x: e.x + x, y: e.y + y, class: cls, style }, str));
    if (reply) {
      fields.forEach((f, i) => write(12 + (narrow ? (i % 2) * 112 : 0), 25 + (narrow ? Math.floor(i / 2) : i) * 25, f, 'ft',
        where === 'home' && i === 2 ? `fill: var(${end.kind === 'ok' ? '--ok' : '--bad'}); font-weight: 650` : null));
    } else if (where === 3) write(12, 23, 'the request', 'ft muted');
    else { write(12, 23, 'POST'); write(12, 43, path, 'ft muted'); }

    if (where === 'out') {
      const [x, y] = narrow ? [e.x + e.w + 10, e.y + 22] : [e.x + 4, e.y + 82];
      api.text('headers', x, y, `${headerCount} headers`, { k: 'headers' });
      api.text('bytes', x, y + 24, `${num(bytes)} bytes`, { k: 'body' });
      if (narrow) api.arrow('go', 50, 176, 50, 246, { on: true }); else api.arrow('go', 212, 126, 348, 126, { on: true });
    } else if (where === 'back') {
      if (narrow) api.arrow('come', 30, 246, 30, 176, { on: true }); else api.arrow('come', 348, 96, 212, 96, { on: true });
    }
    if (stopped) {
      const [x, y] = narrow && where === 'edge' ? [e.x + e.w + 10, e.y + 32] : [e.x + 4, e.y + e.h + 22];
      coloured('stopped', x, y, `✗ ${stopped}`, '--bad', { k: 'error' });
    }

    if (where === 2) { // the message, broken into pieces
      const chars = [...message];
      const total = Math.ceil(chars.length / 4);
      for (let i = 0; i < Math.min(5, total); i++) {
        const piece = chars.slice(i * 4, i * 4 + 4).join('').replace(/\s/g, '␣');
        api.box(`piece-${i}`, lane.x + (i % 3) * 49, e.y + 62 + Math.floor(i / 3) * 30, 46, 26, piece, { k: null, rx: 5, size: 14 });
      }
      if (total > 5) api.text('more', lane.x + 104, e.y + 110, `+ ${num(total - 5)}`, { muted: true });
    }
    if (where === 3) { // the limit, and how far the writing got: above the envelope, where the pieces were
      const out = usage.output_tokens;
      const cut = end.kind === 'cut';
      const y = e.y - 62;
      const bar = (id, by, n, label, colour) => {
        const row = api.g({ 'data-id': id, 'data-k': id });
        row.append(api.h('text', { x: lane.x, y: by, class: 'ft' }, label),
          api.h('rect', { x: lane.x, y: by + 6, width: Math.max(2, (n / Math.max(limit, out)) * lane.w), height: 9, rx: 2, style: `fill: var(${colour})` }));
      };
      bar('limit', y, limit, `limit ${num(limit)}`, '--muted');
      bar('output_tokens', y + 36, out, `written ${num(out)}`, cut ? '--bad' : '--text');
      if (cut) coloured('stopped-here', lane.x + lane.w, y, 'stopped here', '--bad', { anchor: 'end' });
    }
    if (where === 'home') { // the status, then the stop reason, then the text
      const good = end.kind === 'ok';
      [['✓ status 200', '--ok'], [`${good ? '✓' : '✗'} ${short(end.value, 17)}`, good ? '--ok' : '--bad', 'stop_reason'],
        [good ? '✓ use the text' : '✗ not an answer', good ? '--ok' : '--bad', 'text']].forEach(([label, colour, k], i) => {
        const [x, y] = narrow ? [code.x + 68, code.y + 90 + i * 22] : [code.x + 28, code.y + 172 + i * 34];
        coloured(`check-${i}`, x, y, label, colour, { k });
      });
    }
  };

  const flow = {
    code: openai ? flowCode('max_output_tokens', 'input": items', 'status', 'completed') : flowCode('max_tokens', 'messages": msgs', 'stop_reason', 'end_turn'),
    height: 416,
    steps: [
      {
        caption: `Your code builds a dict: model, limit, messages${system ? ', system prompt' : ''}.`,
        why: standin ? 'You have no key for this model, so this request went to the stand-in inside this page. The steps at the vendor are drawn as they happen for a real call.' : undefined,
        line: [1, 3], render: draw('code'), data: { body: request },
      },
      {
        caption: `It becomes one HTTP POST: a URL, ${headerCount === 2 ? 'two' : 'three'} headers and ${num(bytes)} bytes of JSON.`,
        why: `The DNS lookup and the TLS handshake happen here as well. They are left out.${sent.provider === 'anthropic' ? ' This page adds one more header, which Anthropic asks for when a browser makes the call.' : ''}`,
        line: 4, render: draw('out'), data: { url: vendor.url, headers, body: request },
      },
    ],
  };

  if (error) {
    const { status, kind } = error;
    const where = status === 401 || status === 403 ? 0 : status === 429 ? 1 : 'edge';
    flow.steps.push({
      caption: status == null ? `No reply came back, and no status (${kind}).` : `No reply came back: status ${status} (${kind}).`,
      why: 'A failed request has no stop reason and no usage. Your code handles it in a different place from a cut-off reply.',
      line: [5, 6], render: draw(where, status == null ? 'no answer' : `status ${status}`), data: { error },
    });
    return flow;
  }

  const wrongKey = 'Status 401 and an error object, no reply';
  const cut = end.kind === 'cut';
  const out = usage.output_tokens;
  flow.steps.push(
    {
      caption: 'First station: whose key is this?',
      why: 'Documented: a wrong key gets status 401 and an error object. Inferred: that this happens before anything else.',
      line: 4, render: draw(0), data: { wrong_key: WRONG_KEY },
      ask: {
        q: 'The key is wrong. What comes back?',
        choices: [wrongKey, 'Status 200 and the stop reason refusal', 'Status 200 and an empty text'],
        accept: [wrongKey],
        reveal: `401. A failed request returns an error object and no reply, so there is no stop reason to read. This is what Anthropic answered to a made-up key: ${JSON.stringify(WRONG_KEY.body.error)}`,
      },
    },
    {
      caption: 'Second station: is this account within its limits?',
      why: 'Documented: over a rate limit or a spending cap, the answer is 429 (or 400 for a cap you set) and no reply. Where the check sits is not public.',
      line: 4, render: draw(1), data: { over_limit: OVER_LIMIT },
    },
    {
      caption: `The text becomes tokens: ${standin ? `about ${num(usage.input_tokens)}, an estimate` : count(usage.input_tokens, 'input token')}.`,
      why: 'Documented: the API turns the request into a format for the model and tokenizes it on every request. Not public: the exact template for Claude or GPT. The pieces drawn here are 4 characters each. Real tokens end in other places.',
      line: 4, render: draw(2), data: { input_tokens: usage.input_tokens },
    },
    {
      caption: 'The model writes one token at a time until something stops it.',
      why: 'Not public: the machines and the queue. Documented: safety checks run on requests and responses.',
      line: 4, render: draw(3), data: { limit, output_tokens: out },
      ask: !openai && (cut || (end.kind === 'ok' && out < limit)) ? {
        q: `Your limit was ${count(limit, 'token')}${cut ? ' and the model had more to write' : `. The reply needed ${num(out)}`}. Which stop reason will the response carry?`,
        choices: ['end_turn', 'max_tokens', 'refusal'],
        accept: [end.value],
        reveal: cut ? `max_tokens. Writing stopped at ${count(limit, 'token')}, and the call still returns 200.`
          : `end_turn. ${num(out)} is under the limit of ${num(limit)}, so the model finished on its own.`,
      } : undefined,
    },
    {
      caption: 'The reply is wrapped as JSON and sent back with status 200.',
      why: standin ? 'The stand-in has no network, so there is no status and no request ID.' : 'llm.py does not keep the response headers, so the request ID is not shown.',
      line: 4, render: draw('back'), data: { response: raw },
    },
    {
      caption: `${end.value}: ${{
        ok: 'finished. Now the text can be used.', cut: 'cut off. This text is not an answer.', tool: 'the model wants a function run.',
        refusal: 'declined. Show no partial text.', other: 'unknown, so not usable.',
      }[end.kind]}`,
      why: 'Status first, then the stop reason, then the text.',
      line: [5, 9], render: draw('home'), data: { stop_reason: end.value, text: text || '(no text)' },
    });
  return flow;
}

window.LA.flows.register('round-trip', roundTripFlow);
