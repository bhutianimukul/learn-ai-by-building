// "System design: an extraction service" lesson: the <intake-desk> and the flow "one-invoice".
// The port below is a copy of code/_lib/intake_desk.py. If that file changes, change this copy too.
// The hotel group and all numbers are invented. No model runs here.

/* ---------- the port ---------- */

const NEEDS = { docs: 3000, people_hours: 40, wrong_money: 500000 };
const WORKDAYS = 22;
const SIZES = [[150, 60], [1200, 30], [8000, 9], [60000, 1]];
const WRONG = 10;
const CAUGHT = { shape: 0, rules: 90 };
const FALSE_ALARM = { shape: 0, rules: 4 };
const REPAIR_MINUTES = 4;
const CONFIRM_MINUTES = 1;
const CONFIRM_FINDS = 80;

const flagged = (d) => (WRONG * CAUGHT[d.checks]) / 100 + ((100 - WRONG) * FALSE_ALARM[d.checks]) / 100;
const asks = (d, amount) => d.person_from != null && amount >= d.person_from;
const confirmed = (d) => SIZES.reduce((sum, [amount, share]) => sum + (asks(d, amount) ? share : 0), 0);
const slips = (d) => (WRONG * (100 - CAUGHT[d.checks])) / 100;

function month(d, needs) {
  const stopped = (needs.docs * flagged(d)) / 100;
  const large = ((needs.docs - stopped) * confirmed(d)) / 100;
  let money = 0;
  let wrong = 0;
  for (const [amount, share] of SIZES) {
    let count = (((needs.docs * WORKDAYS * share) / 100) * slips(d)) / 100;
    if (asks(d, amount)) count = (count * (100 - CONFIRM_FINDS)) / 100;
    money += count * amount;
    wrong += count;
  }
  return { stopped, large, wrong, people_hours: (stopped * REPAIR_MINUTES + large * CONFIRM_MINUTES) / 60, wrong_money: money };
}

