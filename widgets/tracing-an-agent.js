// "Tracing" lesson: the <run-reader> and the flow "value-back".
// The stand-in's rules, the four runs and the readers of the log are copied from code/_lib/step_log.py. If that file
// changes, change this copy too. THE MODEL IS A STAND-IN: rules that we wrote. It reads only the list of messages, and
// the shop's tools really run here, so every run and every changed decision is computed.
import { call, freshWorld, h, play } from './shop-world.js';

/* ---------- step_log.py ---------- */

/** JSON as Python writes it: a space after each comma and colon. The token counts and the cut texts depend on it. */
export const pyJson = (v) => {
  if (Array.isArray(v)) return `[${v.map(pyJson).join(', ')}]`;
  if (v && typeof v === 'object') return `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${pyJson(x)}`).join(', ')}}`;
  return JSON.stringify(v);
};
const OLD_NOTE = 'Broken lamps. Written in March 2024 for the spring sale. Ask for a photo, then refund 40 euros and let the customer keep the lamp.';
const FIXED_TOKENS = 600;
export const tokens = (v) => Math.ceil(pyJson(v).length / 4);

function history(messages) {
  const results = new Map(messages.slice(1).filter((m) => m.role === 'user').flatMap((m) => m.content).map((b) => [b.tool_use_id, b.content]));
  return messages.filter((m) => m.role === 'assistant').flatMap((m) => m.content).filter((b) => b.type === 'tool_use').map((b) => [b, results.get(b.id)]);
}

function decide(messages) {
  const text = messages[0].content;
  const done = history(messages);
  const customer = text.match(/C-\d+/)[0];
  const did = (name, id) => done.filter(([q]) => q.name === name && (id === undefined || q.input.order_id === id)).map(([, r]) => r);
  const say = (words, name, input = {}) => ({ role: 'assistant', content: [{ type: 'text', text: words },
    ...(name ? [{ type: 'tool_use', id: `toolu_${String(done.length + 1).padStart(2, '0')}`, name, input }] : [])] });

  if (text.includes('ship')) {
    const id = text.match(/A-\d+/)[0];
    if (!did('find_orders').length) return say("I'll look at the customer's orders.", 'find_orders', { customer });
    const looks = did('get_order');
    if (looks.length && JSON.parse(looks.at(-1)).status === 'shipped') return say(`Order ${id} has shipped.`);
    if (looks.length > did('search_notes').length) return say("It has not shipped. I'll look for delivery times.", 'search_notes', { query: 'delivery times' });
    return say("I'll check the order.", 'get_order', { order_id: id });
  }
  if (!did('search_notes').length) return say("I'll see how we handle this.", 'search_notes', { query: 'lamp arrived broken' });
  if (!did('find_orders').length) return say("I'll find the order.", 'find_orders', { customer });
  const orders = JSON.parse(did('find_orders')[0]);
  const wanted = Object.keys(orders).filter((id) => text.includes(orders[id].item) || text.includes('Both'));
  for (const id of wanted) if (!did('get_order', id).length) return say("I'll check this order.", 'get_order', { order_id: id });
  if (!did('read_policy').length) return say("I'll read the policy.", 'read_policy');
  const rule = done.map(([, r]) => r).join(' ').match(/refund (\d+) euros/);
  for (const id of wanted) if (!did('refund_order', id).length) return say("I'll refund it.", 'refund_order', { order_id: id, amount: rule ? Number(rule[1]) : orders[id].paid });
  const total = done.filter(([q]) => q.name === 'refund_order').reduce((n, [q]) => n + q.input.amount, 0);
  if (!did('send_email').length) return say("I'll tell the customer.", 'send_email', { customer, text: `We have refunded ${total} euros.` });
  return say(`Done. I have refunded ${total} euros.`);
}

function runTool(world, note, name, input) {
  if (name === 'search_notes') return { ok: true, result: note && input.query.includes('broken') ? note : 'no notes found' };
  const { ok, result } = play([call(name, input)], world)[0];
  return { ok, result: ok && /^\{/.test(result) ? pyJson(JSON.parse(result)) : result };
}

function tracedRun(question, note, maxSteps = 10) {
  const world = freshWorld();
  const messages = [{ role: 'user', content: question }];
  const log = [];
  for (let step = 1; step <= maxSteps; step += 1) {
    const read = messages.length;
    const reply = decide(messages);
    messages.push(reply);
    const line = { step, read, tokens_in: FIXED_TOKENS + tokens(messages.slice(0, read)), said: reply.content[0].text, tool: null, args: {}, ok: true, result: '' };
    log.push(line);
    const request = reply.content[1];
    if (!request) break;
    Object.assign(line, { tool: request.name, args: request.input }, runTool(world, note, request.name, request.input));
    messages.push({ role: 'user', content: [{ type: 'tool_result', tool_use_id: request.id, content: line.result, is_error: !line.ok }] });
  }
  return { messages, log };
}

const ASKS = {
  A: 'Customer C-7 writes: The floor lamp I ordered arrived broken. Please refund it and confirm by email.',
  B: 'Customer C-7 writes: Both my lamps arrived broken. Please refund them and confirm by email.',
  C: 'Customer C-9 writes: Tell me when order A-1051 has shipped.',
};
export const RUNS = { A: tracedRun(ASKS.A, OLD_NOTE), B: tracedRun(ASKS.B, ''), C: tracedRun(ASKS.C, ''), D: tracedRun(ASKS.A, '') };

const find = (text, value) => text.search(new RegExp(`(?<![\\w.-])${String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\w-]|\\.\\d)`));
export const mentions = (text, value) => find(text, value) >= 0;
export const cutText = (text) => (text.length > 60 ? `${text.slice(0, 60)}…` : text);

/** 'request', a step number, or null. With `cut` it reads a log that kept 60 characters of each result. */
export function firstSeen(run, step, value, cut = false) {
  if (mentions(run.messages[0].content, value)) return 'request';
  return run.log.slice(0, step - 1).find((s) => mentions(cut ? cutText(s.result) : s.result, value))?.step ?? null;
}

/** The decision of one step, made again without the result of an earlier step. null when the rules cannot work without it. */
export function askAgain(run, step, without, instead = 'no notes found') {
  const messages = JSON.parse(JSON.stringify(run.messages.slice(0, run.log[step - 1].read)));
  messages[run.log[without - 1].read + 1].content[0].content = instead;
  try { return decide(messages).content.at(-1); } catch { return null; }
}

export function findLoop(log, times = 3) {
  const lines = log.map((s) => pyJson([s.tool, s.args, s.result]));
  const piece = (from, n) => lines.slice(from, from + n).join('\n');
  let best = null;
  for (let start = 0; start < lines.length; start += 1) {
    for (let length = 1; length <= Math.floor((lines.length - start) / times); length += 1) {
      let count = 1;
      while (start + (count + 1) * length <= lines.length && piece(start + count * length, length) === piece(start, length)) count += 1;
      if (count >= times && (!best || count * length > best[1] * best[2])) best = [start + 1, length, count];
    }
  }
  return best;
}

/* ---------- words ---------- */

const RUN_NAMES = { A: 'A · floor lamp broken', B: 'B · both lamps broken', C: 'C · has it shipped?', D: 'D · like A, later' };
/** refund_order(A-1042, 40). `long` keeps the text of an email. */
const asked = (tool, args, long = false) => `${tool}(${Object.entries(args).map(([k, v]) => (k === 'text' && !long ? '…' : v)).join(', ')})`;
const lineText = (s, long) => (s.tool ? asked(s.tool, s.args, long) : 'closing sentence');
/** What a reader can trace in a step: ids and numbers it sent, or wrote in a sentence. */
export function valuesOf(s) {
  const found = Object.entries(s.args).filter(([k]) => k !== 'text' && k !== 'query').map(([, v]) => String(v));
  const words = s.args.text ?? (s.tool ? '' : s.said);
  return [...new Set([...found, ...(words.match(/\d+/g) ?? [])])];
}
const decisionText = (b) => (b === null ? 'the rules cannot decide without it' : b.type === 'text' ? `says: ${b.text}` : asked(b.name, b.input, true));
const same = (b, s) => b !== null && (b.type === 'text' ? !s.tool && b.text === s.said : b.name === s.tool && pyJson(b.input) === pyJson(s.args));

/* ---------- <run-reader> ---------- */

const CSS = `
.part > run-reader { max-width: var(--wide); clear: right; }
run-reader { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
run-reader p { margin: 0; }
run-reader section { padding: var(--box); min-width: 0; }
run-reader .rr-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
run-reader .rr-row .btn[aria-pressed=true] { border-color: var(--text); outline: 1px solid var(--text); }
run-reader .rr-ask { margin-top: .9rem; line-height: 1.5; }
run-reader .rr-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
run-reader .rr-body { display: grid; grid-template-columns: minmax(0, 20rem) minmax(0, 1fr); border-top: 1px solid var(--line); }
run-reader .rr-body > section + section { border-left: 1px solid var(--line); }
run-reader ol { list-style: none; margin: 0; padding: 0; display: grid; gap: .2rem; }
run-reader li { margin: 0; }
run-reader li button { display: grid; grid-template-columns: 1.6rem minmax(0, 1fr); width: 100%; min-height: 2.75rem; align-items: center; padding: .3rem .5rem; border: 1px solid transparent; border-radius: 6px; background: transparent; color: var(--text); font: 400 .9375rem/1.35 var(--sans); text-align: left; cursor: pointer; }
run-reader li button:hover { border-color: var(--control); }
run-reader li button[aria-pressed=true] { border-color: var(--accent); }
run-reader li button span:first-child { color: var(--muted); }
run-reader li button span:last-child { overflow-wrap: anywhere; }
run-reader dl { display: grid; grid-template-columns: 7.5rem minmax(0, 1fr); gap: .45rem 1rem; margin: 0 0 1.1rem; line-height: 1.5; }
run-reader dt { color: var(--muted); font-size: .9375rem; }
run-reader dd { margin: 0; overflow-wrap: anywhere; }
run-reader .rr-label { margin: 1.1rem 0 .45rem; color: var(--muted); font-size: .9375rem; }
run-reader .rr-out { margin-top: .7rem; line-height: 1.5; overflow-wrap: anywhere; min-height: 1.5em; }
run-reader label { display: inline-flex; align-items: center; gap: .5rem; min-height: 2.75rem; cursor: pointer; }
@container (max-width: 700px) {
  run-reader .rr-body { grid-template-columns: minmax(0, 1fr); }
  run-reader .rr-body > section + section { border-left: 0; border-top: 1px solid var(--line); }
  run-reader dl { grid-template-columns: minmax(0, 1fr); gap: .1rem; }
  run-reader dd { margin-bottom: .6rem; }
}
.ft.vb-bad { fill: var(--bad); }`;
if (!document.getElementById('run-reader-css')) document.head.append(h('style', { id: 'run-reader-css' }, CSS));

const STORE = 'run-reader'; // {run, step, value, cut}
const START = { run: 'A', step: 5, value: '40', cut: false };

/** A stored choice is used only when it still fits the runs. */
function valid(c) {
  const line = Object.hasOwn(RUNS, c?.run ?? '') ? RUNS[c.run].log[c.step - 1] : null;
  if (!line) return { ...START };
  const values = valuesOf(line);
  return { run: c.run, step: c.step, value: values.includes(c.value) ? c.value : values.at(-1) ?? null, cut: c.cut === true };
}

class RunReader extends HTMLElement {
  connectedCallback() {
    if (this.choice) return;
    this.choice = valid(window.LA.store.get(STORE, null));
    this.without = null;
    this.runButtons = Object.entries(RUN_NAMES).map(([key, label]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => this.pick({ run: key, step: 1 }) }, label);
      b.dataset.run = key;
      return b;
    });
    this.request = h('p', { class: 'rr-ask' });
    this.steps = h('ol');
    this.facts = h('dl');
    this.values = h('div', { class: 'rr-row', role: 'group', 'aria-label': 'Trace a value' });
    this.found = h('p', { class: 'rr-out', role: 'status' });
    this.removals = h('div', { class: 'rr-row', role: 'group', 'aria-label': 'Ask again without one result' });
    this.changedTo = h('p', { class: 'rr-out', role: 'status' });
    this.againLabel = h('p', { class: 'rr-label' }, 'Make this decision again, without the result of');
    this.cutBox = h('input', { type: 'checkbox', onchange: () => this.pick({ cut: this.cutBox.checked }) });
    this.append(
      h('section', { 'aria-label': 'The run' }, h('div', { class: 'rr-row', role: 'group', 'aria-label': 'Choose a run' }, ...this.runButtons), this.request,
        h('p', { class: 'rr-note', style: 'margin-top:.4rem' }, 'The model is a stand-in, a page of rules that we wrote. The tools are real code.')),
      h('div', { class: 'rr-body' },
        h('section', { 'aria-label': 'The steps' }, this.steps),
        h('section', { 'aria-label': 'The chosen step' }, this.facts,
          h('p', { class: 'rr-label' }, 'Where had the model first read this value?'), this.values, this.found,
          this.againLabel, this.removals, this.changedTo,
          h('label', { class: 'rr-note', style: 'margin-top:.7rem' }, this.cutBox, 'The log keeps only 60 characters of each result'))));
    this.draw();
  }

  get value() { return this.choice ? JSON.stringify(this.choice) : undefined; }

  pick(change) {
    this.choice = valid({ ...this.choice, ...change });
    if (!('cut' in change) && !('value' in change)) this.without = null;
    window.LA.store.set(STORE, this.choice);
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { run: name, step, value, cut } = this.choice;
    const run = RUNS[name];
    const line = run.log[step - 1];
    this.runButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.run === name)));
    this.request.textContent = run.messages[0].content;
    this.cutBox.checked = cut;
    // The step buttons are rebuilt only for another run, so the keyboard keeps its place.
    if (this.shown !== name) {
      this.shown = name;
      this.stepButtons = run.log.map((s) => h('button', { type: 'button', onclick: () => this.pick({ step: s.step }) }, h('span', {}, String(s.step)), h('span', {}, lineText(s))));
      this.steps.replaceChildren(...this.stepButtons.map((b) => h('li', {}, b)));
    }
    this.stepButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === step)));

    const row = (label, text) => [h('dt', {}, label), h('dd', {}, text)];
    this.facts.replaceChildren(
      ...row(`Step ${step}`, line.tool ? asked(line.tool, line.args, true) : 'closing sentence'),
      ...row('It said', line.said),
      ...(line.tool ? row('Result', cut ? cutText(line.result) : line.result) : []),
      ...row('It had read', `${line.read} message${line.read === 1 ? '' : 's'}, about ${line.tokens_in.toLocaleString('en-US')} tokens`));

    const values = valuesOf(line);
    this.values.replaceChildren(...values.map((v) => h('button', { type: 'button', class: 'btn', 'aria-pressed': String(v === value), onclick: () => { this.pick({ value: v }); this.refocus(this.values, v); } }, v)));
    this.found.textContent = value === null ? 'This step sent no number and no id.' : this.foundText(run, step, value, cut);

    const before = run.log.slice(0, step - 1);
    this.againLabel.textContent = before.length ? 'Make this decision again, without the result of' : 'The first step had read no result, so there is nothing to take away.';
    this.removals.replaceChildren(...before.map((s) => h('button', { type: 'button', class: 'btn', 'aria-pressed': String(s.step === this.without), onclick: () => { this.without = s.step; this.draw(); this.refocus(this.removals, `step ${s.step}`); } }, `step ${s.step}`)));
    if (this.without === null) this.changedTo.textContent = '';
    else {
      const again = askAgain(run, step, this.without);
      this.changedTo.textContent = again === null ? `The stand-in’s rules cannot decide without step ${this.without}.` : same(again, line) ? `The same decision: ${decisionText(again)}` : `Another decision: ${decisionText(again)}`;
    }
  }

  refocus(group, label) { [...group.children].find((b) => b.textContent === label)?.focus(); }

  foundText(run, step, value, cut) {
    const where = firstSeen(run, step, value, cut);
    if (where === 'request') return `${value}: in the customer’s message.`;
    if (where) return `${value}: in the result of step ${where}, ${lineText(run.log[where - 1])}.`;
    return `${value}: nowhere in what this log shows for the earlier steps.`;
  }
}

/* ---------- flow: value-back ---------- */

/** A piece of `text`, at most n characters, with the value inside it when it is there. */
export function snippet(text, value, n) {
  if (text.length <= n) return text;
  const at = value === null ? -1 : find(text, value);
  if (at < 0) return `${text.slice(0, n - 1).trimEnd()}…`;
  const from = Math.max(0, Math.min(at - Math.floor((n - 2 - value.length) / 2), text.length - (n - 1)));
  const end = from + n - 1 - (from ? 1 : 0);
  return `${from ? '…' : ''}${text.slice(from, end)}${end < text.length ? '…' : ''}`;
}

function valueBack(input) {
  const chosen = valid(input ? JSON.parse(input) : START);
  const { run: name, step, cut } = chosen;
  const run = RUNS[name];
  const line = run.log[step - 1];
  const value = chosen.value;
  const sources = [{ key: 'request', label: 'customer', text: run.messages[0].content },
    ...run.log.slice(0, step - 1).map((s) => ({ key: s.step, label: `${s.step} ${s.tool}`, text: cut ? cutText(s.result) : s.result }))];
  const label = (k) => (k === 'request' ? 'the customer’s message' : `the result of step ${k}`);
  const H = 104 + sources.length * 46 + 74;

  /** `opened`: how many sources have been read. `off`: the source that was taken away. */
  const page = ({ opened = 0, hit = null, off = null, end = '', endSub = '', bad = false }) => (layer, api) => {
    const w = api.narrow ? 348 : 708;
    const n = api.narrow ? 38 : 80;
    api.box('step', 6, 6, w, 62, `step ${step}: ${lineText(line)}`, { sub: value === null ? 'no number and no id' : `the value: ${value}`, on: opened === 0 && !end, k: null });
    api.text('head', 12, 92, `what it had read, ${line.read} message${line.read === 1 ? '' : 's'}`, { muted: true, k: null });
    sources.forEach((s, i) => {
      const y = 116 + i * 46;
      const isHit = s.key === hit;
      api.text(`name-${s.key}`, 12, y, s.label, { muted: !isHit, on: isHit, dim: i >= opened && !isHit, k: null });
      if (i < opened) api.text(`text-${s.key}`, 12, y + 20, s.key === off ? 'no notes found' : snippet(s.text, value, n), { mono: true, size: 14, on: isHit && s.key !== off, k: null });
    });
    if (end) api.box('end', 6, H - 66, w, 60, end, { sub: endSub, on: !bad, k: null });
  };

  if (value === null) {
    return { height: H, steps: [
      { caption: `Step ${step} sent no number and no id.`, why: 'Choose a step with a value, such as a refund or an email.', render: page({}), data: { step, request: lineText(line) } },
      { caption: `This is what it had read: ${line.read} message${line.read === 1 ? '' : 's'}.`, why: 'Any reason for its decision that lies inside the run is here.', render: page({ opened: sources.length }), data: { messages_read: line.read, tokens: line.tokens_in } }] };
  }

  const where = firstSeen(run, step, value, cut);
  const whole = firstSeen(run, step, value);
  const steps = [{ caption: `Step ${step} uses the value ${value}. Where does it come from?`, why: `The model had read ${line.read} message${line.read === 1 ? '' : 's'} at that point. Nothing else can be the source inside this run.`,
    render: page({}), data: { step, value, messages_read: line.read } }];
  const last = where === null ? sources.length - 1 : sources.findIndex((s) => s.key === where);
  for (let i = 0; i <= last; i += 1) {
    const s = sources[i];
    const isHit = s.key === where;
    steps.push({ caption: isHit ? `Found: ${value} is in ${label(s.key)}.` : `Not in ${label(s.key)}.`, why: isHit ? 'The first place, reading from the oldest message.' : '',
      render: page({ opened: i + 1, hit: isHit ? s.key : null }), data: { source: label(s.key), found: isHit },
      // Asked before the first source is opened.
      ...(i === 0 ? { ask: { q: `Where had the model first read ${value}?`, choices: ['in the customer’s message', 'in a tool result', 'nowhere in this log'],
        accept: where === 'request' ? 'in the customer’s message' : where === null ? 'nowhere in this log' : 'in a tool result',
        reveal: where === null ? 'Nowhere. Every source in the log is opened, and none has it.' : `In ${label(where)}.` } } : {}) });
  }

  if (where === null) {
    steps.push({ caption: whole !== null ? `Nowhere in this log. But the log is cut, and the whole result of step ${whole} has it.` : `Nowhere. That does not make ${value} an invention.`,
      why: whole !== null ? 'The model had read all of it. Only the reader of the log had not.' : 'Is the log complete? Then: was the value worked out from others? Only then: was it made up?',
      render: page({ opened: sources.length, end: 'nowhere', endSub: whole !== null ? `cut away in step ${whole}` : 'complete? worked out? made up?', bad: true }), data: { value, first_read: null, log_is_cut: cut } });
  } else if (where === 'request') {
    steps.push({ caption: `The customer gave ${value}.`, why: 'It came from outside the run. If it is wrong, the customer’s message is the place to look.',
      render: page({ opened: 1, hit: where, end: 'source: the customer', endSub: `used at step ${step}` }), data: { value, first_read: 'request' } });
  } else {
    const again = askAgain(run, step, where);
    const kept = same(again, line);
    const used = run.log.slice(where, step - 1).find((s) => valuesOf(s).includes(value)); // an earlier step that sent the value itself
    steps.push({ caption: again === null ? `Without step ${where} the stand-in’s rules cannot decide at all.` : kept ? `Asked again without step ${where}: the same decision.` : `Asked again without step ${where}: another decision.`,
      why: again === null ? 'So this decision needs that result. A real model would answer something, and you would have to read what.' : kept ? (used ? `Step ${used.step} had already used ${value}, and this step can read it there. Choose step ${used.step} and ask again.` : 'So it stood in the input, and it did not cause this decision.') : 'One thing changed in the input, and the output changed. That is evidence.',
      render: page({ opened: last + 1, hit: where, off: where, end: again === null ? 'no decision' : again.type === 'text' ? 'the closing sentence' : asked(again.name, again.input), endSub: again?.input?.text ?? (again?.type === 'text' ? again.text : `was: ${lineText(line)}`), bad: again === null }),
      data: { without_step: where, before: lineText(line, true), after: decisionText(again) } });
  }
  return { height: H, steps };
}

if (!customElements.get('run-reader')) customElements.define('run-reader', RunReader);
window.LA.flows.register('value-back', valueBack);
