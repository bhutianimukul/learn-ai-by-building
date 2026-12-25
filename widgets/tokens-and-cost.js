// "Tokens and cost" lesson: the <cost-play> box (count a text, then price a request) and the flow "bill".

// Every price on this page's widget comes from this one object. The monthly refresh replaces only this.
export const PRICING = {
  checked: '2026-12-25',
  unit: 'US dollars per million tokens, standard tier',
  sources: {
    anthropic: 'https://platform.claude.com/docs/en/about-claude/pricing',
    openai: 'https://developers.openai.com/api/docs/pricing',
    google: 'https://aistudio.google.com/docs/pricing',
  },
  fx: { usdInr: 92.83, date: '2026-12-24', label: 'RBI reference rate, 24 Dec 2026',
        source: 'https://www.rbi.org.in/scripts/ReferenceRateArchive.aspx' },
  batch: 0.5,                       // multiplier on every line, all three vendors
  // longOver: above this many input tokens the whole request pays the `long` prices.
  models: [
    { id: 'claude-fable-5-2',  vendor: 'anthropic', label: 'Claude Fable 5.2',  input: 8,    output: 40,  cacheRead: 0.20 },
    { id: 'claude-opus-5-6',   vendor: 'anthropic', label: 'Claude Opus 5.6',   input: 4,    output: 20,  cacheRead: 0.20 },
    { id: 'claude-sonnet-5-6', vendor: 'anthropic', label: 'Claude Sonnet 5.6', input: 2,    output: 10,  cacheRead: 0.10 },
    { id: 'claude-haiku-5-5',  vendor: 'anthropic', label: 'Claude Haiku 5.5',  input: 0.10, output: 0.50, cacheRead: 0.01,
      longOver: 100000, long: { input: 0.50, output: 2.50, cacheRead: 0.05 } },
    { id: 'gpt-6.3-astra', vendor: 'openai', label: 'GPT-6.3 Astra', input: 8,    output: 40,  cacheRead: 0.40,
      longOver: 272000, long: { input: 16, output: 60, cacheRead: 0.80 } },
    { id: 'gpt-6.2-sol',   vendor: 'openai', label: 'GPT-6.2 Sol',   input: 2,    output: 10,  cacheRead: 0.10,
      longOver: 272000, long: { input: 4, output: 15, cacheRead: 0.20 } },
    { id: 'gpt-6.1-terra', vendor: 'openai', label: 'GPT-6.1 Terra', input: 1,    output: 5,   cacheRead: 0.05,
      longOver: 272000, long: { input: 2, output: 7.50, cacheRead: 0.10 } },
    { id: 'gpt-6-luna',    vendor: 'openai', label: 'GPT-6 Luna',    input: 0.10, output: 0.50, cacheRead: 0.01,
      longOver: 272000, long: { input: 0.20, output: 0.75, cacheRead: 0.02 } },
    { id: 'gemini-4-carbon', vendor: 'google', label: 'Gemini Carbon', input: 4,    output: 20,   cacheRead: 0.20 },
    { id: 'gemini-helium',   vendor: 'google', label: 'Gemini Helium', input: 1.50, output: 7.50, cacheRead: 0.075 },
  ],
};

const VENDORS = { anthropic: 'Anthropic', openai: 'OpenAI', google: 'Google' };
const DEFAULT_MODEL = 'claude-sonnet-5-6';
const MILLION = 1_000_000;
const DAYS = 30;
const MAX_TOKENS = 1_000_000_000;

/* ---------- the arithmetic ---------- */

const modelOf = (id) => PRICING.models.find((m) => m.id === id) || PRICING.models.find((m) => m.id === DEFAULT_MODEL);

/** The three prices that apply to a request with this many input tokens. */
function pricesFor(model, inputTokens) {
  const over = model.longOver != null && inputTokens > model.longOver;
  const { input, output, cacheRead } = over && model.long ? model.long : model;
  return { input, output, cacheRead, long: over && Boolean(model.long) };
}

const inputAt = (s, turn) => turn * s.input + (turn - 1) * s.output;

/** The bill of one request that sends `inputTokens`. Every figure is in dollars, before the batch discount unless named `usd`. */
function bill(s, inputTokens) {
  const price = pricesFor(modelOf(s.model), inputTokens);
  const cachedTokens = s.cached.on ? inputTokens * s.cached.share : 0;
  const freshTokens = inputTokens - cachedTokens;
  const thinkingTokens = s.reasoning.on ? s.reasoning.tokens : 0;
  const fresh = freshTokens * price.input / MILLION;
  const cached = cachedTokens * price.cacheRead / MILLION;
  const output = s.output * price.output / MILLION;
  const thinking = thinkingTokens * price.output / MILLION;
  const list = fresh + cached + output + thinking;
  return { price, inputTokens, cachedTokens, freshTokens, thinkingTokens, fresh, cached, output, thinking, list, usd: list * (s.batch ? PRICING.batch : 1) };
}

/* ---------- writing numbers ---------- */

