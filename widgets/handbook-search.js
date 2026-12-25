// Shared by the widgets of "retrieval-metrics" and "hybrid-search": both searches over the handbook, and the three metrics.
// Ports of code/_lib/bm25.py, two_searches.py and retrieval_metrics.py. The data is read from the same Python files the cells use.

/* ---------- BM25, as in bm25.py ---------- */

const K1 = 1.2;
const B = 0.75;
export const tokenize = (text) => text.toLowerCase().match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) ?? [];

export function buildIndex(texts) {
  const postings = new Map();
  const lengths = new Map();
  for (const [id, text] of texts) {
    const words = tokenize(text);
    lengths.set(id, words.length);
    for (const w of words) {
      if (!postings.has(w)) postings.set(w, new Map());
      postings.get(w).set(id, (postings.get(w).get(id) ?? 0) + 1);
    }
  }
  return { postings, lengths, average: [...lengths.values()].reduce((a, b) => a + b, 0) / lengths.size };
}

export function bm25Scores(question, { postings, lengths, average }) {
  const scores = new Map();
  for (const word of tokenize(question)) {
    const list = postings.get(word) ?? new Map();
    const idf = Math.log(1 + (lengths.size - list.size + 0.5) / (list.size + 0.5));
    for (const [id, count] of list) {
      const part = idf * (count / (count + K1 * (1 - B + (B * lengths.get(id)) / average)));
      scores.set(id, (scores.get(id) ?? 0) + part);
    }
  }
  return scores;
}

/* ---------- meaning, as in two_searches.py ---------- */

const unit = (v) => { const size = Math.sqrt(v.reduce((s, x) => s + x * x, 0)); return v.map((x) => x / size); };

/** Ids, highest score first. Equal scores: by id. */
export const bestFirst = (scores) => [...scores.keys()].sort((a, b) => scores.get(b) - scores.get(a) || (a < b ? -1 : a > b ? 1 : 0));

export function makeSearches(texts, vectors) {
  const index = buildIndex(texts);
  const rows = new Map([...texts].map(([id, text]) => [id, unit(vectors[text])]));
  const cosines = (question) => {
    const q = unit(vectors[question]);
    return new Map([...rows].map(([id, row]) => [id, row.reduce((s, x, i) => s + x * q[i], 0)]));
  };
  return { words: (question) => bm25Scores(question, index), meaning: cosines };
}

/* ---------- the metrics, as in retrieval_metrics.py ---------- */

export const recallAt = (ranking, relevant, k) => relevant.filter((id) => ranking.slice(0, k).includes(id)).length / relevant.length;
export const reciprocalRank = (ranking, relevant) => { const i = ranking.findIndex((id) => relevant.includes(id)); return i < 0 ? 0 : 1 / (i + 1); };
export const dcg = (gains) => gains.reduce((s, g, i) => s + g / Math.log2(i + 2), 0);
export const ideal = (grades, k) => Object.values(grades).sort((a, b) => b - a).slice(0, k);
export const ndcgAt = (ranking, grades, k) => dcg(ranking.slice(0, k).map((id) => grades[id] ?? 0)) / dcg(ideal(grades, k));

/* ---------- the files ---------- */

async function source(file) {
  const r = await fetch(new URL(`../code/_lib/${file}`, import.meta.url));
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}
export function jsonBlock(text, name) {
  const json = text.match(new RegExp(`^${name} = json\\.loads\\(r"""([\\s\\S]*?)"""\\)`, 'm'))?.[1];
  if (!json) throw new Error(`no ${name}`);
  return JSON.parse(json);
}
/** HELPFUL in retrieval_metrics.py is a dict of lists of plain strings, so it is JSON once the last comma is gone. */
export const helpfulBlock = (text) => JSON.parse(text.match(/^HELPFUL = (\{[\s\S]*?^\})/m)[1].replace(/,\s*\}$/, '}'));

/** Everything about the handbook: docs by id, questions with grades, and the ranking of every question by both searches. */
export function prepare(handbookText, vectorsText, metricsText) {
  const docs = new Map(jsonBlock(handbookText, 'DOCS').map((d) => [d.id, d]));
  const helpful = helpfulBlock(metricsText);
  const texts = new Map([...docs].map(([id, d]) => [id, `${d.title}. ${d.text}`]));
  const search = makeSearches(texts, jsonBlock(vectorsText, 'VECTORS'));
  const ask = (q) => {
    const scores = { words: search.words(q.text), meaning: search.meaning(q.text) };
    return { ...q, scores, rankings: { words: bestFirst(scores.words), meaning: bestFirst(scores.meaning) } };
  };
  const questions = jsonBlock(handbookText, 'QUESTIONS').map((q) => ask({ ...q, grades: { ...Object.fromEntries((helpful[q.id] ?? []).map((id) => [id, 1])), ...Object.fromEntries(q.answers.map((id) => [id, 2])) } }));
  const noAnswer = jsonBlock(handbookText, 'NO_ANSWER').map((q) => ask({ ...q, answers: [], grades: {} }));
  return { docs, questions, noAnswer };
}

let loading;
export function loadHandbook() {
  loading ??= Promise.all(['handbook.py', 'handbook_vectors.py', 'retrieval_metrics.py'].map(source)).then((t) => prepare(...t)).catch((e) => { loading = undefined; throw e; });
  return loading;
}

/* ---------- small helpers for the widgets ---------- */

export const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
export const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
/** Two articles share a title when one is outdated, so the year goes with it. */
export const titleOf = (docs, id) => { const d = docs.get(id); const twin = [...docs.values()].some((o) => o !== d && o.title === d.title); return twin ? `${d.title} (${d.updated.slice(0, 4)})` : d.title; };
