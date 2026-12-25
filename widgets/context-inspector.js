// "Context engineering 1: what fills the window": the <context-inspector> and the flow "window-fills".
// The run (texts and token counts) is read from code/_lib/context_run.py, the file the Python cells use, so there is
// one copy of it. make(), pieces() and inspect() below are the JavaScript twins of the functions in that file.

/* ---------- the run ---------- */

/** The JSON between json.loads(r''' and ''') in the Python file. */
export const readData = (py) => JSON.parse(py.slice(py.indexOf("json.loads(r'''") + 15, py.indexOf("''')")));

export const CATEGORIES = ['tools', 'instructions', 'files', 'history', 'results'];
const NAMES = { tools: 'Tool definitions', instructions: 'Instructions', files: 'Files', history: 'History', results: 'Tool results' };
const TAIL = 10; // read_log's last lines, when that switch is on

/** json.dumps: a space after each comma and colon. */
export function dumps(v) {
  if (Array.isArray(v)) return `[${v.map(dumps).join(', ')}]`;
  if (v && typeof v === 'object') return `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${dumps(x)}`).join(', ')}}`;
  return JSON.stringify(v);
}
const expand = (lines) => lines.flatMap((l) => (typeof l === 'string' ? [l]
  : Array.from({ length: l.repeat }, (_, n) => l.line.replaceAll('{nn}', String(n).padStart(2, '0')).replaceAll('{n}', n + 1)))).join('\n');
const sum = (list) => list.reduce((a, b) => a + b, 0);

/** The seven requests of the run. Each is a list of pieces {category, label, text, tokens, id}. */
export function make(data, { tracker = false, tail = false, attach = true, own = null } = {}) {
  const c = Object.fromEntries(Object.entries(data.counts).map(([k, v]) => [k, sum(v)]));
  const file = expand(data.file);
  const list = [];
  const add = (category, label, text, tokens) => list.push({ category, label, text, tokens, id: `p${list.length}-${category}` });
  for (const t of [...data.tools, ...(tracker ? data.tracker : [])]) add('tools', t.name, dumps(t), c[t.name]);
  add('instructions', 'system prompt', expand(data.system), c.system);
  if (attach) add('files', 'conventions.md', `<file path="conventions.md">\n${file}\n</file>`, c.file);
  if (own) add('files', 'your file', own.text, own.tokens);
  add('history', 'user says', data.question, c.question);
  const out = [[...list]];
  data.steps.forEach((s, i) => {
    add('history', 'assistant says', s.say, c[`say ${i + 1}`]);
    add('history', `asks for ${s.name}`, dumps({ name: s.name, input: s.input }), c[`call ${i + 1}`]);
    let [text, tokens] = [s.result === 'file' ? file : expand(s.result), c[`result ${i + 1}`]];
    if (i === 0 && tail) {
      text = text.split('\n').slice(-TAIL).join('\n');
      tokens = sum(data.counts['result 1'].slice(-TAIL));
    }
    add('results', `result of ${s.name}`, text, tokens);
    out.push([...list]);
  });
  return out;
}
export const inspect = (pieces) => Object.fromEntries(CATEGORIES.map((k) => [k, sum(pieces.filter((p) => p.category === k).map((p) => p.tokens))]));
const total = (pieces) => sum(pieces.map((p) => p.tokens));

/* ---------- small helpers ---------- */

const num = (n) => Math.round(n).toLocaleString('en-US');
const share = (part, whole) => `${Math.round((part / whole) * 100)}%`;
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
.part > context-inspector { max-width: var(--wide); clear: right; }
context-inspector { --c-tools: #86aed3; --c-instructions: #bba4dc; --c-files: #8fcf9b; --c-history: #d9d3c5; --c-results: #dc9d62;
  display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
context-inspector section { padding: var(--box); }
context-inspector section + section { border-top: 1px solid var(--line); }
context-inspector :is(p, table) { margin: 0; }
.part context-inspector h4 { margin: 0 0 .75rem; }
context-inspector .ci-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
context-inspector .ci-switches { display: grid; gap: .55rem; margin-top: 1.25rem; }
context-inspector .ci-switches label { display: flex; gap: .6rem; align-items: baseline; line-height: 1.5; cursor: pointer; }
context-inspector .ci-switches input { flex: none; accent-color: var(--accent); }
context-inspector .ci-columns { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: .5rem; }
context-inspector .ci-col { display: flex; flex-direction: column; justify-content: flex-end; min-width: 0; height: 11.5rem; padding: .35rem .3rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--muted); font: 400 .8125rem/1.4 var(--sans); cursor: pointer; }
context-inspector .ci-col:hover { border-color: var(--control); }
context-inspector .ci-col[aria-pressed=true] { border-color: var(--accent); color: var(--text); }
context-inspector .ci-stack { display: flex; flex-direction: column-reverse; }
context-inspector .ci-over { color: var(--bad); }
context-inspector .ci-k-tools { background: var(--c-tools); } context-inspector .ci-k-instructions { background: var(--c-instructions); }
context-inspector .ci-k-files { background: var(--c-files); } context-inspector .ci-k-history { background: var(--c-history); }
context-inspector .ci-k-results { background: var(--c-results); }
context-inspector .ci-bar { position: relative; display: flex; height: 2.5rem; overflow: hidden; border: 1px solid var(--control); border-radius: 6px; background: var(--bg); }
context-inspector .ci-bar > span { flex: none; box-sizing: border-box; border-right: 1px solid var(--bg); }
context-inspector .ci-reserve { position: absolute; inset: 0 0 0 auto; border-left: 2px dashed var(--text); }
context-inspector .ci-say { margin: .6rem 0 1.1rem; line-height: 1.6; }
context-inspector table { width: 100%; border-collapse: collapse; font-size: .9375rem; }
context-inspector :is(td, th) { padding: .35rem .5rem .35rem 0; border-bottom: 1px solid var(--line); text-align: left; font-weight: 400; }
context-inspector :is(td, th).n { text-align: right; font-variant-numeric: tabular-nums; }
context-inspector .ci-dot { display: inline-block; width: .7rem; height: .7rem; margin-right: .55rem; border-radius: 3px; }
context-inspector .ci-pieces { display: grid; gap: .3rem; }
context-inspector .ci-pieces details { border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
context-inspector .ci-pieces summary { display: flex; align-items: center; gap: .1rem; min-height: 2.5rem; padding: .3rem .75rem; cursor: pointer; font-size: .9375rem; list-style: none; }
context-inspector .ci-pieces summary::-webkit-details-marker { display: none; }
context-inspector .ci-pieces summary > .ci-label { flex: 1; min-width: 0; overflow-wrap: anywhere; }
context-inspector .ci-new { margin-right: .75rem; padding: 0 .45rem; border: 1px solid var(--control); border-radius: 6px; font-size: .8125rem; }
context-inspector pre { max-height: 16rem; margin: 0; overflow: auto; border-width: 1px 0 0; border-radius: 0 0 8px 8px; white-space: pre-wrap; overflow-wrap: anywhere; font-size: .8125rem; }
context-inspector textarea { width: 100%; min-height: 6rem; margin: .5rem 0; }
context-inspector .ci-own { margin-top: 1rem; }
context-inspector .ci-own > summary { min-height: 2.5rem; cursor: pointer; }
@container (max-width: 520px) { context-inspector .ci-columns { gap: .25rem; } context-inspector .ci-col { padding: .3rem .15rem; font-size: .6875rem; } }
.cif-tools { fill: #86aed3; } .cif-instructions { fill: #bba4dc; } .cif-files { fill: #8fcf9b; } .cif-history { fill: #d9d3c5; } .cif-results { fill: #dc9d62; }
.cif-seg { stroke: #0c0c0d; stroke-width: 1; } .cif-old { opacity: .5; }
.cif-frame { fill: none; stroke: var(--control, #6b6962); } .cif-line { stroke: var(--text, #ebe8e1); stroke-width: 2; stroke-dasharray: 5 4; }`;

