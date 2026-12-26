// "LangGraph 1" lesson: the <graph-lab> and the flow "graph-run". The logic is in small-graph.js.
import { h } from './shop-world.js';
import { ASK, makeAgent, short } from './small-graph.js';

const START_VALUE = { merge: 'append', ending: 'model', row: 1 };
const CHOICES = {
  merge: { name: 'messages', options: { append: 'append', replace: 'replace' } },
  ending: { name: 'The ending', options: { model: 'model', code: 'code' } },
};

/** One run with these settings. `log` has one entry per super-step. */
export function runOnce({ merge, ending }) {
  const agent = makeAgent({ merge, ending });
  try { agent.invoke({ messages: [{ role: 'user', content: ASK }] }); } catch { /* the failed super-step is in the log */ }
  return { log: agent.log, calls: agent.shop.calls, refunds: agent.shop.refunds, input: agent.records[1].values };
}

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

const CSS = `
.part > graph-lab { max-width: var(--wide); clear: right; }
graph-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
graph-lab p { margin: 0; }
graph-lab section { padding: var(--box); }
graph-lab section + section { border-top: 1px solid var(--line); }
graph-lab .gl-set { display: flex; flex-wrap: wrap; gap: .75rem 2rem; }
graph-lab .gl-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
graph-lab .gl-row > span { color: var(--muted); font-size: .9375rem; }
graph-lab .gl-row .btn[aria-pressed=true] { border-color: var(--text); outline: 1px solid var(--text); }
graph-lab .gl-two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.2fr); gap: 1.5rem; }
graph-lab .gl-steps { display: grid; gap: .35rem; align-content: start; }
graph-lab .gl-steps button { display: grid; grid-template-columns: 1.5rem 5rem minmax(0, 1fr); gap: .5rem; align-items: baseline; min-height: 2.75rem; padding: .5rem .7rem; border: 1px solid var(--control); border-radius: 6px; background: transparent; color: var(--text); font: 500 1rem/1.35 var(--sans); text-align: left; cursor: pointer; }
graph-lab .gl-steps button:hover { border-color: var(--text); }
graph-lab .gl-steps button[aria-pressed=true] { outline: 2px solid var(--accent); outline-offset: 1px; }
graph-lab .gl-steps small { color: var(--muted); font-size: .875rem; font-weight: 400; overflow-wrap: anywhere; }
graph-lab .gl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; margin-top: .7rem; }
graph-lab .gl-name { color: var(--muted); font-size: .9375rem; margin-bottom: .35rem; }
graph-lab ol { margin: 0 0 .8rem; padding-left: 1.6rem; line-height: 1.6; overflow-wrap: anywhere; }
graph-lab li.gl-new { font-weight: 600; }
graph-lab .bad { color: var(--bad); }
@container (max-width: 640px) { graph-lab .gl-two { grid-template-columns: minmax(0, 1fr); } }
.fb.gr-err { stroke: var(--bad); } .ft.gr-err { fill: var(--bad); }`;
if (!document.getElementById('graph-lab-css')) document.head.append(h('style', { id: 'graph-lab-css' }, CSS));

const STORE = 'graph-lab';