function brokenLimits(d, needs) {
  const m = month(d, needs);
  const broken = [];
  if (m.people_hours > needs.people_hours) broken.push('people');
  if (m.wrong_money > needs.wrong_money) broken.push('wrong money');
  return broken;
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
const whole = (x) => Math.round(x).toLocaleString('en-US');
const cash = (x) => `$${whole(x)}`;
const DOCS = [500, 1000, 1500, 2000, 2500, 3000, 3100, 3200, 3500, 4000, 5000, 6800];
const START = { docs: 3000, checks: 'shape', person_from: null };

/* ---------- <intake-desk> ---------- */

const CSS = `
.part > intake-desk { max-width: var(--wide); clear: right; }
intake-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
intake-desk p, intake-desk ul { margin: 0; }
intake-desk section { padding: var(--box); }
intake-desk section + section { border-top: 1px solid var(--line); }
.part intake-desk h4 { margin: 0 0 .9rem; }
intake-desk .nd-controls { display: grid; gap: 1.1rem; }
intake-desk .nd-label { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: .9375rem; }
intake-desk .nd-label output { font-weight: 600; font-variant-numeric: tabular-nums; }
intake-desk input[type=range] { width: 100%; min-height: 2rem; }
intake-desk .nd-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
intake-desk .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
intake-desk .nd-verdict { font-weight: 600; line-height: 1.6; }
intake-desk .nd-rows { list-style: none; padding: 0; margin: 1rem 0 0; display: grid; gap: .5rem; }
intake-desk .nd-rows li { margin: 0; display: grid; grid-template-columns: 1.2rem minmax(0, 1.3fr) minmax(0, 1fr) minmax(0, 1fr); gap: .25rem .75rem; font-size: .9375rem; line-height: 1.5; font-variant-numeric: tabular-nums; }
intake-desk .nd-rows .nd-allowed { color: var(--muted); }
intake-desk .bad { color: var(--bad); }
intake-desk .ok { color: var(--ok); }
@container (max-width: 520px) {
  intake-desk .nd-rows li { grid-template-columns: 1.2rem minmax(0, 1fr) auto; }
  intake-desk .nd-rows .nd-allowed { grid-column: 2 / -1; font-size: .875rem; }
}
.fb.nd-bad { stroke: var(--bad); } .ft.nd-bad { fill: var(--bad); } .fb.nd-ok { stroke: var(--ok); } .ft.nd-ok { fill: var(--ok); }`;
if (!document.getElementById('intake-desk-css')) document.head.append(h('style', { id: 'intake-desk-css' }, CSS));

class IntakeDesk extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = { ...START };
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `nd-${Math.random().toString(36).slice(2, 8)}`;
    this.syncs = [];
    const out = h('output', { for: uid });
    const slider = h('input', { id: uid, type: 'range', min: 0, max: DOCS.length - 1, step: 1, oninput: () => { this.setup.docs = DOCS[Number(slider.value)]; this.changed(); } });
    this.syncs.push(() => {
      slider.value = DOCS.indexOf(this.setup.docs);
      out.textContent = whole(this.setup.docs);
      slider.setAttribute('aria-valuetext', out.textContent);
    });
    const group = (key, label, options) => h('div', {}, h('div', { class: 'nd-label' }, label),
      h('div', { class: 'nd-buttons', role: 'group', 'aria-label': label }, ...options.map(([text, value]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.setup[key] = value; this.changed(); } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(this.setup[key] === value)));
        return b;
      })));
    this.verdict = h('p', { class: 'nd-verdict', role: 'status' });
    this.rows = h('ul', { class: 'nd-rows' });
    this.append(
      h('section', { 'aria-label': 'Your design' }, h('h4', {}, 'Between the model and the payment'), h('div', { class: 'nd-controls' },
        group('checks', 'Code checks', [['Shape only', 'shape'], ['Shape and rules', 'rules']]),
        group('person_from', 'A person also confirms', [['Nothing', null], ['From $50,000', 50000], ['From $5,000', 5000], ['From $500', 500], ['Everything', 0]]),
        h('div', {}, h('label', { class: 'nd-label', for: uid }, h('span', {}, 'Invoices a day'), out), slider),
        h('div', {}, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.setup = { ...START }; this.changed(); } }, 'Reset')))),
      h('section', { 'aria-label': 'What it means' }, h('h4', {}, 'Two limits'), this.verdict, this.rows));
    this.draw();
  }

  get value() { return this.setup ? JSON.stringify(this.setup) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((f) => f());
    const needs = { ...NEEDS, docs: this.setup.docs };
    const m = month(this.setup, needs);
    const broken = brokenLimits(this.setup, needs);
    this.verdict.replaceChildren(broken.length ? h('span', { class: 'bad' }, `Breaks: ${broken.join(', ')}.`) : h('span', { class: 'ok' }, 'Keeps both limits.'));
    const row = (limit, name, value, allowed) => {
      const bad = broken.includes(limit);
      return h('li', { class: bad ? 'bad' : '' }, h('span', { 'aria-hidden': 'true' }, bad ? '✗' : '✓'), h('span', {}, name), h('span', {}, value),
        h('span', { class: 'nd-allowed' }, `${bad ? 'over the limit of' : 'allowed'} ${allowed}`));
    };
    const info = (name, value, note) => h('li', {}, h('span', { 'aria-hidden': 'true' }, '·'), h('span', {}, name), h('span', {}, value), h('span', { class: 'nd-allowed' }, note));
    this.rows.replaceChildren(
      row('people', 'People', `${m.people_hours.toFixed(1)} h a day`, `${needs.people_hours} h`),
      row('wrong money', 'Wrong, and not noticed', `${cash(m.wrong_money)} a month`, cash(needs.wrong_money)),
      info('To repair', `${whole(m.stopped)} a day`, 'stopped by a rule'),
      info('To confirm', `${whole(m.large)} a day`, 'large ones'),
      info('Wrong and paid', `${whole(m.wrong)} a month`, `of ${whole(needs.docs * WORKDAYS)} invoices`));
  }
}

/* ---------- flow: one-invoice ---------- */

