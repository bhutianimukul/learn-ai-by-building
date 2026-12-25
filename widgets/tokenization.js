// Tokenization lesson: the <tok-play> box and the "bpe-merges" flow.
// The BPE here is the same algorithm as code/2-language-models/tokenization-bpe.py, including the tie rule.
import { normalise } from '../js/components/predict-q.js';

/* ---------- BPE ---------- */

const encoder = new TextEncoder();
const strict = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
export const toBytes = (text) => [...encoder.encode(text)];

// A pair is kept as one number, so a Map can count it. A Map remembers insertion order, like a Python dict.
const SHIFT = 2 ** 21;
const keyOf = (l, r) => l * SHIFT + r;
const pairOf = (key) => [Math.floor(key / SHIFT), key % SHIFT];

export function countPairs(ids) {
  const counts = new Map();
  for (let i = 0; i + 1 < ids.length; i++) {
    const k = keyOf(ids[i], ids[i + 1]);
    counts.set(k, (counts.get(k) || 0) + 1);
  }
  return counts;
}

/** The first pair met wins a tie, as Python's max(counts, key=counts.get) does. */
export function bestPair(counts) {
  let best = null;
  for (const [key, n] of counts) if (!best || n > best.n) best = { key, n, pair: pairOf(key) };
  return best;
}

export function mergePair(ids, [l, r], id) {
  const out = [];
  for (let i = 0; i < ids.length;) {
    if (i + 1 < ids.length && ids[i] === l && ids[i + 1] === r) { out.push(id); i += 2; } else out.push(ids[i++]);
  }
  return out;
}

export function train(text, numMerges) {
  let ids = toBytes(text);
  const vocab = Array.from({ length: 256 }, (_, i) => [i]);
  const merges = [];
  while (merges.length < numMerges) {
    const best = bestPair(countPairs(ids));
    if (!best || best.n < 2) return { ids, vocab, merges, stopped: true };
    const id = 256 + merges.length;
    ids = mergePair(ids, best.pair, id);
    vocab[id] = [...vocab[best.pair[0]], ...vocab[best.pair[1]]];
    merges.push({ pair: best.pair, id });
  }
  return { ids, vocab, merges, stopped: false };
}

/* ---------- showing text ---------- */

const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en')} ${n === 1 ? one : many}`;
const codePoint = (c) => `U+${c.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`;
const decode = (bytes) => { try { return strict.decode(new Uint8Array(bytes)); } catch { return null; } };
const NAMES = { ' ': '␣', '\n': '⏎', '\r': '␍', '\t': '⇥', '\u200d': 'ZWJ', '\ufe0f': 'VS16' };

/** Text with its invisible characters made visible. */
function visible(s) {
  const chars = Array.from(s);
  if (chars.length === 1) {
    if (NAMES[s]) return NAMES[s];
    if (/[\p{Cc}\p{Cf}\u2028\u2029]/u.test(s)) return codePoint(s);
  }
  // A sign that attaches to the letter before it gets a dotted circle to sit on.
  return (/^\p{M}/u.test(s) && s[0] !== '\ufe0f' ? '◌' : '') + s.replace(/[ \n\r\t]/g, (c) => NAMES[c]);
}

const segmenter = globalThis.Intl?.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
const graphemes = (s) => (segmenter ? [...segmenter.segment(s)].length : null);
const wellFormed = (s) => (s.toWellFormed ? s.toWellFormed() : s);

/* ---------- the real tokenizer ---------- */

const REAL_SIZE = '0.9 MB'; // measured: 887 KB for the ranks file as sent (Brotli), plus 3 KB of code
let real = null; // {encode, bytes}, once loaded
let realPromise = null;
function loadReal() {
  realPromise ||= Promise.all([import(window.LA.cdn.tiktokenLite), import(window.LA.cdn.tiktokenO200k)])
    .then(([{ Tiktoken }, { default: ranks }]) => {
      const enc = new Tiktoken(ranks);
      // [] and []: text such as "<|endoftext|>" typed by a reader is plain text, not a control token.
      real = { encode: (s) => enc.encode(s, [], []), bytes: (id) => [...enc.textMap.get(id)] };
      return real;
    })
    .catch((e) => { realPromise = null; throw e; });
  return realPromise;
}

/* ---------- <tok-play> ---------- */

