// "Remove duplicates, clean, filter" lesson: the <copy-door> and the flow "copy-meets-bucket".
// The rows are read from code/_lib/hundred_rows.py (made up). normal, pieces, AB, signature and jaccard are ports of
// code/_lib/copy_pool.py: if that file changes, change this copy too.

/* ---------- the port ---------- */

const PRIME = 2 ** 31 - 1;
export const normal = (text) => (text.toLowerCase().replace(/<[^>]*>|&\w+;/g, ' ').match(/[a-z0-9]+/g) ?? []).join(' ');
export function pieces(text, n = 3) {
  const w = normal(text).split(' ');
  return new Set(Array.from({ length: Math.max(1, w.length - n + 1) }, (_, i) => w.slice(i, i + n).join(' ')));
}
export function compare(a, b) {
  const shared = [...a].filter((p) => b.has(p)).length;
  const all = a.size + b.size - shared;
  return { shared, all, jaccard: shared / all };
}
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
/** crc32 of ASCII text: a normal text holds only a-z, 0-9 and spaces. */
export function number(piece) {
  let c = 0xffffffff;
  for (let i = 0; i < piece.length; i++) c = CRC[(c ^ piece.charCodeAt(i)) & 255] ^ (c >>> 8);
  return ((c ^ 0xffffffff) >>> 0) % PRIME;
}
// Every product below stays under 2 ** 53, so plain numbers are exact.
const AB = (() => { let s = 2026; const next = () => { s = (s * 48271) % PRIME; return s; }; return Array.from({ length: 64 }, () => { const a = (next() % 2 ** 20) + 1; return [a, next()]; }); })();
export function signature(set) {
  const numbers = [...set].map(number);
  return AB.map(([a, b]) => Math.min(...numbers.map((x) => (a * x + b) % PRIME)));
}
/** Which of the 64 places agree, and which whole bands do. */
export function agree(x, y, perBand) {
  const same = x.map((v, i) => v === y[i]);
  const bands = Array.from({ length: 64 / perBand }, (_, b) => same.slice(b * perBand, (b + 1) * perBand).every(Boolean));
  return { same, bands, count: same.filter(Boolean).length, whole: bands.filter(Boolean).length };
}
export const readRows = (py) => JSON.parse(py.match(/^RAW = json\.loads\(r"""([\s\S]*?)"""\)/m)[1]).map(([, ask, reply], i) => ({ id: `r${String(i + 1).padStart(3, '0')}`, ask, reply }));

const LIMIT = 0.5;
const CHOICE = ['r002', 'r003','r010', 'r014', 'r054', 'r100'];
const whole = (x) => Math.round(x * 100);

