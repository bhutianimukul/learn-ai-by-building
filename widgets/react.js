// "ReAct" lesson: the <react-desk> and the flow "react-turn".
// The parser, the stop rule, the encyclopedia and the messages are copied from code/_lib/react_text.py. If that file
// changes, change this copy too. No model runs here: the reader writes the model's reply, and everything after it is computed.

/* ---------- copied from react_text.py ---------- */

const PAGES = {
  'Colorado orogeny': ['The Colorado orogeny was an episode of mountain building (an orogeny) in Colorado and surrounding areas.',
    'The eastern sector extends into the High Plains and is called the Central Plains orogeny.'],
  'High Plains': ['High Plains refers to one of two distinct land regions:'],
  'High Plains (United States)': ['The High Plains are a subregion of the Great Plains. From east to west, the High Plains rise in elevation '
    + 'from around 1,800 to 7,000 ft (550 to 2,130 m).'],
};
const ARGUMENT = { search: 'entity', lookup: 'keyword' };
const BAD_FORMAT = 'Invalid format. Write one line: Action N: Tool[argument]';
const wordsOf = (s) => s.toLowerCase().match(/[a-z]+/g) ?? [];

/** One tool, on turn 1: no page is open yet. */
function runTool(name, argument) {
  const tool = name.toLowerCase();
  if (tool !== 'search' && tool !== 'lookup') return { ran: false, text: `Unknown action ${tool}. Use Search, Lookup or Finish.` };
  if (tool === 'lookup') return { ran: true, text: `No results for ${argument}.` };
  if (Object.hasOwn(PAGES, argument)) return { ran: true, text: PAGES[argument][0] };
  const words = new Set(wordsOf(argument));
  const similar = Object.keys(PAGES).filter((title) => wordsOf(title).some((w) => words.has(w)));
  return { ran: true, text: `Could not find ${argument}. Similar: [${similar.map((t) => `'${t}'`).join(', ')}].` };
}

/** What a stop sequence does: the text ends just before the string. */
function cutAt(text, stop) {
  const at = text.indexOf(stop);
  return at < 0 ? text : text.slice(0, at);
}

/** The last action line, or null. */
function parseStep(reply) {
  const found = [...reply.matchAll(/^Action(?: [0-9]+)?: ([A-Za-z_]+)\[(.*)\]$/gm)];
  if (!found.length) return null;
  const last = found.at(-1);
  return { thought: reply.slice(0, last.index).trim(), tool: last[1], input: last[2] };
}

/** One turn of the loop, from the reply on. */
function turn({ reply, stop }) {
  const kept = stop ? cutAt(reply, '\nObservation 1:') : reply;
  const step = parseStep(kept);
  const invented = (kept.match(/^Observation(?: [0-9]+)?:/gm) ?? []).length;
  if (!step) return { kept, step, invented, kind: 'none', ran: false, text: BAD_FORMAT };
  if (step.tool.toLowerCase() === 'finish') return { kept, step, invented, kind: 'finish', ran: false, text: step.input };
  return { kept, step, invented, kind: 'tool', ...runTool(step.tool, step.input) };
}

/* ---------- the replies to start from ---------- */

const THOUGHT = ' I need to search Colorado orogeny, find the area that the eastern sector of the Colorado orogeny extends into, then find the elevation range of the area.';
const PRESETS = [
  ["The authors' turn 1", `${THOUGHT}\nAction 1: Search[Colorado orogeny]`, "The ReAct authors' hand-written turn."],
  ['Forgets the action', `${THOUGHT}\nI will search for it now.`, 'Changed by us.'],
  ['One extra full stop', `${THOUGHT}\nAction 1: Search[Colorado orogeny].`, 'Changed by us.'],
  ['Quotes in the brackets', `${THOUGHT}\nAction 1: Search["Colorado orogeny"]`, 'Changed by us.'],
  ['Does not stop', `${THOUGHT}\nAction 1: Search[Colorado orogeny]\nObservation 1: The Colorado orogeny shaped the Rocky Mountains. The eastern sector extends into the foothills.\nThought 2: The foothills rise from 5,500 to 8,000 ft, so the answer is 5,500 to 8,000 ft.\nAction 2: Finish[5,500 to 8,000 ft]`, 'Continued by us. The place and the numbers are made up.'],
];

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
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/* ---------- <react-desk> ---------- */