const whole = (n) => n.toLocaleString('en', { maximumFractionDigits: 1 });
const compact = (n) => (n < 10_000 ? whole(n) : n.toLocaleString('en', { notation: 'compact', maximumFractionDigits: 1 }));
const count = (n, one) => `${whole(n)} ${n === 1 ? one : `${one}s`}`;
const listPrice = (n) => `$${Number.isInteger(n) ? n : n.toFixed(3).replace(/0$/, '')}`;
/** From 1 up: two decimals, or none when they are both zero. */
const large = (x, locale) => { const r = Math.round(x * 100) / 100; return r.toLocaleString(locale, { minimumFractionDigits: Number.isInteger(r) ? 0 : 2, maximumFractionDigits: 2 }); };
/** Below 1: `digits` significant digits, trailing zeros dropped, but never fewer than `least` decimals. */
function small(x, digits, least) {
  if (!x) return '0';
  let s = x.toFixed(Math.min(20, Math.max(least, digits - 1 - Math.floor(Math.log10(x)))));
  while (s.endsWith('0') && s.length - s.indexOf('.') - 1 > least) s = s.slice(0, -1);
  return s;
}
const usd = (x) => `$${x >= 1 ? large(x, 'en') : small(x, 6, x >= 0.1 ? 2 : 4)}`;
const inr = (x) => `₹${x >= 1 ? large(x, 'en-IN') : small(x, 2, 2)}`;
const percent = (p) => (p > 0 && p < 0.01 ? 'under 1%' : `${Math.round(p * 100)}%`);
const niceDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/* ---------- the real tokenizer (the same loader as widgets/tokenization.js) ---------- */

const REAL_SIZE = '0.9 MB';
let real = null; // text -> number of tokens, once loaded
let realPromise = null;
function loadReal() {
  realPromise ||= Promise.all([import(window.LA.cdn.tiktokenLite), import(window.LA.cdn.tiktokenO200k)])
    .then(([{ Tiktoken }, { default: ranks }]) => {
      const enc = new Tiktoken(ranks);
      // [] and []: text such as "<|endoftext|>" typed by a reader is plain text, not a control token.
      real = (s) => enc.encode(s, [], []).length;
    })
    .catch((e) => { realPromise = null; throw e; });
  return realPromise;
}

const PRESETS = [
  ['English', 'Hi, I ordered a phone case last week and it still has not arrived. Can you check where my order is and tell me when it will reach me?'],
  ['Hindi', 'नमस्ते, मैंने पिछले हफ़्ते एक फ़ोन कवर ऑर्डर किया था और वह अभी तक नहीं पहुँचा है। क्या आप देख सकते हैं कि मेरा ऑर्डर कहाँ है और मुझे कब तक मिलेगा?'],
  ['Code', 'def total_cost(items, tax_rate=0.18):\n    subtotal = sum(item["price"] * item["qty"] for item in items)\n    return round(subtotal * (1 + tax_rate), 2)'],
];
const MAX_CHARS = 4000;

const wellFormed = (s) => (s.toWellFormed ? s.toWellFormed() : s);
function measure(raw) {
  const text = wellFormed(raw);
  const chars = [...text].length;
  const words = (text.trim().match(/\S+/g) || []).length;
  return { chars, words, byChars: Math.ceil(chars / 4), byWords: Math.ceil(words * 4 / 3), real: real ? real(text) : null };
}
/** How far an estimate is from the real count, in words. */
function errorOf(estimate, actual) {
  if (!actual) return { text: '–', good: null };
  const p = Math.round(Math.abs(estimate - actual) / actual * 100);
  const text = estimate === actual ? 'exact' : `${p || 'under 1'}% too ${estimate > actual ? 'high' : 'low'}`;
  return { text, good: p <= 10 };
}

/* ---------- <cost-play> ---------- */

const CSS = `
.part > cost-play { max-width: var(--wide); clear: right; }
.part > p:has(> cost-play:only-child) { max-width: var(--wide); margin: 0; clear: right; }
cost-play { display: block; margin: 0 0 1.75rem; padding: var(--box); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
cost-play :is(p, table, fieldset) { margin: 0; }
cost-play .cp-h { margin: 0 0 1rem; }
cost-play .cp-label { display: block; margin-bottom: .4rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
cost-play .cp-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
cost-play .cp-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem .75rem; }
cost-play textarea { min-height: 6rem; }
cost-play .cp-two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1.5rem 2.5rem; align-items: start; }
cost-play .cp-stack { display: grid; gap: 1rem; min-width: 0; }
cost-play .cp-calc { margin-top: 1.75rem; padding-top: 1.5rem; border-top: 1px solid var(--line); }
cost-play :is(td, th) { padding: .45rem .75rem .45rem 0; }
cost-play tbody th { color: var(--text); font-weight: 400; }
cost-play :is(td, th):not(:first-child) { text-align: right; }
cost-play :is(td, th):last-child { padding-right: 0; }
cost-play .cp-est { color: var(--muted); font-size: .8125rem; }
cost-play .cp-ok { color: var(--ok); }
cost-play .cp-bad { color: var(--bad); }
cost-play .cp-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; align-items: end; }
cost-play :is(.cp-fields, .cp-extra) :is(input[type=number], select), cost-play select { width: 100%; font-variant-numeric: tabular-nums; }
cost-play fieldset { min-width: 0; padding: 0; border: 0; }
cost-play .cp-toggle { border-top: 1px solid var(--line); }
cost-play .cp-toggle > label { display: flex; align-items: center; gap: .75rem; min-height: 2.75rem; cursor: pointer; }
cost-play .cp-toggle input[type=checkbox] { flex: none; width: 1.125rem; height: 1.125rem; margin: 0; }
cost-play .cp-extra { display: grid; gap: .5rem; padding: 0 0 1rem 1.875rem; }
cost-play .cp-extra input[type=range] { width: 100%; height: 2rem; margin: 0; }
cost-play .cp-extra .cp-label { display: flex; justify-content: space-between; margin: 0; }
cost-play .cp-extra output { color: var(--text); font-variant-numeric: tabular-nums; }
cost-play .cp-receipt .cp-sum :is(th, td) { font-weight: 620; }
cost-play :is(.cp-receipt td:last-child, .cp-real) { white-space: nowrap; }
cost-play .cp-receipt td:nth-child(2) { color: var(--muted); }
cost-play .cp-receipt tr:last-child :is(th, td) { border-bottom: 0; }
cost-play .cp-bar { display: flex; height: 1rem; overflow: hidden; border-radius: 4px; background: var(--line); }
cost-play .cp-in { background: #6b6962; }
cost-play .cp-out { background: var(--text); }
cost-play .cp-think { background: repeating-linear-gradient(135deg, var(--text) 0 2px, #4b4943 2px 6px); }
cost-play .cp-key { display: flex; flex-wrap: wrap; gap: .25rem 1.25rem; font-size: .875rem; }
cost-play .cp-key span { display: inline-flex; align-items: center; gap: .45rem; }
cost-play .cp-key i { width: .75rem; height: .75rem; border-radius: 2px; }
@container (max-width: 700px) {
  cost-play .cp-two { grid-template-columns: minmax(0, 1fr); }
  cost-play table { font-size: .875rem; }
  cost-play :is(td, th) { padding-right: .45rem; }
}
.bill-chip { fill: #333338; }
.bill-chip.think { fill: none; stroke: var(--muted); stroke-dasharray: 3 3; }
.bill-dash { stroke-dasharray: 5 5; }
.bill-old { fill: #3a3a3f; }
.bill-new { fill: var(--accent); }
@media (prefers-reduced-motion: no-preference) {
  html:not([data-reduce="1"]) .bill-stream { animation: bill-in .18s ease-out backwards; }
}
@keyframes bill-in { from { opacity: 0; } }`;
if (!document.getElementById('cost-play-css')) {
  const style = document.createElement('style');
  style.id = 'cost-play-css';
  style.textContent = CSS;
  document.head.append(style);
}

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
const link = (href, text) => h('a', { href, ...(href.startsWith('http') ? { target: '_blank', rel: 'noopener' } : {}) }, text);
const tr = (name, ...cells) => h('tr', {}, h('th', { scope: 'row' }, ...[].concat(name)), ...cells.map((c) => (c instanceof Node ? c : h('td', {}, c))));
const head = (...names) => h('thead', {}, h('tr', {}, ...names.map((t) => h('th', { scope: 'col' }, t))));
const errorCell = (estimate, actual) => { const e = errorOf(estimate, actual); return h('td', { class: e.good == null ? null : e.good ? 'cp-ok' : 'cp-bad' }, e.text); };

