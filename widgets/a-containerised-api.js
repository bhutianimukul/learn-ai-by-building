// "Ship 1: a containerised API" lesson: the <ship-lab> and the flow "stop-the-container".
// rebuilt() and stopStory() are a port of rebuilt() and stop_story() in code/_lib/ship_desk.py. If that file changes,
// change this copy too. No Docker runs: the build seconds are assumptions, and the stop is arithmetic.

const BASE = ['FROM python:3.14-slim', ['base image'], 8];
const LIST = ['COPY requirements.txt .', ['requirements.txt'], 1];
const INSTALL = ['RUN pip install -r requirements.txt', [], 60];
const CODE = ['COPY app ./app', ['app/main.py'], 1];
const ORDERS = {
  code: [BASE, ['COPY . .', ['app/main.py', 'requirements.txt', 'README.md'], 1], INSTALL],
  list: [BASE, LIST, INSTALL, CODE],
};

/** The steps that run again after `changed` changed. */
function rebuilt(steps, changed) {
  const i = steps.findIndex(([, reads]) => reads.includes(changed));
  return i < 0 ? [] : steps.slice(i);
}

function stopStory(hearsTerm, grace, longest) {
  const replies = [3, 8, longest];
  return {
    finished: replies.filter((r) => r <= grace).length,
    cut: replies.filter((r) => r > grace).length,
    late: hearsTerm ? 'sent elsewhere' : 13 <= grace ? 'finished' : 'cut',
    goneAt: hearsTerm ? Math.min(grace, Math.max(...replies)) : grace,
  };
}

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
const START = { order: 'code', changed: 'app/main.py', form: 'exec', grace: 10, longest: 14 };
const OPTIONS = {
  order: { code: 'the code first', list: 'the package list first' },
  changed: { 'app/main.py': 'a line of code', 'requirements.txt': 'a package', 'README.md': 'the README' },
  form: { exec: 'CMD ["uvicorn", …]', shell: 'CMD uvicorn … (shell form)' },
  grace: { 10: '10 s', 30: '30 s' },
  longest: { 14: '14 s', 25: '25 s', 45: '45 s' },
};

const CSS = `
.part > ship-lab { max-width: var(--wide); clear: right; }
ship-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
ship-lab :is(p, ol, ul) { margin: 0; }
ship-lab section { padding: var(--box); }
ship-lab section + section { border-top: 1px solid var(--line); }
.part ship-lab h4 { margin: 0 0 .8rem; }
ship-lab .sl-controls { display: grid; gap: .9rem; margin-bottom: 1.1rem; }
ship-lab .sl-label { display: block; margin: 0 0 .35rem; font-size: .9375rem; }
ship-lab .sl-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
ship-lab .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, var(--surface)); }
ship-lab .sl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
ship-lab .sl-rows { padding: 0; list-style: none; }
ship-lab .sl-rows li { display: grid; grid-template-columns: minmax(0, 1fr) 9.5rem; gap: .25rem 1rem; margin: 0; padding: .45rem 0; border-top: 1px solid var(--line); font-size: .9375rem; line-height: 1.5; }
ship-lab .sl-rows code { overflow-wrap: anywhere; }
ship-lab .sl-rows .run { color: var(--accent); }
ship-lab .sl-rows .kept { color: var(--muted); }
ship-lab .sl-rows .cut { color: var(--bad); }
ship-lab .sl-rows .good { color: var(--ok); }
ship-lab .sl-say { margin-top: .9rem; line-height: 1.6; font-weight: 600; }
@container (max-width: 480px) { ship-lab .sl-rows li { grid-template-columns: minmax(0, 1fr); } }
.sl-bar { fill: var(--muted); } .sl-bar.good { fill: var(--ok); } .sl-bar.cut { fill: var(--bad); } .sl-bar.away { fill: none; stroke: var(--muted); stroke-dasharray: 4 4; }
.sl-line { stroke: var(--line); } .sl-now { stroke: var(--accent); stroke-width: 2; } .sl-kill { stroke: var(--bad); stroke-width: 2; }`;
if (!document.getElementById('ship-lab-css')) document.head.append(h('style', { id: 'ship-lab-css' }, CSS));

class ShipLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { ...START };
    this.syncs = [];
    const choose = (label, field) => h('div', {}, h('span', { class: 'sl-label' }, label),
      h('div', { class: 'sl-buttons', role: 'group', 'aria-label': label }, ...Object.entries(OPTIONS[field]).map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => {
          this.state[field] = typeof START[field] === 'number' ? Number(value) : value;
          this.draw();
          this.dispatchEvent(new Event('input', { bubbles: true }));
        } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(String(this.state[field]) === value)));
        return b;
      })));
    this.steps = h('ol', { class: 'sl-rows' });
    this.buildSays = h('p', { class: 'sl-say', role: 'status' });
    this.replies = h('ul', { class: 'sl-rows' });
    this.stopSays = h('p', { class: 'sl-say', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Build' }, h('h4', {}, 'Build'),
        h('div', { class: 'sl-controls' }, choose('The Dockerfile copies', 'order'), choose('You changed', 'changed')),
        this.steps, this.buildSays, h('p', { class: 'sl-note' }, 'The seconds are assumptions. Everything was built once before.')),
      h('section', { 'aria-label': 'Stop' }, h('h4', {}, 'Stop'),
        h('div', { class: 'sl-controls' }, choose('The start command', 'form'), choose('Time between SIGTERM and SIGKILL', 'grace'), choose('The longest reply still needs', 'longest')),
        this.replies, this.stopSays));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  draw() {
    const { order, changed, form, grace, longest } = this.state;
    this.syncs.forEach((f) => f());
    const steps = ORDERS[order];
    const again = rebuilt(steps, changed);
    this.steps.replaceChildren(...steps.map((step) => {
      const runs = again.includes(step);
      return h('li', {}, h('code', {}, step[0]), h('span', { class: runs ? 'run' : 'kept' }, runs ? `runs again, ${step[2]} s` : 'reused'));
    }));
    this.buildSays.textContent = again.length ? `${again.reduce((a, s) => a + s[2], 0)} s to build.` : 'Nothing to build: this file is not in the image.';

    const story = stopStory(form === 'exec', grace, longest);
    const row = (what, result, cls) => h('li', {}, h('span', {}, what), h('span', { class: cls }, result));
    this.replies.replaceChildren(
      ...[3, 8, longest].map((r) => row(`A reply that needs ${r} more seconds`, r <= grace ? 'finished' : `cut at ${grace} s`, r <= grace ? 'good' : 'cut')),
      row('A new request at second 5, needs 8 s', { 'sent elsewhere': 'another container', finished: 'finished', cut: `taken, cut at ${grace} s` }[story.late], story.late === 'cut' ? 'cut' : 'good'));
    this.stopSays.textContent = `Gone after ${story.goneAt} s. ${form === 'exec' ? 'The server heard SIGTERM.' : 'SIGTERM went to the shell. The server never heard it.'}`;
  }
}

