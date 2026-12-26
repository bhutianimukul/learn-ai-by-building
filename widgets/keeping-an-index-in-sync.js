// "Keeping an index in sync" lesson: the <sync-box> and the flow "one-sync-run".
// The pages are read from code/_lib/handbook.py. The job is a port of code/_lib/index_sync.py: if that file changes,
// change this copy too. No vectors are computed here, because the box only shows which rows would need one.
import { cut, h, jsonBlock } from './handbook-search.js';

/* ---------- SHA-256, because the browser's own version is asynchronous ---------- */

const PRIMES = [];
for (let n = 2; PRIMES.length < 64; n++) if (PRIMES.every((p) => n % p)) PRIMES.push(n);
const fraction = (x) => Math.floor((x - Math.floor(x)) * 2 ** 32) >>> 0;
const K = PRIMES.map((p) => fraction(Math.cbrt(p)));
const START = PRIMES.slice(0, 8).map((p) => fraction(Math.sqrt(p)));
const turn = (x, n) => (x >>> n) | (x << (32 - n));

export function sha256(text) {
  const bytes = [...new TextEncoder().encode(text)];
  const bits = bytes.length * 8;
  bytes.push(128);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(Math.floor(bits / 2 ** (8 * i)) % 256);
  const state = [...START];
  for (let at = 0; at < bytes.length; at += 64) {
    const w = Array.from({ length: 16 }, (_, i) => (bytes[at + 4 * i] << 24) | (bytes[at + 4 * i + 1] << 16) | (bytes[at + 4 * i + 2] << 8) | bytes[at + 4 * i + 3]);
    for (let i = 16; i < 64; i++) {
      const [a, b] = [w[i - 15], w[i - 2]];
      w[i] = (w[i - 16] + (turn(a, 7) ^ turn(a, 18) ^ (a >>> 3)) + w[i - 7] + (turn(b, 17) ^ turn(b, 19) ^ (b >>> 10))) | 0;
    }
    let [a, b, c, d, e, f, g, last] = state;
    for (let i = 0; i < 64; i++) {
      const one = (last + (turn(e, 6) ^ turn(e, 11) ^ turn(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const two = ((turn(a, 2) ^ turn(a, 13) ^ turn(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      [last, g, f, e, d, c, b, a] = [g, f, e, (d + one) | 0, c, b, a, (one + two) | 0];
    }
    [a, b, c, d, e, f, g, last].forEach((x, i) => { state[i] = (state[i] + x) >>> 0; });
  }
  return state.map((x) => x.toString(16).padStart(8, '0')).join('');
}

/* ---------- the port of index_sync.py ---------- */

const MODEL = 'stand-in-1';
const digest = (...parts) => sha256(parts.join('\n')).slice(0, 12);

/** {id: {text, meta}} for {page id: page} */
export function chunksOf(source) {
  const chunks = {};
  for (const page of Object.values(source)) {
    page.text.split(/(?<=[.!?])\s+/).forEach((sentence, n) => {
      chunks[`${page.id}#${n}`] = { text: `${page.title}. ${sentence}`, meta: { team: page.team, updated: page.updated } };
    });
  }
  return chunks;
}

export const fingerprints = ({ text, meta }) => ({ text: digest(MODEL, text), meta: digest(...Object.keys(meta).sort().map((k) => `${k}=${meta[k]}`)) });

/** job: "sync" is the job of the lesson, "changed" never deletes, "all" ignores the notes. */
export function makePlan(chunks, notes, job = 'sync') {
  const known = job === 'all' ? {} : notes;
  const plan = { embed: [], patch: [], delete: [] };
  for (const id of Object.keys(chunks)) {
    const [old, now] = [known[id], fingerprints(chunks[id])];
    if (!old || old.text !== now.text) plan.embed.push(id);
    else if (old.meta !== now.meta) plan.patch.push(id);
  }
  if (job === 'sync') plan.delete = Object.keys(notes).filter((id) => !(id in chunks));
  return plan;
}

/** Runs the plan on copies. crash = k: the process dies before write number k. null: it does not die.
 *  Returns the new index and notes, and one event for every chunk that was begun. */
export function runPlan({ chunks, index, notes, plan, order, crash }) {
  const rows = { ...index };
  const kept = { ...notes };
  const events = [];
  let writes = 0;
  const steps = Object.entries(plan).flatMap(([kind, list]) => list.map((id) => [kind, id]));
  for (const [kind, id] of steps) {
    const event = { kind, id, row: false, note: false };
    events.push(event);
    const note = () => { if (kind === 'delete') delete kept[id]; else kept[id] = fingerprints(chunks[id]); event.note = true; };
    if (order === 'notes') note();
    if (crash !== null && writes >= crash - 1) return { index: rows, notes: kept, events, died: true };
    writes += 1;
    if (kind === 'delete') delete rows[id]; else rows[id] = { text: chunks[id].text, meta: { ...chunks[id].meta } };
    event.row = true;
    if (order !== 'notes') note();
  }
  return { index: rows, notes: kept, events, died: false };
}

const same = (a, b) => a.text === b.text && a.meta.team === b.meta.team && a.meta.updated === b.meta.updated;
export const audit = (chunks, rows) => ({
  missing: Object.keys(chunks).filter((id) => !(id in rows)),
  stale: Object.keys(chunks).filter((id) => id in rows && !same(rows[id], chunks[id])),
  orphans: Object.keys(rows).filter((id) => !(id in chunks)),
});

/* ---------- <sync-box> ---------- */

// The sentence that each page's Edit button changes, and the words it switches between.
const PAGES = {
  'refund-policy': { n: 1, words: ['40 euros', '50 euros'] },
  'on-call-2025': { n: 1, words: ['15 minutes', '20 minutes'] },
  'support-hours': { n: 0, words: ['20:00', '21:00'] },
  'lost-laptop': { n: 3, words: ['2 days', '3 days'] },
};
const NEW_DAY = '2026-06-01';
const JOBS = { all: 'Embed everything again', changed: 'New and changed only', sync: 'Changed and deleted' };
const ORDERS = { index: 'Index first', notes: 'Notes first' };
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const total = (found) => found.missing.length + found.stale.length + found.orphans.length;

const CSS = `
.part > sync-box { max-width: var(--wide); clear: right; }
sync-box { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
sync-box :is(p, fieldset) { margin: 0; padding: 0; border: 0; min-width: 0; }
sync-box section { padding: var(--box); }
sync-box section + section { border-top: 1px solid var(--line); }
sync-box .sy-page { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: .3rem 1.5rem; padding: .9rem 0; }
sync-box .sy-page + .sy-page { border-top: 1px solid var(--line); }
sync-box .sy-page:first-child { padding-top: 0; }
sync-box .sy-top { grid-column: 1 / -1; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem 1rem; }
sync-box .sy-top strong { font-weight: 600; }
sync-box .sy-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
sync-box .sy-buttons .btn { min-height: 2.75rem; font-weight: 400; font-size: .875rem; }
sync-box .sy-says { line-height: 1.5; overflow-wrap: anywhere; }
sync-box .sy-says small { display: block; color: var(--muted); font-size: .8125rem; }
sync-box .sy-tools { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1.1rem; align-items: end; margin-bottom: 1.1rem; }
sync-box .sy-tools label { display: block; margin-bottom: .4rem; font-weight: 600; }
sync-box select { box-sizing: border-box; width: 100%; min-height: 2.75rem; margin: 0; }
sync-box .sy-log { margin-top: 1rem; line-height: 1.6; }
sync-box .sy-log + .sy-log { margin-top: .3rem; }
sync-box .sy-wide { font-weight: 600; }
sync-box .bad { color: var(--bad); } sync-box .ok { color: var(--ok); }
@container (max-width: 640px) {
  sync-box :is(.sy-page, .sy-tools) { grid-template-columns: minmax(0, 1fr); }
}
.fb.sy-bad { stroke: var(--bad); stroke-dasharray: 5 4; } .ft.sy-bad { fill: var(--bad); }`;
if (!document.getElementById('sync-box-css')) document.head.append(h('style', { id: 'sync-box-css' }, CSS));

let loading;
export function loadPages() {
  loading ??= fetch(new URL('../code/_lib/handbook.py', import.meta.url)).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })
    .then((text) => Object.fromEntries(jsonBlock(text, 'DOCS').filter((d) => d.id in PAGES).map((d) => [d.id, d]))).catch((e) => { loading = undefined; throw e; });
  return loading;
}

class SyncBox extends HTMLElement {
  connectedCallback() {
    if (this.pagesBox) return;
    const uid = `sy-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const choose = (name, label, options, start) => {
      const field = h('select', { id: `${uid}-${name}` }, ...Object.entries(options).map(([value, text]) => h('option', { value }, text)));
      field.value = start;
      return [field, h('div', {}, h('label', { for: field.id }, label), field)];
    };
    const [job, jobField] = choose('job', 'The job', JOBS, 'changed');
    const [order, orderField] = choose('order', 'Order of the two writes', ORDERS, 'index');
    const [crash, crashField] = choose('crash', 'The process', { '': 'does not die', 1: 'dies before write 1', 2: 'dies before write 2', 3: 'dies before write 3', 5: 'dies before write 5' }, '');
    Object.assign(this, { job, order, crash });
    this.pagesBox = h('section', { 'aria-label': 'The pages' }, h('p', {}, 'Reading the pages…'));
    this.runButton = h('button', { type: 'button', class: 'btn primary', disabled: true, onclick: () => this.runJob() }, 'Run the job');
    this.log = h('p', { class: 'sy-log' });
    this.found = h('p', { class: 'sy-log sy-wide' });
    this.next = h('p', { class: 'sy-log' });
    this.append(this.pagesBox,
      h('section', { 'aria-label': 'The job' },
        h('div', { class: 'sy-tools' }, jobField, orderField, crashField),
        h('div', { class: 'sy-buttons' }, this.runButton, h('button', { type: 'button', class: 'btn ghost', onclick: () => this.startOver() }, 'Start over')),
        h('div', { role: 'status' }, this.log, this.found, this.next)));
    loadPages().then((pages) => { this.pages = pages; this.runButton.disabled = false; this.startOver(); }).catch(() => {
      this.pagesBox.replaceChildren(h('p', { class: 'bad' }, 'The pages could not be read. Reload the page to try again.'));
    });
  }

  get value() { return this.lastRun ? JSON.stringify(this.lastRun) : undefined; }

  /** The four pages, freshly loaded into the index. */
  startOver() {
    if (!this.pages) return;
    this.source = structuredClone(this.pages);
    const chunks = chunksOf(this.source);
    const first = runPlan({ chunks, index: {}, notes: {}, plan: makePlan(chunks, {}), order: 'index', crash: null });
    Object.assign(this, { rows: first.index, notes: first.notes, lastRun: null, said: 'Everything was loaded, 14 chunks. Now change something above.' });
    this.show();
  }

  change(id, what) {
    const page = this.source[id];
    if (what === 'delete') delete this.source[id];
    else if (what === 'restore') this.source[id] = structuredClone(this.pages[id]);
    else if (what === 'team') Object.assign(page, { team: page.team === this.pages[id].team ? 'operations' : this.pages[id].team });
    else {
      const [a, b] = PAGES[id].words;
      Object.assign(page, { updated: NEW_DAY, text: page.text.includes(b) ? page.text.replace(b, a) : page.text.replace(a, b) });
    }
    this.show(`${id} ${what}`);
  }

  runJob() {
    const chunks = chunksOf(this.source);
    const [job, order, crash] = [this.job.value, this.order.value, this.crash.value ? Number(this.crash.value) : null];
    const plan = makePlan(chunks, this.notes, job);
    this.lastRun = { source: this.source, rows: this.rows, notes: this.notes, job, order, crash };
    this.lastRun = structuredClone(this.lastRun);
    const { index, notes, events, died } = runPlan({ chunks, index: this.rows, notes: this.notes, plan, order, crash });
    Object.assign(this, { rows: index, notes });
    const done = (kind) => events.filter((e) => e.kind === kind && e.row).length;
    this.said = events.length ? `The job wrote ${plural(done('embed'), 'row')} with a new embedding, ${plural(done('patch'), 'patch', 'patches')} and ${plural(done('delete'), 'deletion')}.${died ? ' Then the process died.' : ''}`
      : 'The job found nothing to do.';
    this.show();
  }

  show(focus) {
    const chunks = chunksOf(this.source);
    const found = audit(chunks, this.rows);
    const wrong = new Set([...found.missing, ...found.stale, ...found.orphans].map((id) => id.split('#')[0]));
    this.pagesBox.replaceChildren(...Object.entries(PAGES).map(([id, { n }]) => {
      const page = this.source[id];
      const name = this.pages[id].title + (id === 'on-call-2025' ? ' (2025)' : '');
      const button = (what, label) => h('button', { type: 'button', class: 'btn', 'data-does': `${id} ${what}`, 'aria-label': `${label}: ${name}`, onclick: () => this.change(id, what) }, label);
      const sentence = (chunk) => chunk.text.slice(this.pages[id].title.length + 2);
      const [there, here] = [chunks[`${id}#${n}`], this.rows[`${id}#${n}`]];
      const says = (label, chunk, none, cls) => h('p', { class: 'sy-says' }, h('small', {}, label), h('span', { class: cls }, chunk ? sentence(chunk) : none), chunk ? h('small', {}, `team ${chunk.meta.team}, updated ${chunk.meta.updated}`) : null);
      const bad = wrong.has(id);
      return h('div', { class: 'sy-page', role: 'group', 'aria-label': name },
        h('div', { class: 'sy-top' }, h('strong', {}, name, ' ', h('span', { class: bad ? 'bad' : 'ok' }, bad ? '✗ out of step' : '✓ in step')),
          h('div', { class: 'sy-buttons' }, ...(page ? [button('edit', 'Edit'), button('team', 'Change team'), button('delete', 'Delete')] : [button('restore', 'Put back')]))),
        says('The wiki says', there, 'This page was deleted.', ''),
        says('A search returns', here, 'Nothing.', bad ? 'bad' : ''));
    }));
    // The buttons were drawn again: give the keyboard its place back.
    if (focus) {
      const [id] = focus.split(' ');
      (this.querySelector(`[data-does="${focus}"]`) ?? this.querySelector(`[data-does^="${id} "]`))?.focus();
    }
    this.log.textContent = this.said;
    this.found.className = `sy-log sy-wide ${total(found) ? 'bad' : 'ok'}`;
    this.found.textContent = `Audit against the wiki: ${found.missing.length} missing, ${found.stale.length} stale, ${plural(found.orphans.length, 'orphan')}.`;
    const plan = makePlan(chunks, this.notes);
    const [e, p, d] = [plan.embed.length, plan.patch.length, plan.delete.length];
    this.next.textContent = e + p + d ? `By its notes, “${JOBS.sync}” would now do: ${plural(e, 'embedding')}, ${plural(p, 'patch', 'patches')}, ${plural(d, 'deletion')}.`
      : `By its notes, “${JOBS.sync}” has nothing to do.${total(found) ? ' The notes are wrong, and no later run will notice.' : ''}`;
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: one-sync-run ---------- */

const DOES = { embed: 'embed and write', patch: 'patch the fields', delete: 'delete the row' };
const DRAWN = 5;

function oneSyncRun(input) {
  if (!input) throw Object.assign(new Error('Change a page above and press Run the job first.'), { notReady: true });
  const { source, rows, notes, job, order, crash } = JSON.parse(input);
  const chunks = chunksOf(source);
  const plan = makePlan(chunks, notes, job);
  const { index: after, notes: signed, events } = runPlan({ chunks, index: rows, notes, plan, order, crash });
  const left = audit(chunks, after);
  const chunkCount = Object.keys(chunks).length;
  const [e, p, d] = [plan.embed.length, plan.patch.length, plan.delete.length];
  const planned = e + p + d;
  // What the full job would do next, by the notes as they are now. Whatever is wrong and not in it stays wrong.
  const repaired = new Set(Object.values(makePlan(chunks, signed)).flat());
  const forgotten = Object.values(left).flat().filter((id) => !repaired.has(id)).length;

  const X = (api, i) => (api.narrow ? 24 : 8 + i * 242);
  const Y = (api, i) => (api.narrow ? 36 + i * 112 : 60);
  const W = (api) => (api.narrow ? 312 : 220);
  const three = (api, parts) => parts.forEach(([id, name, label, opts], i) => {
    api.text(`name-${id}`, X(api, i), Y(api, i) - 12, name, { muted: true });
    api.box(id, X(api, i), Y(api, i), W(api), 64, label, { size: 15, ...opts });
  });

  const compare = (layer, api) => three(api, [
    ['source', 'the wiki', plural(chunkCount, 'chunk'), { k: 'wiki' }],
    ['index', 'the index', plural(Object.keys(rows).length, 'row'), { k: 'index' }],
    ['notes', 'the notes', plural(Object.keys(notes).length, 'fingerprint'), { k: 'notes' }]]);
  const planDrawn = (layer, api) => three(api, [
    ['source', 'embed', String(e), { on: e > 0, sub: 'new text', k: 'plan' }],
    ['index', 'patch', String(p), { on: p > 0, sub: 'same text, new fields', k: 'plan' }],
    ['notes', 'delete', String(d), { on: d > 0, sub: job === 'sync' ? 'gone from the wiki' : 'this job never deletes', k: 'plan' }]]);

  const acting = (event) => (layer, api) => {
    const { kind, id, row, note } = event;
    const gone = kind === 'delete';
    const first = order === 'notes' ? 'notes' : 'index';
    const state = (ok) => (ok ? (gone ? 'removed' : 'written') : (gone ? 'still there' : 'not written'));
    three(api, [
      ['source', 'the wiki', id, { sub: gone ? 'this page is gone' : `text ${fingerprints(chunks[id]).text.slice(0, 6)}`, k: 'chunk' }],
      ['index', first === 'index' ? '1. the index' : '2. the index', state(row), { on: row, cls: row ? '' : 'sy-bad', sub: DOES[kind], k: 'row' }],
      ['notes', first === 'notes' ? '1. the note' : '2. the note', state(note), { on: note, cls: note ? '' : 'sy-bad', sub: gone ? 'forget the chunk' : 'fingerprint', k: 'note' }]]);
  };
  const result = (layer, api) => three(api, [
    ['source', 'missing', String(left.missing.length), { cls: left.missing.length ? 'sy-bad' : '', sub: 'in the wiki, not in the index', k: 'audit' }],
    ['index', 'stale', String(left.stale.length), { cls: left.stale.length ? 'sy-bad' : '', sub: 'there, but old', k: 'audit' }],
    ['notes', 'orphans', String(left.orphans.length), { cls: left.orphans.length ? 'sy-bad' : '', sub: 'in the index, not in the wiki', k: 'audit' }]]);

  const shown = events.length > DRAWN ? [...events.slice(0, DRAWN - 1), events.at(-1)] : events;
  const said = ({ kind, id, row, note }) => {
    if (row && note) return kind === 'delete' ? `${id}: the row is deleted, then the note.` : `${id}: ${kind === 'embed' ? 'a new vector' : 'new fields'}. Row and note are written.`;
    return note ? `${id}: the note is signed. Then the process dies.` : `${id}: the process dies before the row is written.`;
  };
  return {
    height: 170,
    steps: [
      { caption: `The job “${JOBS[job]}” starts. ${job === 'all' ? 'It does not look at its notes.' : 'It compares the wiki with its notes.'}`, why: 'It does not look into the index at all.', render: compare,
        data: { wiki: Object.keys(chunks), index: Object.keys(rows), notes } },
      { caption: `The plan: ${plural(e, 'embedding')}, ${plural(p, 'patch', 'patches')}, ${plural(d, 'deletion')}.`, why: planned ? `${chunkCount - e} of ${chunkCount} chunks need no call to the model.` : 'Every fingerprint is the same as last time.', render: planDrawn, data: { plan },
        ask: { q: `The wiki has ${chunkCount} chunks now. How many of them does this job embed?`, kind: 'number', accept: e, reveal: job === 'all' ? `${e}. This job ignores its notes and pays for every chunk.` : `${e}. Only a new or changed text needs a new vector. A new date or team does not.` } },
      ...shown.map((event, i) => ({
        caption: said(event),
        why: event.row && event.note ? (events.length > DRAWN && i === DRAWN - 1 ? `${events.length - DRAWN} more like these came before it.` : undefined)
          : event.note ? 'The next run will read this note and skip the chunk.' : 'There is no note, so the next run will do it again.',
        render: acting(event), data: { chunk: event.id, row: event.row ? 'done' : 'not done', note: event.note ? 'done' : 'not done' },
      })),
      { caption: total(left) ? `The audit finds ${plural(total(left), 'chunk')} out of step.` : 'The audit finds nothing out of step.',
        why: !total(left) ? undefined : forgotten === total(left) ? 'By its notes, the full job would not repair any of this.' : forgotten ? `The next full run repairs ${total(left) - forgotten}. ${forgotten} will stay, because the notes say “done”.` : 'The next run of the full job repairs all of it.',
        render: result, data: { audit: left },
        ask: { q: 'Compare the index with the wiki. How many chunks are missing, stale or orphans now, all together?', kind: 'number', accept: total(left), reveal: `${total(left)}: ${left.missing.length} missing, ${left.stale.length} stale, ${plural(left.orphans.length, 'orphan')}.` } },
    ],
  };
}

if (!customElements.get('sync-box')) customElements.define('sync-box', SyncBox);
window.LA.flows.register('one-sync-run', oneSyncRun);
