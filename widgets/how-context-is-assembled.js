// "How the context is assembled": the <context-builder> and the flow "context-assembly".
// The file rules are copied from code/_lib/context_build.py. If that file changes, change this copy too.
// No agent runs here. The texts are ours, and the vendor's instructions are a placeholder.

/* ---------- the assembler, as in context_build.py ---------- */

const LIMIT = 32 * 1024;
const SEPARATOR = '\n\n--- project-doc ---\n\n';
const BASE = "(the vendor's instructions for this model)";
const HOME = '- Answer in short sentences.';
const PERMISSIONS = '<permissions instructions>\nYou may write files in /work/shop. The network is off.\n</permissions instructions>';
const PROMPT = 'Add a refund endpoint.';

const FILES = {
  'AGENTS.md': '- Run `make lint` before every commit.\n- Use `make test`.',
  'CLAUDE.md': '- Run `make lint` before every commit.',
  'CLAUDE.local.md': '- My sandbox is on port 8081.',
  'services/payments/AGENTS.md': '- Old payments rules. Kept for reference.',
  'services/payments/AGENTS.override.md': '- Use `make test-payments`, not `make test`.\n- Never log a card number.',
  'services/payments/CLAUDE.md': '- Use `make test-payments`.',
  'services/search/AGENTS.md': '- Rebuild the index after a schema change.',
};

const bytes = (text) => new TextEncoder().encode(text);
const size = (text) => bytes(text).length;
const folders = (cwd) => ['', ...(cwd ? cwd.split('/').map((_, i, all) => all.slice(0, i + 1).join('/')) : [])];
const join = (folder, name) => (folder ? `${folder}/${name}` : name);
const has = (files, path) => Object.hasOwn(files, path);

function codexFiles(files, cwd) {
  return folders(cwd).map((f) => ['AGENTS.override.md', 'AGENTS.md'].map((n) => join(f, n)).find((p) => has(files, p))).filter(Boolean);
}

function load(files, paths, limit = LIMIT) {
  const loaded = [];
  let room = limit;
  for (const path of paths) {
    const text = new TextDecoder().decode(bytes(files[path]).slice(0, room));
    if (text.trim()) {
      loaded.push([path, text]);
      room -= size(text);
    }
  }
  return loaded;
}

const codexDoc = (home, loaded) => [home, loaded.map(([, text]) => text).join('\n\n')].filter(Boolean).join(SEPARATOR);
const place = (cwd) => (cwd ? `/work/shop/${cwd}` : '/work/shop');
const wrap = (doc, cwd) => `# AGENTS.md instructions for ${place(cwd)}\n\n<INSTRUCTIONS>\n${doc}\n</INSTRUCTIONS>`;
const environment = (cwd) => `<environment_context>\n  <cwd>${place(cwd)}</cwd>\n  <shell>zsh</shell>\n</environment_context>`;

function claudeFiles(files, cwd) {
  const pick = (names) => folders(cwd).flatMap((f) => names.map((n) => join(f, n))).filter((p) => has(files, p));
  const found = pick(['CLAUDE.md', 'CLAUDE.local.md']);
  return found.length ? found : pick(['AGENTS.md']);
}

/* ---------- what follows from the reader's choices ---------- */

const AGENTS = { codex: 'Codex', claude: 'Claude Code' };
const ROOT_SIZES = { small: 0, near: 32700, over: 33000 };
const nameOf = (path) => path.split('/').at(-1);
const folderOf = (path) => path.split('/').slice(0, -1).join('/');

function filesOf({ on, root }) {
  const files = Object.fromEntries(on.map((path) => [path, FILES[path]]));
  if (ROOT_SIZES[root] && files['AGENTS.md']) files['AGENTS.md'] = '- One more rule.\n'.repeat(2000).slice(0, ROOT_SIZES[root]);
  return files;
}

/** Why a file that lies in the repository is not read at the start. */
function reason(path, { agent, cwd }, chosen, files) {
  const name = nameOf(path);
  const onTheWay = folders(cwd).includes(folderOf(path));
  if (agent === 'codex') {
    if (name.startsWith('CLAUDE')) return 'Codex does not look for this name by default';
    if (!onTheWay) return 'not on the way from the root to the start folder';
    return chosen.includes(path) ? 'the budget of 32,768 bytes was already used up' : 'hidden by AGENTS.override.md in the same folder';
  }
  if (name === 'AGENTS.override.md') return 'Claude Code does not read this name';
  if (name === 'AGENTS.md' && chosen.some((p) => nameOf(p).startsWith('CLAUDE'))) return 'a CLAUDE file was found on the way, so AGENTS.md does not count';
  // The docs: an AGENTS.md further down loads too, if its own folder has no CLAUDE file. In these files payments may have one.
  const replaced = name === 'AGENTS.md' && has(files, join(folderOf(path), 'CLAUDE.md'));
  if (replaced) return 'its folder has a CLAUDE.md, which counts instead';
  if (!onTheWay && path.startsWith(cwd ? `${cwd}/` : '')) return 'not at the start. It loads when Claude works with a file in its folder';
  return 'not on the way from the root to the start folder';
}

