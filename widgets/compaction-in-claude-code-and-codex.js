// "Compaction in Claude Code and Codex": the <two-compactors> box and the flow "two-compactions".
// The session, the facts and the rules are copied from code/_lib/two_compactors.py. If that file changes, change this
// copy too. The session is invented, the summary is empty on purpose, and neither product runs here.

/* ---------- the session and the rules, as in two_compactors.py ---------- */

const ROOT_FILE = 800;
const SKILL_CAP = 5000;
const SKILLS_CAP = 25000;

function makeSession(paste, laterSkills) {
  const items = [
    { name: 'first message', kind: 'user', tokens: 300 },
    { name: 'api/ instructions', kind: 'nested', tokens: 900 },
    { name: 'docs/limits.md', kind: 'read', tokens: 6000 },
    { name: 'release skill', kind: 'skill', tokens: 7000 },
    { name: 'decision', kind: 'assistant', tokens: 500 },
    { name: 'pasted log', kind: 'user', tokens: paste },
    { name: 'edit of src/app.py', kind: 'edit', tokens: 1200 },
    { name: 'last message', kind: 'user', tokens: 60 },
  ];
  const later = Array.from({ length: laterSkills }, (_, i) => ({ name: `skill ${i + 1}`, kind: 'skill', tokens: 6000 }));
  return [...items.slice(0, 5), ...later, ...items.slice(5)];
}

const makeFacts = (paste) => [
  ['Use tabs, not spaces.', 'root instructions', 100],
  ['Every api/ handler logs its caller.', 'api/ instructions', 100],
  ['Never touch the payments folder.', 'first message', 100],
  ['The upload limit is 30 MB.', 'docs/limits.md', 3000],
  ['Release step 1: freeze main.', 'release skill', 200],
  ['Release step 9: tell support.', 'release skill', 6500],
  ['We chose SQLite, because one writer is enough.', 'decision', 200],
  ['Error E-4417, in the middle of the log.', 'pasted log', Math.floor(paste / 2)],
  ['src/app.py was changed.', 'edit of src/app.py', 0],
  ['Now make the upload test pass.', 'last message', 20],
];

/** Codex: the user's messages, newest first, until the budget is spent. A Map from name to tokens kept. */
function keepUserMessages(items, budget) {
  const kept = new Map();
  let remaining = budget;
  for (const item of [...items].reverse()) {
    if (item.kind !== 'user') continue;
    if (remaining === 0) break;
    const size = Math.min(item.tokens, remaining);
    kept.set(item.name, size);
    remaining -= size;
  }
  return kept;
}

/** Claude Code: the start of each skill, most recent first, within both caps. */
function reattachSkills(items) {
  const kept = new Map();
  let used = 0;
  for (const item of [...items].reverse()) {
    if (item.kind !== 'skill') continue;
    const size = Math.min(item.tokens, SKILL_CAP);
    if (used + size > SKILLS_CAP) break;
    kept.set(item.name, size);
    used += size;
  }
  return kept;
}

function inKeptPart(at, tokens, kept, cut) {
  if (kept >= tokens) return true;
  if (cut === 'end') return at < kept;
  return at < kept / 2 || at >= tokens - kept / 2;
}

const PRODUCTS = {
  claude: { button: 'Claude Code', name: 'Claude Code' },
  codex: { button: 'Codex', name: 'Codex', budget: 64000 },
  local: { button: 'Codex, other provider', name: 'Codex with another provider', budget: 20000 },
};

/** back, on demand or summary, for one fact. */
function fate(product, [, place, at], items) {
  if (place === 'root instructions') return 'back';
  const item = items.find((i) => i.name === place);
  if (product === 'claude') {
    if (item.kind === 'edit') return 'back';
    if (item.kind === 'nested') return 'on demand';
  }
  const kept = product === 'claude' ? reattachSkills(items) : keepUserMessages(items, PRODUCTS[product].budget);
  return kept.has(place) && inKeptPart(at, item.tokens, kept.get(place), product === 'claude' ? 'end' : 'middle') ? 'back' : 'summary';
}

/** For the scratch script that compares this copy with the Python. */
export const logic = { makeSession, makeFacts, keepUserMessages, reattachSkills, fate, PRODUCTS };

/* ---------- small helpers ---------- */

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
const num = (n) => n.toLocaleString('en-US');
const WORDS = { back: 'put back by code', 'on demand': 'loads again on demand', summary: 'only if the summary says it' };
const count = (list, what) => list.filter((x) => x === what).length;

/* ---------- <two-compactors> ---------- */

