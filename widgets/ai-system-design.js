// "From a one-line request to a design" lesson: the <design-desk> and the flow "one-message".
// The port below is a copy of code/_lib/design_desk.py. If that file changes, change this copy too.
// The landlord and all numbers are invented. No model runs here.

/* ---------- the port ---------- */

const NEEDS = { messages: 300, urgent: 3, staff_hours: 8, reply_within: 60, wrong_allowed: 8, late_allowed: 3, budget: 500, price: 1 };

const DESIGNS = [
  { name: 'form', what: 'a form with fixed choices, no model. A person reads every message', wrong: 6, late: 8, person: 4, reply: 45, dollars: 0, weeks: 2 },
  { name: 'draft', what: 'one model call sorts and drafts. A person confirms every answer', wrong: 4, late: 1, person: 1.5, reply: 45, dollars: 0.003, weeks: 5 },
  { name: 'auto', what: 'the same call, and code sends the answer. A person sees only the doubtful ones', wrong: 8, late: 3, person: 0.3, reply: 1, dollars: 0.003, weeks: 9 },
  { name: 'agent', what: 'a model in a loop that also books the visit', wrong: 7, late: 3, person: 0.2, reply: 1, dollars: 0.04, weeks: 16 },
];

function month(design, needs) {
  const aMonth = needs.messages * 30;
  return {
    staff_hours: (needs.messages * design.person) / 60,
    late: (((aMonth * needs.urgent) / 100) * design.late) / 100,
    dollars: aMonth * design.dollars * needs.price,
  };
}

function brokenLimits(design, needs) {
  const m = month(design, needs);
  const broken = [];
  if (m.staff_hours > needs.staff_hours) broken.push('staff hours');
  if (m.late > needs.late_allowed) broken.push('late urgent');
  if (design.wrong > needs.wrong_allowed) broken.push('wrong visits');
  if (design.reply > needs.reply_within) broken.push('reply time');
  if (m.dollars > needs.budget) broken.push('budget');
  return broken;
}

