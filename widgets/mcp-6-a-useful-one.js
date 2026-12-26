// "MCP 6: a useful server" lesson: the <notes-server> and the flow "inside-the-server".
// The reader plays the model. The logic is in notes-logic.js, a port of code/_lib/notes_desk.py. No model runs.
import { LIMIT, PAGE, makeDesk, mark, readNotes, tokens, unseal } from './notes-logic.js';
import { h, cut } from './handbook-search.js';

const SERVERS = {
  thin: { label: 'Thin server', tools: { list_notes: [], get_note: ['note'] } },
  useful: { label: 'Useful server', tools: { search_notes: ['query', 'cursor'], read_note: ['note', 'section'] } },
};
const QUESTIONS = ['By what time must I report that I am ill?', 'How quickly must I acknowledge a page?', 'How soon must the first update of a SEV2 be posted?', 'Which notes mention the depot?'];
const START = { note: 'on-call', section: '', query: 'depot', cursor: '' };
const n = (x) => x.toLocaleString('en-US');

let desk = null;
const reading = (async () => {
  const [short, long] = await Promise.all(['handbook.py', 'handbook_long.py'].map(async (file) => {
    const r = await fetch(new URL(`../code/_lib/${file}`, import.meta.url));
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  }));
  desk = makeDesk(readNotes(short, long));
})();
reading.catch(() => {});          // the element shows the message

const CSS = `
.part > notes-server { max-width: var(--wide); clear: right; }
notes-server { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
notes-server p { margin: 0; }
notes-server section { padding: var(--box); min-width: 0; }
notes-server section + section { border-top: 1px solid var(--line); }
.part notes-server h4 { margin: 0 0 .5rem; }
notes-server .ns-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
notes-server .ns-row { display: flex; flex-wrap: wrap; gap: .5rem; margin: .75rem 0; }
notes-server .btn[aria-pressed=true] { border-color: var(--text); }
notes-server .ns-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .75rem 1rem; margin: .25rem 0 1rem; }
notes-server label { display: block; margin-bottom: .3rem; color: var(--muted); font-size: .875rem; }
notes-server :is(input, select) { width: 100%; min-width: 0; margin: 0; }
notes-server pre { margin: .5rem 0 0; max-height: 17rem; overflow: auto; background: var(--bg); white-space: pre-wrap; overflow-wrap: anywhere; }
notes-server ol { margin: .5rem 0 0; padding-left: 1.4rem; line-height: 1.6; overflow-wrap: anywhere; }
notes-server .bad { color: var(--bad); }
@container (max-width: 560px) { notes-server .ns-form { grid-template-columns: minmax(0, 1fr); } }
.fb.ns-err { stroke: var(--bad); } .ft.ns-err { fill: var(--bad); }
.ns-cell { fill: none; stroke: var(--line); } .ns-cell.found { stroke: var(--text); } .ns-cell.shown { fill: var(--text); stroke: var(--text); }
.ns-track { fill: none; stroke: var(--line); } .ns-fill { fill: var(--muted); } .ns-fill.over { fill: var(--bad); } .ns-limit { stroke: var(--text); stroke-dasharray: 4 3; }`;
if (!document.getElementById('notes-server-css')) document.head.append(h('style', { id: 'notes-server-css' }, CSS));

