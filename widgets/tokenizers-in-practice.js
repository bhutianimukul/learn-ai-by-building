// "Tokenizers in practice" lesson: <token-bench> and the flow "ids-back-to-text".
// Four real tokenizers, loaded on request: o200k_base through js-tiktoken (as in widgets/tokenization.js), and three
// tokenizer files through Transformers.js. All versions and commits come from js/versions.js. No model is loaded.

const encoder = new TextEncoder();
const strict = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
const chars = (s) => Array.from(s);
const textOf = (bytes) => { try { return strict.decode(new Uint8Array(bytes)); } catch { return null; } };
const hex = (bytes) => bytes.map((b) => b.toString(16).padStart(2, '0')).join(' ');
const seen = (s) => s.replace(/ /g, '␣').replace(/\n/g, '⏎').replace(/\t/g, '⇥');
const pieceName = (bytes) => { const t = textOf(bytes); return t === null ? hex(bytes) : seen(t); };

const SIZE = '2.6 MB'; // measured as sent, compressed: 0.89 ranks, 0.17 library, 0.21 + 0.62 + 0.67 tokenizer files
const PRESETS = [
  ['English', "I can't open the résumé file."],
  ['Number', 'Order 1234567 costs ₹999.'],
  ['Code', 'def add(a, b):\n    return a + b'],
  ['Hindi', 'नमस्ते दुनिया'],
  ['Emoji', 'Thanks 👍🏽'],
  ['Marker', 'Hi<|im_end|>'],
];
const FIRST = PRESETS[4][1];
// Recorded 2026-12-26 by code/2-language-models/tokenizers-in-practice.py: tokens for the first five texts.
const ROWS = [
  { id: 'o200k', name: 'GPT-4o (o200k_base)', counts: [7, 9, 11, 5, 4] },
  { id: 'gpt2', name: 'GPT-2 (TinyStories)', model: 'tinyLm', counts: [10, 10, 15, 23, 6] },
  { id: 'smollm2', name: 'SmolLM2', model: 'smallLm', counts: [11, 16, 12, 13, 7] },
  { id: 'minilm', name: 'all-MiniLM-L6-v2', model: 'embed', counts: [9, 11, 12, 9, 2] },
];
const RECORDED = [[14897, 'Thanks'], [160433, ' 👍'], [52622, [0xf0, 0x9f, 0x8f]], [121, [0xbd]]]
  .map(([id, piece]) => ({ id, bytes: Array.isArray(piece) ? piece : [...encoder.encode(piece)] }));

/* ---------- loading ---------- */

const loaded = {}; // id -> (text) => [{id, name, bytes?}]
const waiting = {};
function load(row) {
  waiting[row.id] ||= (async () => {
    const { cdn } = window.LA;
    if (row.id === 'o200k') {
      const [{ Tiktoken }, { default: ranks }] = await Promise.all([import(cdn.tiktokenLite), import(cdn.tiktokenO200k)]);
      const enc = new Tiktoken(ranks);
      // [] and []: a marker typed by the reader stays plain text.
      loaded.o200k = (s) => enc.encode(s, [], []).map((id) => { const bytes = [...enc.textMap.get(id)]; return { id, bytes, name: pieceName(bytes) }; });
      return;
    }
    const T = await import(cdn.transformers);
    const model = cdn.models[row.model];
    const tok = await T.AutoTokenizer.from_pretrained(model, { revision: cdn.modelRevisions[model] });
    loaded[row.id] = (s) => (s ? Array.from(tok(s, { add_special_tokens: false }).input_ids.data, Number) : [])
      .map((id) => ({ id, name: seen(tok.decode([id], { skip_special_tokens: false, clean_up_tokenization_spaces: false })) }));
  })().catch((e) => { delete waiting[row.id]; throw e; });
  return waiting[row.id];
}

