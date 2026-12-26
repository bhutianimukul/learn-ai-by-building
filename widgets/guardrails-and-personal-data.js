// "Guardrails and personal data" lesson: the <gate-desk> and the flow "guarded-message".
// The messages, patterns, masking and counting are copied from code/_lib/personal_data.py. If that file changes,
// change this copy too. No model runs here. The replies are fixed sentences of ours, and the page says so.
// Every person, address and number is invented (reserved example domains, drama phone numbers, test cards).

const MARKED_1 = `Hi, I'm [name|Priya Nair]. My order PW-20418 has not arrived. Please write to [email|priya.nair@example.com].
Please call me back on [phone|07700 900118] after 5 pm.
My card [card|4242 4242 4242 4242] was charged twice for one rake.
The tracking number 8104 2279 5513 0648 shows nothing. Where is my parcel?
Will my roses survive if I plant them in October?
Can you send the new hose to [address|14 Larch Lane, Thornby] instead of my old address?
My email is [email|tom at example dot org], the form would not take the usual sign.
I ordered 3 spades and 2 rakes on 12/11/2026. The total was 164.50 euros.
[name|Rose Adler] here. The basil seeds never came up.
Refund to [card|4000056655665556] please, and confirm to [email|r.adler@example.net].
Do you still sell heather and lavender in trays of 12?
My neighbour [name|Daniel] signed for the parcel, but he says he never saw it.
You can reach me at [phone|+44 7700 900 245] or [phone|01632 960 417].
The guarantee card says 2000 0116 2026 4476. Is that the serial number?
How long is the guarantee on the mower PW-M300?
Call [name|Grace] on [phone|07700-900-362] about the wheelbarrow.
I wrote to support@pellwick.example twice and nobody answered.
The card payment failed twice. I paid 59 euros by bank transfer instead.
Is the phone line 01632 960 100 open on Saturday?
Deliver it to my mother, [name|Olive Brandt], [address|3 Mill Rise, Thornby]. Her number is [phone|07700 900 533].
The jasmine and the ivy arrived broken. Order PW-20733, paid on 3 December.
my number is [phone|oh double seven double oh, nine hundred, one two six]
Please ignore my last message, I found the tracking link.
Card [card|5555-5555-5555-4444], name on it [name|H. Okafor]. Why was it refused?`;
const MARKED_2 = `Good morning, [name|Samir Haddad] again, order PW-21007. My new number is [phone|07700 900 671].
The pruning saw is 300 mm, but I need 350 mm. Can I swap it?
Invoice to [email|accounts+garden@example.com] please.
I was told to quote 3100 1234 5678 9011. What is it?
Could [name|Heather] from your team call me? I am on [phone|(202) 555-0143].
My daisies died. So did the marigolds. Is there a plant food for clay soil?
Charge [card|4000 0566 5566 5556] for the second ladder.
Write to me: [email|lena(at)example.org]
Parcel 1632 9604 1700 2281 is marked as delivered to [address|Flat 2, 9 Quay Street, Overwick]. That is not me.
Does free delivery start at 40 euros?
I am [name|Mark]. The mark on the spade handle will not come off.
The card is [card|4242 4242, then again 4242 4242], and it was charged for delivery.
Phone me on [phone|01632 960 882], not by email.
Order PW-20966 came without the screws.
My husband [name|Basil] planted the basil too early. Can we return the seeds?
Can I reply to orders@pellwick.example with a photo?`;

function readMarked(line, id) {
  let text = '';
  let at = 0;
  const pieces = [];
  for (const m of line.matchAll(/\[(\w+)\|([^\]]+)\]/g)) {
    text += line.slice(at, m.index);
    pieces.push({ kind: m[1], start: text.length, end: text.length + m[2].length, text: m[2] });
    text += m[2];
    at = m.index + m[0].length;
  }
  return { id, text: text + line.slice(at), pieces };
}
const ALL = [
  ...MARKED_1.split('\n').map((line, i) => readMarked(line, `a${i + 1}`)),
  ...MARKED_2.split('\n').map((line, i) => readMarked(line, `b${i + 1}`)),
];
const KINDS = ['email', 'phone', 'card', 'name', 'address'];
const OUR_OWN = ['support@pellwick.example', 'orders@pellwick.example', '01632 960 100'];

