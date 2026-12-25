// "Streaming" lesson: the <sse-lab>, the <ttft-meter> and the flow "sse-pipeline".
// The SIMULATED stream and the two parsers are copied from code/_lib/sse_stream.py and code/8-building/streaming.py. If those
// files change, change this copy too. We wrote the stream's bytes ourselves: no model made them and no server sent them.
// The meter is the only part that runs a model: a small one, in the reader's browser, after the reader presses Load.
import { localModel } from '../js/local-model.js';

/* ---------- the simulated stream, byte for byte the WIRE of sse_stream.py ---------- */

// Written out as text, because JSON.stringify leaves out the spaces that Python's json.dumps writes.
const ev = (name, json) => `event: ${name}\ndata: ${json}\n\n`;
const PIECES = ['Your', ' café', ' order', ' is', ' ready', ' ☕', '.', ' Total', ': ₹', '120', '.'];
const REPLY = PIECES.join('');
const EVENTS = [
  ev('message_start', '{"type": "message_start", "message": {"id": "msg_simulated_01", "type": "message", "role": "assistant", "content": [], "model": "simulated-model", "stop_reason": null, "stop_sequence": null, "usage": {"input_tokens": 14, "output_tokens": 1}}}'),
  ev('content_block_start', '{"type": "content_block_start", "index": 0, "content_block": {"type": "text", "text": ""}}'),
  ev('ping', '{"type": "ping"}'),
  ...PIECES.map((p) => ev('content_block_delta', `{"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": "${p}"}}`)),
  ev('content_block_stop', '{"type": "content_block_stop", "index": 0}'),
  ev('message_delta', '{"type": "message_delta", "delta": {"stop_reason": "end_turn", "stop_sequence": null}, "usage": {"output_tokens": 12}}'),
  ev('message_stop', '{"type": "message_stop"}'),
];
const bytesOf = (text) => new TextEncoder().encode(text);
const WIRE = bytesOf(EVENTS.join(''));
const LAST = WIRE.length - 1; // the last place a cut can fall
let sum = 0;
const ENDS = EVENTS.map((e) => (sum += bytesOf(e).length));
if (ENDS.join() !== '271,396,432,559,688,817,943,1072,1199,1323,1452,1580,1706,1830,1906,2053,2105') {
  throw new Error('widgets/streaming.js: the simulated stream is not the one in sse_stream.py.');
}

/** Chunks of bytes. A cut at 5 means: after byte 5. */
function splitAt(bytes, cuts) {
  const edges = [0, ...cuts, bytes.length];
  return edges.slice(1).map((to, i) => bytes.subarray(edges[i], to));
}

/* ---------- the two parsers ---------- */

const strict = (bytes) => new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);

/** Each read is treated as whole events. A crash is returned, with the text built before it. */
function naive(chunks) {
  let text = '';
  for (const [i, chunk] of chunks.entries()) {
    let part;
    try { part = strict(chunk); } catch { return { text, crash: 'half a character', chunk, k: i + 1 }; }
    for (const line of part.split('\n\n').flatMap((block) => block.split('\n'))) {
      if (!line.startsWith('data: ')) continue;
      let data;
      try { data = JSON.parse(line.slice(6)); } catch { return { text, crash: 'half a JSON object', chunk, k: i + 1 }; }
      if (data.type === 'content_block_delta') text += data.delta.text;
    }
  }
  return { text };
}

/** Bytes to lines. Splits at the byte 10 before it decodes, and keeps the unfinished end. */
class LineBuffer {
  tail = new Uint8Array(0);
  feed(chunk) {
    const data = new Uint8Array(this.tail.length + chunk.length);
    data.set(this.tail);
    data.set(chunk, this.tail.length);
    const lines = [];
    let from = 0;
    for (let at; (at = data.indexOf(10, from)) >= 0; from = at + 1) lines.push(strict(data.subarray(from, at)));
    this.tail = data.slice(from);
    return lines;
  }
}

