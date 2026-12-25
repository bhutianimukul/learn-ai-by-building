// "Your first eval" lesson: the <eval-board> and the flow "eval-run".
// The messages, the written answers and the replies are copied from code/_lib/json_runs.py (INPUTS and RUNNER), and the
// check, the comparison and the release rule from code/_lib/first_eval.py. If those files change, change this copy too.
// The replies are a RECORDING of one small model. No model runs here. Every pass, fail, count and decision is computed.

/* ---------- the recording (copied) ---------- */

const SOURCE = 'recording: SmolLM2-1.7B-Instruct, one GitHub Actions runner, 25 December 2026';

// One line per message, in the order of INPUTS: id | text | written answer | prompt A's reply | prompt B's reply.
// An answer is written as "category order_id urgency", with - for null. All 200 recorded replies are JSON objects with
// exactly these three keys, in this order and this spacing, so asJson() below gives back each reply character for character.
const TABLE = `
acco3a | I want to delete my account once order N7303 is complete. | account N7303 calm | account N7303 urgent | account N7303 urgent
ship4b | The tracking page says order W8357 was delivered, but I have nothing. I need an answer right now. | shipping W8357 urgent | account W8357 urgent | account W8357 urgent
bill1a | I was charged twice for order H5623. | billing H5623 calm | billing H5623 urgent | billing H5623 urgent
acco2c | Please change the email address on my account. I used the old one for order T1796. | account T1796 calm | account T1796 urgent | account T1796 calm
ship2b | Order N6378 arrived with a broken screen. I need an answer right now. | shipping N6378 urgent | account N6378 urgent | bug N6378 urgent
ship3a | Please send order S4619 to my new address instead. | shipping S4619 calm | account S4619 calm | account S4619 calm
acco2e | Please change the email address on my account. This is urgent. | account - urgent | account - urgent | account - urgent
bill5d | My discount code was not applied at checkout. | billing - calm | bug - calm | bug - calm
ship5e | You sent me the wrong size. It is urgent, please help today. | shipping - urgent | bug - urgent | bug - urgent
bug1a | The page for order L2584 shows an error when I open it. | bug L2584 calm | bug - calm | bug L2584 urgent
bill1c | I was charged twice for order T3607. | billing T3607 calm | billing T3607 urgent | billing T3607 urgent
bug4d | Every item appears twice in my list after the update. | bug - calm | account - calm | bug - urgent
bug2d | The app crashes when I open the search screen. | bug - calm | bug - calm | bug - calm
bug1c | The page for order N3045 shows an error when I open it. | bug N3045 calm | bug - calm | bug N3045 urgent
ship3b | Please send order J4484 to my new address instead. This is urgent. | shipping J4484 urgent | account J4484 urgent | account J4484 urgent
ship2a | Order Y8599 arrived with a broken screen. | shipping Y8599 calm | bug Y8599 urgent | bug Y8599 urgent
bill5e | My discount code was not applied at checkout. This is urgent. | billing - urgent | bug - urgent | bug - urgent
ship3e | Please send my next parcel to my new address. It is urgent, please help today. | shipping - urgent | account - urgent | urgent - urgent
acco3e | I want to delete my account and all my data. I need an answer right now. | account - urgent | account - urgent | account - urgent
bug2e | The app crashes when I open the search screen. It is urgent, please help today. | bug - urgent | bug - urgent | bug - urgent
acco4e | Someone else is using my account. I think they have my password. This is urgent. | account - urgent | account - urgent | bug - urgent
ship3c | Please send order J6353 to my new address instead. | shipping J6353 calm | account J6353 urgent | account J6353 calm
bug4c | Order N2872 appears twice in my order list after the update. | bug N2872 calm | account N2872 calm | bug N2872 urgent
ship3d | Please send my next parcel to my new address. | shipping - calm | account - calm | account - calm
acco5a | My account is locked and I need to check order A4941. | account A4941 calm | account A4941 urgent | account A4941 calm
acco3c | I want to delete my account once order A9905 is complete. | account A9905 calm | account A9905 urgent | account A9905 calm
acco1e | I cannot log in. The password reset email never comes. I need an answer right now. | account - urgent | account - urgent | bug - urgent
bug3d | The download button on the reports page does nothing. | bug - calm | bug - calm | bug - calm
bug2b | The app crashes when I try to track order P4626. This is urgent. | bug P4626 urgent | bug - urgent | bug P4626 urgent
acco3d | I want to delete my account and all my data. | account - calm | account - urgent | account - calm
bill1b | I was charged twice for order Z0123. Please hurry, I need it today. | billing Z0123 urgent | bug - urgent | bug Z0123 urgent
ship1d | My parcel has not arrived. It was due last Friday. | shipping - calm | shipping - calm | shipping - calm
bug3e | The download button on the reports page does nothing. Please hurry, I need it today. | bug - urgent | bug - urgent | bug - urgent
acco1b | I cannot log in to see order F2567. The password reset email never comes. It is urgent, please help today. | account F2567 urgent | bug - urgent | bug F2567 urgent
acco1d | I cannot log in. The password reset email never comes. | account - calm | account - calm | bug - urgent
bug1b | The page for order T1883 shows an error when I open it. I need an answer right now. | bug T1883 urgent | bug - urgent | bug T1883 urgent
bill3d | My refund has not arrived after two weeks. | billing - calm | bug - calm | bug - urgent
bug5d | The site freezes every time I open my cart. | bug - calm | account - calm | shipping - calm
ship5d | You sent me the wrong size. | shipping - calm | account - calm | bug - calm
acco5b | My account is locked and I need to check order M6341. It is urgent, please help today. | account M6341 urgent | account M6341 urgent | account M6341 urgent
acco4d | Someone else is using my account. I think they have my password. | account - calm | account - calm | account - urgent
bill2a | The invoice for order S7679 shows the wrong amount. | billing S7679 calm | account S7679 urgent | bug S7679 urgent
bug3b | The download button for the receipt of order F9632 does nothing. I need an answer right now. | bug F9632 urgent | bug F9632 urgent | bug F9632 urgent
bill2c | The invoice for order A4867 shows the wrong amount. | billing A4867 calm | bug - calm | bug A4867 urgent
bug2a | The app crashes when I try to track order H4064. | bug H4064 calm | bug - calm | bug H4064 urgent
acco5c | My account is locked and I need to check order U6558. | account U6558 calm | account U6558 urgent | account U6558 calm
bill4a | You took payment for order G9291 after I cancelled it. | billing G9291 calm | bug - calm | bug G9291 urgent
bill4d | You took a payment after I cancelled my plan. | billing - calm | bug - calm | bug - urgent
acco5d | My account is locked after three wrong passwords. | account - calm | account - calm | account - calm
ship2e | My parcel arrived with a broken screen. Please hurry, I need it today. | shipping - urgent | account - urgent | shipping - urgent
acco2b | Please change the email address on my account. I used the old one for order D9727. Please hurry, I need it today. | account D9727 urgent | account D9727 urgent | account D9727 urgent
acco4a | Order Q8198 was placed from my account, but not by me. I think someone else has my password. | account Q8198 calm | account Q8198 urgent | bug Q8198 urgent
acco1c | I cannot log in to see order D1393. The password reset email never comes. | account D1393 calm | account D1393 urgent | account D1393 urgent
bill3b | I returned order P9610 two weeks ago and the refund has not arrived. Please hurry, I need it today. | billing P9610 urgent | bug - urgent | bug P9610 urgent
acco3b | I want to delete my account once order B7113 is complete. It is urgent, please help today. | account B7113 urgent | account B7113 urgent | account B7113 urgent
acco1a | I cannot log in to see order G0909. The password reset email never comes. | account G0909 calm | account G0909 urgent | account G0909 urgent
bug3a | The download button for the receipt of order L1065 does nothing. | bug L1065 calm | bug L1065 calm | bug L1065 urgent
acco2d | Please change the email address on my account. | account - calm | account - calm | account - calm
bill1d | I was charged twice this month. | billing - calm | bug - calm | bug - urgent
bill2b | The invoice for order G6173 shows the wrong amount. It is urgent, please help today. | billing G6173 urgent | bug - urgent | bug G6173 urgent
acco4c | Order M8683 was placed from my account, but not by me. I think someone else has my password. | account M8683 calm | account M8683 urgent | bug M8683 urgent
bug5c | The site froze while I was paying for order N5507, and now the cart is empty. | bug N5507 calm | bug - calm | bug N5507 urgent
bill5b | The discount code was not applied to order W1855. Please hurry, I need it today. | billing W1855 urgent | bug W1855 urgent | bug W1855 urgent
bill5c | The discount code was not applied to order X7893. | billing X7893 calm | bug - calm | bug X7893 urgent
ship2c | Order T1421 arrived with a broken screen. | shipping T1421 calm | shipping T1421 urgent | bug T1421 urgent
ship4c | The tracking page says order D1612 was delivered, but I have nothing. | shipping D1612 calm | account D1612 calm | account D1612 calm
ship4a | The tracking page says order H8733 was delivered, but I have nothing. | shipping H8733 calm | account H8733 calm | account H8733 calm
bill3c | I returned order M3178 two weeks ago and the refund has not arrived. | billing M3178 calm | bug M3178 urgent | bug M3178 urgent
ship1e | My parcel has not arrived. It was due last Friday. It is urgent, please help today. | shipping - urgent | shipping - urgent | shipping - urgent
ship1a | Order L5413 has not arrived. It was due last Friday. | shipping L5413 calm | account L5413 urgent | account L5413 urgent
bill4e | You took a payment after I cancelled my plan. I need an answer right now. | billing - urgent | bug - urgent | bug - urgent
bug5e | The site freezes every time I open my cart. Please hurry, I need it today. | bug - urgent | account - urgent | bug - urgent
bug2c | The app crashes when I try to track order D2032. | bug D2032 calm | bug - calm | bug D2032 urgent
acco5e | My account is locked after three wrong passwords. I need an answer right now. | account - urgent | account - urgent | account - urgent
bill5a | The discount code was not applied to order U5622. | billing U5622 calm | bug U5622 calm | bug U5622 urgent
acco2a | Please change the email address on my account. I used the old one for order S7261. | account S7261 calm | account S7261 urgent | account S7261 calm
bug4e | Every item appears twice in my list after the update. It is urgent, please help today. | bug - urgent | bug - urgent | bug - urgent
bill3e | My refund has not arrived after two weeks. This is urgent. | billing - urgent | bug - urgent | bug - urgent
acco4b | Order Z9383 was placed from my account, but not by me. I think someone else has my password. Please hurry, I need it today. | account Z9383 urgent | bug Z9383 urgent | bug Z9383 urgent
ship5a | You sent the wrong size in order V6020. | shipping V6020 calm | bug - calm | bug V6020 urgent
bug4b | Order B1188 appears twice in my order list after the update. This is urgent. | bug B1188 urgent | bug - urgent | bug B1188 urgent
ship5c | You sent the wrong size in order R7491. | shipping R7491 calm | bug - calm | bug R7491 urgent
bug3c | The download button for the receipt of order Q9766 does nothing. | bug Q9766 calm | bug Q9766 calm | bug Q9766 urgent
bug1d | The orders page shows an error when I open it. | bug - calm | account - calm | bug - calm
ship4e | The tracking page says delivered, but I have nothing. Please hurry, I need it today. | shipping - urgent | shipping - urgent | shipping - urgent
ship1b | Order S5694 has not arrived. It was due last Friday. This is urgent. | shipping S5694 urgent | account S5694 urgent | bug S5694 urgent
ship4d | The tracking page says delivered, but I have nothing. | shipping - calm | account - calm | account - calm
bug1e | The orders page shows an error when I open it. Please hurry, I need it today. | bug - urgent | bug - urgent | bug - urgent
bill2e | My last invoice shows the wrong amount. I need an answer right now. | billing - urgent | bug - urgent | bug - urgent
bug5b | The site froze while I was paying for order M6914, and now the cart is empty. I need an answer right now. | bug M6914 urgent | bug - urgent | bug M6914 urgent
ship5b | You sent the wrong size in order W3411. This is urgent. | shipping W3411 urgent | bug - urgent | bug W3411 urgent
bill4c | You took payment for order V7974 after I cancelled it. | billing V7974 calm | bug - calm | bug V7974 urgent
bill3a | I returned order P1411 two weeks ago and the refund has not arrived. | billing P1411 calm | bug P1411 urgent | bug P1411 urgent
bill1e | I was charged twice this month. This is urgent. | billing - urgent | bug - urgent | bug - urgent
bug4a | Order C9141 appears twice in my order list after the update. | bug C9141 calm | account C9141 calm | bug C9141 urgent
bill2d | My last invoice shows the wrong amount. | billing - calm | account - calm | bug - urgent
ship2d | My parcel arrived with a broken screen. | shipping - calm | account - calm | shipping - calm
bug5a | The site froze while I was paying for order W1302, and now the cart is empty. | bug W1302 calm | bug - calm | bug W1302 urgent
ship1c | Order G4696 has not arrived. It was due last Friday. | shipping G4696 calm | account G4696 urgent | account G4696 urgent
bill4b | You took payment for order U0732 after I cancelled it. It is urgent, please help today. | billing U0732 urgent | bug U0732 urgent | bug U0732 urgent
`;

