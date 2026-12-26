// "MCP 9: when not to use MCP" lesson: the <four-ways> and the flow "way-of-a-question".
// COSTS, LATE, PIECES and the rules are copied from code/_lib/oncall_ways.py, where they are measured on real texts.
// If that file changes, change this copy too. No model runs.

export const COSTS = {
  function: { standing: 65, first: 0, each: 20, extra: 0 },
  command: { standing: 21, first: 0, each: 30, extra: 0 },
  skill: { standing: 29, first: 136, each: 30, extra: 1 },
  mcp: { standing: 65, first: 0, each: 20, extra: 0 },
};
const SEARCH = 56;                                                    // the definition of the search tool
export const late = (n) => ({ standing: SEARCH + Math.ceil((8 * n - 1) / 4), first: 79, each: 20, extra: 1 });   // names only: "on_call", one per line

export function bill(cost, requests, uses, capabilities = 1) {
  let [total, added] = [0, 0];
  for (let i = 0; i < requests; i++) {
    total += cost.standing * capabilities + added;
    if (i === 0 && uses) added += cost.first;
    if (i < uses) added += cost.each;
  }
  return total;
}

const NAMES = { function: 'Function', command: 'Command', skill: 'Skill', mcp: 'MCP server' };
export const PIECES = {
  function: ['on_call', 'an entry in the tool table of your app'],
  command: ['on_call', 'the command around it', 'an installed copy on each machine', 'a line in the instructions'],
  skill: ['on_call', 'the command around it', 'an installed copy on each machine', 'SKILL.md, in each app'],
  mcp: ['on_call', 'the server around it', 'an installed copy on each machine, or a host for it', 'a second process that must be running', 'an entry in the settings of each app', 'a protocol version that both sides speak'],
};
export const HOSTS = {
  'your own support bot': { model: true, own_code: true, shell: false, skills: false, mcp: false },
  'a coding agent on a laptop': { model: true, own_code: false, shell: true, skills: true, mcp: true },
  'a chat app you bought': { model: true, own_code: false, shell: false, skills: false, mcp: true },
  'a nightly script': { model: false, own_code: true, shell: true, skills: false, mcp: false },
};
/** Why this way does not work here, or null when it does. */
export function missing(way, host) {
  if (way === 'function') return host.own_code ? null : 'You cannot change this app.';
  if (way === 'command') return host.shell ? null : 'There is no shell here.';
  if (way === 'mcp') return host.mcp ? null : 'This app speaks no MCP.';
  if (!host.model) return 'There is no model that could read a skill.';
  if (!host.shell) return 'There is no shell here.';
  return host.skills ? null : 'This app loads no skills.';
}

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
const num = (x) => x.toLocaleString('en-US');

const CSS = `
.part > four-ways { max-width: var(--wide); clear: right; }
four-ways { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
four-ways p { margin: 0; line-height: 1.5; }
four-ways section { padding: var(--box); min-width: 0; }
four-ways section + section { border-top: 1px solid var(--line); }
four-ways .fw-form { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .9rem 1.25rem; }
four-ways label { display: block; margin-bottom: .3rem; color: var(--muted); font-size: .875rem; }
four-ways :is(select, input[type=range]) { width: 100%; min-width: 0; margin: 0; }
four-ways .fw-check { display: flex; gap: .5rem; align-items: center; margin: .9rem 0 0; color: var(--text); }
four-ways .fw-check input { flex: none; }
four-ways .fw-way { display: grid; grid-template-columns: 8.5rem minmax(0, 1fr) 6rem; gap: .25rem 1rem; align-items: center; padding: .7rem 0; }
four-ways .fw-way + .fw-way { border-top: 1px solid var(--line); }
four-ways .fw-way .btn { width: 100%; }
four-ways .btn[aria-pressed=true] { border-color: var(--text); }
four-ways .fw-bar { height: 10px; border: 1px solid var(--line); border-radius: 3px; overflow: hidden; }
four-ways .fw-bar i { display: block; height: 100%; background: var(--muted); }
four-ways .fw-sum { text-align: right; font-variant-numeric: tabular-nums; }
four-ways .fw-note { grid-column: 2 / -1; color: var(--muted); font-size: .875rem; }
four-ways .fw-note.bad { color: var(--bad); }
@container (max-width: 560px) {
  four-ways .fw-form { grid-template-columns: minmax(0, 1fr); }
  four-ways .fw-way { grid-template-columns: minmax(0, 1fr) 6rem; }
  four-ways .fw-bar, four-ways .fw-note { grid-column: 1 / -1; }
}
.fb.fw-err { stroke: var(--bad); } .ft.fw-err { fill: var(--bad); }`;
if (!document.getElementById('four-ways-css')) document.head.append(h('style', { id: 'four-ways-css' }, CSS));

