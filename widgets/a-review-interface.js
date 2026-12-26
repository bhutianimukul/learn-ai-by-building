// "A review interface for your traces" lesson: <trace-keys>, <built-viewer> and the flow "one-key-press".
// press() and fold() are copied from code/_lib/review_page.py. If that file changes, change them here and inside PAGE.
// The replies are a recording (widgets/error-notes-data.js). No model runs here.
import { EXTRA, FACTS, SOURCE, TRACES, h } from './error-notes-data.js';

const LABEL_KEYS = { p: 'pass', f: 'fail', d: 'defer' };
const SAMPLE = ['01', '05', '09'].flatMap((n) => TRACES.filter((t) => t.id.endsWith(`-${n}`)));
const IDS = SAMPLE.map((t) => t.id);

/** What one key does. Returns a new state and leaves the old one as it was. */
export function press(state, key, typing = false) {
  const { ids, at, log } = state;
  const last = ids.length - 1;
  if (typing) return state;
  if (Object.hasOwn(LABEL_KEYS, key)) return { ids, at: Math.min(at + 1, last), log: [...log, { id: ids[at], label: LABEL_KEYS[key] }] };
  if (key === 'j') return { ids, at: Math.min(at + 1, last), log };
  if (key === 'k') return { ids, at: Math.max(at - 1, 0), log };
  if (key === 'u' && log.length) return { ids, at: ids.indexOf(log.at(-1).id), log: log.slice(0, -1) };
  return state;
}

/** The current label and note of every reply that has one. Later lines win. */
export function fold(log) {
  const rows = {};
  for (const { id, ...said } of log) rows[id] = { label: null, note: '', ...rows[id], ...said };
  return rows;
}

const labelled = (log) => Object.values(fold(log)).filter((r) => r.label).length;
const line = (e) => ('label' in e ? `${e.id}  ${e.label}` : `${e.id}  note: ${e.note}`);
const plural = (n, word, many = `${word}s`) => `${n} ${n === 1 ? word : many}`;

/* ---------- styles ---------- */

const CSS = `
.part > :is(trace-keys, built-viewer) { max-width: var(--wide); clear: right; }
:is(trace-keys, built-viewer) { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
:is(trace-keys, built-viewer) p { margin: 0; }
:is(trace-keys, built-viewer) section { padding: var(--box); }
trace-keys section + section { border-top: 1px solid var(--line); }
trace-keys .rk-screen { border-radius: var(--radius); }
trace-keys .rk-screen:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
trace-keys .rk-top { display: flex; flex-wrap: wrap; justify-content: space-between; gap: .25rem 1rem; font-variant-numeric: tabular-nums; }
.rk-quiet { color: var(--muted); font-size: .875rem; line-height: 1.5; }
trace-keys .rk-label { display: block; margin: 1rem 0 .25rem; color: var(--muted); font-size: .875rem; }
trace-keys .rk-reply { padding: .7rem .85rem; border: 1px solid var(--control); border-radius: 8px; background: var(--bg); line-height: 1.6; overflow-wrap: anywhere; min-height: 5.5rem; }
trace-keys textarea { min-height: 3.5rem; }
trace-keys .rk-keys { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: 1rem; }
trace-keys .rk-keys .btn { min-width: 2.75rem; min-height: 2.75rem; }
trace-keys kbd { font: 600 .875rem/1 var(--mono); }
trace-keys .pass { color: var(--ok); } trace-keys .fail { color: var(--bad); }
trace-keys .rk-check { display: flex; align-items: center; gap: .6rem; min-height: 2.75rem; cursor: pointer; }
trace-keys .rk-check input { width: 1.15rem; height: 1.15rem; flex: none; accent-color: var(--accent); }
trace-keys pre { min-height: 5rem; max-height: 11rem; margin: .5rem 0 0; overflow: auto; background: var(--bg); white-space: pre-wrap; overflow-wrap: anywhere; }
trace-keys ul { margin: 0; padding-left: 1.1rem; font-size: .9375rem; line-height: 1.5; }
trace-keys li { margin: 0 0 .15rem; }
built-viewer iframe { display: block; width: 100%; height: 36rem; margin-top: .9rem; border: 1px solid var(--control); border-radius: 8px; background: Canvas; }
built-viewer .bv-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem 1rem; }
.ft.rk-bad { fill: var(--bad); } .ft.rk-ok { fill: var(--ok); } .fb.rk-off { stroke: var(--bad); }`;
if (!document.getElementById('review-interface-css')) document.head.append(h('style', { id: 'review-interface-css' }, CSS));