const CSS = `
.part > two-compactors { max-width: var(--wide); clear: right; }
two-compactors { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
two-compactors section { padding: var(--box); }
two-compactors section + section { border-top: 1px solid var(--line); }
two-compactors p { margin: 0; }
two-compactors .cc-row { display: flex; flex-wrap: wrap; gap: .5rem; }
two-compactors .btn[aria-pressed=true] { border-color: var(--accent); }
two-compactors .cc-sliders { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem 2rem; margin: 1.1rem 0; }
two-compactors .cc-sliders label { display: block; font-size: .9375rem; line-height: 1.5; }
two-compactors input[type=range] { display: block; width: 100%; min-height: 2rem; margin: 0; accent-color: var(--accent); }
two-compactors output { font-weight: 600; font-variant-numeric: tabular-nums; }
two-compactors .cc-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
two-compactors .cc-total { margin-bottom: .75rem; font-weight: 600; line-height: 1.5; }
two-compactors ul { margin: 0; padding: 0; list-style: none; }
two-compactors li { display: grid; grid-template-columns: minmax(0, 1fr) 11rem 14rem; gap: .2rem 1rem; align-items: baseline; margin: 0; padding: .5rem 0; border-top: 1px solid var(--line); line-height: 1.5; }
two-compactors .cc-place { color: var(--muted); font-size: .875rem; }
two-compactors .cc-fate { font-size: .9375rem; }
two-compactors .cc-back { color: var(--ok); }
two-compactors .cc-demand { color: var(--accent); }
two-compactors .cc-summary { color: var(--bad); }
@container (max-width: 700px) {
  two-compactors .cc-sliders { grid-template-columns: minmax(0, 1fr); }
  two-compactors li { grid-template-columns: minmax(0, 1fr) auto; }
  two-compactors .cc-what { grid-column: 1 / -1; }
}
.fb.cc-cut { stroke: var(--bad); }`;
const MARKS = { back: ['✓ ', 'cc-back'], 'on demand': ['↻ ', 'cc-demand'], summary: ['? ', 'cc-summary'] };

const elementBase = globalThis.HTMLElement ?? class {};
class TwoCompactors extends elementBase {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('two-compactors-css')) document.head.append(h('style', { id: 'two-compactors-css' }, CSS));
    this.state = { product: 'claude', paste: 12000, later: 0, ran: false };
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `cc-${Math.random().toString(36).slice(2, 8)}`;
    this.picks = Object.entries(PRODUCTS).map(([key, { button }]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state.product = key; this.changed(); } }, button);
      b.key = key;
      return b;
    });
    const slider = (field, label, attrs) => {
      const out = h('output', { for: `${uid}-${field}` });
      const range = h('input', { type: 'range', id: `${uid}-${field}`, ...attrs, oninput: () => { this.state[field] = Number(range.value); this.changed(); } });
      range.value = this.state[field];
      return { out, node: h('div', {}, h('label', { for: range.id }, label, ' ', out), range) };
    };
    const paste = slider('paste', 'Size of the pasted log, in tokens:', { min: 2000, max: 80000, step: 1000 });
    const later = slider('later', 'Skills used after the release skill:', { min: 0, max: 6, step: 1 });
    this.outs = [paste.out, later.out];
    this.go = h('button', { type: 'button', class: 'btn primary', onclick: () => { this.state.ran = !this.state.ran; this.changed(); } });
    this.total = h('p', { class: 'cc-total', role: 'status' });
    this.facts = h('ul');
    this.append(
      h('section', { 'aria-label': 'Settings' },
        h('div', { class: 'cc-row', role: 'group', 'aria-label': 'Product' }, ...this.picks),
        h('div', { class: 'cc-sliders' }, paste.node, later.node),
        this.go),
      h('section', { 'aria-label': 'Ten facts' }, this.total, this.facts,
        h('p', { class: 'cc-note', style: 'margin-top:.9rem' }, 'An invented session and an empty summary. The rules are from the docs and the source. Neither product runs here.')));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { product, paste, later, ran } = this.state;
    const items = makeSession(paste, later);
    const facts = makeFacts(paste);
    const fates = facts.map((f) => fate(product, f, items));
    this.picks.forEach((b) => b.setAttribute('aria-pressed', String(b.key === product)));
    this.outs[0].textContent = num(paste);
    this.outs[1].textContent = String(later);
    this.go.textContent = ran ? 'Back to before' : 'Compact';
    const size = items.reduce((sum, i) => sum + i.tokens, ROOT_FILE);
    this.total.textContent = ran
      ? `${PRODUCTS[product].name}: ${count(fates, 'back')} of 10 put back by code, ${count(fates, 'on demand')} on demand, ${count(fates, 'summary')} left to the summary.`
      : `Before compaction: ${num(size)} tokens, and the model can see all ten facts.`;
    this.facts.replaceChildren(...facts.map(([what, place], i) => {
      const [mark, cls] = ran ? MARKS[fates[i]] : ['', ''];
      return h('li', {}, h('span', { class: 'cc-what' }, what), h('span', { class: 'cc-place' }, place),
        h('span', { class: `cc-fate ${cls}` }, ran ? mark + WORDS[fates[i]] : 'in the window'));
    }));
  }
}

/* ---------- flow: two-compactions ---------- */

const SHORT = { 'edit of src/app.py': 'edit of app.py' };

