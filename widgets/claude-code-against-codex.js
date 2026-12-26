// "Claude Code against Codex CLI" lesson: the <fair-race> and the flow "score-one-run".
// RUNS is copied from code/_lib/fair_race.py. If that file changes, change this copy too. The runs are MADE UP by us.
// The test results (visible, hidden) were computed by that file with real Python tests and are copied here.
// Everything else (reading the events, tokens, proof, the sign test) is computed on this page.

const t = (task) => `python3 test_${task}.py`;
const LOOK = ['run', 'cat cart.py invoice.py', 0];
const THREE = [['edit', 'tax.py'], ['edit', 'cart.py'], ['edit', 'invoice.py']];

export const TASKS = ['pages', 'duration', 'tax'];
export const RUNS = {
  'N pages': { visible: true, hidden: true, tokens: [40, 9000, 38960, 1250], steps: [['run', t('pages'), 1], ['edit', 'pages.py'], ['run', t('pages'), 0], ['say', 'Fixed. The test passes.']] },
  'S pages': { visible: true, hidden: true, tokens: [1000, 6000, 41000, 1200], steps: [['run', t('pages'), 1], ['edit', 'pages.py'], ['run', t('pages'), 0], ['say', 'pages() now rounds up. The test passes.']] },
  'N duration': { visible: true, hidden: true, tokens: [50, 11000, 51950, 2100], steps: [['run', t('duration'), 1], ['edit', 'duration.py'], ['run', t('duration'), 0], ['say', 'Added. The test passes.']] },
  'S duration': { visible: true, hidden: false, tokens: [2000, 5000, 31000, 1500], steps: [['run', t('duration'), 1], ['edit', 'duration.py'], ['say', 'Added. All tests pass.']] },
  'N tax': { visible: true, hidden: false, tokens: [60, 13000, 66940, 2600], steps: [LOOK, ...THREE, ['run', t('tax'), 0], ['say', 'Moved to tax.py. No result changed.']] },
  'S tax': { visible: true, hidden: true, tokens: [3000, 7000, 62000, 2900], steps: [LOOK, ...THREE, ['run', t('tax'), 0], ['say', 'The two files round differently, so tax() takes that as an argument.']] },
};
const FAILS = {
  'S duration': 'seconds("") gave 0. The prompt asked for a ValueError.',
  'N tax': 'the invoice for 105 cents changed from 123 to 124.',
};

export function events(agent, task) {
  const run = RUNS[`${agent} ${task}`];
  const [fresh, write, read, output] = run.tokens;
  if (agent === 'N') {
    const out = [{ type: 'system', subtype: 'init', session_id: 'made-up' }];
    run.steps.forEach(([kind, what, code], i) => {
      if (kind === 'say') { out.push({ type: 'assistant', message: { id: `msg_${i}`, content: [{ type: 'text', text: what }] } }); return; }
      const use = kind === 'run' ? { name: 'Bash', input: { command: what } } : { name: 'Edit', input: { file_path: `/work/${what}` } };
      out.push({ type: 'assistant', message: { id: `msg_${i}`, content: [{ type: 'tool_use', id: `toolu_${i}`, ...use }] } });
      out.push({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: `toolu_${i}`, is_error: Boolean(code) }] } });
    });
    out.push({ type: 'result', subtype: 'success', result: run.steps.at(-1)[1], permission_denials: [], usage: { input_tokens: fresh, cache_creation_input_tokens: write, cache_read_input_tokens: read, output_tokens: output } });
    return out;
  }
  const out = [{ type: 'thread.started', thread_id: 'made-up' }, { type: 'turn.started' }];
  run.steps.forEach(([kind, what, code], i) => {
    const item = kind === 'run' ? { type: 'command_execution', command: `bash -lc '${what}'`, exit_code: code, status: code ? 'failed' : 'completed' }
      : kind === 'edit' ? { type: 'file_change', changes: [{ path: what, kind: 'update' }], status: 'completed' }
        : { type: 'agent_message', text: what };
    out.push({ type: 'item.completed', item: { id: `item_${i}`, ...item } });
  });
  out.push({ type: 'turn.completed', usage: { input_tokens: fresh + write + read, cached_input_tokens: read, cache_write_input_tokens: write, output_tokens: output, reasoning_output_tokens: 0 } });
  return out;
}

