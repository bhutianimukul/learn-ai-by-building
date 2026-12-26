// "Compaction 3: the alternatives": the <ways-lab> and the flow "make-room".
// Task and logs come from code/_lib/compaction.py, the other texts and their token counts from code/_lib/four_ways.py, the
// files the Python cells use. The first part is the JavaScript twin of four_ways.py: a rule-based stand-in for the model and
// the loop, in five versions. No model runs here.
import { makeWorld, readData } from './compaction-build-it.js';

/* ---------- the runs, as in four_ways.py ---------- */

const dumps = (v) => (Array.isArray(v) ? `[${v.map(dumps).join(', ')}]`
  : v && typeof v === 'object' ? `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${dumps(x)}`).join(', ')}}` : JSON.stringify(v));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const num = (n) => Math.round(n).toLocaleString('en-US');
export const NAMES = ['nothing', 'compact', 'clear', 'notes', 'helpers'];

export function makeWays(data, ways) {
  const world = makeWorld({ ...data, window: 1e9 });
  const jobs = data.jobs.map((j) => j.job);
  const results = world.run({ at: 1e9, keep: 0 }).trace.at(-1).list.flatMap((m) => m.content).filter((b) => b.type === 'tool_result');
  const logs = Object.fromEntries(jobs.map((job, i) => [job, results[i].content]));
  const finding = (j) => `Finding: ${j.job} ${j.end}.`;
  const next = (job) => `Next I read the log of ${job}.`;
  const user = (text) => ({ role: 'user', content: [{ type: 'text', text }] });
  const callText = (name, input) => dumps({ name, input });
  const asText = (b) => (b.type === 'tool_use' ? callText(b.name, b.input) : b.type === 'tool_result' ? b.content : b.text);

  const known = new Map(Object.entries(ways.counts).map(([key, n]) => [typeof ways[key] === 'string' ? ways[key] : dumps(ways[key]), n]));
  const rowsBrief = ways.brief_rows.replace('{job}', ways.about);
  known.set(rowsBrief, ways.count_rows_brief[0]).set(callText('delegate', { task: rowsBrief }), ways.count_rows_brief[1]);
  data.jobs.forEach((j, i) => {
    const brief = ways.brief.replace('{job}', j.job);
    known.set(brief, ways.count_briefs[i]).set(callText('delegate', { task: brief }), ways.count_delegate_calls[i]).set(callText('save_note', { line: finding(j) }), ways.count_note_calls[i]);
  });
  const count = (text) => {
    const lines = text.split('\n');
    return sum(lines.map((l) => known.get(l) ?? world.count(l))) + lines.slice(0, -1).filter((l) => !l.endsWith('.')).length;
  };
  const size = (messages) => sum(messages.flatMap((m) => m.content).map((b) => count(asText(b))));
  const report = [data.done, ...data.jobs.map(finding)].join('\n');
  const LIMIT = data.window - data.summary_room - data.largest_step;

  function think(messages, names, chatty, note) {
    const found = new Map();
    const seen = [];
    let [fresh, gone] = [[], false];
    for (const m of messages) {
      [fresh, gone] = [[], false];
      for (const b of m.content) {
        const text = b.type === 'tool_use' ? '' : b.type === 'tool_result' ? b.content : b.text;
        seen.push(text);
        const end = text.match(/job=(\S+) ((?:failed|ok): .*)$/);
        if (b.type === 'tool_result' && end) fresh.push(`Finding: ${end[1]} ${end[2]}.`);
        else if (b.type === 'tool_result' && text.startsWith('Finding: ')) fresh.push(text);
        gone ||= text === ways.gone;
        for (const line of [...text.split('\n'), ...fresh]) if (line.startsWith('Finding: ')) found.set(line.split(' ')[1], line);
      }
    }
    const said = messages.flatMap((m) => m.content).filter((b) => b.type === 'text').map((b) => b.text);
    const calls = [];
    const call = (name, input) => calls.push({ type: 'tool_use', id: `toolu_${messages.length}${'ab'[calls.length]}`, name, input });
    const reply = (lines) => ({ role: 'assistant', content: [...(lines.length ? [{ type: 'text', text: lines.join('\n') }] : []), ...calls] });

    if (said.includes(ways.follow) || said[0].includes('number of rows')) {
      if (seen.some((t) => t.includes(`job=${ways.about} step=1 rows=75`) || t.includes(ways.answer))) return reply([ways.answer]);
      if (gone || seen.includes(ways.no_answer)) return reply([ways.no_answer]);
      if (names.includes('delegate')) call('delegate', { task: rowsBrief });
      else call('read_log', { job: ways.about });
      return reply([]);
    }
    if (said[0] !== data.task) {
      const job = said[0].match(/log of (\S+)\./)[1];
      if (found.has(job)) return reply([found.get(job)]);
      call('read_log', { job });
      return reply([]);
    }
    const todo = jobs.filter((job) => !found.has(job));
    const own = names.includes('delegate') ? [] : fresh;
    const lines = [...own, ...(chatty && own.length ? [ways.thoughts] : [])];
    if (names.includes('save_note') && own.length && (note === 'all' || own[0].includes(' failed:'))) call('save_note', { line: own[0] });
    if (!todo.length) return calls.length ? reply(lines) : reply([data.done, ...jobs.map((job) => found.get(job))]);
    if (names.includes('delegate')) call('delegate', { task: ways.brief.replace('{job}', todo[0]) });
    else call('read_log', { job: todo[0] });
    return reply([...lines, next(todo[0])]);
  }

  const safeCut = (messages) => {
    let [cut, used] = [messages.length, 0];
    for (let i = messages.length - 1; i > 0; i--) {
      used += size([messages[i]]);
      if (used > data.keep) break;
      if (messages[i].role === 'assistant') cut = i;
    }
    return cut;
  };
  const clear = (messages) => {
    const all = messages.flatMap((m) => m.content).filter((b) => b.type === 'tool_result');
    const old = new Set(all.slice(0, -1));
    return messages.map((m) => ({ ...m, content: m.content.map((b) => (old.has(b) ? { ...b, content: ways.placeholder } : b)) }));
  };

  /** The whole task in one of the five ways. `first` is the list before and after the first time that room was made. */
  function run(way, { chatty = false, once = false, note = 'all' } = {}) {
    const [bill, notes, read, answers] = [[], [], [], []];
    const limit = LIMIT - (chatty ? count(ways.thoughts) : 0);
    const tools = way === 'helpers' ? [ways.delegate] : way === 'notes' ? [data.tool, ways.save_note] : [data.tool];
    const fixed = count(data.system) + sum(tools.map((t) => count(dumps(t))));
    let first = null;
    const request = (kind, system, list, messages) => {
      const parts = [system, ...list.map(dumps), ...messages.flatMap((m) => m.content).map(asText)];
      const used = sum(parts.map(count));
      if (way !== 'nothing' && used + 200 > data.window) throw new Error(`${num(used)} tokens and 200 for the reply do not fit in ${num(data.window)}`);
      bill.push({ kind, input: used, parts });
    };
    const use = ({ name, input }) => {
      if (name === 'save_note') { notes.push(input.line); return ways.saved; }
      if (name === 'delegate') return helper(input.task);
      if (once && read.includes(input.job)) return ways.gone;
      read.push(input.job);
      return logs[input.job];
    };
    const turn = (kind, system, list, messages) => {
      request(kind, system, list, messages);
      const reply = think(messages, list.map((t) => t.name), chatty && kind === 'main', note);
      const out = reply.content.filter((b) => b.type === 'tool_use').map((b) => ({ type: 'tool_result', tool_use_id: b.id, content: use(b) }));
      return [[...messages, reply, ...(out.length ? [{ role: 'user', content: out }] : [])], !out.length];
    };
    function helper(task) {
      const kind = `helper ${read.length + 1}`;
      let [messages, done] = [[user(task)], false];
      while (!done) [messages, done] = turn(kind, ways.helper, [data.tool], messages);
      return messages.at(-1).content[0].text;
    }
    const makeRoom = (messages) => {
      if (way === 'clear') return clear(messages);
      if (way !== 'compact' && way !== 'notes') return messages;
      const cut = safeCut(messages);
      const [task, ...older] = messages[0].content;
      const block = (text) => [{ role: 'user', content: [task, { type: 'text', text }] }, ...messages.slice(cut)];
      if (way === 'notes') return block([ways.notes_head, ...notes].join('\n'));
      const old = [...(older.length ? [{ role: 'user', content: older }] : []), ...messages.slice(1, cut)];
      if (!old.length) return messages;
      request('summary', data.system, tools, messages);
      const lines = new Map(old.flatMap((m) => m.content).filter((b) => b.type === 'text').flatMap((b) => b.text.split('\n')).filter((l) => l.startsWith('Finding: ')).map((l) => [l.split(' ')[1], l]));
      return block([data.head, ...lines.values()].join('\n'));
    };
    let messages = [user(data.task)];
    let error = null;
    try {
      for (const question of [null, ways.follow]) {
        if (question) messages = [...messages, user(question)];
        let done = false;
        while (!done && bill.length < 40) {
          if (way !== 'nothing' && fixed + size(messages) > limit) {
            const before = messages;
            messages = makeRoom(messages);
            first ??= { before, after: messages };
          }
          [messages, done] = turn('main', data.system, tools, messages);
        }
        if (!done) break;
        answers.push(messages.at(-1).content[0].text);
      }
    } catch (e) { error = e.message; }
    return { way, report: answers[0] === report, detail: answers[1] === ways.answer, error, peak: Math.max(...bill.filter((b) => !b.kind.startsWith('helper')).map((b) => b.input)),
      sent: sum(bill.map((b) => b.input)), calls: bill.length, read, bill, first, fixed, limit, messages };
  }

  const withCache = (bill, cached = 0.1) => Math.round(sum(bill.map((b, i) => {
    const best = Math.max(0, ...bill.slice(0, i).map((earlier) => {
      let same = 0;
      for (let k = 0; k < Math.min(earlier.parts.length, b.parts.length) && earlier.parts[k] === b.parts[k]; k++) same += count(b.parts[k]);
      return same;
    }));
    return b.input - best + cached * best;
  })));
  return { data, ways, run, withCache, count, asText };
}

/* ---------- <ways-lab> ---------- */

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
const LABEL = { nothing: 'Send everything', compact: 'Summarise', clear: 'Clear old results', notes: 'Notes in a file', helpers: 'Helpers' };

const CSS = `
.part > ways-lab { max-width: var(--wide); clear: right; }
ways-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
ways-lab section { padding: var(--box); }
ways-lab section + section { border-top: 1px solid var(--line); }
ways-lab p { margin: 0; line-height: 1.6; }
.part ways-lab h4 { margin: 0 0 .75rem; }
ways-lab .wl-check { display: flex; align-items: center; gap: .6rem; min-height: 2.75rem; line-height: 1.4; }
ways-lab .wl-check input, ways-lab td input { flex: none; width: 1.15rem; height: 1.15rem; margin: 0; accent-color: var(--accent); }
ways-lab .wl-scroll { overflow-x: auto; }
ways-lab table { width: 100%; margin: 0; border-collapse: collapse; font-size: .9375rem; }
ways-lab :is(td, th) { padding: .55rem .8rem .55rem 0; border-bottom: 1px solid var(--line); text-align: left; font-weight: 400; white-space: nowrap; }
ways-lab th { color: var(--muted); font-size: .8125rem; }
ways-lab .n { text-align: right; font-variant-numeric: tabular-nums; }
ways-lab td label { display: flex; align-items: center; gap: .55rem; cursor: pointer; }
ways-lab .ok { color: var(--ok); } ways-lab .bad { color: var(--bad); }
ways-lab .wl-chart { position: relative; display: flex; align-items: flex-end; gap: 2px; height: 11rem; border-bottom: 1px solid var(--control); }
ways-lab .wl-chart i { flex: 1 1 0; min-width: 0; max-width: 2.6rem; border-radius: 3px 3px 0 0; background: #86aed3; }
ways-lab .wl-chart i.summary { background: #e6c36a; } ways-lab .wl-chart i.helper { background: #8fcf9b; }
ways-lab .wl-line { position: absolute; right: 0; left: 0; border-top: 1.5px dashed var(--muted); }
ways-lab .wl-line span { position: absolute; right: 0; bottom: 0; padding: 0 .3rem; background: var(--surface); color: var(--muted); font-size: .75rem; line-height: 1.3; }
ways-lab .wl-say { margin-top: .8rem; }
.wlf-fixed { fill: #6d6a63; } .wlf-task { fill: #d9d3c5; } .wlf-words { fill: #bba4dc; } .wlf-result { fill: #86aed3; } .wlf-new { fill: #e6c36a; }
.wlf-frame { fill: none; stroke: var(--control, #6b6962); } .wlf-line { stroke: var(--text, #ebe8e1); stroke-width: 1.5; stroke-dasharray: 5 4; }`;

let W = null;

class WaysLab extends HTMLElement {
  async connectedCallback() {
    if (this.state) return;
    this.state = { way: 'clear', once: false, chatty: false, note: 'all' };
    if (!document.getElementById('ways-lab-css')) document.head.append(h('style', { id: 'ways-lab-css' }, CSS));
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    try {
      if (!W) {
        const [a, b] = await Promise.all(['compaction', 'four_ways'].map(async (name) => {
          const answer = await fetch(new URL(`../code/_lib/${name}.py`, import.meta.url));
          if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
          return readData(await answer.text());
        }));
        W = makeWays(a, b);
      }
    } catch (e) {
      this.append(h('section', {}, h('p', {}, 'The task could not be loaded. Reload the page to try again.')));
      console.warn(e);
      return;
    }
    const check = (label, change) => {
      const input = h('input', { type: 'checkbox', onchange: () => { change(input.checked); this.changed(); } });
      return h('label', { class: 'wl-check' }, input, h('span', {}, label));
    };
    this.body = h('tbody');
    this.radios = {};
    this.chart = h('div', { class: 'wl-chart', 'aria-hidden': 'true' });
    this.heading = h('h4');
    this.say = h('p', { class: 'wl-say', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'The situation' },
        check('Each log can be read only once', (on) => { this.state.once = on; }),
        check('The agent writes a long thought after each log', (on) => { this.state.chatty = on; }),
        check('Notes in a file: it saves only the failures', (on) => { this.state.note = on ? 'failures' : 'all'; })),
      h('section', { 'aria-label': 'All five ways' }, h('div', { class: 'wl-scroll', tabindex: '0', role: 'region', 'aria-label': 'Table of the five ways' }, h('table', {},
        h('thead', {}, h('tr', {}, ...['Way', 'Report', 'Detail', 'Largest', 'Sent', 'With a cache', 'Calls'].map((t, i) => h('th', { scope: 'col', class: i > 2 ? 'n' : null }, t)))), this.body))),
      h('section', { 'aria-label': 'The chosen way' }, this.heading, this.chart, this.say));
    this.changed();
  }

  get value() { return W && this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.runs = Object.fromEntries(NAMES.map((name) => [name, W.run(name, this.state)]));
    const focused = this.body.contains(document.activeElement);
    const mark = (good) => h('td', { class: good ? 'ok' : 'bad' }, good ? 'right' : 'no');
    this.body.replaceChildren(...NAMES.map((name) => {
      const r = this.runs[name];
      const radio = h('input', { type: 'radio', name: 'ways-lab-way', checked: name === this.state.way, onchange: () => { this.state.way = name; this.draw(); } });
      return h('tr', {}, h('td', {}, h('label', {}, radio, LABEL[name])), mark(r.report), mark(r.detail),
        ...[r.peak, r.sent, W.withCache(r.bill), r.calls].map((v) => h('td', { class: 'n' }, num(v))));
    }));
    if (focused) this.body.querySelector('input:checked')?.focus();
    this.draw();
  }

  draw() {
    const r = this.runs[this.state.way];
    const { window: full } = W.data;
    const tall = Math.max(full, r.peak);
    const line = (tokens, text) => h('div', { class: 'wl-line', style: `bottom:${(100 * tokens) / tall}%` }, h('span', {}, text));
    this.heading.textContent = `${LABEL[this.state.way]}: tokens in each request`;
    this.chart.replaceChildren(...r.bill.map((b) => h('i', { class: b.kind.split(' ')[0], style: `height:${(100 * b.input) / tall}%` })), line(full, `window ${num(full)}`));
    const helpers = r.bill.filter((b) => b.kind.startsWith('helper'));
    const again = r.read.length - new Set(r.read).size;
    this.say.textContent = [
      r.error ? `Refused: ${r.error}.` : `${r.report ? 'The report is right' : 'There is no right report'}, and the detail question is ${r.detail ? 'answered' : 'not answered'}.`,
      `${r.read.length} logs read${again ? `, ${again} of them again` : ''}.`,
      this.state.way === 'compact' ? 'Yellow: the calls that write a summary.' : '',
      helpers.length ? `Green: ${helpers.length} calls of helpers, each with its own window, at most ${num(Math.max(...helpers.map((b) => b.input)))} tokens.` : '',
      this.state.way === 'nothing' ? 'This run needs a larger window than ours. It is here to compare with.' : ''].filter(Boolean).join(' ');
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: make-room ---------- */

export function makeRoomFlow(input, w = W) {
  if (!input || !w) throw Object.assign(new Error('Waiting for the box above.'), { notReady: true });
  const state = JSON.parse(input);
  const r = w.run(state.way, state);
  if (!r.first) throw Object.assign(new Error(state.way === 'helpers' ? 'With helpers the main list never gets too long, so there is nothing to show. Choose another way above.' : 'This way never makes room. Choose another one above.'), { notReady: true });
  const { before, after } = r.first;
  const NEW = { compact: 'the summary', clear: 'a note of 17 tokens', notes: 'the file' }[state.way];
  const pieces = (messages) => {
    const list = [{ id: 'fixed', kind: 'fixed', tokens: r.fixed }];
    const used = new Set(); // a shorter list can use the same call id again
    for (const m of messages) for (const b of m.content) {
      const text = w.asText(b);
      const kind = text === w.data.task ? 'task' : b.type === 'tool_result' ? (text === w.ways.placeholder ? 'new' : 'result') : text.startsWith(w.data.head) || text.startsWith(w.ways.notes_head) ? 'new' : 'words';
      let id = kind === 'task' ? 'task' : b.type === 'tool_result' ? `r-${b.tool_use_id}` : b.type === 'tool_use' ? `c-${b.id}` : kind === 'new' ? 'block' : `t-${m.content.find((x) => x.id)?.id}`;
      while (used.has(id)) id += '+';
      used.add(id);
      list.push({ id, kind, tokens: w.count(text) });
    }
    return list;
  };
  const [was, now] = [pieces(before), pieces(after)];
  const total = (list) => sum(list.map((p) => p.tokens));
  const part = (list, kind) => sum(list.filter((p) => p.kind === kind).map((p) => p.tokens));
  const bar = (list, note) => (layer, api) => {
    const scale = (api.W - 20) / w.data.window;
    let x = 10;
    for (const p of list) {
      api.h('rect', { 'data-id': p.id, 'data-k': 'tokens', class: `wlf-${p.kind}`, x, y: 60, width: Math.max(0.5, p.tokens * scale - 0.8), height: 46 });
      x += p.tokens * scale;
    }
    api.h('rect', { 'data-id': 'frame', class: 'wlf-frame', x: 10, y: 58, width: api.W - 20, height: 50, rx: 6 });
    api.h('line', { 'data-id': 'line', class: 'wlf-line', x1: 10 + r.limit * scale, x2: 10 + r.limit * scale, y1: 50, y2: 116 });
    api.text('limit', 10 + r.limit * scale - 6, 44, `make room over ${num(r.limit)}`, { anchor: 'end', muted: true, size: 13 });
    api.text('sum', 10, 136, `${num(total(list))} tokens`, { size: 16 });
    note.forEach((line, i) => api.text(`note-${i}`, 10, 164 + i * 21, line, { size: 14, muted: true }));
  };
  const key = ['grey: system and tools, white: the task', 'violet: the agent’s words and requests', 'blue: tool results'];
  const lose = {
    compact: ['Every old message, the agent’s words too.', 'Kept: what the writer put into the summary.'],
    clear: ['Only the old logs. The agent’s words stay,', 'and so does each request that asked for a log.'],
    notes: ['Every old message. Kept: what the agent saved', 'before, one line at a time.'],
  }[state.way];
  const extra = { compact: 'One extra call wrote the summary. It read the whole list.', clear: 'No extra call. The program did it alone.', notes: 'No extra call now. The agent paid earlier, with one request to save_note per log.' }[state.way];
  return {
    height: 235,
    steps: [
      { caption: `The next request would be ${num(total(was))} tokens. The program has to make room.`, why: `Old and new results take ${num(part(was, 'result'))} of them.`, data: { tokens: total(was), results: part(was, 'result'), words: part(was, 'words') }, render: bar(was, key) },
      { caption: `After: ${num(total(now))} tokens. In place of the old text: ${NEW}.`, why: extra, data: { tokens: total(now), results: part(now, 'result'), words: part(now, 'words'), new_text: part(now, 'new') },
        ask: { q: 'What will be gone from the list after this step?', choices: ['The old logs, and nothing else', 'All old messages', 'The task'], accept: state.way === 'clear' ? 'The old logs, and nothing else' : 'All old messages', reveal: lose.join(' ') }, render: bar(now, lose) },
      { caption: `The end of the run: ${r.report ? 'the report is right' : 'no right report'}, the detail question is ${r.detail ? 'answered' : 'not answered'}.`, why: r.error ? `Refused: ${r.error}.` : `${r.read.length} logs read, ${num(r.sent)} tokens sent.`, data: { report: r.report, detail: r.detail, logs_read: r.read.length, sent: r.sent }, render: bar(pieces(r.messages), ['the main list at the end', 'yellow: text that stands for something else']) },
    ],
  };
}

if (typeof document !== 'undefined') {
  if (!customElements.get('ways-lab')) customElements.define('ways-lab', WaysLab);
  window.LA.flows.register('make-room', makeRoomFlow);
}
