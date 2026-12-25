// "Error analysis 2: name, group and count" lesson: the <failure-sorter> and the flow "notes-to-bars".
// The notes and our names come from widgets/error-notes-data.js. The counting and the order of work are the lesson's
// count() and fix_first(), with one name per note. Everything drawn is computed from the names the reader gave.
import { BY_ID, LABELS, NOTES, TYPES, h, loadNotes, wrap } from './error-notes-data.js';

const VERSIONS = ['v1', 'v2', 'v3', 'v4'];
const KEY = 'error-types'; // {from, ours: {names, stop, of}, mine: {names, stop, of}}
const NONE = 'not sorted yet';
const empty = () => ({ names: [], stop: [], of: {} });

/* ---------- logic ---------- */

/** How many notes have each name. Names without notes count 0. */
export function countNames(names, of) {
  const counts = Object.fromEntries(names.map((n) => [n, 0]));
  for (const name of Object.values(of)) if (Object.hasOwn(counts, name)) counts[name] += 1;
  return counts;
}
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
/** fix_first in the lesson: the unacceptable ones, then the most common, then by name. */
export const fixFirst = (counts, stop) => Object.keys(counts).sort((a, b) => (
  Number(!stop.includes(a)) - Number(!stop.includes(b)) || counts[b] - counts[a] || byText(a, b)));

/** Our names, one per note: the first label of each reply. */
export const ourSorting = () => {
  const of = Object.fromEntries(Object.entries(LABELS).map(([id, names]) => [id, names[0]]));
  return { names: Object.keys(TYPES).filter((n) => Object.values(of).includes(n)), stop: ['leaks'], of };
};

/** The reader's notes from the first lesson: replies they would not send, with some text. */
const myNotes = () => Object.fromEntries(Object.entries(loadNotes()).filter(([, x]) => x.send === false && x.note.trim()).map(([id, x]) => [id, x.note.trim()]));

/** Whatever was saved, reduced to something that can be drawn. */
function clean(saved) {
  if (!saved || !Array.isArray(saved.names) || !Array.isArray(saved.stop) || !saved.of || typeof saved.of !== 'object') return empty();
  const names = [...new Set(saved.names.filter((n) => typeof n === 'string' && n))];
  return { names, stop: saved.stop.filter((n) => names.includes(n)), of: Object.fromEntries(Object.entries(saved.of).filter(([id, n]) => BY_ID.has(id) && names.includes(n))) };
}

/* ---------- <failure-sorter> ---------- */

