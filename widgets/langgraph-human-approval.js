// "LangGraph 3" lesson: the <pause-lab> and the flow "pause-and-again".
// The run up to the question comes from small-graph.js. What happens at the question and after it is a small copy of
// code/_lib/graph_pause.py for this one graph: the node stops, and every later process starts it from its first line.
// STAND-INS: our own graph code in place of LangGraph, and rules in place of a model. The reader is the person who decides.
import { h } from './shop-world.js';
import { ASK, makeAgent } from './small-graph.js';

const REASON = 'the lamp is under warranty, offer a new one';
const MOST = 5; // clicks that give no answer
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** clicks: [{do: 'none' | 'approve' | 'reject' | 'edit', amount?}]. own: is the mail in a node of its own? */
export function play({ own, clicks }) {
  const agent = makeAgent();
  agent.invoke({ messages: [{ role: 'user', content: ASK }], rule: 'full' });
  const asked = agent.records.find((r) => r.values.messages.at(-1)?.request?.name === 'refund_order');
  const { request } = asked.values.messages.at(-1);
  const now = { mails: 0, paid: [], calls: asked.values.model_calls, checkpoints: asked.id, starts: asked.id - 2, closing: null, waiting: true };
  const processes = [];
  let rows;
  const begin = (title, click) => { rows = []; processes.push({ title, rows, click }); };
  const row = (node, text, saved) => {
    now.starts += 1;
    if (saved) now.checkpoints += 1;
    rows.push({ node, text, checkpoint: saved ? now.checkpoints : null, mails: now.mails, paid: now.paid.length });
  };
  /** The node `tools` from its first line. Without a click there is no answer, so it stops. */
  const tools = (click) => {
    const mailed = own ? '' : 'sends the mail, ';
    if (!own) now.mails += 1;
    if (!click || click.do === 'none') return row('tools', `${mailed}asks, and stops`, false);
    let content = `nothing was refunded. Reason: ${REASON}`;
    let did = 'gets a no. Nothing runs';
    if (click.do !== 'reject') {
      const amount = click.do === 'edit' ? click.amount : request.args.amount;
      now.paid.push(amount);
      content = `refunded ${amount} euros on ${request.args.order_id}`;
      did = `gets the answer and pays ${amount}`;
      if (click.do === 'edit') content = `A person changed the amount from ${request.args.amount} to ${amount}: ${content}`;
    }
    now.waiting = false;
    row('tools', `${mailed}${did}`, true);
    now.calls += 1;
    now.closing = `Done: ${content}.`;
    row('model', 'writes the closing sentence', true);
  };

  begin('Process 1');
  for (const r of agent.records.slice(2, asked.id)) rows.push({ node: r.ran, text: r.ran === 'tools' ? 'reads the order' : `asks for ${r.values.messages.at(-1).request.name}`, checkpoint: r.id, mails: 0, paid: 0 });
  if (own) { now.mails += 1; row('mail', 'sends the mail', true); }
  tools(null);
  for (const click of clicks) {
    begin(`Process ${processes.length + 1}`, click);
    tools(click);
  }
  return { ...now, processes, request };
}

