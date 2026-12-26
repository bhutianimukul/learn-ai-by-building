// "Getting data in 3: web pages" lesson: the <web-lab> and the flow "html-to-text".
// The pages, the hand-marked content and the facts are read from code/_lib/web_pages.py. readBlocks, keep, score and
// repeatedTexts are ports of the functions there: if that file changes, change this copy too.

/* ---------- the port ---------- */

const NOT_SHOWN = new Set(['script', 'style', 'title']);
const NEW_BLOCK = new Set(['p', 'div', 'li', 'ul', 'h1', 'h2', 'h3', 'tr', 'table', 'br', 'body', 'noscript']);
const NAMED = { copy: '©', nbsp: '\u00a0', amp: '&', lt: '<', gt: '>', quot: '"' };
const wordsOf = (s) => s.split(/\s+/).filter(Boolean);

/** Enough of an HTML parser for the pages of this lesson, and no more. */
export function readBlocks(html) {
  const blocks = [];
  let [text, linked, link] = ['', '', 0];
  const endBlock = () => {
    const words = wordsOf(text);
    if (words.length) blocks.push({ text: words.join(' '), words: words.length, linked: wordsOf(linked).length });
    text = linked = '';
  };
  const visible = html.replace(/<(script|style|title)\b[^>]*>[\s\S]*?<\/\1>/gi, '').replace(/<!--[\s\S]*?-->/g, '');
  for (const [, end, name, , data] of visible.matchAll(/<([/!]?)([a-z][a-z0-9]*)([^>]*)>|([^<]+)/gi)) {
    if (data !== undefined) {
      const plain = data.replace(/&([a-z]+);/g, (whole, n) => NAMED[n] ?? whole);
      text += plain;
      if (link) linked += `${plain} `;
      continue;
    }
    const tag = name.toLowerCase();
    if (end === '!' || NOT_SHOWN.has(tag)) continue;
    if (tag === 'a') link += end ? -1 : 1;
    if (NEW_BLOCK.has(tag)) endBlock();
    else if (!end && (tag === 'td' || tag === 'th')) text += ' ';
  }
  endBlock();
  return blocks;
}

export const keep = (b, minWords = 8, maxLinked = 0.5) => b.words >= minWords && b.linked / b.words <= maxLinked;

const sum = (list, f) => list.reduce((n, x) => n + f(x), 0);
export function score(kept, body, facts) {
  const keptWords = sum(kept, (b) => b.words);
  const good = sum(kept.filter((b) => body.includes(b.text)), (b) => b.words);
  const text = kept.map((b) => b.text).join('\n');
  return { precision: keptWords ? good / keptWords : 1, recall: good / sum(body, (t) => wordsOf(t).length), facts: facts.filter((f) => text.includes(f)).length, keptWords, good };
}

export function repeatedTexts(pages, atLeast = 2) {
  const seen = new Map();
  for (const html of Object.values(pages)) for (const t of new Set(readBlocks(html).map((b) => b.text))) seen.set(t, (seen.get(t) ?? 0) + 1);
  return new Set([...seen].filter(([, n]) => n >= atLeast).map(([t]) => t));
}

/** PAGES, BODY and FACTS out of the Python file. */
export function readFile(py) {
  const inside = py.slice(py.indexOf('\nPAGES = {'), py.indexOf('\n}\n', py.indexOf('\nPAGES = {')) + 2);
  const pages = Object.fromEntries([...inside.matchAll(/"(\w+)": """([\s\S]*?)"""/g)].map((m) => [m[1], m[2]]));
  const json = (name) => JSON.parse(py.match(new RegExp(`^${name} = json\\.loads\\(r"""([\\s\\S]*?)"""\\)`, 'm'))[1]);
  return { pages, body: json('BODY'), facts: json('FACTS') };
}

export function apply(data, { page, method, words, links }) {
  const blocks = readBlocks(data.pages[page]);
  const repeated = repeatedTexts(data.pages);
  const stays = (b) => (method === 'all' ? true : method === 'rule' ? keep(b, words, links / 100) : !repeated.has(b.text));
  const kept = blocks.filter(stays);
  return { blocks, kept, repeated, result: score(kept, data.body[page], data.facts[page]) };
}