/* ---------- <context-inspector> ---------- */

let DATA = null;
let real = null;

class ContextInspector extends HTMLElement {
  async connectedCallback() {
    if (this.state) return;
    this.state = { at: 0, tracker: false, tail: false, attach: true, own: null };
    try {
      if (!DATA) {
        const answer = await fetch(new URL('../code/_lib/context_run.py', import.meta.url));
        if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
        DATA = readData(await answer.text());
      }
    } catch (e) {
      this.append(h('section', {}, h('p', {}, 'The recorded run could not be loaded. Reload the page to try again.')));
      console.warn(e);
      return;
    }
    const box = (field, label) => h('label', {}, h('input', { type: 'checkbox', checked: this.state[field],
      onchange: (e) => { this.state[field] = e.target.checked; this.changed(); } }), h('span', {}, label));
    this.columns = h('div', { class: 'ci-columns', role: 'group', 'aria-label': 'The seven requests of the run' });
    this.buttons = Array.from({ length: DATA.steps.length + 1 }, (_, i) => {
      const b = h('button', { type: 'button', class: 'ci-col', onclick: () => { this.state.at = i; this.changed(); } });
      this.columns.append(b);
      return b;
    });
    this.run = h('p', { class: 'ci-say', role: 'status', style: 'margin-bottom:0' });
    this.heading = h('h4');
    this.bar = h('div', { class: 'ci-bar', role: 'img' });
    this.fit = h('p', { class: 'ci-say', role: 'status' });
    this.rows = h('tbody');
    this.list = h('div', { class: 'ci-pieces' });
    this.area = h('textarea', { 'aria-label': 'Your own file', spellcheck: 'false', placeholder: 'Paste a file here, for example your own project instructions.', oninput: () => this.ownText() });
    this.ownNote = h('p', { class: 'ci-note', role: 'status' }, 'Counted as characters ÷ 4 until you load the tokenizer.');
    this.load = h('button', { type: 'button', class: 'btn', onclick: () => this.loadReal() }, 'Load the real tokenizer (about 0.9 MB)');
    this.append(
      h('section', { 'aria-label': 'The run' },
        h('h4', {}, 'One run, seven requests. Pick one'), this.columns, this.run,
        h('div', { class: 'ci-switches' },
          box('tracker', `Connect the issue tracker: ${DATA.tracker.length} more tools, which this run never uses`),
          box('tail', `read_log returns only its last ${TAIL} lines`),
          box('attach', 'Attach conventions.md to the first message')),
        h('details', { class: 'ci-own' }, h('summary', {}, 'Attach a file of your own'), this.area, this.load, this.ownNote)),
      h('section', { 'aria-label': 'The window of the chosen request' }, this.heading, this.bar, this.fit,
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'What'), h('th', { scope: 'col', class: 'n' }, 'Tokens'), h('th', { scope: 'col', class: 'n' }, 'Share'))), this.rows)),
      h('section', { 'aria-label': 'Every piece of the chosen request' }, h('h4', {}, 'Every piece, in the order it is sent. Open one to read it'), this.list));
    this.changed();
  }

  get value() { return DATA && this.state ? JSON.stringify(this.state) : undefined; }

  ownText() {
    const text = this.area.value;
    this.state.own = text ? { text, tokens: real ? real(text) : Math.ceil(text.length / 4) } : null;
    this.ownNote.textContent = !text ? '' : `${num(this.state.own.tokens)} tokens, ${real ? 'counted by o200k_base' : 'an estimate: characters ÷ 4'}.`;
    this.changed();
  }

  async loadReal() {
    this.load.disabled = true;
    this.load.textContent = 'Loading the tokenizer…';
    try {
      const [{ Tiktoken }, { default: ranks }] = await Promise.all([import(window.LA.cdn.tiktokenLite), import(window.LA.cdn.tiktokenO200k)]);
      const enc = new Tiktoken(ranks);
      real = (s) => enc.encode(s, [], []).length;
      this.load.hidden = true;
      this.ownText();
      if (!this.area.value) this.ownNote.textContent = 'Loaded. Your file will be counted by o200k_base.';
    } catch {
      this.load.disabled = false;
      this.load.textContent = 'Load the real tokenizer (about 0.9 MB)';
      this.ownNote.textContent = 'The tokenizer could not be downloaded. The count stays an estimate.';
    }
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { at } = this.state;
    const requests = make(DATA, this.state);
    const totals = requests.map(total);
    const room = DATA.window - DATA.reserve;
    const tallest = Math.max(DATA.window, ...totals);
    this.buttons.forEach((b, i) => {
      const by = inspect(requests[i]);
      const over = totals[i] > room;
      b.setAttribute('aria-pressed', String(i === at));
      b.setAttribute('aria-label', `Request ${i + 1}, ${num(totals[i])} tokens${over ? ', does not fit' : ''}`);
      b.replaceChildren(h('span', { class: over ? 'ci-over' : '' }, num(totals[i])),
        h('span', { class: 'ci-stack' }, ...CATEGORIES.map((k) => h('span', { class: `ci-k-${k}`, style: `height:${(by[k] / tallest) * 8}rem` }))),
        h('span', {}, String(i + 1)));
    });
    this.run.textContent = `The whole run sends ${num(sum(totals))} tokens of input.`;

    const pieces = requests[at];
    const by = inspect(pieces);
    const whole = totals[at];
    const width = Math.max(DATA.window, whole);
    const before = at ? requests[at - 1].length : 0;
    this.heading.textContent = `Request ${at + 1}: ${num(whole)} tokens in a window of ${num(DATA.window)}`;
    this.bar.setAttribute('aria-label', CATEGORIES.map((k) => `${NAMES[k]} ${num(by[k])}`).join(', '));
    this.bar.replaceChildren(...CATEGORIES.filter((k) => by[k]).map((k) => h('span', { class: `ci-k-${k}`, style: `width:${(by[k] / width) * 100}%` })),
      h('span', { class: 'ci-reserve', style: `width:${((width - room) / width) * 100}%` }));
    const spare = room - whole;
    this.fit.textContent = `The dashed line marks the ${num(DATA.reserve)} tokens kept free for the reply. ${spare >= 0 ? `${num(spare)} tokens of room are left.` : `This request is ${num(-spare)} tokens over.`}`;
    this.fit.classList.toggle('ci-over', spare < 0);
    this.rows.replaceChildren(...CATEGORIES.map((k) => h('tr', {},
      h('td', {}, h('span', { class: `ci-dot ci-k-${k}` }), NAMES[k]), h('td', { class: 'n' }, num(by[k])), h('td', { class: 'n' }, share(by[k], whole)))));
    const open = new Set([...this.list.querySelectorAll('details[open]')].map((d) => d.dataset.id));
    this.list.replaceChildren(...pieces.map((p, i) => h('details', { 'data-id': p.id, open: open.has(p.id) },
      h('summary', {}, h('span', { class: `ci-dot ci-k-${p.category}` }), h('span', { class: 'ci-label' }, p.label),
        at && i >= before ? h('span', { class: 'ci-new' }, 'new') : null, h('span', {}, num(p.tokens))),
      h('pre', { tabindex: '0' }, p.text))));
  }
}