function assemble(state) {
  const { agent, cwd } = state;
  const files = filesOf(state);
  const codex = agent === 'codex';
  const chosen = codex ? codexFiles(files, cwd) : claudeFiles(files, cwd);
  const loaded = codex ? load(files, chosen) : chosen.map((p) => [p, files[p]]);
  const arrived = new Set(loaded.map(([p]) => p));
  const left = Object.keys(files).filter((p) => !arrived.has(p)).map((p) => [p, reason(p, state, chosen, files)]);
  for (const [p, text] of loaded) if (size(text) < size(files[p])) left.push([p, `cut: ${num(size(text))} of ${num(size(files[p]))} bytes arrive`]);
  const rules = codex
    ? [['home file', HOME], ...loaded]
    : [['~/.claude/CLAUDE.md', HOME], ...loaded];
  const blocks = codex ? [
    ['developer', "the vendor's instructions", BASE],
    ['developer', 'permissions', PERMISSIONS],
    ['user', `home file and ${plural(loaded.length, 'project file')}`, wrap(codexDoc(HOME, loaded), cwd)],
    ['user', 'environment (same message)', environment(cwd)],
    ['user', 'your prompt', PROMPT],
  ] : [
    ['system', "tools and the vendor's instructions", BASE],
    ['user', `home file and ${plural(loaded.length, 'project file')}`, rules.map(([, text]) => text).join('\n\n')],
    ['user', 'environment', `folder ${place(cwd)}, shell zsh`],
    ['user', 'your prompt', PROMPT],
  ];
  return { files, chosen, loaded, left, blocks };
}

export { FILES, assemble, claudeFiles, codexDoc, codexFiles, load, size, wrap };

/* ---------- small helpers ---------- */

function num(n) { return n.toLocaleString('en-US'); }
function plural(n, word) { return `${n} ${word}${n === 1 ? '' : 's'}`; }
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v === true) n.setAttribute(k, '');
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
/** A long text keeps its start and its end, where the cut can be seen. */
const shorten = (text) => (text.length > 900 ? `${text.slice(0, 220)}\n\n[… ${num(text.length - 520)} characters not shown …]\n\n${text.slice(-300)}` : text);

/* ---------- <context-builder> ---------- */

const CSS = `
.part > context-builder { max-width: var(--wide); clear: right; }
context-builder { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
context-builder p { margin: 0; }
.part context-builder h4 { margin: 0 0 .6rem; }
context-builder section { padding: var(--box); }
context-builder section + section { border-top: 1px solid var(--line); }
context-builder .cb-groups { display: flex; flex-wrap: wrap; gap: 1rem 2rem; }
context-builder .cb-label { display: block; margin: 0 0 .3rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
context-builder .cb-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
context-builder .btn[aria-pressed=true] { border-color: var(--accent); color: var(--accent); }
context-builder fieldset { min-width: 0; margin: 1.1rem 0 0; padding: 0; border: 0; }
context-builder legend { padding: 0; }
context-builder .cb-files { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr)); gap: 0 1.5rem; }
context-builder .cb-files label { display: flex; align-items: center; gap: .6rem; min-height: 2.5rem; margin: 0; font: 400 .875rem/1.4 var(--mono); overflow-wrap: anywhere; cursor: pointer; }
context-builder .cb-files input { flex: none; width: 1.1rem; height: 1.1rem; margin: 0; accent-color: var(--accent); }
context-builder .cb-block { margin-top: .6rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
context-builder .cb-head { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .1rem 1rem; padding: .5rem .8rem; line-height: 1.5; }
context-builder .cb-role { color: var(--accent); font: 600 .875rem/1.6 var(--mono); }
context-builder .cb-size { color: var(--muted); font-size: .8125rem; }
context-builder .cb-block pre { max-height: 16rem; margin: 0; padding: .6rem .8rem; border: 0; border-top: 1px solid var(--line); border-radius: 0; background: none; overflow: auto; white-space: pre-wrap; overflow-wrap: anywhere; }
context-builder .cb-left { margin: 0; padding: 0; list-style: none; }
context-builder .cb-left li { margin: 0 0 .5rem; line-height: 1.5; }
context-builder .cb-left code { overflow-wrap: anywhere; }
context-builder .cb-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
.cb-fall { fill: var(--muted); opacity: .35; }
.fb.cb-off { stroke: var(--line); stroke-dasharray: 4 4; }
.fb.cb-bad { stroke: var(--bad); } .ft.cb-bad { fill: var(--bad); }`;
if (!document.getElementById('context-builder-css')) document.head.append(h('style', { id: 'context-builder-css' }, CSS));