const CSS = `
.part > pause-lab { max-width: var(--wide); clear: right; }
pause-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
pause-lab p { margin: 0; line-height: 1.5; }
pause-lab section { padding: var(--box); }
pause-lab section + section { border-top: 1px solid var(--line); }
pause-lab .pl-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
pause-lab .pl-row > span { color: var(--muted); font-size: .9375rem; }
pause-lab .btn[aria-pressed=true] { border-color: var(--text); outline: 1px solid var(--text); }
pause-lab .pl-card { margin-bottom: .9rem; padding: .8rem 1rem; border: 1px solid var(--control); border-radius: 8px; background: var(--bg); }
pause-lab .pl-card b { font-weight: 600; }
pause-lab .pl-card code { display: block; margin-top: .3rem; overflow-wrap: anywhere; }
pause-lab .pl-amount { display: flex; align-items: center; gap: .5rem; }
pause-lab .pl-amount input { width: 5rem; }
pause-lab ol { margin: 0; padding: 0; list-style: none; }
pause-lab .pl-head { margin-top: .9rem; color: var(--muted); font-size: .9375rem; }
pause-lab .pl-head:first-child { margin-top: 0; }
pause-lab li { display: grid; grid-template-columns: 4rem minmax(0, 1fr) auto; gap: .6rem; align-items: baseline; padding: .4rem 0; border-bottom: 1px solid var(--line); font-size: .9375rem; }
pause-lab li b { font: 600 .875rem/1.4 var(--mono); }
pause-lab .pl-soft { color: var(--muted); font-size: .875rem; }
pause-lab .pl-note { margin-top: .7rem; color: var(--muted); font-size: .875rem; }
pause-lab .pl-sum { margin-top: 1rem; }
pause-lab .bad { color: var(--bad); }
@container (max-width: 480px) {
  pause-lab li { grid-template-columns: 4rem minmax(0, 1fr); }
  pause-lab li .pl-soft { grid-column: 2; }
}
.ft.pl-err { fill: var(--bad); }`;
if (!document.getElementById('pause-lab-css')) document.head.append(h('style', { id: 'pause-lab-css' }, CSS));

const STORE = 'pause-lab';
const FIRST = { own: false, clicks: [] };
const whole = (n) => Number.isInteger(n) && n >= 1 && n <= 60;

/** Settings from storage, or the first state when anything in them is wrong. */
function clean(saved) {
  const last = saved?.clicks?.length - 1;
  const fine = typeof saved?.own === 'boolean' && Array.isArray(saved.clicks) && saved.clicks.length <= MOST + 1
    && saved.clicks.every((c, i) => (c?.do === 'none') || (i === last && (['approve', 'reject'].includes(c?.do) || (c?.do === 'edit' && whole(c.amount)))));
  return fine ? { own: saved.own, clicks: saved.clicks } : { own: false, clicks: [] };
}

class PauseLab extends HTMLElement {
  connectedCallback() {
    if (this.now) return;
    this.now = clean(window.LA.store.get(STORE, null));
    const button = (label, action) => h('button', { type: 'button', class: 'btn', onclick: action }, label);
    this.places = [[false, 'in tools, before the question'], [true, 'in a node of its own']].map(([own, label]) => {
      const b = button(label, () => this.change({ own }));
      b.dataset.own = String(own);
      return b;
    });
    this.box = h('div', { class: 'pl-card' });
    this.amount = h('input', { type: 'number', min: '1', max: '60', step: '1', value: '30', 'aria-label': 'Amount in euros, 1 to 60' });
    this.said = h('p', { class: 'pl-note', role: 'alert' });
    this.answers = [
      button('Approve', () => this.decide({ do: 'approve' })),
      button('Reject', () => this.decide({ do: 'reject' })),
      h('span', { class: 'pl-amount' }, button('Pay another amount', () => {
        const amount = Number(this.amount.value);
        if (whole(amount)) this.decide({ do: 'edit', amount });
        else this.said.textContent = 'Give a whole number from 1 to 60. The customer paid 60.';
      }), this.amount),
      button('Start it again without an answer', () => this.decide({ do: 'none' })),
    ];
    this.again = button('Start over', () => { this.change({ clicks: [] }); this.answers[0].focus(); });
    this.list = h('div', {});
    this.sum = h('p', { role: 'status', class: 'pl-sum' });
    this.append(
      h('section', { 'aria-label': 'Setting' },
        h('div', { class: 'pl-row', role: 'group', 'aria-label': 'Where is the mail to the team sent?' }, h('span', {}, 'The mail “please approve” is sent'), ...this.places),
        h('p', { class: 'pl-note' }, 'If you change this, your clicks are done again.')),
      h('section', { 'aria-label': 'Your decision' }, this.box, h('div', { class: 'pl-row' }, ...this.answers, this.again), this.said),
      h('section', { 'aria-label': 'What ran' }, this.list, this.sum,
        h('p', { class: 'pl-note' }, 'Our own small stand-in for LangGraph runs here, with a rule-based stand-in for the model. No mail is sent.')));
    this.draw();
  }

