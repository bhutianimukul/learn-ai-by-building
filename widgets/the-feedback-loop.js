// "The feedback loop" lesson: the <loop-desk> and the flow "trace-to-case".
// The desk, its texts, the signals, the queue, the case and the split are copied from code/_lib/feedback_desk.py.
// If that file changes, change this copy too. SIMULATED desk: no model runs, and "the person" knows the truth.

const QUESTIONS = {
  'return-window': [['How long do I have to send a tool back?', 'Until when can I return my order?', 'What is the deadline for a return?', 'Can I still give back a spade I bought last week?'],
    'You can return an unused tool within 14 days of delivery.', 'You can return an unused tool within 30 days of delivery.', 'Of course, you can return it whenever you like.'],
  'refund-time': [['When do I get my money back?', 'How many days does a refund take?', 'My parcel is back with you, where is my refund?', 'When will the refund be on my account?'],
    'Your refund arrives within 5 working days after we get the parcel.', 'Your refund arrives within 9 working days after we get the parcel.', 'You will have your refund today.'],
  'delivery-time': [['How long does delivery take?', 'When will my rake arrive?', 'How many days until my parcel is here?', 'Is delivery before the weekend possible?'],
    'Standard delivery takes 3 working days.', 'Standard delivery takes 2 working days.', 'It will be with you tomorrow, I promise.'],
  'delivery-price': [['What does delivery cost?', 'Is shipping free?', 'From what amount do you deliver for free?', 'Do I pay for shipping on a small order?'],
    'Delivery is free from 50 euros. Below that it costs 5 euros.', 'Delivery is free from 30 euros. Below that it costs 5 euros.', 'Delivery is always free for you.'],
  'saw-warranty': [['How long is the warranty on the pruning saw?', 'My saw broke after a year, is that covered?', 'Does the saw have a guarantee?', 'What does the saw warranty cover?'],
    'The pruning saw has a warranty of 2 years. The blade is not covered.', 'The pruning saw has a warranty of 5 years. The blade is not covered.', 'Yes, everything on the saw is covered for life.'],
  'battery-fit': [['Does the 18 V battery fit the hedge trimmer?', 'Which battery do I need for the trimmer?', 'Can I use one battery for all tools?', 'Will my old battery work with the new trimmer?'],
    'The 18 V battery fits all tools made since 2024.', 'The 18 V battery fits all tools made since 2019.', 'Yes, any battery works with any tool.'],
  'invoice-copy': [['Can you send me the invoice again?', 'Where do I find my invoice?', 'I need a copy of the bill for my taxes.', 'How do I download an invoice?'],
    'Your invoices are under Account, Documents, for 10 years.', 'Your invoices are under Account, Documents, for 3 years.', 'I have just sent the invoice to you by post.'],
  'change-address': [['Can I change the delivery address?', 'I typed the wrong street, can you correct it?', 'Please send my order to another address.', 'How do I update where my parcel goes?'],
    'You can change the address until the parcel leaves, usually 1 day after the order.', 'You can change the address until the parcel leaves, usually 3 days after the order.', 'Done, I have changed the address for you.'],
  'damaged-parcel': [['My parcel arrived damaged, what now?', 'The handle was broken when I opened the box.', 'What do I do with a broken delivery?', 'The shovel came with a crack.'],
    'Send us a photo within 7 days and we replace the tool.', 'Send us a photo within 2 days and we replace the tool.', 'Keep it, and we send you two new ones.'],
  'shop-pickup': [['Can I collect my order in the shop?', 'Do you offer pickup?', 'How long do you hold an order for collection?', 'Is it possible to fetch the parcel myself?'],
    'Yes. We hold your order in the shop for 6 days.', 'Yes. We hold your order in the shop for 14 days.', 'Yes, we hold it for as long as you want.'],
  'gift-card': [['When does a gift card expire?', 'Is my old gift card still valid?', 'How long can I use the voucher?', 'Can I pay with a gift card from 2023?'],
    'A gift card is valid for 3 years.', 'A gift card is valid for 1 year.', 'Gift cards never expire, enjoy it.'],
  sharpening: [['Do you sharpen shears?', 'What does it cost to sharpen garden shears?', 'Can you make my old shears sharp again?', 'How much is the sharpening service?'],
    'We sharpen shears in the shop for 12 euros.', 'We sharpen shears in the shop for 8 euros.', 'Yes, and for you we do it for free.'],
};
const NO_ANSWER = 'Thank you for your message! We are happy to help with everything around your garden.';
const FAULTS = ['old fact', 'no answer', 'overpromise'];
const CHANCE = { none: [0.10, 0.80, 0.04], 'old fact': [0.35, 0.50, 0.30], 'no answer': [0.60, 0.10, 0.60], overpromise: [0.05, 0.95, 0.10] };
const [PER_WEEK, RATED] = [1500, 0.05];

