// Embeddings lesson: the <embed-map> box and the flow "embed-search".
// Every vector comes from the local embedding model, one sentence per call; the map, the table and the search are computed from them.
// Nothing downloads until the reader presses Load.
import { localModel } from '../js/local-model.js';
import { normalise } from '../js/components/predict-q.js';

const KIND = 'embed';
const MIN_ROWS = 2;
const MAX_ROWS = 12;
const EDIT_MS = 400;

const minus = (s) => (Number(s) === 0 ? s.replace('-', '') : s.replace('-', '−'));
const two = (x) => minus(x.toFixed(2));
const three = (x) => minus(x.toFixed(3));
const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
const MB = (n) => (n / 1e6).toFixed(1);

/* ---------- the map: classical multidimensional scaling ---------- */

/** The strongest direction of a symmetric matrix, by power iteration from a fixed start. */
function topDirection(B) {
  const n = B.length;
  let v = Array.from({ length: n }, (_, i) => 1 + i / n);
  let value = 0;
  for (let round = 0; round < 500; round++) {
    const w = B.map((row) => row.reduce((s, x, j) => s + x * v[j], 0));
    value = Math.hypot(...w);
    if (value < 1e-9) return { value: 0, v: v.map(() => 0) };
    v = w.map((x) => x / value);
  }
  return { value, v };
}

/** Flat positions from a table of cosines, and the share of the spread that they keep. */
export function flatten(C) {
  const n = C.length;
  const mean = C.map((row) => row.reduce((s, x) => s + x, 0) / n);
  const all = mean.reduce((s, x) => s + x, 0) / n;
  let B = C.map((row, i) => row.map((x, j) => x - mean[i] - mean[j] + all));
  const trace = B.reduce((s, row, i) => s + row[i], 0);
  const values = [];
  const axes = [0, 1].map(() => {
    const { value, v } = topDirection(B);
    values.push(value);
    B = B.map((row, i) => row.map((x, j) => x - value * v[i] * v[j]));
    const size = Math.sqrt(value) * (v[0] < 0 ? -1 : 1); // sentence 1 is always right of and above the middle
    return v.map((x) => x * size);
  });
  return { points: axes[0].map((x, i) => [x, axes[1][i]]), kept: trace > 1e-9 ? Math.min(1, (values[0] + values[1]) / trace) : 1, values, trace };
}

/* ---------- <embed-map> ---------- */

