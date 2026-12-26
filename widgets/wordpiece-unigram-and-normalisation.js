// "WordPiece, Unigram, normalisation" lesson: <cut-lab> and the flow "one-word-three-cuts".
// The trainers are a copy of code/_lib/subword_lab.py, ties included. If that file changes, change this copy too.

/* ---------- the port ---------- */

const chars = (s) => Array.from(s);
const byCode = (a, b) => {
  const [x, y] = [chars(a), chars(b)];
  for (let i = 0; i < Math.min(x.length, y.length); i += 1) if (x[i] !== y[i]) return x[i].codePointAt(0) - y[i].codePointAt(0);
  return x.length - y.length;
};
const add = (map, key, n) => map.set(key, (map.get(key) || 0) + n);

export function countWords(text) {
  const words = new Map();
  for (const w of text.split(/\s+/u)) if (w) add(words, w, 1);
  return words;
}

const bare = (p) => (p.startsWith('##') ? p.slice(2) : p);
export function glue(parts, [a, b]) {
  const out = [];
  for (let i = 0; i < parts.length;) {
    if (parts[i] === a && parts[i + 1] === b) { out.push(a + bare(b)); i += 2; } else out.push(parts[i++]);
  }
  return out;
}

function grow(words, size, split, score) {
  const vocab = new Set([...words.keys()].flatMap((w) => split.get(w)));
  const merges = [];
  while (vocab.size < size) {
    const singles = new Map();
    const pairs = new Map();
    for (const [w, n] of words) {
      const parts = split.get(w);
      parts.forEach((p, i) => {
        add(singles, p, n);
        if (i + 1 < parts.length) add(pairs, `${p}\u0000${parts[i + 1]}`, n);
      });
    }
    let best = null;
    for (const [key, n] of pairs) {
      const pair = key.split('\u0000');
      const value = score(n, singles.get(pair[0]), singles.get(pair[1]));
      if (!best || value > best.value) best = { pair, value };
    }
    if (!best) break;
    for (const w of words.keys()) split.set(w, glue(split.get(w), best.pair));
    merges.push(best.pair);
    vocab.add(best.pair[0] + bare(best.pair[1]));
  }
  return { vocab: [...vocab], merges };
}
export const trainBpe = (words, size) => grow(words, size, new Map([...words.keys()].map((w) => [w, chars(w)])), (pair) => pair);
const marked = (w) => chars(w).map((c, i) => (i ? `##${c}` : c));
export const trainWordpiece = (words, size) => grow(words, size, new Map([...words.keys()].map((w) => [w, marked(w)])), (pair, l, r) => pair / (l * r));

export function encodeWordpiece(word, vocab) {
  const has = vocab instanceof Set ? vocab : new Set(vocab);
  const c = chars(word);
  const pieces = [];
  for (let start = 0; start < c.length;) {
    let end = c.length;
    while (end > start && !has.has((start ? '##' : '') + c.slice(start, end).join(''))) end -= 1;
    if (end === start) return ['[UNK]'];
    pieces.push((start ? '##' : '') + c.slice(start, end).join(''));
    start = end;
  }
  return pieces;
}

export function bestSplit(word, logp, without = null, longest = 16) {
  const c = chars(word);
  let floor = null;
  const best = [[0, 0]];
  for (let end = 1; end <= c.length; end += 1) {
    let top = null;
    for (let start = Math.max(0, end - longest); start < end; start += 1) {
      const piece = c.slice(start, end).join('');
      let score = piece === without ? undefined : logp.get(piece);
      if (score === undefined && end - start === 1) score = floor ??= Math.min(...logp.values()) - 10;
      if (score !== undefined && (!top || best[start][0] + score > top[0] + 1e-9)) top = [best[start][0] + score, start];
    }
    best.push(top);
  }
  const pieces = [];
  for (let end = c.length; end > 0; end = best[end][1]) pieces.unshift(c.slice(best[end][1], end).join(''));
  return { pieces, score: best[c.length][0] };
}