/* ---------- <copy-door> ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids.filter((x) => x != null));
  return n;
};
const CSS = `
.part > copy-door { max-width: var(--wide); clear: right; }
copy-door { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
copy-door section { padding: var(--box); }
copy-door section + section { border-top: 1px solid var(--line); }
copy-door p { margin: 0; line-height: 1.6; }
copy-door .cd-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem 1.75rem; }
copy-door label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
copy-door select { box-sizing: border-box; width: 100%; min-height: 2.75rem; margin: 0; }
copy-door textarea { box-sizing: border-box; width: 100%; min-height: 8rem; margin: 0; padding: .6rem .75rem; font: inherit; line-height: 1.6; }
copy-door .cd-text { margin-top: .8rem; overflow-wrap: anywhere; }
copy-door .cd-buttons { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .8rem; }
copy-door .cd-bands { display: flex; flex-wrap: wrap; gap: .5rem .6rem; margin: .9rem 0; }
copy-door .cd-band { display: flex; gap: 2px; padding: 3px; border: 1px solid var(--line); border-radius: 4px; }
copy-door .cd-band.whole { border-color: var(--accent); }
copy-door .cd-band i { width: .7rem; height: .9rem; border-radius: 2px; background: var(--line); }
copy-door .cd-band i.same { background: var(--muted); }
copy-door .cd-band.whole i { background: var(--accent); }
copy-door p + p { margin-top: .35rem; }
@container (max-width: 560px) { copy-door .cd-two { grid-template-columns: minmax(0, 1fr); } }
.cd-cell { fill: var(--line); } .cd-cell.same { fill: var(--muted); } .cd-cell.whole { fill: var(--accent); }
.cd-frame { fill: none; stroke: var(--line); } .cd-frame.whole { stroke: var(--accent); }`;

let loading;
const load = () => {
  loading ??= fetch(new URL('../code/_lib/hundred_rows.py', import.meta.url)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })
    .then(readRows).catch((e) => { loading = undefined; throw e; });
  return loading;
};

const EDITS = {
  'Add a greeting': (t) => `Hi! ${t} Have a good ride!`,
  'Drop a word': (t) => { const w = t.split(/\s+/); if (w.length > 5) w.splice(Math.floor(w.length / 2), 1); return w.join(' '); },
  'Capitals and tags': (t) => `<p>${t.toUpperCase()}</p>`,
  'Change a number': (t) => (/\d/.test(t) ? t.replace(/\d+/, (n) => String(Number(n) + 5)) : `${t} It costs 5 euros.`),
};

const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
class CopyDoor extends Base {
  connectedCallback() {
    if (this.started) return;
    this.started = true;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.append(el('section', {}, el('p', {}, 'Reading the rows…')));
    load().then((rows) => this.build(rows)).catch(() => { this.replaceChildren(el('section', {}, el('p', {}, 'The rows could not be read. Reload the page to try again.'))); });
  }

  build(rows) {
    this.rows = rows;
    this.signs = rows.map((r) => signature(pieces(`${r.ask} ${r.reply}`)));
    const uid = `cd-${Math.random().toString(36).slice(2, 8)}`;
    const button = (label, onclick, cls = 'btn') => el('button', { type: 'button', class: cls, onclick }, label);
    this.pick = el('select', { id: `${uid}-row`, onchange: () => this.start() }, ...CHOICE.map((id) => el('option', { value: id }, rows.find((r) => r.id === id).ask)));
    this.original = el('p', { class: 'cd-text' });
    this.area = el('textarea', { id: `${uid}-copy`, spellcheck: 'false', oninput: () => this.draw() });
    this.bands = el('select', { id: `${uid}-bands`, onchange: () => this.draw() }, ...[2, 4, 8, 16].map((r) => el('option', { value: r }, `${64 / r} bands of ${r}`)));
    this.bands.value = '4';
    this.strip = el('div', { class: 'cd-bands', role: 'img' });
    this.key = el('p');
    this.met = el('p');
    this.real = el('p');
    this.crowd = el('p');
    this.replaceChildren(
      el('section', { class: 'cd-two' },
        el('div', {}, el('label', { for: this.pick.id }, 'Row'), this.pick, this.original),
        el('div', {}, el('label', { for: this.area.id }, 'The copy. Change it.'), this.area,
          el('div', { class: 'cd-buttons' }, ...Object.entries(EDITS).map(([name, edit]) => button(name, () => { this.area.value = edit(this.area.value); this.draw(); })), button('Start again', () => this.start(), 'btn ghost')))),
      el('section', {}, el('label', { for: this.bands.id }, 'How the 64 numbers are cut'), this.bands, this.strip,
        el('div', { role: 'status' }, this.key, this.met, this.real, this.crowd)));
    this.start();
  }

  get base() { const r = this.rows.find((x) => x.id === this.pick.value); return `${r.ask} ${r.reply}`; }

  get value() { return this.rows ? JSON.stringify({ a: this.base, b: this.area.value, perBand: Number(this.bands.value) }) : undefined; }

  start() {
    this.area.value = EDITS['Add a greeting'](this.base);
    this.draw();
  }

  draw() {
    const [a, b, perBand] = [this.base, this.area.value, Number(this.bands.value)];
    this.original.textContent = a;
    const [x, y] = [pieces(a), pieces(b)];
    const [sx, sy] = [signature(x), signature(y)];
    const { same, bands, count, whole: hits } = agree(sx, sy, perBand);
    const { shared, all, jaccard } = compare(x, y);
    this.strip.replaceChildren(...bands.map((hit, n) => el('span', { class: `cd-band${hit ? ' whole' : ''}` }, ...same.slice(n * perBand, (n + 1) * perBand).map((s) => el('i', { class: s ? 'same' : '' })))));
    this.strip.setAttribute('aria-label', `${count} of 64 numbers agree. ${hits} of ${bands.length} bands agree completely.`);
    const line = (node, head, text) => node.replaceChildren(el('strong', {}, `${head} `), text);
    line(this.key, 'Same key?', normal(a) === normal(b) ? 'Yes. An exact copy after cleaning.' : 'No. Step 1 does not catch it.');
    line(this.met, hits ? 'They meet.' : 'They never meet.', `${count} of 64 numbers agree, and ${hits} of ${bands.length} bands agree completely.`);
    line(this.real, `${whole(jaccard)}% alike.`, `${shared} pieces in both, ${all} in all. ${!hits ? 'But nobody looks, because they never met.' : jaccard >= LIMIT ? 'At least 50%, so it is caught as a copy.' : 'Less than 50%, so both stay.'}`);
    const others = this.signs.filter((s) => agree(s, sy, perBand).whole).length;
    line(this.crowd, 'Work:', `your copy meets ${others} of the 100 rows, so ${others} comparison${others === 1 ? '' : 's'} instead of 100.`);
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: copy-meets-bucket ---------- */

const wrap = (text, width, most) => {
  const lines = [''];
  for (const word of text.split(/\s+/)) {
    const next = lines.at(-1) ? `${lines.at(-1)} ${word}` : word;
    if (next.length <= width || !lines.at(-1)) lines[lines.length - 1] = next; else lines.push(word);
  }
  const kept = lines.slice(0, most).map((l) => (l.length > width ? `${l.slice(0, width - 1)}…` : l));
  if (lines.length > most) kept[most - 1] = `${kept[most - 1].slice(0, width - 1)}…`;
  return kept;
};

