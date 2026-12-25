// "Context window and token limits" lesson: the <window-fill> box and the flow "overflow".
// Both use the same trim rule as the lesson's trim(): walk back from the newest message, then start with the user.

/* ---------- content ---------- */

const SYSTEM = 'You are a support assistant for a small online bookshop. Answer in two sentences at most. Never promise a refund.';
const tool = (name, description, field) => ({
  name, description, input_schema: { type: 'object', properties: { [field]: { type: 'string' } }, required: [field] },
});
const TOOLS = [
  tool('find_order', 'Look up an order by its number.', 'order_number'),
  tool('search_books', 'Search the catalogue by title or author.', 'query'),
];
const TOOLS_TEXT = JSON.stringify(TOOLS); // counted the way an API would receive it
const HISTORY = [
  ['user', 'Hi, my name is Ada. I ordered two books last week, order 4417.'],
  ['assistant', 'Hello Ada. Order 4417 has two books and left the warehouse on Monday.'],
  ['user', 'One of them is a gift. Can it be wrapped?'],
  ['assistant', 'It has already shipped, so it cannot be wrapped now. I am sorry about that.'],
];
const QUESTION = 'When will it arrive, and what was my order number again?';
const TURNS = [
  ['Do you have anything by Ursula Le Guin in stock?', 'Yes. We have A Wizard of Earthsea and The Dispossessed, both in paperback.'],
  ['Add The Dispossessed to a new order, please.', 'Done. The Dispossessed is in a new order and will ship tomorrow.'],
  ['What are your opening hours over the holidays?', 'The shop is online only. Support is open from nine to five on weekdays.'],
  ['Can you recommend a short novel for a long train ride?', 'Try The Old Man and the Sea. It is about a hundred pages.'],
];
const DEFAULTS = { window: 300, reserve: 60, thinking: 20 };

/* ---------- counting ---------- */

const estimate = (text) => Math.ceil(text.length / 4);
const REAL_SIZE = '0.9 MB'; // the same two files as widgets/tokenization.js
let real = null; // text -> number of tokens, once loaded
let realPromise = null;
function loadReal() {
  realPromise ||= Promise.all([import(window.LA.cdn.tiktokenLite), import(window.LA.cdn.tiktokenO200k)])
    .then(([{ Tiktoken }, { default: ranks }]) => {
      const enc = new Tiktoken(ranks);
      // [] and []: "<|endoftext|>" typed by a reader is plain text, not a control token.
      real = (s) => enc.encode(s, [], []).length;
      return real;
    })
    .catch((e) => { realPromise = null; throw e; });
  return realPromise;
}

const num = (n) => Number(n).toLocaleString('en-US');
const many = (n, one) => `${num(n)} ${one}${n === 1 ? '' : 's'}`;
const sum = (messages) => messages.reduce((a, m) => a + m.tokens, 0);

/* ---------- the three policies ---------- */

/**
 * How many messages go from the front so that the rest fits in `room`.
 * `forSize` is what the size alone needs; `dropped` also removes replies left at the front.
 */
function trim(messages, room) {
  let from = messages.length;
  let used = 0;
  while (from > 0 && used + messages[from - 1].tokens <= room) used += messages[--from].tokens;
  const forSize = from;
  while (from < messages.length && messages[from].role !== 'user') from++;
  return { forSize, dropped: from, possible: from < messages.length };
}

const firstWords = (messages) => `Summary: ${messages.map((m) => m.text.trim().split(/\s+/).slice(0, 6).join(' ')).join(' / ')}`;

/** Starts from the set trim drops and takes more while the summary itself does not fit. null when nothing works. */
function summarise(messages, room, count) {
  let n = trim(messages, room).dropped;
  while (n < messages.length) {
    const text = firstWords(messages.slice(0, n));
    const tokens = count(text);
    if (tokens + sum(messages.slice(n)) <= room) return { n, text, tokens };
    n++;
    while (n < messages.length && messages[n].role !== 'user') n++;
  }
  return null;
}

/* ---------- <window-fill> ---------- */