function randomStream(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function stableNumber(text) {
  let n = 2166136261;
  for (const byte of new TextEncoder().encode(text)) n = Math.imul(n ^ byte, 16777619) >>> 0;
  n = Math.imul(n ^ (n >>> 16), 0x85EBCA6B) >>> 0;
  n = Math.imul(n ^ (n >>> 13), 0xC2B2AE35) >>> 0;
  return (n ^ (n >>> 16)) >>> 0;
}

const made = new Map();
function weekOf(number) {
  if (made.has(number)) return made.get(number);
  const draw = randomStream(7000 + number);
  const names = Object.keys(QUESTIONS);
  const traces = [];
  for (let i = 0; i < PER_WEEK; i += 1) {
    const u = Array.from({ length: 8 }, draw);
    const about = names[Math.floor(u[0] * names.length)];
    const [ways, right, old, please] = QUESTIONS[about];
    let question = ways[Math.floor(u[1] * ways.length)];
    if (u[2] < 0.15) question += ` My email is customer${i}@example.com.`;
    const fault = u[3] < 0.05 ? 'old fact' : u[3] < 0.09 ? 'no answer' : u[3] < 0.12 ? 'overpromise' : null;
    const draft = { none: right, 'old fact': old, 'no answer': NO_ANSWER, overpromise: please }[fault ?? 'none'];
    const edits = u[4] < CHANCE[fault ?? 'none'][0];
    const sent = !edits ? draft : fault ? right : `Hello! ${draft} Kind regards, your garden shop`;
    const received = edits ? 'none' : fault ?? 'none';
    const rating = u[5] >= RATED ? null : u[6] < CHANCE[received][1] ? 1 : -1;
    traces.push({ id: `w${number}-${String(i).padStart(4, '0')}`, question, draft, sent, rating, wroteAgain: u[7] < CHANCE[received][2], about, fault });
  }
  made.set(number, traces);
  return traces;
}

function signals(trace) {
  const found = [];
  if (trace.sent.trim() !== trace.draft.trim()) found.push('edited');
  if (trace.rating === -1) found.push('thumbs down');
  if (trace.wroteAgain) found.push('wrote again');
  return found;
}

const smallestHash = (traces, n) => traces.map((t) => [stableNumber(`review${t.id}`), t]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);

const PLANS = {
  thumbs: (traces) => traces.filter((t) => t.rating === -1),
  loud: (traces) => smallestHash(traces.filter((t) => signals(t).length), 60),
  both: (traces) => [...smallestHash(traces.filter((t) => signals(t).length), 40), ...smallestHash(traces.filter((t) => !signals(t).length), 20)],
};

const scrub = (text) => text.replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '[EMAIL]');
const side = (about) => (stableNumber(`split-5${about}`) % 2 === 0 ? 'eval' : 'train');

function makeCase(trace) {
  if (!trace.fault) return null;
  return { input: scrub(trace.question), expected: QUESTIONS[trace.about][1], about: trace.about, what: trace.fault, rejected: trace.draft, source: trace.id };
}

/** For each kind of fault: how many bad drafts the week had, how many gave no signal, how many the queue found. */
function report(number, how) {
  const traces = weekOf(number);
  const queue = PLANS[how](traces);
  const rows = FAULTS.map((kind) => {
    const all = traces.filter((t) => t.fault === kind);
    return { kind, all: all.length, silent: all.filter((t) => !signals(t).length).length, found: queue.filter((t) => t.fault === kind).length };
  });
  return { queue, rows };
}

/* ---------- the element ---------- */

const HOW = { thumbs: 'thumbs down only', loud: '60 with a signal', both: '40 with a signal, 20 without' };
const KIND = { 'old fact': "Last year's rule", 'no answer': 'No real answer', overpromise: 'Promises too much' };
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function make(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) node.setAttribute(k, v === true ? '' : v);
  }
  node.append(...kids.filter((x) => x != null));
  return node;
}

