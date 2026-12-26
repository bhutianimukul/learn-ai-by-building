// "Handoffs between agents" lesson: the <desk-line> and the flow "hand-it-over".
// Desks, words and conversations are read from code/_lib/handoff_desk.py, the file the Python cells use. The first part
// is the JavaScript twin of its rules. If one changes, change the other. The desks are rules, not models.
// Tokens are an estimate: JSON characters / 4.

/* ---------- the logic, as in handoff_desk.py ---------- */

/** The JSON between json.loads(r''' and ''') in a Python file. */
export const readData = (py) => JSON.parse(py.slice(py.indexOf("json.loads(r'''") + 15, py.indexOf("''')")));

/** json.dumps: ", " and ": " as separators, and \uXXXX for everything outside ASCII. */
function dumps(v) {
  if (Array.isArray(v)) return `[${v.map(dumps).join(', ')}]`;
  if (v && typeof v === 'object') return `{${Object.entries(v).map(([k, x]) => `${dumps(k)}: ${dumps(x)}`).join(', ')}}`;
  return JSON.stringify(v).replace(/[\u007f-\uffff]/g, (c) => (c === '\u007f' ? c : `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`));
}
const estimate = (v) => Math.ceil(dumps(v).length / 4);
const user = (content) => ({ role: 'user', content });
const resultMessage = (call, content) => ({ role: 'user', content: [{ type: 'tool_result', tool_use_id: call.id, content }] });

function texts(messages, onlyUser = false) {
  const out = [];
  for (const m of messages) {
    if (typeof m.content === 'string') {
      if (m.role === 'user' || !onlyUser) out.push(m.content);
    } else if (!onlyUser) {
      for (const p of m.content) out.push(...(p.type === 'tool_result' ? [p.content] : Object.values(p.input)));
    }
  }
  return out.join('\n');
}

export function factsIn(data, text) {
  const facts = {};
  const order = /\b4\d{3}\b/.exec(text);
  if (order) [facts.order] = order;
  for (const sentence of text.match(/[^.?!\n]+[.?!]?/g) ?? []) {
    for (const key of ['problem', 'tried']) {
      if (!(key in facts) && data[key].some((w) => sentence.includes(w))) facts[key] = sentence.trim();
    }
  }
  return facts;
}

const deskFor = (data, text) => Object.entries(data.wish).find(([, ws]) => ws.some((w) => text.includes(w)))?.[0] ?? null;
const callOf = (n, name, input) => ({ role: 'assistant', content: [{ type: 'tool_use', id: `call_${n}`, name, input }] });
const reply = (content) => ({ role: 'assistant', content });

function standIn(data, desk, view, n) {
  const said = texts(view, true), all = texts(view), facts = factsIn(data, all);
  if (desk === 'triage') {
    const mine = factsIn(data, said);
    if (!('order' in mine)) return reply(data.ask.order);
    if (!deskFor(data, said)) return reply(data.ask.wish);
    if (!all.includes('"phone"')) return callOf(n, 'find_order', { order: mine.order });
    return callOf(n, `transfer_to_${deskFor(data, said)}`, mine);
  }
  const [word, other] = data.sends_on[desk] ?? [];
  if (word && said.includes(word)) return callOf(n, `transfer_to_${other}`, facts);
  const missing = data.needs[desk].filter((k) => !(k in facts));
  if (missing.length) return reply(missing.map((k) => data.ask[k]).join(' '));
  return reply(`Order ${facts.order}. ${data.done[desk]}`);
}

function packet(messages, call, way) {
  if (way === 'everything') return [...messages];
  const last = messages.filter((m) => m.role === 'user' && typeof m.content === 'string').at(-1);
  if (way === 'last message') return [last];
  const note = Object.entries(call.input).map(([k, v]) => `${k}: ${v}`).join('\n');
  return [user(`Note from the last desk:\n${note}\n\nThe customer's last message: ${last.content}`)];
}

