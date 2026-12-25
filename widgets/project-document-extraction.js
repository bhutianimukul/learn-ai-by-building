// "Project: document extraction": the <invoice-desk> and the flow "one-document".
// The invoices, the written answers and the scripted replies are read from code/_lib/invoices.py (the JSON between the
// triple quotes of DATA), so there is one copy. The rules below are a port of the same file: change both together.
// The replies come from a script we wrote, not from a model. Every check, count and outcome is computed here.

const SOURCE = new URL('../code/_lib/invoices.py', import.meta.url);

/* ---------- the port of code/_lib/invoices.py ---------- */

const LINE_KEYS = ['description', 'quantity', 'unit_price', 'amount'];
const NUMBERS = ['subtotal', 'tax', 'total'];
const cents = (x) => Math.round(x * 100);
const money = (c) => (c / 100).toFixed(2);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function record(raw) {
  const { lines, supplier, ...rest } = raw.gold;
  const { subtotal, tax, total, ...dates } = rest;
  return { invoice_number: raw.id, supplier, ...dates, lines: lines.map((l) => Object.fromEntries(LINE_KEYS.map((k, i) => [k, l[i]]))), subtotal, tax, total };
}

/** The scripted reply after `told` messages that named a reason. `before` is text around the JSON. */
function scripted(raw, told) {
  const how = raw.replies[Math.min(told, raw.replies.length - 1)];
  const data = { ...record(raw), ...how.set };
  if ('drop' in how) data.lines = data.lines.filter((_, i) => i !== how.drop);
  return { before: how.before ?? '', data };
}

function amountsOn(page) {
  const found = page.match(/(?<![\d.,/-])\d+(?:[.,]\d{2,3})*[.,]\d{2}(?![.,/-]?\d)/g) ?? [];
  return new Set(found.map((s) => Number(s.replace(/\D/g, ''))));
}

const RULES = {
  arithmetic(d) {
    const found = [];
    for (const l of d.lines) if (cents(l.quantity * l.unit_price) !== cents(l.amount)) found.push(`${l.description}: quantity times unit price is not ${money(cents(l.amount))}`);
    const lines = d.lines.reduce((sum, l) => sum + cents(l.amount), 0);
    const [sub, tax, total] = NUMBERS.map((k) => cents(d[k]));
    if (lines !== sub) found.push(`the lines add up to ${money(lines)}, but subtotal is ${money(sub)}`);
    if (sub + tax !== total) found.push(`subtotal plus tax is ${money(sub + tax)}, but total is ${money(total)}`);
    if (d.due_date < d.invoice_date) found.push(`due_date ${d.due_date} is before invoice_date ${d.invoice_date}`);
    return found;
  },
  printed(d, page) {
    const on = amountsOn(page);
    return NUMBERS.filter((k) => !on.has(cents(d[k]))).map((k) => `${k} ${money(cents(d[k]))} is not printed on the invoice`);
  },
  supplier: (d, page, suppliers) => (suppliers.has(d.supplier) ? [] : [`supplier ${d.supplier} is not one of our suppliers`]),
};

function ambiguousDates(page) {
  const pairs = [...page.matchAll(/\b(\d{2})[/.](\d{2})[/.]\d{4}\b/g)].map((m) => [Number(m[1]), Number(m[2]), m[0]]);
  if (pairs.some(([a, b]) => a > 12 || b > 12)) return [];
  return pairs.filter(([a, b]) => a !== b).map((p) => p[2]);
}

/** One invoice through the program, with a record of each attempt. `rules` is a list of names from RULES. */
function extract(raw, rules, limit, suppliers) {
  const page = raw.page.join('\n');
  const gold = record(raw);
  const unclear = rules.includes('supplier') ? ambiguousDates(page) : [];
  if (unclear.length) return { status: 'review', attempts: [], problems: unclear.map((d) => `day or month first? ${d}`), outcome: 'review', differ: [] };
  const attempts = [];
  for (let n = 1; n <= limit; n += 1) {
    const { before, data } = scripted(raw, attempts.length);
    const checks = [{ name: 'JSON', found: before ? ['the reply is not JSON: there is text around the object'] : [] }];
    if (!before) for (const name of rules) checks.push({ name, found: RULES[name](data, page, suppliers) });
    const problems = checks.flatMap((c) => c.found);
    attempts.push({ before, data, checks, problems });
    if (!problems.length) break;
  }
  const last = attempts.at(-1);
  const status = last.problems.length ? 'review' : 'accepted';
  const differ = Object.keys(gold).filter((k) => !same(last.data[k], gold[k]));
  return { status, attempts, problems: last.problems, differ, outcome: status === 'review' ? 'review' : differ.length ? 'wrong' : 'right' };
}

