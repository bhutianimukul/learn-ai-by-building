// "Versioning prompts and models" lesson: the <release-lab> and the flow "answer-to-change".
// The logic below is a port of twenty_days in code/_lib/releases.py. If that file changes, change this copy too.
// It is a SIMULATION: the model is a stand-in, a rule with chances we invented, and the model names are invented.

/* ---------- logic, as in releases.py ---------- */

const [HOUR, DAY] = [60, 1440];
const REROUTE_AT = 14 * DAY;
const STAGES = [[0, 10], [4 * HOUR, 50], [24 * HOUR, 100]];
const START = { prompt: 'p1', model: 'vendor-m-1', max_tokens: 400 };
const CHANGES = [
  { at: 7 * DAY + 10 * HOUR, by: 'cost team', why: 'shorter replies cost less', change: { max_tokens: 150 } },
  { at: 11 * DAY + 10 * HOUR, by: 'support team', why: 'ask for the order number first', change: { prompt: 'p2' } },
  { at: 16 * DAY + 10 * HOUR, by: 'support team', why: 'answers got worse, so undo the prompt', change: { prompt: 'p1' } },
];

function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const two = (n) => String(n).padStart(2, '0');
const when = (m) => `${Math.floor(m / DAY) + 1} Dec ${two(Math.floor((m % DAY) / 60))}:${two(m % 60)}`;

function addRelease(log, at, by, why, change) {
  const before = log.length ? log.at(-1).config : {};
  const changed = Object.fromEntries(Object.entries(change).filter(([k, v]) => before[k] !== v).map(([k, v]) => [k, [before[k] ?? null, v]]));
  log.push({ id: `r${log.length + 1}`, at, by, why, changed, config: { ...before, ...change } });
}
function buildLog() {
  const log = [];
  addRelease(log, -DAY, 'launch', 'first version', START);
  for (const c of CHANGES) addRelease(log, c.at, c.by, c.why, c.change);
  return log;
}
const shareWith = (release, now) => Math.max(0, ...STAGES.filter(([after]) => now >= release.at + after).map(([, share]) => share));
const releaseFor = (log, user, now) => [...log].reverse().find((r) => user < shareWith(r, now)) ?? log[0];

function standIn(request, prompt, now, luck) {
  const answered = request.model === 'vendor-m-1' && now >= REROUTE_AT ? 'vendor-m-2' : request.model;
  const chance = 88 - (request.max_tokens <= 150 ? 10 : 0) + (prompt === 'p2' ? 6 : 0) - (answered === 'vendor-m-2' ? 18 : 0);
  return { model: answered, right: luck * 100 < chance };
}
function twentyDays(seed = 12) {
  const [log, draw, answers] = [buildLog(), rng(seed), []];
  for (let i = 0; i < (20 * DAY) / 10; i++) {
    const [at, user] = [i * 10, Math.floor(draw() * 100)];
    const release = releaseFor(log, user, at);
    const request = { model: release.config.model, max_tokens: release.config.max_tokens };
    const reply = standIn(request, release.config.prompt, at, draw());
    answers.push({ at, user, right: reply.right,
      receipt: { release: release.id, prompt: release.config.prompt, asked: request.model, answered: reply.model, settings: { max_tokens: request.max_tokens } } });
  }
  return { log, answers };
}
const byTime = (log, now) => log.filter((r) => r.at <= now).at(-1);

/* ---------- page ---------- */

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
const { log: LOG, answers: ANSWERS } = twentyDays();
const at = (day, hour) => ((day - 1) * DAY + hour * HOUR) / 10;
// During the rollout of r3, the first answer that still came from r2.
const ROLLOUT = ANSWERS.findIndex((a) => a.at > LOG[2].at + HOUR && a.receipt.release !== byTime(LOG, a.at).id);
const PLACES = [['a quiet day', at(5, 12)], ['during a rollout', ROLLOUT], ['16 December', at(16, 9)], ['19 December', at(19, 9)]];
const CARRIES = { time: 'only the time', release: 'the release id', full: 'the whole receipt' };
const FIELDS = [['release', 'Release'], ['prompt', 'Prompt'], ['asked', 'Model we asked for'], ['answered', 'Model that answered'], ['max_tokens', 'Reply cap (tokens)']];

const DAILY = Array.from({ length: 20 }, (_, d) => {
  const day = ANSWERS.slice(d * 144, (d + 1) * 144);
  return Math.round((100 * day.filter((a) => a.right).length) / day.length);
});

/** What can be said about one answer, field by field. A list with one value is knowledge, a longer one is a guess. */
function known(answer, carries) {
  const { receipt } = answer;
  const from = (rs) => ({ release: rs.map((r) => r.id), prompt: rs.map((r) => r.config.prompt), asked: rs.map((r) => r.config.model), max_tokens: rs.map((r) => r.config.max_tokens) });
  let out;
  if (carries === 'time') {
    const newest = byTime(LOG, answer.at);
    const older = LOG[LOG.indexOf(newest) - 1];
    out = from(shareWith(newest, answer.at) < 100 && older ? [older, newest] : [newest]);
  } else out = from([LOG.find((r) => r.id === receipt.release)]);
  out.answered = carries === 'full' ? [receipt.answered] : [];
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, [...new Set(v)]]));
}

