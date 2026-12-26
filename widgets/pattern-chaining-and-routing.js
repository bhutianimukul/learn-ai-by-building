// "Patterns 1: chaining and routing" lesson: <chain-desk> and the flow "chain-run".
// The incidents, the stand-in, the gates and the bill are copied from code/_lib/prompt_chain.py. If that file changes,
// change this copy too. The model is a STAND-IN made of rules. Everything is computed from the notes in the box.

/* ---------- the logic, as in prompt_chain.py ---------- */

const INCIDENTS = {
  checkout: '14:02 checkout returns errors for card payments\n14:09 a full disk stops new orders from being saved\n14:31 disk cleared, orders are saved again\n14:40 resolved, error rate back to normal',
  search: '09:15 search answers slowly\n09:22 a new index build uses all the memory\n09:48 build stopped, watching the numbers',
  exports: '21:05 exports do not arrive\n21:11 the queue is stuck on worker-eu-07\n21:30 resolved, the queue is moving again',
  unknown: '11:20 customers report errors\n11:26 nobody can say which page\n11:50 resolved without our help',
};
const PRODUCTS = ['checkout', 'search', 'exports', 'login'];
const PROMPTS = {
  facts: 'Read the notes of an incident. Reply with JSON only, with the keys service, start, end and cause. Use null for end while the incident is not resolved.',
  update: 'Write a status update for customers from these facts. Two or three short sentences. Do not name internal machines.',
  headline: 'Write a headline for the status page from this update. At most 80 characters.',
};
const STEP_NAMES = ['facts', 'update', 'headline'];
const FIRST = 0.5;
const SPEED = 100;
const REFUSED = '\n\nYour last reply was refused:\n';
const FIX = '\nFix this: ';

const length = (s) => [...s].length;
const tokens = (s) => Math.ceil(length(s) / 4);
/** json.dumps of a flat object. */
const dumps = (o) => `{${Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(', ')}}`;

function writeFacts(notes, complaint) {
  const lines = [...notes.matchAll(/^([0-9]{2}:[0-9]{2}) ([^\n]*)$/gm)];
  return dumps({
    service: PRODUCTS.find((p) => notes.toLowerCase().includes(p)) ?? null,
    start: lines.length ? lines[0][1] : null,
    end: lines.length > 1 && !complaint.includes('end:') ? lines.at(-1)[1] : null,
    cause: lines.length > 1 ? lines[1][2] : null,
  });
}
function writeUpdate(facts, complaint) {
  const f = JSON.parse(facts);
  const service = f.service || 'our service';
  let { cause } = f;
  if (cause && complaint.includes('internal name')) cause = cause.replace(/(?: (?:on|in|at|of))? [a-z]+(?:-[a-z]+)*-[0-9]+\b/g, '');
  // Python writes a missing start as None. So does this copy.
  const start = f.start ?? 'None';
  return [f.end ? `From ${start} to ${f.end} ${service} had problems.` : `Since ${start} ${service} has had problems.`,
    ...(cause ? [`Cause: ${cause}.`] : []), f.end ? 'It is fixed.' : 'We are still working on it.'].join(' ');
}
const writeHeadline = (update) => update.split('. ')[0] + (update.includes('It is fixed.') ? '. Fixed.' : '. Not fixed yet.');
const WRITERS = { facts: writeFacts, update: writeUpdate, headline: writeHeadline };

const GATES = {
  facts(notes, reply) {
    const facts = JSON.parse(reply);
    const found = ['service', 'start'].filter((k) => !facts[k]).map((k) => `${k} is missing`);
    if (facts.end && !notes.split('\n').some((l) => l.startsWith(facts.end) && l.includes('resolved'))) found.push(`end: no line of the notes says resolved at ${facts.end}`);
    return found;
  },
  update: (facts, reply) => (reply.match(/\b[a-z]+(?:-[a-z]+)*-[0-9]+\b/g) ?? []).map((name) => `internal name ${name}: customers must not see it`),
  headline: (update, reply) => (length(reply) > 80 ? [`${length(reply)} characters, at most 80 allowed`] : []),
};

