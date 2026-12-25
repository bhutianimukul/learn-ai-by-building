// "Structured output" lesson: <json-lab> with two views, and the flow "constrained-steps".
// 1. The toy (default view, and the flow): VOCAB, TOY and TOY_VALID are copied from code/_lib/json_runs.py, and fits,
//    allowed and generate work as they do there. If that file changes, change this copy too. Everything is computed here.
// 2. The recording (view="runs"): read from that same file when the reader reaches the box, so there is no second copy.
//    Nothing on this page runs a model.

/* ---------- the toy (copied) ---------- */

const END = '<end>';
const VOCAB = ['Sure', 'Sorry', '!', '.', '{"', 'urgent', '":', ' true', ' false', ' yes', '}', END];
const TOY = {
  chatty: {
    '': { Sure: 0.6, '{"': 0.3, '!': 0.1 },
    Sure: { '!': 0.9, '{"': 0.1 },
    Sorry: { '.': 1 },
    '!': { '{"': 0.8, Sure: 0.2 },
    '.': { [END]: 1 },
    '{"': { urgent: 1 },
    urgent: { '":': 1 },
    '":': { ' yes': 0.5, ' true': 0.3, ' false': 0.2 },
    ' true': { '}': 0.9, '!': 0.1 },
    ' false': { '}': 0.9, '!': 0.1 },
    ' yes': { '}': 0.9, '!': 0.1 },
    '}': { [END]: 0.8, '!': 0.2 },
  },
  unwilling: {
    '': { Sorry: 0.95, '{"': 0.05 },
    Sure: { '!': 1 },
    Sorry: { '.': 1 },
    '!': { [END]: 1 },
    '.': { [END]: 1 },
    '{"': { urgent: 1 },
    urgent: { '":': 1 },
    '":': { ' false': 0.4, ' true': 0.35, ' yes': 0.25 },
    ' true': { '}': 1 },
    ' false': { '}': 1 },
    ' yes': { '}': 1 },
    '}': { [END]: 1 },
  },
};
const TOY_VALID = ['{"urgent": true}', '{"urgent": false}'];

const fits = (text) => TOY_VALID.some((whole) => whole.startsWith(text));
const allowed = (text) => VOCAB.filter((tok) => (tok === END ? TOY_VALID.includes(text) : fits(text + tok)));

/** Greedy, as in the library. One record per step: the text before it, the model's numbers, what is allowed, the numbers after the mask, the pick. */
function generate({ model, grammar, max }) {
  const tokens = [];
  const steps = [];
  let text = '';
  while (tokens.length < max) {
    const row = TOY[model][tokens.at(-1) ?? ''];
    const probs = VOCAB.map((tok) => row[tok] ?? 0);
    const ok = grammar ? allowed(text) : VOCAB;
    const kept = probs.reduce((sum, p, i) => sum + (ok.includes(VOCAB[i]) ? p : 0), 0);
    const after = probs.map((p, i) => (ok.includes(VOCAB[i]) ? p / kept : 0));
    const token = VOCAB[after.indexOf(Math.max(...after))];
    steps.push({ text, tokens: [...tokens], probs, ok, kept, after, token });
    if (token === END) return { text, tokens, steps, stop: 'end' };
    tokens.push(token);
    text += token;
  }
  return { text, tokens, steps, stop: 'max_tokens' };
}

const MAX = 12;
/** "chatty|on|12" as settings, or null. */
function settings(value) {
  const [model, grammar, max] = String(value).split('|');
  const n = Number(max);
  if (!Object.hasOwn(TOY, model) || !['on', 'off'].includes(grammar) || !max?.trim() || !Number.isInteger(n) || n < 1 || n > MAX) return null;
  return { model, grammar: grammar === 'on', max: n };
}

const parses = (text) => { try { JSON.parse(text); return true; } catch { return false; } };
/** What json.loads makes of a toy text. A toy text is JSON, starts with a word, or is an object that was cut. */
const loads = (text) => (parses(text) ? 'ok' : text.startsWith('{') ? 'fails. The text ends before the object does.' : `fails at the first character, “${text[0]}”. It looks for a JSON value there.`);