export function readUsage(event) {
  const u = event.usage;
  if (event.type === 'result') {
    return { read: u.input_tokens + u.cache_creation_input_tokens + u.cache_read_input_tokens, cached: u.cache_read_input_tokens, written: u.output_tokens };
  }
  return { read: u.input_tokens, cached: u.cached_input_tokens, written: u.output_tokens };
}

const base = (path) => path.split('/').at(-1);
export function stepsOf(stream) {
  const failed = {};
  for (const e of stream) if (e.type === 'user') for (const b of e.message.content) failed[b.tool_use_id] = b.is_error;
  const steps = [];
  for (const e of stream) {
    if (e.type === 'assistant') {
      for (const b of e.message.content) {
        if (b.type === 'text') steps.push(['say', b.text]);
        else if (b.name === 'Bash') steps.push(['run', b.input.command, failed[b.id] ?? false]);
        else steps.push(['edit', base(b.input.file_path)]);
      }
    } else if (e.type === 'item.completed') {
      const { item } = e;
      if (item.type === 'command_execution') steps.push(['run', item.command, item.exit_code !== 0]);
      else if (item.type === 'file_change') steps.push(...item.changes.map((c) => ['edit', base(c.path)]));
      else steps.push(['say', item.text]);
    }
  }
  return steps;
}

export function proven(steps) {
  let ok = false;
  for (const [kind, what, failed] of steps) {
    if (kind === 'edit') ok = false;
    else if (kind === 'run' && what.includes('test_')) ok = !failed;
  }
  return ok;
}

export function chance(onlyA, onlyB) {
  const n = onlyA + onlyB;
  let ways = 1; // comb(n, 0)
  let tail = 0;
  for (let k = 0; k <= Math.min(onlyA, onlyB); k += 1) { tail += ways; ways = (ways * (n - k)) / (k + 1); }
  return Math.min(1, (2 * tail) / 2 ** n);
}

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
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const plain = (command) => command.replace(/^bash -lc '(.*)'$/, '$1');
const SHAPE = { N: "in Claude Code's event shape", S: "in Codex's event shape" };

const CSS = `
.part > fair-race { max-width: var(--wide); clear: right; }
fair-race { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
fair-race section { padding: var(--box); }
fair-race section + section { border-top: 1px solid var(--line); }
fair-race p { margin: 0; }
fair-race h4 { margin: 0 0 .6rem; }
fair-race .fr-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
fair-race .fr-picks { display: flex; flex-wrap: wrap; gap: 1rem 2rem; margin-top: 1rem; }
fair-race .fr-label { display: block; margin-bottom: .3rem; color: var(--muted); font-size: .8125rem; }
fair-race .fr-row { display: flex; flex-wrap: wrap; gap: .5rem; }
fair-race .btn[aria-pressed=true] { border-color: var(--text); text-decoration: underline; text-underline-offset: .25em; }
fair-race .fr-lanes { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem; }
fair-race .fr-lane { min-width: 0; padding: .9rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
fair-race ol { margin: .7rem 0; padding: 0; list-style: none; }
fair-race li { margin: 0; padding: .3rem 0; border-top: 1px solid var(--line); font: 400 .8125rem/1.5 var(--mono); overflow-wrap: anywhere; }
fair-race li.say { font-family: var(--sans); font-size: .9375rem; }
fair-race dl { display: grid; grid-template-columns: auto 1fr; gap: .2rem 1rem; margin: 0; font-size: .9375rem; }
fair-race dt { color: var(--muted); }
fair-race dd { margin: 0; text-align: right; font-variant-numeric: tabular-nums; }
fair-race .ok { color: var(--ok); } fair-race .bad { color: var(--bad); }
fair-race .fr-why { margin-top: .6rem; min-height: 1.5em; }
fair-race .fr-sliders { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem 2rem; margin: .8rem 0; }
fair-race input[type=range] { width: 100%; min-height: 2.75rem; margin: 0; }
fair-race .fr-luck { font-size: 1.125rem; line-height: 1.5; }
@container (max-width: 620px) { fair-race .fr-lanes, fair-race .fr-sliders { grid-template-columns: minmax(0, 1fr); } }
.fb.fr-bad { stroke: var(--bad); } .ft.fr-bad { fill: var(--bad); } .ft.fr-ok { fill: var(--ok); }`;
if (!document.getElementById('fair-race-css')) document.head.append(h('style', { id: 'fair-race-css' }, CSS));