const CSS = `
.part > react-desk { max-width: var(--wide); clear: right; }
react-desk { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
react-desk p { margin: 0; }
react-desk section { padding: var(--box); min-width: 0; }
react-desk section + section { border-top: 1px solid var(--line); }
.part react-desk h4 { margin: 0 0 .5rem; }
react-desk .rd-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
react-desk .rd-buttons { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: 1rem; }
react-desk .btn[aria-pressed=true] { border-color: var(--text); }
react-desk .rd-given { margin: 0 0 .4rem; font: 400 .875rem/1.5 var(--mono); color: var(--muted); }
react-desk textarea { width: 100%; min-height: 9rem; margin: 0; padding: .6rem .75rem; font: 400 .875rem/1.55 var(--mono); field-sizing: content; resize: vertical; }
react-desk label.rd-stop { display: flex; align-items: flex-start; gap: .6rem; margin-top: .8rem; min-height: 1.75rem; line-height: 1.5; cursor: pointer; }
react-desk label.rd-stop input { margin-top: .3rem; }
react-desk .rd-two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
react-desk .rd-two > section + section { border-top: 0; border-left: 1px solid var(--line); }
react-desk dl { display: grid; grid-template-columns: 6.5rem minmax(0, 1fr); gap: .45rem .75rem; margin: 0; line-height: 1.5; }
react-desk dt { color: var(--muted); font-size: .875rem; }
react-desk dd { margin: 0; overflow-wrap: anywhere; }
react-desk pre { margin: 0; background: var(--bg); overflow-x: auto; }
react-desk .ok { color: var(--ok); }
react-desk .bad { color: var(--bad); }
@container (max-width: 680px) {
  react-desk .rd-two { grid-template-columns: minmax(0, 1fr); }
  react-desk .rd-two > section + section { border-left: 0; border-top: 1px solid var(--line); }
}
.fb.rd-err { stroke: var(--bad); } .ft.rd-err { fill: var(--bad); } .ft.rd-ok { fill: var(--ok); }
.rd-lane { fill: none; stroke: var(--line); }`;
if (!document.getElementById('react-desk-css')) document.head.append(h('style', { id: 'react-desk-css' }, CSS));

