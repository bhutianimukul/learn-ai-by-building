// "Look at the data by hand" lesson: the <row-reader> and the flow "row-becomes-target".
// The rows, facts, tags and notes are read from code/_lib/hundred_rows.py, which keeps them as JSON. The rows are made up.

/* ---------- reading the Python file, and small ports ---------- */

const block = (py, name) => JSON.parse(py.match(new RegExp(`^${name} = json\\.loads\\(r"""([\\s\\S]*?)"""\\)`, 'm'))[1]);
export function readFile(py) {
  const rows = block(py, 'RAW').map(([source, ask, reply, tags = [], note = ''], i) => ({ id: `r${String(i + 1).padStart(3, '0')}`, source, ask, reply, tags, note }));
  return { rows, facts: block(py, 'FACTS'), names: block(py, 'TAG_NAMES') };
}
export const words = (text) => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
export function tagTable(rows, tags) {
  const table = {};
  for (const row of rows) for (const tag of tags[row.id] ?? []) { table[tag] ??= {}; table[tag][row.source] = (table[tag][row.source] ?? 0) + 1; }
  return table;
}
/** A fixed mixed order: walks through the file in steps of 9, so all sources come early. 9 and 100 share no divisor.
    The start was chosen so that the first 12 rows hold 6 faulty ones of several kinds. */
export const mixed = (n) => Array.from({ length: n }, (_, i) => (i * 9 + 68) % n);

const SOURCES = ['saved', 'chat', 'forum', 'generated'];
const KEY = 'rows:look-at-the-data';

