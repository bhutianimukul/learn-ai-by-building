// "Tools 1: names and descriptions" lesson: the <tool-picker> and the flow "tool-choice".
// The tools, the tasks and the word matcher are copied from code/_lib/tool_choice.py. If that file changes, change this
// copy too. The word matcher is a stand-in: it counts shared words. No model runs here.

/* ---------- the shop (copied) ---------- */

const TOOLS = {
  status: { name: 'get_data', description: 'Gets data for an id.' },
  history: { name: 'list_orders', description: 'List the orders of a customer.' },
  refund: { name: 'refund_order', description: 'Refund an order. The money goes back to the card that paid. This cannot be undone.' },
  invoice: { name: 'get_invoice', description: 'Get the invoice for an order as a PDF link, for tax or expenses.' },
  address: { name: 'update_address', description: 'Change the delivery address of an order that has not left the warehouse.' },
  help: { name: 'search', description: 'Search for information.' },
};
const FIXED = {
  status: { name: 'track_order', description: 'Get the delivery status of one order. Returns where the parcel is now, whether it has shipped, and the date it should arrive. Use it when a customer asks where a package is, wants to track it, or says it is late.' },
  help: { name: 'search_help_articles', description: "Search the shop's help articles. They cover the returns policy, warranty, opening hours, delivery days and prices, and how to clean or repair a lamp. Use it for a question about the shop or a product in general." },
};
const DOES = {
  status: "Says where an order's parcel is, whether it has shipped, and when it should arrive.",
  history: "Lists a customer's orders.",
  refund: 'Sends the money for an order back. It changes something.',
  invoice: "Returns a link to an order's invoice.",
  address: 'Changes where an order is delivered. It changes something.',
  help: "Searches the shop's help articles: policy, warranty, opening hours, delivery, lamp care.",
};
const TASKS = [
  ['Where is order 4471?', 'status'],
  ['Has my parcel 5120 shipped yet?', 'status'],
  ['When will order 3302 arrive?', 'status'],
  ['Track parcel 2210', 'status'],
  ['Is order 6015 still on its way?', 'status'],
  ['Which orders did customer 88 place this year?', 'history'],
  ['List everything customer 17 has bought', 'history'],
  ['Refund order 4471, the lamp arrived broken', 'refund'],
  ['I want my money back for order 3302', 'refund'],
  ['Please refund the second lamp on order 5120', 'refund'],
  ['Send me the invoice for order 6015', 'invoice'],
  ['I need a PDF of the bill for order 2210 for my taxes', 'invoice'],
  ['Change the delivery address of order 5120 to 9 Hill Road', 'address'],
  ['I moved house. Can order 6015 go to my new address?', 'address'],
  ['What is your returns policy?', 'help'],
  ['How long is the warranty on a lamp?', 'help'],
  ['Do you deliver on Sundays?', 'help'],
  ['How do I clean a paper lampshade?', 'help'],
  ['Thanks, that is all!', null],
  ['Good morning', null],
];
const JOBS = Object.keys(TOOLS);

/* ---------- the word matcher, as in tool_choice.py ---------- */

const STOP = new Set(('a about after all an and any are as at be been by can could did do does for from get give go had has have how i '
  + 'if in is it its me my no not of on or our please so still that the their then there this to until up use used was we '
  + 'what when where which who will with would yet you your').split(' '));

/** The words that carry meaning, in the order they appear, each once. */
function words(text) {
  const found = text.toLowerCase().match(/[a-z]+/g) ?? [];
  return [...new Set(found.filter((w) => !STOP.has(w)).map((w) => w.replace(/(?<=[a-z]{3})(ing|ed|s)$/, '')))];
}
const toolWords = (tool) => words(`${tool.name.replaceAll('_', ' ')} ${tool.description}`);

/** What each tool shares with the request, and the choice. A tie goes to the first tool in the list. */
function match(request, tools) {
  const asked = words(request);
  const shared = Object.fromEntries(Object.entries(tools).map(([job, tool]) => {
    const own = new Set(toolWords(tool));
    return [job, asked.filter((w) => own.has(w))];
  }));
  let best = null;
  for (const job of Object.keys(tools)) if (shared[job].length > (best ? shared[best].length : 0)) best = job;
  return { asked, shared, best };
}
const runTasks = (tools) => TASKS.map(([request, want]) => ({ request, want, got: match(request, tools).best }));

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
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const copy = (v) => JSON.parse(JSON.stringify(v));

/* ---------- <tool-picker> ---------- */

