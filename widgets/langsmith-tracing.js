// "LangGraph 4: tracing with LangSmith" lesson: the <run-tree> and the flow "open-runs".
// A port of code/_lib/run_tree.py: the same calls in the same order on the same simulated clock, watched by the same small
// tracer. If that file changes, change this copy too. LangSmith is not used and no model runs. We chose every duration.

/* ---------- the port ---------- */

const ORDER = '{"item": "floor lamp", "paid": 60}';
export const VERSIONS = {
  shipped: ['The agent as it is', {}],
  wait: ['The wait is 100 ms', { wait: 100 }],
  rules: ['The wait is 100 ms, instructions grew by 2,000 tokens', { wait: 100, instructions: 2700 }],
  skip: ['pay is not decorated', { skip: 'pay' }],
  thread: ['refund runs in a new thread', { newThread: 'refund_order' }],
};

export function trace({ wait = 1500, instructions = 700, skip = '', newThread = '' } = {}) {
  const runs = [];
  let now = 0, current = null;
  /** Runs `body` as a run, as the decorator does. `body` returns the output, or throws. */
  const run = (name, type, input, body) => {
    if (name === skip) return body(null);
    const before = current;
    if (name === newThread) current = null;                    // an empty context
    const id = `r${String(runs.length + 1).padStart(2, '0')}`;
    const me = { id, name, type, parent: current?.id ?? null, trace: current?.trace ?? id, start: now, end: null, input, output: null, error: null, tokens: 0 };
    runs.push(me);
    current = me;
    try { me.output = body(me); return me.output; } catch (e) { me.error = `Busy: ${e.message}`; throw e; } finally { current = before; me.end = now; }
  };
  const model = (messages, output) => run('model', 'chain', `the state, ${messages} ${messages === 1 ? 'message' : 'messages'}`, () => {
    now += 2;
    run('call_model', 'llm', `${messages} ${messages === 1 ? 'message' : 'messages'}`, (me) => {
      const given = instructions + 60 * messages, written = output.startsWith('asks') ? 30 : 60;
      now += 300 + Math.floor(given / 10) + 10 * written;
      if (me) me.tokens = given + written;
      return output;
    });
    return 'one message';
  });
  const tools = (messages, body) => run('tools', 'chain', `the state, ${messages} messages`, () => { now += 2; body(); return 'one tool result'; });
  run('refund_agent', 'chain', 'The floor lamp from order A-1042 arrived broken. Please refund it.', () => {
    model(1, 'asks for get_order(A-1042)');
    tools(2, () => run('get_order', 'tool', 'A-1042', () => { now += 40; return ORDER; }));
    model(3, 'asks for refund_order(A-1042, 60)');
    tools(4, () => run('refund_order', 'tool', 'A-1042, 60', () => {
      run('check_rules', 'retriever', 'A-1042', () => { now += 120; return 'a broken item may be refunded in full'; });
      for (let attempt = 1; ; attempt++) {
        try {
          return run('pay', 'tool', 'A-1042, 60', () => {
            now += attempt === 1 ? 400 : 250;
            if (attempt === 1) throw new Error('the payment service is busy, try again');
            return 'refunded 60 euros on A-1042';
          });
        } catch { now += wait; }
      }
    }));
    model(5, 'Done: refunded 60 euros on A-1042.');
    return 'Done: refunded 60 euros on A-1042.';
  });
  return runs;
}
export const lasted = (r) => r.end - r.start;
export const ownTime = (r, runs) => lasted(r) - runs.filter((c) => c.parent === r.id).reduce((s, c) => s + lasted(c), 0);
export function dotted(r, runs) {
  const own = `${String(r.start).padStart(6, '0')}Z${r.id}`;
  const parent = runs.find((p) => p.id === r.parent);
  return parent ? `${dotted(parent, runs)}.${own}` : own;
}
const treeOrder = (runs) => runs.map((r) => [dotted(r, runs), r]).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([key, r]) => ({ ...r, key, depth: key.split('.').length - 1 }));

