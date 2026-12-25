// "Follow an AI conversation" lesson: the <claim-decoder> box and the flow "claim-questions".
// Every chip, sum and answer comes from the text in the box and the reader's own numbers.
// When the text does not settle what a term means, the term is "not recognised". It is never guessed.

/** The worked example: the score line of the default text, and the one outside fact the widget may quote. */
export const EXAMPLE = {
  benchmark: 'Terminal Bench', version: '4.1',
  model: 'Qwen4-35B-A3B', score: '21.2',              // the model card's chart
  rival: 'Qwen3.8-Flash-Next', rivalScore: '24.2',    // the same chart
  tasks: 66, repeats: 3, marking: 'pass/fail',        // stated by the tester, not by the card
  tester: 'Artificial Analysis', testerUrl: 'https://artificialanalysis.ai/evaluations/terminalbench-4-1',
  checked: '25 December 2026',
};

const DEFAULT_TEXT = `Qwen4-35B-A3B
Number of Parameters: 35B with 3B activated, plus 20B n-gram embedding and 2B MTP
Context Length: 1,048,576 natively.
Checkpoints: BF16, FP8, OMLX, GGUF quantized versions
Qwen4-35B-A3B-Q4_K_M
Input $0.06 Per 1M tokens, Output $0.36 Per 1M tokens
${EXAMPLE.benchmark} ${EXAMPLE.version} ${EXAMPLE.score} against ${EXAMPLE.rivalScore} for ${EXAMPLE.rival}
license: apache-2.0`;
const SOURCE = `Lines from the Qwen4-35B-A3B model card, the Hugging Face launch post, a GGUF file name and the Qwen Cloud price page, read ${EXAMPLE.checked}. The score line restates two bars of the card's chart.`;
const MAX_CHARS = 20_000;

const MILLION = 1_000_000;
const DAYS = 30;
const SCALE = { K: 1e3, M: 1e6, B: 1e9, T: 1e12, million: 1e6, billion: 1e9, trillion: 1e12 };

/** Bits per parameter. The fractions are from Hugging Face's table of GGUF types; the whole numbers are the ones in the label. */
const BITS = {
  F32: 32, BF16: 16, F16: 16, FP16: 16, FP8: 8, Q8_0: 8, INT8: 8,
  Q6_K: 6.5625, Q5_K: 5.5, Q5_K_M: 5.5, Q5_K_S: 5.5, Q4_K: 4.5, Q4_K_M: 4.5, Q4_K_S: 4.5, IQ4_XS: 4.25,
  Q4_0: 4, FP4: 4, NVFP4: 4, MXFP4: 4, INT4: 4, Q3_K: 3.4375, Q2_K: 2.625,
};

/** The same strings as ASK_BACK in the lesson's cell `d1-askback`. Change both together. */
const ASK_BACK = {
  'state of the art': 'On which benchmark, which version, measured by whom, on what date?',
  'open source': 'Which licence? Are the weights downloadable, and may we use them commercially?',
  '1m context': 'Is that input and output together? What is the largest input, and what does a full window cost?',
  agentic: 'Which tools, in which harness, for how many steps, and how often does a run finish correctly?',
  reasoning: 'Which effort setting? How many hidden tokens does it add to the bill and to the wait?',
  'fine-tuned': 'Were the weights changed by training, or were documents put in the prompt? Tested on what, before and after?',
  rag: 'What is searched, how, and how often is the right passage among the results?',
  grounded: 'Grounded in which sources? Does each answer show them, and who checks that the source says so?',
  'hallucination-free': 'Measured on which questions? How many, and how many were wrong?',
  faster: 'Time to the first token, or tokens per second? On which hardware, at which load, against what?',
  cheaper: 'Per token or per finished task? At which effort setting, with how many retries?',
};
const LOOSE = [
  [/state[ -]of[ -]the[ -]art|sota/, 'state of the art'], [/open[ -]source/, 'open source'], [/agentic/, 'agentic'],
  [/reasoning/, 'reasoning'], [/fine[ -]?tuned/, 'fine-tuned'], [/rag/, 'rag'], [/grounded/, 'grounded'],
  [/hallucination[ -]free/, 'hallucination-free'], [/faster/, 'faster'], [/cheaper/, 'cheaper'],
];

const TERMS = {
  GGUF: 'A file format for weights, used by llama.cpp. The bits per parameter are in the rest of the file name.',
  MTP: 'Multi-token prediction: a small part that drafts tokens ahead to speed up writing (model card).',
  MOE: 'Mixture of experts: many small sub-networks, of which a few work on each token.',
  PLE: 'Per-layer n-gram embedding: a big lookup table stored with the model (launch post).',
};
const SILENT = new Set(['API', 'GPU', 'RAM', 'VRAM', 'GPT']); // known, and nothing to explain here

/* ---------- reading the text ---------- */

const L = '(?<![A-Za-z0-9_$]|\\d[.,])';  // the number starts here, not in the middle of a word or a longer number
const R = '(?![A-Za-z0-9_])';
const NUM = '\\d+(?:\\.\\d+)?';
// Words that mark a line as being about a test. "answers" contains "swe" and "retrieval" contains "eval", hence the borders.
const TEST_WORD = /bench|(?<![a-z])eval|scor|index|arena|\bswe\b|gpqa|mmlu|aime|gsm\d|\bmath\b|accuracy|\bexam\b|\btests?\b|\btasks?\b|\bquestions\b|\bproblems\b/i;
const TEST_NAME = /[\w.-]*(?:bench(?!mark)|(?<![a-z])eval(?!uat)|arena|index|\bswe\b|gpqa|mmlu|aime|gsm\d)[\w-]*(?:\.\d+)?/i;
const OTHER_THINGS = '(?:tokens?|images?|users?|downloads?|dollars?|examples?|rows?|documents?|requests?|people|words?|pairs?|bytes?|samples?|environments?)';

const words = (s) => s.trim().replace(/\s+/g, ' ');
const toNumber = (s) => Number(s.replace(/,/g, ''));