const readData = (source) => JSON.parse(source.slice(source.indexOf("r'''") + 4, source.indexOf("\n''')")));
export const core = { extract, readData, ambiguousDates };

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
const spaced = (v) => JSON.stringify(v).replace(/":/g, '": ').replace(/,"/g, ', "');
const text = (v, k) => (NUMBERS.includes(k) ? money(cents(v)) : spaced(v));

/** The reply as JSON, one line per field and per invoice line. */
function pretty(data) {
  const rows = Object.entries(data).map(([k, v]) => (k === 'lines'
    ? `  "lines": [\n${v.map((l) => `    ${spaced(l)}`).join(',\n')}\n  ]` : `  "${k}": ${text(v, k)}`));
  return `{\n${rows.join(',\n')}\n}`;
}
const LABEL = { JSON: 'is it JSON', arithmetic: 'arithmetic', printed: 'amounts printed', supplier: 'known supplier' };
const OUTCOME = { right: ['✓', 'right'], wrong: ['✗', 'wrong'], review: ['?', 'review'] };

/* ---------- <invoice-desk> ---------- */

const CSS = `
.part > invoice-desk { max-width: var(--wide); clear: right; }
invoice-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
invoice-desk section { padding: var(--box); min-width: 0; }
invoice-desk section + section { border-top: 1px solid var(--line); }
invoice-desk p { margin: 0; }
.part invoice-desk h4 { margin: 0 0 .6rem; }
invoice-desk .id-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
invoice-desk .id-switches { display: flex; flex-wrap: wrap; gap: 1rem 2.5rem; }
invoice-desk .id-row { display: flex; flex-wrap: wrap; gap: .5rem; }
invoice-desk .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
invoice-desk .id-counts { margin: 1.1rem 0 .9rem; font-weight: 600; line-height: 1.6; }
invoice-desk .id-list { display: grid; grid-template-columns: repeat(auto-fill, minmax(8.25rem, 1fr)); gap: .5rem; }
invoice-desk .id-item { display: grid; justify-items: start; gap: .1rem; min-height: 3.25rem; padding: .45rem .7rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--text); font: 600 .875rem/1.4 var(--mono); text-align: left; cursor: pointer; }
invoice-desk .id-item:hover { border-color: var(--control); }
invoice-desk .id-item[aria-pressed=true] { border-color: var(--accent); }
invoice-desk .id-item span { font: 400 .8125rem/1.4 var(--sans); }
invoice-desk .id-two { display: grid; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); gap: 1.5rem; }
invoice-desk .id-two > div { min-width: 0; }
invoice-desk pre { margin: 0; background: var(--bg); overflow-x: auto; font-size: .8125rem; line-height: 1.55; }
invoice-desk .id-try + .id-try { margin-top: 1.1rem; padding-top: 1.1rem; border-top: 1px solid var(--line); }
invoice-desk ul { margin: .6rem 0 0; padding: 0; list-style: none; }
invoice-desk li { margin: 0 0 .25rem; font-size: .9375rem; line-height: 1.5; }
invoice-desk .id-end { margin-top: 1.1rem; font-weight: 600; line-height: 1.6; }
invoice-desk .id-diff { margin-top: .7rem; font-size: .9375rem; line-height: 1.6; overflow-wrap: anywhere; }
invoice-desk .id-note { margin-top: .9rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
invoice-desk .right { color: var(--ok); } invoice-desk .wrong { color: var(--bad); } invoice-desk .review { color: var(--accent); }
@container (max-width: 680px) { invoice-desk .id-two { grid-template-columns: minmax(0, 1fr); } invoice-desk pre { font-size: .75rem; padding: .75rem; } }
.fb.id-err { stroke: var(--bad); } .ft.id-err { fill: var(--bad); } .ft.id-ok { fill: var(--ok); }`;

class InvoiceDesk extends HTMLElement {
  async connectedCallback() {
    if (this.state) return;
    this.state = { id: 'QC-0907', rules: [], limit: 3 };
    if (!document.getElementById('invoice-desk-css')) document.head.append(h('style', { id: 'invoice-desk-css' }, CSS));
    const wait = h('section', { role: 'status' }, 'Loading the invoices…');
    this.append(wait);
    try {
      const answer = await fetch(SOURCE);
      if (!answer.ok) throw new Error(`status ${answer.status}`);
      this.data = readData(await answer.text());
    } catch (error) {
      wait.textContent = `The invoices could not be loaded (${error.message}). Reload the page to try again. The cells below work without this box.`;
      return;
    }
    this.suppliers = new Set(this.data.map((d) => d.gold.supplier));
    wait.remove();
    this.build();
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  /** The flow reads this: the chosen invoice and its whole trace. */
  get value() {
    if (!this.results) return undefined;
    const { id, rules, limit } = this.state;
    return JSON.stringify({ id, rules, limit, page: this.data.find((d) => d.id === id).page, result: this.results.get(id) });
  }

  build() {
    const group = (label, buttons) => h('div', {}, h('span', { class: 'id-label' }, label), h('div', { class: 'id-row', role: 'group', 'aria-label': label }, ...buttons));
    const press = (label, on, act) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { act(); this.shown = false; this.changed(); } }, label);
      b.sync = () => b.setAttribute('aria-pressed', String(on()));
      return b;
    };
    const { state } = this;
    const rule = (name, label) => press(label, () => state.rules.includes(name), () => {
      state.rules = ['arithmetic', 'printed', 'supplier'].filter((r) => (r === name) !== state.rules.includes(r));
    });
    const limit = (n) => press(String(n), () => state.limit === n, () => { state.limit = n; });
    const rules = [rule('arithmetic', 'Arithmetic'), rule('printed', 'Amounts are printed'), rule('supplier', 'Supplier and dates')];
    const limits = [1, 3, 10].map(limit);
    this.items = this.data.map((d) => {
      const mark = h('span');
      const b = h('button', { type: 'button', class: 'id-item', onclick: () => { state.id = d.id; this.shown = false; this.changed(); } }, d.id, mark);
      b.sync = () => {
        const { outcome } = this.results.get(d.id);
        mark.className = outcome;
        mark.textContent = OUTCOME[outcome].join(' ');
        b.setAttribute('aria-pressed', String(state.id === d.id));
      };
      return b;
    });
    this.synced = [...rules, ...limits, ...this.items];
    this.counts = h('p', { class: 'id-counts', role: 'status' });
    this.pageTitle = h('h4');
    this.page = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'The invoice as text' });
    this.tries = h('div');
    this.append(
      h('section', { 'aria-label': 'Rules and results' },
        h('div', { class: 'id-switches' }, group('Rules', rules), group('Attempts, at most', limits)),
        this.counts,
        h('div', { class: 'id-list', role: 'group', 'aria-label': 'The twelve invoices' }, ...this.items),
        h('p', { class: 'id-note' }, 'right: accepted, every field correct. wrong: accepted with a wrong value. review: a person gets it. The program cannot see the difference between right and wrong. This board can, because a person wrote down the answers.')),
      h('section', { class: 'id-two', 'aria-label': 'The chosen invoice' },
        h('div', {}, this.pageTitle, this.page), this.tries));
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { id, rules, limit } = this.state;
    this.results = new Map(this.data.map((d) => [d.id, extract(d, rules, limit, this.suppliers)]));
    const all = [...this.results.values()];
    const count = (o) => all.filter((r) => r.outcome === o).length;
    const calls = all.reduce((n, r) => n + r.attempts.length, 0);
    this.counts.replaceChildren(h('span', { class: 'right' }, `${count('right')} right`), ' · ', h('span', { class: 'wrong' }, `${count('wrong')} wrong`),
      ' · ', h('span', { class: 'review' }, `${count('review')} for a person`), ` · ${plural(calls, 'call')}`);
    this.synced.forEach((b) => b.sync());

    const raw = this.data.find((d) => d.id === id);
    const r = this.results.get(id);
    this.pageTitle.textContent = `The page of ${id}`;
    this.page.textContent = raw.page.join('\n');
    const tries = r.attempts.slice(0, 3).map((a, i) => h('div', { class: 'id-try' },
      h('h4', {}, `Reply ${i + 1}, from the stand-in`),
      h('pre', { tabindex: '0', role: 'region', 'aria-label': `Reply ${i + 1}` }, a.before + pretty(a.data)),
      h('ul', {}, ...(a.problems.length ? a.problems.map((p) => h('li', { class: 'wrong' }, `✗ ${p}`)) : [h('li', { class: 'right' }, '✓ no problem found')]))));
    if (r.attempts.length > 3) tries.push(h('p', { class: 'id-note' }, `Replies 4 to ${r.attempts.length} are the same as reply 3.`));
    const end = r.status === 'accepted' ? `Accepted after ${plural(r.attempts.length, 'attempt')}.`
      : r.attempts.length ? `Given to a person after ${plural(r.attempts.length, 'attempt')}.` : 'Given to a person before any call.';
    const diff = h('p', { class: 'id-diff', role: 'status' });
    const show = h('button', { type: 'button', class: 'btn', style: 'margin-top:.8rem', onclick: () => { this.shown = !this.shown; tell(); } });
    const gold = record(raw);
    const tell = () => {
      show.textContent = this.shown ? 'Hide the comparison' : 'Compare with the written answer';
      show.setAttribute('aria-expanded', String(!!this.shown));
      if (!this.shown) { diff.textContent = ''; return; }
      if (!r.differ.length) { diff.textContent = 'Every field equals the written answer.'; return; }
      const said = r.attempts.at(-1).data;
      const brief = (d, k) => (k === 'lines' ? plural(d.lines.length, 'line') : text(d[k], k));
      diff.textContent = r.differ.map((k) => `${k}: the reply says ${brief(said, k)}, the written answer is ${brief(gold, k)}`).join('. ') + '.';
    };
    tell();
    this.tries.replaceChildren(...tries, h('p', { class: `id-end ${r.status === 'accepted' ? '' : 'review'}` }, end),
      ...(r.attempts.length ? [show, diff] : [h('ul', {}, ...r.problems.map((p) => h('li', { class: 'review' }, `? ${p}`)))]));
  }
}

