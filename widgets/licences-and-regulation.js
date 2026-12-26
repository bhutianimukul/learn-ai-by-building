// "Licences and regulation" lesson: the <rule-lab> and the flow "four-questions".
// The rules and the filter are copied from code/_lib/rule_desk.py. If that file changes, change this copy too.
// Not legal advice: a small, shortened selection, read on 26 December 2026.

/* ---------- the table (copied) ---------- */

const RULES = [
  ['eu-tell', 'EU', '2026-08-02', 'talks', 'Tell people that they are talking to an AI system', 'AI Act, Art. 50(1)'],
  ['eu-mark', 'EU', '2026-08-02', 'text', 'Mark generated text so that software can detect it', 'AI Act, Art. 50(2)'],
  ['eu-staff', 'EU', '2025-02-02', null, 'Support the AI literacy of the staff who run it', 'AI Act, Art. 4'],
  ['eu-high', 'EU', '2027-12-02', 'sensitive', 'Everything for high-risk systems: tests, logs, human oversight', 'AI Act, Art. 6(2), Annex III'],
  ['gdpr-notice', 'EU', '2018-05-25', 'personal', 'Say what you collect, why, how long, and who receives it', 'GDPR, Art. 13'],
  ['gdpr-contract', 'EU', '2018-05-25', 'personal', 'A contract with everyone who processes the data for you', 'GDPR, Art. 28'],
  ['gdpr-breach', 'EU', '2018-05-25', 'personal', 'Report a breach within 72 hours, where feasible', 'GDPR, Art. 33'],
  ['in-notice', 'India', '2027-05-13', 'personal', 'A notice of its own, with an itemised list of the data', 'DPDP Rules, rule 3'],
  ['in-safe', 'India', '2027-05-13', 'personal', 'Reasonable security, and a contract with processors', 'DPDP Act, s. 8, and rule 6'],
  ['in-breach', 'India', '2027-05-13', 'personal', 'Tell every affected person, and the Board within 72 hours', 'DPDP Rules, rule 7'],
  ['co-notice', 'Colorado', '2027-01-01', 'sensitive', 'Notice, a reason after a bad outcome, and review by a person', 'SB26-189'],
  ['us-honest', 'US', '1938-03-21', null, 'No deceptive claims about what it does or where the data goes', 'FTC Act, 15 U.S.C. 45'],
].map(([key, where, since, needs, what, source]) => ({ key, where, since, needs, what, source }));

const COMPANY = 'India';
const PURPOSES = { orders: 'answer questions about orders', hiring: 'sort job applications', loans: 'decide who gets a loan' };
const DAYS = { '2026-12-26': '26 Dec 2026 (today)', '2027-01-01': '1 Jan 2027', '2027-06-01': '1 June 2027', '2027-12-02': '2 Dec 2027' };
// Each part of a model, with what its licence means for a shop that sells and has 40,000 users.
const MODELS = {
  hosted: { label: 'a hosted model', parts: [['the vendor’s terms', 'do', 'read them: they take the place of a licence']] },
  llama: { label: 'Llama 4', parts: [['Llama 4', 'do', 'show “Built with Llama”']] },
  dolly: { label: 'gpt-oss, tuned on dolly', parts: [['gpt-oss-120b', 'do', 'keep the licence text and notices'], ['dolly', 'do', 'name the authors. A changed version keeps the licence']] },
  alpaca: { label: 'gpt-oss, tuned on alpaca', parts: [['gpt-oss-120b', 'do', 'keep the licence text and notices'], ['alpaca', 'stop', 'not for commercial use'], ['what alpaca was made from', 'ask', 'a vendor’s output: do its terms allow training?']] },
};

const placesOf = (state) => new Set([COMPANY, ...state.users.flatMap((u) => (u === 'Colorado' ? ['US', 'Colorado'] : [u]))]);
const holds = (state, needs) => needs === null || needs === 'talks' || needs === 'text' || (needs === 'personal' ? state.personal : state.purpose !== 'orders');
const reached = (state) => { const places = placesOf(state); return RULES.filter((r) => places.has(r.where) && holds(state, r.needs)); };
const daysTo = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 864e5); // dates without a time are UTC
const checklist = (state) => reached(state).map((r) => ({ ...r, left: Math.max(0, daysTo(state.day, r.since)) }));

