// "Testing code that calls a model" lesson: <replay-key> and the flow "replay-lookup".
// The tickets, the replies and the names of the two models are read from code/_lib/model_tests.py, the file the lesson's
// cells use, so there is no second copy. problem() and triage() below follow the functions of the same name there: if
// those change, change these too. Nothing on this page runs a model.

/* ---------- the recording ---------- */

/** One top-level list of the library, which holds only lists, tuples, dictionaries, strings, True, False and None. */
function literal(source, name) {
  const start = source.indexOf(`\n${name} = [`);
  if (start < 0) throw new Error(`${name} is not in the recording.`);
  const rest = source.slice(start + name.length + 4);
  const line = rest.indexOf('\n');
  const end = rest[line - 1] === ']' ? line : rest.indexOf('\n]\n') + 2;
  const words = { True: 'true', False: 'false', None: 'null' };
  return JSON.parse(rest.slice(0, end).replace(
    /'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|\b(True|False|None)\b|,(?=\s*[\]})])|([()])/g,
    (_, single, double, word, paren) => {
      const body = single ?? double;
      if (body != null) return JSON.stringify(body.replace(/\\(.)/g, (m, c) => ({ n: '\n', t: '\t' })[c] ?? c));
      return word ? words[word] : paren ? { '(': '[', ')': ']' }[paren] : '';
    }));
}
function constant(source, name) {
  const found = source.match(new RegExp(`\\n${name} = "([^"]+)"`));
  if (!found) throw new Error(`${name} is not in the recording.`);
  return found[1];
}

const RECORDED_TICKET = 'bill1a';
const OTHER_TICKET = 'acco2c';

/** What the box and the flow need: the two models, the two tickets, the categories, and one real reply for each request. */
function readTape(source) {
  const tickets = literal(source, 'TICKETS');
  const at = (id) => {
    const i = tickets.findIndex((t) => t.id === id);
    if (i < 0) throw new Error(`Ticket ${id} is not in the recording.`);
    return i;
  };
  const reply = (table, id) => {
    const [text, cut] = literal(source, table)[at(id)];
    return { text, stop_reason: cut ? 'max_tokens' : 'end' };
  };
  const examples = literal(source, 'EXAMPLES').length;
  return {
    small: constant(source, 'MODEL_SMALL'),
    large: constant(source, 'MODEL_LARGE'),
    categories: literal(source, 'CATEGORIES'),
    ticket: tickets[at(RECORDED_TICKET)].text,
    other: tickets[at(OTHER_TICKET)].text,
    turns: [...Array(examples).fill('user, assistant'), 'user'].join(', '), // the roles of the messages, in order
    replies: {
      nothing: reply('_SMALL_TURNS', RECORDED_TICKET),
      prompt: reply('_SMALL_PLAIN', RECORDED_TICKET),
      model: reply('_LARGE_TURNS', RECORDED_TICKET),
      ticket: reply('_SMALL_TURNS', OTHER_TICKET),
      max_tokens: null, // never run
    },
  };
}

let tape = null;

/* ---------- the product under test, as in model_tests.py ---------- */

function problem(data) {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) return 'it is not a JSON object';
  if (Object.keys(data).sort().join() !== 'category,order_id,urgent') return 'the keys must be exactly category, order_id and urgent';
  if (!tape.categories.includes(data.category)) return 'category must be one of billing, bug, account, shipping';
  if (!(data.order_id === null || (typeof data.order_id === 'string' && /^[A-Z][0-9]{4}$/.test(data.order_id)))) return 'order_id must be null or one capital letter and four digits';
  if (typeof data.urgent !== 'boolean') return 'urgent must be true or false';
  return null;
}
const human = (why) => ({ queue: 'human', order_id: null, urgent: null, why });
function triage(answer) {
  if (answer.stop_reason !== 'end') return human(answer.stop_reason === 'max_tokens' ? 'cut_off' : 'not_finished');
  let data;
  try { data = JSON.parse(answer.text); } catch { return human('not_json'); }
  if (problem(data)) return human('bad_shape');
  return { queue: data.category, order_id: data.order_id, urgent: data.urgent, why: null };
}

/* ---------- the key ---------- */