/** All chips of the text, in reading order: {kind, text, line, start, end, …}. Earlier rules win a stretch of text. */
export function parse(text) {
  const lines = text.split('\n');
  const all = [];
  lines.forEach((s, line) => {
    const chips = [];
    const free = (a, b) => chips.every((c) => b <= c.start || a >= c.end);
    const add = (kind, start, end, more = {}) => {
      if (free(start, end)) chips.push({ kind, line, start, end, text: s.slice(start, end), ...more });
    };
    const each = (pattern, fn, flags = 'gi') => {
      const re = pattern instanceof RegExp ? pattern : new RegExp(pattern, flags);
      for (const m of s.matchAll(re)) fn(m, m.index, m.index + m[0].length, s.slice(0, m.index), s.slice(m.index + m[0].length));
    };
    const unknown = (start, end, say) => add('unknown', start, end, { say });

    /* 1 and 2: prices */
    const amount = '\\$(\\d[\\d,]*(?:\\.\\d+)?)(?![\\d.]*\\d)';
    each(`${amount}(?:\\s*(?:in|input))?\\s*/\\s*${amount}(?:\\s*(?:out|output)\\b)?${R}`, (m, a, b, _, after) => {
      if (/^\s*(?:\/|per|an?)\s*(?:month|year|day|hour|user|seat|person|image|minute)/i.test(after)) return;
      add('price', a, b, { n: toNumber(m[1]), n2: toNumber(m[2]), direction: 'pair' });
    });
    const directionOf = (before, tail, after) => {
      const near = before.slice(-24).replace(/.*\$/, '');
      if (/cach|batch/i.test(near + tail + after.slice(0, 12))) return 'other';
      const own = /\b(input|output)\b/i.exec(tail) || /^\s*\(?(input|output)\b/i.exec(after) || /^\s+(in|out)(?=\s*(?:[,;.)/|]|and\b|$))/i.exec(after);
      const said = own?.[1] || [...near.matchAll(/\b(input|output)\b/gi)].at(-1)?.[1];
      return said ? (/^in/i.test(said) ? 'input' : 'output') : 'not stated';
    };
    each(`${amount}([^$]{0,30}?(?:per\\s+(?:1\\s?M|(?:1\\s+|one\\s+)?million|MTok)|/\\s?(?:1\\s?M|million|MTok))${R}(?:\\s+(?:input\\s+|output\\s+)?tokens?)?)`, (m, a, b, before, after) => {
      add('price', a, b, { n: toNumber(m[1]), direction: directionOf(before, m[2], after) });
    });
    each(`\\$\\d[\\d,]*(?:\\.\\d+)?(?:\\s?(?:[KMBT]|million|billion|trillion)${R})?`, (m, a, b, before, after) => {
      // "$0.06 input, $0.36 output per 1M tokens": the unit is written once, for both.
      const next = /^([^$]{0,25})\$/.exec(after);
      const unit = next && chips.some((c) => c.kind === 'price' && c.start === b + next[1].length);
      const way = next && directionOf(before, '', next[1]);
      if (unit && /^\$[\d,.]+$/.test(m[0]) && (way === 'input' || way === 'output')) add('price', a, b, { n: toNumber(m[0].slice(1)), direction: way });
      else unknown(a, b, 'a dollar amount without "per million tokens". A price needs its unit.');
    });

    /* 3: precision labels */
    each(/(?<![A-Za-z0-9_])(?:I?Q\d[A-Z0-9_]*|(?:NV|MX)?FP\d+|B?F\d+|INT\d+)(?![A-Za-z0-9_])/gi, (m, a, b) => {
      const bits = BITS[m[0].toUpperCase()];
      if (bits) add('bits', a, b, { n: bits });
      else if (/^[A-Z0-9_]+$/.test(m[0])) unknown(a, b);
    });

    /* 4 and 5: active parameters, then parameters */
    const count = `${L}(${NUM})(?:\\s?([BT])|[\\s-]?(billion|trillion|million)|\\s?(M)(?=[\\s-]*param))${R}`;
    const size = (m) => Number(m[1]) * SCALE[m[2]?.toUpperCase() || m[3]?.toLowerCase() || m[4]?.toUpperCase()];
    const activeRow = /^[\s|*]*activ/i.test(s) && s.includes('|');
    each(`(?<![A-Za-z0-9_])A(${NUM})([BMT])${R}`, (m, a, b) => add('active', a, b, { n: Number(m[1]) * SCALE[m[2].toUpperCase()] }));
    each(`${L}(${NUM})\\s?M(?=\\s+activ)`, (m, a, b) => add('active', a, b, { n: Number(m[1]) * 1e6 }));
    each(count, (m, a, b, before, after) => {
      const n = size(m);
      const tail = /^[\s-]*(?:(?:are|is|parameters?|params?)\s+)*activ(?:ated|e)\b/i.exec(after);
      if (tail) add('active', a, b + tail[0].length, { n });
      else if (activeRow || /activ(?:e|ated)(?:\s+param\w*)?(?:\s+per\s+\w+)?[\s:|~(*]*$/i.test(before)) add('active', a, b, { n });
      else if (!/^[\s-]*param/i.test(after) && new RegExp(`^[\\s-]*(?:[\\w-]+\\s+)?${OTHER_THINGS}\\b`, 'i').test(after)) unknown(a, b, `the words after ${m[0]} say it counts something other than parameters.`);
      else if (m[3] && !/^[\s-]*(?:[a-z]+\s+)?param/i.test(after)) return; // "35 billion" of something in ordinary prose
      else add('params', a, b, { n });
    });

    /* 6: context */
    const link = '(?:[\\s|:=~(*_]+(?:length|window|size|limit|of|up|to|is|about|around|at|a|the|supports?|tokens?|input|output|[\\d.,]+[KM]?)(?![A-Za-z]))*[\\s|:=~(*_\\\\]*$';
    each(`${L}(?:(\\d{1,3}(?:,\\d{3})+|\\d{4,})|(${NUM})\\s?([KM]))\\+?${R}`, (m, a, b, before, after) => {
      const cap = new RegExp(`max(?:imum)?\\.?\\s+(input|output)${link}`, 'i').exec(before);
      const ahead = /^[\s-]*(?:tokens?[\s-]+)?(?:of\s+)?(?!sliding|causal|attention)(?:[a-z]+[\s-]+)?(?:context|window)\b/i.exec(after);
      const n = m[1] ? toNumber(m[1]) : Number(m[2]) * SCALE[m[3].toUpperCase()];
      if (cap) add('context', a, b, { n, scope: cap[1].toLowerCase() });
      else if (ahead) {
        const loose = /^1M\+?$/i.test(m[0]) && /context$/i.test(ahead[0]);
        add('context', a, loose ? b + ahead[0].length : b, { n, scope: 'window', ...(loose ? { ask: ASK_BACK['1m context'] } : {}) });
      } else if (new RegExp(`(?:context|(?<!sliding |causal |attention )window)${link}`, 'i').test(before)) add('context', a, b, { n, scope: 'window' });
      else if (m[3] && /^[\s-]*(?:(?:input|output)\s+)?tokens?\b/i.test(after)) unknown(a, b, `${m[0]} tokens of what? A context window, a training set and a bill are all counted in tokens. The words around it do not say which.`);
      else if (m[3]) unknown(a, b, `${m[0]} of what? The words around it do not say tokens of context, or parameters.`);
    });
    each(`${L}${NUM}[KMBT]${R}`, (m, a, b) => unknown(a, b, `${m[0]} of what? The words around it do not say.`), 'g');

    /* 7: scores */
    const about = TEST_WORD.test(s);
    const percents = [...s.matchAll(new RegExp(`${L}(\\d{1,3}(?:\\.\\d+)?)\\s?%`, 'g'))];
    const isSetting = (m) => /=\s*["']?$/.test(s.slice(0, m.index)); // width="100%", temperature = 1.0
    for (const m of percents) {
      if (isSetting(m)) continue;
      const [a, b] = [m.index, m.index + m[0].length];
      const difference = /^\s*(?:faster|cheaper|lower|higher|less|more|fewer|smaller|larger|better|off|discount|reduction|increase|(?:[\w-]+\s+){0,3}(?:loss|drop|gain|degradation|improvement))\b/i.test(s.slice(b));
      if (difference) unknown(a, b, `${m[0]} is a difference, not a score. Ask: compared with what?`);
      else if (about && Number(m[1]) <= 100) add('score', a, b, { n: Number(m[1]) });
      else unknown(a, b, `${m[0]} of what? The line names no test.`);
    }
    if (about && !percents.length) {
      const found = [...s.matchAll(new RegExp(`${L}(\\d{1,2}\\.\\d)(?![\\d.]*\\d|[A-Za-z_%×]|\\s?(?:tok|GB|MB|GiB|ms\\b|s\\b|x\\b|×|hours?|minutes?|points?|pts))`, 'g'))]
        .filter((m) => free(m.index, m.index + m[0].length) && !isSetting(m));
      // "Terminal Bench 4.1 21.2" and "for Opus 5.6": a small number right after a name is a version, not a score.
      const afterName = (m) => Number(m[1]) < 10 && /(?:^|[\s|*(])[A-Z][\w.-]*[ -]$/.test(s.slice(0, m.index));
      const real = found.filter((m) => !afterName(m));
      for (const m of real) add('score', m.index, m.index + m[0].length, { n: Number(m[1]) });
      if (!real.length) for (const m of found) unknown(m.index, m.index + m[0].length, `is ${m[0]} the version of the test, or a score? The line does not say.`);
    }

    /* 8: licences */
    const KNOWN = /^(?:apache(?:\s+licen[sc]e)?,?(?:\s+version)?[ -]2\.0|mit)(?:\s+licen[sc]e)?$/i;
    const strange = 'a licence this decoder does not know. Read its text.';
    const licence = (a, value) => {
      const v = value.replace(/[\s.*_)\]]+$/, '');
      if (!v) return;
      if (KNOWN.test(v)) add('licence', a, a + v.length); else unknown(a, a + v.length, strange);
    };
    each(/\blicen[sc]e(?:_name)?\**\s*[:|]\**\s*\[?([^\]|,;\n]+)/gi, (m, a, b) => licence(b - m[1].length, m[1]));
    each(/(?<![\w-])(?:Apache[ -]2\.0|MIT(?=\s+licen[sc]e))(?![\w-])/gi, (m, a, b, before) => {
      if (/modified|variant|based on/i.test(before.slice(-40))) unknown(a, b, `the text says this licence is changed. It is not the standard one. Read its text.`);
      else add('licence', a, b);
    });
    each(/(?:[A-Z][\w.&-]*\s+|\d[\d.]*\s+)+Licen[sc]e\b/g, (m, a) => {
      const lead = /^(?:The|See|This|Our|Under|Read)\s+/.exec(m[0])?.[0].length || 0;
      if (m[0].slice(lead).includes(' ')) licence(a + lead, m[0].slice(lead));
    });

    /* 9: loose words */
    for (const [re, key] of LOOSE) each(`(?<![A-Za-z0-9_])(?:${re.source})(?![A-Za-z0-9_])`, (m, a, b) => add('loose', a, b, { ask: ASK_BACK[key] }));

    /* 10: terms, and everything that looks like one and is not known */
    each(/[A-Za-z0-9_.-]+/g, (m, a) => {
      const shouted = !/[a-z]/.test(m[0]);
      for (const p of m[0].matchAll(/[^-]+/g)) {
        const part = p[0].replace(/^\.+|\.+$/g, '');
        const at = a + p.index + p[0].indexOf(part);
        const caps = /^[A-Z]{3,6}$/.test(part);
        if (TERMS[part.toUpperCase()] && /^(?:[A-Z]+|MoE)$/.test(part)) add('term', at, at + part.length, { say: TERMS[part.toUpperCase()] });
        else if (SILENT.has(part) || /[a-z]/.test(part) || /^V\d/.test(part) || TEST_NAME.test(part)) continue;
        else if ((caps && shouted) || (/[A-Z]/.test(part) && /[\d_]/.test(part))) unknown(at, at + part.length);
      }
    });

    chips.sort((x, y) => x.start - y.start);
    addUp(s, chips);
    all.push(...chips);
  });
  return { text, lines, chips: all, byLine: (i) => all.filter((c) => c.line === i) };
}

/** "35B …, plus 20B … and 2B …" is a sum. Anything less clear ("including 64B", a list of other models) is not added up. */
function addUp(s, chips) {
  const params = chips.filter((c) => c.kind === 'params' && s[c.start - 1] !== '-');
  let run = [];
  const close = () => {
    if (run.length > 1) {
      const sum = { parts: run.map((c) => c.n), n: run.reduce((t, c) => t + c.n, 0) };
      for (const c of chips) if (run.includes(c) || c.kind === 'active') c.sum = sum;
    }
    run = [];
  };
  params.forEach((c, i) => {
    const gap = i ? s.slice(params[i - 1].end, c.start) : '';
    const joined = i && gap.length <= 70 && !/[=|;]|[.!?]\s|\b(?:includ\w*|of which|vs|versus|against|than|beats?|total)\b/i.test(gap)
      && (/\bplus\b|\+/i.test(gap) || (run.length > 1 && /\band\b|,/.test(gap)));
    if (!joined) close();
    run.push(c);
  });
  close();
}

/* ---------- the arithmetic ---------- */

const gbOf = (params, bits) => params * bits / 8 / 1e9;

/** The total an active count belongs to, or null when the text does not settle it. */
function totalFor(p, c) {
  if (c.sum) return { n: c.sum.n, from: 'the total of this line' };
  const mates = p.byLine(c.line).filter((x) => x.kind === 'params');
  const s = p.lines[c.line];
  const beside = mates.find((x) => x.end <= c.start && /^[ -]$/.test(s.slice(x.end, c.start)));
  if (beside) return { n: beside.n, from: 'the count in the same name' };
  const total = mates.filter((x) => /^\s*(?:in\s+)?total\b/i.test(s.slice(x.end)));
  if (total.length === 1) return { n: total[0].n, from: 'the total on this line' };
  if (mates.length === 1) return { n: mates[0].n, from: 'the other count on this line' };
  const everywhere = new Set(p.chips.filter((x) => x.kind === 'params').map((x) => x.n));
  return !mates.length && everywhere.size === 1 ? { n: [...everywhere][0], from: 'the only parameter count in your text' } : null;
}

/** The largest thing the text says is stored. */
const largest = (p) => p.chips.reduce((top, c) => (c.kind === 'params' ? Math.max(top, c.n, c.sum?.n || 0) : top), 0);

/** The input and output price that belong together: this chip's line first, then the only other one in the text. */
function pricesFor(p, chip) {
  const prices = p.chips.filter((c) => c.kind === 'price');
  const start = chip || prices.find((c) => c.direction === 'pair' || c.direction === 'input') || prices.find((c) => c.direction === 'output');
  if (!start) return { in: null, out: null };
  if (start.direction === 'pair') return { in: start.n, out: start.n2 };
  if (start.direction !== 'input' && start.direction !== 'output') return { in: null, out: null };
  const want = start.direction === 'input' ? 'output' : 'input';
  const near = prices.filter((c) => c.line === start.line && c.direction === want);
  const any = prices.filter((c) => c.direction === want);
  const other = near[0]?.n ?? (any.length === 1 ? any[0].n : null);
  return start.direction === 'input' ? { in: start.n, out: other } : { in: other, out: start.n };
}
function costs(price, v) {
  const input = price.in == null ? null : v.tokIn * price.in / MILLION;
  const output = price.out == null ? null : v.tokOut * price.out / MILLION;
  const one = (input || 0) + (output || 0);
  return { input, output, one, day: one * v.perDay, month: one * v.perDay * DAYS };
}

/** What the line of a score says: the test, its version, its size, and the score to compare with. */
function scoreFacts(p, c, v) {
  const s = p.lines[c.line];
  const scores = p.byLine(c.line).filter((x) => x.kind === 'score');
  const named = TEST_NAME.exec(s);
  let name = named?.[0].replace(/[.-]+$/, '') || '';
  if (/^bench$/i.test(name)) name = `${/([A-Z][\w-]*)\s+$/.exec(s.slice(0, named.index))?.[1] || ''} ${name}`.trim();
  if (/^(?:index|arena|eval)$/i.test(name)) name = words(/((?:[A-Z][\w-]*\s+){0,3})$/.exec(s.slice(0, named.index))[1] + name);
  let version = null;
  if (named) {
    const rest = named.index + named[0].length;
    const m = /^\s+(v?\d+(?:\.\d+)?)(?![\d%]|\.\d)/.exec(s.slice(rest));
    if (m && !scores.some((x) => x.start < rest + m[0].length && x.end > rest)) version = m[1];
    version ??= /v\d+(?:\.\d+)?$/.exec(name)?.[0] || null;
  }
  const inText = /(?<![\d.,$])(\d[\d,]*)\s+(?:[A-Za-z/-]+\s+){0,2}(?:tasks|questions|problems|issues)\b/i.exec(s);
  const tasks = v.tasks ?? (inText ? toNumber(inText[1]) : null);

  const i = scores.indexOf(c);
  let other = scores[i === 0 ? 1 : 0];
  // Two scores compare only when they are of the same test.
  if (other && TEST_NAME.test(s.slice(Math.min(c.end, other.end), Math.max(c.start, other.start)))) other = null;
  const whoIs = (x) => /^\s*(?:for|by|from)\s+([A-Z][\w.-]*(?:\s+[A-Z\d][\w.-]*){0,3})/.exec(s.slice(x.end))?.[1].replace(/[.,]+$/, '') || null;
  const rival = other ? whoIs(other) : /\b(?:vs\.?|versus|against|than|over|beats)\s+([A-Z][\w.-]*(?:\s+[A-Z\d][\w.-]*){0,3})/.exec(s)?.[1].replace(/[.,]+$/, '') || null;
  const gap = other ? Number((c.n - other.n).toFixed(2)) : null;
  const flat = (x) => x.toLowerCase().replace(/[\s-]/g, '');
  const isExample = flat(name) === flat(EXAMPLE.benchmark) && version?.replace(/^v/, '') === EXAMPLE.version;
  return { name, version, tasks, tasksFrom: v.tasks != null ? YOURS : inText ? TEXT : null, countable: tasks != null && v.passFail, other, rival, gap, isExample, by: testerOf(p, name) };
}

/** Who ran the test, when a line says so for this test, or for scores in general. */
function testerOf(p, name) {
  const found = [];
  for (const s of p.lines.flatMap((line) => line.split(/(?<=[.!?])\s+/))) {
    const m = /\b(?:cited from|measured by|tested by|evaluated by|run by)\s+(?:the\s+)?([^.,:;|()]+)/i.exec(s);
    const own = /\bour (?:own |built-in |internal |in-house )*(?:benchmarks?|evaluations?|runs|tests?|harness|measurements?)\b/i.exec(s);
    if (m || own) found.push({ who: m ? words(m[1]) : `"${own[0]}": the vendor itself`, mine: name && s.toLowerCase().includes(name.toLowerCase()), other: TEST_NAME.test(s) });
  }
  const general = found.filter((f) => !f.other);
  return (found.find((f) => f.mine) || (general.length === 1 ? general[0] : null))?.who || null;
}

/* ---------- writing numbers ---------- */

const plain = (n, digits = 2) => n.toLocaleString('en', { maximumFractionDigits: digits });
const inWords = (n) => (n >= 1e12 ? `${plain(n / 1e12)} trillion` : n >= 1e9 ? `${plain(n / 1e9)} billion` : `${plain(n / 1e6)} million`);
const short = (n) => (n >= 1e12 ? `${plain(n / 1e12)}T` : n >= 1e9 ? `${plain(n / 1e9)}B` : `${plain(n / 1e6)}M`);
const fixed = (n, d) => n.toLocaleString('en', { minimumFractionDigits: d, maximumFractionDigits: d });
const gb = (n) => `${n >= 0.1 ? fixed(n, 1) : Number(n.toPrecision(2))} GB`;
const share = (x) => `${fixed(x * 100, 1)}%`;
/** Dollars: cents from $1 up, two significant digits below. */
const usd = (x) => (x >= 1 ? `$${fixed(x, 2)}` : x > 0 ? `$${x.toFixed(Math.min(20, Math.max(2, 1 - Math.floor(Math.log10(x)))))}` : '$0');
const list = (x) => `$${plain(x, 4)}`;
const count = (n, one) => `${plain(n, 1)} ${n === 1 ? one : `${one}s`}`;
const points = (g) => `${fixed(Math.abs(g), 1)} ${Math.abs(g) === 1 ? 'point' : 'points'}`;
/** A gap in points, as a number of pass/fail tasks. */
const gapTasks = (g, tasks) => count(Math.round(tasks * Math.abs(g) / 100), 'task');
const fits = (size, v) => (size <= v.mem ? 'fits' : 'does not fit');
const priceText = (p) => (p.in != null && p.out != null ? `${list(p.in)} in / ${list(p.out)} out per 1M`
  : p.in != null ? `${list(p.in)} in per 1M. Output: not stated` : p.out != null ? `${list(p.out)} out per 1M. Input: not stated` : null);

/* Where an answer of the flow comes from. */
const [TEXT, YOURS, USUAL, MISSING] = ['the text', 'your input', 'usual practice', 'missing'];

/* ---------- <claim-decoder> ---------- */

const CSS = `
.part > claim-decoder { max-width: var(--wide); clear: right; }
.part > p:has(> claim-decoder:only-child) { max-width: var(--wide); margin: 0; clear: right; }
claim-decoder { display: block; margin: 0 0 1.75rem; padding: var(--box); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
claim-decoder p { margin: 0; }
claim-decoder .cd-grid { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 1.5rem 2.5rem; align-items: start; }
claim-decoder .cd-col { display: grid; gap: 1.25rem; min-width: 0; }
claim-decoder .cd-top { display: flex; justify-content: space-between; align-items: end; gap: 1rem; margin-bottom: .4rem; }
claim-decoder .cd-label { color: var(--muted); font-size: .875rem; line-height: 1.4; }
claim-decoder .cd-note { color: var(--muted); font-size: .8125rem; line-height: 1.5; }
claim-decoder textarea { margin: 0 0 .5rem; font: 400 .8125rem/1.6 var(--mono); }
claim-decoder .cd-text { max-height: 26rem; overflow: auto; font: 400 .875rem/2 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
claim-decoder .cd-chip { display: inline; margin: 0; padding: .15em .2em; border: 0; border-bottom: 2px solid var(--accent); border-radius: 3px 3px 0 0; background: transparent; color: inherit; font: inherit; line-height: 1.3; text-align: left; white-space: pre-wrap; cursor: pointer; }
claim-decoder .cd-chip:hover { background: #242427; }
claim-decoder .cd-chip[aria-pressed=true] { background: #383324; }
claim-decoder .cd-loose { border-bottom: 2px dashed var(--muted); }
claim-decoder .cd-unknown { border-bottom: 2px dotted var(--bad); }
claim-decoder .cd-legend { display: flex; flex-wrap: wrap; gap: .25rem 1.25rem; margin-top: .5rem; font-size: .8125rem; }
claim-decoder .cd-legend .cd-known { border-bottom: 2px solid var(--accent); }
claim-decoder .cd-panel { display: grid; gap: .6rem; align-content: start; min-height: 19rem; font-size: .9375rem; line-height: 1.5; }
claim-decoder .cd-panel h4 { margin: 0; font-family: var(--mono); font-weight: 600; overflow-wrap: anywhere; }
claim-decoder .cd-bad { color: var(--bad); }
claim-decoder .cd-ok { color: var(--ok); }
claim-decoder table { margin: 0; }
claim-decoder :is(td, th) { padding: .3rem .75rem .3rem 0; font-size: .9375rem; }
claim-decoder tbody th { color: var(--text); font-weight: 400; }
claim-decoder td { font-variant-numeric: tabular-nums; }
claim-decoder .cd-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .75rem 1rem; padding-top: 1.25rem; border-top: 1px solid var(--line); }
claim-decoder .cd-fields label { display: block; margin-bottom: .3rem; }
claim-decoder .cd-fields input[type=number] { width: 100%; font-variant-numeric: tabular-nums; }
claim-decoder .cd-fields .cd-check { display: flex; align-items: center; gap: .6rem; min-height: 2.5rem; margin: 0; align-self: end; cursor: pointer; }
claim-decoder .cd-check input { flex: none; width: 1.125rem; height: 1.125rem; margin: 0; }
@container (max-width: 720px) {
  claim-decoder .cd-grid { grid-template-columns: minmax(0, 1fr); }
  claim-decoder .cd-panel { min-height: 0; padding-top: 1.25rem; border-top: 1px solid var(--line); }
}
.cq-line { stroke: var(--line); }`;
if (!document.getElementById('claim-decoder-css')) {
  const style = document.createElement('style');
  style.id = 'claim-decoder-css';
  style.textContent = CSS;
  document.head.append(style);
}

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids.filter((x) => x != null && x !== false));
  return n;
};
const say = (...kids) => h('p', {}, ...kids);
const bold = (text) => h('b', {}, text);
const note = (...kids) => h('p', { class: 'cd-note' }, ...kids);
const table = (...rows) => h('table', {}, h('tbody', {}, ...rows.map(([name, ...cells]) =>
  h('tr', {}, h('th', { scope: 'row' }, name), ...cells.map((c) => h('td', { class: c === 'fits' ? 'cd-ok' : c === 'does not fit' ? 'cd-bad' : null }, c))))));
