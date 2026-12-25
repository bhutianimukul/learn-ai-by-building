// "Keyword search: build BM25" lesson: the <bm25-box> and the flow "bm25-query".
// The documents are read from code/_lib/handbook.py, the file the Python cells use, so there is one copy of them.
// The scoring is copied from code/_lib/bm25.py. If that file changes, change this copy too.

/* ---------- BM25, as in bm25.py ---------- */

const tokenize = (text) => text.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) ?? [];

function buildIndex(docs) {
  const postings = new Map();
  const lengths = new Map();
  for (const [id, text] of docs) {
    const words = tokenize(text);
    lengths.set(id, words.length);
    for (const w of words) {
      if (!postings.has(w)) postings.set(w, new Map());
      postings.get(w).set(id, (postings.get(w).get(id) ?? 0) + 1);
    }
  }
  const total = [...lengths.values()].reduce((a, b) => a + b, 0);
  return { postings, lengths, average: total / lengths.size };
}

function idf(word, index) {
  const n = index.postings.get(word)?.size ?? 0;
  return Math.log(1 + (index.lengths.size - n + 0.5) / (n + 0.5));
}

const tfPart = (count, length, average, k1, b) => count / (count + k1 * (1 - b + (b * length) / average));

/** Every document that holds a query word, best first, with the points each word gave it. */
function search(query, index, { k1 = 1.2, b = 0.75, rare = true } = {}) {
  const found = new Map();
  for (const word of tokenize(query)) {
    for (const [id, count] of index.postings.get(word) ?? []) {
      const points = (rare ? idf(word, index) : 1) * tfPart(count, index.lengths.get(id), index.average, k1, b);
      if (!found.has(id)) found.set(id, { id, score: 0, parts: [] });
      const row = found.get(id);
      row.score += points;
      row.parts.push({ word, count, points });
    }
  }
  return [...found.values()].sort((x, y) => y.score - x.score || (x.id < y.id ? -1 : 1));
}

/* ---------- the documents ---------- */

const HANDBOOK = new URL('../code/_lib/handbook.py', import.meta.url);
let handbook = null; // {docs: Map(id -> doc), index} once read
let reading = null;

function readHandbook() {
  reading ??= fetch(HANDBOOK).then(async (r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const json = (await r.text()).match(/^DOCS = json\.loads\(r"""([\s\S]*?)"""\)/m)?.[1];
    if (!json) throw new Error('no documents in the file');
    const docs = new Map(JSON.parse(json).map((d) => [d.id, d]));
    handbook = { docs, index: buildIndex([...docs].map(([id, d]) => [id, `${d.title}. ${d.text}`])) };
    return handbook;
  }).catch((e) => { reading = null; throw e; });
  return reading;
}

/* ---------- small helpers ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const two = (x) => x.toFixed(2);
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const SHOWN = 5;
const EXAMPLES = ['What does error E41 mean?', 'How long does a pickup code work?', 'How large a refund can a support agent approve?', 'The doors are frozen shut'];
const START = { k1: 1.2, b: 0.75, rare: true };

/* ---------- <bm25-box> ---------- */