/* ---------- <web-lab> ---------- */

const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (v != null) n.setAttribute(k, v);
  n.append(...kids.filter((x) => x != null));
  return n;
};
const PAGE_NAMES = { returns: 'Returns', opening: 'Opening hours', prices: 'Prices', status: 'Status' };
const METHOD_NAMES = { all: 'everything', rule: 'the rule', repeat: 'drop repeated blocks' };
const START = { page: 'returns', method: 'all', words: 8, links: 50 };
const percent = (x) => `${Math.round(x * 100)}%`;
const plural = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;

const CSS = `
.part > web-lab { max-width: var(--wide); clear: right; }
web-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
web-lab section { padding: var(--box); }
web-lab section + section { border-top: 1px solid var(--line); }
web-lab .wl-controls { display: flex; flex-wrap: wrap; gap: 1rem 2rem; }
web-lab .wl-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
web-lab .wl-row { display: flex; flex-wrap: wrap; gap: .5rem; }
web-lab .btn { min-height: 2.75rem; }
web-lab .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
web-lab .wl-sliders { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem 2rem; margin-top: 1rem; }
web-lab .wl-sliders input { width: 100%; min-height: 2rem; margin: 0; }
web-lab .wl-sliders[inert] { opacity: .45; }
web-lab ol { margin: 0; padding: 0; list-style: none; }
web-lab ol li { display: grid; grid-template-columns: 5.2rem minmax(0, 1fr); gap: .1rem .9rem; margin: 0; padding: .45rem 0; line-height: 1.5; font-size: .9375rem; }
web-lab ol li + li { border-top: 1px solid var(--line); }
web-lab ol small { grid-column: 2; color: var(--muted); font-size: .8125rem; }
web-lab .wl-out .wl-says { color: var(--muted); text-decoration: line-through; text-decoration-color: var(--control); }
web-lab .wl-says { overflow-wrap: anywhere; }
web-lab .wl-score { margin: 0; line-height: 1.6; }
web-lab .wl-score strong { font-weight: 600; }
web-lab .bad { color: var(--bad); } web-lab .ok { color: var(--ok); }
@container (max-width: 520px) { web-lab .wl-sliders { grid-template-columns: minmax(0, 1fr); } web-lab ol li { grid-template-columns: 4.6rem minmax(0, 1fr); } }
.fb.wl-junk { stroke: var(--bad); stroke-dasharray: 5 4; }`;

let loading;
let DATA;
const load = () => {
  loading ??= fetch(new URL('../code/_lib/web_pages.py', import.meta.url)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })
    .then((t) => { DATA = readFile(t); return DATA; }).catch((e) => { loading = undefined; throw e; });
  return loading;
};

const Base = typeof HTMLElement === 'undefined' ? class {} : HTMLElement;
class WebLab extends Base {
  connectedCallback() {
    if (this.state) return;
    this.state = { ...START };
    this.buttons = [];
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `wl-${Math.random().toString(36).slice(2, 8)}`;
    const pick = (label, field, names) => el('div', {}, el('span', { class: 'wl-label' }, label),
      el('div', { class: 'wl-row', role: 'group', 'aria-label': label }, ...Object.entries(names).map(([value, name]) => {
        const b = el('button', { type: 'button', class: 'btn', onclick: () => this.set(field, value) }, name);
        this.buttons.push(() => b.setAttribute('aria-pressed', String(this.state[field] === value)));
        return b;
      })));
    const slide = (label, field, max, unit) => {
      const says = el('label', { class: 'wl-label', for: `${uid}-${field}` });
      const range = el('input', { id: `${uid}-${field}`, type: 'range', min: field === 'words' ? 1 : 0, max, step: field === 'words' ? 1 : 10, value: START[field], oninput: () => this.set(field, Number(range.value)) });
      this.buttons.push(() => { says.textContent = `${label}: ${this.state[field]}${unit}`; });
      return el('div', {}, says, range);
    };
    this.sliders = el('div', { class: 'wl-sliders' }, slide('Keep a block with at least this many words', 'words', 25, ''), slide('… and at most this share inside links', 'links', 100, '%'));
    this.listBox = el('ol', { 'aria-label': 'The blocks of the page, from top to bottom' }, el('li', {}, 'Reading the pages…'));
    this.scoreBox = el('p', { class: 'wl-score', role: 'status' });
    this.append(el('section', {}, el('div', { class: 'wl-controls' }, pick('Page', 'page', PAGE_NAMES), pick('Keep', 'method', METHOD_NAMES)), this.sliders),
      el('section', {}, this.scoreBox), el('section', {}, this.listBox));
    this.draw();
    load().then(() => this.set()).catch(() => this.listBox.replaceChildren(el('li', {}, 'The pages could not be read. Reload to try again.')));
  }

