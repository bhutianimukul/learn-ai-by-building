// "Checkpoints and resuming" lesson: the <crash-lab> and the flow "crash-and-resume".
// The run, the moments and the three ways to save are copied from code/_lib/checkpoints.py. If that file changes, change
// this copy too. THE MODEL IS A SCRIPTED STAND-IN: five replies that we wrote. The shop's tools really run here, once for
// each crash, so every count is computed.
import { call, freshWorld, h, play } from './shop-world.js';

/* ---------- the run, as in checkpoints.py ---------- */

const RUN_ID = 'run-7';
const SCRIPT = [
  call('get_order', { order_id: 'A-1042' }),
  call('read_policy'),
  call('refund_order', { order_id: 'A-1042', amount: 60 }),
  call('send_email', { customer: 'C-7', text: 'We have refunded 60 euros for your floor lamp.' }),
  null, // the closing sentence
];
const WRITES = new Set(['refund_order', 'send_email']);
class Killed extends Error {}

/** A message is {who: 'user'} | {who: 'model', id, name} | {who: 'result', id, text}. The answer is a model message without a name. */
const waiting = (list) => (list.at(-1).who === 'model' && list.at(-1).name ? list.at(-1) : null);
const finished = (list) => list.at(-1).who === 'model' && !list.at(-1).name;

/** One process. `box` holds what survives it: the file, the shop and the bill. */
function live(box, policy, crashAt) {
  const events = [];
  const tick = (name, about) => {
    events.push({ name, about, file: box.file, refunds: box.world.refunds.length, emails: box.world.emails.length, calls: box.calls });
    if (events.length === crashAt) throw new Killed(name);
  };
  const tool = (request) => {
    const step = SCRIPT.find((s) => s?.name === request.name);
    const key = `${RUN_ID}:${request.id}`;
    if (policy === 'key' && WRITES.has(step.name) && box.keys.has(key)) return { text: box.keys.get(key), repeated: true };
    const { result, ok } = play([step], box.world)[0];
    if (policy === 'key' && WRITES.has(step.name) && ok) box.keys.set(key, result);
    return { text: result, repeated: false };
  };
  const list = box.file ? [...box.file] : [{ who: 'user' }];
  const from = list.length;
  let killed = false;
  try {
    while (!finished(list)) {
      const asked = waiting(list);
      if (asked) {
        const { text, repeated } = tool(asked);
        list.push({ who: 'result', id: asked.id, text });
        tick('tool ran', { name: asked.name, repeated });
      } else {
        const step = SCRIPT[list.filter((m) => m.who === 'model').length];
        box.calls += 1;
        list.push(step ? { who: 'model', id: `toolu_${String(box.calls).padStart(2, '0')}`, name: step.name } : { who: 'model' });
        tick('reply arrived', { name: step?.name ?? 'answer' });
      }
      if (policy !== 'none') box.file = [...list];
      tick(policy === 'none' ? 'not saved' : 'saved', { name: list.at(-1).name ?? (list.at(-1).who === 'result' ? 'result' : 'answer') });
    }
  } catch (error) {
    if (!(error instanceof Killed)) throw error;
    killed = true;
  }
  return { events, killed, from, list };
}

/** Killed at `point`, then started again. point 0 means: no crash. */
export function killAndResume(policy, point) {
  const box = { file: null, world: freshWorld(), keys: new Map(), calls: 0 };
  const first = live(box, policy, point);
  const between = { file: box.file, refunds: box.world.refunds.length, emails: box.world.emails.length, calls: box.calls };
  const second = first.killed ? live(box, policy, 0) : null;
  return { first, between, second, refunds: box.world.refunds.length, emails: box.world.emails.length, calls: box.calls };
}
export const MOMENTS = 18;

/* ---------- <crash-lab> ---------- */

const POLICIES = { none: 'saves nothing', step: 'saves every step', key: 'saves every step + key' };