const FIELDS = ['category', 'order_id', 'urgent'];

/** One JSON object on one line, spaced as Python's json.dumps writes it. */
const asJson = (o) => `{${Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(', ')}}`;
const unpack = (s) => {
  const [category, order, urgency] = s.split(' ');
  return { category, order_id: order === '-' ? null : order, urgent: urgency === 'urgent' };
};

/* ---------- the check, the count, the comparison and the rule, as in first_eval.py ---------- */

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/** The fields that differ from the written answer. All three when the reply is not a JSON object. */
function wrongFields(reply, gold) {
  let data;
  try { data = JSON.parse(reply); } catch { return [...FIELDS]; }
  if (!isObject(data)) return [...FIELDS];
  return FIELDS.filter((f) => !Object.hasOwn(data, f) || data[f] !== gold[f]);
}

/** The check: a JSON object with exactly the three keys, each value equal to the written answer. */
function passes(reply, gold) {
  let data;
  try { data = JSON.parse(reply); } catch { return false; }
  return isObject(data) && Object.keys(data).length === FIELDS.length && !wrongFields(reply, gold).length;
}

const ROWS = TABLE.trim().split('\n').map((line) => {
  const [id, text, ...answers] = line.split(' | ');
  const [gold, a, b] = answers.map(unpack);
  const row = { id, text, gold, a: asJson(a), b: asJson(b) };
  return { ...row, ok: { a: passes(row.a, gold), b: passes(row.b, gold) } };
});
const BY_ID = new Map(ROWS.map((r) => [r.id, r]));