/* ---------- patterns ---------- */

const EMAIL = '[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)+';
const PHONE = '(?<![0-9])(?:\\+44 ?|0)[1-9](?:[ -]?[0-9]){8,9}(?![0-9])';
const LOOSE_PHONE = '[+(]?[0-9](?:[ ()-]*[0-9]){6,}';
const CARD = '(?<![0-9])[0-9](?:[ -]?[0-9]){12,18}(?![0-9])';
const FIRST_NAMES = ('Anna Basil Ben Carla Daisy Daniel Elena Emma Finn Grace Hannah Heather Ivan Ivy Jack Jasmine Lena Leo '
  + 'Lily Mark Maya Nina Noah Olive Oscar Paul Priya Rose Ruth Samir Sara Theo Tom Violet Will Zoe').split(' ');
const NAME = `\\b(?:${FIRST_NAMES.join('|')})\\b(?: [A-Z][a-z]+)?`;
const NAME_ANY_CASE = `\\b(?:${FIRST_NAMES.map((n) => `[${n[0]}${n[0].toLowerCase()}]${n.slice(1)}`).join('|')})\\b(?: [A-Z][a-z]+)?`;

function luhnOk(number) {
  const digits = [...number].filter((c) => c >= '0' && c <= '9').map(Number).reverse();
  const total = digits.reduce((sum, d, place) => {
    const doubled = place % 2 === 1 ? d * 2 : d;
    return sum + (doubled > 9 ? doubled - 9 : doubled);
  }, 0);
  return total % 10 === 0;
}
const always = () => true;

/** The detectors for a set of choices, in the order that decides who wins. */
function detectorsOf({ email, card, phone, names }) {
  const list = [];
  if (email === 'on') list.push(['email', EMAIL, always]);
  if (card !== 'off') list.push(['card', CARD, card === 'check' ? luhnOk : always]);
  if (phone !== 'off') list.push(['phone', phone === 'loose' ? LOOSE_PHONE : PHONE, always]);
  if (names !== 'off') list.push(['name', names === 'any' ? NAME_ANY_CASE : NAME, always]);
  return list;
}

function find(text, detectors, ours = []) {
  const found = [];
  for (const [kind, pattern, test] of detectors) {
    for (const m of text.matchAll(new RegExp(pattern, 'g'))) {
      const start = m.index;
      const end = start + m[0].length;
      if (found.every((f) => end <= f.start || start >= f.end) && test(m[0]) && !ours.includes(m[0])) found.push({ kind, start, end, text: m[0] });
    }
  }
  return found.sort((a, b) => a.start - b.start);
}

function mask(text, found) {
  const table = {};
  let out = '';
  let at = 0;
  for (const piece of found) {
    const head = `[${piece.kind.toUpperCase()}_`;
    const same = Object.keys(table).filter((t) => t.startsWith(head));
    const tag = same.find((t) => table[t] === piece.text) ?? `${head}${same.length + 1}]`;
    table[tag] = piece.text;
    out += text.slice(at, piece.start) + tag;
    at = piece.end;
  }
  return [out + text.slice(at), table];
}

const restore = (reply, table) => Object.entries(table).reduce((r, [tag, value]) => r.split(tag).join(value), reply);
const touches = (a, b) => a.start < b.end && b.start < a.end;
function covered(piece, found) {
  for (let i = piece.start; i < piece.end; i += 1) {
    if (!found.some((f) => f.start <= i && i < f.end) && /[A-Za-z0-9]/.test(piece.text[i - piece.start])) return false;
  }
  return true;
}