const DEFAULTS = {
  model: DEFAULT_MODEL, input: 1000, output: 300, perDay: 10000, fx: PRICING.fx.usdInr, inputFrom: 'typed',
  chat: { on: false, n: 5 }, reasoning: { on: false, tokens: 2000 }, cached: { on: false, share: 0.8 }, batch: false,
};

class CostPlay extends HTMLElement {
  connectedCallback() {
    if (this.area) return;
    this.uid = `cp-${Math.random().toString(36).slice(2, 8)}`;
    this.inputFrom = 'typed';
    this.append(this.buildCounter(), this.buildCalculator());
    this.addEventListener('input', (e) => {
      if (e.target === this.f.input) this.inputFrom = 'typed';
      if (e.target === this.area) { this.inputFrom = 'typed'; this.renderCounter(); }
      this.renderBill();
    });
    this.renderCounter();
    this.renderBill();
  }

  changed() { this.dispatchEvent(new Event('input', { bubbles: true })); }

  /* ----- part A: count a text ----- */

  buildCounter() {
    const id = `${this.uid}-text`;
    this.area = h('textarea', { id, rows: 4, maxlength: MAX_CHARS, spellcheck: 'false', autocapitalize: 'off' });
    this.area.value = PRESETS[0][1];
    this.limit = h('p', { class: 'cp-note', hidden: '' }, `This box stops at ${whole(MAX_CHARS)} characters.`);
    this.counts = h('tbody');
    this.presets = h('div', { hidden: '' });
    this.load = h('button', { type: 'button', class: 'btn primary', onclick: () => this.loadReal() }, 'Load the real tokenizer');
    this.use = h('button', { type: 'button', class: 'btn', onclick: () => this.useCount() }, 'Use this count');
    this.status = h('p', { class: 'cp-note', role: 'status' }, `About ${REAL_SIZE}. Nothing is downloaded until you press the button.`);
    return h('section', { 'aria-label': 'Count the tokens in a text' },
      h('h4', { class: 'cp-h' }, 'Count your text'),
      h('div', { class: 'cp-two' },
        h('div', {},
          h('label', { class: 'cp-label', for: id }, 'Your text'), this.area, this.limit,
          h('div', { class: 'cp-row', role: 'group', 'aria-label': 'Example texts' }, ...PRESETS.map(([name, text]) =>
            h('button', { type: 'button', class: 'btn', onclick: () => { this.area.value = text; this.inputFrom = 'typed'; this.renderCounter(); this.changed(); } }, name)))),
        h('div', { class: 'cp-stack' },
          h('table', {}, head('', 'Count', 'Against the real count'), this.counts),
          h('div', { class: 'cp-row' }, this.load, this.use),
          this.status,
          h('p', { class: 'cp-note' }, h('code', {}, 'o200k_base'), ' is the tokenizer OpenAI publishes for GPT-4o and the GPT-5 family. Claude and Gemini count on their own servers, and their counts differ. OpenAI has not said which tokenizer GPT-6 uses, so its count may differ too. ',
            link(`#/l/${encodeURI(window.LA?.lesson?.id || '0-start/tokens-and-cost')}~prices-today`, 'This page cannot call them'), '.'),
          this.presets)));
  }