const CSS = `
.part > bm25-box { max-width: var(--wide); clear: right; }
bm25-box { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
bm25-box :is(p, ol, ul) { margin: 0; padding: 0; list-style: none; }
bm25-box li { margin: 0; }
bm25-box section { padding: var(--box); }
bm25-box section + section { border-top: 1px solid var(--line); }
.part bm25-box h4 { margin: 0 0 .6rem; }
bm25-box .kb-label { display: block; margin-bottom: .4rem; font-weight: 600; }
bm25-box input[type=text] { box-sizing: border-box; width: 100%; margin: 0; min-height: 2.75rem; }
bm25-box .kb-buttons { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .7rem; }
bm25-box .kb-buttons .btn { font-weight: 400; font-size: .875rem; }
bm25-box .kb-knobs { display: grid; grid-template-columns: 1fr 1fr auto auto; gap: 1rem 2rem; align-items: end; }
bm25-box .kb-knobs label { font-size: .9375rem; line-height: 1.4; }
bm25-box .kb-knobs output { font-variant-numeric: tabular-nums; font-weight: 600; }
bm25-box .kb-knobs input[type=range] { display: block; width: 100%; min-height: 2rem; margin: 0; }
bm25-box .kb-check { display: flex; gap: .5rem; align-items: center; min-height: 2.75rem; }
bm25-box .kb-check input { width: 1.1rem; height: 1.1rem; margin: 0; }
bm25-box .kb-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
bm25-box .kb-words { display: flex; flex-wrap: wrap; gap: .5rem; }
bm25-box .kb-words li { padding: .35rem .6rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font-size: .875rem; line-height: 1.45; }
bm25-box .kb-words b { display: block; font: 600 .9375rem/1.5 var(--mono); }
bm25-box .kb-words .none { border-style: dashed; color: var(--muted); }
bm25-box .kb-words .none b { text-decoration: line-through; }
bm25-box .kb-hits > li { padding: .75rem 0; border-top: 1px solid var(--line); }
bm25-box .kb-hits > li:first-child { padding-top: 0; border-top: 0; }
bm25-box .kb-top { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0 1rem; line-height: 1.5; }
bm25-box .kb-top .s { font-weight: 600; font-variant-numeric: tabular-nums; }
bm25-box .kb-bar { display: flex; gap: 2px; height: 10px; margin: .35rem 0; }
bm25-box .kb-bar i { display: block; height: 100%; border-radius: 2px; background: var(--muted); }
bm25-box .kb-hits > li:first-child .kb-bar i { background: var(--text); }
bm25-box .kb-parts { color: var(--muted); font-size: .875rem; line-height: 1.5; font-variant-numeric: tabular-nums; }
bm25-box details { margin-top: .25rem; font-size: .9375rem; line-height: 1.55; }
bm25-box summary { padding: .25rem 0; color: var(--muted); font-size: .875rem; cursor: pointer; }
bm25-box .kb-error { color: var(--bad); }
@container (max-width: 760px) { bm25-box .kb-knobs { grid-template-columns: 1fr 1fr; gap: .75rem 1.25rem; } }
@container (max-width: 480px) {
  bm25-box .kb-knobs { grid-template-columns: minmax(0, 1fr); }
  bm25-box .kb-buttons { display: grid; }
  bm25-box .kb-buttons .btn { justify-content: start; text-align: left; }
}
.kb-seg { fill: var(--muted); stroke: none; } .kb-seg.on { fill: var(--accent); }
.kb-base { stroke: var(--line); stroke-width: 1; }`;
if (!document.getElementById('bm25-box-css')) document.head.append(h('style', { id: 'bm25-box-css' }, CSS));

