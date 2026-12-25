// "Traces" lesson: the <trace-lab> and the flow "trace-assembly".
// The simulated service, the tracer and the self time are copied from code/_lib/spans.py. If that file changes, change
// this copy too. NO MODEL RUNS: durations, token counts and texts are invented, as that file and the page say.

/* ---------- logic: start (compared with the Python) ---------- */

/** mulberry32, as whole numbers of 32 bits, as in spans.py. */
function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
}

const QUESTION = 'Where is order 1042? Write to customer@example.com';
const ANSWERS = {
  true: 'Order 1042 left the warehouse on Tuesday. Delivery takes 3 to 5 working days.',
  false: 'Order 1042 left the warehouse on Tuesday. Delivery takes about two weeks.',
};
const TOOL_LIMIT_MS = 3000;

/** One request through the simulated service. The spans are in the order they ended. */
function handleRequest({ search_ms = 90, tool_ms = 180, found = true, refused = false, content = false, seed = 1 } = {}) {
  const draw = rng(seed);
  let now = 0;
  const open = [];
  const spans = [];
  const newId = (bytes) => Array.from({ length: bytes / 4 }, () => draw().toString(16).padStart(8, '0')).join('');
  const span = (name, kind, body) => {
    const parent = open.at(-1);
    const s = { name, kind, trace_id: parent ? parent.trace_id : newId(16), span_id: newId(8), parent_id: parent ? parent.span_id : null, start_ms: now, status: 'UNSET', attributes: {} };
    open.push(s);
    try {
      return body(s);
    } catch (error) {
      s.status = 'ERROR';
      s.status_description = error.message;
      s.attributes['error.type'] = error.name;
      throw error;
    } finally {
      s.end_ms = now;
      open.pop();
      spans.push(s);
    }
  };
  const message = (role, text) => [{ role, parts: [{ type: 'text', content: text }] }];
  const chat = ({ input, output, finish, retry, text }) => span('chat example-small', 'CLIENT', (s) => {
    Object.assign(s.attributes, { 'gen_ai.operation.name': 'chat', 'gen_ai.provider.name': 'example', 'gen_ai.request.model': 'example-small' });
    if (retry) now += 60 + 2000;
    now += 250 + Math.floor(input / 20) + Math.floor((output * 25) / 2);
    Object.assign(s.attributes, { 'gen_ai.response.model': 'example-small-2026-10-01', 'gen_ai.usage.input_tokens': input, 'gen_ai.usage.output_tokens': output, 'gen_ai.response.finish_reasons': [finish] });
    if (retry) s.attributes['app.retries'] = 1;
    if (content) {
      s.attributes['gen_ai.input.messages'] = message('user', QUESTION);
      if (text) s.attributes['gen_ai.output.messages'] = message('assistant', text);
    }
  });
  let answer = ANSWERS[found];
  span('POST /ask', 'SERVER', (root) => {
    Object.assign(root.attributes, { 'http.request.method': 'POST', 'http.route': '/ask' });
    now += 5;
    const passages = found ? 4 : 0;
    span('retrieval', 'INTERNAL', (s) => {
      Object.assign(s.attributes, { 'gen_ai.operation.name': 'retrieval', 'gen_ai.retrieval.top_k': 4 });
      now += search_ms;
      s.attributes['app.documents.returned'] = passages;
      if (content) s.attributes['gen_ai.retrieval.query.text'] = QUESTION;
    });
    now += 4;
    const input = 900 + 250 * passages;
    chat({ input, output: 40, finish: 'tool_call', retry: refused });
    now += 4;
    try {
      span('execute_tool get_order', 'INTERNAL', (s) => {
        Object.assign(s.attributes, { 'gen_ai.operation.name': 'execute_tool', 'gen_ai.tool.name': 'get_order', 'gen_ai.tool.call.id': 'call_1' });
        if (content) s.attributes['gen_ai.tool.call.arguments'] = { order_id: '1042' };
        now += Math.min(tool_ms, TOOL_LIMIT_MS);
        if (tool_ms > TOOL_LIMIT_MS) throw Object.assign(new Error(`get_order gave no answer in ${TOOL_LIMIT_MS} ms`), { name: 'TimeoutError' });
      });
    } catch {
      answer = 'I could not look up your order. Please try again later.';
    }
    now += 4;
    chat({ input: input + 100, output: 160, finish: 'stop', text: answer });
    now += 5;
    root.attributes['http.response.status_code'] = 200;
  });
  return { spans, answer };
}

