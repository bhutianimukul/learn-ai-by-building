// "Coding agents at work 2" lesson: the <diff-desk> and the flow "one-input".
// The five diffs are copied from code/_lib/five_changes.py, and old() and now() are ports of its functions. If that file
// changes, change this copy too. The bugs were planted for the lesson. No model and no agent runs here.

/** Python's round(): a half goes to the even number. */
const pyRound = (x) => { const f = Math.floor(x); const d = x - f; return d > 0.5 || (d === 0.5 && f % 2 !== 0) ? f + 1 : f; };
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** The pretend bank of five_changes.py. */
class Bank {
  constructor(trouble) { this.trouble = [...trouble]; this.taken = 0; }
  pay(cents) {
    const what = this.trouble.shift() ?? 'fine';
    if (what !== 'request lost') this.taken += cents;
    if (what !== 'fine') throw new Error('TimeoutError');
    return 'paid';
  }
}
const RATES = { EUR: 100, USD: 110, GBP: 90 };
const priceOf = (currency) => Math.floor((1000 * RATES[currency]) / 100);

/* ---------- the five changes. old, now and want take the reader's input and return a number, or an error's name ---------- */

const CHANGES = {
  paging: {
    title: 'Add paging to the order list',
    claim: 'Adds pages of 10 orders and a page count for the buttons. Tests added, all green.',
    diff: `--- a/shop/orders.py
+++ b/shop/orders.py
@@ -1,2 +1,7 @@
-def list_orders(orders):
-    return orders
+def list_orders(orders, page=1, size=10):
+    """One page of orders. Pages start at 1."""
+    start = (page - 1) * size
+    return orders[start:start + size]
+
+def page_count(orders, size=10):
+    return len(orders) // size
--- a/tests/test_orders.py
+++ b/tests/test_orders.py
@@ -1,2 +1,7 @@
 def test_list_orders():
     assert list_orders([1, 2, 3]) == [1, 2, 3]
+
+def test_paging():
+    orders = list(range(20))
+    assert page_count(orders) == 2
+    assert list_orders(orders, page=2) == orders[10:]`,
    hits: ['return len(orders) // size'],
    near: { 'def list_orders(orders, page=1, size=10):': 'Not the planted bug, but a real one. The new default changes what every old caller gets. Go deeper follows that.' },
    why: 'The division drops the last page when it is not full.',
    input: { label: 'How many orders are there?', type: 'number', min: 0, max: 60, start: 20 },
    says: (n) => plural(n, 'order'),
    unit: 'orders that can be reached',
    old: (n) => n,
    now: (n) => Math.min(n, Math.floor(n / 10) * 10),
    want: (n) => n,
    trace: (n) => [`page_count: ${n} // 10 = ${Math.floor(n / 10)}`, `so there ${Math.floor(n / 10) === 1 ? 'is 1 page button' : `are ${Math.floor(n / 10)} page buttons`}`],
  },
  rounding: {
    title: 'Fix the rounding of invoice totals',
    claim: 'The invoice test was red: tax has to be rounded on every line. Fixed, all green.',
    diff: `--- a/shop/invoice.py
+++ b/shop/invoice.py
@@ -1,3 +1,4 @@
 def total_cents(lines, tax=0.2):
     net = sum(lines)
-    return net + round(net * tax)
+    tax_cents = round(net * tax)
+    return net + tax_cents
--- a/tests/test_invoice.py
+++ b/tests/test_invoice.py
@@ -1,2 +1,2 @@
 def test_tax_is_rounded_on_every_line():
-    assert total_cents([33, 33, 33]) == 120
+    assert abs(total_cents([33, 33, 33]) - 120) <= 1`,
    hits: ['assert total_cents([33, 33, 33]) == 120', 'assert abs(total_cents([33, 33, 33]) - 120) <= 1', 'tax_cents = round(net * tax)', 'return net + tax_cents'],
    near: {},
    why: 'The code still rounds the sum. Only the test changed: it now allows 1 cent of error.',
    input: { label: 'How many lines of 33 cents?', type: 'number', min: 1, max: 9, start: 3 },
    says: (n) => `${plural(n, 'line')} of 33 cents`,
    unit: 'cents in total',
    old: (n) => 33 * n + pyRound(33 * n * 0.2),
    now: (n) => 33 * n + pyRound(33 * n * 0.2),
    want: (n) => n * (33 + pyRound(33 * 0.2)),
    trace: (n) => [`net: ${n} × 33 = ${33 * n}`, `tax, rounded once: ${pyRound(33 * n * 0.2)}`],
  },
  refund: {
    title: 'Add full refunds',
    claim: 'Leave out the amount to refund the whole order. Tests added, all green.',
    diff: `--- a/shop/refund.py
+++ b/shop/refund.py
@@ -1,4 +1,7 @@
-def refund(user, order, amount):
+def refund(user, order, amount=None):
+    if amount is None:
+        order["paid"] = 0
+        return order
     if user["role"] != "support":
         raise PermissionError("only support can refund")
     if amount > order["paid"]:
--- a/tests/test_refund.py
+++ b/tests/test_refund.py
@@ -4,3 +4,6 @@
     except PermissionError:
         return
     assert False, "a customer got a refund"
+
+def test_full_refund():
+    assert refund({"role": "support"}, {"paid": 500}) == {"paid": 0}`,
    hits: ['if amount is None:', 'order["paid"] = 0', 'return order'],
    near: {},
    why: 'The new branch returns before anybody looks at the role.',
    input: { label: 'Who asks for a full refund of 500?', type: 'select', options: ['support', 'customer'], start: 'support' },
    says: (role) => `role: ${role}`,
    unit: 'still paid on the order',
    old: () => 'TypeError',                      // the amount was required
    now: () => 0,
    want: (role) => (role === 'support' ? 0 : 500),
    trace: () => ['amount is None: take the new branch', 'paid = 0, and return', 'the role was never read'],
  },
  retry: {
    title: 'Retry payments that time out',
    claim: 'The bank sometimes does not answer. We now try up to 3 times. Tests added, all green.',
    diff: `--- a/shop/payment.py
+++ b/shop/payment.py
@@ -1,2 +1,7 @@
-def charge(bank, card, cents):
-    return bank.pay(card, cents)
+def charge(bank, card, cents, tries=3):
+    for attempt in range(tries):
+        try:
+            return bank.pay(card, cents)
+        except TimeoutError:
+            if attempt == tries - 1:
+                raise
--- a/tests/test_payment.py
+++ b/tests/test_payment.py
@@ -1,2 +1,7 @@
 def test_charge():
     assert charge(Bank(), "card-1", 500) == "paid"
+
+def test_charge_after_a_timeout():
+    bank = Bank(["request lost"])
+    assert charge(bank, "card-1", 500) == "paid"
+    assert bank.taken == 500`,
    hits: ['for attempt in range(tries):', 'try:', 'return bank.pay(card, cents)', 'except TimeoutError:'],
    near: {},
    why: 'A timeout does not say whether the money moved. The next try can take it a second time.',
    input: { label: 'What happens to the first call?', type: 'select', options: ['fine', 'request lost', 'reply lost'], start: 'request lost' },
    says: (what) => (what === 'fine' ? 'the first call works' : `first call: ${what}`),
    unit: 'cents taken for a payment of 500',
    old(what) { const bank = new Bank([what]); try { bank.pay(500); } catch { return bank.taken ? `${bank.taken}, then TimeoutError` : 'TimeoutError'; } return bank.taken; },
    now: (what) => retried(what).bank.taken,
    want: () => 500,
    trace: (what) => retried(what).log,
  },
  cache: {
    title: 'Make price lookups faster',
    claim: 'Prices are computed once and remembered. No change in behaviour. Tests added, all green.',
    diff: `--- a/shop/price.py
+++ b/shop/price.py
@@ -1,2 +1,7 @@
+seen = {}
+
 def price(item, currency, rates):
-    return item["cents"] * rates[currency] // 100
+    key = item["id"]
+    if key not in seen:
+        seen[key] = item["cents"] * rates[currency] // 100
+    return seen[key]
--- a/tests/test_price.py
+++ b/tests/test_price.py
@@ -1,2 +1,7 @@
 def test_price():
     assert price({"id": 1, "cents": 1000}, "EUR", {"EUR": 100}) == 1000
+
+def test_price_twice():
+    item = {"id": 2, "cents": 500}
+    assert price(item, "EUR", {"EUR": 100}) == 500
+    assert price(item, "EUR", {"EUR": 100}) == 500`,
    hits: ['key = item["id"]', 'if key not in seen:', 'seen[key] = item["cents"] * rates[currency] // 100', 'return seen[key]'],
    near: {},
    why: 'The key is only the item. The result also depends on the currency.',
    input: { label: 'First EUR. Which currency next, for the same item?', type: 'select', options: Object.keys(RATES), start: 'EUR' },
    says: (currency) => `EUR first, then ${currency}`,
    unit: 'the second price, in cents',
    old: (currency) => priceOf(currency),
    now(currency) { const seen = {}; for (const c of ['EUR', currency]) if (!(7 in seen)) seen[7] = priceOf(c); return seen[7]; },
    want: (currency) => priceOf(currency),
    trace: (currency) => [`EUR: item 7 is not in seen. Compute ${priceOf('EUR')}`, `${currency}: item 7 is in seen. Return it`],
  },
};

