// "What an LLM is" lesson: the <count-play> box, the <table-blowup> bars and the flow "count-table".
// The tokenizer and the counting are the same as in the lesson's cells and code/0-start/what-an-llm-is.py.

const DEFAULT = `Once upon a time there was a little girl named Lily. Lily loved the red ball.
One day Lily went to the park with the red ball.
Once upon a time there was a little boy named Tom. Tom loved the blue kite.
One day Tom went to the park with the blue kite.
The little girl saw the little boy. The little boy saw the little girl.
Lily and Tom played in the park all day. They were happy.`;
const MAX_CHARS = 20000;
const FIRST_ROWS = 8; // rows shown before "Show all"
const MAX_ROWS = 500;
const MAX_NEXT = 8; // next words named in one row of the table
const MAX_BARS = 20;
const WRITE = 15;
const MAX_WRITTEN = 150;

/* ---------- the count table ---------- */

/** Lower case, and every full stop or comma is a word of its own. */
export const tokenize = (text) => text.replace(/[.,!?;:]/g, ' $& ').toLowerCase().split(/\s+/).filter(Boolean);

const keyOf = (words) => words.join(' '); // a word never holds a space, so this cannot mix two contexts up

/** Map: context -> {words, total, first, next: Map(word -> {count, at: [positions]})}. A Map keeps insertion order, like a dict. */
export function countNext(words, k = 1) {
  const table = new Map();
  for (let i = 0; i + k < words.length; i++) {
    const context = words.slice(i, i + k);
    const key = keyOf(context);
    let row = table.get(key);
    if (!row) table.set(key, (row = { key, words: context, total: 0, next: new Map() }));
    const cell = row.next.get(words[i + k]) ?? { count: 0, at: [] };
    cell.count += 1;
    cell.at.push(i + 1);
    row.next.set(words[i + k], cell);
    row.total += 1;
  }
  return table;
}

// Array sorts are stable, so a tie keeps the order in which things were first seen.
const byTotal = (table) => [...table.values()].sort((a, b) => b.total - a.total);
const byCount = (row) => [...row.next].map(([word, c]) => ({ word, ...c })).sort((a, b) => b.count - a.count);

/** A seeded random number generator (mulberry32): the same seed gives the same text. */
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Lay the row's probabilities end to end and see where r lands. */
function pick(row, r) {
  let left = r;
  let word;
  for (const [w, { count }] of row.next) { word = w; left -= count / row.total; if (left < 0) break; }
  return word;
}

/** The loop: read the row of the last k words, pick, add, repeat. */
export function write(table, start, k, max, seed) {
  const random = rng(seed);
  const words = [...start];
  const picks = [];
  while (picks.length < max) {
    const key = keyOf(words.slice(-k));
    const row = table.get(key);
    if (!row) return { words, picks, missing: key };
    const r = random();
    const word = pick(row, r);
    picks.push({ word, r, row });
    words.push(word);
  }
  return { words, picks, missing: null };
}

const wordForWord = (words, out) => ` ${words.join(' ')} `.includes(` ${out.join(' ')} `);

/* ---------- showing numbers ---------- */

const num = (n) => n.toLocaleString('en');
const pct = (p) => (p > 0 && p < 0.005 ? '<1%' : `${Math.round(p * 100)}%`);
const share = (p) => `${(p * 100).toLocaleString('en', { maximumSignificantDigits: p < 0.995 ? 2 : 3 })}%`;
const plural = (n, one) => `${num(n)} ${one}${n === 1 ? '' : 's'}`;
const sum = (count, total) => `${num(count)} ÷ ${num(total)} = ${pct(count / total)}`;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

/* ---------- the two elements ---------- */