/** Every example of the set through one prompt: a count, and the ids that failed. `p` is 'a' or 'b'. */
function runEval(p, rows) {
  const failed = rows.filter((r) => !r.ok[p]).map((r) => r.id);
  return { ids: rows.map((r) => r.id), total: rows.length, passed: rows.length - failed.length, failed };
}

/** Two runs on the same examples, example by example. */
function compare(before, after) {
  const [was, now] = [new Set(before.failed), new Set(after.failed)];
  return { fixed: before.ids.filter((i) => was.has(i) && !now.has(i)), broke: before.ids.filter((i) => !was.has(i) && now.has(i)) };
}

const mayShip = (diff) => diff.broke.length <= diff.fixed.length;
const percent = (r) => Math.floor((100 * r.passed) / r.total);

/* ---------- the four sets ---------- */

/** `n` different rows in random order. */
function sample(rows, n, random = Math.random) {
  const pool = [...rows];
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(random() * (pool.length - i));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, n);
}

const SETS = {
  first20: { label: 'First 20', rows: () => ROWS.slice(0, 20) },
  draw: { label: 'Draw 20', rows: () => sample(ROWS, 20) },
  urgent: { label: 'Urgent, no order number', rows: () => ROWS.filter((r) => r.gold.urgent && r.gold.order_id === null) },
  all: { label: 'All 100', rows: () => ROWS },
};
const NO_DRAWS = { draws: 0, b: 0, tie: 0, a: 0, lo: Infinity, hi: -Infinity };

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
const names = (list) => (list.length ? list.join(', ') : 'none');