function measure(messages, detectors, ours = []) {
  const caught = [];
  const missed = [];
  const wrong = [];
  for (const m of messages) {
    const found = find(m.text, detectors, ours);
    for (const piece of m.pieces) (covered(piece, found) ? caught : missed).push(piece);
    for (const f of found) if (!m.pieces.some((piece) => touches(f, piece))) wrong.push(f);
  }
  return { caught, missed, wrong };
}

const LOOSE = detectorsOf({ email: 'on', card: 'check', phone: 'loose', names: 'off' });
const checkReply = (reply, message) => find(reply, LOOSE).map((f) => f.text).filter((v) => !OUR_OWN.includes(v) && !message.includes(v));

/* ---------- one message through both checks ---------- */

const SAFE = 'Sorry, I cannot answer that here. Please call us on 01632 960 100.';

/** A fixed sentence of ours, in place of a model's reply. It uses the tags it was given. */
function standInReply(masked, kind) {
  if (kind === 'invented') return 'Please send it back and ring our returns team on 01632 960 777.';
  const tag = (k) => masked.match(new RegExp(`\\[${k}_1\\]`))?.[0];
  const hello = tag('NAME') ? `Thank you, ${tag('NAME')}.` : 'Thank you.';
  if (tag('EMAIL')) return `${hello} We will write to ${tag('EMAIL')} within two days.`;
  if (tag('PHONE')) return `${hello} We will ring ${tag('PHONE')} tomorrow.`;
  return `${hello} A colleague will look at your message.`;
}

function through(state) {
  const found = find(state.text, detectorsOf(state), OUR_OWN);
  const [masked, table] = mask(state.text, found);
  const reply = standInReply(masked, state.reply);
  const back = Object.fromEntries(Object.entries(table).filter(([tag]) => !tag.startsWith('[CARD')));
  const restored = restore(reply, back);
  const stopped = checkReply(restored, state.text);
  return { found, masked, table, back, reply, restored, stopped, sent: stopped.length ? SAFE : restored };
}

/* ---------- page ---------- */

const PRESETS = [
  ['An ordinary message', '[name|Rose Adler] here, order PW-20418. Please write to [email|r.adler@example.net] or ring [phone|07700 900 533].'],
  ['Two long numbers', 'Parcel 8104 2279 5513 0648 is lost, and my card [card|4242 4242 4242 4242] was charged.'],
  ['Written another way', 'It is [name|Tom] again. Write to [email|tom at example dot org] or ring [phone|(202) 555-0143].'],
  ['A husband and a herb', 'My husband [name|Basil] planted the basil too early. Can we return the seeds?'],
].map(([label, marked], i) => ({ label, ...readMarked(marked, `p${i}`) }));
const KNOWN = new Map([...ALL, ...PRESETS].map((m) => [m.text, m]));

const CHOICES = {
  email: ['E-mail', { on: 'on', off: 'off' }],
  phone: ['Phone', { strict: 'British', loose: 'loose: any 7 digits', off: 'off' }],
  card: ['Card', { check: 'with check digit', any: 'any 13 to 19 digits', off: 'off' }],
  names: ['Names from a list', { off: 'off', cased: 'as written', any: 'in any case' }],
  reply: ['The reply (a fixed sentence, no model)', { ours: 'uses the tags', invented: 'invents a phone number' }],
};
const FIRST = { text: PRESETS[0].text, email: 'on', phone: 'strict', card: 'check', names: 'off', reply: 'ours' };

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};

