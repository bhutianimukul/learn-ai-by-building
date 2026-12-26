// The logic behind widgets/file-search-with-grep.js: a port of code/_lib/small_repo.py and of the BM25 in bm25.py.
// No page elements here, so that it can be compared with the Python. If those files change, change this copy too.

/** Files and questions, from the text of small_repo.py. */
export function readRepo(source) {
  const tree = source.match(/^TREE = r'''([\s\S]*?)'''/m)?.[1];
  const asked = source.match(/^QUESTIONS = json\.loads\(r"""([\s\S]*?)"""\)/m)?.[1];
  const common = source.match(/^COMMON = set\(([\s\S]*?)\.split\(\)\)/m)?.[1];
  if (!tree || !asked || !common) throw new Error('small_repo.py has another shape');
  const files = new Map(tree.split('\n=== ').slice(1).map((part) => {
    const at = part.indexOf('\n');
    return [part.slice(0, at), `${part.slice(at + 1).replace(/\n+$/, '')}\n`];
  }));
  return { files, questions: JSON.parse(asked), common: new Set(common.replace(/["\n]/g, ' ').split(/\s+/).filter(Boolean)) };
}

export const tokens = (text) => Math.ceil([...text].length / 4);
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const linesOf = (text) => text.replace(/\n$/, '').split('\n');
const byName = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

export function globToRegex(glob) {
  let out = '';
  for (let i = 0; i < glob.length;) {
    if (glob.startsWith('**/', i)) { out += '(?:[^/]+/)*'; i += 3; }
    else if (glob.startsWith('**', i)) { out += '.*'; i += 2; }
    else if (glob[i] === '*') { out += '[^/]*'; i += 1; }
    else if (glob[i] === '?') { out += '[^/]'; i += 1; }
    else if (glob[i] === '{' && glob.indexOf('}', i) > 0) {
      const end = glob.indexOf('}', i);
      out += `(?:${glob.slice(i + 1, end).split(',').map(escape).join('|')})`;
      i = end + 1;
    } else { out += escape(glob[i]); i += 1; }
  }
  return new RegExp(`^(?:${out})$`);
}

/** Python writes "ignore case" as (?i) at the start of the pattern. */
function compile(pattern) {
  const loose = pattern.startsWith('(?i)');
  return new RegExp(loose ? pattern.slice(4) : pattern, loose ? 'i' : '');
}

export function makeTools({ files }) {
  const fits = (glob) => { const re = globToRegex(glob); return [...files.keys()].filter((p) => re.test(p)).sort(byName); };
  const visible = (glob = '**/*') => fits(glob).filter((p) => !p.startsWith('build/'));
  const glob_files = ({ pattern = '**/*' } = {}) => fits(pattern).join('\n') || `No file fits ${pattern}`;
  function grep({ pattern, glob = '**/*', mode = 'content', limit = 20 }) {
    let wanted;
    try { wanted = compile(pattern); } catch {
      return `Error: not a valid pattern. To search for this text as it is, use ${escape(pattern)}`;
    }
    const found = [];
    for (const path of visible(glob)) {
      for (const [i, line] of linesOf(files.get(path)).entries()) {
        if (!wanted.test(line)) continue;
        found.push(mode === 'files' ? path : `${path}:${i + 1}:${line.trim()}`);
        if (mode === 'files') break;
      }
    }
    if (!found.length) return `No matches for ${pattern}`;
    return found.slice(0, limit).join('\n') + (found.length > limit ? `\n[cut: ${limit} of ${found.length} shown. Narrow the pattern or the glob]` : '');
  }
  function read({ path, offset = 1, limit = 40 }) {
    if (!files.has(path)) {
      const near = [...files.keys()].find((p) => p.split('/').at(-1) === path.split('/').at(-1));
      return `Error: no file ${path}.${near ? ` Did you mean "${near}"?` : ''}`;
    }
    const lines = linesOf(files.get(path));
    const shown = lines.map((line, i) => [i + 1, line]).filter(([n]) => offset <= n && n < offset + limit).map(([n, line]) => `${n}\t${line}`);
    if (!shown.length) return `${path} has ${lines.length} lines. Nothing at line ${offset}`;
    const left = lines.length - (offset + limit - 1);
    return shown.join('\n') + (left > 0 ? `\n[${left} more lines. Read on with offset=${offset + limit}]` : '');
  }
  return { glob_files, grep, read, visible };
}

/* ---------- the scripted stand-in ---------- */

const NAME = /\b(?:[A-Z]+-?\d[\d-]*|\w+_\w+|[A-Z]+[a-z]+[A-Z]\w*|[A-Z]{3,}|\w+\(\))/g;

function wordsToTry(question, common) {
  const names = (question.text.match(NAME) ?? []).map((n) => n.replace(/\(\)$/, ''));
  if (names.length) return names;
  const plain = (question.text.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => !common.has(w));
  return [...(question.guess ? [question.guess] : []), ...plain];
}

export function standIn(question, history, common) {
  const words = wordsToTry(question, common);
  if (history.at(-1)?.tool === 'read') return null;
  if (history.length) {
    const hits = [...history.at(-1).result.matchAll(/^([^:\n]+):(\d+):(.*)$/gm)];
    if (hits.length) {
      if (question.kind === 'every') return null;
      const define = new RegExp(`^(?:def |class |")?${escape(words[history.length - 1])}\\w*"?\\s*(?:\\(|=|:)`, 'i');
      const hit = hits.find((m) => define.test(m[3])) ?? hits.find((m) => m[1].startsWith('src/')) ?? hits[0];
      return { tool: 'read', args: { path: hit[1], offset: Math.max(1, Number(hit[2]) - 3), limit: 14 } };
    }
  }
  if (history.length >= words.length) return null;
  const word = words[history.length];
  const exact = word !== word.toLowerCase() || word.includes('_') || question.kind === 'every';
  return { tool: 'grep', args: { pattern: exact ? word : `(?i)${word}` } };
}

/** json.dumps of {tool: arguments}, as the Python writes it into the conversation. */
const dumps = (v) => (typeof v === 'object' ? `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${dumps(x)}`).join(', ')}}` : JSON.stringify(v));

export const hasFacts = (question, text) => question.facts.every((f) => text.includes(f));

/** The totals of a list of calls [{tool, args, result}], whoever made them. */
export function account(question, history) {
  let conversation = question.text;
  let sent = tokens(conversation);
  for (const { tool, args, result } of history) {
    conversation += `\n${dumps({ [tool]: args })}\n${result}`;
    sent += tokens(conversation);
  }
  const seen = history.map((x) => x.result).join('\n');
  return { calls: history.length, returned: history.reduce((s, x) => s + tokens(x.result), 0), sent, found: hasFacts(question, seen) };
}

export function investigate(question, tools, common) {
  const history = [];
  for (let request; history.length < 8 && (request = standIn(question, history, common));) {
    history.push({ ...request, result: tools[request.tool](request.args) });
  }
  return { history, ...account(question, history) };
}

/* ---------- the index ---------- */

export function codeWords(text, common) {
  return (text.toLowerCase().match(/[a-z0-9_]+(?:-[a-z0-9]+)*/g) ?? [])
    .flatMap((word) => [...new Set([word, ...word.split('_')])]).filter((w) => w && !common.has(w));
}

export function buildCodeIndex({ files, common }, tools, size = 12) {
  const chunks = new Map();
  for (const path of tools.visible()) {
    const lines = linesOf(files.get(path));
    for (let i = 0; i < lines.length; i += size) chunks.set(`${path}:${i + 1}`, `${path}\n${lines.slice(i, i + size).join('\n')}`);
  }
  const postings = new Map();
  const lengths = new Map();
  for (const [id, text] of chunks) {
    const words = codeWords(text, common);
    lengths.set(id, words.length);
    for (const w of words) {
      if (!postings.has(w)) postings.set(w, new Map());
      postings.get(w).set(id, (postings.get(w).get(id) ?? 0) + 1);
    }
  }
  return { chunks, postings, lengths, average: [...lengths.values()].reduce((a, b) => a + b, 0) / lengths.size };
}

export function indexSearch(question, { chunks, postings, lengths, average }, common, k = 3) {
  const scores = new Map();
  for (const word of codeWords(`${question.text}${` ${question.guess ?? ''}`}`, common)) {
    const list = postings.get(word) ?? new Map();
    const idf = Math.log(1 + (lengths.size - list.size + 0.5) / (list.size + 0.5));
    for (const [id, count] of list) scores.set(id, (scores.get(id) ?? 0) + idf * (count / (count + 1.2 * (0.25 + (0.75 * lengths.get(id)) / average))));
  }
  const ids = [...scores].sort((a, b) => b[1] - a[1] || byName(a[0], b[0])).slice(0, k).map(([id]) => id);
  const seen = ids.map((id) => chunks.get(id)).join('\n\n');
  return { ids, seen, returned: tokens(seen), sent: tokens(`${question.text}\n${seen}`), found: hasFacts(question, seen) };
}