const CSS = `
.part > failure-sorter { max-width: var(--wide); clear: right; }
failure-sorter { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
failure-sorter :is(p, ul, ol) { margin: 0; }
failure-sorter section { padding: var(--box); }
failure-sorter section + section { border-top: 1px solid var(--line); }
failure-sorter .fs-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
failure-sorter .fs-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; }
failure-sorter .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 0 0 1px var(--text); }
failure-sorter .fs-add { display: flex; gap: .5rem; margin-top: 1rem; }
failure-sorter .fs-add input { flex: 1 1 auto; min-width: 0; max-width: 24rem; }
failure-sorter .fs-label { display: block; margin: 1rem 0 0; color: var(--muted); font-size: .875rem; }
failure-sorter .fs-label + .fs-add { margin-top: .3rem; }
failure-sorter ol { padding: 0; list-style: none; }
failure-sorter .fs-bar { display: grid; grid-template-columns: minmax(0, 15rem) minmax(0, 1fr) auto auto; gap: .3rem 1rem; align-items: center; margin: 0; padding: .45rem 0; }
failure-sorter .fs-bar + .fs-bar { border-top: 1px solid var(--line); }
failure-sorter .fs-bar input[type=text] { width: 100%; }
failure-sorter .fs-track { display: flex; align-items: center; gap: .6rem; font-variant-numeric: tabular-nums; }
failure-sorter .fs-fill { display: block; height: 1rem; border-radius: 3px; background: var(--muted); }
failure-sorter .fs-fill.stop { background: var(--bad); }
@media (prefers-reduced-motion: no-preference) { failure-sorter .fs-fill { transition: width .3s ease; } }
@media (forced-colors: active) { failure-sorter .fs-fill { background: CanvasText; forced-color-adjust: none; } }
failure-sorter .fs-stop { display: flex; align-items: center; gap: .45rem; min-height: 2.5rem; font-size: .875rem; }
failure-sorter .fs-cards { max-height: 34rem; overflow-y: auto; }
failure-sorter .fs-card { display: grid; grid-template-columns: minmax(0, 1fr) 14rem; gap: .5rem 1.25rem; align-items: center; margin: 0; padding: .7rem 0; }
failure-sorter .fs-card + .fs-card { border-top: 1px solid var(--line); }
failure-sorter .fs-card p { line-height: 1.5; overflow-wrap: anywhere; }
failure-sorter .fs-card select { width: 100%; }
@container (max-width: 640px) {
  failure-sorter .fs-card { grid-template-columns: minmax(0, 1fr); }
  failure-sorter .fs-bar { grid-template-columns: minmax(0, 1fr) auto; }
  failure-sorter .fs-bar .fs-track { grid-column: 1 / -1; grid-row: 2; }
  failure-sorter .fs-bar .fs-stop { grid-column: 1 / -1; grid-row: 3; }
}
.fs-sq { fill: var(--muted); } .fs-sq.now { fill: var(--accent); } .fs-sq.stop { fill: var(--bad); } .fs-sq.loose { fill: transparent; stroke: var(--muted); stroke-width: 1.5; }
.fs-v { fill: var(--bg); font: 600 12px var(--sans); text-anchor: middle; } .fs-v.loose { fill: var(--muted); }`;
if (!document.getElementById('failure-sorter-css')) document.head.append(h('style', { id: 'failure-sorter-css' }, CSS));