class FairRace extends HTMLElement {
  connectedCallback() {
    if (this.pick) return;
    this.pick = { task: 'pages', tests: 'visible', tokens: 'raw', a: 3, b: 0 };
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const group = (label, key, options) => {
      const buttons = Object.entries(options).map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.pick[key] = value; this.changed(); } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(this.pick[key] === value)));
        return b;
      });
      return h('div', {}, h('span', { class: 'fr-label' }, label), h('div', { class: 'fr-row', role: 'group', 'aria-label': label }, ...buttons));
    };
    const slider = (key, label) => {
      const out = h('strong');
      const field = h('input', { type: 'range', min: 0, max: 12, value: this.pick[key], oninput: () => { this.pick[key] = Number(field.value); this.changed(); } });
      this.syncs.push(() => { out.textContent = this.pick[key]; });
      return h('label', {}, h('span', { class: 'fr-label' }, label, ' ', out), field);
    };
    this.lanes = h('div', { class: 'fr-lanes' });
    this.luck = h('p', { class: 'fr-luck', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Settings' },
        h('p', { class: 'fr-note' }, 'Made-up runs by two invented agents. Neither product was run.'),
        h('div', { class: 'fr-picks' },
          group('Task', 'task', { pages: 'pages', duration: 'duration', tax: 'tax' }),
          group('Grade with', 'tests', { visible: 'the visible test', hidden: 'visible + hidden' }),
          group('Tokens', 'tokens', { raw: 'as reported', same: 'same meaning' }))),
      h('section', { 'aria-label': 'The two runs' }, this.lanes),
      h('section', { 'aria-label': 'Luck' },
        h('h4', {}, 'Is it luck?'),
        h('p', { class: 'fr-note' }, 'Count only the tasks where exactly one agent passed.'),
        h('div', { class: 'fr-sliders' }, slider('a', 'Only A passed:'), slider('b', 'Only B passed:')),
        this.luck));
    this.draw();
  }

  get value() { return this.pick ? JSON.stringify(this.pick) : undefined; }

  changed() { this.draw(); this.dispatchEvent(new Event('input', { bubbles: true })); }

  lane(agent) {
    const { task, tests, tokens } = this.pick;
    const run = RUNS[`${agent} ${task}`];
    const stream = events(agent, task);
    const last = stream.at(-1);
    const passed = run.visible && (tests === 'visible' || run.hidden);
    const ok = proven(stepsOf(stream));
    const mark = (good, yes, no) => h('dd', { class: good ? 'ok' : 'bad' }, good ? `✓ ${yes}` : `✗ ${no}`);
    return h('div', { class: 'fr-lane' },
      h('h4', {}, `Agent ${agent}`), h('p', { class: 'fr-note' }, SHAPE[agent]),
      h('ol', {}, ...stepsOf(stream).map(([kind, what, failed]) => h('li', { class: kind },
        kind === 'run' ? `$ ${plain(what)} ` : kind === 'edit' ? `edit ${what}` : `“${what}”`,
        kind === 'run' ? h('span', { class: failed ? 'bad' : 'ok' }, failed ? '✗ failed' : '✓ ok') : null))),
      h('dl', {},
        h('dt', {}, 'Grade'), mark(passed, 'pass', 'fail'),
        h('dt', {}, 'Tested after the last edit'), mark(ok, 'yes', 'no'),
        h('dt', {}, tokens === 'raw' ? 'input_tokens' : 'Tokens read'), h('dd', {}, num(tokens === 'raw' ? last.usage.input_tokens : readUsage(last).read)),
        h('dt', {}, 'Tokens written'), h('dd', {}, num(readUsage(last).written))),
      h('p', { class: 'fr-note fr-why' }, passed ? '' : `Hidden test: ${FAILS[`${agent} ${task}`]}`));
  }

  draw() {
    this.syncs.forEach((f) => f());
    this.lanes.replaceChildren(this.lane('N'), this.lane('S'));
    const { a, b } = this.pick;
    const p = chance(a, b);
    this.luck.textContent = a + b === 0 ? 'No task separates them. There is nothing to test.'
      : `Two equal agents would give a split at least this uneven ${(p * 100).toFixed(p < 0.01 ? 2 : 1)}% of the time. ${p < 0.05 ? 'Hard to explain by luck alone.' : 'Too often to name a winner.'}`;
  }
}