const CSS = `
.part > tool-picker { max-width: var(--wide); clear: right; }
tool-picker { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
tool-picker :is(p, ul) { margin: 0; }
tool-picker section { padding: var(--box); min-width: 0; }
tool-picker section + section { border-top: 1px solid var(--line); }
.part tool-picker h4 { margin: 0 0 .6rem; }
tool-picker .tp-score { font-size: 1.125rem; font-weight: 600; line-height: 1.5; }
tool-picker .tp-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
tool-picker .tp-row { display: flex; flex-wrap: wrap; gap: .5rem; }
tool-picker .tp-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: .75rem 1.5rem; }
tool-picker .tp-misses { margin-top: .8rem; padding: 0; list-style: none; }
tool-picker .tp-misses li { margin: 0; }
tool-picker .tp-misses button { display: block; width: 100%; min-height: 2.5rem; padding: .45rem .6rem; border: 0; border-top: 1px solid var(--line); background: none; color: var(--text); font: 400 .9375rem/1.45 var(--sans); text-align: left; cursor: pointer; }
tool-picker .tp-misses button:hover { background: var(--bg); }
tool-picker .tp-misses span { color: var(--muted); }
tool-picker code { font-size: .875em; overflow-wrap: anywhere; }
tool-picker .tp-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
tool-picker :is(select, input, textarea) { width: 100%; margin: 0; }
tool-picker select { text-overflow: ellipsis; }
tool-picker :is(input, textarea) { font: 400 .9375rem/1.5 var(--mono); }
tool-picker textarea { min-height: 6.5rem; padding: .5rem .75rem; resize: vertical; }
tool-picker .tp-tools { display: grid; gap: .4rem; margin: .9rem 0; }
tool-picker .tp-tool { display: grid; grid-template-columns: 13.5rem 2.25rem minmax(0, 1fr); gap: .25rem .9rem; align-items: center; min-height: 2.75rem; padding: .4rem .7rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--text); text-align: left; cursor: pointer; font: 400 .9375rem/1.4 var(--sans); }
tool-picker .tp-tool[aria-pressed=true] { border-color: var(--text); }
tool-picker .tp-tool > * { min-width: 0; }
tool-picker .tp-name { font-family: var(--mono); font-size: .875rem; overflow-wrap: anywhere; }
tool-picker .tp-n { font: 600 1rem/1.4 var(--mono); text-align: right; }
tool-picker .tp-why { color: var(--muted); font-size: .875rem; }
tool-picker .tp-tool.picked .tp-n { color: var(--text); }
tool-picker .tp-mark { color: var(--text); font-weight: 600; }
tool-picker .tp-verdict { line-height: 1.5; }
tool-picker .tp-edit { display: grid; gap: .8rem; }
tool-picker .ok { color: var(--ok); }
tool-picker .bad { color: var(--bad); }
@container (max-width: 620px) {
  tool-picker .tp-tool { grid-template-columns: minmax(0, 1fr) 2rem; }
  tool-picker .tp-why { grid-column: 1 / -1; }
}
.fb.tp-bad { stroke: var(--bad); } .ft.tp-bad { fill: var(--bad); } .ft.tp-ok { fill: var(--ok); }`;
if (!document.getElementById('tool-picker-css')) document.head.append(h('style', { id: 'tool-picker-css' }, CSS));

