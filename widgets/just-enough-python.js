// "Just enough Python" lesson: the <slice-play> box and the flows "slice-steps" and "py-names".
// The slice rule is Python's own slice(start, stop, step).indices(n).

/* ---------- Python lists and slices ---------- */

const MAX_ITEMS = 12;
const DEFAULT_LIST = 'the cat sat on the mat';
const DEFAULT_SLICE = '1:';

/** "[1, 'cat', sat]" -> ['1', 'cat', 'sat'] */
export function parseList(text) {
  const inner = String(text ?? '').trim().replace(/^\[/, '').replace(/\]$/, '');
  return inner.split(/[\s,]+/).map((s) => s.replace(/^(['"])(.*)\1$/, '$2')).filter(Boolean);
}

/** One item as Python prints it: whole numbers bare, anything else in quotes. */
export function repr(item) {
  if (/^(0|-?[1-9]\d*)$/.test(item)) return item;
  const q = item.includes("'") && !item.includes('"') ? '"' : "'";
  return q + item.replace(/\\/g, '\\\\').replaceAll(q, `\\${q}`) + q;
}
export const listRepr = (items) => `[${items.map(repr).join(', ')}]`;

const INT = '([+-]?(?:0|[1-9]\\d{0,8}))';
const ONE = new RegExp(`^${INT}$`);
const SLICE = new RegExp(`^${INT}?\\s*:\\s*${INT}?\\s*(?::\\s*${INT}?)?$`);
const int = (s) => (s == null ? null : Number(s) || 0); // "-0" is 0

/** {text, one} for a position, {text, start, stop, step} for a slice (null = left empty), or null when it is neither. */
export function parseSlice(input) {
  const text = String(input ?? '').trim().replace(/^a?\s*\[(.*)\]$/, '$1').trim();
  let m = ONE.exec(text);
  if (m) return { text, one: int(m[1]) };
  m = SLICE.exec(text);
  return m ? { text, start: int(m[1]), stop: int(m[2]), step: int(m[3]) } : null;
}

export function indices({ start, stop, step }, n) {
  const by = step ?? 1;
  const lower = by > 0 ? 0 : -1;
  const upper = by > 0 ? n : n - 1;
  const settle = (v, empty) => (v == null ? empty : v < 0 ? Math.max(v + n, lower) : Math.min(v, upper));
  const from = settle(start, by > 0 ? lower : upper);
  const to = settle(stop, by > 0 ? upper : lower);
  const positions = [];
  for (let i = from; by > 0 ? i < to : i > to; i += by) positions.push(i);
  return { start: from, stop: to, step: by, positions };
}

const ZERO_STEP = 'ValueError: slice step cannot be zero';
const OUT_OF_RANGE = 'IndexError: list index out of range';
const BEFORE = 'before the first item';
/** After the rule has run, -1 can only mean "before the first item". */
const place = (p) => (p < 0 ? BEFORE : String(p));
const signed = (v) => (v < 0 ? `(${v})` : String(v));
const plural = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`;

function inJavaScript(s) {
  if (s.one != null) return s.one < 0 ? `a.at(${s.one})` : `a[${s.one}]`;
  if ((s.step ?? 1) === 1) {
    if (s.stop != null) return `a.slice(${s.start ?? 0}, ${s.stop})`;
    return `a.slice(${s.start ?? ''})`;
  }
  return s.step === -1 && s.start == null && s.stop == null ? 'a.toReversed()' : 'no single call';
}

/* ---------- <slice-play> ---------- */

const CHIPS = ['1:', ':-1', '-2:', '-2', '::2', '::-1', '2:99', '99'];
const HELP = 'Write a slice such as 1:, :-1, -2: or ::2, or one position such as -1.';

const CSS = `
.part > slice-play { max-width: var(--wide); }
slice-play { display: block; margin: 0 0 1.75rem; padding: var(--box); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
slice-play p { margin: 0; }
slice-play .sp-fields { display: flex; flex-wrap: wrap; gap: 1rem 1.5rem; }
slice-play .sp-field { flex: 1 1 18rem; min-width: 0; }
slice-play .sp-field.short { flex: 0 1 14rem; }
slice-play label { display: block; margin-bottom: .4rem; color: var(--muted); font-size: .875rem; }
slice-play .sp-field input.sp-input { box-sizing: border-box; width: 100%; min-width: 0; min-height: 2.75rem; font-family: var(--mono); }
slice-play .sp-brackets { display: flex; align-items: center; gap: .4rem; font-family: var(--mono); font-size: 1.125rem; }
slice-play .sp-note { margin-top: .5rem; color: var(--muted); font-size: .875rem; }
slice-play .sp-chips { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: 1rem; }
slice-play .sp-chips .btn { min-width: 3.25rem; padding-inline: .7rem; font-family: var(--mono); }
slice-play .sp-chips .btn[aria-pressed=true] { border-color: var(--text); background: #232326; }
slice-play .sp-row { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 5.5rem)); row-gap: .75rem; margin: 1.5rem .6rem 1.25rem; font-variant-numeric: tabular-nums; }
slice-play .sp-cell { position: relative; padding: 1.6rem 0; }
slice-play .sp-box { height: 2.75rem; padding: 0 .3rem; overflow: hidden; border: 1px solid var(--control); margin-left: -1px; color: var(--text); font: 400 .9375rem/2.65rem var(--mono); text-align: center; text-overflow: ellipsis; white-space: nowrap; }
slice-play .is-lit .sp-box { position: relative; border-color: var(--accent); background: #2a2516; color: var(--accent); }
slice-play .sp-edge, slice-play .sp-order { position: absolute; font-size: .8125rem; line-height: 1.4rem; transform: translateX(-50%); }
slice-play .sp-edge { left: 0; color: var(--text); }
slice-play .sp-edge.end { left: 100%; }
slice-play .sp-edge.up { top: 0; }
slice-play .sp-edge.down { bottom: 0; color: var(--muted); }
slice-play .sp-order { bottom: 0; left: 50%; color: var(--accent); font-weight: 620; }
slice-play .sp-out { display: grid; gap: .45rem; padding-top: 1rem; border-top: 1px solid var(--line); font: 400 .9375rem/1.55 var(--mono); overflow-wrap: anywhere; }
slice-play .sp-out .quiet { color: var(--muted); font-size: .875rem; }
slice-play .sp-out .bad { color: var(--bad); }
@container (max-width: 560px) {
  slice-play .sp-row { grid-template-columns: repeat(var(--cols-narrow), minmax(0, 5.5rem)); }
  slice-play .sp-box { padding: 0 .1rem; font-size: .8125rem; }
  slice-play .sp-field, slice-play .sp-field.short { flex: 1 1 100%; }
}`;
if (!document.getElementById('slice-play-css')) {
  const style = document.createElement('style');
  style.id = 'slice-play-css';
  style.textContent = CSS;
  document.head.append(style);
}

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};

class SlicePlay extends HTMLElement {
  connectedCallback() {
    if (this.list) return;
    const uid = `sp-${Math.random().toString(36).slice(2, 8)}`;
    const field = (key, value) => h('input', {
      type: 'text', id: `${uid}-${key}`, class: 'sp-input', value, autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false',
      oninput: (e) => { e.stopPropagation(); this.changed(); },
    });
    this.list = field('list', DEFAULT_LIST);
    this.slice = field('slice', this.getAttribute('slice') || DEFAULT_SLICE);   // slice="-2:" sets another starting slice
    this.list.maxLength = 300;
    this.slice.maxLength = 40;
    this.note = h('p', { class: 'sp-note', role: 'status', hidden: '' });
    this.chips = CHIPS.map((c) => h('button', { type: 'button', class: 'btn', onclick: () => { this.slice.value = c; this.changed(); } }, c));
    this.row = h('div', { class: 'sp-row', role: 'img' });
    this.out = h('div', { class: 'sp-out', 'aria-live': 'polite' });
    this.append(
      h('div', { class: 'sp-fields' },
        h('div', { class: 'sp-field' }, h('label', { for: this.list.id }, 'List a'), this.list, this.note),
        h('div', { class: 'sp-field short' }, h('label', { for: this.slice.id }, 'Slice'),
          h('div', { class: 'sp-brackets' }, h('span', { 'aria-hidden': 'true' }, 'a['), this.slice, h('span', { 'aria-hidden': 'true' }, ']')))),
      h('div', { class: 'sp-chips', role: 'group', 'aria-label': 'Example slices' }, ...this.chips),
      this.row, this.out);
    this.render();
  }

  get items() { return parseList(this.list?.value ?? DEFAULT_LIST).slice(0, MAX_ITEMS); }
  get value() { return JSON.stringify({ items: this.items, slice: this.slice?.value ?? DEFAULT_SLICE }); }

  changed() {
    this.render();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  render() {
    const { items } = this;
    const typed = parseList(this.list.value).length;
    this.note.hidden = typed > 0 && typed <= MAX_ITEMS;
    this.note.textContent = typed ? `Only the first ${MAX_ITEMS} of your ${typed} items are used.` : 'The list is empty. Type a few words or numbers.';
    const slice = parseSlice(this.slice.value);
    this.chips.forEach((c) => c.setAttribute('aria-pressed', String(c.textContent === slice?.text)));
    this.slice.setAttribute('aria-invalid', String(!slice));
    const { taken, lines, order } = this.work(slice, items);
    this.drawRow(items, taken, order);
    this.out.replaceChildren(...lines.map(([text, cls]) => h('p', { class: cls }, text)));
  }

  /** What Python does: the positions it takes, and the lines to print. */
  work(slice, items) {
    const n = items.length;
    if (!slice) return { taken: [], lines: [[HELP, 'bad']] };
    if (slice.step === 0) return { taken: [], lines: [[`a[${slice.text}]  →  ${ZERO_STEP}`, 'bad']] };
    const js = `In JavaScript: ${inJavaScript(slice)}`;
    if (slice.one != null) {
      const k = slice.one;
      const at = k < 0 ? k + n : k;
      const ok = at >= 0 && at < n;
      const sum = k < 0 ? ` → ${n} + (${k}) = ${at}` : '';
      const lost = ok ? '' : !n ? ' → the list is empty' : at < 0 ? `, ${BEFORE}` : ` → the last position is ${n - 1}`;
      return {
        taken: ok ? [at] : [],
        lines: [
          [`a[${slice.text}]  →  ${ok ? repr(items[at]) : OUT_OF_RANGE}`, ok ? '' : 'bad'],
          [`position ${k}${sum}${lost}`, 'quiet'],
          [`${js}${ok ? '' : '. JavaScript gives undefined here; Python raises.'}`, 'quiet'],
        ],
      };
    }
    const { start, stop, step, positions } = indices(slice, n);
    return {
      taken: positions,
      order: step !== 1,
      lines: [
        [`a[${slice.text}]  →  ${listRepr(positions.map((p) => items[p]))}`, ''],
        [`start ${place(start)}, stop ${place(stop)}, step ${step} → ${positions.length ? `positions ${positions.join(', ')}` : 'no positions'}`, 'quiet'],
        [js, 'quiet'],
      ],
    };
  }

  drawRow(items, taken, order) {
    const n = items.length;
    this.row.hidden = !n;
    this.row.style.setProperty('--cols', Math.max(1, n));
    this.row.style.setProperty('--cols-narrow', Math.max(1, Math.min(6, n)));
    this.row.setAttribute('aria-label', `${plural(n, 'box').replace('boxs', 'boxes')}. ${taken.length ? `Lit: positions ${taken.join(', ')}.` : 'None is lit.'}`);
    this.row.replaceChildren(...items.map((item, i) => {
      const nth = taken.indexOf(i);
      const cell = h('div', { class: `sp-cell${nth >= 0 ? ' is-lit' : ''}` },
        h('span', { class: 'sp-edge up' }, String(i)),
        h('div', { class: 'sp-box', title: repr(item) }, repr(item)),
        h('span', { class: 'sp-edge down' }, String(i - n)));
      if (i === n - 1) cell.append(h('span', { class: 'sp-edge up end' }, String(n)));
      if (order && nth >= 0) cell.append(h('span', { class: 'sp-order' }, String(nth + 1)));
      return cell;
    }));
  }
}
if (!customElements.get('slice-play')) customElements.define('slice-play', SlicePlay);

/* ---------- shared drawing helpers ---------- */

const ruler = document.createElement('canvas').getContext('2d');
/** Cut text to a width, measured at 17, the largest size the player uses. */
function fitText(s, w, mono) {
  ruler.font = `17px ${mono ? 'ui-monospace, Menlo, Consolas, monospace' : '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'}`;
  if (ruler.measureText(s).width <= w) return s;
  const c = Array.from(s);
  while (c.length > 1 && ruler.measureText(`${c.join('')}…`).width > w) c.pop();
  return `${c.join('')}…`;
}

/* ---------- flow: slice-steps ---------- */

const MAX_WALK = 8;
const LEFT = 14;
const ROW = 106;
const BOX = 44;

function sliceFlow(input) {
  let items = parseList(DEFAULT_LIST);
  let typed = DEFAULT_SLICE;
  if (input != null) {
    try { ({ items, slice: typed } = JSON.parse(input)); } catch { throw new Error('Write a slice such as 1: or :-1.'); }
  }
  const slice = parseSlice(typed);
  if (!slice || !Array.isArray(items)) throw new Error('Write a slice such as 1: or :-1.');
  if (slice.step === 0) throw new Error(`Python raises ${ZERO_STEP}.`);
  if (!items.length) throw new Error('Type at least one item in the list.');

  const n = items.length;
  const single = slice.one != null;
  const quoted = items.map(repr);
  const work = single ? null : indices(slice, n);
  const landed = single ? (slice.one < 0 ? slice.one + n : slice.one) : null;
  const found = single && landed >= 0 && landed < n;
  const order = single ? (found ? [landed] : []) : work.positions; // positions in the order they are taken

  /* Drawing. `s` says what this step shows: boxes, lit positions and edges, how many items are taken. */
  const draw = (s) => (layer, api) => {
    const cols = Math.min(n, api.narrow ? 6 : 12);
    const cw = Math.min(api.narrow ? 55 : 84, Math.floor((api.W - 2 * LEFT) / cols));
    const at = (i) => ({ x: LEFT + (i % cols) * cw, y: 26 + Math.floor(i / cols) * ROW });
    const below = Math.ceil(n / cols) * ROW;
    const outY = below + 128;

    // A copy of each item waits under its box, unseen, so that it can travel to the result row.
    order.forEach((p, i) => {
      const out = i < (s.taken ?? 0);
      const spot = out ? { x: LEFT + (i % cols) * cw, y: outY + Math.floor(i / cols) * (BOX + 8) } : at(p);
      const g = api.box(`r${p}`, spot.x + 2, spot.y, cw - 4, BOX, fitText(quoted[p], cw - 10), { k: out ? `result ${i}` : null, on: out && s.lit?.includes(p) });
      if (!out) g.setAttribute('opacity', 0);
    });

    quoted.forEach((q, i) => {
      const { x, y } = at(i);
      api.box(`i${i}`, x + 2, y, cw - 4, BOX, fitText(q, cw - 10), { k: `position ${i}`, on: s.lit?.includes(i) });
      api.text(`e${i}`, x, y - 9, String(i), { anchor: 'middle', on: s.edges?.includes(i) });
      api.text(`m${i}`, x, y + BOX + 19, String(i - n), { anchor: 'middle', muted: true });
    });
    const end = at(n - 1);
    api.text(`e${n}`, end.x + cw, end.y - 9, String(n), { anchor: 'middle', on: s.edges?.includes(n) });

    if (s.boxes) {
      const w = api.narrow ? 106 : 150;
      s.boxes.forEach((b, i) => {
        const x = LEFT + i * (w + 7);
        api.text(`${b.name}-name`, x + 2, below + 14, b.name, { muted: true });
        api.box(b.name, x, below + 22, w, 66, b.shown === BEFORE ? 'before the\nfirst item' : b.shown, { sub: b.sub, on: b.on });
      });
    }
    if (s.taken || s.says) api.text('result', LEFT + 2, outY - 10, 'result', { muted: true });
    if (s.says) api.text('says', LEFT + 2, outY + 24, s.says, { mono: true, size: 15 });
  };

  /** `hide`: a question about a negative number comes next, so the inspector must not answer it. */
  const dataFor = (s, hide) => {
    const data = {};
    items.forEach((_, i) => { data[`position ${i}`] = hide ? { position: i, item: quoted[i] } : { position: i, 'from the right': i - n, item: quoted[i] }; });
    s.boxes?.forEach((b) => { data[b.name] = { typed: b.typed ?? 'left empty', now: b.shown === BEFORE ? BEFORE : Number(b.shown) }; });
    order.slice(0, s.taken ?? 0).forEach((p, i) => { data[`result ${i}`] = { item: quoted[p], 'copied from position': p }; });
    return data;
  };
  const steps = [];
  const add = (caption, s, more = {}) => {
    const { hide, ...rest } = more;
    steps.push({ caption, line: 2, render: draw(s), data: dataFor(s, hide), ...rest });
  };
  const question = (v) => ({
    q: `a has ${plural(n, 'item')}. Which position does ${v} stand for?`,
    kind: 'number', accept: n + v, reveal: `${n} + (${v}) = ${n + v}. A negative number counts from the right.`,
  });

  add(`a has ${plural(n, 'item')}. Positions run 0 to ${n} along the edges; from the right ${n === 1 ? 'there is only -1' : `they are ${-n} to -1`}.`,
    {}, { line: 1, hide: single && slice.one < 0 });

  if (single) {
    const k = slice.one;
    const box = (v) => [{ name: 'position', typed: k, shown: String(v), sub: `typed ${k}`, on: true }];
    if (k < 0) {
      add(`Add the length to a negative number: ${n} + (${k}) = ${landed}.`, { boxes: box(landed), edges: [landed] },
        { ask: found ? question(k) : undefined });
    }
    if (found) add(`Position ${landed} holds ${quoted[landed]}. One position gives one item, not a list.`, { boxes: box(landed), edges: [landed], lit: [landed], taken: 1 });
    else {
      add(`There is no position ${k}. One position ${k < 0 ? 'before the start' : 'past the end'} raises IndexError. A slice would have ${k < 0 ? 'moved to the start' : 'stopped at the end'} instead.`,
        { boxes: box(landed), says: OUT_OF_RANGE });
    }
  } else {
    const back = work.step < 0;
    const names = ['start', 'stop'];
    // Each value goes: typed or filled in, then with the length added, then moved to an end.
    const filled = { start: slice.start ?? work.start, stop: slice.stop ?? work.stop };
    const plain = Object.fromEntries(names.map((k) => [k, slice[k] < 0 ? slice[k] + n : filled[k]]));
    const negative = names.filter((k) => slice[k] < 0);
    const moved = names.filter((k) => plain[k] !== work[k]);
    // Before the length is added, a typed -1 is still the number -1; a left-out one is already a place.
    const show = (k, v, raw) => (v === -1 && back && !(raw && slice[k] != null) ? BEFORE : String(v));
    const boxesFor = (values, { raw, on = [] } = {}) => [
      ...names.map((k) => ({ name: k, typed: slice[k], shown: show(k, values[k], raw), sub: slice[k] == null ? 'left empty' : `typed ${slice[k]}`, on: on.includes(k) })),
      { name: 'step', typed: slice.step, shown: String(work.step), sub: slice.step == null ? 'left empty' : `typed ${slice.step}`, on: on.includes('step') },
    ];
    const edges = (values, keys = names) => keys.map((k) => values[k]);

    const missing = [...names, 'step'].filter((k) => slice[k] == null);
    const why = back ? ' and the step is negative' : '';
    const said = {
      start: `start was left empty${why}, so it becomes ${back ? `${n - 1}, the last position` : '0'}.`,
      stop: `stop was left empty${why}, so it becomes ${back ? `the place ${BEFORE}` : `${n}, the length`}.`,
      step: 'step was left empty, so it is 1.',
    };
    add(missing.length ? missing.map((k) => said[k]).join(' ') : 'Nothing was left out.',
      { boxes: boxesFor(filled, { raw: true, on: missing }), edges: edges(filled, names.filter((k) => slice[k] == null)) }, { hide: negative.length > 0 });

    if (negative.length) {
      const asked = negative.find((k) => plain[k] >= 0);
      add(`Add the length to a negative number: ${negative.map((k) => `${k} is ${n} + (${slice[k]}) = ${plain[k]}`).join(', ')}.`,
        { boxes: boxesFor(plain, { raw: true, on: negative }), edges: edges(plain) }, { ask: asked && question(slice[asked]) });
    }
    if (moved.length) {
      const whereTo = (v) => (v < 0 ? `the place ${BEFORE}` : back && v === n - 1 ? `${v}, the last position` : String(v));
      add(`${moved.map((k) => `${plain[k]} is ${plain[k] < 0 ? 'before the start' : 'past the end'}, so it becomes ${whereTo(work[k])}.`).join(' ')} A slice never raises an error.`,
        { boxes: boxesFor(work, { on: moved }), edges: edges(work) });
    }

    const boxes = boxesFor(work);
    const count = order.length;
    if (!count) {
      add(`start (${place(work.start)}) does not come ${back ? 'after' : 'before'} stop (${place(work.stop)}), so nothing is taken. Result: []`,
        { boxes, edges: edges(work), says: '[]' }, { why: back ? 'With a negative step the walk goes from right to left.' : undefined });
    } else {
      const walks = Math.min(count, MAX_WALK);
      const askAt = Math.max(0, walks - 2);
      for (let i = 0; i < walks; i++) {
        const rest = i === walks - 1 ? order.slice(i) : [order[i]];
        const p = order[i];
        const reason = !back ? `comes before stop (${work.stop})` : work.stop < 0 ? 'is still inside the list' : `has not reached stop (${work.stop})`;
        add(rest.length > 1
          ? `Positions ${rest.join(', ')} follow in the same way: take ${rest.length} more items.`
          : `Position ${p} ${reason}: take ${quoted[p]}.`,
        { boxes, edges: edges(work), lit: rest, taken: i + rest.length }, {
          why: i ? `Add the step: ${order[i - 1]} + ${signed(work.step)} = ${p}.` : 'The walk begins at start.',
          ask: i === askAt ? {
            q: 'How many items will the result have?', kind: 'number', accept: count,
            reveal: `${count}: ${count === 1 ? 'position' : 'positions'} ${order.join(', ')}.`,
          } : undefined,
        });
      }
      const next = order.at(-1) + work.step;
      const ending = next < 0 ? `The next position would be ${BEFORE}, so the walk ends.`
        : next === work.stop ? `The next position is ${next}, which is stop, and stop is not included.`
          : `The next position is ${next}, past stop (${work.stop}), so the walk ends.`;
      add(`${ending} Result: ${listRepr(order.map((p) => items[p]))}. a is unchanged: a slice is a new list.`,
        { boxes, edges: edges(work), lit: order, taken: count });
    }
  }
  return { code: `a = ${listRepr(items)}\nresult = a[${slice.text}]`, steps };
}

/* ---------- flow: py-names ---------- */

const PAD = 6;

function namesFlow(input) {
  const items = parseList(input ?? '[1, 2, 3]');
  if (!items.length || items.length > 6) throw new Error('Write a short list such as [1, 2, 3].');
  const n = items.length;
  const first = items;
  const shared = [...items, '99'];
  const copy = [...shared, '100'];

  const draw = ({ names, one, two, fresh, output }) => (layer, api) => {
    const { narrow } = api;
    const x = narrow ? 1 : 190;
    const cw = Math.min(narrow ? 58 : 62, Math.floor((api.W - x - 2 * PAD - 2) / (n + 2)));
    const Y1 = narrow ? 82 : 34;
    const Y2 = narrow ? 240 : 168;
    const listBox = (id, y, list, lit) => {
      const g = api.g({ 'data-id': id });
      g.append(api.h('rect', { x, y, width: list.length * cw + 2 * PAD, height: 56, rx: 10, class: 'fb' }));
      list.forEach((item, i) => g.append(api.box(null, x + PAD + i * cw + 2, y + 8, cw - 4, 40, fitText(repr(item), cw - 8), { k: null, on: lit && i === list.length - 1 })));
    };
    const tag = (name, tx, ty, [x1, y1, x2, y2]) => {
      api.arrow(`to-${name}`, x1, y1, x2, y2, { on: names.at(-1) === name && fresh === 'name' });
      api.box(name, tx, ty, 52, 40, name, { mono: true, size: 18, on: names.at(-1) === name && fresh === 'name' });
    };
    listBox('L1', Y1, one, fresh === 'one');
    if (two) listBox('L2', Y2, two, fresh === 'two');
    if (narrow) {
      tag('a', 8, 4, [34, 46, 34, Y1 - 3]);
      if (names.includes('b')) tag('b', 76, 4, [102, 46, Math.min(102, x + one.length * cw), Y1 - 3]);
      if (names.includes('c')) tag('c', 8, Y2 - 78, [34, Y2 - 36, 34, Y2 - 3]);
    } else {
      tag('a', 24, 10, [80, 30, x - 4, 52]);
      if (names.includes('b')) tag('b', 24, 74, [80, 94, x - 4, 72]);
      if (names.includes('c')) tag('c', 24, Y2 + 8, [80, Y2 + 28, x - 4, Y2 + 28]);
    }
    if (output) {
      const y = Y2 + 92;
      api.text('prints', x + 2, y, 'print(a) shows', { muted: true });
      api.text('output', x + 2, y + 25, fitText(output, api.W - x - 4, true), { mono: true });
      api.text('same', x + 2, y + 56, 'a is b → True', { mono: true, k: 'a is b' });
      api.text('other', x + (narrow ? 176 : 190), y + 56, 'a is c → False', { mono: true, k: 'a is c' });
    }
  };
  const step = (line, caption, state, more = {}) => {
    const data = Object.fromEntries(state.names.map((name) => [name, listRepr(name === 'c' ? state.two : state.one)]));
    return { line, caption, render: draw(state), ...more, data: { ...data, ...more.data } };
  };

  return {
    code: `a = ${listRepr(items)}\nb = a\nb.append(99)\nc = a[:]\nc.append(100)\nprint(a)`,
    steps: [
      step(1, 'a is a name for a new list.', { names: ['a'], one: first, fresh: 'name' }),
      step(2, 'b = a makes no new list. b is a second name for the same one.', { names: ['a', 'b'], one: first, fresh: 'name' }, { why: 'a is b is True.' }),
      step(3, 'b.append(99) adds to the one list, so a shows the 99 too.', { names: ['a', 'b'], one: shared, fresh: 'one' }, {
        ask: {
          q: 'b.append(99) runs. How many items does a have now?', kind: 'number', accept: n + 1,
          reveal: `${n + 1}. a and b are one list, so a sees the 99 too.`,
        },
      }),
      step(4, 'a[:] is a slice of everything, and a slice is a new list. c is a name for the copy.', { names: ['a', 'b', 'c'], one: shared, two: shared, fresh: 'name' }),
      step(5, 'c.append(100) changes only the copy.', { names: ['a', 'b', 'c'], one: shared, two: copy, fresh: 'two' }, {
        ask: {
          // A list that already holds 100 would make the usual question wrong.
          q: items.includes('100') ? 'c.append(100) runs. Does a grow too?' : 'c.append(100) runs. Is 100 now in a?',
          choices: ['Yes', 'No'], accept: 'No', reveal: 'No. c is a separate list. Only b.append changed a.',
        },
      }),
      step(6, `print(a) shows ${listRepr(shared)}.`, { names: ['a', 'b', 'c'], one: shared, two: copy, output: listRepr(shared) }, {
        why: 'a and b name one list. c names another.',
        data: { 'a is b': 'True', 'a is c': 'False' },
      }),
    ],
  };
}

window.LA.flows.register('slice-steps', sliceFlow);
window.LA.flows.register('py-names', namesFlow);