/** What had just happened at a moment, in words. */
function momentText({ name, about }) {
  if (name === 'reply arrived') return about.name === 'answer' ? 'The closing sentence has arrived. It is only in memory.' : `The model has asked for ${about.name}. The reply is only in memory.`;
  if (name === 'tool ran') return `${about.name} has run. Its result is only in memory.`;
  const thing = about.name === 'result' ? 'The result' : about.name === 'answer' ? 'The closing sentence' : `The request for ${about.name}`;
  return name === 'saved' ? `${thing} is in the file.` : `${thing} is only in memory. Nothing is saved.`;
}
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const CSS = `
.part > crash-lab { max-width: var(--wide); clear: right; }
crash-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
crash-lab p { margin: 0; }
crash-lab section { padding: var(--box); }
crash-lab section + section { border-top: 1px solid var(--line); }
crash-lab .cl-row { display: flex; flex-wrap: wrap; gap: .5rem; }
crash-lab .cl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
crash-lab .cl-row .btn[aria-pressed=true] { border-color: var(--text); outline: 1px solid var(--text); }
crash-lab .cl-grid { display: grid; grid-template-columns: repeat(18, minmax(0, 1fr)); gap: .35rem; margin: 1rem 0 .7rem; }
crash-lab .cl-grid button { display: grid; gap: .15rem; justify-items: center; min-height: 3.25rem; padding: .35rem 0; border: 1px solid var(--control); border-radius: 6px; background: transparent; color: var(--text); font: 500 1rem/1.2 var(--sans); cursor: pointer; }
crash-lab .cl-grid button small { color: var(--muted); font-size: .75rem; font-weight: 400; }
crash-lab .cl-grid button:hover { border-color: var(--text); }
crash-lab .cl-grid button.cl-twice { border-color: var(--bad); color: var(--bad); }
crash-lab .cl-grid button[aria-pressed=true] { outline: 2px solid var(--accent); outline-offset: 2px; }
crash-lab dl { display: grid; grid-template-columns: 9.5rem minmax(0, 1fr); gap: .45rem 1rem; margin: 0; line-height: 1.5; }
crash-lab dt { color: var(--muted); font-size: .9375rem; }
crash-lab dd { margin: 0; overflow-wrap: anywhere; }
crash-lab .bad { color: var(--bad); }
crash-lab .ok { color: var(--ok); }
@container (max-width: 700px) {
  crash-lab .cl-grid { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  crash-lab dl { grid-template-columns: minmax(0, 1fr); gap: .1rem; }
  crash-lab dd { margin-bottom: .6rem; }
}
.fb.cr-err { stroke: var(--bad); } .ft.cr-err { fill: var(--bad); } .ft.cr-ok { fill: var(--ok); }`;
if (!document.getElementById('crash-lab-css')) document.head.append(h('style', { id: 'crash-lab-css' }, CSS));

const STORE = 'crash-lab'; // {policy, point}