/* ---------- small helpers ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const DEFAULT = { users: ['India', 'EU', 'Colorado'], purpose: 'orders', personal: true, day: '2026-12-26', model: 'hosted' };
const fresh = () => ({ ...DEFAULT, users: [...DEFAULT.users] });

/* ---------- <rule-lab> ---------- */

const CSS = `
.part > rule-lab { max-width: var(--wide); clear: right; }
rule-lab { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
rule-lab section { padding: var(--box); }
rule-lab section + section { border-top: 1px solid var(--line); }
rule-lab p { margin: 0; }
rule-lab .rl-group + .rl-group { margin-top: 1rem; }
rule-lab .rl-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
rule-lab .rl-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
rule-lab .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 0 0 1px var(--text); }
rule-lab .rl-say { font-weight: 600; line-height: 1.5; }
rule-lab ul { list-style: none; margin: .9rem 0 0; padding: 0; }
rule-lab li { display: grid; grid-template-columns: 6.5rem minmax(0, 1fr); gap: 0 .9rem; margin: 0; padding: .55rem 0; border-top: 1px solid var(--line); line-height: 1.45; }
rule-lab .rl-mark { font: 600 .875rem/1.65 var(--mono); }
rule-lab .rl-now, rule-lab .rl-stop { color: var(--bad); }
rule-lab .rl-later { color: var(--muted); }
rule-lab li small { display: block; color: var(--muted); font-size: .875rem; }
rule-lab .rl-foot { margin-top: .9rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
.ft.rl-bad { fill: var(--bad); }`;

class RuleLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('rule-lab-css')) document.head.append(h('style', { id: 'rule-lab-css' }, CSS));
    this.state = fresh();
    this.picks = [];
    const button = (text, isOn, act) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { act(); this.changed(); } }, text);
      this.picks.push(() => b.setAttribute('aria-pressed', String(isOn())));
      return b;
    };
    const group = (label, ...buttons) => h('div', { class: 'rl-group' },
      h('span', { class: 'rl-label' }, label),
      h('div', { class: 'rl-buttons', role: 'group', 'aria-label': label }, ...buttons));
    const choose = (label, field, options) => group(label, ...options.map(([value, text]) => button(text, () => this.state[field] === value, () => { this.state[field] = value; })));
    const toggle = (place) => () => {
      const on = this.state.users.includes(place);
      this.state.users = DEFAULT.users.filter((u) => (u === place ? !on : this.state.users.includes(u)));
    };
    this.say = h('p', { class: 'rl-say', role: 'status' });
    this.rules = h('ul', { 'aria-label': 'Duties' });
    this.parts = h('ul', { 'aria-label': 'Licences' });
    this.append(
      h('section', { 'aria-label': 'Your app' },
        group('Customers are in (choose any)', ...DEFAULT.users.map((u) => button(u === 'Colorado' ? 'Colorado, US' : u, () => this.state.users.includes(u), toggle(u)))),
        choose('The assistant is used to', 'purpose', Object.entries(PURPOSES)),
        choose('It sees names and order numbers', 'personal', [[true, 'yes'], [false, 'no']]),
        choose('The day', 'day', Object.entries(DAYS)),
        choose('The model', 'model', Object.entries(MODELS).map(([k, m]) => [k, m.label])),
        h('div', { class: 'rl-group' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = fresh(); this.changed(); } }, 'Reset'))),
      h('section', { 'aria-label': 'The checklist' }, this.say, this.rules),
      h('section', { 'aria-label': 'The parts inside' }, h('span', { class: 'rl-label' }, 'The parts inside, for a shop that sells'), this.parts,
        h('p', { class: 'rl-foot' }, 'The company works in Bengaluru. A small selection of rules, shortened. Not legal advice.')));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.picks.forEach((sync) => sync());
    const rows = checklist(this.state).sort((a, b) => a.left - b.left);
    const due = rows.filter((r) => r.left === 0).length;
    const said = `${plural(due, 'duty').replace('dutys', 'duties')} due, ${rows.length - due} later.`;
    if (this.say.textContent !== said) this.say.textContent = said;
    this.rules.replaceChildren(...rows.map((r) => h('li', {},
      h('span', { class: `rl-mark ${r.left ? 'rl-later' : 'rl-now'}` }, r.left ? `${r.left} days` : 'due'),
      h('span', {}, r.what, h('small', {}, `${r.where} · ${r.source}`)))));
    this.parts.replaceChildren(...MODELS[this.state.model].parts.map(([name, mark, text]) => h('li', {},
      h('span', { class: `rl-mark rl-${mark}` }, mark),
      h('span', {}, name, h('small', {}, text)))));
  }
}

