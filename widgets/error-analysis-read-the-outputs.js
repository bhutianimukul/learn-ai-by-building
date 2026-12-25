// "Error analysis 1: read the outputs" lesson: the <trace-reader> and the flow "read-one-trace".
// The traces and our notes come from widgets/error-notes-data.js. No model runs here: the replies are a recording.
import { BY_ID, EXTRA, FACTS, NOTES, SOURCE, TRACES, h, keywordOk, loadNotes, matched, quoted, saveNotes, wrap } from './error-notes-data.js';

// Eight picked by hand: no question repeats and every version appears. Then the rest, in the order of the log.
const FIRST = ['v2-12', 'v1-01', 'v3-03', 'v4-11', 'v1-08', 'v2-05', 'v3-07', 'v4-02'];
const ORDER = [...FIRST, ...TRACES.map((t) => t.id).filter((id) => !FIRST.includes(id))];

/** The reader's notes as a Python dictionary, for Step 3. A JSON string is also a valid Python string. */
const asPython = (mine) => {
  const rows = Object.entries(mine).filter(([, x]) => x.send === false && x.note.trim());
  return rows.length ? `my_notes = {\n${rows.map(([id, x]) => `    "${id}": ${JSON.stringify(x.note.trim())},`).join('\n')}\n}` : '';
};

/** What the reader did so far, and how often the verdict is ours too. */
function tally(mine) {
  const done = Object.entries(mine).filter(([, x]) => x.send !== null);
  return { read: done.length, not: done.filter(([, x]) => !x.send).length, same: done.filter(([id, x]) => x.send === !(id in NOTES)).length };
}

/* ---------- <trace-reader> ---------- */

const CSS = `
.part > trace-reader { max-width: var(--wide); clear: right; }
trace-reader { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
trace-reader :is(p, ul) { margin: 0; }
trace-reader section { padding: var(--box); }
trace-reader section + section { border-top: 1px solid var(--line); }
trace-reader .tr-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
trace-reader .tr-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .5rem 1rem; }
trace-reader .tr-bar b { font-variant-numeric: tabular-nums; }
trace-reader .tr-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
trace-reader .btn[aria-pressed=true] { border-color: var(--text); box-shadow: inset 0 0 0 1px var(--text); }
trace-reader .tr-main { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
trace-reader .tr-main > * + * { border-left: 1px solid var(--line); }
trace-reader .tr-label { display: block; margin: 0 0 .25rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
trace-reader .tr-label:not(:first-child) { margin-top: 1rem; }
trace-reader .tr-reply { padding: .7rem .85rem; border: 1px solid var(--control); border-radius: 8px; background: var(--bg); line-height: 1.6; overflow-wrap: anywhere; }
trace-reader ul { padding-left: 1.1rem; font-size: .9375rem; line-height: 1.5; }
trace-reader li { margin: 0 0 .15rem; }
trace-reader textarea { min-height: 6.5rem; }
trace-reader .tr-ours { margin-top: 1rem; padding-top: 1rem; border-top: 1px solid var(--line); line-height: 1.6; }
trace-reader pre { margin: .75rem 0 0; background: var(--bg); white-space: pre-wrap; overflow-wrap: anywhere; }
@container (max-width: 680px) {
  trace-reader .tr-main { grid-template-columns: minmax(0, 1fr); }
  trace-reader .tr-main > * + * { border-left: 0; border-top: 1px solid var(--line); }
}
.tr-rect { fill: var(--bg); stroke: var(--line); }
.tr-rect.now { stroke: var(--accent); stroke-width: 2; }
.tr-rect.hit { stroke: var(--bad); stroke-width: 1.5; }
.ft.tr-bad { fill: var(--bad); } .ft.tr-ok { fill: var(--ok); }`;
if (!document.getElementById('trace-reader-css')) document.head.append(h('style', { id: 'trace-reader-css' }, CSS));