const START = () => ({ agent: 'codex', cwd: 'services/payments', root: 'small', on: Object.keys(FILES).filter((p) => nameOf(p).startsWith('AGENTS')) });

class ContextBuilder extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = START();
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.picks = [];
    const group = (label, field, options) => {
      const buttons = Object.entries(options).map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, text);
        this.picks.push([b, field, value]);
        return b;
      });
      return h('div', {}, h('span', { class: 'cb-label' }, label), h('div', { class: 'cb-buttons', role: 'group', 'aria-label': label }, ...buttons));
    };
    this.boxes = Object.keys(FILES).map((path) => {
      const input = h('input', { type: 'checkbox', onchange: () => {
        this.state.on = Object.keys(FILES).filter((p) => (p === path ? input.checked : this.state.on.includes(p)));
        this.changed();
      } });
      input.path = path;
      return input;
    });
    this.sum = h('p', { role: 'status', style: 'font-weight:600' });
    this.blocks = h('div');
    this.left = h('ul', { class: 'cb-left' });
    this.append(
      h('section', { 'aria-label': 'The project' },
        h('div', { class: 'cb-groups' },
          group('Agent', 'agent', AGENTS),
          group('Start folder', 'cwd', { '': 'the root', 'services/payments': 'services/payments', 'services/search': 'services/search' }),
          group('Size of AGENTS.md in the root', 'root', { small: '57 bytes', near: '32,700 bytes', over: '33,000 bytes' })),
        h('fieldset', {}, h('legend', { class: 'cb-label' }, 'Files in the repository'),
          h('div', { class: 'cb-files' }, ...this.boxes.map((input) => h('label', {}, input, input.path))))),
      h('section', { 'aria-label': 'What is sent' }, h('h4', {}, 'What is sent, in this order'), this.sum, this.blocks,
        h('p', { class: 'cb-note', style: 'margin-top:.7rem' }, 'Tool definitions are not drawn. The texts are ours. No agent ran.')),
      h('section', { 'aria-label': 'What is left out' }, h('h4', {}, 'What is left out, and why'), this.left));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    for (const [b, field, value] of this.picks) b.setAttribute('aria-pressed', String(this.state[field] === value));
    for (const input of this.boxes) input.checked = this.state.on.includes(input.path);
    const { loaded, left, blocks } = assemble(this.state);
    this.sum.textContent = `${AGENTS[this.state.agent]} reads ${plural(loaded.length, 'project file')}, ${num(loaded.reduce((s, [, t]) => s + size(t), 0))} bytes.`;
    this.blocks.replaceChildren(...blocks.map(([role, label, text]) => h('div', { class: 'cb-block' },
      h('div', { class: 'cb-head' }, h('span', {}, h('span', { class: 'cb-role' }, role), ` · ${label}`), h('span', { class: 'cb-size' }, `${num(size(text))} bytes`)),
      h('pre', { tabindex: '0', role: 'region', 'aria-label': `${role}: ${label}` }, shorten(text)))));
    this.left.replaceChildren(...(left.length
      ? left.map(([path, why]) => h('li', {}, h('code', {}, path), `: ${why}.`))
      : [h('li', {}, 'Nothing. Every file that is switched on was read.')]));
  }
}

/* ---------- flow: context-assembly ---------- */