function choose(needs) {
  const fits = DESIGNS.find((d) => brokenLimits(d, needs).length === 0);
  return fits ? fits.name : null;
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
const one = (x) => (x >= 100 ? Math.round(x).toLocaleString('en-US') : x.toFixed(1));
const cash = (x) => `$${Math.round(x).toLocaleString('en-US')}`;
const MESSAGES = [20, 40, 60, 100, 150, 200, 250, 300, 350, 450, 600, 800, 1000, 1500];

/* ---------- <design-desk> ---------- */

const CSS = `
.part > design-desk { max-width: var(--wide); clear: right; }
design-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
design-desk p, design-desk ul { margin: 0; }
design-desk section { padding: var(--box); }
design-desk section + section { border-top: 1px solid var(--line); }
.part design-desk h4 { margin: 0 0 .9rem; }
design-desk .dd-controls { display: grid; grid-template-columns: 1fr 1fr; gap: 1.1rem 2.5rem; }
design-desk .dd-label { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: .9375rem; }
design-desk .dd-label output { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
design-desk input[type=range] { width: 100%; min-height: 2rem; }
design-desk .dd-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
design-desk .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
design-desk .dd-verdict { font-weight: 600; line-height: 1.6; }
design-desk .dd-rows { list-style: none; padding: 0; margin: 1rem 0 0; display: grid; gap: .6rem; }
design-desk .dd-rows > li { margin: 0; border: 1px solid var(--line); border-radius: var(--radius); padding: .75rem .9rem; display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: .5rem 1.5rem; }
design-desk .dd-rows > li.dd-chosen { border-color: var(--text); }
design-desk .dd-name { font-weight: 600; }
design-desk .dd-what { color: var(--muted); font-size: .875rem; line-height: 1.5; }
design-desk .dd-numbers { list-style: none; padding: 0; font-size: .875rem; line-height: 1.6; font-variant-numeric: tabular-nums; }
design-desk .dd-numbers li { margin: 0; }
design-desk .bad { color: var(--bad); }
design-desk .ok { color: var(--ok); }
@container (max-width: 560px) {
  design-desk .dd-controls, design-desk .dd-rows > li { grid-template-columns: minmax(0, 1fr); }
}
.fb.dd-bad { stroke: var(--bad); } .ft.dd-bad { fill: var(--bad); } .ft.dd-ok { fill: var(--ok); } .fb.dd-ok { stroke: var(--ok); }`;
if (!document.getElementById('design-desk-css')) document.head.append(h('style', { id: 'design-desk-css' }, CSS));

class DesignDesk extends HTMLElement {
  connectedCallback() {
    if (this.needs) return;
    this.needs = { ...NEEDS };
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `dd-${Math.random().toString(36).slice(2, 8)}`;
    this.syncs = [];
    const slider = (field, label, values, show) => {
      const id = `${uid}-${field}`;
      const out = h('output', { for: id });
      const input = h('input', { id, type: 'range', min: 0, max: values.length - 1, step: 1, oninput: () => { this.needs[field] = values[Number(input.value)]; this.changed(); } });
      this.syncs.push(() => { input.value = values.indexOf(this.needs[field]); out.textContent = show(this.needs[field]); input.setAttribute('aria-valuetext', out.textContent); });
      return h('div', {}, h('label', { class: 'dd-label', for: id }, h('span', {}, label), out), input);
    };
    const upTo = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
    const reply = h('div', {}, h('div', { class: 'dd-label' }, 'A tenant needs an answer within'),
      h('div', { class: 'dd-buttons', role: 'group', 'aria-label': 'A tenant needs an answer within' }, ...[[5, '5 minutes'], [60, '1 hour'], [240, '4 hours']].map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.needs.reply_within = value; this.changed(); } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(this.needs.reply_within === value)));
        return b;
      })));
    this.verdict = h('p', { class: 'dd-verdict', role: 'status' });
    this.rows = h('ul', { class: 'dd-rows' });
    this.append(
      h('section', { 'aria-label': 'What the company answers' }, h('h4', {}, 'What the company answers'), h('div', { class: 'dd-controls' },
        slider('messages', 'Repair messages a day', MESSAGES, (v) => v.toLocaleString('en-US')),
        slider('urgent', 'Urgent ones', upTo(1, 10), (v) => `${v} in 100`),
        slider('staff_hours', 'People can spend', upTo(1, 24), (v) => `${v} h a day`),
        slider('late_allowed', 'Urgent ones that may wait too long', upTo(1, 30), (v) => `${v} a month`),
        reply,
        h('div', { style: 'align-self:end' }, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.needs = { ...NEEDS }; this.changed(); } }, 'Reset')))),
      h('section', { 'aria-label': 'Four designs' }, h('h4', {}, 'Four designs, simplest first'), this.verdict, this.rows));
    this.draw();
  }

  get value() { return this.needs ? JSON.stringify(this.needs) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const needs = this.needs;
    this.syncs.forEach((f) => f());
    const chosen = choose(needs);
    this.verdict.replaceChildren(chosen
      ? h('span', { class: 'ok' }, `“${chosen}” is the simplest design that keeps every limit.`)
      : h('span', { class: 'bad' }, 'No design keeps every limit. Change a limit, the scope, or a design.'));
    this.rows.replaceChildren(...DESIGNS.map((d) => {
      const m = month(d, needs);
      const broken = brokenLimits(d, needs);
      const line = (limit, text, allowed) => {
        const bad = broken.includes(limit);
        return h('li', { class: bad ? 'bad' : '' }, `${bad ? '✗' : '✓'} ${text}${bad ? `, allowed ${allowed}` : ''}`);
      };
      return h('li', { class: d.name === chosen ? 'dd-chosen' : '' },
        h('div', {}, h('p', { class: 'dd-name' }, `${d.name}${d.name === chosen ? ' (this one)' : ''}`), h('p', { class: 'dd-what' }, `${d.what}. About ${d.weeks} weeks.`)),
        h('ul', { class: 'dd-numbers' },
          line('staff hours', `${one(m.staff_hours)} hours of people a day`, needs.staff_hours),
          line('late urgent', `${one(m.late)} urgent ones late a month`, needs.late_allowed),
          line('reply time', `answer in ${d.reply} min`, `${needs.reply_within} min`),
          line('wrong visits', `${d.wrong} wrong visits in 100`, needs.wrong_allowed),
          line('budget', `${cash(m.dollars)} a month for the model`, cash(needs.budget))));
    }));
  }
}

/* ---------- flow: one-message ---------- */

