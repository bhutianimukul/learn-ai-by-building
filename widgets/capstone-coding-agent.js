// "Capstone: a coding agent": the <fix-desk> and the flow "one-fix".
// Nothing is ported. The box runs code/_lib/coding_agent.py in the page's own Python, once, for every choice in the
// box, and shows what came back. The agent's model is the scripted stand-in in that file.

import { getLA } from '../js/py/client.js';

const LIBS = ['mcp_messages', 'mcp_kit', 'coding_agent'];
const MARK = '\u001eDESK';

export const HARNESS = `
import json

def _one(window, note):
    files = dict(REPO)
    run = run_agent(files, note=note, window=window)
    return {"status": run["status"], "rows": run["rows"], "grade": grade(changed(files)), "changed": changed(files)}

_desk = {"issue": ISSUE, "before": {p: REPO[p] for p in ("locker/codes.py", "locker/hours.py")}, "runs": {}}
for _w in (None, 1300, 1100, 900):
    for _name, _note in (("facts", note_facts), ("vague", note_vague)):
        _desk["runs"][f"{_w or 0}-{_name}"] = _one(_w, _note)
print("\\x1eDESK" + json.dumps(_desk))
`;

/* ---------- small helpers ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v != null && v !== false) n.setAttribute(k, v);
  }
  n.append(...kids.filter((x) => x != null));
  return n;
};
const num = (n) => n.toLocaleString('en-US');
const cut = (s, n) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);
const counts = (row) => (row.tool === 'run_all_tests' && row.result ? row.result.split('\n')[0] : null);
const failing = (row) => [...(row.result ?? '').matchAll(/^FAILED \S+::(\S+)/gm)].map((m) => m[1]);

/** What one call asked for, in one line. */
export function request(row) {
  if (!row.tool) return 'final answer';
  const { path, text, old } = row.input;
  if (row.tool === 'edit_file') return `edit_file ${path}: ${cut(old.trim().split('\n')[0], 48)}`;
  return [row.tool, path ?? text].filter(Boolean).join(' ');
}

/** The lines that a file lost and gained. Good enough for changes of a few lines. */
export function difference(before, after) {
  const a = before.split('\n');
  const b = after.split('\n');
  return [...a.filter((l) => !b.includes(l)).map((l) => `- ${l}`), ...b.filter((l) => !a.includes(l)).map((l) => `+ ${l}`)];
}

/* ---------- <fix-desk> ---------- */

const CSS = `
.part > fix-desk { max-width: var(--wide); clear: right; }
fix-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
fix-desk section { padding: var(--box); min-width: 0; }
fix-desk section + section { border-top: 1px solid var(--line); }
fix-desk p { margin: 0; }
fix-desk .fd-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 1.1rem 1.5rem; }
fix-desk .fd-label { display: block; margin: 0 0 .4rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
fix-desk .fd-row { display: flex; flex-wrap: wrap; gap: .5rem; }
fix-desk .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
fix-desk .fd-status { font-weight: 600; line-height: 1.6; }
fix-desk .fd-grade { margin-top: .5rem; line-height: 1.7; }
fix-desk ol { margin: 0; padding: 0; list-style: none; }
fix-desk li { display: grid; grid-template-columns: 2.2rem minmax(0, 1fr) auto; gap: .2rem .6rem; padding: .5rem 0; border-top: 1px solid var(--line); font-size: .9375rem; line-height: 1.5; }
fix-desk li:first-child { border-top: 0; }
fix-desk li code { display: block; padding: 0; border: 0; background: none; color: var(--muted); font-size: .8125rem; overflow-wrap: anywhere; }
fix-desk .fd-n, fix-desk .fd-t { color: var(--muted); font-variant-numeric: tabular-nums; }
fix-desk .fd-t { text-align: right; font-size: .8125rem; }
fix-desk pre { margin: .6rem 0 0; background: var(--bg); overflow-x: auto; font-size: .8125rem; line-height: 1.55; }
fix-desk .ok { color: var(--ok); } fix-desk .bad { color: var(--bad); } fix-desk .cut { color: var(--accent); }
@container (max-width: 620px) { fix-desk .fd-options { grid-template-columns: minmax(0, 1fr); } fix-desk li { grid-template-columns: 1.6rem minmax(0, 1fr); } fix-desk .fd-t { grid-column: 2; text-align: left; } }
.fb.fd-over { stroke: var(--bad); } .ft.fd-err { fill: var(--bad); } .ft.fd-good { fill: var(--ok); }`;