function oneInvoice(input) {
  const { checks, person_from: from } = input ? JSON.parse(input) : START;
  const rules = checks === 'rules';
  const person = !rules && from != null && 4820 >= from;
  const names = ['inbox', 'model reads', rules ? 'shape and rules' : 'shape only', 'a person', 'payment'];
  const scene = ({ now, subs = {}, state = '' }) => (layer, api) => {
    names.forEach((label, i) => {
      const [x, y, w, hh] = api.narrow ? [12, 8 + i * 78, 190, 54] : [6 + i * 144, 34, 122, 66];
      if (i) {
        const o = { dim: i > now, dash: i > now };
        if (api.narrow) api.arrow(`a${i}`, x + 95, y - 22, x + 95, y - 3, o);
        else api.arrow(`a${i}`, x - 20, y + 33, x - 3, y + 33, o);
      }
      api.box(`s${i}`, x, y, w, hh, label, { on: i === now && !state, dim: i > now, sub: subs[i], size: api.narrow ? undefined : 14, cls: state && i === now ? `nd-${state}` : '', k: 'invoice' });
    });
  };
  const steps = [
    { caption: 'An invoice from Alder Foods arrives as a scan. The file is stored before anything reads it.', why: 'If the service stops now, the invoice is not lost. It waits.',
      render: scene({ now: 0, subs: { 0: 'file kept' } }), data: { invoice: { supplier: 'Alder Foods', number: 'AF-881', printed_total: 8420 } } },
    { caption: 'The model reads it and returns valid JSON. The page says $8,420. The JSON says $4,820.', why: 'Two digits changed places. The lines were read correctly and add up to 8,420.',
      render: scene({ now: 1, subs: { 1: '$4,820' } }), data: { invoice: { number: 'AF-881', lines_sum: 8420, total: 4820 } } },
  ];
  const ask = { q: 'Does your design notice it before the money leaves?', choices: ['Yes', 'No'], accept: rules || person ? 'Yes' : 'No' };
  if (rules) {
    steps.push({ caption: 'The rule “lines add up to the total” fails: 8,420 is not 4,820.', why: 'The check needs no model and no opinion.', render: scene({ now: 2, subs: { 2: '8,420 ≠ 4,820' }, state: 'ok' }),
      data: { invoice: { lines_sum: 8420, total: 4820, door: 'repair' } }, ask: { ...ask, reveal: 'Yes. The document carries its own test.' } });
    steps.push({ caption: 'A person sees the page, the fields and the reason, and corrects the total.', why: 'About 4 minutes. The correction is also a new labelled example.', render: scene({ now: 3, subs: { 3: 'repairs' } }), data: { invoice: { total: 8420, door: 'repair' } } });
    steps.push({ caption: '$8,420 is sent to the payment system, under the key S-9/AF881.', why: 'The key is the supplier and its invoice number.', render: scene({ now: 4, subs: { 4: '$8,420' }, state: 'ok' }), data: { invoice: { key: 'S-9/AF881', paid: 8420 } } });
    steps.push({ caption: 'Next week the supplier sends a new scan of the same invoice. The key exists. It stops.', why: 'Another file, and the same debt.', render: scene({ now: 2, subs: { 2: 'seen before' }, state: 'ok' }), data: { invoice: { key: 'S-9/AF881', door: 'stop' } } });
  } else {
    steps.push({ caption: 'The shape is right: every field is there, and the total is a number.', why: from == null || person ? 'A wrong number is still a number.' : 'Your limit for a person is compared with the amount that was READ. $4,820 is below it.',
      render: scene({ now: 2, subs: { 2: 'looks fine' } }), data: { invoice: { total: 4820 } }, ask: { ...ask, reveal: person ? 'Yes, if the person looks at the total. We guessed that 80 of 100 such mistakes are noticed.' : 'No. Nothing on the way compares the number with the page.' } });
    if (person) steps.push({ caption: 'A person compares the total with the page and corrects it.', why: 'It rests on attention. The guess: 80 of 100 such mistakes are noticed.', render: scene({ now: 3, subs: { 3: 'notices it' } }), data: { invoice: { total: 8420 } } });
    const paid = person ? 8420 : 4820;
    steps.push({ caption: `${cash(paid)} is sent to the payment system.`, why: person ? '' : 'The supplier will write in 30 days. Until then nobody knows.', render: scene({ now: 4, subs: { 4: cash(paid) }, state: person ? 'ok' : 'bad' }), data: { invoice: { paid } } });
    steps.push({ caption: 'Next week the supplier sends a new scan of the same invoice. It is paid again.', why: 'No rule looks for a number that was seen before. Set the checks to “Shape and rules” and watch again.', render: scene({ now: 4, subs: { 4: 'paid twice' }, state: 'bad' }), data: { invoice: { number: 'AF-881', payments: 2 } } });
  }
  return { height: 140, steps };
}

if (!customElements.get('intake-desk')) customElements.define('intake-desk', IntakeDesk);
window.LA.flows.register('one-invoice', oneInvoice);