function oneMessage(input) {
  const needs = input ? JSON.parse(input) : { ...NEEDS };
  const fits = choose(needs);
  const design = DESIGNS.find((d) => d.name === (fits || 'draft'));
  const m = month(design, needs);
  const last = design.name === 'agent' ? 'visit booked' : 'answer sent';
  const names = { form: ['tenant', 'form', 'person', last], draft: ['tenant', 'model call', 'person', last], auto: ['tenant', 'model call', 'code checks', last], agent: ['tenant', 'model + tools', 'code checks', last] }[design.name];
  const at = (api, i) => (api.narrow ? [12, 8 + i * 76, 152, 52] : [8 + i * 180, 24, 148, 56]);
  const side = (api) => (api.narrow ? [214, 122, 134, 60] : [188, 156, 170, 60]);

  const scene = ({ now, subs = {}, bad = -1, queue = null }) => (layer, api) => {
    names.forEach((label, i) => {
      const [x, y, w, hh] = at(api, i);
      if (i) {
        const cut = bad === i - 1 || bad === i;
        if (api.narrow) api.arrow(`a${i}`, x + 76, y - 23, x + 76, y - 3, { dim: i > now || cut, dash: cut });
        else api.arrow(`a${i}`, x - 31, y + 28, x - 3, y + 28, { dim: i > now || cut, dash: cut });
      }
      api.box(`s${i}`, x, y, w, hh, label, { on: i === now && bad !== i, dim: i > now, sub: subs[i], cls: bad === i ? 'dd-bad' : '', k: 'message' });
    });
    if (queue) {
      const [qx, qy, qw, qh] = side(api);
      const [sx, sy, sw, sh] = at(api, 1);
      if (api.narrow) api.arrow('q', sx + sw + 2, sy + sh / 2, qx + qw / 2, qy - 3, {});
      else api.arrow('q', sx + sw / 2, sy + sh + 2, qx + sw / 2, qy - 3, {});
      api.box('queue', qx, qy, qw, qh, queue, { sub: 'without a draft', cls: 'dd-ok', k: 'message' });
    }
  };

  const withModel = design.name !== 'form';
  const steps = [{
    caption: 'A tenant writes: “Water is coming through my ceiling.”',
    why: fits ? `The design is “${design.name}”, the simplest one that fits your answers.` : 'No design fits your answers. This is “draft”, the one the lesson starts from.',
    render: scene({ now: 0 }), data: { message: { text: 'Water is coming through my ceiling.' } },
  }];
  if (withModel) {
    steps.push({
      caption: design.name === 'agent' ? 'A model reads it, looks up the flat and asks a plumber for a time.' : 'One model call returns three fields and a draft.',
      why: design.name === 'agent' ? `Several calls for one message: $${design.dollars.toFixed(2)}. Every tool is one more thing that can fail.` : 'About 500 tokens in and 200 out: $0.003. The fields are checked by code, not trusted.',
      render: scene({ now: 1, subs: { 1: 'urgent, plumber' } }), data: { message: { trade: 'plumber', urgent: true, draft: 'A plumber will call you.' } },
    });
  } else {
    steps.push({ caption: 'The form asks: which room, which problem? The tenant picks “leak”.', why: '“Leak” is on a fixed list of urgent words. No model is involved.',
      render: scene({ now: 1, subs: { 1: 'leak: urgent' } }), data: { message: { room: 'bathroom', problem: 'leak', urgent: true } } });
  }
  const person = names[2] === 'person';
  steps.push({
    caption: person ? `A person ${withModel ? 'reads the draft and confirms it' : 'reads the message and answers'}.` : 'Code checks the fields. A doubtful message goes to a person.',
    why: `On average ${design.person} minutes of a person per message.`,
    render: scene({ now: 2, subs: { 2: `${design.person} min` } }), data: { message: { minutes_of_a_person: design.person } },
    ask: { q: `${needs.messages.toLocaleString('en-US')} messages a day, ${design.person} minutes of a person each. How many hours of people a day?`, kind: 'number', accept: Math.round(m.staff_hours * 10) / 10, tolerance: 0.1,
      reveal: `${needs.messages.toLocaleString('en-US')} × ${design.person} ÷ 60 = ${one(m.staff_hours)} hours. You have ${needs.staff_hours}.` },
  });
  steps.push({
    caption: `${last[0].toUpperCase()}${last.slice(1)} after about ${design.reply} ${design.reply === 1 ? 'minute' : 'minutes'}.`,
    why: `The limit is ${needs.reply_within} minutes. In a month, ${one(m.late)} urgent messages take the slow road, and ${needs.late_allowed} may.`,
    render: scene({ now: 3 }), data: { message: { minutes: design.reply, urgent_late_a_month: one(m.late) } },
  });
  if (withModel) {
    steps.push({
      caption: 'The model does not answer. The message goes to a person, without a draft.',
      why: 'The road without the model is part of the design. It is the way the work was done before.',
      render: scene({ now: 1, bad: 1, queue: 'a person' }), data: { message: { error: 'timeout', then: 'to the queue, unsorted' } },
      ask: { q: 'Now the provider is down. Where should this message go?', choices: ['to a person, unsorted', 'back to the tenant as an error', 'retry for an hour'], accept: 'to a person, unsorted', reveal: 'To a person. The tenant has done their part, and water is coming through the ceiling.' },
    });
  }
  return { height: 240, steps };
}

if (!customElements.get('design-desk')) customElements.define('design-desk', DesignDesk);
window.LA.flows.register('one-message', oneMessage);
