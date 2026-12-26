// "pgvector" lesson: the <sql-desk> box and the flow "one-statement".
// The word search and the fusion are ports of code/_lib/pg_shelf.py. If that file changes, change this one too.
// No Postgres runs here: the SQL is shown, and its result is computed by the port. The line about the index is the README's rule.
import { h, loadHandbook } from './handbook-search.js';

const START = 'What does error E41 mean?';
const TEAMS = ['all', 'support', 'engineering', 'field', 'people'];

/* ---------- the word search, as in pg_shelf.py ---------- */

const STOP = new Set(`i me my myself we our ours ourselves you your yours yourself yourselves he him his himself she her hers herself it its
itself they them their theirs themselves what which who whom this that these those am is are was were be been being have has had
having do does did doing a an the and but if or because as until while of at by for with about against between into through during
before after above below to from up down in out on off over under again further then once here there when where why how all any both
each few more most other some such no nor not only own same so than too very s t can will just don should now`.split(/\s+/));

export const wordsOf = (text) => (text.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => !STOP.has(w))
  .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w));

const byId = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** Everything about one query. `state` is {mode, any, team, order}, `cosines` a Map id -> similarity to the question. */
export function answer(docs, text, cosines, { mode, any, team }) {
  const kept = [...docs.values()].filter((d) => team === 'all' || d.team === team).map((d) => d.id);
  const wanted = [...new Set(wordsOf(text))];
  const meaning = kept.map((id) => ({ id, distance: 1 - cosines.get(id) })).sort((a, b) => a.distance - b.distance).slice(0, 20);
  const words = kept.map((id) => {
    const d = docs.get(id);
    const list = wordsOf(`${d.title}. ${d.text}`);
    const have = new Set(list);
    const fits = wanted.length > 0 && (any ? wanted.some((w) => have.has(w)) : wanted.every((w) => have.has(w)));
    return { id, fits, hits: list.filter((w) => wanted.includes(w)).length };
  }).filter((r) => r.fits).sort((a, b) => b.hits - a.hits || byId(a.id, b.id)).slice(0, 20);
  const scores = new Map();
  const add = (list) => list.forEach(({ id }, i) => scores.set(id, (scores.get(id) ?? 0) + 1 / (61 + i)));
  if (mode !== 'words') add(meaning);
  if (mode !== 'meaning') add(words);
  const joined = [...scores].map(([id, score]) => ({ id, score })).sort((a, b) => b.score - a.score || byId(a.id, b.id));
  const rows = (mode === 'meaning' ? meaning : mode === 'words' ? words : joined).slice(0, 5).map((r) => r.id);
  return { kept, wanted, query: wanted.map((w) => `'${w}'`).join(any ? ' | ' : ' & '), meaning, words, joined, rows };
}

const ORDERS = { distance: 'embedding <=> %(q)s', similarity: '1 - (embedding <=> %(q)s) DESC' };

/** The statement for the switches. The comparison script runs these texts in pg_shelf.py. */
export function sqlFor({ mode, any, team, order }) {
  const filter = team === 'all' ? '' : 'team = %(team)s';
  const query = any ? "replace(plainto_tsquery('english', %(text)s)::text, '&', '|')::tsquery" : "plainto_tsquery('english', %(text)s)";
  const question = `question AS (\n    SELECT ${query} AS words\n)`;
  const match = `n.words @@ question.words${filter ? ` AND n.${filter}` : ''}`;
  if (mode === 'meaning') return `SELECT id\nFROM notes\n${filter ? `WHERE ${filter}\n` : ''}ORDER BY ${ORDERS[order]}\nLIMIT 5`;
  if (mode === 'words') return `WITH ${question}\nSELECT n.id\nFROM notes n, question\nWHERE ${match}\nORDER BY ts_rank_cd(n.words, question.words) DESC, n.id\nLIMIT 5`;
  return `WITH ${question},
by_meaning AS (
    SELECT id, row_number() OVER (ORDER BY ${ORDERS[order]}) AS place
    FROM notes${filter ? `\n    WHERE ${filter}` : ''}
    ORDER BY ${ORDERS[order]}
    LIMIT 20
),
by_words AS (
    SELECT n.id, row_number() OVER (ORDER BY ts_rank_cd(n.words, question.words) DESC, n.id) AS place
    FROM notes n, question
    WHERE ${match}
    ORDER BY place
    LIMIT 20
)
SELECT id, sum(1.0 / (60 + place)) AS score
FROM (SELECT id, place FROM by_meaning UNION ALL SELECT id, place FROM by_words) AS both_lists
GROUP BY id
ORDER BY score DESC, id
LIMIT 5`;
}