/** Lines to events. */
class EventParser {
  event = '';
  data = [];
  feedLine(line) {
    if (line === '') {
      const { event, data } = this;
      this.event = '';
      this.data = [];
      return data.length ? { event, data: data.join('\n') } : null;
    }
    if (line.startsWith(':')) return null;
    const colon = line.indexOf(':');
    const name = colon < 0 ? line : line.slice(0, colon);
    const value = colon < 0 ? '' : line.slice(colon + 1).replace(/^ /, '');
    if (name === 'event') this.event = value;
    else if (name === 'data') this.data.push(value);
    return null;
  }
}

function buffered(chunks) {
  const lines = new LineBuffer();
  const parser = new EventParser();
  const reply = { text: '', stop_reason: null, usage: {}, done: false };
  for (const chunk of chunks) {
    for (const line of lines.feed(chunk)) {
      const event = parser.feedLine(line);
      if (!event) continue;
      const data = JSON.parse(event.data);
      if (data.type === 'content_block_delta' && data.delta.type === 'text_delta') reply.text += data.delta.text;
      else if (data.type === 'message_start') Object.assign(reply.usage, data.message.usage);
      else if (data.type === 'message_delta') { reply.stop_reason = data.delta.stop_reason; reply.usage.output_tokens = data.usage.output_tokens; }
      else if (data.type === 'message_stop') reply.done = true;
    }
  }
  return reply;
}

const outcome = ({ text, crash }) => (crash ? `crash: ${crash}` : text === REPLY ? 'right' : 'wrong text, no error');
const OUTCOMES = ['right', 'crash: half a JSON object', 'wrong text, no error', 'crash: half a character'];

/* ---------- small helpers ---------- */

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
const count = (n) => n.toLocaleString('en-US');
const plural = (n, word) => `${count(n)} ${word}${n === 1 ? '' : 's'}`;
const button = (label, onclick, cls = 'btn') => h('button', { type: 'button', class: cls, onclick }, label);

/** Bytes as text: a line feed is ↵, and a byte of a character that is not all here is ‹its number›. */
function show(bytes) {
  let out = '';
  for (let i = 0; i < bytes.length;) {
    const b = bytes[i];
    const size = b < 0x80 ? 1 : b < 0xc0 ? 0 : b < 0xe0 ? 2 : b < 0xf0 ? 3 : 4;
    if (size && i + size <= bytes.length) { out += strict(bytes.subarray(i, i + size)); i += size; } else { out += `‹${b}›`; i++; }
  }
  return out.replaceAll('\n', '↵');
}

const CSS = `
.part > :is(sse-lab, ttft-meter) { max-width: var(--wide); clear: right; }
:is(sse-lab, ttft-meter) { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
:is(sse-lab, ttft-meter) p { margin: 0; }
:is(sse-lab, ttft-meter) section { padding: var(--box); }
:is(sse-lab, ttft-meter) section + section { border-top: 1px solid var(--line); }
.part :is(sse-lab, ttft-meter) h4 { margin: 0 0 .5rem; }
.st-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
.st-buttons { display: flex; flex-wrap: wrap; align-items: end; gap: .5rem; }
.st-buttons .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
.st-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
.st-row { display: flex; flex-wrap: wrap; align-items: end; gap: .75rem 1rem; }
.st-bad { color: var(--bad); }
.st-ok { color: var(--ok); }
.st-error { color: var(--bad); font-size: .875rem; line-height: 1.5; }
.st-error:empty { display: none; }
sse-lab input[type=number] { width: 6.5rem; }
sse-lab input[type=range] { flex: 1 1 12rem; min-width: 0; height: 2.5rem; margin: 0; }
sse-lab .sl-wire { max-height: 19rem; margin-top: .75rem; padding: .75rem; overflow-y: auto; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .8125rem/1.7 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; word-break: break-all; cursor: pointer; }
sse-lab .sl-wire > div + div { margin-top: .5rem; padding-top: .5rem; border-top: 1px dashed var(--line); }
sse-lab .sl-lf { color: var(--muted); }
sse-lab .sl-multi { text-decoration: underline; text-decoration-color: var(--muted); text-underline-offset: 3px; }
sse-lab .sl-cut { box-shadow: -2px 0 0 0 var(--accent); }
sse-lab .sl-controls { display: grid; gap: 1rem; }
sse-lab .sl-panels { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); padding: 0; }
sse-lab .sl-panel { min-width: 0; padding: var(--box); }
sse-lab .sl-panel + .sl-panel { border-left: 1px solid var(--line); }
sse-lab .sl-outcome { font-weight: 600; }
sse-lab .sl-text { margin: .5rem 0; padding: .6rem .75rem; border-radius: 8px; background: var(--bg); font: 400 .9375rem/1.5 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
sse-lab .sl-panel code { overflow-wrap: anywhere; white-space: pre-wrap; }
sse-lab table { margin-top: 1rem; }
ttft-meter textarea { min-height: 4.6rem; max-height: 14rem; margin: 0; field-sizing: content; resize: none; }
ttft-meter section > * + * { margin-top: 1rem; }
ttft-meter .tm-out { min-height: 6.2rem; padding: .75rem; border-radius: 8px; background: var(--bg); line-height: 1.6; white-space: pre-wrap; overflow-wrap: anywhere; }
ttft-meter .tm-table { overflow-x: auto; }
ttft-meter :is(th, td) { white-space: nowrap; }
ttft-meter th { white-space: normal; vertical-align: bottom; }
ttft-meter progress { display: block; width: 100%; max-width: 26rem; height: 6px; accent-color: var(--text); }
@container (max-width: 640px) {
  sse-lab .sl-panels { grid-template-columns: minmax(0, 1fr); }
  sse-lab .sl-panel + .sl-panel { border-left: 0; border-top: 1px solid var(--line); }
}
.sp-frame { fill: var(--bg); stroke: var(--line); } .sp-frame.on { stroke: var(--accent); }`;
if (!document.getElementById('streaming-css')) document.head.append(h('style', { id: 'streaming-css' }, CSS));