/* ---------- <run-tree> ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids.filter((x) => x != null));
  return n;
};
const num = (n) => n.toLocaleString('en-US');

const CSS = `
.part > run-tree { max-width: var(--wide); clear: right; }
run-tree { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
run-tree p { margin: 0; }
run-tree section { padding: var(--box); }
run-tree section + section { border-top: 1px solid var(--line); }
run-tree .rt-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem 1.75rem; }
run-tree label { display: block; margin-bottom: .4rem; font-weight: 600; }
run-tree select { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
run-tree .rt-says { font-weight: 600; line-height: 1.5; }
run-tree .rt-note { color: var(--muted); font-size: .875rem; line-height: 1.5; margin-top: .3rem; }
run-tree .rt-rows { display: grid; gap: 2px; margin-top: .9rem; }
run-tree .rt-row { display: grid; grid-template-columns: minmax(0, 13rem) minmax(0, 1fr) 4rem; gap: .75rem; align-items: center; width: 100%; min-height: 2.75rem; padding: .2rem .5rem; box-sizing: border-box; border: 0; border-radius: 6px; background: transparent; color: inherit; font: inherit; font-size: .875rem; text-align: left; cursor: pointer; }
run-tree .rt-row:hover { background: var(--line); }
run-tree .rt-row:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
run-tree .rt-row[aria-pressed=true] { background: var(--line); }
run-tree .rt-name { overflow-wrap: anywhere; font-family: var(--mono); font-size: .8125rem; }
run-tree .rt-row.failed .rt-name { color: var(--bad); }
run-tree .rt-ms { text-align: right; font-variant-numeric: tabular-nums; }
run-tree .rt-track { position: relative; height: .8rem; }
run-tree .rt-track i { position: absolute; top: 0; bottom: 0; min-width: 2px; border-radius: 2px; background: var(--muted); opacity: .45; }
run-tree .rt-track i.own { background: var(--accent); opacity: 1; }
run-tree dl { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: .3rem 1rem; margin: .5rem 0 0; font-size: .875rem; line-height: 1.5; }
run-tree dt { color: var(--muted); }
run-tree dd { margin: 0; overflow-wrap: anywhere; }
@container (max-width: 560px) {
  run-tree .rt-two { grid-template-columns: minmax(0, 1fr); }
  run-tree .rt-row { grid-template-columns: minmax(0, 1fr) 3.6rem; gap: .15rem .5rem; }
  run-tree .rt-track { grid-column: 1 / -1; grid-row: 2; height: .5rem; }
}`;

/** The stretches in which this run ran and none of its children did. */
export function ownPieces(r, runs) {
  const out = [];
  let from = r.start;
  for (const c of runs.filter((x) => x.parent === r.id)) { if (c.start > from) out.push([from, c.start]); from = Math.max(from, c.end); }
  if (r.end > from) out.push([from, r.end]);
  return out;
}

