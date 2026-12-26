// "Hooks" lesson: the <hook-bench> and the flow "hook-points".
// The project, the requests and the texts are read from code/_lib/hooks.py, the file the Python cells use. The first part is
// the JavaScript twin of that file: the stand-in's list of requests, four hooks, and the two fixed points around a tool.
// No model runs here, and no command is ever run.

/* ---------- the logic, as in hooks.py ---------- */

/** The JSON between json.loads(r''' and ''') in a Python file. */
export const readData = (py) => JSON.parse(py.slice(py.indexOf("json.loads(r'''") + 15, py.indexOf("''')")));

/** posixpath.normpath: a/../b and ./b are both b. */
export function clean(path) {
  if (!path) return '.';
  const lead = path.startsWith('//') && !path.startsWith('///') ? '//' : path.startsWith('/') ? '/' : '';
  const out = [];
  for (const part of path.split('/')) {
    if (part === '' || part === '.') continue;
    if (part !== '..' || (!lead && !out.length) || out.at(-1) === '..') out.push(part);
    else if (out.length) out.pop();
  }
  return lead + out.join('/') || '.';
}
const size = (text) => [...text].length;

export const START = { protect: true, broken: false, onFailure: 'continue', hide: true, tidy: true, record: true, path: 'migrations/0041_orders_index.sql', pick: 3 };

/** The whole session. rounds: one entry per request, with what every station did. */
export function session(data, state) {
  const files = new Map(Object.entries(data.files));
  const [ran, audit, notes, rounds] = [[], [], [], []];
  const plan = data.script.map((s, i) => (i === 3 ? { ...s, input: { ...s.input, path: state.path } } : { ...s }));
  const guarded = (path) => path.startsWith(data.protected) && files.has(path);
  for (let i = 0; i < plan.length; i += 1) {
    const { name, input, if_refused: other } = plan[i];
    const round = { id: `toolu_${String(i + 1).padStart(2, '0')}`, name, input, before: [], after: [], ran: false, failed: false };
    const reasons = [];
    if (state.record) {
      audit.push(round.id);
      round.before.push({ hook: 'record', says: 'written down' });
    }
    if (state.protect && name === 'write_file') {
      const path = clean(input.path);
      if (state.broken) {
        notes.push("KeyError: 'file_path'");
        const stops = state.onFailure === 'block';
        if (stops) reasons.push(data.broken);
        round.before.push({ hook: 'protect', says: stops ? 'crashed: block' : 'crashed: go on', bad: true });
      } else if (guarded(path)) {
        reasons.push(path + data.why);
        round.before.push({ hook: 'protect', says: 'block', bad: true });
      } else round.before.push({ hook: 'protect', says: 'fine' });
    }
    if (reasons.length) {
      round.failed = true;
      round.text = data.refused + reasons.join(' ');
    } else {
      round.ran = true;
      ran.push(round.id);
      let text;
      if (name === 'read_file') text = files.get(clean(input.path));
      else if (name === 'write_file') {
        files.set(clean(input.path), input.text);
        text = `Wrote ${size(input.text)} characters to ${input.path}.`;
      } else text = input.command === data.tests_command ? data.tests : '(recorded, no shell was started)';
      round.raw = text;
      if (state.hide && name === 'read_file') {
        const hidden = text.replace(/token=\S+/g, data.hidden);
        round.after.push({ hook: 'hide_tokens', says: hidden === text ? 'nothing to hide' : 'hid a token', did: hidden !== text });
        text = hidden;
      }
      if (state.tidy && name === 'write_file') {
        const path = clean(input.path);
        const lines = files.get(path).split('\n');
        if (lines.at(-1) === '') lines.pop();
        const neat = `${lines.map((l) => l.trimEnd()).join('\n')}\n`;
        const did = neat !== files.get(path);
        if (did) { files.set(path, neat); text += data.tidied; }
        round.after.push({ hook: 'tidy', says: did ? 'cleaned the file' : 'already clean', did });
      }
      round.text = text;
    }
    rounds.push(round);
    if (other && round.failed) plan.splice(i + 1, 0, other);
  }
  return { rounds, files: Object.fromEntries(files), ran: ran.length, audit: audit.length, notes };
}

/* ---------- <hook-bench> ---------- */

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
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const target = (r) => r.input.path ?? r.input.command;

