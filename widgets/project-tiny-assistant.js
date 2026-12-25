// "Project: a tiny assistant" lesson: the <tiny-assistant-play> chat and the flow "assistant-turn".
// Every send runs the supplied Assistant (code/_lib/tiny_assistant.py) in the page's Python: load the file, send, save.
// The harness below only records what the five parts did. No message, count or amount is made up here.
import { getLA } from '../js/py/client.js';

const MODELS = { anthropic: 'Claude via your key', openai: 'GPT via your key' };
const PRESETS = ['My name is Ada.', 'Look up the total of order 17, then multiply it by 1.18.', 'What is 17 * 23?', 'What is my name?', 'hello'];
const BUDGET = { value: 420, min: 150, max: 4000 };
const LIMIT = { value: 0.0004, min: 0, max: 0.05 }; // dollars. The maximum protects a reader with a real key.
const EMPTY = { messages: [], usd: 0 };

const num = (n) => Number(n).toLocaleString('en-US');
const count = (n, one) => `${num(n)} ${one}${n === 1 ? '' : 's'}`;
const short = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const dollars = (usd) => `$${usd.toFixed(6)}`;
/** JSON on one line, spaced as Python prints it: {"order_id": "17"} */
const line = (v) => (Array.isArray(v) ? `[${v.map(line).join(', ')}]`
  : v && typeof v === 'object' ? `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${line(x)}`).join(', ')}}`
    : JSON.stringify(v));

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

const blocksOf = (m) => (Array.isArray(m.content) ? m.content : [{ type: 'text', text: String(m.content) }]);
const textOf = (m) => blocksOf(m).filter((b) => b.type === 'text').map((b) => b.text).join('\n');
/** One line that says what a message holds. */
const excerpt = (m) => blocksOf(m).map((b) => (b.type === 'tool_use' ? `asks for ${b.name}(${line(b.input)})`
  : b.type === 'tool_result' ? `${b.is_error ? 'error: ' : ''}${typeof b.content === 'string' ? b.content : line(b.content)}` : b.text)).join(' · ');

/* ---------- one send ---------- */

// Assistant.send looks up fit, chat and run_tool in the globals each time, so these three take their place.
const HARNESS = String.raw`
import json as _json, tempfile as _tempfile

_events, _real_fit, _real_chat, _real_run_tool = [], fit, chat, run_tool
_real_over, _real_add = Ledger.over, Ledger.add
_bare = lambda m: {k: v for k, v in m.items() if k != "original"}

def _over(self):
    over = _real_over(self)
    _events.append({"part": "ledger", "check": True, "usd": self.usd, "limit": self.limit_usd, "over": over})
    return over

def _add(self, reply):
    cost = _real_add(self, reply)
    _events.append({"part": "ledger", "add": True, "cost": cost, "usd": self.usd,
                    "tokens_in": reply["usage"]["input_tokens"], "tokens_out": reply["usage"]["output_tokens"]})
    return cost

Ledger.over, Ledger.add = _over, _add

def fit(messages, system, tools, budget):
    kept, dropped = _real_fit(messages, system, tools, budget)
    fixed = count([system, tools])
    _events.append({"part": "budget", "record": len(messages), "sent": len(kept), "dropped": dropped, "fixed": fixed,
                    "estimate": fixed + count(kept), "budget": budget, "kept_from": len(messages) - len(kept)})
    return kept, dropped

def chat(messages, **options):
    reply = _real_chat(messages, **options)
    _events.append({"part": "model", "request": reply["request"], "reply": reply["raw"], "stop_reason": reply["stop_reason"],
                    "text": reply["text"], "tool_calls": reply["tool_calls"], "model": reply["model"], "provider": reply["provider"]})
    return reply

def run_tool(call, functions):
    result, failed = _real_run_tool(call, functions)
    _events.append({"part": "tool", "id": call["id"], "name": call["name"], "input": call["input"], "result": result, "error": failed})
    return result, failed

_path = Path(_tempfile.gettempdir()) / "tiny-assistant-play.json"
SYSTEM = "You are the help desk assistant of a small shop. Keep answers short."
bot = Assistant(SYSTEM, TOOLS[:2], FUNCTIONS, budget=IN["budget"], limit_usd=IN["limit"])
_path.write_text(_json.dumps({"system": SYSTEM, **IN["state"]}), encoding="utf-8")
bot.load(_path)
_before, _turn, _error = len(bot.messages), None, None
try:
    _turn = bot.send(IN["text"])
except LLMError as _e:
    _error = _e.message
except Exception as _e:
    _error = f"{type(_e).__name__}: {_e}"