const FIELDS = { ticket: 'the ticket', prompt: 'the prompt', model: 'the model', max_tokens: 'max_tokens' }; // order of the checkboxes
const KEY_ORDER = ['model', 'max_tokens', 'prompt', 'ticket'];
const CHANGES = {
  nothing: 'nothing',
  prompt: 'the prompt was put into one message',
  model: 'the model was swapped',
  max_tokens: 'max_tokens was raised to 96',
  ticket: 'another ticket arrives',
};
const DEFAULTS = { fields: ['ticket'], change: 'nothing' };

/** Everything that follows from the two choices. */
function lookup({ fields, change }) {
  const day1 = { model: tape.small, max_tokens: 48, prompt: 'turns', ticket: tape.ticket };
  const swap = { model: tape.large, max_tokens: 96, prompt: 'one message', ticket: tape.other };
  const today = change === 'nothing' ? day1 : { ...day1, [change]: swap[change] };
  const parts = (request) => KEY_ORDER.filter((f) => fields.includes(f)).map((f) => `${f}=${request[f]}`);
  const key = (request) => parts(request).join(' | ') || '(nothing)';
  const hit = key(day1) === key(today);
  const kind = !hit ? 'miss' : change === 'nothing' ? 'true' : change === 'ticket' ? 'wrong' : 'stale';
  return { day1, today, key1: key(day1), key2: key(today), parts1: parts(day1), parts2: parts(today), hit, kind,
    replayed: tape.replies.nothing, real: tape.replies[change] };
}
function verdict({ kind }, change) {
  if (kind === 'miss') return 'An honest miss. The test fails and says a recording is missing.';
  if (kind === 'true') return 'A true hit. The request is the one that was recorded.';
  if (kind === 'wrong') return 'A wrong hit. The test got the reply to a different ticket.';
  return change === 'max_tokens'
    ? 'A stale hit. The limit changed, and the test is answered with a reply made under the old one.'
    : 'A stale hit. The test is green on a reply the model does not give to today’s request.';
}
const machine = (change) => (change === 'model' ? 'a GitHub Actions runner' : 'a desktop browser');
const orderText = (r) => r.order_id ?? 'none';
/** What triage returned, as short lines and as words. */
const lines = (r) => (r.queue === 'human' ? ['queue: human', `why: ${r.why}`] : [`queue: ${r.queue}`, `order: ${orderText(r)}`, `urgent: ${r.urgent ? 'yes' : 'no'}`]);
const inWords = (r) => (r.queue === 'human' ? `a person reads it (${r.why})` : `queue ${r.queue}, order ${orderText(r)}, ${r.urgent ? 'urgent' : 'not urgent'}`);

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

const CSS = `
.part > replay-key { max-width: var(--wide); clear: right; }
replay-key { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
replay-key :is(p, pre, dl, dd) { margin: 0; }
.part replay-key h4 { margin: 0 0 .6rem; }
replay-key section { padding: var(--box); }
replay-key section + section { border-top: 1px solid var(--line); }
replay-key .rk-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
replay-key .rk-label { display: block; margin: 1rem 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
replay-key dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: .3rem 1rem; margin-top: .75rem; line-height: 1.5; }
replay-key dt { color: var(--muted); }
replay-key dd { overflow-wrap: anywhere; }
replay-key pre { padding: .7rem .8rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .875rem/1.6 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
replay-key pre + p { margin-top: .4rem; }
replay-key .rk-controls { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.25rem 2rem; }
replay-key fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
replay-key legend { margin-bottom: .3rem; padding: 0; font-weight: 600; }
replay-key .rk-pick { display: flex; align-items: center; gap: .65rem; min-height: 2.5rem; line-height: 1.4; cursor: pointer; }
replay-key .rk-pick input { flex: none; width: 1.15rem; height: 1.15rem; margin: 0; }
replay-key fieldset .btn { margin-top: .4rem; }
replay-key .rk-outcome { margin-top: 1.1rem; font-size: 1.125rem; font-weight: 600; }
replay-key .rk-pair { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0 1.5rem; }
replay-key .rk-pair > * { min-width: 0; }
replay-key .rk-verdict { margin-top: 1.1rem; padding-top: .9rem; border-top: 1px solid var(--line); font-weight: 600; line-height: 1.5; }
replay-key .ok { color: var(--ok); }
replay-key .bad { color: var(--bad); }
@container (max-width: 640px) {
  replay-key :is(.rk-controls, .rk-pair) { grid-template-columns: minmax(0, 1fr); }
  replay-key .rk-pick { min-height: 2.75rem; }
}
.rk-pre .ft { white-space: pre; }
.fb.rk-bad { stroke: var(--bad); } .fb.rk-ok { stroke: var(--ok); } .fb.rk-none { stroke-dasharray: 5 5; }`;
if (!document.getElementById('replay-key-css')) document.head.append(h('style', { id: 'replay-key-css' }, CSS));