class ReactDesk extends HTMLElement {
  connectedCallback() {
    if (this.area) return;
    const uid = `rd-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.presetButtons = PRESETS.map(([label, text, from]) => h('button', { type: 'button', class: 'btn', onclick: () => {
      this.area.value = text;
      this.source.textContent = from;
      this.changed();
    } }, label));
    this.area = h('textarea', { id: `${uid}-a`, rows: 6, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', oninput: () => {
      this.source.textContent = 'Edited by you.';
      this.changed();
    } });
    this.stopBox = h('input', { type: 'checkbox', checked: true, onchange: () => this.changed() });
    this.source = h('p', { class: 'rd-note', style: 'margin-top:.4rem' });
    this.facts = h('dl');
    this.verdict = h('p', { role: 'status', style: 'margin-top:.9rem;line-height:1.5' });
    this.block = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'The same request as a native tool call' });
    this.append(
      h('section', { 'aria-label': "The model's reply" },
        h('div', { class: 'rd-buttons', role: 'group', 'aria-label': 'Replies to start from' }, ...this.presetButtons),
        h('h4', {}, "The model's reply, as text"),
        h('label', { class: 'rd-note', for: this.area.id, style: 'display:block;margin-bottom:.5rem' }, 'You play the model. The prompt ends with "Thought 1:" and this text comes next. Edit it.'),
        h('p', { class: 'rd-given', 'aria-hidden': 'true' }, '… Thought 1:'),
        this.area, this.source,
        h('label', { class: 'rd-stop' }, this.stopBox, h('span', {}, 'Stop the model at “Observation 1:”'))),
      h('div', { class: 'rd-two' },
        h('section', { 'aria-label': 'What your code gets' }, h('h4', {}, 'What your code gets'), this.facts, this.verdict),
        h('section', { 'aria-label': 'Native tool call' }, h('h4', {}, 'The same wish as a native tool call'), this.block,
          h('p', { class: 'rd-note', style: 'margin-top:.6rem' }, "Made by this page from the parsed text, in the shape of Anthropic's API. The id is ours."))));
    this.area.value = PRESETS[0][1];
    this.source.textContent = PRESETS[0][2];
    this.draw();
  }

  get value() { return this.area ? JSON.stringify({ reply: this.area.value, stop: this.stopBox.checked }) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const r = turn(JSON.parse(this.value));
    this.presetButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(PRESETS[i][1] === this.area.value)));
    const row = (name, value, cls) => [h('dt', {}, name), h('dd', { class: cls }, value)];
    this.facts.replaceChildren(
      ...row('Action', r.step ? r.step.tool : 'no action line found', r.step ? null : 'bad'),
      ...row('Argument', r.step ? r.step.input || '(empty)' : 'none'),
      ...row('Tool runs', r.ran ? '1' : '0'),
      ...row(r.kind === 'finish' ? 'Answer' : 'Observation', r.text, r.kind === 'none' ? 'bad' : null));
    const [text, good] = r.invented
      ? [r.kind === 'finish' ? 'The loop ends with an answer, and no tool ran. The observation in it was written by the model.' : 'The kept text holds an observation that no tool produced.', false]
      : r.kind === 'none' ? ['The wish is clear to a person. The parser finds nothing.', false]
        : r.kind === 'finish' ? ['The loop ends here.', true]
          : r.ran && !r.text.startsWith('Could not find') && !r.text.startsWith('No results') ? ['Parsed, and the tool found something.', true]
            : ['It parsed. Read the observation: did the tool get what the model meant?', false];
    this.verdict.className = good ? 'ok' : 'bad';
    if (this.verdict.textContent !== text) this.verdict.textContent = text;
    const tool = r.step?.tool.toLowerCase();
    this.block.textContent = !r.step ? '(nothing to convert)'
      : r.kind === 'finish' ? JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'text', text: r.step.input }] }, null, 2)
        : JSON.stringify({ type: 'tool_use', id: 'toolu_1', name: tool, input: { [ARGUMENT[tool] ?? 'argument']: r.step.input } }, null, 2);
  }
}

/* ---------- flow: react-turn ---------- */

function reactTurn(input) {
  const state = input ? JSON.parse(input) : { reply: PRESETS[0][1], stop: true };
  const r = turn(state);
  const dropped = state.reply.length - r.kept.length;
  const thought = (r.step ? r.step.thought : r.kept).trim().replace(/\s+/g, ' ') || '(no thought)';
  const action = r.step ? `${r.step.tool}[${r.step.input}]` : 'not found';

  /* Two lanes: the text that grows, and your code. Side by side, or one above the other on a phone. */
  const frame = (api) => {
    const L = api.narrow ? { text: [6, 6, 348, 212], code: [6, 238, 348, 158] } : { text: [6, 6, 400, 268], code: [430, 6, 284, 268] };
    for (const [key, label] of [['text', 'the text (the prompt)'], ['code', 'your code']]) {
      const [x, y, width, height] = L[key];
      // The same id in every step, so the lane stays where it is.
      api.h('rect', { 'data-id': `lane-${key}`, class: 'rd-lane', x, y, width, height, rx: 10 });
      api.text(`name-${key}`, x + 12, y + 24, label, { muted: true });
    }
    return L;
  };
  const lineAt = (api, L, i) => [L.text[0] + 12, L.text[1] + 38 + i * (api.narrow ? 34 : 46), L.text[2] - 24, api.narrow ? 30 : 38];
  const line = (api, L, i, id, label, o = {}) => { const [x, y, w, hh] = lineAt(api, L, i); api.box(id, x, y, w, hh, cut(label, api.narrow ? 38 : 44), { size: 14, ...o }); };
  const codeBox = (api, L, i, id, label, o = {}) => api.box(id, L.code[0] + 12, L.code[1] + 38 + i * (api.narrow ? 56 : 74), L.code[2] - 24, api.narrow ? 44 : 52, cut(label, api.narrow ? 36 : 30), { size: 14, ...o });
  const bad = (on) => (on ? { cls: 'rd-err' } : { on: true });

  /** Everything on screen after step `upto`: 0 asked, 1 written, 2 parsed, 3 run, 4 added to the text. */
  const scene = (upto) => (layer, api) => {
    const L = frame(api);
    line(api, L, 0, 'q', 'Question: What is the elevation range…', { k: null });
    line(api, L, 1, 'th', upto ? `Thought 1: ${thought}` : 'Thought 1:', { on: true, k: upto ? 'kept' : 'prompt' });
    if (upto > 0) {
      line(api, L, 2, 'ac', r.step ? `Action: ${action}` : 'no action line', { ...bad(!r.step), k: 'kept' });
      if (r.invented) line(api, L, 3, 'ob', `Observation: written by the model, ${r.invented}×`, { ...bad(true), k: 'kept' });
    }
    if (upto > 1) codeBox(api, L, 0, 'parse', r.step ? `${r.step.tool} · ${r.step.input || '(empty)'}` : 'nothing to parse', { sub: 'parser', ...bad(!r.step), k: 'step' });
    if (upto > 2) codeBox(api, L, 1, 'tool', r.kind === 'finish' ? 'no tool: the loop ends' : r.ran ? r.text : 'no tool runs', { sub: r.ran ? 'tool' : null, ...bad(!r.ran && r.kind !== 'finish'), k: 'result' });
    if (upto > 3) line(api, L, r.invented ? 4 : 3, 'ob-real', `Observation 1: ${r.text}`, { ...bad(r.kind === 'none'), k: 'result' });
  };
  const [asked, wrote, parsed, ran, appended] = [0, 1, 2, 3, 4].map(scene);

  const steps = [
    { caption: 'The prompt ends with "Thought 1:". The model continues it.', why: 'The question, the rules and the examples are all one text.', render: asked, data: { prompt: '…\nThought 1:' } },
    { caption: r.invented ? 'It wrote a thought, an action and an observation.' : r.step ? 'It wrote a thought and an action.' : 'It wrote a thought, and no line the parser knows.',
      why: dropped ? `The stop string cut ${dropped} characters that the model would have gone on to write.` : r.invented ? 'Nothing stopped it. The observation comes from the model, not from a tool.' : 'Nothing had to be cut.',
      render: wrote, data: { kept: r.kept } },
    { caption: r.step ? 'Your code finds the last action line.' : 'Your code finds no action line.', why: 'The pattern is Action N: Tool[argument], alone on a line.', render: parsed, data: { step: r.step ?? 'none' },
      ask: { q: 'How many tools have run so far?', kind: 'number', accept: 0, reveal: 'None. So far there is only text.' } },
    { caption: r.kind === 'finish' ? 'The action is Finish. The loop stops.' : r.ran ? 'Your code runs the tool.' : 'No tool runs. The error text takes the place of a result.', render: ran, data: { result: r.text } },
  ];
  if (r.kind !== 'finish') steps.push({ caption: 'The observation is added to the text. Then "Thought 2:", and round again.', why: 'Your code wrote this line. In the text it looks like all the others.', render: appended, data: { result: r.text } });
  return { height: 280, steps };
}

if (!customElements.get('react-desk')) customElements.define('react-desk', ReactDesk);
window.LA.flows.register('react-turn', reactTurn);
