// "Project: the assistant becomes an agent": the <assistant-desk> and the flow "one-run".
// Nothing is ported. Each press runs code/_lib/assistant_agent.py once in the page's own Python. Between two presses the
// run exists only as text in this widget, as it would in a database.

import { getLA } from '../js/py/client.js';

const LIBS = ['handbook', 'bm25', 'cited_runs', 'cite_check', 'approval', 'assistant_agent'];
const MARK = '\u001eDESK';
const WAITS = { agent: 240000, lead: 3600000 }; // invented: 4 minutes for the support agent, an hour for the lead

export const HARNESS = `
if IN["parcels"]:
    PARCELS.clear()
    PARCELS.update(IN["parcels"])
if IN["run"] is None:
    _run = advance(new_run(IN["question"], "support-1"))
else:
    _run = json.loads(IN["run"])
    _asked = next(r for r in waiting_for(_run) if approver(r))
    _by = "lead-1" if IN["role"] == "lead" else "support-1"
    _said = approve_as(_asked, _by, IN["role"]) if IN["verdict"] == "approve" else reject_as(_by, IN["role"], IN["reason"])
    _run = decide(_run, _said, IN["after"])
print("\\x1eDESK" + json.dumps({"run": json.dumps(_run), "seen": public(_run), "spans": _run["spans"], "summary": summary(_run), "parcels": PARCELS}))
`;

const QUESTIONS = [
  ['Extend a code', 'The customer of parcel P-1042 is travelling. Please extend the pickup code.'],
  ['Refund P-2040', 'Parcel P-2040 came late because our locker was broken. Please refund it.'],
  ['Refund P-3077', 'Parcel P-3077 came late because our locker was broken. Please refund it.'],
  ['Refund P-4001', 'Parcel P-4001 came late because our locker was broken. Please refund it.'],
  ['Chat hours', 'Until what time is chat open?'],
  ['A password', 'What is the password of the secrets portal?'],
];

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
/** 900 -> "0.9 s", 240000 -> "4 min", 3600000 -> "60 min" */
export const time = (ms) => (ms < 60000 ? `${(ms / 1000).toFixed(ms < 1000 && ms % 100 ? 2 : 1)} s` : `${Math.round(ms / 60000)} min`);
const euros = (cents) => `${(cents / 100).toFixed(2)} euros`;
const ROLE = { agent: 'support agent', lead: 'support lead' };

/* ---------- <assistant-desk> ---------- */

const CSS = `
.part > assistant-desk { max-width: var(--wide); clear: right; }
assistant-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
assistant-desk section { padding: var(--box); min-width: 0; }
assistant-desk section + section { border-top: 1px solid var(--line); }
assistant-desk p { margin: 0; }
assistant-desk .as-label, assistant-desk label { display: block; margin: 0 0 .4rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
assistant-desk .as-row { display: flex; flex-wrap: wrap; gap: .5rem; }
assistant-desk .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
assistant-desk .as-ask { margin-top: .9rem; line-height: 1.55; }
assistant-desk .as-status { font-weight: 600; line-height: 1.6; overflow-wrap: anywhere; }
assistant-desk .as-card { max-width: 34rem; margin-top: 1rem; padding: 1rem 1.1rem; border: 1px solid var(--control); border-radius: 8px; background: var(--bg); }
assistant-desk .as-card > * + * { margin-top: .9rem; }
assistant-desk .as-card pre { margin-bottom: 0; padding: 0; border: 0; background: none; font: 400 .9375rem/1.6 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
assistant-desk input[type=text] { width: 100%; }
assistant-desk table { width: 100%; margin: .5rem 0 0; border-collapse: collapse; font-size: .875rem; }
assistant-desk td { padding: .35rem .6rem .35rem 0; border-top: 1px solid var(--line); vertical-align: top; overflow-wrap: anywhere; }
assistant-desk td:last-child { padding-right: 0; text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
assistant-desk .as-soft { color: var(--muted); font-size: .875rem; line-height: 1.55; }
assistant-desk .ok { color: var(--ok); } assistant-desk .bad { color: var(--bad); } assistant-desk .wait { color: var(--accent); }
.ft.as-err { fill: var(--bad); } .ft.as-good { fill: var(--ok); }`;