/* ---------- <sse-lab> ---------- */

const PRESETS = [
  ['Between events', ENDS.slice(0, -1)],
  ['Middle of a line', [470]],
  ['Middle of the JSON', [500]],
  ['Inside "data: "', [1610]],
  ['Middle of é', [682]],
];
const everyN = (n) => Array.from({ length: Math.ceil(WIRE.length / n) - 1 }, (_, i) => (i + 1) * n);
/** The whole number in a field, or null when it is not from 1 to 2,104. */
const readNumber = (field) => {
  const n = Number(field.value);
  const good = field.value.trim() !== '' && Number.isInteger(n) && n >= 1 && n <= LAST;
  field.setAttribute('aria-invalid', String(!good));
  return good ? n : null;
};

class SseLab extends HTMLElement {
  cuts = [1610];

  /** The cuts, for the flow below. */
  get value() { return this.cuts.join(','); }

  connectedCallback() {
    if (this.wire) return;
    const uid = this.id || 'sse-lab';
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });

    this.wire = h('div', { class: 'sl-wire', tabindex: '0', role: 'region', 'aria-label': 'The simulated stream, event by event' });
    this.chars = []; // one <span> per character, with its first byte and its size
    let at = 0;
    for (const event of EVENTS) {
      const block = h('div');
      for (const c of event) {
        const size = bytesOf(c).length;
        const span = c === '\n' ? h('span', { class: 'sl-lf' }, '↵') : h('span', size > 1 ? { class: 'sl-multi', title: `${c} is ${size} bytes` } : {}, c);
        span.at = at;
        this.chars.push({ span, at, size });
        block.append(span, ...(c === '\n' ? ['\n'] : []));
        at += size;
      }
      block.lastChild.remove(); // the line break after the last ↵ would only add an empty row
      this.wire.append(block);
    }
    this.wire.addEventListener('click', (e) => {
      const i = this.chars.findIndex(({ span }) => span === e.target);
      if (i < 0 || !getSelection().isCollapsed) return;
      const box = e.target.getBoundingClientRect();
      const { at: start, size } = this.chars[i];
      const cut = e.clientX < box.left + box.width / 2 ? start : start + size;
      if (cut < 1 || cut > LAST) return;
      this.set(this.cuts.includes(cut) ? this.cuts.filter((c) => c !== cut) : [...this.cuts, cut].sort((a, b) => a - b));
    });

    this.one = h('input', { type: 'number', id: `${uid}-one`, min: 1, max: LAST, step: 1, value: 1610, oninput: () => this.type(this.one, (n) => [n]) });
    this.range = h('input', { type: 'range', min: 1, max: LAST, step: 1, value: 1610, 'aria-label': 'One cut at byte', oninput: () => this.set([Number(this.range.value)], true) });
    this.size = h('input', { type: 'number', id: `${uid}-n`, min: 1, max: LAST, step: 1, value: 64, oninput: () => this.type(this.size, everyN) });
    this.every = button('Every 64 bytes', () => this.type(this.size, everyN));
    this.presets = PRESETS.map(([label, cuts]) => Object.assign(button(label, () => this.set(cuts, true)), { cuts }));
    this.error = h('p', { class: 'st-error', role: 'alert' });
    this.where = h('p', { class: 'st-note' });
    this.panels = ['naive', 'buffered'].map(() => h('div', { role: 'status' }));
    this.table = h('div', { role: 'status' });

    this.append(
      h('section', { 'aria-label': 'The simulated stream' },
        h('h4', {}, 'The stream'),
        h('p', { class: 'st-note' }, `Simulated stream: we wrote these ${count(WIRE.length)} bytes in Anthropic's documented format. No model made them.`),
        this.wire,
        h('p', { class: 'st-note', style: 'margin-top:.6rem' }, '↵ is a line feed. An underlined character is more than one byte. A bar is a cut. Click between two characters to add a cut, and on a bar to remove it.')),
      h('section', { class: 'sl-controls', 'aria-label': 'Where to cut' },
        h('div', { class: 'st-row' }, h('div', {}, h('label', { class: 'st-label', for: this.one.id }, 'One cut at byte'), this.one), this.range),
        h('div', { class: 'st-buttons', role: 'group', 'aria-label': 'Ready-made cuts' }, ...this.presets, button('Clear', () => this.set([]), 'btn ghost')),
        h('div', { class: 'st-row' }, h('div', {}, h('label', { class: 'st-label', for: this.size.id }, 'Bytes in each read'), this.size), h('div', { class: 'st-buttons' }, this.every)),
        this.error, this.where),
      h('section', { class: 'sl-panels', 'aria-label': 'What each parser made of it' },
        h('div', { class: 'sl-panel' }, h('h4', {}, 'Naive parser: each read is treated as whole events'), this.panels[0]),
        h('div', { class: 'sl-panel' }, h('h4', {}, 'Buffered parser: keeps the unfinished tail'), this.panels[1])),
      h('section', { 'aria-label': 'Every position' },
        button(`Try one cut at all ${count(LAST)} positions`, () => this.tryAll()), this.table));
    this.draw(true);
  }

  type(field, cutsFor) {
    const n = readNumber(field);
    this.error.textContent = n ? '' : `Write a whole number from 1 to ${count(LAST)}.`;
    if (n) this.set(cutsFor(n), true);
  }

  set(cuts, scroll = false) {
    this.cuts = cuts;
    this.error.textContent = '';
    this.draw(scroll);
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw(scroll) {
    const { cuts } = this;
    if (cuts.length === 1) {
      this.range.value = cuts[0];
      if (Number(this.one.value) !== cuts[0]) this.one.value = cuts[0];
      this.one.setAttribute('aria-invalid', 'false');
    }
    const same = (list) => list.join() === cuts.join();
    this.presets.forEach((b) => b.setAttribute('aria-pressed', String(same(b.cuts))));
    const n = readNumber(this.size);
    if (n) this.every.textContent = `Every ${plural(n, 'byte')}`;
    this.every.setAttribute('aria-pressed', String(!!n && cuts.length > 0 && same(everyN(n))));

    const at = new Set(cuts);
    let first = null;
    for (const { span, at: start, size } of this.chars) {
      const before = at.has(start);
      span.classList.toggle('sl-cut', before);
      const inside = [];
      for (let i = 1; i < size; i++) if (at.has(start + i)) inside.push(`linear-gradient(var(--accent), var(--accent)) ${(100 * i) / size}% 0 / 2px 100% no-repeat`);
      if (size > 1) span.style.background = inside.join(', ');
      if (!first && (before || inside.length)) first = span;
    }
    if (scroll && first) this.wire.scrollTop += first.getBoundingClientRect().top - this.wire.getBoundingClientRect().top - this.wire.clientHeight / 2;
    const shown = cuts.slice(0, 8).map(count).join(', ');
    this.where.textContent = cuts.length ? `${plural(cuts.length, 'cut')}, after byte ${shown}${cuts.length > 8 ? ' and so on' : ''}. That makes ${plural(cuts.length + 1, 'read')}.` : 'No cuts: the whole stream arrives in one read.';

    const chunks = splitAt(WIRE, cuts);
    const results = [naive(chunks), buffered(chunks)];
    results.forEach((r, i) => {
      const what = outcome(r);
      this.panels[i].replaceChildren(
        h('p', {}, `${plural(chunks.length, 'chunk')} in: `, h('span', { class: `sl-outcome ${what === 'right' ? 'st-ok' : 'st-bad'}` }, what)),
        h('p', { class: 'sl-text' }, r.text || (r.crash ? '(no text before the crash)' : '(no text)')),
        ...(i ? [h('p', { class: 'st-note' }, `stop_reason: ${r.stop_reason} · input tokens: ${r.usage.input_tokens} · output tokens: ${r.usage.output_tokens} · message_stop: ${r.done ? 'arrived' : 'missing'}`)] : this.why(r)));
    });
  }

  /** A crash in plain words, with the end of the chunk that caused it. A cut always spoils the end of a chunk first. */
  why({ crash, chunk, k }) {
    if (!crash) return [];
    return [h('p', { class: 'st-note' }, `It stopped: chunk ${count(k)} ends with ${crash}. `, h('code', {}, (chunk.length > 40 ? '…' : '') + show(chunk.subarray(-40))))];
  }

  tryAll() {
    const parsers = [naive, buffered];
    const totals = parsers.map(() => Object.fromEntries(OUTCOMES.map((o) => [o, 0])));
    for (let cut = 1; cut <= LAST; cut++) {
      const chunks = splitAt(WIRE, [cut]);
      parsers.forEach((parse, i) => { totals[i][outcome(parse(chunks))]++; });
    }
    this.table.replaceChildren(h('table', {},
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Outcome'), h('th', { scope: 'col' }, 'Naive'), h('th', { scope: 'col' }, 'Buffered'))),
      h('tbody', {}, ...OUTCOMES.map((o) => h('tr', {}, h('th', { scope: 'row' }, o), ...totals.map((t) => h('td', {}, count(t[o]))))))));
  }
}

