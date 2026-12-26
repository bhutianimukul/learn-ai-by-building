// "Should you fine-tune at all?" lesson: <tune-desk> and the flow "tune-checklist".
// The jobs, the prices and the checklist are a copy of code/_lib/tune_or_not.py. If that file changes, change this copy too.
// The jobs are invented. Everything shown is computed from the reader's settings. No model runs here.

/* ---------- the port (copied from tune_or_not.py) ---------- */

const [PRICE_IN, PRICE_CACHED, PRICE_OUT] = [2.0, 0.2, 10.0];
const ROWS_NEEDED = 1000;
const BASE_LIFE = 12;
export const JOBS = {
  returns: { label: 'Answer questions about returns', tests: 50, facts: 17, examples: 3, neither: 2, rows: 400, owner: true, calls: 20000, fixed_in: 600, own_in: 100, out: 80, one_off: 6000, run: 600 },
  tags: { label: "Sort tickets by the shop's codes", tests: 50, facts: 3, examples: 5, neither: 12, rows: 3000, owner: true, calls: 300000, fixed_in: 2400, own_in: 400, out: 20, one_off: 6000, run: 600 },
  letters: { label: 'Write apology letters', tests: 50, facts: 1, examples: 9, neither: 2, rows: 60, owner: false, calls: 300, fixed_in: 500, own_in: 300, out: 250, one_off: 6000, run: 600 },
};

export function monthlyBill(job, cached) {
  const perCall = job.fixed_in * (cached ? PRICE_CACHED : PRICE_IN) + job.own_in * PRICE_IN + job.out * PRICE_OUT;
  return (job.calls * perCall) / 1e6;
}

export function paybackMonths(job, cached) {
  const saved = monthlyBill(job, cached) - job.run;
  return saved > 0 ? job.one_off / saved : null;
}

const LEVERS = ['facts', 'examples', 'neither'];
const failed = (job) => job.facts + job.examples + job.neither;
const leverOf = (job) => LEVERS.reduce((a, b) => (job[b] > job[a] ? b : a));

/** The questions in order, up to and including the first one that stops the job. */
export function gates(job, cached) {
  const list = [];
  const ask = (name, q, stop, action, text, data) => { list.push({ name, q, stop, action, text, data }); return stop; };
  const all = failed(job);
  if (ask('test set', 'Is there a test set?', !job.tests, 'build a test set', job.tests ? `${job.tests} questions` : 'none', { tests: job.tests })) return list;
  if (ask('failures', 'Does anything fail?', !all, 'change nothing', `${all} of ${job.tests} fail`, { failed: all })) return list;
  const lever = leverOf(job);
  const counts = { facts: job.facts, examples: job.examples, neither: job.neither };
  if (ask('repair', 'What repairs most of them?', lever !== 'neither', lever === 'facts' ? 'put the facts in the prompt' : 'put examples in the prompt',
    lever === 'neither' ? `${job.neither} by neither` : `${job[lever]} by ${lever}`, counts)) return list;
  if (ask('rows', 'Enough good rows?', job.rows < ROWS_NEEDED, 'collect rows', `${job.rows} of ${ROWS_NEEDED}`, { rows: job.rows, needed: ROWS_NEEDED })) return list;
  if (ask('owner', 'Who will do it again?', !job.owner, 'find an owner', job.owner ? 'there is an owner' : 'nobody', { owner: job.owner })) return list;
  const months = paybackMonths(job, cached);
  ask('bill', 'Does the bill pay for it?', months === null || months > BASE_LIFE, 'do not tune for the bill',
    months === null ? 'never' : `in ${months.toFixed(1)} months`, { bill_now: monthlyBill(job, cached), run_tuned: job.run, one_off: job.one_off, months });
  return list;
}

export function decide(job, cached) {
  const last = gates(job, cached).at(-1);
  return last.stop ? last.action : 'try a small fine-tune';
}