/* ---------- the recording ---------- */

const PROMPTS = { plain: 'plain', turns: 'turns' };
const WAYS = { ask: 'ask', retry: 'validate and retry', constrained: 'constrain' };
const CATEGORIES = ['billing', 'bug', 'account', 'shipping'];
const KEYS = ['category', 'order_id', 'urgent'];
const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** One top-level list or dictionary of the library, which holds only strings, numbers, True, False and None. */
function literal(source, name, close) {
  const start = source.indexOf(`\n${name} = `);
  const end = source.indexOf(`\n${close}\n`, start);
  if (start < 0 || end < 0) throw new Error(`${name} is not in the recording.`);
  const words = { True: 'true', False: 'false', None: 'null' };
  const json = source.slice(start + name.length + 4, end + 2).replace(
    /'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)"|\b(True|False|None)\b|(\d+)(?=: )|,(?=\s*[\]}])/g,
    (_, single, double, word, key) => {
      const body = single ?? double;
      if (body != null) return JSON.stringify(body.replace(/\\(.)/g, (m, c) => ({ n: '\n', t: '\t' })[c] ?? c));
      return word ? words[word] : key ? `"${key}"` : '';
    });
  return JSON.parse(json);
}

let tape = null; // {inputs, runs}, once loaded
async function readTape() {
  const r = await fetch(new URL('../code/_lib/json_runs.py', import.meta.url), { cache: 'no-cache' });
  if (!r.ok) throw new Error('The file did not arrive.');
  const source = await r.text();
  return { inputs: literal(source, 'INPUTS', ']'), runs: literal(source, 'RUNS', '}') };
}

/** The validator, with the rules and the words of problem() in the library. null means the reply fits. */
function problem(reply) {
  let data;
  try { data = JSON.parse(reply.trim()); } catch { return 'it is not JSON'; }
  if (!isObject(data)) return 'it is not a JSON object';
  if (Object.keys(data).sort().join() !== KEYS.join()) return 'the keys must be exactly category, order_id and urgent';
  if (!CATEGORIES.includes(data.category)) return 'category must be one of billing, bug, account, shipping';
  if (!(data.order_id === null || (typeof data.order_id === 'string' && /^[A-Z][0-9]{4}$/.test(data.order_id)))) return 'order_id must be null or one capital letter and four digits';
  if (typeof data.urgent !== 'boolean') return 'urgent must be true or false';
  return null;
}
const attemptsOf = (run) => run.attempts ?? [run];
const finalOf = (run) => attemptsOf(run).at(-1).reply;
function verdict(reply, gold) {
  if (problem(reply)) return 'invalid';
  const data = JSON.parse(reply);
  return KEYS.every((k) => data[k] === gold[k]) ? 'correct' : 'wrong';
}
const VERDICTS = { invalid: ['✕', 'invalid'], wrong: ['≈', 'valid, a value wrong'], correct: ['✓', 'all right'] };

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
const num = (x) => String(+x.toFixed(3));
const breaks = (s) => s.replace(/\n/g, '↵\n');

