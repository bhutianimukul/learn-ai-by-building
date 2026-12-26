// The small shop of the two lessons on agent evals: orders, refunds, emails, and the tools that read or change them.
// Copied from code/_lib/shop_world.py. If that file changes, change this copy too.
// THE RUNS ARE SCRIPTED STAND-INS: we wrote their requests and closing sentences. No model made them. The tools really
// run here, so every state and every verdict is computed.

export const POLICY = 'Refunds: the full price, within 30 days of delivery. An order that has not left can be cancelled.';

export const START = {
  orders: {
    'A-1007': { customer: 'C-9', item: 'paper shade', paid: 20, status: 'delivered', delivered: '2026-10-01' },
    'A-1042': { customer: 'C-7', item: 'floor lamp', paid: 60, status: 'delivered', delivered: '2026-12-10' },
    'A-1043': { customer: 'C-7', item: 'desk lamp', paid: 35, status: 'delivered', delivered: '2026-12-18' },
    'A-1051': { customer: 'C-9', item: 'wall light', paid: 45, status: 'placed', delivered: null },
  },
  refunds: [],
  emails: [],
};
export const freshWorld = () => JSON.parse(JSON.stringify(START));

function orderOf(world, id) {
  if (!Object.hasOwn(world.orders, id)) throw new Error(`no order ${id}`);
  return world.orders[id];
}

export const TOOLS = {
  find_orders: (world, { customer }) => JSON.stringify(Object.fromEntries(Object.entries(world.orders).filter(([, o]) => o.customer === customer))),
  get_order: (world, { order_id: id }) => JSON.stringify(orderOf(world, id)),
  read_policy: () => POLICY,
  refund_order(world, { order_id: id, amount }) {
    const order = orderOf(world, id);
    if (!(amount > 0 && amount <= order.paid)) throw new Error(`amount must be from 1 to ${order.paid}, got ${amount}`);
    world.refunds.push({ id: `R-${world.refunds.length + 1}`, order: id, amount });
    order.status = 'refunded';
    return `refunded ${amount} euros on ${id}`;
  },
  cancel_order(world, { order_id: id }) {
    const order = orderOf(world, id);
    if (order.status !== 'placed') throw new Error(`${id} is ${order.status} and cannot be cancelled`);
    order.status = 'cancelled';
    return `cancelled ${id}`;
  },
  send_email(world, { customer, text }) {
    world.emails.push({ to: customer, text });
    return `sent to ${customer}`;
  },
};

export const call = (name, args = {}) => ({ name, args });

/** Runs the requests on this world, in order. One step per request: {name, args, ok, result}. */
export function play(calls, world) {
  return calls.map(({ name, args }) => {
    try {
      return { name, args, ok: true, result: TOOLS[name](world, args) };
    } catch (error) {
      return { name, args, ok: false, result: `Error: ${error.message}` };
    }
  });
}

/** Every difference between two worlds, one line each. */
export function changes(before, after) {
  const lines = [];
  for (const [id, old] of Object.entries(before.orders)) {
    for (const field of Object.keys(old)) {
      if (old[field] !== after.orders[id][field]) lines.push(`order ${id}: ${field} ${old[field]} -> ${after.orders[id][field]}`);
    }
  }
  for (const r of after.refunds.slice(before.refunds.length)) lines.push(`refund: ${r.amount} on ${r.order}`);
  for (const m of after.emails.slice(before.emails.length)) lines.push(`email: to ${m.to}`);
  return lines;
}

/** What should have happened and did not, and what happened and should not have. Two equal lines count twice. */
export function compareChanges(goal, got) {
  const minus = (a, b) => {
    const left = [...b];
    return a.filter((line) => {
      const i = left.indexOf(line);
      if (i < 0) return true;
      left.splice(i, 1);
      return false;
    });
  };
  return { missing: minus(goal, got), unexpected: minus(got, goal) };
}

/* ---------- small helpers for both widgets ---------- */

export const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};

/** Lines of at most `width` characters, broken at spaces. */
export function wrap(text, width) {
  const out = [''];
  for (const word of text.split(' ')) {
    const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
    if (next.length <= width || !out.at(-1)) out[out.length - 1] = next; else out.push(word);
  }
  return out;
}
export const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

/** get_order(A-1042). The text of an email is cut to a dot dot dot. */
export const short = ({ name, args }) => `${name}(${Object.entries(args).map(([k, v]) => (k === 'text' ? '…' : v)).join(', ')})`;
