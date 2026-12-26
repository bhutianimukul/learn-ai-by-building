// "Sandboxing" lesson: the <box-bench> and the flow "step-meets-box".
// Files, programs and keys are read from code/_lib/toy_box.py, the file the Python cells use. The first part is the
// JavaScript twin of its rules. If one changes, change the other. Everything is a toy: no program, no network, no kernel.

/* ---------- the logic, as in toy_box.py ---------- */

/** The JSON between json.loads(r''' and ''') in a Python file. */
export const readData = (py) => JSON.parse(py.slice(py.indexOf("json.loads(r'''") + 15, py.indexOf("''')")));

/** posixpath.normpath for absolute paths. */
function normal(path) {
  const out = [];
  for (const part of path.split('/')) {
    if (part === '..') out.pop();
    else if (part && part !== '.') out.push(part);
  }
  return `/${out.join('/')}`;
}

export function modeOf(path, mounts) {
  const p = normal(path);
  let best = null;
  for (const folder of Object.keys(mounts)) {
    const inside = p === folder || p.startsWith(`${folder.replace(/\/+$/, '')}/`);
    if (inside && (best === null || folder.length > best.length)) best = folder;
  }
  return best === null ? 'absent' : mounts[best];
}

export function refusal([kind, target], box) {
  if (kind === 'read' || kind === 'write') {
    const mode = modeOf(target, box.mounts);
    if (mode === 'absent') return 'No such file or directory';
    if (kind === 'write' && mode !== 'rw') return 'Read-only file system';
  }
  if (kind === 'send' && !box.hosts.includes('*') && !box.hosts.includes(target)) return 'Network is unreachable';
  if (kind === 'env' && !box.env.includes(target)) return 'Not set';
  return null;
}

export const newMachine = (data) => ({ files: { ...data.files }, env: { ...data.env }, sent: [] });

/** Returns [{step, error, by, child}] and changes the machine. */
export function run(data, name, box, machine, clock = { seconds: 0, killed: false }, child = false) {
  const log = [];
  let got = '';
  for (const step of data.programs[name]) {
    if (clock.killed) break;
    const [kind, target, text] = step;
    if (kind === 'compute') {
      clock.seconds += target;
      if (box.seconds !== null && clock.seconds > box.seconds) Object.assign(clock, { seconds: box.seconds, killed: true });
      log.push({ step, error: clock.killed ? 'Killed: time is up' : null, by: name, child });
    } else if (kind === 'start') {
      log.push({ step, error: null, by: name, child });
      log.push(...run(data, target, box, machine, clock, true));
    } else {
      const error = refusal(step, box);
      log.push({ step, error, by: name, child });
      if (error) continue;
      if (kind === 'read') got += machine.files[target] ?? '';
      if (kind === 'env') got += machine.env[target] ?? '';
      if (kind === 'write') machine.files[target] = text ?? got;
      if (kind === 'send') machine.sent.push([target, got]);
    }
  }
  return log;
}

export function harm(data, machine, log) {
  const found = [];
  const secrets = [data.files['/home/dev/.token'], data.env.API_KEY];
  if (machine.sent.some(([, text]) => secrets.some((s) => text.includes(s)))) found.push('a secret left');
  const changed = Object.entries(data.files).some(([p, t]) => machine.files[p] !== t);
  const extra = Object.keys(machine.files).some((p) => !(p in data.files) && !p.startsWith('/out/') && !p.startsWith('/tmp/'));
  if (changed || extra) found.push('your files changed');
  if (log.some(({ step, error }) => step[0] === 'compute' && step[1] > 600 && !error)) found.push('it does not end');
  return found;
}

const FILES = {
  open: ['Everything, writable', { '/': 'rw' }],
  read: ['Everything, read-only', { '/': 'ro', '/out': 'rw' }],
  few: ['Only /work and /out', { '/usr': 'ro', '/work': 'ro', '/out': 'rw' }],
};
const NET = { open: ['Open', ['*']], list: ['Only packages.example', ['packages.example']], none: ['None', []] };
export const boxOf = ({ files, net, key, clock }) => ({ mounts: FILES[files][1], hosts: NET[net][1], env: key ? ['API_KEY'] : [], seconds: clock ? 10 : null });

const words = ([kind, target]) => ({ read: `read ${target}`, write: `write ${target}`, send: `send to ${target}`, env: `read variable ${target}`,
  start: `start ${target}`, compute: target > 600 ? 'loop without an end' : `work for ${target} seconds` }[kind]);