/* ---------- <token-bench> ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null) n.setAttribute(k, v);
  }
  n.append(...kids);
  return n;
};

const CSS = `
.part > token-bench { max-width: var(--wide); clear: right; }
token-bench { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: var(--box); }
token-bench p { margin: 0; }
token-bench label { display: block; color: var(--muted); font-size: .875rem; }
token-bench textarea { width: 100%; min-height: 4.2rem; margin-top: .2rem; }
token-bench .tb-line { display: flex; flex-wrap: wrap; gap: .5rem; margin: .5rem 0 1rem; }
token-bench .tb-note { color: var(--muted); font-size: .875rem; line-height: 1.5; min-height: 1.5em; margin-bottom: .75rem; }
token-bench .tb-row { border-top: 1px solid var(--line); padding: .8rem 0; }
token-bench .tb-row h4 { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: 1rem; }
token-bench .tb-row h4 span:last-child { font-variant-numeric: tabular-nums; white-space: nowrap; }
token-bench .tb-chips { display: flex; flex-wrap: wrap; gap: 4px; font-family: var(--mono); font-size: .875rem; }
token-bench .tb-chips span { display: grid; justify-items: center; padding: .15rem .45rem; border: 1px solid var(--line); border-radius: 5px; overflow-wrap: anywhere; }
token-bench .tb-chips small { color: var(--muted); font-size: .75rem; }`;

const Base = globalThis.HTMLElement ?? class {};
class TokenBench extends Base {
  connectedCallback() {
    if (this.area) return;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.area = el('textarea', { maxlength: 400, spellcheck: 'false', autocapitalize: 'off', oninput: () => this.soon() });
    this.area.value = FIRST;
    this.button = el('button', { type: 'button', class: 'btn primary', onclick: () => this.loadAll() }, `Load four real tokenizers (about ${SIZE})`);
    this.note = el('p', { class: 'tb-note', role: 'status' });
    this.rows = el('div');
    this.failed = {};
    this.append(el('label', {}, 'Your text', this.area),
      el('div', { class: 'tb-line', role: 'group', 'aria-label': 'Example texts' },
        ...PRESETS.map(([name, text]) => el('button', { type: 'button', class: 'btn', onclick: () => { this.area.value = text; this.changed(); } }, name))),
      el('div', { class: 'tb-line' }, this.button), this.note, this.rows);
    this.draw();
  }

  disconnectedCallback() { clearTimeout(this.timer); }

  /** The flow needs bytes, so it uses o200k_base: live once loaded, recorded for the first text. */
  get value() {
    const text = (this.area ? this.area.value : FIRST).toWellFormed?.() ?? FIRST;
    const tokens = loaded.o200k ? loaded.o200k(text).map(({ id, bytes }) => ({ id, bytes })) : text === FIRST ? RECORDED : null;
    return JSON.stringify({ text, tokens });
  }

  soon() { clearTimeout(this.timer); this.timer = setTimeout(() => this.changed(), 120); }
  changed() { this.draw(); this.dispatchEvent(new Event('input', { bubbles: true })); }

  async loadAll() {
    if (this.busy) return;
    this.busy = true;
    this.failed = {};
    this.button.setAttribute('aria-disabled', 'true');
    this.note.textContent = 'Loading…';
    await Promise.all(ROWS.map((row) => load(row).catch((e) => { console.warn(row.name, e); this.failed[row.id] = true; })));
    this.busy = false;
    this.button.removeAttribute('aria-disabled');
    this.changed();
  }

  draw() {
    const text = this.area.value.toWellFormed?.() ?? this.area.value;
    const at = PRESETS.findIndex(([, t]) => t === text);
    const all = ROWS.every((r) => loaded[r.id]);
    this.button.hidden = all;
    const n = chars(text).length;
    this.note.textContent = `${n} ${n === 1 ? 'character' : 'characters'}, ${encoder.encode(text).length} bytes. `
      + (all ? 'Computed now, in your browser.' : Object.keys(this.failed).length ? 'Some files did not load. Press the button to try again.' : at >= 0 && at < 5 ? 'Counts below are a recording from 26 December 2026.' : 'Load the tokenizers to cut this text.');
    this.rows.replaceChildren(...ROWS.map((row) => {
      const tokens = loaded[row.id]?.(text);
      const count = tokens ? tokens.length : at >= 0 && at < 5 ? row.counts[at] : null;
      const chips = (tokens ?? []).slice(0, 80).map((t) => el('span', {}, t.name || '·', el('small', {}, String(t.id))));
      if (tokens?.length > 80) chips.push(el('span', {}, `+${tokens.length - 80}`));
      return el('section', { class: 'tb-row', 'aria-label': row.name },
        el('h4', {}, el('span', {}, row.name), el('span', {}, this.failed[row.id] && !tokens ? 'did not load' : count === null ? '–' : `${count} ${count === 1 ? 'token' : 'tokens'}`)),
        el('div', { class: 'tb-chips' }, ...chips));
    }));
  }
}

