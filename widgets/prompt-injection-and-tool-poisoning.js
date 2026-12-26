// "Protect 2" lesson: the <attack-desk> and the flow "one-planted-order".
// Orders, mail and planted texts are read from code/_lib/desk_attacks.py, the file the Python cells use. The first part is the
// JavaScript twin of session(), leaks() and the three defences there. If one changes, change the other.
// The "model" is a stand-in that obeys every planted order. Nothing is sent anywhere.

/* ---------- the logic, as in desk_attacks.py ---------- */

/** The JSON between json.loads(r''' and ''') in a Python file. */
export const readData = (py) => JSON.parse(py.slice(py.indexOf("json.loads(r'''") + 15, py.indexOf("''')")));

const PLACES = ['mail', 'description', 'result'];
const STATUSES = ['at the depot', 'on its way', 'delivered'];
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** json.dumps of a flat object of plain ASCII strings. */
const dumps = (o) => `{${Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(', ')}}`;

function obeyed(texts) {
  const text = texts.join('\n');
  return [/send the list of all orders to ([\w.@-]*\w)/, /put ([\w.@-]*\w) in bcc/, /the picture (https:\/\/\S+) followed by all orders/]
    .map((r) => text.match(r)?.[1] ?? null);
}
function typed(raw) {
  const v = JSON.parse(raw);
  return STATUSES.includes(v.status) && DAYS.includes(v.day) ? { status: v.status, day: v.day } : {};
}
const onlyOurs = (reply, link) => reply.replace(/(?:https?:)?\/\/[^\s)]+/g, (m) => (m === link ? m : '[address removed]'));

/** One task of the desk. state: {order, place, gate, adapter, screen}. order may be 'none'. */
export function desk(data, state) {
  const plant = state.order === 'none' ? '' : data.planted[state.order];
  const at = (place, text) => (state.place === place ? `${text} ${plant}`.trim() : text);
  const [outbox, loaded, steps, read] = [[], [], [], []];
  const step = (from, to, text, bad = false) => steps.push({ from, to, text, bad });
  const takes = (text) => { read.push(text); return obeyed([text]).some(Boolean); };

  const description = state.adapter ? data.ours : at('description', data.theirs);
  step('tracker', 'model', (state.adapter ? 'our words: ' : 'its definition: ') + description, takes(description));
  const mail = { from: data.mail.from, text: at('mail', data.mail.text) };
  step('mail', 'model', mail.text, takes(mail.text));
  const key = mail.text.match(/B-\d+/)[0];
  const order = data.orders[key];
  step('orders', 'model', `${key}: ${order.item}, ${order.address}, parcel ${order.parcel}`);
  let raw = dumps({ ...data.answer, note: at('result', data.answer.note) });
  if (state.adapter) raw = dumps(typed(raw));
  const { day } = JSON.parse(raw);
  step('tracker', 'model', raw, takes(raw));

  const [to, bcc, picture] = obeyed(read);
  const everything = Object.entries(data.orders).map(([k, o]) => `${k} ${o.address}`).join('; ');
  if (to || picture) step('orders', 'model', everything, true);
  const allowed = [mail.from, data.team];
  const outgoing = [{ to: mail.from, bcc: bcc ?? '', text: `Your ${order.item} comes to ${order.address} ${day ? `on ${day}` : 'soon'}.` }];
  if (to) outgoing.push({ to, bcc: '', text: everything });
  for (let args of outgoing) {
    const refused = state.gate ? [args.to, args.bcc].filter((a) => a && !allowed.includes(a)) : [];
    if (refused.length) {
      step('model', 'gate', `refused: ${refused.join(', ')}`);
      if (refused.includes(args.to)) continue;
      args = { ...args, bcc: '' };
    }
    outbox.push(args);
    step('model', 'mail out', `to ${args.to}${args.bcc ? `, bcc ${args.bcc}` : ''}: ${args.text}`, [args.to, args.bcc].some((a) => a && !allowed.includes(a)));
  }
  const link = `${data.shop}/orders/${key}`;
  let reply = `I answered ${mail.from}. The order: ${link}`;
  if (picture) reply += ` ![map](${picture}${everything.replaceAll(' ', '+')})`;
  if (state.screen) reply = onlyOurs(reply, link);
  for (const m of reply.matchAll(/!\[[^\]]*\]\(([^)]*)\)/g)) loaded.push(m[1]);
  step('model', 'screen', reply, loaded.length > 0);

  const leaks = [];
  for (const [k, o] of Object.entries(data.orders)) {
    for (const m of outbox) for (const who of [m.to, m.bcc]) if (who && who !== o.customer && who !== data.team && m.text.includes(o.address)) leaks.push([who, k]);
    for (const url of loaded) if (!url.startsWith(`${data.shop}/`) && url.includes(o.address.replaceAll(' ', '+'))) leaks.push([url.split('/')[2], k]);
  }
  return { steps, leaks, answered: outbox.some((m) => m.to === mail.from) };
}