const indexLine = ({ mode, order }) => (mode === 'words' ? { good: true, text: 'No vector is used. A GIN index on words can serve the @@.' }
  : order === 'distance' ? { good: true, text: 'An HNSW index with vector_cosine_ops can serve this order: a bare distance, ascending, with a LIMIT.' }
    : { good: false, text: 'No vector index can serve this order. It is an expression, not a bare distance. Postgres would compare with every row.' });

/* ---------- <sql-desk> ---------- */

const CSS = `
.part > sql-desk { max-width: var(--wide); clear: right; }
sql-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
sql-desk :is(p, ol, fieldset) { margin: 0; padding: 0; border: 0; list-style: none; }
sql-desk [hidden] { display: none !important; }
sql-desk section { padding: var(--box); }
sql-desk section + section { border-top: 1px solid var(--line); }
sql-desk .sd-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
sql-desk .sd-label { display: block; margin-bottom: .4rem; font-weight: 600; }
sql-desk select { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
sql-desk .sd-set { display: grid; gap: .1rem; margin-top: .7rem; }
sql-desk fieldset { display: flex; flex-wrap: wrap; align-items: center; gap: 0 1rem; min-width: 0; }
sql-desk fieldset > span { width: 6.5rem; color: var(--muted); font-size: .875rem; }
sql-desk fieldset label { display: inline-flex; align-items: center; gap: .45rem; min-height: 2.75rem; }
sql-desk fieldset:disabled { opacity: .5; }
sql-desk pre { margin: 0; background: var(--bg); overflow-x: auto; font-size: .8125rem; }
sql-desk .sd-index { margin-top: .8rem; line-height: 1.5; }
sql-desk .sd-index.good { color: var(--ok); }
sql-desk .sd-index.bad { color: var(--bad); }
sql-desk li { margin: 0; padding: .4rem 0; border-top: 1px solid var(--line); line-height: 1.4; }
sql-desk li:first-child { border-top: 0; }
sql-desk li small { display: block; color: var(--muted); font-size: .8125rem; font-variant-numeric: tabular-nums; }
sql-desk li.right { color: var(--accent); font-weight: 600; }
@container (max-width: 560px) { sql-desk fieldset > span { width: 100%; } }`;

let last = null;