const CSS = `
.part > release-lab { max-width: var(--wide); clear: right; }
release-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
release-lab p { margin: 0; }
release-lab section { padding: var(--box); }
release-lab section + section { border-top: 1px solid var(--line); }
release-lab .vl-controls { display: grid; gap: 1.1rem; }
release-lab .vl-label { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: .9375rem; }
release-lab .vl-label output { font-weight: 600; font-variant-numeric: tabular-nums; }
release-lab .vl-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
release-lab .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
release-lab input[type=range] { width: 100%; min-height: 2rem; }
release-lab .vl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
release-lab .vl-bars { display: flex; align-items: flex-end; height: 7rem; margin-top: .75rem; border-bottom: 1px solid var(--line); }
release-lab .vl-bars i { flex: 1; min-width: 0; margin-right: 2px; background: var(--muted); opacity: .55; }
release-lab .vl-bars i.on { background: var(--accent); opacity: 1; }
release-lab .vl-marks { position: relative; height: 1.6rem; font: 400 .8125rem/1.6rem var(--mono); }
release-lab .vl-marks span { position: absolute; border-left: 2px solid var(--text); padding-left: .25rem; }
release-lab dl { margin: 0; }
release-lab dl > div { display: grid; grid-template-columns: 13rem minmax(0, 1fr); gap: 0 1rem; padding: .45rem 0; border-bottom: 1px solid var(--line); }
release-lab dt { color: var(--muted); font-size: .9375rem; }
release-lab dd { margin: 0; font: 400 .9375rem/1.5 var(--mono); overflow-wrap: anywhere; }
release-lab dd.guess { color: var(--bad); }
release-lab .vl-say { margin-top: 1rem; line-height: 1.6; }
@container (max-width: 480px) { release-lab dl > div { grid-template-columns: minmax(0, 1fr); } }
.fb.vl-new { stroke: var(--bad); } .ft.vl-new { fill: var(--bad); }`;
if (!document.getElementById('release-lab-css')) document.head.append(h('style', { id: 'release-lab-css' }, CSS));

class ReleaseLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { pick: PLACES[1][1], carries: 'time' };
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const id = `vl-${Math.random().toString(36).slice(2, 8)}`;
    const out = h('output', { for: id });
    const range = h('input', { id, type: 'range', min: 0, max: ANSWERS.length - 1, step: 1, oninput: () => { this.state.pick = Number(range.value); this.changed(); } });
    this.syncs.push(() => {
      const text = when(ANSWERS[this.state.pick].at);
      range.value = this.state.pick;
      range.setAttribute('aria-valuetext', text);
      out.textContent = text;
    });
    const group = (field, label, options) => h('div', {},
      h('span', { class: 'vl-label' }, label),
      h('div', { class: 'vl-buttons', role: 'group', 'aria-label': label }, ...options.map(([text, value]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(this.state[field] === value)));
        return b;
      })));
    this.bars = h('div', { class: 'vl-bars', role: 'img', 'aria-label': `Right answers in 100, per day from 1 to 20 December: ${DAILY.join(', ')}.` }, ...DAILY.map((v) => h('i', { style: `height:${v}%` })));
    const marks = h('div', { class: 'vl-marks', 'aria-hidden': 'true' }, ...LOG.map((r) => h('span', { style: `left:${(Math.max(0, r.at) / (20 * DAY)) * 100}%` }, r.id)));
    this.cells = Object.fromEntries(FIELDS.map(([key]) => [key, h('dd')]));
    this.say = h('p', { class: 'vl-say', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'The 20 days' },
        h('p', { class: 'vl-note' }, 'Simulated. Each bar is a day, 1 to 20 December: how many of its 144 answers were right. Below: when each release started.'),
        this.bars, marks),
      h('section', { 'aria-label': 'The question' },
        h('div', { class: 'vl-controls' },
          group('pick', 'A customer asks about one answer. When was it?', PLACES),
          h('div', {}, h('label', { class: 'vl-label', for: id }, h('span', {}, 'Or pick any answer'), out), range),
          group('carries', 'What was stored beside each answer?', Object.entries(CARRIES).map(([v, t]) => [t, v])))),
      h('section', { 'aria-label': 'What you can say' },
        h('dl', {}, ...FIELDS.map(([key, label]) => h('div', {}, h('dt', {}, label), this.cells[key]))),
        this.say));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((f) => f());
    const answer = ANSWERS[this.state.pick];
    const facts = known(answer, this.state.carries);
    [...this.bars.children].forEach((bar, d) => bar.classList.toggle('on', d === Math.floor(answer.at / DAY)));
    for (const [key] of FIELDS) {
      const values = facts[key];
      this.cells[key].textContent = values.length ? values.join(' or ') : 'not known';
      this.cells[key].classList.toggle('guess', values.length !== 1);
    }
    const { receipt } = answer;
    const guess = facts.release.length > 1;
    const moved = receipt.asked !== receipt.answered;
    this.say.textContent = this.state.carries === 'full'
      ? (moved ? 'Everything is known. The vendor answered with another model than the one you asked for.' : 'Everything is known, and nothing is a guess.')
      : guess ? `A rollout was running, so two releases were live. The release that really answered is in the receipt: choose “${CARRIES.release}”.`
        : this.state.carries === 'time' ? 'One release was live, so the time is enough to name it. Which model answered is an assumption.'
          : 'The release is certain. Which model answered is still an assumption.';
  }
}

