// "Tools 2: inputs, outputs and error messages" lesson: the <order-desk> and the flow "call-and-repair".
// The order book, the schema check, the error texts, paging and the copier are copied from code/_lib/order_tools.py.
// If that file changes, change this copy too. No model runs here: the caller that reacts to an error is a stand-in
// that copies 'Try name=value' and can do nothing else.

/* ---------- the order book (copied) ---------- */

const TODAY = '2026-12-26';
const STATUSES = ['placed', 'shipped', 'late', 'delivered', 'returned'];
const ITEMS = ['desk lamp', 'floor lamp', 'paper shade', 'wall light', 'bulb pack', 'cable kit'];
const STATUS_OF = 'pplspllsplslllslldlsldllrdlldlldlrldldlddrddlddddrdddddddddd';
const WORD = { p: 'placed', s: 'shipped', l: 'late', d: 'delivered', r: 'returned' };
const ORDERS = Array.from({ length: 60 }, (_, i) => {
  const placed = new Date(Date.parse(`${TODAY}T00:00:00Z`) - Math.floor(i / 2) * 864e5).toISOString().slice(0, 10);
  const code = (((i + 1) * 2654435761) % 2 ** 32).toString(16).padStart(8, '0');
  return {
    order_id: `A-${1060 - i}`, status: WORD[STATUS_OF[i]], placed, item: ITEMS[i % 4 ? (i * 5) % 6 : 1],
    customer_id: String(10 + ((i * 7) % 31)), total: 900 + ((i * 137) % 4000),
    uuid: `${code}-4b1d-4c5e-9a7f-${code}${code.slice(0, 4)}`, etag: `W/"${[...code].reverse().join('')}"`,
    warehouse_bin: `R${i % 9}-S${i % 14}-${code.slice(0, 3)}`, carrier_code: `CR${i % 3}X${code.slice(3, 6)}`,
    image_256px_url: `https://img.shop.example/256/${code}.webp`, mime_type: 'image/webp',
    created_by_service: 'checkout-writer-v3', row_version: 1 + (i % 5), tax_class: 'GST-18',
  };
});

const LOOSE = { status: { type: 'string' }, since: { type: 'string' }, limit: { type: 'integer' }, page: { type: 'integer' } };
const TIGHT = {
  status: { type: 'string', enum: STATUSES },
  since: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
  limit: { type: 'integer', minimum: 1, maximum: 50 },
  page: { type: 'integer', minimum: 1 },
};