/* ---------- <ttft-meter> ---------- */

const KIND = 'tiny';
const SHORT_PROMPT = 'Once upon a time, there was a little dog who';
const LONG_PROMPT = `Tom and his sister Mia lived in a small house near a big green park. Every morning they ate bread and jam, put on their red boots and ran outside to play. One day it rained and rained. The path was wet and the pond was very full. Mia saw a yellow ball in the water. "Look, Tom!" she said. "The ball is sad and all alone." Tom found a long stick and pushed the ball to the side. Mia picked it up and dried it with her scarf. They were happy. Then they sat under a tall tree, where it was dry, and shared an apple. Their mom came with a big umbrella and gave them a warm hug. "It is time for a story," she said. The children sat close to her and listened. ${SHORT_PROMPT}`;
const MODES = { stream: 'as each token arrives', whole: 'only when it is finished' };
const END = '<|endoftext|>';
const ms = (n) => (n == null ? '–' : `${count(Math.round(n / 10) * 10)} ms`);

class TtftMeter extends HTMLElement {
  mode = 'stream';

  connectedCallback() {
    if (this.box) return;
    this.box = h('section', { 'aria-label': 'Time to first token, measured here' });
    this.append(this.box);
    this.error = h('p', { class: 'st-error', role: 'alert' });
    if (localModel.isReady(KIND)) this.showBody(); else this.showLoad();
  }