/* ---------- <trace-keys>: the viewer, driven by keys ---------- */

class TraceKeys extends HTMLElement {
  connectedCallback() {
    if (this.now) return;
    this.now = { ids: IDS, at: 0, log: [] };
    this.guard = true;
    this.lastKey = null;
    const uid = `rk-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });

    this.where = h('b', { role: 'status' });
    this.count = h('span', { class: 'rk-quiet' });
    this.question = h('p');
    this.reply = h('p', { class: 'rk-reply' });
    this.facts = h('ul');
    this.box = h('textarea', { id: `${uid}-n`, rows: 2, onchange: () => this.writeNote() });
    const keys = [...Object.entries(LABEL_KEYS), ['j', 'next'], ['k', 'back'], ['u', 'undo']].map(([key, name]) => (
      h('button', { type: 'button', class: 'btn', onclick: () => this.take(key, false) }, h('kbd', {}, key.toUpperCase()), ` ${name}`)));
    this.guardBox = h('input', { type: 'checkbox', checked: true, onchange: () => { this.guard = this.guardBox.checked; } });
    this.lines = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'The log of labels' });
    this.screen = h('section', { class: 'rk-screen', tabindex: '0', role: 'group', 'aria-label': 'Viewer. Keys: P pass, F fail, D defer, J next, K back, U undo, N note' },
      h('div', { class: 'rk-top' }, this.where, this.count),
      h('span', { class: 'rk-label' }, 'The customer wrote'), this.question,
      h('span', { class: 'rk-label' }, 'The model replied'), this.reply,
      h('details', { open: true, style: 'margin-top:1rem' }, h('summary', {}, 'What the model was told'), this.facts),
      h('label', { class: 'rk-label', for: this.box.id }, 'Note (N to write, Esc to leave)'), this.box,
      h('div', { class: 'rk-keys', role: 'group', 'aria-label': 'The same keys as buttons' }, ...keys));
    this.screen.addEventListener('keydown', (e) => this.onKey(e));
    this.append(this.screen,
      h('section', { 'aria-label': 'The log' },
        h('label', { class: 'rk-check' }, this.guardBox, h('span', {}, 'Ignore keys while a note is being typed')),
        h('div', { class: 'rk-top', style: 'margin-top:.5rem' }, h('span', { class: 'rk-quiet' }, 'The log: one line for each label or note'),
          h('button', { type: 'button', class: 'btn ghost', onclick: () => this.reset() }, 'Start again')),
        this.lines,
        h('p', { class: 'rk-quiet', style: 'margin-top:.75rem' }, `${SOURCE} The labels are yours, and they are not saved.`)));
    this.draw();
  }

  get value() { return this.lastKey ? JSON.stringify(this.lastKey) : undefined; }

  onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const inBox = e.target === this.box;
    if (e.key === 'Escape' && inBox) { this.screen.focus(); return; }
    if (e.repeat) return;
    const key = { ArrowRight: 'j', ArrowLeft: 'k' }[e.key] ?? e.key.toLowerCase();
    if (inBox && e.key.startsWith('Arrow')) return;
    if (key === 'n' && !inBox) { e.preventDefault(); this.box.focus(); return; }
    if ('pfdjku'.includes(key) && key.length === 1) this.take(key, inBox);
  }

  take(key, typing) {
    const before = this.now;
    this.now = press(before, key, typing && this.guard);
    this.lastKey = { at: before.at, log: before.log, key, typing, guard: this.guard };
    this.draw(typing);
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  writeNote() {
    this.now = { ...this.now, log: [...this.now.log, { id: IDS[this.now.at], note: this.box.value.trim() }] };
    this.draw();
  }

  reset() {
    this.now = { ids: IDS, at: 0, log: [] };
    this.lastKey = null;
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw(keepBox = false) {
    const { at, log } = this.now;
    const t = SAMPLE[at];
    const row = fold(log)[t.id];
    this.where.replaceChildren(`Reply ${at + 1} of ${IDS.length} · ${t.id} · `, h('span', { class: row?.label ?? '' }, row?.label ?? 'no label'));
    this.count.textContent = `${labelled(log)} labelled`;
    this.question.textContent = t.question;
    this.reply.textContent = t.reply;
    this.facts.replaceChildren(...[...FACTS, ...EXTRA[t.version]].map((f) => h('li', {}, f)));
    if (!keepBox) this.box.value = row?.note ?? '';                     // never pull the text away while it is being typed
    this.lines.textContent = log.length ? log.map(line).join('\n') : 'Empty. Press P or F.';
    this.lines.scrollTop = this.lines.scrollHeight;
  }
}

/* ---------- <built-viewer>: runs the page that a cell printed ---------- */

class BuiltViewer extends HTMLElement {
  connectedCallback() {
    if (this.says) return;
    const from = this.getAttribute('from');
    this.says = h('p', { class: 'rk-quiet', role: 'status' }, 'Your page appears here when the cell above has run.');
    this.saveButton = h('button', { type: 'button', class: 'btn', hidden: true, onclick: () => this.saveFile() }, 'Download the file');
    this.append(h('section', {}, h('div', { class: 'bv-bar' }, this.says, this.saveButton)));
    this.onRun = (e) => { if (e.detail.id === from) this.open(e.detail.stdout ?? ''); };
    document.addEventListener('py-cell:run', this.onRun);
  }

  disconnectedCallback() { document.removeEventListener('py-cell:run', this.onRun); }

  open(stdout) {
    const start = stdout.indexOf('<!DOCTYPE html>');
    const end = stdout.lastIndexOf('</html>');
    this.frame?.remove();
    this.frame = null;
    this.saveButton.hidden = true;
    if (start < 0 || end < start) { this.says.textContent = 'The cell did not print a whole page.'; return; }
    this.page = stdout.slice(start, end + 7);
    // No allow-same-origin: the page cannot reach this site's storage.
    this.frame = h('iframe', { sandbox: 'allow-scripts allow-downloads', title: 'The page your cell printed' });
    this.frame.srcdoc = this.page;
    this.firstElementChild.append(this.frame);
    this.says.textContent = `The page your cell printed, ${this.page.length.toLocaleString('en')} characters, running in a closed frame. Click it, then use the keys.`;
    this.saveButton.hidden = false;
  }

  saveFile() {
    const url = URL.createObjectURL(new Blob([this.page], { type: 'text/html' }));
    h('a', { href: url, download: 'review.html' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
}

/* ---------- flow: one-key-press ---------- */

function oneKeyPress(input) {
  if (!input) throw Object.assign(new Error('Press a key in the viewer above first.'), { notReady: true });
  const { at, log, key, typing, guard } = JSON.parse(input);
  const before = { ids: IDS, at, log };
  const ignored = typing && guard;
  const after = press(before, key, ignored);
  const id = IDS[at];
  const grew = after.log.length - log.length;
  const rows = fold(after.log);
  const had = fold(log)[id]?.label ?? null;
  const total = labelled(after.log);
  const name = key.toUpperCase();
  const tail = (list) => list.slice(-4);

  const keyBox = (api, on) => api.box('key', 8, 12, 64, 52, name, { on, mono: true, size: 20, k: 'key' });
  const logBox = (api, list, y, fresh) => {
    api.text('log-name', 8, y, 'the log', { muted: true, size: 13 });
    const seen = tail(list);
    if (!seen.length) api.text('log-empty', 8, y + 30, 'empty', { muted: true });
    seen.forEach((e, i) => {
      const n = list.length - seen.length + i;
      api.box(`line-${n}`, 8, y + 12 + i * 38, api.narrow ? 330 : 300, 32, line(e).slice(0, 34), { on: fresh && n === list.length - 1, mono: true, size: 14, k: null });
    });
    return y + 12 + Math.max(1, seen.length) * 38;
  };

  const steps = [
    { caption: `Key ${name} goes down on reply ${id}.`, why: 'The page listens for keys, not for clicks on a cell.', data: { key, reply: id },
      render: (layer, api) => { keyBox(api, true); api.box('shown', api.narrow ? 8 : 110, api.narrow ? 84 : 12, api.narrow ? 330 : 300, 52, id, { sub: `reply ${at + 1} of ${IDS.length}`, k: 'reply' }); logBox(api, log, api.narrow ? 170 : 96); } },
    { caption: !typing ? 'Is a note being typed? No, so the key counts.' : ignored ? 'A note is being typed, so the key is only a letter.' : 'A note is being typed, and nothing guards it. The key counts.',
      data: { typing, guard },
      render: (layer, api) => {
        keyBox(api, !ignored);
        const [x, y] = api.narrow ? [8, 84] : [110, 12];
        api.box('gate', x, y, api.narrow ? 330 : 300, 52, typing ? 'typing a note' : 'not typing', { sub: ignored ? 'stop here' : 'go on', on: !typing, cls: typing && !guard ? 'rk-off' : '', k: null });
        logBox(api, log, api.narrow ? 170 : 96);
      } },
  ];
  if (!ignored) {
    steps.push({
      caption: grew > 0 ? 'One line is added to the end of the log.' : grew < 0 ? 'Undo takes the last line off the log.' : log.length || key !== 'u' ? 'This key only moves. The log stays as it was.' : 'The log is empty, so there is nothing to undo.',
      why: grew > 0 && had ? `The older line for ${id} stays where it is.` : '', data: { log: after.log },
      render: (layer, api) => { keyBox(api, false); logBox(api, after.log, 96, grew > 0); },
    });
    steps.push({
      caption: `Read the log from the top. ${plural(total, 'reply has a label', 'replies have a label')}.`,
      why: 'For each reply the last label wins.', data: { rows },
      ask: { q: 'How many replies have a label now?', kind: 'number', accept: total, reveal: `${total}. Count replies, not lines: a reply labelled twice has two lines and one label.` },
      render: (layer, api) => {
        const list = Object.entries(rows).filter(([, r]) => r.label).slice(-6);
        api.text('rows-name', 8, 24, 'labels now', { muted: true, size: 13 });
        if (!list.length) api.text('rows-none', 8, 56, 'none', { muted: true });
        list.forEach(([rid, r], i) => {
          api.text(`rid-${rid}`, 8, 56 + i * 28, rid, { mono: true });
          api.text(`rlab-${rid}`, 110, 56 + i * 28, r.label, { cls: r.label === 'pass' ? 'rk-ok' : r.label === 'fail' ? 'rk-bad' : '' });
        });
      },
    });
  }
  steps.push({
    caption: after.at === at ? `The screen stays on ${id}.` : `The screen shows ${IDS[after.at]}.`,
    why: ignored ? 'The letter goes into the note. No label was written.' : key in LABEL_KEYS ? 'A label and the step to the next reply are one key.' : '',
    data: { reply: IDS[after.at] },
    render: (layer, api) => {
      const w = api.narrow ? 330 : 560;
      api.box('shown', 8, 12, w, 52, IDS[after.at], { sub: `reply ${after.at + 1} of ${IDS.length}`, on: true, k: 'reply' });
      api.h('rect', { x: 8, y: 84, width: w, height: 8, rx: 4, fill: 'var(--line)' });
      api.h('rect', { 'data-id': 'done', x: 8, y: 84, width: Math.max(2, (w * total) / IDS.length), height: 8, rx: 4, fill: 'var(--ok)' });
      api.text('done-says', 8, 118, `${total} of ${IDS.length} labelled`, { muted: true });
    },
  });
  return { height: 260, steps };
}

if (!customElements.get('trace-keys')) customElements.define('trace-keys', TraceKeys);
if (!customElements.get('built-viewer')) customElements.define('built-viewer', BuiltViewer);
window.LA.flows.register('one-key-press', oneKeyPress);
