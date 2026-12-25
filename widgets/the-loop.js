// "The loop" lesson: the <loop-bench> and the flow "loop-list".
// The three tools, the pairing rules, the stand-in's rules and the loop are copied from code/_lib/oncall_agent.py.
// If that file changes, change this copy too. No model runs here. Everything shown is computed from the reader's choices.

/* ---------- the tools ---------- */

const SERVICES = {
  checkout: {
    errors: { '09:00': 2, '10:00': 2, '11:00': 41, '12:00': 44 },
    deploys: [{ version: 'v41', at: '08:15', changed: 'button text' }, { version: 'v42', at: '10:55', changed: 'payment timeout' }],
    config: { payment_timeout_ms: { value: 300, previous: 3000 }, currency: { value: 'INR', previous: 'INR' } },
  },
  billing: {
    errors: { '09:00': 3, '10:00': 38, '11:00': 40, '12:00': 39 },
    deploys: [{ version: 'v7', at: '09:40', changed: 'retry limit' }],
    config: { retry_limit: { value: 0, previous: 3 } },
  },
  search: {
    errors: { '09:00': 2, '10:00': 3, '11:00': 2, '12:00': 3 },
    deploys: [{ version: 'v19', at: '10:30', changed: 'ranking weights' }],
    config: { ranking_weights: { value: 'b', previous: 'a' } },
  },
};
const NAMES = Object.keys(SERVICES);