/* ---------- <replay-key> ---------- */

class ReplayKey extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { fields: [...DEFAULTS.fields], change: DEFAULTS.change };
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.load();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  async load() {
    this.wait('Loading the recording…');
    try {
      if (!tape) {
        const r = await fetch(new URL('../code/_lib/model_tests.py', import.meta.url), { cache: 'no-cache' });
        if (!r.ok) throw new Error('The file did not arrive.');
        tape = readTape(await r.text());
      }
    } catch (e) {
      this.wait(`The recording could not be loaded. ${e.message}`, true);
      register('The recording could not be loaded. Press Try again in the box above.');
      return;
    }
    this.build();
    register();
  }

  wait(text, again) {
    this.replaceChildren(h('section', {}, h('p', { class: 'rk-note', role: 'status' }, text),
      again ? h('p', { style: 'margin-top:.75rem' }, h('button', { type: 'button', class: 'btn', onclick: () => this.load() }, 'Try again')) : null));
  }

  build() {
    const uid = `rk-${Math.random().toString(36).slice(2, 8)}`;
    const { day1, replayed } = lookup(DEFAULTS);
    const pick = (type, value, label, checked, onchange) => {
      const input = h('input', { type, name: `${uid}-${type}`, value, checked, onchange });
      return [input, h('label', { class: 'rk-pick' }, input, h('span', {}, label))];
    };
    const boxes = Object.entries(FIELDS).map(([field, label]) => pick('checkbox', field, label, this.state.fields.includes(field), () => this.tick()));
    this.boxes = boxes.map(([input]) => input);
    const radios = Object.entries(CHANGES).map(([change, label]) => pick('radio', change, label, this.state.change === change,
      () => { this.state.change = change; this.changed(); }));

    this.key1 = h('pre');
    this.key2 = h('pre');
    this.outcome = h('p', { class: 'rk-outcome', role: 'status' });
    this.pair = h('div', { class: 'rk-pair' });
    this.verdict = h('p', { role: 'status' });
    const fact = (name, value) => [h('dt', {}, name), h('dd', {}, value)];

    this.replaceChildren(
      h('section', { 'aria-label': 'Recorded on day 1' },
        h('h4', {}, 'Recorded on day 1'),
        h('p', { class: 'rk-note' }, `Recording: ${tape.small}, run in ${machine('nothing')} on 25 December 2026. Nothing in this box calls a model.`),
        h('dl', {}, ...fact('model', day1.model), ...fact('max_tokens', String(day1.max_tokens)),
          ...fact('prompt', 'turns (the examples are earlier turns)'), ...fact('ticket', day1.ticket)),
        h('span', { class: 'rk-label' }, 'The reply'), h('pre', {}, replayed.text)),
      h('section', { 'aria-label': 'Your choices' },
        h('div', { class: 'rk-controls' },
          h('fieldset', {}, h('legend', {}, 'What goes into the key'), ...boxes.map(([, label]) => label),
            h('button', { type: 'button', class: 'btn', onclick: () => { this.boxes.forEach((b) => { b.checked = true; }); this.tick(); } }, 'Tick all')),
          h('fieldset', {}, h('legend', {}, 'What changed since the recording'), ...radios.map(([, label]) => label)))),
      h('section', { 'aria-label': 'Result' },
        h('span', { class: 'rk-label', style: 'margin-top:0' }, 'Key on recording day'), this.key1,
        h('span', { class: 'rk-label' }, 'Key today'), this.key2,
        h('p', { class: 'rk-note' }, 'In code this text is hashed.'),
        this.outcome, this.pair, this.verdict));
    this.draw();
  }

  tick() {
    this.state.fields = this.boxes.filter((b) => b.checked).map((b) => b.value);
    this.changed();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { change } = this.state;
    const found = lookup(this.state);
    this.key1.textContent = found.key1;
    this.key2.textContent = found.key2;
    this.outcome.textContent = found.hit ? 'HIT. The two keys are equal.' : 'MISS. The two keys differ.';
    const block = (label, ...kids) => h('div', {}, h('span', { class: 'rk-label' }, label), ...kids);
    const reply = (answer) => [
      h('pre', {}, answer.text),
      answer.stop_reason === 'max_tokens' ? h('p', { class: 'rk-note' }, 'Cut off at 48 tokens (stop reason max_tokens).') : null,
      h('p', {}, `triage returns: ${inWords(triage(answer))}`)];
    this.pair.replaceChildren(...(!found.hit
      ? [block('Replay gives the test:', h('p', {}, 'An error, CassetteMiss. No reply reaches the code.'))]
      : [
        block('Replay gives the test:', ...reply(found.replayed)),
        change === 'nothing' ? block('The model’s reply to today’s request:', h('p', {}, 'The same recording. Today’s request is the one that was recorded.'))
          : !found.real ? block('The model’s reply to today’s request:', h('p', {}, 'No recording at 96 tokens, so this page cannot show it.'))
            : block('The model’s reply to today’s request (a recording too):', ...reply(found.real),
              change === 'model' ? h('p', { class: 'rk-note' }, `${tape.large}, recorded on a different machine: ${machine('model')}. The ${tape.small} reply was recorded in ${machine('nothing')}. This is not a comparison of the two models.`) : null),
      ]));
    this.verdict.className = `rk-verdict ${['true', 'miss'].includes(found.kind) ? 'ok' : 'bad'}`;
    this.verdict.textContent = verdict(found, change);
  }
}

