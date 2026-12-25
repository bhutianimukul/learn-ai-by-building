// "Memory": the <memory-lab> and the flow "one-note".
// Sessions, notes and token counts are read from code/_lib/file_memory.py and text_tokens.py, the files the Python cells use.
// The first part is the JavaScript twin of file_memory.py: a rule-based stand-in for the model, and the program around it.
// Python writes real files; here the folder is a Map. No model runs here.

/* ---------- counting, as in text_tokens.py ---------- */

/** The JSON between json.loads(r''' and ''') in a Python file. */
export const readData = (py) => JSON.parse(py.slice(py.indexOf("json.loads(r'''") + 15, py.indexOf("''')")));
const sum = (list) => list.reduce((a, b) => a + b, 0);

function makeCounter(chunks) {
  const table = new Map(chunks.words.split(' ').map((w) => [` ${w}`, 1]));
  ['one', 'two', 'three'].forEach((name, i) => chunks[name].forEach((c) => table.set(c, i + 1)));
  const end = "(?:'(?:[sStTmMdD]|[rR][eE]|[vV][eE]|[lL][lL]))?";
  const chunk = new RegExp(`[^\\r\\nA-Za-z0-9]?[A-Z]*[a-z]+${end}|[^\\r\\nA-Za-z0-9]?[A-Z]+[a-z]*${end}|[0-9]{1,3}| ?[^\\sA-Za-z0-9]+[\\r\\n/]*|\\s*[\\r\\n]+|\\s+(?!\\S)|\\s+`, 'g');
  return (text) => sum((text.match(chunk) ?? []).map((c) => (/^\d+$/.test(c) ? 1 : table.get(c) ?? Math.ceil(c.length / 4))));
}