class GraphLab extends HTMLElement {
  connectedCallback() {
    if (this.now) return;
    const saved = window.LA.store.get(STORE, null) ?? {};
    this.now = { ...START_VALUE };
    for (const k of Object.keys(CHOICES)) if (Object.hasOwn(CHOICES[k].options, saved[k] ?? '')) this.now[k] = saved[k];
    if (Number.isInteger(saved.row) && saved.row >= 1) this.now.row = saved.row;
    this.buttons = [];
    const groups = Object.entries(CHOICES).map(([k, { name, options }]) => h('div', { class: 'gl-row', role: 'group', 'aria-label': name },
      h('span', {}, name),
      ...Object.entries(options).map(([v, label]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => this.change({ [k]: v }) }, label);
        this.buttons.push([b, k, v]);
        return b;
      })));
    this.steps = h('div', { class: 'gl-steps', role: 'group', 'aria-label': 'The super-steps of the run' });
    this.box = h('div', { 'aria-live': 'polite' });
    this.sum = h('p', { role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Settings' }, h('div', { class: 'gl-set' }, ...groups)),
      h('section', { 'aria-label': 'The run' }, h('div', { class: 'gl-two' }, this.steps, this.box)),
      h('section', { 'aria-label': 'The whole run' }, this.sum,
        h('p', { class: 'gl-note' }, 'Our own small stand-in for LangGraph runs here, with a rule-based stand-in for the model.')));
    this.draw();
  }

  get value() { return this.now ? JSON.stringify(this.now) : undefined; }

  change(what) {
    this.now = { ...this.now, ...what };
    this.draw();
    window.LA.store.set(STORE, this.now);
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.buttons.forEach(([b, k, v]) => b.setAttribute('aria-pressed', String(this.now[k] === v)));
    const run = runOnce(this.now);
    this.now.row = Math.min(this.now.row, run.log.length);
    // Keep the buttons that exist, so that the keyboard focus stays where it is.
    while (this.steps.childElementCount > run.log.length) this.steps.lastElementChild.remove();
    while (this.steps.childElementCount < run.log.length) {
      const n = this.steps.childElementCount + 1;
      this.steps.append(h('button', { type: 'button', onclick: () => this.change({ row: n }) }));
    }
    run.log.forEach((s, i) => {
      const b = this.steps.children[i];
      b.setAttribute('aria-pressed', String(this.now.row === i + 1));
      b.replaceChildren(h('small', {}, String(i + 1)), h('span', { class: s.error ? 'bad' : '' }, s.node), h('small', {}, s.error ? 'fails' : short(s.update.messages[0])));
    });
    const s = run.log[this.now.row - 1];
    const fresh = s.error ? 0 : s.update.messages.length;
    const list = s.values.messages;
    this.box.replaceChildren(
      h('p', { class: 'gl-name' }, s.error ? `Super-step ${this.now.row} fails. The model was sent this:` : `messages after super-step ${this.now.row}`),
      h('ol', {}, ...list.map((m, i) => h('li', { class: i >= list.length - fresh ? 'gl-new' : '' }, short(m)))),
      h('p', { class: s.error ? 'bad' : '' }, s.error ? `The API answers: ${s.error}` : `model_calls: ${s.values.model_calls}. Next: ${s.next ?? 'END'}.`));
    const broken = run.log.at(-1).error;
    this.sum.className = broken ? 'bad' : '';
    this.sum.textContent = `${broken ? 'The run breaks. ' : ''}${plural(run.log.length, 'super-step')}, ${plural(run.calls.length, 'model call')}, ${plural(run.refunds.length, 'refund')}. Messages sent on each model call: ${run.calls.join(', ')}.`;
  }
}

/* ---------- flow: graph-run ---------- */