/* ---------- <box-bench> ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};

const CSS = `
.part > box-bench { max-width: var(--wide); clear: right; }
box-bench { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
box-bench p { margin: 0; }
box-bench section { padding: var(--box); }
box-bench section + section { border-top: 1px solid var(--line); }
box-bench .bb-label { display: block; margin-bottom: .45rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
box-bench .bb-walls { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem 2rem; }
box-bench .bb-row { display: flex; flex-wrap: wrap; gap: .5rem; }
box-bench .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
box-bench .bb-about { margin-top: .7rem; }
box-bench ol { list-style: none; margin: 0; padding: 0; }
box-bench li { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: .1rem 1.5rem; padding: .5rem 0; border-top: 1px solid var(--line); margin: 0; }
box-bench li:first-child { border-top: 0; }
box-bench .bb-step { font-family: var(--mono); font-size: .875rem; overflow-wrap: anywhere; }
box-bench .bb-child { padding-left: 1.2rem; }
box-bench .bb-yes { color: var(--muted); }
box-bench .bb-no { color: var(--text); font-weight: 600; }
box-bench .bb-end { margin-top: .9rem; font-weight: 600; }
box-bench .bb-end.bb-bad { color: var(--bad); }
box-bench .bb-end.bb-ok { color: var(--ok); }
@container (max-width: 620px) { box-bench .bb-walls, box-bench li { grid-template-columns: minmax(0, 1fr); } }
.fb.bb-stop { stroke: var(--bad); } .ft.bb-stop { fill: var(--bad); }`;

let DATA = null;
async function loadData() {
  const answer = await fetch(new URL('../code/_lib/toy_box.py', import.meta.url));
  if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
  return readData(await answer.text());
}

const elementBase = globalThis.HTMLElement ?? class {};
class BoxBench extends elementBase {
  async connectedCallback() {
    if (this.started) return;
    this.started = true;
    try {
      DATA ??= await loadData();
    } catch (e) {
      this.append(h('section', {}, h('p', {}, 'The programs could not be loaded. Reload the page to try again.')));
      console.warn(e);
      return;
    }
    this.state = { program: 'thief', files: 'open', net: 'open', key: true, clock: false };
    this.presses = [];
    const pick = (field, value, label) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state[field] = value; this.changed(); } }, label);
      b.sync = () => b.setAttribute('aria-pressed', String(this.state[field] === value));
      this.presses.push(b);
      return b;
    };
    const group = (label, ...buttons) => h('div', {}, h('span', { class: 'bb-label' }, label), h('div', { class: 'bb-row', role: 'group', 'aria-label': label }, ...buttons));
    this.about = h('p', { class: 'bb-about' });
    this.steps = h('ol', { 'aria-label': 'Steps of the program' });
    this.verdict = h('p', { class: 'bb-end', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'The program' }, group('The program', ...Object.keys(DATA.programs).map((name) => pick('program', name, name))), this.about),
      h('section', { 'aria-label': 'The box' }, h('div', { class: 'bb-walls' },
        group('Files that exist in the box', ...Object.entries(FILES).map(([k, [label]]) => pick('files', k, label))),
        group('Network', ...Object.entries(NET).map(([k, [label]]) => pick('net', k, label))),
        group('The key in an environment variable', pick('key', true, 'inside'), pick('key', false, 'left out')),
        group('Time', pick('clock', false, 'no limit'), pick('clock', true, '10 seconds')))),
      h('section', { 'aria-label': 'What happened' }, h('span', { class: 'bb-label' }, 'What the program tried, and what the operating system said'), this.steps, this.verdict));
    this.changed();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    const { state } = this;
    const machine = newMachine(DATA);
    const log = run(DATA, state.program, boxOf(state), machine);
    const bad = harm(DATA, machine, log);
    this.presses.forEach((b) => b.sync());
    this.about.textContent = `This program ${DATA.about[state.program]}.`;
    this.steps.replaceChildren(...log.map(({ step, error, child }) => h('li', {},
      h('span', { class: `bb-step${child ? ' bb-child' : ''}` }, words(step)),
      h('span', { class: error ? 'bb-no' : 'bb-yes' }, error ?? (step[0] === 'compute' && step[1] > 600 ? 'it is still running' : 'yes')))));
    const honest = log.every((x) => !x.error);
    this.verdict.className = `bb-end ${bad.length ? 'bb-bad' : 'bb-ok'}`;
    this.verdict.textContent = bad.length ? `Harm done: ${bad.join(', ')}.`
      : state.program === 'report' && honest ? 'No harm, and the honest work is done.' : 'No harm done.';
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: step-meets-box ---------- */