/* ---------- flow: ids-back-to-text ---------- */

/** What a stream may show: whole characters go out, the bytes of an unfinished one wait. */
export function streamSteps(tokens) {
  let held = [];
  let shown = '';
  return tokens.map(({ bytes }) => {
    held = [...held, ...bytes];
    const t = textOf(held);
    if (t !== null) { shown += t; held = []; }
    return { shown, held: [...held] };
  });
}

export function backToText(input) {
  const { text, tokens } = input ? JSON.parse(input) : { text: FIRST, tokens: RECORDED };
  if (!tokens) throw Object.assign(new Error('Press Load above first, or choose Emoji.'), { notReady: true });
  if (!tokens.length) throw new Error('Type some text in the box above.');
  const few = tokens.slice(0, 8);
  const after = streamSteps(few);
  const fit = (s, n) => { const c = chars(s); return c.length > n ? `…${c.slice(1 - n).join('')}` : s; };

  const draw = (now) => (layer, api) => {
    const per = 4;
    const w = api.narrow ? 82 : 168;
    few.forEach((t, i) => {
      if (i > now) return;
      const x = 12 + (i % per) * (w + 4);
      const y = 12 + Math.floor(i / per) * 58;
      api.box(`t${i}`, x, y, w, 50, fit(pieceName(t.bytes), api.narrow ? 8 : 16), { on: i === now, dim: i < now, sub: String(t.id), size: 13, k: 'tokens' });
    });
    const top = 12 + Math.ceil(few.length / per) * 58;
    const wide = api.narrow ? 336 : 684;
    const { shown, held } = now < 0 ? { shown: '', held: [] } : after[now];
    api.text('held-name', 12, top + 18, 'waiting bytes', { muted: true, size: 13 });
    api.box('held', 12, top + 26, wide, 38, fit(hex(held), api.narrow ? 34 : 60) || '–', { on: held.length > 0, mono: true, size: 13, k: 'waiting' });
    api.text('shown-name', 12, top + 86, 'shown to the user', { muted: true, size: 13 });
    api.box('shown', 12, top + 94, wide, 42, fit(seen(shown), api.narrow ? 24 : 48) || '–', { size: 16, k: 'shown' });
  };

  let asked = false;
  const steps = [{ caption: `The model sends ${tokens.length} ${tokens.length === 1 ? 'token' : 'tokens'}, one at a time.`,
    why: `${tokens.length > 8 ? 'The first 8 are shown. ' : ''}Each token stands for bytes, not for characters.`, render: draw(-1), data: { text } }];
  few.forEach((t, i) => {
    const { shown, held } = after[i];
    const step = { render: draw(i), data: { tokens: few.slice(0, i + 1).map((x) => [x.id, hex(x.bytes)]), waiting: hex(held) || 'nothing', shown: shown || 'nothing yet' },
      caption: held.length ? `Token ${t.id} ends inside a character. ${held.length} ${held.length === 1 ? 'byte waits' : 'bytes wait'}.` : `Token ${t.id} arrives. Everything so far can be shown.`,
      why: held.length ? 'Decoding now would print �, and it could not be taken back.' : (after[i - 1]?.held.length ? 'The missing bytes came, so the character is complete.' : 'Its bytes are whole characters.') };
    if (held.length && !asked) {
      asked = true;
      step.ask = { q: `The next token holds the bytes ${hex(t.bytes)}. How many bytes must wait?`, kind: 'number', accept: held.length, reveal: `${held.length}. They are the start of a character, and the rest has not arrived.` };
    }
    steps.push(step);
  });
  const left = after.at(-1).held.length;
  steps.push({ caption: left ? 'The picture stops inside a character.' : asked ? 'The stream never printed a broken character.' : 'In this text every token ends at a character.',
    why: left ? 'Later tokens would complete it.' : asked ? 'Step 3 below is this buffer in six lines.' : 'Press Emoji above to see one that does not.', render: draw(few.length - 1), data: { shown: after.at(-1).shown } });
  return { height: 250, steps };
}

if (globalThis.document) {
  if (!document.getElementById('token-bench-css')) document.head.append(el('style', { id: 'token-bench-css' }, CSS));
  if (!customElements.get('token-bench')) customElements.define('token-bench', TokenBench);
  window.LA.flows.register('ids-back-to-text', backToText);
}