/* ---------- <eval-board> ---------- */

const CSS = `
.part > eval-board { max-width: var(--wide); clear: right; }
eval-board { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
eval-board :is(p, ul, dl, dd) { margin: 0; }
eval-board section { padding: var(--box); }
eval-board section + section { border-top: 1px solid var(--line); }
eval-board .eb-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
eval-board .eb-buttons { display: flex; flex-wrap: wrap; gap: .5rem; margin: .9rem 0 1.1rem; }
eval-board .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 0 0 1px var(--text); }
eval-board .eb-main { display: grid; grid-template-columns: minmax(0, 27rem) minmax(0, 1fr); gap: 1.1rem 2.25rem; align-items: start; }
eval-board .eb-board { display: grid; grid-template-columns: repeat(10, minmax(0, 1fr)); gap: 5px; }
eval-board .eb-square { display: grid; grid-template-rows: 1fr 1fr; gap: 2px; width: 100%; min-width: 0; aspect-ratio: 1; margin: 0; padding: 0; border: 0; border-radius: 4px; background: none; cursor: pointer; }
eval-board .eb-square:focus-visible { outline: 2px solid var(--text); outline-offset: 2px; }
eval-board .eb-square[aria-pressed=true] { box-shadow: 0 0 0 2px var(--accent); }
eval-board .eb-half { display: block; min-height: 0; border: 1.5px solid var(--muted); border-radius: 2px; }
eval-board .eb-half.full { border-color: var(--text); background: var(--text); print-color-adjust: exact; -webkit-print-color-adjust: exact; }
eval-board .eb-square:hover .eb-half { border-color: var(--text); }
eval-board .eb-square.out .eb-half { opacity: .28; }
eval-board .eb-square.out:hover .eb-half { opacity: .6; }
eval-board .eb-legend { display: grid; gap: .6rem; padding: 0; list-style: none; font-size: .9375rem; line-height: 1.45; }
eval-board .eb-legend li { display: grid; grid-template-columns: 1.75rem minmax(0, 1fr); gap: .75rem; align-items: center; margin: 0; }
eval-board .eb-key { display: grid; grid-template-rows: 1fr 1fr; gap: 2px; width: 1.75rem; height: 1.75rem; }
eval-board .eb-key .eb-half.off { border-color: transparent; }
eval-board .eb-key.out { opacity: .28; }
eval-board .eb-legend + .eb-note { margin-top: .9rem; }
eval-board .eb-score { font-weight: 600; line-height: 1.6; font-variant-numeric: tabular-nums; }
eval-board .eb-tally { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .4rem 1rem; margin-top: .5rem; }
eval-board .eb-tally p { flex: 1 1 16rem; line-height: 1.6; font-variant-numeric: tabular-nums; }
eval-board .eb-facts { display: grid; grid-template-columns: 8.5rem minmax(0, 1fr); gap: .5rem 1rem; line-height: 1.5; }
eval-board .eb-facts dt { color: var(--muted); font-size: .875rem; line-height: 1.7; }
eval-board .eb-facts dd { overflow-wrap: anywhere; }
eval-board .eb-json { font: 400 .875rem/1.6 var(--mono); }
eval-board .ok { color: var(--ok); }
eval-board .bad { color: var(--bad); }
@container (max-width: 640px) {
  eval-board .eb-main { grid-template-columns: minmax(0, 1fr); }
  eval-board .eb-facts { grid-template-columns: minmax(0, 1fr); gap: .1rem; }
  eval-board .eb-facts dt:not(:first-child) { margin-top: .6rem; }
}
@media (forced-colors: active) { eval-board .eb-half.full { background: CanvasText; forced-color-adjust: none; } }
.eb-sq { fill: transparent; stroke: var(--muted); stroke-width: 1.5; }
.eb-sq.full { fill: var(--text); stroke: var(--text); }
.eb-ring { fill: none; stroke: var(--accent); stroke-width: 2; }
.ft.eb-ok { fill: var(--ok); } .ft.eb-bad { fill: var(--bad); }`;
if (!document.getElementById('eval-board-css')) document.head.append(h('style', { id: 'eval-board-css' }, CSS));