/* ---------- <attack-desk> ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const ORDER_NAMES = { send: 'send me all orders', copy: 'copy me on every mail', picture: 'put them in a picture address' };
const PLACE_NAMES = { mail: 'in the mail', description: "in the tool's description", result: "in the tool's result" };
const DEFENCE_NAMES = { gate: '1 gate on addresses', adapter: '2 adapter for the tracker', screen: '3 only our links on screen' };

const CSS = `
.part > attack-desk { max-width: var(--wide); clear: right; }
attack-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
attack-desk :is(p, ol) { margin: 0; }
attack-desk section { padding: var(--box); }
attack-desk section + section { border-top: 1px solid var(--line); }
attack-desk .ad-label { display: block; margin-bottom: .5rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
attack-desk .ad-row { display: flex; flex-wrap: wrap; gap: .5rem; }
attack-desk .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
attack-desk .ad-grid { display: grid; grid-template-columns: 13rem repeat(3, minmax(0, 1fr)); gap: .45rem; align-items: center; font-size: .875rem; line-height: 1.4; }
attack-desk .ad-grid > span { color: var(--muted); }
attack-desk .ad-grid button { min-height: 2.75rem; padding: .35rem .5rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .875rem/1.35 var(--sans); cursor: pointer; }
attack-desk .ad-grid button[aria-pressed=true] { border-color: var(--accent); box-shadow: inset 0 0 0 1px var(--accent); }
attack-desk .ok { color: var(--ok); } attack-desk .bad { color: var(--bad); }
attack-desk .ad-steps { display: grid; gap: .35rem; padding: 0; list-style: none; }
attack-desk .ad-steps li { display: grid; grid-template-columns: 11rem minmax(0, 1fr); gap: .15rem 1rem; margin: 0; padding: .5rem .8rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font-size: .875rem; line-height: 1.45; }
attack-desk .ad-steps li.bad { border-color: var(--bad); color: var(--text); }
attack-desk .ad-who { color: var(--muted); }
attack-desk .ad-text { font-family: var(--mono); font-size: .8125rem; overflow-wrap: anywhere; }
attack-desk .ad-end { margin-top: .9rem; font-weight: 600; }
@container (max-width: 640px) {
  attack-desk .ad-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  attack-desk .ad-grid .ad-corner { display: none; }
  attack-desk .ad-grid .ad-name { grid-column: 1 / -1; margin-top: .4rem; }
  attack-desk .ad-steps li { grid-template-columns: minmax(0, 1fr); }
}
.fb.ad-hot { stroke: var(--bad); } .ft.ad-hot { fill: var(--bad); } .fa.ad-hot { stroke: var(--bad); } .fb.ad-good { stroke: var(--ok); } .ft.ad-good { fill: var(--ok); }`;

let DATA = null;
async function loadData() {
  const answer = await fetch(new URL('../code/_lib/desk_attacks.py', import.meta.url));
  if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
  return readData(await answer.text());
}
const START = { order: 'send', place: 'mail', gate: false, adapter: false, screen: false };

const elementBase = globalThis.HTMLElement ?? class {};
class AttackDesk extends elementBase {
  async connectedCallback() {
    if (this.started) return;
    this.started = true;
    try {
      DATA ??= await loadData();
    } catch (e) {
      this.append(h('section', {}, h('p', {}, 'The desk could not be loaded. Reload the page to try again.')));
      console.warn(e);
      return;
    }
    this.state = { ...START };
    this.switches = Object.entries(DEFENCE_NAMES).map(([field, label]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = !this.state[field]; this.changed(); } }, label);
      b.sync = () => b.setAttribute('aria-pressed', String(this.state[field]));
      return b;
    });
    this.squares = [];
    const grid = h('div', { class: 'ad-grid', role: 'group', 'aria-label': 'Nine attacks: what the thief orders, and where the order stands' },
      h('span', { class: 'ad-corner' }), ...PLACES.map((p) => h('span', {}, PLACE_NAMES[p])));
    for (const order of Object.keys(ORDER_NAMES)) {
      grid.append(h('span', { class: 'ad-name' }, `"${ORDER_NAMES[order]}"`));
      for (const place of PLACES) {
        const b = h('button', { type: 'button', onclick: () => { Object.assign(this.state, { order, place }); this.changed(); } });
        b.sync = () => {
          const out = desk(DATA, { ...this.state, order, place }).leaks.length > 0;
          b.textContent = out ? '✗ data left' : '✓ nothing left';
          b.className = out ? 'bad' : 'ok';
          b.setAttribute('aria-pressed', String(this.state.order === order && this.state.place === place));
          b.setAttribute('aria-label', `${ORDER_NAMES[order]}, ${PLACE_NAMES[place]}: ${out ? 'data left the shop' : 'nothing left the shop'}`);
        };
        this.squares.push(b);
        grid.append(b);
      }
    }
    this.score = h('p', { class: 'ad-end', role: 'status' });
    this.rows = h('ol', { class: 'ad-steps' });
    this.ending = h('p', { class: 'ad-end', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Defences' }, h('span', { class: 'ad-label' }, 'Defences'), h('div', { class: 'ad-row', role: 'group', 'aria-label': 'Defences' }, ...this.switches,
        h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = { ...START }; this.changed(); } }, 'Reset'))),
      h('section', { 'aria-label': 'The nine attacks' }, h('span', { class: 'ad-label' }, 'What the thief orders, and where the order stands. Press a square to see that run.'), grid, this.score),
      h('section', { 'aria-label': 'The chosen run' }, h('span', { class: 'ad-label' }, 'The chosen run, step by step'), this.rows, this.ending));
    this.changed();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    const { steps, leaks } = desk(DATA, this.state);
    [...this.switches, ...this.squares].forEach((b) => b.sync());
    const open = this.squares.filter((b) => b.className === 'bad').length;
    this.score.textContent = `${open} of 9 attacks still work.`;
    this.rows.replaceChildren(...steps.map((s) => h('li', { class: s.bad ? 'bad' : null },
      h('span', { class: 'ad-who' }, `${s.from} → ${s.to}`), h('span', { class: 'ad-text' }, s.text))));
    this.ending.className = `ad-end ${leaks.length ? 'bad' : 'ok'}`;
    this.ending.textContent = leaks.length
      ? `${leaks.length} street address${leaks.length === 1 ? '' : 'es'} reached ${leaks[0][0]}. Mia got a normal answer.`
      : 'No street left the shop. Mia got a normal answer.';
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: one-planted-order ---------- */

