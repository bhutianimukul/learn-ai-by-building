// The refund agent as a graph, with a checkpointer: a copy of code/_lib/small_graph.py and code/_lib/graph_shop.py for the
// widgets of "LangGraph 1" and "LangGraph 2". If one of those files changes, change this copy too.
// It is a STAND-IN FOR LANGGRAPH and shares no code with it. THE MODEL IS A STAND-IN too: a few rules that we wrote.
// ponytail: only this one graph, one node per super-step. The Python version runs any graph.

export const ASK = 'The floor lamp from order A-1042 arrived broken. Please refund it.';
const ORDERS = { 'A-1042': { item: 'floor lamp', paid: 60 }, 'A-1043': { item: 'desk lamp', paid: 35 } };
export const START = '__start__';
const copy = (x) => JSON.parse(JSON.stringify(x));

/** The shop. It is outside the graph: no checkpoint holds it. `calls` has one entry per model call: the messages sent. */
export const freshShop = () => ({ refunds: [], keys: new Map(), calls: [] });

function askModel(shop, messages, rule) {
  shop.calls.push(messages.length);
  const asked = new Set(messages.filter((m) => m.request).map((m) => m.request.id));
  const answered = new Set(messages.filter((m) => m.role === 'tool').map((m) => m.id));
  if ([...answered].some((id) => !asked.has(id))) throw new Error('400: a tool result without the request it answers');
  if ([...asked].some((id) => !answered.has(id))) throw new Error('400: a request without its result');
  const last = messages.findLastIndex((m) => m.role === 'user');
  const results = Object.fromEntries(messages.slice(last).filter((m) => m.role === 'tool').map((m) => [m.name, m.content]));
  const say = (content) => ({ role: 'assistant', content });
  const order = messages[last].content.match(/A-\d+/)?.[0];
  if (!order) {
    const earlier = messages.slice(0, last).filter((m) => m.role === 'user').map((m) => m.content);
    return say(earlier.length ? `Earlier you wrote: ${earlier.join(' / ')}` : 'I see no earlier message.');
  }
  const request = (name, args) => ({ ...say(''), request: { id: `req-${shop.calls.length}`, name, args } });
  if (!('get_order' in results)) return request('get_order', { order_id: order });
  if (!('refund_order' in results) && !results.get_order.startsWith('Error')) {
    const { paid } = JSON.parse(results.get_order);
    return request('refund_order', { order_id: order, amount: rule === 'full' ? paid : Math.floor(paid / 2) });
  }
  return say('refund_order' in results ? `Done: ${results.refund_order}.` : 'I cannot find that order.');
}

function runTool(shop, { id, name, args }) {
  const order = ORDERS[args.order_id];
  let content;
  if (!order) content = `Error: no order ${args.order_id}`;
  else if (name === 'get_order') content = `{"item": "${order.item}", "paid": ${order.paid}}`;
  else {
    shop.refunds.push(args.amount);
    content = `refunded ${args.amount} euros on ${args.order_id}`;
  }
  return { role: 'tool', id, name, content };
}

/** key: 'none' | 'request' | 'order' */
function runWithKey(shop, request, key) {
  if (key === 'none' || request.name !== 'refund_order') return runTool(shop, request);
  const k = key === 'request' ? request.id : `refund:${request.args.order_id}`;
  if (!shop.keys.has(k)) shop.keys.set(k, runTool(shop, request));
  return { ...shop.keys.get(k), id: request.id };
}

/** merge: 'append' | 'replace' (messages without a reducer). ending: 'model' | 'code' (the node `receipt`). */
export function makeAgent({ shop = freshShop(), merge = 'append', ending = 'model', key = 'none' } = {}) {
  const records = []; // oldest first: {id, parent, source, step, values, next, ran, given}
  const nodes = {
    model: (s) => ({ messages: [askModel(shop, s.messages, s.rule ?? 'full')], model_calls: 1 }),
    tools: (s) => ({ messages: [runWithKey(shop, s.messages.at(-1).request, key)] }),
    receipt: (s) => ({ messages: [{ role: 'assistant', content: `Done: ${s.messages.at(-1).content}.` }] }),
  };
  const mergeInto = (values, update) => {
    const out = copy(values);
    for (const [k, v] of Object.entries(copy(update))) {
      if (k === 'messages' && merge === 'append') out.messages = [...out.messages, ...v];
      else if (k === 'model_calls') out.model_calls += v;
      else out[k] = v;
    }
    return out;
  };
  const after = (ran, { messages }) => {
    const last = messages.at(-1);
    if (ran === 'model') return last.request ? 'tools' : null;
    if (ran === 'tools') return ending === 'code' && last.name === 'refund_order' && last.content.startsWith('refunded') ? 'receipt' : 'model';
    return ran === START ? 'model' : null;
  };
  const save = (r) => { records.push({ ...r, id: records.length + 1, refunds: [...shop.refunds] }); return records.at(-1); };
  const at = (id) => (id ? records[id - 1] : records.at(-1));

  return {
    shop,
    records,
    at,
    log: [], // one {node, update, values, next} per super-step of the last run; a failed one has `error`
    /** given: new input, or null to go on. id: the checkpoint to go on from; without one, the newest. */
    invoke(given, id) {
      this.log = [];
      let now = at(id);
      if (given) {
        const values = now ? now.values : { ...(merge === 'append' ? { messages: [] } : {}), model_calls: 0 };
        now = save({ values, next: START, source: 'input', step: now ? now.step + 1 : -1, ran: null, parent: now?.id ?? null, given });
      } else if (id && now.next && (!['update', 'fork'].includes(now.source) || now !== at())) {
        now = save({ ...now, source: 'fork', step: now.step + 1, parent: now.id });
      }
      while (now.next) {
        const node = now.next;
        let update = now.given;
        if (node !== START) {
          try { update = nodes[node](copy(now.values)); } catch (error) {
            this.log.push({ node, error: error.message, values: now.values });
            throw error;
          }
        }
        const values = mergeInto(now.values, update);
        const next = after(node, values);
        if (node !== START) this.log.push({ node, update, values, next });
        now = save({ values, next, source: 'loop', step: now.step + 1, ran: node, parent: now.id, given: null });
      }
      return now.values;
    },
    /** A new checkpoint, as if the node that made checkpoint `id` had returned `values`. Returns its id. */
    updateState(id, update) {
      const old = at(id);
      if (!old.ran) throw new Error('Ambiguous update, specify as_node');
      const values = mergeInto(old.values, update);
      return save({ values, next: after(old.ran, values), source: 'update', step: old.step + 1, ran: old.ran, parent: old.id, given: null }).id;
    },
  };
}

/** One message on one line. */
export function short(m) {
  if (!m) return '(empty)';
  if (m.request) return `asks ${m.request.name}${m.request.args.amount ? `, ${m.request.args.amount} euros` : ''}`;
  if (m.role === 'user') return 'customer: refund, please';
  return m.role === 'tool' ? `result: ${m.name === 'get_order' ? 'the order, 60 paid' : m.content.replace(/ on .*/, '')}` : m.content.replace(/ on .*/, '');
}