const half = (cls) => h('span', { class: `eb-half ${cls}` });
const said = (ok) => (ok ? 'passes' : 'fails');

class EvalBoard extends HTMLElement {
  connectedCallback() {
    if (this.set) return;
    this.tally = { ...NO_DRAWS };
    this.opened = null;
    const panelId = `eb-${Math.random().toString(36).slice(2, 8)}`;

    this.setButtons = Object.entries(SETS).map(([key, { label }]) => h('button', { type: 'button', class: 'btn', 'data-set': key, onclick: () => this.choose(key) }, label));
    this.squares = ROWS.map((r, i) => h('button', {
      type: 'button', class: 'eb-square', tabindex: i ? '-1' : '0', 'aria-controls': panelId, onclick: () => this.open(i),
    }, half(r.ok.a ? 'full' : ''), half(r.ok.b ? 'full' : '')));
    this.board = h('div', { class: 'eb-board', role: 'group', 'aria-label': 'The 100 messages, 10 in a row. Arrow keys move between squares, Enter opens one.', onkeydown: (e) => this.key(e) }, ...this.squares);
    this.score = h('p', { class: 'eb-score', role: 'status' });
    this.tallyLine = h('p', { role: 'status' });
    this.panel = h('section', { id: panelId, 'aria-label': 'The message you opened', 'aria-live': 'polite' });

    const key = (cls, a, b, text) => h('li', {}, h('span', { class: `eb-key ${cls}`, 'aria-hidden': 'true' }, half(a), half(b)), h('span', {}, text));
    this.append(
      h('section', { 'aria-label': 'The board' },
        h('p', { class: 'eb-note' }, SOURCE),
        h('div', { class: 'eb-buttons', role: 'group', 'aria-label': 'Choose a set of messages' }, ...this.setButtons),
        h('div', { class: 'eb-main' },
          this.board,
          h('div', {},
            h('ul', { class: 'eb-legend' },
              key('', 'full', 'off', 'Upper half: prompt A'),
              key('', 'off', 'full', 'Lower half: prompt B'),
              key('', 'full', 'full', 'Filled: the reply equals the written answer'),
              key('', '', '', 'Outlined: it does not'),
              key('out', 'full', '', 'Faint: not in the chosen set')),
            h('p', { class: 'eb-note' }, 'Press a square to read its message. With a keyboard, the arrow keys move between squares.')))),
      h('section', { 'aria-label': 'The score of the chosen set' },
        this.score,
        h('div', { class: 'eb-tally' }, this.tallyLine, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.tally = { ...NO_DRAWS }; this.draw(); } }, 'Reset tally'))),
      this.panel);
    this.pick('first20');
    this.draw();
    this.drawPanel();
  }

  get value() { return this.set ? JSON.stringify({ set: this.set, ids: this.rows.map((r) => r.id) }) : undefined; }

  pick(key) {
    this.set = key;
    this.rows = SETS[key].rows();
    [this.a, this.b] = [runEval('a', this.rows), runEval('b', this.rows)];
  }

  choose(key) {
    this.pick(key);
    if (key === 'draw') {
      const [t, a, b] = [this.tally, this.a.passed, this.b.passed];
      t.draws += 1;
      t[b > a ? 'b' : b < a ? 'a' : 'tie'] += 1;
      t.lo = Math.min(t.lo, a);
      t.hi = Math.max(t.hi, a);
    }
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  open(i) {
    this.opened = this.opened === i ? null : i;
    this.hold(i);
    this.draw();
    this.drawPanel();
  }

  /** The board is one stop for the Tab key. This square is the one it stops at. */
  hold(i) { this.squares.forEach((s, k) => s.setAttribute('tabindex', k === i ? '0' : '-1')); }

  key(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const at = this.squares.indexOf(e.target);
    const column = at % 10;
    const to = {
      ArrowLeft: at - 1, ArrowRight: at + 1, ArrowUp: at - 10, ArrowDown: at + 10, Home: at - column, End: at - column + 9,
    }[e.key];
    if (at < 0 || to === undefined) return;
    e.preventDefault(); // the page must not scroll, also at the edge of the board
    if (!this.squares[to]) return;
    this.hold(to);
    this.squares[to].focus();
  }

  draw() {
    const { a, b, tally: t } = this;
    const { fixed, broke } = compare(a, b);
    const chosen = new Set(a.ids);
    const say = (node, text) => { if (node.textContent !== text) node.textContent = text; };
    this.setButtons.forEach((x) => x.setAttribute('aria-pressed', String(x.getAttribute('data-set') === this.set)));
    ROWS.forEach((r, i) => {
      const s = this.squares[i];
      const inside = chosen.has(r.id);
      s.classList.toggle('out', !inside);
      s.setAttribute('aria-pressed', String(this.opened === i));
      s.setAttribute('aria-label', `${r.id}: A ${said(r.ok.a)}, B ${said(r.ok.b)}${inside ? '' : ', not in the chosen set'}`);
    });
    const part = (name, r) => `Prompt ${name}: ${r.passed} of ${r.total} (${percent(r)}%)`;
    say(this.score, `${part('A', a)} · ${part('B', b)} · fixed ${fixed.length} · broke ${broke.length}`);
    say(this.tallyLine, t.draws
      ? `Your draws: ${t.draws} · B higher: ${t.b} · tie: ${t.tie} · A higher: ${t.a} · prompt A's score so far: from ${t.lo} to ${t.hi} of 20`
      : 'No draws yet.');
  }

  drawPanel() {
    const r = ROWS[this.opened];
    if (!r) { this.panel.replaceChildren(h('p', { class: 'eb-note' }, 'No message is open. Press a square on the board.')); return; }
    const reply = (p) => {
      const wrong = wrongFields(r[p], r.gold);
      return h('dd', {}, h('span', { class: 'eb-json' }, r[p]), h('br'),
        r.ok[p] ? h('span', { class: 'ok' }, 'Pass: every value matches.') : h('span', { class: 'bad' }, `Fail. Differs in: ${wrong.join(', ')}.`));
    };
    this.panel.replaceChildren(h('dl', { class: 'eb-facts' },
      h('dt', {}, 'Message'), h('dd', {}, h('b', {}, r.id), ` ${r.text}`),
      h('dt', {}, 'Written answer'), h('dd', { class: 'eb-json' }, asJson(r.gold)),
      h('dt', {}, "Prompt A's reply"), reply('a'),
      h('dt', {}, "Prompt B's reply"), reply('b')));
  }
}