class NotesServer extends HTMLElement {
  connectedCallback() {
    if (this.form) return;
    this.uid = `ns-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.kept = { ...START };
    this.log = [];
    this.ask = h('select', { id: `${this.uid}-q`, onchange: () => this.clear() }, ...QUESTIONS.map((q) => h('option', { value: q }, q)));
    this.ask.value = QUESTIONS[3];
    this.serverButtons = Object.entries(SERVERS).map(([key, s]) => h('button', { type: 'button', class: 'btn', 'data-key': key, onclick: () => this.choose(key) }, s.label));
    this.toolButtons = h('div', { class: 'ns-row', role: 'group', 'aria-label': 'Which tool' });
    this.form = h('div', { class: 'ns-form' });
    this.callButton = h('button', { type: 'button', class: 'btn primary', onclick: () => this.send() }, 'Call the tool');
    this.nextButton = h('button', { type: 'button', class: 'btn', onclick: () => this.follow() }, 'Next page');
    this.state = h('p', { role: 'status', style: 'line-height:1.5' }, 'Reading the notes…');
    this.answer = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'What the model reads' });
    this.history = h('ol', {});
    this.total = h('p', { style: 'line-height:1.5' });
    this.results = h('section', { 'aria-label': 'All calls' }, h('h4', {}, 'So far'), this.total, this.history,
      h('div', { class: 'ns-row' }, h('button', { type: 'button', class: 'btn', onclick: () => this.clear() }, 'Start again')));
    this.append(
      h('section', { 'aria-label': 'You are the model' },
        h('label', { for: this.ask.id }, 'The question you have to answer'), this.ask,
        h('div', { class: 'ns-row', role: 'group', 'aria-label': 'Which server' }, ...this.serverButtons), this.toolButtons, this.form,
        h('div', { class: 'ns-row', style: 'margin-bottom:0' }, this.callButton, this.nextButton)),
      h('section', { 'aria-label': 'The result' }, h('h4', {}, 'What the model reads'), this.state, this.answer), this.results);
    this.choose('useful');
    this.callButton.disabled = true;
    reading.then(() => { this.callButton.disabled = false; this.clear(); }, () => {
      this.state.textContent = 'The notes could not be read. Reload the page to try again.';
      this.state.className = 'bad';
    });
  }

  get value() { return this.sent ? JSON.stringify(this.sent) : undefined; }

  choose(server) {
    this.server = server;
    for (const b of this.serverButtons) b.setAttribute('aria-pressed', String(b.dataset.key === server));
    this.toolButtons.replaceChildren(...Object.keys(SERVERS[server].tools).map((tool) => h('button', { type: 'button', class: 'btn', 'data-key': tool, onclick: () => this.pick(tool) }, h('code', {}, tool))));
    this.pick(Object.keys(SERVERS[server].tools)[0]);
    this.clear();
  }

  pick(tool) {
    this.tool = tool;
    for (const b of this.toolButtons.children) b.setAttribute('aria-pressed', String(b.dataset.key === tool));
    this.form.replaceChildren(...SERVERS[this.server].tools[tool].map((name) => {
      const id = `${this.uid}-${name}`;
      const optional = name === 'cursor' || name === 'section';
      return h('div', {}, h('label', { for: id }, optional ? `${name} (may stay empty)` : name),
        h('input', { id, type: 'text', value: this.kept[name], 'data-name': name, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off',
          oninput: (e) => { this.kept[name] = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter' && desk) this.send(); } }));
    }));
    this.form.hidden = !this.form.children.length;
  }

  clear() {
    this.log = [];
    this.kept.cursor = '';
    const field = this.form.querySelector('[data-name=cursor]');
    if (field) field.value = '';
    this.answer.hidden = this.nextButton.hidden = this.results.hidden = true;
    this.state.className = 'ns-note';
    if (desk) this.state.textContent = 'Nothing yet. Choose a tool and call it.';
  }

  follow() {
    this.kept.cursor = this.next;
    this.pick('search_notes');
    this.send();
  }

  send() {
    const args = {};
    for (const name of SERVERS[this.server].tools[this.tool]) {
      const value = this.kept[name].trim();
      if (value || name === 'note' || name === 'query') args[name] = value;
    }
    const { failed, text } = desk.call(this.tool, args);
    this.sent = { tool: this.tool, args };
    this.log.push({ tool: this.tool, args, failed, cost: tokens(text) });
    this.next = !failed && this.tool === 'search_notes' ? JSON.parse(text).next_cursor : null;
    this.nextButton.hidden = !this.next;
    this.answer.hidden = this.results.hidden = false;
    this.answer.textContent = text;
    this.answer.scrollTop = 0;
    this.state.className = failed ? 'bad' : '';
    this.state.textContent = `${failed ? 'An error that the model may read' : 'A result'}, ${n(tokens(text))} tokens.`;
    const sum = this.log.reduce((s, x) => s + x.cost, 0);
    this.total.textContent = `${this.log.length} ${this.log.length === 1 ? 'call' : 'calls'}, ${n(sum)} tokens of results in the window.`;
    this.history.replaceChildren(...this.log.map((x) => h('li', { class: x.failed ? 'bad' : null },
      `${x.tool}(${Object.entries(x.args).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(', ')}): ${n(x.cost)}`)));
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: inside-the-server ---------- */

function insideTheServer(input) {
  if (!input || !desk) throw Object.assign(new Error('Call a tool above first.'), { notReady: true });
  const { tool, args } = JSON.parse(input);
  const { failed, text } = desk.call(tool, args);
  const useful = tool === 'search_notes' || tool === 'read_note';
  const shownArgs = Object.entries(args).map(([k, v]) => `${k}: ${v || '(empty)'}`).join(' · ') || 'no arguments';

  /* What the call touches: which of the 42 sections match, and which of them go into the answer. */
  let found = [];
  let shown = [];
  let door = 'The arguments are fine.';
  const passed = !failed;
  if (tool === 'list_notes') { found = []; shown = []; door = 'There is nothing to check.'; }
  else if (tool === 'search_notes') {
    const all = desk.find(args.query).map((r) => r.i);
    const at = passed && args.cursor ? Number(unseal(args.cursor).split(':')[0]) : 0;
    if (passed) { found = all; shown = all.slice(at, at + PAGE); }
    door = !args.cursor ? 'No cursor, so this is page 1.' : passed ? 'The cursor was made for these words.' : 'The cursor does not fit.';
  } else if (passed) {
    found = desk.ROWS.flatMap((r, i) => (r.note === args.note ? [i] : []));
    shown = tool === 'get_note' || !args.section ? (text.startsWith('This note is long') ? [] : found) : found.filter((i) => desk.ROWS[i].heading === args.section);
    door = args.section ? 'The note exists, and so does the section.' : 'The note exists.';
  } else door = Object.hasOwn(desk.NOTES, args.note) ? 'The note has no such section.' : 'There is no such note.';

  const grid = (layer, api, mode) => {
    const cols = api.narrow ? 14 : 21;
    const size = api.narrow ? 18 : 24;
    const gap = api.narrow ? 6 : 8;
    const x0 = (api.W - cols * (size + gap) + gap) / 2;
    desk.ROWS.forEach((_, i) => {
      const kind = mode > 1 && shown.includes(i) ? ' shown' : mode > 0 && found.includes(i) ? ' found' : '';
      api.h('rect', { 'data-id': `cell-${i}`, x: x0 + (i % cols) * (size + gap), y: 92 + Math.floor(i / cols) * (size + gap), width: size, height: size, rx: 4, class: `ns-cell${kind}` });
    });
  };
  const top = (api, on) => api.box('call', api.narrow ? 10 : 110, 8, api.narrow ? 340 : 500, 54, tool, { sub: cut(shownArgs, api.narrow ? 42 : 64), mono: true, size: 15, on });
  const under = (api) => (api.narrow ? 180 : 168);
  const bar = (api) => {
    const y = under(api) + 34;
    const [x, w] = api.narrow ? [10, 340] : [110, 500];
    const scale = Math.max(text.length, LIMIT) * 1.05;
    api.text('weight', api.W / 2, y - 12, `${n(text.length)} characters`, { k: 'result', anchor: 'middle' });
    api.h('rect', { 'data-id': 'track', x, y, width: w, height: 16, rx: 3, class: 'ns-track' });
    api.h('rect', { 'data-id': 'fill', x, y, width: Math.max(3, (w * text.length) / scale), height: 16, rx: 3, class: `ns-fill${text.length > LIMIT ? ' over' : ''}` });
    if (useful) {
      const lx = x + (w * LIMIT) / scale;
      api.h('line', { 'data-id': 'limit', x1: lx, x2: lx, y1: y - 6, y2: y + 22, class: 'ns-limit' });
      api.text('limit-text', lx - 4, y + 40, `limit ${n(LIMIT)}`, { anchor: 'end', muted: true, size: 13 });
    }
  };
  const back = (api) => api.box('back', api.narrow ? 10 : 110, under(api) + 84, api.narrow ? 340 : 500, 54, failed ? 'the reason, for the model' : `${n(tokens(text))} tokens, for the model`,
    { sub: cut(text.replace(/\s+/g, ' '), api.narrow ? 44 : 66), size: 15, on: !failed, cls: failed ? 'ns-err' : '', k: 'result' });

  const call = { name: tool, arguments: args };
  const steps = [
    { caption: `The model calls ${tool}.`, why: 'The squares are the 42 sections of all 27 notes.', render: (l, api) => { top(api, true); grid(l, api, 0); }, data: { call } },
    { caption: door, why: tool === 'search_notes' && args.cursor && passed ? `It holds ${unseal(args.cursor)}: a position, and a checksum of "${args.query}". The server had to remember nothing.` : failed ? 'The work does not start. The model gets a sentence that says what to do.' : undefined,
      render: (l, api) => { top(api, true); grid(l, api, 0); if (failed) back(api); }, data: failed ? { call, result: text } : { call },
      ask: tool === 'search_notes' && args.cursor ? { q: 'Will the server accept this cursor?', choices: ['yes', 'no'], accept: passed ? 'yes' : 'no', reveal: passed ? 'It was made for the same words.' : 'It is broken, or it was made for other words.' } : undefined },
  ];
  if (!failed) {
    if (tool === 'list_notes') steps.push({ caption: 'It returns the id, the title and the date of every note.', why: 'No text. The model has to guess from the titles which note to open.', render: (l, api) => { top(api); grid(l, api, 0); }, data: { notes: Object.keys(desk.NOTES).length } });
    else {
      const what = tool === 'search_notes' ? `${found.length} ${found.length === 1 ? 'section matches' : 'sections match'}.` : `The note has ${found.length} ${found.length === 1 ? 'section' : 'sections'}.`;
      steps.push({ caption: what, render: (l, api) => { top(api); grid(l, api, 1); }, data: { sections: found.map((i) => `${desk.ROWS[i].note}: ${desk.ROWS[i].heading}`) } });
      steps.push({ caption: !shown.length ? (tool === 'search_notes' ? 'So the answer is an empty list, with total 0.' : 'It is long, so only the names of the sections go out.') : tool === 'search_notes' ? `${shown.length} of them go out, each cut to a short piece.` : shown.length === found.length ? 'All of it goes out.' : 'One of them goes out.',
        render: (l, api) => { top(api); grid(l, api, 2); }, data: { sent: shown.map((i) => `${desk.ROWS[i].note}: ${desk.ROWS[i].heading}`) } });
    }
    steps.push({ caption: useful ? 'Every result is weighed before it leaves.' : 'Nobody weighs it.', why: useful ? 'Over the limit, the model would get an error that asks for less.' : text.length > LIMIT ? `The useful server's limit is ${n(LIMIT)} characters. This is over it.` : 'This one is small. The server does not know that.',
      render: (l, api) => { top(api); grid(l, api, 2); bar(api); }, data: { result: text } });
    steps.push({ caption: `${n(tokens(text))} tokens enter the window.`, why: 'They are sent again with every later request of this conversation.', render: (l, api) => { top(api); grid(l, api, 2); bar(api); back(api); }, data: { result: text } });
  } else steps.push({ caption: `${n(tokens(text))} tokens enter the window, marked as an error.`, why: 'A sentence that names the next step costs little.', render: (l, api) => { top(api); grid(l, api, 0); back(api); }, data: { result: text, checksum: args.query ? mark(args.query) : '' } });
  return { height: 320, steps };
}

if (!customElements.get('notes-server')) customElements.define('notes-server', NotesServer);
window.LA.flows.register('inside-the-server', insideTheServer);