export function trainUnigram(words, size, share = 0.2) {
  const counts = new Map();
  for (const [w, n] of words) {
    const c = chars(w);
    for (let i = 0; i < c.length; i += 1) for (let j = i + 1; j <= Math.min(c.length, i + 8); j += 1) add(counts, c.slice(i, j).join(''), n);
  }
  const scores = () => {
    let total = 0;
    for (const n of counts.values()) total += n;
    return new Map([...counts].map(([p, n]) => [p, Math.log(n / total)]));
  };
  while (counts.size > size) {
    const logp = scores();
    const costs = new Map([...counts.keys()].filter((p) => chars(p).length > 1).map((p) => [p, 0]));
    if (!costs.size) break;
    for (const [w, n] of words) {
      const now = bestSplit(w, logp);
      for (const p of new Set(now.pieces)) if (costs.has(p)) add(costs, p, n * (now.score - bestSplit(w, logp, p).score));
    }
    const near = (x) => Math.round(x * 1e6);
    const order = [...costs.keys()].sort((a, b) => near(costs.get(a)) - near(costs.get(b)) || counts.get(a) - counts.get(b) || byCode(a, b));
    for (const p of order.slice(0, Math.min(Math.max(1, Math.floor(counts.size * share)), counts.size - size))) counts.delete(p);
  }
  return scores();
}

export const CLEAN = {
  none: (s) => s,
  nfkc: (s) => s.normalize('NFKC'),
  bert: (s) => s.toLowerCase().normalize('NFD').replace(/\p{Mn}/gu, ''),
};

/* ---------- one state for the box and the flow ---------- */

const LIST = Object.entries({ hug: 10, pug: 5, pun: 12, bun: 4, hugs: 5 }).map(([w, n]) => Array(n).fill(w).join(' ')).join(' ');
const PRESETS = [
  ['Word list', LIST, 'pugs'],
  ['Sentence', 'the new tokenizer reads the text the old tokenizer read and the reader reads the new text again so the tokens of the new tokenizer are not the tokens of the old one', 'tokenizers'],
  ['Accents', 'café café cafe résumé resume resume Café CAFÉ résumé cafe', 'Résumé'],
];
const FIRST = { text: LIST, extra: 4, word: 'pugs', clean: 'none' };
const MAX_WORD = 12;

let last = { key: null };
export function compute(state) {
  const key = JSON.stringify(state);
  if (last.key === key) return last;
  const clean = CLEAN[state.clean];
  const words = countWords(clean(state.text));
  if (!words.size) return { key, empty: true };
  const letters = new Set([...words.keys()].flatMap(marked)).size;
  const size = letters + Number(state.extra);
  const word = chars(clean(state.word).split(/\s+/u).filter(Boolean)[0] ?? '').slice(0, MAX_WORD).join('');
  const bpe = trainBpe(words, size);
  const wp = trainWordpiece(words, size);
  const uni = trainUnigram(words, size);
  last = { key, size, word, words, bpe, wp, uni,
    cuts: word ? { bpe: bpe.merges.reduce(glue, chars(word)), wp: encodeWordpiece(word, wp.vocab), uni: bestSplit(word, uni) } : null };
  return last;
}