  get value() { return this.state && DATA ? JSON.stringify(this.state) : undefined; }

  set(field, value) {
    if (field) this.state[field] = value;
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.buttons.forEach((sync) => sync());
    this.sliders.toggleAttribute('inert', this.state.method !== 'rule');
    if (!DATA) return;
    const { page } = this.state;
    const { blocks, kept, result } = apply(DATA, this.state);
    const total = DATA.facts[page].length;
    this.scoreBox.replaceChildren(el('strong', { class: result.facts === total ? 'ok' : 'bad' }, `${result.facts} of ${plural(total, 'fact')} survive${total === 1 ? 's' : ''}. `),
      `Kept ${plural(result.keptWords, 'word')}, and ${result.good} of them are content: precision ${kept.length ? percent(result.precision) : 'has no meaning here'}, recall ${percent(result.recall)}.`);
    this.listBox.replaceChildren(...blocks.map((b) => {
      const stays = kept.includes(b), content = DATA.body[page].includes(b.text);
      const wrong = stays !== content;
      return el('li', { class: stays ? '' : 'wl-out' }, el('span', { class: wrong ? 'bad' : 'ok' }, stays ? 'kept' : 'dropped', wrong ? ' ✗' : ' ✓'),
        el('span', { class: 'wl-says' }, b.text), el('small', {}, `${plural(b.words, 'word')}, ${percent(b.linked / b.words)} in links · ${content ? 'content' : 'not content'}`));
    }));
  }
}

/* ---------- flow: html-to-text ---------- */