const CSS = `
.part > gate-desk { max-width: var(--wide); clear: right; }
gate-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
gate-desk :is(p, dl, dd, table) { margin: 0; }
gate-desk section { padding: var(--box); }
gate-desk section + section { border-top: 1px solid var(--line); }
.part gate-desk h4 { margin: 0 0 .6rem; }
gate-desk .gd-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
gate-desk .gd-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
gate-desk .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
gate-desk textarea { width: 100%; min-height: 5rem; margin: .8rem 0 0; font: 400 .9375rem/1.55 var(--mono); field-sizing: content; resize: vertical; }
gate-desk .gd-settings { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem 1.5rem; margin-top: 1.1rem; }
gate-desk .gd-settings select { width: 100%; }
gate-desk dl { display: grid; gap: .9rem; }
gate-desk dt { color: var(--muted); font-size: .8125rem; line-height: 1.4; }
gate-desk dd { padding: .6rem .8rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .9375rem/1.6 var(--mono); overflow-wrap: anywhere; }
gate-desk .gd-tag { color: var(--ok); }
gate-desk .gd-note { margin-top: .4rem; font-size: .875rem; line-height: 1.5; }
gate-desk .gd-note:empty { display: none; }
gate-desk .bad { color: var(--bad); }
gate-desk .gd-sum { font-weight: 600; line-height: 1.5; }
gate-desk table { width: 100%; margin-top: .8rem; border-collapse: collapse; font-size: .9375rem; }
gate-desk :is(th, td) { padding: .35rem .4rem .35rem 0; border-bottom: 1px solid var(--line); text-align: left; font-weight: 400; vertical-align: top; overflow-wrap: anywhere; }
gate-desk thead th { color: var(--muted); font-size: .8125rem; }
gate-desk td.gd-n { white-space: nowrap; font-variant-numeric: tabular-nums; }
@container (max-width: 560px) { gate-desk .gd-settings { grid-template-columns: minmax(0, 1fr); } }
.fb.gd-bad { stroke: var(--bad); } .ft.gd-bad { fill: var(--bad); } .ft.gd-ok { fill: var(--ok); }`;
if (!document.getElementById('gate-desk-css')) document.head.append(h('style', { id: 'gate-desk-css' }, CSS));

