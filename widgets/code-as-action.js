// "Code as the action" lesson: the <three-ways> box and the flow "calls-or-program".
// Names, tools, texts and programs are read from code/_lib/code_action.py, the file the Python cells use. The first part is
// the JavaScript twin of its world, its three conversations and its bill. If one changes, change the other.
// No model runs here. The calls and the programs were written by us. Tokens are an estimate: JSON characters / 4.

/* ---------- the logic, as in code_action.py ---------- */

/** The JSON between json.loads(r''' and ''') in a Python file. */
export const readData = (py) => JSON.parse(py.slice(py.indexOf("json.loads(r'''") + 15, py.indexOf("''')")));

/** json.dumps for plain ASCII data. */
function dumps(v) {
  if (Array.isArray(v)) return `[${v.map(dumps).join(', ')}]`;
  if (v && typeof v === 'object') return `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${dumps(x)}`).join(', ')}}`;
  return JSON.stringify(v);
}
/** str() of the two kinds of result, as Python prints them. */
const pyText = (v) => dumps(v).replaceAll('"', "'");
const estimate = (v) => Math.ceil(dumps(v).length / 4);
const total = (list) => list.reduce((a, b) => a + b, 0);

const deployOf = (i, hours) => (i % 10 === 6 ? null : Math.floor(hours / 4) + ((i * 5) % (Math.floor(hours / 2) + 1)));
function errorsOf(i, hours) {
  const base = 4 + ((i * 3) % 5), hour = deployOf(i, hours);
  return Array.from({ length: hours }, (_, t) => base + ((t * (i + 2)) % 3)
    + (hour !== null && t >= hour ? (i % 4 === 1 ? 2 * base + 2 : i % 4 === 3 ? Math.floor((base * 3) / 5) : 0) : 0));
}
function isWorse(i, hours) {
  const hour = deployOf(i, hours), e = errorsOf(i, hours);
  return hour !== null && total(e.slice(hour)) / (hours - hour) >= (2 * total(e.slice(0, hour))) / hour;
}
const stub = (t) => `${t.name}(${t.params.join(', ')}) -> ${t.returns}  # ${t.description}`;

/** The three conversations. Returns {way: {messages, tools, runs, rounds}}. */
export function conversations(data, { services, hours, loud }) {
  const names = data.names.slice(0, services);
  const pad = (n) => `call_${String(n).padStart(2, '0')}`;
  const asks = (calls, first) => ({ role: 'assistant', content: calls.map(([name, input], k) => ({ type: 'tool_use', id: pad(first + k), name, input })) });
  const results = (texts, first) => ({ role: 'user', content: texts.map((content, k) => ({ type: 'tool_result', tool_use_id: pad(first + k), content })) });
  const start = () => [{ role: 'user', content: data.task }];
  const found = names.filter((_, i) => isWorse(i, hours));
  const final = { role: 'assistant', content: `Since their last deploy: ${found.join(', ') || 'none'}.` };
  const deployResult = (i) => (deployOf(i, hours) === null ? { service: names[i], note: 'never deployed' } : { service: names[i], hour: deployOf(i, hours) });
  const errorResult = (i) => ({ service: names[i], errors: errorsOf(i, hours) });
  const answer = ([tool, { service }]) => (tool === 'list_services' ? names : tool === 'last_deploy' ? deployResult(names.indexOf(service)) : errorResult(names.indexOf(service)));

  const definitions = data.tools.map((t) => ({ name: t.name, description: `${t.description} Returns ${t.returns}.`,
    input_schema: { type: 'object', properties: Object.fromEntries(t.params.map((p) => [p, { type: 'string' }])), required: t.params } }));
  const one = [{ name: 'run_program', description: `${data.run_program}\n${data.tools.map(stub).join('\n')}`,
    input_schema: { type: 'object', properties: { code: { type: 'string' } }, required: ['code'] } }];

  const rest = names.flatMap((service) => [['last_deploy', { service }], ['errors_per_hour', { service }]]);
  const byCalls = (rounds) => {
    const messages = start();
    let n = 1;
    for (const calls of rounds) {
      messages.push(asks(calls, n), results(calls.map((c) => dumps(answer(c))), n));
      n += calls.length;
    }
    return { messages: [...messages, final], tools: definitions, runs: 1 + rest.length };
  };
  const first = [['list_services', {}]];

  const messages = start();
  let runs = 0;
  const program = (code, text, n) => messages.push(asks([['run_program', { code }]], n), results([text], n));
  if (loud) {
    program(data.loud, names.map((_, i) => `${pyText(deployResult(i))} ${pyText(errorResult(i))}`).join('\n'), 1);
    runs = 1 + rest.length;
  } else {
    const stop = names.findIndex((_, i) => deployOf(i, hours) === null);
    const seen = stop < 0 ? found : found.filter((s) => names.indexOf(s) < stop);
    program(data.program_1, [...seen, ...(stop < 0 ? [] : ["Error in line 2: KeyError: 'hour'"])].join('\n'), 1);
    runs = stop < 0 ? 1 + rest.length : 2 + 2 * stop;
    if (stop >= 0) {
      program(data.program_2, found.join('\n'), 2);
      runs += 1 + total(names.map((_, i) => (deployOf(i, hours) === null ? 1 : 2)));
    }
  }
  return { 'one by one': byCalls([first, ...rest.map((c) => [c])]), together: byCalls([first, rest]), program: { messages: [...messages, final], tools: one, runs } };
}