  disconnectedCallback() { this.abort?.abort(); }

  async showLoad() {
    const cached = await localModel.cached(KIND);
    const { sizeMB, label } = localModel.info(KIND);
    const bar = h('progress', { max: 1, value: 0, 'aria-label': 'Model download', hidden: true });
    const stage = h('p', { class: 'st-note' });
    const load = button(cached ? 'Load the model (already downloaded)' : `Load the model (about ${sizeMB} MB)`, async () => {
      load.disabled = true;
      bar.hidden = false;
      this.error.textContent = '';
      try {
        await localModel.load(KIND, { onProgress: ({ fraction, text }) => { bar.value = fraction; stage.textContent = text; } });
        this.showBody(true);
      } catch (e) {
        this.error.textContent = e.message;
        load.disabled = false;
        load.textContent = 'Try again';
        bar.hidden = true;
        stage.textContent = '';
      }
    }, 'btn primary');
    this.box.replaceChildren(h('h4', {}, `Time a real model: ${label}`),
      h('p', { class: 'st-note' }, 'It runs entirely in your browser. Nothing you type is sent anywhere.'), load, bar, stage, this.error);
  }

  showBody(focus) {
    const uid = this.id || 'ttft-meter';
    this.area = h('textarea', { id: `${uid}-prompt`, rows: 2, maxlength: 1500, spellcheck: 'false', autocapitalize: 'off' });
    this.area.value = SHORT_PROMPT;
    const fill = (text) => () => { this.area.value = text; };
    this.tokens = h('select', { id: `${uid}-tokens` }, ...[20, 40, 80].map((n) => h('option', { value: n, selected: n === 40 }, String(n))));
    const modes = Object.entries(MODES).map(([mode, label]) => {
      const b = button(label, () => { this.mode = mode; sync(); });
      b.mode = mode;
      return b;
    });
    const sync = () => modes.forEach((b) => b.setAttribute('aria-pressed', String(b.mode === this.mode)));
    sync();
    this.modeButtons = modes;
    this.go = button('Generate', () => this.run(), 'btn primary');
    this.halt = button('Stop', () => this.abort?.abort());
    this.halt.disabled = true;
    this.out = h('div', { class: 'tm-out', 'aria-label': 'What the model wrote', role: 'region' });
    this.live = h('p', { class: 'st-note', role: 'status' }, 'Ready.');
    this.rows = h('tbody');
    this.results = h('div', { class: 'tm-table', hidden: true, tabindex: '0', role: 'region', 'aria-label': 'Your measurements' },
      h('table', {}, h('thead', {}, h('tr', {}, ...['Show the text', 'First thing you saw at', 'Time to first token', 'Total time', 'Tokens written', 'Tokens per second after the first', 'Prompt tokens'].map((t) => h('th', { scope: 'col' }, t)))), this.rows));
    this.box.replaceChildren(
      h('h4', {}, `Time a real model: ${localModel.info(KIND).label}`),
      h('div', {}, h('label', { class: 'st-label', for: this.area.id }, 'Prompt'), this.area),
      h('div', { class: 'st-buttons' }, button('Short prompt', fill(SHORT_PROMPT)), button('Long prompt', fill(LONG_PROMPT))),
      h('div', { class: 'st-row' },
        h('div', {}, h('span', { class: 'st-label' }, 'Show the text'), h('div', { class: 'st-buttons', role: 'group', 'aria-label': 'Show the text' }, ...modes)),
        h('div', {}, h('label', { class: 'st-label', for: this.tokens.id }, 'Tokens to write'), this.tokens)),
      h('div', { class: 'st-buttons' }, this.go, this.halt),
      this.live, this.out, this.error, this.results,
      h('p', { class: 'st-note' }, 'Measured on your machine, by this page, just now. A different run gives different numbers. This is a 3-million-weight story model, not Claude or GPT. This page reads the whole text again for every token, so a longer prompt slows every token, not only the first.'));
    if (focus) this.go.focus({ preventScroll: true });
  }