/** The whole run: every call with its reply, its gate's problems and its bill. `done` is null when the chain stopped. */
function runChain(notes, gatesOn) {
  const calls = [];
  const done = {};
  let text = notes;
  for (const step of STEP_NAMES) {
    let ask = text;
    let passed = false;
    for (let attempt = 1; attempt <= 2 && !passed; attempt += 1) {
      const cut = ask.indexOf(REFUSED);
      const rest = cut < 0 ? '' : ask.slice(cut + REFUSED.length);
      const at = rest.indexOf(FIX);
      const reply = WRITERS[step](cut < 0 ? ask : ask.slice(0, cut), at < 0 ? '' : rest.slice(at + FIX.length));
      const problems = gatesOn ? GATES[step](text, reply) : [];
      calls.push({ step, attempt, reply, problems, input: tokens(PROMPTS[step]) + tokens(ask), output: tokens(reply) });
      passed = !problems.length;
      if (passed) { done[step] = reply; text = reply; } else ask = text + REFUSED + reply + FIX + problems.join('; ');
    }
    if (!passed) return { calls, done: null, stopped: step };
  }
  return { calls, done, stopped: null };
}
function bill(calls) {
  const sum = (k) => calls.reduce((n, c) => n + c[k], 0);
  return { calls: calls.length, input: sum('input'), output: sum('output'), seconds: calls.length * FIRST + sum('output') / SPEED };
}
function onePrompt(notes, texts) {
  return bill([{ input: tokens(STEP_NAMES.map((s) => PROMPTS[s]).join(' ')) + tokens(notes), output: tokens(texts.join('\n')) }]);
}

/* ---------- <chain-desk> ---------- */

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

const CSS = `
.part > chain-desk { max-width: var(--wide); clear: right; }
chain-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
chain-desk section { padding: var(--box); }
chain-desk section + section { border-top: 1px solid var(--line); }
chain-desk :is(p, ol) { margin: 0; }
chain-desk .cd-row { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; }
chain-desk .cd-label { display: block; margin: .9rem 0 .3rem; color: var(--muted); font-size: .875rem; }
chain-desk .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
chain-desk textarea { width: 100%; min-height: 7rem; margin: 0; font: 400 .875rem/1.55 var(--mono); }
chain-desk .cd-run { margin-top: 1rem; justify-content: space-between; gap: .8rem 1.5rem; }
chain-desk .cd-run label { display: flex; align-items: center; gap: .5rem; min-height: 2.75rem; cursor: pointer; }
chain-desk .cd-calls { padding: 0; list-style: none; }
chain-desk .cd-calls li { display: grid; grid-template-columns: 8.5rem minmax(0, 1fr); gap: .2rem 1rem; margin: 0; padding: .8rem 0; border-top: 1px solid var(--line); }
chain-desk .cd-calls li:first-child { border-top: 0; padding-top: 0; }
chain-desk .cd-name { font-weight: 600; }
chain-desk .cd-small { color: var(--muted); font-size: .875rem; line-height: 1.5; }
chain-desk .cd-reply { font: 400 .875rem/1.55 var(--mono); overflow-wrap: anywhere; }
chain-desk .cd-end { font-weight: 600; }
chain-desk .cd-bill { margin-top: .5rem; line-height: 1.6; }
chain-desk .ok { color: var(--ok); }
chain-desk .bad { color: var(--bad); }
@container (max-width: 560px) { chain-desk .cd-calls li { grid-template-columns: minmax(0, 1fr); } }
.fb.cd-err { stroke: var(--bad); } .ft.cd-err { fill: var(--bad); } .ft.cd-ok { fill: var(--ok); } .fa.cd-err { stroke: var(--bad); }`;

const billText = (b) => `${b.calls} ${b.calls === 1 ? 'call' : 'calls'}, ${b.input} tokens in, ${b.output} out, ${b.seconds.toFixed(2)} s`;

