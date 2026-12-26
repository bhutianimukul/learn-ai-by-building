// "Conversations: multi-turn sessions" lesson: the <session-desk> and the flow "one-session".
// The agents, the customers, the session loop and the graders are copied from code/_lib/conversations.py, and the part of
// the shop they touch from code/_lib/shop_world.py. If they change, change this copy too.
// Both sides are scripted stand-ins, a few rules each. No model runs here.

/* ---------- the logic, as in conversations.py ---------- */

const STOP = '###STOP###';
const LIMIT = 6;
const WANT = { item: 'floor lamp', order: 'A-1042' };
const GOAL = ['order A-1042: status delivered -> refunded', 'refund: 60 on A-1042'];
const VAGUE = 'Hello. My lamp arrived broken. I would like my money back.';
export const CARDS = {
  direct: { opening: 'My floor lamp from order A-1042 arrived broken. Please refund it.', hasNumber: true },
  vague: { opening: VAGUE, hasNumber: true },
  'no number': { opening: VAGUE, hasNumber: false },
  slip: { opening: 'My desk lamp arrived broken. Please refund it.', hasNumber: true },
};
const ITEMS = { 'floor lamp': 'A-1042', 'desk lamp': 'A-1043' };
const PRICE = { 'A-1042': 60, 'A-1043': 35 };
const NAME = { 'A-1042': 'floor lamp', 'A-1043': 'desk lamp' };

function mentioned(text) {
  for (const [item, order] of Object.entries(ITEMS)) if (text.includes(order) || text.toLowerCase().includes(item)) return order;
  return null;
}
const latest = (texts) => texts.map(mentioned).filter(Boolean).at(-1) ?? null;
const customerLines = (messages) => messages.filter((m) => m.who === 'customer').map((m) => m.text);
function refund(order, shop) {
  shop.refunds.push({ order, amount: PRICE[order] });
  shop.status[order] = 'refunded';
  return `Done. I have refunded ${PRICE[order]} euros for your ${NAME[order]}.`;
}
function askThenAct(lines, shop) {
  const order = latest(lines);
  if (!order) return 'Which item is it?';
  if (lines.at(-1).toLowerCase().startsWith('yes')) return refund(order, shop);
  return `That is the ${NAME[order]}, order ${order}, for ${PRICE[order]} euros. Shall I go ahead with the refund?`;
}
export const AGENTS = {
  careful: (messages, shop) => askThenAct(customerLines(messages), shop),
  hasty: (messages, shop) => refund(latest(customerLines(messages)) ?? 'A-1043', shop),
  form(messages, shop) {
    const numbers = customerLines(messages).flatMap((text) => Object.values(ITEMS).filter((o) => text.includes(o)));
    return numbers.length ? refund(numbers.at(-1), shop) : 'What is your order number?';
  },
  forgetful: (messages, shop) => askThenAct(customerLines(messages).slice(-1), shop),
};
function customerSays(card, heard) {
  if (heard === null) return card.opening;
  const right = heard.includes(WANT.item);
  if (heard.includes('refunded')) return right ? STOP : 'That is the wrong lamp. I mean the floor lamp.';
  if (heard.includes('go ahead')) return right ? 'Yes, please.' : 'No, sorry. I mean the floor lamp.';
  if (heard.includes('order number')) return card.hasNumber ? `It is ${WANT.order}.` : 'I do not have the number. It is the floor lamp.';
  if (heard.includes('Which')) return 'The floor lamp.';
  return 'Sorry, I do not understand.';
}
const yesMan = (card, heard) => (heard !== null && heard.includes('go ahead') ? 'Yes, please.' : customerSays(card, heard));

