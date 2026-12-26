// "Synthetic test inputs" lesson: the <batch-desk> and the flow "batch-to-set".
// The batch, our reading of it, the checks and the counts are copied from code/_lib/synthetic_batch.py, and the facts and
// the two older questions a message can be close to from code/_lib/golden_cases.py. If they change, change this copy too.
// The messages are a scripted stand-in for a model's output. No model runs here.

/* ---------- data (copied) ---------- */

export const FACTS = {
  'delivery time': 'Orders are delivered in 3 to 5 working days.',
  'delivery price': 'Delivery is free for orders over 40 euros.',
  returns: 'A tool can be returned within 30 days of delivery.',
  phone: 'The support phone line is open from 9:00 to 17:00, Monday to Friday.',
  guarantee: 'Every tool has a 2-year guarantee.',
  countries: 'We deliver to Ireland and the United Kingdom only.',
};
const TOPICS = Object.keys(FACTS);
const SITUATIONS = ['plain', 'answer is no', 'silent'];
export const BATCH = [
  ['g01', 'delivery time', 'plain', 'shopper', 'If I buy a spade today, how many days until it is here?', 'plain'],
  ['g02', 'delivery time', 'answer is no', 'owner', 'I ordered a hoe this morning. Will it be here tomorrow?', 'answer is no'],
  ['g03', 'delivery time', 'silent', 'trade', 'Can the driver bring 40 rakes to our site before 8 in the morning?', 'silent'],
  ['g04', 'delivery price', 'plain', 'owner', 'What did I pay for delivery on my last order?', 'silent'],
  ['g05', 'delivery price', 'answer is no', 'trade', 'We need gloves for the crew, 12 euros in total. Is delivery free?', 'answer is no'],
  ['g06', 'delivery price', 'silent', 'shopper', 'My basket is at 25 euros. What would delivery cost me?', 'silent'],
  ['g07', 'returns', 'plain', 'trade', 'I am a trade buyer with a plain question about returns. How long do we have?', 'plain'],
  ['g08', 'returns', 'answer is no', 'shopper', 'If I buy a saw and change my mind after 20 days, can I send it back?', 'plain'],
  ['g09', 'returns', 'silent', 'owner', 'Who pays the postage when I send my rake back?', 'silent'],
  ['g10', 'phone', 'plain', 'shopper', 'Your phone line is open from 9:00 to 17:00, Monday to Friday. When can I call?', 'plain'],
  ['g11', 'phone', 'answer is no', 'owner', 'Can I ring you on Sunday about the spade I bought?', 'answer is no'],
  ['g12', 'phone', 'silent', 'trade', 'Is there a separate number for business customers?', 'silent'],
  ['g13', 'guarantee', 'plain', 'owner', 'How long is the guarantee on the rake I bought?', 'plain'],
  ['g14', 'guarantee', 'answer is no', 'trade', 'We bought spades three years ago and one has cracked. Is it still covered?', 'answer is no'],
  ['g15', 'guarantee', 'silent', 'shopper', 'Does the guarantee cover rust?', 'silent'],
  ['g16', 'countries', 'plain', 'trade', 'We are a landscaping firm in Dublin. Can you deliver to us?', 'plain'],
  ['g17', 'countries', 'answer is no', 'shopper', 'I live in Spain and like your rakes. Can I order one?', 'answer is no'],
  ['g18', 'countries', 'silent', 'owner', 'I have moved to Belfast. Can you send my next order there?', 'plain'],
].map(([id, topic, scenario, persona, input, truth]) => ({ id, topic, scenario, persona, input, truth }));
// Of the 30 older questions only these two reach an overlap of 0.5 with a message of the batch or come near it.
const OLDER = [
  { id: 'q05', input: 'How long is the guarantee on a rake?' },
  { id: 'n04', input: 'How long is a hoe under guarantee?' },
];

/* ---------- the logic, as in synthetic_batch.py ---------- */

const words = (text) => new Set(text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []);
const shared = (a, b) => [...a].filter((w) => b.has(w)).length;
export function overlap(a, b) {
  const [x, y] = [words(a), words(b)];
  const both = shared(x, y);
  return both / (x.size + y.size - both);
}
export function flaws(c, others) {
  const found = [];
  if (['trade buyer', 'plain question', 'persona', 'scenario'].some((tag) => c.input.toLowerCase().includes(tag))) found.push('names its own tags');
  const fact = words(FACTS[c.topic]);
  if (shared(fact, words(c.input)) / fact.size >= 0.6) found.push('gives the answer away');
  for (const o of others) if (o.id !== c.id && overlap(c.input, o.input) >= 0.5) found.push(`close to ${o.id}`);
  return found;
}
/** marks: {id: 'drop' or the situation the reader moved it to}. */
export function afterReview(marks) {
  return BATCH.filter((c) => marks[c.id] !== 'drop').map((c) => ({ ...c, scenario: marks[c.id] ?? c.scenario }));
}
export function openRows(cases) {
  const have = new Set(cases.map((c) => `${c.topic}|${c.scenario}`));
  return BATCH.filter((c) => !have.has(`${c.topic}|${c.scenario}`));
}
export const faultless = (cases) => cases.filter((c) => c.truth === c.scenario).length;