/* ---------- flow: one-document ---------- */

const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function oneDocument(input) {
  if (!input) throw Object.assign(new Error('Waiting for the invoices above to load.'), { notReady: true });
  const { id, rules, page, result: r } = JSON.parse(input);
  const names = ['JSON', ...rules];
  const total = r.attempts.length;
  const shownTries = r.attempts.slice(0, 3);

  // Three stations: the page and the model on the left, the checks in the middle, the two exits on the right.
  const stage = (api, { now, tryNo = 0, checks = [], end } = {}) => {
    const N = api.narrow;
    const at = N ? { page: [16, 10], model: [190, 10], checks: [16, 104], pay: [16, 330], person: [190, 330] }
      : { page: [10, 20], model: [10, 142], checks: [206, 20], pay: [560, 20], person: [560, 142] };
    const w = 150;
    const height = N ? 200 : 188;
    const width = N ? 324 : 304;
    api.box('page', ...at.page, w, 62, id, { sub: 'the page', on: now === 'page', k: 'page' });
    api.box('model', ...at.model, w, 62, 'stand-in', { sub: tryNo ? `reply ${tryNo}` : 'no reply yet', on: now === 'model', k: 'reply' });
    api.h('rect', { 'data-id': 'checks', x: at.checks[0], y: at.checks[1], width, height, rx: 10, fill: 'none', stroke: 'var(--line)' });
    api.text('checks-title', at.checks[0] + 14, at.checks[1] + 26, 'your checks', { muted: true });
    names.forEach((name, i) => {
      const y = at.checks[1] + 56 + i * 30;
      const c = checks.find((x) => x.name === name);
      const mark = !c ? '·' : c.found.length ? '✗' : '✓';
      const cls = !c ? '' : c.found.length ? 'id-err' : 'id-ok';
      api.text(`mark-${name}`, at.checks[0] + 14, y, mark, { cls, muted: !c });
      api.text(`rule-${name}`, at.checks[0] + 38, y, LABEL[name], { muted: !c, k: c ? 'checks' : null });
    });
    api.box('pay', ...at.pay, w, 62, 'accepted', { sub: 'to payment', on: end === 'accepted', dim: end !== 'accepted', k: null });
    api.box('person', ...at.person, w, 62, 'a person', { sub: 'with the reasons', on: end === 'review', dim: end !== 'review', k: null });
    const go = (key, x1, y1, x2, y2, o) => api.arrow(key, x1, y1, x2, y2, { on: true, ...o });
    if (now === 'model') (N ? go('go', 168, 41, 186, 41) : go('go', 85, 84, 85, 138));
    if (now === 'checks') (N ? go('go', 265, 74, 265, 100) : go('go', 162, 173, 202, 173));
    if (now === 'again') (N ? go('go', 240, 100, 240, 76) : go('go', 202, 150, 164, 150));
    if (end === 'accepted') (N ? go('go', 91, 306, 91, 326) : go('go', 512, 51, 556, 51));
    if (end === 'review') (N ? go('go', 265, 306, 265, 326) : go('go', 512, 173, 556, 173));
  };

  const steps = [{ caption: `Invoice ${id} arrives as text.`, why: `${plural(names.length, 'check')} will look at each reply: ${names.map((n) => LABEL[n]).join(', ')}.`,
    render: (l, api) => stage(api, { now: 'page' }), data: { page } }];
  shownTries.forEach((a, i) => {
    const n = i + 1;
    const bad = a.problems.length > 0;
    const last = n === total;
    steps.push({ caption: n === 1 ? 'The stand-in reads the page and replies.' : `Reply ${n}. The request now holds the page, the last reply and the reasons.`,
      why: 'The reply is one we scripted. No model runs here.', render: (l, api) => stage(api, { now: 'model', tryNo: n }), data: { page, reply: a.before + pretty(a.data) } });
    const step = {
      caption: bad ? `${plural(a.problems.length, 'problem')} found.` : 'No check found a problem.',
      why: bad ? cut(a.problems[0], 90) : '',
      render: (l, api) => stage(api, { now: 'checks', tryNo: n, checks: a.checks }),
      data: { reply: a.before + pretty(a.data), checks: Object.fromEntries(a.checks.map((c) => [LABEL[c.name], c.found.length ? c.found : 'ok'])) },
    };
    if (i === 0) step.ask = { q: 'Will your checks find a problem in this reply?', choices: ['yes', 'no'], accept: bad ? 'yes' : 'no', reveal: bad ? a.problems[0] : 'Nothing breaks a rule. That does not prove that the values are right.' };
    steps.push(step);
    if (bad && !last && (n < 3 || total === 3)) {
      steps.push({ caption: 'Ask again, with the reason.', why: cut(a.problems[0], 90), render: (l, api) => stage(api, { now: 'again', tryNo: n, checks: a.checks }), data: { reasons: a.problems } });
    }
  });
  if (total > 3) steps.push({ caption: `Attempts 4 to ${total}: the same reply, the same problem.`, why: `${total - 3} more calls, and nothing learned.`, render: (l, api) => stage(api, { now: 'again', tryNo: total, checks: r.attempts.at(-1).checks }), data: { reasons: r.problems } });

  const checks = r.attempts.at(-1)?.checks ?? [];
  if (r.status === 'review') {
    steps.push({ caption: total ? `The limit is reached after ${plural(total, 'attempt')}. A person gets it, with the reasons.` : 'The dates can be read two ways, and no reply could settle that. A person gets it before any call.',
      why: cut(r.problems[0], 90), render: (l, api) => stage(api, { end: 'review', tryNo: total, checks }), data: { reasons: r.problems } });
  } else {
    steps.push({
      caption: r.differ.length ? `Accepted, and wrong: ${r.differ.join(', ')}. Only the written answer shows it.` : 'Accepted, and every field equals the written answer.',
      why: r.differ.length ? 'In production there is no written answer, and nobody would know.' : '',
      render: (l, api) => stage(api, { end: 'accepted', tryNo: total, checks }), data: { 'fields that differ': r.differ.length ? r.differ : 'none' },
      ask: { q: 'It is accepted. Is every value in it right?', choices: ['yes', 'no'], accept: r.differ.length ? 'no' : 'yes', reveal: r.differ.length ? `No. These fields differ from the written answer: ${r.differ.join(', ')}.` : 'Yes. Compared with the written answer, field by field.' },
    });
  }
  return { height: 230, steps };
}

if (!customElements.get('invoice-desk')) customElements.define('invoice-desk', InvoiceDesk);
window.LA.flows.register('one-document', oneDocument);
export { oneDocument };