/** json.dumps: a space after each comma and colon. */
function dumps(v) {
  if (Array.isArray(v)) return `[${v.map(dumps).join(', ')}]`;
  if (v && typeof v === 'object') return `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${dumps(x)}`).join(', ')}}`;
  return JSON.stringify(v);
}

/** One request -> [text for the model, did it fail]. The stand-in only names services that exist. */
function runTool(name, { service, key }) {
  const s = SERVICES[service];
  if (name === 'error_rate') return [dumps(s.errors), false];
  if (name === 'list_deploys') return [dumps(s.deploys), false];
  if (!Object.hasOwn(s.config, key)) return [`Error: no key '${key}' in ${service}. Keys: ${Object.keys(s.config).join(', ')}.`, true];
  return [dumps({ key, ...s.config[key] }), false];
}

/* ---------- the stand-in, as in oncall_agent.py ---------- */

const blocks = (content) => (typeof content === 'string' ? [{ type: 'text', text: content }] : content);

/** The first pairing rule a list breaks, or null. The loop here always builds well-shaped messages, so only these are needed. */
function brokenRule(messages) {
  let waiting = [];
  for (const [i, message] of messages.entries()) {
    const inside = blocks(message.content);
    const answered = inside.filter((b) => b.type === 'tool_result').map((b) => b.tool_use_id);
    const missing = waiting.filter((w) => !answered.includes(w));
    if (missing.length) return `messages.${i}: tool_use ids were found without tool_result blocks immediately after: ${missing.join(', ')}`;
    const unknown = answered.find((a) => !waiting.includes(a));
    if (unknown) return `messages.${i}: tool_result for ${unknown}, but the message before has no such tool_use`;
    waiting = inside.filter((b) => b.type === 'tool_use').map((b) => b.id);
  }
  return waiting.length ? `tool_use ids were found without tool_result blocks immediately after: ${waiting.join(', ')}` : null;
}

const wordsOf = (text) => text.toLowerCase().match(/[a-z]+/g) ?? [];
const WORDS = { error_rate: 'the error rate', list_deploys: 'the deploys' };

/** One messages list in, one reply out. It keeps nothing. */
function standIn(messages) {
  const asked = [];
  const results = new Map();
  const said = [];
  for (const m of messages) {
    for (const b of blocks(m.content)) {
      if (b.type === 'tool_use') asked.push(b);
      else if (b.type === 'tool_result') results.set(b.tool_use_id, b);
      else if (m.role === 'user') said.push(b.text);
    }
  }
  const reply = (text, ...requests) => ({
    content: [{ type: 'text', text }, ...requests.map(([name, input], i) => ({ type: 'tool_use', id: `toolu_${String(asked.length + 1 + i).padStart(2, '0')}`, name, input }))],
    stop_reason: requests.length ? 'tool_use' : 'end_turn',
  });
  const tried = (name, service) => asked.filter((b) => b.name === name && b.input.service === service).map((b) => [b, results.get(b.id)]);

  let services = [];
  for (const text of said) {
    const named = [...new Set(wordsOf(text).filter((w) => NAMES.includes(w)))];
    if (named.length) services = named;
  }
  if (!services.length) return reply(`Which service do you mean? I can look at ${NAMES.join(', ')}.`);
  const when = wordsOf(said.at(-1)).includes('when');
  const compare = services.length > 1;
  const wanted = services.map((s) => ['error_rate', s]);
  if (!compare && !when) wanted.push(['list_deploys', services[0]]);
  const missing = wanted.filter(([name, s]) => !tried(name, s).length);
  if (missing.length) {
    return reply(`I'll check ${missing.map(([n, s]) => `${WORDS[n]} of ${s}`).join(' and ')}.`, ...missing.map(([n, service]) => [n, { service }]));
  }
  const facts = {};
  for (const [name, s] of wanted) {
    const result = tried(name, s).at(-1)[1];
    if (result.is_error) return reply(`I could not check ${WORDS[name]} of ${s}. ${result.content}`);
    facts[`${name} ${s}`] = JSON.parse(result.content);
    if (Array.isArray(facts[`${name} ${s}`]) === (name === 'error_rate')) return reply(`I asked for ${WORDS[name]} of ${s} and got something else back.`);
  }
  if (compare) {
    const peaks = services.map((s) => [Math.max(...Object.values(facts[`error_rate ${s}`])), s]);
    const worst = peaks.reduce((a, b) => (b[0] > a[0] ? b : a));
    const rest = peaks.filter((p) => p[1] !== worst[1]).map(([p, s]) => `${p} for ${s}`).join(', ');
    return reply(`${worst[1]} is worse. It peaked at ${worst[0]} errors per 1,000 requests, against ${rest}.`);
  }
  const [service] = services;
  const hours = Object.entries(facts[`error_rate ${service}`]);
  const at = hours.findIndex(([, n], i) => i > 0 && n >= 5 * hours[i - 1][1]);
  if (at < 0) return reply(`${service} shows no jump in errors today. The highest was ${Math.max(...hours.map((h) => h[1]))} per 1,000 requests.`);
  const [hour, now] = hours[at];
  const rise = `Errors on ${service} went from ${hours[at - 1][1]} to ${now} per 1,000 requests at ${hour}.`;
  if (when) return reply(rise);
  const deploy = facts[`list_deploys ${service}`].filter((d) => d.at <= hour).at(-1);
  if (!deploy) return reply(`${rise} No deploy came before it.`);
  const story = `${rise} The last deploy before that was ${deploy.version} at ${deploy.at}, which changed the ${deploy.changed}.`;
  const guess = deploy.changed.replaceAll(' ', '_');
  const attempts = tried('read_config', service);
  if (!attempts.length) {
    return reply(`The jump at ${hour} follows deploy ${deploy.version}. I'll read the setting it changed.`, ['read_config', { service, key: guess }]);
  }
  const result = attempts.at(-1)[1];
  if (!result.is_error) {
    const s = JSON.parse(result.content);
    return reply(`${story} ${s.key} is ${s.value} now and was ${s.previous}. Look there first. The timing fits, and that is not proof.`);
  }
  const known = result.content.includes('Keys: ') ? result.content.split('Keys: ')[1].replace(/\.+$/, '').split(', ') : [];
  const used = attempts.map(([r]) => r.input.key);
  const better = known.find((k) => k.startsWith(guess) && !used.includes(k));
  if (better) return reply(`That key does not exist. Trying ${better}.`, ['read_config', { service, key: better }]);
  return reply(`${story} I could not read that setting. ${result.content}`);
}