  get value() { return this.now ? JSON.stringify(this.now) : undefined; }

  decide(what) {
    this.change({ clicks: [...this.now.clicks, what] });
    if (what.do !== 'none') this.again.focus();
  }

  change(what) {
    this.now = { ...this.now, ...what };
    this.said.textContent = '';
    this.draw();
    window.LA.store.set(STORE, this.now);
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const run = play(this.now);
    this.places.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.own === String(this.now.own))));
    const { name, args } = run.request;
    this.box.replaceChildren(...(run.waiting
      ? [h('b', {}, 'The graph waits for you. No process is running.'), h('code', {}, `${name}: ${args.order_id}, ${args.amount} euros`)]
      : [h('b', {}, 'The run is over. '), h('span', {}, run.closing)]));
    const full = this.now.clicks.length >= MOST;
    this.answers.forEach((el, i) => { const b = el.matches('button') ? el : el.querySelector('button'); b.disabled = !run.waiting || (i === 3 && full); });
    this.amount.disabled = !run.waiting;
    const how = { approve: 'with your yes', reject: 'with your no', edit: 'with your amount', none: 'without an answer' };
    this.list.replaceChildren(...run.processes.flatMap(({ title, rows, click }) => [
      h('p', { class: 'pl-head' }, click ? `${title}, ${how[click.do]}` : `${title}, the customer’s message`),
      h('ol', {}, ...rows.map((r) => h('li', {}, h('b', {}, r.node), h('span', {}, r.text),
        h('span', { class: 'pl-soft' }, r.checkpoint ? `saved as ${r.checkpoint}` : 'only the question is saved'))))]));
    this.sum.className = `pl-sum${run.mails > 1 ? ' bad' : ''}`;
    this.sum.textContent = `${plural(run.mails, 'mail')} sent. The shop has paid ${run.paid.length ? `${run.paid[0]} euros` : 'nothing'}. ${plural(run.checkpoints, 'checkpoint')}, ${plural(run.calls, 'model call')}, ${plural(run.starts, 'node start')}.`;
  }
}

/* ---------- flow: pause-and-again ---------- */