class Bm25Box extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    const uid = `kb-${Math.random().toString(36).slice(2, 8)}`;
    this.state = { query: this.getAttribute('query') ?? EXAMPLES[0], ...START };
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });

    this.query = h('input', { type: 'text', id: `${uid}-q`, maxlength: 200, autocomplete: 'off', spellcheck: 'false', oninput: () => this.set({ query: this.query.value }) });
    const slider = (key, label, max, step) => {
      const input = h('input', { type: 'range', id: `${uid}-${key}`, min: 0, max, step, oninput: () => this.set({ [key]: Number(input.value) }) });
      const out = h('output', { for: input.id });
      input.sync = () => { input.value = this.state[key]; out.textContent = two(this.state[key]); };
      return [h('div', {}, h('label', { for: input.id }, `${label} `, out), input), input];
    };
    const [k1, k1Input] = slider('k1', 'k1, how much repeats count:', 3, 0.1);
    this.k1 = k1Input;
    const [b, bInput] = slider('b', 'b, how much length counts:', 1, 0.05);
    this.b = bInput;
    this.rare = h('input', { type: 'checkbox', id: `${uid}-r`, onchange: () => this.set({ rare: this.rare.checked }) });
    this.words = h('ul', { class: 'kb-words' });
    this.count = h('p', { class: 'kb-note', role: 'status', style: 'margin-bottom:.75rem' });
    this.hits = h('ol', { class: 'kb-hits' });
    this.append(
      h('section', { 'aria-label': 'Question' },
        h('label', { class: 'kb-label', for: this.query.id }, 'Search the handbook'), this.query,
        h('div', { class: 'kb-buttons' }, ...EXAMPLES.map((q) => h('button', { type: 'button', class: 'btn', onclick: () => this.set({ query: q }) }, q)))),
      h('section', { 'aria-label': 'Settings' },
        h('div', { class: 'kb-knobs' }, k1, b,
          h('label', { class: 'kb-check', for: this.rare.id }, this.rare, 'rare words weigh more'),
          h('button', { type: 'button', class: 'btn ghost', onclick: () => this.set(START) }, 'Reset'))),
      h('section', { 'aria-label': 'Words of the question' }, h('h4', {}, 'The words, looked up in the index'), this.words),
      h('section', { 'aria-label': 'Results' }, h('h4', {}, 'Best documents'), this.count, this.hits));
    this.count.textContent = 'Reading the handbook…';
    readHandbook().then(() => this.set({}), () => {
      this.count.className = 'kb-error';
      this.count.textContent = 'The handbook could not be read. Reload the page to try again.';
    });
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  set(patch) {
    Object.assign(this.state, patch);
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { query, rare } = this.state;
    if (this.query.value !== query) this.query.value = query;
    this.k1.sync();
    this.b.sync();
    this.rare.checked = rare;
    if (!handbook) return;
    const { docs, index } = handbook;
    const words = [...new Set(tokenize(query))];
    this.words.replaceChildren(...(words.length ? words.map((w) => {
      const n = index.postings.get(w)?.size ?? 0;
      return h('li', { class: n ? '' : 'none' }, h('b', {}, w), n ? `in ${n} of ${docs.size} · weight ${rare ? two(idf(w, index)) : '1.00'}` : 'in no document');
    }) : [h('li', { class: 'none' }, 'Type a question above.')]));
    const found = search(query, index, this.state);
    this.count.textContent = found.length
      ? `${found.length} of ${docs.size} documents hold at least one of the words.${found.length > SHOWN ? ` The best ${SHOWN}:` : ''}`
      : words.length ? 'No document holds any of these words.' : '';
    const most = found[0]?.score || 1;
    this.hits.replaceChildren(...found.slice(0, SHOWN).map((r) => {
      const d = docs.get(r.id);
      return h('li', {},
        h('div', { class: 'kb-top' }, h('span', {}, d.title, h('span', { class: 'kb-note' }, ` · updated ${d.updated}`)), h('span', { class: 's' }, two(r.score))),
        h('div', { class: 'kb-bar', 'aria-hidden': 'true' }, ...r.parts.map((p) => h('i', { style: `width:${(97 * p.points) / most}%` }))),
        h('p', { class: 'kb-parts' }, r.parts.map((p) => `${p.word}${p.count > 1 ? ` ×${p.count}` : ''} ${two(p.points)}`).join('  +  ')),
        h('details', {}, h('summary', {}, 'Read it'), d.text));
    }));
  }
}

/* ---------- flow: bm25-query ---------- */

const MAX_WORDS = 7;