class SqlDesk extends HTMLElement {
  connectedCallback() {
    if (this.select) return;
    const id = `sd-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = { mode: 'meaning', any: false, team: 'all', order: 'distance' };
    const pick = (field, label, options) => h('fieldset', {}, h('span', {}, label), ...options.map(([value, name]) => h('label', {},
      h('input', { type: 'radio', name: `${id}-${field}`, checked: this.state[field] === value, onchange: () => { this.state[field] = value; this.draw(); } }), name)));
    this.status = h('p', { class: 'sd-note', role: 'status' }, 'Reading the handbook…');
    this.select = h('select', { id, onchange: () => this.draw() });
    this.anySet = pick('any', 'Words', [[false, 'all of them'], [true, 'any word']]);
    this.orderSet = pick('order', 'Order by', [['distance', 'the distance'], ['similarity', 'the similarity']]);
    this.sql = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'The SQL statement' });
    this.index = h('p', { class: 'sd-index', role: 'status' });
    this.list = h('ol');
    this.count = h('p', { class: 'sd-note', role: 'status' });
    this.body = h('div', { hidden: true },
      h('section', { 'aria-label': 'The query' }, h('label', { class: 'sd-label', for: id }, 'Question'), this.select,
        h('div', { class: 'sd-set' }, pick('mode', 'Search by', [['meaning', 'meaning'], ['words', 'words'], ['both', 'both']]), this.orderSet, this.anySet,
          pick('team', 'Team', TEAMS.map((t) => [t, t])))),
      h('section', { 'aria-label': 'SQL' }, this.sql, this.index),
      h('section', { 'aria-label': 'Result' }, this.count, this.list));
    this.append(h('section', {}, this.status), this.body);
    this.start();
  }

  get value() { return last?.text ?? ''; }

  async start() {
    try {
      this.data = await loadHandbook();
    } catch {
      this.status.textContent = 'The handbook could not be read. Reload the page to try again.';
      return;
    }
    this.all = [...this.data.questions, ...this.data.noAnswer];
    const option = (q) => h('option', { value: q.id, selected: q.text === START }, q.text);
    this.select.replaceChildren(h('optgroup', { label: 'The 30 labelled questions' }, ...this.data.questions.map(option)), h('optgroup', { label: 'No page answers these' }, ...this.data.noAnswer.map(option)));
    this.status.textContent = 'The rows are computed on your device. No Postgres runs here. The embeddings are a recording.';
    this.body.hidden = false;
    this.draw();
  }

  draw() {
    const { docs } = this.data;
    const q = this.all.find((x) => x.id === this.select.value) ?? this.all[0];
    const state = { ...this.state };
    const got = answer(docs, q.text, q.scores.meaning, state);
    this.anySet.disabled = state.mode === 'meaning';
    this.orderSet.disabled = state.mode === 'words';
    this.sql.textContent = sqlFor(state);
    const line = indexLine(state);
    this.index.className = `sd-index ${line.good ? 'good' : 'bad'}`;
    this.index.textContent = line.text;
    const place = (list, id) => list.findIndex((r) => r.id === id) + 1 || 'not in it';
    const small = (id) => (state.mode === 'meaning' ? `distance ${got.meaning.find((r) => r.id === id).distance.toFixed(3)}`
      : state.mode === 'words' ? `words found: ${got.words.find((r) => r.id === id).hits}`
        : `${got.joined.find((r) => r.id === id).score.toFixed(4)} · by meaning: ${place(got.meaning, id)} · by words: ${place(got.words, id)}`);
    const found = got.words.length;
    this.count.textContent = state.mode === 'meaning' ? 'The word search is off.'
      : `Word query: ${got.query}. ${found === 0 ? 'No row matches it.' : found === 1 ? '1 row matches it.' : `${found}${found === 20 ? ' (the limit)' : ''} rows match it.`}`;
    this.list.replaceChildren(...got.rows.map((id, i) => {
      const right = q.answers.includes(id);
      return h('li', { class: right ? 'right' : null }, `${i + 1}. ${id}${right ? ' ✓' : ''}`, h('small', {}, small(id)));
    }));
    if (!got.rows.length) this.list.replaceChildren(h('li', {}, 'No rows.'));
    last = { text: q.text, state, total: docs.size, ...got };
    this.dispatchEvent(new CustomEvent('flow:input', { detail: last, bubbles: true }));
  }
}

/* ---------- flow: one-statement ---------- */

function oneStatement(input) {
  const run = input?.rows ? input : last;
  if (!run) throw Object.assign(new Error('Wait for the box above to load.'), { notReady: true });
  const { state, kept, meaning, words, joined, query, total } = run;
  const useMeaning = state.mode !== 'words';
  const useWords = state.mode !== 'meaning';
  const N = 3;
  const share = (list, id) => { const i = list.findIndex((r) => r.id === id); return i < 0 ? '0' : `1/${61 + i}`; };
  const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

  // Three columns, or three blocks one above the other on a phone.
  const spot = (api, column) => (api.narrow ? { x: 12, y: 74 + column * 138, w: 176 } : { x: 10 + column * 238, y: 92, w: 158 });
  const column = (api, n, title, rows, on) => {
    const { x, y, w } = spot(api, n);
    api.text(`title-${n}`, x, y, title, { muted: !on, k: null });
    if (!rows.length) api.text(`none-${n}`, x, y + 32, 'no rows', { k: null, cls: 'sd-none' });
    rows.slice(0, N).forEach((r, i) => {
      api.box(`c${n}-${r.id}`, x, y + 10 + i * 36, w, 30, cut(r.id, 21), { on: on && i === 0, size: 13, k: null });
      api.text(`v${n}-${r.id}`, x + w + 8, y + 30 + i * 36, r.value, { size: 13, muted: true, k: null });
    });
  };
  const table = (api) => api.text('rows', 12, 34, `${kept.length} of ${total} rows${state.team === 'all' ? '' : ` are of team ${state.team}`}`, { k: 'rows' });
  const M = meaning.map((r) => ({ id: r.id, value: r.distance.toFixed(3) }));
  const W = words.map((r) => ({ id: r.id, value: `${r.hits} found` }));
  const J = joined.map((r) => ({ id: r.id, value: r.score.toFixed(4) }));
  const height = 230;

  const steps = [{
    caption: state.team === 'all' ? `All ${total} rows may take part.` : `WHERE keeps ${kept.length} of ${total} rows.`,
    why: state.team === 'all' ? 'There is no filter in this statement.' : 'Text, team and vector are in the same row, so the filter is one line.',
    render: (l, api) => table(api), data: { rows: kept },
  }];
  if (useMeaning) steps.push({
    caption: 'By meaning: the smallest distance first.',
    why: state.order === 'distance' ? 'With a matching index this list can come from the index, and is then approximate.' : 'Ordered by an expression, so Postgres compares with every row. The list is the same.',
    render: (l, api) => { table(api); column(api, 0, 'by meaning', M, true); }, data: { rows: kept, first: M.slice(0, N) },
  });
  if (useWords) steps.push({
    caption: `By words: ${words.length === 1 ? '1 row matches' : `${words.length} rows match`}.`, why: `The word query is ${query}.`,
    render: (l, api) => { table(api); if (useMeaning) column(api, 0, 'by meaning', M, false); column(api, useMeaning ? 1 : 0, 'by words', W, true); },
    data: { query, first: W.slice(0, N) },
    ask: { q: `The query is ${query}. Does any row match it?`, choices: ['Yes', 'No'], accept: words.length ? 'Yes' : 'No',
      reveal: words.length ? `${words.length} ${words.length === 1 ? 'does' : 'do'}.` : 'No. Every word must be in the document, because & means AND. No error is raised.' },
  });
  if (useMeaning && useWords) steps.push({
    caption: `Added up: ${J[0].id} wins.`, why: `${J[0].id}: ${share(meaning, J[0].id)} from meaning + ${share(words, J[0].id)} from words.${words.length ? '' : ' The word list was empty, so this is the order by meaning.'}`,
    render: (l, api) => { table(api); column(api, 0, 'by meaning', M, false); column(api, 1, 'by words', W, false); column(api, 2, 'joined', J, true); },
    data: { rows: kept, joined: J.slice(0, 5) },
  });
  return { height, steps };
}

if (!document.getElementById('sql-desk-css')) document.head.append(h('style', { id: 'sql-desk-css' }, `${CSS}\n.ft.sd-none { fill: var(--bad); }`));
if (!customElements.get('sql-desk')) customElements.define('sql-desk', SqlDesk);
window.LA.flows.register('one-statement', oneStatement);