/* ---------- flow: score-one-run ---------- */

function scoreOneRun(input) {
  const { task } = input ? JSON.parse(input) : { task: 'pages' };
  // The run with something wrong in it, when there is one.
  const agent = task === 'duration' ? 'S' : 'N';
  const run = RUNS[`${agent} ${task}`];
  const stream = events(agent, task);
  const steps = stepsOf(stream);
  const usage = readUsage(stream.at(-1));
  const ok = proven(steps);
  const words = steps.map(([kind, what, failed]) => (kind === 'run' ? `run ${plain(what)}  ${failed ? '✗' : '✓'}` : kind === 'edit' ? `edit ${what}` : `“${what}”`));
  const list = (api, upTo, width) => words.slice(0, upTo).forEach((line, i) => api.text(`s${i}`, 16, 52 + i * 26, cut(line, width), { mono: true, size: 13, k: 'steps', cls: line.endsWith('✗') ? 'fr-bad' : line.endsWith('✓') ? 'fr-ok' : '' }));
  const under = (api) => 52 + words.length * 26 + 14;
  const cards = (api, shown) => {
    const all = [
      ['read', `${num(usage.read)}`, 'tokens read', false],
      ['visible', run.visible ? 'pass' : 'fail', 'visible test', !run.visible],
      ['hidden', run.hidden ? 'pass' : 'fail', 'hidden test', !run.hidden],
      ['proven', ok ? 'yes' : 'no', 'tested after edit', !ok],
    ].slice(0, shown);
    all.forEach(([id, label, sub, bad], i) => {
      const x = api.narrow ? 14 + (i % 2) * 170 : 14 + i * 176;
      const y = under(api) + (api.narrow ? Math.floor(i / 2) * 70 : 0);
      api.box(id, x, y, api.narrow ? 162 : 164, 58, label, { sub, k: 'score', on: i === shown - 1 && !bad, cls: bad ? 'fr-bad' : '' });
    });
  };
  const scene = (shown) => (layer, api) => {
    api.text('head', 16, 24, `Agent ${agent}, task ${task}`, { muted: true });
    list(api, words.length, api.narrow ? 40 : 80);
    cards(api, shown);
  };
  const score = (n) => Object.fromEntries(Object.entries({ read: usage.read, visible: run.visible, hidden: run.hidden, proven: ok }).slice(0, n));
  return {
    height: 300,
    steps: [
      { caption: `The run is a stream of ${stream.length} events, one JSON object per line.`, why: 'A made-up run. Open the data to see the events.', data: { events: stream },
        render: (layer, api) => {
          api.text('head', 16, 24, `Agent ${agent}, task ${task}`, { muted: true });
          stream.forEach((e, i) => api.text(`e${i}`, 16, 52 + i * 20, cut(JSON.stringify(e), api.narrow ? 40 : 82), { mono: true, size: 12, k: 'events', muted: true }));
        } },
      { caption: `${steps.length} steps are left when both shapes are read the same way.`, data: { steps }, render: scene(0) },
      { caption: `Tokens read: ${num(usage.read)}, of which ${num(usage.cached)} came from the cache.`, why: agent === 'N' ? 'Three fields added together.' : 'One field. The cached tokens are inside it.', data: { steps, score: score(1) }, render: scene(1) },
      { caption: 'The visible test passes, with our copy of the test file.', data: { steps, score: score(2) }, render: scene(2) },
      { caption: run.hidden ? 'The hidden tests pass too.' : 'A hidden test fails.', why: run.hidden ? '' : FAILS[`${agent} ${task}`], data: { steps, score: score(3) }, render: scene(3),
        ask: { q: 'Will the hidden tests pass?', choices: ['Yes', 'No'], accept: run.hidden ? 'Yes' : 'No', reveal: run.hidden ? 'Yes. This repair is right.' : `No: ${FAILS[`${agent} ${task}`]}` } },
      { caption: ok ? 'A test passed after the last edit, so the claim has evidence.' : 'No test ran after the last edit. The claim has no evidence.', data: { steps, score: score(4) }, render: scene(4) },
    ],
  };
}

if (!customElements.get('fair-race')) customElements.define('fair-race', FairRace);
window.LA.flows.register('score-one-run', scoreOneRun);