const CSS = `
.part > window-fill { max-width: var(--wide); clear: right; }
window-fill { display: block; scroll-margin-top: 5rem; margin: 0 0 1.75rem; padding: var(--box); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; --wf-sys: #7d796f; --wf-tools: #5c5a54; --wf-user: #47474d; --wf-model: #303035; --wf-q: #d8d4ca; }
window-fill :is(p, ul, fieldset) { margin: 0; }
window-fill .wf-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
window-fill .wf-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem .75rem; }
window-fill .wf-stack { display: grid; gap: 1rem; min-width: 0; align-content: start; }
window-fill .wf-frame { position: relative; padding-top: 1.6rem; }
window-fill .wf-bar { position: relative; height: 3rem; border-radius: 4px; background: var(--bg); overflow: hidden; }
window-fill .wf-bar.is-off > * { opacity: .3; }
window-fill .wf-seg { position: absolute; inset-block: 0; display: grid; place-items: center; overflow: hidden; border-right: 1px solid var(--bg); container-type: inline-size; font-size: .8125rem; white-space: nowrap; }
window-fill .wf-seg span { padding-inline: .3rem; }
window-fill .wf-sys { background: var(--wf-sys); color: #0c0c0d; }
window-fill .wf-tools { background: var(--wf-tools); }
window-fill .wf-user { background: var(--wf-user); }
window-fill .wf-assistant { background: var(--wf-model); }
window-fill .wf-summary { background: var(--wf-user); box-shadow: inset 0 0 0 1px var(--muted); }
window-fill .wf-question { background: var(--wf-q); color: #0c0c0d; }
window-fill :is(.wf-answer, .wf-thinking) { border: 1px dashed var(--muted); }
window-fill .wf-thinking { background: repeating-linear-gradient(135deg, #4b4943 0 2px, transparent 2px 7px); }
window-fill .wf-over { position: absolute; inset-block: 0; background: var(--bad); opacity: .85; }
window-fill .wf-edge { position: absolute; top: 1.35rem; bottom: -.25rem; width: 2px; margin-left: -2px; background: var(--text); }
window-fill .wf-edge span { position: absolute; right: 0; top: -1.5rem; font-size: .875rem; line-height: 1.4; white-space: nowrap; }
window-fill .wf-edge.is-left span { right: auto; left: 0; }
@container (max-width: 4.2rem) { window-fill .wf-seg span { display: none; } }
window-fill .wf-key { display: flex; flex-wrap: wrap; gap: .25rem 1.25rem; padding: 0; list-style: none; font-size: .875rem; font-variant-numeric: tabular-nums; }
window-fill .wf-key li { display: inline-flex; align-items: center; gap: .45rem; margin: 0; }
window-fill .wf-key i { width: .8rem; height: .8rem; border-radius: 2px; }
window-fill .wf-key i.wf-history { background: linear-gradient(90deg, var(--wf-user) 50%, #1f1f23 50%); box-shadow: inset 0 0 0 1px var(--control); }
window-fill .wf-read { font-variant-numeric: tabular-nums; }
window-fill .wf-big { font-size: 1.25rem; line-height: 1.4; }
window-fill .wf-big strong { font-weight: 620; }
window-fill .wf-bad { color: var(--bad); }
window-fill textarea { min-height: 0; margin: 0; padding: .55rem .75rem; line-height: 1.5; field-sizing: content; }
window-fill .wf-label { display: flex; justify-content: space-between; gap: 1rem; margin-bottom: .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
window-fill :is(output, .wf-count) { color: var(--text); font-size: .875rem; font-variant-numeric: tabular-nums; white-space: nowrap; }
window-fill input[type=range] { display: block; width: 100%; height: 2rem; margin: 0; }
window-fill .wf-panel { padding: 1rem; border: 1px solid var(--bad); border-radius: 8px; }
window-fill .wf-panel h4 { margin: 0; font-size: 1rem; }
window-fill .wf-choices { display: flex; flex-wrap: wrap; gap: .5rem; padding: 0; border: 0; min-width: 0; }
window-fill .wf-choices .btn:has(:checked) { border-color: var(--text); background: var(--text); color: var(--bg); }
window-fill .wf-choices .btn:has(:focus-visible) { outline: 2px solid var(--text); outline-offset: 3px; }
window-fill .wf-result { display: grid; gap: .5rem; }
window-fill .wf-result ul { padding-left: 1.1rem; }
window-fill .wf-result li { margin: 0 0 .25rem; overflow-wrap: anywhere; }
window-fill .wf-quote { padding-left: .75rem; border-left: 2px solid var(--control); overflow-wrap: anywhere; }
window-fill .wf-two { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 1.5rem 2.5rem; padding-top: 1.25rem; border-top: 1px solid var(--line); }
window-fill .wf-check { display: flex; align-items: center; gap: .75rem; min-height: 2.75rem; cursor: pointer; }
window-fill .wf-check input { flex: none; width: 1.125rem; height: 1.125rem; margin: 0; }
window-fill .wf-check .wf-count { margin-left: auto; }
window-fill details { margin: 0; }
window-fill summary { color: var(--muted); font-size: .875rem; cursor: pointer; }
window-fill pre { max-height: 16rem; margin: .5rem 0 0; overflow: auto; font-size: .8125rem; line-height: 1.5; }
window-fill .wf-rows { display: grid; gap: .6rem; padding: 0; list-style: none; }
window-fill .wf-rows li { display: grid; grid-template-columns: 5rem minmax(0, 1fr) auto auto; align-items: center; gap: .25rem .6rem; margin: 0; }
window-fill .wf-role { color: var(--muted); font-size: .875rem; }
window-fill .wf-rows .btn { min-height: 2.25rem; padding: .3rem .5rem; font-size: .875rem; }
window-fill .wf-rows .is-dropped textarea { color: var(--muted); text-decoration: line-through; }
window-fill .wf-rows .is-dropped .wf-count { color: var(--bad); }
@media (pointer: coarse) { window-fill .wf-rows .btn { min-height: 2.75rem; } }
@container (max-width: 640px) {
  window-fill .wf-two { grid-template-columns: minmax(0, 1fr); }
  window-fill .wf-rows li { grid-template-columns: minmax(0, 1fr) auto auto; }
  window-fill .wf-rows textarea { grid-row: 2; grid-column: 1 / -1; }
  window-fill .wf-big { font-size: 1.0625rem; }
  window-fill .wf-choices { display: grid; grid-template-columns: 1fr 1fr; }
  window-fill .wf-choices .btn { padding-inline: .4rem; }
}
/* the flow */
.fb.wff-sys { fill: #55524b; }
.fb.wff-tools { fill: #3d3b37; }
.fb.wff-user { fill: #47474d; }
.fb.wff-model { fill: #29292e; }
.fb.wff-room { fill: none; stroke-dasharray: 5 5; }
.wff-over { fill: var(--bad); }
.wff-edge { stroke: var(--text); stroke-width: 2; }
.ft.wff-bad { fill: var(--bad); }`;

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
if (!document.getElementById('window-fill-css')) document.head.append(h('style', { id: 'window-fill-css' }, CSS));