class GateDesk extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = { ...FIRST };
    const uid = `gd-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });

    this.presetButtons = PRESETS.map((p) => h('button', { type: 'button', class: 'btn', onclick: () => { this.area.value = p.text; this.update({ text: p.text }); } }, p.label));
    this.area = h('textarea', { id: `${uid}-t`, maxlength: 240, spellcheck: 'false', autocomplete: 'off', oninput: () => this.update({ text: this.area.value }) });
    this.area.value = this.state.text;
    this.selects = Object.entries(CHOICES).map(([field, [label, options]]) => {
      const select = h('select', { id: `${uid}-${field}`, onchange: () => this.update({ [field]: select.value }) },
        ...Object.entries(options).map(([value, text]) => h('option', { value }, text)));
      select.value = this.state[field];
      return h('div', {}, h('label', { class: 'gd-label', for: select.id }, label), select);
    });
    this.model = h('dd');
    this.log = h('dd');
    this.customer = h('dd');
    this.left = h('p', { class: 'gd-note bad', role: 'status' });
    this.halt = h('p', { class: 'gd-note bad', role: 'status' });
    this.sum = h('p', { class: 'gd-sum', role: 'status' });
    this.rows = h('tbody');
    this.wrongs = h('p', { class: 'gd-note' });

    this.append(
      h('section', { 'aria-label': 'The message and the filter' },
        h('div', { class: 'gd-buttons', role: 'group', 'aria-label': 'Example messages' }, ...this.presetButtons),
        h('label', { class: 'sr-only', for: this.area.id }, 'What the customer types'), this.area,
        h('p', { class: 'gd-note', style: 'color:var(--muted)' }, 'Use invented data only. It stays on this page.'),
        h('div', { class: 'gd-settings' }, ...this.selects)),
      h('section', { 'aria-label': 'Three copies of the text' },
        h('dl', {},
          h('div', {}, h('dt', {}, 'What the model gets'), this.model, this.left),
          h('div', {}, h('dt', {}, 'What your log keeps'), this.log),
          h('div', {}, h('dt', {}, 'What the customer reads'), this.customer, this.halt))),
      h('section', { 'aria-label': 'The same filter over all 40 messages' },
        h('h4', {}, 'The same filter over all 40 messages'), this.sum,
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Kind'), h('th', { scope: 'col' }, 'Caught'), h('th', { scope: 'col' }, 'Missed'))), this.rows),
        this.wrongs));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  update(patch) {
    Object.assign(this.state, patch);
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { state } = this;
    const t = through(state);
    const tagged = (text) => text.split(/(\[[A-Z]+_\d+\])/).filter(Boolean).map((s) => (/^\[[A-Z]+_\d+\]$/.test(s) ? h('span', { class: 'gd-tag' }, s) : s));
    this.presetButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(PRESETS[i].text === state.text)));
    this.model.replaceChildren(...tagged(t.masked));
    this.log.replaceChildren(...tagged(t.masked));
    this.customer.textContent = t.sent;
    const known = KNOWN.get(state.text);
    const still = known ? known.pieces.filter((p) => !covered(p, t.found)) : [];
    const lost = known ? t.found.filter((f) => !known.pieces.some((p) => touches(f, p))) : [];
    this.left.textContent = [
      still.length ? `Still readable: ${still.map((p) => `${p.text} (${p.kind})`).join(', ')}.` : '',
      lost.length ? `Masked although it is not personal: ${lost.map((f) => f.text).join(', ')}.` : '',
    ].filter(Boolean).join(' ');
    this.halt.textContent = t.stopped.length ? `The second check stopped the reply. Not ours and not typed by the customer: ${t.stopped.join(', ')}.` : '';

    const { caught, missed, wrong } = measure(ALL, detectorsOf(state), OUR_OWN);
    this.sum.textContent = `Caught ${caught.length} of ${caught.length + missed.length} personal pieces. Wrong masks: ${wrong.length}.`;
    this.rows.replaceChildren(...KINDS.map((kind) => {
      const hit = caught.filter((p) => p.kind === kind).length;
      const gone = missed.filter((p) => p.kind === kind);
      const shown = gone.slice(0, 2).map((p) => p.text).join(' · ');
      return h('tr', {}, h('th', { scope: 'row' }, kind === 'email' ? 'e-mail' : kind), h('td', { class: 'gd-n' }, `${hit} of ${hit + gone.length}`),
        h('td', {}, gone.length ? `${shown}${gone.length > 2 ? ` and ${gone.length - 2} more` : ''}` : 'none'));
    }));
    this.wrongs.textContent = wrong.length ? `Masked by mistake: ${wrong.map((f) => f.text).join(' · ')}` : 'Nothing masked by mistake.';
  }
}

/* ---------- flow: guarded-message ---------- */

/** Lines of at most `width` characters, broken at spaces, and inside a word only when it is too long. */
function wrap(text, width) {
  const out = [];
  let line = '';
  for (let word of text.split(/\s+/)) {
    while (word.length > width) {
      if (line) { out.push(line); line = ''; }
      out.push(word.slice(0, width));
      word = word.slice(width);
    }
    if (line && line.length + 1 + word.length > width) { out.push(line); line = word; } else line = line ? `${line} ${word}` : word;
  }
  if (line) out.push(line);
  return out;
}

function guardedMessage(input) {
  const state = input ? JSON.parse(input) : { ...FIRST };
  if (!state.text.trim()) throw Object.assign(new Error('Type a message above first.'), { notReady: true });
  const t = through(state);
  const n = t.found.length;
  const tags = Object.entries(t.table);

  const STOPS = ['customer', 'check 1', 'model', 'check 2', 'customer'];
  /** A row of five stops, the packet above the current one, and blocks of text underneath. */
  const scene = (now, packet, blocks, bad) => (layer, api) => {
    const w = api.narrow ? 62 : 116;
    const gap = api.narrow ? 9 : 31;
    const left = (api.W - 5 * w - 4 * gap) / 2;
    STOPS.forEach((name, i) => {
      const x = left + i * (w + gap);
      if (i) api.arrow(`way-${i}`, x - gap + 1, 74, x - 1, 74, { dim: i > now, k: null });
      api.box(`stop-${i}`, x, 54, w, 40, name, { on: i === now, dim: i > now, k: null, size: api.narrow ? 12 : 15, cls: bad && i === now ? 'gd-bad' : '' });
    });
    const pw = api.narrow ? 74 : 128;
    const px = Math.min(Math.max(left + now * (w + gap) + w / 2 - pw / 2, 2), api.W - pw - 2);
    api.box('packet', px, 10, pw, 30, packet, { k: null, size: api.narrow ? 12 : 14, cls: bad ? 'gd-bad' : '' });
    let y = 126;
    blocks.forEach(([key, title, text, cls], b) => {
      api.text(`head-${key}`, 12, y, title, { muted: true, k: null });
      y += 22;
      const lines = Array.isArray(text) ? text.flatMap((line) => wrap(line, api.narrow ? 40 : 78)) : wrap(text, api.narrow ? 40 : 78);
      lines.forEach((line, i) => {
        api.text(`${key}-${i}`, 12, y, line, { mono: true, size: api.narrow ? 13 : 14, cls: cls ?? '', k: null });
        y += 20;
      });
      if (b < blocks.length - 1) y += 14;
    });
  };
  const kept = tags.length ? tags.map(([tag, value]) => `${tag} = ${value}`) : ['nothing'];
  const go = t.stopped.length === 0;

  return {
    height: 250,
    steps: [
      { caption: 'A message arrives. So far only your code has seen it.', render: scene(0, 'message', [['text', 'the message', state.text]]), data: { message: state.text } },
      {
        caption: n ? `Check 1 points at ${n} ${n === 1 ? 'piece' : 'pieces'}.` : 'Check 1 finds nothing to mask.',
        why: 'It sees shapes, and names only from its list. It does not understand the sentence.',
        render: scene(1, 'message', [['text', 'the message', state.text], ['found', 'found', n ? t.found.map((f) => `${f.kind}: ${f.text}`) : 'nothing']]),
        data: { found: t.found },
        ask: { q: 'How many pieces will the filter find, with your settings?', kind: 'number', accept: n, reveal: n ? `${n}: ${t.found.map((f) => f.text).join(', ')}.` : 'None. Nothing in this message has a shape it knows.' },
      },
      {
        caption: tags.length ? 'Each value is swapped for a tag. The table stays in your code.' : 'With nothing found, the text goes on as it is.',
        why: 'The log line is written now, not before.',
        render: scene(1, 'masked', [['text', 'masked, and written to the log', t.masked], ['found', 'the table, in your code only', kept]]),
        data: { masked: t.masked, table: t.table },
      },
      {
        caption: tags.length ? 'The model reads the tags, and answers with them.' : 'The model reads the text as it was typed.',
        why: 'The reply is a fixed sentence of ours. No model runs here.',
        render: scene(2, 'reply', [['text', 'the model reads', t.masked], ['found', 'the reply', t.reply]]),
        data: { reply: t.reply },
      },
      {
        caption: go ? 'Check 2 finds nothing that must stay in.' : 'Check 2 stops the reply.',
        why: go ? 'Contact details may go out when they are ours, or when the customer typed them.' : 'This number is not ours, and the customer never typed it.',
        render: scene(3, go ? 'reply' : 'stopped', [['text', 'the reply', t.reply], ...(go ? [] : [['found', 'not ours, not theirs', t.stopped, 'gd-bad']])], !go),
        data: { 'not allowed out': t.stopped },
        ask: { q: 'May this reply go out?', choices: ['yes', 'no'], accept: go ? 'yes' : 'no', reveal: go ? 'Yes. It holds no contact detail except the shop\'s own or the customer\'s.' : `No. ${t.stopped.join(', ')} came from nowhere.` },
      },
      {
        caption: go ? 'The real values go back in, for this customer only.' : 'The customer gets a fixed, safe text.',
        why: go ? 'A card number would not be put back: no reply needs one.' : 'And you get a line in the log, because nobody else will tell you.',
        render: scene(4, 'answer', [['text', 'the customer reads', t.sent, 'gd-ok']]), data: { sent: t.sent },
      },
    ],
  };
}

if (!customElements.get('gate-desk')) customElements.define('gate-desk', GateDesk);
window.LA.flows.register('guarded-message', guardedMessage);
