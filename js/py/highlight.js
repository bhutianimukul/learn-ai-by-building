// A small Python highlighter. highlight(code) returns HTML; gapLines(code) lists the lines with a ____ gap.

const KEYWORDS = new Set(('False None True and as assert async await break class continue def del elif else except finally '
  + 'for from global if import in is lambda nonlocal not or pass raise return try while with yield').split(' '));
const BUILTINS = new Set(('abs all any ascii bin bool bytearray bytes callable chr classmethod complex dict dir divmod enumerate '
  + 'eval exec filter float format frozenset getattr globals hasattr hash help hex id input int isinstance issubclass iter len '
  + 'list locals map max memoryview min next object oct open ord pow print property range repr reversed round set setattr slice '
  + 'sorted staticmethod str sum super tuple type vars zip Exception ValueError TypeError KeyError IndexError RuntimeError '
  + 'AssertionError StopIteration NotImplementedError self cls').split(' '));

const STRING = /([a-zA-Z]{0,2})("""|'''|"|')/y;
const NUMBER = /0[xX][\da-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:\d[\d_]*(?:\.[\d_]*)?|\.\d[\d_]*)(?:[eE][+-]?\d+)?[jJ]?/y;
const NAME = /[\p{L}_][\p{L}\p{N}_]*/uy;
const SPACE = /[ \t]+/y;

/** Splits code into [type, text] pairs; joined texts always equal the input. */
export function tokenize(code) {
  const tokens = [];
  const push = (type, text) => { if (text) tokens.push([type, text]); };
  const match = (re, i) => { re.lastIndex = i; return re.exec(code); };

  // Reads tokens from i. Inside an f-string field (inField is its quote) it stops at the
  // closing brace, at the format spec, or at the line end when the string cannot go on.
  function read(i, inField) {
    let depth = 0;
    let after = ''; // the last word, to colour the name after def and class
    let prev = '\n'; // last character that is not a space
    while (i < code.length) {
      const c = code[i];
      let m;
      if (inField && c === '\n' && inField.length === 1) return i;
      if (inField && depth === 0 && (c === '}' || c === ':' || (c === '!' && code[i + 1] !== '='))) return i;
      if ((m = match(SPACE, i))) { push('', m[0]); i += m[0].length; continue; }
      if (c === '#') {
        const end = code.indexOf('\n', i);
        const stop = end < 0 ? code.length : end;
        push('com', code.slice(i, stop));
        i = stop;
        continue;
      }
      if ((m = match(STRING, i)) && /^(?:[rbuft]|[rbft][rbft])?$/i.test(m[1])) {
        i = readString(i, m);
        prev = '"';
        after = '';
        continue;
      }
      if ((m = match(NAME, i))) {
        const w = m[0];
        const next = i + w.length;
        const lineStart = prev === '\n';
        let type = '';
        if (/^_{4,}$/.test(w)) type = 'gap';
        else if (after === 'def' || after === 'class') type = 'def';
        else if (prev !== '.') {
          if (KEYWORDS.has(w)) type = 'kw';
          else if (lineStart && (w === 'match' || w === 'case') && /^[ \t]+[^=\s.,)][^\n]*:[ \t]*(?:#.*)?(?:\n|$)/.test(code.slice(next))) type = 'kw';
          else if (BUILTINS.has(w)) type = 'bi';
        }
        push(type, w);
        after = w;
        prev = 'a';
        i = next;
        continue;
      }
      after = '';
      if ((m = match(NUMBER, i))) { push('num', m[0]); prev = '0'; i += m[0].length; continue; }
      if (c === '@' && prev === '\n') {
        const d = /^@[ \t]*[\p{L}_][\p{L}\p{N}_.]*/u.exec(code.slice(i));
        if (d) { push('dec', d[0]); prev = 'a'; i += d[0].length; continue; }
      }
      if ('([{'.includes(c)) depth++;
      if (')]}'.includes(c)) depth--;
      push('', c);
      prev = c;
      i++;
    }
    return i;
  }

  function readString(start, m) {
    const quote = m[2];
    const isF = /[ft]/i.test(m[1]);
    const raw = /r/i.test(m[1]);
    let i = start + m[0].length;
    let from = start;
    while (i < code.length) {
      if (code.startsWith(quote, i)) { i += quote.length; break; }
      if (code[i] === '\n' && quote.length === 1) break; // unterminated
      if (code[i] === '\\' && !(raw && isF && code[i + 1] === '{')) { i += 2; continue; }
      if (isF && code[i] === '{') {
        if (code[i + 1] === '{') { i += 2; continue; }
        push('str', code.slice(from, i + 1));
        i = readField(i + 1, quote);
        from = i;
        continue;
      }
      i++;
    }
    i = Math.min(i, code.length);
    push('str', code.slice(from, i));
    return i;
  }

  // From just after "{" to its "}" (which is left for the caller, as string text).
  function readField(i, quote) {
    i = read(i, quote);
    let from = i;
    while (i < code.length && code[i] !== '}') { // !r and :.2f, which may hold {width}
      if (code.startsWith(quote, i) || (code[i] === '\n' && quote.length === 1)) break;
      if (code[i] === '{') {
        push('str', code.slice(from, i + 1));
        i = from = readField(i + 1, quote);
        if (code[i] === '}') i++;
        continue;
      }
      i++;
    }
    push('str', code.slice(from, i));
    if (code[i] === '}') { push('str', '}'); i++; }
    return i;
  }

  read(0, '');
  return tokens;
}

const escape = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function highlight(code) {
  return tokenize(code).map(([type, text]) => (type ? `<span class="t-${type}">${escape(text)}</span>` : escape(text))).join('');
}

export function gapLines(code) {
  const lines = [];
  let line = 1;
  for (const [type, text] of tokenize(code)) {
    if (type === 'gap') lines.push(line);
    line += text.split('\n').length - 1;
  }
  return lines;
}