class FixDesk extends HTMLElement {
  connectedCallback() {
    if (this.choice) return;
    this.choice = { window: 0, memo: 'facts' };
    if (!document.getElementById('fix-desk-css')) document.head.append(h('style', { id: 'fix-desk-css' }, CSS));
    this.picks = [];
    const group = (label, field, options) => h('div', {}, h('span', { class: 'fd-label' }, label),
      h('div', { class: 'fd-row', role: 'group', 'aria-label': label }, ...options.map(([text, value]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.choice[field] = value; this.changed(); } }, text);
        b.sync = () => b.setAttribute('aria-pressed', String(this.choice[field] === value));
        this.picks.push(b);
        return b;
      })));
    this.go = h('button', { type: 'button', class: 'btn btn-primary', onclick: () => this.load() }, 'Run the agent');
    this.status = h('p', { class: 'fd-status', role: 'status' });
    this.verdict = h('p', { class: 'fd-grade' });
    this.log = h('ol');
    this.patch = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'The patch' });
    this.more = h('section', { 'aria-label': 'Every call', hidden: '' }, this.log);
    this.diff = h('section', { 'aria-label': 'What the agent changed', hidden: '' }, h('span', { class: 'fd-label' }, 'What is different in the repository afterwards'), this.patch);
    this.append(
      h('section', { 'aria-label': 'Choices' }, h('div', { class: 'fd-options' },
        group('Window, in estimated tokens', 'window', [['no limit', 0], ['1,300', 1300], ['1,100', 1100], ['900', 900]]),
        group('The note after a compaction holds', 'memo', [['every edit so far', 'facts'], ['a friendly summary', 'vague']]))),
      h('section', { 'aria-label': 'Result' }, h('div', { class: 'fd-row' }, this.go), this.status, this.verdict), this.more, this.diff);
    this.picks.forEach((p) => p.sync());
  }

  async load() {
    if (this.go.disabled) return;
    this.go.disabled = true;
    this.status.textContent = 'Starting Python…';
    try {
      const LA = await getLA();
      const setup = await Promise.all(LIBS.map(async (name) => {
        const answer = await fetch(new URL(`../code/_lib/${name}.py`, import.meta.url));
        if (!answer.ok) throw new Error(`${name}.py could not be loaded, status ${answer.status}`);
        return { label: `supplied ${name}.py`, code: await answer.text() };
      }));
      const result = await LA.py.run(HARNESS, { setup, onStatus: (s) => { this.status.textContent = s === 'Running…' ? 'The agent is working…' : s; } });
      const json = result.stdout?.split(MARK)[1];
      if (!json) throw new Error(result.error?.message || 'Python gave no answer');
      this.desk = JSON.parse(json);
    } catch (error) {
      this.status.textContent = `That did not work: ${error.message}. Press the button to try again.`;
      this.go.disabled = false;
      return;
    }
    const focused = document.activeElement === this.go;
    this.go.parentElement.remove();
    this.more.hidden = false;
    this.diff.hidden = false;
    this.changed();
    if (focused) this.picks[0].focus();
  }

  get run() { return this.desk?.runs[`${this.choice.window}-${this.choice.memo}`]; }

  /** The flow reads this: the chosen run, whole. */
  get value() { return this.desk ? JSON.stringify({ ...this.choice, run: this.run }) : undefined; }

  changed() {
    this.picks.forEach((p) => p.sync());
    if (this.desk) this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { rows, status, grade, changed } = this.run;
    const total = rows.reduce((n, r) => n + r.sent, 0);
    const squeezed = rows.filter((r) => r.sent < r.before).length;
    const good = grade['fail to pass'][0] === 1 && grade['pass to pass'][0] === 6;
    this.status.replaceChildren(`${rows.length} calls, ${num(total)} tokens sent, ${squeezed} compaction${squeezed === 1 ? '' : 's'}. `,
      h('span', { class: status === 'done' ? null : 'bad' }, status === 'done' ? 'The agent says it is finished.' : 'Stopped by the turn limit.'));
    const mark = (name) => h('span', { class: grade[name][0] === grade[name][1] ? 'ok' : 'bad' }, `${grade[name][0]} of ${grade[name][1]}`);
    this.verdict.replaceChildren(good ? 'Our grade: fixed. ' : 'Our grade: not fixed. ', 'Failing test now passes: ', mark('fail to pass'), '. Tests that passed before: ', mark('pass to pass'),
      '. Tests the agent never saw: ', mark('hidden'), '.');
    this.log.replaceChildren(...rows.map((r) => {
      const line = counts(r);
      return h('li', {}, h('span', { class: 'fd-n' }, String(r.call)),
        h('div', {}, r.said, h('code', {}, request(r)),
          line ? h('span', { class: failing(r).length ? 'bad' : 'ok' }, line + (failing(r).length ? `: ${failing(r).join(', ')}` : '')) : null),
        h('span', { class: `fd-t${r.sent < r.before ? ' cut' : ''}` }, r.sent < r.before ? `${num(r.before)} → ${num(r.sent)} tokens` : `${num(r.sent)} tokens`));
    }));
    const files = Object.keys(changed);
    this.patch.textContent = files.length ? files.map((p) => [p, ...difference(this.desk.before[p] ?? '', changed[p])].join('\n')).join('\n\n') : 'Nothing.';
  }
}

/* ---------- flow: one-fix ---------- */