function pauseAndAgain(input) {
  const lab = input ? clean(JSON.parse(input)) : FIRST;
  const answered = lab.clicks.at(-1) && lab.clicks.at(-1).do !== 'none';
  const click = answered ? lab.clicks.at(-1) : { do: 'approve' };
  const run = play({ own: lab.own, clicks: [click] });
  const { own } = lab;
  const pays = run.paid[0] ?? 0;
  const code = own
    ? 'def mail(state):\n    send("please approve")\n\ndef tools(state):\n    request = last(state)\n    answer = interrupt(card)\n    if answer == "no":\n        return said_no\n    return run_tool(request)'
    : 'def tools(state):\n    request = last(state)\n    send("please approve")\n    answer = interrupt(card)\n    if answer == "no":\n        return said_no\n    return run_tool(request)';
  const at = own ? { mail: 2, first: 4, ask: 6, no: 8, pay: 9 } : { first: 1, mail: 3, ask: 4, no: 6, pay: 7 };

  /** Three boxes: the process, the saved row, and the world outside. */
  const page = ({ process, alive, line, saved, answer, mails, paid, hot }) => (layer, api) => {
    const n = api.narrow;
    const w = n ? 344 : 224;
    const spot = (i) => (n ? [8, 8 + i * 116] : [8 + i * 240, 24]);
    const box = (i, id, head, lines, on, dim) => {
      const [x, y] = spot(i);
      api.box(id, x, y, w, 104, '', { on, dim, k: null });
      api.text(`${id}-h`, x + 14, y + 24, head, { muted: true, k: null });
      lines.forEach(([t, cls], j) => api.text(`${id}-${j}`, x + 14, y + 52 + j * 26, t, { size: 15, cls: cls ?? '', k: null }));
    };
    box(0, 'proc', `process ${process}`, alive ? [[line], ['']] : [['gone'], ['']], hot === 'proc', !alive);
    box(1, 'saved', 'saved in the database', [[saved], [answer]], hot === 'saved');
    box(2, 'world', 'the world outside', [[`mails: ${mails}`, mails > 1 ? 'pl-err' : ''], [`paid: ${paid || 'nothing'}`]], hot === 'world');
  };
  const steps = [];
  const now = { process: 1, alive: true, line: '', saved: 'the request: refund 60', answer: '', mails: 0, paid: 0, hot: 'proc' };
  const step = (caption, why, line, change, ask) => {
    Object.assign(now, change);
    steps.push({ caption, why, line, render: page({ ...now }), data: { process: now.process, mails: now.mails, paid: now.paid }, ...(ask ? { ask } : {}) });
  };
  const mail = (n) => step(n === 1 ? 'The mail goes out.' : 'The mail goes out a second time.', n === 1 ? '' : 'The code does not know that it has run before.', at.mail, { line: 'sends the mail', mails: n, hot: 'world' });

  if (own) {
    mail(1);
    step('The node mail is done, so a checkpoint is saved.', 'This node will not run again.', at.mail, { line: 'mail is done', saved: 'next: tools', hot: 'saved' });
  }
  step('The node tools starts at its first line.', 'The state holds the request: refund 60 euros.', at.first, { line: 'tools, first line', hot: 'proc' });
  if (!own) mail(1);
  step('interrupt() finds no answer. It stops the node.', 'It raises an exception. The question is saved beside the checkpoint.', at.ask, { line: 'stops at interrupt()', saved: 'question: refund 60?', answer: 'answer: none', hot: 'saved' });
  step('The process can end. Nothing is waiting in memory.', 'A person may answer in a minute or in a week.', at.ask, { alive: false, hot: '' });
  step(`${answered ? 'Your' : 'An'} answer arrives: ${{ approve: 'approve', reject: 'reject', edit: `pay ${click.amount}` }[click.do]}.`, answered ? 'It is the last one you gave above.' : 'You have not answered yet, so this is an example.', at.ask, { process: 2, alive: true, line: 'loads the state', answer: `answer: ${click.do}`, hot: 'saved' });
  step('The node tools starts again, at its first line.', 'Python cannot jump back into the middle of a function that has ended.', at.first, { line: 'tools, first line', hot: 'proc' },
    { q: 'The node will now run to its end. How many mails will have been sent in all?', kind: 'number', accept: run.mails, reveal: own ? '1. The mail is in a node that had finished.' : '2. The line that sends it stands before the question, so it runs again.' });
  if (!own) mail(2);
  step('interrupt() finds the answer and returns it.', 'This time it is an ordinary function call.', at.ask, { line: 'has the answer', hot: 'proc' });
  if (pays) step(`The refund runs: ${pays} euros.`, 'Only now, after the answer.', at.pay, { line: 'pays', paid: pays, hot: 'world' });
  else step('The answer is no. The tool does not run.', 'The model gets a result that says why.', at.no, { line: 'returns the reason', hot: 'proc' });
  step('The node is done. Its checkpoint is saved, and model is next.', `In all: ${plural(run.mails, 'mail')}, ${pays ? `${pays} euros paid` : 'nothing paid'}.`, pays ? at.pay : at.no, { line: 'tools is done', saved: 'next: model', answer: '', hot: 'saved' });
  return { code, height: 150, steps };
}

if (!customElements.get('pause-lab')) customElements.define('pause-lab', PauseLab);
window.LA.flows.register('pause-and-again', pauseAndAgain);