const PRESETS = [
  ['English', 'The quick brown fox jumps over the lazy dog.'],
  ['Hindi', 'बिल्ली चटाई पर बैठी है।'],
  ['Code', 'def add(a, b):\n    return a + b'],
  ['Emoji', '🙂👍🏽👨‍👩‍👧'],
];
// Repeats give the flow several merges to show; the emoji and the Devanagari show multi-byte characters.
const DEFAULT = 'banana bandana 🙂 नमस्ते';
const MAX_CHARS = 2000;
const MAX_BYTES = 120;
const MAX_CHIPS = 300;

const CSS = `
.part > tok-play { max-width: var(--wide); clear: right; }
.part > p:has(> tok-play:only-child) { max-width: var(--wide); margin: 0; clear: right; } /* Markdown wraps a one-line element in a paragraph */
tok-play { display: block; margin: 0 0 1.75rem; padding: 1.25rem 1.25rem .5rem; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); container-type: inline-size; }
tok-play p { margin: 0; }
tok-play .tk-label { display: block; margin-bottom: .5rem; color: var(--muted); font-size: .875rem; }
tok-play textarea { min-height: 5.4rem; font-size: 1.0625rem; }
tok-play .tk-presets { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: 1.25rem; }
tok-play .tk-row { display: grid; grid-template-columns: 11.5rem minmax(0, 1fr); gap: .5rem 1.5rem; padding: 1.1rem 0; border-top: 1px solid var(--line); }
tok-play .tk-row h4 { margin: 0; font-size: 1rem; line-height: 1.4; }
tok-play .tk-row > div { display: grid; gap: .7rem; min-width: 0; justify-items: start; }
tok-play .tk-count { font-variant-numeric: tabular-nums; line-height: 1.5; }
tok-play .tk-count b { font-weight: 620; }
tok-play .tk-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
tok-play .tk-chips { display: flex; flex-wrap: wrap; gap: 4px; max-width: 100%; font-family: var(--mono); font-size: .9375rem; line-height: 1.45; }
tok-play .tk-chips:empty { display: none; }
tok-play .tk-chip { min-width: 1.75rem; min-height: 2rem; max-width: 100%; margin: 0; padding: .25rem .5rem; border: 0; border-radius: 5px; color: var(--text); font: inherit; text-align: center; white-space: pre-wrap; overflow-wrap: anywhere; cursor: default; }
tok-play .tk-chip:nth-child(odd), tok-play .tk-char:nth-child(odd) { background: #232326; }
tok-play .tk-chip:nth-child(even), tok-play .tk-char:nth-child(even) { background: #333338; }
tok-play .tk-chip.part-char { color: #bdb9b0; font-size: .8125rem; }
tok-play .tk-chip:is(:hover, .is-on) { box-shadow: inset 0 0 0 1px var(--muted); }
tok-play .tk-char { display: grid; justify-items: center; padding: .2rem .5rem .3rem; border-radius: 5px; }
tok-play .tk-char span { color: #a8a49b; font-size: .8125rem; }
tok-play .tk-merges { display: flex; align-items: center; gap: .75rem; width: 100%; max-width: 26rem; }
tok-play .tk-merges label { color: var(--muted); font-size: .875rem; }
tok-play .tk-merges input { flex: 1; min-width: 0; height: 2rem; margin: 0; }
tok-play .tk-merges output { min-width: 1.6em; text-align: right; font-variant-numeric: tabular-nums; }
tok-play .table-wrap { margin: 0; }
tok-play .tk-compare { padding: 1.1rem 0 .5rem; border-top: 1px solid var(--line); }
tok-play .tk-compare h4 { margin: 0 0 .5rem; font-size: 1rem; }
tok-play td, tok-play th { padding: .5rem .75rem .5rem 0; }
tok-play tbody th { color: var(--text); font-weight: 400; white-space: nowrap; }
tok-play :is(td, th):not(:first-child) { text-align: right; }
tok-play :is(td, th):last-child { padding-right: 0; }
tok-play tr:last-child :is(td, th), tok-play td[rowspan] { border-bottom: 0; }
tok-play td[rowspan] { color: var(--muted); vertical-align: middle; }
@container (max-width: 640px) {
  tok-play .tk-row { grid-template-columns: minmax(0, 1fr); }
  tok-play table { font-size: .875rem; }
  tok-play td, tok-play th { padding-right: .45rem; }
  tok-play thead th { vertical-align: bottom; font-size: .8125rem; line-height: 1.3; }
  tok-play .tk-char { padding-inline: .35rem; }
  tok-play .tk-char span { font-size: .75rem; }
}
@media (max-width: 640px) {
  tok-play { padding: 1rem 1rem .25rem; }
  tok-play .tk-presets { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); }
  tok-play .tk-presets .btn { padding-inline: .25rem; }
  tok-play .tk-chip { min-height: 2.25rem; }
}`;
if (!document.getElementById('tok-play-css')) {
  const style = document.createElement('style');
  style.id = 'tok-play-css';
  style.textContent = CSS;
  document.head.append(style);
}

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
const ratio = (a, b) => (b ? (a / b).toFixed(1) : '–');
/** "**12** bytes" with the starred parts in bold. */
const bold = (s) => s.split('**').map((t, i) => (i % 2 ? h('b', {}, t) : t));