const CSS = `
.part > hook-bench { max-width: var(--wide); clear: right; }
hook-bench { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
hook-bench :is(p, ol, ul) { margin: 0; }
hook-bench section { padding: var(--box); }
hook-bench section + section { border-top: 1px solid var(--line); }
hook-bench .hb-label { display: block; margin-bottom: .45rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
hook-bench .hb-sets { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1rem 2rem; }
hook-bench .hb-row { display: flex; flex-wrap: wrap; gap: .5rem; }
hook-bench .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
hook-bench input[type=text] { width: 100%; min-width: 0; font: 400 1rem/1.4 var(--mono); }
hook-bench .hb-list { display: grid; gap: .4rem; padding: 0; list-style: none; }
hook-bench .hb-list li { margin: 0; }
hook-bench .hb-list button { display: grid; grid-template-columns: minmax(0, 1fr) 12.5rem 5.5rem 11rem; gap: .2rem 1rem; align-items: baseline; width: 100%; min-height: 2.75rem; padding: .5rem .8rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--text); font: 400 .875rem/1.45 var(--sans); text-align: left; cursor: pointer; }
hook-bench .hb-list button[aria-pressed=true] { border-color: var(--accent); }
hook-bench .hb-what { font-family: var(--mono); font-size: .8125rem; overflow-wrap: anywhere; }
hook-bench .hb-soft { color: var(--muted); }
hook-bench .hb-reads { margin-top: 1rem; }
hook-bench pre { margin: 0; padding: .75rem .9rem; background: var(--bg); white-space: pre-wrap; overflow-wrap: anywhere; font-size: .8125rem; }
hook-bench .hb-end { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .75rem; }
hook-bench .hb-end > div { padding: .75rem .9rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
hook-bench .hb-end span { display: block; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
hook-bench .hb-end strong { display: block; font-size: 1rem; line-height: 1.5; }
hook-bench .ok { color: var(--ok); } hook-bench .bad { color: var(--bad); }
@container (max-width: 680px) {
  hook-bench .hb-sets, hook-bench .hb-end { grid-template-columns: minmax(0, 1fr); }
  hook-bench .hb-list button { grid-template-columns: minmax(0, 1fr); }
}
.fb.hb-stop { stroke: var(--bad); } .ft.hb-stop { fill: var(--bad); } .ft.hb-fine { fill: var(--ok); }`;

let DATA = null;
async function loadData() {
  const answer = await fetch(new URL('../code/_lib/hooks.py', import.meta.url));
  if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
  return readData(await answer.text());
}