/* ---------- <cut-lab> ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null) n.setAttribute(k, v);
  }
  n.append(...kids);
  return n;
};

const CSS = `
.part > cut-lab { max-width: var(--wide); clear: right; }
cut-lab { display: block; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); padding: var(--box); }
cut-lab p { margin: 0; }
cut-lab label { display: block; color: var(--muted); font-size: .875rem; line-height: 1.5; }
cut-lab textarea { width: 100%; min-height: 4.6rem; margin-top: .2rem; }
cut-lab .cl-presets { display: flex; flex-wrap: wrap; gap: .5rem; margin: .5rem 0 1rem; }
cut-lab .cl-set { display: grid; grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr)); gap: .75rem 1.25rem; margin-bottom: .75rem; }
cut-lab .cl-set :is(input, select) { display: block; width: 100%; margin-top: .2rem; }
cut-lab .cl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; min-height: 1.5em; overflow-wrap: anywhere; }
cut-lab .cl-row { border-top: 1px solid var(--line); padding: .9rem 0; }
cut-lab .cl-row h4 { margin: 0 0 .4rem; font-size: 1rem; }
cut-lab .cl-chips { display: flex; flex-wrap: wrap; gap: 4px; margin: .25rem 0 .5rem; font-family: var(--mono); font-size: .9375rem; }
cut-lab .cl-chips span { padding: .15rem .5rem; border: 1px solid var(--line); border-radius: 5px; overflow-wrap: anywhere; }
cut-lab .cl-cut span { border-color: var(--muted); font-weight: 620; }
cut-lab .cl-cut span.cl-unk { color: var(--bad); border-color: var(--bad); }`;

const Base = globalThis.HTMLElement ?? class {};
class CutLab extends Base {
  connectedCallback() {
    if (this.now) return;
    this.now = { ...FIRST };
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.area = el('textarea', { maxlength: 600, spellcheck: 'false', autocapitalize: 'off', oninput: () => this.set({ text: this.area.value }) });
    this.word = el('input', { type: 'text', maxlength: 40, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', oninput: () => this.set({ word: this.word.value }) });
    this.extra = el('input', { type: 'range', min: 0, max: 40, step: 1, oninput: () => this.set({ extra: Number(this.extra.value) }) });
    this.sizeName = el('span', {}, '');
    this.clean = el('select', { onchange: () => this.set({ clean: this.clean.value }) },
      el('option', { value: 'none' }, 'nothing'), el('option', { value: 'nfkc' }, 'NFKC'), el('option', { value: 'bert' }, 'lower case, no accents'));
    this.note = el('p', { class: 'cl-note', role: 'status' });
    this.rows = el('div');
    this.append(
      el('label', {}, 'Text to learn from', this.area),
      el('div', { class: 'cl-presets', role: 'group', 'aria-label': 'Example texts' },
        ...PRESETS.map(([name, text, word]) => el('button', { type: 'button', class: 'btn', onclick: () => { this.set({ text, word }); this.fill(); } }, name))),
      el('div', { class: 'cl-set' }, el('label', {}, 'Word to cut', this.word), el('label', {}, 'Clean the text first', this.clean), el('label', {}, this.sizeName, this.extra)),
      this.note, this.rows);
    this.fill();
    this.draw();
  }

  disconnectedCallback() { clearTimeout(this.timer); }

  get value() { return JSON.stringify(this.now ?? FIRST); }

  fill() {
    for (const k of ['word', 'extra', 'clean']) this[k].value = this.now[k];
    this.area.value = this.now.text;
  }

  set(patch) {
    this.now = { ...this.now, ...patch };
    clearTimeout(this.timer);
    this.timer = setTimeout(() => { this.draw(); this.dispatchEvent(new Event('input', { bubbles: true })); }, 120);
  }

  draw() {
    const r = compute(this.now);
    if (r.empty) { this.note.textContent = 'Type some text to learn from.'; this.rows.replaceChildren(); return; }
    this.sizeName.textContent = `Vocabulary size: ${r.size}`;
    this.note.textContent = r.word ? `After cleaning, the word is “${r.word}”.` : 'Type a word to cut.';
    const chips = (list, cls) => el('div', { class: `cl-chips ${cls}` }, ...list.map((p) => el('span', p === '[UNK]' ? { class: 'cl-unk' } : {}, p)));
    const long = (list) => list.filter((p) => chars(bare(p)).length > 1);
    const row = (name, learned, cut, how) => el('section', { class: 'cl-row', 'aria-label': name }, el('h4', {}, name),
      ...(cut ? [chips(cut, 'cl-cut')] : []),
      el('p', { class: 'cl-note' }, learned.length ? `${how}, longer than one letter:` : 'No piece longer than one letter yet.'),
      chips(learned.slice(0, 40), ''));
    this.rows.replaceChildren(
      row('BPE', long(r.bpe.vocab), r.cuts?.bpe, 'Pieces in the order learned'),
      row('WordPiece', long(r.wp.vocab), r.cuts?.wp, 'Pieces in the order learned'),
      row('Unigram', long([...r.uni.keys()]), r.cuts?.uni.pieces, 'Pieces that survived'));
  }
}

/* ---------- flow: one-word-three-cuts ---------- */