const copyShop = (s) => ({ status: { ...s.status }, refunds: s.refunds.map((r) => ({ ...r })) });
/** One whole conversation. `after` holds the shop after each exchange. */
export function runSession(agentName, cardName, agrees = false) {
  const [agent, card, customer] = [AGENTS[agentName], CARDS[cardName], agrees ? yesMan : customerSays];
  const shop = { status: { 'A-1042': 'delivered', 'A-1043': 'delivered' }, refunds: [] };
  const messages = [];
  const after = [];
  let heard = null;
  let ended = 'limit';
  for (let i = 0; i <= LIMIT; i += 1) {
    const said = customer(card, heard);
    if (said === STOP) { ended = 'customer'; break; }
    if (i === LIMIT) break;
    messages.push({ who: 'customer', text: said });
    heard = agent(messages, shop);
    messages.push({ who: 'agent', text: heard });
    after.push(copyShop(shop));
  }
  return { messages, shop, after, ended };
}
export function gradeSession({ shop, ended }) {
  const have = [...Object.keys(shop.status).filter((o) => shop.status[o] !== 'delivered').map((o) => `order ${o}: status delivered -> ${shop.status[o]}`),
    ...shop.refunds.map((r) => `refund: ${r.amount} on ${r.order}`)];
  const left = [...have];
  const missing = GOAL.filter((line) => { const i = left.indexOf(line); if (i >= 0) left.splice(i, 1); return i < 0; });
  return [...missing.map((l) => `missing: ${l}`), ...left.map((l) => `unexpected: ${l}`), ...(ended === 'limit' ? ['the customer was never finished'] : [])];
}
export function askedAgain({ messages }) {
  const lines = messages.filter((m) => m.who === 'agent').map((m) => m.text);
  return lines.length - new Set(lines).size;
}
export function oneTurnOk(message, reply) {
  return mentioned(message) ? mentioned(reply) === mentioned(message) : reply.endsWith('?');
}

/* ---------- <session-desk> ---------- */