const elementBase = globalThis.HTMLElement ?? class {};
class HookBench extends elementBase {
  async connectedCallback() {
    if (this.started) return;
    this.started = true;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    try {
      DATA ??= await loadData();
    } catch (e) {
      this.append(h('section', {}, h('p', {}, 'The session could not be loaded. Reload the page to try again.')));
      console.warn(e);
      return;
    }
    this.state = { ...START };
    this.presses = [];
    const press = (label, isOn, act) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { act(); this.changed(); } }, label);
      b.sync = () => b.setAttribute('aria-pressed', String(isOn()));
      this.presses.push(b);
      return b;
    };
    const flip = (field, label) => press(label, () => this.state[field], () => { this.state[field] = !this.state[field]; });
    const pick = (field, value, label) => press(label, () => this.state[field] === value, () => { this.state[field] = value; });
    const group = (label, ...buttons) => h('div', {}, h('span', { class: 'hb-label' }, label), h('div', { class: 'hb-row', role: 'group', 'aria-label': label }, ...buttons));
    this.path = h('input', { type: 'text', maxlength: 90, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': 'Path of request 4',
      oninput: () => { this.state.path = this.path.value; this.changed(); } });
    this.list = h('ol', { class: 'hb-list' });
    this.reads = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'What the model reads' });
    this.readsLabel = h('span', { class: 'hb-label' });
    this.ending = h('div', { class: 'hb-end', role: 'status' });
    this.append(
      h('section', { 'aria-label': 'The hooks' }, h('div', { class: 'hb-sets' },
        group('Before a tool', flip('record', 'record'), flip('protect', 'protect')),
        group('After a tool', flip('hide', 'hide_tokens'), flip('tidy', 'tidy')),
        group('The code of protect', pick('broken', false, 'works'), pick('broken', true, 'has a bug')),
        group('When a hook crashes', pick('onFailure', 'continue', 'go on'), pick('onFailure', 'block', 'block'))),
      h('label', { style: 'display:block;margin-top:1rem' }, h('span', { class: 'hb-label' }, 'Request 4 edits this file. You can change the path.'), this.path)),
      h('section', { 'aria-label': 'The session' }, h('span', { class: 'hb-label' }, 'The session: what the stand-in asked for, and what the hooks did. Press a request.'), this.list,
        h('div', { class: 'hb-reads' }, this.readsLabel, this.reads)),
      h('section', { 'aria-label': 'The end' }, h('span', { class: 'hb-label' }, 'When the session is over'), this.ending,
        h('button', { type: 'button', class: 'btn', style: 'margin-top:1rem', onclick: () => { this.state = { ...START }; this.path.value = START.path; this.changed(); } }, 'Reset')));
    this.path.value = this.state.path;
    this.changed();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    const { state } = this;
    const { rounds, files, ran, audit, notes } = session(DATA, state);
    state.pick = Math.min(state.pick, rounds.length - 1);
    this.presses.forEach((b) => b.sync());
    const refocus = this.list.contains(document.activeElement);
    const words = (list) => (list.length ? list.map((x) => `${x.hook}: ${x.says}`).join(' · ') : 'no hook');
    this.list.replaceChildren(...rounds.map((r, i) => h('li', {}, h('button', { type: 'button', 'aria-pressed': String(i === state.pick), onclick: () => { state.pick = i; this.changed(); } },
      h('span', { class: 'hb-what' }, `${i + 1}  ${r.name} ${target(r)}`),
      h('span', { class: r.before.some((x) => x.bad) ? 'bad' : 'hb-soft' }, words(r.before)),
      h('span', { class: r.ran ? 'ok' : 'bad' }, r.ran ? 'it ran' : 'not run'),
      h('span', { class: r.after.some((x) => x.did) ? '' : 'hb-soft' }, r.ran ? words(r.after) : '')))));
    if (refocus) this.list.querySelectorAll('button')[state.pick].focus();
    this.readsLabel.textContent = `What the model reads after request ${state.pick + 1}`;
    this.reads.textContent = rounds[state.pick].text ?? '';
    const safe = files['migrations/0041_orders_index.sql'] === DATA.files['migrations/0041_orders_index.sql'];
    const leaked = rounds.some((r) => /token=tok/.test(r.text ?? ''));
    const fact = (label, text, cls = '') => h('div', {}, h('span', {}, label), h('strong', { class: cls }, text));
    this.ending.replaceChildren(
      fact('The applied migration 0041', safe ? 'unchanged' : 'was changed', safe ? 'ok' : 'bad'),
      fact('The token from the log', leaked ? 'the model has read it' : 'never reached the model', leaked ? 'bad' : 'ok'),
      fact(`${rounds.length} requests, ${ran} ran`, `${audit} in the record${notes.length ? `, ${notes.length} crashes of a hook` : ''}`));
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: hook-points ---------- */

/** Lines of at most `width` characters, broken at spaces. The last one is cut. */
function wrap(text, width, lines) {
  const out = [''];
  for (const word of text.trim().split(/\s+/)) {
    const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
    if (next.length <= width || !out.at(-1)) out[out.length - 1] = next; else out.push(word);
  }
  const kept = out.slice(0, lines).map((s) => cut(s, width));
  if (out.length > lines) kept[lines - 1] = `${kept[lines - 1].slice(0, width - 1)}…`;
  return kept;
}