/** A whole conversation. events: what happened, in order, for the page and the flow. */
export function play(data, lines, way, noWayBack = false, limit = 8) {
  const s = { active: 'triage', messages: [], packet: [], since: 0, path: ['triage'], calls: [], replies: [], events: [] };
  for (const line of lines) {
    s.messages.push(user(line));
    s.events.push({ kind: 'customer', desk: s.active, text: line });
    let answer = null;
    for (let k = 0; k < limit; k += 1) {
      if (s.active === 'a person') { answer = 'A colleague is reading this now.'; break; }
      const view = [...s.packet, ...s.messages.slice(s.since)];
      s.calls.push({ desk: s.active, view });
      const r = standIn(data, s.active, view, s.messages.length);
      s.messages.push(r);
      if (typeof r.content === 'string') { answer = r.content; break; }
      const [call] = r.content;
      if (call.name === 'find_order') {
        const found = dumps({ order: call.input.order, ...data.record });
        s.messages.push(resultMessage(call, found));
        s.events.push({ kind: 'lookup', desk: s.active, text: found });
        continue;
      }
      let target = call.name.slice('transfer_to_'.length);
      if (noWayBack && s.path.includes(target)) target = 'a person';
      s.messages.push(resultMessage(call, `${target} has the conversation now.`));
      s.packet = packet(s.messages, call, way);
      s.since = s.messages.length;
      s.events.push({ kind: 'transfer', desk: s.active, target, text: s.packet.length === 1 ? s.packet[0].content : `${s.packet.length} messages, tool results too`, packet: s.packet });
      s.active = target;
      s.path.push(target);
    }
    s.replies.push([answer, s.active]);
    s.events.push({ kind: answer === null ? 'silence' : 'reply', desk: s.active, text: answer ?? `No answer after ${limit} model calls.` });
  }
  return s;
}

export function askedAgain(data, lines, s) {
  let count = 0;
  s.replies.forEach(([answer, desk], i) => {
    const known = factsIn(data, lines.slice(0, i + 1).join('\n'));
    for (const key of ['order', 'problem', 'tried']) if (desk !== 'triage' && (answer ?? '').includes(data.ask[key]) && key in known) count += 1;
  });
  return count;
}

export function firstRead(data, s) {
  const c = s.calls.find((x) => x.desk !== 'triage');
  if (!c) return [0, 0];
  const text = dumps(c.view);
  return [estimate([data.desks[c.desk], c.view]), Object.values(data.record).filter((p) => text.includes(p)).length];
}

export const linesOf = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean).slice(0, 6);