/* ---------- flow: four-questions ---------- */

function fourQuestions(input) {
  const state = input ? JSON.parse(input) : fresh();
  const parts = MODELS[state.model].parts;
  const stop = parts.find(([, mark]) => mark === 'stop');
  const places = [...placesOf(state)];
  const near = RULES.filter((r) => placesOf(state).has(r.where));
  const rows = checklist(state);
  const due = rows.filter((r) => r.left === 0);
  const next = rows.filter((r) => r.left > 0).sort((a, b) => a.left - b.left)[0];
  const gone = near.length - rows.length;
  const heavy = rows.filter((r) => r.needs === 'sensitive').length;

  const draw = (step) => (layer, api) => {
    const { narrow } = api;
    const w = narrow ? 336 : 164, gap = narrow ? 10 : 13, tall = narrow ? 52 : 84;
    const cells = [
      ['parts', plural(parts.length, 'part'), stop ? 'one says stop' : 'nothing says stop'],
      ['places', `${near.length} rules`, `reach ${plural(places.length, 'place')}`],
      ['purpose', `${rows.length} rules`, 'fit what it does'],
      ['day', `${due.length} due`, `${rows.length - due.length} later`],
    ];
    cells.forEach(([key, label, sub], i) => {
      if (i > step) return;
      const x = narrow ? 12 : 12 + i * (w + gap), y = narrow ? 12 + i * (tall + gap) : 34;
      api.box(key, x, y, w, tall, label, { sub, on: i === step, k: 'count' });
    });
    const foot = [
      stop ? `${stop[0]}: ${stop[2]}` : parts.map(([name]) => name).join(', '),
      places.join(', '),
      heavy ? `${heavy} because of what it decides` : 'no heavy rules for this purpose',
      next ? `next: ${next.where}, in ${next.left} days` : 'nothing is waiting',
    ][step];
    api.text('foot', 12, narrow ? 286 : 156, foot, { muted: !(step === 0 && stop), cls: step === 0 && stop ? 'rl-bad' : '' });
  };
  const steps = [
    ['Whose parts are inside?', stop ? 'The label on the model says Apache. One part inside does not.' : 'Each part has its own terms. None of them stops a shop.'],
    ['Where are the users, and where are we?', state.users.length ? 'Customers bring their law with them. The company in India adds India’s.' : 'No customers yet. India’s law still covers data processed in India.'],
    ['What does it do?', gone ? `${plural(gone, 'rule')} ${gone === 1 ? 'drops' : 'drop'} out, because the condition is not true of this app.` : 'Every rule in these places fits. That is what an important decision about people costs.'],
    ['Which day is it, and what is the proof?', due.length ? 'Every rule that is due needs a file as proof: a screenshot, a contract, a link.' : 'Nothing is due yet. Put the dates in the calendar.'],
  ];
  return {
    height: 176,
    steps: steps.map(([caption, why], i) => ({
      caption, why, render: draw(i), data: { count: [parts.length, near.length, rows.length, due.length][i] },
      ask: i === 3 && rows.length ? { q: `Of these ${rows.length} rules, how many are due on ${DAYS[state.day].replace(' (today)', '')}?`, kind: 'number', accept: due.length,
        reveal: `${due.length}. The others start later.` } : undefined,
    })),
  };
}

if (!customElements.get('rule-lab')) customElements.define('rule-lab', RuleLab);
window.LA.flows.register('four-questions', fourQuestions);