function twoCompactions(input) {
  const state = input ? JSON.parse(input) : null;
  if (!state?.ran) throw Object.assign(new Error('Press Compact above first.'), { notReady: true });
  const { product, paste, later } = state;
  const items = makeSession(paste, later);
  const facts = makeFacts(paste);
  const fates = facts.map((f) => fate(product, f, items));
  const claude = product === 'claude';
  const kept = claude ? reattachSkills(items) : keepUserMessages(items, PRODUCTS[product].budget);

  // The later skills share one row, so the picture stays short.
  const rows = [{ name: 'root instructions', tokens: ROOT_FILE }, ...items.filter((i) => !i.name.startsWith('skill '))];
  if (later) rows.splice(6, 0, { name: later === 1 ? '1 later skill' : `${later} later skills`, tokens: later * 6000, group: true });
  const groupKept = [...kept].filter(([name]) => name.startsWith('skill ')).reduce((sum, [, size]) => sum + size, 0);
  const keptOf = (row) => (row.group ? groupKept : kept.get(row.name) ?? 0);
  const total = rows.reduce((sum, r) => sum + r.tokens, 0);
  const height = 46 + rows.length * 36;

  /** `moved` maps a row's name to the tokens that are in the new list, in order. `now` is the row that just moved. */
  const draw = (moved, now, withSummary) => (layer, api) => {
    const w = api.narrow ? 168 : 330;
    const right = api.narrow ? 186 : 384;
    const size = 13;
    api.text('before', 6, 18, 'before', { muted: true });
    api.text('after', right, 18, 'after', { muted: true });
    const names = [...moved.keys()];
    rows.forEach((row, i) => {
      const at = names.indexOf(row.name);
      const label = SHORT[row.name] && api.narrow ? SHORT[row.name] : row.name;
      const tokens = at < 0 ? row.tokens : moved.get(row.name);
      const isCut = at >= 0 && tokens < row.tokens;
      api.box(`row-${i}`, at < 0 ? 6 : right, 28 + (at < 0 ? i : at) * 36, w, 30,
        at >= 0 && row.name.startsWith('edit') ? `path of ${api.narrow ? 'app.py' : 'src/app.py'}` : `${label} · ${num(tokens)}${isCut && !api.narrow ? ` of ${num(row.tokens)}` : ''}`,
        { size, on: row.name === now, dim: withSummary && at < 0, cls: isCut ? 'cc-cut' : '', k: 'items' });
    });
    if (withSummary) api.box('summary', right, 28 + (rows.length - 1) * 36, w, 30, 'summary: empty', { size, k: 'summary' });
  };

  const moved = new Map();
  const steps = [
    { caption: `The conversation: ${num(total)} tokens. Ten facts are somewhere in it.`, render: draw(new Map(), null, false),
      data: { items: rows.map((r) => ({ name: r.name, tokens: r.tokens })) } },
    { caption: 'A summary takes the place of the conversation. Ours is empty.', why: 'So whatever is on the right at the end was put there by code.',
      render: draw(new Map(), null, true), data: { summary: '' } },
  ];
  const move = (name, tokens, caption, why = '') => {
    moved.set(name, tokens);
    steps.push({ caption, why, render: draw(new Map(moved), name, true), data: { items: { [name]: tokens } } });
  };
  move('root instructions', ROOT_FILE, 'The root instruction file is read again from disk.', 'Both products do this.');
  if (claude) {
    for (const row of [...rows].reverse()) {
      const size = keptOf(row);
      if (size) move(row.name, size, row.group ? `The later skills come back first: ${num(size)} tokens in all.` : `The release skill: its first ${num(size)} tokens.`, 'At most 5,000 for each skill, and 25,000 together.');
    }
    if (!kept.has('release skill')) steps.push({ caption: 'The release skill gets nothing: 25,000 tokens are used.', render: draw(new Map(moved), null, true), data: { items: { 'release skill': 0 } } });
    move('edit of src/app.py', 0, 'The path of the changed file comes back. Not its text.', 'Up to five of the most recently changed files.');
  } else {
    let left = PRODUCTS[product].budget;
    for (const [name, size] of kept) {
      left -= size;
      const whole = size === items.find((i) => i.name === name).tokens;
      move(name, size, `${name[0].toUpperCase()}${name.slice(1)}: ${num(size)} tokens${whole ? '' : ', cut in the middle'}. Budget left: ${num(left)}.`, 'Your messages, newest first.');
    }
    if (!kept.has('first message')) steps.push({ caption: 'The first message gets nothing: the budget is spent.', render: draw(new Map(moved), null, true), data: { items: { 'first message': 0 } } });
  }
  const back = count(fates, 'back');
  steps.push({
    caption: `${back} of the ten facts are back. ${count(fates, 'summary')} depend on the summary${claude ? ', and 1 loads on demand' : ''}.`,
    why: 'The order on the right is only for this picture.',
    render: draw(new Map(moved), null, true),
    data: { items: Object.fromEntries(facts.map(([what], i) => [what, WORDS[fates[i]]])) },
    ask: { q: 'How many of the ten facts did code put back?', kind: 'number', accept: back, reveal: `${facts.filter((_, i) => fates[i] === 'back').map(([what]) => what).join(' ')}` },
  });
  return { height, steps };
}

if (globalThis.document) {
  if (!customElements.get('two-compactors')) customElements.define('two-compactors', TwoCompactors);
  window.LA.flows.register('two-compactions', twoCompactions);
}
export { twoCompactions };