/* ---------- <desk-line> ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const NAMES = { triage: 'front desk', refunds: 'refund desk', repairs: 'repair desk', delivery: 'delivery desk', 'a person': 'a person' };
const WAYS = ['last message', 'everything', 'note'];

const CSS = `
.part > desk-line { max-width: var(--wide); clear: right; }
desk-line { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
desk-line p { margin: 0; }
desk-line section { padding: var(--box); }
desk-line section + section { border-top: 1px solid var(--line); }
desk-line .dl-label { display: block; margin-bottom: .45rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
desk-line .dl-row { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: 1rem; }
desk-line .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
desk-line textarea { display: block; width: 100%; min-height: 6.5rem; padding: .7rem .85rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--text); font: 400 1rem/1.55 var(--sans); resize: vertical; }
desk-line .dl-two { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 1rem 2rem; }
desk-line ol { list-style: none; margin: 0; padding: 0; }
desk-line li { margin: 0 0 .7rem; overflow-wrap: anywhere; }
desk-line .dl-who { display: block; color: var(--muted); font-size: .8125rem; }
desk-line .dl-move { color: var(--muted); font-size: .9375rem; border-left: 2px solid var(--line); padding-left: .8rem; }
desk-line .dl-none { color: var(--bad); }
desk-line pre { margin: 0; padding: .75rem .9rem; max-height: 19rem; overflow: auto; background: var(--bg); font-size: .8125rem; white-space: pre-wrap; overflow-wrap: anywhere; }
desk-line .dl-sum { margin-top: .9rem; }
@container (max-width: 680px) { desk-line .dl-two { grid-template-columns: minmax(0, 1fr); } }
.fb.dl-lost { stroke: var(--bad); } .ft.dl-lost { fill: var(--bad); }`;

let DATA = null;
async function loadData() {
  const answer = await fetch(new URL('../code/_lib/handoff_desk.py', import.meta.url));
  if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
  return readData(await answer.text());
}

const elementBase = globalThis.HTMLElement ?? class {};
class DeskLine extends elementBase {
  async connectedCallback() {
    if (this.started) return;
    this.started = true;
    try {
      DATA ??= await loadData();
    } catch (e) {
      this.append(h('section', {}, h('p', {}, 'The conversations could not be loaded. Reload the page to try again.')));
      console.warn(e);
      return;
    }
    this.state = { way: 'last message', stop: false };
    this.presses = [];
    this.box = h('textarea', { id: 'desk-line-text', spellcheck: 'false', rows: 4 });
    // The box fires its own `input`; only the one with the finished state may leave this element.
    this.box.addEventListener('input', (e) => { e.stopPropagation(); this.changed(); });
    this.box.addEventListener('change', (e) => e.stopPropagation());
    this.box.value = DATA.talks['broken lid'].join('\n');
    const talks = Object.entries(DATA.talks).map(([name, lines]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.box.value = lines.join('\n'); this.changed(); } }, name);
      b.sync = () => b.setAttribute('aria-pressed', String(this.box.value === lines.join('\n')));
      this.presses.push(b);
      return b;
    });
    const pick = (field, value, label) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, label);
      b.sync = () => b.setAttribute('aria-pressed', String(this.state[field] === value));
      this.presses.push(b);
      return b;
    };
    const group = (label, ...buttons) => h('div', {}, h('span', { class: 'dl-label' }, label), h('div', { class: 'dl-row', role: 'group', 'aria-label': label }, ...buttons));
    this.talk = h('ol', { 'aria-label': 'The conversation' });
    this.readLabel = h('span', { class: 'dl-label' });
    this.read = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'What the new desk reads first' });
    this.sum = h('p', { class: 'dl-sum', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'The customer' }, group('A conversation', ...talks),
        h('label', { class: 'dl-label', for: 'desk-line-text' }, 'What the customer writes, one message per line. The desks know orders from 4000 to 4999 and only a few words.'), this.box),
      h('section', { 'aria-label': 'The handoff' }, group('What goes along', ...WAYS.map((w) => pick('way', w, w === 'note' ? 'a note' : w))),
        group('A desk that had the conversation', pick('stop', false, 'may get it again'), pick('stop', true, 'does not get it again'))),
      h('section', { 'aria-label': 'What happened' }, h('div', { class: 'dl-two' },
        h('div', {}, h('span', { class: 'dl-label' }, 'The conversation'), this.talk),
        h('div', {}, this.readLabel, this.read)), this.sum));
    this.changed();
  }

  get value() { return this.state ? JSON.stringify({ ...this.state, lines: linesOf(this.box.value) }) : undefined; }

  changed() {
    const lines = linesOf(this.box.value);
    const s = play(DATA, lines, this.state.way, this.state.stop);
    this.presses.forEach((b) => b.sync());
    this.talk.replaceChildren(...s.events.map((e) => {
      if (e.kind === 'lookup') return h('li', { class: 'dl-move' }, 'The front desk looks up the order.');
      if (e.kind === 'transfer') return h('li', { class: 'dl-move' }, `The ${NAMES[e.desk]} hands over to ${e.target === 'a person' ? 'a person' : `the ${NAMES[e.target]}`}.`);
      return h('li', { class: e.kind === 'silence' ? 'dl-none' : '' }, h('span', { class: 'dl-who' }, e.kind === 'customer' ? 'customer' : e.kind === 'silence' ? 'nobody' : NAMES[e.desk]), e.text);
    }));
    const first = s.calls.find((c) => c.desk !== 'triage');
    const [tokens, details] = firstRead(DATA, s);
    this.readLabel.textContent = first ? `What the ${NAMES[first.desk]} reads first` : 'What the next desk reads';
    this.read.textContent = first ? first.view.map((m) => (typeof m.content === 'string' ? `${m.role}: ${m.content}`
      : m.content.map((p) => (p.type === 'tool_result' ? `result: ${p.content}` : `${p.name}(${Object.entries(p.input).map(([k, v]) => `${k}: ${v}`).join(', ')})`)).join('\n'))).join('\n\n') : 'Nothing yet. The front desk still has the customer.';
    const again = askedAgain(DATA, lines, s);
    this.sum.textContent = first ? `Asked again: ${again}. First read: about ${tokens} tokens, with ${details} private detail${details === 1 ? '' : 's'}. Handovers: ${s.path.length - 1}.` : 'No handover.';
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: hand-it-over ---------- */

/** Break a text into at most `rows` lines of `width` characters. */
function wrap(text, width, rows) {
  const out = [];
  for (const part of text.split('\n')) {
    let line = '';
    for (const word of part.split(' ')) {
      if (line && `${line} ${word}`.length > width) { out.push(line); line = word; } else line = line ? `${line} ${word}` : word;
    }
    out.push(line);
  }
  const kept = out.filter((l, i) => l || i < out.length - 1).map((l) => cut(l, width));
  return kept.length > rows ? [...kept.slice(0, rows - 1), '…'] : kept;
}