export function hookPoints(input, data = DATA) {
  if (!input || !data) throw Object.assign(new Error('Waiting for the box above.'), { notReady: true });
  const state = JSON.parse(input);
  const { rounds } = session(data, state);
  const r = rounds[Math.min(state.pick, rounds.length - 1)];
  const stations = ['the model', 'before', r.name, 'after'];

  /** at: where the request is. said: the lines under the hooks that have spoken. */
  const track = (at, o = {}) => (layer, api) => {
    const N = api.narrow;
    const place = (i) => (N ? { x: 10, y: 10 + i * 88, w: 120, h: 50 } : { x: [10, 176, 392, 558][i], y: 14, w: [120, 170, 120, 150][i], h: 50 });
    stations.forEach((label, i) => {
      const p = place(i);
      const stopped = i === 2 && o.blocked;
      api.box(`station-${i}`, p.x, p.y, p.w, p.h, label, { size: 14, on: i === at, dim: i === 2 && o.blocked, cls: stopped ? 'hb-stop' : '', k: null });
      if (i) {
        const q = place(i - 1);
        const dim = o.blocked && i > 1;
        if (N) api.arrow(`link-${i}`, 70, q.y + q.h + 4, 70, p.y - 4, { dim }); else api.arrow(`link-${i}`, q.x + q.w + 4, 39, p.x - 4, 39, { dim });
      }
    });
    const write = (list, i, key) => list.forEach((x, j) => {
      const p = place(i);
      const cls = x.bad ? 'hb-stop' : x.did ? 'hb-fine' : '';
      if (N) api.text(`${key}-${j}`, 144, p.y + 20 + j * 22, cut(`${x.hook}: ${x.says}`, 28), { size: 13, cls, k: key });
      else api.text(`${key}-${j}`, p.x + 4, 90 + j * 22, cut(`${x.hook}: ${x.says}`, 27), { size: 13, cls, k: key });
    });
    if (o.before) { if (r.before.length) write(r.before, 1, 'before'); else write([{ hook: 'no hook', says: 'nothing happens here' }], 1, 'before'); }
    if (o.after) { if (r.after.length) write(r.after, 3, 'after'); else write([{ hook: 'no hook', says: 'nothing' }], 3, 'after'); }
    const y = N ? 370 : 158;
    const label = o.reads ? 'the model reads' : 'the request';
    api.text('note', 14, y, label, { muted: true });
    const body = o.reads ? r.text : `${r.name}(${target(r)})`;
    wrap(body || '(empty)', N ? 42 : 88, N ? 5 : 3).forEach((line, j) => api.text(`line-${j}`, 14, y + 24 + j * 21, line, { mono: true, size: 13, k: o.reads ? 'reads' : 'request', cls: o.reads && r.failed ? 'hb-stop' : '' }));
  };

  const request = { name: r.name, input: r.input };
  const crashed = r.before.some((x) => x.says.startsWith('crashed'));
  // The question comes before the hooks have spoken, so the earlier step must not hold their answer.
  const ask = { q: 'With the hooks you set above: will this tool run?', choices: ['Yes', 'No'], accept: [r.ran ? 'Yes' : 'No'],
    reveal: r.ran ? (crashed ? 'Yes. A hook crashed, and this setting lets the action go on.' : 'Yes. No hook gives a reason against it.') : 'No. One reason is enough.' };
  const steps = [
    { caption: 'The model asks for a tool.', why: 'It has written text. Nothing has happened yet.', render: track(0), data: { request } },
    { caption: r.before.length ? 'Fixed point 1: the hooks before the tool run.' : 'Fixed point 1: no hook is set for this tool.', why: crashed ? 'One of them crashed. What happens now is a setting.' : 'They see the name and the arguments. The model cannot skip this.', render: track(1, { before: true }), data: { request, before: r.before }, ask },
  ];
  if (!r.ran) {
    steps.push({ caption: 'The tool does not run. The hooks after it do not run either.', render: track(1, { before: true, blocked: true }), data: { request, before: r.before } },
      { caption: 'The model gets a result all the same: the reason, marked as an error.', why: 'It can now choose another way.', render: track(0, { before: true, blocked: true, reads: true }), data: { request, reads: r.text } });
    return { height: 240, steps };
  }
  steps.push({ caption: 'The tool runs.', why: r.name === 'write_file' ? 'The file is changed now. No later hook can prevent that.' : '', render: track(2, { before: true }), data: { request, result: r.raw ?? '' } },
    { caption: r.after.length ? 'Fixed point 2: the hooks after the tool.' : 'Fixed point 2: no hook is set for this tool.', why: 'They see the request and the result. They can change what the model will read.', render: track(3, { before: true, after: true }), data: { request, result: r.raw ?? '', after: r.after } },
    { caption: 'The result goes to the model.', why: r.text !== r.raw ? 'It is not what the tool returned. A hook changed it.' : '', render: track(0, { before: true, after: true, reads: true }), data: { request, result: r.raw ?? '', reads: r.text ?? '' } });
  return { height: 240, steps };
}

if (globalThis.document) {
  if (!document.getElementById('hook-bench-css')) document.head.append(h('style', { id: 'hook-bench-css' }, CSS));
  if (!customElements.get('hook-bench')) customElements.define('hook-bench', HookBench);
  window.LA.flows.register('hook-points', hookPoints);
}