const CSS = `
.part > embed-map { max-width: var(--wide); clear: right; }
embed-map { display: block; margin: 0 0 1.75rem; padding: var(--box); border: 1px solid var(--line); border-radius: 14px; background: var(--surface); container-type: inline-size; }
embed-map p { margin: 0; }
embed-map [hidden] { display: none !important; }
embed-map .em-grid h4 { margin: 0 0 .5rem; font-size: 1rem; line-height: 1.4; }
embed-map .em-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
embed-map .em-error { color: var(--bad); font-size: .9375rem; line-height: 1.5; }
embed-map :is(.em-error, .em-status):empty { display: none; }
embed-map .em-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1.5rem; }
embed-map .em-grid > * { min-width: 0; }
embed-map .em-rows { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; }
embed-map .em-row { display: grid; grid-template-columns: 2rem minmax(0, 1fr) 2.5rem; align-items: center; margin: 0; border-radius: 8px; }
embed-map .em-row button { min-height: 2.5rem; margin: 0; padding: 0; border: 0; border-radius: 8px; background: none; color: var(--muted); font: inherit; font-size: .9375rem; font-variant-numeric: tabular-nums; cursor: pointer; }
embed-map .em-row button:hover:not(:disabled) { color: var(--text); }
embed-map .em-row button:disabled { opacity: .4; cursor: not-allowed; }
embed-map .em-row input { box-sizing: border-box; width: 100%; min-width: 0; min-height: 2.5rem; margin: 0; padding: .35rem .65rem; font-size: .9375rem; text-overflow: ellipsis; }
embed-map .em-row.is-on .em-num { color: var(--accent); font-weight: 650; }
embed-map .em-row.is-on input { border-color: var(--accent); }
embed-map .em-actions { display: flex; flex-wrap: wrap; gap: .6rem; margin-top: .9rem; }
embed-map .em-limit { margin-top: .6rem; }
embed-map .em-load { display: grid; gap: .85rem; align-content: center; justify-items: start; }
embed-map .em-progress { display: grid; gap: .5rem; width: 100%; max-width: 26rem; }
embed-map .em-meter { height: 6px; overflow: hidden; border-radius: 3px; background: var(--line); }
embed-map .em-meter i { display: block; width: 0; height: 100%; background: var(--text); }
embed-map .em-map svg { display: block; width: 100%; height: auto; border: 1px solid var(--line); border-radius: 10px; background: var(--bg); }
embed-map .em-kept { margin-top: .6rem; }
embed-map .em-map text { stroke: var(--bg); stroke-width: 3px; stroke-linejoin: round; paint-order: stroke; fill: var(--text); font: 400 14px var(--sans); font-variant-numeric: tabular-nums; }
embed-map .em-map .em-lead { stroke: var(--control); stroke-width: 1; }
embed-map .em-map .em-link { stroke: var(--accent); stroke-width: 1.5; }
embed-map .em-map .em-dot { fill: var(--muted); }
embed-map .em-map .em-hit { fill: transparent; }
embed-map .em-map g[role=button] { cursor: pointer; }
embed-map .em-map g[role=button]:hover .em-hit { fill: #232326; }
embed-map .em-map g[role=button]:focus { outline: none; }
embed-map .em-map g[role=button]:focus-visible .em-hit { stroke: var(--text); stroke-width: 2; }
embed-map .em-map .is-on .em-dot, embed-map .em-map .is-on text, embed-map .em-map .em-score { fill: var(--accent); }
embed-map .em-map .is-on text { font-weight: 650; }
embed-map .em-map .is-far text { fill: var(--muted); }
embed-map .em-bars { display: grid; gap: .3rem; margin: 0; padding: 0; list-style: none; }
embed-map .em-bars li { display: grid; grid-template-columns: 1.4rem minmax(0, 1fr) 5.5rem 2.8rem; gap: .6rem; align-items: center; min-height: 1.75rem; margin: 0; font-size: .9375rem; line-height: 1.35; font-variant-numeric: tabular-nums; }
embed-map .em-bars .n { color: var(--muted); text-align: right; }
embed-map .em-bars .s { text-align: right; }
embed-map .em-bars .t { overflow-wrap: anywhere; }
embed-map .em-bar { height: 8px; overflow: hidden; border-radius: 3px; background: #29292c; }
embed-map .em-bar i { display: block; height: 100%; border-radius: 3px; background: #85827b; }
embed-map .em-bars li:first-child .em-bar i { background: #c9c5bb; }
embed-map .em-near .em-of { margin-bottom: .6rem; }
embed-map .table-wrap { margin: 0 0 .6rem; }
embed-map table { width: auto; font-size: .8125rem; line-height: 1.3; border-collapse: separate; border-spacing: 2px; }
embed-map :is(th, td) { min-width: 2.1rem; padding: .45rem .1rem; border: 0; border-radius: 4px; text-align: center; vertical-align: middle; white-space: nowrap; }
embed-map tbody th { position: sticky; left: 0; min-width: 1.6rem; background: var(--surface); }
embed-map td.same { color: var(--muted); }
embed-map td.best { font-weight: 700; }
embed-map td.top { outline: 2px solid var(--accent); outline-offset: -2px; }
embed-map th.is-on { color: var(--accent); }
embed-map .em-search { padding-top: 1.25rem; border-top: 1px solid var(--line); }
embed-map .em-search label { display: block; margin-bottom: .5rem; font-weight: 600; }
embed-map .em-ask { display: flex; flex-wrap: wrap; gap: .6rem; max-width: 40rem; }
embed-map .em-ask input { flex: 1 1 14rem; box-sizing: border-box; min-width: 0; min-height: 2.75rem; margin: 0; }
embed-map .em-ask .btn { min-height: 2.75rem; }
embed-map .em-found { max-width: 40rem; margin-top: 1rem; }
embed-map .em-found .em-status { margin-top: .75rem; }
@container (min-width: 820px) {
  embed-map .em-grid.is-ready { grid-template-columns: minmax(0, 23.5rem) minmax(0, 1fr); column-gap: 1.5rem; }
  embed-map .em-grid.is-ready > .em-map { grid-area: 1 / 2; }
  embed-map .em-grid.is-ready > .em-near { grid-area: 2 / 1; }
  embed-map .em-grid.is-ready > .em-table { grid-area: 2 / 2; }
  embed-map .em-grid.is-ready > .em-search { grid-column: 1 / -1; }
}
@container (max-width: 480px) {
  embed-map .em-row { grid-template-columns: 1.75rem minmax(0, 1fr) 2.75rem; }
  embed-map .em-row :is(button, input) { min-height: 2.75rem; }
  embed-map .em-actions .btn, embed-map .em-load .btn, embed-map .em-ask .btn { width: 100%; }
  embed-map .em-bars li { grid-template-columns: 1.3rem minmax(0, 1fr) 3.5rem 2.6rem; gap: .5rem; }
}`;
if (!document.getElementById('embed-map-css')) {
  const style = document.createElement('style');
  style.id = 'embed-map-css';
  style.textContent = CSS;
  document.head.append(style);
}