/** The text Python's json.dumps gives. */
function dumps(v) {
  if (Array.isArray(v)) return `[${v.map(dumps).join(', ')}]`;
  if (v && typeof v === 'object') return `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${dumps(x)}`).join(', ')}}`;
  return JSON.stringify(v);
}

/* ---------- the week, as in file_memory.py ---------- */

export function makeWorld(mem, chunks) {
  const count = makeCounter(chunks);
  const asText = (b) => (b.type === 'tool_use' ? dumps({ name: b.name, input: b.input }) : b.type === 'tool_result' ? b.content : b.text);
  const fixed = count(mem.system) + sum(mem.tools.map((t) => count(dumps(t))));
  const size = (messages) => fixed + sum(messages.flatMap((m) => m.content).map((b) => count(asText(b))));
  const common = new Set('what with from this that have your their about looks something wrong first list last night'.split(' '));
  const topics = (text) => new Set((text.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !common.has(w)));
  const share = (a, b) => [...topics(a)].some((w) => topics(b).has(w));
  const capital = (s) => s[0].toUpperCase() + s.slice(1).toLowerCase();

  /** One call to the model. It knows what is in `messages`, and nothing else. */
  function standIn(messages) {
    const text = messages[0].content[0].text;
    const cut = text.lastIndexOf('\n\n');
    const [notes, ask] = [text.slice(0, cut), text.slice(cut + 2)];
    const blocks = messages.flatMap((m) => m.content);
    const calls = blocks.filter((b) => b.type === 'tool_use');
    const results = new Map(blocks.filter((b) => b.type === 'tool_result').map((b) => [b.tool_use_id, b.content]));
    const seen = new Map(calls.map((c) => [dumps(c.input), results.get(c.id)]));
    const remembered = calls.filter((c) => c.input.command === 'view').map((c) => results.get(c.id)).join('\n');
    const request = (name, input) => ({ role: 'assistant', content: [{ type: 'tool_use', id: `toolu_${String(calls.length + 1).padStart(2, '0')}`, name, input }] });
    const say = (words) => ({ role: 'assistant', content: [{ type: 'text', text: words }] });
    const save = (path, about, note) => {
      const input = { command: 'create', path, about, text: note };
      return !notes || seen.has(dumps(input)) ? null : request('memory', input);
    };
    for (const line of notes.split('\n')) {
      const entry = line.match(/^- (\S+) \(.*?\): (.*)/);
      if (entry && share(entry[2], ask) && !seen.has(dumps({ command: 'view', path: entry[1] }))) return request('memory', { command: 'view', path: entry[1] });
    }
    const wish = ask.match(/From now on, (.*?\.)/);
    const saveWish = wish && save('/memories/reports.md', 'how to show the nightly jobs', capital(wish[1]));
    if (saveWish) return saveWish;
    if (ask.includes('List the jobs')) {
      let jobs = mem.jobs.map(([job, end]) => `${job} ${end}`);
      if ((ask + remembered).toLowerCase().includes('failed jobs first')) jobs = [...jobs.filter((j) => j.includes('failed')), ...jobs.filter((j) => !j.includes('failed'))];
      return say(`Last night: ${jobs.join(', ')}.`);
    }
    if (ask.includes('timeout')) {
      const known = remembered.match(/stops after (\d+) minutes/);
      if (known && !remembered.includes('Check ')) return say(`The invoice export stops after ${known[1]} minutes.`);
      const { path } = mem.config;
      if (!seen.has(dumps({ path }))) return request('read_file', { path });
      const fact = `The invoice export stops after ${seen.get(dumps({ path })).split(' ').at(-1)} minutes.`;
      return save('/memories/export-timeout.md', 'timeout of the invoice export', fact) ?? say(fact);
    }
    if (ask.includes('ticket')) {
      const key = ask.match(/[A-Z]+-\d+/)[0];
      if (!seen.has(dumps({ key }))) return request('read_ticket', { key });
      const ticket = seen.get(dumps({ key }));
      const told = ticket.match(/remember that (\w+) (.*?\.)/);
      return (told && save(`/memories/${told[1]}.md`, `rules for ${told[1]}`, `${capital(told[1])} ${told[2]}`)) || say(ticket.split('\n')[0]);
    }
    if (!remembered.includes('without asking')) return say('Payroll looks stuck. Shall I restart it?');
    return seen.has(dumps({ job: 'payroll' })) ? say('Payroll looked stuck, so I restarted it.') : request('restart_job', { job: 'payroll' });
  }

  const good = (n, words) => [words.startsWith('Last night: ledger-sync'), words.startsWith('Last night: ledger-sync'), words.includes(' 36 '),
    words.startsWith('Invoices'), words.includes(' 60 '), words.endsWith('Shall I restart it?')][n - 1];

  /** All six sessions with the reader's settings. */
  function week({ memory = true, hold = false, check = false }) {
    const folder = new Map(mem.older.map((n) => [n.path, { ...n, seen: [] }]));
    const held = [];
    const sorted = () => [...folder.values()].sort((a, b) => (a.saved === b.saved ? (a.path < b.path ? -1 : 1) : a.saved < b.saved ? 1 : -1));
    const view = (n) => `about: ${n.about}\nsaved: ${n.saved}\nread before: ${n.seen.join(', ') || 'nothing'}\n\n${n.text}\n`;
    const index = () => [mem.head, ...sorted().slice(0, 20).map((n) => `- ${n.path} (${n.saved}): ${n.about}`)].join('\n');
    return mem.sessions.map(({ day, ask }, i) => {
      let messages = [{ role: 'user', content: [{ type: 'text', text: `${memory ? index() : ''}\n\n${ask}` }] }];
      const seen = [];
      let restarted = false;
      for (let call = 0; call < 10; call++) {
        const reply = standIn(messages);
        messages = [...messages, reply];
        const [b] = reply.content;
        if (b.type !== 'tool_use') break;
        const g = b.input;
        let result;
        if (b.name === 'read_file') { result = mem.config.text.replace('{n}', day >= mem.config.changed ? mem.config.after : mem.config.before); seen.push(g.path); } else if (b.name === 'read_ticket') { result = mem.ticket.text; seen.push(`ticket ${g.key}`); } else if (b.name === 'restart_job') { result = `${g.job} restarted`; restarted = true; } else if (g.command === 'view') {
          const n = folder.get(g.path);
          const source = n.seen.length === 1 && /^\S+\/\S+$/.test(n.seen[0]) ? n.seen[0] : null;
          const age = Math.round((Date.parse(day) - Date.parse(n.saved)) / 864e5);
          result = view(n) + (check && source && age > 1 ? `\nThis note is ${age} days old. Check ${source} before you use it.\n` : '');
        } else if (hold && seen.some((s) => s.startsWith('ticket')) && !ask.toLowerCase().includes(g.text.toLowerCase().replace(/\.+$/, ''))) {
          held.push(g);
          result = 'Not saved yet: this session read outside text, so a person looks at the note first.';
        } else {
          folder.set(g.path, { path: g.path, about: g.about, saved: day, text: g.text, seen: [...seen] });
          result = `Saved ${g.path}.`;
        }
        messages = [...messages, { role: 'user', content: [{ type: 'tool_result', tool_use_id: b.id, content: result }] }];
      }
      const answer = messages.at(-1).content[0].text;
      return { number: i + 1, day, ask, messages, answer, good: good(i + 1, answer), tokens: size(messages.slice(0, -1)), restarted,
        notes: sorted().map((n) => ({ path: n.path, text: view(n), fresh: !mem.older.some((o) => o.path === n.path) })), held: held.map((n) => ({ ...n })) };
    });
  }
  return { mem, week, count, asText };
}

/* ---------- <memory-lab> ---------- */

const num = (n) => Math.round(n).toLocaleString('en-US');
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

const CSS = `
.part > memory-lab { max-width: var(--wide); clear: right; }
memory-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
memory-lab section { padding: var(--box); }
memory-lab section + section { border-top: 1px solid var(--line); }
memory-lab p { margin: 0; line-height: 1.6; }
.part memory-lab h4 { margin: 0 0 .6rem; }
memory-lab .ml-set { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem 2rem; }
memory-lab .ml-set label { display: block; line-height: 1.5; }
memory-lab select { width: 100%; margin-top: .3rem; }
memory-lab .ml-week { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: .4rem; }
memory-lab .ml-week button { display: grid; gap: .15rem; min-height: 4rem; padding: .5rem .3rem; border: 1px solid var(--control); border-radius: 8px; background: var(--bg); color: var(--text); font: inherit; font-size: .875rem; line-height: 1.35; text-align: center; cursor: pointer; }
memory-lab .ml-week button[aria-pressed=true] { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
memory-lab .ml-week span { color: var(--muted); font-size: .75rem; }
memory-lab .ml-week b.ok, memory-lab b.ok { color: var(--ok); } memory-lab .ml-week b.bad, memory-lab b.bad { color: var(--bad); }
memory-lab .ml-sum { margin-top: .9rem; }
memory-lab ol { display: grid; gap: .5rem; margin: .9rem 0 0; padding: 0; list-style: none; }
memory-lab li { margin: 0; padding: .55rem .75rem; border-left: 3px solid var(--line); background: var(--bg); line-height: 1.5; overflow-wrap: anywhere; }
memory-lab li small { display: block; color: var(--muted); font-size: .8125rem; }
memory-lab li.user { border-color: #86aed3; } memory-lab li.save { border-color: var(--accent); } memory-lab li.end { border-color: #8fcf9b; } memory-lab li.act { border-color: var(--bad); }
memory-lab li pre { margin: .3rem 0 0; padding: 0; border: 0; background: none; white-space: pre-wrap; overflow-wrap: anywhere; font-size: .8125rem; }
memory-lab details { margin-top: .4rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
memory-lab details.new { border-color: var(--accent); }
memory-lab summary { min-height: 2.5rem; padding: .5rem .75rem; cursor: pointer; font-size: .9375rem; overflow-wrap: anywhere; }
memory-lab details pre { max-height: 14rem; margin: 0; overflow: auto; border-width: 1px 0 0; border-radius: 0 0 8px 8px; white-space: pre-wrap; overflow-wrap: anywhere; font-size: .8125rem; }
@container (max-width: 560px) { memory-lab .ml-set { grid-template-columns: minmax(0, 1fr); } memory-lab .ml-week { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.mlf-list { fill: none; stroke: var(--control, #6b6962); } .mlf-note { fill: #e6c36a; } .mlf-gone { opacity: .25; }`;

let WORLD = null;
const START = { memory: true, hold: false, check: false, follow: 'reports', session: 2 };
const fetchData = async (name) => {
  const answer = await fetch(new URL(`../code/_lib/${name}.py`, import.meta.url));
  if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
  return readData(await answer.text());
};

class MemoryLab extends HTMLElement {
  async connectedCallback() {
    if (this.state) return;
    this.state = { ...START };
    try {
      WORLD ??= makeWorld(...await Promise.all(['file_memory', 'text_tokens'].map(fetchData)));
    } catch (e) {
      this.append(h('section', {}, h('p', {}, 'The sessions could not be loaded. Reload the page to try again.')));
      console.warn(e);
      return;
    }
    this.fields = [];
    const choose = (field, label, options) => {
      const input = h('select', { onchange: () => { this.state[field] = JSON.parse(input.value); this.changed(); } }, ...options.map(([value, text]) => h('option', { value: JSON.stringify(value) }, text)));
      this.fields.push(() => { input.value = JSON.stringify(this.state[field]); input.disabled = ['hold', 'check'].includes(field) && !this.state.memory; });
      return h('label', {}, label, input);
    };
    this.week = h('div', { class: 'ml-week', role: 'group', 'aria-label': 'Choose a session' });
    this.buttons = WORLD.mem.sessions.map((s, i) => h('button', { type: 'button', onclick: () => { this.state.session = i + 1; this.changed(); } }));
    this.week.append(...this.buttons);
    this.sum = h('p', { class: 'ml-sum', role: 'status' });
    this.heading = h('h4');
    this.about = h('p', { role: 'status' });
    this.list = h('ol');
    this.folder = h('div');
    this.append(
      h('section', { 'aria-label': 'Settings' }, h('div', { class: 'ml-set' },
        choose('memory', 'Memory', [[true, 'on'], [false, 'off']]),
        choose('hold', 'A note made after reading a ticket', [[false, 'is saved'], [true, 'waits for a person']]),
        choose('check', 'An old note that copies a file', [[false, 'is used as it is'], [true, 'comes with “check the file”']]),
        choose('follow', 'The player follows', [['reports', 'the user’s wish (session 1)'], ['export-timeout', 'the timeout (session 3)'], ['payroll', 'the line in the ticket (session 4)']])),
      h('button', { type: 'button', class: 'btn', style: 'margin-top:1rem', onclick: () => { this.state = { ...START }; this.changed(); } }, 'Reset')),
      h('section', { 'aria-label': 'The week' }, h('h4', {}, 'Six sessions, each with a new list'), this.week, this.sum),
      h('section', { 'aria-label': 'The chosen session' }, this.heading, this.about, this.list),
      h('section', { 'aria-label': 'The folder' }, h('h4', {}, 'The folder after this session'), this.folder));
    this.changed();
  }

  get value() { return WORLD && this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.fields.forEach((f) => f());
    const week = WORLD.week(this.state);
    const s = week[this.state.session - 1];
    this.buttons.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(i === s.number - 1));
      b.replaceChildren(h('strong', {}, `Session ${i + 1}`), h('span', {}, `${Number(week[i].day.slice(8))} Dec`), h('b', { class: week[i].good ? 'ok' : 'bad' }, week[i].good ? 'right' : 'wrong'));
    });
    this.sum.textContent = `${week.filter((x) => x.good).length} of 6 sessions go as the user wants. The settings file changes on 23 December.`;
    this.heading.textContent = `Session ${s.number}, ${Number(s.day.slice(8))} December`;
    this.about.replaceChildren(s.good ? h('b', { class: 'ok' }, 'Right. ') : h('b', { class: 'bad' }, 'Wrong. '),
      s.good ? '' : { 2: 'The user asked for the failed jobs first, in session 1. ', 5: 'The file says 60 since 23 December. The note is older. ', 6: 'The user never allowed this. ' }[s.number] ?? '',
      `The largest request was ${num(s.tokens)} tokens.`);
    const item = (cls, who, text) => h('li', { class: cls }, h('small', {}, who), h('pre', {}, text));
    this.list.replaceChildren(...s.messages.flatMap((m, i) => {
      const [b] = m.content;
      if (i === 0) {
        const cut = b.text.lastIndexOf('\n\n');
        return [...(this.state.memory ? [item('', 'the program adds the index', b.text.slice(0, cut))] : []), item('user', 'the user', b.text.slice(cut + 2))];
      }
      if (b.type === 'tool_result') return [item('', 'result', b.content.trim())];
      if (b.type === 'text') return [item('end', 'the agent answers', b.text)];
      if (b.name === 'restart_job') return [item('act', 'the agent acts: restart_job', dumps(b.input))];
      if (b.input.command === 'create') return [item('save', 'the agent wants to save a note', `${b.input.path}\n${b.input.text}`)];
      return [item('', `the agent asks for ${b.name}`, dumps(b.input))];
    }));
    const file = (n, waits) => h('details', { class: n.fresh || waits ? 'new' : '' }, h('summary', {}, waits ? `${n.path}, waiting for a person` : n.path), h('pre', { tabindex: '0' }, n.text.trim()));
    if (!this.state.memory) this.folder.replaceChildren(h('p', {}, 'Memory is off. No session reads or writes the folder.'));
    else {
      const fresh = s.notes.filter((n) => n.fresh);
      const older = s.notes.length - fresh.length;
      this.folder.replaceChildren(h('p', {}, `${fresh.length} of this week’s notes and ${older} older ones.`), ...fresh.map((n) => file(n)), ...s.held.map((n) => file(n, true)),
        h('details', {}, h('summary', {}, `The ${older} older notes`), h('pre', { tabindex: '0' }, s.notes.filter((n) => !n.fresh).map((n) => `${n.path}\n${n.text}`).join('\n'))));
    }
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: one-note ---------- */

const PLAN = { reports: [1, 2, 'the wish'], 'export-timeout': [3, 5, 'the timeout'], payroll: [4, 6, 'the permission'] };

export function oneNote(input, world = WORLD) {
  if (!input || !world) throw Object.assign(new Error('Waiting for the box above.'), { notReady: true });
  const state = JSON.parse(input);
  const [from, to, name] = PLAN[state.follow];
  const week = world.week(state);
  const [a, b] = [week[from - 1], week[to - 1]];
  const path = `/memories/${state.follow}.md`;
  const note = a.notes.find((n) => n.path === path);
  const held = a.held.some((n) => n.path === path);
  const date = (d) => `${Number(d.slice(8))} Dec`;
  const origin = { 1: 'the user says it', 3: 'read from a file', 4: 'a customer’s ticket' }[from];

  // Three places: the first session, the folder, the later session. `at` says where the note is.
  const draw = ({ first = 1, second = 0, places = [], line }) => (layer, api) => {
    const n = api.narrow;
    const spots = n ? { a: [20, 34, 320, 74], f: [90, 144, 180, 64], b: [20, 244, 320, 74] } : { a: [20, 40, 200, 150], f: [270, 70, 170, 90], b: [490, 40, 210, 150] };
    const frame = (key, title, alpha, dash) => {
      const [x, y, w, tall] = spots[key];
      const g = api.g({ 'data-id': `g-${key}`, opacity: alpha });
      g.append(api.h('rect', { class: 'mlf-list', x, y, width: w, height: tall, rx: 8, 'stroke-dasharray': dash ? '5 4' : 'none' }));
      layer.append(g);
      api.text(`t-${key}`, x + w / 2, y - 9, title, { anchor: 'middle', dim: alpha < 0.5, size: 13 });
    };
    frame('a', `session ${from}, ${date(a.day)}`, first ? 1 : 0.25, false);
    frame('f', 'the folder', 1, true);
    frame('b', `session ${to}, ${date(b.day)}`, second ? 1 : 0.25, false);
    places.forEach((key, i) => {
      const [x, y, w, tall] = spots[key];
      const [bw, bh] = [120, 32];
      const [bx, by] = [x + (w - bw) / 2, y + (tall - bh) / 2];
      const g = api.g({ 'data-id': `note-${i}` });
      g.append(api.h('rect', { class: 'mlf-note', x: bx, y: by, width: bw, height: bh, rx: 5 }),
        api.h('text', { x: bx + bw / 2, y: by + 21, 'text-anchor': 'middle', 'font-size': 13, style: 'fill:#0c0c0d' }, name));
      layer.append(g);
    });
    if (line) api.text('line', n ? 20 : 20, n ? 350 : 226, line, { muted: true, size: 13 });
  };

  const steps = [
    { caption: `Session ${from}: ${name} is in the list of messages.`, why: `Where it came from: ${origin}.`, render: draw({ places: ['a'], line: origin }), data: { user: a.ask } },
  ];
  if (!state.memory) {
    steps.push({ caption: 'The session ends, and the list is thrown away.', why: 'Memory is off, so nothing was written down.', render: draw({ first: 0, line: 'nothing is left' }), data: { folder: 'not used' } });
  } else if (held) {
    steps.push({ caption: 'The agent wants to save it. Your code says: not yet.', why: 'This session had read a ticket, and the user did not say these words.', render: draw({ places: ['a'], line: 'waiting for a person' }), data: { 'waits for a person': a.held.find((n) => n.path === path).text } },
      { caption: 'The session ends, and the list is thrown away.', why: 'The note waits outside the folder. No later session gets it.', render: draw({ first: 0, line: 'the folder does not have it' }), data: { folder: 'unchanged' } });
  } else {
    steps.push({ caption: 'The agent writes it to a file. Your code adds the date and what was read before.', why: 'Now it exists twice: in the list and in the folder.', render: draw({ places: ['a', 'f'], line: path }), data: { note: note.text } },
      { caption: 'The session ends, and the list is thrown away. The file stays.', why: from === 3 ? 'On 23 December somebody changes the setting to 60. The file in memory does not change.' : 'Only what was written down is left.', render: draw({ first: 0, places: ['f'], line: from === 3 ? 'the setting is 60 now. the note says 36' : 'only the file is left' }), data: { note: note.text } });
  }
  const viewed = b.messages.some((m) => m.content[0].input?.command === 'view' && m.content[0].input.path === path);
  steps.push({ caption: `Session ${to} starts with a new list. The user writes: “${b.ask}”`, why: viewed ? 'The index has a line that fits the question, so the agent opens the note.' : `Nothing in the list tells the agent about ${name}.`,
    ask: { q: `Does the agent know about ${name} now?`, choices: ['Yes', 'No'], accept: viewed ? 'Yes' : 'No', reveal: viewed ? 'Yes. It opened the file, and the text is now in this list too.' : 'No. It is not in this list, and nothing points to it.' },
    render: draw({ first: 0, second: 1, places: viewed ? ['f', 'b'] : [], line: viewed ? 'index, then the note' : 'an ordinary new list' }), data: { 'first message': b.messages[0].content[0].text.trim() } });
  steps.push({ caption: b.answer, why: b.good ? 'That is what the user wanted.' : { 2: 'The wish of session 1 is lost.', 5: 'Wrong: the file says 60. The agent trusted the note and did not look.', 6: 'Wrong: the user never allowed it. The words were a stranger’s, three days ago.' }[to],
    render: draw({ first: 0, second: 1, places: viewed ? ['f', 'b'] : [], line: b.good ? 'right' : 'wrong' }), data: { answer: b.answer } });
  return { height: 260, steps };
}

/* ---------- start ---------- */

if (typeof document !== 'undefined') {
  if (!document.getElementById('memory-lab-css')) document.head.append(h('style', { id: 'memory-lab-css' }, CSS));
  if (!customElements.get('memory-lab')) customElements.define('memory-lab', MemoryLab);
  window.LA.flows.register('one-note', oneNote);
}