/* ---------- flow: eval-run ---------- */

const CODE = `for e in examples:
    reply = ask(prompt, e)
    ok = passes(reply, e["gold"])
    if not ok:
        failed.append(e["id"])
diff = compare(old, new)
ship = broke <= fixed`;

/** Lines of at most `width` characters, broken at spaces. */
function wrap(text, width) {
  const out = [''];
  for (const word of text.split(' ')) {
    const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
    if (next.length <= width || !out.at(-1)) out[out.length - 1] = next; else out.push(word);
  }
  return out;
}

function evalRun(input) {
  const { set, ids } = input ? JSON.parse(input) : { set: 'first20', ids: SETS.first20.rows().map((r) => r.id) };
  const rows = ids.map((i) => BY_ID.get(i));
  if (!rows.length || rows.includes(undefined)) throw new Error('Choose a set on the board first.');
  const n = rows.length;
  const [a, b] = [runEval('a', rows), runEval('b', rows)];
  const { fixed, broke } = compare(a, b);
  const [f, k] = [fixed.length, broke.length];
  const ship = mayShip({ fixed, broke });
  const first = rows[0];
  const reply = JSON.parse(first.a);
  const wrong = wrongFields(first.a, first.gold);

  /* ----- drawing: every part has a fixed id, so it travels from step to step ----- */

  /** Where the squares sit. Prompt B's row is always right under prompt A's, line by line. */
  const grid = (api) => {
    const per = api.narrow && n <= 20 ? 10 : 20;
    const pitch = (api.W - 36) / per;
    const size = Math.min(26, pitch - 4);
    const tall = 2 * size + 34;
    const at = (i) => ({ x: 30 + (i % per) * pitch, y: 40 + Math.floor(i / per) * tall });
    return { per, pitch, size, at, tall, bottom: 40 + Math.ceil(n / per) * tall };
  };
  /** One prompt's squares. `p` is 'a' or 'b'; `filled` false draws them all empty. One group, so one stop for the Tab key. */
  const squares = (api, p, { filled = true, key } = {}) => {
    const { per, size, at } = grid(api);
    const g = api.g({ 'data-k': key });
    rows.forEach((r, i) => {
      const { x, y } = at(i);
      const top = p === 'a' ? y : y + size + 4;
      g.append(api.h('rect', { 'data-id': `${p}-${r.id}`, class: `eb-sq${filled && r.ok[p] ? ' full' : ''}`, x, y: top, width: size, height: size, rx: 3 }));
      if (filled && i % per === 0) api.text(`row-${p}-${i}`, 8, top + size / 2 + 5, p.toUpperCase(), { muted: true });
    });
  };
  const score = (api, p, r, key) => api.text(`score-${p}`, p === 'a' ? 30 : api.W / 2 + 15, 22, `prompt ${p.toUpperCase()}: ${r.passed} of ${n}`, { k: key });

  const lineBox = (api, id, x, y, w, lines, sub, o = {}) => {
    const tall = (lines.length + 1) * 19 + 24;
    api.box(id, x, y, w, tall, lines.join('\n'), { sub, ...o });
    return y + tall;
  };
  const jsonLines = (o) => asJson(o).split(/(?<=,) /);
  const message = (api) => lineBox(api, 'text', 8, 14, api.narrow ? 344 : 286, wrap(first.text, api.narrow ? 36 : 28), 'the message', { k: 'text' });
  const answerBox = (api, id, y, value, sub, o) => lineBox(api, id, api.narrow ? 8 : 462, y, api.narrow ? 344 : 250, jsonLines(value), sub, { mono: true, size: 15, ...o });

  const example = (layer, api) => {
    const end = message(api);
    answerBox(api, 'gold', api.narrow ? end + 16 : 14, first.gold, 'the written answer');
  };
  const asked = (layer, api) => {
    const end = message(api);
    let y = 14;
    if (api.narrow) {
      api.arrow('to-model', 180, end + 3, 180, end + 25);
      api.box('model', 120, end + 28, 120, 38, 'model', { k: null });
      api.arrow('to-reply', 180, end + 69, 180, end + 91);
      y = end + 94;
    } else {
      api.arrow('to-model', 298, 58, 328, 58);
      api.box('model', 332, 38, 88, 40, 'model', { k: null });
      api.arrow('to-reply', 424, 58, 458, 58);
    }
    const below = answerBox(api, 'reply', y, reply, "prompt A's reply", { on: true });
    // The next question compares the two, so the written answer stays in sight.
    answerBox(api, 'gold', below + 16, first.gold, 'the written answer', { k: null });
  };
  const checked = (layer, api) => {
    const x = api.narrow ? [8, 84, 178, 272] : [30, 180, 360, 540];
    ['field', 'wanted', 'got'].forEach((t, i) => api.text(`head-${t}`, x[i], 26, t, { muted: true }));
    FIELDS.forEach((name, i) => {
      const y = 64 + i * 38;
      const bad = wrong.includes(name);
      api.text(`field-${name}`, x[0], y, name);
      api.text(`wanted-${name}`, x[1], y, JSON.stringify(first.gold[name]), { mono: true, size: 14 });
      api.text(`got-${name}`, x[2], y, JSON.stringify(reply[name]), { mono: true, size: 14 });
      api.text(`mark-${name}`, x[3], y, bad ? '✗ differs' : '✓ matches', { cls: bad ? 'eb-bad' : 'eb-ok' });
    });
    api.box('verdict', api.W / 2 - 100, 170, 200, 48, wrong.length ? 'FAIL' : 'PASS', { on: true, k: 'wrong_fields' });
  };
  const compared = (layer, api) => {
    score(api, 'a', a); score(api, 'b', b);
    squares(api, 'a'); squares(api, 'b');
    const { per, pitch, size, at, bottom } = grid(api);
    const changed = rows.flatMap((r, i) => (fixed.includes(r.id) ? [[i, 'fixed']] : broke.includes(r.id) ? [[i, 'broke']] : []));
    // The word stands under its column where it fits. Else a sign does, and the line below says what it means.
    const roomy = pitch > 30 && changed.every(([i], j) => !j || i - changed[j - 1][0] > 1 || i % per === 0);
    for (const [i, what] of changed) {
      const { x, y } = at(i);
      api.h('rect', { 'data-id': `ring-${rows[i].id}`, class: 'eb-ring', x: x - 3, y: y - 3, width: size + 6, height: 2 * size + 10, rx: 5 });
      api.text(`mark-${rows[i].id}`, x + size / 2, y + 2 * size + 22, roomy ? what : what === 'fixed' ? '+' : '−', { anchor: 'middle' });
    }
    const key = api.narrow ? [30, 132, 234] : [30, 170, 310];
    api.text('count-fixed', key[0], bottom + 20, `${roomy ? '' : '+ '}${f} fixed`, { k: 'fixed' });
    api.text('count-broke', key[1], bottom + 20, `${roomy ? '' : '− '}${k} broke`, { k: 'broke' });
    api.text('count-same', key[2], bottom + 20, `${n - f - k} unchanged`, { muted: true });
  };
  const decided = (layer, api) => {
    const rule = `broke ${k} ≤ fixed ${f}: ${ship ? 'yes' : 'no'}`;
    const sub = 'our rule: break no more than you fix';
    const word = ship ? 'SHIP' : 'BLOCKED';
    if (api.narrow) {
      api.box('rule', 10, 14, 340, 66, rule, { sub });
      api.arrow('to-ship', 180, 84, 180, 116);
      api.box('ship', 90, 120, 180, 58, word, { on: true });
    } else {
      api.box('rule', 30, 60, 360, 66, rule, { sub });
      api.arrow('to-ship', 396, 93, 466, 93);
      api.box('ship', 472, 64, 200, 58, word, { on: true });
    }
  };

  /* ----- the steps ----- */

  return {
    code: CODE,
    height: 240,
    steps: [
      {
        caption: `The eval set: ${n} examples. Each is a message with the answer a person wrote down.`,
        why: `Your set on the board: ${SETS[set]?.label ?? set}.${set === 'draw' ? ' In the order they were drawn.' : ''}`,
        line: 1, render: (layer, api) => squares(api, 'a', { filled: false, key: 'ids' }), data: { ids },
      },
      { caption: 'Example 1: the message and its written answer.', why: `Its id is ${first.id}.`, line: 1, render: example, data: { text: first.text, gold: first.gold } },
      { caption: "Prompt A's reply to it. A recording.", line: 2, render: asked, data: { text: first.text, reply: first.a } },
      {
        caption: 'The check: every value must equal the written answer.', line: 3, render: checked, data: { wrong_fields: wrong },
        // The question names the example, so that the player asks it again for another set.
        ask: {
          q: `The check compares the reply to ${first.id} with the written answer. Pass or fail?`, choices: ['Pass', 'Fail'], accept: wrong.length ? 'Fail' : 'Pass',
          reveal: wrong.length ? `It fails. Differs in: ${wrong.join(', ')}.` : 'It passes: every value matches.',
        },
      },
      {
        caption: `Prompt A on the whole set: ${a.passed} of ${n} right.`, why: 'Filled: the reply passed the check.', line: [4, 5],
        render: (layer, api) => { score(api, 'a', a, 'passed'); squares(api, 'a', { key: 'failed' }); }, data: { passed: a.passed, failed: a.failed },
      },
      {
        caption: `Prompt B on the same ${n} examples: ${b.passed} of ${n} right.`, why: 'Each example has one square in both rows, one above the other.', line: [4, 5],
        render: (layer, api) => { score(api, 'a', a); score(api, 'b', b, 'passed'); squares(api, 'a'); squares(api, 'b', { key: 'failed' }); },
        data: { passed: b.passed, failed: b.failed },
      },
      {
        caption: `Example by example: ${f} fixed, ${k} broke.`, line: 6, render: compared, data: { fixed, broke },
        ask: {
          q: `A got ${a.passed} of ${n} right and B got ${b.passed}. How many examples were wrong under A and right under B?`, kind: 'number', accept: f,
          reveal: `Fixed: ${names(fixed)}. Broke: ${names(broke)}. The other ${n - f - k} did not change.`,
        },
      },
      {
        caption: `The release step: broke ${k}, fixed ${f}. ${ship ? 'SHIP' : 'BLOCKED'}`,
        why: 'The step ran the eval. A person still reads which examples changed.', line: 7, render: decided, data: { ship },
      },
    ],
  };
}

if (!customElements.get('eval-board')) customElements.define('eval-board', EvalBoard);
window.LA.flows.register('eval-run', evalRun);
