// The logic behind widgets/mcp-6-a-useful-one.js: a port of code/_lib/notes_desk.py.
// No page elements here, so that it can be compared with the Python. If that file changes, change this copy too.
import { sections, sentences, readLong } from './chunkers.js';
import { jsonBlock } from './handbook-search.js';

export const PAGE = 3;
export const WIDTH = 240;
export const LIMIT = 1600;
const DAYS = { 'incident-runbook': '2026-06-15', 'leave-policy': '2026-01-02' };
const has = (o, k) => Object.hasOwn(o, k);

/** The notes, from the text of handbook.py and handbook_long.py. */
export function readNotes(short, long) {
  const notes = Object.fromEntries(jsonBlock(short, 'DOCS').map((d) => [d.id, { title: d.title, updated: d.updated, parts: { [d.title]: d.text } }]));
  for (const [id, text] of Object.entries(readLong(long).docs)) {
    const parts = sections(text);
    notes[id] = { title: parts[0][0], updated: DAYS[id], parts: Object.fromEntries(parts.map(([path, body]) => [path.split(' > ').at(-1), body])) };
  }
  return notes;
}

/** JSON as Python's json.dumps writes it with ensure_ascii=False: a space after every comma and colon. */
export function dumps(value) {
  if (Array.isArray(value)) return `[${value.map(dumps).join(', ')}]`;
  if (value && typeof value === 'object') return `{${Object.entries(value).map(([k, v]) => `${JSON.stringify(k)}: ${dumps(v)}`).join(', ')}}`;
  return JSON.stringify(value);
}
export const tokens = (text) => Math.ceil(text.length / 4);

/** How Python prints a string in quotes. */
export function repr(s) {
  const quote = s.includes("'") && !s.includes('"') ? '"' : "'";
  return quote + s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\t/g, '\\t').replaceAll(quote, `\\${quote}`) + quote;
}

const COMMON = new Set(('a an and are at be by can do does for from how i if in is it me must my of on or our that the this to we what '
  + 'when where which who with you your').split(' '));

export function terms(text) {
  const found = [];
  for (let word of text.toLowerCase().match(/[a-z0-9]+/g) ?? []) {
    if (word.length > 3 && word.endsWith('s')) word = word.slice(0, -1);
    if (!COMMON.has(word) && !found.includes(word)) found.push(word);
  }
  return found;
}

function crc32(text) {
  let crc = ~0;
  for (const byte of new TextEncoder().encode(text)) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return (~crc >>> 0).toString(16).padStart(8, '0');
}
export const mark = (query) => crc32(terms(query).join(' '));
export const seal = (text) => btoa(text).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function unseal(cursor) {
  let text;
  try { text = atob(cursor.replace(/-/g, '+').replace(/_/g, '/')); } catch { return null; }
  return cursor && seal(text) === cursor ? text : null;
}

/** difflib.get_close_matches(name, names, n=2, cutoff=0.6), for short texts. */
export function closest(name, names) {
  const matching = (a, b) => {
    let [best, ai, bi] = [0, 0, 0];
    for (let i = 0; i < a.length; i++) {
      for (let j = 0; j < b.length; j++) {
        let k = 0;
        while (i + k < a.length && j + k < b.length && a[i + k] === b[j + k]) k++;
        if (k > best) [best, ai, bi] = [k, i, j];
      }
    }
    return best && best + matching(a.slice(0, ai), b.slice(0, bi)) + matching(a.slice(ai + best), b.slice(bi + best));
  };
  return names.map((n) => [2 * matching(n, name) / ((n.length + name.length) || 1), n]).filter(([score]) => score >= 0.6)
    .sort((x, y) => y[0] - x[0] || (x[1] < y[1] ? 1 : -1)).slice(0, 2).map(([, n]) => n);
}

export class ToolError extends Error {}