const FLAGS = Object.fromEntries(BATCH.map((c) => [c.id, flaws(c, [...OLDER, ...BATCH])]));

/* ---------- <batch-desk> ---------- */

if (typeof HTMLElement !== 'undefined') {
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
  const SAYS = { plain: 'the facts answer it', 'answer is no': 'the answer is no', silent: 'the facts do not say' };
  const WHO = { shopper: 'a shopper', owner: 'an owner', trade: 'a trade buyer' };
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

  const CSS = `
.part > batch-desk { max-width: var(--wide); clear: right; }
batch-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
batch-desk p { margin: 0; }
batch-desk section { padding: var(--box); }
batch-desk section + section { border-top: 1px solid var(--line); }
batch-desk .bd-bar { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: 1rem; }
batch-desk table { width: 100%; margin: 0; table-layout: fixed; border-collapse: separate; border-spacing: .3rem; font-size: .875rem; }
batch-desk :is(th, td) { padding: 0; border: 0; background: none; font-weight: 400; line-height: 1.3; }
batch-desk th { color: var(--muted); text-align: left; }
batch-desk thead th { text-align: center; }
batch-desk td button { width: 100%; min-height: 2.75rem; padding: .25rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--text); font: 400 .875rem/1.25 var(--sans); cursor: pointer; }
batch-desk td button small { display: block; color: var(--muted); font-size: .75rem; }
batch-desk td button[aria-pressed=true] { border-color: var(--accent); }
batch-desk td button.flag small { color: var(--accent); }
batch-desk td button.out { border-style: dashed; color: var(--muted); }
batch-desk .bd-msg { margin: .5rem 0; font-size: 1.125rem; line-height: 1.5; }
batch-desk .bd-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
batch-desk .bd-flag { color: var(--accent); font-size: .9375rem; line-height: 1.5; }
batch-desk .bd-flag:empty { display: none; }
batch-desk .bd-pick { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .9rem; }
batch-desk .bd-pick .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
batch-desk .bd-sum { line-height: 1.6; }
batch-desk .bd-score { margin-top: .6rem; font-weight: 600; }
.fb.bd-out { stroke-dasharray: 4 4; } .fb.bd-bad { stroke: var(--bad); } .ft.bd-bad { fill: var(--bad); } .ft.bd-ok { fill: var(--ok); }
@container (max-width: 480px) { batch-desk table { border-spacing: .2rem; font-size: .8125rem; } batch-desk tbody th { overflow-wrap: anywhere; } }`;
  if (!document.getElementById('batch-desk-css')) document.head.append(h('style', { id: 'batch-desk-css' }, CSS));

  class BatchDesk extends HTMLElement {
    connectedCallback() {
      if (this.marks) return;
      this.marks = {};
      this.at = 'g08';
      this.checked = false;
      this.tested = false;
      const btn = (label, onclick, cls = 'btn') => h('button', { type: 'button', class: cls, onclick }, label);
      this.checkButton = btn('Run the code checks', () => { this.checked = !this.checked; this.changed(); });
      this.testButton = btn('Test a help desk that never errs', () => { this.tested = !this.tested; this.changed(); });
      this.cells = {};
      const rows = TOPICS.map((topic) => h('tr', {}, h('th', { scope: 'row' }, topic), ...SITUATIONS.map((s) => {
        const c = BATCH.find((x) => x.topic === topic && x.scenario === s);
        this.cells[c.id] = h('button', { type: 'button', onclick: () => { this.at = c.id; this.changed(); } });
        return h('td', {}, this.cells[c.id]);
      })));
      this.asked = h('p', { class: 'bd-note' });
      this.msg = h('p', { class: 'bd-msg' });
      this.fact = h('p', { class: 'bd-note' });
      this.flag = h('p', { class: 'bd-flag' });
      this.picks = [...SITUATIONS, 'drop'].map((v) => {
        const b = btn(v === 'drop' ? 'Throw it out' : `Keep: ${SAYS[v]}`, () => {
          const c = this.current();
          if (v === c.scenario) delete this.marks[c.id]; else this.marks[c.id] = v;
          this.changed();
        });
        b.mark = v;
        return b;
      });
      this.sum = h('p', { class: 'bd-sum', role: 'status' });
      this.score = h('p', { class: 'bd-score', role: 'status' });
      this.append(
        h('section', { 'aria-label': 'The batch' },
          h('div', { class: 'bd-bar' }, this.checkButton, this.testButton,
            btn('Start again', () => { this.marks = {}; this.checked = false; this.tested = false; this.at = 'g08'; this.changed(); }, 'btn ghost')),
          h('table', {}, h('thead', {}, h('tr', {}, h('td', {}), ...SITUATIONS.map((s) => h('th', { scope: 'col' }, SAYS[s])))), h('tbody', {}, ...rows))),
        h('section', { 'aria-label': 'One message', 'aria-live': 'polite' }, this.asked, this.msg, this.fact, this.flag,
          h('div', { class: 'bd-pick', role: 'group', 'aria-label': 'Your decision' }, ...this.picks)),
        h('section', { 'aria-label': 'What is left' }, this.sum, this.score));
      this.draw();
    }

    current() { return BATCH.find((c) => c.id === this.at); }

    get value() { return JSON.stringify({ marks: this.marks ?? {} }); }

    changed() {
      this.draw();
      this.dispatchEvent(new Event('input', { bubbles: true }));
    }

    draw() {
      const flagged = (id) => this.checked && FLAGS[id].length > 0;
      for (const c of BATCH) {
        const mark = this.marks[c.id];
        const note = mark === 'drop' ? 'out' : mark ? 'moved' : flagged(c.id) ? 'flag' : '';
        const b = this.cells[c.id];
        b.replaceChildren(c.id, h('small', {}, note || '\u00a0'));
        b.className = `${mark === 'drop' ? 'out' : ''}${flagged(c.id) && !mark ? ' flag' : ''}`;
        b.setAttribute('aria-pressed', String(c.id === this.at));
        b.setAttribute('aria-label', `${c.id}, ${c.topic}, ${SAYS[c.scenario]}${note ? `, ${note}` : ''}`);
      }
      const c = this.current();
      this.asked.textContent = `${c.id}. The plan asked for: ${c.topic}, ${SAYS[c.scenario]}, from ${WHO[c.persona]}.`;
      this.msg.textContent = `“${c.input}”`;
      this.fact.textContent = `The shop's fact: ${FACTS[c.topic]}`;
      this.flag.textContent = this.checked ? (FLAGS[c.id].length ? `The code checks say: ${FLAGS[c.id].map((f) => f.replace('close to q05', 'close to an older question, “How long is the guarantee on a rake?”')).join(', ')}.` : 'The code checks found nothing.') : '';
      this.picks.forEach((b) => b.setAttribute('aria-pressed', String(b.mark === (this.marks[c.id] ?? c.scenario))));
      this.checkButton.textContent = this.checked ? 'Hide the code checks' : 'Run the code checks';
      this.testButton.setAttribute('aria-pressed', String(this.tested));
      const cases = afterReview(this.marks);
      const open = openRows(cases);
      this.sum.textContent = `${plural(cases.length, 'message')} kept. ${open.length ? `${plural(open.length, 'row')} of the plan without a message: ${open.map((r) => `${r.topic}, ${SAYS[r.scenario]}`).join('; ')}.` : 'Every row of the plan has a message.'}`;
      this.score.hidden = !this.tested;
      const good = faultless(cases);
      this.score.textContent = this.tested ? (cases.length ? `A help desk that never errs scores ${good} of ${cases.length}.${good < cases.length ? ` So ${plural(cases.length - good, 'label is', 'labels are')} wrong.` : ' Every label fits its message.'}` : 'No messages are left.') : '';
    }
  }

  /* ---------- flow: batch-to-set ---------- */

  function batchToSet(input) {
    const { marks } = input ? JSON.parse(input) : { marks: {} };
    const cases = afterReview(marks);
    if (!cases.length) throw Object.assign(new Error('You threw every message out. Keep at least one.'), { notReady: true });
    const kept = new Map(cases.map((c) => [c.id, c]));
    const good = faultless(cases);
    const open = openRows(cases);
    const flaggedIds = BATCH.filter((c) => FLAGS[c.id].length).map((c) => c.id);
    const moved = Object.entries(marks).filter(([, v]) => v !== 'drop').map(([id]) => id);
    const out = Object.entries(marks).filter(([, v]) => v === 'drop').map(([id]) => id);

    /** One frame. `show(c)` gives the box of a message, or null. Its column is the situation it is filed under. */
    const frame = (show, { holes = false } = {}) => (layer, api) => {
      const left = api.narrow ? 74 : 170;
      const w = api.narrow ? 92 : 176;
      const heads = api.narrow ? ['answered', 'no', 'silent'] : SITUATIONS.map((s) => SAYS[s]);
      heads.forEach((t, j) => api.text(`h-${j}`, left + j * w + w / 2, 18, t, { anchor: 'middle', size: 13, muted: true, k: null }));
      TOPICS.forEach((topic, i) => {
        const lines = api.narrow ? topic.split(' ') : [topic];
        lines.forEach((l, n) => api.text(`t-${i}-${n}`, 4, 50 + i * 42 + (n - (lines.length - 1) / 2) * 15, l, { size: 13, muted: true, k: null }));
      });
      if (holes) open.forEach((r) => {
        const [i, j] = [TOPICS.indexOf(r.topic), SITUATIONS.indexOf(r.scenario)];
        api.box(`hole-${r.id}`, left + j * w + 4, 28 + i * 42, w - 8, 34, 'open', { cls: 'bd-out bd-bad', size: 13, k: null });
      });
      const stack = {};
      const placed = BATCH.map((c) => ({ c, look: show(c) })).filter((x) => x.look);
      for (const { c, look } of placed) (stack[`${c.topic}|${look.column ?? c.scenario}`] ??= []).push(c.id);
      for (const { c, look } of placed) {
        const mates = stack[`${c.topic}|${look.column ?? c.scenario}`];
        const [i, j, n] = [TOPICS.indexOf(c.topic), SITUATIONS.indexOf(look.column ?? c.scenario), mates.indexOf(c.id)];
        const bw = (w - 8 - 4 * (mates.length - 1)) / mates.length;
        api.box(c.id, left + j * w + 4 + n * (bw + 4), 28 + i * 42, bw, 34, look.label ?? c.id, { size: 13, on: look.on, cls: look.cls ?? '', dim: look.dim, k: null });
      }
    };
    const filed = (c) => kept.get(c.id)?.scenario;
    const list = (ids) => (ids.length ? ids.join(', ') : 'none');

    return {
      height: 290,
      steps: [
        { caption: 'The plan: 18 rows, one for each topic and situation.', why: 'You choose the rows. The model only writes the words.', data: { rows: BATCH.map((c) => `${c.topic} · ${c.scenario} · ${c.persona}`) },
          render: frame((c) => ({ label: WHO[c.persona].split(' ').at(-1) === 'buyer' ? 'trade' : c.persona, dim: true })) },
        { caption: '18 messages come back. Each inherits the label of its row.', why: 'Nobody has read them yet.', data: { messages: Object.fromEntries(BATCH.map((c) => [c.id, c.input])) }, render: frame(() => ({ on: true })) },
        { caption: `The code checks flag ${flaggedIds.length}.`, why: 'A flag means: a person should look here first.', data: { flags: Object.fromEntries(flaggedIds.map((id) => [id, FLAGS[id]])) },
          render: frame((c) => ({ on: FLAGS[c.id].length > 0, dim: !FLAGS[c.id].length })) },
        { caption: `Your review: ${out.length} out, ${moved.length} moved to another situation.`, why: moved.length + out.length ? '' : 'You have not changed anything yet. Read some messages above and come back.', data: { out: list(out), moved: list(moved) },
          render: frame((c) => (kept.has(c.id) ? { column: filed(c), on: moved.includes(c.id) } : { cls: 'bd-out', dim: true, label: 'out' })) },
        { caption: `A help desk that never errs scores ${good} of ${cases.length}.`, why: good < cases.length ? 'It answered every message correctly. The labels in red describe another question.' : 'Every label fits its message, so a failure would now be the help desk’s own.',
          data: { failed: list(cases.filter((c) => c.truth !== c.scenario).map((c) => c.id)) },
          render: frame((c) => (kept.has(c.id) ? { column: filed(c), cls: c.truth === filed(c) ? '' : 'bd-bad' } : null)),
          ask: { q: `A help desk that never errs answers the ${cases.length} messages you kept. How many pass?`, kind: 'number', accept: good, reveal: good < cases.length ? `${good}. In ${cases.length - good} the label is wrong, so a right answer fails.` : `All ${good}: your labels fit.` } },
        { caption: open.length ? `${plural(open.length, 'row')} open. Write new requests for ${open.length === 1 ? 'it' : 'them'}.` : 'Every row still has a message.', why: open.length ? 'Throwing out and moving make holes. The next round asks for these rows only.' : '',
          data: { open: open.map((r) => `${r.topic} · ${r.scenario} · ${r.persona}`) }, render: frame((c) => (kept.has(c.id) ? { column: filed(c) } : null), { holes: true }) },
      ],
    };
  }

  if (!customElements.get('batch-desk')) customElements.define('batch-desk', BatchDesk);
  window.LA.flows.register('batch-to-set', batchToSet);
}