/* ---------- the loop, with the reader's switches ---------- */

const MAX_TURNS = 10;

/** Asks every question on ONE list. Returns the list, and what happened for the last question. */
export function bench({ questions, errors = 'helpful', attach = 'id', keep = 'all' }) {
  const messages = [];
  let turns = [];
  let start = 0;
  let problem = null;
  for (const question of questions) {
    messages.push({ role: 'user', content: question });
    start = messages.length;
    turns = [];
    for (let n = 0; n < MAX_TURNS; n += 1) {
      const turn = { sent: messages.length };
      turns.push(turn);
      const broken = brokenRule(messages);
      if (broken) { problem = `400: ${broken}`; break; }
      const response = standIn(messages);
      turn.response = response;
      messages.push({ role: 'assistant', content: keep === 'all' ? response.content : response.content.filter((b) => b.type === 'text') });
      if (response.stop_reason !== 'tool_use') break;
      const requests = response.content.filter((b) => b.type === 'tool_use');
      const outcomes = requests.map((r) => runTool(r.name, r.input)).map(([text, failed]) => [failed && errors === 'failed' ? 'Error: failed' : text, failed]);
      if (attach === 'position') outcomes.reverse(); // the last request finished first
      turn.results = requests.map((r, i) => ({ type: 'tool_result', tool_use_id: r.id, content: outcomes[i][0], is_error: outcomes[i][1] }));
      messages.push({ role: 'user', content: turn.results });
    }
    if (problem) break;
  }
  const last = turns.at(-1).response;
  return { messages, start, turns, problem, answer: problem ? null : last.content.map((b) => b.text ?? '').join('') };
}

/* ---------- small helpers ---------- */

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
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const tail = (id) => id.slice(-2);

/** One message in a few words: who, what, and whether it holds a failure. */
function inBrief({ role, content }) {
  const inside = blocks(content);
  const requests = inside.filter((b) => b.type === 'tool_use');
  const results = inside.filter((b) => b.type === 'tool_result');
  if (results.length) {
    const failed = results.filter((r) => r.is_error).length;
    return { role, what: plural(results.length, 'result'), ids: results.map((r) => tail(r.tool_use_id)), failed, by: 'your code' };
  }
  if (requests.length) return { role, what: plural(requests.length, 'request'), ids: requests.map((r) => tail(r.id)), failed: 0, by: 'the model' };
  return { role, what: role === 'user' ? 'a question' : 'text', ids: [], failed: 0, by: role === 'user' ? 'you' : 'the model' };
}

/* ---------- <loop-bench> ---------- */

const FIRST = 'Why is checkout failing?';
const PRESETS = [FIRST, 'When did it start?', 'Which is worse, checkout or search?', 'Why is billing failing?', 'Is search failing?'];
const SWITCHES = {
  errors: ['A failed tool sends back', { helpful: 'what went wrong and which keys exist', failed: '“Error: failed”' }],
  attach: ['Results are tied to requests by', { id: 'id', position: 'finishing order' }],
  keep: ['Of each reply, your loop keeps', { all: 'the whole content', text: 'only the text' }],
};