const KIND_CLASS = { loose: 'cd-loose', unknown: 'cd-unknown' };

const FIELDS = { // name: [label, starting value, step, largest value]
  mem: ['My memory, GB', 16, 'any', 1e6], perDay: ['Requests a day', 10000, 1, 1e9],
  tokIn: ['Tokens in', 2000, 1, 1e9], tokOut: ['Tokens out', 500, 1, 1e9], tasks: ['Tasks in the test', '', 1, 1e9],
};

class ClaimDecoder extends HTMLElement {
  connectedCallback() {
    if (this.area) return;
    const uid = `cd-${Math.random().toString(36).slice(2, 8)}`;
    this.sel = null;
    this.area = h('textarea', { id: `${uid}-text`, rows: 11, maxlength: MAX_CHARS, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Release text' });
    this.area.value = DEFAULT_TEXT;
    this.shown = h('div', { class: 'cd-text', role: 'group', 'aria-label': 'The same text, with every term the decoder found as a button' });
    this.legend = h('p', { class: 'cd-legend', role: 'status' });
    this.panel = h('div', { class: 'cd-panel', role: 'region', 'aria-live': 'polite', 'aria-label': 'What the selected term means' });
    this.f = {};
    const fields = Object.entries(FIELDS).map(([name, [label, value, step, max]]) => {
      const input = this.f[name] = h('input', { type: 'number', id: `${uid}-${name}`, min: 0, max, step, value, inputmode: 'decimal', placeholder: name === 'tasks' ? 'not stated' : null });
      return h('div', {}, h('label', { class: 'cd-label', for: input.id }, label), input);
    });
    this.f.passFail = h('input', { type: 'checkbox' });
    this.append(h('div', { class: 'cd-grid' },
      h('div', { class: 'cd-col' },
        h('div', {},
          h('div', { class: 'cd-top' }, h('label', { class: 'cd-label', for: this.area.id }, 'Release text. Edit it, or paste your own.'),
            h('button', { type: 'button', class: 'btn', onclick: () => { this.area.value = DEFAULT_TEXT; this.sel = null; this.read(); this.changed(); } }, 'Reset')),
          this.area, this.source = note(SOURCE)),
        h('div', {}, h('p', { class: 'cd-label' }, 'Decoded. Select an underlined term.'), this.shown, this.legend)),
      h('div', { class: 'cd-col' }, this.panel, h('div', { class: 'cd-fields' }, ...fields,
        h('label', { class: 'cd-label cd-check' }, this.f.passFail, 'Each task is pass or fail')))));
    // Registered before the flow player binds, so `value` is already up to date when the player reads it.
    this.addEventListener('input', (e) => { if (e.target === this.area) this.read(); else if (e.target !== this) this.show(); });
    this.read();
  }

  changed() { this.dispatchEvent(new Event('input', { bubbles: true })); }

  inputs() {
    const v = { passFail: this.f.passFail.checked };
    for (const [name, [, , , max]] of Object.entries(FIELDS)) {
      const n = Math.min(max, Math.max(0, Number(this.f[name].value) || 0));
      v[name] = name === 'tasks' ? Math.round(n) || null : n;
    }
    return v;
  }

  /** Read the text again. The selected term stays selected if it is still there, or if something was typed in its place. */
  read() {
    const old = this.sel;
    this.p = parse(this.area.value);
    const { chips } = this.p;
    this.sel = (old && (chips.find((c) => c.line === old.line && c.text === old.text && c.kind === old.kind) || chips.find((c) => c.line === old.line && c.start === old.start))) || null;
    this.source.hidden = this.area.value !== DEFAULT_TEXT;
    this.buttons = new Map();
    const out = [];
    this.p.lines.forEach((s, i) => {
      if (i) out.push('\n');
      let at = 0;
      for (const c of this.p.byLine(i)) {
        const b = h('button', { type: 'button', class: `cd-chip ${KIND_CLASS[c.kind] || ''}`, 'aria-pressed': 'false', onclick: () => { this.sel = c; this.show(); this.changed(); } }, c.text);
        if (c.kind === 'unknown') b.setAttribute('aria-label', `${c.text}, not recognised`);
        this.buttons.set(c, b);
        out.push(s.slice(at, c.start), b);
        at = c.end;
      }
      out.push(s.slice(at));
    });
    this.shown.replaceChildren(...out);
    const unknowns = chips.filter((c) => c.kind === 'unknown');
    const loose = chips.filter((c) => c.kind === 'loose').length;
    const strange = [...new Set(unknowns.map((c) => c.text))];
    this.legend.replaceChildren(
      h('span', { class: 'cd-known' }, `known: ${chips.length - loose - unknowns.length}`),
      h('span', { class: 'cd-loose' }, `loose words: ${loose}`),
      h('span', { class: 'cd-unknown' }, `not recognised: ${strange.length ? strange.slice(0, 6).join(', ') + (strange.length > 6 ? ` and ${strange.length - 6} more` : '') : 'none'}`));
    this.show();
  }

  show() {
    for (const [c, b] of this.buttons) b.setAttribute('aria-pressed', String(c === this.sel));
    if (this.sel) this.panel.replaceChildren(h('h4', {}, this.sel.text), ...explain(this.p, this.sel, this.inputs()).filter(Boolean));
    else this.panel.replaceChildren(say(this.p.chips.length ? 'Select an underlined term to see what it means and what it adds up to.' : 'The decoder found nothing it knows in this text. That says something about the decoder, not about the text.'));
  }

  /** The selected claim, with the text and the reader's numbers, as JSON for <flow-player input-from>. */
  get value() {
    if (!this.p) return '';
    const { chips } = this.p;
    const c = this.sel || chips.find((x) => x.kind === 'score') || chips[0];
    if (!c) return '';
    const v = this.inputs();
    const n2 = c.kind === 'score' ? scoreFacts(this.p, c, v).other?.n : c.n2;
    const unit = { params: 'parameters', active: 'parameters', bits: 'bits', context: 'tokens', price: 'USD per 1M tokens', score: 'points' }[c.kind];
    return JSON.stringify({ kind: c.kind, text: c.text, line: c.line, n: c.n, n2, unit, direction: c.direction, index: chips.indexOf(c), source: this.p.text, inputs: v });
  }
}

/** The panel for one chip: a list of nodes. */
function explain(p, c, v) {
  const sizes = (n) => table(...[16, 8, 4.5].map((bits) => [`${bits} bits`, gb(gbOf(n, bits)), v.mem ? fits(gbOf(n, bits), v) : '']));
  const memory = v.mem ? `Your memory: ${plain(v.mem)} GB.` : 'Fill in "My memory" to compare.';
  switch (c.kind) {
    case 'params': {
      const others = p.byLine(c.line).filter((x) => x.kind === 'params').length > 1;
      return [
        say(`${inWords(c.n)} parameters: the numbers in the model's weights. Size = parameters × bits ÷ 8.`), sizes(c.n),
        c.sum && say(bold(`This line stores ${c.sum.parts.map(short).join(' + ')} = ${short(c.sum.n)}.`)), c.sum && sizes(c.sum.n),
        !c.sum && others && note('This line has more than one count. The decoder does not add them up: one may include another, or belong to another model.'),
        note(memory)];
    }
    case 'active': {
      const t = totalFor(p, c);
      return [
        say(`${inWords(c.n)} parameters do the arithmetic for one token (mixture of experts). This predicts work per token, so speed. It does not predict memory or quality.`),
        t?.n ? say(bold(`${short(c.n)} ÷ ${short(t.n)} = ${share(c.n / t.n)}`), `, using ${t.from}.`) : say('The text does not say clearly which total this belongs to, so there is no share to compute.')];
    }
    case 'bits': {
      const S = largest(p);
      return [
        say(`About ${plain(c.n, 4)} bits per parameter.`),
        ...(S ? [say(`Using ${short(S)}, the largest count in your text: `, bold(`${short(S)} × ${plain(c.n, 4)} ÷ 8 = ${gb(gbOf(S, c.n))}`), v.mem ? `. It ${fits(gbOf(S, c.n), v)} in ${plain(v.mem)} GB.` : '.'),
          v.mem ? say(`Bits per weight that would fit ${plain(v.mem)} GB: ${plain(v.mem * 1e9 * 8 / S)}.`) : note(memory)]
          : [say('There is no parameter count in the text to size.')]),
        note('The label names the main format. Real files keep some parts at more bits.')];
    }
    case 'context': {
      const price = pricesFor(p);
      const [rate, side] = c.scope === 'output' ? [price.out, 'output'] : [price.in, 'input'];
      return [
        say(`${plain(c.n)} tokens: ${{ window: 'the most the model can work with at once, input and output together', input: 'the largest input allowed', output: 'the longest output allowed' }[c.scope]}.`),
        rate != null ? say(`${c.scope === 'window' ? 'One full window of input' : `That much ${side}`} costs ${plain(c.n)} × ${list(rate)} ÷ 1,000,000 = `, bold(usd(c.n * rate / MILLION)), '.') : say(`The text gives no ${side} price, so the cost of filling it is a question to ask.`),
        c.ask && say(bold('Ask: '), c.ask)];
    }
    case 'price': {
      const price = pricesFor(p, c);
      const top = say(c.direction === 'pair' ? 'US dollars per million tokens, read as input / output, the usual order.' : c.direction === 'other' ? 'US dollars per million tokens, at a cached or batch rate.' : `US dollars per million tokens. Direction: ${c.direction}.`);
      if (price.in == null && price.out == null) return [top, say(c.direction === 'other' ? 'The sum here covers ordinary input and output only.' : 'The text does not say whether this is for input or for output, so the decoder does not compute a bill.')];
      const b = costs(price, v);
      const half = (name, tokens, rate, x) => (rate == null ? [name, 'price not in the text', ''] : [name, `${plain(tokens)} × ${list(rate)} ÷ 1M`, usd(x)]);
      return [top,
        table(half('input', v.tokIn, price.in, b.input), half('output', v.tokOut, price.out, b.output),
          ['one request', '', usd(b.one)], ['one day', count(v.perDay, 'request'), usd(b.day)], ['one month', `${DAYS} days`, usd(b.month)]),
        (price.in == null || price.out == null) && say(`The ${price.in == null ? 'input' : 'output'} price is missing, so this is only part of the bill.`)];
    }
    case 'score': {
      const f = scoreFacts(p, c, v);
      return [
        say('A benchmark score. It is often the share of tasks passed, but that depends on how this benchmark marks. Some give partial credit. Some report a rating.'),
        f.gap != null && say(`${plain(c.n)} against ${plain(f.other.n)}${f.rival ? ` for ${f.rival}` : ''}: ${f.gap < 0 ? 'behind by ' : f.gap ? 'ahead by ' : ''}`, bold(f.gap ? points(f.gap) : 'level'), '.'),
        f.countable ? say(`On ${plain(f.tasks)} pass/fail tasks${f.tasksFrom === TEXT ? ' (the size is in the text)' : ''}: ${plain(c.n)}% is `, bold(`${fixed(f.tasks * c.n / 100, 1)} tasks`),
          f.gap ? [', and the gap is about ', gapTasks(f.gap, f.tasks)].join('') : '', '.')
          : f.tasks ? say(`${plain(f.tasks)} tasks, but is each one pass or fail? Tick the box if the benchmark's own page says so. Until then this is not a number of tasks.`)
            : say('Out of how many tasks, and marked how? The text does not say. Ask.'),
        f.isExample && !f.countable && note(`${EXAMPLE.tester} says: ${EXAMPLE.tasks} ${EXAMPLE.marking} tasks, each run ${EXAMPLE.repeats} times (`, h('a', { href: EXAMPLE.testerUrl, target: '_blank', rel: 'noopener' }, 'its page'), `, read ${EXAMPLE.checked}). Put ${EXAMPLE.tasks} in "Tasks in the test" and tick the box.`)];
    }
    case 'licence': return [say('A standard open licence identifier. Read the licence text for what you may do.')];
    case 'loose': return [say('A loose word: not a measurement until somebody answers this.'), say(bold('Ask: '), c.ask)];
    case 'term': return [say(c.say)];
    default: return [
      say(h('b', { class: 'cd-bad' }, 'not recognised'), c.say ? `: ${c.say}` : '. This decoder knows no term spelled this way.'),
      !c.say && say('Look it up in the release\'s own notes. Do not guess.')];
  }
}
if (!customElements.get('claim-decoder')) customElements.define('claim-decoder', ClaimDecoder);

/* ---------- the flow ---------- */

const QUESTIONS = ['Of what?', 'Measured how?', 'By whom?', 'Against what?', 'At what price?', 'So what for me?'];
const ASK = 'ask';

/** The six answers for one claim: [answer, where it comes from]. */
function answersFor(p, c, v) {
  const price = pricesFor(p, c.kind === 'price' ? c : null);
  const paid = priceText(price);
  const five = paid ? [paid, TEXT] : [ASK, MISSING];
  const mem = v.mem ? [`your memory: ${plain(v.mem)} GB`, YOURS] : [ASK, MISSING];
  const fit = (size) => (v.mem ? `: ${fits(size, v)}` : '');
  switch (c.kind) {
    case 'score': {
      const f = scoreFacts(p, c, v);
      const tasks = `tasks: ${f.tasks ? plain(f.tasks) : 'not stated'}`;
      return [
        f.name ? [`${f.name} · version: ${f.version || 'not stated'} · ${tasks}`, TEXT] : [`which test? ${ASK} · ${tasks}`, MISSING],
        [v.passFail ? `pass or fail, you say. Effort setting and harness: ${ASK}` : `marking, effort setting and harness: ${ASK}`, MISSING],
        f.by ? [f.by, TEXT] : [ASK, MISSING],
        f.other ? [`${plain(f.other.n)}${f.rival ? ` for ${f.rival}` : ', for a model the line does not name'}`, TEXT] : f.rival ? [`${f.rival}, with no score given`, TEXT] : [ASK, MISSING],
        five,
        f.countable ? [f.gap != null ? `${f.gap < 0 ? 'behind by about' : 'a lead of about'} ${gapTasks(f.gap, f.tasks)}` : `about ${fixed(f.tasks * c.n / 100, 1)} of ${plain(f.tasks)} tasks`, YOURS]
          : [f.tasks ? 'cannot say until you know if tasks are pass or fail' : 'cannot say until you know the number of tasks and the marking', MISSING],
      ];
    }
    case 'params': return [
      [`${inWords(c.n)} numbers in the weights`, TEXT], ['as stated. Check: add up the file list', USUAL], ['the vendor', USUAL], mem, five,
      [`${gb(gbOf(c.n, 16))} at 16 bits${fit(gbOf(c.n, 16))}`, YOURS]];
    case 'active': {
      const t = totalFor(p, c);
      return [
        [`${inWords(c.n)} parameters used per token`, TEXT], ['stated by the vendor', USUAL], ['the vendor', USUAL],
        t ? [`the total: ${short(t.n)}`, TEXT] : [`the total: ${ASK}`, MISSING], five,
        [`work per token, not memory${t ? `. ${share(c.n / t.n)} of the total` : ''}`, t ? TEXT : USUAL]];
    }
    case 'bits': {
      const S = largest(p);
      return [
        [`${plain(c.n, 4)} bits per parameter`, USUAL], ['nominal. Real files keep some parts at more bits', USUAL], ['whoever made the build', USUAL], mem, five,
        S ? [`${gb(gbOf(S, c.n))} for ${short(S)}${fit(gbOf(S, c.n))}`, YOURS] : [`how many parameters? ${ASK}`, MISSING]];
    }
    case 'context': {
      const rate = c.scope === 'output' ? price.out : price.in;
      const own = c.scope === 'window';
      return [
        [`${plain(c.n)} tokens, ${{ window: 'input and output together', input: 'input only', output: 'output only' }[c.scope]}`, TEXT],
        [own ? 'the model\'s own limit. A host may allow less' : 'a limit on requests. The model\'s own window may differ', USUAL], [own ? 'the vendor' : 'the vendor or the host', USUAL],
        ['your largest prompt: ask yourself', MISSING], five,
        rate != null ? [`${own ? 'one full window of input' : `that much ${c.scope}`} costs ${usd(c.n * rate / MILLION)}`, TEXT] : ['ask the price', MISSING]];
    }
    default: { // price
      const b = costs(price, v);
      return [
        [`US dollars per 1M tokens, ${{ pair: 'input / output', other: 'cached or batch', 'not stated': 'direction not stated' }[c.direction] || c.direction}`, TEXT],
        ['list price. Cached and batch prices differ', USUAL], ['the host', USUAL], [`the model you use today: ${ASK}`, MISSING], five,
        paid ? [`${usd(b.month)} a month at your traffic${price.in == null || price.out == null ? `, ${price.in == null ? 'output' : 'input'} only` : ''}`, YOURS] : ['is it the input or the output price? ask', MISSING]];
    }
  }
}

/** The two questions the player stops for: before station 1 and before station 6. Either may be null. */
function asksFor(p, c, v) {
  const near = (x, most, part) => Math.min(most, Math.abs(x) * part);
  switch (c.kind) {
    case 'score': {
      const f = scoreFacts(p, c, v);
      const tasks = f.tasks ?? (f.isExample ? EXAMPLE.tasks : 500);
      const source = f.tasks || !f.isExample ? '' : ` The ${EXAMPLE.tasks} is from ${EXAMPLE.tester}, who ran the test. The text does not give it.`;
      const x = tasks * Math.abs(f.gap || c.n) / 100;
      const right = 'it depends on how this benchmark marks';
      return [
        { q: `What does the number ${plain(c.n)} tell you by itself?`, choices: [`the model passed ${plain(c.n)}% of the tasks`, right, `${plain(c.n)}% of its answers are right in real use`], accept: [right],
          reveal: 'Often a score is the share of tasks passed. Some benchmarks give partial credit, and some report a rating. Read how this one marks.' },
        { q: `${f.gap ? `A gap of ${points(f.gap)}` : `A score of ${plain(c.n)}%`} on ${plain(tasks)} pass/fail tasks is about how many tasks?`, kind: 'number', accept: Math.round(x), tolerance: 0.5,
          reveal: `${plain(tasks)} × ${plain(Math.abs(f.gap || c.n))} ÷ 100 = ${plain(x)}${Number.isInteger(Number(x.toFixed(6))) ? '' : `, about ${Math.round(x)}`}.${source}` }];
    }
    case 'params': {
      const size = gbOf(c.n, 16);
      return [
        { q: `${c.text} counts what?`, choices: ['bytes', 'tokens', 'parameters'], accept: ['parameters'], reveal: 'Parameters: the numbers in the weights. Bytes come from multiplying.' },
        { q: `At 16 bits each, how many GB is ${short(c.n)}?`, kind: 'number', accept: size, tolerance: near(size, 0.5, 0.05), reveal: `${inWords(c.n)} × 2 bytes = ${gb(size)}.` }];
    }
    case 'active': {
      const t = totalFor(p, c);
      const s = t && c.n / t.n * 100;
      return [
        { q: 'What does the active count mostly predict?', choices: ['memory', 'work per token', 'answer quality'], accept: ['work per token'], reveal: 'Work per token. Memory follows everything that is stored.' },
        t && { q: `The total is ${short(t.n)} and ${short(c.n)} are active. What percentage is that?`, kind: 'number', accept: s, tolerance: near(s, 0.5, 0.1), reveal: `${short(c.n)} ÷ ${short(t.n)} = ${share(c.n / t.n)}.` }];
    }
    case 'bits': {
      const S = largest(p);
      const size = gbOf(S, c.n);
      return [
        { q: `What does ${c.text} count?`, choices: ['billions of parameters', 'bits per parameter', 'tokens'], accept: ['bits per parameter'], reveal: 'Bits per parameter. You still need the number of parameters to get a size.' },
        S ? { q: `${short(S)} parameters at ${plain(c.n, 4)} bits: how many GB?`, kind: 'number', accept: size, tolerance: near(size, 0.5, 0.05), reveal: `${inWords(S)} × ${plain(c.n, 4)} ÷ 8 = ${gb(size)}.` } : null];
    }
    case 'context': {
      const price = pricesFor(p);
      const rate = c.scope === 'output' ? price.out : price.in;
      const cost = rate == null ? 0 : c.n * rate / MILLION;
      return [
        c.scope === 'window' ? { q: 'Does this number include the model\'s answer?', choices: ['no, input only', 'yes, input and output together'], accept: ['yes, input and output together'], reveal: 'Yes. A long prompt leaves less room for the answer.' } : null,
        cost ? { q: `${c.scope === 'window' ? 'One full window of input' : `That much ${c.scope}`} costs how many dollars, at ${list(rate)} per million tokens?`, kind: 'number', accept: cost, tolerance: near(cost, 0.01, 0.2), reveal: `${plain(c.n)} × ${list(rate)} ÷ 1,000,000 = ${usd(cost)}.` } : null];
    }
    default: {
      const price = pricesFor(p, c);
      const b = costs(price, v);
      const both = price.in != null && price.out != null;
      const more = price.out > price.in ? 'output' : 'input';
      const sent = [price.in != null && `${count(v.tokIn, 'token')} in`, price.out != null && `${count(v.tokOut, 'token')} out`].filter(Boolean).join(' and ');
      const sums = [price.in != null && usd(b.input), price.out != null && usd(b.output)].filter(Boolean).join(' + ');
      return [
        both && price.in !== price.out ? { q: 'Which side costs more per token here?', choices: ['input', 'output'], accept: [more], reveal: `${more === 'output' ? 'Output' : 'Input'}: ${list(Math.max(price.in, price.out))} against ${list(Math.min(price.in, price.out))}.` } : null,
        b.one ? { q: `One request with ${sent} costs how many dollars?`, kind: 'number', accept: b.one, tolerance: b.one * 0.1, reveal: `${sums}${both ? ` = ${usd(b.one)}` : ''}.` } : null];
    }
  }
}

/** Break a sentence into lines of at most `max` characters. */
function wrap(str, max) {
  const out = [];
  for (const word of str.split(' ')) {
    if (out.length && out.at(-1).length + 1 + word.length <= max) out[out.length - 1] += ` ${word}`;
    else out.push(clip(word, max));
  }
  return out;
}
const clip = (str, max) => (str.length > max ? `${str.slice(0, max - 1)}…` : str);

function claimFlow(json) {
  if (!json) throw Object.assign(new Error('Click a highlighted claim in the box first.'), { notReady: true });
  const { index, source, inputs: v } = JSON.parse(json);
  const p = parse(source);
  const c = p.chips[index];
  const line = words(p.lines[c.line]);
  const claimData = { claim: { claim: c.text, line } };
  const first = { caption: 'The claim as written.', why: line === c.text ? 'It is the whole line.' : `From the line: ${clip(line, 140)}`, data: claimData };
  const claim = (api, x, y, w) => api.box('claim', x, y, w, 32, clip(c.text, Math.floor(w / 10.5)), { on: true, mono: true });

  /* A term with no number in it: say so, and give the question. */
  if (['loose', 'unknown', 'term', 'licence'].includes(c.kind)) {
    const q = c.ask || { term: 'What does the release say about it, and is it in the file you would download?', licence: 'What does the licence text let you do: use it commercially, change it, pass it on?' }[c.kind] || 'What does it mean in the release\'s own notes? Look it up; do not guess.';
    const about = { loose: 'It is a loose word. People use it as if it were a measurement.', term: c.say, licence: 'It is the name of a licence. The terms are in its text.' }[c.kind] || (c.say ? `Not recognised: ${c.say}` : 'Not recognised. The decoder knows no term spelled this way.');
    const draw = (stage) => (layer, api) => {
      const w = api.narrow ? 358 : 460;
      claim(api, 1, 1, 200);
      if (stage < 1) return;
      api.box('no', 1, 60, w, 40, 'no number to compute', { k: null, dim: stage > 1 });
      if (stage < 2) return;
      const rows = wrap(q, api.narrow ? 38 : 50);
      const g = api.box('ask', 1, 126, w, 24 + rows.length * 22, '', { on: true });
      rows.forEach((r, i) => g.append(api.text(null, 14, 126 + 28 + i * 22, r)));
    };
    return { steps: [
      { ...first, render: draw(0) },
      { caption: 'This decoder cannot turn it into a number.', why: about, data: claimData, render: draw(1) },
      { caption: 'So it becomes a question.', why: q, data: { ...claimData, ask: q }, render: draw(2) },
    ] };
  }

  const answers = answersFor(p, c, v);
  const [askOne, askSix] = asksFor(p, c, v);

  /* Six rows, each a question and its answer. The claim travels down the rows and stops at each one. */
  const TOP = 48;
  const draw = (at) => (layer, api) => {
    const { narrow } = api;
    const row = narrow ? 88 : 54;
    const y = (i) => TOP + i * row;
    const [cx, cy, cw] = at === 0 || at === 7 ? [1, 1, 168] : narrow ? [190, y(at - 1) + 7, 168] : [1, y(at - 1) + 11, 168];
    QUESTIONS.forEach((q, i) => {
      const x = narrow ? 1 : 190;
      api.h('path', { 'data-id': `rule${i}`, class: 'cq-line', d: `M ${x} ${y(i)} H ${narrow ? 359 : 719}` });
      api.text(`q${i + 1}`, x, y(i) + (narrow ? 28 : 33), q, { muted: at !== i + 1 && at !== 7 });
      if (at <= i) return;
      const [text, from] = answers[i];
      const ax = narrow ? 1 : 340;
      const rows = wrap(text, narrow ? 40 : 44).slice(0, 2);
      const g = api.g({ 'data-id': `a${i + 1}`, 'data-k': `a${i + 1}` });
      // The rect makes the whole slot a target for the inspector, not only its letters.
      g.append(api.h('rect', { x: ax, y: y(i) + (narrow ? 40 : 4), width: narrow ? 358 : 379, height: 46, fill: 'transparent' }));
      rows.forEach((r, k) => g.append(api.text(null, ax, y(i) + (narrow ? 56 : rows.length > 1 ? 23 : 33) + k * 21, r, { on: from === MISSING })));
    });
    claim(api, cx, cy, cw);
  };
  const dataUpTo = (n) => ({ ...claimData, ...Object.fromEntries(answers.slice(0, n).map(([answer, from], i) => [`a${i + 1}`, { question: QUESTIONS[i], answer, from }])) });
  const tally = (from) => answers.filter((a) => a[1] === from).length;
  const sentence = (s) => `${s[0].toUpperCase()}${s.slice(1)}${/[.?]$/.test(s) ? '' : '.'}`;

  const missing = tally(MISSING);
  const also = [[YOURS, 'by your own numbers'], [USUAL, 'by how such posts usually work']].filter(([from]) => tally(from)).map(([from, how]) => `${tally(from)} ${how}`);
  return {
    steps: [
      { ...first, render: draw(0) },
      ...QUESTIONS.map((q, i) => {
        const [text, from] = answers[i];
        const ask = i === 0 ? askOne : i === 5 ? askSix : null;
        return {
          caption: `${i + 1}. ${q}`,
          why: from !== MISSING ? sentence(text) : `${text === ASK ? '' : `${sentence(text)} `}The text does not say. That is a question to ask.`,
          data: dataUpTo(i + 1), render: draw(i + 1), ...(ask ? { ask } : {}),
        };
      }),
      {
        caption: `${tally(TEXT)} of 6 answered by the text.${missing ? ' The rest are your questions.' : ''}`,
        why: [also.length ? `Also answered: ${also.join(', ')}.` : '', missing ? `Still to ask: ${missing}.` : ''].filter(Boolean).join(' '),
        data: dataUpTo(6), render: draw(7),
      },
    ],
  };
}

window.LA.flows.register('claim-questions', claimFlow);