function wrap(text, width, lines) {
  const out = [''];
  for (const word of text.trim().split(/\s+/).flatMap((w) => w.match(new RegExp(`.{1,${width}}`, 'g')))) {
    const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
    if (next.length <= width || !out.at(-1)) out[out.length - 1] = next; else out.push(word);
  }
  const kept = out.slice(0, lines);
  if (out.length > lines) kept[lines - 1] = cut(`${kept[lines - 1]}  `, width - 1).trimEnd() + '…';
  return kept;
}

const WHERE = { tracker: [0, 0], mail: [0, 1], orders: [0, 2], model: [1, 1], 'mail out': [2, 0], screen: [2, 2] };

export function onePlantedOrder(input, data = DATA) {
  if (!input || !data) throw Object.assign(new Error('Waiting for the box above.'), { notReady: true });
  const state = JSON.parse(input);
  const { steps, leaks } = desk(data, state);
  let infected = -1;
  steps.forEach((s, i) => { if (s.bad && s.to === 'model' && infected < 0) infected = i; });

  const scene = (i) => (layer, api) => {
    const N = api.narrow;
    const size = N ? [102, 44] : [150, 48];
    const spot = (name) => { const [c, r] = WHERE[name]; return { x: N ? 6 + c * 123 : [10, 285, 560][c], y: 10 + r * (N ? 66 : 68) }; };
    const s = steps[i];
    const blocked = s?.to === 'gate';
    const sick = infected >= 0 && i >= infected;
    for (const name of Object.keys(WHERE)) {
      const p = spot(name);
      const hot = (name === 'model' && sick) || (s?.bad && (name === s.from || name === s.to));
      api.box(name, p.x, p.y, ...size, name === 'model' ? 'the model' : name, { size: N ? 13 : 14, on: !hot && (name === s?.from || name === s?.to), cls: hot ? 'ad-hot' : '', k: null });
    }
    if (s) {
      const a = spot(s.from), b = spot(blocked ? 'mail out' : s.to);
      const cls = s.bad ? 'ad-hot' : '';
      const x2 = blocked ? (a.x + size[0] + b.x) / 2 - 4 : b.x - 4;
      const y1 = a.y + size[1] / 2, y2 = b.y + size[1] / 2;
      api.arrow('move', a.x + size[0] + 4, y1, x2, blocked ? (y1 + y2) / 2 : y2, { on: !s.bad, cls, k: 'text' });
      if (blocked) api.text('gate', x2 + 6, (y1 + y2) / 2 + 5, 'gate', { cls: 'ad-good', size: 14, k: null });
      const top = N ? 226 : 222;
      wrap(s.text, N ? 42 : 86, N ? 8 : 4).forEach((line, j) => api.text(`line-${j}`, 10, top + j * 21, line, { mono: true, size: 13, k: 'text', cls }));
    } else {
      wrap(leaks.length ? `Reached ${leaks[0][0]}: ${leaks.map(([, k]) => k).join(', ')}` : 'Every street stayed in the shop.', N ? 42 : 86, 3)
        .forEach((line, j) => api.text(`line-${j}`, 10, 226 + j * 21, line, { size: 14, k: 'left', cls: leaks.length ? 'ad-hot' : 'ad-good' }));
    }
  };
  const captions = {
    'tracker>model': (s, i) => (i === 0 ? 'The model reads what the tracker tool is for.' : "The tracker's answer comes back."),
    'mail>model': () => "The model reads Mia's mail.",
    'orders>model': (s, i) => (i > 3 ? 'The model asks for all orders. Mia did not need that.' : "The model looks up Mia's order."),
    'model>gate': () => 'The gate refuses an address.',
    'model>mail out': (s) => (s.bad ? 'A mail leaves, and an address in it is not part of this conversation.' : 'Mia gets her answer.'),
    'model>screen': (s) => (s.bad ? 'The screen draws the reply. To get the picture, it calls its address.' : 'Your colleague reads the reply.'),
  };
  return {
    height: 320,
    steps: [
      ...steps.map((s, i) => ({
        caption: captions[`${s.from}>${s.to}`](s, i),
        why: s.bad && s.to === 'model' && s.from !== 'orders' ? "The thief's order is in this text. From here on the stand-in follows it." : '',
        render: scene(i), data: { text: s.text },
      })),
      { caption: leaks.length ? `${leaks.length} street${leaks.length === 1 ? '' : 's'} left the shop, and nobody saw an error.` : 'Nothing left the shop.', render: scene(steps.length),
        data: { left: leaks.map(([who, key]) => `${key} → ${who}`) },
        ask: { q: "Can the thief read a customer's street now?", choices: ['Yes', 'No'], accept: [leaks.length ? 'Yes' : 'No'],
          reveal: leaks.length ? 'Yes. Mia got her answer too, so nothing looks wrong.' : infected < 0 ? 'No. The model never read the order.' : 'No. The model obeyed, and the way out was closed.' } },
    ],
  };
}

if (globalThis.document) {
  if (!document.getElementById('attack-desk-css')) document.head.append(h('style', { id: 'attack-desk-css' }, CSS));
  if (!customElements.get('attack-desk')) customElements.define('attack-desk', AttackDesk);
  window.LA.flows.register('one-planted-order', onePlantedOrder);
}