class TraceReader extends HTMLElement {
  connectedCallback() {
    if (this.mine) return;
    this.mine = loadNotes();
    this.at = 0;
    const uid = `tr-${Math.random().toString(36).slice(2, 8)}`;
    // The flow follows this element's own events only, not each key pressed in the box.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });

    this.where = h('b', { role: 'status' });
    this.prev = h('button', { type: 'button', class: 'btn', onclick: () => this.go(this.at - 1) }, 'Previous');
    this.next = h('button', { type: 'button', class: 'btn', onclick: () => this.go(this.at + 1) }, 'Next reply');
    this.question = h('p');
    this.reply = h('p', { class: 'tr-reply' });
    this.told = h('ul');
    this.box = h('textarea', { id: `${uid}-n`, rows: 4, placeholder: 'What is wrong, in your own words', oninput: () => { this.row().note = this.box.value; this.save(); } });
    // The selection is read when the button is pressed down, before a press can clear it.
    const remember = () => { this.picked = this.selected(); };
    this.quote = h('button', { type: 'button', class: 'btn', onpointerdown: remember, onclick: () => this.addQuote() }, 'Quote the selected words');
    this.quoteSays = h('p', { class: 'tr-note', role: 'status' });
    this.verdicts = [['I would send it', true], ['I would not send it', false]].map(([label, send]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => this.decide(send) }, label);
      b.send = send;
      return b;
    });
    this.ours = h('div', { 'aria-live': 'polite' });
    this.sum = h('p', { role: 'status' });
    this.python = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'Your notes as Python' });
    this.clear = h('button', { type: 'button', class: 'btn ghost', onclick: () => this.wipe() }, 'Delete my notes');

    this.append(
      h('section', { 'aria-label': 'Which reply' },
        h('div', { class: 'tr-bar' }, this.where, h('div', { class: 'tr-buttons' }, this.prev, this.next)),
        h('p', { class: 'tr-note', style: 'margin-top:.5rem' }, SOURCE)),
      h('div', { class: 'tr-main' },
        h('section', { 'aria-label': 'The trace' },
          h('span', { class: 'tr-label' }, 'The customer wrote'), this.question,
          h('span', { class: 'tr-label' }, 'The model replied'), this.reply,
          h('span', { class: 'tr-label' }, 'The model was told: answer in one or two short sentences, using only these facts'), this.told),
        h('section', { 'aria-label': 'Your note' },
          h('label', { class: 'tr-label', for: this.box.id }, 'Your note'), this.box,
          this.quote, this.quoteSays,
          h('span', { class: 'tr-label' }, 'Your verdict'),
          h('div', { class: 'tr-buttons', role: 'group', 'aria-label': 'Your verdict' }, ...this.verdicts),
          this.ours)),
      h('section', { 'aria-label': 'Your reading so far' },
        h('div', { class: 'tr-bar' }, this.sum, this.clear),
        h('details', { style: 'margin-top:.75rem' }, h('summary', {}, 'Your notes as Python'), this.python)));
    this.draw();
  }

  get trace() { return BY_ID.get(ORDER[this.at]); }
  get value() {
    if (!this.mine) return undefined;
    const x = this.mine[this.trace.id];
    return JSON.stringify({ id: this.trace.id, note: x && x.send === false ? x.note.trim() : '' });
  }

  row() { return (this.mine[this.trace.id] ??= { note: '', send: null }); }

  save() {
    saveNotes(Object.fromEntries(Object.entries(this.mine).filter(([, x]) => x.note.trim() || x.send !== null)));
    this.drawSum();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  go(i) {
    if (i < 0 || i >= ORDER.length) return;
    this.at = i;
    this.quoteSays.textContent = '';
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  decide(send) {
    this.row().send = send;
    this.save();
    this.draw();
  }

  wipe() {
    if (!window.confirm('Delete all the notes you wrote here?')) return;
    this.mine = {};
    this.save();
    this.draw();
  }

  selected() {
    const s = window.getSelection();
    return s && s.rangeCount && this.reply.contains(s.anchorNode) && this.reply.contains(s.focusNode) ? s.toString().trim() : '';
  }

  addQuote() {
    const words = this.selected() || this.picked || '';
    this.picked = '';
    if (!words) { this.quoteSays.textContent = 'Select some words in the reply first, or type them between double quotes.'; return; }
    this.quoteSays.textContent = '';
    const piece = `"${words.replace(/^"+|"+$/g, '')}"`;
    this.box.value = this.box.value.trim() ? `${this.box.value.trimEnd()} ${piece} ` : `${piece} `;
    this.row().note = this.box.value;
    this.save();
    this.box.focus();
  }

  drawSum() {
    const { read, not, same } = tally(this.mine);
    this.sum.textContent = read
      ? `You have read ${read} of ${ORDER.length}. You would not send ${not}. Your verdict is the same as ours on ${same} of ${read}.`
      : `You have read 0 of ${ORDER.length}.`;
    this.python.textContent = asPython(this.mine) || 'No notes yet. A note appears here when you would not send the reply.';
    this.clear.hidden = !Object.keys(this.mine).length;
  }

  draw() {
    const t = this.trace;
    const x = this.mine[t.id];
    this.where.textContent = `Reply ${this.at + 1} of ${ORDER.length} · ${t.id}`;
    this.prev.disabled = this.at === 0;
    this.next.disabled = this.at === ORDER.length - 1;
    this.question.textContent = t.question;
    this.reply.textContent = t.reply;
    this.told.replaceChildren(...[...FACTS, ...EXTRA[t.version]].map((f) => h('li', {}, f)));
    this.box.value = x?.note ?? '';
    const send = x?.send ?? null;
    this.verdicts.forEach((b) => b.setAttribute('aria-pressed', String(b.send === send)));
    const note = NOTES[t.id];
    this.ours.replaceChildren(...(send === null ? [] : [h('div', { class: 'tr-ours' },
      h('span', { class: 'tr-label' }, note ? 'We would not send it. Our note:' : 'We would send it.'),
      note ? h('p', {}, note) : null,
      h('p', { class: 'tr-note', style: 'margin-top:.5rem' }, `The old keyword check ${keywordOk(t) ? 'passes' : 'fails'} this reply.`))]));
    this.drawSum();
  }
}

/* ---------- flow: read-one-trace ---------- */

/** Sentences of a reply. A full stop inside a number, such as 2.50, does not end one. */
const sentences = (text) => text.split(/(?<=[.!?])\s+/);

function readOneTrace(input) {
  const { id, note: mine } = input ? JSON.parse(input) : { id: 'v1-01', note: '' };
  const t = BY_ID.get(id);
  if (!t) throw new Error('Open a reply above first.');
  const ours = NOTES[id];
  const parts = sentences(t.reply);
  const pieces = ours ? quoted(ours) : [];
  const hits = parts.map((s) => pieces.filter((p) => s.includes(p)));
  const word = matched(t);

  /** Texts in boxes, one under the other. Each keeps its id, so it travels between steps. Returns the next free y. */
  const block = (api, key, y, text, { cls = '', colour = '', title } = {}) => {
    const lines = wrap(text, api.narrow ? 42 : 84);
    const top = title ? y + 20 : y;
    if (title) api.text(`${key}-title`, 8, y + 12, title, { muted: true, size: 13, k: null });
    api.h('rect', { 'data-id': `${key}-box`, class: `tr-rect ${cls}`, x: 6, y: top, width: api.W - 12, height: lines.length * 20 + 16, rx: 8 });
    lines.forEach((line, i) => api.text(`${key}-${i}`, 18, top + 23 + i * 20, line, { size: 14, k: null, cls: colour }));
    return top + lines.length * 20 + 16 + 12;
  };
  const list = (api, y, state) => parts.reduce((at, s, i) => block(api, `s${i}`, at, s, state(i)), y);

  return {
    height: 260,
    steps: [
      {
        caption: 'One request, with what the model was told.', data: { trace: id, told: [...FACTS, ...EXTRA[t.version]], question: t.question, reply: t.reply },
        render: (layer, api) => {
          let y = block(api, 'told', 6, `Six facts${EXTRA[t.version].length ? ', and a note for staff' : ''}. Use only these, in one or two short sentences.`, { title: 'told' });
          y = block(api, 'asked', y, t.question, { title: 'asked' });
          api.text('replied-title', 8, y + 12, 'replied', { muted: true, size: 13, k: null });
          list(api, y + 20, () => ({}));
        },
      },
      {
        caption: word ? `The check finds “${word}” and passes the reply.` : 'The check finds none of its words and fails the reply.',
        why: 'It looks for one thing and stops there.', data: { looks_for: t.wanted, found: word ?? 'nothing' },
        render: (layer, api) => {
          const y = block(api, 'asked', 6, `Looks for: ${t.wanted.slice(0, 3).join(' or ')}`, { title: 'the check', colour: word ? 'tr-ok' : 'tr-bad' });
          list(api, y, (i) => (word && parts[i].toLowerCase().includes(word) ? { cls: 'now' } : {}));
        },
      },
      ...parts.map((s, i) => ({
        caption: `A person reads sentence ${i + 1} of ${parts.length}.`,
        why: hits[i].length ? `Our note quotes this one: “${hits[i].join('”, “')}”.` : 'Our note quotes nothing here.',
        data: { sentence: s },
        ask: i ? undefined : {
          q: 'Before we read it: did we decide to send this reply, or not?', choices: ['send it', 'not send it'], accept: ours ? 'not send it' : 'send it',
          reveal: ours ? 'We would not send it. The next steps show the words that made us stop.' : 'We would send it. We found nothing to note.',
        },
        render: (layer, api) => { list(api, 6, (j) => ({ cls: j === i ? (hits[j].length ? 'hit' : 'now') : j < i && hits[j].length ? 'hit' : '' })); },
      })),
      {
        caption: ours || mine ? 'The result of reading is a note, not a score.' : 'Read, and nothing to note. That is a result too.',
        why: mine ? 'Yours comes first.' : '', data: { ...(mine ? { your_note: mine } : {}), our_note: ours ?? 'none: we would send it' },
        render: (layer, api) => {
          let y = list(api, 6, (j) => ({ cls: hits[j].length ? 'hit' : '' }));
          if (mine) y = block(api, 'mine', y + 4, mine, { title: 'your note', cls: 'now' });
          block(api, 'ours', y + 4, ours ?? 'None. We would send it.', { title: 'our note', cls: mine ? '' : 'now' });
        },
      },
    ],
  };
}

if (!customElements.get('trace-reader')) customElements.define('trace-reader', TraceReader);
window.LA.flows.register('read-one-trace', readOneTrace);