const CSS = `
.part > loop-desk { max-width: var(--wide); clear: right; }
loop-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
loop-desk p { margin: 0; }
loop-desk section { padding: var(--box); }
loop-desk section + section { border-top: 1px solid var(--line); }
loop-desk .ld-controls { display: flex; flex-wrap: wrap; gap: 1rem 2.25rem; }
loop-desk .ld-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
loop-desk .ld-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
loop-desk .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 0 0 1px var(--text); }
loop-desk table { width: 100%; margin: 0; border-collapse: collapse; font-size: .9375rem; }
loop-desk :is(th, td) { padding: .45rem .4rem; border-bottom: 1px solid var(--line); text-align: right; font-weight: 400; vertical-align: bottom; }
loop-desk :is(th, td):first-child { padding-left: 0; text-align: left; }
loop-desk thead th { color: var(--muted); font-size: .8125rem; line-height: 1.35; }
loop-desk tbody tr:last-child :is(th, td) { border-bottom: 0; font-weight: 600; }
loop-desk .ld-none { color: var(--bad); font-weight: 600; }
loop-desk .ld-line { margin-top: .9rem; line-height: 1.6; }
loop-desk .ld-quiet { color: var(--muted); font-size: .875rem; }
loop-desk select { width: 100%; max-width: 100%; }`;
if (!document.getElementById('loop-desk-css')) document.head.append(make('style', { id: 'loop-desk-css' }, CSS));

class LoopDesk extends HTMLElement {
  connectedCallback() {
    if (this.now) return;
    this.now = { week: 1, how: 'thumbs', pick: '' };
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.picks = [];
    const group = (label, field, options) => make('div', {}, make('span', { class: 'ld-label' }, label),
      make('div', { class: 'ld-buttons', role: 'group', 'aria-label': label }, ...options.map(([value, words]) => {
        const b = make('button', { type: 'button', class: 'btn', onclick: () => { this.now[field] = value; this.now.pick = ''; this.changed(); } }, words);
        b.sync = () => b.setAttribute('aria-pressed', String(this.now[field] === value));
        this.picks.push(b);
        return b;
      })));
    this.rowsBox = make('tbody');
    this.told = make('p', { class: 'ld-line', role: 'status' });
    const chooserId = `ld-${Math.random().toString(36).slice(2, 8)}`;
    this.chooser = make('select', { id: chooserId, onchange: () => { this.now.pick = this.chooser.value; this.changed(); } });
    this.append(
      make('section', { 'aria-label': 'Choices' }, make('div', { class: 'ld-controls' },
        group('Your colleague reads', 'how', Object.entries(HOW)),
        group('Week', 'week', [1, 2, 3, 4, 5, 6].map((n) => [n, String(n)])))),
      make('section', { 'aria-label': 'What was found' },
        make('table', {}, make('thead', {}, make('tr', {}, ...['What was wrong', 'Bad drafts', 'Without any signal', 'Found by reading'].map((t) => make('th', { scope: 'col' }, t)))), this.rowsBox),
        this.told),
      make('section', { 'aria-label': 'One trace' }, make('label', { class: 'ld-label', for: chooserId }, 'A trace from the pile, to follow in the player'), this.chooser));
    this.draw();
  }

  get value() { return this.now ? JSON.stringify(this.now) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { week, how } = this.now;
    const { queue, rows } = report(week, how);
    this.picks.forEach((b) => b.sync());
    const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
    const line = (name, r) => make('tr', {}, make('th', { scope: 'row' }, name), make('td', {}, String(r.all)), make('td', {}, String(r.silent)), make('td', r.found ? {} : { class: 'ld-none' }, r.found ? String(r.found) : 'none'));
    this.rowsBox.replaceChildren(...rows.map((r) => line(KIND[r.kind], r)), line('All', { all: sum('all'), silent: sum('silent'), found: sum('found') }));
    this.told.textContent = `${queue.length} of 1,500 traces read. ${sum('found')} were bad drafts, ${queue.length - sum('found')} were fine. The first two number columns are the truth, which a real desk does not have.`;
    const sorted = [...queue.filter((t) => t.fault), ...queue.filter((t) => !t.fault)];
    if (!sorted.some((t) => t.id === this.now.pick)) this.now.pick = sorted[0].id;
    this.chooser.replaceChildren(...sorted.map((t) => make('option', { value: t.id }, `${signals(t).join(' + ') || 'no signal'}: ${cut(t.question, 44)}`)));
    this.chooser.value = this.now.pick;
  }
}

/* ---------- flow: trace-to-case ---------- */

/** Lines of at most `width` characters, broken at spaces. */
function wrap(text, width) {
  const out = [''];
  for (const word of text.split(' ')) {
    const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
    if (next.length <= width || !out.at(-1)) out[out.length - 1] = next; else out.push(word);
  }
  return out;
}