/* ---------- <row-reader> ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids.filter((x) => x != null));
  return n;
};
const CSS = `
.part > row-reader { max-width: var(--wide); clear: right; }
row-reader { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
row-reader section { padding: var(--box); }
row-reader section + section { border-top: 1px solid var(--line); }
row-reader :is(p, ul) { margin: 0; }
row-reader .rr-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .6rem 1rem; }
row-reader .rr-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
row-reader .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 0 0 1px var(--text); }
row-reader .rr-quiet { color: var(--muted); font-size: .875rem; line-height: 1.5; }
row-reader .rr-two { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 1.25rem 2rem; }
row-reader .rr-label { display: block; margin: 0 0 .25rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
row-reader .rr-text { line-height: 1.6; overflow-wrap: anywhere; }
row-reader .rr-text + .rr-label { margin-top: .9rem; }
row-reader .rr-facts { padding-left: 1.1rem; font-size: .875rem; line-height: 1.5; }
row-reader .rr-facts li { margin: 0 0 .3rem; }
row-reader .rr-ours { margin-top: .9rem; line-height: 1.6; }
row-reader .rr-ours:empty { display: none; }
row-reader table { width: 100%; margin: .75rem 0 0; border-collapse: collapse; font-size: .875rem; }
row-reader :is(th, td) { padding: .35rem .4rem; border-bottom: 1px solid var(--line); text-align: right; font-weight: 400; }
row-reader :is(th, td):first-child { text-align: left; }
@container (max-width: 620px) { row-reader .rr-two { grid-template-columns: minmax(0, 1fr); } row-reader :is(th, td) { padding: .35rem .2rem; font-size: .8125rem; } }`;

let loading;
const load = () => {
  loading ??= fetch(new URL('../code/_lib/hundred_rows.py', import.meta.url)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })
    .then(readFile).catch((e) => { loading = undefined; throw e; });
  return loading;
};

const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
class RowReader extends Base {
  connectedCallback() {
    if (this.started) return;
    this.started = true;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.append(el('section', {}, el('p', { class: 'rr-quiet' }, 'Reading the rows…')));
    load().then((data) => this.build(data)).catch(() => { this.replaceChildren(el('section', {}, el('p', {}, 'The rows could not be read. Reload the page to try again.'))); });
  }

  build(data) {
    this.data = data;
    const saved = window.LA?.store?.get(KEY, null) ?? {};
    // mine: the reader's tags by row id. decided: rows with a verdict. [] in mine means "nothing wrong".
    this.state = { order: 'mixed', at: 0, mine: {}, ...saved };
    const button = (label, onclick, cls = 'btn') => el('button', { type: 'button', class: cls, onclick }, label);
    this.orders = Object.entries({ mixed: 'Mixed', file: 'As in the file' }).map(([value, label]) => {
      const b = button(label, () => { this.state.order = value; this.state.at = 0; this.draft = null; this.draw(); });
      b.sync = () => b.setAttribute('aria-pressed', String(this.state.order === value));
      return b;
    });
    this.where = el('p', { class: 'rr-quiet', role: 'status' });
    this.ask = el('p', { class: 'rr-text' });
    this.reply = el('p', { class: 'rr-text' });
    this.tagButtons = Object.entries(data.names).map(([tag, meaning]) => {
      const b = button(tag, () => this.toggle(tag));
      b.setAttribute('aria-label', `${tag}: ${meaning}`);
      b.tag = tag;
      return b;
    });
    this.fine = button('Nothing wrong', () => this.decide([]));
    this.done = button('Save my tags', () => this.decide(this.draft ?? []), 'btn primary');
    this.ours = el('p', { class: 'rr-ours', role: 'status' });
    this.back = button('Back', () => this.move(-1), 'btn ghost');
    this.next = button('Next row', () => this.move(1));
    this.tally = el('div');
    this.replaceChildren(
      el('section', {}, el('div', { class: 'rr-bar' }, el('div', { class: 'rr-buttons', role: 'group', 'aria-label': 'Order of the rows' }, ...this.orders), this.where)),
      el('section', {}, el('div', { class: 'rr-two' },
        el('div', {}, el('span', { class: 'rr-label' }, 'Question'), this.ask, el('span', { class: 'rr-label' }, 'Reply, the training target'), this.reply),
        el('div', {}, el('span', { class: 'rr-label' }, 'The facts of Loopwheel (made up)'), el('ul', { class: 'rr-facts' }, ...data.facts.map((f) => el('li', {}, f)))))),
      el('section', {}, el('span', { class: 'rr-label' }, 'What is wrong? Choose one or more.'),
        el('div', { class: 'rr-buttons', role: 'group', 'aria-label': 'Tags' }, ...this.tagButtons),
        this.meaning = el('p', { class: 'rr-quiet', style: 'margin-top:.6rem' }),
        el('div', { class: 'rr-buttons', style: 'margin-top:.9rem' }, this.done, this.fine),
        this.ours,
        el('div', { class: 'rr-buttons', style: 'margin-top:.9rem' }, this.back, this.next)),
      el('section', {}, this.tally, el('div', { class: 'rr-buttons', style: 'margin-top:.9rem' }, button('Forget my tags', () => { this.state.mine = {}; this.draft = null; this.draw(); }, 'btn ghost'))));
    this.draw();
  }

  get row() {
    const { rows } = this.data;
    return rows[this.state.order === 'mixed' ? mixed(rows.length)[this.state.at] : this.state.at];
  }

  get value() { return this.data ? JSON.stringify({ ...this.row, mine: this.state.mine[this.row.id] ?? null }) : undefined; }

  toggle(tag) {
    const now = new Set(this.draft ?? this.state.mine[this.row.id] ?? []);
    if (!now.delete(tag)) now.add(tag);
    this.draft = [...now];
    this.draw(false);
  }

  decide(tags) {
    this.state.mine[this.row.id] = Object.keys(this.data.names).filter((t) => tags.includes(t));
    this.draft = null;
    this.draw();
  }

  move(step) {
    this.state.at = Math.min(this.data.rows.length - 1, Math.max(0, this.state.at + step));
    this.draft = null;
    this.draw();
  }

  draw(tell = true) {
    const { state, row, data } = this;
    const mine = state.mine[row.id];
    const chosen = this.draft ?? mine ?? [];
    const read = Object.keys(state.mine).length;
    this.orders.forEach((b) => b.sync());
    this.where.textContent = `Row ${row.id}, source: ${row.source}. You have judged ${read} of ${data.rows.length}.`;
    this.ask.textContent = row.ask;
    this.reply.textContent = row.reply;
    this.tagButtons.forEach((b) => b.setAttribute('aria-pressed', String(chosen.includes(b.tag))));
    this.meaning.textContent = chosen.length ? `${chosen.map((t) => `${t}: ${data.names[t].toLowerCase()}`).join('. ')}.` : 'Press a tag to see what it means.';
    this.done.disabled = !chosen.length;
    this.back.disabled = state.at === 0;
    this.next.disabled = state.at === data.rows.length - 1;
    if (mine) {
      const same = row.tags.length === mine.length && row.tags.every((t) => mine.includes(t));
      this.ours.textContent = `${row.tags.length ? `Our tag: ${row.tags.join(', ')}. ${row.note}.` : 'We found nothing wrong here.'} ${same ? 'You agree.' : `You said: ${mine.join(', ') || 'nothing wrong'}.`}`;
    } else this.ours.textContent = '';
    this.drawTally();
    window.LA?.store?.set(KEY, state);
    if (tell) this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  drawTally() {
    const { state, data } = this;
    const judged = data.rows.filter((r) => state.mine[r.id]);
    const table = tagTable(judged, state.mine);
    if (!judged.length) { this.tally.replaceChildren(el('p', { class: 'rr-quiet' }, 'Your table appears here after the first verdict.')); return; }
    const line = (name, cells) => el('tr', {}, el('th', { scope: 'row' }, name), ...cells.map((c) => el('td', {}, String(c))));
    this.tally.replaceChildren(el('table', {},
      el('caption', { class: 'rr-label', style: 'text-align:left' }, 'Your tags, by source'),
      el('thead', {}, el('tr', {}, el('td', {}), ...SOURCES.map((s) => el('th', { scope: 'col' }, s)))),
      el('tbody', {}, line('rows judged', SOURCES.map((s) => judged.filter((r) => r.source === s).length)),
        ...Object.keys(data.names).filter((t) => table[t]).map((t) => line(t, SOURCES.map((s) => table[t][s] ?? '·'))))));
  }
}

/* ---------- flow: row-becomes-target ---------- */