const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
class RunTree extends Base {
  connectedCallback() {
    if (this.version) return;
    this.version = 'shipped';
    this.sorting = 'tree';
    this.chosen = 'refund_order';
    const uid = `rt-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const pick = (label, options, start, set) => {
      const id = `${uid}-${start}`;
      const box = el('select', { id, onchange: () => { set(box.value); this.update(); } }, ...options.map(([v, t]) => el('option', { value: v }, t)));
      box.value = start;
      return el('div', {}, el('label', { for: id }, label), box);
    };
    this.says = el('p', { class: 'rt-says' });
    this.note = el('p', { class: 'rt-note' });
    this.rows = el('div', { class: 'rt-rows', role: 'group', 'aria-label': 'The runs. Choose one to read it' });
    this.detail = el('section', { role: 'status' });
    this.append(
      el('section', { class: 'rt-two' },
        pick('Version of the agent', Object.entries(VERSIONS).map(([k, [t]]) => [k, t]), 'shipped', (v) => { this.version = v; }),
        pick('Order of the runs', [['tree', 'as a tree'], ['own', 'by own time'], ['length', 'by length']], 'tree', (v) => { this.sorting = v; })),
      el('section', {}, el('div', { role: 'status' }, this.says, this.note), this.rows),
      this.detail);
    this.update();
  }

  get value() { return this.version; }

  update() {
    const runs = trace(VERSIONS[this.version][1]);
    const roots = runs.filter((r) => !r.parent).length;
    const total = lasted(runs[0]);
    const top = runs.reduce((a, b) => (ownTime(b, runs) > ownTime(a, runs) ? b : a));
    this.says.textContent = `${num(total)} ms. ${roots === 1 ? 'One trace' : `${roots} traces`}, ${runs.length} runs.`;
    this.note.textContent = `Most own time in one run: ${top.name}, ${num(ownTime(top, runs))} ms. ${runs.filter((r) => r.error).length || 'No'} failed ${runs.filter((r) => r.error).length === 1 ? 'run' : 'runs'}. Bright: the run's own time. Grey: a child is at work.`;
    const list = treeOrder(runs);
    if (this.sorting === 'own') list.sort((a, b) => ownTime(b, runs) - ownTime(a, runs));
    if (this.sorting === 'length') list.sort((a, b) => lasted(b) - lasted(a));
    if (!list.some((r) => r.id === this.chosenId)) this.chosenId = (list.find((r) => r.name === this.chosen) ?? list[0]).id;
    const at = (t) => `${(100 * t) / total}%`;
    const buttons = list.map((r) => {
      const button = el('button', { type: 'button', class: `rt-row${r.error ? ' failed' : ''}`, 'aria-pressed': String(r.id === this.chosenId), onclick: () => { this.chosenId = r.id; for (const b of this.rows.children) b.setAttribute('aria-pressed', String(b === button)); this.show(r, runs); } },
        el('span', { class: 'rt-name', style: this.sorting === 'tree' ? `padding-left:${r.depth * 0.9}rem` : null }, r.name, r.error ? ' (error)' : ''),
        el('span', { class: 'rt-track', 'aria-hidden': 'true' }, el('i', { style: `left:${at(r.start)};width:${at(lasted(r))}` }), ...ownPieces(r, runs).map(([a, b]) => el('i', { class: 'own', style: `left:${at(a)};width:${at(b - a)}` }))),
        el('span', { class: 'rt-ms' }, num(this.sorting === 'own' ? ownTime(r, runs) : lasted(r))));
      return button;
    });
    this.rows.replaceChildren(...buttons);
    this.show(list.find((r) => r.id === this.chosenId), runs);
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  show(r, runs) {
    const parent = runs.find((p) => p.id === r.parent);
    const facts = [['run type', r.type], ['parent', parent ? `${parent.name} (${parent.id})` : 'none: the root of a trace'], ['trace', r.trace],
      ['length', `${num(lasted(r))} ms`], ['own time', `${num(ownTime(r, runs))} ms`], ['inputs', r.input], ['outputs', r.output ?? 'none']];
    if (r.tokens) facts.push(['tokens', num(r.tokens)]);
    if (r.error) facts.push(['error', r.error]);
    this.detail.replaceChildren(el('p', { class: 'rt-says' }, `${r.name} (${r.id})`), el('dl', {}, ...facts.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)])));
  }
}

/* ---------- flow: open-runs ---------- */