/* ---------- flow: stop-the-container ---------- */

function stopTheContainer(input) {
  const s = input ? JSON.parse(input) : START;
  const hears = s.form === 'exec';
  const story = stopStory(hears, s.grace, s.longest);
  const lanes = [
    { name: 'reply 1', from: 0, to: 3 }, { name: 'reply 2', from: 0, to: 8 }, { name: 'reply 3', from: 0, to: s.longest },
    { name: 'new one', from: 5, to: 13, away: hears },
  ];
  const span = Math.max(s.grace, s.longest, 14) + 2;

  const at = (now) => (layer, api) => {
    const left = 74;
    const width = api.W - left - 16;
    const x = (t) => left + (t / span) * width;
    api.text('clock', 12, 26, `second ${now}`, { size: 18 });
    api.text('ready', api.W - 14, 26, !hears ? '/ready: 200' : now >= story.goneAt ? '/ready: gone' : '/ready: 503', { anchor: 'end', muted: true, k: 'service' });
    lanes.forEach((l, i) => {
      const y = 48 + i * 44;
      api.text(`n${i}`, 12, y + 19, l.name, { muted: true });
      api.h('line', { class: 'sl-line', x1: left, x2: left + width, y1: y + 32, y2: y + 32 });
      if (now < l.from) return;
      const end = l.away ? l.to : Math.min(now, l.to, s.grace);
      const cut = !l.away && l.to > s.grace && now >= s.grace;
      const cls = l.away ? 'away' : cut ? 'cut' : now >= l.to ? 'good' : '';
      api.h('rect', { 'data-id': `b${i}`, class: `sl-bar ${cls}`, x: x(l.from), y, width: Math.max(3, x(end) - x(l.from)), height: 26, rx: 4 });
      if (l.away) api.text(`w${i}`, x(l.from) + 6, y + 18, api.narrow ? 'elsewhere' : 'another container', { size: 13 });
    });
    const bottom = 48 + lanes.length * 44;
    api.h('line', { 'data-id': 'kill', class: 'sl-kill', x1: x(s.grace), x2: x(s.grace), y1: 40, y2: bottom });
    api.text('killt', x(s.grace), bottom + 18, `SIGKILL ${s.grace}`, { anchor: s.grace / span > 0.8 ? 'end' : 'middle', size: 13 });
    api.h('line', { 'data-id': 'now', class: 'sl-now', x1: x(now), x2: x(now), y1: 40, y2: bottom });
    api.text('term', left, bottom + 18, 'SIGTERM', { size: 13 });
  };
  const data = (now) => ({ service: { second: now, hears_SIGTERM: hears, takes_new_requests: !hears && now < s.grace } });
  const longCut = s.longest > s.grace;
  const steps = [
    { caption: hears ? 'Second 0: SIGTERM. The server heard it and takes nothing new.' : 'Second 0: SIGTERM goes to the shell. The server hears nothing.',
      why: 'Three replies are in progress.', render: at(0), data: data(0) },
    { caption: 'Second 3: the first reply is finished.', render: at(3), data: data(3) },
    { caption: hears ? 'Second 5: a new request. It goes to another container.' : 'Second 5: a new request. This server takes it.',
      why: hears ? 'The platform sees that this one is leaving.' : 'It does not know that it has five seconds left.', render: at(5), data: data(5) },
    { caption: 'Second 8: the second reply is finished.', render: at(8), data: data(8) },
    { caption: longCut ? `Second ${s.grace}: SIGKILL. Reply 3 is cut off.` : hears ? `Second ${story.goneAt}: reply 3 is finished. The server leaves by itself.` : `Second ${s.grace}: SIGKILL, although nothing was left to do.`,
      why: longCut ? `It needed ${s.longest} seconds. What was written so far is lost, and may still be charged.` : hears ? 'Nobody waits for the rest of the grace period.' : 'A server that hears no signal always uses up the whole time.',
      ask: { q: `Reply 3 needs ${s.longest} seconds. The limit is ${s.grace}. Does its reader get the whole answer?`, choices: ['yes', 'no'], accept: longCut ? 'no' : 'yes', reveal: longCut ? `No. ${s.longest} is more than ${s.grace}.` : `Yes. ${s.longest} is less than ${s.grace}.` },
      render: at(story.goneAt), data: data(story.goneAt) },
  ];
  return { height: 270, steps };
}

if (!customElements.get('ship-lab')) customElements.define('ship-lab', ShipLab);
window.LA.flows.register('stop-the-container', stopTheContainer);