const POLICIES = [['refuse', 'Refuse'], ['drop', 'Drop the oldest'], ['summarise', 'Summarise'], ['shrink', 'Shrink the answer']];

class WindowFill extends HTMLElement {
  connectedCallback() {
    if (this.bar) return;
    const uid = `wf-${Math.random().toString(36).slice(2, 8)}`;
    // One change inside the box is announced once, by the box itself.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopImmediatePropagation(); });
    const area = (id, label, rows) => {
      const field = h('textarea', { id: `${uid}-${id}`, rows, maxlength: 4000, spellcheck: 'false', oninput: () => this.changed() });
      const shown = h('span', { class: 'wf-count' });
      return { field, shown, el: h('div', {}, h('div', { class: 'wf-label' }, h('label', { for: field.id }, label), shown), field) };
    };
    const slider = (key, label, min, max) => {
      const field = h('input', { type: 'range', id: `${uid}-${key}`, min, max, step: 10, oninput: () => this.changed() });
      const shown = h('output', { for: field.id });
      return { field, shown, el: h('div', {}, h('div', { class: 'wf-label' }, h('label', { for: field.id }, label), shown), field) };
    };

    this.frame = h('div', { class: 'wf-frame' });
    this.bar = h('div', { class: 'wf-bar', role: 'group', 'aria-label': 'The context window, part by part' });
    this.edge = h('div', { class: 'wf-edge' }, h('span', {}));
    this.frame.append(this.bar, this.edge);
    this.key = h('ul', { class: 'wf-key' });
    this.line = h('p', { class: 'wf-read wf-note' });
    this.room = h('strong');
    this.status = h('p', { class: 'wf-read', 'aria-live': 'polite' });
    this.how = h('span', { class: 'wf-note', tabindex: '-1' });
    this.load = h('button', { type: 'button', class: 'btn', onclick: () => this.loadReal() });

    this.question = area('question', 'Your question', 2);
    this.system = area('system', 'System prompt', 3);
    this.win = slider('window', 'Window', 100, 600);
    this.res = slider('reserve', 'Reserved for the answer', 0, 200);
    this.think = slider('thinking', 'Of which thinking', 0, 200);
    this.tools = h('input', { type: 'checkbox', onchange: () => this.changed() });
    this.toolCount = h('span', { class: 'wf-count' });
    this.rows = h('ol', { class: 'wf-rows' });
    this.historyCount = h('span', { class: 'wf-count' });

    this.radios = POLICIES.map(([value]) => h('input', { type: 'radio', class: 'sr-only', name: `${uid}-policy`, value, onchange: () => { this.policy = value; this.changed(); } }));
    this.result = h('div', { class: 'wf-result', 'aria-live': 'polite' });
    this.panel = h('section', { class: 'wf-panel wf-stack', 'aria-label': 'The window is full', hidden: true },
      h('h4', {}, 'The window is full. Something must go.'),
      h('fieldset', { class: 'wf-choices' }, h('legend', { class: 'sr-only' }, 'What goes?'),
        ...POLICIES.map(([, label], i) => h('label', { class: 'btn' }, this.radios[i], label))),
      this.result);

    this.append(h('div', { class: 'wf-stack' },
      this.frame, this.key,
      h('div', {}, this.line, h('p', { class: 'wf-read wf-big' }, 'Room left for the answer: ', this.room), this.status),
      h('div', { class: 'wf-row' }, this.how, this.load),
      this.question.el,
      h('div', { class: 'wf-row' },
        h('button', { type: 'button', class: 'btn primary', onclick: () => this.addTurn() }, 'Add a turn'),
        h('button', { type: 'button', class: 'btn', onclick: () => { this.reset(); this.changed(); } }, 'Reset')),
      this.panel,
      h('div', { class: 'wf-two' },
        h('div', { class: 'wf-stack' }, this.win.el, this.res.el, this.think.el, this.system.el,
          h('div', {}, h('label', { class: 'wf-check' }, this.tools, 'Send 2 tool descriptions', this.toolCount),
            h('details', {}, h('summary', {}, 'Show the tool descriptions'), h('pre', { tabindex: '0' }, JSON.stringify(TOOLS, null, 2))))),
        h('div', { class: 'wf-stack' }, h('div', { class: 'wf-label', style: 'margin: 0' }, h('span', {}, 'History'), this.historyCount), this.rows))));
    this.reset();
    this.render();
  }

  reset() {
    this.win.field.value = DEFAULTS.window;
    this.res.field.value = DEFAULTS.reserve;
    this.think.field.max = DEFAULTS.reserve;
    this.think.field.value = DEFAULTS.thinking;
    this.system.field.value = SYSTEM;
    this.question.field.value = QUESTION;
    this.tools.checked = true;
    this.history = HISTORY.map(([role, text]) => ({ role, text }));
    this.next = 0;
    this.policy = null;
    this.radios.forEach((r) => { r.checked = false; });
    this.drawRows();
  }

  addTurn() {
    const [user, assistant] = TURNS[this.next++ % TURNS.length];
    this.history.push({ role: 'user', text: user }, { role: 'assistant', text: assistant });
    this.drawRows();
    this.changed();
  }

  async loadReal() {
    this.load.disabled = true;
    this.load.textContent = 'Loading the tokenizer…';
    try {
      await loadReal();
      this.exact = true;
      const focused = document.activeElement === this.load || document.activeElement === document.body;
      this.changed();
      if (focused) this.how.focus({ preventScroll: true });
    } catch {
      this.failed = true;
      this.render();
    }
    this.load.disabled = false;
  }