export function makeDesk(NOTES) {
  const ROWS = Object.entries(NOTES).flatMap(([note, e]) => Object.entries(e.parts).map(([heading, text]) => ({ note, heading, held: terms(`${e.title} ${heading} ${text}`) })));

  function find(query) {
    const asked = terms(query);
    const weight = asked.map((w) => 1 / Math.max(1, ROWS.filter((r) => r.held.includes(w)).length));
    return ROWS.map((r, i) => ({ i, score: asked.reduce((sum, w, k) => (r.held.includes(w) ? sum + weight[k] : sum), 0) }))
      .filter((x) => x.score > 0).sort((a, b) => b.score - a.score || a.i - b.i).map((x) => ({ ...ROWS[x.i], i: x.i }));
  }

  function snippet(text, query, width = WIDTH) {
    const parts = sentences(text);
    const asked = terms(query);
    const counts = parts.map((p) => { const held = terms(p); return asked.filter((w) => held.includes(w)).length; });
    const start = counts.indexOf(Math.max(...counts));
    const rest = parts.slice(start).join('').trim();
    return (start > 0 ? '…' : '') + rest.slice(0, width).trimEnd() + (rest.length > width ? '…' : '');
  }

  const whole = (note) => Object.entries(NOTES[note].parts).map(([h, t]) => `## ${h}\n${t}`).join('\n\n');

  function searchPage(query, cursor = '') {
    const found = find(query);
    let start = 0;
    if (cursor) {
      const [position, madeFor, more] = (unseal(cursor) ?? '').split(':');
      if (!/^\d+$/.test(position) || madeFor === undefined || more !== undefined) throw new ToolError('This cursor is not one of ours. Leave cursor out to start at page 1.');
      if (madeFor !== mark(query)) throw new ToolError('This cursor belongs to another query. Repeat that query, or leave cursor out to start this one at page 1.');
      start = Number(position);
    }
    const page = { total: found.length, hits: found.slice(start, start + PAGE).map(({ note, heading }) => ({ note, section: heading, updated: NOTES[note].updated, text: snippet(NOTES[note].parts[heading], query) })) };
    if (start + PAGE < found.length) page.next_cursor = seal(`${start + PAGE}:${mark(query)}`);
    return page;
  }

  function readPart(note, section = '') {
    if (!has(NOTES, note)) {
      const close = closest(note.toLowerCase(), Object.keys(NOTES));
      throw new ToolError(`No note ${repr(note)}.${close.length ? ` Did you mean ${close.join(' or ')}?` : ''} search_notes finds notes by their words.`);
    }
    const { parts } = NOTES[note];
    const names = Object.keys(parts).join('; ');
    if (!section && whole(note).length <= LIMIT) return whole(note);
    if (!section) return `This note is long. Call read_note again with one of these sections: ${names}`;
    if (!has(parts, section)) throw new ToolError(`${note} has no section ${repr(section)}. Sections: ${names}`);
    return `## ${section}\n${parts[section]}`;
  }

  function limited(text) {
    if (text.length > LIMIT) throw new ToolError(`The result has ${text.length} characters and the limit is ${LIMIT}. Ask for less: one section, or a narrower query.`);
    return text;
  }

  const TOOLS = {
    list_notes: () => dumps(Object.entries(NOTES).map(([id, e]) => ({ id, title: e.title, updated: e.updated }))),
    get_note: ({ note }) => { if (!has(NOTES, note)) throw new ToolError('Note not found.'); return whole(note); },
    search_notes: ({ query, cursor }) => limited(dumps(searchPage(query, cursor))),
    read_note: ({ note, section }) => limited(readPart(note, section)),
  };

  /** One call. {failed, text}: what the model reads. */
  function call(name, args) {
    try { return { failed: false, text: TOOLS[name](args) }; } catch (e) {
      if (!(e instanceof ToolError)) throw e;
      return { failed: true, text: `Error executing tool ${name}: ${e.message}` };
    }
  }
  return { NOTES, ROWS, find, snippet, whole, searchPage, readPart, call };
}