const CSS = `
.part > loop-bench { max-width: var(--wide); clear: right; }
loop-bench { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
loop-bench :is(p, ol) { margin: 0; }
loop-bench section { padding: var(--box); }
loop-bench section + section { border-top: 1px solid var(--line); }
loop-bench label, loop-bench .lb-label { display: block; margin-bottom: .4rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
loop-bench .lb-form, loop-bench .lb-row { display: flex; flex-wrap: wrap; gap: .5rem; }
loop-bench .lb-form input { flex: 1 1 15rem; min-width: 0; min-height: 2.75rem; }
loop-bench .lb-presets { margin-top: .75rem; }
loop-bench .lb-presets .btn { min-height: 2.25rem; padding: .3rem .7rem; font-size: .875rem; text-align: left; white-space: normal; }
loop-bench .lb-switches { display: flex; flex-wrap: wrap; gap: 1rem 2rem; }
loop-bench .btn { max-width: 100%; white-space: normal; }
loop-bench .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
loop-bench .lb-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem 1rem; margin-bottom: .75rem; }
loop-bench .lb-list { padding: 0; list-style: none; }
loop-bench .lb-list li { margin: 0 0 .4rem; }
loop-bench details { border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
loop-bench summary { display: flex; flex-wrap: wrap; gap: .1rem .75rem; min-height: 2.75rem; align-items: center; padding: .4rem .8rem; cursor: pointer; font-size: .9375rem; line-height: 1.45; }
loop-bench summary code { color: var(--muted); }
loop-bench .lb-who { min-width: 7.5rem; font: 600 .875rem/1.5 var(--mono); }
loop-bench .lb-by { margin-left: auto; color: var(--muted); font-size: .8125rem; }
loop-bench pre { margin: 0; border: 0; border-top: 1px solid var(--line); border-radius: 0 0 8px 8px; background: transparent; overflow-x: auto; font-size: .8125rem; }
loop-bench .lb-answer { margin-top: .9rem; overflow-wrap: anywhere; }
loop-bench .lb-count { margin-top: .4rem; color: var(--muted); font-size: .875rem; }
loop-bench .bad { color: var(--bad); }
@media (pointer: coarse) { loop-bench .lb-presets .btn { min-height: 2.75rem; } }
.fb.lb-err { stroke: var(--bad); } .ft.lb-err { fill: var(--bad); }`;
if (!document.getElementById('loop-bench-css')) document.head.append(h('style', { id: 'loop-bench-css' }, CSS));

class LoopBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { questions: [], errors: 'helpful', attach: 'id', keep: 'all' };
    // The flow follows this element's own events, not typing in the box.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const id = `lb-${Math.random().toString(36).slice(2, 8)}`;
    this.input = h('input', { id, type: 'text', maxlength: 200, autocomplete: 'off', value: FIRST });
    this.askButton = h('button', { type: 'submit', class: 'btn primary' }, 'Ask');
    this.newButton = h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state.questions = []; this.changed(); this.input.focus({ preventScroll: true }); } }, 'Start a new list');
    this.picks = [];
    const switches = Object.entries(SWITCHES).map(([field, [label, options]]) => h('div', {},
      h('span', { class: 'lb-label' }, label),
      h('div', { class: 'lb-row', role: 'group', 'aria-label': label }, ...Object.entries(options).map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, text);
        b.sync = () => b.setAttribute('aria-pressed', String(this.state[field] === value));
        this.picks.push(b);
        return b;
      }))));
    this.list = h('ol', { class: 'lb-list' });
    this.out = h('div', { role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Your question' },
        h('label', { for: id }, 'Your question'),
        h('form', { class: 'lb-form', onsubmit: (e) => { e.preventDefault(); this.ask(); } }, this.input, this.askButton),
        h('div', { class: 'lb-row lb-presets', role: 'group', 'aria-label': 'Questions to try' },
          ...PRESETS.map((q) => h('button', { type: 'button', class: 'btn', onclick: () => { this.input.value = q; } }, q)))),
      h('section', { 'aria-label': 'Your loop' }, h('div', { class: 'lb-switches' }, ...switches)),
      h('section', { 'aria-label': 'The messages list' },
        h('div', { class: 'lb-head' }, h('strong', {}, 'The messages list'), this.newButton),
        this.list, this.out));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  ask() {
    const question = this.input.value.trim();
    if (!question || (this.state.questions.length && bench(this.state).problem)) return;
    this.state.questions.push(question);
    this.changed();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.picks.forEach((b) => b.sync());
    const { questions } = this.state;
    this.newButton.hidden = !questions.length;
    this.askButton.disabled = false;
    if (!questions.length) {
      this.list.replaceChildren();
      this.out.replaceChildren(h('p', { class: 'lb-count' }, 'Empty. The model knows nothing yet.'));
      return;
    }
    const run = bench(this.state);
    this.list.replaceChildren(...run.messages.map((m, i) => {
      const { role, what, ids, failed, by } = inBrief(m);
      const text = blocks(m.content).find((b) => b.type === 'text')?.text;
      return h('li', {}, h('details', {},
        h('summary', {}, h('span', { class: 'lb-who' }, `${i + 1} ${role}`),
          h('span', {}, ids.length ? what : cut(text ?? '', 60)), ids.length ? h('code', {}, ids.map((x) => `…${x}`).join(' ')) : null,
          failed ? h('span', { class: 'bad' }, `${failed} failed`) : null, h('span', { class: 'lb-by' }, `written by ${by}`)),
        h('pre', { tabindex: '0', role: 'region', 'aria-label': `Message ${i + 1} as JSON` }, JSON.stringify(m, null, 2))));
    }));
    const calls = run.turns.filter((t) => t.response).length;
    const tools = run.turns.reduce((n, t) => n + (t.results?.length ?? 0), 0);
    this.askButton.disabled = Boolean(run.problem);
    this.out.replaceChildren(
      h('p', { class: 'lb-answer' }, h('strong', { class: run.problem ? 'bad' : null }, run.problem ? 'The API refused the list: ' : 'Answer: '), run.problem ?? run.answer),
      h('p', { class: 'lb-count' }, `For the last question: ${plural(calls, 'answered call')} to the model, ${plural(tools, 'tool run')}. Messages sent per call: ${run.turns.map((t) => t.sent).join(', ')}.${run.problem ? ' This list cannot be continued. Change a switch or start a new one.' : ''}`));
  }
}

/* ---------- flow: loop-list ---------- */

const CODE = `response = ask_model(messages)
messages.append({"role": "assistant", "content": response["content"]})
if response["stop_reason"] != "tool_use":
    return response
messages.append(run_all(response["content"]))`;
const ROWS = 8; // at most this many messages are drawn, the newest ones

