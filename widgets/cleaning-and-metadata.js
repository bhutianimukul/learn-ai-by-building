// "Getting data in 4: cleaning and metadata" lesson: the <twin-lab> and the flow "two-copies-compared".
// The documents are read from code/_lib/clean_docs.py. clean, body, shingles, jaccard and readDate are ports of the
// functions there: if that file changes, change this copy too.

/* ---------- the port ---------- */

const INVISIBLE = /[\u00ad\u200b\u200c\u200d\u2060\ufeff]/g;
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

export const clean = (text) => text.normalize('NFKC').replace(INVISIBLE, '').split('\n').map((l) => l.split(/\s+/).filter(Boolean).join(' ')).filter(Boolean).join('\n');
export const body = (text) => clean(text).split('\n').filter((l) => !l.startsWith('Updated:')).map((l) => l.replace(/^[# ]+/, '')).join('\n');
export const wordsOf = (text) => body(text).toLowerCase().match(/[a-z0-9]+/g) ?? [];
export function shingles(text, n = 3) {
  const w = wordsOf(text);
  return new Set(w.slice(0, Math.max(0, w.length - n + 1)).map((_, i) => w.slice(i, i + n).join(' ')));
}
export function compare(a, b, n = 3) {
  const [x, y] = [shingles(a, n), shingles(b, n)];
  const shared = [...x].filter((s) => y.has(s)).length;
  const all = x.size + y.size - shared;
  return { shared, all, sizes: [x.size, y.size], jaccard: all ? shared / all : 1 };
}
export function readDate(text) {
  const line = text.match(/^Updated: (.+)$/m)?.[1];
  if (!line) return null;
  if (/^\d{4}-\d\d-\d\d$/.test(line)) return line;
  const m = line.match(/^(\d{1,2}) ([A-Za-z]+) (\d{4})$/);
  const month = m ? MONTHS.indexOf(m[2].toLowerCase()) + 1 : 0;
  return month ? `${m[3]}-${String(month).padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
}
export const readFile = (py) => JSON.parse(py.match(/^DOCS = json\.loads\(r"""([\s\S]*?)"""\)/m)[1]);

/* ---------- <twin-lab> ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids.filter((x) => x != null));
  return n;
};
const DOC_NAMES = { 'returns-web': 'Returns, web page', 'returns-news': 'Returns, newsletter link', 'returns-pdf': 'Returns, PDF leaflet', 'returns-2025': 'Returns, wiki of 2025', opening: 'Opening hours', prices: 'Prices' };
const START = { a: 'returns-web', b: 'returns-news', n: 3, limit: 60 };
const whole = (x) => Math.round(x * 100 - 1e-9);          // 62.5 becomes 62, as in the cells
const percent = (x) => `${whole(x)}%`;
const SIGNS = { '\u00a0': '[no-break space]', '\u200b': '[zero width]', '\u00ad': '[soft hyphen]', '\ufb01': '[fi as one sign]', '\ufb02': '[fl as one sign]' };

const CSS = `
.part > twin-lab { max-width: var(--wide); clear: right; }
twin-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
twin-lab section { padding: var(--box); }
twin-lab section + section { border-top: 1px solid var(--line); }
twin-lab .tl-two { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem 1.75rem; }
twin-lab label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
twin-lab select { box-sizing: border-box; width: 100%; min-height: 2.75rem; margin: 0; }
twin-lab input[type=range] { width: 100%; min-height: 2rem; margin: 0; }
twin-lab .tl-text { margin: .8rem 0 0; font-size: .9375rem; line-height: 1.7; overflow-wrap: anywhere; white-space: pre-line; }
twin-lab .tl-only { text-decoration: underline; text-decoration-color: var(--bad); text-decoration-thickness: 2px; text-underline-offset: .2em; }
twin-lab .tl-sign { color: var(--bad); font: .8125rem var(--mono); }
twin-lab .tl-says { margin: 0; line-height: 1.6; }
twin-lab .tl-says + .tl-says { margin-top: .35rem; }
twin-lab .tl-says strong { font-weight: 600; }
@container (max-width: 560px) { twin-lab .tl-two { grid-template-columns: minmax(0, 1fr); } }`;

let loading;
let DATA;
const load = () => {
  loading ??= fetch(new URL('../code/_lib/clean_docs.py', import.meta.url)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })
    .then((t) => { DATA = readFile(t); return DATA; }).catch((e) => { loading = undefined; throw e; });
  return loading;
};
const docOf = (id, data = DATA) => data.find((d) => d.id === id);

const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
class TwinLab extends Base {
  connectedCallback() {
    if (this.state) return;
    this.state = { ...START };
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `tl-${Math.random().toString(36).slice(2, 8)}`;
    const choose = (field, label) => {
      const list = el('select', { id: `${uid}-${field}`, onchange: () => this.set(field, list.value) }, ...Object.entries(DOC_NAMES).map(([value, name]) => el('option', { value }, name)));
      list.value = START[field];
      const box = el('p', { class: 'tl-text' }, 'Reading the documents…');
      return [box, el('div', {}, el('label', { for: list.id }, label), list, box)];
    };
    const [boxA, partA] = choose('a', 'First document');
    const [boxB, partB] = choose('b', 'Second document');
    Object.assign(this, { boxA, boxB, labels: [] });
    const slide = (field, name, min, max, step, unit) => {
      const label = el('label', { for: `${uid}-${field}` });
      const range = el('input', { id: `${uid}-${field}`, type: 'range', min, max, step, value: START[field], oninput: () => this.set(field, Number(range.value)) });
      this.labels.push(() => { label.textContent = `${name}: ${this.state[field]}${unit}`; });
      return el('div', {}, label, range);
    };
    this.same = el('p', { class: 'tl-says' });
    this.near = el('p', { class: 'tl-says' });
    this.dates = el('p', { class: 'tl-says' });
    this.append(el('section', {}, el('div', { class: 'tl-two' }, slide('n', 'Words in one piece', 1, 6, 1, ''), slide('limit', 'Call them near-duplicates from', 0, 100, 5, '%'))),
      el('section', { role: 'status' }, this.same, this.near, this.dates),
      el('section', { class: 'tl-two' }, partA, partB));
    this.labels.forEach((f) => f());
    load().then(() => this.set()).catch(() => { boxA.textContent = 'The documents could not be read. Reload to try again.'; boxB.textContent = ''; });
  }

  get value() { return this.state && DATA ? JSON.stringify(this.state) : undefined; }

  set(field, value) {
    if (field) this.state[field] = value;
    this.labels.forEach((f) => f());
    if (!DATA) return;
    const { a, b, n, limit } = this.state;
    const [x, y] = [docOf(a), docOf(b)];
    const raw = x.text === y.text, cleaned = clean(x.text).toLowerCase() === clean(y.text).toLowerCase();
    const r = compare(x.text, y.text, n);
    this.same.replaceChildren(el('strong', {}, 'Same fingerprint? '), `As they came: ${raw ? 'yes' : 'no'}. After cleaning: ${cleaned ? 'yes' : 'no'}.`);
    this.near.replaceChildren(el('strong', {}, `Similarity ${percent(r.jaccard)}. `), `${r.shared} pieces in both, ${r.all} different pieces in all. ${r.jaccard * 100 >= limit ? 'Near-duplicates' : 'Not near-duplicates'} at your limit.`);
    this.dates.replaceChildren(el('strong', {}, 'Updated: '), `${readDate(x.text) ?? 'unknown'} and ${readDate(y.text) ?? 'unknown'}.`);
    const mark = (box, me, other) => {
      const theirs = new Set(wordsOf(other.text));
      box.replaceChildren(...me.text.split(/(\s+)/).flatMap((word) => {
        const pieces = word.split(/([\u00a0\u200b\u00ad\ufb01\ufb02])/).filter(Boolean).map((p) => (SIGNS[p] ? el('span', { class: 'tl-sign' }, SIGNS[p]) : p));
        const plain = clean(word).toLowerCase().match(/[a-z0-9]+/g) ?? [];
        return plain.some((w) => !theirs.has(w)) && !me.text.includes(`Updated: ${word}`) ? [el('span', { class: 'tl-only' }, ...pieces)] : pieces;
      }));
    };
    mark(this.boxA, x, y);
    mark(this.boxB, y, x);
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: two-copies-compared ---------- */

export function twoCopies(input, data = DATA) {
  if (!input || !data) throw Object.assign(new Error('Choose two documents above first.'), { notReady: true });
  const { a, b, n, limit } = JSON.parse(input);
  const [x, y] = [docOf(a, data), docOf(b, data)];
  const names = [DOC_NAMES[a], DOC_NAMES[b]];
  const [raw, cleaned] = [x.text === y.text, clean(x.text).toLowerCase() === clean(y.text).toLowerCase()];
  const r = compare(x.text, y.text, n);
  const [wx, wy] = [wordsOf(x.text), wordsOf(y.text)];
  const near = r.jaccard * 100 >= limit;
  const dates = [readDate(x.text), readDate(y.text)];
  const first = wx.slice(0, 7);
  const pair = (labels, subs, opts = {}) => (layer, api) => labels.forEach((label, i) => {
    const [px, py, w] = api.narrow ? [20, 16 + i * 84, 320] : [30 + i * 340, 40, 320];
    api.box(`doc-${i}`, px, py, w, 62, label, { sub: subs[i], size: 15, k: null, ...opts });
  });
  const odd = (t) => (t.match(/[\u00a0\u200b\u00ad\ufb01\ufb02]/g) ?? []).length;
  const chars = (k) => `${k} unusual sign${k === 1 ? '' : 's'}`;
  return {
    height: 180,
    steps: [
      { caption: raw ? 'Two texts arrive. Letter by letter they are the same.' : 'Two texts arrive. As stored, they differ.', why: `Unusual signs: no-break spaces, zero-width spaces, soft hyphens, fi and fl as one sign.`, render: pair(names, [chars(odd(x.text)), chars(odd(y.text))]), data: { first: x.text.slice(0, 160), second: y.text.slice(0, 160) } },
      { caption: cleaned ? 'After cleaning they are equal. One fingerprint, one copy to keep.' : 'After cleaning they still differ.', why: cleaned ? 'You could stop here. The rest shows what the second test says.' : 'So the fingerprint cannot help, and you need a measure of "nearly".', render: pair(names, [`${wx.length} words`, `${wy.length} words`], { on: cleaned }), data: { first: body(x.text).slice(0, 160), second: body(y.text).slice(0, 160) },
        ask: { q: 'Will the two have the same fingerprint after cleaning?', kind: 'text', choices: ['yes', 'no'], accept: cleaned ? 'yes' : 'no', reveal: cleaned ? 'Yes. The differences were only signs that you cannot see.' : 'No. At least one word is different, or in another place.' } },
      { caption: `Cut each text into pieces of ${n} word${n === 1 ? '' : 's'}. Every piece starts one word later.`, why: `${names[0]} has ${r.sizes[0]} different pieces, ${names[1]} has ${r.sizes[1]}.`, render: (layer, api) => {
        const w = api.narrow ? 82 : 92, per = api.narrow ? 4 : 7;
        first.forEach((word, i) => api.box(`w-${i}`, 8 + (i % per) * (w + 5), 24 + Math.floor(i / per) * 56, w, 42, word, { size: 14, on: i < n, k: null }));
        api.text('says', 8, api.narrow ? 158 : 104, `the first piece: ${first.slice(0, n).join(' ').slice(0, 34)}`, { muted: true, k: null });
      }, data: { pieces: [...shingles(x.text, n)].slice(0, 4) } },
      { caption: `${r.shared} pieces are in both texts. ${r.all} different pieces exist in all.`, render: (layer, api) => {
        const W = api.narrow ? 320 : 660, x0 = api.narrow ? 20 : 30, only = [r.sizes[0] - r.shared, r.sizes[1] - r.shared];
        const parts = [['only the first', only[0]], ['both', r.shared], ['only the second', only[1]]];
        let at = x0;
        parts.forEach(([name, k], i) => {
          const w = Math.max(2, (W * k) / r.all);
          api.box(`bar-${i}`, at, 50, w, 44, w > 26 ? String(k) : '', { on: i === 1, k: null, rx: 4 });
          at += w;
          api.text(`bar-name-${i}`, x0, 122 + i * 20, `${name}: ${k}`, { muted: i !== 1, k: null });
        });
      }, data: { shared: r.shared, all: r.all } },
      { caption: `${r.shared} / ${r.all} = ${percent(r.jaccard)}.`, why: 'This share is called the Jaccard index.', render: pair(names, ['', '']), data: { jaccard: r.jaccard.toFixed(3) },
        ask: { q: `${r.shared} of ${r.all}: how similar are the two, in percent?`, kind: 'number', accept: whole(r.jaccard), tolerance: 1, reveal: `${percent(r.jaccard)}.` } },
      { caption: near ? `At or above your limit of ${limit}%: near-duplicates.` : `Below your limit of ${limit}%: two different documents.`,
        why: near && dates[0] !== dates[1] ? 'Look at the dates. This may be an old and a new version, and only one of them is right.' : near ? 'The dates agree, so either one can stay.' : a === b ? undefined : 'Both stay in the index.',
        render: pair(names, dates.map((d) => `updated ${d ?? 'unknown'}`), { on: near }), data: { dates } },
    ],
  };
}

if (typeof window !== 'undefined') {
  if (!document.getElementById('twin-lab-css')) document.head.append(el('style', { id: 'twin-lab-css' }, CSS));
  if (!customElements.get('twin-lab')) customElements.define('twin-lab', TwinLab);
  window.LA.flows.register('two-copies-compared', (input) => twoCopies(input));
}