  renderCounter() {
    const m = measure(this.area.value);
    this.limit.hidden = this.area.value.length < MAX_CHARS;
    const est = (name) => [name, ' ', h('span', { class: 'cp-est' }, 'estimate')];
    this.counts.replaceChildren(
      tr('Characters', whole(m.chars), ''),
      tr('Words', whole(m.words), ''),
      tr(est('characters ÷ 4'), whole(m.byChars), errorCell(m.byChars, m.real)),
      tr(est('words × 4/3'), whole(m.byWords), errorCell(m.byWords, m.real)),
      tr(h('b', {}, 'Real count'), m.real == null ? '–' : h('td', { class: 'cp-real' }, h('b', {}, count(m.real, 'token'))), ''));
    this.load.hidden = Boolean(real);
    if (real && !this.presets.childElementCount) {
      this.presets.hidden = false;
      this.presets.append(h('table', {}, head('Text', 'Characters', 'characters ÷ 4', 'Real count', 'Error'),
        h('tbody', {}, ...PRESETS.map(([name, text]) => { const p = measure(text); return tr(name, whole(p.chars), whole(p.byChars), whole(p.real), errorCell(p.byChars, p.real)); }))));
    }
  }

  async loadReal() {
    if (this.loading) return;
    this.loading = true;
    this.load.setAttribute('aria-disabled', 'true');
    this.status.textContent = 'Loading the tokenizer…';
    try {
      await loadReal();
      const focused = document.activeElement === this.load;
      this.status.textContent = 'Loaded. The real count is exact for GPT-4o and the GPT-5 family.';
      this.renderCounter();
      if (focused) this.use.focus({ preventScroll: true });
      this.changed();
    } catch (e) {
      console.warn('The tokenizer did not load', e);
      this.status.textContent = 'The tokenizer could not be loaded. Check your connection and press the button again, or reload the page. The estimates and the calculator still work.';
    }
    this.loading = false;
    this.load.removeAttribute('aria-disabled');
  }

  useCount() {
    const m = measure(this.area.value);
    this.f.input.value = m.real ?? m.byChars;
    this.inputFrom = m.real == null ? 'estimate' : 'o200k_base';
    this.changed();
  }

  /* ----- part B: price a request ----- */

  buildCalculator() {
    const id = (name) => `${this.uid}-${name}`;
    const f = this.f = {};
    /** A whole-number field. What is shown is always what is used, so odd entries are rewritten on leaving the field. */
    const number = (name, value, max = MAX_TOKENS) => {
      f[name] = h('input', { type: 'number', id: id(name), min: 0, max, step: 1, value, inputmode: 'numeric',
        oninput: () => { if (Number(f[name].value) > max) f[name].value = max; },
        onchange: () => { f[name].value = this.num(name); } });
      return f[name];
    };
    const slider = (name, min, max, step, value) => (f[name] = h('input', { type: 'range', id: id(name), min, max, step, value }));
    const field = (name, label, control, ...more) => h('div', {}, h('label', { class: 'cp-label', for: id(name) }, ...[].concat(label)), control, ...more);

    f.model = h('select', { id: id('model') }, ...Object.entries(VENDORS).map(([vendor, label]) =>
      h('optgroup', { label }, ...PRICING.models.filter((m) => m.vendor === vendor).map((m) => h('option', { value: m.id }, m.label)))));
    f.model.value = DEFAULTS.model;
    f.fx = h('input', { type: 'number', id: id('fx'), min: 0, step: 'any', value: DEFAULTS.fx, inputmode: 'decimal' });

    const toggle = (name, label, ...extra) => {
      const box = f[`${name}On`] = h('input', { type: 'checkbox', id: id(`${name}-on`) });
      const more = h('div', { class: 'cp-extra', hidden: '' }, ...extra);
      box.extra = more;
      return h('div', { class: 'cp-toggle' }, h('label', {}, box, label), more);
    };
    const out = (name) => (f[`${name}Shown`] = h('output', { for: id(name) }));
    const note = (text = '') => h('p', { class: 'cp-note' }, text);
    this.each = { input: h('span'), output: h('span') };
    this.priceNote = note();
    this.copied = note();
    this.copied.setAttribute('role', 'status');
    this.history = note();

    this.receipt = h('tbody');
    this.totals = h('table');
    this.bar = h('div', { class: 'cp-bar', 'aria-hidden': 'true' });
    this.key = h('p', { class: 'cp-key' });
    this.share = h('p', { 'aria-live': 'polite' });
    this.warning = note();

    return h('section', { class: 'cp-calc', 'aria-label': 'Price a request' },
      h('h4', { class: 'cp-h' }, 'Price a request'),
      h('div', { class: 'cp-two' },
        h('div', { class: 'cp-stack' },
          h('div', {}, h('label', { class: 'cp-label', for: id('model') }, 'Model'), f.model),
          this.priceNote,
          h('div', { class: 'cp-fields' },
            field('input', ['input tokens', this.each.input], number('input', DEFAULTS.input)),
            field('output', ['output tokens', this.each.output], number('output', DEFAULTS.output)),
            field('perDay', 'requests per day', number('perDay', DEFAULTS.perDay)),
            field('fx', 'rupees per US dollar', f.fx)),
          this.copied,
          h('p', { class: 'cp-note' }, 'Rupees: ', link(PRICING.fx.source, PRICING.fx.label), '.'),
          h('fieldset', { 'aria-label': 'What else is on the bill' },
            toggle('chat', 'This is turn N of a chat',
              h('label', { class: 'cp-label', for: id('n') }, 'turn', out('n')), slider('n', 1, 20, 1, DEFAULTS.chat.n), this.history),
            toggle('reasoning', 'Reasoning tokens',
              h('label', { class: 'cp-label', for: id('reasoning') }, 'reasoning tokens per request'), number('reasoning', DEFAULTS.reasoning.tokens),
              note('Hidden thinking, billed as output. On some models earlier thinking is sent again and billed as input; this calculator leaves that out.')),
            toggle('cached', 'Cached input',
              h('label', { class: 'cp-label', for: id('share') }, 'share of the input read from the cache', out('share')), slider('share', 0, 100, 1, DEFAULTS.cached.share * 100),
              note('The first request pays extra to write the cache (1.25 times the input price at Anthropic and OpenAI). Not included.')),
            toggle('batch', 'Batch', note('Half price on every line, when nobody is waiting for the answer.')))),
        h('div', { class: 'cp-stack' },
          h('table', { class: 'cp-receipt' }, head('Receipt', 'tokens × price per million', 'Cost'), this.receipt),
          this.bar, this.key, this.share, this.totals, this.warning)));
  }