const CSS = `
.part > :is(count-play, table-blowup) { max-width: var(--wide); }
count-play, table-blowup { display: block; clear: right; margin: 0 0 1.75rem; padding: var(--box); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
:is(count-play, table-blowup) p { margin: 0; }
:is(count-play, table-blowup) .cp-note { color: var(--muted); font-size: .9375rem; line-height: 1.5; }
:is(count-play, table-blowup) .cp-track { height: 10px; border-radius: 3px; background: #29292c; }
:is(count-play, table-blowup) .cp-fill { display: block; height: 100%; min-width: 2px; border-radius: 3px; background: var(--muted); }
count-play .cp-label { color: var(--muted); font-size: .875rem; }
count-play .cp-head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-bottom: .25rem; }
count-play textarea { min-height: 11.5rem; margin-bottom: .6rem; }
count-play .cp-back { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; margin: 1.1rem 0; }
count-play .cp-back .cp-label { margin-right: .25rem; }
count-play .cp-back .btn[aria-pressed=true] { border-color: var(--text); background: #29292c; }
count-play .cp-cols { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 1.25rem 2rem; align-items: start; }
count-play .cp-rows { display: grid; margin: 0; padding: 0; list-style: none; border-top: 1px solid var(--line); }
count-play .cp-rows li { margin: 0; border-bottom: 1px solid var(--line); }
count-play .cp-rowbtn { display: block; width: 100%; min-height: 2.75rem; margin: 0; padding: .55rem .6rem; border: 0; background: none; color: var(--muted); font: .9375rem/1.5 var(--sans); text-align: left; overflow-wrap: anywhere; cursor: pointer; }
count-play .cp-rowbtn b { color: var(--text); font: 500 .9375rem/1.5 var(--mono); }
count-play .cp-rowbtn:hover { background: #1c1c1e; }
count-play .cp-rowbtn[aria-pressed=true] { background: #29292c; color: var(--text); box-shadow: inset 2px 0 0 var(--text); }
count-play .cp-rowbtn:focus-visible { outline-offset: -2px; }
count-play .cp-more { margin-top: .35rem; }
count-play .cp-seen { margin-top: .75rem; font-variant-numeric: tabular-nums; line-height: 1.5; }
count-play .cp-seen b { font-weight: 620; }
count-play .cp-detail h4.cp-title { margin: .55rem 0 .9rem; font-size: 1.0625rem; line-height: 1.4; overflow-wrap: anywhere; }
count-play .cp-bar { margin-bottom: .8rem; }
count-play .cp-bar p { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 .75rem; margin-bottom: .3rem; font-size: .9375rem; line-height: 1.4; font-variant-numeric: tabular-nums; }
count-play .cp-bar p b { font: 500 .9375rem/1.4 var(--mono); overflow-wrap: anywhere; }
count-play .cp-bar.picked .cp-fill { background: var(--accent); }
count-play .cp-bar.picked b { color: var(--accent); }
count-play .cp-writer { margin-top: 1.25rem; padding-top: 1.1rem; border-top: 1px solid var(--line); }
count-play .cp-actions { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem .75rem; margin: .75rem 0; }
count-play .cp-out { display: flex; flex-wrap: wrap; gap: 4px; margin: .25rem 0 .75rem; }
count-play .cp-chip { min-height: 2rem; margin: 0; padding: .25rem .5rem; border: 0; border-radius: 5px; background: #29292c; color: var(--text); font: .9375rem/1.5 var(--mono); overflow-wrap: anywhere; max-width: 100%; }
count-play span.cp-chip { display: inline-flex; align-items: center; background: none; box-shadow: inset 0 0 0 1px var(--line); color: var(--muted); }
count-play button.cp-chip { cursor: pointer; }
count-play button.cp-chip:hover { box-shadow: inset 0 0 0 1px var(--muted); }
count-play button.cp-chip.is-on { box-shadow: inset 0 0 0 1px var(--accent); }
count-play .cp-result { margin-top: .5rem; line-height: 1.5; }
table-blowup .tb-k { padding: 0 0 1rem; margin: 0 0 1rem; border-bottom: 1px solid var(--line); }
table-blowup .tb-k h4.tb-title { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 1rem; margin: 0 0 .6rem; font-size: 1rem; line-height: 1.4; }
table-blowup .tb-title span { color: var(--muted); font-weight: 400; font-size: .9375rem; }
table-blowup .tb-line { display: grid; grid-template-columns: 7.5rem minmax(0, 1fr) 9rem; align-items: center; gap: .75rem; font-size: .9375rem; line-height: 1.7; font-variant-numeric: tabular-nums; }
table-blowup .tb-line > :last-child { text-align: right; }
table-blowup .tb-line.seen .cp-fill { background: var(--text); }
table-blowup .cp-note + .cp-note { margin-top: .35rem; }
@container (max-width: 640px) {
  count-play .cp-cols { grid-template-columns: minmax(0, 1fr); }
  count-play .cp-back .cp-label { width: 100%; }
  count-play .cp-chip { min-height: 2.5rem; }
  table-blowup .tb-line { grid-template-columns: minmax(0, 1fr) auto; gap: 0 .75rem; }
  table-blowup .tb-line .cp-track { grid-column: 1 / -1; grid-row: 2; margin-bottom: .5rem; }
}`;
if (!document.getElementById('count-play-css')) {
  const style = document.createElement('style');
  style.id = 'count-play-css';
  style.textContent = CSS;
  document.head.append(style);
}

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
const track = (width) => {
  const fill = h('span', { class: 'cp-fill' });
  fill.style.width = `${clamp(width * 100, 0, 100)}%`;
  return h('div', { class: 'cp-track', 'aria-hidden': 'true' }, fill);
};