class AssistantDesk extends HTMLElement {
  connectedCallback() {
    if (this.picks) return;
    if (!document.getElementById('assistant-desk-css')) document.head.append(h('style', { id: 'assistant-desk-css' }, CSS));
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.pick = 0;
    this.saved = null;
    this.busy = false;
    this.picks = QUESTIONS.map(([short], i) => h('button', { type: 'button', class: 'btn', 'aria-pressed': String(i === 0), onclick: () => this.choose(i) }, short));
    this.asking = h('p', { class: 'as-ask' }, QUESTIONS[0][1]);
    this.go = h('button', { type: 'button', class: 'btn btn-primary', onclick: () => this.step({ run: null, question: QUESTIONS[this.pick][1] }) }, 'Send');
    this.status = h('p', { class: 'as-status', role: 'status', tabindex: '-1' }, 'Nothing has been sent.');
    this.shown = h('pre');
    this.needs = h('p', { class: 'as-soft' });
    this.uid = `as-${Math.random().toString(36).slice(2, 8)}`;
    this.reason = h('input', { type: 'text', id: `${this.uid}-r`, autocomplete: 'off' });
    this.acts = [['Approve as support agent', 'approve', 'agent'], ['Approve as support lead', 'approve', 'lead'], ['Reject', 'reject', 'agent']]
      .map(([text, verdict, role]) => h('button', { type: 'button', class: 'btn', onclick: () => this.step({ run: this.saved.run, verdict, role, reason: this.reason.value.trim(), after: WAITS[role] }) }, text));
    this.card = h('div', { class: 'as-card', hidden: '' }, this.needs, this.shown,
      h('div', {}, h('label', { for: this.reason.id }, 'Reason, if you reject'), this.reason), h('div', { class: 'as-row' }, ...this.acts));
    this.rows = h('tbody');
    this.total = h('p', { class: 'as-soft', style: 'margin-top:.8rem' });
    this.tracebox = h('section', { 'aria-label': 'The trace of this run', hidden: '' }, h('span', { class: 'as-label' }, 'The trace, saved with the run'), h('table', {}, this.rows), this.total);
    this.append(h('section', { 'aria-label': 'The message' }, h('span', { class: 'as-label' }, 'A support agent writes'), h('div', { class: 'as-row' }, ...this.picks), this.asking,
      h('div', { class: 'as-row', style: 'margin-top:1rem' }, this.go)), h('section', { 'aria-label': 'What happens' }, this.status, this.card), this.tracebox);
  }