const fill = (n, attrs, kids) => {
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
const h = (tag, attrs = {}, ...kids) => fill(document.createElement(tag), attrs, kids);
const s = (tag, attrs = {}, ...kids) => fill(document.createElementNS('http://www.w3.org/2000/svg', tag), attrs, kids);

const ruler = document.createElement('canvas').getContext('2d');
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif";
const widthOf = (str, size, face = SANS) => { ruler.font = `${size}px ${face}`; return ruler.measureText(str).width; };
const segmenter = globalThis.Intl?.Segmenter ? new Intl.Segmenter() : null; // so that a cut never splits a Hindi letter from its vowel sign
const letters = (str) => (segmenter ? Array.from(segmenter.segment(str), (x) => x.segment) : Array.from(str));
function fitText(str, w, size) {
  if (widthOf(str, size) <= w) return str;
  const c = letters(str);
  while (c.length > 1 && widthOf(`${c.join('').trimEnd()}…`, size) > w) c.pop();
  return `${c.join('').trimEnd()}…`;
}

class EmbedMap extends HTMLElement {
  connectedCallback() {
    this.watch ||= new ResizeObserver(() => {
      const narrow = this.mapBox.clientWidth > 0 && this.mapBox.clientWidth < 440;
      if (this.now && narrow !== this.narrow) this.drawMap();
    });
    if (!this.list) this.build();
    this.watch.observe(this.mapBox);
    if (localModel.isReady(KIND) && !this.loaded) this.load();
    if (!this.result) for (const p of this.players()) p.hidden = true; // nothing to play before the first search
  }

  players() { return this.id ? document.querySelectorAll(`flow-player[input-from="#${window.CSS.escape(this.id)}"]`) : []; }

  disconnectedCallback() {
    this.watch.disconnect();
    clearTimeout(this.timer);
  }

  /** The text in the search box. The flow gets the whole search as the detail of `flow:input`. */
  get value() { return this.query ? this.query.value : this.getAttribute('query') ?? ''; }

  read(part, fallback) {
    try { return JSON.parse(this.querySelector(`script[data-part="${part}"]`)?.textContent ?? '') ?? fallback; } catch { return fallback; }
  }

  build() {
    const uid = `em-${Math.random().toString(36).slice(2, 8)}`;
    this.defaults = this.read('sentences', ['The cat sat down.', 'A kitten rested.']).map(String).slice(0, MAX_ROWS);
    this.extras = this.read('extras', {});
    this.known = new Map(); // text -> vector
    this.selected = null; // a row, not a number: rows can be removed
    // Typing here is not news for the flow player. Only a finished search is.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });

    this.list = h('ol', { class: 'em-rows', 'aria-label': 'Sentences' });
    this.addButton = h('button', { type: 'button', class: 'btn', onclick: () => this.addRow('', true) }, 'Add a sentence');
    this.extraButtons = Object.entries(this.extras).map(([label, texts]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => this.addExtras(texts) }, label);
      b.texts = texts;
      return b;
    });
    this.limit = h('p', { class: 'em-note em-limit', 'aria-live': 'polite', hidden: '' });

    this.loadButton = h('button', { type: 'button', class: 'btn primary', onclick: () => this.load() },
      `Load the embedding model (about ${localModel.info(KIND).sizeMB} MB, first visit only)`);
    this.meterBar = h('i');
    this.meter = h('div', { class: 'em-meter', role: 'progressbar', 'aria-label': 'Model download', 'aria-valuemin': 0, 'aria-valuemax': 100 }, this.meterBar);
    this.stage = h('p', { class: 'em-note' });
    this.progress = h('div', { class: 'em-progress', hidden: '' }, this.meter, this.stage);
    this.loadError = h('p', { class: 'em-error', role: 'alert' });
    this.loadPanel = h('div', { class: 'em-load' }, this.loadButton, this.progress, this.loadError,
      h('p', { class: 'em-note' }, 'It runs in your browser. Nothing you type is sent anywhere.'));

    this.nearBox = h('section', { class: 'em-near', hidden: '', 'aria-live': 'polite', 'aria-label': 'Nearest to this sentence' });
    this.picture = h('div');
    this.kept = h('p', { class: 'em-note em-kept', 'aria-live': 'polite' });
    this.mapBox = h('section', { class: 'em-map', hidden: '', 'aria-label': 'Map' }, h('h4', {}, 'Map'), this.picture, this.kept);
    this.tableHolder = h('div', { class: 'table-wrap', tabindex: 0, role: 'region', 'aria-label': 'Score of every pair of sentences' });
    this.tableNote = h('p', { class: 'em-note' });
    this.tableBox = h('section', { class: 'em-table', hidden: '', 'aria-label': 'Table' }, h('h4', {}, 'Every pair'), this.tableHolder, this.tableNote);

    this.query = h('input', { type: 'text', id: `${uid}-q`, maxlength: 200, autocomplete: 'off', value: this.getAttribute('query') ?? '' });
    this.searchButton = h('button', { type: 'submit', class: 'btn primary' }, 'Search');
    this.found = h('ol', { class: 'em-bars' });
    this.searchStatus = h('p', { class: 'em-note em-status', 'aria-live': 'polite' });
    this.searchError = h('p', { class: 'em-error', role: 'alert' });
    this.searchBox = h('section', { class: 'em-search', hidden: '', 'aria-label': 'Search' },
      h('form', { onsubmit: (e) => { e.preventDefault(); this.search(); } }, h('label', { for: this.query.id }, 'Search by meaning'),
        h('div', { class: 'em-ask' }, this.query, this.searchButton)),
      h('div', { class: 'em-found' }, this.found, this.searchStatus, this.searchError));

    this.error = h('p', { class: 'em-error', role: 'alert' });
    this.grid = h('div', { class: 'em-grid' },
      h('section', { 'aria-label': 'Your sentences' }, this.list,
        h('div', { class: 'em-actions' }, this.addButton, ...this.extraButtons, h('button', { type: 'button', class: 'btn ghost', onclick: () => this.reset() }, 'Reset')),
        this.limit, this.error),
      this.loadPanel, this.nearBox, this.mapBox, this.tableBox, this.searchBox);
    this.append(this.grid);
    this.fillRows(this.defaults);
    localModel.cached(KIND).then((yes) => { if (yes && !this.loading && !this.loaded) this.loadButton.textContent = 'Load the embedding model (already downloaded)'; });
  }

  /* ---------- the sentences ---------- */

  get rows() { return [...this.list.children]; }

  makeRow(text) {
    const row = h('li', { class: 'em-row' });
    row.num = h('button', { type: 'button', class: 'em-num', onclick: () => this.select(row) });
    row.box = h('input', { type: 'text', maxlength: 200, autocomplete: 'off', placeholder: 'Write a sentence', oninput: () => this.soon(), onfocus: () => this.select(row) });
    row.box.value = text;
    row.cut = h('button', { type: 'button', onclick: () => this.removeRow(row) }, '×');
    row.append(row.num, row.box, row.cut);
    return row;
  }

  fillRows(texts) {
    this.list.replaceChildren(...texts.map((t) => this.makeRow(t)));
    this.selected = null;
    this.number();
  }

  /** Numbers, labels and limits after any change to the list. */
  number() {
    const { rows } = this;
    rows.forEach((row, i) => {
      row.num.textContent = i + 1;
      row.num.setAttribute('aria-label', `Show the nearest to sentence ${i + 1}`);
      row.box.setAttribute('aria-label', `Sentence ${i + 1}`);
      row.cut.setAttribute('aria-label', `Remove sentence ${i + 1}`);
      row.cut.disabled = rows.length <= MIN_ROWS;
    });
    const room = MAX_ROWS - rows.length;
    const there = new Set(rows.map((r) => r.box.value.trim()));
    this.addButton.disabled = !room;
    let short = null; // a button that is off only because its sentences do not fit
    for (const b of this.extraButtons) {
      const missing = b.texts.filter((t) => !there.has(t)).length;
      b.disabled = !missing || missing > room;
      if (missing > room) short ||= { label: b.textContent, missing };
    }
    this.limit.hidden = room > 0 && !short;
    this.limit.textContent = room > 0 && short
      ? `“${short.label}” is off because it needs ${short.missing} free rows and ${room} is left: the map holds at most ${MAX_ROWS} sentences. Remove a sentence with ×, or press Reset.`
      : `The map holds at most ${MAX_ROWS} sentences. Remove one with × to add another.`;
  }

  addRow(text, focus) {
    if (this.rows.length >= MAX_ROWS) return;
    const row = this.makeRow(text);
    this.list.append(row);
    this.number();
    if (focus) row.box.focus();
  }

  addExtras(texts) {
    const there = new Set(this.rows.map((r) => r.box.value.trim()));
    for (const t of texts) if (!there.has(t)) this.addRow(t);
    this.soon(0);
  }

  removeRow(row) {
    if (this.rows.length <= MIN_ROWS) return;
    const next = row.nextElementSibling || row.previousElementSibling;
    if (this.selected === row) this.selected = null;
    row.remove();
    this.number();
    next.box.previousElementSibling.focus();
    this.soon(0);
  }

  reset() {
    this.query.value = this.getAttribute('query') ?? '';
    this.result = null;
    for (const p of this.players()) p.hidden = true; // the old animation was about the old search
    this.found.replaceChildren();
    this.searchStatus.textContent = '';
    this.searchError.textContent = '';
    this.fillRows(this.defaults);
    this.soon(0);
  }

  soon(wait = EDIT_MS) {
    this.number();
    clearTimeout(this.timer);
    if (this.loaded) this.timer = setTimeout(() => this.refresh(), wait);
  }

  /* ---------- the model ---------- */

  async load() {
    if (this.loading || this.loaded) return;
    this.loading = true;
    const hadFocus = this.loadPanel.contains(document.activeElement);
    this.loadError.textContent = '';
    this.loadButton.disabled = true;
    this.progress.hidden = false;
    try {
      await localModel.load(KIND, { onProgress: (p) => this.showProgress(p) });
      this.loaded = true;
      if (!(await this.refresh())) { this.loaded = false; throw new Error(this.error.textContent); }
      this.loadPanel.hidden = true;
      if (hadFocus) this.rows[0].num.focus({ preventScroll: true }); // the button is gone; keep keyboard readers here
    } catch (e) {
      this.error.textContent = '';
      this.loadError.textContent = e.message;
      this.loadButton.disabled = false;
      this.loadButton.textContent = 'Load the embedding model again';
      this.progress.hidden = true;
      if (hadFocus) this.loadButton.focus({ preventScroll: true });
    } finally { this.loading = false; }
  }

  showProgress({ status, loaded, total, fraction, cached }) {
    this.meterBar.style.width = `${fraction * 100}%`;
    this.meter.setAttribute('aria-valuenow', Math.round(fraction * 100));
    this.stage.textContent = status === 'downloading'
      ? `${cached ? 'Reading from this browser’s cache' : 'Downloading'}: ${MB(loaded)} of ${MB(total)} MB`
      : 'Starting the model…';
  }

  /** One text, one call, kept by its exact text. */
  async vector(text) {
    if (!this.known.has(text)) this.known.set(text, (await localModel.embed([text]))[0]);
    return this.known.get(text);
  }

  /** Embed what is new, then redraw everything. False when it failed. */
  async refresh() {
    const turn = (this.turn = (this.turn || 0) + 1);
    const used = this.rows.map((row, i) => ({ row, n: i + 1, text: row.box.value.trim() })).filter((x) => x.text);
    try {
      for (const x of used) {
        x.vector = await this.vector(x.text);
        if (turn !== this.turn) return true; // a newer edit is on its way
      }
    } catch (e) {
      this.error.textContent = e.message;
      return false;
    }
    if (used.length < MIN_ROWS) { this.error.textContent = 'Write at least two sentences, so that there is a pair to compare.'; return true; }
    this.error.textContent = '';
    const table = used.map((a) => used.map((b) => localModel.cosine(a.vector, b.vector)));
    this.now = { used, table, ...flatten(table) };
    this.grid.classList.add('is-ready');
    for (const box of [this.nearBox, this.mapBox, this.tableBox, this.searchBox]) box.hidden = false;
    this.draw();
    if (this.result) this.showResult(this.result.query, this.result.queryVector); // the old scores are about the old sentences
    return true;
  }

  /* ---------- drawing ---------- */

  select(row) {
    if (this.selected === row) return;
    this.selected = row;
    if (this.now) this.draw(); else this.mark();
  }

  mark() { for (const row of this.rows) row.classList.toggle('is-on', !!this.now && row === this.selected); }

  draw() {
    this.at = this.now.used.findIndex((x) => x.row === this.selected);
    this.mark();
    this.drawNear();
    this.drawMap();
    this.drawTable();
  }

  /** The other sentences by score against sentence `i`, best first. */
  others(i) {
    const { used, table } = this.now;
    return used.map((x, j) => ({ ...x, j, score: table[i][j] })).filter((x) => x.j !== i).sort((a, b) => b.score - a.score || a.j - b.j);
  }

  bars(items) {
    return items.map(({ n, text, score }) => h('li', {}, h('span', { class: 'n' }, n), h('span', { class: 't', dir: 'auto' }, text),
      h('span', { class: 'em-bar', 'aria-hidden': 'true' }, h('i', { style: `width:${Math.max(0, score) * 100}%` })), h('span', { class: 's' }, two(score))));
  }

  drawNear() {
    const x = this.now.used[this.at];
    this.nearBox.replaceChildren(h('h4', {}, 'Nearest to this sentence'), ...(x
      ? [h('p', { class: 'em-note em-of', dir: 'auto' }, `${x.n}. ${x.text}`), h('ol', { class: 'em-bars' }, ...this.bars(this.others(this.at)))]
      : [h('p', { class: 'em-note' }, 'Click a sentence or a point on the map.')]));
  }

  drawMap() {
    const { used, points, kept } = this.now;
    const back = this.picture.contains(document.activeElement) ? document.activeElement.dataset.n : null;
    this.narrow = this.mapBox.clientWidth > 0 && this.mapBox.clientWidth < 440;
    const [W, H, side, size] = this.narrow ? [330, 350, 132, 13] : [540, 470, 240, 14];
    const pad = 26;
    const span = (k) => [Math.min(...points.map((p) => p[k])), Math.max(...points.map((p) => p[k]))];
    const [x0, x1] = span(0);
    const [y0, y1] = span(1);
    const scale = Math.min((W - 2 * pad) / Math.max(x1 - x0, 0.1), (H - 2 * pad) / Math.max(y1 - y0, 0.1)); // the same on both axes
    const spots = points.map(([x, y]) => [W / 2 + (x - (x0 + x1) / 2) * scale, H / 2 - (y - (y0 + y1) / 2) * scale]);

    /* Dots stay where the numbers put them. Labels move until none covers another or a dot. */
    const tall = 20;
    const taken = spots.map(([x, y]) => [x - 6, y - 6, x + 6, y + 6]);
    const hits = (a) => taken.reduce((sum, b) => sum + Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), 0);
    const near = this.at < 0 ? [] : this.others(this.at).slice(0, 3);
    const labels = [];
    for (const i of spots.map((_, k) => k).sort((a, b) => spots[a][1] - spots[b][1] || a - b)) {
      const [x, y] = spots[i];
      const text = `${used[i].n}  ${fitText(used[i].text, side - (this.narrow ? 40 : 62), size)}`;
      const w = widthOf(text, size) * 1.06 + 46; // room for a score, so that labels do not jump when one appears
      let best = null;
      for (let step = 0; step < 17; step++) {
        const dy = (step % 2 ? -1 : 1) * Math.ceil(step / 2) * 10;
        for (const right of x < W / 2 ? [true, false] : [false, true]) {
          const gap = dy ? 16 : 10;
          const left = Math.min(W - w - 2, Math.max(2, right ? x + gap : x - gap - w));
          const top = Math.min(H - tall - 2, Math.max(2, y + dy - tall / 2));
          const box = [left, top, left + w, top + tall];
          const cost = hits(box) * 100 + Math.abs(dy) + (right === x < W / 2 ? 0 : 25);
          if (!best || cost < best.cost) best = { cost, box, right };
        }
      }
      taken.push(best.box);
      labels[i] = { ...best, text };
    }

    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': `Map of ${plural(used.length, 'sentence')}. Points that are close have similar numbers.` });
    for (const { j } of near) svg.append(s('line', { class: 'em-link', x1: spots[this.at][0], y1: spots[this.at][1], x2: spots[j][0], y2: spots[j][1] }));
    const nodes = used.map((x, i) => {
      const [cx, cy] = spots[i];
      const { box, right, text } = labels[i];
      const score = near.find((o) => o.j === i)?.score;
      const middle = (box[1] + box[3]) / 2;
      const under = cx > box[0] && cx < box[2]; // the label sits above or below its dot
      const end = under ? [cx, cy < box[1] ? box[1] : box[3]] : [cx <= box[0] ? box[0] : box[2], middle];
      const label = s('text', { x: right ? box[0] + 5 : box[2] - 5, y: middle + size * 0.35, 'text-anchor': right ? 'start' : 'end', style: `font-size:${size}px` }, text);
      if (score != null) label.append(s('tspan', { class: 'em-score', dx: 7 }, two(score)));
      const pick = () => this.select(x.row);
      return s('g', {
        role: 'button', tabindex: 0, 'data-n': x.n, class: i === this.at ? 'is-on' : near.length && score == null ? 'is-far' : null,
        'aria-pressed': String(i === this.at), 'aria-label': `Sentence ${x.n}: ${x.text}${score == null ? '' : `, score ${two(score)}`}`,
        onclick: pick, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } },
      }, s('rect', { class: 'em-hit', x: box[0], y: box[1], width: box[2] - box[0], height: tall, rx: 5 }),
      ...(Math.abs(middle - cy) > 3 ? [s('line', { class: 'em-lead', x1: cx, y1: cy, x2: end[0], y2: end[1] })] : []),
      s('circle', { class: 'em-dot', cx, cy, r: 5 }), label);
    });
    svg.append(...nodes);
    this.picture.replaceChildren(svg);
    if (back != null) nodes.find((g) => g.dataset.n === back)?.focus({ preventScroll: true });
    this.kept.textContent = `This map keeps ${Math.round(kept * 100)}% of the spread. Trust the table.`;
  }

  drawTable() {
    const { used, table } = this.now;
    let top = [0, 1];
    table.forEach((row, i) => row.forEach((v, j) => { if (j > i && v > table[top[0]][top[1]]) top = [i, j]; }));
    const head = (x, i, scope) => h('th', { scope, title: x.text, class: i === this.at ? 'is-on' : null }, x.n);
    const cell = (v, i, j) => {
      if (i === j) return h('td', { class: 'same' }, two(v));
      const best = table[i].every((o, k) => k === i || o <= v);
      return h('td', {
        class: [best && 'best', (i === top[0] && j === top[1]) || (i === top[1] && j === top[0]) ? 'top' : ''].filter(Boolean).join(' ') || null,
        style: `background:rgb(235 232 225 / ${(Math.max(0, v) * 0.32).toFixed(3)})`,
      }, two(v));
    };
    this.tableHolder.replaceChildren(h('table', {},
      h('thead', {}, h('tr', {}, h('td', {}), ...used.map((x, i) => head(x, i, 'col')))),
      h('tbody', {}, ...table.map((row, i) => h('tr', {}, head(used[i], i, 'row'), ...row.map((v, j) => cell(v, i, j)))))));
    this.tableNote.textContent = `Numbers are the sentence numbers. Outlined: the closest pair, ${used[top[0]].n} and ${used[top[1]].n} (${two(table[top[0]][top[1]])}). Bold: the best in each row.`;
  }

  /* ---------- search ---------- */

  async search() {
    if (this.searching) return;
    const query = this.query.value.trim();
    this.searchError.textContent = '';
    if (!query) { this.searchError.textContent = 'Write a question first.'; return; }
    this.searching = true;
    try {
      clearTimeout(this.timer); // an edit from a moment ago counts
      const queryVector = await this.vector(query);
      this.result = null;
      if (!(await this.refresh()) || this.error.textContent) { this.searchError.textContent = this.error.textContent; return; }
      this.showResult(query, queryVector);
      this.searchStatus.textContent = 'Play the animation below to see where each score came from.';
      for (const p of this.players()) {
        p.hidden = false;
        setTimeout(() => { if (p.isConnected && p.flow) p.restart(); }, 260); // just after the player has read the new search
      }
    } catch (e) { this.searchError.textContent = e.message; } finally { this.searching = false; }
  }

  showResult(query, queryVector) {
    this.result = { query, queryVector };
    const { used } = this.now;
    const scored = used.map((x) => ({ ...x, score: localModel.cosine(queryVector, x.vector) })).sort((a, b) => b.score - a.score || a.n - b.n);
    this.found.replaceChildren(...this.bars(scored));
    this.dispatchEvent(new CustomEvent('flow:input', { bubbles: true, detail: { query, queryVector, sentences: used.map((x) => x.text), vectors: used.map((x) => x.vector), numbers: used.map((x) => x.n) } }));
  }
}
if (!customElements.get('embed-map')) customElements.define('embed-map', EmbedMap);