function graphRun(input) {
  const { merge, ending } = input ? JSON.parse(input) : START_VALUE;
  const run = runOnce({ merge, ending });

  /** The graph on top, the state under it. `from` and `at` name the arrow that was just followed. */
  const page = ({ at, from, values, fresh = 0, error = '' }) => (layer, api) => {
    const n = api.narrow;
    const X = n ? { start: 6, model: 86, tools: 246 } : { start: 60, model: 210, tools: 460 };
    const w = n ? 92 : 130;
    const top = 22;
    const low = 118;
    const on = (a, b) => from === a && at === b;
    api.text('start', X.start, top + 27, 'START', { muted: at !== 'START', k: null });
    api.box('model', X.model, top, w, 44, 'model', { on: at === 'model', cls: error ? 'gr-err' : '', k: null });
    api.box('tools', X.tools, top, w, 44, 'tools', { on: at === 'tools', k: null });
    api.box('end', X.model, low, w, 40, 'END', { on: at === 'END', k: null });
    api.arrow('a-start', X.start + 50, top + 22, X.model - 4, top + 22, { on: on('START', 'model'), k: null });
    api.arrow('a-ask', X.model + w + 2, top + 13, X.tools - 4, top + 13, { on: on('model', 'tools'), k: null });
    api.arrow('a-back', X.tools - 2, top + 32, X.model + w + 4, top + 32, { on: on('tools', 'model'), k: null });
    api.arrow('a-end', X.model + w / 2, top + 46, X.model + w / 2, low - 4, { on: on('model', 'END'), k: null });
    if (ending === 'code') {
      api.box('receipt', X.tools, low, w, 40, 'receipt', { on: at === 'receipt', k: null });
      api.arrow('a-receipt', X.tools + w / 2, top + 46, X.tools + w / 2, low - 4, { on: on('tools', 'receipt'), k: null });
      api.arrow('a-done', X.tools - 2, low + 20, X.model + w + 4, low + 20, { on: on('receipt', 'END'), k: null });
    }
    const y = 180;
    api.box('state', 6, y, n ? 348 : 708, 184, '', { k: null });
    api.text('state-name', 20, y + 24, `state: messages, and model_calls ${values.model_calls}`, { muted: true, k: null });
    values.messages.forEach((m, i) => api.text(`m-${i}`, 20, y + 50 + i * 23, `${i + 1}  ${short(m)}`, { size: 14, mono: true, on: i >= values.messages.length - fresh, k: null }));
    if (error) api.text('error', 20, y + 50 + values.messages.length * 23, n ? 'refused: 400' : error, { size: 14, cls: 'gr-err', k: null });
  };

  const steps = [{ caption: 'The input is merged into an empty state.', why: 'START is a name for the entry. No code of yours runs there.',
    render: page({ at: 'START', values: run.input, fresh: 1 }), data: { messages: 1 } }];
  let from = 'START';
  run.log.forEach((s, i) => {
    const nth = `Super-step ${i + 1}: ${s.node}.`;
    if (s.error) {
      steps.push({ caption: `${nth} The API refuses the list.`, why: 'The request that this result answers was overwritten.', render: page({ at: s.node, from, values: s.values, error: s.error }),
        data: { messages_sent: s.values.messages.length, error: s.error },
        ask: { q: 'The model is called again. How many messages is it sent?', kind: 'number', accept: s.values.messages.length, reveal: 'One. Without a reducer every update replaced the list.' } });
      return;
    }
    const m = s.update.messages[0];
    const step = { caption: `${nth} It returns one message.`, render: page({ at: s.node, from, values: s.values, fresh: 1 }), data: { update: { messages: [short(m)], ...(s.update.model_calls ? { model_calls: 1 } : {}) }, next: s.next ?? 'END' },
      why: s.node === 'receipt' ? 'Code writes the ending. No model is called.' : s.node === 'tools' ? `The shop runs ${m.name}. Then ${s.next} is next.` : s.next ? 'The last message has a request, so the route picks tools.' : 'There is no request, so the route picks END.' };
    if (s.node === 'tools' && m.name === 'refund_order') {
      step.ask = { q: 'The refund runs now. Which node comes after it?', kind: 'choice', choices: ['model', 'receipt', 'END'], accept: s.next,
        reveal: ending === 'code' ? 'receipt. The route after tools sees a refund that worked.' : 'model. The arrow from tools always leads back.' };
    }
    steps.push(step);
    from = s.node;
  });
  if (!run.log.at(-1).error) {
    steps.push({ caption: `END. ${plural(run.log.length, 'super-step')}, ${plural(run.calls.length, 'model call')}.`, why: 'No node is left, so the run is over and the state is returned.',
      render: page({ at: 'END', from, values: run.log.at(-1).values }), data: { super_steps: run.log.length, model_calls: run.calls.length, refunds: run.refunds } });
  }
  return { height: 372, steps };
}

if (!customElements.get('graph-lab')) customElements.define('graph-lab', GraphLab);
window.LA.flows.register('graph-run', graphRun);