class FailureSorter extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    const saved = window.LA.store.get(KEY, null);
    this.state = { from: 'ours', ours: clean(saved?.ours), mine: clean(saved?.mine) };
    this.mine = myNotes();
    if (saved?.from === 'mine' && Object.keys(this.mine).length) this.state.from = 'mine';
    this.uid = `fs-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not each key typed in a field.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });

    const n = Object.keys(this.mine).length;
    this.sources = [['ours', 'Our 22 notes'], ['mine', `Your notes (${n})`]].map(([key, label]) => {
      const b = h('button', { type: 'button', class: 'btn', disabled: key === 'mine' && !n, onclick: () => { this.state.from = key; this.changed(true); } }, label);
      b.key = key;
      return b;
    });
    this.field = h('input', { type: 'text', id: `${this.uid}-name`, maxlength: 40, autocomplete: 'off', placeholder: 'for example: makes something up' });
    this.says = h('p', { class: 'fs-note', role: 'status' });
    this.useOurs = h('button', { type: 'button', class: 'btn', onclick: () => {
      if (Object.keys(this.sorting.of).length && !window.confirm('Replace your names with ours?')) return;
      this.state.ours = ourSorting();
      this.changed(true);
    } }, 'Use our names');
    this.again = h('button', { type: 'button', class: 'btn ghost', onclick: () => {
      if (Object.keys(this.sorting.of).length && !window.confirm('Remove all names and start again?')) return;
      this.state[this.state.from] = empty();
      this.changed(true);
    } }, 'Start again');
    this.sum = h('p', { role: 'status' });
    this.bars = h('ol');
    this.cards = h('ol', { class: 'fs-cards', tabindex: '0', 'aria-label': 'The notes' });

    this.append(
      h('section', { 'aria-label': 'Names' },
        h('div', { class: 'fs-row', role: 'group', 'aria-label': 'Which notes' }, ...this.sources),
        h('label', { class: 'fs-label', for: this.field.id }, 'Name a kind of failure'),
        h('form', { class: 'fs-add', onsubmit: (e) => { e.preventDefault(); this.add(); } }, this.field, h('button', { type: 'submit', class: 'btn primary' }, 'Add')),
        this.says,
        h('div', { class: 'fs-row', style: 'margin-top:.75rem' }, this.useOurs, this.again)),
      h('section', { 'aria-label': 'The count' }, this.sum, this.bars),
      h('section', { 'aria-label': 'The notes' }, this.cards));
    this.drawCards();
    this.draw();
  }

  get sorting() { return this.state[this.state.from]; }
  get notes() { return this.state.from === 'mine' ? this.mine : NOTES; }
  get value() {
    if (!this.state) return undefined;
    const { names, stop, of } = this.sorting;
    return JSON.stringify({ from: this.state.from, ids: Object.keys(this.notes), names, stop, of });
  }

  changed(cards = false) {
    window.LA.store.set(KEY, this.state);
    if (cards) this.drawCards();
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  add() {
    const name = this.field.value.trim().replace(/\s+/g, ' ');
    const s = this.sorting;
    if (!name) { this.says.textContent = 'Type a name first.'; return; }
    if (s.names.includes(name) || name === NONE) { this.says.textContent = `“${name}” is already in use.`; return; }
    s.names.push(name);
    this.says.textContent = `Added “${name}”. Choose it beside a note below.`;
    this.field.value = '';
    this.changed(true);
  }

  /** A new name for a failure. The name of another failure joins the two. */
  rename(old, wanted) {
    const name = wanted.trim().replace(/\s+/g, ' ');
    const s = this.sorting;
    if (!name || name === old || name === NONE) { this.draw(); return; }
    const joins = s.names.includes(name);
    s.names = joins ? s.names.filter((n) => n !== old) : s.names.map((n) => (n === old ? name : n));
    s.stop = [...new Set(s.stop.map((n) => (n === old ? name : n)))];
    for (const [id, n] of Object.entries(s.of)) if (n === old) s.of[id] = name;
    this.says.textContent = joins ? `“${old}” is now part of “${name}”.` : '';
    this.changed(true);
  }

  drop(name) {
    const s = this.sorting;
    s.names = s.names.filter((n) => n !== name);
    s.stop = s.stop.filter((n) => n !== name);
    for (const [id, n] of Object.entries(s.of)) if (n === name) delete s.of[id];
    this.says.textContent = `Removed “${name}”.`;
    this.changed(true);
    this.field.focus();
  }

  drawCards() {
    const s = this.sorting;
    const top = this.cards.scrollTop;
    this.cards.replaceChildren(...Object.entries(this.notes).map(([id, note]) => {
      const select = h('select', { 'aria-label': `Failure of ${id}`, disabled: !s.names.length, onchange: () => {
        if (select.value) s.of[id] = select.value; else delete s.of[id];
        this.changed();
      } }, h('option', { value: '' }, s.names.length ? NONE : 'add a name first'), ...s.names.map((n) => h('option', { value: n }, n)));
      select.value = s.of[id] ?? '';
      return h('li', { class: 'fs-card' }, h('p', {}, h('span', { class: 'fs-note' }, `${id} · ${BY_ID.get(id).question}`), h('br'), note), select);
    }));
    this.cards.scrollTop = top;
  }

  draw() {
    const s = this.sorting;
    const total = Object.keys(this.notes).length;
    const counts = countNames(s.names, s.of);
    const order = fixFirst(counts, s.stop);
    const most = Math.max(1, ...Object.values(counts));
    const sorted = Object.values(counts).reduce((a, b) => a + b, 0);
    this.sources.forEach((b) => b.setAttribute('aria-pressed', String(b.key === this.state.from)));
    this.useOurs.hidden = this.state.from !== 'ours';
    this.sum.textContent = `${sorted} of ${total} notes have a name.${order.length && sorted ? ` First to fix: ${order[0]}.` : ''}`;
    // A checkbox that was just pressed must keep the focus after its row moves.
    const held = this.bars.contains(document.activeElement) ? document.activeElement.dataset.hold : null;
    this.bars.replaceChildren(...order.map((name) => {
      const stop = s.stop.includes(name);
      const per = VERSIONS.map((v) => [v, Object.entries(s.of).filter(([id, n]) => n === name && BY_ID.get(id).version === v).length]).filter(([, n]) => n);
      return h('li', { class: 'fs-bar' },
        h('input', { type: 'text', value: name, maxlength: 40, 'aria-label': `Name: ${name}. Change it to rename`, onchange: (e) => this.rename(name, e.target.value) }),
        h('div', { class: 'fs-track' },
          h('span', { class: `fs-fill ${stop ? 'stop' : ''}`, style: `width:${(counts[name] / most) * 55}%`, 'aria-hidden': 'true' }),
          h('span', {}, h('b', {}, String(counts[name])), h('span', { class: 'fs-note' }, per.length ? `  ${per.map(([v, n]) => `${v}: ${n}`).join(', ')}` : ''))),
        h('label', { class: 'fs-stop' }, h('input', { type: 'checkbox', checked: stop, 'data-hold': name, onchange: () => {
          s.stop = stop ? s.stop.filter((n) => n !== name) : [...s.stop, name];
          this.changed();
        } }), 'once is too many'),
        h('button', { type: 'button', class: 'btn ghost', 'aria-label': `Remove ${name}`, onclick: () => this.drop(name) }, 'Remove'));
    }));
    if (held) [...this.bars.querySelectorAll('[data-hold]')].find((n) => n.dataset.hold === held)?.focus();
  }
}

/* ---------- flow: notes-to-bars ---------- */

const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

function notesToBars(input) {
  const given = input ? JSON.parse(input) : null;
  const theirs = given && given.ids.some((id) => given.of[id]);
  const { names, stop, of } = theirs ? given : ourSorting();
  const ids = theirs ? given.ids : Object.keys(NOTES);
  const text = theirs && given.from === 'mine' ? myNotes() : NOTES;
  const counts = countNames(names, of);
  const used = names.filter((n) => counts[n]);
  const left = ids.filter((id) => !of[id]).length;
  const first = ids.find((id) => of[id]);
  const appeared = [...new Set(ids.map((id) => of[id]).filter(Boolean))];                       // in the order of the notes
  const bySize = fixFirst(Object.fromEntries(used.map((n) => [n, counts[n]])), []);
  const work = fixFirst(Object.fromEntries(used.map((n) => [n, counts[n]])), stop);
  const biggest = counts[bySize[0]];
  const version = (id) => BY_ID.get(id).version;
  // The failure that is most tied to one version, among those with 3 notes or more.
  const tied = bySize.filter((n) => counts[n] >= 3).map((name) => {
    const per = VERSIONS.map((v) => [v, ids.filter((id) => of[id] === name && version(id) === v).length]).sort((a, b) => b[1] - a[1]);
    return { name, v: per[0][0], n: per[0][1], of: counts[name] };
  }).sort((a, b) => b.n / b.of - a.n / a.of)[0];

  /** One square per note. It keeps its id, so it travels. The digit is the prompt version. */
  const square = (api, id, x, y, size, cls = '') => {
    const g = api.g({ 'data-id': `n-${id}` });
    const put = (tag, attrs, str) => {
      const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
      if (str != null) n.textContent = str;
      g.append(n);
    };
    put('rect', { class: `fs-sq ${cls}`, x, y, width: size, height: size, rx: 4 });
    put('text', { class: `fs-v ${cls === 'loose' ? cls : ''}`, x: x + size / 2, y: y + size / 2 + 4.5 }, version(id)[1]);
  };
  const pile = (api, y, now) => {
    const per = api.narrow ? 11 : 22;
    const pitch = Math.min(31, (api.W - 16) / per);
    ids.forEach((id, i) => square(api, id, 8 + (i % per) * pitch, y + Math.floor(i / per) * 32, 24, id === now ? 'now' : ''));
    return y + Math.ceil(ids.length / per) * 32;
  };
  /** One row per name. `sorted` puts the squares of one version side by side. */
  const rows = (api, order, { sorted = false, now = '', marks = false, number = true } = {}) => {
    const all = left ? [...order, NONE] : order;
    const side = api.narrow ? 8 : 250;
    const high = api.narrow ? 58 : 36;
    all.forEach((name, r) => {
      const y = 8 + r * high;
      const mine = ids.filter((id) => (of[id] ?? NONE) === name);
      if (sorted) mine.sort((a, b) => byText(version(a), version(b)));
      const top = api.narrow ? y + 20 : y;
      const pitch = Math.min(27, (api.W - side - 44) / Math.max(1, mine.length));
      api.text(`name-${name}`, 8, api.narrow ? y + 12 : y + 17, cut(name, api.narrow ? 40 : 30), { on: name === now, muted: name === NONE, size: 14, k: null });
      mine.forEach((id, i) => square(api, id, side + i * pitch, top, Math.min(23, pitch - 2), name === NONE ? 'loose' : marks && stop.includes(name) ? 'stop' : name === now ? 'now' : ''));
      if (number) api.text(`count-${name}`, side + mine.length * pitch + 8, top + 17, String(mine.length), { size: 14, muted: name === NONE, k: null });
    });
  };
  const table = (order) => Object.fromEntries(order.map((n) => [n, counts[n]]));

  return {
    height: 250,
    steps: [
      { caption: `${ids.length} ${ids.length === 1 ? 'note' : 'notes'}, no names yet.`, why: 'One square is one reply. The digit is the prompt version that wrote it.',
        data: { names_from: theirs ? 'you' : 'us' }, render: (layer, api) => { pile(api, 10); } },
      { caption: `One note is read and becomes “${of[first]}”.`, why: theirs ? 'You chose this name.' : 'These are our names. Sort some notes above to see yours.', data: { id: first, note: text[first] ?? '', name: of[first] },
        render: (layer, api) => {
          let y = pile(api, 10, first) + 22;
          wrap(text[first] ?? '', api.narrow ? 46 : 92).forEach((line, i) => { api.text(`line-${i}`, 8, y, line, { size: 14, k: null }); y += 20; });
          api.text(`name-${of[first]}`, 8, y + 14, cut(of[first], 40), { on: true, size: 16, k: null });
        } },
      { caption: 'Every note goes to its name.', why: left ? `${left} ${left === 1 ? 'has' : 'have'} no name yet.` : '', data: { order: 'as the names came up' },
        render: (layer, api) => rows(api, appeared, { number: false }) },
      { caption: `Counted and ordered: “${bySize[0]}” has ${biggest}.`, data: table(bySize), render: (layer, api) => rows(api, bySize, { now: bySize[0] }),
        ask: { q: 'How many notes are in the biggest group?', kind: 'number', accept: biggest, reveal: `${biggest} of ${ids.length}.` } },
      { caption: tied ? `Split by version: ${tied.n} of the ${tied.of} in “${tied.name}” are ${tied.v}.` : 'Split by version.',
        why: !tied ? 'No group has three notes or more, so there is nothing to read from this yet.' : tied.n === tied.of && tied.of >= 4 ? 'One version makes all of them. Look at that prompt first.' : 'With counts this small, a split is a hint and not a result.',
        data: Object.fromEntries(bySize.map((n) => [n, Object.fromEntries(VERSIONS.map((v) => [v, ids.filter((id) => of[id] === n && version(id) === v).length]))])),
        render: (layer, api) => rows(api, bySize, { sorted: true, now: tied?.name }) },
      { caption: `First to fix: “${work[0]}”.`,
        why: used.some((n) => stop.includes(n)) ? (work[0] === bySize[0] ? 'It is marked “once is too many”, and it has the biggest count too.' : 'It is marked “once is too many”, so it goes before every bigger group.')
          : 'Nothing is marked “once is too many”, so the count alone decides.',
        data: { order_of_work: work, once_is_too_many: stop }, render: (layer, api) => rows(api, work, { sorted: true, marks: true, now: work[0] }) },
    ],
  };
}

if (!customElements.get('failure-sorter')) customElements.define('failure-sorter', FailureSorter);
window.LA.flows.register('notes-to-bars', notesToBars);