  changed() { this.render(); this.dispatchEvent(new Event('input', { bubbles: true })); }
  count(text) { return this.exact ? real(text) : estimate(text); }

  /** Everything on screen follows from this. */
  state() {
    const part = (text) => ({ text, tokens: this.count(text) });
    const window = Number(this.win.field.value);
    const reserve = Number(this.res.field.value);
    const system = part(this.system.field.value);
    const tools = { on: this.tools.checked, tokens: this.count(TOOLS_TEXT) };
    const messages = [...this.history, { role: 'user', text: this.question.field.value }].map((m) => ({ role: m.role, ...part(m.text) }));
    const fixed = system.tokens + (tools.on ? tools.tokens : 0);
    const input = fixed + sum(messages);
    return { window, reserve, thinking: Math.min(reserve, Number(this.think.field.value)), system, tools, messages, fixed, input, full: input + reserve > window };
  }

  get value() {
    if (!this.bar) return undefined; // the flow then uses the same default content
    const { window, reserve, thinking, system, tools, messages, full } = this.state();
    return JSON.stringify({ window, reserve, thinking, kind: this.exact ? 'o200k_base' : 'estimate', system, tools, messages, policy: full ? this.policy : null });
  }

  drawRows() {
    this.rows.replaceChildren(...this.history.map((m, i) => {
      const field = h('textarea', { rows: 2, maxlength: 4000, spellcheck: 'false', 'aria-label': `Message ${i + 1}, ${m.role}`, oninput: () => { m.text = field.value; this.changed(); } });
      field.value = m.text;
      return h('li', {}, h('span', { class: 'wf-role' }, m.role), field, h('span', { class: 'wf-count' }),
        h('button', { type: 'button', class: 'btn ghost', 'aria-label': `Delete message ${i + 1}`, onclick: () => {
          this.history.splice(i, 1);
          this.drawRows();
          this.changed();
          (this.rows.children[Math.min(i, this.history.length - 1)]?.querySelector('button') || this.question.field).focus({ preventScroll: true });
        } }, 'Delete'));
    }));
  }

  render() {
    const s = this.state();
    this.think.field.max = s.reserve;
    this.think.field.value = s.thinking;
    this.think.field.disabled = !s.reserve;
    this.win.shown.textContent = num(s.window);
    this.res.shown.textContent = num(s.reserve);
    this.think.shown.textContent = num(s.thinking);
    this.system.shown.textContent = many(s.system.tokens, 'token');
    this.question.shown.textContent = many(s.messages.at(-1).tokens, 'token');
    this.toolCount.textContent = many(s.tools.tokens, 'token');
    this.historyCount.textContent = many(sum(s.messages.slice(0, -1)), 'token');
    this.how.textContent = this.exact ? 'Sizes are counted with o200k_base.'
      : `Sizes are an estimate: characters ÷ 4.${this.failed ? ' The tokenizer could not be downloaded.' : ''}`;
    this.load.hidden = !!this.exact;
    this.load.textContent = `Load the real tokenizer (about ${REAL_SIZE})`;

    // What the chosen policy sends instead. The conversation itself never changes.
    const act = this.applyPolicy(s);
    const { dropped = 0, summary = null } = act;
    const sent = s.messages.slice(dropped);
    const input = s.fixed + (summary?.tokens ?? 0) + sum(sent);
    const reserve = act.reserve ?? s.reserve;
    const thinking = Math.min(s.thinking, reserve);

    const parts = [
      ['sys', 'System', 'System prompt', s.system.tokens],
      ['tools', 'Tools', 'Tools', s.tools.on ? s.tools.tokens : 0],
      summary && ['summary', 'Summary', 'Summary of dropped messages', summary.tokens],
      ...sent.slice(0, -1).map((m, i) => [m.role, m.role === 'user' ? 'User' : 'Model', `History ${dropped + i + 1}, ${m.role}`, m.tokens]),
      ['question', 'Question', 'Question', sent.at(-1).tokens],
      ['thinking', 'Thinking', 'Reserved for thinking', thinking],
      ['answer', 'Answer', 'Reserved for the answer you see', reserve - thinking],
    ].filter((p) => p && p[3] > 0);
    const scale = Math.max(s.window, input + reserve);
    const pct = (n) => `${(n / scale) * 100}%`;
    let at = 0;
    this.bar.replaceChildren(...parts.map(([kind, short, label, tokens]) => {
      const name = `${label}, ${many(tokens, 'token')}`;
      const seg = h('div', { class: `wf-seg wf-${kind}`, role: 'img', 'aria-label': name, title: name, style: `left:${pct(at)};width:${pct(tokens)}` }, h('span', {}, short));
      at += tokens;
      return seg;
    }));
    if (at > s.window) this.bar.append(h('div', { class: 'wf-over', style: `left:${pct(s.window)};right:0` }));
    this.bar.classList.toggle('is-off', !!act.off);
    this.edge.style.left = pct(s.window);
    this.edge.classList.toggle('is-left', s.window / scale < 0.35);
    this.edge.firstChild.textContent = `window: ${num(s.window)}`;

    const historyTokens = sum(sent.slice(0, -1));
    this.key.replaceChildren(...[
      ['sys', 'System prompt', s.system.tokens],
      s.tools.on && ['tools', 'Tools', s.tools.tokens],
      summary && ['summary', 'Summary', summary.tokens],
      ['history', `History (${many(sent.length - 1, 'message')})`, historyTokens],
      ['question', 'Question', sent.at(-1).tokens],
      ['thinking', 'Thinking', thinking],
      ['answer', 'Answer', reserve - thinking],
    ].filter(Boolean).map(([kind, label, n]) => h('li', {}, h('i', { class: `wf-${kind}`, 'aria-hidden': 'true' }), `${label} ${num(n)}`)));

    const left = s.window - input;
    this.line.textContent = `Input ${num(input)} · reserved ${num(reserve)} (thinking ${num(thinking)}) · window ${num(s.window)}`;
    this.room.textContent = many(Math.max(0, left), 'token');
    const spare = left - reserve;
    const status = act.status ? act.status : left <= 0 ? 'The input alone is larger than the window. Nothing can be written.'
      : spare < 0 ? `Over by ${many(-spare, 'token')}.`
        : act.fits ? `${act.fits} ${many(spare, 'token')} to spare.` : `Fits, with ${many(spare, 'token')} to spare.`;
    if (this.status.textContent !== status) this.status.textContent = status;
    this.status.classList.toggle('wf-bad', spare < 0 || left <= 0);

    [...this.rows.children].forEach((row, i) => {
      const gone = i < dropped;
      row.classList.toggle('is-dropped', gone);
      row.querySelector('.wf-count').textContent = gone ? `dropped (${num(s.messages[i].tokens)})` : num(s.messages[i].tokens);
    });
    this.panel.hidden = !s.full;
    this.result.replaceChildren(...(s.full ? act.say : []));
  }

