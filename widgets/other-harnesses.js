// "Other harnesses" lesson: the <harness-lab> and the flow "harness-turns".
// compactAt and shouldStop are copied from code/_lib/harness_parts.py. If that file changes, change this copy too.
// The rules come from each project's public source. The replies in the flow are SCRIPTED by us: no model and no product runs.

export const NAMES = ['Gemini CLI', 'OpenCode', 'mini-SWE-agent', 'Aider'];
const SENTINEL = 'COMPLETE_TASK_AND_SUBMIT_FINAL_OUTPUT';
const MAX_REFLECTIONS = 3;

export function compactAt(name, window) {
  if (name === 'Gemini CLI') return Math.floor(window / 2);
  if (name === 'OpenCode') return window - Math.max(Math.floor((window * 15) / 100), window >= 32000 ? 16000 : 0);
  if (name === 'mini-SWE-agent') return Math.floor((window * 9) / 10);
  return Math.min(Math.max(Math.floor(window / 16), 1024), 8192);
}

export function shouldStop(name, turn) {
  if (name === 'Gemini CLI' || name === 'OpenCode') return !turn.calls.length;
  if (name === 'mini-SWE-agent') return turn.output.trimStart().split('\n')[0].trim() === SENTINEL && turn.code === 0;
  return !turn.error || turn.reflections >= MAX_REFLECTIONS;
}

const FACTS = {
  'Gemini CLI': ['a reply has no tool call', 'tools: read_file, replace, run_shell_command and more', 'summarises, and keeps about the last 30%', 'edits and commands'],
  OpenCode: ['a reply has no tool call', 'tools: read, shell, and edit + write or patch', 'summarises, and keeps the newest 15,000 tokens', 'what the agent and your rules say'],
  'mini-SWE-agent': ['a command prints the stop word first', 'one tool: bash', 'summarises, and keeps the task word for word', 'every command, when interactive'],
  Aider: ['the edit applied and nothing failed', 'SEARCH/REPLACE text in the reply', 'summarises finished exchanges only', 'the commands it suggests'],
};
const QUESTIONS = ['Ends when', 'Acts by', 'When full', 'Asks before'];