const CSS = `
.part > json-lab { max-width: var(--wide); clear: right; }
json-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
json-lab :is(p, pre, dl, dd, ol) { margin: 0; }
json-lab section { padding: var(--box); }
json-lab section + section { border-top: 1px solid var(--line); }
json-lab .jl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
json-lab .jl-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
json-lab .jl-controls { display: flex; flex-wrap: wrap; align-items: end; gap: 1rem 2rem; margin-top: 1.1rem; }
json-lab .jl-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
json-lab .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
json-lab input[type=number] { width: 6rem; }
json-lab input[aria-invalid=true] { border-color: var(--bad); }
json-lab .jl-wrong { margin-top: .6rem; color: var(--bad); font-size: .875rem; }
json-lab .jl-wrong:empty { display: none; }
json-lab .jl-chips { display: flex; flex-wrap: wrap; align-items: start; gap: .35rem; padding: 0; list-style: none; }
json-lab .jl-chip { margin: 0; padding: .2rem .5rem; border: 1px solid var(--line); border-radius: 6px; background: var(--bg); font: 400 .9375rem/1.5 var(--mono); white-space: pre; }
json-lab .jl-chip small { display: block; color: var(--muted); font: 400 .75rem/1.4 var(--sans); }
json-lab .jl-chip.low { border-color: var(--accent); }
json-lab .jl-chip.low small { color: var(--accent); }
json-lab .jl-facts { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: .35rem 1rem; margin-top: 1rem; line-height: 1.5; }
json-lab .jl-facts dt { color: var(--muted); }
json-lab table { margin: 1rem 0 0; }
json-lab :is(th, td) { padding: .45rem .75rem .45rem 0; border-top: 1px solid var(--line); text-align: left; font-weight: 400; font-variant-numeric: tabular-nums; }
json-lab thead th { border-top: 0; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
json-lab td code { white-space: pre; }
json-lab .ok { color: var(--ok); }
json-lab .bad { color: var(--bad); }
json-lab .jl-browse { display: grid; grid-template-columns: 24rem minmax(0, 1fr); gap: 1.75rem; }
json-lab .jl-browse > * { min-width: 0; }
json-lab .jl-grid { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 4px; margin-top: .9rem; }
json-lab .jl-grid button { aspect-ratio: 1; min-width: 0; padding: 0; border: 1px solid var(--line); border-radius: 5px; background: var(--bg); color: var(--muted); font: 600 .9375rem/1 var(--sans); cursor: pointer; }
json-lab .jl-grid button:hover { border-color: var(--text); }
json-lab .jl-grid button[aria-pressed=true] { outline: 2px solid var(--text); outline-offset: 1px; }
json-lab .jl-grid .invalid { border-color: var(--bad); color: var(--bad); }
json-lab .jl-grid .correct { border-color: var(--ok); color: var(--ok); }
json-lab .jl-key { margin-top: .75rem; }
json-lab .jl-detail > * + * { margin-top: .9rem; }
json-lab pre { padding: .7rem .8rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .8125rem/1.6 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
json-lab pre + p { margin-top: .4rem; }
@container (max-width: 760px) { json-lab .jl-browse { grid-template-columns: minmax(0, 1fr); } json-lab .jl-grid { max-width: 26rem; } }
@container (max-width: 560px) {
  json-lab .jl-controls { flex-direction: column; align-items: stretch; }
  json-lab :is(th, td) { font-size: .875rem; }
}
.jl-pre .ft { white-space: pre; }
.jl-bar { fill: var(--control); } .jl-bar.on { fill: var(--accent); }
.jl-ghost { fill: none; stroke: var(--line); stroke-dasharray: 4 4; }
.ft.jl-cut { fill: var(--muted); text-decoration: line-through; }
.ft.jl-ok { fill: var(--ok); } .ft.jl-bad { fill: var(--bad); }`;
if (!document.getElementById('json-lab-css')) document.head.append(h('style', { id: 'json-lab-css' }, CSS));

/* ---------- <json-lab> ---------- */

class JsonLab extends HTMLElement {
  connectedCallback() {
    if (this.built) return;
    this.built = true;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.picks = [];
    this.isRuns = this.getAttribute('view') === 'runs';
    if (this.isRuns) this.buildRuns(); else this.buildToy();
  }

  disconnectedCallback() { queueMicrotask(() => { if (!this.isConnected) this.io?.disconnect(); }); }

  /** The toy's settings, for the flow. The recording has no value. */
  get value() { return this.state && !this.isRuns ? `${this.state.model}|${this.state.grammar}|${this.state.max}` : undefined; }