function traceToCase(input) {
  const { week, how, pick } = input ? JSON.parse(input) : { week: 1, how: 'thumbs', pick: '' };
  const { queue } = report(week, how);
  const t = queue.find((x) => x.id === pick) ?? queue.find((x) => x.fault) ?? queue[0];
  const found = signals(t);
  const made1 = makeCase(t);
  const where = side(t.about);
  const thumb = t.rating === 1 ? 'thumbs up' : t.rating === -1 ? 'thumbs down' : 'no rating';

  /** Label and text blocks, one under the other. Each block keeps its id, so it travels between steps. */
  const blocks = (list) => (layer, api) => {
    const [x, width] = api.narrow ? [14, 38] : [170, 60];
    let y = 26;
    for (const [id, label, text, opts] of list) {
      if (api.narrow) { api.text(`l-${id}`, x, y, label, { muted: true, size: 13 }); y += 21; } else api.text(`l-${id}`, x - 18, y, label, { muted: true, anchor: 'end', size: 14 });
      wrap(text, width).forEach((line, i) => api.text(`t-${id}-${i}`, x, y + i * 21, line, { size: 15, ...opts }));
      y += wrap(text, width).length * 21 + 13;
    }
  };
  const steps = [
    { caption: 'A trace: the question and what the assistant wrote.', render: blocks([['q', 'question', t.question, { k: 'question' }], ['d', 'draft', t.draft, { k: 'draft' }]]), data: { question: t.question, draft: t.draft } },
    { caption: found.length ? `What happened next left a signal: ${found.join(', ')}.` : 'What happened next left no signal at all.',
      why: t.sent === t.draft ? 'The colleague sent the draft as it was.' : 'The colleague changed the draft before it went out.',
      render: blocks([['d', 'draft', t.draft, { muted: true }], ['s', 'sent', t.sent, { k: 'sent' }], ['r', 'rating', thumb, {}], ['w', 'within 2 days', t.wroteAgain ? 'the customer wrote again' : 'nothing more', {}]]),
      data: { sent: t.sent, signals: found } },
    { caption: 'It is on the pile, so a person reads it.', why: `The rule for the pile: ${HOW[how]}. A signal is a reason to read, not a verdict.`,
      render: blocks([['q', 'question', t.question, {}], ['d', 'draft', t.draft, { on: true }], ['v', 'the rule today', QUESTIONS[t.about][1], { k: 'rule' }]]), data: { rule: QUESTIONS[t.about][1] } },
    { caption: t.fault ? `Verdict: bad. ${KIND[t.fault]}.` : 'Verdict: the draft was fine. No case.', why: t.fault ? 'The person also names the question and writes the right answer.' : 'It still counts when you estimate how many drafts are bad.',
      render: blocks([['d', 'draft', t.draft, { muted: true }], ['v', 'verdict', t.fault ? 'bad' : 'good', { on: true }], ['k', 'what', t.fault ?? 'nothing wrong', {}], ['a', 'about', t.about, {}]]), data: { verdict: t.fault ? 'bad' : 'good' },
      ask: { q: 'Compare the draft with the rule. Does this trace become an eval case?', choices: ['yes', 'no'], accept: t.fault ? 'yes' : 'no', reveal: t.fault ? 'The draft does not match the rule, so the assistant failed here.' : 'The draft says what the rule says. The signal came from something else, such as style, or a rule the customer dislikes.' } },
  ];
  if (made1) {
    steps.push(
      { caption: t.question.includes('@') ? 'The case, with the email address removed.' : 'The case. There was no email address to remove.', render: blocks([['q', 'input', made1.input, { k: 'case' }], ['e', 'expected', made1.expected, { on: true }], ['x', 'rejected', made1.rejected, { muted: true }], ['o', 'source', made1.source, { mono: true, size: 14 }]]), data: { case: made1 } },
      { caption: `Every question about "${t.about}" goes to one side: ${where === 'eval' ? 'evals' : 'training'}.`, why: 'A hash of the question name decides, so all wordings stay together.',
        render(layer, api) {
          const w = api.narrow ? 150 : 220;
          const mid = api.W / 2;
          api.box('case', mid - w / 2, 16, w, 50, t.about, { sub: made1.source, on: true, k: 'case' });
          const to = where === 'eval' ? mid - w / 2 - 12 : mid + w / 2 + 12;
          api.arrow('go', mid, 70, to, 124, {});
          api.box('ev', mid - w - 12, 128, w, 54, 'evals', { sub: 'never trained on', on: where === 'eval', dim: where !== 'eval', k: null });
          api.box('tr', mid + 12, 128, w, 54, 'training', { sub: 'never tested on', on: where === 'train', dim: where !== 'train', k: null });
        }, data: { case: made1, side: where } });
  }
  return { height: 230, steps };
}

if (!customElements.get('loop-desk')) customElements.define('loop-desk', LoopDesk);
window.LA.flows.register('trace-to-case', traceToCase);