/* ---------- flow: embed-search ---------- */

const CODE = `def search(query, docs, k=3):
    q = embed(query)
    scored = []
    for d in docs:
        score = dot(q, vec[d])
        scored.append((score, d))
    scored.sort(reverse=True)
    return scored[:k]`;
const TEXT = 17; // the largest size the player gives plain text
const MONO = 15;

function searchFlow(input) {
  if (!input?.queryVector) throw new Error('Press Load the embedding model, then Search.');
  const { query, queryVector: q, sentences, vectors } = input;
  const size = q.length;
  const docs = sentences.map((text, i) => {
    let sum = 0;
    const running = {};
    vectors[i].forEach((x, k) => {
      sum += q[k] * x;
      if ((k + 1) % (size / 4) === 0) running[`after ${k + 1} products`] = Number(sum.toFixed(3));
    });
    return { i, n: input.numbers?.[i] ?? i + 1, text, v: vectors[i], score: sum, running };
  });
  const order = [...docs].sort((a, b) => b.score - a.score || a.i - b.i);
  const best = order[0];
  const k = Math.min(3, docs.length);

  /* Layout: wide puts each sentence on one line, narrow on two. */
  const layout = (narrow) => (narrow ? {
    query: [2, 2, 356, 36], model: [2, 64, 84, 52], vec: [112, 56, 246, 68], top: 134, row: 41, textW: 318,
    line1: 17, line2: 35, nums: 28, bar: 196, barW: 100, score: 352, mono: 14,
  } : {
    query: [2, 10, 282, 38], model: [318, 3, 76, 52], vec: [428, 3, 290, 52], top: 76, row: 32, textW: 350,
    line1: 21, line2: 21, nums: 392, bar: 566, barW: 88, score: 710, mono: MONO,
  });

  const drawHead = (api, L, { model, vec, on }) => {
    const [x, y, w, hh] = L.query;
    api.box('question', x, y, w, hh, fitText(query, w - 20, TEXT), { on: on === 'question', k: 'question' });
    if (model) {
      api.box('model', ...L.model, 'model', { k: null });
      if (api.narrow) api.arrow('in', L.model[0] + 38, y + hh + 3, L.model[0] + 38, L.model[1] - 3);
      else api.arrow('in', x + w + 4, y + hh / 2, L.model[0] - 4, y + hh / 2);
      const mid = L.model[1] + L.model[3] / 2;
      api.arrow('out', L.model[0] + L.model[2] + 3, mid, L.vec[0] - 3, mid);
    }
    if (vec) {
      const six = Array.from(q.slice(0, 6), three);
      api.box('vector', ...L.vec, `${six.slice(0, 3).join(' ')}\n${six.slice(3).join(' ')}${api.narrow ? '\n' : ' '}… ${size - 6} more`, { mono: true, size: L.mono, on: on === 'vector', k: 'question vector' });
    }
  };

  const drawRow = (api, L, d, place, { nums, scored, on, dim } = {}) => {
    const y = L.top + place * L.row;
    const g = api.g({ 'data-id': `d${d.i}`, 'data-k': `sentence ${d.n}`, style: dim ? 'opacity:.4' : null });
    g.append(
      api.h('rect', { x: 2, y: y + 1, width: api.W - 4, height: L.row - 2, rx: 8, class: on ? 'fb on' : null, style: on ? null : 'fill:var(--surface)' }),
      api.text(null, 10, y + L.line1, d.n, { muted: !on, on }),
      api.text(null, 34, y + L.line1, fitText(d.text, L.textW - (api.narrow ? 0 : 6), TEXT)));
    if (nums) g.append(api.text(null, L.nums + (api.narrow ? 6 : 0), y + L.line2, `${Array.from(d.v.slice(0, 3), two).join(' ')} …`, { mono: true, muted: true, size: L.mono }));
    if (scored) {
      g.append(
        api.h('rect', { x: L.bar, y: y + L.line2 - 9, width: L.barW, height: 9, rx: 3, style: 'fill:#29292c' }),
        api.h('rect', { x: L.bar, y: y + L.line2 - 9, width: Math.max(1, d.score * L.barW).toFixed(1), height: 9, rx: 3, style: `fill:var(${on ? '--accent' : '--muted'})` }),
        api.text(null, L.score, y + L.line2, two(d.score), { anchor: 'end', on }));
    }
  };

  /* Data for the inspector. Scores appear in it only once the drawing shows them. */
  const twelve = (v) => Array.from(v.slice(0, 12), (x) => Number(x.toFixed(3)));
  const base = { question: query };
  const asked = { ...base, 'question vector': { 'how many numbers': size, 'first 12': twelve(q) } };
  const dataTo = (done) => ({
    ...asked,
    ...Object.fromEntries(docs.map((d) => [`sentence ${d.n}`, {
      text: d.text, 'how many numbers': size, 'first 12': twelve(d.v),
      ...(d.i < done ? { score: Number(d.score.toFixed(3)), 'running sum': d.running } : {}),
    }])),
  });

  const keys = docs.map((d) => normalise(d.text));
  const nameOf = (d) => (keys.some((x, j) => j !== d.i && x === keys[d.i]) ? `${d.n}: ${d.text}` : d.text); // two sentences that differ only in case or a full stop
  const options = [...new Set([...order.slice(0, 3), order.at(-1)])].sort((a, b) => a.i - b.i);

  const all = (api, L, opts) => docs.forEach((d) => drawRow(api, L, d, d.i, opts(d)));
  const steps = [
    {
      caption: 'The question is plain text.', why: `Below it: the ${docs.length} stored sentences.`, line: 1, data: base,
      render: (layer, api) => { const L = layout(api.narrow); drawHead(api, L, { on: 'question' }); all(api, L, () => ({ dim: true })); },
    },
    {
      caption: `The model turns it into ${size} numbers.`, why: 'Select the numbers to see the first 12.', line: 2, data: asked,
      render: (layer, api) => { const L = layout(api.narrow); drawHead(api, L, { model: true, vec: true, on: 'vector' }); all(api, L, () => ({ dim: true })); },
    },
    {
      caption: `Each stored sentence already has its ${size} numbers.`, why: 'They were embedded earlier, by the same model.', line: 3, data: dataTo(0),
      render: (layer, api) => { const L = layout(api.narrow); drawHead(api, L, { vec: true }); all(api, L, () => ({ nums: true })); },
    },
    {
      caption: 'Now the question is compared with every sentence, one at a time.', why: 'Each comparison gives one number.', line: 4, data: dataTo(0),
      ask: {
        q: 'Which sentence will score highest?', choices: options.map(nameOf), accept: [nameOf(best)],
        reveal: `The highest will be sentence ${best.n}, “${best.text}”, at ${two(best.score)}.`,
      },
      render: (layer, api) => { const L = layout(api.narrow); drawHead(api, L, { vec: true, on: 'vector' }); all(api, L, () => ({ nums: true })); },
    },
  ];
  let lead = null;
  for (const d of docs) {
    const beat = !lead || d.score > lead.score;
    if (beat) lead = d;
    const { n, score } = lead;
    steps.push({
      caption: `Sentence ${d.n} scores ${two(d.score)}.`,
      why: d.i === 0 ? `Multiply matching numbers, then add all ${size} products. Select the row to see the sum grow.`
        : beat ? 'The highest so far.' : `The highest so far is still sentence ${n}, at ${two(score)}.`,
      line: [4, 6], data: dataTo(d.i + 1),
      render: (layer, api) => {
        const L = layout(api.narrow);
        drawHead(api, L, { vec: true });
        all(api, L, (x) => ({ nums: true, scored: x.i <= d.i, on: x === d }));
        if (d.i) return;
        const y = L.top + docs.length * L.row + 22;
        const part = (j) => `${three(q[j])}×${three(d.v[j])}`;
        if (api.narrow) {
          api.text('sum', 8, y, `${part(0)} + ${part(1)}`, { mono: true, size: L.mono });
          api.text('sum2', 8, y + 21, `+ … (${size} products) = ${three(d.score)}`, { mono: true, size: L.mono });
        } else api.text('sum', 10, y, `${part(0)} + ${part(1)} + … (${size} products) = ${three(d.score)}`, { mono: true, size: L.mono });
      },
    });
  }
  steps.push(
    {
      caption: 'Sort by score, highest first.', why: 'The sentences change places. Their scores do not change.', line: 7, data: dataTo(docs.length),
      render: (layer, api) => { const L = layout(api.narrow); drawHead(api, L, { vec: true }); order.forEach((d, place) => drawRow(api, L, d, place, { nums: true, scored: true })); },
    },
    {
      caption: k === 1 ? 'Keep the top one.' : `Keep the top ${k}.`, why: `${two(best.score)} is not high in any absolute sense. It is only the highest one here.`, line: 8, data: dataTo(docs.length),
      render: (layer, api) => { const L = layout(api.narrow); drawHead(api, L, { vec: true }); order.forEach((d, place) => drawRow(api, L, d, place, { nums: true, scored: true, on: place < k, dim: place >= k })); },
    });
  return { code: CODE, steps };
}

window.LA.flows.register('embed-search', searchFlow);
