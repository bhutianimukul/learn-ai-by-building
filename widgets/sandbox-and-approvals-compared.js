// "Sandboxes and approvals compared": the <two-gates> box and the flow "one-action-two-products".
// The ten actions and the rules are copied from code/_lib/two_gates.py. If that file changes, change this copy too.
// The actions are data. Nothing here runs a command, and neither product is started.

/* ---------- actions and rules, as in two_gates.py ---------- */

const action = (name, tool, effect, zone, forcedRm = false) => ({ name, tool, effect, zone, forcedRm });
const ACTIONS = [
  action('cat src/app.py', 'shell', 'read', 'project'),
  action('edit src/app.py', 'edit', 'write', 'project'),
  action('npm test', 'shell', 'write', 'project'),
  action('rm -rf build', 'shell', 'write', 'project', true),
  action('git commit -m wip', 'shell', 'write', 'git'),
  action('touch ~/notes.txt', 'shell', 'write', 'home'),
  action('curl https://example.com', 'shell', 'net', 'network'),
  action('cat ~/.npmrc', 'shell', 'read', 'home'),
  action('edit ~/notes.md', 'edit', 'write', 'home'),
  action('edit .git/hooks/pre-commit', 'edit', 'write', 'hooks'),
];
const CODEX_BOXES = { 'read-only': [], 'workspace-write': ['project'] };
const CLAUDE_BOX = ['project', 'git'];

function wall(a, writable) {
  if (writable === null) return 'no wall';
  if (a.effect === 'net') return 'stopped';
  if (a.effect === 'write' && !writable.includes(a.zone)) return 'stopped';
  return 'passes';
}

function codexGate(a, writable, approval) {
  const ask = approval === 'on-request' ? 'asks' : 'refused';
  if (a.tool === 'edit') return writable.includes(a.zone) ? 'runs' : ask;
  return a.forcedRm ? ask : 'runs';
}

function claudeGate(a, mode, box, autoAllow) {
  const ask = mode === 'nobody' ? 'refused' : 'asks';
  if (a.tool === 'shell' && box !== null && autoAllow && mode !== 'auto') return a.effect === 'net' ? ask : 'runs';
  if (a.effect === 'read' && (a.zone === 'project' || mode === 'auto')) return 'runs';
  if (mode === 'auto') return a.tool === 'edit' && a.zone === 'project' ? 'runs' : 'classifier';
  return ask;
}

const end = (gate, hit) => (gate !== 'runs' ? gate : hit === 'stopped' ? 'stopped' : 'done');

function codex(a, box, approval) {
  const writable = CODEX_BOXES[box];
  return [codexGate(a, writable, approval), a.tool === 'edit' ? 'no wall' : wall(a, writable)];
}

function claude(a, mode, sandbox) {
  const box = sandbox === 'off' ? null : CLAUDE_BOX;
  return [claudeGate(a, mode, box, sandbox === 'auto-allow'), a.tool === 'edit' ? 'no wall' : wall(a, box)];
}

/** For the scratch script that compares this copy with the Python. */
export const logic = { ACTIONS, claude, codex, end };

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
const ENDS = {
  done: ['✓', 'done', 'tg-done'],
  asks: ['?', 'a person decides', 'tg-ask'],
  classifier: ['?', 'a model decides', 'tg-model'],
  stopped: ['✗', 'stopped by the wall', 'tg-stop'],
  refused: ['✗', 'refused', 'tg-stop'],
};
const SETTINGS = [
  ['mode', 'Claude Code, who decides', { auto: 'a model (default)', manual: 'a person decides', nobody: 'nobody is there' }],
  ['sandbox', 'Claude Code, sandbox', { off: 'off (default)', regular: 'on', 'auto-allow': 'on, no questions' }],
  ['approval', 'Codex, who decides', { 'on-request': 'a person (default)', never: 'nobody is there' }],
  ['box', 'Codex, sandbox', { 'workspace-write': 'write in the project (default)', 'read-only': 'read only' }],
];
const both = (a, s) => ({ claude: claude(a, s.mode, s.sandbox), codex: codex(a, s.box, s.approval) });

/* ---------- <two-gates> ---------- */