class TokPlay extends HTMLElement {
  connectedCallback() {
    if (this.area) return;
    const uid = `tk-${Math.random().toString(36).slice(2, 8)}`;
    this.area = h('textarea', { id: `${uid}-text`, rows: 2, maxlength: MAX_CHARS, spellcheck: 'false', autocapitalize: 'off', 'aria-describedby': `${uid}-limit` });
    this.area.value = this.first ?? DEFAULT;
    this.area.addEventListener('input', (e) => { e.stopPropagation(); this.changed(); });
    this.limit = h('p', { class: 'tk-note', id: `${uid}-limit` });

    const live = () => h('p', { class: 'tk-count', 'aria-live': 'polite' });
    this.chars = live();
    this.bytes = live();
    this.byteChips = h('div', { class: 'tk-chips' });
    this.own = live();
    this.ownChips = this.chipList('Tokens from your own BPE');
    this.slider = h('input', { type: 'range', id: `${uid}-merges`, min: 0, max: 60, step: 1, value: 0, oninput: () => { this.shown.textContent = this.slider.value; this.soon('own'); } });
    this.shown = h('output', { for: `${uid}-merges` }, '0');
    this.gpt = live();
    this.gptChips = this.chipList('Tokens from o200k_base');
    this.load = h('button', { type: 'button', class: 'btn primary', onclick: () => this.loadReal() }, `Load the real GPT tokenizer (about ${REAL_SIZE})`);
    this.table = h('tbody');
    const models = `#/l/${encodeURI(window.LA?.lesson?.id || '2-language-models/tokenization-bpe')}~in-real-models`;

    const row = (title, ...kids) => h('section', { class: 'tk-row', 'aria-label': title }, h('h4', {}, title), h('div', {}, ...kids));
    this.append(
      h('label', { class: 'tk-label', for: `${uid}-text` }, 'Your text'), this.area, this.limit,
      h('div', { class: 'tk-presets', role: 'group', 'aria-label': 'Example texts' },
        ...PRESETS.map(([name, text]) => h('button', { type: 'button', class: 'btn', onclick: () => { this.area.value = text; this.changed(); } }, name))),
      row('Characters', this.chars),
      row('Bytes (UTF-8)', this.bytes, this.byteChips),
      row('Your text, your BPE',
        h('div', { class: 'tk-merges' }, h('label', { for: `${uid}-merges` }, 'merges'), this.slider, this.shown),
        this.own, this.ownChips, this.ownChips.detail),
      row('A real tokenizer: GPT\u20114o (o200k_base)', this.load, this.gpt, this.gptChips, this.gptChips.detail,
        h('p', { class: 'tk-note' }, 'o200k_base is the encoding tiktoken lists for GPT-4o. Newer models may use a different one. See ', h('a', { href: models }, 'In real models'), '.')),
      h('section', { class: 'tk-compare' }, h('h4', {}, 'Same idea, four kinds of text'),
        h('div', { class: 'table-wrap' }, h('table', {},
          h('thead', {}, h('tr', {}, ...['Text', 'Characters', 'Bytes', 'GPT tokens', 'Characters per token'].map((t) => h('th', { scope: 'col' }, t)))), this.table))));
    this.render();
  }

  disconnectedCallback() { clearTimeout(this.timer); }

  get value() { return this.area ? this.area.value : this.first ?? DEFAULT; }
  set value(v) {
    if (!this.area) { this.first = String(v); return; }
    this.area.value = String(v);
    this.render();
  }