/* ---------- helpers ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const num = (n) => n.toLocaleString('en-US');

const CSS = `
.part > harness-lab { max-width: var(--wide); clear: right; }
harness-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
harness-lab section { padding: var(--box); }
harness-lab section + section { border-top: 1px solid var(--line); }
harness-lab p { margin: 0; }
harness-lab .hl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
harness-lab .hl-row { display: flex; flex-wrap: wrap; gap: .5rem; }
harness-lab .btn[aria-pressed=true] { border-color: var(--text); text-decoration: underline; text-underline-offset: .25em; }
harness-lab dl { display: grid; grid-template-columns: 7rem minmax(0, 1fr); gap: .4rem 1rem; margin: 1rem 0 0; line-height: 1.5; }
harness-lab dt { color: var(--muted); } harness-lab dd { margin: 0; }
harness-lab .hl-sliders { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem 2rem; }
harness-lab label { display: block; font-size: .9375rem; }
harness-lab input[type=range] { width: 100%; min-height: 2.75rem; margin: 0; }
harness-lab .hl-bar { margin-top: .9rem; }
harness-lab .hl-top { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .1rem 1rem; margin-bottom: .3rem; font-size: .9375rem; }
harness-lab .hl-track { position: relative; height: 1.1rem; border: 1px solid var(--control); border-radius: 4px; background: var(--bg); overflow: hidden; }
harness-lab .hl-fill { position: absolute; inset: 0 auto 0 0; background: var(--muted); opacity: .55; }
harness-lab .hl-mark { position: absolute; top: 0; bottom: 0; width: 3px; margin-left: -1px; background: var(--text); }
harness-lab .bad { color: var(--bad); } harness-lab .ok { color: var(--ok); }
@container (max-width: 560px) { harness-lab .hl-sliders, harness-lab dl { grid-template-columns: minmax(0, 1fr); } harness-lab dl { gap: 0; } harness-lab dd { margin-bottom: .6rem; } }
.fb.hl-bad { stroke: var(--bad); }`;
if (!document.getElementById('harness-lab-css')) document.head.append(h('style', { id: 'harness-lab-css' }, CSS));

class HarnessLab extends HTMLElement {
  connectedCallback() {
    if (this.pick) return;
    this.pick = { name: 'OpenCode', window: 200000, used: 60000 };
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.buttons = NAMES.map((name) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.pick.name = name; this.changed(); } }, name);
      b.dataset.name = name;
      return b;
    });
    const slider = (key, text, min, max, step) => {
      const out = h('strong');
      const field = h('input', { type: 'range', min, max, step, value: this.pick[key], oninput: () => { this.pick[key] = Number(field.value); this.changed(); } });
      return { field, out, el: h('label', {}, text, ' ', out, field) };
    };
    this.windowSlider = slider('window', 'Context window:', 32000, 400000, 4000);
    this.usedSlider = slider('used', 'History so far:', 0, 400000, 2000);
    this.facts = h('dl');
    this.bars = h('div');
    this.append(
      h('section', { 'aria-label': 'Harness' },
        h('div', { class: 'hl-row', role: 'group', 'aria-label': 'Harness' }, ...this.buttons), this.facts),
      h('section', { 'aria-label': 'Context' },
        h('div', { class: 'hl-sliders' }, this.windowSlider.el, this.usedSlider.el),
        this.bars,
        h('p', { class: 'hl-note', style: 'margin-top:.9rem' }, 'Default rules from each project’s source, applied to the window you chose. The upright line is where the history is shortened. For Aider, read the history as finished exchanges.')));
    this.draw();
  }

  get value() { return this.pick ? JSON.stringify(this.pick) : undefined; }

  changed() { this.draw(); this.dispatchEvent(new Event('input', { bubbles: true })); }

  draw() {
    const p = this.pick;
    if (p.used > p.window) p.used = p.window;
    this.usedSlider.field.max = p.window;
    this.usedSlider.field.value = p.used;
    this.windowSlider.out.textContent = `${num(p.window)} tokens`;
    this.usedSlider.out.textContent = `${num(p.used)} tokens`;
    this.buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.name === p.name)));
    this.facts.replaceChildren(...QUESTIONS.flatMap((q, i) => [h('dt', {}, q), h('dd', {}, FACTS[p.name][i])]));
    this.bars.replaceChildren(...NAMES.map((name) => {
      const at = compactAt(name, p.window);
      const due = p.used >= at;
      return h('div', { class: 'hl-bar' },
        h('div', { class: 'hl-top' }, h('span', {}, name), h('span', { class: due ? 'bad' : 'ok' }, `${due ? 'shortened' : 'whole'} · limit ${num(at)} (${Math.round((at / p.window) * 100)}%)`)),
        h('div', { class: 'hl-track', 'aria-hidden': 'true' },
          h('div', { class: 'hl-fill', style: `width:${(p.used / p.window) * 100}%` }), h('div', { class: 'hl-mark', style: `left:${(at / p.window) * 100}%` })));
    }));
  }
}

/* ---------- flow: harness-turns ---------- */