/** Every model call reads the definitions and the list so far again. */
export function bill({ messages, tools }) {
  const out = { model_calls: 0, in: 0, out: 0 };
  let before = 2; // the brackets of the list; messages are joined with ", "
  messages.forEach((m, i) => {
    const size = dumps(m).length;
    if (m.role === 'assistant') {
      out.model_calls += 1;
      out.in += estimate(tools) + Math.ceil(before / 4);
      out.out += Math.ceil(size / 4);
    }
    before += size + (i ? 2 : 0);
  });
  return out;
}

/* ---------- <three-ways> ---------- */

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
const number = (n) => n.toLocaleString('en-US');
const LABELS = { 'one by one': 'One call per reply', together: 'All known calls in one reply', program: 'A short program' };

const CSS = `
.part > three-ways { max-width: var(--wide); clear: right; }
three-ways { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
three-ways p { margin: 0; }
three-ways section { padding: var(--box); }
three-ways section + section { border-top: 1px solid var(--line); }
three-ways .tw3-label { display: block; margin-bottom: .45rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
three-ways .tw3-sets { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem 2rem; }
three-ways .tw3-row { display: flex; flex-wrap: wrap; gap: .5rem; }
three-ways .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
three-ways input[type=range] { width: 100%; min-height: 2.75rem; margin: 0; accent-color: var(--accent); }
three-ways .tw3-way { display: block; width: 100%; margin: 0 0 .6rem; padding: .8rem .95rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--text); font: 400 .9375rem/1.5 var(--sans); text-align: left; cursor: pointer; }
three-ways .tw3-way[aria-pressed=true] { border-color: var(--accent); }
three-ways .tw3-top { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .1rem 1rem; }
three-ways .tw3-soft { color: var(--muted); font-size: .875rem; }
three-ways .tw3-bar { display: block; height: .5rem; margin-top: .5rem; border-radius: 3px; background: var(--muted); min-width: 2px; }
three-ways pre { margin: 0; padding: .75rem .9rem; max-height: 17rem; overflow: auto; background: var(--bg); font-size: .8125rem; white-space: pre-wrap; overflow-wrap: anywhere; }
three-ways .tw3-two { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 1rem; }
@container (max-width: 680px) { three-ways .tw3-sets, three-ways .tw3-two { grid-template-columns: minmax(0, 1fr); } }
.fb.tw3-bad { stroke: var(--bad); } .ft.tw3-bad { fill: var(--bad); }`;

let DATA = null;
async function loadData() {
  const answer = await fetch(new URL('../code/_lib/code_action.py', import.meta.url));
  if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
  return readData(await answer.text());
}