  /** One model call. Both modes make the same call; only the moment the text is put on the page differs. */
  async run() {
    if (this.abort) return;
    const { mode } = this;
    const prompt = this.area.value;
    const abort = (this.abort = new AbortController());
    this.go.disabled = true;
    this.halt.disabled = false;
    this.modeButtons.forEach((b) => { b.disabled = true; });
    this.error.textContent = '';
    this.out.textContent = '';
    this.live.textContent = 'waiting…';
    let [ttft, total, tokens, written] = [null, null, 0, ''];
    const start = performance.now();
    try {
      const { stoppedBy } = await localModel.generate(KIND, prompt, {
        maxNewTokens: Number(this.tokens.value), temperature: 0, signal: abort.signal,
        onToken: ({ piece, text }) => {
          if (piece === END || abort.signal.aborted) return;
          tokens++;
          total = performance.now() - start;
          ttft ??= total;
          written = text.slice(prompt.length);
          if (mode === 'stream') {
            this.out.textContent = written;
            if (tokens === 1) this.live.textContent = 'writing…';
          }
        },
      });
      total = performance.now() - start;
      if (mode === 'whole') this.out.textContent = written;
      const stopped = stoppedBy === 'signal';
      const { ids } = await localModel.tokenize(KIND, prompt);
      const seen = !tokens ? null : mode === 'stream' ? ttft : total;
      const speed = tokens > 1 ? ((tokens - 1) / ((total - ttft) / 1000)).toFixed(0) : '–';
      this.rows.append(h('tr', {}, ...[MODES[mode] + (stopped ? ' (stopped)' : ''), ms(seen), ms(ttft), ms(total), tokens, speed, ids.length].map((v) => h('td', {}, String(v)))));
      this.results.hidden = false;
      this.live.textContent = `${stopped ? 'Stopped' : 'Finished'}. First thing you saw: ${seen == null ? 'nothing' : `at ${ms(seen)}`}.`;
      this.dispatchEvent(new CustomEvent('ttft-meter:run', { bubbles: true, detail: { mode, ttftMs: ttft, totalMs: total, tokens } }));
    } catch (e) {
      this.live.textContent = '';
      this.error.textContent = e.message;
    } finally {
      this.abort = null;
      this.go.disabled = false;
      this.halt.disabled = true;
      this.modeButtons.forEach((b) => { b.disabled = false; });
    }
  }
}

