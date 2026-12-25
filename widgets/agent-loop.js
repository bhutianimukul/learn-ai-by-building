// "An agent in 40 lines" lesson: the <agent-loop-play> box and the flow "agent-loop".
// One run of the supplied loop (code/_lib/agent_loop.py) in the page's Python feeds both. The harness below only
// records what went in and out of chat() and run_tool(). No step, reply or tool result is made up here.
import { getLA } from '../js/py/client.js';

const MODELS = { anthropic: 'Claude via your key', openai: 'GPT via your key' };
const FIRST = 'Look up the total of order 17, then multiply it by 1.18.';
const PRESETS = [FIRST, 'hello', 'What is the total of order 99?', 'What is 17 * 23?', 'Convert 5 km to miles'];
const MAX_TURNS = 8;

const num = (n) => Number(n).toLocaleString('en-US');
const count = (n, one) => `${num(n)} ${one}${n === 1 ? '' : 's'}`;
const short = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const sum = (list, key) => list.reduce((a, x) => a + x[key], 0);
/** JSON on one line, spaced as Python prints it: {"order_id": "17"} */
const line = (v) => (Array.isArray(v) ? `[${v.map(line).join(', ')}]`
  : v && typeof v === 'object' ? `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${line(x)}`).join(', ')}}`
    : JSON.stringify(v));
const plain = (v) => (typeof v === 'string' ? v : line(v));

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

/* ---------- one run ---------- */

// run_agent looks up chat and run_tool in the globals each time it calls them, so these two take their place.
const HARNESS = String.raw`
import json as _json

_events, _real_chat, _real_run_tool = [], chat, run_tool

def chat(messages, **options):
    _events.append({"hop": "loop>model", "sent": len(messages)})
    reply = _real_chat(messages, **options)
    _events[-1].update(request=reply["request"], tokens_in=reply["usage"]["input_tokens"])
    _events.append({"hop": "model>loop", "reply": reply["raw"], "stop_reason": reply["stop_reason"],
                    "text": reply["text"], "tool_calls": reply["tool_calls"],
                    "tokens_out": reply["usage"]["output_tokens"], "model": reply["model"], "provider": reply["provider"]})
    return reply

def run_tool(call, functions):
    _events.append({"hop": "loop>tool", "call": call})
    result, failed = _real_run_tool(call, functions)
    _events.append({"hop": "tool>loop", "id": call["id"], "name": call["name"], "result": result, "error": failed})
    return result, failed

_error = None
try:
    _answer, _messages = run_agent(QUESTION, TOOLS, FUNCTIONS, max_turns=${MAX_TURNS})
except LLMError as _e:
    _answer, _messages, _error = None, [], {"kind": _e.kind, "status": _e.status, "message": _e.message}
print("\x1eTRACE" + _json.dumps({
    "question": QUESTION, "answer": _answer, "error": _error, "events": _events,
    "messages": [{k: v for k, v in m.items() if k != "original"} for m in _messages],
    "tools": TOOLS}, ensure_ascii=False, default=str))
