// "Design: correction, waiting and undo" lesson: the <turn-desk> box and the flow "late-pieces".
// The streams are scripted in this file and driven by a clock. No model runs and nothing is sent.
// The first part is a port of code/8-building/ux-correction-and-undo.py. Change both together.

/* ---------- the state behind the screen ---------- */

export const newState = (question) => ({ versions: [{ question, text: '', end: null }], shown: 0, trail: [] });
/** guard: a piece goes to the answer it was written for. Without it, to whatever is on screen. True when the text changed. */
export function onPiece(state, run, piece, guard = true) {
  const version = state.versions[guard ? run : state.shown];
  if (guard && version.end !== null) return false;
  version.text += piece;
  return true;
}
export function stop(state) {
  const version = state.versions[state.shown];
  if (version.end === null) version.end = 'stopped';
}
export function newVersion(state, question) {
  stop(state);
  const old = state.shown;
  state.trail.push(old);
  state.versions.push({ question: question || state.versions[old].question, text: '', end: null });
  state.shown = state.versions.length - 1;
}
export function undo(state) {
  if (!state.trail.length) return;
  stop(state);
  state.shown = state.trail.pop();
}
/** known: {pieces, lastPieceAt, end}. now: whole seconds since the request. */
export function status(known, now) {
  if (known.end) return 'Finished.';
  if (!known.pieces) return `Request sent. No text yet after ${now} s.`;
  return `Last new text ${now - known.lastPieceAt} s ago.`;
}
export function script(known, now) {
  if (known.end) return 'Done.';
  return now < 3 ? 'Reading your question…' : now < 6 ? 'Writing your answer…' : 'Almost done…';
}

/* ---------- the scripted streams ---------- */

const QUESTION = 'Can I cancel my booking?';
const FIRST = ['Yes, you', ' can cancel', ' the booking.', ' The deposit', ' is', ' not returned.'];
const SECOND = ['You can', ' cancel until', ' Friday, and', ' you lose', ' the deposit.'];
const piecesFor = (question, n) => (question !== QUESTION
  ? ['This is a', ' scripted text.', ' It only', ' repeats what', ' you asked:', ` “${question}”`]
  : n % 2 ? SECOND : FIRST);
const FIRST_WAIT = 1500;      // ms before the first piece
const GAP = 800;              // ms between pieces
const ON_THE_WAY = 2;         // pieces that still arrive after a stop
const GIVE_UP = 10;           // seconds without text after which the page calls the connection lost
const ENDS = { stopped: 'stopped by you, not complete', lost: 'connection lost, not complete', finished: 'finished' };

/* ---------- <turn-desk> ---------- */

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

const CSS = `
.part > turn-desk { max-width: var(--wide); clear: right; }
turn-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
turn-desk :is(p, ol, fieldset) { margin: 0; padding: 0; border: 0; min-width: 0; }
turn-desk section { display: grid; gap: .9rem; padding: var(--box); min-width: 0; }
turn-desk section + section { border-top: 1px solid var(--line); }
turn-desk .td-label, turn-desk legend { display: block; margin-bottom: .3rem; padding: 0; font-weight: 600; }
turn-desk .td-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
turn-desk input[type=text] { width: 100%; min-height: 2.75rem; box-sizing: border-box; }
turn-desk .td-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
turn-desk .btn { min-height: 2.75rem; }
turn-desk .btn[aria-disabled=true] { border-color: var(--line); background: transparent; color: var(--muted); cursor: not-allowed; }
turn-desk .td-answer { display: grid; gap: .5rem; padding: .9rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
turn-desk .td-text { min-height: 4.8em; line-height: 1.6; overflow-wrap: anywhere; }
turn-desk .td-wait { min-height: 1.5em; font: 400 .875rem/1.5 var(--mono); }
turn-desk .td-choices label { display: flex; align-items: center; gap: .5rem; min-height: 2.75rem; cursor: pointer; }
turn-desk .td-log { max-height: 13rem; overflow-y: auto; list-style: none; font: 400 .8125rem/1.7 var(--mono); }
turn-desk .td-log li { margin: 0; overflow-wrap: anywhere; }
turn-desk .bad { color: var(--bad); }
.fb.td-bad { stroke: var(--bad); } .ft.td-bad { fill: var(--bad); }`;