/* ---------- helpers ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids);
  return n;
};
const money = (v) => `$${v < 10 ? v.toFixed(2) : Math.round(v).toLocaleString('en-US')}`;
const FIRST = { job: 'tags', cached: false };
const setup = (state) => ({ job: { ...JOBS[state.job], ...state.changes }, cached: state.cached });

const CSS = `
.part > tune-desk { max-width: var(--wide); clear: right; }
tune-desk { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: var(--box); }
tune-desk p { margin: 0; }
tune-desk .td-set { display: grid; grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr)); gap: 1rem 1.5rem; margin-bottom: 1.25rem; }
tune-desk label { display: block; color: var(--muted); font-size: .875rem; line-height: 1.5; }
tune-desk select, tune-desk input[type=range] { display: block; width: 100%; margin-top: .35rem; }
tune-desk label.td-check { display: flex; align-items: center; gap: .6rem; min-height: 2.5rem; }
tune-desk .td-row { display: grid; grid-template-columns: 9.5rem minmax(0, 1fr) 4.5rem; gap: .6rem; align-items: center; margin-top: .45rem; font-size: .875rem; }
tune-desk .td-row span:last-child { text-align: right; font-variant-numeric: tabular-nums; }
tune-desk .td-track { height: .8rem; border-radius: 3px; background: var(--bg); overflow: hidden; }
tune-desk .td-bar { display: block; height: 100%; background: var(--text); }
tune-desk .td-bar.on { background: var(--accent); }
tune-desk .td-name { margin-top: 1.1rem; color: var(--muted); font-size: .875rem; }
tune-desk .td-out { margin-top: 1.25rem; padding-top: 1rem; border-top: 1px solid var(--line); line-height: 1.65; }
tune-desk .td-out strong { color: var(--accent); }
@media (max-width: 480px) { tune-desk .td-row { grid-template-columns: 7.2rem minmax(0, 1fr) 4rem; } }`;

/* ---------- <tune-desk> ---------- */

const Base = globalThis.HTMLElement ?? class {};
class TuneDesk extends Base {
  connectedCallback() {
    if (this.setting) return;
    this.setting = { ...FIRST, changes: {} };
    // The flow listens to this element's own events, not to those of the fields inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.fields = [];
    const slide = (field, label, max, step) => {
      const name = el('span');
      const box = el('input', { type: 'range', min: 0, max, step, oninput: () => { this.setting.changes[field] = Number(box.value); this.changed(); } });
      this.fields.push((job) => { box.value = String(job[field]); name.textContent = `${label}: ${job[field].toLocaleString('en-US')}`; });
      return el('label', {}, name, box);
    };
    const check = (label, read, write) => {
      const box = el('input', { type: 'checkbox', onchange: () => { write(box.checked); this.changed(); } });
      this.fields.push((job) => { box.checked = read(job); });
      return el('label', { class: 'td-check' }, box, label);
    };
    const pick = el('select', { onchange: () => { this.setting = { job: pick.value, cached: this.setting.cached, changes: {} }; this.changed(); } },
      ...Object.entries(JOBS).map(([value, { label }]) => el('option', { value }, label)));
    pick.value = this.setting.job;
    this.bars = el('div');
    this.verdict = el('p', { class: 'td-out', role: 'status' });
    this.append(el('div', { class: 'td-set' },
      el('label', {}, 'The job', pick),
      slide('facts', 'Failures repaired by the facts', 25, 1),
      slide('examples', 'Failures repaired by examples', 25, 1),
      slide('neither', 'Failures repaired by neither', 25, 1),
      slide('rows', 'Good rows to train on', 4000, 20),
      slide('calls', 'Requests a month', 600000, 100),
      check('Someone owns the next round', (job) => job.owner, (v) => { this.setting.changes.owner = v; }),
      check('The fixed part of the prompt is cached', () => this.setting.cached, (v) => { this.setting.cached = v; })), this.bars, this.verdict);
    this.draw();
  }