export function openRunsFlow(input) {
  if (!input || !VERSIONS[input]) throw Object.assign(new Error('The box above is still tracing.'), { notReady: true });
  const settings = VERSIONS[input][1];
  const runs = trace(settings);
  const named = (name, nth = 0) => runs.filter((r) => r.name === name)[nth];
  const refund = named('refund_order'), node = named('tools', 1), pay = named('pay'), again = named('pay', 1), rules = named('check_rules');
  const chain = (r) => (r ? [...chain(runs.find((p) => p.id === r.parent)), r] : []);
  const lost = !refund.parent;
  /** The open runs as a stack, the current one on top of the light. In a new thread the old stack is out of reach. */
  const stack = (r, extra) => (layer, api) => {
    const open = chain(r), away = lost && open[0] === refund ? chain(node) : [];
    const w = api.narrow ? 210 : 260, x = api.narrow ? 12 : 60, side = x + w + 14;
    api.text('head', x, 22, away.length ? 'open runs, in two threads' : 'open runs', { muted: true, k: null });
    [...away, ...open].forEach((o, i) => {
      const y = 36 + i * 52, now = o === r;
      api.box(o.id, x, y, w, 42, o.name, { size: 14, sub: o.parent ? `parent: ${runs.find((p) => p.id === o.parent).name}` : 'no parent: a new trace', on: now, dim: away.includes(o), k: null });
      if (now) api.text('cur', side, y + 26, api.narrow ? 'current' : 'current run', { on: true, k: null });
    });
    if (extra) api.text('extra', x, 36 + (away.length + open.length) * 52 + 22, extra, { size: 14, k: null });
  };
  const steps = [
    { caption: 'The ticket arrives. The first run has no parent, so it starts a trace.', why: 'CURRENT is empty, and the decorator reads None.', render: stack(runs[0]), data: { current: runs[0].name } },
    { caption: `At ${num(node.start)} ms the second tools node starts inside it.`, why: 'It reads the current run, writes it down as its parent, and becomes the current one.', render: stack(node), data: { current: node.name } },
    { caption: lost ? 'refund_order starts in a new thread. There CURRENT is empty.' : 'The node calls refund_order.', why: lost ? 'So it has no parent and starts a second trace. The node only waits.' : 'Nobody passed the parent along. The variable had it.', render: stack(refund), data: { current: refund.name, parent: refund.parent ?? 'none' },
      ask: { q: 'What will refund_order write down as its parent?', kind: 'text', choices: ['tools', 'refund_agent', 'nothing'], accept: lost ? 'nothing' : 'tools', reveal: lost ? 'Nothing. A new thread starts with an empty context.' : 'tools. It is the current run at that moment.' } },
    { caption: `check_rules runs for ${lasted(rules)} ms, and then refund_order is current again.`, why: 'At its end each run puts the old value back.', render: stack(rules), data: { current: rules.name } },
  ];
  const wait = settings.wait ?? 1500;
  if (pay) {
    steps.push(
      { caption: `pay fails after ${lasted(pay)} ms. The error is kept in its run.`, why: 'The value is put back after an error too. That is what "finally" is for.', render: stack(pay, 'ERROR: busy'), data: { current: pay.name, error: pay.error } },
      { caption: `refund_order waits ${num(wait)} ms. No child is open.`, why: `So the wait is own time of refund_order: ${num(ownTime(refund, runs))} ms.`, render: stack(refund, `waiting ${num(wait)} ms`), data: { current: refund.name },
        ask: { q: 'Whose own time is this wait?', kind: 'text', choices: ['pay', 'refund_order', 'tools'], accept: 'refund_order', reveal: 'refund_order. It is the current run, and it has no open child.' } },
      { caption: `The second pay works, in ${lasted(again)} ms.`, why: 'It has the same parent as the first, because the old value was put back.', render: stack(again), data: { current: again.name } });
  } else {
    steps.push({ caption: `pay runs twice, and between the calls refund_order waits ${num(wait)} ms. No run is opened.`, why: `Nobody decorated pay. All of it becomes own time of refund_order: ${num(ownTime(refund, runs))} ms. The failure is recorded nowhere.`, render: stack(refund, 'pay, wait, pay: no name'), data: { current: refund.name },
      ask: { q: 'Whose own time grows?', kind: 'text', choices: ['refund_order', 'tools', 'refund_agent'], accept: 'refund_order', reveal: 'refund_order. It is the nearest run that somebody marked.' } });
  }
  steps.push({ caption: `The ticket is done after ${num(lasted(runs[0]))} ms: ${runs.length} runs in ${lost ? 'two traces' : 'one trace'}.`, why: lost ? 'Whoever opens the ticket\'s trace sees a slow node and no reason.' : 'After the last run nothing is current, and the next ticket starts a new trace.', render: stack(runs[0]), data: { runs: runs.length } });
  return { height: 330, steps };
}

if (typeof window !== 'undefined') {
  if (!document.getElementById('run-tree-css')) document.head.append(el('style', { id: 'run-tree-css' }, CSS));
  if (!customElements.get('run-tree')) customElements.define('run-tree', RunTree);
  window.LA.flows.register('open-runs', openRunsFlow);
}