function bm25Query(input) {
  if (!handbook) throw Object.assign(new Error('The handbook is still loading.'), { notReady: true });
  const { docs, index } = handbook;
  const state = { query: EXAMPLES[0], ...START, ...(input ? JSON.parse(input) : {}) };
  const words = tokenize(state.query);
  if (!words.length) throw Object.assign(new Error('Type a question in the box above.'), { notReady: true });
  if (words.length > MAX_WORDS * 2) throw new Error(`This question has ${words.length} words. Use at most ${MAX_WORDS * 2} here.`);
  const found = search(state.query, index, state);
  // One step for each word that some document holds; words that no document holds share one step.
  const missing = [...new Set(words.filter((w) => !index.postings.has(w)))];
  const known = words.filter((w) => index.postings.has(w)).slice(0, MAX_WORDS);
  const left = words.filter((w) => index.postings.has(w)).length - known.length;
  const rows = found.slice(0, 4);
  const most = rows[0]?.score || 1;
  const weight = (w) => (state.rare ? idf(w, index) : 1);

  /** The points of one document after the first `done` words, one segment per word. */
  const segments = (id, done) => known.slice(0, done).map((word, i) => {
    const count = index.postings.get(word).get(id);
    return { i, points: count ? weight(word) * tfPart(count, index.lengths.get(id), index.average, state.k1, state.b) : 0 };
  });
  const table = (done, on) => (layer, api) => {
    const width = api.narrow ? 270 : 560;
    if (on != null) {
      const w = known[on];
      api.box('word', 10, 8, Math.max(110, 11 * w.length + 30), 46, w, { on: true, mono: true, k: 'word' });
      const x = Math.max(110, 11 * w.length + 30) + 24;
      if (api.narrow && x > 180) api.text('weight', 10, 74, `in ${index.postings.get(w).size} of ${docs.size}, weight ${two(weight(w))}`, { k: 'word' });
      else {
        api.text('in', x, 28, `in ${index.postings.get(w).size} of ${docs.size} documents`, { k: 'postings' });
        api.text('weight', x, 48, `weight ${two(weight(w))}`, { muted: true, k: 'word' });
      }
    }
    // Rows keep the order of the final ranking, so nothing jumps; the bars grow.
    rows.forEach((r, j) => {
      const y = 100 + j * 48;
      const parts = segments(r.id, done);
      const score = parts.reduce((s, p) => s + p.points, 0);
      api.text(`t-${r.id}`, 10, y, cut(docs.get(r.id).title, api.narrow ? 38 : 60), {});
      api.h('line', { 'data-id': `l-${r.id}`, class: 'kb-base', x1: 10, y1: y + 22, x2: 10 + width, y2: y + 22 });
      let x = 10;
      for (const p of parts) {
        const w = (p.points / most) * width;
        api.h('rect', { 'data-id': `s-${r.id}-${p.i}`, class: `kb-seg${p.i === on ? ' on' : ''}`, x, y: y + 9, width: Math.max(0, w - (w > 3 ? 2 : 0)), height: 12 });
        x += w;
      }
      api.text(`n-${r.id}`, 10 + width + 12, y + 20, two(score), { mono: true });
    });
  };
  const list = (layer, api) => {
    let x = 10;
    let y = 14;
    words.slice(0, MAX_WORDS * 2).forEach((w, i) => {
      const width = 9.5 * w.length + 26;
      if (x + width > api.W - 10) { x = 10; y += 52; }
      api.box(`w-${i}`, x, y, width, 40, w, { mono: true, dim: !index.postings.has(w), k: 'words' });
      x += width + 10;
    });
  };

  const steps = [{ caption: `The question becomes ${words.length} ${words.length === 1 ? 'word' : 'words'}, in lower case.`, why: missing.length ? `Faded: in no document (${missing.join(', ')}). They cannot help or hurt.` : 'Every one of them is in the index.', render: list, data: { words } }];
  if (!rows.length) {
    steps.push({ caption: 'No list to read, so no document gets a point.', why: 'Keyword search has nothing to say here.', render: list, data: { words } });
    return { height: 200, steps };
  }
  const total = (w) => (index.postings.get(w).get(rows[0].id) ? weight(w) * tfPart(index.postings.get(w).get(rows[0].id), index.lengths.get(rows[0].id), index.average, state.k1, state.b) : 0);
  const distinct = [...new Set(known)];
  const strongest = [...distinct].sort((a, b) => total(b) * known.filter((w) => w === b).length - total(a) * known.filter((w) => w === a).length)[0];
  known.forEach((w, i) => {
    const post = index.postings.get(w);
    steps.push({
      caption: `Read the list of "${w}": ${post.size} ${post.size === 1 ? 'document' : 'documents'}.`,
      why: i === 0 ? 'The other documents are not opened.' : post.size > docs.size / 2 ? 'Most documents hold it, so it says little about any of them.' : '',
      render: table(i + 1, i),
      data: { word: { word: w, documents: post.size, weight: Number(weight(w).toFixed(3)) }, postings: Object.fromEntries(post) },
      ...(i === 0 && distinct.length > 1 ? { ask: { q: 'Which word will give the winning document the most points?', choices: distinct, accept: strongest, reveal: `"${strongest}". ${state.rare ? 'A word counts more when few documents hold it, and a little more when this document repeats it.' : 'Rare words do not weigh more now: you switched that off. Repeats and length decide.'}` } } : {}),
    });
  });
  const tie = rows[1] && Math.abs(rows[0].score - rows[1].score) < 1e-9;
  steps.push({
    caption: tie ? 'A tie at the top. The order of the ids decides, not the content.' : `Sort by total. "${docs.get(rows[0].id).title}" wins with ${two(rows[0].score)}.`,
    why: left > 0 ? `This player shows the first ${MAX_WORDS} known words. The box above counts all ${left + known.length}.` : `Only the best ${rows.length} are drawn.`,
    render: table(known.length, null),
    data: { ranking: rows.map((r) => ({ id: r.id, score: Number(r.score.toFixed(3)) })) },
  });
  return { height: 300, steps };
}

if (!customElements.get('bm25-box')) customElements.define('bm25-box', Bm25Box);
window.LA.flows.register('bm25-query', bm25Query);