class ToolPicker extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    const uid = `tp-${Math.random().toString(36).slice(2, 8)}`;
    this.state = { tools: copy(TOOLS), task: 0, open: 'status' };
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const button = (label, onclick, cls = 'btn') => h('button', { type: 'button', class: cls, onclick }, label);

    this.score = h('p', { class: 'tp-score', role: 'status' });
    this.misses = h('ul', { class: 'tp-misses' });
    this.select = h('select', { id: `${uid}-r`, onchange: () => { this.state.task = Number(this.select.value); this.changed(); } },
      ...TASKS.map(([request], i) => h('option', { value: i }, request)));
    this.verdict = h('p', { class: 'tp-verdict' });
    this.rows = JOBS.map((job) => {
      const row = { job, name: h('span', { class: 'tp-name' }), n: h('span', { class: 'tp-n' }), why: h('span', { class: 'tp-why' }) };
      row.el = h('button', { type: 'button', class: 'tp-tool', onclick: () => { this.state.open = job; this.fill(); this.draw(); } }, row.name, row.n, row.why);
      return row;
    });
    this.does = h('p', { class: 'tp-note' });
    this.nameField = h('input', { id: `${uid}-n`, type: 'text', maxlength: 128, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-describedby': `${uid}-w`,
      oninput: () => this.edit() });
    this.wrong = h('p', { class: 'tp-note bad', id: `${uid}-w`, role: 'status' });
    this.textField = h('textarea', { id: `${uid}-d`, rows: 4, oninput: () => this.edit() });

    const load = (tools) => { this.state.tools = tools; this.fill(); this.changed(); };
    this.append(
      h('section', { 'aria-label': 'Score' },
        h('div', { class: 'tp-head' }, this.score,
          h('div', { class: 'tp-row' }, button('Load the repaired set', () => load({ ...copy(TOOLS), ...copy(FIXED) })), button('Start again', () => load(copy(TOOLS)), 'btn ghost'))),
        h('p', { class: 'tp-note' }, 'Chosen by the word matcher, which counts shared words. It is a stand-in, not a model.'),
        this.misses),
      h('section', { 'aria-label': 'One request' },
        h('label', { class: 'tp-label', for: this.select.id }, 'Request'), this.select,
        h('div', { class: 'tp-tools', role: 'group', 'aria-label': 'The six tools. Press one to edit it.' }, ...this.rows.map((r) => r.el)),
        this.verdict),
      h('section', { 'aria-label': 'Edit a tool' },
        h('h4', {}, 'Edit the tool you pressed'), this.does,
        h('div', { class: 'tp-edit', style: 'margin-top:.8rem' },
          h('div', {}, h('label', { class: 'tp-label', for: this.nameField.id }, 'Name'), this.nameField, this.wrong),
          h('div', {}, h('label', { class: 'tp-label', for: this.textField.id }, 'Description'), this.textField))));
    this.fill();
    this.draw();
  }

  get value() { return this.state ? JSON.stringify({ tools: this.state.tools, task: this.state.task }) : undefined; }

  /** Puts the open tool into the two fields. */
  fill() {
    const tool = this.state.tools[this.state.open];
    this.nameField.value = tool.name;
    this.textField.value = tool.description;
    this.does.textContent = `What it really does: ${DOES[this.state.open]}`;
    this.wrong.textContent = '';
    this.nameField.setAttribute('aria-invalid', 'false');
  }

  edit() {
    const { tools, open } = this.state;
    const name = this.nameField.value;
    const taken = JOBS.some((job) => job !== open && tools[job].name === name);
    const fits = /^[a-zA-Z0-9_-]{1,128}$/.test(name) && !taken;
    this.wrong.textContent = fits ? '' : taken ? 'Another tool has this name.' : 'Use only letters, digits, _ and -. The last valid name is kept.';
    this.nameField.setAttribute('aria-invalid', String(!fits));
    tools[open] = { name: fits ? name : tools[open].name, description: this.textField.value };
    this.changed();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { tools, task, open } = this.state;
    const nameOf = (job) => (job ? h('code', {}, tools[job].name) : 'no tool');
    const rows = runTasks(tools);
    const right = rows.filter((r) => r.want === r.got).length;
    this.score.textContent = `${right} of ${TASKS.length} right`;
    this.misses.replaceChildren(...rows.flatMap((r, i) => (r.want === r.got ? [] : [h('li', {},
      h('button', { type: 'button', onclick: () => { this.state.task = i; this.changed(); this.select.focus(); } }, r.request, h('span', {}, ' wanted '), nameOf(r.want), h('span', {}, ', got '), nameOf(r.got)))])));
    this.select.value = String(task);
    const [request, want] = TASKS[task];
    const { shared, best } = match(request, tools);
    for (const { job, el, name, n, why } of this.rows) {
      const list = shared[job];
      name.textContent = tools[job].name;
      n.textContent = String(list.length);
      why.replaceChildren(...(job === best ? [h('span', { class: 'tp-mark' }, 'picked'), list.length ? ': ' : ''] : []), list.join(', ') || 'no shared word');
      el.classList.toggle('picked', job === best);
      el.setAttribute('aria-pressed', String(job === open));
    }
    const good = want === best;
    this.verdict.replaceChildren(h('span', { class: good ? 'ok' : 'bad' }, good ? '✓ Right: ' : '✗ Wrong: '),
      'it wanted ', nameOf(want), ' and got ', nameOf(best), '.');
  }
}

/* ---------- flow: tool-choice ---------- */