const BLOCK = (old) => `SEARCH ${old}\nREPLACE with the fix`;
const tool = (names) => [
  ['run the test', `${names.shell}\ntest_pages.py`, 'FAILED: 3, not 2', { calls: [names.shell] }],
  ['look at the file', `${names.read}\npages.py`, 'the source', { calls: [names.read] }],
  ['change it', `${names.edit}\npages.py`, 'done', { calls: [names.edit] }],
  ['run the test', `${names.shell}\ntest_pages.py`, 'ok', { calls: [names.shell] }],
  ['a sentence', '"Fixed. The test passes."', 'nothing to run', { calls: [] }],
];
// Each turn: what the model does, what it writes, what comes back, and what the stop rule reads.
export const SCRIPTS = {
  'Gemini CLI': tool({ shell: 'run_shell_command', read: 'read_file', edit: 'replace' }),
  OpenCode: tool({ shell: 'shell', read: 'read', edit: 'edit' }),
  'mini-SWE-agent': [
    ['run the test', 'bash\npython3 test_pages.py', 'FAILED: 3, not 2', { output: 'FAILED: 3, not 2', code: 1 }],
    ['look at the file', 'bash\ncat pages.py', 'the source', { output: 'def pages(total, size):', code: 0 }],
    ['change it', 'bash\nsed -i … pages.py', '(no output)', { output: '', code: 0 }],
    ['run the test', 'bash\npython3 test_pages.py', 'ok', { output: 'ok', code: 0 }],
    ['say the stop word', 'bash\necho COMPLETE_TASK_…', 'COMPLETE_TASK_…', { output: `${SENTINEL}\n`, code: 0 }],
  ],
  Aider: [
    ['an edit as text', BLOCK('size+1'), 'failed to match', { error: 'failed to match', reflections: 0 }],
    ['the edit again', BLOCK('size + 1'), 'applied', { error: null, reflections: 1 }],
  ],
};
const RULE = {
  'Gemini CLI': 'any tool call?', OpenCode: 'any tool call?', 'mini-SWE-agent': 'stop word on line 1?', Aider: 'did anything fail?',
};

function harnessTurns(input) {
  const { name } = input ? JSON.parse(input) : { name: 'OpenCode' };
  const turns = SCRIPTS[name];
  const scene = (i) => (layer, api) => {
    const [does, writes, back, facts] = turns[i];
    const stop = shouldStop(name, facts);
    const bad = /FAILED|failed/.test(back);
    const n = api.narrow;
    api.text('head', 14, 24, `${name}, request ${i + 1}`, { muted: true });
    const at = n ? [[14, 44], [14, 146], [14, 248]] : [[14, 60], [262, 60], [510, 60]];
    const [w, high] = n ? [332, 68] : [196, 84];
    api.box('model', ...at[0], w, high, writes, { sub: `model: ${does}`, k: 'reply', on: true, mono: true, size: 12 });
    api.box('code', ...at[1], w, high, back, { sub: 'what came back', k: 'back', cls: bad ? 'hl-bad' : '', size: 14 });
    api.box('rule', ...at[2], w, high, stop ? 'stop' : 'go on', { sub: RULE[name], k: 'rule', on: stop });
    if (n) { api.arrow('a1', 180, 114, 180, 143, {}); api.arrow('a2', 180, 216, 180, 245, {}); } else { api.arrow('a1', 212, 102, 259, 102, {}); api.arrow('a2', 460, 102, 507, 102, {}); }
    turns.forEach((_, j) => api.box(`d${j}`, 14 + j * 40, n ? 336 : 178, 32, 26, String(j + 1), { k: null, dim: j > i, on: j === i, size: 13 }));
  };
  const last = turns.length - 1;
  return {
    height: 220,
    steps: turns.map(([does, writes, back, facts], i) => {
      const stop = shouldStop(name, facts);
      const step = {
        caption: `Request ${i + 1}: ${does}. ${stop ? 'The loop ends.' : 'The loop goes on.'}`,
        why: i === 0 ? 'The replies are our script. No model runs.' : '',
        data: { reply: writes, back, rule: `${RULE[name]} ${stop ? 'Stop.' : 'Go on.'}` },
        render: scene(i),
      };
      if (i === last) step.ask = { q: `The model's next move: ${does}. Does the loop end now?`, choices: ['Yes', 'No'], accept: 'Yes', reveal: `Yes. ${name} ends when ${FACTS[name][0]}.` };
      return step;
    }),
  };
}

if (!customElements.get('harness-lab')) customElements.define('harness-lab', HarnessLab);
window.LA.flows.register('harness-turns', harnessTurns);