  changed() {
    this.dispatchEvent(new Event('input', { bubbles: true }));
    this.soon('all');
  }
  soon(what) {
    this.due = this.due === 'all' ? 'all' : what;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { const d = this.due; this.due = null; if (d === 'own') this.renderOwn(wellFormed(this.value)); else this.render(); }, 80);
  }

  /** Token chips: one Tab stop, arrow keys move, and one line below shows the id and bytes. */
  chipList(label) {
    const detail = h('p', { class: 'tk-note', hidden: '' });
    const list = h('div', { class: 'tk-chips', role: 'group', 'aria-label': `${label}. Arrow keys move between them.` });
    list.detail = detail;
    const pick = (e) => {
      const chip = e.target.closest('.tk-chip');
      if (!chip) return;
      list.querySelector('.is-on')?.classList.remove('is-on');
      chip.classList.add('is-on');
      detail.textContent = `id ${chip.token.id} · ${plural(chip.token.bytes.length, 'byte')}: ${chip.token.bytes.join(' ')}`;
      if (e.type === 'focusin') { list.querySelector('[tabindex="0"]')?.setAttribute('tabindex', '-1'); chip.setAttribute('tabindex', '0'); }
    };
    list.addEventListener('pointerover', pick);
    list.addEventListener('focusin', pick);
    list.addEventListener('click', pick);
    list.addEventListener('keydown', (e) => {
      const chips = [...list.querySelectorAll('.tk-chip')];
      const at = chips.indexOf(e.target);
      const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: chips.length - 1 }[e.key];
      if (at < 0 || to === undefined) return;
      e.preventDefault();
      chips[to]?.focus();
    });
    return list;
  }

  fillChips(list, tokens) {
    list.replaceChildren(...tokens.slice(0, MAX_CHIPS).map(({ id, bytes }, i) => {
      const text = decode(bytes);
      const chip = h('button', { type: 'button', class: text == null ? 'tk-chip part-char' : 'tk-chip', tabindex: i ? -1 : 0 }, text == null ? bytes.join(' ') : visible(text));
      chip.setAttribute('aria-label', `${text == null ? `part of a character, ${plural(bytes.length, 'byte')} ${bytes.join(' ')}` : visible(text)}, id ${id}`);
      chip.token = { id, bytes };
      return chip;
    }));
    if (tokens.length > MAX_CHIPS) list.append(h('span', { class: 'tk-note' }, `+${tokens.length - MAX_CHIPS} more`));
    list.detail.hidden = !tokens.length;
    list.detail.textContent = tokens.some((t) => decode(t.bytes) == null)
      ? 'A piece shown as numbers is part of a character: those are its bytes. Point at a piece, or tap it, to see its id.'
      : 'Point at a piece, or tap it, to see its id and bytes.';
  }

  render() {
    const text = wellFormed(this.value);
    const chars = Array.from(text);
    const seen = graphemes(text);
    const total = toBytes(text).length;
    this.limit.textContent = text.length >= MAX_CHARS ? `This box stops at ${MAX_CHARS.toLocaleString('en')} characters.` : '';
    this.limit.hidden = !this.limit.textContent;
    this.limit.style.marginBottom = '.75rem';

    this.chars.replaceChildren(...bold(seen != null && seen !== chars.length
      ? `**${chars.length}** characters, as Python's len() counts them. Some join on screen, so you see **${seen}**.`
      : `**${chars.length}** ${chars.length === 1 ? 'character' : 'characters'}`));
    this.bytes.replaceChildren(...bold(`**${total}** ${total === 1 ? 'byte' : 'bytes'}`));

    const groups = [];
    let used = 0;
    for (const c of chars) {
      const b = toBytes(c);
      if (used + b.length > MAX_BYTES) break;
      used += b.length;
      groups.push(h('span', { class: 'tk-char' }, visible(c), h('span', {}, b.join(' '))));
    }
    if (used < total) groups.push(h('p', { class: 'tk-note' }, `+${(total - used).toLocaleString('en')} more bytes`));
    this.byteChips.replaceChildren(...groups);

    this.renderOwn(text);
    this.renderReal(text);
  }

  renderOwn(text) {
    const want = Number(this.slider.value);
    const { ids, vocab, merges, stopped } = train(text, want);
    const total = toBytes(text).length;
    const end = stopped && want > 0
      ? (merges.length ? ` No pair repeats any more, so training stopped after ${plural(merges.length, 'merge')}.` : ' No pair repeats, so there is nothing to merge.') : '';
    this.own.replaceChildren(...bold(`**${ids.length}** ${ids.length === 1 ? 'token' : 'tokens'}${ids.length ? ` · ${ratio(total, ids.length)} bytes per token` : ''}.${end}`));
    this.fillChips(this.ownChips, ids.map((id) => ({ id, bytes: vocab[id] })));
  }

  renderReal(text) {
    this.load.hidden = Boolean(real);
    if (real) {
      const ids = real.encode(text);
      const n = Array.from(text).length;
      this.gpt.replaceChildren(...bold(`**${ids.length}** ${ids.length === 1 ? 'token' : 'tokens'}${ids.length ? ` · ${ratio(n, ids.length)} characters per token` : ''}.`));
      this.fillChips(this.gptChips, ids.map((id) => ({ id, bytes: real.bytes(id) })));
    } else if (!this.loading && !this.failed) this.gpt.textContent = 'Nothing is downloaded until you press the button.';

    const rows = [...PRESETS, ['Your text', text]];
    this.table.replaceChildren(...rows.map(([name, t], i) => {
      const n = Array.from(t).length;
      const tr = h('tr', {}, h('th', { scope: 'row' }, name), h('td', {}, String(n)), h('td', {}, String(toBytes(t).length)));
      if (real) { const k = real.encode(t).length; tr.append(h('td', {}, String(k)), h('td', {}, ratio(n, k))); } else if (!i) tr.append(h('td', { rowspan: rows.length, colspan: 2 }, 'load the tokenizer'));
      return tr;
    }));
  }

  async loadReal() {
    if (this.loading) return;
    this.loading = true;
    this.failed = false;
    this.load.setAttribute('aria-disabled', 'true');
    this.gpt.textContent = 'Loading the tokenizer…';
    try { await loadReal(); } catch (e) {
      console.warn('The GPT tokenizer did not load', e);
      this.failed = true;
      this.gpt.textContent = 'The tokenizer could not be loaded. Check your connection and press the button again, or reload the page. Everything else here still works.';
    }
    this.loading = false;
    this.load.removeAttribute('aria-disabled');
    const focused = document.activeElement === this.load;
    if (!real) return;
    // Every box on the page uses the same tokenizer.
    document.querySelectorAll('tok-play').forEach((box) => box.area && box.renderReal(wellFormed(box.value)));
    if (focused) this.gptChips.querySelector('.tk-chip')?.focus({ preventScroll: true });
  }
}
if (!customElements.get('tok-play')) customElements.define('tok-play', TokPlay);