function toolChoice(input) {
  const { tools, task } = input ? JSON.parse(input) : { tools: TOOLS, task: 0 };
  const [request, want] = TASKS[task];
  const { asked, shared, best } = match(request, tools);
  const rows = runTasks(tools);
  const right = rows.filter((r) => r.want === r.got).length;
  const nameOf = (job) => (job ? tools[job].name : 'no tool');
  const top = best ? shared[best].length : 0;
  const tied = best ? JOBS.filter((job) => shared[job].length === top) : [];
  const good = want === best;

  // Six rows of tools below the request. Each request word is a chip. When a word is shared, a copy sits in that tool's row.
  const seat = (api, i) => (api.narrow ? { x: 6, y: 128 + i * 58, w: 348, h: 50 } : { x: 6, y: 112 + i * 46, w: 708, h: 38 });
  const chipWidth = (w, api) => Math.min(9.2 * w.length + 20, api.narrow ? 112 : 150);
  const chips = (api, dim) => {
    let [x, y] = [6, 46];
    asked.forEach((w) => {
      const width = chipWidth(w, api);
      if (x + width > api.W - 6) { x = 6; y += 34; }
      api.box(`ask-${w}`, x, y, width, 28, w, { on: !dim, dim, mono: true, size: 14, k: 'words' });
      x += width + 8;
    });
    if (!asked.length) api.text('nothing', 6, 66, 'no word left: only common words', { muted: true });
  };
  const list = (api, { counts, pick } = {}) => JOBS.forEach((job, i) => {
    const s = seat(api, i);
    const chosen = pick && job === best;
    api.box(`tool-${job}`, s.x, s.y, s.w, s.h, '', { on: chosen && good, cls: chosen && !good ? 'tp-bad' : '', k: 'tools' });
    api.text(`name-${job}`, s.x + 12, s.y + (api.narrow ? 20 : 25), cut(tools[job].name, api.narrow ? 32 : 26), { mono: true, size: 14, k: 'tools' });
    if (!counts) return;
    api.text(`n-${job}`, s.x + s.w - 14, s.y + (api.narrow ? 20 : 25), String(shared[job].length), { anchor: 'end', mono: true, on: chosen, k: 'scores' });
    const room = api.narrow ? 40 : 46;
    api.text(`why-${job}`, api.narrow ? s.x + 12 : s.x + 262, s.y + (api.narrow ? 40 : 25), cut(shared[job].join(', ') || 'no shared word', room), { muted: true, size: 14, k: 'scores' });
  });
  const title = (api, text) => api.text('title', 6, 26, cut(text, api.narrow ? 42 : 80), {});

  const scoresData = Object.fromEntries(JOBS.map((job) => [tools[job].name, shared[job]]));
  const toolsData = JOBS.map((job) => tools[job]);
  return {
    height: 400,
    steps: [
      { caption: 'Six names and descriptions go out with the request. The code of the tools does not.', render: (layer, api) => { title(api, request); list(api); }, data: { tools: toolsData } },
      { caption: asked.length ? `The word matcher keeps ${asked.length === 1 ? '1 word' : `${asked.length} words`} of the request.` : 'The word matcher keeps no word of this request.',
        why: 'Common words and numbers are dropped, and endings are cut.', render: (layer, api) => { title(api, request); chips(api); list(api); }, data: { words: asked, tools: toolsData } },
      { caption: 'It counts the words each tool shares with the request.', why: 'Both the name and the description count.',
        render: (layer, api) => { title(api, request); chips(api, true); list(api, { counts: true }); }, data: { words: asked, scores: scoresData, tools: toolsData } },
      { caption: best ? `Picked: ${nameOf(best)}, with ${top === 1 ? '1 shared word' : `${top} shared words`}.` : 'Every count is 0, so no tool is picked.',
        why: tied.length > 1 ? `${tied.length} tools tie. The first in the list wins.` : '',
        render: (layer, api) => { title(api, request); chips(api, true); list(api, { counts: true, pick: true }); },
        data: { words: asked, scores: scoresData, tools: toolsData, picked: nameOf(best) },
        ask: { q: 'Which tool gets picked?', choices: [...JOBS.map((job) => tools[job].name), 'no tool'], accept: nameOf(best),
          reveal: best ? (tied.length > 1 ? `${tied.length} tools share ${top}. A tie goes to the first in the list.` : 'It shares the most words.') : 'No tool shares a word with the request.' } },
      { caption: good ? `Right: this request wanted ${nameOf(want)}.` : `Wrong: this request wanted ${nameOf(want)}.`,
        why: good ? 'One request says little. All 20 together:' : 'Nothing reports an error. All 20 together:',
        render: (layer, api) => {
          title(api, 'All 20 requests');
          const [cols, size, gap] = api.narrow ? [5, 60, 10] : [10, 60, 10];
          rows.forEach((r, i) => {
            const ok = r.want === r.got;
            api.box(`cell-${i}`, 6 + (i % cols) * (size + gap), 46 + Math.floor(i / cols) * (44 + gap), size, 44, ok ? '✓' : '✗', { on: i === task && ok, cls: ok ? '' : 'tp-bad', k: 'results' });
          });
          api.text('total', 6, 46 + Math.ceil(rows.length / cols) * 54 + 26, `${right} of ${rows.length} right`, {});
        },
        data: { results: rows.map((r) => ({ request: r.request, wanted: nameOf(r.want), got: nameOf(r.got) })) } },
    ],
  };
}

if (!customElements.get('tool-picker')) customElements.define('tool-picker', ToolPicker);
window.LA.flows.register('tool-choice', toolChoice);