/* ---------- flow: answer-to-change ---------- */

function answerToChange(input) {
  const pick = input ? JSON.parse(input).pick : PLACES[1][1];
  const [good, bad] = [ANSWERS[0], ANSWERS[pick]];
  const flat = ({ receipt: r }) => ({ prompt: r.prompt, asked: r.asked, answered: r.answered, 'reply cap': String(r.settings.max_tokens) });
  const [a, b] = [flat(good), flat(bad)];
  const keys = Object.keys(a);
  const differ = keys.filter((k) => a[k] !== b[k]);
  const nr = (r) => Number(r.slice(1));
  const between = LOG.filter((r) => nr(r.id) > nr(good.receipt.release) && nr(r.id) <= nr(bad.receipt.release));
  const vendor = a.asked === b.asked && a.answered !== b.answered;

  /** Two receipts side by side, and the list of releases under them. */
  const draw = ({ right, marked, releases, vendorOn }) => (layer, api) => {
    const [xa, xb, w, top, gap] = api.narrow ? [8, 184, 168, 62, 62] : [170, 440, 250, 44, 48];
    api.text('ha', xa, 18, api.narrow ? '1 Dec' : 'an answer on 1 Dec', { muted: true });
    if (right) api.text('hb', xb, 18, api.narrow ? when(bad.at) : `the answer of ${when(bad.at)}`, { muted: true });
    keys.forEach((k, i) => {
      const y = top + i * gap;
      if (api.narrow) api.text(`l-${i}`, xa, y - 6, k, { muted: true, size: 13 });
      else api.text(`l-${i}`, 14, y + 22, k, { muted: true });
      const isNew = marked && a[k] !== b[k];
      api.box(`a-${i}`, xa, y, w, 34, a[k], { k: null, size: 14 });
      if (right) api.box(`b-${i}`, xb, y, w, 34, b[k], { k: 'receipt', size: 14, cls: isNew ? 'vl-new' : '' });
    });
    if (!releases) return;
    const y = top + keys.length * gap + 14;
    LOG.forEach((r, i) => {
      const bw = api.narrow ? 80 : 120;
      api.box(`r-${i}`, (api.narrow ? 8 : 170) + i * (bw + 8), y, bw, 40, r.id, { on: between.includes(r), dim: !between.includes(r), k: between.includes(r) ? 'releases' : null });
    });
    if (vendorOn) api.text('vendor', api.narrow ? 8 : 170, y + 66, 'and the vendor changed the model', { cls: 'vl-new' });
  };
  const rows = between.map((r) => ({ id: r.id, at: when(r.at), by: r.by, why: r.why, changed: r.changed }));
  const verdict = !between.length && !vendor ? 'Nothing you control has changed. Look at the question itself, and at the vendor’s serving system.'
    : `${between.length ? `Suspects: ${between.map((r) => r.id).join(', ')}` : 'No release of yours'}${vendor ? ', and one change that nobody on your side made.' : '. The model that answered is the one you asked for.'}`;
  return {
    height: 330,
    steps: [
      { caption: `Somebody asks about the answer of ${when(bad.at)}. Start from one that was right.`, why: 'The stored receipt of an answer on 1 December.', render: draw({}), data: { receipt: good.receipt } },
      { caption: 'Read the receipt of the answer they asked about.', why: 'Nothing here is looked up by time. It was written when the answer was.', render: draw({ right: true }), data: { receipt: bad.receipt } },
      { caption: differ.length ? `Different: ${differ.join(', ')}.` : 'All four fields are the same.', render: draw({ right: true, marked: true }), data: { receipt: bad.receipt, different: differ },
        ask: { q: 'Compare the two receipts. How many of the four fields differ?', kind: 'number', accept: differ.length, reveal: differ.length ? `${differ.join(', ')}.` : 'None. The same configuration gave both answers.' } },
      { caption: between.length ? `Releases since then: ${between.map((r) => r.id).join(', ')}. Each row names a person and a reason.` : 'No release lies between the two answers.', render: draw({ right: true, marked: true, releases: true }), data: { receipt: bad.receipt, releases: rows } },
      { caption: verdict, why: vendor ? 'The model we asked for is the same, and the model that answered is not.' : '', render: draw({ right: true, marked: true, releases: true, vendorOn: vendor }), data: { receipt: bad.receipt, releases: rows, vendor_changed_the_model: vendor } },
    ],
  };
}

if (!customElements.get('release-lab')) customElements.define('release-lab', ReleaseLab);
window.LA.flows.register('answer-to-change', answerToChange);