const elementBase = globalThis.HTMLElement ?? class {};
class ThreeWays extends elementBase {
  async connectedCallback() {
    if (this.started) return;
    this.started = true;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    try {
      DATA ??= await loadData();
    } catch (e) {
      this.append(h('section', {}, h('p', {}, 'The numbers could not be loaded. Reload the page to try again.')));
      console.warn(e);
      return;
    }
    this.state = { services: 10, hours: 24, loud: false, way: 'program' };
    this.presses = [];
    const pick = (field, value, label) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, label);
      b.sync = () => b.setAttribute('aria-pressed', String(this.state[field] === value));
      this.presses.push(b);
      return b;
    };
    const group = (label, ...buttons) => h('div', {}, h('span', { class: 'tw3-label' }, label), h('div', { class: 'tw3-row', role: 'group', 'aria-label': label }, ...buttons));
    this.sliderLabel = h('span', { class: 'tw3-label' });
    this.slider = h('input', { type: 'range', min: 1, max: 20, step: 1, value: 10, oninput: () => { this.state.services = Number(this.slider.value); this.changed(); } });
    this.ways = Object.keys(LABELS).map((way) => {
      const b = h('button', { type: 'button', class: 'tw3-way', onclick: () => { this.state.way = way; this.changed(); } });
      b.way = way;
      return b;
    });
    this.code = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'The last program' });
    this.printed = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'What the model reads of it' });
    this.codeLabel = h('span', { class: 'tw3-label' });
    this.append(
      h('section', { 'aria-label': 'The task' }, h('div', { class: 'tw3-sets' },
        h('label', {}, this.sliderLabel, this.slider),
        group('Length of the log', pick('hours', 24, '1 day'), pick('hours', 72, '3 days'), pick('hours', 168, '1 week')),
        group('The program prints', pick('loud', false, 'only the answer'), pick('loud', true, 'everything')))),
      h('section', { 'aria-label': 'Three ways' }, h('span', { class: 'tw3-label' }, 'Press a way to see it in the player below. The bar is what the model reads.'), ...this.ways),
      h('section', { 'aria-label': 'The program' }, h('div', { class: 'tw3-two' },
        h('div', {}, this.codeLabel, this.code), h('div', {}, h('span', { class: 'tw3-label' }, 'What comes back to the model'), this.printed))));
    this.changed();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    const { state } = this;
    const all = conversations(DATA, state);
    const bills = Object.fromEntries(Object.entries(all).map(([k, c]) => [k, bill(c)]));
    const most = Math.max(...Object.values(bills).map((b) => b.in));
    this.sliderLabel.textContent = `Services: ${state.services}`;
    this.presses.forEach((b) => b.sync());
    for (const b of this.ways) {
      const x = bills[b.way];
      b.setAttribute('aria-pressed', String(state.way === b.way));
      b.replaceChildren(
        h('span', { class: 'tw3-top' }, h('strong', {}, LABELS[b.way]), h('span', {}, `about ${number(x.in)} tokens read, ${number(x.out)} written`)),
        h('span', { class: 'tw3-soft' }, `${x.model_calls} model calls · your tools ran ${all[b.way].runs} times`),
        h('span', { class: 'tw3-bar', style: `width:${(100 * x.in) / most}%` }));
    }
    const talk = all.program.messages;
    const tries = (talk.length - 2) / 2;
    this.codeLabel.textContent = tries > 1 ? 'Program 2. Program 1 stopped with an error' : 'The program';
    this.code.textContent = talk.at(-3).content[0].input.code;
    this.printed.textContent = talk.at(-2).content[0].content || '(nothing: no service got worse)';
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: calls-or-program ---------- */