/* ---------- flow: sse-pipeline ---------- */

const FROM = ENDS[2]; // the text deltas "Your" and " café"
const TO = ENDS[4];
const DEFAULT_CUTS = [470, 600, 682];
const MAX_CUTS = 5;

/** At most `lines` lines of `width` characters. Too long: the middle is left out, because the ends are where cuts fall. */
function fold(text, width, lines) {
  let chars = [...text];
  const room = width * lines;
  if (chars.length > room) {
    const head = Math.floor((room - 1) / 2);
    chars = [...chars.slice(0, head), '…', ...chars.slice(chars.length - (room - 1 - head))];
  }
  const out = [];
  for (let i = 0; i < chars.length; i += width) out.push(chars.slice(i, i + width).join(''));
  return out;
}

const lineName = (line) => (line === '' ? 'the blank line' : `the ${line.slice(0, line.indexOf(':') + 1)} line`);

function ssePipeline(input) {
  const inside = String(input || '').split(',').filter(Boolean).map(Number).filter((c) => c > FROM && c < TO);
  const cuts = inside.length ? inside.slice(0, MAX_CUTS) : DEFAULT_CUTS;
  const source = !inside.length ? `Two events of the simulated stream. None of your cuts falls in them, so these are ours: after bytes ${DEFAULT_CUTS.join(', ')}.`
    : inside.length > MAX_CUTS ? `Two events of the simulated stream, with the first ${MAX_CUTS} of your cuts in them.` : 'Two events of the simulated stream, with your cuts in them.';
  const chunks = splitAt(WIRE.subarray(FROM, TO), cuts.map((c) => c - FROM));

  /* The four boxes: side by side, or one above the other. `s` is what they hold, `on` the ones that changed. */
  const draw = (s, on, k = {}) => (layer, api) => {
    const boxes = [
      ['chunk', 'chunk', s.chunk],
      ['tail', 'tail', s.tail],
      ['event', 'event in progress', [s.name && `event: ${s.name}`, s.data && `data: ${s.data}`].filter(Boolean).join('↵')],
      ['text', 'text on screen', s.text],
    ];
    boxes.forEach(([id, name, text], i) => {
      const [x, y, w, height] = api.narrow ? [6, 6 + i * 104, 348, 84] : [6 + i * 182, 40, 162, 168];
      const lines = fold(text, api.narrow ? 40 : 18, api.narrow ? 2 : 6);
      const g = api.g({ 'data-id': id, 'data-k': k[id] });
      g.append(
        api.h('rect', { x, y, width: w, height, rx: 8, class: `sp-frame${on.includes(id) ? ' on' : ''}` }),
        api.h('text', { x: x + 10, y: y + 22, class: 'ft muted' }, name),
        ...lines.map((line, j) => api.h('text', { x: x + 10, y: y + 46 + j * 20, class: 'ft mono', style: 'font-size:13px;white-space:pre' }, line)));
      if (i) {
        const lit = on.includes(id) && on.includes(boxes[i - 1][0]);
        if (api.narrow) api.arrow(`to-${id}`, 180, y - 18, 180, y - 2, { on: lit }); else api.arrow(`to-${id}`, x - 18, 124, x - 2, 124, { on: lit });
      }
    });
  };

  const buffer = new LineBuffer();
  const parser = new EventParser();
  const s = { chunk: '', tail: '', name: '', data: '', text: '' };
  const steps = [];
  const cleanCuts = cuts.every((c) => WIRE[c - 1] === 10); // every chunk ends where a line ends
  let askedLine = false;
  let askedBlank = false;
  const step = (caption, on, data, rest = {}) => steps.push({ caption, render: draw({ ...s }, on, Object.fromEntries(on.map((id) => [id, Object.keys(data)[0]]))), data, ...rest });

  chunks.forEach((chunk, i) => {
    s.chunk = show(chunk);
    step(`Chunk ${i + 1} arrives: ${plural(chunk.length, 'byte')}.`, ['chunk'], { chunk: s.chunk, bytes: chunk.length }, { why: i ? '' : source });

    const lines = buffer.feed(chunk);
    const { tail } = buffer;
    const left = tail.length;
    s.tail = show(tail);
    const half = left && tail[left - 1] >= 0x80 && s.tail.endsWith('›');
    const rest = { why: half ? `The tail ends with byte ${tail[left - 1]}, the first half of é. It is not decoded yet.` : '' };
    if (left && !askedLine) {
      askedLine = true;
      const names = lines.map(lineName).join(', ');
      rest.ask = {
        q: 'This chunk ends in the middle of a line. How many whole lines can the buffer hand on?', kind: 'number', accept: lines.length,
        reveal: lines.length ? `${lines.length}: ${names}. A line feed ended ${lines.length === 1 ? 'it' : 'each of them'}. The ${plural(left, 'byte')} after that wait${left === 1 ? 's' : ''} in the tail.`
          : `None. No line feed has arrived, so the ${plural(left, 'byte')} wait${left === 1 ? 's' : ''} in the tail.`,
      };
    }
    if (cleanCuts && !askedLine) {
      askedLine = true;
      rest.ask = {
        q: 'This chunk ends with a line feed. How many bytes must wait in the tail?', kind: 'number', accept: 0,
        reveal: 'None. No line is unfinished, so the whole chunk is handed on. Cut inside a line above to see bytes wait.',
      };
    }
    step(`Tail and chunk are joined, then split at line feeds: ${plural(lines.length, 'whole line')}, ${plural(left, 'byte')} left over.`, ['chunk', 'tail'], { lines, tail: s.tail }, rest);

    for (const line of lines) {
      const event = parser.feedLine(line);
      [s.name, s.data] = [parser.event, parser.data.join('\n')];
      if (line !== '') {
        const isName = line.startsWith('event:');
        step(isName ? `“${line}” sets the event name.` : 'The data: line is added to the data.', ['event'], { line });
        continue;
      }
      const data = JSON.parse(event.data);
      const ask = askedBlank ? undefined : {
        q: 'A blank line arrives. What does the parser do?', choices: ['Hand the finished event on', 'Ignore it, like a comment', 'Close the stream'], accept: 'Hand the finished event on',
        reveal: 'A blank line is the only thing that ends an event. Until it arrives, nothing reaches your code.',
      };
      askedBlank = true;
      step('A blank line: the event is complete and is handed on.', ['event', 'text'], { event: { event: event.event, data } }, { ask });
      s.text += data.delta.text;
      step(`A text delta: “${data.delta.text}” is appended.`, ['text'], { text: s.text });
    }
  });
  return { height: 220, steps };
}

if (!customElements.get('sse-lab')) customElements.define('sse-lab', SseLab);
if (!customElements.get('ttft-meter')) customElements.define('ttft-meter', TtftMeter);
window.LA.flows.register('sse-pipeline', ssePipeline);