export function handItOver(input, data = DATA) {
  if (!input || !data) throw Object.assign(new Error('Waiting for the box above.'), { notReady: true });
  const { way, stop, lines } = JSON.parse(input);
  if (!lines.length) throw Object.assign(new Error('Write a message for the customer above.'), { notReady: true });
  const s = play(data, lines, way, stop);
  const order = ['triage', ...new Set(s.path.slice(1))];

  const scene = (o) => (layer, api) => {
    const N = api.narrow;
    const n = order.length;
    // desks in a row (two rows on a phone), the customer below, a line from the customer to the active desk
    const spot = (i) => (N ? [i % 2 ? 184 : 10, 12 + Math.floor(i / 2) * 58] : [10 + i * 178, 14]);
    const [w, t] = N ? [166, 44] : [160, 50];
    const rows = N ? Math.ceil(n / 2) : 1;
    order.forEach((desk, i) => {
      const [x, y] = spot(i);
      api.box(`desk-${desk}`, x, y, w, t, NAMES[desk], { on: desk === o.active, dim: desk !== o.active && desk !== o.from, size: 14, k: null, cls: o.lost && desk === o.active ? 'dl-lost' : '' });
    });
    const below = 14 + rows * 58 + (N ? 34 : 46);
    api.box('customer', 10, below, w, t, 'customer', { size: 14, k: null, on: o.kind === 'customer' });
    const [ax, ay] = spot(order.indexOf(o.active));
    const x2 = ax + w / 2, y2 = ay + t + 3;
    api.arrow('line', 10 + w / 2 + (N ? 20 : 0), below - 3, x2 + (N ? 20 : 0), y2, { on: true, dash: o.lost });
    api.text('who', 10 + w + 16, below + t / 2 + 5, N ? '' : `talks to: ${NAMES[o.active]}`, { muted: true, size: 14, k: null });
    const top = below + t + 34;
    api.text('kind', 10, top, o.title, { muted: true, size: 13, k: null });
    wrap(o.text, N ? 42 : 84, 7).forEach((line, i) => api.text(`line-${i}`, 10, top + 24 + i * 20, line, { mono: true, size: 13, k: 'text', cls: o.lost ? 'dl-lost' : '' }));
  };

  const steps = [];
  let calls = 0;
  for (const e of s.events) {
    if (e.kind !== 'customer') calls += e.kind === 'silence' || e.desk === 'a person' ? 0 : 1;
    const base = { active: e.desk, kind: e.kind };
    if (e.kind === 'customer') steps.push({ caption: `The customer writes. The ${NAMES[e.desk]} has the line.`, render: scene({ ...base, title: 'customer', text: e.text }), data: { text: e.text } });
    if (e.kind === 'lookup') steps.push({ caption: 'The front desk looks up the order.', why: 'The result is now part of the history. Will it travel along?', render: scene({ ...base, title: 'result of find_order', text: e.text }), data: { text: e.text } });
    if (e.kind === 'transfer') steps.push({ caption: `The ${NAMES[e.desk]} calls transfer_to_${e.target === 'a person' ? '…' : e.target}. The line moves.`, why: e.target === 'a person' ? 'That desk already had this conversation. A person takes over.' : 'Your code answers the call, switches the desk and fills the packet.',
      render: scene({ ...base, from: e.desk, active: e.target, title: `the packet (${way})`, text: e.text }), data: { text: e.text } });
    if (e.kind === 'reply') steps.push({ caption: `The ${NAMES[e.desk]} answers the customer.`, why: e.desk !== 'triage' && e.text.includes('?') ? 'It asks for what it did not find in its messages.' : '', render: scene({ ...base, title: NAMES[e.desk], text: e.text }), data: { text: e.text } });
    if (e.kind === 'silence') steps.push({ caption: 'The limit stops the loop. The customer has read nothing.', why: 'Each desk followed its own instructions.', render: scene({ ...base, lost: true, title: 'nobody', text: e.text }), data: { text: e.text } });
  }
  const again = askedAgain(data, lines, s);
  const handovers = s.path.length - 1;
  steps.push({ caption: handovers ? `Handovers: ${handovers}.` : 'The front desk still has this customer.', render: scene({ active: s.active, kind: 'end', title: 'the path', text: s.path.map((d) => NAMES[d]).join(' > ') }), data: { path: s.path },
    ask: { q: 'How many questions did the later desks ask that the customer had already answered?', kind: 'number', accept: again, reveal: again ? `${again}. The desk was not told, so it could not know.` : '0.' } });
  return { height: 340, steps, calls };
}

if (globalThis.document) {
  if (!document.getElementById('desk-line-css')) document.head.append(h('style', { id: 'desk-line-css' }, CSS));
  if (!customElements.get('desk-line')) customElements.define('desk-line', DeskLine);
  window.LA.flows.register('hand-it-over', handItOver);
}