  num(name) { return Math.min(MAX_TOKENS, Math.max(0, Math.trunc(Number(this.f[name].value)) || 0)); }

  state() {
    const { f } = this;
    const fx = Number(f.fx.value);
    return {
      model: f.model.value, label: modelOf(f.model.value).label,
      input: this.num('input'), output: this.num('output'), perDay: this.num('perDay'), fx: fx > 0 && Number.isFinite(fx) ? fx : null,
      inputFrom: this.inputFrom,
      chat: { on: f.chatOn.checked, n: Number(f.n.value) },
      reasoning: { on: f.reasoningOn.checked, tokens: this.num('reasoning') },
      cached: { on: f.cachedOn.checked, share: Number(f.share.value) / 100 },
      batch: f.batchOn.checked,
    };
  }

  /** The whole state as JSON, for <flow-player input-from>. */
  get value() {
    const s = this.area ? this.state() : { ...DEFAULTS, label: modelOf(DEFAULT_MODEL).label };
    const m = measure(this.area ? this.area.value : PRESETS[0][1]);
    const { input, output, cacheRead } = pricesFor(modelOf(s.model), s.chat.on ? inputAt(s, s.chat.n) : s.input);
    return JSON.stringify({ ...s, price: { input, output, cacheRead }, textTokens: m.real ?? m.byChars, textKind: m.real == null ? 'estimate' : 'o200k_base' });
  }

  renderBill() {
    const { f } = this;
    const s = this.state();
    const model = modelOf(s.model);
    const n = s.chat.n;
    const b = bill(s, s.chat.on ? inputAt(s, n) : s.input);

    for (const name of ['chat', 'reasoning', 'cached', 'batch']) f[`${name}On`].extra.hidden = !f[`${name}On`].checked;
    f.nShown.textContent = n;
    f.shareShown.textContent = `${f.share.value}%`;
    f.share.setAttribute('aria-valuetext', `${f.share.value} percent`);
    this.each.input.textContent = s.chat.on ? ' in each user message' : '';
    this.each.output.textContent = s.chat.on ? ' in each reply' : '';
    this.history.textContent = `history sent again: ${n - 1} × (${whole(s.input)} + ${whole(s.output)}) = ${whole((n - 1) * (s.input + s.output))} tokens`;
    this.copied.hidden = s.inputFrom === 'typed';
    this.copied.textContent = s.inputFrom === 'estimate' ? 'The input is an estimate: load the real tokenizer for a count.' : 'The input is your text, counted with o200k_base.';
    this.priceNote.replaceChildren(
      `${listPrice(b.price.input)} in, ${listPrice(b.price.output)} out per million tokens${b.price.long ? `, the price above ${whole(model.longOver)} input tokens` : ''}. `,
      link(PRICING.sources[model.vendor], `${VENDORS[model.vendor]} pricing`), `, read ${niceDate(PRICING.checked)}.`);

    const line = (name, tokens, price, cost) => tr(name, `${whole(tokens)} × ${listPrice(price)}`, usd(cost));
    const rows = [line(s.cached.on ? 'fresh input' : 'input', b.freshTokens, b.price.input, b.fresh)];
    if (s.cached.on) rows.push(line('cached input', b.cachedTokens, b.price.cacheRead, b.cached));
    rows.push(line('output', s.output, b.price.output, b.output));
    if (s.reasoning.on) rows.push(line('reasoning', b.thinkingTokens, b.price.output, b.thinking));
    if (s.batch) rows.push(tr('batch discount', 'half of every line', `−${usd(b.list - b.usd)}`));
    const sum = tr(s.chat.on ? `turn ${n}` : 'one request', `${whole(b.inputTokens)} in, ${whole(s.output + b.thinkingTokens)} out`, usd(b.usd));
    sum.className = 'cp-sum';
    rows.push(sum);
    if (s.chat.on) {
      let all = 0;
      for (let t = 1; t <= n; t++) all += bill(s, inputAt(s, t)).usd;
      rows.push(tr(n === 1 ? 'all 1 turn of this chat' : `all ${n} turns of this chat`, '', usd(all)));
    }
    this.receipt.replaceChildren(...rows);

    const parts = [['input', 'cp-in', b.fresh + b.cached], ['output', 'cp-out', b.output], ...(s.reasoning.on ? [['reasoning', 'cp-think', b.thinking]] : [])];
    const shareOf = (x) => (b.list ? x / b.list : 0);
    this.bar.replaceChildren(...parts.map(([, c, x]) => h('div', { class: c, style: `width:${shareOf(x) * 100}%` })));
    this.key.replaceChildren(...parts.map(([name, c, x]) => h('span', {}, h('i', { class: c }), `${name} ${percent(shareOf(x))}`)));
    this.share.textContent = b.list ? `${s.reasoning.on ? 'Output and reasoning are' : 'Output is'} ${percent(shareOf(b.output + b.thinking))} of this request.` : 'Nothing is sent, so nothing is billed.';

    const total = (name, sub, x) => tr([name, ' ', h('span', { class: 'cp-est' }, sub)], usd(x), ...(s.fx ? [inr(x * s.fx)] : []));
    this.totals.replaceChildren(head('', 'Dollars', ...(s.fx ? ['Rupees'] : [])), h('tbody', {},
      total('per request', '', b.usd),
      total('per day', count(s.perDay, 'request'), b.usd * s.perDay),
      total('per month', `${DAYS} days`, b.usd * s.perDay * DAYS)));
    this.warning.hidden = !b.price.long;
    this.warning.textContent = b.price.long ? `This request is above ${whole(model.longOver)} input tokens, so ${VENDORS[model.vendor]}'s higher long-prompt prices apply to all of it.` : '';
  }
}
if (!customElements.get('cost-play')) customElements.define('cost-play', CostPlay);

