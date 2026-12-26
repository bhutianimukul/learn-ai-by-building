// The logic behind widgets/agentic-search.js: a port of code/_lib/agentic_search.py on top of the BM25 of handbook-search.js.
// No page elements here, so that it can be compared with the Python. If that file changes, change this copy too.
import { bestFirst, bm25Scores, buildIndex, jsonBlock } from './handbook-search.js';

/** Documents, questions and the index, from the text of handbook.py and agentic_search.py. */
export function prepare(handbookText, agenticText) {
  const docs = jsonBlock(handbookText, 'DOCS').map((d) => [d.id, `${d.title}. ${d.text}`]);
  const library = new Map([...docs, ...Object.entries(jsonBlock(agenticText, 'MORE'))]);
  return { library, questions: jsonBlock(agenticText, 'ASKED'), index: buildIndex(library) };
}

export const tokens = (text) => Math.ceil([...text].length / 4);

/** A search tool that remembers what it has shown. Returns {text, ids, fresh}. */
export function makeSearch({ library, index }, k = 3) {
  const shown = new Set();
  return (query) => {
    const ids = bestFirst(bm25Scores(query, index)).slice(0, k);
    const fresh = ids.filter((id) => !shown.has(id));
    const text = ids.map((id) => (shown.has(id) ? `[${id}] already shown above` : `[${id}] ${library.get(id)}`)).join('\n') || `No document holds any word of: ${query}`;
    ids.forEach((id) => shown.add(id));
    return { text, ids, fresh };
  };
}

export const missingFrom = (question, seen) => question.needs.filter((n) => !seen.includes(n.fact)).map((n) => n.what);

export function statusOf(question, seen) {
  const missing = missingFrom(question, seen).length;
  return missing === 0 ? 'answered' : missing < question.needs.length ? 'partly answered' : 'not found';
}

/** The stand-in: the next scripted search for the first part that is not in view, or null. */
export function nextSearch(question, seen, used) {
  for (const need of question.needs) {
    if (seen.includes(need.fact)) continue;
    const query = need.queries.find((q) => !used.includes(q));
    if (query) return query;
  }
  return null;
}

/** What the model has been given and has read, for a list of steps [{query, text}]. */
export function account(question, steps) {
  let seen = '';
  let sent = tokens(question.text);
  for (const { query, text } of steps) {
    seen += `\nsearch: ${query}\n${text}`;
    sent += tokens(question.text + seen);
  }
  return { seen, searches: steps.length, returned: tokens(seen), sent, status: statusOf(question, seen), missing: missingFrom(question, seen) };
}

export function runLoop(data, question, k, maxSearches) {
  const tool = makeSearch(data, k);
  const steps = [];
  let why = 'the model answered';
  for (;;) {
    if (steps.length === maxSearches) { why = 'the search budget was used up'; break; }
    const query = nextSearch(question, account(question, steps).seen, steps.map((s) => s.query));
    if (!query) break;
    steps.push({ query, ...tool(query) });
  }
  return { steps, why, ...account(question, steps) };
}

/** The question itself as the only search. */
export function oneSearch(data, question, k) {
  const { text, ids } = makeSearch(data, k)(question.text);
  const seen = `\n${text}`;
  return { ids, seen, searches: 1, returned: tokens(seen), sent: tokens(question.text + seen), status: statusOf(question, seen), missing: missingFrom(question, seen) };
}