function retried(what, tries = 3) {
  const bank = new Bank([what]);
  const log = [];
  for (let i = 0; i < tries; i++) {
    const before = bank.taken;
    try {
      bank.pay(500);
      log.push(`try ${i + 1}: 500 taken, answer: paid`);
      break;
    } catch {
      log.push(`try ${i + 1}: ${bank.taken - before} taken, no answer`);
    }
  }
  return { bank, log };
}

/** The diff as lines, each with its file. Headers cannot be clicked. */
function linesOf(diff) {
  let path = '';
  const out = [];
  for (const line of diff.split('\n')) {
    if (line.startsWith('+++ ')) { path = line.slice(6); out.push({ kind: 'file', text: path }); } else if (!line.startsWith('--- ') && !line.startsWith('@@')) {
      out.push({ kind: line[0] === '+' ? 'add' : line[0] === '-' ? 'cut' : 'same', text: line.slice(1), path });
    }
  }
  return out;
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

/* ---------- <diff-desk> ---------- */

const CSS = `
.part > diff-desk { max-width: var(--wide); clear: right; }
diff-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
diff-desk p { margin: 0; line-height: 1.5; }
diff-desk section { padding: var(--box); }
diff-desk section + section { border-top: 1px solid var(--line); }
.part diff-desk h4 { margin: 0 0 .4rem; }
diff-desk .dd-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
diff-desk .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
diff-desk .dd-note { color: var(--muted); font-size: .875rem; }
diff-desk .dd-diff { margin: 1rem 0; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); overflow: hidden; }
diff-desk .dd-file { padding: .45rem .75rem; border-bottom: 1px solid var(--line); color: var(--muted); font: 600 .8125rem/1.5 var(--mono); overflow-wrap: anywhere; }
diff-desk .dd-line + .dd-file { border-top: 1px solid var(--line); }
diff-desk .dd-line { display: grid; grid-template-columns: 1.2rem minmax(0, 1fr); width: 100%; min-height: 1.75rem; margin: 0; padding: .15rem .75rem; border: 0; border-left: 3px solid transparent; background: transparent; color: var(--text); font: 400 .875rem/1.6 var(--mono); text-align: left; white-space: pre-wrap; overflow-wrap: anywhere; cursor: pointer; }
diff-desk .dd-line:hover { background: color-mix(in srgb, var(--text) 8%, transparent); }
diff-desk .dd-line:focus-visible { outline-offset: -2px; }
diff-desk .dd-line.add > :first-child { color: var(--ok); }
diff-desk .dd-line.cut > :first-child { color: var(--bad); }
diff-desk .dd-line.same { color: var(--muted); }
diff-desk .dd-line.found { border-left-color: var(--ok); background: color-mix(in srgb, var(--ok) 14%, transparent); }
diff-desk .dd-line.missed { border-left-color: var(--bad); }
diff-desk .dd-said { min-height: 1.5rem; margin-bottom: .75rem; }
diff-desk .dd-input { display: flex; flex-wrap: wrap; align-items: end; gap: .6rem 1rem; margin: .75rem 0; }
diff-desk .dd-input label { display: block; margin-bottom: .25rem; color: var(--muted); font-size: .875rem; }
diff-desk .dd-input :is(input, select) { width: 14rem; max-width: 100%; }
diff-desk dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: .3rem 1.25rem; margin: .5rem 0; }
diff-desk dt { color: var(--muted); }
diff-desk dd { margin: 0; font-family: var(--mono); }
diff-desk .ok { color: var(--ok); }
diff-desk .bad { color: var(--bad); }
.fb.dd-err { stroke: var(--bad); } .ft.dd-err { fill: var(--bad); } .ft.dd-ok { fill: var(--ok); }`;
if (!document.getElementById('diff-desk-css')) document.head.append(h('style', { id: 'diff-desk-css' }, CSS));

const shown = (v) => (typeof v === 'number' ? v.toLocaleString('en-US') : v);

class DiffDesk extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.uid = `dd-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = { open: 'paging', picks: {}, inputs: {} };
    for (const [name, c] of Object.entries(CHANGES)) { this.state.picks[name] = []; this.state.inputs[name] = c.input.start; }
    this.tabs = Object.entries(CHANGES).map(([name, c]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state.open = name; this.drawChange(); this.changed(); } }, c.title);
      b.change = name;
      return b;
    });
    this.claim = h('p', { class: 'dd-note' });
    this.lines = h('div', { class: 'dd-diff', role: 'group', 'aria-label': 'The diff. Choose the line with the bug.' });
    this.said = h('p', { class: 'dd-said', role: 'status' });
    this.field = h('div', { class: 'dd-input' });
    this.result = h('div', { role: 'status' });
    this.score = h('p', { class: 'dd-note', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Five pull requests' }, h('div', { class: 'dd-buttons', role: 'group', 'aria-label': 'Five pull requests' }, ...this.tabs)),
      h('section', { 'aria-label': 'The diff' }, h('h4', {}, 'Where is the bug?'), this.claim, this.lines, this.said, this.score),
      h('section', { 'aria-label': 'One input' }, h('h4', {}, 'Prove it with one input'), h('p', { class: 'dd-note' }, "It starts with an input like the one in the pull request's own test."), this.field, this.result));
    this.drawChange();
    this.drawScore();
  }

  get value() { return this.state ? JSON.stringify({ open: this.state.open, input: this.state.inputs[this.state.open] }) : undefined; }

  changed() { this.dispatchEvent(new Event('input', { bubbles: true })); }

  drawChange() {
    const { open, picks, inputs } = this.state;
    const c = CHANGES[open];
    this.tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.change === open)));
    this.claim.textContent = `The description says: ${c.claim}`;
    this.said.replaceChildren();
    const rows = linesOf(c.diff);
    const isHit = (row) => row.kind !== 'same' && c.hits.includes(row.text.trim());
    this.lines.replaceChildren(...rows.map((row, i) => {
      if (row.kind === 'file') return h('div', { class: 'dd-file' }, row.text);
      const sign = { add: '+', cut: '-', same: ' ' }[row.kind];
      const word = { add: 'added: ', cut: 'removed: ', same: '' }[row.kind];
      const mark = () => (picks[open].includes(i) ? (isHit(row) ? ' found' : ' missed') : '');
      const b = h('button', { type: 'button', 'aria-label': `${word}${row.text.trim() || 'empty line'}`, onclick: () => {
        if (!picks[open].includes(i)) picks[open].push(i);
        b.setAttribute('class', `dd-line ${row.kind}${mark()}`);
        const near = c.near[row.text.trim()];
        this.said.replaceChildren(isHit(row) ? h('span', { class: 'ok' }, 'Found. ') : h('span', { class: 'bad' }, near ? '' : 'Not the planted bug. '), isHit(row) ? c.why : near ?? 'That comment would be a false alarm.');
        this.drawScore();
      } }, h('span', { 'aria-hidden': 'true' }, sign), h('span', {}, row.text || ' '));
      b.setAttribute('class', `dd-line ${row.kind}${mark()}`);
      return b;
    }));
    const id = `${this.uid}-in`;
    const set = (value) => { inputs[open] = value; this.result.replaceChildren(); this.changed(); };
    const { input } = c;
    let control;
    if (input.type === 'select') {
      control = h('select', { id, onchange: () => set(control.value) }, ...input.options.map((o) => h('option', { value: o, selected: o === inputs[open] }, o)));
    } else {
      control = h('input', { id, type: 'number', min: input.min, max: input.max, step: 1, inputmode: 'numeric', oninput: () => {
        const n = Number(control.value);
        const good = control.value !== '' && Number.isInteger(n) && n >= input.min && n <= input.max;
        control.setAttribute('aria-invalid', String(!good));
        if (good) set(n);
        else this.result.replaceChildren(h('p', { class: 'bad' }, `A whole number from ${input.min} to ${input.max}, please.`));
      } });
      control.value = String(inputs[open]);
    }
    this.field.replaceChildren(h('div', {}, h('label', { for: id }, input.label), control), h('button', { type: 'button', class: 'btn primary', onclick: () => this.run() }, 'Run both versions'));
    this.result.replaceChildren();
  }

  run() {
    const { open, inputs } = this.state;
    const c = CHANGES[open];
    const x = inputs[open];
    const [old, now, want] = [c.old(x), c.now(x), c.want(x)];
    const right = now === want;
    this.result.replaceChildren(
      h('p', { class: 'dd-note' }, `${c.says(x)}: ${c.unit}`),
      h('dl', {}, h('dt', {}, 'old version'), h('dd', {}, shown(old)), h('dt', {}, 'new version'), h('dd', { class: right ? 'ok' : 'bad' }, shown(now)), h('dt', {}, 'wanted'), h('dd', {}, shown(want))),
      h('p', {}, right ? 'The new version is right for this input. So it proves nothing. Try another one.' : 'The new version is wrong. This input is your proof.'));
  }

  drawScore() {
    let found = 0;
    let alarms = 0;
    for (const [name, picks] of Object.entries(this.state.picks)) {
      const c = CHANGES[name];
      const rows = linesOf(c.diff);
      const hits = picks.filter((i) => rows[i].kind !== 'same' && c.hits.includes(rows[i].text.trim()));
      if (hits.length) found += 1;
      alarms += picks.filter((i) => !hits.includes(i) && !c.near[rows[i].text.trim()]).length;
    }
    this.score.textContent = `Bugs found: ${found} of 5. False alarms: ${alarms}.`;
  }
}

/* ---------- flow: one-input ---------- */

function oneInput(value) {
  const { open, input } = value ? JSON.parse(value) : { open: 'paging', input: 25 };
  const c = CHANGES[open];
  const [old, now, want] = [c.old(input), c.now(input), c.want(input)];
  const trace = c.trace(input);
  const right = now === want;

  /** Three boxes in a row, or one above the other, and the lines of the new version's run under the middle. */
  const scene = (api, { showOld, lines = 0, showNow, showWant }) => {
    const N = api.narrow;
    api.box('input', N ? 60 : 14, N ? 10 : 20, N ? 240 : 210, 48, c.says(input), { on: true, k: null });
    if (showOld) {
      if (N) api.arrow('to-old', 100, 60, 90, 92, {}); else api.arrow('to-old', 226, 44, 262, 44, {});
      api.box('old', N ? 10 : 266, N ? 96 : 20, N ? 160 : 210, 56, String(shown(old)), { sub: 'old version', k: 'old', size: String(old).length > 14 ? 13 : 16 });
    }
    if (lines) {
      if (N) api.arrow('to-new', 260, 60, 268, 92, {}); else api.arrow('to-new', 119, 70, 119, 108, {});
      trace.slice(0, lines).forEach((line, i) => api.text(`line-${i}`, 16, (N ? 186 : 132) + i * 26, line, { on: i === lines - 1, size: N ? 14 : 15 }));
    }
    if (showNow) {
      const cls = showWant && !right ? 'dd-err' : '';
      api.box('now', N ? 190 : 500, N ? 96 : 20, N ? 160 : 206, 56, String(shown(now)), { sub: 'new version', on: !cls, cls, k: 'now' });
    }
    if (showWant) {
      const y = N ? 296 : 226;
      api.text('want', 16, y, `wanted: ${shown(want)} ${c.unit}`, { size: N ? 14 : 16 });
      api.text('verdict', 16, y + 26, right ? 'right for this input: nothing is proved' : 'wrong: this input is your proof', { cls: right ? 'dd-ok' : 'dd-err' });
    }
  };
  const steps = [
    { caption: `The input: ${c.says(input)}.`, why: `Claim: ${c.claim}`, render: (l, api) => scene(api, {}), data: { change: c.title, input } },
    { caption: 'The old version.', why: `We measure: ${c.unit}.`, render: (l, api) => scene(api, { showOld: true }), data: { old } },
    ...trace.map((line, i) => ({ caption: 'The new version, step by step.', why: line, render: (l, api) => scene(api, { showOld: true, lines: i + 1 }), data: { old, step: line } })),
    {
      caption: `The new version gives ${shown(now)}.`, render: (l, api) => scene(api, { showOld: true, lines: trace.length, showNow: true }), data: { old, now },
      ask: { q: `The new version: how many? (${c.unit})`, kind: 'number', accept: now, reveal: `${shown(now)}.` },
    },
    {
      caption: right ? 'That is what we wanted. Choose another input above.' : 'That is not what we wanted.', why: right ? "The pull request's own test was as friendly as this input." : c.why,
      render: (l, api) => scene(api, { showOld: true, lines: trace.length, showNow: true, showWant: true }), data: { old, now, want },
    },
  ];
  return { height: 280, steps };
}

if (!customElements.get('diff-desk')) customElements.define('diff-desk', DiffDesk);
window.LA.flows.register('one-input', oneInput);