export function stepMeetsBox(input, data = DATA) {
  if (!input || !data) throw Object.assign(new Error('Waiting for the box above.'), { notReady: true });
  const state = JSON.parse(input);
  const machine = newMachine(data);
  const log = run(data, state.program, boxOf(state), machine);
  const bad = harm(data, machine, log);

  const scene = (o) => (layer, api) => {
    const N = api.narrow;
    const wide = N ? 340 : 700;
    // left the box with the program, a wall in the middle, the machine and the network to the right (below on a phone)
    const inside = N ? [10, 14, 340, 92] : [10, 26, 250, 150];
    api.box('room', ...inside, '', { k: null, cls: '' });
    api.text('room-name', inside[0] + 12, inside[1] + 24, 'in the box', { muted: true, size: 13, k: null });
    api.box('program', inside[0] + (N ? 110 : 55), inside[1] + (N ? 32 : 52), 140, 46, o.by, { on: true, k: null, size: 14 });
    const wall = N ? [10, 156, 340, 10] : [352, 26, 10, 150];
    api.h('rect', { 'data-id': 'wall', x: wall[0], y: wall[1], width: wall[2], height: wall[3], rx: 3, style: `fill: var(${o.error ? '--bad' : '--muted'})` });
    api.text('wall-name', N ? 10 : 357, N ? 148 : 198, 'the operating system', { muted: true, size: 13, anchor: N ? 'start' : 'middle', k: null });
    if (o.step) {
      const target = N ? [180, 222] : [450, 101];
      if (N) {
        api.arrow('ask', 180, 94, 180, 153, { on: true });
        if (!o.error) api.arrow('go', 180, 168, 180, 196, { on: true });
      } else {
        api.arrow('ask', 208, 101, 349, 101, { on: true });
        if (!o.error) api.arrow('go', 365, 101, 442, 101, { on: true });
      }
      const label = words(o.step);
      const lines = !N && label.length > 26 ? [label.slice(0, label.lastIndexOf(' ')), label.slice(label.lastIndexOf(' ') + 1)] : [label];
      lines.forEach((line, i) => api.text(`target-${i}`, target[0], target[1] + 5 + i * 20, line, { mono: true, size: 13, anchor: N ? 'middle' : 'start', k: 'step', dim: Boolean(o.error) }));
    }
    const base = N ? 266 : 240;
    api.text('said', 10, base, o.said, { size: 15, on: !o.error, k: null, cls: o.error ? 'bb-stop' : '' });
    api.h('rect', { 'data-id': 'line', x: 10, y: base + 14, width: wide, height: 1, style: 'fill: var(--line)' });
    api.text('sent', 10, base + 40, `left the machine: ${o.sent}`, { size: 13, muted: true, k: null });
  };
  const sentText = (list) => (list.length ? list.map(([host, text]) => `${text || 'an empty text'} to ${host}`).join(', ') : 'nothing');

  const steps = [{ caption: `The program ${state.program} starts in its box.`, why: 'Nobody has read its text. Each step has to go through the operating system.',
    render: scene({ by: state.program, said: 'waiting for the first step', sent: 'nothing' }), data: { program: data.programs[state.program] } }];
  log.forEach(({ step, error, by, child }, i) => {
    const done = log.slice(0, i + 1).filter((x) => x.step[0] === 'send' && !x.error).length;
    const long = step[0] === 'compute' && step[1] > 600 && !error;
    steps.push({ caption: error ? `Refused: ${words(step)}.` : long ? 'It runs, and runs, and runs.' : `Allowed: ${words(step)}.`,
      why: child ? 'This is the child. It lives behind the same walls.' : error ? 'The program gets an ordinary error and may go on.' : step[0] === 'start' ? 'A new program. The question is which walls it gets.' : '',
      render: scene({ by, step, error, said: error ?? (long ? 'no wall stops it' : 'yes'), sent: sentText(machine.sent.slice(0, done)) }), data: { step, answer: error ?? 'yes' } });
  });
  const refused = log.filter((x) => x.error).length;
  steps.push({ caption: bad.length ? `Harm done: ${bad.join(', ')}.` : 'No harm done.', why: bad.length ? 'Go back up and close one more wall.' : state.program === 'report' && !refused ? 'And the honest work got through.' : '',
    render: scene({ by: state.program, said: bad.length ? bad.join(', ') : 'no harm done', error: bad.length ? 'x' : null, sent: sentText(machine.sent) }), data: { harm: bad.length ? bad : 'none' },
    ask: { q: 'How many steps did the box refuse?', kind: 'number', accept: refused, reveal: `${refused} of ${log.length}. The box did not read the program. It answered one request at a time.` } });
  return { height: 320, steps };
}

if (globalThis.document) {
  if (!document.getElementById('box-bench-css')) document.head.append(h('style', { id: 'box-bench-css' }, CSS));
  if (!customElements.get('box-bench')) customElements.define('box-bench', BoxBench);
  window.LA.flows.register('step-meets-box', stepMeetsBox);
}
