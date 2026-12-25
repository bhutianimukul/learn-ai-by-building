// "Messages" lesson: the <chat-list> box and the flow "resend".
// Every reply comes from chat() in code/_lib/llm.py, run in the page's Python exactly as an `llm` cell runs it.
import { getLA } from '../js/py/client.js';

const MODELS = { anthropic: 'Claude via your key', openai: 'GPT via your key' };
const MARK = '\u0001chat-list\u0001'; // starts the one line of output that belongs to this widget
const LLM = new URL('../code/_lib/llm.py', import.meta.url);

const num = (n) => Number(n).toLocaleString('en-US');
const count = (n, one) => `${num(n)} ${one}${n === 1 ? '' : 's'}`;
/** The list inside a request: `messages` for Claude and the stand-in, `input` for OpenAI. */
const listOf = (request) => request.messages ?? request.input ?? [];
const textOf = (content) => (typeof content === 'string' ? content : (content ?? []).map((b) => b.text ?? '').join('\n'));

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
    reply = chat(_in["messages"], system=_in["system"] or None)
    _out = {k: reply[k] for k in ("text", "usage", "provider", "model", "request", "stop_reason")}
except LLMError as e:
    _out = {"error": e.message}
print(${JSON.stringify(MARK)} + json.dumps(_out))
`;

/** -> {text, usage, provider, model, request, stop_reason}, or {error}, or {stopped} */
async function callModel(LA, input, { signal, onStatus }) {
  const result = await LA.py.run(program(input), {
    setup: [{ label: 'supplied llm.py', code: await loadLibrary() }],
    keys: Object.fromEntries(Object.keys(MODELS).map((p) => [p, LA.key?.get(p) ?? null])), // read now, kept nowhere
    signal,
    onStatus,
  });
  if (result.stopped) return { stopped: true };
  const line = result.stdout.split('\n').find((l) => l.startsWith(MARK));
  return line ? JSON.parse(line.slice(MARK.length)) : { error: result.error?.message || 'Python gave no answer.' };
}

/* ---------- <chat-list> ---------- */

const CSS = `
.part > chat-list { max-width: var(--wide); }
chat-list { display: block; scroll-margin-top: 5rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
chat-list p { margin: 0; }
chat-list .cl-panes { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); }
chat-list .cl-pane { display: flex; flex-direction: column; gap: 1rem; min-width: 0; padding: var(--box); }
chat-list .cl-pane + .cl-pane { border-left: 1px solid var(--line); }
chat-list .cl-head { display: flex; align-items: center; justify-content: space-between; gap: .75rem; min-height: 2.75rem; }
chat-list .cl-name { font-size: .9375rem; font-weight: 600; }
chat-list .cl-talk { flex: 1; display: flex; flex-direction: column; gap: .6rem; min-height: 11rem; }
chat-list .cl-bubble { max-width: 88%; padding: .5rem .8rem; border: 1px solid var(--line); border-radius: 12px; font-size: .9375rem; line-height: 1.5; overflow-wrap: anywhere; white-space: pre-wrap; }
chat-list .cl-bubble.user { align-self: flex-end; border-color: transparent; background: #29292c; }
chat-list .cl-bubble.assistant { align-self: flex-start; background: var(--bg); }
chat-list .cl-bubble.wait { color: var(--muted); }
chat-list .cl-bubble.bad { align-self: stretch; max-width: none; border-color: var(--bad); }
chat-list .cl-mark { display: block; color: var(--muted); font-size: .8125rem; }
chat-list .cl-muted { color: var(--muted); font-size: .875rem; }
chat-list .cl-form { display: flex; gap: .5rem; }
chat-list .cl-form input { flex: 1; min-width: 0; width: 0; min-height: 2.75rem; }
chat-list label { display: block; margin-bottom: .4rem; color: var(--muted); font-size: .875rem; }
chat-list .cl-json { font: 400 .875rem/1.6 var(--mono); overflow-wrap: anywhere; }
chat-list .cl-rows { margin: 0; padding: 0; list-style: none; }
chat-list .cl-row { margin: .35rem 0; padding: .5rem .5rem .5rem .75rem; border-left: 2px solid var(--control); white-space: pre-wrap; }
chat-list .cl-row.next { border-left-style: dashed; color: var(--muted); }
chat-list .cl-row .cl-tools { display: flex; justify-content: flex-end; gap: .25rem; }
chat-list .cl-row .btn { min-height: 2rem; padding: .2rem .6rem; font-size: .875rem; }
chat-list .cl-row textarea { box-sizing: border-box; margin: .4rem 0; padding: .5rem .6rem; font: 400 .875rem/1.5 var(--mono); }
chat-list .cl-foot { padding: var(--box); border-top: 1px solid var(--line); }
chat-list .cl-totals { display: flex; flex-wrap: wrap; gap: .4rem 2.5rem; margin: .5rem 0; font-variant-numeric: tabular-nums; }
chat-list .cl-totals strong { font-weight: 620; }
chat-list table { width: 100%; max-width: 34rem; margin: .75rem 0; border-collapse: collapse; font-size: .875rem; font-variant-numeric: tabular-nums; }
chat-list :is(th, td) { padding: .4rem .5rem; border: 0; border-bottom: 1px solid var(--line); text-align: right; font-weight: 400; }
chat-list thead th { color: var(--muted); }
chat-list :is(th, td):first-child { width: 2.5rem; padding-left: 0; text-align: left; }
chat-list .cl-model { padding: .65rem var(--box); border-top: 1px solid var(--line); color: var(--muted); font-size: .875rem; }
@media (pointer: coarse) { chat-list .cl-row .btn { min-height: 2.75rem; } }
@container (max-width: 560px) {
  chat-list .cl-panes { grid-template-columns: minmax(0, 1fr); }
  chat-list .cl-pane + .cl-pane { border-left: 0; border-top: 1px solid var(--line); }
  chat-list .cl-talk { min-height: 5rem; }
}`;
if (!document.getElementById('chat-list-css')) document.head.append(h('style', { id: 'chat-list-css' }, CSS));

class ChatList extends HTMLElement {
  messages = []; // {role, content, edited}
  log = []; // {request, usage, text, provider}
  problem = null;

  connectedCallback() {
    if (this.input) return;
    const uid = `cl-${Math.random().toString(36).slice(2, 8)}`;
    // Typing inside the box is not a new conversation, so those events stay in here.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopImmediatePropagation(); });
    const field = (attrs) => h('input', { type: 'text', autocomplete: 'off', ...attrs });

    this.talk = h('div', { class: 'cl-talk' });
    this.input = field({ id: `${uid}-text`, placeholder: 'Type a message', 'aria-label': 'Your message' });
    this.sendButton = h('button', { type: 'submit', class: 'btn primary', disabled: true }, 'Send');
    this.again = h('button', { type: 'button', class: 'btn', onclick: () => this.restart() }, 'Start again');
    this.system = field({ id: `${uid}-system`, placeholder: 'none' });
    this.clear = h('button', { type: 'button', class: 'btn', 'aria-label': 'Clear the system prompt', onclick: () => {
      this.system.value = '';
      this.drawRequest();
      this.system.focus({ preventScroll: true });
      this.emit();
    } }, 'Clear');
    this.systemLine = h('p', { class: 'cl-row', hidden: true });
    this.rows = h('ol', { class: 'cl-rows' });
    this.next = h('div', { class: 'cl-row next' });
    this.joined = h('p', { class: 'cl-muted', hidden: true });
    this.foot = h('div', { class: 'cl-foot' });
    this.modelLine = h('p', { class: 'cl-model' });
    this.live = h('div', { class: 'sr-only', 'aria-live': 'polite' });

    const form = h('form', { class: 'cl-form', onsubmit: (e) => { e.preventDefault(); this.send(); } }, this.input, this.sendButton);
    this.append(
      h('div', { class: 'cl-panes' },
        h('section', { class: 'cl-pane', 'aria-label': 'Chat' },
          h('div', { class: 'cl-head' }, h('p', { class: 'cl-name' }, 'Chat'), this.again), this.talk, form),
        h('section', { class: 'cl-pane', 'aria-label': 'The next request' },
          h('div', { class: 'cl-head' }, h('p', { class: 'cl-name' }, 'The next request')),
          h('div', {}, h('label', { for: this.system.id }, 'System prompt'), h('div', { class: 'cl-form' }, this.system, this.clear)),
          h('div', { class: 'cl-json' }, h('p', {}, '{'), this.systemLine, h('p', {}, '"messages": ['), this.rows, this.next, h('p', {}, ']}')),
          this.joined,
          h('p', { class: 'cl-muted' }, 'The real request also names a model and limits the length of the answer.'))),
      this.foot, this.modelLine, this.live);

    this.input.addEventListener('input', () => this.drawNext());
    this.system.addEventListener('input', () => this.drawRequest(false));
    this.onKey = () => this.drawModel();
    document.addEventListener('la:key', this.onKey);
    this.draw();
  }

  disconnectedCallback() {
    queueMicrotask(() => { if (!this.isConnected) { this.abort?.abort(); document.removeEventListener('la:key', this.onKey); } });
  }

  get value() {
    return JSON.stringify({ system: this.systemText, log: this.log.map(({ request, usage, text }) => ({ request, usage, text })) });
  }

  get systemText() { return this.system?.value.trim() ? this.system.value : ''; }
  emit() { this.dispatchEvent(new Event('input', { bubbles: true })); }

  /* ----- actions ----- */

  async send() {
    const text = this.input.value;
    if (this.abort || !text.trim()) return;
    const abort = (this.abort = new AbortController());
    const hadFocus = this.contains(document.activeElement);
    this.messages.push({ role: 'user', content: text });
    this.input.value = '';
    this.problem = null;
    this.waiting = 'Starting Python…';
    this.draw();
    let reply;
    try {
      const LA = await getLA();
      reply = await callModel(LA, { system: this.systemText, messages: this.messages.map(({ role, content }) => ({ role, content })) }, {
        signal: abort.signal,
        onStatus: (s) => {
          if (this.abort !== abort) return;
          if (s.startsWith('Waiting')) this.waiting = s;
          else if (s === 'Running…') this.waiting = 'The model is reading the list…';
          else this.waiting = 'Starting Python…';
          const bubble = this.talk.querySelector('.wait');
          if (bubble) bubble.textContent = this.waiting;
        },
      });
    } catch (e) { reply = { error: e.message }; }
    if (this.abort !== abort) return; // started again meanwhile
    this.abort = null;
    this.waiting = null;
    if (reply.stopped) this.problem = 'Python was stopped before an answer came. Send again.';
    else if (reply.error) this.problem = reply.error;
    else {
      const { request, usage, provider } = reply;
      this.log.push({ request, usage: { input_tokens: usage.input_tokens, output_tokens: usage.output_tokens }, text: reply.text, provider });
      if (reply.text) this.messages.push({ role: 'assistant', content: reply.text });
      else this.problem = `The model sent back no text (it stopped because of "${reply.stop_reason}"). Nothing was added to the list.`;
    }
    this.draw();
    this.live.textContent = this.problem || `Reply: ${reply.text}`;
    if (hadFocus && (document.activeElement === document.body || !document.activeElement)) this.input.focus({ preventScroll: true });
    this.emit();
  }

  restart() {
    const running = this.abort;
    this.abort = null;
    running?.abort();
    this.waiting = null;
    this.problem = null;
    this.messages = [];
    this.log = [];
    this.live.textContent = 'The conversation is empty.';
    this.draw();
    this.input.focus({ preventScroll: true });
    this.emit();
  }

  remove_(i) {
    this.messages.splice(i, 1);
    this.draw();
    (this.rows.children[Math.min(i, this.messages.length - 1)]?.querySelector('.cl-delete') || this.input).focus({ preventScroll: true });
    this.emit();
  }

  edit(i) {
    const message = this.messages[i];
    const row = this.rows.children[i];
    const area = h('textarea', { rows: Math.min(8, Math.ceil(message.content.length / 34) + 1), 'aria-label': `New text of message ${i + 1} (${message.role})` });
    area.value = message.content;
    let done = false;
    const close = (save, focus) => {
      if (done) return;
      done = true;
      const text = area.value;
      const changed = save && text.trim() && text !== message.content && this.messages.includes(message);
      if (changed) { message.content = text; message.edited = true; }
      // After a blur the row is redrawn a moment later, so that the click that caused it still lands on its button.
      const redraw = () => {
        if (this.rows.contains(area)) this.draw();
        if (focus) this.rows.children[i]?.querySelector('.cl-edit')?.focus({ preventScroll: true });
      };
      if (focus) redraw(); else setTimeout(redraw, 200);
      if (changed) this.emit();
    };
    area.addEventListener('keydown', (e) => {
      if (e.isComposing) return;
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); close(true, true); }
      if (e.key === 'Escape') { e.stopPropagation(); close(false, true); }
    });
    area.addEventListener('blur', () => close(true, false));
    row.replaceChildren(`{"role": "${message.role}", "content":`, area, h('span', { class: 'cl-mark' }, 'Enter saves. Esc cancels.'));
    area.focus({ preventScroll: true });
    area.select();
  }

  /* ----- drawing ----- */

  draw() {
    this.drawChat();
    this.drawRequest();
    this.drawLog();
    this.drawModel();
  }

  drawChat() {
    const bubbles = this.messages.map((m) => h('div', { class: `cl-bubble ${m.role}` },
      h('span', { class: 'sr-only' }, m.role === 'user' ? 'You: ' : 'Model: '), m.content, m.edited ? h('span', { class: 'cl-mark' }, 'edited') : null));
    if (this.waiting) bubbles.push(h('div', { class: 'cl-bubble assistant wait' }, this.waiting));
    if (this.problem) bubbles.push(h('div', { class: 'cl-bubble bad' }, this.problem));
    if (!bubbles.length) bubbles.push(h('p', { class: 'cl-muted' }, 'No messages yet.'));
    this.talk.replaceChildren(...bubbles);
  }

  drawRequest(rows = true) {
    const busy = !!this.abort;
    this.input.disabled = this.system.disabled = busy;
    this.clear.disabled = busy || !this.system.value;
    this.systemLine.hidden = !this.systemText;
    this.systemLine.textContent = `"system": ${JSON.stringify(this.systemText)},`;
    if (rows) {
      this.rows.replaceChildren(...this.messages.map((m, i) => {
        const which = `message ${i + 1} (${m.role})`;
        const tool = (name, act) => h('button', { type: 'button', class: `btn ghost cl-${name.toLowerCase()}`, 'aria-label': `${name} ${which}`, disabled: busy, onclick: act }, name);
        return h('li', { class: 'cl-row' },
          `{"role": "${m.role}", "content": ${JSON.stringify(m.content)}}`, h('span', { class: 'cl-comma' }, ','),
          h('div', { class: 'cl-tools' }, tool('Edit', () => this.edit(i)), tool('Delete', () => this.remove_(i))));
      }));
    }
    this.drawNext();
  }

  /** What is typed but not sent, as the last row. */
  drawNext() {
    const text = this.input.value;
    const typed = !!text.trim();
    this.sendButton.disabled = !!this.abort || !typed;
    this.next.replaceChildren(...(typed
      ? [`{"role": "user", "content": ${JSON.stringify(text)}}`, h('span', { class: 'cl-mark' }, 'not sent yet')]
      : [h('span', { class: 'cl-mark' }, 'What you type appears here.')]));
    const last = this.rows.lastElementChild?.querySelector('.cl-comma');
    if (last) last.hidden = !typed;
    // llm.py joins neighbouring user messages into one for Claude and the stand-in, so say so when it will.
    const roles = [...this.messages.map((m) => m.role), ...(typed ? ['user'] : [])];
    this.joined.hidden = this.provider === 'openai' || !roles.some((r, i) => r === 'user' && roles[i + 1] === 'user');
    this.joined.textContent = 'Two user messages in a row are joined and travel as one message.';
  }

  drawLog() {
    const last = this.log.at(-1)?.usage.input_tokens ?? 0;
    const sent = this.log.reduce((sum, r) => sum + r.usage.input_tokens, 0);
    const total = (label, n) => h('p', {}, `${label}: `, h('strong', {}, count(n, 'token')));
    const table = this.log.length ? h('table', {},
      h('thead', {}, h('tr', {}, ...['#', 'Messages', 'Input tokens', 'Output tokens'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, ...this.log.map((r, i) => h('tr', {},
        ...[i + 1, listOf(r.request).length, r.usage.input_tokens, r.usage.output_tokens].map((n) => h('td', {}, num(n))))))) : null;
    this.foot.replaceChildren(...[
      h('p', { class: 'cl-name' }, 'Requests so far'),
      h('div', { class: 'cl-totals' }, total('In the conversation', last), total('Sent so far', sent)),
      table,
      this.log.some((r) => r.provider === 'standin') || !this.provider
        ? h('p', { class: 'cl-muted' }, 'Token counts are the stand-in’s estimate: 4 characters are one token.') : null,
    ].filter(Boolean));
  }

  get provider() { return Object.keys(MODELS).find((p) => window.LA?.key?.get(p)); }

  /** The same line an `llm` cell shows. */
  drawModel() {
    const used = this.provider;
    const box = () => document.querySelector(used ? `api-key[provider="${used}"]` : 'api-key') || document.querySelector('api-key');
    const link = h('a', { href: '#/settings', onclick: (e) => {
      const target = box();
      if (!target) return; // no key box on the page: go to Settings
      e.preventDefault();
      target.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      target.querySelector('input')?.focus({ preventScroll: true });
    } }, used ? 'Change key' : 'Use a real model');
    this.modelLine.replaceChildren(`Model: ${used ? MODELS[used] : 'stand-in (no key)'} · `, link);
    this.drawNext();
  }
}
if (!customElements.get('chat-list')) customElements.define('chat-list', ChatList);

/* ---------- flow: resend ---------- */

// Three requests as the stand-in answered them, used until the reader has sent three.
const EXAMPLE = [
  ['My name is Ada.', 'Hello, Ada. I can use your name as long as this message is in the list you send.', 15, 20],
  ['What is 6 * 7?', '6 * 7 = 42', 56, 3],
  ['What is my name?', 'Your name is Ada. It is in the messages you sent.', 80, 13],
].reduce((log, [ask, text, input_tokens, output_tokens]) => {
  const before = log.at(-1);
  const messages = [...(before ? [...before.request.messages, { role: 'assistant', content: before.text }] : []), { role: 'user', content: ask }];
  return [...log, { request: { model: 'stand-in (rules, not a neural network)', max_tokens: 1024, messages }, usage: { input_tokens, output_tokens }, text }];
}, []);

/**
 * Names every message (u1, a1, u2 …) and keeps the name from one request to the next.
 * -> [{items: [{id, message}], reply: id|null, removed, edited}] : what changed since the previous request
 */
function nameMessages(log) {
  let held = []; // the program's list after the previous reply
  const n = { u: 0, a: 0 };
  return log.map(({ request, text }) => {
    let from = 0;
    let kept = 0;
    let edited = 0;
    const list = listOf(request);
    const items = list.map((message, i) => {
      const role = message.role === 'assistant' ? 'a' : 'u';
      const body = textOf(message.content);
      if (i < list.length - 1) {
        let at = held.findIndex((x, j) => j >= from && x.role === role && x.body === body);
        if (at < 0) {
          at = held.findIndex((x, j) => j >= from && x.role === role);
          if (at >= 0) edited++;
        }
        if (at >= 0) { from = at + 1; kept++; return { id: held[at].id, role, body, message }; }
      }
      return { id: `${role}${++n[role]}`, role, body, message };
    });
    const removed = held.length - kept;
    const reply = text ? `a${++n.a}` : null;
    held = reply ? [...items, { id: reply, role: 'a', body: text }] : items;
    return { items, reply, removed, edited };
  });
}

function resendFlow(input) {
  let log = [];
  try { log = JSON.parse(input ?? '{}').log ?? []; } catch { /* the example below */ }
  const own = log.length >= 3;
  log = own ? log.slice(0, 5) : EXAMPLE;
  const named = nameMessages(log);
  const size = log.map((r) => listOf(r.request).length);
  const tokens = log.map((r) => r.usage.input_tokens);
  const sentBy = (k) => tokens.slice(0, k).reduce((a, b) => a + b, 0); // after k requests
  const total = sentBy(log.length);
  const most = Math.max(...named.map((r) => r.items.length + 1));
  const widest = Math.max(...size);

  // s: {list: ids, k, phase: 'rest'|'request'|'reply'|'end', fresh: id}. k is the request on screen, counted from 1.
  const draw = (s) => (layer, api) => {
    const { narrow, W } = api;
    const perRow = narrow ? 7 : 1;
    const chip = narrow ? { w: 42, h: 26, dx: 46, dy: 32 } : { w: 140, h: 26, dx: 0, dy: 30 };
    const P = { x: 10, y: 26, w: narrow ? 340 : 160, h: Math.ceil(most / perRow) * chip.dy + 14 };
    const D = narrow ? { x: 10, y: P.y + P.h + 58, w: 340, h: 112 } : { x: 330, y: 26, w: 380, h: 112 };
    const inList = (i) => ({ x: P.x + 10 + (i % perRow) * chip.dx, y: P.y + 9 + Math.floor(i / perRow) * chip.dy });
    const mini = Math.min(36, Math.floor((D.w - 36) / widest) - 3);
    const env = (m) => ({ x: D.x + 10, y: D.y + 10, w: Math.max(150, m * (mini + 3) + 13), h: 62 });

    api.text('program', P.x, 16, 'your program', { muted: true });
    layer.append(api.box(null, P.x, P.y, P.w, P.h, '', { k: null, rx: 10 }));
    api.text('model', narrow ? W - 10 : D.x, D.y - 10, 'the model', { muted: true, anchor: narrow ? 'end' : null });
    const busy = s.phase === 'request';
    api.box('desk', D.x, D.y, D.w, D.h, busy ? '' : 'empty desk', { dim: s.phase === 'end' });

    // The road between them.
    if (busy || s.phase === 'reply') {
      const label = busy ? 'request' : 'reply';
      const ends = narrow ? [40, P.y + P.h + 6, 40, D.y - 6] : [178, D.y + 40, 322, D.y + 40];
      const [x1, y1, x2, y2] = busy ? ends : [ends[2], ends[3], ends[0], ends[1]];
      api.arrow(`road-${label}-${s.k}`, x1, y1, x2, y2, { on: busy, label, ...(narrow ? { lx: 12, ly: 5, anchor: 'start' } : {}) });
    }

    // The list. A reply waits unseen at the desk, so that it can travel back.
    const show = (id) => (narrow ? id : `${id} · ${id[0] === 'u' ? 'user' : 'assistant'}`);
    s.list.forEach((id, i) => {
      const at = inList(i);
      const key = s.phase === 'reply' && id === named[s.k - 1].reply ? 'reply' : id;
      api.box(id, at.x, at.y, chip.w, chip.h, show(id), { k: key, on: id === s.fresh, rx: 6 });
    });
    const waiting = busy && named[s.k - 1].reply;
    if (waiting) api.box(waiting, D.x + 40, D.y + 34, chip.w, chip.h, show(waiting), { k: null, rx: 6 }).setAttribute('opacity', 0);

    // The envelope. Before it leaves, it and its copies lie unseen on top of the list.
    const envelope = (k, away) => {
      const { items } = named[k - 1];
      const e = env(items.length);
      const g = api.g({ 'data-id': `env${k}`, 'data-k': away ? 'request' : null, class: 'fbox', opacity: away ? null : 0 });
      const ex = away ? e.x : P.x;
      const ey = away ? e.y : P.y;
      g.append(
        api.h('rect', { x: ex, y: ey, width: e.w, height: e.h, rx: 8, class: 'fb on' }),
        api.h('text', { x: ex + 9, y: ey + 19, class: 'ft' }, `request ${k}${log[k - 1].request.system || log[k - 1].request.instructions ? ' + system prompt' : ''}`));
      items.forEach(({ id }, i) => {
        const at = away ? { x: e.x + 8 + i * (mini + 3), y: e.y + 28 } : inList(i);
        const c = api.box(`c${k}-${id}`, at.x, at.y, away ? mini : chip.w, 26, id, { k: away ? 'request' : null, rx: 5 });
        if (!away) c.setAttribute('opacity', 0);
      });
    };
    if (busy) {
      envelope(s.k, true);
      const u = log[s.k - 1].usage;
      api.text('usage', D.x + 12, D.y + 97, `${num(u.input_tokens)} tokens in, ${num(u.output_tokens)} out`, { k: 'usage' });
      if (s.k === 2 && size[1] > size[0] && !named[1].removed && !named[1].edited) {
        api.hand(D.x + (narrow ? 4 : 12), D.y + D.h + 26, 'the first request is inside this one', { id: 'inside' });
      }
    } else if (s.phase !== 'end' && s.k < log.length) envelope(s.k + 1, false);

    // The two bars, on one scale.
    const y = Math.max(P.y + P.h, D.y + D.h + 36) + (narrow ? 22 : 18);
    const B = narrow ? { x: 10, max: 270, gap: 48, up: 0 } : { x: 160, max: 460, gap: 30, up: 15 };
    const bar = (id, label, n, i, k) => {
      const by = y + i * B.gap;
      const w = Math.max(n ? 2 : 0, (n / total) * B.max);
      api.text(`${id}-name`, 10, by + (narrow ? -5 : 14), label, { muted: true });
      const g = api.g({ 'data-id': id, 'data-k': k });
      g.append(
        api.h('rect', { x: B.x, y: by, width: w, height: 18, rx: 3, style: `fill: var(${i ? '--accent' : '--text'})` }),
        api.h('text', { x: B.x + w + 8, y: by + 14, class: 'ft' }, num(n)));
    };
    const end = s.phase === 'end';
    bar('bar-now', 'in the conversation', s.k ? tokens[s.k - 1] : 0, 0, end ? 'per_request' : 'totals');
    bar('bar-sent', 'sent so far', sentBy(s.k), 1, end ? 'per_request' : 'totals');
    if (end) {
      const below = y + B.gap + 18;
      api.text('ratio', B.x, below + 26, `${num(total)} ÷ ${num(tokens.at(-1))} = ${(total / tokens.at(-1)).toFixed(1)} times`, {});
      if (narrow) api.hand(B.x, below + 54, 'this gap grows every turn', { id: 'gap' });
      else api.hand(B.x + B.max, below + 28, 'this gap grows every turn', { id: 'gap', anchor: 'end' });
    }
  };

  const ids = (k) => named[k - 1].items.map((x) => x.id);
  const first = named[0].items;
  const steps = [{
    caption: 'Your program holds the list. The model holds nothing.',
    why: own
      ? `These are your requests from the box above${size.length < JSON.parse(input).log.length ? ' (the first five)' : ''}.`
      : 'Example conversation, answered by the stand-in.',
    render: draw({ phase: 'rest', k: 0, list: ids(1), fresh: ids(1).at(-1) }),
    data: Object.fromEntries(first.map((x) => [x.id, x.message])),
  }];
  log.forEach((r, i) => {
    const k = i + 1;
    const m = size[i];
    const { reply, edited } = named[i];
    const old = m - 1;
    const joined = Array.isArray(listOf(r.request).at(-1).content);
    const why = joined ? 'User messages that stood next to each other travel joined, as one message.'
      : k === 1 || !old ? undefined
        : `${old} of them ${old === 1 ? 'is' : 'are'} from earlier turns${edited ? `, ${edited} with text you edited` : ''}. Only the last one is new.`;
    steps.push({
      caption: `Request ${k} leaves with ${m === 1 ? 'its 1 message' : `all ${m} messages`}.`,
      why,
      render: draw({ phase: 'request', k, list: ids(k) }),
      data: { request: r.request, usage: r.usage, totals: { in_the_conversation: tokens[i], sent_so_far: sentBy(k) } },
      ask: k === 3 && size[0] === 1 && size[1] === 3 && size[2] === 5 ? {
        q: 'Request 1 carried 1 message and request 2 carried 3. How many messages are in the third request?',
        kind: 'number', accept: 5,
        reveal: '5: your three messages and the model’s first two replies. The first two requests are inside it.',
      } : undefined,
    });
    const next = named[k];
    const did = next ? [next.removed ? `deleted ${count(next.removed, 'message')}` : '', next.edited ? `edited ${count(next.edited, 'message')}` : ''].filter(Boolean).join(' and ') : '';
    steps.push({
      caption: 'The model reads all of it from the start, writes one reply, and keeps nothing.',
      why: did ? `Then you ${did} in the list, and typed the next message.` : next ? 'The reply joins your list. Then you type the next message.' : 'The reply joins your list.',
      render: draw({ phase: 'reply', k, list: next ? ids(k + 1) : [...ids(k), ...(reply ? [reply] : [])], fresh: reply }),
      data: { reply: r.text, desk: 'empty: nothing is kept between requests', totals: { in_the_conversation: tokens[i], sent_so_far: sentBy(k) } },
    });
  });
  const growing = tokens.every((t, i) => !i || t > tokens[i - 1]);
  steps.push({
    caption: `A conversation of ${num(tokens.at(-1))} tokens. You sent ${num(total)}.`,
    why: growing ? 'Each request is bigger than the one before, so the total grows faster than the chat.'
      : 'Cutting the list made a request smaller. What you had already sent stays sent.',
    render: draw({ phase: 'end', k: log.length, list: [...ids(log.length), ...(named.at(-1).reply ? [named.at(-1).reply] : [])] }),
    data: { per_request: tokens },
  });
  return { steps };
}

window.LA.flows.register('resend', resendFlow);