bot.save(_path)
print("\x1eTRACE" + _json.dumps({
    "question": IN["text"], "before": _before, "turn": _turn, "error": _error, "events": _events,
    "note": _turn and WHY.get(_turn["why"], f"[stopped: {_turn['why']}]"),
    "file": _path.read_text(encoding="utf-8"), "messages": [_bare(m) for m in bot.messages],
    "sizes": [count([m]) for m in bot.messages], "usd": bot.ledger.usd, "limit": bot.ledger.limit_usd, "budget": bot.budget,
    "tools": len(bot.tools), "inr": USD_INR, "priced_as": PRICED_AS}, ensure_ascii=False, default=str))
`;
const MARK = '\u001eTRACE';

let libraries;
function loadLibraries() {
  libraries ??= Promise.all(['llm', 'agent_tools', 'agent_loop', 'tiny_assistant'].map(async (name) => {
    const r = await fetch(new URL(`../code/_lib/${name}.py`, import.meta.url), { cache: 'no-cache' });
    if (!r.ok) throw new Error(`The supplied code ${name}.py could not be loaded.`);
    return { label: `supplied ${name}.py`, code: await r.text() };
  }));
  libraries.catch(() => { libraries = null; });
  return libraries;
}
let sendCode = ''; // Assistant.send, shown with the flow
let lastTrace = null; // the last completed send, for a flow player that starts listening late

/** -> {trace}, {problem} or {stopped} */
async function runSend(input, { signal, onStatus }) {
  const LA = await getLA();
  const libs = await loadLibraries();
  const source = libs[3].code;
  sendCode = source.slice(source.indexOf('    def send('), source.indexOf('    def save(')).trimEnd().replace(/^ {4}/gm, '');
  const result = await LA.py.run(HARNESS, {
    setup: [...libs, { label: 'your message', code: `import json\nIN = json.loads(${JSON.stringify(JSON.stringify(input))})` }],
    keys: Object.fromEntries(Object.keys(MODELS).map((p) => [p, LA.key?.get(p) ?? null])), // read now, kept nowhere
    signal, onStatus,
  });
  if (result.stopped) return { stopped: true };
  const json = result.stdout.split(MARK)[1];
  return json ? { trace: JSON.parse(json) } : { problem: result.error?.message || 'Python gave no answer.' };
}

/* ---------- <tiny-assistant-play> ---------- */

const CSS = `
.part > tiny-assistant-play { max-width: var(--wide); }
tiny-assistant-play { display: block; scroll-margin-top: 5rem; margin: 0 0 1.75rem; padding: var(--box); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
tiny-assistant-play p { margin: 0; }
tiny-assistant-play :is(label, .ta-title) { display: block; margin-bottom: .4rem; font-size: .9375rem; font-weight: 600; }
tiny-assistant-play :is(.ta-muted, .ta-status) { color: var(--muted); font-size: .875rem; }
tiny-assistant-play .ta-status { min-height: 1.5em; margin-top: .25rem; }
tiny-assistant-play .bad { color: var(--bad); }
tiny-assistant-play .ta-chat { max-height: 24rem; overflow-y: auto; margin-bottom: 1rem; }
tiny-assistant-play .ta-turn { padding: .75rem 0; border-bottom: 1px solid var(--line); overflow-wrap: anywhere; white-space: pre-wrap; }
tiny-assistant-play .ta-turn > * + * { margin-top: .35rem; }
tiny-assistant-play .ta-you { font-weight: 600; }
tiny-assistant-play .ta-row { display: flex; flex-wrap: wrap; gap: .5rem; }
tiny-assistant-play .ta-row > input { flex: 1 1 16rem; min-width: 0; min-height: 2.75rem; }
tiny-assistant-play .ta-presets { gap: .4rem; margin: .75rem 0; }
tiny-assistant-play .ta-presets .btn { max-width: 100%; min-height: 2.25rem; padding: .3rem .7rem; font-size: .875rem; text-align: left; white-space: normal; }
tiny-assistant-play .ta-inside { display: flex; flex-direction: column; gap: 1.25rem; margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--line); }
tiny-assistant-play .ta-list { position: relative; max-height: 26rem; overflow-y: auto; margin: 0; padding: 0; list-style: none; font: 400 .8125rem/1.5 var(--mono); }
tiny-assistant-play .ta-list li { display: grid; grid-template-columns: 1.75rem 5.5rem minmax(0, 1fr) auto; gap: 0 .5rem; margin: 0; padding: .3rem 0; }
tiny-assistant-play .ta-list li.ta-first { border-top: 1px solid var(--line); }
tiny-assistant-play .ta-list .ta-what { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
tiny-assistant-play .ta-list .ta-size { color: var(--muted); text-align: right; }
tiny-assistant-play .ta-list .ta-out :is(span) { color: var(--muted); }
tiny-assistant-play .ta-list .ta-out .ta-what { text-decoration: line-through; text-decoration-thickness: 1px; }
tiny-assistant-play .ta-bar { position: relative; display: flex; height: 1rem; margin-bottom: .4rem; border: 1px solid var(--control); border-radius: 4px; overflow: hidden; }
tiny-assistant-play .ta-bar i { flex: none; height: 100%; }
tiny-assistant-play .ta-fixed { background: var(--muted); }
tiny-assistant-play .ta-sent { background: var(--text); }
tiny-assistant-play .ta-over { background: var(--bad); }
tiny-assistant-play .ta-key { display: inline-block; width: .7rem; height: .7rem; margin: 0 .35rem 0 0; border-radius: 2px; }
tiny-assistant-play .ta-legend { display: inline-block; margin-right: .9rem; }
tiny-assistant-play .ta-settings { display: flex; flex-wrap: wrap; gap: 1rem 1.5rem; }
tiny-assistant-play .ta-settings input { width: 11rem; max-width: 100%; min-height: 2.75rem; }
tiny-assistant-play details pre { max-height: 18rem; overflow: auto; margin: .5rem 0 0; font: 400 .8125rem/1.5 var(--mono); }
@media (max-width: 600px) {
  tiny-assistant-play .ta-list li { grid-template-columns: 1.5rem minmax(0, 1fr) auto; }
  tiny-assistant-play .ta-list .ta-what { grid-column: 2 / -1; }
  tiny-assistant-play .ta-list .ta-size { grid-column: 3; grid-row: 1; }
}
@media (pointer: coarse) { tiny-assistant-play .ta-presets .btn { min-height: 2.75rem; } }`;
if (!document.getElementById('tiny-assistant-css')) document.head.append(h('style', { id: 'tiny-assistant-css' }, CSS));

class TinyAssistantPlay extends HTMLElement {
  connectedCallback() {
    if (this.input) return;
    // Typing here is not a send, so the flow must not hear it. It listens for flow:input.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => e.stopImmediatePropagation());
    lastTrace = null;
    const id = `ta-${Math.random().toString(36).slice(2, 8)}`;
    this.value = ''; // the last message sent
    this.reset();

    const button = (label, onclick, cls = '') => h('button', { type: 'button', class: `btn ${cls}`.trim(), onclick }, label);
    this.chat = h('div', { class: 'ta-chat', role: 'log', tabindex: 0, 'aria-label': 'The chat' });
    this.input = h('input', { id, type: 'text', maxlength: 300, autocomplete: 'off', value: PRESETS[0] });
    this.sendButton = h('button', { type: 'submit', class: 'btn primary' }, 'Send');
    this.modelLine = h('p', { class: 'ta-muted' });
    this.status = h('p', { class: 'ta-status', role: 'status' });
    this.list = h('ol', { class: 'ta-list', tabindex: 0, 'aria-label': 'The list of messages' });
    this.listTitle = h('p', { class: 'ta-title' });
    this.budgetBox = h('div');
    this.billBox = h('div');
    this.budgetInput = h('input', { id: `${id}-b`, type: 'number', min: BUDGET.min, max: BUDGET.max, step: 1, value: BUDGET.value });
    this.limitInput = h('input', { id: `${id}-l`, type: 'number', min: LIMIT.min, max: LIMIT.max, step: 'any', value: LIMIT.value, onchange: () => this.drawBill() });
    this.saveButton = button('Save', () => this.save());
    this.newButton = button('New chat', () => { this.reset(); this.draw(); this.status.textContent = 'New chat: an empty list and an empty bill.'; });
    this.loadButton = button('Load', () => this.load());
    this.fileText = h('pre', { tabindex: 0, 'aria-label': 'The saved file' });
    this.fileBox = h('details', { hidden: true }, h('summary', {}, 'The saved file'), this.fileText);

    this.append(
      this.chat,
      h('label', { for: id }, 'Your message'),
      h('form', { class: 'ta-row', onsubmit: (e) => { e.preventDefault(); this.send(); } }, this.input, this.sendButton),
      h('div', { class: 'ta-row ta-presets', role: 'group', 'aria-label': 'Messages to try' },
        ...PRESETS.map((q) => button(q, () => { this.input.value = q; }))),
      this.modelLine, this.status,
      h('div', { class: 'ta-inside' },
        h('div', {}, this.listTitle, this.list),
        this.budgetBox, this.billBox,
        h('div', {},
          h('div', { class: 'ta-settings' },
            h('div', {}, h('label', { for: `${id}-b` }, 'Budget (tokens)'), this.budgetInput),
            h('div', {}, h('label', { for: `${id}-l` }, 'Spending limit ($)'), this.limitInput)),
          h('p', { class: 'ta-muted' }, 'A change applies from the next message you send.')),
        h('div', { class: 'ta-row' }, this.saveButton, this.newButton, this.loadButton),
        this.fileBox));
    this.onKey = () => { this.drawModel(); this.drawBill(); };
    document.addEventListener('la:key', this.onKey);
    this.drawModel();
    this.draw();
  }

  disconnectedCallback() {
    queueMicrotask(() => { if (!this.isConnected) { this.abort?.abort(); document.removeEventListener('la:key', this.onKey); } });
  }

  /** An empty chat. `state` is what Assistant.save writes, without the system prompt. */
  reset(state = EMPTY) {
    this.state = state;
    this.log = []; // what the chat shows: {you, text, note, turn}
    this.trace = null; // the last send of this chat
    this.request = null; // the last request of this chat: a budget event
  }

  /** The two settings, or null after saying what is wrong. */
  settings() {
    for (const [input, name, range, whole] of [[this.budgetInput, 'The budget', BUDGET, true], [this.limitInput, 'The spending limit', LIMIT, false]]) {
      const v = input.value.trim() === '' ? NaN : Number(input.value);
      if (!(v >= range.min && v <= range.max) || (whole && !Number.isInteger(v))) {
        this.status.textContent = `${name} must be a ${whole ? 'whole ' : ''}number from ${num(range.min)} to ${num(range.max)}.`;
        input.focus({ preventScroll: true });
        return null;
      }
    }
    return { budget: Number(this.budgetInput.value), limit: Number(this.limitInput.value) };
  }

  async send() {
    if (this.abort) return;
    const text = this.input.value.trim();
    if (!text) { this.status.textContent = 'Type a message first.'; this.input.focus({ preventScroll: true }); return; }
    const settings = this.settings();
    if (!settings) return;
    const abort = (this.abort = new AbortController());
    this.busy(true);
    this.status.textContent = 'Starting Python…';
    let out;
    try {
      out = await runSend({ text, state: { messages: this.state.messages, usd: this.state.usd }, ...settings }, {
        signal: abort.signal,
        onStatus: (s) => { this.status.textContent = s === 'Running…' ? 'Waiting for the model…' : s; },
      });
    } catch (e) { out = { problem: e.message }; }
    this.abort = null;
    this.busy(false);
    if (!this.isConnected) return;
    if (out.stopped) { this.status.textContent = 'Python was stopped before the turn finished. The list is as it was. Send it again.'; return; }
    const { trace } = out;
    if (out.problem || trace.error) {
      // The list goes back to how it was. Calls that were answered before the failure stay on the bill: they were made.
      const spent = trace ? trace.usd - this.state.usd : 0;
      if (spent > 0) this.state = { ...this.state, usd: trace.usd };
      this.draw();
      this.status.textContent = `The send failed: ${out.problem || trace.error} Your message was not added to the list.${spent > 0 ? ` The calls made before the failure cost ${dollars(spent)}, and they stay on the bill.` : ''}`;
      return;
    }
    this.value = text;
    this.trace = lastTrace = trace;
    this.state = JSON.parse(trace.file);
    this.request = trace.events.findLast((e) => e.part === 'budget') ?? this.request;
    this.log.push({ you: text, text: trace.turn.text, note: trace.note, turn: trace.turn });
    this.input.value = '';
    this.draw();
    this.status.textContent = trace.messages.length === trace.before ? 'Not sent: the spending limit is reached. Nothing was added to the list.' : `Done: ${count(trace.turn.steps, 'model call')}.`;
    // A new turn starts at its first step. The player has no step to keep: the steps are different ones.
    document.querySelectorAll('flow-player[flow="assistant-turn"]').forEach((p) => p.restart?.());
    this.dispatchEvent(new CustomEvent('flow:input', { detail: trace, bubbles: true }));
  }

  busy(on) {
    for (const b of [this.sendButton, this.newButton]) b.disabled = on;
    this.saveButton.disabled = on || !this.state.messages.length;
    this.loadButton.disabled = on || !this.slot;
  }

  save() {
    this.slot = JSON.stringify(this.state, null, 1);
    this.fileText.textContent = this.slot;
    this.fileBox.hidden = false;
    this.busy(false);
    this.status.textContent = `Saved: ${count(this.state.messages.length, 'message')} and a bill of ${dollars(this.state.usd)}.`;
  }

  load() {
    this.reset(JSON.parse(this.slot));
    for (const m of this.state.messages) { // the file has the messages. It does not have the status lines
      if (m.role === 'user') this.log.push({ you: textOf(m), text: '' });
      else if (m.role === 'assistant' && this.log.length) this.log.at(-1).text = textOf(m);
    }
    this.draw();
    this.status.textContent = `Loaded: ${count(this.state.messages.length, 'message')}, ${dollars(this.state.usd)} already spent.`;
  }

  /* ----- drawing ----- */

  money(usd) { return this.trace ? `${dollars(usd)} (₹${(usd * this.trace.inr).toFixed(4)})` : dollars(usd); }

  draw() {
    this.chat.replaceChildren(...(this.log.length ? this.log.map(({ you, text, note, turn }) => h('div', { class: 'ta-turn' },
      h('p', { class: 'ta-you' }, `you> ${you}`),
      text ? h('p', {}, text) : null,
      note ? h('p', { class: 'bad' }, note) : null,
      turn ? h('p', { class: 'ta-muted' }, `${count(turn.steps, 'model call')}${turn.steps ? ` · old turns not sent: ${turn.dropped}` : ''} · this turn ${this.money(turn.usd)}`) : null))
      : [h('p', { class: 'ta-muted' }, 'No messages yet. Send the first one.')]));
    this.chat.scrollTop = this.chat.scrollHeight;
    this.drawList();
    this.drawBudget();
    this.drawBill();
    this.busy(!!this.abort);
  }

  drawList() {
    const { messages } = this.state;
    const from = this.request?.kept_from ?? 0;
    this.listTitle.textContent = `The list your program keeps: ${count(messages.length, 'message')}`;
    this.list.replaceChildren(...(messages.length ? messages.map((m, i) => {
      const out = i < from;
      const size = this.trace?.sizes[i];
      return h('li', { class: [m.role === 'user' && i ? 'ta-first' : '', out ? 'ta-out' : ''].join(' ').trim() || null },
        h('span', { class: 'ta-muted' }, String(i)), h('span', {}, m.role),
        h('span', { class: 'ta-what', title: short(excerpt(m), 600) }, short(excerpt(m), 200)),
        h('span', { class: 'ta-size' }, [out ? 'not sent' : null, size == null ? null : count(size, 'token')].filter(Boolean).join(' · ')));
    }) : [h('li', { class: 'ta-muted' }, h('span'), h('span', {}, 'empty'))]));
    // Show the cut, when there is one: the last message that was not sent comes first.
    const last = this.list.children[from - 1];
    this.list.scrollTop = last ? last.offsetTop :this.list.scrollHeight;
  }

  drawBudget() {
    const r = this.request;
    const title = h('p', { class: 'ta-title' }, 'The budget for one request');
    if (!r) { this.budgetBox.replaceChildren(title, h('p', { class: 'ta-muted' }, this.state.messages.length ? 'No request has been sent since this chat was loaded.' : 'No request has been sent from this chat yet.')); return; }
    const over = Math.max(0, r.estimate - r.budget);
    const whole = Math.max(r.budget, r.estimate);
    const part = (cls, n) => h('i', { class: cls, style: `width:${(100 * n) / whole}%` });
    const inside = r.estimate - r.fixed - over;
    this.budgetBox.replaceChildren(h('div', {}, title,
      h('div',{ class: 'ta-bar', role: 'img', 'aria-label': `${r.estimate} of ${r.budget} tokens used` },
        part('ta-fixed', r.fixed), part('ta-sent', Math.max(0, inside)), over ? part('ta-over', Math.min(over, whole - r.fixed)) : null),
      h('p', {}, `Last request: ${num(r.estimate)} of ${num(r.budget)} tokens (estimate). ${count(r.dropped, 'old turn')} not sent.`),
      over ? h('p', { class: 'bad' }, 'The newest turn alone is over the budget. It is sent anyway: without it there is no question to answer.') : null,
      h('p', { class: 'ta-muted' }, 
        h('span', { class: 'ta-legend' }, h('i', { class: 'ta-key ta-fixed' }), `always sent (system prompt, 2 tools): ${num(r.fixed)}`),
        h('span', { class: 'ta-legend' }, h('i', { class: 'ta-key ta-sent' }), `messages sent: ${num(r.estimate - r.fixed)}`))));
  }

  drawBill() {
    const { usd } = this.state;
    const limit = this.trace?.limit ?? (Number(this.limitInput.value) || 0);
    const used = this.trace?.events.find((e) => e.part === 'model')?.provider ?? (this.keyName() || 'standin');
    const over = (this.trace || usd > 0) && usd >= limit;
    this.billBox.replaceChildren(h('div', {}, h('p', { class: 'ta-title' }, 'The bill'),
      h('div', { class: 'ta-bar', role: 'img', 'aria-label': `${dollars(usd)} of ${dollars(limit)} spent` },
        h('i', { class: over ? 'ta-over' : 'ta-sent', style: `width:${limit ? Math.min(100, (100 * usd) / limit) : 100}%` })),
      h('p', {}, `${this.trace ? `This turn ${this.money(this.trace.turn.usd)}. ` : ''}This chat ${this.money(usd)}, of a limit of ${dollars(limit)}.`),
      over ? h('p', { class: 'bad' }, 'The limit is reached. The next message will not be sent.') : null,
      used === 'standin' ? h('p', { class: 'ta-muted' }, `The stand-in is free. This bill prices its estimated token counts as ${this.trace?.priced_as ?? 'claude-haiku-5-5'}.`) : null));
  }

  keyName() { return Object.keys(MODELS).find((p) => window.LA?.key?.get(p)); }

  /** The same line an `llm` cell shows. */
  drawModel() {
    const used = this.keyName();
    const link = h('a', { href: '#/settings', onclick: (e) => {
      const box = document.querySelector(used ? `api-key[provider="${used}"]` : 'api-key') || document.querySelector('api-key');
      if (!box) return; // no key box on the page: go to Settings
      e.preventDefault();
      box.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      box.querySelector('input')?.focus({ preventScroll: true });
    } }, used ? 'Change key' : 'Use a real model');
    this.modelLine.replaceChildren(`Model: ${used ? MODELS[used] : 'stand-in (no key): rules, not a neural network'} · `, link);
  }
}
if (!customElements.get('tiny-assistant-play')) customElements.define('tiny-assistant-play', TinyAssistantPlay);

/* ---------- flow: assistant-turn ---------- */

const NAMES = { you: 'You', list: 'The list', budget: 'Budget', ledger: 'Ledger', model: 'Model', tools: 'Tools' };
const ORDER = Object.keys(NAMES);
const CHIPS = 24; // the strip shows this many of the newest messages

const WIDE = { you: [8, 14, 100, 104], list: [156, 14, 160, 104], budget: [364, 14, 160, 104], model: [572, 14, 140, 104], tools: [156, 200, 160, 104], ledger: [364, 200, 160, 104] };
// Every road a message can take in the wide drawing: x1, y1, x2, y2, bend.
const ROADS = {
  'you>list': [112, 66, 152, 66], 'list>you': [152, 66, 112, 66], 'list>budget': [320, 66, 360, 66], 'budget>model': [528, 66, 568, 66],
  'model>list': [610, 122, 290, 122, -22], 'list>ledger': [300, 122, 372, 196], 'model>ledger': [650, 122, 528, 230], 'list>tools': [216, 122, 216, 196], 'tools>list': [256, 196, 256, 122],
};
const REST = ['you>list', 'list>budget', 'budget>model', 'model>list', 'list>tools', 'model>ledger']; // drawn faintly when not in use

/** s: {where, from, label, held, kept, usd, messages, model, sub} */
const drawTurn = (s) => (layer, api) => {
  const { narrow } = api;
  const subs = { you: '', list: count(s.held, 'message'), budget: s.budgetSub, ledger: dollars(s.usd), model: s.model, tools: 'your functions' };
  const place = (id) => (narrow ? [48, 6 + ORDER.indexOf(id) * 76, 308, 54] : WIDE[id]);

  for (const id of ORDER) {
    const [x, y, w, bh] = place(id);
    const g = api.box(id, x, y, w, bh, '', { on: s.where === id, k: null, rx: 10 });
    const at = narrow ? { x: x + 12, 'text-anchor': 'start' } : { x: x + w / 2, 'text-anchor': 'middle' };
    g.append(api.h('text', { ...at, y: y + 23, class: 'ft' }, NAMES[id]));
    if (subs[id]) g.append(api.h('text', { ...at, y: y + 43, class: 'ft muted' }, subs[id]));
  }

  const active = s.from ? `${s.from}>${s.where}` : null;
  if (!narrow) {
    for (const road of new Set([...REST, active].filter((r) => ROADS[r]))) {
      if (road !== active && active && road.split('>').reverse().join('>') === active && road === 'you>list') continue; // the same line, the other way
      const [x1, y1, x2, y2, bend] = ROADS[road];
      api.arrow(`r-${road}`, x1, y1, x2, y2, { on: road === active, dim: road !== active, bend });
    }
  } else if (active) {
    const [a, b] = [ORDER.indexOf(s.from), ORDER.indexOf(s.where)];
    const top = (i) => 6 + i * 76;
    if (b - a === 1) api.arrow('road', 202, top(a) + 56, 202, top(b) - 2, { on: true });
    else if (a - b === 1) api.arrow('road', 202, top(a) - 2, 202, top(b) + 56, { on: true });
    else api.arrow('road', 46, top(a) + 27, 46, top(b) + 27, { on: true, bend: b > a ? 18 : -18 });
  }

  // The packet rests in the box it has reached.
  const [bx, by, bw, bh] = place(s.where);
  const pw = Math.min(bw - 10, Math.max(64, s.label.length * 8.2 + 18));
  api.box('packet', narrow ? bx + bw - pw - 8 : bx + (bw - pw) / 2, narrow ? by + 13 : by + bh - 42, pw, 28, s.label, { on: true, rx: 6 });

  // The record, one chip for each message.
  const y = narrow ? 488 : 344;
  const start = Math.max(0, s.held - CHIPS);
  api.text('strip-name', narrow ? 4 : 8, y, `The list${start ? ` (the newest ${CHIPS} of ${s.held})` : ''}: u user, a assistant, t tool`, { muted: true });
  const per = narrow ? 12 : 24;
  const dx = narrow ? 29.4 : 29.6;
  for (let i = start; i < s.held; i++) {
    const n = i - start;
    api.box(`m${i}`, (narrow ? 4 : 8) + (n % per) * dx, y + 14 + Math.floor(n / per) * 34, 25, 27, s.messages[i].role === 'user' ? 'u' : s.messages[i].role[0], { dim: i < s.kept, on: s.fresh && i === s.held - 1, rx: 5 });
  }
  const rows = Math.ceil((s.held - start) / per);
  if (s.kept) api.text('strip-note', narrow ? 4 : 8, y + 34 + rows * 34, `Faint: kept in the list, not sent (${count(s.kept, 'message')})`, { muted: true });
};

const WHY_TEXT = { end: 'finished', max_tokens: 'cut off at the output limit', refusal: 'the model declined', step_limit: 'the step limit', spend_limit: 'the spending limit' };

function assistantTurnFlow(input) {
  const trace = input && typeof input === 'object' ? input : lastTrace;
  // Nothing has been sent yet: not a fault, so the player says it quietly.
  if (!trace) throw Object.assign(new Error('Send a message in the box above first.'), { notReady: true });
  const { events, messages, turn } = trace;
  const rows = sendCode.split('\n');
  const at = (marker, nth = 0) => rows.map((r, i) => (r.includes(marker) ? i + 1 : 0)).filter(Boolean)[nth];
  const refused = messages.length === trace.before;
  const first = events.find((e) => e.part === 'model');
  const model = first?.provider === 'standin' ? 'the stand-in' : first?.model ?? '';
  const estimated = first?.provider === 'standin' ? ' (the stand-in’s estimate)' : '';

  const steps = [];
  const now = { messages, model, held: trace.before, kept: 0, usd: events[0].usd, budgetSub: 'what is sent' };
  const add = (state, step) => {
    Object.assign(now, { fresh: false, from: null }, state);
    steps.push({ ...step, render: drawTurn({ ...now }) });
  };
  const spent = `$${events[0].usd.toFixed(6)}`;

  if (refused) {
    add({ where: 'ledger', label: 'stop' }, {
      caption: `The chat has cost ${spent} and the limit is ${dollars(events[0].limit)}. Nothing is appended and nothing is sent.`,
      why: 'The ledger is asked before anything else happens.',
      line: [at('self.ledger.over()'), at('return turn')], data: { packet: events[0] },
    });
    add({ where: 'you', label: 'stopped' }, {
      caption: `The turn is over: ${turn.why}. 0 model calls, ${dollars(turn.usd)} for the turn.`,
      why: `Your program prints ${trace.note}`, line: at('return turn'), data: { packet: turn },
    });
    return { code: sendCode, height: 430, steps };
  }

  add({ where: 'list', from: 'you', label: 'message', held: trace.before + 1, fresh: true }, {
    caption: `Your message is appended. The list now holds ${count(trace.before + 1, 'message')}.`,
    why: `The ledger was asked first: ${spent} spent, so the message was accepted.`,
    line: at('self.messages.append({"role": "user"'), data: { packet: messages[trace.before] },
  });

  let calls = 0;
  let toolRuns = 0;
  let reply;
  const hasTools = events.some((e) => e.part === 'tool');
  for (const e of events.slice(1)) { // the first event is the question asked before the message was appended
    if (e.part === 'ledger' && e.check) {
      add({ where: 'ledger', from: 'list', label: e.over ? 'stop' : 'carry on', usd: e.usd }, {
        caption: `Before ${calls ? 'the next' : 'the'} call: ${dollars(e.usd)} spent of ${dollars(e.limit)}. ${e.over ? 'Stop.' : 'Carry on.'}`,
        why: e.over ? 'Every tool request in the list already has its result, so the chat can be saved and continued later.' : 'The question is asked before every call, not once per message.',
        line: at('self.ledger.over()', 1), data: { packet: e },
      });
    } else if (e.part === 'budget') {
      add({ where: 'budget', from: 'list', label: `${e.sent} of ${e.record}`, kept: e.kept_from, budgetSub: `${num(e.estimate)} of ${num(e.budget)}` }, {
        caption: `fit picks what is sent: ${e.sent} of ${count(e.record, 'message')}, ${count(e.dropped, 'old turn')} left out. About ${num(e.estimate)} of ${num(e.budget)} tokens.`,
        why: e.estimate > e.budget ? 'The newest turn alone is over the budget. It is sent anyway.' : `${num(e.fixed)} of those tokens are the system prompt and the tool descriptions, which are always sent.`,
        line: at('= fit('), data: { packet: { record: e.record, sent: e.sent, dropped: e.dropped, fixed: e.fixed, estimate: e.estimate, budget: e.budget } },
      });
      now.sending = e.sent;
    } else if (e.part === 'model') {
      calls += 1;
      add({ where: 'model', from: 'budget', label: `request ${calls}` }, {
        caption: `One request: the system prompt, ${count(trace.tools, 'tool description')} and ${count(now.sending, 'message')}.`,
        why: 'This is call ' + calls + ' to the model in this turn. Click the request to read it.',
        line: at('reply = chat('), data: { packet: e.request },
      });
      const asks = e.tool_calls.map((c) => `${c.name}(${line(c.input)})`).join(' and ');
      add({ where: 'list', from: 'model', label: e.stop_reason, held: now.held + 1, fresh: true }, {
        caption: `The reply: stop reason ${e.stop_reason}. Appended to the list.`,
        why: asks ? `It asks for ${short(asks, 160)}. A request only: it has not run yet.` : short(e.text, 200) || 'The reply has no text.',
        line: at('self.messages.append(reply["message"])'), data: { packet: e.reply },
        ask: calls === 1 ? {
          q: 'The request has gone. Which of these does the model keep for your next message?',
          choices: ['The system prompt', 'Nothing', 'The whole list'], accept: ['Nothing'],
          reveal: 'The model keeps nothing. The list lives in your program, which is why it can be saved and loaded.',
        } : undefined,
      });
      reply = e;
    } else if (e.part === 'ledger') {
      add({ where: 'ledger', from: 'model', label: `+${dollars(e.cost)}`, usd: e.usd }, {
        caption: `usage: ${num(e.tokens_in)} tokens in, ${num(e.tokens_out)} out → ${dollars(e.cost)}. The chat has cost ${dollars(e.usd)}.`,
        why: `The counts come back with the reply${estimated}.`,
        line: at('self.ledger.add(reply)'), data: { packet: e },
        ask: calls === 1 && !hasTools ? {
          q: 'Which numbers set the price of this call?',
          choices: ['count(), the estimate made before sending', 'The length of the answer in characters', 'The usage in the reply'], accept: ['The usage in the reply'],
          reveal: 'The usage in the reply: tokens in and tokens out, each at its own price. The estimate only chose what to send.',
        } : undefined,
      });
    } else if (e.part === 'tool') {
      const call = `${e.name}(${line(e.input)})`;
      const result = messages[now.held];
      const run = 'Run the function and append the result';
      add({ where: 'tools', from: 'list', label: e.name }, {
        caption: `Your code runs ${short(call, 120)}.`,
        why: 'An ordinary function, on this machine. The model is not involved.',
        line: at('run_tool(call'), data: { packet: { id: e.id, name: e.name, input: e.input } },
        ask: toolRuns ? undefined : {
          q: 'The reply’s stop reason is tool_use. What does your program do next?',
          choices: ['Show the reply to the user', 'Wait: the provider runs the tool', run], accept: [run],
          reveal: `The model only asked for ${short(call, 120)}. Your program runs it and appends what it returns.`,
        },
      });
      add({ where: 'list', from: 'tools', label: e.error ? 'error' : 'result', held: now.held + 1, fresh: true }, {
        caption: e.error ? 'The function failed. The error text is appended as the result.' : 'The result is appended, tagged with the id of the request.',
        why: short(blocksOf(result)[0].content, 160),
        line: at('is_error=failed'), data: { packet: result },
      });
      toolRuns += 1;
    }
  }

  if (messages.length > now.held) { // the reply stopped inside a tool request: the program answers it and does not run it
    const result = messages.at(-1);
    add({ where: 'list', label: 'not run', held: messages.length, fresh: true }, {
      caption: 'The reply stopped inside a tool request. Your program does not run it. It appends an error result, so the list stays whole.',
      why: short(blocksOf(result)[0].content, 160),
      line: at('Not run'), data: { packet: result },
    });
  }

  const own = turn.why === 'step_limit' || turn.why === 'spend_limit';
  add({ where: 'you', from: 'list', label: own ? 'stopped' : turn.why === 'end' ? 'answer' : turn.why }, {
    caption: `The turn is over: ${turn.why}${WHY_TEXT[turn.why] ? ` (${WHY_TEXT[turn.why]})` : ''}. ${count(turn.steps, 'model call')}, ${dollars(turn.usd)} for the turn.`,
    why: `${trace.note ? `Your program prints ${trace.note} ` : ''}The terminal program now writes its file. The box above keeps the same text, ready for Save.`,
    line: turn.why === 'step_limit' ? [at('turn["why"] = "step_limit"'), at('return turn', 3)]
      : turn.why === 'spend_limit' ? [at('self.ledger.over()', 1), at('return turn', 1)]
        : [at('if reply["stop_reason"] != "tool_use"'), at('return turn', 2)],
    data: { packet: turn.text || trace.note || '(the reply had no text)' },
  });
  return { code: sendCode, height: 430, steps };
}

window.LA.flows.register('assistant-turn', assistantTurnFlow);