/** Lines of at most `width` characters. */
export function wrap(text, width) {
  const lines = [''];
  for (const word of text.split(/\s+/)) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (next.length <= width || !lines.at(-1)) lines[lines.length - 1] = next; else lines.push(word);
  }
  return lines.map((l) => (l.length > width ? `${l.slice(0, width - 1)}…` : l));
}

export function rowFlow(input) {
  if (!input) throw Object.assign(new Error('Wait until a row is on the screen above.'), { notReady: true });
  const row = JSON.parse(input);
  const pieces = row.reply.split(/\s+/);
  const n = pieces.length;
  const short = (s, k = 13) => (s.length > k ? `${s.slice(0, k - 1)}…` : s);
  const last = pieces.at(-1);
  const paragraph = (api, id, y, text, opts = {}) => {
    const lines = wrap(text, api.narrow ? 40 : 84);
    lines.forEach((l, i) => api.text(`${id}-${i}`, 14, y + i * 21, l, { size: 15, k: null, ...opts }));
    return y + lines.length * 21;
  };
  const asRead = (layer, api) => {
    api.text('l-ask', 14, 26, 'question', { muted: true, k: null });
    const y = paragraph(api, 'ask', 50, row.ask);
    api.text('l-reply', 14, y + 18, 'reply', { muted: true, k: null });
    paragraph(api, 'reply', y + 42, row.reply);
  };
  const joined = (on) => (layer, api) => {
    api.text('m-user', 14, 26, '[customer]', { mono: true, muted: true, k: null });
    const y = paragraph(api, 'ask', 50, row.ask, { muted: on });
    api.text('m-desk', 14, y + 18, '[help desk]', { mono: true, muted: true, k: null });
    const z = paragraph(api, 'reply', y + 42, row.reply, { on });
    api.text('m-end', 14, z + 4, '[end]', { mono: true, muted: !on, on, k: null });
  };
  const ending = (layer, api) => {
    const tail = pieces.slice(-2).map((p) => short(p, 11));
    const w = api.narrow ? 104 : 130;
    [...tail, '[end]'].forEach((word, i, all) => {
      const x = 14 + i * (w + (api.narrow ? 10 : 40));
      const final = i === all.length - 1;
      api.box(`t-${i}`, x, 40, w, 48, word, { size: 14, on: final, k: null });
    });
    api.text('t-says', 14, 122, api.narrow ? 'right after the last word: stop' : 'after the last word, the right answer is: stop', { muted: true, k: null });
  };
  const verdict = row.mine === null ? null : row.mine.length ? row.mine.join(', ') : 'nothing wrong';
  const judged = (layer, api) => {
    const w = api.narrow ? 332 : 330;
    api.box('v-you', 14, 24, w, 56, verdict ?? 'not judged yet', { sub: 'your verdict', size: 15, on: verdict !== null, k: null });
    if (verdict !== null) api.box('v-we', api.narrow ? 14 : 370, api.narrow ? 96 : 24, w, 56, row.tags.join(', ') || 'nothing wrong', { sub: 'our verdict', size: 15, k: null });
  };
  const cut = row.tags.includes('cut-off') && verdict !== null;
  return {
    height: 170,
    steps: [
      { caption: `Row ${row.id}, as you read it.`, why: `It comes from the source "${row.source}".`, render: asRead, data: { row: { id: row.id, source: row.source } } },
      { caption: 'A script joins it into one text, with marks for who speaks and where it ends.', why: 'The marks here are simplified. Every model family has its own.', render: joined(false), data: { marks: ['[customer]', '[help desk]', '[end]'] } },
      { caption: `The reply is the target: ${n} word${n === 1 ? '' : 's'} and the end mark. Each one counts as the right answer.`, why: 'The question is only read, not scored. Real training uses tokens, pieces of words.', render: joined(true), data: { targets: n + 1 },
        ask: { q: 'Which part of the training code checks whether the reply is true?', kind: 'text', choices: ['the loss', 'the optimiser', 'no part does'], accept: 'no part does', reveal: 'No part does. The loss only measures how surprised the model is by the reply.' } },
      { caption: `After "${short(last, 18)}" the model must learn to stop.`, why: cut ? 'This reply was cut off, so the model learns to stop in the middle.' : 'The end mark is a target like any word.', render: ending, data: { last } },
      { caption: verdict === null ? 'Nobody has judged this row yet. Training would use it all the same.' : 'A reader is the only check on whether this row is right.', why: verdict === null ? 'Choose a tag above, or "Nothing wrong".' : undefined, render: judged, data: verdict === null ? {} : { you: verdict, we: row.tags } },
    ],
  };
}

if (typeof window !== 'undefined') {
  if (!document.getElementById('row-reader-css')) document.head.append(el('style', { id: 'row-reader-css' }, CSS));
  if (!customElements.get('row-reader')) customElements.define('row-reader', RowReader);
  window.LA.flows.register('row-becomes-target', (input) => rowFlow(input));
}