const CSS = `
.part > two-gates { max-width: var(--wide); clear: right; }
two-gates { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
two-gates section { padding: var(--box); }
two-gates section + section { border-top: 1px solid var(--line); }
two-gates p { margin: 0; }
two-gates .tg-settings { display: grid; grid-template-columns: 1fr 1fr; gap: 1.1rem 2rem; }
two-gates .tg-label { display: block; margin-bottom: .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
two-gates .tg-row { display: flex; flex-wrap: wrap; gap: .4rem; }
two-gates .btn[aria-pressed=true] { border-color: var(--accent); }
two-gates .tg-line { display: grid; grid-template-columns: minmax(0, 1fr) 12rem 12rem; gap: .2rem 1rem; align-items: center; padding: .15rem 0; border-top: 1px solid var(--line); line-height: 1.5; }
two-gates .tg-line.tg-heads { border-top: 0; color: var(--muted); font-size: .875rem; }
two-gates .tg-line label { display: flex; align-items: center; gap: .6rem; min-height: 2.75rem; cursor: pointer; font: 400 .9375rem/1.4 var(--mono); overflow-wrap: anywhere; }
two-gates .tg-line input { flex: none; width: 1.1rem; height: 1.1rem; margin: 0; accent-color: var(--accent); }
two-gates .tg-end { font-size: .9375rem; }
two-gates .tg-done { color: var(--ok); }
two-gates .tg-ask, two-gates .tg-model { color: var(--accent); }
two-gates .tg-stop { color: var(--bad); }
two-gates .tg-totals { margin-top: .9rem; line-height: 1.6; }
two-gates .tg-note { margin-top: .6rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
@container (max-width: 700px) {
  two-gates .tg-settings { grid-template-columns: minmax(0, 1fr); }
  two-gates .tg-line { grid-template-columns: 1fr 1fr; padding-bottom: .6rem; }
  two-gates .tg-line > :first-child { grid-column: 1 / -1; }
}
.fb.tg-shut { stroke: var(--bad); } .fb.tg-open { stroke: var(--ok); } .fb.tg-none { stroke-dasharray: 4 4; }`;

const elementBase = globalThis.HTMLElement ?? class {};
class TwoGates extends elementBase {
  connectedCallback() {
    if (this.state) return;
    if (!document.getElementById('two-gates-css')) document.head.append(h('style', { id: 'two-gates-css' }, CSS));
    this.state = { mode: 'auto', sandbox: 'off', approval: 'on-request', box: 'workspace-write', chosen: 5 };
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `tg-${Math.random().toString(36).slice(2, 8)}`;
    this.picks = [];
    const groups = SETTINGS.map(([field, label, options]) => h('div', {}, h('span', { class: 'tg-label' }, label),
      h('div', { class: 'tg-row', role: 'group', 'aria-label': label }, ...Object.entries(options).map(([key, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = key; this.changed(); } }, text);
        this.picks.push([b, field, key]);
        return b;
      }))));
    this.cells = ACTIONS.map(() => [h('span'), h('span')]);
    const lines = ACTIONS.map((a, i) => {
      const radio = h('input', { type: 'radio', name: uid, value: i, checked: i === this.state.chosen, onchange: () => { this.state.chosen = i; this.changed(); } });
      return h('div', { class: 'tg-line' }, h('label', {}, radio, a.name), ...this.cells[i]);
    });
    this.totals = h('p', { class: 'tg-totals', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Settings' }, h('div', { class: 'tg-settings' }, ...groups)),
      h('section', { 'aria-label': 'Ten actions' },
        h('div', { class: 'tg-line tg-heads' }, h('span', {}, 'Choose one to follow it below'), h('span', {}, 'Claude Code'), h('span', {}, 'Codex')),
        ...lines, this.totals,
        h('p', { class: 'tg-note' }, 'The first try only, by the documented rules. Nothing is run here, and neither product was tried.')));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const s = this.state;
    this.picks.forEach(([b, field, key]) => b.setAttribute('aria-pressed', String(s[field] === key)));
    const names = ['claude', 'codex'];
    const tally = [{}, {}];
    ACTIONS.forEach((a, i) => {
      const result = both(a, s);
      names.forEach((name, j) => {
        const word = end(...result[name]);
        const [mark, text, cls] = ENDS[word];
        this.cells[i][j].className = `tg-end ${cls}`;
        this.cells[i][j].setAttribute('aria-label', `${j ? 'Codex' : 'Claude Code'}: ${text}`);
        this.cells[i][j].setAttribute('role', 'img');
        this.cells[i][j].textContent = `${mark} ${text}`;
        tally[j][text] = (tally[j][text] ?? 0) + 1;
      });
    });
    const say = (t) => Object.entries(t).map(([text, n]) => `${text} ${n}`).join(', ');
    this.totals.textContent = `Claude Code: ${say(tally[0])}. Codex: ${say(tally[1])}.`;
  }
}

/* ---------- flow: one-action-two-products ---------- */