/* ---------- flow: window-fills ---------- */

export function windowFills(input, data = DATA) {
  if (!input || !data) throw Object.assign(new Error('Waiting for the inspector above.'), { notReady: true });
  const state = JSON.parse(input);
  const requests = make(data, state);
  const totals = requests.map(total);
  const run = sum(totals);
  const room = data.window - data.reserve;
  const log = requests[1].at(-1).tokens;

  const draw = (i) => (layer, api) => {
    const [x, w] = [10, api.W - 20];
    const scale = w / Math.max(data.window, ...totals);
    const before = i ? requests[i - 1].length : 0;
    api.text('t-window', x, 24, `the window: ${num(data.window)} tokens`, { muted: true });
    let at = x;
    requests[i].forEach((p, j) => {
      const width = p.tokens * scale;
      api.h('rect', { 'data-id': p.id, class: `cif-seg cif-${p.category}${i && j < before ? ' cif-old' : ''}`, x: at, y: 38, width, height: 54 });
      at += width;
    });
    api.h('rect', { 'data-id': 'frame', class: 'cif-frame', x, y: 36, width: data.window * scale, height: 58, rx: 6 });
    api.h('line', { 'data-id': 'line', class: 'cif-line', x1: x + room * scale, x2: x + room * scale, y1: 32, y2: 98 });
    api.text('t-reserve', x + w, 24, 'kept for the reply', { muted: true, anchor: 'end' });
    const fresh = totals[i] - (i ? totals[i - 1] : 0);
    api.text('t-again', x, 124, i ? `sent again: ${num(totals[i - 1])}` : 'sent again: 0', { muted: true, k: 'sent_again' });
    api.text('t-new', api.narrow ? x : x + 210, api.narrow ? 148 : 124, `new: ${num(fresh)}`, { on: true, k: 'new' });
    const y = api.narrow ? 188 : 164;
    api.text('t-paid', x, y, `sent so far: ${num(sum(totals.slice(0, i + 1)))}`, { k: 'sent_so_far' });
    let px = x;
    totals.slice(0, i + 1).forEach((t, j) => {
      const width = (t / run) * w;
      api.h('rect', { 'data-id': `paid-${j}`, class: 'cif-seg cif-history', x: px, y: y + 12, width, height: 26 });
      px += width;
    });
    api.h('rect', { 'data-id': 'paid-frame', class: 'cif-frame', x, y: y + 11, width: w, height: 28, rx: 4 });
  };

  return {
    height: 230,
    steps: requests.map((r, i) => {
      const last = i ? data.steps[i - 1].name : null;
      const by = inspect(r);
      const step = {
        caption: i === 0 ? `Request 1: ${num(totals[0])} tokens. The question is ${num(data.counts.question[0])} of them.`
          : `Request ${i + 1}: everything from before, plus the result of ${last}.`,
        why: totals[i] > room ? `${num(totals[i])} tokens, and only ${num(room)} fit beside the reply. A real API would refuse this request or cut the reply short.`
          : i === 0 ? 'Tool definitions, instructions and files go in before anybody asks anything.' : `Tool results are now ${share(by.results, totals[i])} of the request.`,
        render: draw(i),
        data: { tokens: by, sent_again: i ? totals[i - 1] : 0, new: totals[i] - (i ? totals[i - 1] : 0), sent_so_far: sum(totals.slice(0, i + 1)) },
      };
      if (i === 2) step.ask = { q: `The log came in with request 2: ${num(log)} tokens. How many of them does request 3 send?`, kind: 'number', accept: log, reveal: `All ${num(log)}. The model keeps nothing between requests, so the whole log goes again.` };
      if (i === requests.length - 1) step.ask = { q: 'The log is needed once, to find the cause. In how many of the 7 requests is it sent?', kind: 'number', accept: 6, reveal: `6: requests 2 to 7. That makes ${num(log * 6)} tokens of log in a run of ${num(run)}.` };
      return step;
    }),
  };
}

/* ---------- start ---------- */

if (typeof document !== 'undefined') {
  if (!document.getElementById('context-inspector-css')) document.head.append(h('style', { id: 'context-inspector-css' }, CSS));
  if (!customElements.get('context-inspector')) customElements.define('context-inspector', ContextInspector);
  window.LA.flows.register('window-fills', windowFills);
}