class CrashLab extends HTMLElement {
  connectedCallback() {
    if (this.policy) return;
    const saved = window.LA.store.get(STORE, null);
    this.policy = Object.hasOwn(POLICIES, saved?.policy ?? '') ? saved.policy : 'step';
    this.point = Number.isInteger(saved?.point) && saved.point >= 1 && saved.point <= MOMENTS ? saved.point : 6;
    this.choices = Object.entries(POLICIES).map(([key, label]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.policy = key; this.changed(); } }, label);
      b.dataset.policy = key;
      return b;
    });
    this.squares = Array.from({ length: MOMENTS }, (_, i) => h('button', { type: 'button', onclick: () => { this.point = i + 1; this.changed(); } }));
    this.sum = h('p', { role: 'status' });
    this.facts = h('dl');
    this.append(
      h('section', { 'aria-label': 'How the run is saved, and when it dies' },
        h('div', { class: 'cl-row', role: 'group', 'aria-label': 'The loop' }, ...this.choices),
        h('div', { class: 'cl-grid', role: 'group', 'aria-label': 'The moment of the crash' }, ...this.squares),
        this.sum, h('p', { class: 'cl-note', style: 'margin-top:.4rem' }, 'Small number: the moment. Large number: refunds at the end. The model is a scripted stand-in.')),
      h('section', { 'aria-label': 'The chosen crash', 'aria-live': 'polite' }, this.facts));
    this.draw();
  }

  get value() { return this.policy ? JSON.stringify({ policy: this.policy, point: this.point }) : undefined; }

  changed() {
    window.LA.store.set(STORE, { policy: this.policy, point: this.point });
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.choices.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.policy === this.policy)));
    const runs = this.squares.map((_, i) => killAndResume(this.policy, i + 1));
    runs.forEach((r, i) => {
      const b = this.squares[i];
      b.className = r.refunds > 1 ? 'cl-twice' : '';
      b.setAttribute('aria-pressed', String(i + 1 === this.point));
      b.setAttribute('aria-label', `Moment ${i + 1}: ${plural(r.refunds, 'refund')}`);
      b.replaceChildren(h('small', {}, String(i + 1)), h('span', {}, `${r.refunds}×`));
    });
    const twice = runs.filter((r) => r.refunds > 1).length;
    this.sum.textContent = `Paid twice at ${twice} of ${MOMENTS} moments. Model calls over all ${MOMENTS} crashes: ${runs.reduce((n, r) => n + r.calls, 0)}.`;
    const r = runs[this.point - 1];
    const row = (name, text, cls = '') => [h('dt', {}, name), h('dd', { class: cls }, text)];
    const last = r.between.file?.at(-1);
    this.facts.replaceChildren(
      ...row(`Moment ${this.point}`, momentText(r.first.events.at(-1))),
      ...row('The file holds', !r.between.file ? 'nothing' : `${plural(r.between.file.length, 'message')}. The last one: ${last.who === 'result' ? 'a tool result' : last.name ? `a request for ${last.name}, without a result` : 'the closing sentence'}`),
      ...row('The shop holds', `${plural(r.between.refunds, 'refund')}, ${plural(r.between.emails, 'email')}`),
      ...row('The new process', !r.between.file ? 'starts from the customer’s message' : last.who === 'result' ? 'calls the model' : last.name ? `runs ${last.name}${r.second.events[0]?.about.repeated ? '. The shop knows the key and pays or sends nothing' : ''}` : 'has nothing left to do'),
      ...row('At the end', `${plural(r.refunds, 'refund')}, ${plural(r.emails, 'email')}, ${plural(r.calls, 'model call')}`, r.refunds > 1 || r.emails > 1 ? 'bad' : 'ok'));
  }
}

/* ---------- flow: crash-and-resume ---------- */