/* ---------- flow: replay-lookup ---------- */

const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** Lines of at most `n` characters, broken at spaces. Indentation stays. */
function wrap(text, n) {
  return text.split('\n').flatMap((line) => {
    const out = [];
    let rest = line;
    while (rest.length > n) {
      const at = rest.lastIndexOf(' ', n);
      const end = at > rest.search(/\S/) ? at : n;
      out.push(rest.slice(0, end));
      rest = rest.slice(end).trimStart();
    }
    return [...out, rest];
  });
}

const NOW = {
  nothing: () => 'Nothing changed.',
  prompt: () => 'The prompt is now one message.',
  model: () => `The model is now ${tape.large}.`,
  max_tokens: () => 'max_tokens is now 96.',
  ticket: () => 'A different ticket arrived.',
};

function replayLookup(input) {
  const state = input ? JSON.parse(input) : DEFAULTS;
  const { fields, change } = state;
  const found = lookup(state);
  const { day1, today, hit, replayed, real } = found;
  const changed = change !== 'nothing';
  const judged = verdict(found, change);
  const roles = { turns: tape.turns, 'one message': 'user' };

  /* ----- drawing: side by side, or one above the other when narrow ----- */

  const LINE = 20;
  const tall = (rows) => rows.length * LINE + 16;
  /** A box of left-aligned lines in the code font. `marked` lines are drawn in the accent colour. */
  const card = (api, id, x, y, w, rows, { cls = '', k = id, marked = [] } = {}) => {
    const g = api.g({ 'data-id': id, 'data-k': k, class: 'fbox rk-pre' });
    g.append(api.h('rect', { x, y, width: w, height: tall(rows), rx: 8, class: `fb ${cls}` }),
      ...rows.map((row, i) => api.text(null, x + 12, y + 23 + i * LINE, row, { mono: true, on: marked.includes(i) })));
    return y + tall(rows);
  };
  const columns = (api) => (api.narrow ? { chars: 35, w: 348 } : { chars: 30, w: 340 });

  const request = (withKey) => (layer, api) => {
    const w = api.narrow ? 348 : 350;
    KEY_ORDER.forEach((f, i) => {
      const [x, y] = api.narrow ? [6, 6 + i * 60] : [6 + (i % 2) * 358, 6 + Math.floor(i / 2) * 62];
      const out = withKey && !fields.includes(f);
      api.box(`field-${f}`, x, y, w, 52, cut(String(today[f]), 37), { on: f === change, dim: out, k: f,
        sub: [f, f === change ? 'changed' : '', out ? 'not in the key' : ''].filter(Boolean).join(', ') });
    });
    if (!withKey) return;
    const y = api.narrow ? 270 : 154;
    api.text('name-today', 6, y, 'key today', { muted: true });
    const { chars } = columns(api);
    card(api, 'key-today', 6, y + 10, w, found.parts2.length ? found.parts2.flatMap((p) => wrap(p, chars)) : [found.key2], { k: 'key today' });
  };

  const compare = (layer, api) => {
    const { chars, w } = columns(api);
    const rows = (parts, others) => {
      const all = [];
      const marked = [];
      parts.forEach((p, i) => wrap(p, chars).forEach((row) => { if (p !== others[i]) marked.push(all.length); all.push(row); }));
      return { all: all.length ? all : ['(nothing)'], marked };
    };
    const [a, b] = [rows(found.parts1, found.parts2), rows(found.parts2, found.parts1)];
    const sign = hit ? '=' : '≠';
    api.text('name-day1', 6, 20, 'key on recording day', { muted: true });
    const end = card(api, 'key-day1', 6, 30, w, a.all, { marked: a.marked, k: 'key on recording day' });
    let low;
    if (api.narrow) {
      api.text('sign', 180, end + 27, sign, { anchor: 'middle', size: 24, on: true });
      api.text('name-today', 6, end + 46, 'key today', { muted: true });
      low = card(api, 'key-today', 6, end + 56, w, b.all, { marked: b.marked, k: 'key today' });
    } else {
      api.text('sign', 360, 30 + tall(a.all) / 2 + 8, sign, { anchor: 'middle', size: 24, on: true });
      api.text('name-today', 374, 20, 'key today', { muted: true });
      low = Math.max(end, card(api, 'key-today', 374, 30, w, b.all, { marked: b.marked, k: 'key today' }));
    }
    api.text('outcome', 6, low + 30, hit ? 'Hit: the two keys are equal.' : 'Miss: the two keys differ.', { k: 'outcome' });
  };

  /** One reply (or error), an arrow, and what comes of it. Returns the y below both. */
  const row = (api, y, id, { from, rows, to, result, cls = '', edge = '', keys = [id, `${id}-result`] }) => {
    const { chars, w } = columns(api);
    const left = rows.flatMap((r) => wrap(r, chars));
    api.text(`${id}-from`, 6, y + 14, from, { muted: true });
    const end = card(api, id, 6, y + 24, w, left, { cls, k: keys[0] });
    if (api.narrow) {
      api.arrow(`${id}-go`, 24, end + 2, 24, end + 28, {});
      api.text(`${id}-to`, 44, end + 20, to, { muted: true });
      return card(api, `${id}-result`, 6, end + 31, w, result, { cls: edge, k: keys[1] });
    }
    api.arrow(`${id}-go`, 350, y + 44, 396, y + 44, {});
    api.text(`${id}-to`, 400, y + 14, to, { muted: true });
    return Math.max(end, card(api, `${id}-result`, 400, y + 24, 314, result, { cls: edge, k: keys[1] }));
  };
  const replay = (api, edge, seen = '') => row(api, 6, 'replayed', { from: 'the recorded reply', rows: [replayed.text], to: `triage returns${seen}`, result: lines(triage(replayed)), edge });
  const missed = (layer, api) => {
    row(api, 6, 'miss', { from: 'the replay raises', rows: ['CassetteMiss', 'no recording under this key'], to: 'the test', result: ['red'], cls: 'rk-bad', keys: ['miss', null] });
  };
  const both = (last) => (layer, api) => {
    const y = replay(api, last ? 'rk-bad' : '', last ? ', and the test is green' : '') + 20;
    if (real) {
      row(api, y, 'today', { from: 'the reply to today’s request', rows: [real.text, ...(real.stop_reason === 'max_tokens' ? ['[cut off at 48 tokens]'] : [])],
        to: 'triage would return', result: lines(triage(real)) });
    } else {
      row(api, y, 'today', { from: 'the reply to today’s request', rows: ['no recording at 96 tokens'], to: 'triage would return', result: ['unknown'], cls: 'rk-none', edge: 'rk-none', keys: ['today', null] });
    }
  };

  /* ----- the steps ----- */

  const boxData = Object.fromEntries(KEY_ORDER.map((f) => [f, f === 'prompt' ? { prompt: today.prompt, 'message roles': roles[today.prompt] } : String(today[f])]));
  const ticked = Object.keys(FIELDS).filter((f) => fields.includes(f)).map((f) => FIELDS[f]);
  const changedName = FIELDS[change];
  const steps = [
    { caption: 'The test calls triage. Your code builds today’s request.', why: NOW[change](), render: request(false), data: boxData },
    { caption: 'The replay makes a key from the fields you ticked.', why: 'Anything left out can change without the key noticing.', render: request(true),
      data: { ...boxData, 'key today': found.key2 } },
    {
      caption: hit ? 'The two keys are equal.' : 'The two keys differ.', render: compare,
      data: { 'key on recording day': found.key1, 'key today': found.key2, outcome: hit ? 'hit' : 'miss' },
      // The player remembers an answered question by its text, so the text names the settings.
      ask: {
        q: `In the key: ${ticked.join(', ') || 'nothing'}. ${NOW[change]()} The cassette has one entry, filed under the key made on recording day. Is this a hit or a miss?`,
        choices: ['Hit', 'Miss'], accept: [hit ? 'Hit' : 'Miss'],
        reveal: !hit ? `The field that differs is ${changedName}.`
          : `No ticked field differs.${changed ? ` What changed is ${changedName}, and it is not in the key.` : ''}`,
      },
    },
  ];
  if (!hit) {
    steps.push({ caption: 'Miss. Replay raises CassetteMiss. The test is red, and the message says a recording is missing.', why: 'An honest miss. The model is not called.',
      render: missed, data: { miss: 'CassetteMiss: no recording under this key.' } });
    return { height: 230, steps };
  }
  const first = { replayed, 'replayed-result': triage(replayed) };
  if (!changed) {
    steps.push({ caption: judged, why: 'The model is not called. Nothing changed, so the recording still answers this request.',
      render: (layer, api) => { replay(api, 'rk-ok'); }, data: first });
    return { height: 230, steps };
  }
  const second = real ? { today: real, 'today-result': triage(real) } : { today: 'We never ran this request with max_tokens at 96.' };
  steps.push(
    { caption: 'Hit. Replay returns the recorded reply. The model is not called.', render: (layer, api) => { replay(api, ''); }, data: first },
    {
      caption: real ? 'The replayed reply, and the model’s own reply to today’s request.' : 'The replayed reply. There is no reply at 96 tokens to compare it with.',
      why: change === 'model' ? `Recorded on two machines: ${day1.model} in ${machine('nothing')}, ${today.model} on ${machine('model')}. Not a comparison of the two models.`
        : real ? `Both are recordings of ${day1.model} in ${machine(change)}.` : 'Every run in our recording had a limit of 48.',
      render: both(false), data: { ...first, ...second },
      ask: {
        q: `${NOW[change]()} Is the replayed reply the one the model gives to today’s request?`,
        choices: ['Yes', 'No', 'This page cannot know'], accept: [real ? 'No' : 'This page cannot know'],
        reveal: real ? `Replayed: ${inWords(triage(replayed))}. Today’s request: ${inWords(triage(real))}.` : 'We never ran this request with a limit of 96, so there is nothing to compare.',
      },
    },
    { caption: judged, why: 'Put everything that is sent into the key.', render: both(true), data: { ...first, ...second } });
  return { height: 230, steps };
}

/** The flow waits for the recording. Registering again makes the player draw it. */
function register(problemText) {
  window.LA.flows.register('replay-lookup', tape ? replayLookup : () => {
    throw Object.assign(new Error(problemText ?? 'The recording is loading.'), { notReady: true });
  });
}

register();
if (!customElements.get('replay-key')) customElements.define('replay-key', ReplayKey);
