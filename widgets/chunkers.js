// Port of the chunkers in code/_lib/handbook_long.py, and the reader of that file. Used by widgets/chunking.js.
import { bestFirst, bm25Scores, buildIndex, jsonBlock } from './handbook-search.js';

const WORD = /[^\s|]+/g;
export const words = (text) => (text.match(WORD) ?? []).length;
export const flat = (text) => text.trim().split(/\s+/).join(' ');

export function pack(pieces, size) {
  const chunks = [];
  let current = '';
  for (const piece of pieces) {
    if (current && words(current + piece) > size) { chunks.push(current); current = ''; }
    current += piece;
  }
  return [...chunks, current].map((c) => c.trim()).filter(Boolean);
}

export function fixed(text, size, overlap = 0) {
  const starts = [...[...text.matchAll(WORD)].map((m) => m.index), text.length];
  const last = starts.length - 1;
  const chunks = [];
  for (let i = 0; i < last; i += size - overlap) {
    chunks.push(text.slice(starts[i], starts[Math.min(i + size, last)]).trim());
    if (i + size >= last) break;
  }
  return chunks;
}

export const sentences = (text) => text.split(/(?<=[.!?] )|(?<=\n)/).filter(Boolean);
export const bySentence = (text, size) => pack(sentences(text), size);

export function recursive(text, size, separators = ['\n\n', '\n', '. ', ' ']) {
  if (words(text) <= size || !separators.length) return text.trim() ? [text.trim()] : [];
  const [first, ...rest] = separators;
  const split = text.split(first);
  const parts = split.map((p, i) => (i < split.length - 1 ? p + first : p));
  const chunks = [];
  let small = [];
  for (const part of parts) {
    if (words(part) <= size) small.push(part);
    else { chunks.push(...pack(small, size), ...recursive(part, size, rest)); small = []; }
  }
  return [...chunks, ...pack(small, size)];
}

export function sections(text) {
  const found = [];
  let path = [];
  let body = [];
  for (const line of [...text.split('\n'), '# end']) {
    const heading = line.match(/^(#+) (.*)/);
    if (heading) {
      if (body.join('\n').trim()) found.push([path.join(' > '), body.join('\n').trim()]);
      path = [...path.slice(0, heading[1].length - 1), heading[2]];
      body = [];
    } else body.push(line);
  }
  return found;
}

export function byStructure(text, size) {
  const chunks = [];
  for (const [path, body] of sections(text)) {
    const room = size - words(path);
    const pieces = [];
    for (const block of body.split('\n\n')) {
      if (block.startsWith('|') && words(block) > room) {
        const [head, rule, ...rows] = block.split('\n');
        const top = `${head}\n${rule}\n`;
        pieces.push(...pack(rows.map((r) => `${r}\n`), Math.max(1, room - words(top))).map((r) => top + r));
      } else pieces.push(...recursive(block, room));
    }
    chunks.push(...pack(pieces.map((p) => `${p}\n\n`), room).map((c) => `${path}\n${c}`));
  }
  return chunks;
}

export const CHUNKERS = {
  fixed: { label: 'Fixed size', cut: fixed },
  overlap: { label: 'Fixed, with overlap', cut: (text, size) => fixed(text, size, Math.floor(size / 5)) },
  sentence: { label: 'Whole sentences', cut: bySentence },
  recursive: { label: 'Recursive', cut: recursive },
  structure: { label: 'By structure', cut: byStructure },
};

const bare = (piece) => flat(piece).replace(/^[| ]+|[| ]+$/g, '');

/** For each piece of the evidence: the positions (in `chunks`) of the chunks that hold it whole. */
export const where = (chunks, question) => question.evidence.map((piece) => chunks.flatMap((c, i) => (flat(c).includes(bare(piece)) ? [i] : [])));

export function holds(chunks, question) {
  const found = where(chunks, question);
  if (['table', 'heading'].includes(question.kind)) return chunks.some((_, i) => found.every((list) => list.includes(i)));
  return found.every((list) => list.length > 0);
}

/** The numbers of the best k chunks by BM25. */
export function best(chunks, question, k = 3) {
  return bestFirst(bm25Scores(question.text, buildIndex(chunks.map((c, i) => [i, c])))).slice(0, k);
}

export function readLong(source) {
  const block = (name) => {
    const text = source.match(new RegExp(`^${name} = r"""([\\s\\S]*?)"""\\.strip\\(\\)`, 'm'))?.[1];
    if (!text) throw new Error(`no ${name}`);
    return text.trim();
  };
  return { docs: { 'incident-runbook': block('RUNBOOK'), 'leave-policy': block('LEAVE') }, questions: jsonBlock(source, 'LONG_QUESTIONS') };
}
