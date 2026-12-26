// Shared by the widgets of "saying-i-dont-know" and "citations". The questions and recorded replies are read from
// code/_lib/cited_runs.py, the documents from code/_lib/handbook.py. The functions are ports of cited_runs.py,
// cite_check.py and code/9-rag/saying-i-dont-know.py. No DOM in this file.
import { bestFirst, bm25Scores, buildIndex, jsonBlock } from './handbook-search.js';

/* ---------- cite_check.py ---------- */

const SMALL_WORDS = new Set(('a an and are as at be by can do does for from has have how i if in is it its my of on or so '
  + 'that the their them then there they this to up was we what when which who will with you your').split(' '));
export const ENOUGH = 0.65;
const hasDigit = (w) => /[0-9]/.test(w);

/** [{claim, ids}], one per sentence. */
export function readCitations(answer) {
  const text = answer.trim().replace(/([.!?])((?:\s*\[[^[\]]+\])+)/g, '$2$1').replace(/([.!?])\s+/g, '$1\u0000');
  return text.split('\u0000').map((sentence) => ({
    claim: sentence.replace(/\s*\[[^[\]]+\]/g, '').trim(),
    ids: [...sentence.matchAll(/\[([^[\]]+)\]/g)].flatMap((m) => m[1].split(',').map((i) => i.trim())),
  }));
}
export const keyWords = (text) => new Set((text.toLowerCase().match(/[a-z0-9]+(?:[-:.][a-z0-9]+)*/g) ?? [])
  .filter((w) => !SMALL_WORDS.has(w)).map((w) => (hasDigit(w) ? w : w.slice(0, 5))));

export function support(claim, source) {
  const a = keyWords(claim);
  const b = keyWords(source);
  const lacking = [...a].filter((w) => !b.has(w));
  return { share: a.size ? (a.size - lacking.length) / a.size : 0, numbers: lacking.filter(hasDigit).sort(), lacking, words: [...a] };
}
export const passes = (s, enough = ENOUGH) => s.share >= enough && !s.numbers.length;

/** given: Map of id to text, the documents that were in the prompt. */
export function checkAnswer(answer, given, enough = ENOUGH) {
  return readCitations(answer).map(({ claim, ids }) => {
    if (!ids.length) return { claim, ids, verdict: 'no citation' };
    const unknown = ids.filter((i) => !given.has(i));
    if (unknown.length) return { claim, ids, verdict: 'unknown id', unknown };
    const s = support(claim, ids.map((i) => given.get(i)).join(' '));
    return { claim, ids, ...s, verdict: passes(s, enough) ? 'ok' : 'not supported' };
  });
}
/** What code would cite for each sentence, and whether that citation holds. */
export function attach(answer, given, enough = ENOUGH) {
  return readCitations(answer).map(({ claim }) => {
    let best = null;
    for (const [id, text] of given) {
      const s = support(claim, text);
      if (!best || s.share > best.share) best = { id, ...s };
    }
    return { claim, ...best, ok: passes(best, enough) };
  });
}

/* ---------- saying-i-dont-know.py ---------- */

export const KINDS = ['answered right', 'answered wrong', 'refused rightly', 'refused wrongly'];
export const isRefusal = (reply) => reply.toLowerCase().includes('not in the documents');
export const isRight = (q, reply) => Boolean(q.fact && new RegExp(q.fact).test(reply.toLowerCase()));
export function outcome(refused, right, inPrompt) {
  if (refused) return inPrompt ? 'refused wrongly' : 'refused rightly';
  return right ? 'answered right' : 'answered wrong';
}
export function judge(c, way = 'norule', threshold = 0) {
  const reply = c.replies[way];
  return outcome(c.score < threshold || isRefusal(reply), isRight(c.q, reply), c.inPrompt);
}
export function tally(cases, way, threshold) {
  const n = Object.fromEntries(KINDS.map((k) => [k, 0]));
  for (const c of cases) n[judge(c, way, threshold)] += 1;
  return n;
}
export const cost = (n, wrongCosts) => wrongCosts * n['answered wrong'] + n['refused wrongly'];

/* ---------- the files ---------- */

export function prepare(runsText, handbookText) {
  const texts = new Map(jsonBlock(handbookText, 'DOCS').map((d) => [d.id, `${d.title}. ${d.text}`]));
  const index = buildIndex(texts);
  const search = (question) => { const s = bm25Scores(question, index); return bestFirst(s).map((id) => ({ id, score: s.get(id) })); };
  const runs = jsonBlock(runsText, 'RUNS');
  const cases = jsonBlock(runsText, 'ASKED').map((q) => {
    const hits = search(q.text).slice(0, 2);
    const [norule, rule, cite] = runs[q.id];
    return { q, score: hits[0].score, docs: hits.map((x) => x.id), inPrompt: hits.some((x) => q.answers.includes(x.id)), replies: { norule, rule, cite }, practice: Number(q.id.slice(1)) % 2 === 1 };
  });
  return { texts, search, cases };
}

let loading;
export function loadCited() {
  const get = async (file) => {
    const r = await fetch(new URL(`../code/_lib/${file}`, import.meta.url));
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.text();
  };
  loading ??= Promise.all([get('cited_runs.py'), get('handbook.py')]).then((t) => prepare(...t)).catch((e) => { loading = undefined; throw e; });
  return loading;
}