function crashAndResume(input) {
  const { policy, point } = input ? JSON.parse(input) : { policy: 'step', point: 11 };
  const run = killAndResume(policy, point);
  const { first, between, second } = run;
  const lineOf = (m) => (m.who === 'user' ? 'customer: refund, please' : m.who === 'result' ? `result ${m.id}` : m.name ? `${m.name}  ${m.id}` : 'closing sentence');

  /** Three places. The process is on top, what survives it is below: the file and the shop. */
  const page = ({ memory, file, refunds, emails, dead = false, fresh = false, hot = '' }) => (layer, api) => {
    const w = api.narrow ? 348 : 708;
    api.box('proc', 6, 6, w, 62, dead ? 'the process is gone' : fresh ? 'a new process' : 'the process',
      { sub: dead ? 'and its memory with it' : memory, dim: dead, on: hot === 'proc', cls: dead ? 'cr-err' : '', k: null });
    const half = api.narrow ? 348 : 346;
    const shopX = api.narrow ? 6 : 368;
    const shown = (file ?? []).slice(-5);
    const fileH = 164;
    api.box('file', 6, 88, half, fileH, '', { on: hot === 'file', k: null });
    api.text('file-name', 20, 112, 'the file', { muted: true, k: null });
    if (!shown.length) api.text('file-0', 20, 138, 'nothing', { muted: true, k: null });
    shown.forEach((m, i) => api.text(`file-${file.length - shown.length + i}`, 20, 138 + i * 23, `${file.length - shown.length + i + 1}  ${lineOf(m)}`, { size: 14, mono: true, k: null }));
    const shopY = api.narrow ? 88 + fileH + 14 : 88;
    api.box('shop', shopX, shopY, half, 100, '', { on: hot === 'shop', k: null });
    api.text('shop-name', shopX + 14, shopY + 24, 'the shop', { muted: true, k: null });
    api.text('shop-r', shopX + 14, shopY + 52, `refunds of 60 euros: ${refunds}`, { cls: refunds > 1 ? 'cr-err' : '', k: null });
    api.text('shop-e', shopX + 14, shopY + 78, `emails: ${emails}`, { cls: emails > 1 ? 'cr-err' : '', k: null });
  };

  const at = (i) => first.events[i];
  const memoryOf = (e) => (e.name === 'saved' ? 'memory and file agree' : e.name === 'not saved' ? 'everything is in memory' : e.name === 'tool ran' ? `has the result of ${e.about.name}` : e.about.name === 'answer' ? 'has the closing sentence' : `has the request for ${e.about.name}`);
  const show = (e, more = {}) => page({ memory: memoryOf(e), file: e.file, refunds: e.refunds, emails: e.emails, hot: e.name === 'saved' ? 'file' : e.name === 'tool ran' && WRITES.has(e.about.name) ? 'shop' : 'proc', ...more });

  const steps = [];
  const from = Math.max(0, point - 3);
  for (let i = from; i < point; i += 1) {
    steps.push({ caption: `Moment ${i + 1} of ${MOMENTS}. ${momentText(at(i))}`, render: show(at(i)), data: { moment: at(i).name, model_calls_so_far: at(i).calls } });
  }
  steps.push({ caption: 'Killed.', why: 'What is left: the file and the shop.', data: { file: between.file ?? 'nothing', refunds: between.refunds, emails: between.emails },
    render: page({ memory: '', file: between.file, refunds: between.refunds, emails: between.emails, dead: true }) });
  const last = between.file?.at(-1);
  steps.push({ caption: !between.file ? 'A new process finds no file.' : last.who === 'model' && last.name ? 'A new process loads the file. A request is waiting.' : last.who === 'result' ? 'A new process loads the file. Every request has its result.' : 'A new process loads the file. The run was finished.',
    why: !between.file ? 'It begins with the customer’s message.' : last.who === 'model' && last.name ? `It cannot see whether ${last.name} has already run.` : last.who === 'result' ? 'Next is a call to the model.' : 'It returns the answer.',
    render: page({ memory: between.file ? `${plural(second.from, 'message')} from the file` : 'only the request', file: between.file, refunds: between.refunds, emails: between.emails, fresh: true, hot: 'file' }),
    data: { messages_loaded: between.file ? second.from : 0 },
    // Asked while the player still shows the dead process: file and shop are on screen, the end is not.
    ask: { q: 'A new process starts now. How many refunds will the customer have at the end?', kind: 'number', accept: run.refunds,
      reveal: run.refunds > 1 ? 'Two. The refund runs in both processes.' : between.refunds ? 'One. The refund of the first process is not repeated.' : 'One. The new process pays it.' } });
  const next = second.events[0];
  if (next) {
    steps.push({ caption: next.name === 'tool ran' ? (next.about.repeated ? `${next.about.name} is called again. The shop knows the key.` : `${next.about.name} runs.`) : 'It calls the model.',
      why: next.about.repeated ? 'It answers from memory and changes nothing.' : next.name === 'tool ran' && WRITES.has(next.about.name) && next.refunds + next.emails > between.refunds + between.emails && at(point - 1).name === 'tool ran' ? 'It had run before the crash. The shop does it again.' : '',
      render: show(next, { fresh: true }), data: { action: next.name, tool_or_reply: next.about.name } });
  }
  steps.push({ caption: `The run ends. ${plural(run.refunds, 'refund')}, ${plural(run.emails, 'email')}, ${plural(run.calls, 'model call')}.`,
    why: run.calls > 5 ? `Without a crash it takes 5 model calls. ${run.calls - 5} more ${run.calls === 6 ? 'was' : 'were'} paid for.` : 'No model call was repeated.',
    render: page({ memory: 'done', file: second.events.length ? second.events.at(-1).file : between.file, refunds: run.refunds, emails: run.emails, fresh: true, hot: 'shop' }),
    data: { refunds: run.refunds, emails: run.emails, model_calls: run.calls } });
  return { height: 270, steps };
}

if (!customElements.get('crash-lab')) customElements.define('crash-lab', CrashLab);
window.LA.flows.register('crash-and-resume', crashAndResume);
