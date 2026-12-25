// Markdown to DOM. Components, code, SVG and maths are lifted out first so Markdown never touches them.
import { cdn } from './versions.js';
import { glossary } from './data.js';

export const slug = (s) => s.toLowerCase().trim().replace(/['’`]/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '');

let markedReady;
function loadMarked() {
  markedReady ||= import(cdn.marked).then(({ Marked }) => new Marked({ gfm: true }));
  markedReady.catch(() => { markedReady = null; });
  return markedReady;
}

let katexReady;
function loadKatex() {
  katexReady ||= new Promise((resolve, reject) => {
    document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: cdn.katexCss }));
    import(cdn.katexJs).then((m) => resolve(m.default), reject);
  });
  return katexReady;
}

const FENCE = '^ {0,3}(?<f>`{3,}|~{3,})[^\\n]*\\n[\\s\\S]*?^ {0,3}\\k<f>[`~]*[ \\t]*$';
const RAW = '<(?<t>script|svg|style)\\b[\\s\\S]*?<\\/\\k<t>\\s*>';
const CODE = '(?<!`)(?<b>`+)(?!`)(?:(?!\\n[ \\t]*\\n)[\\s\\S])*?(?<!`)\\k<b>(?!`)';
const PROTECT = new RegExp(`${FENCE}|${RAW}|${CODE}`, 'gm');
// $…$ is maths only when it hugs its content and is not followed by a digit, so "$3 in, $15 out" stays text.
const MATH = /(?<!\\)\$\$([\s\S]+?)\$\$|(?<![\\$])\$(?![\s$])((?:(?!\n[ \t]*\n)[^$])*?[^\s\\$])\$(?![\d$])/g;

const BLOCKS = 'predict-q|py-cell|break-it|flow-player|catch-up|right-now|wild-card|recall-set|recall-q|res-list|summary-note|api-key|model-play|design-canvas|scoring-guide|colab-link|step-through';
const ATTRS = '(?:"[^"]*"|\'[^\']*\'|[^\'">])*';
const OPEN_CLOSE = new RegExp(`[ \\t]*(</?(?:${BLOCKS})\\b${ATTRS}>)[ \\t]*`, 'g');
// Any other custom element (a lesson's own widget) alone on its line is a block too. <claim-tag> belongs in a sentence.
const OTHER_BLOCK = new RegExp(`^[ \\t]*(<(?!claim-tag\\b)([a-z][a-z0-9]*-[a-z0-9-]*)\\b${ATTRS}>)[ \\t]*(</\\2>)?[ \\t]*$`, 'gm');
const SLOT_LINE = new RegExp(`(<div\\s(?:slot|data-hint)\\b${ATTRS}>)([^\\n]*?)(</div>)`, 'g');
const SLOT_OPEN = new RegExp(`[ \\t]*(<div\\s(?:slot|data-hint)\\b${ATTRS}>)[ \\t]*`, 'g');

/* Returns a DocumentFragment. Custom elements in it upgrade when it is put in the page. */
export async function renderMarkdown(source) {
  const [marked, terms] = await Promise.all([loadMarked(), glossary()]);
  const termIds = new Set(terms.map((t) => t.id));
  const code = [], raw = [], math = [];

  let src = source.replace(/\r\n/g, '\n').replace(PROTECT, (m, ...rest) => {
    const g = rest.at(-1);
    if (g.t) return `<!--LA:${raw.push(m) - 1}-->`;
    return `\uE000${code.push(m) - 1}\uE001`;
  });

  src = src.replace(MATH, (m, block, inline) => {
    const i = math.push({ tex: block ?? inline, display: block !== undefined, m }) - 1;
    return `<span class="math" data-math="${i}"></span>`;
  });

  // Give every component tag its own blank-line-separated block, so its content is Markdown wherever it was typed.
  // One-line <div slot> and <div data-hint> are opened up first, while their closing tag is still on the line.
  src = src
    .replace(SLOT_LINE, (m, open, text, close) => // an answer such as "3." is a number, not the start of a list
      `\n\n${open}\n\n${text.replace(/^(\s*\d+)([.)])/, '$1\\$2')}\n\n${close}\n\n`)
    .replace(SLOT_OPEN, '\n\n$1\n\n')
    .replace(OTHER_BLOCK, (m, open, name, close) => `\n\n${open}\n\n${close ? `${close}\n\n` : ''}`)
    .replace(OPEN_CLOSE, '\n\n$1\n\n');

  src = src.replace(/\[\[([^[\]|\n]+)(?:\|([^[\]|\n]+))?\]\]/g, (m, text, given) => {
    if (!given && !/^[A-Za-z][^,]*$/.test(text)) return m; // [[1, 2]] is a matrix, not a term
    const id = [slug(given || text), slug(given || text).replace(/s$/, '')].find((x) => termIds.has(x));
    if (!id) { console.warn(`Glossary has no term for ${m}`); return text; }
    return `<button type="button" class="term" data-term="${id}" aria-haspopup="dialog">${text}</button>`;
  });

  src = src.replace(/\uE000(\d+)\uE001/g, (_, i) => code[i]);
  const html = marked.parse(src).replace(/<!--LA:(\d+)-->/g, (_, i) => raw[i]);

  const template = document.createElement('template');
  template.innerHTML = html;
  const frag = template.content;

  const seen = new Map();
  for (const el of frag.querySelectorAll('h2, h3, h4')) {
    const base = slug(el.textContent) || 'section';
    const n = (seen.get(base) || 0) + 1;
    seen.set(base, n);
    el.dataset.anchor = n > 1 ? `${base}-${n}` : base;
    el.id = `s-${el.dataset.anchor}`; // prefixed so a heading can never share an id with a component
  }
  for (const table of frag.querySelectorAll('table')) {
    if (table.parentElement?.classList.contains('table-wrap')) continue;
    const wrap = document.createElement('div');
    wrap.className = 'table-wrap wide';
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', 'Table');
    table.replaceWith(wrap);
    wrap.append(table);
  }
  for (const a of frag.querySelectorAll('a[href^="http"]')) { a.target = '_blank'; a.rel = 'noopener'; }

  if (math.length) {
    const spots = [...frag.querySelectorAll('[data-math]')];
    try {
      const katex = await loadKatex();
      for (const el of spots) {
        const { tex, display } = math[el.dataset.math];
        if (display) el.classList.add('display');
        katex.render(tex.trim(), el, { displayMode: display, throwOnError: false });
      }
    } catch (e) {
      console.warn('Maths library did not load; showing the source instead.', e);
      for (const el of spots) el.textContent = math[el.dataset.math].m;
    }
  }
  return frag;
}