  /** A labelled row of buttons for one field of the state. */
  choice(label, field, options) {
    const made = Object.entries(options).map(([value, text]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { if (this.state[field] !== value) { this.state[field] = value; this.changed(); } } }, text);
      b.sync = () => b.setAttribute('aria-pressed', String(this.state[field] === value));
      this.picks.push(b);
      return b;
    });
    return h('div', {}, h('span', { class: 'jl-label' }, label), h('div', { class: 'jl-buttons', role: 'group', 'aria-label': label }, ...made));
  }

  changed() {
    this.picks.forEach((b) => b.sync());
    if (this.isRuns) this.drawRuns();
    else { this.drawToy(); this.dispatchEvent(new Event('input', { bubbles: true })); }
  }

  /* ----- the toy ----- */

  buildToy() {
    this.state = { model: 'chatty', grammar: 'off', max: String(MAX) };
    const id = `jl-${Math.random().toString(36).slice(2, 8)}`;
    this.wrong = h('p', { class: 'jl-wrong', id: `${id}-w`, role: 'status' });
    this.field = h('input', { type: 'number', id, min: 1, max: MAX, step: 1, value: MAX, inputmode: 'numeric', 'aria-describedby': this.wrong.id,
      oninput: () => { this.state.max = this.field.value; this.changed(); } });
    this.out = h('section', { 'aria-label': 'Result', 'aria-live': 'polite' });
    this.append(
      h('section', { 'aria-label': 'Settings' },
        h('p', { class: 'jl-note' }, 'A toy model: a lookup table with numbers we chose. It is not a recording of any model.'),
        h('div', { class: 'jl-controls' },
          this.choice('Model', 'model', { chatty: 'chatty', unwilling: 'unwilling' }),
          this.choice('Grammar', 'grammar', { off: 'off', on: 'on' }),
          h('div', {}, h('label', { class: 'jl-label', for: id }, `Max tokens (1 to ${MAX})`), this.field),
          h('button', { type: 'button', class: 'btn primary', onclick: () => { this.ran = true; this.changed(); } }, 'Generate')),
        this.wrong),
      this.out);
    this.picks.forEach((b) => b.sync());
    this.drawToy();
  }

  drawToy() {
    const set = settings(this.value);
    this.field.setAttribute('aria-invalid', String(!set));
    this.wrong.textContent = set ? '' : `Max tokens must be a whole number from 1 to ${MAX}.`;
    if (!this.ran || !set) {
      this.out.replaceChildren(h('p', { class: 'jl-note' }, set ? 'Press Generate. After that, each change runs the toy again.' : 'Nothing was run with that limit.'));
      return;
    }
    const { text, tokens, steps, stop } = generate(set);
    const good = TOY_VALID.includes(text);
    const fact = (name, value, cls) => [h('dt', {}, name), h('dd', { class: cls }, value)];
    this.out.replaceChildren(
      h('span', { class: 'jl-label' }, 'The text, one box for each token'),
      h('ol', { class: 'jl-chips' }, ...tokens.map((t) => h('li', { class: 'jl-chip' }, t))),
      h('dl', { class: 'jl-facts' },
        ...fact('stopped by', stop === 'end' ? 'end' : 'the token limit'),
        ...fact('json.loads', loads(text), parses(text) ? 'ok' : 'bad'),
        ...fact('fits the schema', good ? 'yes' : 'no', good ? 'ok' : 'bad')),
      h('table', {},
        h('thead', {}, h('tr', {}, ...['step', 'token taken', 'tokens allowed', set.grammar ? 'model’s share on them' : null].filter(Boolean).map((t) => h('th', { scope: 'col' }, t)))),
        h('tbody', {}, ...steps.map((s, i) => h('tr', {}, h('td', {}, i + 1), h('td', {}, h('code', {}, s.token)), h('td', {}, `${s.ok.length} of ${VOCAB.length}`),
          set.grammar ? h('td', {}, num(s.kept)) : null)))));
  }

  /* ----- the recording ----- */

  buildRuns() {
    this.state = { prompt: 'turns', way: 'ask' };
    this.at = null; // the open message
    this.body = h('section', { 'aria-label': 'Replies' });
    this.append(
      h('section', { 'aria-label': 'What to show' },
        h('p', { class: 'jl-note' }, 'Recording: SmolLM2-135M-Instruct, run in a browser on 25 December 2026, greedy, at most 48 new tokens. Not Claude or GPT. The grammar was applied by this course’s own code.'),
        h('div', { class: 'jl-controls' }, this.choice('Prompt', 'prompt', PROMPTS), this.choice('Way', 'way', WAYS))),
      this.body);
    this.picks.forEach((b) => b.sync());
    this.waiting('The recording loads when you reach this box.');
    this.io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { this.io.disconnect(); this.load(); } }, { rootMargin: '600px' });
    this.io.observe(this);
  }

  waiting(text, again) {
    this.body.replaceChildren(h('p', { class: 'jl-note', role: 'status' }, text),
      ...(again ? [h('p', { style: 'margin-top:.75rem' }, h('button', { type: 'button', class: 'btn', onclick: () => this.load() }, 'Try again'))] : []));
  }

  async load() {
    this.waiting('Loading the recording…');
    try { tape ??= await readTape(); } catch (e) { this.waiting(`The recording could not be loaded. ${e.message}`, true); return; }
    this.counts = h('p', { role: 'status' });
    this.squares = tape.inputs.map((_, i) => h('button', { type: 'button', tabindex: i ? -1 : 0, onclick: () => this.open(i), onfocus: () => this.open(i) }));
    this.grid = h('div', { class: 'jl-grid', role: 'group', 'aria-label': '100 messages. Arrow keys move.', onkeydown: (e) => {
      const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -10, ArrowDown: 10 }[e.key];
      if (!by) return;
      e.preventDefault();
      this.squares[this.squares.indexOf(e.target) + by]?.focus();
    } }, ...this.squares);
    this.detail = h('div', { class: 'jl-detail', role: 'region', 'aria-label': 'The chosen message' });
    this.body.replaceChildren(h('div', { class: 'jl-browse' },
      h('div', {}, this.counts, this.grid, h('p', { class: 'jl-note jl-key' }, Object.values(VERDICTS).map((v) => v.join(' ')).join(' · '))),
      this.detail));
    this.drawRuns();
  }

  open(i) {
    if (this.at === i) return;
    this.at = i;
    this.squares.forEach((b, j) => { b.tabIndex = j === i ? 0 : -1; });
    this.drawRuns();
  }

  drawRuns() {
    if (!tape || !this.grid) return;
    const { prompt, way } = this.state;
    const runs = tape.runs[prompt][way];
    const tally = { invalid: 0, wrong: 0, correct: 0 };
    let calls = 0;
    runs.forEach((run, i) => {
      const v = verdict(finalOf(run), tape.inputs[i].gold);
      tally[v] += 1;
      calls += attemptsOf(run).length;
      const b = this.squares[i];
      b.className = v;
      b.textContent = VERDICTS[v][0];
      b.setAttribute('aria-label', `message ${i + 1}: ${VERDICTS[v][1]}`);
      b.setAttribute('aria-pressed', String(i === this.at));
    });
    this.counts.textContent = `invalid ${tally.invalid} · valid, a value wrong ${tally.wrong} · all right ${tally.correct} · model calls ${calls}`;
    this.detail.replaceChildren(...(this.at == null ? [h('p', { class: 'jl-note' }, 'Click a square to read the message and the reply.')] : this.describe(runs[this.at], this.at)));
  }

  describe(run, i) {
    const { text, gold } = tape.inputs[i];
    const tries = attemptsOf(run);
    const block = (label, ...kids) => h('div', {}, h('span', { class: 'jl-label' }, label), ...kids);
    const said = (reply) => { const p = problem(reply); return h('p', { class: p ? 'bad' : 'ok' }, p ? `Validator: ${p}` : 'Validator: fits the schema'); };
    const out = [
      block(`Message ${i + 1}`, h('p', {}, text)),
      block('The right answer', h('pre', {}, KEYS.map((k) => `${k}: ${JSON.stringify(gold[k])}`).join('\n'))),
      ...tries.map(({ reply }, n) => block(tries.length > 1 ? `Attempt ${n + 1} of ${tries.length}` : 'The reply', h('pre', {}, breaks(reply)), said(reply))),
    ];
    const last = finalOf(run);
    if (!problem(last)) {
      const data = JSON.parse(last);
      out.push(block('Field by field', ...KEYS.map((k) => {
        const good = data[k] === gold[k];
        return h('p', {}, h('span', { class: good ? 'ok' : 'bad', role: 'img', 'aria-label': good ? 'right' : 'wrong' }, good ? '✓' : '✕'), ` ${k}`);
      })));
    }
    if (run.tokens) {
      out.push(block('Its tokens. Under each: the share the model itself had put on the allowed tokens', h('ol', { class: 'jl-chips' }, ...run.tokens.map((t, n) => {
        const low = run.kept[n] < 0.5;
        const wanted = run.wanted[n];
        return h('li', { class: `jl-chip${low ? ' low' : ''}` }, t, h('small', {}, String(run.kept[n])), low && wanted != null ? h('small', {}, `the model wanted: ${wanted.replace(/\n/g, '↵')}`) : null);
      }))));
      if (run.kept.some((share) => share < 0.5)) out.push(h('p', { class: 'jl-note' }, 'Marked: the share was under 0.5. “The model wanted” appears where its first choice was removed.'));
    }
    return out;
  }
}