export function oneFix(input) {
  if (!input) throw Object.assign(new Error('Press "Run the agent" above first.'), { notReady: true });
  const { window: limit, memo, run } = JSON.parse(input);
  const { rows } = run;
  const top = Math.max(limit, ...rows.map((r) => r.before)) * 1.05;
  const TOOLS = { read_file: 'read', search: 'search', edit_file: 'edit', run_all_tests: 'run tests' };

  const draw = ({ row, at, size, tests, files }) => (layer, api) => {
    const N = api.narrow;
    const spot = N ? { agent: [8, 8], server: [188, 8], files: [98, 92] } : { agent: [14, 16], server: [278, 16], files: [542, 16] };
    const w = 164;
    api.box('agent', ...spot.agent, w, 54, 'the agent', { sub: 'a stand-in', on: at === 'agent', k: null });
    api.box('server', ...spot.server, w, 54, 'MCP server', { sub: row?.tool ? TOOLS[row.tool] : 'four tools', on: at === 'server', k: row?.tool ? 'request' : null });
    api.box('files', ...spot.files, w, 54, 'the files', { sub: files, on: at === 'server' && row?.tool === 'edit_file', k: null });
    if (at === 'server') {
      if (N) { api.arrow('ask', 174, 35, 186, 35, { on: true }); api.arrow('use', 262, 64, 216, 90, { on: true }); }
      else { api.arrow('ask', 182, 43, 274, 43, { on: true }); api.arrow('use', 446, 43, 538, 43, { on: true }); }
    }
    const x = N ? 8 : 14;
    const y = N ? 184 : 112;
    const full = N ? 344 : 692;
    api.text('label', x, y, `the messages list: ${num(size)} tokens`, { k: 'size' });
    api.h('rect', { 'data-id': 'track', x, y: y + 10, width: full, height: 16, rx: 4, fill: 'none', stroke: 'var(--line)' });
    api.h('rect', { 'data-id': 'fill', x, y: y + 10, width: Math.max(4, full * size / top), height: 16, rx: 4, fill: limit && size > limit ? 'var(--bad)' : 'var(--muted)' });
    if (limit) {
      const lx = x + full * limit / top;
      api.h('line', { 'data-id': 'limit', x1: lx, x2: lx, y1: y + 4, y2: y + 32, stroke: 'var(--accent)', 'stroke-width': 2 });
      api.text('limit-t', lx, y + 48, `window ${num(limit)}`, { anchor: lx > x + full * .7 ? 'end' : 'middle', muted: true, k: null });
    }
    api.text('tests', x, y + 78, tests ? `last test run: ${tests}` : 'tests: not run yet', { k: null, muted: !tests, cls: !tests ? '' : / 0 failed/.test(tests) ? 'fd-good' : 'fd-err' });
  };

  const steps = [];
  let tests = null;
  let edits = 0;
  let asked = false;
  const filesText = () => (edits ? `${edits} edit${edits === 1 ? '' : 's'} so far` : 'as they were');
  for (const r of rows) {
    if (r.sent < r.before) {
      steps.push({ caption: `Over the window. ${num(r.before)} tokens become ${num(r.sent)}.`,
        why: memo === 'facts' ? 'The note lists every edit and the last test run.' : 'The note does not say what was tried.',
        render: draw({ row: null, at: 'agent', size: r.sent, tests, files: filesText() }), data: { size: r.sent } });
    }
    if (!r.tool) {
      steps.push({ caption: `The agent stops: ${r.said}`, why: 'That is its own word. The grade in the box comes from our tests.',
        render: draw({ row: null, at: 'agent', size: r.sent, tests, files: filesText() }), data: { size: r.sent } });
      continue;
    }
    const line = counts(r);
    const wasEdited = edits > 0;
    if (line) tests = line;
    if (r.tool === 'edit_file' && /^Edited /.test(r.result)) edits += 1;
    const step = { caption: r.said, why: line ? `${line}${failing(r).length ? `. Failing: ${failing(r).join(', ')}` : ''}` : cut(request(r), 90),
      render: draw({ row: r, at: 'server', size: r.sent, tests, files: filesText() }), data: { size: r.sent, request: request(r), ...(line ? { result: cut(r.result, 300) } : {}) } };
    if (line && wasEdited && !asked) {
      asked = true;
      step.ask = { q: 'The first edit is in. Do all tests pass now?', choices: ['yes', 'no'], accept: failing(r).length ? 'no' : 'yes',
        reveal: failing(r).length ? `No. Now ${failing(r).join(' and ')} fails. It passed before the edit.` : 'Yes.' };
    }
    steps.push(step);
  }
  if (run.status !== 'done') {
    steps.push({ caption: `${rows.length} calls used. The loop stops the agent.`, why: 'It never noticed that it was repeating itself.',
      render: draw({ row: null, at: 'agent', size: rows.at(-1).sent, tests, files: filesText() }), data: { size: rows.at(-1).sent } });
  }
  return { height: 214, steps };
}

if (!customElements.get('fix-desk')) customElements.define('fix-desk', FixDesk);
window.LA.flows.register('one-fix', oneFix);