/* ---------- the flow ---------- */

const CHIPS = 12;
const ROW = 46;          // one receipt line
const SHOWN_TURNS = 4;   // earlier turns drawn as boxes
const FROM = { o200k_base: 'your text, counted with o200k_base', estimate: 'your text, estimated', typed: 'typed into the calculator' };

function billFlow(json) {
  const s = json ? JSON.parse(json) : DEFAULTS;
  const model = modelOf(s.model);
  const thinks = s.reasoning.on && s.reasoning.tokens > 0;
  const rupees = (x) => (s.fx ? `, which is ${inr(x * s.fx)}` : '');
  const N = s.chat.on && s.chat.n > 1 ? s.chat.n : 5;
  const first = bill(s, s.input);
  const last = bill(s, inputAt(s, N));
  const tidy = (x) => Number(x.toPrecision(10)); // no 0.30000000000000004 in the inspector
  const paid = (x) => ({ usd: tidy(x), ...(s.fx ? { inr: tidy(x * s.fx) } : {}) });
  const money = (tokens, price) => ({ tokens, pricePerMillion: price, ...paid(tokens * price / MILLION) });
  const product = (tokens, price) => `${whole(tokens)} × ${listPrice(price)} ÷ 1,000,000`;

  /** The receipt lines of one request, at list price, with each discount as a line of its own. */
  const linesOf = (b) => {
    const out = [{ id: 'input', name: 'input', calc: product(b.inputTokens, b.price.input), amount: usd(b.inputTokens * b.price.input / MILLION), data: money(b.inputTokens, b.price.input) }];
    if (thinks) out.push({ id: 'thinking', name: 'thinking', calc: product(b.thinkingTokens, b.price.output), amount: usd(b.thinking), data: money(b.thinkingTokens, b.price.output), hidden: true });
    out.push({ id: 'output', name: 'output', calc: product(s.output, b.price.output), amount: usd(b.output), data: money(s.output, b.price.output) });
    if (b.cachedTokens) {
      const saved = b.cachedTokens * (b.price.input - b.price.cacheRead) / MILLION;
      out.push({ id: 'cached', name: 'cached input', calc: `${whole(b.cachedTokens)} at ${listPrice(b.price.cacheRead)}, not ${listPrice(b.price.input)}`, amount: `−${usd(saved)}`, data: { tokens: b.cachedTokens, pricePerMillion: b.price.cacheRead, usdSaved: tidy(saved) } });
    }
    if (s.batch) out.push({ id: 'batch', name: 'batch', calc: `half of ${usd(b.list)}`, amount: `−${usd(b.list - b.usd)}`, data: { usdSaved: tidy(b.list - b.usd) } });
    return out;
  };
  const lines1 = linesOf(first);
  const linesN = linesOf(last);
  const dataOf = (lines) => Object.fromEntries(lines.map((l) => [`${l.name} line`, l.data]));

  /* Layout: the request on the left and the receipt on the right; on a narrow player the receipt goes below. */
  const LEFT = 340;
  const leftW = (api) => (api.narrow ? 358 : LEFT);
  const leftH = thinks ? 312 : 234;
  const receiptAt = (api, below) => (api.narrow ? { x: 1, y: below, w: 358 } : { x: 400, y: 2, w: 318 });

  const receipt = (api, lines, { on, total, title, below = leftH + 18 }) => {
    const { x, y, w } = receiptAt(api, below);
    const height = 34 + lines.length * ROW + (total ? (s.fx ? 60 : 38) : 0) + 8;
    api.box('receipt', x, y, w, height, '', { k: null });
    api.text('receipt-title', x + 14, y + 23, title, { muted: true });
    lines.forEach((l, i) => {
      const top = y + 34 + i * ROW;
      const g = api.g({ 'data-id': `line-${l.id}`, 'data-k': `${l.name} line` });
      const add = (n) => g.append(n);
      // The rect makes the whole line a target for the inspector, not only its letters.
      add(api.h('rect', { x: x + 6, y: top + 1, width: w - 12, height: ROW - 4, rx: 6, ...(l.hidden ? { class: 'fb bill-dash' } : { fill: 'transparent' }) }));
      add(api.text(null, x + 14, top + 18, l.name, { on: on === l.id, muted: l.hidden }));
      add(api.text(null, x + w - 14, top + 18, l.amount, { anchor: 'end', on: on === l.id, muted: l.hidden }));
      add(api.text(null, x + 14, top + 36, l.calc, { muted: true, size: 14 }));
    });
    if (total) {
      const top = y + 38 + lines.length * ROW;
      api.h('path', { 'data-id': 'rule', class: 'fa', d: `M ${x + 14} ${top} H ${x + w - 14}` });
      const g = api.g({ 'data-id': 'total', 'data-k': 'total' });
      g.append(api.h('rect', { x: x + 6, y: top + 4, width: w - 12, height: s.fx ? 46 : 26, fill: 'transparent' }), api.text(null, x + 14, top + 23, 'total', { on: on === 'total' }), api.text(null, x + w - 14, top + 23, usd(total), { anchor: 'end', on: on === 'total' }));
      if (s.fx) g.append(api.text(null, x + w - 14, top + 44, inr(total * s.fx), { anchor: 'end', muted: true }));
    }
  };

  /** A box with a name, a count and up to twelve token chips. `stream` makes the chips appear one after another. */
  const block = (api, id, y, name, tokens, { k = id, on, dashed, stream, delay = 0 } = {}) => {
    const w = leftW(api);
    const g = api.box(id, 1, y, w - 2, 68, '', { k, on, cls: dashed ? 'bill-dash' : '' });
    g.append(api.text(null, 14, y + 23, name, { muted: dashed }), api.text(null, w - 14, y + 23, count(tokens, 'token'), { anchor: 'end', muted: true }));
    const shown = Math.min(CHIPS, tokens);
    for (let i = 0; i < shown; i++) {
      g.append(api.h('rect', { x: 14 + i * 24, y: y + 36, width: 19, height: 20, rx: 4, class: `bill-chip${dashed ? ' think' : ''}${stream ? ' bill-stream' : ''}`, style: stream ? `animation-delay:${delay + i * 90}ms` : null }));
    }
    if (tokens > shown) {
      const more = api.text(null, 14 + shown * 24 + 2, y + 52, '…', { muted: true, cls: stream ? 'bill-stream' : '' });
      if (stream) more.style.animationDelay = `${delay + shown * 90}ms`;
      g.append(more);
    }
    return delay + shown * 90;
  };
  const request = (api, on) => {
    block(api, 'request', 1, 'your request', s.input, { on });
  };
  const modelBox = (api, on) => {
    const mid = leftW(api) / 2;
    api.arrow('to-model', mid, 72, mid, 94, {});
    api.box('model', mid - 100, 97, 200, 40, model.label, { k: null, on });
  };
  const reply = (api, stream) => {
    const mid = leftW(api) / 2;
    api.arrow('from-model', mid, 140, mid, 162, {});
    let y = 165;
    let delay = 450;
    if (thinks) { delay = block(api, 'thinking', y, 'thinking, not shown', first.thinkingTokens, { dashed: true, stream, delay }); y += 76; }
    block(api, 'reply', y, 'the reply', s.output, { stream, delay });
  };
  const requestData = { inputTokens: s.input, from: FROM[s.inputFrom] || FROM.typed };

  const boxData = { request: requestData, reply: { outputTokens: s.output }, ...(thinks ? { thinking: { reasoningTokens: first.thinkingTokens, shown: false } } : {}) };

  const inUsd = s.input * first.price.input / MILLION;
  const gap = s.input * first.price.input - s.output * first.price.output;
  const bigger = Math.abs(gap) < 1e-9 ? 'The same' : gap > 0 ? 'Input' : 'Output';
  const times = String(Number((first.price.output / first.price.input).toFixed(2)));
  const against = `${whole(s.input)} × 1 against ${whole(s.output)} × ${times}`;
  const long = last.price.long && !first.price.long ? ` Turn ${N} passes ${whole(model.longOver)} input tokens, so higher prices apply to it.` : '';

  const steps = [
    {
      caption: 'You send a request.',
      why: `To you it is text. ${s.chat.on ? `This is turn 1 of the chat in the calculator. Turn ${N} comes later.` : 'The model will not read it as words or letters.'}`,
      data: { request: requestData },
      render: (layer, api) => { api.box('request', 1, 1, leftW(api) - 2, 68, 'your request', { on: true }); },
    },
    {
      caption: `It is counted in tokens: ${whole(s.input)} of them.`,
      why: 'The model\'s own tokenizer decides the count. Words and characters are not billed.',
      data: { request: requestData },
      render: (layer, api) => request(api, true),
    },
    {
      caption: `Input: ${product(s.input, first.price.input)} = ${usd(inUsd)}.`,
      why: `${model.label} charges ${listPrice(first.price.input)} for a million input tokens.`,
      data: { request: requestData, 'input line': lines1[0].data },
      render: (layer, api) => {
        request(api);
        modelBox(api);
        if (!api.narrow) api.arrow('to-line', LEFT + 4, 35, 394, 54, { on: true });
        receipt(api, lines1.slice(0, 1), { on: 'input', title: 'receipt' });
      },
    },
    {
      ask: {
        q: `Output costs ${times} times as much per token as input here. The reply will be ${count(s.output, 'token')}${thinks ? ', not counting any thinking' : ''}. Which line of the bill will be bigger?`,
        choices: ['Input', 'Output', 'The same'],
        accept: [bigger],
        reveal: bigger === 'The same' ? `${against}: the same, ${usd(inUsd)} each.`
          : `${against}: ${bigger.toLowerCase()}, ${bigger === 'Input' ? `${usd(inUsd)} against ${usd(first.output)}` : `${usd(first.output)} against ${usd(inUsd)}`}.`,
      },
      caption: `The model writes ${count(s.output, 'token')}, one at a time. Output: ${product(s.output, first.price.output)} = ${usd(first.output)}.`,
      why: thinks ? `Before that it wrote ${count(first.thinkingTokens, 'token')} of thinking, for ${usd(first.thinking)}. You are not shown these tokens. They are billed as output.`
        : 'Everything the model writes is billed at the output price.',
      data: { ...boxData, ...dataOf(lines1.slice(0, thinks ? 3 : 2)) },
      render: (layer, api) => {
        request(api);
        modelBox(api, true);
        reply(api, true);
        receipt(api, lines1.slice(0, thinks ? 3 : 2), { on: 'output', title: 'receipt' });
      },
    },
    {
      caption: `One request: ${usd(first.usd)}${rupees(first.usd)}.`,
      why: s.perDay ? `At ${count(s.perDay, 'request')} a day that is ${usd(first.usd * s.perDay * DAYS)} in a ${DAYS}-day month.` : 'Add the lines, and that is the whole bill.',
      data: { ...boxData, ...dataOf(lines1), total: paid(first.usd) },
      render: (layer, api) => {
        request(api);
        modelBox(api);
        reply(api);
        receipt(api, lines1, { on: 'total', total: first.usd, title: 'receipt' });
      },
    },
  ];

  /* The same request, later in a chat. */
  const earlier = Array.from({ length: N - 1 }, (_, i) => i + 1);
  const drawn = earlier.slice(-SHOWN_TURNS);
  const skipped = earlier.length - drawn.length;
  const again = (N - 1) * (s.input + s.output);
  steps.push({
    ask: {
      q: `Now the same request is turn ${N} of a chat. Every message is ${count(s.input, 'token')} and every reply ${whole(s.output)}. How many input tokens are sent on turn ${N}?`,
      kind: 'number',
      accept: last.inputTokens,
      reveal: `${N} messages and the ${N === 2 ? '1 reply' : `${N - 1} replies`} so far: ${N} × ${whole(s.input)} + ${N - 1} × ${whole(s.output)} = ${whole(last.inputTokens)}.`,
    },
    caption: 'The model keeps nothing, so the app sends all of it again.',
    why: `Only ${count(s.input, 'token')} of this input ${s.input === 1 ? 'is' : 'are'} new. The other ${whole(again)} were sent or written before.`,
    data: Object.fromEntries([
      ...drawn.flatMap((t) => [[`message ${t}`, { turn: t, role: 'user', tokens: s.input }], [`reply ${t}`, { turn: t, role: 'assistant', tokens: s.output }]]),
      ...(skipped ? [['earlier turns', { turns: skipped, tokens: skipped * (s.input + s.output) }]] : []),
      ['request', { turn: N, role: 'user', tokens: s.input }],
      ['input sum', { inputTokens: last.inputTokens, new: s.input, sentAgain: again }],
    ]),
    render: (layer, api) => {
      const w = leftW(api);
      const half = (w - 8) / 2;
      let y = 1;
      if (skipped) { api.box('skipped', 1, y, w - 2, 34, `${skipped} earlier ${skipped === 1 ? 'turn' : 'turns'} · ${compact(skipped * (s.input + s.output))}`, { k: 'earlier turns' }); y += 40; }
      for (const t of drawn) {
        api.box(`m${t}`, 1, y, half, 34, `message ${t} · ${compact(s.input)}`, { k: `message ${t}` });
        api.box(`r${t}`, half + 7, y, half, 34, `reply ${t} · ${compact(s.output)}`, { k: `reply ${t}` });
        y += 40;
      }
      api.box('request', 1, y, w - 2, 40, `new message · ${compact(s.input)}`, { on: true });
      y += 40;
      const sum = api.narrow ? { x: 1, y: y + 34, w: 358 } : { x: 440, y: y / 2 - 45, w: 278 };
      if (api.narrow) api.arrow('to-sum', 180, y + 4, 180, y + 30, { on: true });
      else api.arrow('to-sum', LEFT + 6, y / 2, 434, y / 2, { on: true });
      api.box('sum', sum.x, sum.y, sum.w, 90, `input of turn ${N}\n${count(last.inputTokens, 'token')}\n${whole(again)} sent again`, { k: 'input sum' });
    },
  });

  const turns = Array.from({ length: N }, (_, i) => inputAt(s, i + 1));
  const ratio = first.usd ? last.usd / first.usd : null;
  steps.push({
    caption: ratio == null ? 'No tokens, no bill.' : `Turn ${N} costs ${ratio.toFixed(ratio < 1.1 ? 2 : 1)} times turn 1.`,
    why: `Input grew from ${whole(turns[0])} to ${count(turns.at(-1), 'token')}. The message you typed did not get longer.${long}`,
    data: { ...dataOf(linesN), total: paid(last.usd),
      ...Object.fromEntries(turns.map((n, i) => [`turn ${i + 1}`, { inputTokens: n, new: s.input, sentAgain: n - s.input }])) },
    render: (layer, api) => {
      const w = leftW(api);
      const base = 196;
      const tall = 140;
      const slot = w / N;
      const bw = Math.min(46, slot * 0.72);
      const top = turns.at(-1) || 1;
      turns.forEach((n, i) => {
        const x = slot * i + (slot - bw) / 2;
        const high = tall * n / top;
        const fresh = tall * s.input / top;
        const g = api.g({ 'data-id': `bar${i + 1}`, 'data-k': `turn ${i + 1}` });
        g.append(api.h('rect', { x, y: base - high + fresh, width: bw, height: high - fresh, class: 'bill-old' }),
          api.h('rect', { x, y: base - high, width: bw, height: fresh, class: 'bill-new' }));
        const mid = x + bw / 2;
        // Up to five turns: a number on every bar. More: only the first and last turn, below the bars, where nothing collides.
        if (N <= 5) g.append(api.text(null, mid, base - high - 8, compact(n), { anchor: 'middle' }), api.text(null, mid, base + 20, api.narrow ? String(i + 1) : `turn ${i + 1}`, { anchor: 'middle', muted: true }));
        else if (i === 0) g.append(api.text(null, 1, base + 20, `turn 1: ${compact(n)}`, { muted: true }));
        else if (i === N - 1) g.append(api.text(null, w - 1, base + 20, `turn ${N}: ${compact(n)}`, { anchor: 'end' }));
      });
      api.text('bars-title', 1, 18, 'input tokens, turn by turn', { muted: true });
      api.hand(1, base + 50, 'bright slice = the new message', { id: 'bars-note' });
      receipt(api, linesN, { on: 'total', total: last.usd, title: `receipt, turn ${N}`, below: base + 70 });
    },
  });
  return { steps };
}

window.LA.flows.register('bill', billFlow);