  get value() { return this.setting ? JSON.stringify(this.setting) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { job, cached } = setup(this.setting);
    this.fields.forEach((f) => f(job));
    const row = (name, value, most, shown, on) => el('div', { class: 'td-row' }, el('span', {}, name),
      el('span', { class: 'td-track' }, el('span', { class: `td-bar${on ? ' on' : ''}`, style: `width:${most ? (100 * value) / most : 0}%` })), el('span', {}, shown));
    const lever = failed(job) ? leverOf(job) : '';
    const most = Math.max(job.facts, job.examples, job.neither);
    const bill = monthlyBill(job, cached);
    const top = Math.max(bill, job.run);
    this.bars.replaceChildren(
      el('p', { class: 'td-name' }, `What repaired the ${failed(job)} failures`),
      row('the right facts', job.facts, most, String(job.facts), lever === 'facts'),
      row('solved examples', job.examples, most, String(job.examples), lever === 'examples'),
      row('neither', job.neither, most, String(job.neither), lever === 'neither'),
      el('p', { class: 'td-name' }, 'Dollars a month, at our example prices'),
      row('the prompt now', bill, top, money(bill)),
      row('a tuned model', job.run, top, money(job.run)));
    const list = gates(job, cached);
    const last = list.at(-1);
    this.verdict.replaceChildren('The checklist says: ', el('strong', {}, decide(job, cached)), `. ${last.stop ? 'Stopped' : 'Passed'} at question ${list.length} of 6. ${last.q} ${last.text[0].toUpperCase()}${last.text.slice(1)}.`);
  }
}

/* ---------- flow: tune-checklist ---------- */

const ALL = ['test set', 'failures', 'repair', 'rows', 'owner', 'bill'];

export function tuneChecklist(input) {
  const state = input ? JSON.parse(input) : { ...FIRST, changes: {} };
  const { job, cached } = setup(state);
  const list = gates(job, cached);
  const draw = (upto, end) => (layer, api) => {
    const w = api.narrow ? 340 : 440;
    ALL.forEach((name, i) => {
      const g = list[i];
      const seen = i <= upto && g;
      const y = 10 + i * 46;
      api.box(`g${i}`, 10, y, api.narrow ? 110 : 130, 36, name, { size: 14, on: i === upto && !end, dim: !seen, k: seen ? name : null });
      if (seen) {
        api.text(`t${i}`, api.narrow ? 132 : 160, y + 23, g.text, { size: 14 });
        api.text(`m${i}`, w - 6, y + 23, g.stop ? 'stop' : 'go on', { size: 14, anchor: 'end', muted: !g.stop, on: g.stop });
      }
    });
    if (end) api.box('end', 10, 292, w, 42, decide(job, cached), { on: true, size: 15, k: 'verdict' });
  };
  const whys = {
    'test set': 'Without one, nobody can say whether a change helped.',
    failures: 'Work starts from questions that fail, not from a tool.',
    repair: 'Each failure was run again with the facts, then with solved examples too.',
    rows: 'The 1,000 is our house rule for this checklist, not a law.',
    owner: 'The base model will be replaced, and then the tuning is done again.',
    bill: `Now ${money(monthlyBill(job, cached))} a month. Tuned ${money(job.run)} a month, after ${money(job.one_off)} once.`,
  };
  const steps = list.map((g, i) => {
    const step = { caption: `${i + 1}. ${g.q}`, why: whys[g.name], render: draw(i, false), data: { [g.name]: g.data } };
    if (g.name === 'repair') {
      const names = { facts: 'the right facts', examples: 'solved examples', neither: 'neither' };
      step.ask = { q: `Facts repaired ${job.facts}, examples ${job.examples}, neither ${job.neither}. Which group decides?`, choices: Object.values(names), accept: names[leverOf(job)], reveal: 'The largest group. A tie goes to the cheaper repair.' };
    }
    return step;
  });
  steps.push({ caption: `The answer: ${decide(job, cached)}.`, why: 'It names the next thing to do. It does not promise that it will work.', render: draw(list.length - 1, true), data: { verdict: decide(job, cached) } });
  return { height: 345, steps };
}

if (globalThis.document) {
  if (!document.getElementById('tune-desk-css')) document.head.append(el('style', { id: 'tune-desk-css' }, CSS));
  if (!customElements.get('tune-desk')) customElements.define('tune-desk', TuneDesk);
  window.LA.flows.register('tune-checklist', tuneChecklist);
}