`;
const MARK = '\u001eTRACE';

let libraries;
function loadLibraries() {
  libraries ??= Promise.all(['llm', 'agent_tools', 'agent_loop'].map(async (name) => {
    const r = await fetch(new URL(`../code/_lib/${name}.py`, import.meta.url));
    if (!r.ok) throw new Error(`The supplied code ${name}.py could not be loaded.`);
    return { label: `supplied ${name}.py`, code: await r.text() };
  }));
  libraries.catch(() => { libraries = null; });
  return libraries;
}
let loopCode = ''; // the part of agent_loop.py shown beside the flow

/** -> {trace, lines}, {problem, lines} or {stopped} */
async function runLoop(LA, question, { signal, onStatus, onStdout }) {
  const libs = await loadLibraries();
  const source = libs[2].code;
  loopCode = source.slice(source.indexOf('def run_tool(call, functions):'));
  const result = await LA.py.run(HARNESS, {
    setup: [...libs, { label: 'the question', code: `import json\nQUESTION = json.loads(${JSON.stringify(JSON.stringify(question))})` }],
    keys: Object.fromEntries(Object.keys(MODELS).map((p) => [p, LA.key?.get(p) ?? null])), // read now, kept nowhere
    signal, onStatus, onStdout,
  });
  if (result.stopped) return { stopped: true };
  const [lines, json] = result.stdout.split(MARK);
  if (json) return { lines: lines.trimEnd(), trace: JSON.parse(json) };
  return { lines: lines.trimEnd(), problem: result.error?.message || 'Python gave no answer.' };
}

/** What a run used. A call that failed has no reply and is not counted. */
function totals(events) {
  const replies = events.filter((e) => e.hop === 'model>loop');
  return {
    calls: replies.length,
    tools: events.filter((e) => e.hop === 'tool>loop').length,
    tokensIn: sum(events.filter((e) => e.tokens_in != null), 'tokens_in'),
    tokensOut: sum(replies, 'tokens_out'),
    standin: replies[0]?.provider === 'standin',
  };
}

/* ---------- <agent-loop-play> ---------- */

const CSS = `
.part > agent-loop-play { max-width: var(--wide); }
agent-loop-play { display: block; scroll-margin-top: 5rem; margin: 0 0 1.75rem; padding: var(--box); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
agent-loop-play p { margin: 0; }
agent-loop-play label { display: block; margin-bottom: .4rem; font-size: .9375rem; font-weight: 600; }
agent-loop-play .al-form { display: flex; flex-wrap: wrap; gap: .5rem; }
agent-loop-play .al-form input { flex: 1 1 16rem; min-width: 0; min-height: 2.75rem; }
agent-loop-play .al-presets { display: flex; flex-wrap: wrap; gap: .4rem; margin: .75rem 0; }
agent-loop-play .al-presets .btn { max-width: 100%; min-height: 2.25rem; padding: .3rem .7rem; font-size: .875rem; text-align: left; white-space: normal; }
agent-loop-play :is(.al-model, .al-status, .al-muted) { color: var(--muted); font-size: .875rem; }
agent-loop-play .al-status { margin-top: .25rem; min-height: 1.5em; }
agent-loop-play .al-result { display: flex; flex-direction: column; gap: .75rem; margin-top: .5rem; padding-top: 1rem; border-top: 1px solid var(--line); }
agent-loop-play .al-result[hidden] { display: none; }
agent-loop-play .al-mono { font: 400 .875rem/1.6 var(--mono); overflow-wrap: anywhere; white-space: pre-wrap; }
agent-loop-play .al-mono > div { padding-left: 1.25rem; text-indent: -1.25rem; }
agent-loop-play .al-mono .bad { color: var(--bad); }
agent-loop-play .al-answer { overflow-wrap: anywhere; white-space: pre-wrap; }
@media (pointer: coarse) { agent-loop-play .al-presets .btn { min-height: 2.75rem; } }`;
if (!document.getElementById('agent-loop-css')) document.head.append(h('style', { id: 'agent-loop-css' }, CSS));

class AgentLoopPlay extends HTMLElement {
  connectedCallback() {
    if (this.input) return;
    // Typing here is not a run, so the flow must not hear it. It listens for flow:input.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => e.stopImmediatePropagation());
    const id = `al-${Math.random().toString(36).slice(2, 8)}`;
    this.input = h('input', { id, type: 'text', maxlength: 300, autocomplete: 'off', value: FIRST });
    this.runButton = h('button', { type: 'submit', class: 'btn primary' }, 'Run the loop');
    this.modelLine = h('p', { class: 'al-model' });
    this.status = h('p', { class: 'al-status', role: 'status' });
    this.result = h('div', { class: 'al-result', hidden: true });
    this.append(
      h('label', { for: id }, 'Your question'),
      h('form', { class: 'al-form', onsubmit: (e) => { e.preventDefault(); this.run(); } }, this.input, this.runButton),
      h('div', { class: 'al-presets', role: 'group', 'aria-label': 'Questions to try' },
        ...PRESETS.map((q) => h('button', { type: 'button', class: 'btn', onclick: () => { this.input.value = q; if (!this.abort) this.status.textContent = ''; } }, q))),
      this.modelLine, this.status, this.result);
    this.onKey = () => this.drawModel();
    document.addEventListener('la:key', this.onKey);
    this.drawModel();
  }

  disconnectedCallback() {
    queueMicrotask(() => { if (!this.isConnected) { this.abort?.abort(); document.removeEventListener('la:key', this.onKey); } });
  }

  async run() {
    if (this.abort) return;
    const question = this.input.value.trim();
    if (!question) { this.status.textContent = 'Type a question first.'; this.input.focus({ preventScroll: true }); return; }
    const abort = (this.abort = new AbortController());
    this.runButton.disabled = true;
    this.status.textContent = 'Starting Python…';
    const live = h('div', { class: 'al-mono' });
    let printed = '';
    let out;
    try {
      const LA = await getLA();
      out = await runLoop(LA, question, {
        signal: abort.signal,
        onStatus: (s) => { this.status.textContent = s === 'Running…' ? 'Waiting for the model…' : s; },
        onStdout: (text) => { // with a real model the turns arrive one by one
          printed += text;
          live.textContent = printed.split(MARK)[0].trimEnd();
          if (live.textContent) this.show(question, live);
        },
      });
    } catch (e) { out = { problem: e.message, lines: '' }; }
    this.abort = null;
    this.runButton.disabled = false;
    if (!this.isConnected) return;
    if (out.stopped) { this.status.textContent = 'Python was stopped before the loop finished. Run it again.'; return; }
    this.draw(question, out);
    // A new run starts at its first step. The player has no step to keep: the steps are different ones.
    document.querySelectorAll('flow-player[flow="agent-loop"]').forEach((p) => p.restart?.());
    this.dispatchEvent(new CustomEvent('flow:input', { detail: out.trace ?? { error: { message: out.problem } }, bubbles: true }));
  }

  show(question, ...parts) {
    this.result.hidden = false;
    this.result.replaceChildren(h('p', { class: 'al-muted' }, `Question: ${question}`), ...parts.filter(Boolean));
  }

  draw(question, { trace, lines, problem }) {
    const events = trace?.events ?? [];
    const t = totals(events);
    const calls = events.filter((e) => e.hop === 'loop>tool');
    const results = events.filter((e) => e.hop === 'tool>loop');
    const failed = trace?.error?.message ?? problem;
    this.show(question,
      lines ? h('div', { class: 'al-mono' }, ...lines.split('\n').map((l) => h('div', {}, l))) : null,
      results.length ? h('div', { class: 'al-mono' }, ...results.map((r, i) => h('div', { class: r.error ? 'bad' : null },
        `your loop ran ${r.name}(${line(calls[i].call.input)}) → ${r.error ? 'error: ' : ''}${plain(r.result)}`))) : null,
      h('p', { class: 'al-answer' }, h('strong', {}, failed ? 'The run failed: ' : 'Answer: '), failed ?? (trace.answer || '(the reply had no text)')),
      t.calls ? h('p', { class: 'al-muted' }, `${count(t.calls, 'model call')} · ${count(t.tools, 'tool run')} · ${num(t.tokensIn)} tokens in, ${num(t.tokensOut)} out${t.standin ? ' (the stand-in’s estimate)' : ''}`) : null);
    this.status.textContent = failed ? 'The run failed.' : `Done: ${count(t.calls, 'model call')}, ${count(t.tools, 'tool run')}.`;
  }

  /** The same line an `llm` cell shows. */
  drawModel() {
    const used = Object.keys(MODELS).find((p) => window.LA?.key?.get(p));
    const link = h('a', { href: '#/settings', onclick: (e) => {
      const box = document.querySelector(used ? `api-key[provider="${used}"]` : 'api-key') || document.querySelector('api-key');
      if (!box) return; // no key box on the page: go to Settings
      e.preventDefault();
      box.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      box.querySelector('input')?.focus({ preventScroll: true });
    } }, used ? 'Change key' : 'Use a real model');
    this.modelLine.replaceChildren(`Model: ${used ? MODELS[used] : 'stand-in (no key)'} · `, link);
  }
}
if (!customElements.get('agent-loop-play')) customElements.define('agent-loop-play', AgentLoopPlay);

/* ---------- flow: agent-loop ---------- */

/** The tools one reply asks for: "get_order and calculator", or "get_order (2 times)". */
function namesOf(calls) {
  const n = new Map();
  calls.forEach((c) => n.set(c.name, (n.get(c.name) ?? 0) + 1));
  return [...n].map(([name, times]) => (times > 1 ? `${name} (${times} times)` : name)).join(' and ');
}

/** What a chip in the strip says about one message of the list. */
function chipText(message, i) {
  const blocks = Array.isArray(message.content) ? message.content : [];
  if (message.role === 'user') return [`${i} user`, ''];
  if (message.role === 'tool') return [`${i} tool`, `← ${blocks[0]?.is_error ? 'error' : 'result'}`];
  const asks = blocks.filter((b) => b.type === 'tool_use');
  if (!asks.length) return [`${i} assistant`, 'text'];
  return [`${i} assistant`, `→ ${asks.length === 1 ? asks[0].name : `${asks.length} tools`}`];
}

function agentLoopFlow(trace) {
  // Nothing has been run yet: not a fault, so the player says it quietly.
  if (!trace) throw Object.assign(new Error('Press “Run the loop” above. The steps shown here come from that run.'), { notReady: true });
  if (trace.error) throw new Error(trace.error.message);
  const { events, messages, tools } = trace;
  const all = totals(events);
  const replies = events.filter((e) => e.hop === 'model>loop');
  const modelName = all.standin ? 'the stand-in' : replies[0].model;
  const estimate = all.standin ? ' (the stand-in’s estimate)' : '';
  const toolNames = tools.map((t) => t.name);

  const rows = loopCode.split('\n');
  const at = (marker) => { const i = rows.findIndex((r) => r.includes(marker)); return i < 0 ? undefined : i + 1; };
  const appendReply = at('messages.append(reply["message"])');
  const appendResult = at('messages.append(tool_result(');

  // s: {where: 'you'|'loop'|'model'|'tools', from, label, held: messages so far, fresh, calls, runs, tokens}
  const draw = (s) => (layer, api) => {
    const { narrow, W } = api;
    const B = narrow
      ? { you: [4, 154, 96, 100], loop: [136, 154, 218, 100], model: [136, 8, 218, 96], tools: [136, 304, 218, 116] }
      : { you: [14, 124, 112, 104], loop: [214, 118, 216, 112], model: [500, 10, 206, 100], tools: [500, 242, 206, 118] };
    const card = (id, title, subs, on) => {
      const [x, y, w, bh] = B[id];
      const g = api.box(id, x, y, w, bh, '', { on, k: null, rx: 10 });
      [title, ...subs].forEach((t, i) => g.append(api.h('text', { x: x + w / 2, y: y + 24 + i * 20, 'text-anchor': 'middle', class: i ? 'ft muted' : 'ft' }, t)));
    };
    card('you', 'You', []);
    card('loop', 'YOUR loop', ['your code, your machine'], s.where !== 'model');
    card('model', 'Model', [modelName]);
    card('tools', 'Your functions', [toolNames.slice(0, 2).join(' · '), toolNames.slice(2).join(' · ')]);

    // Three roads, each drawn from its first end to its second, or back when the packet came that way.
    const road = (id, a, b, ends, opts) => {
      const on = (s.from === a && s.where === b) || (s.from === b && s.where === a);
      const back = on && s.from === b;
      const [x1, y1, x2, y2] = back ? [ends[2], ends[3], ends[0], ends[1]] : ends;
      api.arrow(`${id}-${back ? 'back' : 'out'}`, x1, y1, x2, y2, { on, dim: !on });
      if (opts) api.text(`${id}-name`, opts.x, opts.y, opts.label, { muted: true, anchor: opts.anchor });
    };
    if (narrow) {
      road('r-you', 'you', 'loop', [104, 204, 132, 204]);
      road('r-model', 'loop', 'model', [226, 150, 226, 108], { x: 238, y: 134, label: 'HTTP request' });
      road('r-tools', 'loop', 'tools', [226, 258, 226, 300], { x: 238, y: 284, label: 'a function call' });
    } else {
      road('r-you', 'you', 'loop', [132, 176, 208, 176]);
      road('r-model', 'loop', 'model', [436, 146, 494, 84], { x: 444, y: 100, label: 'HTTP request', anchor: 'end' });
      road('r-tools', 'loop', 'tools', [436, 204, 494, 278], { x: 444, y: 262, label: 'a function call', anchor: 'end' });
    }

    // The packet rests in the lower part of the box it has reached.
    const [bx, by, bw, bh] = B[s.where];
    const pw = Math.min(bw - 12, Math.max(80, s.label.length * 8.4 + 20));
    api.box('packet', bx + (bw - pw) / 2, by + bh - 42, pw, 30, s.label, { on: true, rx: 6 });

    // The list, and what it has cost so far.
    const y = narrow ? 452 : 392;
    api.text('list-name', narrow ? 4 : 14, y, 'messages (your list)', { muted: true });
    const calls = `model calls ${s.calls} · tool runs ${s.runs}`;
    const tokens = `tokens in so far ${num(s.tokens)}`;
    if (narrow) {
      api.text('calls', 4, y + 24, calls, {});
      api.text('tokens', 4, y + 46, tokens, {});
    } else api.text('calls', W - 14, y, `${calls} · ${tokens}`, { anchor: 'end' });
    const C = narrow ? { x: 4, y: y + 60, w: 114, h: 46, dx: 119, dy: 52 } : { x: 14, y: y + 14, w: 224, h: 30, dx: 234, dy: 37 };
    messages.slice(0, s.held).forEach((m, i) => {
      const [who, what] = chipText(m, i + 1);
      const label = narrow ? [who, what].filter(Boolean).join('\n') : who + (what && (what === 'text' ? `: ${what}` : ` ${what}`));
      api.box(`m${i + 1}`, C.x + (i % 3) * C.dx, C.y + Math.floor(i / 3) * C.dy, C.w, C.h, label, { on: s.fresh && i === s.held - 1, rx: 6, size: narrow ? 14.5 : undefined });
    });
  };

  const steps = [];
  const now = { where: 'loop', from: 'you', held: 1, fresh: true, calls: 0, runs: 0, tokens: 0 };
  const add = (state, step, packet) => {
    Object.assign(now, { fresh: false }, state);
    const kept = Object.fromEntries(messages.slice(0, now.held).map((m, i) => [`m${i + 1}`, m]));
    steps.push({ ...step, render: draw({ ...now }), data: { packet, ...kept } });
  };

  add({ from: 'you', label: 'question', fresh: true }, {
    caption: 'You ask a question. Your loop puts it in a list.',
    why: 'messages has 1 item.',
    line: at('messages = [{"role": "user"'),
  }, messages[0]);

  let reply; // the newest model>loop event
  let call; // the newest loop>tool event
  for (const e of events) {
    if (e.hop === 'loop>model') {
      const n = now.calls + 1;
      const first = events.find((x) => x.hop === 'loop>model');
      add({ where: 'model', from: 'loop', label: `request ${n}`, calls: n, tokens: now.tokens + e.tokens_in }, {
        caption: `Call ${n}: your loop sends ${count(e.sent, 'message')} and ${count(tools.length, 'tool description')} to the model.`,
        why: `${num(e.tokens_in)} tokens in${estimate}.`,
        line: at('reply = chat(messages, tools=tools)'),
        ask: n === 2 ? {
          q: 'The model saw the question in call 1. Does call 2 send it again?',
          choices: [`Yes: all ${e.sent} messages, and the tool descriptions too`, 'No: only the new tool result', 'No: the model remembers call 1'],
          accept: [`Yes: all ${e.sent} messages, and the tool descriptions too`],
          reveal: `The model keeps nothing between calls. Your loop sends the whole list every time: ${num(e.tokens_in)} tokens now, up from ${num(first.tokens_in)}.`,
        } : undefined,
      }, e.request);
    } else if (e.hop === 'model>loop') {
      reply = e;
      const asked = e.stop_reason === 'tool_use';
      const raw = e.reply?.stop_reason;
      add({ where: 'loop', from: 'model', label: `reply: ${e.stop_reason}`, held: now.held + 1, fresh: true }, asked ? {
        caption: `The model replies. stop_reason: tool_use. It asks for ${namesOf(e.tool_calls)}.`,
        why: `Nothing has run. The reply is a request.${e.text ? ` It also said: “${short(e.text, 120)}”` : ''}`,
        line: appendReply,
      } : {
        caption: `The model replies with plain text. stop_reason: ${e.stop_reason}.`,
        why: `No tool request, so this is the last reply.${raw && raw !== e.stop_reason ? ` The raw JSON says ${raw}: chat() renames it.` : ''}`,
        line: appendReply,
      }, e.reply);
    } else if (e.hop === 'loop>tool') {
      call = e.call;
      const names = namesOf(reply.tool_calls);
      const run = `Run ${names} here, and append the result to messages`;
      add({ where: 'tools', from: 'loop', label: `${call.name}(…)` }, {
        caption: `Your loop runs ${call.name}(${short(line(call.input), 120)}). This is ordinary Python, on this machine.`,
        why: 'The model is not involved in this step.',
        line: at('result, failed = run_tool(call, functions)'),
        ask: now.runs === 0 ? {
          q: `The reply’s stop_reason is tool_use: it asks for ${names}. What does your code do next?`,
          choices: [run, `Wait: the model is running ${names}`, 'Return the reply’s text to the user', 'Send the same request again'],
          accept: [run],
          reveal: `The model only asked. Your loop finds ${names} in its dictionary of functions and calls it, on this machine.`,
        } : undefined,
      }, call);
    } else {
      const message = messages[now.held]; // the tool message this result became
      add({ where: 'loop', from: 'tools', label: e.error ? 'error' : 'result', held: now.held + 1, fresh: true, runs: now.runs + 1 }, {
        caption: e.error ? 'The function failed. Your loop sends the error back as the result.' : 'The function returns. Your loop appends the result, tagged with the request’s id.',
        why: e.error ? message.content[0].content : short(message.content[0].content, 80),
        line: appendResult,
      }, message);
    }
  }

  const spent = `${count(all.calls, 'call')} to the model, ${count(all.tools, 'tool')} run by your code, ${num(all.tokensIn)} tokens in.`;
  if (reply.stop_reason === 'tool_use') {
    add({ where: 'you', from: 'loop', label: 'stopped' }, {
      caption: `${MAX_TURNS} turns used and the model was still asking. Your loop gives up and says so.`,
      why: trace.answer,
      line: at('return f"Stopped after'),
    }, trace.answer);
  } else {
    const back = 'Return the text: the run is over';
    add({ where: 'you', from: 'loop', label: 'answer' }, {
      caption: 'Not a tool request, so the loop stops and returns the text.',
      why: spent,
      line: [at('if reply["stop_reason"] != "tool_use":'), at('return reply["text"], messages')],
      ask: all.tools ? undefined : {
        q: `The reply’s stop_reason is ${reply.stop_reason}, with no tool request. What does your loop do?`,
        choices: [back, 'Call the model again to check', 'Run every tool once to be safe'],
        accept: [back],
        reveal: 'A reply that is not a tool request ends the loop.',
      },
    }, trace.answer || '(the reply had no text)');
  }
  return { code: loopCode, height: 470, steps };
}

window.LA.flows.register('agent-loop', agentLoopFlow);