/* ---------- flow: constrained-steps ---------- */

const q = (s) => `“${s}”`;

function constrainedSteps(input) {
  const set = settings(input || 'chatty|on|12');
  if (!set) throw new Error('Set the model, the grammar and the limit in the box above.');
  const run = generate(set);
  const chatty = set.model === 'chatty';

  /** The text so far, as chips that keep their ids. */
  const written = (api, tokens) => {
    api.text('text', 6, 20, 'the text so far', { muted: true });
    let x = 6;
    tokens.forEach((t, i) => {
      const w = t.length * 9 + 14;
      api.box(`tok-${i}`, x, 32, w, 34, t, { mono: true, size: 14 }).classList.add('jl-pre');
      x += w + 4;
    });
    if (!tokens.length) api.text('empty', 6, 54, 'nothing yet', { muted: true });
  };
  /** One bar for each token that the model gave a chance. `masked` shows what the grammar leaves. */
  const bars = (s, { masked, mark }) => (layer, api) => {
    const { narrow, W } = api;
    written(api, s.tokens);
    const [left, room] = narrow ? [72, W - 72 - 58] : [96, 500];
    const shown = VOCAB.map((tok, i) => ({ tok, i, p: s.probs[i] })).filter((b) => b.p > 0).sort((a, b) => b.p - a.p);
    shown.forEach(({ tok, i, p }, row) => {
      const y = 92 + row * 42;
      const now = masked ? s.after[i] : p;
      const out = masked && !s.ok.includes(tok);
      const on = mark && tok === s.token;
      const g = api.g({ 'data-id': `bar-${i}`, 'data-k': `bar-${i}`, class: 'jl-pre' });
      g.append(
        api.h('rect', { x: 0, y, width: W, height: 34, fill: 'transparent' }),
        api.h('rect', { x: left, y: y + 5, width: Math.max(0, now * room), height: 24, rx: 3, class: `jl-bar${on ? ' on' : ''}` }),
        api.text(null, 6, y + 22, tok, { mono: true, size: 14, on, cls: out ? 'jl-cut' : '' }),
        api.text(null, left + now * room + 8, y + 22, num(now), { size: 14, on, muted: out }));
      if (masked) g.append(api.h('rect', { x: left, y: y + 5, width: p * room, height: 24, rx: 3, class: 'jl-ghost' }));
    });
    if (masked) api.text('kept', 6, 92 + shown.length * 42 + 22, `share the model gave the allowed tokens: ${num(s.kept)}`, { muted: true, k: 'kept' });
  };
  const facts = (s, masked) => Object.fromEntries(VOCAB.flatMap((token, i) => (s.probs[i] > 0
    ? [[`bar-${i}`, masked ? { token, model: s.probs[i], allowed: s.ok.includes(token), after: +s.after[i].toFixed(3) } : { token, model: s.probs[i] }]] : [])));

  const steps = run.steps.flatMap((s) => {
    const pick = q(s.token);
    if (!set.grammar) {
      return [{ caption: `The model's favourite is ${pick} (${num(Math.max(...s.probs))}). Nothing checks it.`, render: bars(s, { mark: true }), data: facts(s, false) }];
    }
    if (s.ok.length === 1 && s.kept === 1) {
      return [{ caption: `Only ${pick} fits, and the model agrees.`, render: bars(s, { masked: true, mark: true }), data: { ...facts(s, true), kept: 1 } }];
    }
    const masked = {
      caption: `The grammar allows ${s.ok.map(q).join(', ')}. The rest get 0.`,
      why: `The model had put ${num(s.kept)} of its probability on allowed tokens. The pick is ${pick}.`,
      render: bars(s, { masked: true, mark: true }), data: { ...facts(s, true), kept: +s.kept.toFixed(3) },
    };
    if (!s.text) {
      masked.ask = {
        q: `The toy wants ${chatty ? '“Sure” (0.6)' : '“Sorry” (0.95)'}. Which token does the grammar allow at the start?`,
        choices: [chatty ? 'Sure' : 'Sorry', '{"', '!', 'urgent'], accept: ['{"'],
        reveal: chatty ? 'Every valid text starts with {". The toy gave it 0.3, so 70% of its probability is removed.' : 'The toy gave {" 0.05. The grammar turns a refusal into the start of an object.',
      };
    } else if (s.ok.length > 1) {
      masked.ask = chatty
        ? { q: '“ yes” (0.5) is removed. “ true” had 0.3 and “ false” 0.2. What is “ true” after the mask?', kind: 'number', accept: 0.6, tolerance: 0.005, reveal: '0.3 ÷ 0.5 = 0.6. The two that remain keep their ratio and add up to 1.' }
        : { q: '“ yes” (0.25) is removed. “ false” had 0.4 and “ true” 0.35. What is “ false” after the mask?', kind: 'number', accept: 0.533, tolerance: 0.005, reveal: '0.4 ÷ 0.75 = 0.533. The two that remain keep their ratio and add up to 1.' };
    }
    return [{ caption: s.text ? `The model's probabilities after ${q(s.text)}.` : 'The model\'s probabilities at the start.', render: bars(s, {}), data: facts(s, false) }, masked];
  });

  const json = parses(run.text);
  const good = TOY_VALID.includes(run.text);
  const limit = run.stop === 'max_tokens';
  const last = {
    caption: limit
      ? json ? 'Stopped by the limit before the end token. Whole only by luck.' : `Stopped by the limit. ${set.grammar ? 'Every token was allowed, and this is not JSON.' : 'This is not JSON.'}`
      : good ? 'The model wrote the end token. The text is JSON and fits the schema.' : 'The model wrote the end token. The text is not JSON.',
    render: (layer, api) => {
      written(api, run.tokens);
      [['stopped by', limit ? 'the token limit' : 'the end token', ''], ['json.loads', json ? 'ok' : 'fails', json ? 'jl-ok' : 'jl-bad'], ['fits the schema', good ? 'yes' : 'no', good ? 'jl-ok' : 'jl-bad']]
        .forEach(([name, value, cls], i) => {
          api.text(`name-${i}`, 6, 112 + i * 30, name, { muted: true });
          api.text(`fact-${i}`, 140, 112 + i * 30, value, { cls, k: 'result' });
        });
    },
    data: { result: { text: run.text, stopped_by: limit ? 'max_tokens' : 'end', json, fits_the_schema: good } },
  };
  if (!set.grammar) {
    last.ask = { q: `The text is ${q(run.text)}. Will json.loads accept it?`, choices: ['yes', 'no'], accept: ['no'],
      reveal: !chatty ? `No. ${q(run.text)} is not JSON at all.` : run.text.includes('yes') ? 'No. It starts with words, and “yes” is not a JSON value.' : 'No. It starts with a word, and JSON text cannot.' };
  }
  return { height: 250, steps: [...steps, last] };
}

if (!customElements.get('json-lab')) customElements.define('json-lab', JsonLab);
window.LA.flows.register('constrained-steps', constrainedSteps);