  choose(i) {
    if (this.busy) return;
    this.pick = i;
    this.saved = null;
    this.reason.value = '';
    this.picks.forEach((b, n) => b.setAttribute('aria-pressed', String(n === i)));
    this.asking.textContent = QUESTIONS[i][1];
    this.status.textContent = 'Nothing has been sent.';
    this.card.hidden = true;
    this.tracebox.hidden = true;
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  lock(on) {
    this.busy = on;
    [this.go, ...this.acts, ...this.picks].forEach((b) => { b.disabled = on; });
  }

  /** One HTTP request to the service, if this were one: load the saved text, do one thing, save the text. */
  async step(what) {
    if (this.busy) return;
    this.lock(true);
    const fromCard = this.card.contains(document.activeElement);
    this.status.textContent = 'Starting Python…';
    try {
      const LA = await getLA();
      this.libs ??= await Promise.all(LIBS.map(async (name) => {
        const answer = await fetch(new URL(`../code/_lib/${name}.py`, import.meta.url));
        if (!answer.ok) throw new Error(`${name}.py could not be loaded, status ${answer.status}`);
        return { label: `supplied ${name}.py`, code: await answer.text() };
      }));
      const input = { question: '', verdict: '', role: '', reason: '', after: 0, parcels: what.run ? this.saved.parcels : null, ...what };
      const result = await LA.py.run(HARNESS, {
        setup: [...this.libs, { label: 'your choice', code: `import json\nIN = json.loads(${JSON.stringify(JSON.stringify(input))})` }],
        onStatus: (s) => { this.status.textContent = s === 'Running…' ? 'Working…' : s; },
      });
      const json = result.stdout?.split(MARK)[1];
      if (!json) throw new Error(result.error?.message || 'Python gave no answer');
      this.saved = JSON.parse(json);
    } catch (error) {
      this.status.textContent = `That did not work: ${error.message}. Try again.`;
      this.lock(false);
      return;
    }
    this.lock(false);
    this.draw();
    if (fromCard) this.status.focus();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  /** The flow reads this: the message and every step so far. */
  get value() { return this.saved ? JSON.stringify({ question: QUESTIONS[this.pick][1], seen: this.saved.seen, spans: this.saved.spans }) : undefined; }

  draw() {
    const { seen, spans, summary, parcels } = this.saved;
    const last = spans.at(-1);
    this.card.hidden = seen.status !== 'waiting';
    this.tracebox.hidden = false;
    if (seen.status === 'waiting') {
      this.status.replaceChildren(h('span', { class: 'wait' }, last.attributes.ruling === 'wait' ? 'Not enough. A support agent may not approve this one. The run keeps waiting.' : 'The run waits for a person. Nothing has changed yet.'));
      const p = parcels[seen.card.input.parcel];
      this.needs.textContent = `Needs: a ${ROLE[seen.card.needs]}`;
      this.shown.textContent = [seen.card.tool, ...Object.entries(seen.card.input).map(([k, v]) => `  ${k} = ${JSON.stringify(v)}`),
        seen.card.tool === 'refund' ? `  (the customer paid ${p.paid_cents} cents)` : `  (the code ends ${p.code_ends})`].join('\n');
    } else {
      this.status.textContent = seen.answer ?? `Stopped: ${seen.status}.`;
    }
    this.rows.replaceChildren(...spans.map((s) => {
      const a = s.attributes;
      const note = a.ruling ? `${a.by}: ${{ run: 'approved', wait: 'may not approve this', refuse: 'rejected' }[a.ruling]}` : a.ok === false ? 'error' : a.input_tokens ? `${a.input_tokens} tokens in` : 'ok';
      return h('tr', {}, h('td', {}, s.name), h('td', { class: a.ok === false || a.ruling === 'refuse' ? 'bad' : a.ruling === 'wait' ? 'wait' : null }, note), h('td', {}, time(s.end_ms - s.start_ms)));
    }));
    const changed = Object.entries(parcels).filter(([, p]) => p.extended || p.refunded_cents).map(([id, p]) => (p.refunded_cents ? `${id}: ${euros(p.refunded_cents)} paid back` : `${id}: code ends ${p.code_ends}`));
    this.total.textContent = `Working ${time(summary['working ms'])}, waiting for people ${time(summary['waiting ms'])}. All times are invented. Changed in the records: ${changed.join(', ') || 'nothing'}.`;
  }
}

/* ---------- flow: one-run ---------- */

export function oneRun(input) {
  if (!input) throw Object.assign(new Error('Choose a message above and press Send first.'), { notReady: true });
  const { question, seen, spans } = JSON.parse(input);

  const draw = (n, now) => (layer, api) => {
    const N = api.narrow;
    const spot = N ? { model: [8, 8], tool: [188, 8], person: [8, 82], run: [188, 82] } : { model: [14, 16], tool: [194, 16], person: [374, 16], run: [554, 16] };
    const w = N ? 164 : 152;
    const kind = !now ? '' : now.name.startsWith('chat') ? 'model' : now.name.startsWith('approval') ? 'person' : 'tool';
    const subs = { model: 'a stand-in', tool: kind === 'tool' ? now.name.split(' ')[1] : 'four tools', person: kind === 'person' ? now.attributes.role : 'support', run: `${n} step${n === 1 ? '' : 's'} saved` };
    for (const [key, label] of [['model', 'chooses'], ['tool', 'the tools'], ['person', 'a person'], ['run', 'the run, as text']]) {
      api.box(key, ...spot[key], w, 56, label, { sub: subs[key], on: key === kind || (key === 'run' && !now), dim: key !== kind && key !== 'run', k: null });
    }
    const x = N ? 8 : 14;
    const y0 = N ? 172 : 108;
    const list = spans.slice(0, n);
    const from = Math.max(0, list.length - 6);
    list.slice(from).forEach((s, i) => {
      const y = y0 + i * 26;
      const newest = from + i === n - 1;
      const bad = s.attributes.ok === false || ['wait', 'refuse'].includes(s.attributes.ruling);
      api.text(`span-${from + i}`, x, y, `${from + i + 1}  ${s.name}`, { mono: true, size: 13, muted: !newest, k: null, cls: bad ? 'as-err' : '' });
      api.text(`time-${from + i}`, N ? 352 : 706, y, time(s.end_ms - s.start_ms), { anchor: 'end', mono: true, size: 13, muted: !newest, k: null });
    });
  };

  const steps = [{ caption: 'A support agent sends a message.', why: question, render: draw(0, null), data: { message: question } }];
  let asked = false;
  spans.forEach((s, i) => {
    const a = s.attributes;
    const [kind, what] = s.name.split(' ');
    const next = spans[i + 1];
    let caption;
    let why;
    if (kind === 'chat') {
      const [nextKind, nextTool] = (next?.name ?? '').split(' ');
      caption = next ? `The model asks for ${nextTool}.` : seen.status === 'waiting' ? `The model asks for ${seen.card.tool}. The run stops here.` : 'The model writes the answer.';
      why = next ? (nextKind === 'approval' ? 'That changes something. The run is saved and waits.' : 'That only reads. No person is needed.') : seen.status === 'waiting' ? 'Decide in the box above, and this flow goes on.' : seen.answer;
    } else if (kind === 'approval') {
      caption = { run: `${a.by} approves this exact action.`, wait: `${a.by} says yes, and may not decide this.`, refuse: `${a.by} rejects it.` }[a.ruling];
      why = `It took ${time(s.end_ms - s.start_ms)}. ${a.ruling === 'wait' ? 'The run keeps waiting for the lead.' : 'The answer is one more span in the same trace.'}`;
    } else {
      caption = a.ok ? `${what} runs.` : `${what} refuses.`;
      why = a.ok ? 'Its result goes back to the model.' : 'The tool has its own rules. A yes from a person does not switch them off.';
    }
    const step = { caption, why, render: draw(i + 1, s), data: { span: s } };
    if (kind === 'approval' && !asked) {
      asked = true;
      step.ask = { q: 'How long is the run kept in memory while it waits?', choices: ['Until the person answers', 'Not at all'], accept: 'Not at all', reveal: 'It is saved as text: the messages and the spans. The process may stop.' };
    }
    steps.push(step);
  });
  return { height: 272, steps };
}

if (!customElements.get('assistant-desk')) customElements.define('assistant-desk', AssistantDesk);
window.LA.flows.register('one-run', oneRun);