class CountPlay extends HTMLElement {
  #k = 1;

  connectedCallback() {
    if (this.area) return;
    const uid = `cp-${Math.random().toString(36).slice(2, 8)}`;
    this.seed = 1;
    this.want = 0; // words the writer has been asked for
    this.area = h('textarea', { id: `${uid}-text`, rows: 6, maxlength: MAX_CHARS, spellcheck: 'false', autocapitalize: 'off' });
    this.area.value = this.first ?? DEFAULT;
    this.area.addEventListener('input', (e) => { e.stopPropagation(); this.changed(); });
    this.stats = h('p', { class: 'cp-note', 'aria-live': 'polite' });
    this.backs = [1, 2, 3].map((k) => h('button', { type: 'button', class: 'btn', onclick: () => { this.k = k; } }, plural(k, 'word')));
    this.rows = h('ul', { class: 'cp-rows', 'aria-label': 'The count table' });
    this.more = h('button', { type: 'button', class: 'btn ghost cp-more', onclick: () => { this.all = !this.all; this.renderRows(); } });
    this.seen = h('p', { class: 'cp-seen', 'aria-live': 'polite' });
    this.detail = h('section', { class: 'cp-detail', 'aria-label': 'The selected row' });
    this.start = h('p', { class: 'cp-note' });
    this.writeBtn = h('button', { type: 'button', class: 'btn primary', onclick: () => this.writeMore() }, `Write ${WRITE} words`);
    this.seedBtn = h('button', { type: 'button', class: 'btn', onclick: () => this.newSeed() }, 'New seed');
    this.seedText = h('span', { class: 'cp-note' });
    this.out = h('div', { class: 'cp-out', role: 'group', 'aria-label': 'Written words. Arrow keys move between them.' });
    this.from = h('p', { class: 'cp-note' });
    this.result = h('p', { class: 'cp-result', 'aria-live': 'polite' });
    this.out.addEventListener('focusin', (e) => this.chose(e.target.closest('button')));
    this.out.addEventListener('click', (e) => this.chose(e.target.closest('button'))); // Safari does not focus a clicked button
    this.out.addEventListener('keydown', (e) => {
      const chips = [...this.out.querySelectorAll('button')];
      const at = chips.indexOf(e.target);
      const to = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: chips.length - 1 }[e.key];
      if (at < 0 || to === undefined) return;
      e.preventDefault();
      chips[to]?.focus();
    });
    this.append(
      h('div', { class: 'cp-head' }, h('label', { class: 'cp-label', for: this.area.id }, 'Your text'),
        h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.area.value = DEFAULT; this.changed(); } }, 'Reset text')),
      this.area, this.stats,
      h('div', { class: 'cp-back', role: 'group', 'aria-labelledby': `${uid}-back` }, h('span', { class: 'cp-label', id: `${uid}-back` }, 'Looks back'), ...this.backs),
      h('div', { class: 'cp-cols' }, h('div', {}, this.rows, this.more, this.seen), this.detail),
      h('div', { class: 'cp-writer' }, this.start,
        h('div', { class: 'cp-actions' }, this.writeBtn, this.seedBtn, this.seedText),
        this.out, this.from, this.result));
    this.render();
  }

  disconnectedCallback() { clearTimeout(this.timer); }

  get value() { return this.area ? this.area.value : this.first ?? DEFAULT; }
  set value(v) {
    if (!this.area) { this.first = String(v); return; }
    this.area.value = String(v);
    this.render();
    this.announce();
  }

  get k() { return this.#k; }
  set k(v) {
    const k = clamp(Math.trunc(Number(v)) || 1, 1, 3);
    if (k === this.#k) return;
    this.#k = k;
    if (!this.area) return;
    this.all = false;
    this.selected = null;
    this.want = Math.min(this.want, WRITE);
    this.render();
    this.announce();
  }

  changed() {
    this.dispatchEvent(new Event('input', { bubbles: true }));
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { this.render(); this.announce(); }, 60);
  }

  announce() {
    this.dispatchEvent(new CustomEvent('count-play:change', { bubbles: true, detail: { text: this.value, k: this.#k, words: this.words.length, different: this.different } }));
  }

  render() {
    this.words = tokenize(this.value);
    this.different = new Set(this.words).size;
    this.table = countNext(this.words, this.#k);
    this.sorted = byTotal(this.table);
    this.stats.textContent = `${plural(this.words.length, 'word')} · ${num(this.different)} different`;
    this.backs.forEach((b, i) => b.setAttribute('aria-pressed', String(i + 1 === this.#k)));
    this.seen.replaceChildren('Rows seen: ', h('b', {}, num(this.table.size)), ' · Rows possible: ', h('b', {}, num(this.different ** this.#k)));
    this.pickedWord = null;
    if (!this.table.has(this.selected)) this.selected = this.sorted[0]?.key ?? null;
    this.renderRows();
    this.renderDetail();
    this.renderWriter();
  }

  select(key, word = null) {
    this.selected = key;
    this.pickedWord = word;
    this.renderRows();
    this.renderDetail();
  }

  renderRows() {
    const focused = this.rows.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const shown = this.sorted.slice(0, this.all ? MAX_ROWS : FIRST_ROWS);
    const chosen = this.table.get(this.selected);
    if (chosen && !shown.includes(chosen)) shown.push(chosen); // a row opened from the written text
    this.rows.replaceChildren(...shown.map((row) => {
      const cells = byCount(row);
      const rest = cells.length - MAX_NEXT;
      const text = cells.slice(0, MAX_NEXT).map((c) => `${c.word} ×${num(c.count)}`).join(' · ') + (rest > 0 ? ` · +${num(rest)} more` : '');
      return h('li', {}, h('button', {
        type: 'button', class: 'cp-rowbtn', 'data-key': row.key, 'aria-pressed': String(row.key === this.selected), onclick: () => this.select(row.key),
      }, h('b', {}, row.key), ` → ${text}`));
    }));
    if (focused != null) [...this.rows.querySelectorAll('button')].find((b) => b.dataset.key === focused)?.focus({ preventScroll: true });
    const n = this.sorted.length;
    this.more.hidden = n <= FIRST_ROWS;
    this.more.textContent = this.all ? `Show the first ${FIRST_ROWS} rows` : `Show ${n > MAX_ROWS ? `the first ${MAX_ROWS} of ${num(n)}` : `all ${num(n)}`} rows`;
    this.rows.hidden = !n;
  }

  renderDetail() {
    const row = this.table.get(this.selected);
    if (!row) {
      this.detail.replaceChildren(h('p', { class: 'cp-note' }, 'Too little text to count. Write a few sentences.'));
      return;
    }
    const cells = byCount(row);
    const shown = cells.slice(0, MAX_BARS);
    const chosen = cells.find((c) => c.word === this.pickedWord);
    if (chosen && !shown.includes(chosen)) shown.push(chosen);
    this.detail.replaceChildren(
      h('h4', { class: 'cp-title' }, `After "${row.key}" (${plural(row.total, 'time')})`),
      ...shown.map((c) => h('div', { class: `cp-bar${c === chosen ? ' picked' : ''}` },
        h('p', {}, h('b', {}, c.word), h('span', {}, sum(c.count, row.total))), track(c.count / row.total))),
      ...(cells.length > shown.length ? [h('p', { class: 'cp-note' }, `and ${num(cells.length - shown.length)} more next words`)] : []));
  }

  /* ----- the writer ----- */

  writeMore() {
    this.want += WRITE;
    this.renderWriter();
  }

  newSeed() {
    this.seed += 1;
    this.want = WRITE;
    this.renderWriter();
  }

  renderWriter() {
    const start = this.words.slice(0, this.#k);
    this.start.textContent = `Start: ${start.length ? start.join(' ') : '(no words yet)'}`;
    this.seedText.textContent = `seed ${this.seed}`;
    const run = this.want && start.length ? write(this.table, start, this.#k, this.want, this.seed) : null;
    this.run = run;
    const ended = run && (run.missing != null || run.picks.length >= MAX_WRITTEN);
    if (ended && document.activeElement === this.writeBtn) this.seedBtn.focus({ preventScroll: true }); // a disabled button drops the focus
    this.writeBtn.disabled = Boolean(ended);
    this.from.textContent = run?.picks.length ? 'Select a word to see the row it was drawn from.' : '';
    if (!run) { this.out.replaceChildren(); this.result.replaceChildren(); return; }
    this.out.replaceChildren(
      ...start.map((w) => h('span', { class: 'cp-chip' }, w)),
      ...run.picks.map((p, i) => {
        const b = h('button', { type: 'button', class: 'cp-chip', tabindex: i ? -1 : 0 }, p.word);
        b.pick = p;
        return b;
      }));
    this.result.replaceChildren(
      ...(run.missing != null ? [`No row for "${run.missing}": the table has nothing to say.`, h('br')] : []),
      'In your text, word for word? ', h('b', {}, wordForWord(this.words, run.words) ? 'yes' : 'no'),
      ...(ended ? [h('br'), h('span', { class: 'cp-note' }, 'New seed starts again.')] : []));
  }

  chose(chip) {
    if (!chip || chip.classList.contains('is-on')) return;
    this.out.querySelector('.is-on')?.classList.remove('is-on');
    this.out.querySelector('[tabindex="0"]')?.setAttribute('tabindex', '-1');
    chip.classList.add('is-on');
    chip.setAttribute('tabindex', '0');
    const { row, word, r } = chip.pick;
    this.from.textContent = `Drawn from the row "${row.key}", where "${word}" has ${sum(row.next.get(word).count, row.total)}. The random number was ${r.toFixed(3)}.`;
    this.select(row.key, word);
  }
}
if (!customElements.get('count-play')) customElements.define('count-play', CountPlay);

class TableBlowup extends HTMLElement {
  connectedCallback() {
    this.onChange ||= () => this.render();
    if (this.bind()) return;
    this.finder = setInterval(() => { if (this.bind()) clearInterval(this.finder); }, 300);
  }

  disconnectedCallback() {
    clearInterval(this.finder);
    this.source?.removeEventListener('count-play:change', this.onChange);
    this.source = null;
  }

  bind() {
    const source = document.querySelector(this.getAttribute('for') || 'count-play');
    if (!source || typeof source.value !== 'string') return false;
    this.source = source;
    source.addEventListener('count-play:change', this.onChange);
    this.render();
    return true;
  }

  render() {
    const words = tokenize(this.source.value);
    const different = new Set(words).size;
    if (words.length < 2) {
      this.replaceChildren(h('p', { class: 'cp-note' }, 'The text in the Play box is too short to count.'));
      return;
    }
    const top = Math.log10(different ** 3) || 1;
    const width = (n) => (n ? Math.max(0.01, Math.log10(n) / top) : 0);
    const line = (label, n, cls) => h('div', { class: `tb-line ${cls}` }, h('span', {}, label), track(width(n)), h('span', {}, num(n)));
    this.replaceChildren(
      ...[1, 2, 3].map((k) => {
        const seen = countNext(words, k).size;
        const possible = different ** k;
        return h('section', { class: 'tb-k' },
          h('h4', { class: 'tb-title' }, `Looks back ${plural(k, 'word')}`, h('span', {}, `${share(seen / possible)} filled`)),
          line('Rows possible', possible, 'possible'), line('Rows seen', seen, 'seen'));
      }),
      h('p', { class: 'cp-note' }, `Your text has ${plural(words.length, 'word')}, so no table can have more than ${plural(words.length, 'row')} seen.`),
      h('p', { class: 'cp-note' }, 'The bars use a log scale: each equal step to the right multiplies the number. On a plain scale the short bars would be too small to see.'));
  }
}
if (!customElements.get('table-blowup')) customElements.define('table-blowup', TableBlowup);

/* ---------- flow: count-table ---------- */

const ruler = document.createElement('canvas').getContext('2d');
const SIZE = 15;
const widthOf = (s, size = SIZE) => { ruler.font = `${size}px ui-monospace, Menlo, Consolas, monospace`; return ruler.measureText(s).width; };
function fitText(s, w, size = SIZE) {
  if (widthOf(s, size) <= w) return s;
  const c = Array.from(s);
  while (c.length > 1 && widthOf(`${c.join('')}…`, size) > w) c.pop();
  return `${c.join('')}…`;
}

const STRIP = 12; // words of the text on screen
const PAIRS = 6; // pairs counted one by one
const BIG_ROWS = 6;
const FLOW_BARS = 8;
const ROUNDS = 5;
const CHIP_H = 32;
const CHIP_ROW = 46;
const ROW_H = 40;

/** Places for a list of words, left to right and then down. */
function place(words, max) {
  let x = 2;
  let row = 0;
  const spots = words.map((word) => {
    const label = fitText(word, 120);
    const w = Math.max(28, Math.ceil(widthOf(label)) + 16);
    if (x > 2 && x + w > max) { x = 2; row += 1; }
    const spot = { x, y: 2 + row * CHIP_ROW, w, label, row };
    x += w + 5;
    return spot;
  });
  return { spots, end: x, bottom: (row + 1) * CHIP_ROW };
}

const rowKey = (row) => `row "${row.key}"`;
const cellKey = (row, word) => `"${row.key}" → "${word}"`;
const rowData = (row) => ({ after: row.key, counts: Object.fromEntries(byCount(row).map((c) => [c.word, c.count])), total: row.total });
function tableData(rows) {
  const data = {};
  for (const row of rows) {
    data[rowKey(row)] = rowData(row);
    for (const [word, c] of row.next) data[cellKey(row, word)] = { after: row.key, next: word, count: c.count, positions: c.at };
  }
  return data;
}
const wordData = (words) => Object.fromEntries(words.map((word, i) => [`word ${i + 1}`, { index: i + 1, word }]));

function countFlow(input) {
  const words = tokenize(String(input ?? DEFAULT));
  if (words.length < 3) throw new Error('Write a few sentences, so that there is something to count.');
  const table = countNext(words, 1);
  const different = new Set(words).size;
  const shown = words.slice(0, STRIP);
  const strips = {};
  const strip = (narrow) => (strips[narrow] ??= place(shown, narrow ? 358 : 718));
  const hidden = words.length - shown.length;

  const drawStrip = (api, on = []) => {
    const L = strip(api.narrow);
    L.spots.forEach((s, i) => api.box(`t${i}`, s.x, s.y, s.w, CHIP_H, s.label, { k: `word ${i + 1}`, mono: true, size: SIZE, on: on.includes(i) }));
    if (hidden) api.text('hidden', 2, L.bottom + 16, `… and ${num(hidden)} more`, { muted: true });
    return L.bottom + (hidden ? 34 : 10);
  };

  /** Rows of the table: the word on the left, one box per next word. `hit` is the cell that was just counted. */
  const drawTable = (api, rows, top, hit) => {
    const x = api.narrow ? 2 : 210;
    const right = api.narrow ? 358 : 718;
    const labels = rows.map((r) => fitText(r.key, api.narrow ? 74 : 110));
    const cells = x + Math.max(...labels.map((s) => widthOf(s))) + 34;
    api.text('t-head', x, top + 14, 'word', { muted: true });
    api.text('t-head2', cells, top + 14, 'what came next, and how often', { muted: true });
    rows.forEach((row, i) => {
      const y = top + 26 + i * ROW_H;
      api.text(`row:${row.key}`, x, y + 21, labels[i], { k: rowKey(row), mono: true, size: SIZE });
      api.text(`arrow:${row.key}`, cells - 22, y + 21, '→', { muted: true });
      let cx = cells;
      const list = byCount(row);
      for (let j = 0; j < list.length; j++) {
        const label = `${fitText(list[j].word, 90, 14)} ${list[j].count}`;
        const w = Math.ceil(widthOf(label, 14)) + 14;
        const room = j < list.length - 1 ? 34 : 0; // for "+2"
        if (cx + w + room > right) { api.text(`rest:${row.key}`, cx + 2, y + 21, `+${list.length - j}`, { muted: true, k: rowKey(row) }); break; }
        api.box(`cell:${row.key} ${list[j].word}`, cx, y, w, 30, label, { k: cellKey(row, list[j].word), mono: true, size: 14, on: hit?.[0] === row.key && hit[1] === list[j].word });
        cx += w + 5;
      }
    });
  };

  const steps = [{
    caption: `${plural(words.length, 'word')}. ${num(different)} different ${different === 1 ? 'one' : 'ones'}.`,
    why: 'Capitals are gone. A full stop counts as a word.',
    data: wordData(shown),
    render: (layer, api) => { drawStrip(api); },
  }];

  /* The first pairs, one at a time. */
  const pairs = Math.min(PAIRS, words.length - 1);
  for (let i = 0; i < pairs; i++) {
    const [prev, next] = [words[i], words[i + 1]];
    const soFar = countNext(words.slice(0, i + 2), 1);
    const count = soFar.get(prev).next.get(next).count;
    steps.push({
      caption: `"${prev}" is followed by "${next}": add 1 to that cell.`,
      why: count > 1 ? `That cell now says ${count}.` : soFar.get(prev).total > 1 ? `"${prev}" already had a row. It gets a second cell.` : `"${prev}" had no row yet, so it gets one.`,
      line: [1, 3],
      data: { ...wordData(shown), ...tableData(soFar.values()) },
      render: (layer, api) => {
        const { spots } = strip(api.narrow);
        const [a, b] = [spots[i], spots[i + 1]];
        const under = (id, from, to) => {
          const y = from.y + CHIP_H + 9;
          api.h('path', { 'data-id': id, class: 'fa on', d: `M ${from.x} ${y - 5} V ${y} H ${to.x + to.w} V ${y - 5}` });
        };
        const top = drawStrip(api, [i, i + 1]);
        if (a.row === b.row) under('mark', a, b); else { under('mark', a, a); under('mark2', b, b); }
        if (!api.narrow) {
          api.text('pair', 2, top + 47, fitText(`${prev} → ${next}`, 185), { mono: true, on: true, size: SIZE });
          api.text('plus', 2, top + 71, '+1', { muted: true });
        }
        drawTable(api, [...soFar.values()], top, [prev, next]);
      },
    });
  }

  const sorted = byTotal(table);
  const big = sorted.slice(0, BIG_ROWS);
  const left = words.length - 1 - pairs;
  steps.push({
    caption: left ? `The rest of the text is counted the same way: ${plural(table.size, 'row')}.` : `That was the whole text: ${plural(table.size, 'row')}.`,
    why: table.size > big.length ? `Here are the ${big.length} largest. This table is the whole model.` : 'This table is the whole model.',
    line: [1, 3],
    data: { ...wordData(shown), ...tableData(big) },
    render: (layer, api) => {
      const top = drawStrip(api);
      if (!api.narrow) api.text('pair', 2, top + 47, `${big.length} of ${plural(table.size, 'row')}`, { muted: true });
      drawTable(api, big, top);
    },
  });

  /* One row becomes probabilities. */
  const focus = sorted.find((r) => r.next.size > 1) ?? sorted[0];
  const bars = byCount(focus);
  const best = bars[0];
  const barKey = (c) => `bar "${c.word}"`;
  const drawBars = (api, done) => {
    api.text(`row:${focus.key}`, 2, 24, fitText(`after "${focus.key}"`, 330), { k: rowKey(focus), mono: true, size: SIZE });
    api.text('total', api.narrow ? 358 : 718, 24, `${plural(focus.total, 'time')} in all`, { muted: true, anchor: 'end' });
    const x = api.narrow ? 2 : 130;
    const w = api.narrow ? 356 : 420;
    const step = api.narrow ? 52 : 38;
    bars.slice(0, FLOW_BARS).forEach((c, i) => {
      const y = 44 + i * step;
      const by = api.narrow ? y + 26 : y + 8;
      const g = api.g({ 'data-id': `bar${i}`, 'data-k': barKey(c) });
      g.append(
        api.text(null, 2, y + 18, fitText(c.word, api.narrow ? 170 : 118), { mono: true, size: SIZE }),
        api.h('rect', { x, y: by, width: w, height: 12, rx: 3, style: 'fill:#29292c' }),
        api.h('rect', { x, y: by, width: ((done ? c.count / focus.total : c.count / best.count) * w).toFixed(1), height: 12, rx: 3, style: `fill:var(${done ? '--accent' : '--muted'})` }),
        api.text(null, api.narrow ? 358 : 718, y + 18, done ? sum(c.count, focus.total) : num(c.count), { anchor: 'end', on: done }));
    });
    if (bars.length > FLOW_BARS) api.text('bars-rest', 2, 44 + FLOW_BARS * step + 18, `and ${bars.length - FLOW_BARS} more next words`, { muted: true });
  };
  const barData = (done) => ({
    [rowKey(focus)]: rowData(focus),
    ...Object.fromEntries(bars.map((c) => [barKey(c), { next: c.word, count: c.count, total: focus.total, ...(done ? { probability: Number((c.count / focus.total).toFixed(3)) } : {}) }])),
  });
  steps.push({
    caption: `One row: what came after "${focus.key}", ${plural(focus.total, 'time')} in all.`,
    why: 'These are still counts.',
    data: barData(false),
    render: (layer, api) => drawBars(api, false),
  }, {
    caption: `Divide each count by ${num(focus.total)}. Now the row is a set of probabilities.`,
    why: 'They add up to 100%, apart from rounding.',
    line: 4,
    ask: {
      q: `"${focus.key}" was followed by another word ${plural(focus.total, 'time')}. ${num(best.count)} of those times it was "${best.word}". What probability does "${best.word}" get, in percent? Round to a whole number.`,
      kind: 'number', accept: Math.round((best.count / focus.total) * 100), tolerance: 1,
      reveal: `${num(best.count)} ÷ ${num(focus.total)} = ${Math.round((best.count / focus.total) * 100)}%. A count divided by its row total.`,
    },
    data: barData(true),
    render: (layer, api) => drawBars(api, true),
  });

  /* Writing: the same loop and the same seed as "Write 15 words" with seed 1. */
  const run = write(table, words.slice(0, 1), 1, ROUNDS, 1);
  const lines = {};
  const line = (narrow) => (lines[narrow] ??= place(run.words, narrow ? 358 : 718));
  const drawText = (api, count, fresh) => {
    line(api.narrow).spots.slice(0, count).forEach((s, i) => api.box(`g${i}`, s.x, s.y, s.w, CHIP_H, s.label, { k: `word ${i + 1}`, mono: true, size: SIZE, on: i === fresh, arc: i === fresh ? -24 : null }));
  };
  const slicesOf = (row) => {
    let from = 0;
    return [...row.next].map(([word, c]) => { const s = { word, from, to: from + c.count / row.total }; from = s.to; return s; });
  };
  const drawSlices = (api, { row, r, word }, dim) => {
    const top = line(api.narrow).bottom + 30;
    const W = api.narrow ? 356 : 716;
    const y = top + 58;
    const at = (p) => 2 + p * W;
    const g = api.g({ 'data-id': 'line', class: dim ? 'dim fbox' : null });
    g.append(api.text(null, 2, top, fitText(`after "${row.key}"`, 340), { mono: true, size: SIZE }));
    const slices = slicesOf(row);
    const draw = (s, hit) => {
      const w = at(s.to) - at(s.from);
      g.append(api.h('rect', { x: at(s.from).toFixed(1), y, width: w.toFixed(1), height: 34, rx: 0, class: `fb${hit ? ' on' : ''}` }));
      const label = fitText(s.word, w - 8, 14);
      if (w > 20 && (label === s.word || label.length > 3)) g.append(api.text(null, (at(s.from) + at(s.to)) / 2, y + 22, label, { anchor: 'middle', mono: true, size: 14, on: hit }));
    };
    slices.forEach((s) => { if (s.word !== word) draw(s, false); });
    draw(slices.find((s) => s.word === word), true); // last, so that its outline is whole
    g.append(api.text(null, 2, y + 54, '0', { muted: true }), api.text(null, 2 + W, y + 54, '1', { muted: true, anchor: 'end' }));
    if (dim) return y;
    const x = at(r);
    const mark = api.g({ 'data-id': 'r', 'data-k': 'r' });
    mark.append(api.h('path', { class: 'fa on', d: `M ${x.toFixed(1)} ${y - 12} V ${y + 40}` }),
      api.text(null, clamp(x, 40, W - 38), y - 18, `r = ${r.toFixed(3)}`, { anchor: 'middle', on: true }));
    return y;
  };

  run.picks.forEach((p, i) => {
    const n = i + 1; // words on screen before this pick
    const slices = slicesOf(p.row).map((s) => ({ word: s.word, from: Number(s.from.toFixed(3)), to: Number(s.to.toFixed(3)) }));
    const only = p.row.next.size === 1;
    steps.push({
      caption: `The last word is "${p.row.key}". r = ${p.r.toFixed(3)} lands on "${p.word}".`,
      why: only ? `Its row holds one next word, so any r lands there.` : i < 1 || run.picks.slice(0, i).every((q) => q.row.next.size === 1)
        ? 'Each next word owns a slice as wide as its probability. r is a random number from 0 to 1.' : `Its row holds ${p.row.next.size} next words.`,
      line: 5,
      data: { ...wordData(run.words.slice(0, n)), r: { r: Number(p.r.toFixed(4)), slices, picked: p.word } },
      render: (layer, api) => {
        drawText(api, n);
        const y = drawSlices(api, p);
        const s = line(api.narrow).spots[n];
        api.text('picked', 2, y + 95, 'picked', { muted: true });
        api.box(`g${n}`, 66, y + 74, s.w, CHIP_H, s.label, { k: null, mono: true, size: SIZE, on: true });
      },
    }, {
      caption: `"${p.word}" joins the text.`,
      why: n < run.picks.length ? 'Now it is the last word, so its row is read next.' : 'The loop could go on. We stop here.',
      line: 6,
      data: wordData(run.words.slice(0, n + 1)),
      render: (layer, api) => { drawText(api, n + 1, n); drawSlices(api, p, true); },
    });
  });

  const same = wordForWord(words, run.words);
  steps.push({
    caption: `In your text, word for word? ${same ? 'yes' : 'no'}`,
    why: run.missing != null ? `No row for "${run.missing}": the table has nothing to say, so the writing stopped.`
      : same ? 'Every pair is from your text, and this time the whole is too.' : 'Every pair of neighbours is from your text. The whole is not.',
    data: wordData(run.words),
    render: (layer, api) => { drawText(api, run.words.length); },
  });

  return {
    code: `for prev, nxt in zip(words, words[1:]):
    row = table.setdefault(prev, {})
    row[nxt] = row.get(nxt, 0) + 1
probs = {w: c / total for w, c in row.items()}
token = sample(probs)
tokens.append(token)`,
    steps,
  };
}

window.LA.flows.register('count-table', countFlow);