  /** -> {say: nodes, dropped, summary, reserve, off, fits, status} */
  applyPolicy(s) {
    if (!s.full || !this.policy) return { say: [] };
    const p = (text, cls) => h('p', { class: cls }, text);
    const room = s.window - s.reserve - s.fixed; // for the history and the question together
    if (this.policy === 'refuse') {
      return { off: true, say: [p('The request is not sent. Nothing is lost, and nothing is answered.'),
        p('An API does the same when the input alone is over the window. Anthropic\u2019s answer is a 400 error: \u201cprompt is too long\u201d.', 'wf-note')] };
    }
    if (this.policy === 'shrink') {
      const most = s.window - s.input;
      if (most <= 0) return { say: [p('The input alone fills the window, so no answer is short enough. Shrinking cannot fix this.')] };
      return { reserve: most, status: 'Fits, because the answer is now shorter.', say: [
        p(`The answer may now be at most ${many(most, 'token')}. You wanted ${num(s.reserve)}. If the model needs more, the reply is cut off and its stop reason says max_tokens.`),
        p(`Thinking takes the first ${num(Math.min(s.thinking, most))} of them, which leaves ${num(Math.max(0, most - s.thinking))} for the answer you see.`)] };
    }
    const cut = trim(s.messages, room);
    if (!cut.possible) return { say: [p(`Even with no history the request does not fit. ${this.policy === 'drop' ? 'Dropping' : 'A summary'} cannot fix this.`)] };
    const names = (n) => `Fits after ${this.policy === 'drop' ? 'dropping' : 'summarising'} ${many(n, 'message')}, with`;
    if (this.policy === 'drop') {
      const gone = s.messages.slice(0, cut.dropped);
      return { dropped: cut.dropped, fits: names(cut.dropped), say: [
        p(`Dropped ${many(gone.length, 'message')} (${many(sum(gone), 'token')}). The model can no longer read:`),
        h('ul', {}, ...gone.map((m) => h('li', {}, m.text || '(empty message)')))] };
    }
    const label = p('A stand-in summariser: the first 6 words of each message. A real one is a model call, and it also has to guess what will matter later.', 'wf-note');
    const note = summarise(s.messages, room, (t) => this.count(t));
    if (!note) return { say: [p('Even the summary does not fit here. Only dropping can make this request fit.'), label] };
    return { dropped: note.n, summary: note, fits: names(note.n), say: [
      p(note.text, 'wf-quote'), p(`${many(sum(s.messages.slice(0, note.n)), 'token')} became ${num(note.tokens)}.`), label] };
  }
}
if (!customElements.get('window-fill')) customElements.define('window-fill', WindowFill);

/* ---------- flow: overflow ---------- */

const EXAMPLE = {
  ...DEFAULTS, kind: 'estimate',
  system: { text: SYSTEM, tokens: estimate(SYSTEM) },
  tools: { on: true, tokens: estimate(TOOLS_TEXT) },
  messages: [...HISTORY, ['user', QUESTION]].map(([role, text]) => ({ role, text, tokens: estimate(text) })),
};
const waiting = (message) => Object.assign(new Error(message), { notReady: true });

