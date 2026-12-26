// "The framework landscape" lesson: the <framework-trial> and the flow "framework-requests".
// The tools, the scripted model and the two stand-ins are copied from code/_lib/framework_trial.py. If that file
// changes, change this copy too. No framework and no model runs here.

/* ---------- logic (copied) ---------- */

const QUESTION = 'Where is order 1042, and when does it arrive?';
const SHIPPED = 'Order 1042 has shipped as parcel P-77.';
const TUESDAY = 'Parcel P-77 arrives on Tuesday.';
const HOST_ERROR = 'no answer from db-7.internal after 5 s';
const MINE = new Set([QUESTION, SHIPPED, TUESDAY]);
const SYSTEM = 'You are an expert assistant who can solve any task using tool calls.';
const RETRY = "\nNow let's retry: take care not to repeat previous errors! If you have retried several times, try a completely different approach.\n";

/** The scripted model: order, then parcel, then an answer. */
function scripted(messages, tools) {
  const told = messages.filter((m) => m.role === 'tool');
  if (!told.length) return { role: 'assistant', call: 'order_status', args: { order_id: '1042' } };
  if (told.length === 1) return { role: 'assistant', call: 'parcel_eta', args: { parcel_id: 'P-77' } };
  const text = told[1].text.includes('rror') ? 'Order 1042 has shipped. I could not find the delivery day.' : 'Order 1042 arrives on Tuesday.';
  return tools.includes('final_answer') ? { role: 'assistant', call: 'final_answer', args: { answer: text } } : { role: 'assistant', text };
}

const FRAMEWORKS = {
  strands: {
    name: 'Strands', system: null, extraTools: [],
    error: () => `Error: TimeoutError - ${HOST_ERROR}`,
  },
  smol: {
    name: 'smolagents', system: SYSTEM, extraTools: ['final_answer'],
    error: (name, args) => `Error:\nError executing tool '${name}' with arguments {'${Object.keys(args)[0]}': '${Object.values(args)[0]}'}: TimeoutError: ${HOST_ERROR}\nPlease try again or use another tool${RETRY}`,
  },
};

/** One run with a recording model. Returns the final text and a copy of every request. */
function runFramework(key, down) {
  const f = FRAMEWORKS[key];
  const tools = ['order_status', 'parcel_eta', ...f.extraTools];
  const messages = [...(f.system ? [{ role: 'system', text: f.system }] : []), { role: 'user', text: QUESTION }];
  const requests = [];
  for (;;) {
    requests.push(structuredClone(messages));
    const reply = scripted(messages, tools);
    messages.push(reply);
    if (reply.text !== undefined) return { text: reply.text, requests };
    if (reply.call === 'final_answer') return { text: reply.args.answer, requests };
    const failed = down && reply.call === 'parcel_eta';
    messages.push({ role: 'tool', text: failed ? f.error(reply.call, reply.args) : reply.call === 'order_status' ? SHIPPED : TUESDAY });
  }
}

/** Who wrote a message: 'you', 'the model' or 'the framework'. */
const author = (m) => (m.role === 'assistant' ? 'the model' : MINE.has(m.text) ? 'you' : 'the framework');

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
const words = (text) => text.split(/\s+/).filter(Boolean).length;
const shown = (m) => m.text ?? `asks for ${m.call}(${Object.values(m.args).map((v) => JSON.stringify(v)).join(', ')})`;

const CSS = `
.part > framework-trial { max-width: var(--wide); clear: right; }
framework-trial { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
framework-trial section { padding: var(--box); }
framework-trial section + section { border-top: 1px solid var(--line); }
framework-trial p, framework-trial ol { margin: 0; }
framework-trial .fl-switches { display: flex; flex-wrap: wrap; gap: 1rem 2.5rem; }
framework-trial .fl-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
framework-trial .fl-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
framework-trial .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
framework-trial ol { margin-top: 1rem; padding: 0; list-style: none; }
framework-trial li { display: grid; grid-template-columns: 8.5rem minmax(0, 1fr); gap: .2rem 1rem; margin: 0; padding: .6rem .2rem; border-top: 1px solid var(--line); line-height: 1.5; }
framework-trial .fl-who { color: var(--muted); font-size: .875rem; }
framework-trial .fl-text { white-space: pre-line; overflow-wrap: anywhere; }
framework-trial li.fl-added :is(.fl-who, .fl-text) { color: var(--accent); }
framework-trial .fl-sum { margin-top: .9rem; line-height: 1.6; }
framework-trial .fl-note { margin-top: .5rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
@container (max-width: 520px) { framework-trial li { grid-template-columns: minmax(0, 1fr); } }
.fl-lane { fill: none; stroke: var(--line); }`;
if (!document.getElementById('framework-trial-css')) document.head.append(h('style', { id: 'framework-trial-css' }, CSS));