export function copyFlow(input) {
  if (!input) throw Object.assign(new Error('Wait until the two texts are on the screen above.'), { notReady: true });
  const { a, b, perBand } = JSON.parse(input);
  const [x, y] = [pieces(a), pieces(b)];
  const { shared, all, jaccard } = compare(x, y);
  const { same, bands, count, whole: hits } = agree(signature(x), signature(y), perBand);
  const nBands = bands.length;
  const caught = hits > 0 && jaccard >= LIMIT;
  const texts = (layer, api) => {
    let at = 24;
    for (const [name, text] of [['row', a], ['copy', b]]) {
      api.text(`n-${name}`, 14, at, name, { muted: true, k: null });
      const lines = wrap(text, api.narrow ? 40 : 84, 5);
      lines.forEach((l, i) => api.text(`${name}-${i}`, 14, at + 24 + i * 21, l, { size: 15, k: null }));
      at += 24 + lines.length * 21 + 20;
    }
  };
  const bar = (layer, api) => {
    const W = api.narrow ? 330 : 680;
    let at = 14;
    [['only the row', x.size - shared], ['both', shared], ['only the copy', y.size - shared]].forEach(([name, k], i) => {
      const w = Math.max(2, (W * k) / all);
      api.box(`bar-${i}`, at, 30, w, 44, w > 28 ? String(k) : '', { on: i === 1, rx: 4, k: null });
      at += w;
      api.text(`bn-${i}`, 14, 104 + i * 22, `${name}: ${k}`, { muted: i !== 1, k: null });
    });
  };
  const cells = (marked) => (layer, api) => {
    const s = api.narrow ? 17 : 26, gap = api.narrow ? 6 : 14, perLine = 16;
    for (let i = 0; i < 64; i++) {
      const col = i % perLine, line = Math.floor(i / perLine), band = Math.floor(i / perBand);
      const cx = 14 + col * s + Math.floor(col / perBand) * gap, cy = 24 + line * (s + 14);
      const on = marked && bands[band];
      if (i % perBand === 0) api.h('rect', { 'data-id': `f-${band}`, class: `cd-frame${on ? ' whole' : ''}`, x: cx - 3, y: cy - 3, width: perBand * s + 3, height: s + 3, rx: 4 });
      api.h('rect', { 'data-id': `c-${i}`, class: `cd-cell${on ? ' whole' : same[i] ? ' same' : ''}`, x: cx, y: cy, width: s - 3, height: s - 3, rx: 2 });
    }
    api.text('legend', 14, 24 + 4 * (s + 14) + 14, 'light: the two texts have the same number', { muted: true, size: 14, k: null });
  };
  const end = (layer, api) => {
    const w = api.narrow ? 332 : 330;
    api.box('e-met', 14, 24, w, 56, hits ? 'they meet' : 'they never meet', { sub: `${hits} of ${nBands} bands`, on: hits > 0, k: null });
    api.box('e-real', api.narrow ? 14 : 370, api.narrow ? 96 : 24, w, 56, hits ? `${whole(jaccard)}% alike` : 'not compared', { sub: hits ? 'compared for real' : 'nobody looks', on: caught, k: null });
  };
  return {
    height: 170,
    steps: [
      { caption: normal(a) === normal(b) ? 'Two texts. After cleaning they are equal, so Step 1 already catches the copy.' : 'Two texts. Their keys differ, so Step 1 does not help.', render: texts, data: { keys: [normal(a).slice(0, 80), normal(b).slice(0, 80)] } },
      { caption: `Cut into pieces of three words: ${shared} in both, ${all} in all.`, why: `That is ${whole(jaccard)}% alike. The buckets do not know this number yet.`, render: bar, data: { shared, all } },
      { caption: 'Each text becomes 64 numbers. A light cell means that both have the same number there.', why: `The frames are the ${nBands} bands of ${perBand}.`, render: cells(false), data: { bands: nBands, 'numbers in a band': perBand } },
      { caption: `${hits} of ${nBands} bands agree completely.`, why: `${count} of 64 numbers agree, an estimate of ${whole(count / 64)}%.`, render: cells(true), data: { agree: count, 'whole bands': hits },
        ask: { q: `In how many of the ${nBands} bands do all ${perBand} numbers agree? Count the frames that are light all through.`, kind: 'number', accept: hits, tolerance: 0, reveal: `${hits}. One would be enough to meet.` } },
      { caption: caught ? 'Caught: they met, and the real comparison says at least 50%.' : hits ? 'They met, but less than 50% is shared. Both stay.' : jaccard >= LIMIT ? 'Missed: alike enough, but no band agrees. No error, no log line.' : 'Never compared, and rightly so.',
        why: caught && /\d/.test(a) && (a.match(/\d+/g) ?? []).join() !== (b.match(/\d+/g) ?? []).join() ? 'Look at the numbers in the two texts. They differ, so this may be another fact and not a copy.' : undefined, render: end, data: { jaccard: jaccard.toFixed(2) } },
    ],
  };
}

if (typeof window !== 'undefined') {
  if (!document.getElementById('copy-door-css')) document.head.append(el('style', { id: 'copy-door-css' }, CSS));
  if (!customElements.get('copy-door')) customElements.define('copy-door', CopyDoor);
  window.LA.flows.register('copy-meets-bucket', (input) => copyFlow(input));
}