export function htmlToText(input, data = DATA) {
  if (!input || !data) throw Object.assign(new Error('Choose a page above first.'), { notReady: true });
  const state = JSON.parse(input);
  const { page, words, links } = state;
  const html = data.pages[page], body = data.body[page], facts = data.facts[page];
  const rule = apply(data, { ...state, method: 'rule' }), rep = apply(data, { ...state, method: 'repeat' });
  const { blocks } = rule;
  const all = sum(blocks, (b) => b.words);
  const linky = blocks.filter((b) => b.linked / b.words > 0.5).length;
  const junk = rule.kept.filter((b) => !body.includes(b.text));

  const chips = (style) => (layer, api) => {
    const per = api.narrow ? 4 : 8, w = api.narrow ? 78 : 80;
    blocks.forEach((b, i) => api.box(`b-${i}`, (api.narrow ? 12 : 12) + (i % per) * (w + 6), 16 + Math.floor(i / per) * 58, w, 46, String(b.words), { size: 15, k: null, ...style(b) }));
  };
  const start = (b) => cutTo(b.text);
  const cutTo = (s) => (s.length > 9 ? `${s.slice(0, 8)}…` : s);
  return {
    height: 170,
    steps: [
      { caption: `The page “${PAGE_NAMES[page]}” arrives: ${html.length.toLocaleString('en-US')} characters of HTML.`, why: 'Tags, styles, scripts, menus and the article, all in one string.', data: { html: `${html.slice(0, 300)}…` },
        render: (layer, api) => {
          if (api.narrow) { api.box('page', 80, 14, 200, 54, `${html.length} characters`, { sub: 'HTML', k: 'html' }); api.arrow('a', 180, 72, 180, 108, {}); api.box('text', 80, 112, 200, 54, plural(all, 'word'), { sub: 'without tags and scripts', on: true, k: null }); }
          else { api.box('page', 90, 50, 210, 60, `${html.length} characters`, { sub: 'HTML', k: 'html' }); api.arrow('a', 306, 80, 408, 80, {}); api.box('text', 414, 50, 220, 60, plural(all, 'word'), { sub: 'without tags and scripts', on: true, k: null }); }
        } },
      { caption: `The parser cuts it into ${plural(blocks.length, 'block')}. Each box shows its number of words.`, why: 'A new block starts at every p, div, li, h1, tr and so on.', render: chips((b) => ({ sub: start(b) })), data: { blocks: blocks.map((b) => b.text) } },
      { caption: 'Now the share of words inside links.', why: 'A menu is nearly all links. A paragraph rarely is.', render: chips((b) => ({ sub: `${percent(b.linked / b.words)} links`, dim: b.linked / b.words > 0.5 })), data: { links: blocks.map((b) => b.linked) },
        ask: { q: `${plural(blocks.length, 'block')}. In how many are more than half of the words links?`, kind: 'number', accept: linky, reveal: `${linky}. They are faded in the picture.` } },
      { caption: `The rule: at least ${plural(words, 'word')}, and at most ${links}% in links. It keeps ${plural(rule.kept.length, 'block')}.`, why: 'It never reads the words. It only counts them.', render: chips((b) => ({ sub: start(b), on: rule.kept.includes(b), dim: !rule.kept.includes(b) })), data: { kept: rule.kept.map((b) => b.text) },
        ask: { q: 'With your two settings, how many blocks does the rule keep?', kind: 'number', accept: rule.kept.length, reveal: `${rule.kept.length} of ${blocks.length}.` } },
      { caption: junk.length ? `${plural(junk.length, 'kept block')} ${junk.length === 1 ? 'is' : 'are'} not content (dashed).` : 'Every kept block is content.', why: junk.length ? `For example: “${junk[0].text.slice(0, 46)}…”` : undefined,
        render: chips((b) => ({ sub: start(b), on: rule.kept.includes(b) && !junk.includes(b), dim: !rule.kept.includes(b), cls: junk.includes(b) ? 'wl-junk' : '' })), data: { junk: junk.map((b) => b.text) } },
      { caption: `Another idea: drop every block that also stands on another page. ${rep.kept.length} of ${blocks.length} stay.`, why: 'Go deeper builds this one.', render: chips((b) => ({ sub: start(b), on: rep.kept.includes(b), dim: !rep.kept.includes(b), cls: rep.kept.includes(b) && !body.includes(b.text) ? 'wl-junk' : '' })), data: { kept: rep.kept.map((b) => b.text) } },
      { caption: `Facts that survive: rule ${rule.result.facts} of ${facts.length}, repeated blocks out ${rep.result.facts} of ${facts.length}.`, why: page === 'status' ? 'The only fact of this page sits inside a script. No rule about blocks can find it.' : `Precision: ${percent(rule.result.precision)} and ${percent(rep.result.precision)}.`,
        render: (layer, api) => [['rule', 'your rule', rule], ['repeat', 'repeated out', rep]].forEach(([id, name, r], i) => {
          const [x, y] = api.narrow ? [50, 16 + i * 74] : [90 + i * 290, 50];
          api.box(id, x, y, 260, 60, `${r.result.facts} of ${facts.length} facts`, { sub: `${name}: ${plural(r.result.keptWords, 'word')} kept`, on: r.result.facts === facts.length, k: 'facts' });
        }), data: { facts } },
    ],
  };
}

if (typeof window !== 'undefined') {
  if (!document.getElementById('web-lab-css')) document.head.append(el('style', { id: 'web-lab-css' }, CSS));
  if (!customElements.get('web-lab')) customElements.define('web-lab', WebLab);
  window.LA.flows.register('html-to-text', (input) => htmlToText(input));
}