export function threeCuts(input) {
  const state = input ? JSON.parse(input) : FIRST;
  const r = compute(state);
  if (r.empty || !r.word) throw new Error('Type some text and a word in the box above.');
  const letters = chars(r.word);
  const wide = (api) => Math.min(56, (api.narrow ? 336 : 560) / letters.length);
  const Y = { bpe: 34, wp: 118, uni: 202 };
  const NAME = { bpe: 'BPE: replay the merges', wp: 'WordPiece: longest piece from the left', uni: 'Unigram: best total score' };

  const row = (api, id, pieces, on = -1) => {
    api.text(`${id}-name`, 12, Y[id] - 10, NAME[id], { muted: true, size: 14 });
    const w = wide(api);
    let at = 0;
    pieces.forEach((p, i) => {
      const len = p === '[UNK]' ? letters.length : chars(bare(p)).length;
      api.box(`${id}${at}`, 12 + at * w, Y[id], Math.max(len * w - 4, 20), 40, p, { on: i === on, size: w * len < 34 ? 11 : 15, k: NAME[id] });
      at += len;
    });
  };
  const steps = [];
  const done = { bpe: null, wp: null, uni: null };
  const push = (caption, why, now, on = {}, more = {}) => {
    const shot = { ...now };
    steps.push({ caption, why,
      render: (layer, api) => { for (const id of ['bpe', 'wp', 'uni']) if (shot[id]) row(api, id, shot[id], on[id] ?? -1); },
      data: Object.fromEntries(Object.entries(shot).filter(([, v]) => v).map(([k, v]) => [NAME[k], v])), ...more });
  };

  // BPE
  let parts = letters;
  push(`The word is “${r.word}”. BPE starts from its ${letters.length === 1 ? 'one letter' : `${letters.length} letters`}.`, `${r.bpe.merges.length} merges were learned from your text.`, { ...done, bpe: parts });
  let used = 0;
  r.bpe.merges.forEach(([a, b], i) => {
    const next = glue(parts, [a, b]);
    if (next.length === parts.length) return;
    parts = next;
    used += 1;
    if (used <= 4) push(`Merge ${i + 1} fits: ${a} + ${b}.`, 'Merges are tried in the order they were learned.', { ...done, bpe: parts }, { bpe: parts.indexOf(a + b) });
  });
  done.bpe = r.cuts.bpe;
  push(`BPE is done: ${done.bpe.length} ${done.bpe.length === 1 ? 'piece' : 'pieces'}.`, used ? 'No later merge fits.' : 'No learned merge fits this word.', done);

  // WordPiece
  const wp = r.cuts.wp;
  if (wp[0] === '[UNK]') {
    done.wp = wp;
    push('WordPiece meets a letter it has no piece for. The whole word becomes [UNK].', 'The letters it did know are lost too.', done);
  } else {
    wp.slice(0, 6).forEach((p, i) => {
      const rest = letters.slice(chars(wp.slice(0, i).map(bare).join('')).length).join('');
      const ask = i === 0 && wp.length > 1 ? { ask: { q: `The longest known piece at the start of “${rest}”?`, kind: 'text', accept: p, reveal: `“${p}”. WordPiece takes it and never looks back.` } } : {};
      push(`At “${rest}”, the longest known piece is ${p}.`, i ? 'The mark ## says: this piece continues a word.' : 'It tries the whole rest first, then one letter less, and so on.', { ...done, wp: wp.slice(0, i + 1) }, { wp: i }, ask);
    });
    done.wp = wp;
  }

  // Unigram
  const { pieces, score } = r.cuts.uni;
  done.uni = pieces;
  const each = pieces.slice(0, 5).map((p) => (r.uni.has(p) ? r.uni.get(p).toFixed(1) : 'unknown')).join(', ');
  push(`Unigram compares every split. The best one totals ${score.toFixed(1)}.`, `Its pieces score ${each}${pieces.length > 5 ? ', …' : ''}. Closer to 0 is better.`, done);
  const same = new Set([done.bpe.join('|'), done.wp.map(bare).join('|'), pieces.join('|')]).size;
  push(`One word, one text, one vocabulary size: ${same === 1 ? 'all three agree' : `${same} different cuts`}.`, 'Change the word or the size above and play again.', done);
  return { height: 260, steps };
}

if (globalThis.document) {
  if (!document.getElementById('cut-lab-css')) document.head.append(el('style', { id: 'cut-lab-css' }, CSS));
  if (!customElements.get('cut-lab')) customElements.define('cut-lab', CutLab);
  window.LA.flows.register('one-word-three-cuts', threeCuts);
}