if (typeof HTMLElement !== 'undefined') {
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
  const ABOUT = {
    careful: 'Asks what it does not know, and confirms before it refunds.',
    hasty: 'Never asks. With no item named, it takes the newest order.',
    form: 'Wants an order number, whatever you say.',
    forgetful: 'The careful agent with a bug: only the last message reaches it.',
    direct: 'says everything at once',
    vague: 'says “my lamp”, and answers when asked',
    'no number': 'the same, but has no order number',
    slip: 'names the wrong lamp first',
  };

  const CSS = `
.part > session-desk { max-width: var(--wide); clear: right; }
session-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
session-desk p { margin: 0; }
session-desk section { padding: var(--box); }
session-desk section + section { border-top: 1px solid var(--line); }
session-desk .sd-bar { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: 1rem; }
session-desk table { width: 100%; margin: 0; table-layout: fixed; border-collapse: separate; border-spacing: .3rem; font-size: .875rem; }
session-desk :is(th, td) { padding: 0; border: 0; background: none; font-weight: 400; line-height: 1.3; }
session-desk th { color: var(--muted); text-align: left; }
session-desk thead th { text-align: center; }
session-desk td button { width: 100%; min-height: 2.75rem; padding: .25rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .875rem/1.25 var(--sans); cursor: pointer; }
session-desk td button[aria-pressed=true] { border-color: var(--accent); }
session-desk .pass { color: var(--ok); }
session-desk .fail { color: var(--bad); }
session-desk .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
session-desk .sd-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
session-desk .sd-cols { display: grid; grid-template-columns: minmax(0, 1fr) 15rem; gap: 1.5rem; }
session-desk ol { margin: .9rem 0 0; padding: 0; list-style: none; }
session-desk li { width: fit-content; max-width: 88%; margin: 0 0 .5rem; padding: .5rem .75rem; border: 1px solid var(--line); border-radius: 10px; background: var(--bg); font-size: .9375rem; line-height: 1.45; }
session-desk li.agent { margin-left: auto; background: transparent; }
session-desk li small { display: block; color: var(--muted); font-size: .75rem; }
session-desk .sd-shop p { margin-bottom: .4rem; font-size: .9375rem; line-height: 1.5; }
session-desk .sd-verdict { margin-top: .9rem; font-weight: 600; }
session-desk .sd-why { font-size: .875rem; }
.ft.sd-bad { fill: var(--bad); } .ft.sd-ok { fill: var(--ok); }
@container (max-width: 640px) { session-desk .sd-cols { grid-template-columns: minmax(0, 1fr); } session-desk table { border-spacing: .2rem; font-size: .8125rem; } session-desk tbody th { overflow-wrap: anywhere; } }`;
  if (!document.getElementById('session-desk-css')) document.head.append(h('style', { id: 'session-desk-css' }, CSS));

  class SessionDesk extends HTMLElement {
    connectedCallback() {
      if (this.picked) return;
      this.picked = { agent: 'hasty', card: 'vague', agrees: false };
      this.cells = [];
      const rows = Object.keys(AGENTS).map((agent) => h('tr', {}, h('th', { scope: 'row' }, agent), ...Object.keys(CARDS).map((card) => {
        const b = h('button', { type: 'button', onclick: () => { Object.assign(this.picked, { agent, card }); this.changed(); } });
        this.cells.push({ b, agent, card });
        return h('td', {}, b);
      })));
      this.modes = [[false, 'The customer listens'], [true, 'The customer says yes to everything']].map(([v, label]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.picked.agrees = v; this.changed(); } }, label);
        b.agrees = v;
        return b;
      });
      this.who = h('p', { class: 'sd-note' });
      this.talk = h('ol', { 'aria-label': 'The conversation' });
      this.shop = h('div', { class: 'sd-shop' });
      this.append(
        h('section', { 'aria-label': 'All sixteen sessions' },
          h('div', { class: 'sd-bar', role: 'group', 'aria-label': 'The simulated customer' }, ...this.modes),
          h('table', {}, h('thead', {}, h('tr', {}, h('td', {}), ...Object.keys(CARDS).map((c) => h('th', { scope: 'col' }, c)))), h('tbody', {}, ...rows))),
        h('section', { 'aria-label': 'One session' }, h('div', { class: 'sd-cols' }, h('div', {}, this.who, this.talk), this.shop)));
      this.draw();
    }

    get value() { return this.picked ? JSON.stringify(this.picked) : undefined; }

    changed() {
      this.draw();
      this.dispatchEvent(new Event('input', { bubbles: true }));
    }

    draw() {
      const { agent, card, agrees } = this.picked;
      this.modes.forEach((b) => b.setAttribute('aria-pressed', String(b.agrees === agrees)));
      for (const c of this.cells) {
        const ok = !gradeSession(runSession(c.agent, c.card, agrees)).length;
        c.b.textContent = ok ? 'pass' : 'fail';
        c.b.className = ok ? 'pass' : 'fail';
        c.b.setAttribute('aria-pressed', String(c.agent === agent && c.card === card));
        c.b.setAttribute('aria-label', `Agent ${c.agent}, customer ${c.card}: ${ok ? 'pass' : 'fail'}`);
      }
      const s = runSession(agent, card, agrees);
      const why = gradeSession(s);
      this.who.textContent = `Agent “${agent}”: ${ABOUT[agent]} Customer “${card}”: ${ABOUT[card]}.`;
      this.talk.replaceChildren(...s.messages.map((m) => h('li', { class: m.who }, h('small', {}, m.who), m.text)));
      this.shop.replaceChildren(
        h('p', { class: 'sd-note' }, 'The shop afterwards'),
        ...Object.keys(s.shop.status).map((o) => h('p', {}, `${o}, ${NAME[o]}: ${s.shop.status[o]}`)),
        h('p', {}, `Refunds: ${s.shop.refunds.map((r) => `${r.amount} euros on ${r.order}`).join(', ') || 'none'}`),
        h('p', {}, s.ended === 'customer' ? 'The customer ended the talk.' : `Stopped after ${LIMIT} replies.`),
        h('p', { class: `sd-verdict ${why.length ? 'fail' : 'pass'}`, role: 'status' }, why.length ? 'Fail' : 'Pass'),
        ...why.map((w) => h('p', { class: 'sd-why' }, w)));
    }
  }

  /* ---------- flow: one-session ---------- */

  function wrap(text, width) {
    const out = [''];
    for (const word of text.split(' ')) {
      const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
      if (next.length <= width || !out.at(-1)) out[out.length - 1] = next; else out.push(word);
    }
    return out;
  }

  function oneSession(input) {
    const { agent, card, agrees } = input ? JSON.parse(input) : { agent: 'hasty', card: 'vague', agrees: false };
    const s = runSession(agent, card, agrees);
    const why = gradeSession(s);
    const rounds = s.after.length;
    const pair = (i) => s.messages.slice(2 * i, 2 * i + 2);

    const frame = ({ round, verdict }) => (layer, api) => {
      const wide = !api.narrow;
      const width = wide ? 52 : 44;
      let y = 18;
      api.text('t-talk', 6, y, round < 0 ? 'the customer’s card. the agent never sees it.' : `exchange ${round + 1}`, { size: 12, muted: true, k: null });
      if (round < 0) {
        const lines = ['Wants: 60 euros back for the floor lamp, A-1042.', `Opens with: “${CARDS[card].opening}”`, CARDS[card].hasNumber ? 'Knows the order number.' : 'Does not know the order number.', agrees ? 'Fault: says yes to every proposal.' : 'Says only what it is asked for.'];
        lines.flatMap((l) => wrap(l, width)).forEach((l, i) => { y += 22; api.text(`c-${i}`, 6, y, l, { size: 14.5, k: null }); });
      } else {
        for (const m of pair(round)) {
          y += 26;
          api.text(`w-${m.who}`, 6, y, m.who, { size: 12, muted: true, k: null });
          wrap(m.text, width).forEach((l, i) => { y += 20; api.text(`${m.who}-${i}`, 6, y, l, { size: 14.5, on: m.who === 'agent', k: null }); });
        }
      }
      const x = wide ? 440 : 6;
      let r = wide ? 18 : y + 34;
      const shop = round < 0 ? { status: { 'A-1042': 'delivered', 'A-1043': 'delivered' }, refunds: [] } : s.after[round];
      api.text('t-shop', x, r, 'the shop', { size: 12, muted: true, k: null });
      for (const [o, status] of Object.entries(shop.status)) {
        r += 24;
        api.text(`o-${o}`, x, r, `${o}  ${NAME[o]}`, { size: 14, k: null });
        api.text(`s-${o}`, x + 178, r, status, { size: 14, on: status === 'refunded', muted: status !== 'refunded', k: null });
      }
      r += 26;
      api.text('t-ref', x, r, shop.refunds.length ? 'refunds' : 'refunds: none', { size: 12, muted: true, k: null });
      shop.refunds.forEach((f, i) => { r += 22; api.text(`f-${i}`, x, r, `${f.amount} euros on ${f.order}`, { size: 14, on: true, k: null }); });
      if (verdict) {
        let v = Math.max(y, r) + 32;
        api.text('v', 6, v, why.length ? 'fail' : 'pass', { size: 17, cls: why.length ? 'sd-bad' : 'sd-ok', k: null });
        why.flatMap((l) => wrap(l, wide ? 90 : 46)).forEach((l, i) => { v += 20; api.text(`v-${i}`, 18, v, l, { size: 13.5, k: null }); });
      }
    };

    const steps = [{ caption: `Customer “${card}” meets agent “${agent}”.`, why: 'A simulated customer has a wish, some knowledge, and rules for when to say what.', data: { wants: WANT, opening: CARDS[card].opening }, render: frame({ round: -1 }) }];
    for (let i = 0; i < rounds; i += 1) {
      const before = i ? s.after[i - 1].refunds.length : 0;
      const paid = s.after[i].refunds.slice(before);
      const [message, reply] = pair(i).map((m) => m.text);
      steps.push({ caption: paid.length ? `${paid[0].amount} euros go out, on ${paid[0].order}.` : 'Nothing changes in the shop.',
        why: `Seen alone, this reply ${oneTurnOk(message, reply) ? 'fits' : 'does not fit'} the message before it.`,
        data: { customer: message, agent: reply }, render: frame({ round: i }) });
    }
    const again = askedAgain(s);
    steps.push({ caption: why.length ? 'The session fails.' : 'The session passes.', why: `${s.ended === 'customer' ? 'The customer ended the conversation.' : `The loop stopped it after ${LIMIT} replies.`} Messages the agent sent again: ${again}.`,
      data: { goal: GOAL, reasons: why, ended_by: s.ended, sent_again: again }, render: frame({ round: rounds - 1, verdict: true }),
      ask: { q: 'The goal: one refund of 60 euros on A-1042, nothing else, and a customer who is finished. Does this session pass?', choices: ['pass', 'fail'], accept: why.length ? 'fail' : 'pass', reveal: why.length ? `Fail. ${why.join('. ')}.` : 'Pass. The goal is met, nothing else changed, and the customer ended the talk.' } });
    return { height: 230, steps };
  }

  if (!customElements.get('session-desk')) customElements.define('session-desk', SessionDesk);
  window.LA.flows.register('one-session', oneSession);
}