class FourWays extends HTMLElement {
  connectedCallback() {
    if (this.rows) return;
    const uid = `fw-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.way = 'mcp';
    this.host = h('select', { id: `${uid}-host`, onchange: () => this.show(true) }, ...Object.keys(HOSTS).map((name) => h('option', { value: name }, name)));
    this.host.value = 'a coding agent on a laptop';
    const range = (key, min, max, value) => {
      const input = h('input', { type: 'range', id: `${uid}-${key}`, min, max, value, oninput: () => this.show(false) });
      const label = h('label', { for: input.id });
      return { input, label, box: h('div', {}, label, input) };
    };
    this.many = range('many', 1, 30, 1);
    this.uses = range('uses', 0, 20, 1);
    this.requests = range('requests', 1, 40, 20);
    this.search = h('input', { type: 'checkbox', id: `${uid}-search`, onchange: () => this.show(false) });
    this.rows = Object.keys(NAMES).map((way) => {
      const fill = h('i', {});
      const row = { way, fill, sum: h('span', { class: 'fw-sum' }), note: h('p', { class: 'fw-note' }),
        button: h('button', { type: 'button', class: 'btn', onclick: () => { this.way = way; this.show(true); } }, NAMES[way]) };
      row.box = h('div', { class: 'fw-way' }, row.button, h('div', { class: 'fw-bar', 'aria-hidden': 'true' }, fill), row.sum, row.note);
      return row;
    });
    this.verdict = h('p', { role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Your situation' },
        h('div', { class: 'fw-form' }, h('div', {}, h('label', { for: this.host.id }, 'Who needs the answer?'), this.host), this.many.box, this.requests.box, this.uses.box),
        h('label', { class: 'fw-check', for: this.search.id }, this.search, 'The app shows MCP tools by name only, and loads a definition when it is needed (tool search)')),
      h('section', { 'aria-label': 'Four ways' }, ...this.rows.map((r) => r.box)),
      h('section', { 'aria-label': 'Result' }, this.verdict));
    this.show(false);
  }

  get value() { return this.host ? JSON.stringify({ way: this.way, host: this.host.value }) : undefined; }

  show(tell) {
    const [many, uses, requests] = [this.many, this.uses, this.requests].map((r) => Number(r.input.value));
    this.many.label.textContent = `Capabilities offered like this one: ${many}`;
    this.requests.label.textContent = `Requests in the session: ${requests}`;
    this.uses.label.textContent = `Requests that use it: ${Math.min(uses, requests)}`;
    const host = HOSTS[this.host.value];
    const sums = Object.fromEntries(this.rows.map(({ way }) => [way, way === 'mcp' && this.search.checked ? bill(late(many), requests, uses) : bill(COSTS[way], requests, uses, many)]));
    const most = Math.max(...Object.values(sums));
    for (const { way, fill, sum, note, button } of this.rows) {
      const why = missing(way, host);
      button.setAttribute('aria-pressed', String(way === this.way));
      fill.style.width = why || !host.model ? '0' : `${(100 * sums[way]) / most}%`;
      sum.textContent = why ? 'not here' : host.model ? num(sums[way]) : 'no tokens';
      note.className = why ? 'fw-note bad' : 'fw-note';
      note.textContent = why ?? `${PIECES[way].length} pieces: ${PIECES[way].join(' · ')}`;
    }
    const open = this.rows.filter((r) => !missing(r.way, host)).map((r) => r.way);
    const cheap = open.filter((w) => sums[w] === Math.min(...open.map((x) => sums[x])));
    const few = open.filter((w) => PIECES[w].length === Math.min(...open.map((x) => PIECES[x].length)));
    const list = (ways) => ways.map((w) => NAMES[w]).join(' and ');
    this.verdict.textContent = `${open.length} of 4 ways work here. Fewest pieces: ${list(few)}.${host.model ? ` Fewest tokens: ${list(cheap)}.` : ' No model reads anything, so tokens do not count.'}`;
    if (tell) this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: way-of-a-question ---------- */

const STOPS = {
  function: [['app', 'your code', 'It looks the name up in its own table.', 'Your tests can call this directly.']],
  command: [['app', 'runs a tool', 'The model asks for its shell tool, with "oncall checkout 2026-12-26".', 'The model writes the text. It can write any other command too.'],
    ['shell', 'any command', 'The shell looks for a program called oncall.', 'It must be installed here, in a version that fits the instructions.'],
    ['oncall', 'words to call', 'The program turns two words into a function call.', 'If they are wrong: exit code 2, and the reason on stderr.']],
  skill: [['SKILL.md', 'instructions', 'The model asks for the skill, and the app loads the text.', 'One request more, before anything has happened.'],
    ['app', 'runs a tool', 'Now the model asks for the shell, as the skill says.', 'It follows the text. Nothing forces it to.'],
    ['shell', 'any command', 'The shell looks for a program called oncall.', 'It must be installed here.'],
    ['oncall', 'words to call', 'The program turns two words into a function call.', 'If they are wrong: exit code 2, and the reason on stderr.']],
  mcp: [['app', 'MCP client', 'The app finds the server that offers on_call, and writes a tools/call message.', 'The settings of this app must name the server.'],
    ['server', '2nd process', 'The server reads the message and checks the arguments.', 'It must be running, and both sides must speak the same version.']],
};

function wayOfAQuestion(input) {
  if (!input) throw Object.assign(new Error('Choose a way above first.'), { notReady: true });
  const { way, host: name } = JSON.parse(input);
  const host = HOSTS[name];
  const why = missing(way, host);
  const start = host.model ? ['model', 'asks'] : ['script', 'no model'];
  const middle = !host.model && !why ? (way === 'function' ? [] : STOPS[way].slice(1)) : STOPS[way];
  const stops = [start, ...middle, ['on_call', 'the function']];
  const n = stops.length;
  const at = (api, i) => (api.narrow ? { x: 70, y: 8 + i * 74, w: 220, h: 50 } : { x: 10 + i * ((700 + 22) / n), y: 44, w: 700 / n - 22 + 22 / n, h: 60 });
  const scene = (upto, back) => (layer, api) => {
    stops.forEach(([label, sub], i) => {
      const s = at(api, i);
      api.box(`stop-${i}`, s.x, s.y, s.w, s.h, label, { sub, size: 15, dim: i > upto, on: back ? i === 0 : i === upto, k: null });
      if (i && i <= upto) {
        const b = at(api, i - 1);
        if (api.narrow) api.arrow(`go-${i}`, 180, b.y + b.h + 3, 180, s.y - 3, { on: i === upto && !back });
        else api.arrow(`go-${i}`, b.x + b.w + 2, s.y + s.h / 2, s.x - 2, s.y + s.h / 2, { on: i === upto && !back });
      }
    });
    if (back) api.text('answer', api.narrow ? 180 : 360, api.narrow ? 8 + n * 74 + 14 : 150, 'Ana', { size: 20, on: true, anchor: 'middle', k: null });
  };
  if (why) {
    return { height: 170, steps: [
      { caption: `${NAMES[way]}, in ${name}.`, render: scene(0), data: { way, host: name } },
      { caption: 'It does not get far.', why, data: { missing: why }, render: (layer, api) => {
        scene(0)(layer, api);
        api.text('stop', api.narrow ? 180 : 360, api.narrow ? 8 + n * 74 + 14 : 150, why, { anchor: 'middle', cls: 'fw-err', k: null });
      } },
    ] };
  }
  return { height: 180, steps: [
    { caption: host.model ? 'The user asks: who is on call for checkout on 26 December?' : 'A script needs the engineer for checkout on 26 December.', why: host.model ? `The model knows this way from ${COSTS[way].standing} tokens in its window.` : 'No model is needed for a question with a fixed form.', render: scene(0), data: { way, host: name } },
    ...middle.map(([label, sub, caption, more], i) => ({ caption: host.model ? caption : caption.replace('The model', 'The script'), why: more, render: scene(i + 1), data: { place: `${label}: ${sub}` } })),
    { caption: 'The same function runs, whatever the way.', why: 'Everything before it was transport.', render: scene(n - 1), data: { call: 'on_call("checkout", "2026-12-26")' } },
    { caption: `"Ana" goes back through ${middle.length} ${middle.length === 1 ? 'place' : 'places'}.`, why: 'Each of them can break on its own.', render: scene(n - 1, true), data: { answer: 'Ana', between: middle.map(([label]) => label) },
      ask: { q: 'How many places did the question pass between the start and the function?', kind: 'number', accept: middle.length, reveal: middle.length ? `${middle.length}: ${middle.map(([label]) => label).join(', ')}.` : 'None. The script calls the function.' } },
  ] };
}

if (!customElements.get('four-ways')) customElements.define('four-ways', FourWays);
window.LA.flows.register('way-of-a-question', wayOfAQuestion);