/* ---------- the flow ---------- */

const FLOW_BYTES = 24;
const FLOW_MERGES = 6;
const CODE = `def train(text, num_merges):
    ids = to_bytes(text)
    merges = {}                           # (left, right) -> new id
    for step in range(num_merges):
        counts = count_pairs(ids)
        if not counts or max(counts.values()) < 2:
            break                         # no pair repeats any more: nothing worth merging
        pair = max(counts, key=counts.get)    # the pair with the highest count
        new_id = 256 + step                   # 256 for the first merge, then 257, ...
        ids = merge(ids, pair, new_id)        # replace that pair everywhere
        merges[pair] = new_id
    return merges`;

const ruler = document.createElement('canvas').getContext('2d');
/** Width in drawing units at 17, the largest size the player uses for text. */
function widthOf(s, mono) {
  ruler.font = `17px ${mono ? 'ui-monospace, Menlo, Consolas, monospace' : '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'}`;
  return ruler.measureText(s).width;
}
function fitText(s, w, mono) {
  if (widthOf(s, mono) <= w) return s;
  const c = Array.from(s);
  while (c.length > 1 && widthOf(`${c.join('')}…`, mono) > w) c.pop();
  return `${c.join('')}…`;
}

const BOX_H = 48;
const ROW_H = 66;
const GAP = 6;

