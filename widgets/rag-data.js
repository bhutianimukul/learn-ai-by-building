// The data of "RAG from scratch", read from the files that made it: the recorded prompts (recordings/rag-answers.json),
// the recorded replies (code/_lib/rag_runs.py), and a port of mark() from code/_lib/rag.py. Used by widgets/rag-from-scratch.js.
import { jsonBlock } from './handbook-search.js';

/** A dict of raw strings in rag.py, such as FACTS, as {id: RegExp}. */
function patterns(source, name) {
  const block = source.match(new RegExp(`^${name} = \\{([\\s\\S]*?)\\}\\n(?=#|NOT_FOUND|[A-Z_]+ = )`, 'm'))?.[1];
  if (!block) throw new Error(`no ${name}`);
  return Object.fromEntries([...block.matchAll(/"(\w+)": r"([^"]*)"/g)].map(([, id, p]) => [id, new RegExp(p, 's')]));
}

export function readRules(source) {
  const block = source.match(/^NOT_FOUND = \(([\s\S]*?)\)\n\n/m)?.[1];
  if (!block) throw new Error('no NOT_FOUND');
  return {
    facts: { ...patterns(source, 'FACTS'), ...patterns(source, 'LONG_FACTS') },
    old: patterns(source, 'OLD_FACTS'),
    notFound: new RegExp([...block.matchAll(/r"([^"]*)"/g)].map((m) => m[1]).join('')),
  };
}

export function mark(reply, id, rules) {
  const text = reply.toLowerCase();
  if (rules.old[id]?.test(text)) return 'old';
  if (rules.facts[id]?.test(text)) return 'right';
  return rules.notFound.test(text) ? 'not found' : 'other';
}

/** {questions, runs}: runs is keyed "way/question id". */
export function prepare(job, runsSource, ragSource, handbookSource) {
  const rules = readRules(ragSource);
  const replies = jsonBlock(runsSource, 'REPLIES');
  const questions = [...jsonBlock(handbookSource, 'QUESTIONS'), ...jsonBlock(handbookSource, 'NO_ANSWER').map((q) => ({ ...q, answers: [] }))];
  const runs = new Map(job.items.map((item) => {
    const [way, id] = item.id.split('/');
    const [, ended, reply] = replies[item.id];
    return [item.id, { way, id, messages: item.messages, sources: item.found.map((f) => f.split('#')[0]), ended, reply, label: mark(reply, id, rules) }];
  }));
  return { questions, runs };
}

let loading;
export function loadRuns() {
  const get = async (path, as) => {
    const r = await fetch(new URL(`../${path}`, import.meta.url));
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r[as]();
  };
  loading ??= Promise.all([get('recordings/rag-answers.json', 'json'), get('code/_lib/rag_runs.py', 'text'), get('code/_lib/rag.py', 'text'), get('code/_lib/handbook.py', 'text')])
    .then((parts) => prepare(...parts)).catch((e) => { loading = undefined; throw e; });
  return loading;
}