class FrameworkTrial extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { framework: 'strands', down: false, request: 0 };
    this.buttons = [];
    const group = (label, field, options) => h('div', {}, h('span', { class: 'fl-label' }, label),
      h('div', { class: 'fl-buttons', role: 'group', 'aria-label': label }, ...options.map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, text);
        this.buttons.push([b, field, value]);
        return b;
      })));
    this.list = h('ol', { 'aria-label': 'Messages in this request' });
    this.sum = h('p', { class: 'fl-sum', role: 'status' });
    this.append(
      h('section', {}, h('div', { class: 'fl-switches' },
        group('Stand-in for', 'framework', Object.entries(FRAMEWORKS).map(([k, f]) => [k, f.name])),
        group('The parcel service', 'down', [[false, 'works'], [true, 'is down']]))),
      h('section', {}, group('What the model was sent', 'request', [[0, 'request 1'], [1, 'request 2'], [2, 'request 3']]),
        this.list, this.sum,
        h('p', { class: 'fl-note' }, 'The smolagents system prompt is cut to its first sentence here. The real template has 598 words.')));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify({ framework: this.state.framework, down: this.state.down }) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { framework, down, request } = this.state;
    for (const [b, field, value] of this.buttons) b.setAttribute('aria-pressed', String(this.state[field] === value));
    const messages = runFramework(framework, down).requests[request];
    this.list.replaceChildren(...messages.map((m) => {
      const who = author(m);
      return h('li', { class: who === 'the framework' ? 'fl-added' : '' }, h('span', { class: 'fl-who' }, who), h('span', { class: 'fl-text' }, shown(m).trim()));
    }));
    const added = messages.filter((m) => author(m) === 'the framework');
    this.sum.textContent = added.length
      ? `${plural(messages.length, 'message')}. The framework wrote ${added.length} of them, ${plural(added.reduce((n, m) => n + words(m.text), 0), 'word')} on this page.`
      : `${plural(messages.length, 'message')}. The framework wrote none of them.`;
  }
}

/* ---------- flow: framework-requests ---------- */

const cut = (s, n) => { const one = s.trim().replace(/\s+/g, ' '); return one.length > n ? `${one.slice(0, n - 1).trimEnd()}…` : one; };

function frameworkRequests(input) {
  const { framework, down } = input ? JSON.parse(input) : { framework: 'strands', down: false };
  const { requests, text } = runFramework(framework, down);
  const { name } = FRAMEWORKS[framework];
  const all = requests.at(-1);

  /** The first `count` messages as a pile. Rows keep their ids, so only new ones appear. */
  const pile = (count, fresh) => (layer, api) => {
    const w = api.narrow ? 348 : 700;
    api.h('rect', { 'data-id': 'lane', class: 'fl-lane', x: 6, y: 6, width: w, height: 30 + all.length * 40, rx: 10 });
    api.text('head', 18, 26, `sent to the model: ${plural(count, 'message')}`, { muted: true });
    all.slice(0, count).forEach((m, i) => {
      const who = author(m);
      const y = 36 + i * 40;
      const added = who === 'the framework';
      const label = api.narrow ? cut(shown(m), 28) : cut(shown(m), 66);
      api.box(`row-${i}`, api.narrow ? 98 : 140, y, api.narrow ? 248 : 556, 32, label, { on: added, dim: i < fresh && !added, k: 'messages', size: api.narrow ? 13 : 14 });
      api.text(`who-${i}`, 18, y + 21, who === 'the framework' ? 'framework' : who, { on: added, k: 'messages', size: 14 });
    });
  };

  const steps = requests.map((messages, r) => {
    const before = r ? requests[r - 1].length : 0;
    const added = messages.slice(before).filter((m) => author(m) === 'the framework').length;
    const step = {
      caption: `Request ${r + 1}: ${plural(messages.length, 'message')}.`,
      why: added ? `${name} wrote ${added === 1 ? 'one' : added} of the new ones.` : r ? 'New: what the model asked for, and what your tool returned.' : 'Only your question. Nothing was added.',
      render: pile(messages.length, before),
      data: { messages: messages.map((m) => ({ who: author(m), text: shown(m) })) },
    };
    if (r === 2) {
      const total = messages.filter((m) => author(m) === 'the framework').length;
      step.ask = { q: `How many of the ${messages.length} messages in request 3 did the framework write?`, kind: 'number', accept: total,
        reveal: total ? `${total}. ${framework === 'smol' ? 'The system prompt is sent again with every request' : 'It wrapped the error of the failed tool in words of its own'}${down && framework === 'smol' ? ', and the failed tool came back with extra advice' : ''}.` : 'None. Every text is yours or the model\'s.' };
    }
    return step;
  });
  steps.push({
    caption: `The answer your code gets: ${text}`,
    why: 'It is the same in both frameworks. The requests were not.',
    render: pile(all.length, all.length),
    data: { messages: all.map((m) => ({ who: author(m), text: shown(m) })), answer: text },
  });
  return { height: 40 + all.length * 40, steps };
}

if (!customElements.get('framework-trial')) customElements.define('framework-trial', FrameworkTrial);
window.LA.flows.register('framework-requests', frameworkRequests);