/* ---------- the tool, as in order_tools.py ---------- */

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** json.dumps with ensure_ascii=False: a space after each comma and colon. */
function dumps(v) {
  if (Array.isArray(v)) return `[${v.map(dumps).join(', ')}]`;
  if (isObject(v)) return `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${dumps(x)}`).join(', ')}}`;
  return JSON.stringify(v);
}
const tokens = (text) => Math.ceil([...text].length / 4);

/** The first way the arguments break the schema, or null. */
function problem(args, schema) {
  for (const [name, value] of Object.entries(args)) {
    const spec = Object.hasOwn(schema, name) ? schema[name] : null;
    const found = (rule) => ({ name, value, rule, spec: spec ?? {} });
    if (!spec) return found('unknown');
    if (spec.type === 'string' ? typeof value !== 'string' : !Number.isInteger(value)) return found('type');
    if (spec.enum && !spec.enum.includes(value)) return found('enum');
    if (spec.pattern && !new RegExp(spec.pattern).test(value)) return found('pattern');
    if (value < spec.minimum || value > spec.maximum) return found('range');
  }
  return null;
}
const VAGUE = 'Error: invalid input';
const strip = (s) => s.trim().toLowerCase();

function safeFix({ rule, value, spec }) {
  if (rule === 'enum' && spec.enum.includes(strip(value))) return strip(value);
  if (rule === 'range') return value < spec.minimum ? spec.minimum : spec.maximum;
  return null;
}
function allowed({ rule, spec }) {
  if (rule === 'unknown') return `The arguments are: ${Object.keys(TIGHT).join(', ')}.`;
  if (rule === 'enum') return `Allowed: ${spec.enum.join(', ')}.`;
  if (rule === 'pattern') return `Write a day as YYYY-MM-DD. Today is ${TODAY}.`;
  if (rule === 'range') return spec.maximum ? `Allowed: ${spec.minimum} to ${spec.maximum}.` : `Allowed: ${spec.minimum} or more.`;
  return `It must be of type ${spec.type}.`;
}
function errorText(p) {
  const fix = safeFix(p);
  return `Error: ${p.name}=${dumps(p.value)} was not accepted. ${allowed(p)}${fix === null ? '' : ` Try ${p.name}=${dumps(fix)}`}`;
}

const matching = ({ status, since }) => ORDERS.filter((o) => (status === undefined || o.status === status) && (since === undefined || o.placed >= since));
const FIELDS = ['order_id', 'status', 'placed', 'item'];
const concise = (o) => Object.fromEntries(FIELDS.map((f) => [f, o[f]]));
function pageOf(rows, page = 1, limit = 10) {
  const start = (page - 1) * limit;
  const shown = rows.slice(start, start + limit);
  const left = Math.max(0, rows.length - start - shown.length);
  return { total: rows.length, page, orders: shown.map(concise), more: left ? `${left} more. Call again with page=${page + 1} and limit=${limit}, or narrow with status or since.` : null };
}
const isDay = (s) => { const d = new Date(`${s}T00:00:00Z`); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s && s >= '0001'; };

/** One call. `rows` and `total` are for the page only: the caller sees nothing but `content`. */
function findOrders(args, { schema, errors, output }) {
  const fail = (text) => ({ is_error: true, content: errors === 'vague' ? VAGUE : text });
  const p = problem(args, schema === 'tight' ? TIGHT : LOOSE);
  if (p) return fail(errorText(p));
  const strict = schema === 'tight';
  if (strict && args.since !== undefined && !isDay(args.since)) return fail(`Error: since=${dumps(args.since)} is not a day in the calendar. ${allowed({ rule: 'pattern', spec: {} })}`);
  const rows = matching(args);
  const [page, limit] = [args.page ?? 1, args.limit ?? 10];
  if (output === 'page') {
    if (!rows.length) {
      const used = Object.keys(args).filter((k) => k === 'status' || k === 'since').map((k) => `${k}=${args[k]}`).join(', ');
      return { is_error: false, rows: 0, total: 0, content: `0 orders match ${used}. The search worked. Widen or drop a filter to see more.` };
    }
    // The loose schema lets any number through. A page of at least one row keeps the arithmetic sane.
    const result = pageOf(rows, Math.max(1, page), Math.max(1, limit));
    if (!result.orders.length) {
      const last = Math.ceil(rows.length / Math.max(1, limit));
      return fail(`Error: page=${page} is past the end. ${rows.length} orders match, on ${last} pages. Try page=${last}`);
    }
    return { is_error: false, rows: result.orders.length, total: rows.length, content: dumps(result) };
  }
  const shown = output === 'all' ? rows.slice(0, args.limit === undefined ? undefined : Math.max(0, limit)) : rows.slice(0, 10).map(concise);
  return { is_error: false, rows: shown.length, total: rows.length, content: dumps(shown) };
}

/** The stand-in caller: copies 'Try name=value' into the arguments. Without such a hint: null. */
function copier(args, error) {
  const hint = error.match(/Try (\w+)=("[^"]*"|\d+)/);
  return hint ? { ...args, [hint[1]]: JSON.parse(hint[2]) } : null;
}
function runUntilAnswer(first, settings, tries = 4) {
  const calls = [];
  for (let args = first; args && calls.length < tries;) {
    const result = findOrders(args, settings);
    calls.push({ args, result });
    if (!result.is_error) break;
    args = copier(args, result.content);
  }
  return calls;
}

/** What is wrong with an answer that looks fine, if anything. Computed from the true rows. */
function silentTrouble(args, result) {
  if (result.is_error) return '';
  const p = problem(args, TIGHT);
  if (!result.total && p) return `No error, and nothing found. ${p.name}=${dumps(p.value)} can never match, and nothing says so.`;
  if (result.rows < result.total && !result.content.includes('"total"')) return `${result.total} orders match and ${result.rows} are here. Nothing in the text says so.`;
  return '';
}

/* ---------- small helpers ---------- */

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

/* ---------- <order-desk> ---------- */

const CALLS = [
  ['no arguments', {}], ['status "late"', { status: 'late' }], ['status "Late"', { status: 'Late' }], ['status "delayed"', { status: 'delayed' }],
  ['since "last week"', { since: 'last week' }], ['limit 5000', { limit: 5000 }], ['state "late"', { state: 'late' }],
];
const SWITCHES = {
  schema: ['The schema', { loose: 'accepts any text', tight: 'says what it accepts' }],
  errors: ['An error', { vague: 'says "invalid input"', helpful: 'says what to do' }],
  output: ['A result', { all: 'everything, all fields', cut: 'first 10, says nothing', page: 'one page and the total' }],
};

const CSS = `
.part > order-desk { max-width: var(--wide); clear: right; }
order-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
order-desk p { margin: 0; }
order-desk section { padding: var(--box); min-width: 0; }
order-desk section + section { border-top: 1px solid var(--line); }
order-desk .od-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
order-desk .od-row { display: flex; flex-wrap: wrap; gap: .5rem; }
order-desk .od-switches { display: grid; gap: 1rem; }
order-desk .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
order-desk textarea { width: 100%; min-height: 2.75rem; margin: 1rem 0 0; padding: .5rem .75rem; font: 400 .9375rem/1.5 var(--mono); resize: vertical; }
order-desk textarea[aria-invalid=true] { border-color: var(--bad); }
order-desk .od-wrong { color: var(--bad); font-size: .875rem; line-height: 1.5; }
order-desk .od-head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .3rem 1.5rem; font-weight: 600; line-height: 1.5; }
order-desk pre { max-height: 16rem; margin: .7rem 0 0; background: var(--bg); overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; }
order-desk .od-note { margin-top: .7rem; line-height: 1.5; }
order-desk .od-note:empty { display: none; }
order-desk .ok { color: var(--ok); }
order-desk .bad { color: var(--bad); }
.fb.od-bad { stroke: var(--bad); } .ft.od-bad { fill: var(--bad); } .ft.od-ok { fill: var(--ok); }
.od-lane { fill: none; stroke: var(--line); }`;
if (!document.getElementById('order-desk-css')) document.head.append(h('style', { id: 'order-desk-css' }, CSS));

class OrderDesk extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    const uid = `od-${Math.random().toString(36).slice(2, 8)}`;
    // The first version of the tool, as in the lesson's Predict: the call returns an empty list.
    this.state = { args: { status: 'Late' }, schema: 'loose', errors: 'vague', output: 'all' };
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const button = (label, onclick) => h('button', { type: 'button', class: 'btn', onclick }, label);
    const group = (label, buttons) => h('div', {}, h('span', { class: 'od-label' }, label), h('div', { class: 'od-row', role: 'group', 'aria-label': label }, ...buttons));

    this.syncs = [];
    const callButtons = CALLS.map(([label, args]) => {
      const b = button(label, () => { this.state.args = args; this.area.value = dumps(args); this.say(''); this.changed(); });
      this.syncs.push(() => b.setAttribute('aria-pressed', String(dumps(this.state.args) === dumps(args))));
      return b;
    });
    this.wrong = h('p', { class: 'od-wrong', id: `${uid}-w`, role: 'status' });
    this.area = h('textarea', { rows: 1, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Arguments of the call, as JSON', 'aria-describedby': `${uid}-w`,
      oninput: () => {
        let args;
        try { args = JSON.parse(this.area.value); } catch { /* said below */ }
        if (!isObject(args)) { this.say('Not a JSON object yet. The last valid call is shown below.'); return; }
        this.say('');
        this.state.args = args;
        this.changed();
      } });
    this.area.value = dumps(this.state.args);
    const switches = Object.entries(SWITCHES).map(([field, [label, options]]) => group(label, Object.entries(options).map(([value, text]) => {
      const b = button(text, () => { this.state[field] = value; this.changed(); });
      this.syncs.push(() => b.setAttribute('aria-pressed', String(this.state[field] === value)));
      return b;
    })));
    this.kind = h('span', { role: 'status' });
    this.size = h('span');
    this.content = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'The text the caller receives' });
    this.note = h('p', { class: 'od-note bad' });
    this.append(
      h('section', { 'aria-label': 'The call' }, group('find_orders with', callButtons), this.area, this.wrong),
      h('section', { 'aria-label': 'How the tool is built' }, h('div', { class: 'od-switches' }, ...switches)),
      h('section', { 'aria-label': 'What the caller receives' },
        h('span', { class: 'od-label' }, 'What the caller receives'), h('div', { class: 'od-head' }, this.kind, this.size), this.content, this.note));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  say(text) { this.wrong.textContent = text; this.area.setAttribute('aria-invalid', String(!!text)); }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((sync) => sync());
    const { args, ...settings } = this.state;
    const result = findOrders(args, settings);
    this.kind.textContent = result.is_error ? 'An error' : 'A result';
    this.kind.className = result.is_error ? 'bad' : 'ok';
    this.size.textContent = `about ${number(tokens(result.content))} tokens`;
    this.content.textContent = result.content;
    this.note.textContent = silentTrouble(args, result);
  }
}

/* ---------- flow: call-and-repair ---------- */

/** Lines of at most `width` characters, broken at spaces, at most `lines` of them. */
function wrap(text, width, lines) {
  const out = [''];
  for (const word of text.split(' ')) {
    const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
    if (next.length <= width || !out.at(-1)) out[out.length - 1] = next; else out.push(word);
  }
  const kept = out.slice(0, lines).map((s) => cut(s, width));
  if (out.length > lines && !kept.at(-1).endsWith('…')) kept[lines - 1] = `${kept.at(-1).slice(0, width - 1)}…`;
  return kept;
}

function callAndRepair(input) {
  const { args: first, ...settings } = input ? JSON.parse(input) : { args: { status: 'Late' }, schema: 'tight', errors: 'helpful', output: 'page' };
  const calls = runUntilAnswer(first, settings);
  const last = calls.at(-1);
  const answered = !last.result.is_error;
  const trouble = silentTrouble(last.args, last.result);

  // Two lanes: the caller and the tool. The call travels to the tool, and a text travels back.
  const lanes = (api) => {
    const L = api.narrow ? { caller: [6, 6, 348, 150], tool: [6, 176, 348, 170] } : { caller: [6, 6, 330, 236], tool: [384, 6, 330, 236] };
    for (const [key, name] of [['caller', 'the caller (a stand-in)'], ['tool', 'find_orders']]) {
      const [x, y, width, height] = L[key];
      api.h('rect', { 'data-id': `lane-${key}`, class: 'od-lane', x, y, width, height, rx: 10 });
      api.text(`name-${key}`, x + 12, y + 24, name, { muted: true });
    }
    return L;
  };
  const show = (api, where, { args, result, sees }) => {
    const L = lanes(api);
    const width = 34;
    const [cx, cy] = L.caller;
    const [tx, ty] = L.tool;
    api.box('call', where === 'tool' ? tx + 12 : cx + 12, (where === 'tool' ? ty : cy) + 38, 306, 40, cut(dumps(args), width), { on: where !== 'back', mono: true, size: 14, k: 'call' });
    if (!result) return;
    const [x, y] = where === 'back' ? [cx, cy] : [tx, ty];
    const cls = result.is_error ? 'od-bad' : 'od-ok';
    api.text('kind', x + 14, y + 100, result.is_error ? 'an error' : `a result, about ${number(tokens(result.content))} tokens`, { cls, k: 'received' });
    wrap(result.content, api.narrow ? 38 : 36, api.narrow ? 2 : (sees ? 6 : 5)).forEach((line, i) => api.text(`line-${i}`, x + 14, y + 122 + i * 20, line, { size: 14, mono: false, k: 'received' }));
  };

  const steps = [];
  calls.forEach(({ args, result }, i) => {
    steps.push({ caption: i ? `Call ${i + 1}: the copier put the suggested value in.` : `Call 1: ${cut(dumps(args), 60)}`,
      why: i ? 'It copied the words after "Try". It understood nothing.' : '', render: (layer, api) => show(api, 'caller', { args }), data: { call: args } });
    const p = problem(args, settings.schema === 'tight' ? TIGHT : LOOSE);
    steps.push({
      caption: result.is_error ? 'The tool refuses, and writes a text.' : result.total ? `The tool finds ${result.total} orders and returns ${result.rows}.` : 'The tool finds nothing that matches.',
      why: result.is_error ? (p ? `Broken rule: ${{ enum: 'not one of the allowed words', pattern: 'wrong form', range: 'out of range', unknown: 'no such argument', type: 'wrong type' }[p.rule]}.` : 'The form is right, and the value makes no sense.') : '',
      render: (layer, api) => show(api, 'tool', { args, result }), data: { call: args, received: result.content },
      ask: i === 0 ? { q: 'Does the tool answer this call with an error?', choices: ['Yes', 'No'], accept: result.is_error ? 'Yes' : 'No',
        reveal: result.is_error ? 'The arguments break a rule, so nothing is searched.' : p || !result.total ? 'Nothing in this schema forbids it.' : 'The arguments are fine.' } : undefined,
    });
  });
  steps.push({
    caption: !answered ? (calls.length === 4 ? 'Stopped after 4 calls.' : 'Stuck. The text gives the copier nothing to copy.')
      : trouble ? 'It looks like an answer, and it misleads.' : `Answered after ${calls.length === 1 ? '1 call' : `${calls.length} calls`}.`,
    why: !answered ? (settings.errors === 'vague' ? 'A person would be stuck here too.' : 'It lists what is allowed. That helps only a caller that understands it.') : trouble,
    render: (layer, api) => show(api, 'back', { ...last, sees: true }), data: { call: last.args, received: last.result.content },
  });
  return { height: 250, steps };
}

if (!customElements.get('order-desk')) customElements.define('order-desk', OrderDesk);
window.LA.flows.register('call-and-repair', callAndRepair);