class TurnDesk extends HTMLElement {
  connectedCallback() {
    if (this.answerText) { this.clock ??= setInterval(() => this.tick(), 100); return; }
    if (!document.getElementById('turn-desk-css')) document.head.append(h('style', { id: 'turn-desk-css' }, CSS));
    const id = `td-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    // A button that goes out of use stays focusable, so that a keyboard user does not lose their place.
    const button = (label, act, cls = 'btn') => h('button', { type: 'button', class: cls, onclick: (e) => { if (e.currentTarget.getAttribute('aria-disabled') !== 'true') act(); } }, label);
    this.state = null;
    this.runs = [];
    this.log = [];
    this.done = undefined;
    this.question = h('input', { id: `${id}-q`, type: 'text', maxlength: 120, value: QUESTION, autocomplete: 'off', onkeydown: (e) => { if (e.key === 'Enter' && !e.isComposing) this.ask(); } });
    this.askButton = button('Ask', () => this.ask(), 'btn primary');
    this.stopButton = button('Stop', () => this.act('stop'));
    this.againButton = button('Regenerate', () => this.act('regenerate'));
    this.undoButton = button('Undo', () => this.act('undo'));
    this.cutButton = button('Cut the connection', () => this.act('cut'), 'btn ghost');
    this.label = h('p', { class: 'td-note', role: 'status' });
    this.answerText = h('p', { class: 'td-text' });
    this.waiting = h('p', { class: 'td-wait' });
    this.guard = h('input', { type: 'checkbox', checked: true });
    this.timer = h('input', { type: 'checkbox', onchange: () => this.draw() });
    this.list = h('ol', { class: 'td-log', tabindex: '0', role: 'region', 'aria-label': 'What happened' });
    this.append(
      h('section', { 'aria-label': 'Question and answer' },
        h('div', {}, h('label', { class: 'td-label', for: `${id}-q` }, 'Your question'), this.question),
        h('div', { class: 'td-buttons' }, this.askButton),
        h('div', { class: 'td-answer' }, this.label, this.answerText, this.waiting),
        h('div', { class: 'td-buttons' }, this.stopButton, this.againButton, this.undoButton, this.cutButton)),
      h('section', { 'aria-label': 'How the page is built' },
        h('fieldset', { class: 'td-choices' }, h('legend', {}, 'How the page is built'),
          h('label', {}, this.guard, h('span', {}, 'Each piece goes to the answer it was written for')),
          h('label', {}, this.timer, h('span', {}, 'The waiting text comes from a timer')))),
      h('section', { 'aria-label': 'Log' }, h('p', { class: 'td-label' }, 'What happened'), this.list));
    this.clock = setInterval(() => this.tick(), 100);
    this.draw();
  }

  disconnectedCallback() { clearInterval(this.clock); this.clock = null; }

  /** The events so far, once nothing more is coming. */
  get value() { return this.done; }

  ask() {
    const question = this.question.value.trim();
    if (!question) { this.question.focus(); return; }
    if (this.state) { this.act('edit', question); return; }
    this.state = newState(question);
    this.note({ kind: 'ask', question });
    this.send();
    this.draw();
  }

  act(kind, question) {
    if (!this.state) return;
    const { state } = this;
    if (kind === 'cut') {
      this.runs.forEach((r) => { r.pieces = []; r.dead = true; });
      this.note({ kind });
    } else {
      // The server learns of a stop a little later: two more pieces are already on their way.
      const open = this.runs[state.shown];
      if (state.versions[state.shown].end === null) { open.pieces = open.pieces.slice(0, ON_THE_WAY); open.cancelled = true; }
      if (kind === 'stop') stop(state);
      if (kind === 'undo') undo(state);
      if (kind === 'regenerate' || kind === 'edit') newVersion(state, question);
      this.note({ kind, question: state.versions[state.shown].question });
      if (kind === 'regenerate' || kind === 'edit') this.send();
      this.question.value = state.versions[state.shown].question;
    }
    this.draw();
  }

  send() {
    const now = performance.now();
    const n = this.state.versions.length - 1;
    this.runs.push({ sent: now, next: now + FIRST_WAIT, pieces: [...piecesFor(this.state.versions[n].question, n)], arrived: 0, lastAt: null });
  }

  /** What the page knows about the answer on screen, in whole seconds. */
  known() {
    const run = this.runs[this.state.shown];
    const seconds = (t) => Math.floor((t - run.sent) / 1000);
    const now = seconds(performance.now());
    return { now, known: { pieces: run.arrived, lastPieceAt: run.lastAt === null ? null : seconds(run.lastAt), end: this.state.versions[this.state.shown].end } };
  }

  tick() {
    if (!this.state) return;
    const now = performance.now();
    let changed = false;
    this.runs.forEach((run, i) => {
      while (run.pieces.length && now >= run.next) {
        const piece = run.pieces.shift();
        const guard = this.guard.checked;
        const target = guard ? i : this.state.shown;
        const late = this.state.versions[i].end !== null;
        const kept = onPiece(this.state, i, piece, guard);
        run.arrived += 1;
        run.lastAt = run.next;
        run.next += GAP;
        this.note({ kind: 'piece', run: i, piece, guard, kept, target, late });
        changed = true;
        if (!run.pieces.length && !run.cancelled && this.state.versions[i].end === null) {
          this.state.versions[i].end = 'finished';
          this.note({ kind: 'finished', run: i });
        }
      }
      const version = this.state.versions[i];
      if (version.end === null && run.dead && now - (run.lastAt ?? run.sent) >= GIVE_UP * 1000) {
        version.end = 'lost';
        this.note({ kind: 'lost', run: i });
        changed = true;
      }
    });
    if (changed) this.draw(); else this.drawWaiting();
    const busy = this.runs.some((r) => r.pieces.length) || this.state.versions.some((v) => v.end === null);
    if (!busy && this.fresh) {
      this.fresh = false;
      this.done = JSON.stringify(this.log);
      this.dispatchEvent(new Event('input', { bubbles: true }));
    }
  }

  note(event) {
    this.start ??= performance.now();
    this.log.push(event);
    this.fresh = true;
    const text = sentence(event);
    const at = ((performance.now() - this.start) / 1000).toFixed(1);
    this.list.append(h('li', { class: event.kind === 'piece' && event.kept && (event.late || event.target !== event.run) ? 'bad' : null }, `${at} s  ${text}`));
    this.list.scrollTop = this.list.scrollHeight;
  }

  drawWaiting() {
    let text = '';
    if (this.state && this.state.versions[this.state.shown].end === null) {
      const { now, known } = this.known();
      text = this.timer.checked ? script(known, now) : status(known, now);
    }
    if (this.waiting.textContent !== text) this.waiting.textContent = text;
  }

  draw() {
    const { state } = this;
    const on = (button, yes) => button.setAttribute('aria-disabled', String(!yes));
    const version = state?.versions[state.shown];
    const label = !state ? 'No question asked yet.' : `Answer ${state.shown + 1} of ${state.versions.length}: ${version.end ? ENDS[version.end] : 'being written'}.`;
    if (this.label.textContent !== label) this.label.textContent = label;
    this.answerText.textContent = version?.text ?? '';
    this.askButton.textContent = state ? 'Ask with this text' : 'Ask';
    this.undoButton.textContent = state?.trail.length ? `Undo: back to answer ${state.trail.at(-1) + 1}` : 'Undo';
    on(this.stopButton, version && version.end === null);
    on(this.againButton, Boolean(state));
    on(this.undoButton, Boolean(state?.trail.length));
    on(this.cutButton, version && version.end === null);
    this.drawWaiting();
  }
}

/** One event of the log in words. */
function sentence(e) {
  const n = (i) => `answer ${i + 1}`;
  switch (e.kind) {
    case 'ask': return `you asked "${e.question}"`;
    case 'edit': return `you changed the question: "${e.question}"`;
    case 'regenerate': return 'you asked for another answer';
    case 'stop': return 'you pressed Stop';
    case 'undo': return 'you pressed Undo';
    case 'cut': return 'the connection was cut. The page is not told';
    case 'finished': return `${n(e.run)}: the end arrived`;
    case 'lost': return `${n(e.run)}: ${GIVE_UP} s without text, so the page calls it lost`;
    default: return `piece "${e.piece.trim()}" for ${n(e.run)}: ${e.kept ? `added to ${n(e.target)}` : 'dropped'}`;
  }
}

/* ---------- flow: late-pieces ---------- */

const MOST = 14;

function wrap(text, width, max) {
  const out = [''];
  for (const w of text.split(/\s+/)) if (!out.at(-1) || `${out.at(-1)} ${w}`.length <= width) out[out.length - 1] = `${out.at(-1)} ${w}`.trim(); else out.push(w);
  return (out.length > max ? ['…', ...out.slice(out.length - max + 1)] : out).map((s) => (s.length > width ? `${s.slice(0, width - 1)}…` : s)).join('\n');
}

function latePieces(input) {
  const events = typeof input === 'string' && input ? JSON.parse(input) : null;
  if (!events) throw Object.assign(new Error('Press Ask above, then Stop or Regenerate while the text arrives. The player shows it when nothing more is coming.'), { notReady: true });
  // Replay the reader's events with the same functions.
  let state = null;
  const frames = events.map((e) => {
    if (e.kind === 'ask') state = newState(e.question);
    if (e.kind === 'stop') stop(state);
    if (e.kind === 'undo') undo(state);
    if (e.kind === 'regenerate' || e.kind === 'edit') newVersion(state, e.question);
    if (e.kind === 'piece') onPiece(state, e.run, e.piece, e.guard);
    if (e.kind === 'finished' || e.kind === 'lost') state.versions[e.run].end = e.kind;
    return { e, state: structuredClone(state) };
  });
  const shown = frames.slice(-MOST);
  let asked = false;
  const steps = shown.map(({ e, state: s }, i) => {
    const wrong = e.kind === 'piece' && e.kept && (e.late || e.target !== e.run);
    const late = e.kind === 'piece' && (wrong || !e.kept);
    const render = (layer, api) => {
      const first = Math.max(0, s.versions.length - 3);
      const x = api.narrow ? 10 : 250;
      const w = api.narrow ? 340 : 460;
      const top = api.narrow ? 86 : 12;
      s.versions.slice(first).forEach((v, j) => {
        const k = first + j;
        const here = k === s.shown;
        api.box(`v${k}`, x, top + j * 84, w, 74, wrap(v.text || '(no text)', api.narrow ? 40 : 54, 2), {
          on: here, dim: !here, size: 14, k: 'answers', cls: wrong && k === e.target ? 'td-bad' : '',
          sub: `answer ${k + 1}${here ? ', on screen' : ''}: ${v.end ?? 'being written'}` });
      });
      if (e.kind !== 'piece') {
        api.text('event', 12, api.narrow ? 40 : 50, { ask: 'you: ask', edit: 'you: new question', regenerate: 'you: regenerate', stop: 'you: stop', undo: 'you: undo', cut: 'connection cut', finished: 'the end arrived', lost: 'given up' }[e.kind], { size: 16, k: 'event' });
        return;
      }
      api.box('piece', 10, 12, api.narrow ? 170 : 176, 56, e.piece.trim().slice(0, 18), { sub: `for answer ${e.run + 1}`, size: 14, k: 'event', dim: !e.kept, cls: late ? 'td-bad' : '' });
      const row = e.target - first;
      if (e.kept && row >= 0) {
        if (api.narrow) api.arrow('way', 200, 40, 330, top + row * 84 - 2, { cls: wrong ? 'td-bad' : '' });
        else api.arrow('way', 190, 40, 246, top + row * 84 + 37, {});
      }
      if (!e.kept) api.text('dropped', api.narrow ? 194 : 40, api.narrow ? 46 : 94, 'dropped', { size: 15, k: 'event' });
    };
    const step = {
      caption: `${sentence(e)[0].toUpperCase()}${sentence(e).slice(1)}.`,
      why: wrong ? (e.target === e.run ? 'This answer had already ended, and it grew.' : 'It was written for another answer. Now two answers share one text.') : late ? `Answer ${e.run + 1} had already ended when this piece arrived.` : i === 0 && frames.length > MOST ? `The last ${MOST} of ${frames.length} events.` : '',
      render,
      data: { event: e, answers: s.versions.map((v) => ({ text: v.text, end: v.end })), 'on screen': s.shown + 1 },
    };
    if (late && !asked) {
      asked = true;
      const [drop, add] = ['it is dropped', 'it is added to the text on screen'];
      step.ask = { q: `A piece for answer ${e.run + 1} arrives late. In the page as you built it, what happens?`, choices: [drop, add], accept: e.kept ? add : drop, reveal: e.kept ? 'It is added to whatever is on screen: your page did not look at its number.' : 'It is dropped: its own answer has ended.' };
    }
    return step;
  });
  return { height: 270, steps };
}

if (!customElements.get('turn-desk')) customElements.define('turn-desk', TurnDesk);
window.LA.flows.register('late-pieces', latePieces);