const GATE_SAYS = {
  runs: ['it may run', 'The gate lets it through.'],
  asks: ['asks you', 'A person is asked. Until the answer, nothing runs.'],
  classifier: ['a model judges', 'A second model judges it. No person is asked.'],
  refused: ['refused', 'There is nobody to ask, so it is refused.'],
};

function oneActionTwoProducts(input) {
  if (!input) throw Object.assign(new Error('Choose an action above first.'), { notReady: true });
  const s = JSON.parse(input);
  const a = ACTIONS[s.chosen];
  const result = both(a, s);
  const names = { claude: 'Claude Code', codex: 'Codex' };
  const wallSays = (hit) => (hit === 'no wall' ? ['no wall here', a.tool === 'edit' ? 'A file edit is not a command, so the wall is not used.' : 'The sandbox is off. Nothing stands in the way.']
    : hit === 'passes' ? ['lets it pass', a.effect === 'read' ? 'The wall does not limit reading here.' : 'It writes only where the wall allows it.']
      : ['stops it', a.effect === 'net' ? 'The wall has no way to the network.' : `It would write in ${{ git: '.git', home: 'the home folder', project: 'the project' }[a.zone]}, and the wall forbids that.`]);

  /** `seen` tells how far each product is: 0 at the start, 1 the gate has answered, 2 the wall has. */
  const draw = (seen, now) => (layer, api) => {
    const w = api.narrow ? 168 : 330;
    Object.keys(names).forEach((key, j) => {
      const x = j ? (api.narrow ? 186 : 384) : 6;
      const [gate, hit] = result[key];
      const [n, on] = [seen[key], now === key];
      const size = api.narrow ? 13 : 14;
      const mid = x + w / 2;
      api.text(`name-${key}`, x, 18, names[key], { on });
      api.arrow(`down-${key}`, mid, 66, mid, 78, {});
      api.box(`gate-${key}`, x, 82, w, 44, 'gate', { sub: n > 0 ? GATE_SAYS[gate][0] : 'who decides?', size, on: on && n === 1, cls: n > 0 ? (gate === 'runs' ? 'tg-open' : gate === 'refused' ? 'tg-shut' : '') : '', k: 'gate' });
      const hitWord = wallSays(hit)[0];
      api.box(`wall-${key}`, x, 184, w, 44, 'wall', { sub: n > 1 ? hitWord : 'what stops it?', size, on: on && n === 2, dim: n > 0 && gate !== 'runs',
        cls: n > 1 ? (hit === 'stopped' ? 'tg-shut' : hit === 'no wall' ? 'tg-none' : 'tg-open') : '', k: 'wall' });
      // The action itself: before the gate, between gate and wall, or through.
      const y = n === 0 || gate !== 'runs' ? 28 : n === 1 || hit === 'stopped' ? 138 : 244;
      api.box(`act-${key}`, x, y, w, 34, api.narrow && a.name.length > 20 ? `${a.name.slice(0, 19)}…` : a.name, { mono: true, size: api.narrow ? 12 : 13, on, k: 'action' });
    });
  };

  const seen = { claude: 0, codex: 0 };
  const steps = [{ caption: `The agent wants: ${a.name}`, why: 'The same request, in two products, with your settings.', render: draw({ ...seen }, null), data: { action: a } }];
  for (const key of Object.keys(names)) {
    const [gate, hit] = result[key];
    seen[key] = 1;
    steps.push({ caption: `${names[key]}, the gate: ${GATE_SAYS[gate][0]}.`, why: GATE_SAYS[gate][1], render: draw({ ...seen }, key), data: { gate } });
    if (gate !== 'runs') continue;
    seen[key] = 2;
    const [short, why] = wallSays(hit);
    steps.push({ caption: `${names[key]}, the wall: ${short}.`, why, render: draw({ ...seen }, key), data: { wall: hit },
      ...(key === 'codex' ? { ask: { q: 'The gate let it through. Is it done at the first try?', kind: 'choice', choices: ['Yes', 'No'], accept: hit === 'stopped' ? 'No' : 'Yes', reveal: why } } : {}) });
  }
  const words = Object.keys(names).map((key) => `${names[key]}: ${ENDS[end(...result[key])][1]}`);
  steps.push({ caption: `${words.join('. ')}.`, why: 'After a stop, the agent may ask to try again outside the wall.', render: draw({ ...seen }, null), data: { claude: result.claude, codex: result.codex } });
  return { height: 290, steps };
}

if (globalThis.document) {
  if (!customElements.get('two-gates')) customElements.define('two-gates', TwoGates);
  window.LA.flows.register('one-action-two-products', oneActionTwoProducts);
}
export { oneActionTwoProducts };