export function callsOrProgram(input, data = DATA) {
  if (!input || !data) throw Object.assign(new Error('Waiting for the box above.'), { notReady: true });
  const state = JSON.parse(input);
  const talk = conversations(data, state)[state.way];
  const { messages, tools } = talk;
  const sum = bill(talk);
  const byProgram = state.way === 'program';
  const rounds = [];
  let read = 0;
  for (let i = 1; i < messages.length; i += 2) {
    read += estimate(tools) + estimate(messages.slice(0, i));
    rounds.push({ ask: messages[i], back: messages[i + 1], read });
  }

  const scene = (o) => (layer, api) => {
    const N = api.narrow;
    const boxes = N ? { model: [6, 10], middle: [130, 10], tools: [254, 10] } : { model: [10, 14], middle: [285, 14], tools: [560, 14] };
    const [w, t] = N ? [100, 50] : [150, 56];
    const label = { model: 'the model', middle: byProgram ? 'program' : 'your loop', tools: 'your tools' };
    for (const [k, [x, y]] of Object.entries(boxes)) api.box(k, x, y, w, t, label[k], { size: N ? 13 : 14, on: o.at === k, k: null, cls: o.bad && k === 'middle' ? 'tw3-bad' : '' });
    const mid = 10 + t / 2;
    const right = (a, b, id, back) => { const x1 = boxes[a][0] + w + 3, x2 = boxes[b][0] - 3; if (back) api.arrow(id, x2, mid + 8, x1, mid + 8, { on: true }); else api.arrow(id, x1, mid - 8, x2, mid - 8, { on: true }); };
    if (o.move === 'ask') right('model', 'middle', 'move');
    if (o.move === 'back') right('model', 'middle', 'move', true);
    if (o.many) {
      right('middle', 'tools', 'many');
      right('middle', 'tools', 'many-back', true);
      api.text('times', boxes.middle[0] + w + (N ? 12 : 62), t + 34, `${o.many} ×`, { anchor: 'middle', size: 14, k: null });
    }
    const top = t + 62;
    api.text('counter', 10, top, `read by the model so far: about ${number(o.read)} tokens`, { size: 14, k: null, on: true });
    const width = N ? 340 : 700;
    api.h('rect', { 'data-id': 'bar', x: 10, y: top + 12, width: Math.max(3, (width * o.read) / sum.in), height: 8, rx: 3, style: 'fill: var(--muted)' });
    const lines = (o.text ?? '').split('\n');
    const room = N ? 9 : 10;
    lines.slice(0, room).forEach((line, j) => api.text(`line-${j}`, 10, top + 50 + j * 20, cut(j === room - 1 && lines.length > room ? '…' : line, N ? 42 : 88), { mono: true, size: 13, k: 'text', cls: o.bad ? 'tw3-bad' : '' }));
  };
  const asked = (m) => (m.content[0].name === 'run_program' ? m.content[0].input.code : m.content.map((c) => `${c.name}(${c.input.service ?? ''})`).join('\n'));
  const returned = (m) => m.content.map((c) => c.content).join('\n');

  const steps = [{ caption: 'The question goes to the model, with the tools it may use.', why: byProgram ? 'Here it is one tool, run_program. The others are lines in its description.' : 'Four definitions. They are sent again with every model call.',
    render: scene({ at: 'model', read: 0, text: data.task }), data: { text: data.task } }];
  const shown = rounds.length > 6 ? 3 : rounds.length - 1;
  for (let k = 0; k < shown; k += 1) {
    const { ask, back, read: now } = rounds[k];
    const text = asked(ask), result = returned(back);
    const failed = result.includes('Error in line');
    const many = byProgram ? (failed ? talk.runs - (1 + total(data.names.slice(0, state.services).map((_, i) => (deployOf(i, state.hours) === null ? 1 : 2)))) : k ? 1 + total(data.names.slice(0, state.services).map((_, i) => (deployOf(i, state.hours) === null ? 1 : 2))) : talk.runs) : ask.content.length;
    steps.push({ caption: byProgram ? 'The model writes a program.' : `The model asks for ${ask.content.length} tool call${ask.content.length === 1 ? '' : 's'}.`, render: scene({ at: 'model', move: 'ask', read: now, text }), data: { text } });
    steps.push({ caption: byProgram ? (failed ? `It ran ${many} tool calls and stopped with an error.` : `The program ran ${many} tool calls. The model waits.`) : 'Your loop runs them.',
      why: byProgram ? 'These results stay in the program. The model does not read them.' : '', render: scene({ at: 'middle', many, read: now, bad: failed, text: byProgram ? '' : text }), data: { text } });
    steps.push({ caption: byProgram ? (failed ? 'Only the printed lines and the error go back.' : 'Only the printed lines go back.') : 'Every result goes into the list, in full.',
      render: scene({ at: 'model', move: 'back', read: now, text: result || '(nothing was printed)' }), data: { text: result } });
  }
  if (shown < rounds.length - 1) {
    const k = rounds.length - 2;
    steps.push({ caption: `The same again, ${rounds.length - 1 - shown} more times.`, why: 'Each time the model reads the whole list from the start.', render: scene({ at: 'model', read: rounds[k].read, text: asked(rounds[k].ask) }), data: { text: asked(rounds[k].ask) } });
  }
  const final = rounds.at(-1);
  steps.push({ caption: byProgram && !state.loud ? 'The model puts the printed lines into a sentence.' : 'Now the model has all the numbers, and has to do the sums itself.', why: byProgram && !state.loud ? '' : 'Here we wrote the right answer for it. A real model can get the sums wrong.',
    render: scene({ at: 'model', read: final.read, text: final.ask.content }), data: { text: final.ask.content },
    ask: { q: 'How many times was the model called in all?', kind: 'number', accept: sum.model_calls, reveal: `${sum.model_calls}: one for each reply. The last reply is the answer.` } });
  return { height: 380, steps };
}

if (globalThis.document) {
  if (!document.getElementById('three-ways-css')) document.head.append(h('style', { id: 'three-ways-css' }, CSS));
  if (!customElements.get('three-ways')) customElements.define('three-ways', ThreeWays);
  window.LA.flows.register('calls-or-program', callsOrProgram);
}