/** Milliseconds in which this span ran and none of its children did. */
function selfTime(s, spans) {
  let covered = 0;
  let reached = s.start_ms;
  for (const c of spans.filter((x) => x.parent_id === s.span_id).sort((a, b) => a.start_ms - b.start_ms)) {
    const begin = Math.max(c.start_ms, reached);
    const end = Math.min(c.end_ms, s.end_ms);
    if (end > begin) { covered += end - begin; reached = end; }
  }
  return s.end_ms - s.start_ms - covered;
}

/* ---------- logic: end ---------- */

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
const ms = (v) => `${v.toLocaleString('en-US')} ms`;
/** The fields that hold what somebody wrote. */
const TEXTS = new Set(['gen_ai.input.messages', 'gen_ai.output.messages', 'gen_ai.retrieval.query.text', 'gen_ai.tool.call.arguments']);
const CASES = {
  normal: { label: 'A normal request', set: {} },
  refused: { label: 'The model API refuses once', set: { refused: true } },
  empty: { label: 'The search finds nothing', set: { found: false } },
};
const START = { which: 'normal', tool_ms: 180, content: false, at: 'root' };
const runOf = (state) => handleRequest({ ...CASES[state.which].set, tool_ms: state.tool_ms, content: state.content });
const byStart = (spans) => [...spans].sort((a, b) => a.start_ms - b.start_ms || b.end_ms - a.end_ms);
const NAMES = ['root', 'search', 'chat1', 'tool', 'chat2'];       // the five spans, in the order they start

const CSS = `
.part > trace-lab { max-width: var(--wide); clear: right; }
trace-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
trace-lab p { margin: 0; }
trace-lab section { padding: var(--box); }
trace-lab section + section { border-top: 1px solid var(--line); }
trace-lab .tl-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
trace-lab .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
trace-lab .tl-controls { display: grid; grid-template-columns: 1fr 1fr; gap: .9rem 2.5rem; align-items: end; margin-top: 1.1rem; }
trace-lab .tl-label { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: .9375rem; }
trace-lab .tl-label output { font-weight: 600; font-variant-numeric: tabular-nums; }
trace-lab input[type=range] { width: 100%; min-height: 2rem; }
trace-lab .tl-check { display: flex; align-items: center; gap: .6rem; min-height: 2.5rem; font-size: .9375rem; }
trace-lab .tl-check input { width: 1.15rem; height: 1.15rem; flex: none; }
trace-lab .tl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
trace-lab .tl-row { display: grid; grid-template-columns: 14.5rem 1fr 5.5rem; gap: .9rem; align-items: center; width: 100%; min-height: 2.6rem; padding: .25rem .6rem; border: 1px solid transparent; border-radius: 8px; background: none; color: var(--text); font: 400 .9375rem/1.4 var(--sans); text-align: left; cursor: pointer; }
trace-lab .tl-row:hover { background: var(--bg); }
trace-lab .tl-row[aria-pressed=true] { border-color: var(--text); background: var(--bg); }
trace-lab .tl-name { font: 400 .875rem/1.4 var(--mono); overflow-wrap: anywhere; }
trace-lab .tl-child .tl-name { padding-left: 1rem; }
trace-lab .tl-track { position: relative; height: 14px; }
trace-lab .tl-track i { position: absolute; top: 0; height: 100%; min-width: 2px; border-radius: 2px; background: var(--muted); transition: left .25s, width .25s; }
trace-lab .tl-row[aria-pressed=true] .tl-track i { background: var(--text); }
trace-lab .tl-row.bad .tl-track i { background: var(--bad); }
trace-lab .tl-time { text-align: right; font-variant-numeric: tabular-nums; }
trace-lab .tl-says { margin-top: 1rem; line-height: 1.6; }
trace-lab dl { display: grid; grid-template-columns: minmax(0, 19rem) minmax(0, 1fr); gap: .35rem 1.2rem; margin: .9rem 0 0; }
trace-lab dt, trace-lab dd { margin: 0; font: 400 .875rem/1.5 var(--mono); overflow-wrap: anywhere; }
trace-lab dt { color: var(--muted); }
trace-lab dd.text { color: var(--bad); }
trace-lab .tl-title { font-weight: 600; }
@container (max-width: 620px) {
  trace-lab .tl-controls { grid-template-columns: minmax(0, 1fr); }
  trace-lab .tl-row { grid-template-columns: minmax(0, 1fr) auto; gap: .3rem .8rem; padding: .5rem .6rem; }
  trace-lab .tl-track { grid-column: 1 / -1; grid-row: 2; }
  trace-lab dl { grid-template-columns: minmax(0, 1fr); gap: 0; }
  trace-lab dd { margin-bottom: .6rem; }
}
@media (prefers-reduced-motion: reduce) { trace-lab .tl-track i { transition: none; } }
.ta-bar { fill: var(--muted); } .ta-bar.on { fill: var(--accent); } .ta-bar.bad { fill: var(--bad); }
.ta-link { fill: none; stroke: var(--control, #6b6962); stroke-width: 1.5; }`;
if (!document.getElementById('trace-lab-css')) document.head.append(h('style', { id: 'trace-lab-css' }, CSS));

class TraceLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { ...START };
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `tl-${Math.random().toString(36).slice(2, 8)}`;
    const cases = Object.entries(CASES).map(([which, { label }]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state.which = which; this.changed(); } }, label);
      b.which = which;
      return b;
    });
    this.cases = cases;
    this.toolOut = h('output', { for: `${uid}-tool` });
    this.tool = h('input', { id: `${uid}-tool`, type: 'range', min: 20, max: 4000, step: 20, oninput: () => { this.state.tool_ms = Number(this.tool.value); this.changed(); } });
    this.box = h('input', { type: 'checkbox', onchange: () => { this.state.content = this.box.checked; this.changed(); } });
    this.rows = NAMES.map((key) => {
      const name = h('span', { class: 'tl-name' });
      const bar = h('i');
      const time = h('span', { class: 'tl-time' });
      const el = h('button', { type: 'button', class: `tl-row${key === 'root' ? '' : ' tl-child'}`, onclick: () => { this.state.at = key; this.draw(); } },
        name, h('span', { class: 'tl-track', 'aria-hidden': 'true' }, bar), time);
      return { key, name, bar, time, el };
    });
    this.says = h('p', { class: 'tl-says', role: 'status' });
    this.heading = h('p', { class: 'tl-title' });
    this.fields = h('dl');
    this.append(
      h('section', { 'aria-label': 'Settings' },
        h('div', { class: 'tl-buttons', role: 'group', 'aria-label': 'What happens' }, ...cases),
        h('div', { class: 'tl-controls' },
          h('div', {}, h('label', { class: 'tl-label', for: this.tool.id }, h('span', {}, 'The order lookup takes'), this.toolOut), this.tool),
          h('div', { style: 'display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap' },
            h('label', { class: 'tl-check' }, this.box, h('span', {}, 'Record the texts')),
            h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = { ...START }; this.changed(); } }, 'Reset')))),
      h('section', { 'aria-label': 'The trace' },
        h('p', { class: 'tl-note', style: 'margin-bottom:.7rem' }, 'A simulated request. The service gives up on the lookup after 3,000 ms. Select a bar to read its fields.'),
        ...this.rows.map((r) => r.el), this.says),
      h('section', { 'aria-label': 'The fields of the selected span' }, this.heading, this.fields));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { state } = this;
    this.cases.forEach((b) => b.setAttribute('aria-pressed', String(b.which === state.which)));
    this.tool.value = state.tool_ms;
    this.toolOut.textContent = ms(state.tool_ms);
    this.tool.setAttribute('aria-valuetext', ms(state.tool_ms));
    this.box.checked = state.content;
    const { spans, answer } = runOf(state);
    const list = byStart(spans);
    const total = list[0].end_ms;
    list.forEach((s, i) => {
      const r = this.rows[i];
      const bad = s.status === 'ERROR';
      r.name.textContent = s.name;
      r.time.textContent = ms(s.end_ms - s.start_ms);
      r.bar.style.left = `${(s.start_ms / total) * 100}%`;
      r.bar.style.width = `${((s.end_ms - s.start_ms) / total) * 100}%`;
      r.el.classList.toggle('bad', bad);
      r.el.setAttribute('aria-pressed', String(r.key === state.at));
      r.el.setAttribute('aria-label', `${s.name}, ${ms(s.end_ms - s.start_ms)}, starts at ${ms(s.start_ms)}${bad ? ', error' : ''}`);
    });
    this.says.textContent = `HTTP status 200 after ${ms(total)}. The user reads: “${answer}”`;
    const s = list[NAMES.indexOf(state.at)];
    this.heading.textContent = `${s.name}: self time ${ms(selfTime(s, spans))} of ${ms(s.end_ms - s.start_ms)}`;
    const rows = [['span_id', s.span_id], ['parent_id', s.parent_id ?? 'none: this is the root'], ['status', s.status]];
    if (s.status_description) rows.push(['status_description', s.status_description]);
    rows.push(...Object.entries(s.attributes));
    this.fields.replaceChildren(...rows.flatMap(([k, v]) => [h('dt', {}, k), h('dd', { class: TEXTS.has(k) ? 'text' : null }, typeof v === 'string' ? v : JSON.stringify(v))]));
  }
}