function overflowFlow(input) {
  const s = input ? JSON.parse(input) : EXAMPLE;
  if (s.messages.length < 3) throw waiting('Add a turn in the box above first.'); // two history messages and the question
  const count = s.kind === 'o200k_base' && real ? real : estimate;
  const messages = s.messages.filter((m) => m.text.trim()).map((m, i) => ({ ...m, id: `m${i}` }));

  // A turn is one user message, with the replies that stand before it.
  const turns = [];
  let before = [];
  messages.forEach((m, i) => {
    if (m.role !== 'user') { before.push(m); return; }
    turns.push({ replies: before, message: m, upTo: i + 1 });
    before = [];
  });
  if (!turns.length) throw waiting('Write a message in the box above first.');

  const toolTokens = s.tools.on ? s.tools.tokens : 0;
  const F = s.system.tokens + toolTokens;
  const R = s.reserve;
  const request = (t) => F + sum(messages.slice(0, t.upTo));
  let W = s.window;
  const replay = turns.every((t) => request(t) + R <= W);
  if (replay) W = Math.ceil((request(turns.at(-1)) + R) / 10) * 10 - 10;
  const B = W - R; // what the input may use
  if (replay && B <= 0) throw waiting('Write a longer message in the box above first.');
  const k = turns.findIndex((t) => request(t) > B); // the first request that does not fit
  const last = turns[k];
  const list = messages.slice(0, last.upTo);
  const total = request(last);
  const span = Math.max(W, total);

  /* ----- drawing ----- */

  const fixed = [
    s.system.tokens && { id: 'sys', key: 'system', cls: 'wff-sys', names: ['system prompt', 'system', 'sys'], tokens: s.system.tokens },
    toolTokens && { id: 'tools', key: 'tools', cls: 'wff-tools', names: ['tool descriptions', 'tools'], tokens: toolTokens },
  ].filter(Boolean);
  const block = (m, key = null) => ({ id: m.id, key, cls: m.role === 'user' ? 'wff-user' : 'wff-model', names: m.role === 'user' ? ['you'] : ['model'], tokens: m.tokens });
  const label = (b, w, tall) => {
    const n = num(b.tokens);
    const fits = (text) => text.length * 8.2 + 6 <= w;
    if (tall < 17) return '';
    const name = b.names.find((x) => fits(tall < 40 ? `${x} ${n}` : x));
    if (name) return tall < 40 ? `${name} ${n}` : `${name}\n${n}`;
    return fits(n) ? n : '';
  };

  // v: {blocks, ghosts, into, line: [text, key], dim, bad}. Wide: one bar, left to right. Narrow: the same bar, top to bottom.
  const draw = (v) => (layer, api) => {
    const { narrow } = api;
    const long = narrow ? 390 : 700; // the bar's length in viewBox units
    const scale = long / span;
    const O = 10;
    const place = (from, n) => (narrow ? { x: 10, y: O + from * scale, w: 170, h: n * scale } : { x: O + from * scale, y: 28, w: n * scale, h: 64 });
    const put = (b, p, o = {}) => api.box(b.id, p.x, p.y, Math.max(1, p.w), Math.max(1, p.h), label(b, p.w, p.h), { k: b.key, rx: 3, cls: b.cls, dim: v.dim, ...o });
    const ghosts = v.ghosts ?? [];

    const outline = place(0, W);
    layer.append(api.box('window', outline.x, outline.y, outline.w, outline.h, '', { k: 'window', rx: 4 }));
    if (R) put({ id: 'reserve', key: 'reserve', cls: 'wff-room', names: ['kept for the answer', 'answer'], tokens: R }, place(Math.max(0, B), Math.min(R, W)));
    let at = 0;
    const spots = {};
    for (const b of v.blocks) { put(b, (spots[b.id] = place(at, b.tokens)), { on: b.on }); at += b.tokens; }
    if (at > B) {
      const p = place(Math.max(0, B), at - Math.max(0, B));
      api.h('rect', { 'data-id': 'over', x: p.x, y: p.y, width: p.w, height: p.h, rx: 3, class: `wff-over${v.dim ? ' dim' : ''}`, opacity: v.dim ? 0.3 : 0.6 });
    }

    // The edge of what the input may use, and the end of the window.
    const e = place(Math.max(0, B), 0);
    api.h('line', { 'data-id': 'edge', class: 'wff-edge', ...(narrow ? { x1: 4, x2: 186, y1: e.y, y2: e.y } : { x1: e.x, x2: e.x, y1: 20, y2: 98 }) });
    const limit = `input may use ${num(Math.max(0, B))}`;
    const far = place(W, 0);
    if (narrow) {
      if (!ghosts.length || v.into) api.text('limit', 194, e.y + 5, limit, { k: 'inputBudget' });
      if (R * scale > 24 || !R) api.text('end', 194, Math.max(far.y + 2, e.y + 24), `window ${num(W)}`, { muted: true });
    } else {
      const left = e.x < 170;
      api.text('limit', left ? e.x + 4 : e.x + 1, 14, limit, { k: 'inputBudget', anchor: left ? null : 'end' });
      if (far.x - e.x > 100) api.text('end', far.x, 14, `window ${num(W)}`, { muted: true, anchor: 'end' });
    }

    const under = narrow ? O + long + 26 : 118;
    if (v.line) api.text('line', 10, under, v.line[0], { k: v.line[1], cls: v.bad ? 'wff-bad' : null });
    if (v.error) api.box('error', narrow ? 200 : 600, narrow ? 150 : 106, narrow ? 140 : 110, 30, 'error: not sent', { k: 'sent', rx: 6 });

    // Messages that are no longer sent stand outside the bar; a summary swallows them.
    let g = 0;
    for (const m of ghosts) {
      const b = block(m, 'dropped');
      const into = v.into && spots[v.into];
      const home = place(F + g, m.tokens);
      const p = into || (narrow ? { ...home, x: 205, w: 140 } : { ...home, y: 134, h: 44 });
      const n = put(b, p, { dim: !into, k: into ? null : 'dropped' });
      if (into) n.setAttribute('opacity', 0);
      g += m.tokens;
    }
    if (ghosts.length && !v.into) {
      if (narrow) api.text('gone', 205, place(F + g, 0).y + 18, 'no longer sent', { muted: true });
      else api.text('gone', place(F, 0).x, 198, 'no longer sent', { muted: true });
    }
  };

  /* ----- steps ----- */

  const view = (t, message = null, reply = null) => { // everything up to turn t's message, or only up to its replies
    const upTo = message ? t.upTo : t.upTo - 1;
    return [...fixed.map((b) => ({ ...b, key: null })), ...messages.slice(0, upTo).map((m) => block(m,
      m === message ? 'message' : t.replies.includes(m) && reply ? 'reply' : null))].map((b) => ({ ...b, on: b.key === 'message' || (!message && b.key === 'reply') }));
  };
  const used = (n) => `input ${num(n)} of ${num(Math.max(0, B))}`;
  const said = (list_) => list_.map((m) => m.text).join('\n');
  const names = fixed.map((b) => `${b.id === 'sys' ? 'the system prompt' : 'the tool descriptions'} (${num(b.tokens)})`).join(' and ');

  const steps = [{
    caption: `An empty window of ${many(W, 'token')}. ${R ? `${num(R)} are kept for the answer` : 'Nothing is kept for the answer'}, so the input may use ${num(Math.max(0, B))}.`,
    why: `${replay ? `Your conversation fits in ${num(s.window)}, so this replay uses a window of ${num(W)} to show an overflow. ` : ''}${count === estimate ? 'Sizes are estimates: characters ÷ 4.' : 'Sizes are counted with o200k_base.'}`,
    render: draw({ blocks: [] }),
    data: { window: W, reserve: R, inputBudget: B },
  }, {
    caption: F ? `${names[0].toUpperCase()}${names.slice(1)} ${fixed.length > 1 ? 'go' : 'goes'} in first: ${many(F, 'token')}, on every request.` : 'There is no system prompt and no tool description, so nothing is fixed.',
    render: draw({ blocks: fixed, line: [used(F), 'fixed'], bad: F > B }),
    data: { ...(s.system.tokens ? { system: s.system.text } : {}), ...(toolTokens ? { tools: 'two tool descriptions' } : {}), fixed: F },
  }];

  const replyStep = (t, i) => {
    const held = request(t) - t.message.tokens;
    const n = sum(t.replies);
    steps.push({
      caption: i === 0 ? `The history starts with a reply, ${many(n, 'token')}.`
        : i === 1 ? `The reply, ${many(n, 'token')}, joins the history. It will be sent again next turn.`
          : `The reply, ${many(n, 'token')}. The input stands at ${num(held)}.`,
      render: draw({ blocks: view(t, null, true), line: [used(held), i === 1 ? 'history' : 'input'], bad: held > B }),
      data: { reply: said(t.replies), ...(i === 1 ? { history: held - F } : { input: held }) },
    });
  };
  const messageStep = (t, i, joined) => {
    const n = request(t);
    steps.push({
      caption: joined ? `Turn ${i + 1}: the reply (${num(sum(t.replies))}) and your next message (${num(t.message.tokens)}) join. The request is ${num(n)}.`
        : i === 0 ? `Turn 1: your message, ${many(t.message.tokens, 'token')}. The request is ${num(n)}. It fits.`
          : `Turn ${i + 1}: your message, ${many(t.message.tokens, 'token')}. The request carries everything so far: ${num(n)}.`,
      render: draw({ blocks: view(t, t.message, joined), line: [used(n), 'request'] }),
      data: { ...(joined ? { reply: said(t.replies) } : {}), message: t.message.text, request: n },
    });
  };

  const long = k + 1 > 4; // merge steps, and past seven turns fold the first ones into one
  let from = 0;
  if (k + 1 > 7) {
    from = k + 1 - 6;
    const t = turns[from - 1];
    steps.push({
      caption: `Turns 1 to ${from}: ${many(t.upTo, 'message')}. The request is ${num(request(t))}. It fits.`,
      render: draw({ blocks: view(t, t.message), line: [used(request(t)), 'request'] }),
      data: { message: t.message.text, request: request(t) },
    });
  }
  for (let i = from; i < k; i++) {
    const joined = long && i > 0 && turns[i].replies.length > 0;
    if (!joined && turns[i].replies.length) replyStep(turns[i], i);
    messageStep(turns[i], i, joined);
  }
  if (last.replies.length) replyStep(last, k);

  const stood = total - last.message.tokens;
  const full = view(last, last.message);
  steps.push({
    caption: `Turn ${k + 1}: ${many(total, 'token')}. The window is full.`,
    render: draw({ blocks: full, line: [`${used(total)}: ${num(total - B)} too many`, 'request'], bad: true }),
    data: { message: last.message.text, request: total, over: total - B },
    ask: stood <= B ? {
      q: `The input may use ${many(B, 'token')}. It stands at ${num(stood)}, and your next message is ${num(last.message.tokens)}. Does the request fit?`,
      choices: ['Yes', 'No'], accept: 'No',
      reveal: `${num(stood)} + ${num(last.message.tokens)} = ${num(total)}. That is ${num(total - B)} more than ${num(B)}.`,
    } : undefined,
  }, {
    caption: 'Refuse: the request is not sent. Nothing is lost, and nothing is answered.',
    render: draw({ blocks: full.map((b) => ({ ...b, key: null, on: false })), dim: true, error: true }),
    data: { policy: 'refuse', sent: 0 },
  });

  const room = B - F;
  const cut = trim(list, room);
  if (!cut.possible) {
    steps.push({
      caption: 'Even with no history this request does not fit. Only a larger window, a shorter system prompt or fewer tools can help.',
      render: draw({ blocks: [...fixed, block(last.message, 'message')].map((b) => ({ ...b, key: b.key === 'message' ? 'message' : null })), line: [used(F + last.message.tokens), 'request'], bad: true }),
      data: { message: last.message.text, request: F + last.message.tokens },
    });
    return { steps };
  }

  const gone = list.slice(0, cut.dropped);
  const kept = list.slice(cut.dropped);
  const dropTotal = F + sum(kept);
  const plain = fixed.map((b) => ({ ...b, key: null }));
  const sizeCut = list.slice(0, cut.forSize);
  const afterSize = total - sum(sizeCut);
  const which = cut.forSize === 1 ? 'the first message' : `the first ${num(cut.forSize)} messages`;
  steps.push({
    caption: `Drop the oldest: ${many(gone.length, 'message')} gone. The request is ${many(dropTotal, 'token')}, and the model can no longer read ${gone[0].role === 'user' ? 'your first message' : 'what was said first'}.`,
    render: draw({ blocks: [...plain, ...kept.map((m) => block(m))], ghosts: gone, line: [used(dropTotal), 'request'] }),
    data: { policy: 'drop', dropped: gone.map((m) => m.text), request: dropTotal },
    ask: {
      q: 'To drop the oldest, the program removes messages from the front until the rest fits. The list must then begin with a message from you. How many messages go?',
      kind: 'number', accept: gone.length,
      reveal: cut.forSize === cut.dropped
        ? `Removing ${which} (${num(sum(sizeCut))}) is enough: ${num(afterSize)} fits in ${num(B)}, and the list begins with a message from you.`
        : `Removing ${which} (${num(sum(sizeCut))}) is enough for size: ${num(afterSize)} fits in ${num(B)}. But the list would begin with a reply, so ${cut.dropped - cut.forSize === 1 ? 'that goes' : 'those go'} too.`,
    },
  });

  const note = summarise(list, room, count);
  const noteTotal = note && F + note.tokens + sum(list.slice(note.n));
  if (note) {
    const old = list.slice(0, note.n);
    const what = note.n === gone.length ? `the ${note.n === 1 ? '' : note.n === 2 ? 'two ' : `${num(note.n)} `}dropped message${note.n === 1 ? ' becomes' : 's become'}` : `the ${num(note.n)} oldest messages become`;
    steps.push({
      caption: `Summarise: ${what} one short note. ${many(sum(old), 'token')} become ${num(note.tokens)}, and the request is ${num(noteTotal)}.`,
      why: 'A stand-in summariser: the first 6 words of each message. A real one is a model call.',
      render: draw({
        blocks: [...plain, { id: 'summary', key: 'summary', cls: 'wff-user', names: ['summary', 'note'], tokens: note.tokens, on: true }, ...list.slice(note.n).map((m) => block(m))],
        ghosts: old, into: 'summary', line: [used(noteTotal), 'request'],
      }),
      data: { policy: 'summarise', summary: note.text, request: noteTotal },
    });
  } else {
    steps.push({
      caption: 'Summarise: here even the short note does not fit, so only dropping works.',
      why: 'A stand-in summariser: the first 6 words of each message. A real one is a model call.',
      render: draw({ blocks: [...plain, ...kept.map((m) => block(m))], ghosts: gone, line: [used(dropTotal), 'request'] }),
      data: { policy: 'summarise', dropped: gone.map((m) => m.text), request: 'does not fit' },
    });
  }

  steps.push({
    caption: 'Three choices, three different inputs. The model answers from the one it is given, and cannot tell that anything is missing.',
    data: { refuse: 'nothing sent', drop: dropTotal, summarise: noteTotal ?? 'does not fit' },
    render: (layer, api) => {
      const { narrow } = api;
      const X = narrow ? 10 : 130;
      const scale = (narrow ? 340 : 520) / Math.max(1, B);
      const row = (i, key, name, blocks, value) => {
        const y = narrow ? 30 + i * 74 : 14 + i * 58;
        const g = api.g({ 'data-id': `row-${key}`, 'data-k': key });
        g.append(
          api.text(null, 10, narrow ? y - 10 : y + 25, name, {}),
          api.h('rect', { x: X, y, width: B * scale, height: 40, rx: 4, class: 'fb wff-room' }));
        let at = 0;
        for (const b of blocks) {
          const w = b.tokens * scale;
          g.append(api.h('rect', { x: X + at, y, width: Math.max(1, w), height: 40, rx: 3, class: `fb ${b.cls}` }));
          const t = label(b, w, 30);
          if (t) g.append(api.text(null, X + at + w / 2, y + 25, t, { anchor: 'middle' }));
          at += w;
        }
        if (narrow || !blocks.length) g.append(api.text(null, narrow ? 350 : X + 12, narrow ? y - 10 : y + 25, value, { anchor: narrow ? 'end' : null, muted: !blocks.length }));
        else g.append(api.text(null, X + B * scale + 10, y + 25, value, {}));
      };
      row(0, 'refuse', 'Refuse', [], 'nothing sent');
      row(1, 'drop', 'Drop', [...fixed, ...kept.map((m) => block(m))], num(dropTotal));
      row(2, 'summarise', 'Summarise', note ? [...fixed, { cls: 'wff-user', names: ['summary', 'note'], tokens: note.tokens }, ...list.slice(note.n).map((m) => block(m))] : [], note ? num(noteTotal) : 'does not fit');
    },
  });
  return { steps };
}

window.LA.flows.register('overflow', overflowFlow);