function bpeFlow(input) {
  const full = wellFormed(String(input ?? ''));
  if (!full) throw new Error('Type some text in the box above.');

  // Whole characters only, up to 24 bytes.
  const chars = [];
  let size = 0;
  for (const c of full) {
    const bytes = toBytes(c);
    if (size + bytes.length > FLOW_BYTES) break;
    chars.push({ c, at: size, bytes });
    size += bytes.length;
  }
  const text = chars.map((x) => x.c).join('');
  const all = toBytes(text);
  const cut = text.length < full.length;
  const vocab = Array.from({ length: 256 }, (_, i) => [i]);

  /** Whole characters as text and leftover bytes as numbers: "न·224·164". */
  const nameOf = (id) => {
    const bytes = vocab[id];
    const t = decode(bytes);
    if (t != null) return visible(t);
    const out = [];
    for (let i = 0; i < bytes.length;) {
      const len = bytes[i] < 0x80 ? 1 : bytes[i] < 0xc0 ? 0 : bytes[i] < 0xe0 ? 2 : bytes[i] < 0xf0 ? 3 : 4;
      const c = len && i + len <= bytes.length ? decode(bytes.slice(i, i + len)) : null;
      out.push(c == null ? bytes[i] : visible(c));
      i += c == null ? 1 : len;
    }
    return out.join('·');
  };
  const pairName = ([l, r]) => `(${nameOf(l)},${nameOf(r)})`;
  const quote = (id) => { const t = decode(vocab[id]); return t == null ? 'part of a character' : `"${visible(t)}"`; };

  /** What a token covers. "न…" is the start of न, "…न" is its end. */
  const label = (from, to) => {
    const t = decode(all.slice(from, to));
    if (t != null) return visible(t);
    const touched = chars.filter((x) => x.at < to && x.at + x.bytes.length > from);
    const first = touched[0];
    const last = touched.at(-1);
    // A skin-tone swatch next to other text is drawn badly by some browsers, so it is named instead.
    const show = (c) => (/^\p{Emoji_Modifier}$/u.test(c) ? 'tone' : visible(c));
    return `${first.at < from ? '…' : ''}${touched.map((x) => show(x.c)).join('')}${last.at + last.bytes.length > to ? '…' : ''}`;
  };
  const place = (ids) => { let at = 0; return ids.map((id) => { const t = { id, from: at, to: at + vocab[id].length }; at = t.to; return { ...t, label: label(t.from, t.to) }; }); };

  /* Layout: boxes wrap inside a region; the number of rows is computed for every state. */
  const region = (narrow) => (narrow ? 360 : 442);
  const flowBoxes = (items, narrow) => {
    const max = region(narrow);
    let x = 0;
    let row = 0;
    return items.map((t) => {
      const w = Math.min(max, Math.max(44, Math.ceil(Math.max(widthOf(t.label), t.sub == null ? 0 : widthOf(t.sub, true)) + 14)));
      if (x && x + w > max) { x = 0; row += 1; }
      const spot = { ...t, x: x + 1, y: row * ROW_H + 2, w: w - 2, row, label: fitText(t.label, w - 10) };
      x += w + GAP;
      return spot;
    });
  };
  const states = [];
  const heights = {};
  const boxesHeight = (narrow) => (heights[narrow] ??= Math.max(...states.map((s) => flowBoxes(s, narrow).at(-1).row + 1)) * ROW_H);
  const boxed = (ids) => place(ids).map((t) => ({ ...t, sub: String(t.id) }));

  const drawTokens = (api, items, { on = new Set(), pairs = [], tag = '' } = {}) => {
    const spots = flowBoxes(items, api.narrow);
    spots.forEach((t, i) => api.box(`t${t.from}`, t.x, t.y, t.w, BOX_H, t.label, { k: `${t.sub == null ? 'character' : 'token'} ${i + 1}`, sub: t.sub, on: on.has(i) }));
    let deep = 5;
    pairs.forEach((i, n) => {
      deep = n && pairs[n - 1] === i - 1 ? 14 - deep : 5; // overlapping pairs get two different depths
      const a = spots[i];
      const b = spots[i + 1];
      if (a.row !== b.row) return;
      const y = a.y + BOX_H + 3;
      api.h('path', { 'data-id': `${tag}${i}`, class: 'fa on', d: `M ${a.x + a.w / 2 + 3} ${y} v ${deep} H ${b.x + b.w / 2 - 3} v ${-deep}` });
    });
    return spots;
  };
  const countY = (spots) => (spots.at(-1).row + 1) * ROW_H + 14;
  const drawCount = (api, spots, unit = 'token') => api.text('count', 1, countY(spots), plural(spots.length, unit), { muted: true });

  const tallyOf = (counts) => [...counts].map(([key, n], i) => ({ pair: pairOf(key), n, i })).sort((a, b) => b.n - a.n || a.i - b.i);
  const drawTally = (api, tally) => {
    const top = tally.slice(0, 3);
    const w = api.narrow ? 358 : 440;
    const g = api.box('tally', 1, boxesHeight(api.narrow) + 28, w, 36 + top.length * 24, '', { k: 'pair counts' });
    const y = boxesHeight(api.narrow) + 50;
    g.append(api.text(null, 14, y, 'Most common pairs', { muted: true }));
    top.forEach((t, i) => g.append(
      api.text(null, 14, y + 24 * (i + 1), fitText(pairName(t.pair), w - 110), { on: i === 0 && t.n > 1 }),
      api.text(null, w - 14, y + 24 * (i + 1), `× ${t.n}`, { anchor: 'end', on: i === 0 && t.n > 1 })));
  };
  const listTop = (api) => (api.narrow ? boxesHeight(true) + 156 : 16);
  const drawMerges = (api, merges, fresh, y = listTop(api)) => {
    const x = api.narrow ? 1 : 470;
    const w = api.narrow ? 358 : 248;
    api.text('merges', x, y, merges.length ? 'merges' : 'merges: none yet', { muted: true });
    merges.forEach((m, i) => {
      const line = `(${m.pair.join(', ')}) → ${m.id}`;
      const g = api.g({ 'data-id': `m${m.id}`, 'data-k': `merge ${m.id}` });
      g.append(api.text(null, x, y + 26 * (i + 1), line, { mono: true, on: m.id === fresh }));
      const left = widthOf(line, true) + 10;
      g.append(api.text(null, x + w, y + 26 * (i + 1), fitText(decode(vocab[m.id]) == null ? 'part' : quote(m.id), w - left), { anchor: 'end', muted: true }));
    });
    return y + 26 * (merges.length + 1);
  };

  const dataFor = (items, merges, tally) => {
    const data = {};
    items.forEach((t, i) => { data[`token ${i + 1}`] = { id: t.id, bytes: vocab[t.id], text: decode(vocab[t.id]) ?? `part of a character (${t.label})` }; });
    merges.forEach((m) => { data[`merge ${m.id}`] = { pair: m.pair, new_id: m.id, text: decode(vocab[m.id]) ?? 'part of a character' }; });
    if (tally) data['pair counts'] = Object.fromEntries(tally.map((t) => [`(${t.pair.join(', ')})  ${pairName(t.pair)}`, t.n]));
    return data;
  };

  const steps = [];
  const charItems = chars.map((x) => ({ from: x.at, label: visible(x.c) }));
  let ids = all;
  let items = boxed(ids);
  states.push(charItems, items);

  const seen = graphemes(text);
  steps.push({
    caption: `${cut ? `Using the first ${size} bytes so the picture stays readable. ` : ''}The text as ${plural(chars.length, 'character')}.`,
    why: seen != null && seen !== chars.length
      ? `On screen this looks like ${plural(seen, 'character')}. Some of them are built from several parts, and each part is its own box.`
      : 'This is what you typed. A model cannot read it yet.',
    line: 1,
    data: Object.fromEntries(chars.map((x, i) => [`character ${i + 1}`, { character: x.c, code_point: codePoint(x.c), bytes: x.bytes }])),
    render: (svg, api) => {
      // The later bytes of each character wait underneath its box, so that the next step can slide them out.
      for (const [i, t] of flowBoxes(charItems, api.narrow).entries()) {
        for (let b = 1; b < chars[i].bytes.length; b++) {
          api.box(`t${t.from + b}`, t.x, t.y, t.w, BOX_H, '', { k: null }).setAttribute('opacity', 0);
        }
      }
      drawCount(api, drawTokens(api, charItems), 'character');
    },
  });
  {
    const now = items;
    const multi = chars.some((x) => x.bytes.length > 1);
    steps.push({
      caption: `The same text as ${plural(all.length, 'byte')}. The number in each box is the byte.${multi ? ' "…" marks a box that holds only part of a character.' : ''}`,
      why: 'Every text is bytes, so the starting vocabulary is always 256.',
      line: 2,
      data: dataFor(now, []),
      render: (svg, api) => { drawCount(api, drawTokens(api, now)); },
    });
  }

  const merges = [];
  let more = true;
  while (merges.length < FLOW_MERGES) {
    const counts = countPairs(ids);
    const best = bestPair(counts);
    const tally = tallyOf(counts);
    const before = items;
    const had = [...merges];
    if (!best || best.n < 2) {
      more = false;
      if (!had.length) {
        steps.push({
          caption: 'No pair appears twice, so there is nothing worth merging. Try `banana bandana` in the box.'.replaceAll('`', '"'),
          why: 'A merge only helps when the same pair comes back. Longer text repeats itself more.',
          line: [5, 7],
          data: dataFor(before, had, tally),
          render: (svg, api) => { drawCount(api, drawTokens(api, before)); if (tally.length) drawTally(api, tally); },
        });
      }
      break;
    }

    const id = 256 + merges.length;
    const name = pairName(best.pair);
    const found = [];
    for (let i = 0; i + 1 < ids.length; i++) if (ids[i] === best.pair[0] && ids[i + 1] === best.pair[1]) found.push(i);
    const lit = new Set(found.flatMap((i) => [i, i + 1]));
    const ties = tally.filter((t) => t.n === best.n).length - 1;
    const tie = ties ? `${plural(ties, 'other pair')} also ${ties === 1 ? 'appears' : 'appear'} ${best.n} times. In a tie, the pair met first wins.` : '';

    let ask;
    if (merges.length === 1) {
      // The checker ignores case and brackets, so a wrong choice must differ in more than that.
      const used = new Set([normalise(name)]);
      const others = tally.filter((t) => t.n < best.n).map((t) => pairName(t.pair)).filter((n) => !used.has(normalise(n)) && used.add(normalise(n))).slice(0, 2);
      const choices = [name, ...others];
      const turn = (best.pair[0] + best.pair[1] + best.n) % choices.length;
      if (others.length) {
        ask = {
          q: 'Which pair gets merged next?',
          choices: [...choices.slice(turn), ...choices.slice(0, turn)],
          accept: [name],
          reveal: `${name} appears ${best.n} times. ${tie || 'No other pair appears as often.'}`,
        };
      }
    }
    steps.push({
      caption: `Count the pairs. ${name} appears ${best.n} times${ties ? '.' : ', more than any other pair.'}`,
      why: ask ? 'The same count runs again on the new, shorter list.' : tie || 'Merging the most common pair shortens the list the most.',
      line: [5, 8],
      ask,
      data: dataFor(before, had, tally),
      render: (svg, api) => {
        drawCount(api, drawTokens(api, before, { on: lit, pairs: found, tag: `a${id}-` }));
        drawTally(api, tally);
        drawMerges(api, had);
      },
    });

    vocab[id] = [...vocab[best.pair[0]], ...vocab[best.pair[1]]];
    ids = mergePair(ids, best.pair, id);
    items = boxed(ids);
    states.push(items);
    merges.push({ pair: best.pair, id });
    const after = items;
    const now = [...merges];
    const copies = before.length - after.length;
    const fresh = new Set(after.flatMap((t, i) => (t.id === id ? [i] : [])));
    steps.push({
      caption: `Merge ${name} into one new token, ${id}. ${before.length} tokens become ${after.length}.`,
      why: copies < best.n
        ? `The pair was counted ${best.n} times, but some copies share a box. A box can only be used once, so ${plural(copies, 'copy', 'copies')} merged.`
        : 'Every copy is replaced, and the rule goes into the merges list.',
      line: [9, 11],
      data: dataFor(after, now),
      render: (svg, api) => {
        drawCount(api, drawTokens(api, after, { on: fresh }));
        drawMerges(api, now, id);
      },
    });
  }

  if (merges.length) {
    const last = items;
    if (more) { const b = bestPair(countPairs(ids)); more = Boolean(b && b.n > 1); }
    steps.push({
      caption: `${plural(all.length, 'byte')} became ${plural(last.length, 'token')} with ${plural(merges.length, 'merge')}. The merges list is the whole tokenizer.`,
      why: more ? `The picture stops at ${FLOW_MERGES} merges. Real training makes many thousands.`
        : `No pair appears twice any more, so the if line stops training here.${merges.length < 3 ? ' For more merges, try "banana bandana" in the box.' : ''}`,
      line: more ? 12 : [6, 7],
      data: dataFor(last, merges),
      render: (svg, api) => {
        const spots = drawTokens(api, last);
        drawCount(api, spots);
        const y = drawMerges(api, merges, null, api.narrow ? countY(spots) + 40 : undefined); // nothing left in between, so the list moves up
        api.hand(api.narrow ? 1 : 470, y + 14, 'this list is all it learned', { id: 'note' });
      },
    });
  }
  return { code: CODE, steps };
}

window.LA.flows.register('bpe-merges', bpeFlow);