function loopList(input) {
  const state = input ? JSON.parse(input) : null;
  if (!state?.questions?.length) throw Object.assign(new Error('Press Ask above first.'), { notReady: true });
  const { messages, start, turns, problem } = bench(state);

  // s: { held, fresh, where: 'list' | 'model' | 'tools', label, bad }
  const draw = (s) => (layer, api) => {
    const { narrow } = api;
    const B = narrow
      ? { model: [6, 6, 168, 84], tools: [186, 6, 168, 84], list: [6, 132, 348] }
      : { model: [466, 30, 240, 92], tools: [466, 200, 240, 92], list: [14, 30, 400] };
    const card = (id, name, sub) => {
      const [x, y, w, bh] = B[id];
      api.box(id, x, y, w, bh, '', { on: s.where === id, k: null, rx: 10 });
      api.text(`${id}-name`, x + w / 2, y + 24, name, { anchor: 'middle' });
      if (!narrow) api.text(`${id}-sub`, x + w / 2, y + 44, sub, { anchor: 'middle', muted: true });
    };
    card('model', 'the model', 'keeps nothing');
    card('tools', 'your tools', 'run on your machine');
    const [lx, ly, lw] = B.list;
    const from = Math.max(0, s.held - ROWS);
    api.text('list-name', lx, ly - 10, from ? `messages (your list), ${from} earlier not drawn` : 'messages (your list)', { muted: true });
    messages.slice(from, s.held).forEach((m, i) => {
      const n = from + i;
      const { role, what, ids, failed } = inBrief(m);
      const label = `${n + 1} ${role}: ${what}${ids.length ? ` ${ids.join(' ')}` : ''}`;
      api.box(`m${n}`, lx, ly + i * 38, lw, 32, label, { on: s.fresh && n === s.held - 1, rx: 6, k: `m${n + 1}`, cls: failed ? 'lb-err' : '' });
    });
    if (s.where !== 'list') {
      const [x, y, w, bh] = B[s.where];
      api.box('packet', x + 10, y + bh - 36, w - 20, 28, s.label, { on: !s.bad, rx: 6, k: 'packet', cls: s.bad ? 'lb-err' : '' });
    }
  };
  const steps = [];
  const add = (s, step, packet) => {
    const from = Math.max(0, s.held - ROWS);
    const data = Object.fromEntries(messages.slice(from, s.held).map((m, i) => [`m${from + i + 1}`, m]));
    steps.push({ ...step, render: draw(s), data: packet === undefined ? data : { packet, ...data } });
  };

  add({ held: start, fresh: true, where: 'list' }, {
    caption: start > 1 ? `Your question is appended to a list that already holds ${plural(start - 1, 'message')}.` : 'Your question becomes the first message in the list.',
    why: 'This list is the only place where the run exists.',
  });
  turns.forEach((turn, t) => {
    const n = turn.sent;
    add({ held: n, where: 'model', label: `${plural(n, 'message')}`, bad: !turn.response }, turn.response ? {
      caption: `Call ${t + 1} sends the whole list: ${plural(n, 'message')}.`, line: 1,
      why: t ? 'The model starts from nothing, and reads all of it.' : '',
      ask: t === 1 ? { q: `Call 1 sent ${plural(turns[0].sent, 'message')}. How many does call 2 send?`, kind: 'number', accept: n, reveal: 'The list grew by two: the reply, and one message with every result.' } : undefined,
    } : { caption: 'The API refuses the list. The run is over.', why: problem, line: 1 }, turn.response ? { sends: plural(n, 'message') } : problem);
    if (!turn.response) return;
    const requests = turn.response.content.filter((b) => b.type === 'tool_use');
    add({ held: n + 1, fresh: true, where: 'list' }, requests.length ? {
      caption: `The reply is appended: ${plural(requests.length, 'request')}, stop_reason tool_use.`,
      why: state.keep === 'text' ? 'Only its text was kept. The requests are gone from the list.' : 'Text and requests are kept together, unchanged.', line: 2,
    } : { caption: 'The reply is appended: text only, stop_reason end_turn. The loop returns it.', why: 'The list stays. Ask again and the run goes on from here.', line: [2, 4] });
    if (!turn.results) return;
    const failed = turn.results.filter((r) => r.is_error).length;
    add({ held: n + 1, where: 'tools', label: requests.map((r) => tail(r.id)).join(' and '), bad: failed > 0 }, {
      caption: `Your code runs ${requests.map((r) => r.name).join(' and ')}.`,
      why: failed ? 'It failed. The error text becomes the result.' : 'The model is not involved in this step.', line: 5,
      ask: t === 0 && requests.length > 1 ? { q: `The reply held ${requests.length} requests. How many messages will your code append for their results?`, kind: 'number', accept: 1, reveal: `One user message, with ${requests.length} results inside, each under its own id.` } : undefined,
    }, requests);
    add({ held: n + 2, fresh: true, where: 'list' }, {
      caption: `One message is appended, with ${plural(turn.results.length, 'result')}.`,
      why: state.attach === 'position' && requests.length > 1 ? 'The ids were given out in finishing order, so the contents are swapped.' : 'Each result carries the id of its request.', line: 5,
    });
  });
  return { code: CODE, height: 350, steps };
}

if (!customElements.get('loop-bench')) customElements.define('loop-bench', LoopBench);
window.LA.flows.register('loop-list', loopList);