function contextAssembly(input) {
  const state = input ? JSON.parse(input) : START();
  const { agent, cwd } = state;
  const { files, chosen, loaded, left, blocks } = assemble(state);
  const codex = agent === 'codex';
  const way = folders(cwd);
  const label = (f) => (f ? f.split('/').at(-1) : 'the root');
  const got = new Map(loaded.map(([p, text]) => [p, size(text)]));
  const inFolder = (f) => chosen.filter((p) => folderOf(p) === f);

  /** The way down at the left, the files taken so far at the right. */
  const walk = (upTo, { sizes = false } = {}) => (layer, api) => {
    const [fw, x2, w2] = api.narrow ? [104, 132, 218] : [170, 260, 440];
    let y = 34;
    api.text('t-left', 10, 20, 'the way down', { muted: true });
    api.text('t-right', x2, 20, sizes ? 'what arrives' : 'taken', { muted: true });
    way.forEach((f, i) => {
      const mine = i <= upTo ? inFolder(f) : [];
      const height = Math.max(mine.length, 1) * 54;
      api.box(`f-${i}`, 10, y, fw, 44, label(f), { on: i === upTo && !sizes });
      if (i) api.arrow(`a-${i}`, 10 + fw / 2, y - 12, 10 + fw / 2, y - 1, {});
      mine.forEach((p, j) => {
        const arrived = got.get(p) ?? 0;
        const short = arrived < size(files[p]);
        api.box(`p-${p}`, x2, y + j * 54, w2, 44, nameOf(p), { sub: sizes ? `${num(arrived)} of ${num(size(files[p]))} bytes` : null, on: !(sizes && short), cls: sizes && short ? 'cb-bad' : '' });
      });
      if (i <= upTo && !mine.length) api.text(`none-${i}`, x2 + 8, y + 27, 'nothing here', { muted: true });
      y += height + 12;
    });
  };
  const stack = (layer, api) => {
    const w = api.W - 20;
    blocks.forEach(([role, name, text], i) => {
      const y = 12 + i * 54;
      api.box(`b-${i}`, 10, y, w, 44, '', { on: name.startsWith('home file'), k: 'blocks' });
      api.text(`r-${i}`, 22, y + 27, role, { k: 'blocks' });
      api.text(`n-${i}`, api.narrow ? 100 : 130, y + 27, cut(name, api.narrow ? 32 : 60), { k: 'blocks', muted: true });
      if (!api.narrow) api.text(`s-${i}`, w - 4, y + 27, `${num(size(text))} bytes`, { anchor: 'end', muted: true });
    });
  };

  const fallback = !codex && loaded.length > 0 && !loaded.some(([p]) => nameOf(p).startsWith('CLAUDE'));
  const steps = [{
    caption: `You start ${AGENTS[agent]} in ${cwd || 'the root'}. It walks from the root down to that folder.`,
    why: codex ? 'In each folder: AGENTS.override.md, otherwise AGENTS.md. One file at most.'
      : fallback ? 'No CLAUDE file lies on the way, so AGENTS.md counts.' : 'In each folder: CLAUDE.md, then CLAUDE.local.md.',
    render: walk(-1), data: { way: way.map((f) => f || '(the root)'), in_the_repository: Object.keys(files) },
  }];
  way.forEach((f, i) => {
    const mine = inFolder(f);
    const hidden = left.filter(([p, why]) => folderOf(p) === f && why.startsWith('hidden'));
    const both = codex && has(files, join(f, 'AGENTS.md')) && has(files, join(f, 'AGENTS.override.md'));
    steps.push({
      caption: `${label(f)}: ${mine.length ? mine.map(nameOf).join(', then ') : 'no file is taken'}.`,
      why: hidden.length ? 'AGENTS.md lies there too. The override hides it.' : '',
      render: walk(i), data: { folder: f || '(the root)', taken: mine },
      ask: both ? { q: `In ${label(f)} lie AGENTS.md and AGENTS.override.md. Which one is taken?`, kind: 'text', choices: ['AGENTS.md', 'AGENTS.override.md', 'both'], accept: 'AGENTS.override.md', reveal: 'One file for each folder, and the override comes first.' } : undefined,
    });
  });
  const total = loaded.reduce((s, [, t]) => s + size(t), 0);
  const last = chosen.at(-1);
  const lost = chosen.filter((p) => (got.get(p) ?? 0) < size(files[p]));
  if (chosen.length) {
    steps.push({
      caption: codex ? `The budget is ${num(LIMIT)} bytes for all project files. ${num(total)} are used.` : `${num(total)} bytes. All of them are loaded.`,
      why: codex ? (lost.length ? 'The files are read from the root down. The end is cut.' : 'Everything fits.') : 'The docs advise fewer than 200 lines for each file.',
      render: walk(way.length - 1, { sizes: true }), data: { arrives: Object.fromEntries(chosen.map((p) => [p, got.get(p) ?? 0])) },
      ask: codex && state.root !== 'small' && chosen.length > 1 ? {
        q: `AGENTS.md in the root has ${num(size(files['AGENTS.md'] ?? ''))} bytes, and the limit is ${num(LIMIT)}. How many bytes of ${last} arrive?`, kind: 'number', accept: got.get(last) ?? 0,
        reveal: 'What the root file leaves over. The closest file is read last, so it loses first.',
      } : undefined,
    });
  }
  steps.push({
    caption: `The rules go into a user message. Your prompt comes last.`,
    why: codex ? 'Rules and environment are two parts of one message.' : 'The system prompt stays the same for every project.',
    render: stack, data: { messages: blocks.map(([role, name, text]) => ({ role, what: name, bytes: size(text) })) },
    ask: { q: 'Which role do the rules from your files get?', kind: 'text', choices: ['system', 'developer', 'user'], accept: 'user', reveal: 'The same role as your prompt. They are text, not settings.' },
  });
  return { height: 300, steps };
}

if (!customElements.get('context-builder')) customElements.define('context-builder', ContextBuilder);
window.LA.flows.register('context-assembly', contextAssembly);