/* ---------- flow: trace-assembly ---------- */

function traceAssembly(input) {
  const state = input ? JSON.parse(input) : { ...START };
  const { spans } = runOf(state);
  const started = byStart(spans);
  const total = started[0].end_ms;
  const label = (s) => ({ 'POST /ask': 'POST /ask', retrieval: 'retrieval', 'execute_tool get_order': 'get_order' }[s.name] ?? (s === started[2] ? 'chat (first)' : 'chat (second)'));
  const short = (id) => (id ? id.slice(0, 4) : 'none');
  const key = (s) => `s${started.indexOf(s)}`;

  // A record in the pile: name, own id, parent id. Its slot is the order in which it arrived.
  const pile = (n, lit) => (layer, api) => {
    const w = api.narrow ? 340 : 330;
    spans.slice(0, n).forEach((s, i) => {
      const y = 34 + i * 50;
      const x = 10;
      api.box(`b-${key(s)}`, x, y, w, 42, label(s), { sub: `span ${short(s.span_id)} · parent ${short(s.parent_id)}`, on: i === lit, cls: '', k: key(s) });
      if (!api.narrow) api.text(`t-${key(s)}`, x + w + 20, y + 26, `ended at ${ms(s.end_ms)}`, { muted: i !== lit });
    });
    api.text('head', 10, 20, 'records received', { muted: true });
  };
  const at = (api, s) => {
    const i = started.indexOf(s);
    return api.narrow ? { x: i ? 44 : 10, y: 34 + i * 50, w: i ? 306 : 340 } : { x: i ? 60 : 10, y: 34 + i * 50, w: 290 };
  };
  const tree = (layer, api) => {
    api.text('head', 10, 20, 'joined by parent id', { muted: true });
    started.forEach((s, i) => {
      const p = at(api, s);
      if (i) api.h('path', { 'data-id': `l-${key(s)}`, class: 'ta-link', d: `M${api.narrow ? 26 : 34} 76 L${api.narrow ? 26 : 34} ${p.y + 21} L${p.x} ${p.y + 21}` });
      api.box(`b-${key(s)}`, p.x, p.y, p.w, 42, label(s), { sub: `span ${short(s.span_id)} · parent ${short(s.parent_id)}`, on: i === 0, k: key(s) });
    });
  };
  const waterfall = (big) => (layer, api) => {
    const [left, width] = api.narrow ? [10, 340] : [170, 460];
    api.text('head', 10, 20, `placed by start and end, 0 to ${ms(total)}`, { muted: true });
    started.forEach((s, i) => {
      const y = 40 + i * 48;
      const x = left + (s.start_ms / total) * width;
      const w = Math.max(3, ((s.end_ms - s.start_ms) / total) * width);
      const cls = s.status === 'ERROR' ? ' bad' : big === s ? ' on' : '';
      api.text(`n-${key(s)}`, 10, api.narrow ? y + 10 : y + 17, label(s), {});
      api.h('rect', { 'data-id': `r-${key(s)}`, 'data-k': key(s), class: `ta-bar${cls}`, x, y: api.narrow ? y + 17 : y + 3, width: w, height: 18, rx: 3 });
      const value = big ? `self ${ms(selfTime(s, spans))}` : ms(s.end_ms - s.start_ms);
      if (api.narrow) api.text(`v-${key(s)}`, 350, y + 10, value, { anchor: 'end', muted: big !== s });
      else api.text(`v-${key(s)}`, 710, y + 17, big ? ms(selfTime(s, spans)) : ms(s.end_ms - s.start_ms), { anchor: 'end', muted: big !== s });
    });
    if (big && !api.narrow) api.text('self', 710, 20, 'self time', { anchor: 'end', muted: true });
  };
  const longest = [...spans].sort((a, b) => selfTime(b, spans) - selfTime(a, spans))[0];
  const records = (n) => Object.fromEntries(spans.slice(0, n).map((s) => [key(s), s]));
  const own = Object.fromEntries(started.map((s) => [key(s), { name: s.name, self_ms: selfTime(s, spans), duration_ms: s.end_ms - s.start_ms }]));

  return {
    height: 300,
    steps: [
      { caption: `The first record to arrive: ${label(spans[0])}, ended at ${ms(spans[0].end_ms)}.`, why: 'A span is sent when it ends. The request itself is still running.', render: pile(1, 0), data: records(1),
        ask: { q: 'A request starts, then runs a search, a model call, a tool and a second model call. Which record arrives first?', choices: ['the request itself', 'the search', 'the second model call'], accept: 'the search', reveal: 'The search is the first step to end. The request started first and will end last.' } },
      { caption: `Then ${label(spans[1])}, at ${ms(spans[1].end_ms)}.`, why: 'It names the same parent. Nobody has seen that parent yet.', render: pile(2, 1), data: records(2) },
      { caption: `Then ${label(spans[2])} and ${label(spans[3])}.`, why: spans[2].status === 'ERROR' ? 'The tool failed. Its record arrives like any other, with the status ERROR.' : 'Four records, and still no root.', render: pile(4, 3), data: records(4) },
      { caption: `Last, the root, at ${ms(total)}. Its parent is empty.`, why: 'If the process had died a moment earlier, you would have four records and no root.', render: pile(5, 4), data: records(5) },
      { caption: 'Join each record to the one its parent id names. That is the tree.', render: tree, data: records(5) },
      { caption: 'Place each one by its start and end. That is the picture above.', render: waterfall(null), data: records(5) },
      { caption: `The longest self time: ${label(longest)}, ${ms(selfTime(longest, spans))}.`, why: `The root is longer, but only ${ms(selfTime(started[0], spans))} of it are its own.`, render: waterfall(longest), data: own,
        ask: { q: `The root lasted ${ms(total)}. The other four add up to ${ms(total - selfTime(started[0], spans))}. What is the root's self time, in ms?`, kind: 'number', accept: selfTime(started[0], spans), reveal: `${ms(total)} minus ${ms(total - selfTime(started[0], spans))} is ${ms(selfTime(started[0], spans))}.` } },
    ],
  };
}

if (!customElements.get('trace-lab')) customElements.define('trace-lab', TraceLab);
window.LA.flows.register('trace-assembly', traceAssembly);