class ChainDesk extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('chain-desk-css')) document.head.append(h('style', { id: 'chain-desk-css' }, CSS));
    this.state = { notes: INCIDENTS.search, gates: true, ran: false };
    const key = `cd-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.presets = Object.keys(INCIDENTS).map((name) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.area.value = INCIDENTS[name]; this.update({ notes: INCIDENTS[name], ran: false }); } }, name);
      b.dataset.name = name;
      return b;
    });
    this.area = h('textarea', { id: `${key}-notes`, spellcheck: 'false', rows: 5, oninput: () => this.update({ notes: this.area.value, ran: false }) });
    this.area.value = this.state.notes;
    this.box = h('input', { type: 'checkbox', checked: true, onchange: () => this.update({ gates: this.box.checked }) });
    this.verdict = h('p', { class: 'cd-end', role: 'status' });
    this.list = h('ol', { class: 'cd-calls' });
    this.costs = h('div', { class: 'cd-bill' });
    this.out = h('div', {}, this.list, this.costs);
    this.append(
      h('section', { 'aria-label': 'Notes' },
        h('div', { class: 'cd-row', role: 'group', 'aria-label': 'Incident' }, ...this.presets),
        h('label', { class: 'cd-label', for: this.area.id }, 'Notes of the engineer on call. You can edit them.'),
        this.area,
        h('div', { class: 'cd-row cd-run' },
          h('label', {}, this.box, 'Gates on'),
          h('button', { type: 'button', class: 'btn primary', onclick: () => this.update({ ran: true }) }, 'Run the chain'))),
      h('section', { 'aria-label': 'The run' }, this.verdict, this.out));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  update(patch) {
    Object.assign(this.state, patch);
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { notes, gates, ran } = this.state;
    this.presets.forEach((b) => b.setAttribute('aria-pressed', String(INCIDENTS[b.dataset.name] === notes)));
    this.out.hidden = !ran;
    this.verdict.className = 'cd-end';
    if (!ran) { this.verdict.textContent = 'Not run yet.'; return; }
    const { calls, done, stopped } = runChain(notes, gates);
    this.verdict.textContent = done ? `Published: ${done.headline}` : `Stopped at ${stopped}. Nothing is published. A person has to look.`;
    if (!done) this.verdict.classList.add('bad');
    this.list.replaceChildren(...calls.map((c) => h('li', {},
      h('div', {}, h('div', { class: 'cd-name' }, c.step), h('div', { class: 'cd-small' }, c.attempt === 2 ? 'second try' : `${c.input} in, ${c.output} out`), c.attempt === 2 ? h('div', { class: 'cd-small' }, `${c.input} in, ${c.output} out`) : null),
      h('div', {}, h('div', { class: 'cd-reply' }, c.reply),
        !gates ? h('div', { class: 'cd-small' }, 'no gate')
          : c.problems.length ? h('div', { class: 'bad' }, `✗ refused: ${c.problems.join('; ')}`) : h('div', { class: 'ok' }, '✓ the gate lets it pass')))));
    this.costs.replaceChildren(h('p', {}, `This run: ${billText(bill(calls))}`),
      ...(done ? [h('p', { class: 'cd-small' }, `One prompt for all three texts: ${billText(onePrompt(notes, Object.values(done)))}`)] : []));
    this.list.style.marginTop = '1rem';
  }
}

/* ---------- flow: chain-run ---------- */

/** Lines of at most `width` characters, broken at spaces, at most `most` of them. */
function wrap(text, width, most) {
  const out = [''];
  for (const word of text.split(' ')) {
    const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
    if (next.length <= width || !out.at(-1)) out[out.length - 1] = next; else out.push(word);
  }
  const kept = out.slice(0, most).map((s) => (s.length > width ? `${s.slice(0, width - 1)}…` : s));
  if (out.length > most) kept[most - 1] = `${kept[most - 1].slice(0, width - 1)}…`;
  return kept;
}

function chainRun(input) {
  const state = input ? JSON.parse(input) : null;
  if (!state?.ran) throw Object.assign(new Error('Press Run the chain above first.'), { notReady: true });
  const { calls, done, stopped } = runChain(state.notes, state.gates);
  const names = ['notes', ...STEP_NAMES];
  /** Four stations. `reached` is how many of them hold a text by now. */
  const seat = (api, i) => (api.narrow ? { x: 10 + i * 87, y: 16, w: 78, h: 44 } : { x: 14 + i * 178, y: 18, w: 142, h: 52 });
  const line = (api, now, reached, bad) => {
    names.forEach((name, i) => {
      const s = seat(api, i);
      api.box(`seat-${name}`, s.x, s.y, s.w, s.h, name, { on: i === now && !bad, dim: i > reached && i !== now, cls: i === now && bad ? 'cd-err' : '', size: api.narrow ? 13 : undefined, k: null });
      if (i) { const p = seat(api, i - 1); api.arrow(`to-${name}`, p.x + p.w + 2, s.y + s.h / 2, s.x - 3, s.y + s.h / 2, { dim: i > reached && i !== now }); }
    });
  };
  const body = (api, key, text, cls = '') => wrap(text, api.narrow ? 40 : 82, api.narrow ? 5 : 3)
    .forEach((t, j) => api.text(`${key}-${j}`, 14, (api.narrow ? 96 : 110) + j * 22, t, { k: key, cls, size: api.narrow ? 14 : 15 }));
  const verdict = (api, text, cls) => wrap(text, api.narrow ? 42 : 84, 3)
    .forEach((t, j) => api.text(`gate-${j}`, 14, (api.narrow ? 224 : 196) + j * 21, t, { k: 'gate', cls, size: api.narrow ? 14 : 15 }));

  const steps = [{ caption: 'The notes go in.', why: 'Only the first call will read them.', data: { notes: state.notes },
    render: (layer, api) => { line(api, 0, 0); state.notes.split('\n').slice(0, 5).forEach((t, j) => api.text(`notes-${j}`, 14, (api.narrow ? 96 : 110) + j * 22, wrap(t, api.narrow ? 42 : 84, 1)[0], { k: 'notes', size: api.narrow ? 14 : 15 })); } }];
  let asked = false;
  calls.forEach((c, n) => {
    const at = names.indexOf(c.step);
    const bad = c.problems.length > 0;
    const next = calls[n + 1];
    const reads = c.attempt === 2 ? 'It reads the same text again, plus the complaint.' : c.step === 'facts' ? 'It reads the notes.' : `It reads the ${names[at - 1]}, not the notes.`;
    const gate = !state.gates ? 'no gate: it goes on as it is' : bad ? `refused: ${c.problems.join('; ')}` : 'the gate lets it pass';
    const step = { caption: `Call ${n + 1}: ${c.step}${c.attempt === 2 ? ', second try' : ''}.`, why: reads, data: { reply: c.reply, gate, tokens: { in: c.input, out: c.output } },
      render: (layer, api) => { line(api, at, at, bad); body(api, 'reply', c.reply); verdict(api, gate, !state.gates ? '' : bad ? 'cd-err' : 'cd-ok'); } };
    if (!asked && n > 0 && calls[n - 1].problems.length) {
      asked = true;
      step.ask = { q: 'The gate refused that reply. What does the next call do?', choices: ['The same step again', 'The next step', 'The chain starts over'], accept: 'The same step again', reveal: 'The same step gets one more try, with the complaint. The steps before it are not paid for again.' };
    }
    steps.push(step);
    if (!next && !done) steps.push({ caption: `Stopped at ${stopped}. Nothing is published.`, why: 'Two tries failed. The later steps are never run.', data: { problems: c.problems },
      render: (layer, api) => { line(api, at, at, true); verdict(api, 'a person has to look', 'cd-err'); } });
  });
  if (done) {
    steps.push({ caption: `Published after ${calls.length} calls.`, why: `One after another: ${bill(calls).seconds.toFixed(2)} seconds with our settings.`, data: { texts: done, bill: bill(calls) },
      render: (layer, api) => { line(api, -1, 3); body(api, 'texts', done.headline); } });
  }
  return { height: 260, steps };
}

if (!customElements.get('chain-desk')) customElements.define('chain-desk', ChainDesk);
window.LA.flows.register('chain-run', chainRun);
