// "Project: a voice assistant": the <voice-desk> and the flow "voice-turn".
// The example numbers and the functions between the two marks are copied from code/_lib/voice_desk.py. Change both.
//
// Where audio goes: nowhere. The microphone is used only when the browser can recognise speech ON THE DEVICE
// (processLocally = true), and the voice only when the browser says it is local (localService = true).
// There is no fetch, no upload and no recording in this file. Typing always works.

/* --- logic: compared with the Python --- */
const BUDGET = { silence: 500, stt: 200, first_word: 400, per_word: 50, tts: 150 };
const TARGET = 1500;
const ANSWER = 'Your order left the shop this morning. It should reach you on Friday. Do you want a message when it is close?';
const SPEAK_PER_WORD = 350;
const PAUSES = [120, 700, 150, 400, 90];

const wordsOf = (text) => text.split(/\s+/).filter(Boolean);
const piecesOf = (text) => text.match(/\S+\s*/g) ?? [];

/** Feed it pieces. It gives back each sentence as soon as it is complete. */
function cutter() {
  let held = '';
  return {
    push(piece) {
      held += piece;
      if (!/[.?!]$/.test(held.trimEnd())) return null;
      const out = held.trim();
      held = '';
      return out;
    },
    rest() { const out = held.trim(); held = ''; return out || null; },
  };
}
function sentences(pieces) {
  const cut = cutter();
  return [...pieces.map((p) => cut.push(p)), cut.rest()].filter(Boolean);
}
/** The model's writing time before the voice can start. */
function writingTime(budget, answer, stream) {
  const whole = piecesOf(answer);
  const words = stream ? wordsOf(sentences(whole)[0] ?? '').length : whole.length;
  return budget.first_word + (words - 1) * budget.per_word;
}
const firstSound = (budget, answer, stream = true) => budget.silence + budget.stt + writingTime(budget, answer, stream) + budget.tts;
const heard = (answer, playedMs, perWord = SPEAK_PER_WORD) => wordsOf(answer).slice(0, Math.floor(Math.max(0, playedMs) / perWord)).join(' ');
const turns = (pauses, silence) => 1 + pauses.filter((gap) => gap >= silence).length;
/* --- end of logic --- */

/** The answers. A few rules of ours about a shop that does not exist. Not a model. */
function rules(text) {
  const t = text.toLowerCase();
  if (/\b(day|when|friday)\b/.test(t)) return 'Friday. I can send you a message in the morning. Shall I?';
  if (/\b(order|parcel|where)\b/.test(t)) return ANSWER;
  if (/\b(stop|no|thanks|thank)\b/.test(t)) return 'Okay.';
  return 'I am a few rules, not a model. Ask me where your order is. Or ask me which day it comes.';
}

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
const ms = (n) => `${Math.round(n).toLocaleString('en-US')} ms`;

const CSS = `
voice-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
voice-desk section { padding: var(--box); }
voice-desk section + section { border-top: 1px solid var(--line); }
.part voice-desk h4 { margin: 0 0 .5rem; }
voice-desk p { margin: 0; line-height: 1.55; }
voice-desk .vd-soft { color: var(--muted); font-size: .9375rem; }
voice-desk .vd-fields { display: grid; grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr)); gap: .8rem 1rem; margin: 1rem 0; }
voice-desk .vd-fields label { display: block; font-size: .875rem; line-height: 1.4; color: var(--muted); }
voice-desk input:is([type=number], [type=text]) { width: 100%; min-height: 2.75rem; margin-top: .25rem; }
voice-desk .vd-check { display: flex; gap: .6rem; align-items: flex-start; line-height: 1.5; margin: .75rem 0; }
voice-desk .vd-check input { flex: none; width: 1.15rem; height: 1.15rem; margin-top: .2rem; }
voice-desk .vd-row { display: flex; flex-wrap: wrap; gap: .6rem; align-items: end; margin-top: .75rem; }
voice-desk .vd-row label { flex: 1 1 14rem; font-size: .875rem; color: var(--muted); }
voice-desk .vd-total { font-weight: 600; }
voice-desk .vd-answer { min-height: 3.2rem; margin-top: 1rem; }
voice-desk ul { margin: .5rem 0 0; padding: 0; list-style: none; }
voice-desk li { margin: 0; padding: .3rem 0; line-height: 1.5; overflow-wrap: anywhere; }
.vd-bar { fill: var(--line); } .vd-bar.on { fill: var(--accent); }
.vd-line { stroke: var(--muted); stroke-dasharray: 4 4; }`;
if (!document.getElementById('voice-desk-css')) document.head.append(h('style', { id: 'voice-desk-css' }, CSS));

const FIELDS = [
  ['silence', 'Silence before we decide you have finished'], ['stt', 'Speech to text'], ['first_word', 'Model: first word'],
  ['per_word', 'Model: each further word'], ['tts', 'Text to speech: first sound'], ['stop', 'You interrupt, after the first sound'],
];
const START = { ...BUDGET, stop: 1900, stream: true };
const LANG = 'en-US';
const ERRORS = {
  'not-allowed': 'The browser did not allow the microphone. Typing works the same way.',
  'no-speech': 'No speech was detected. Try again, or type.',
  'audio-capture': 'No microphone was found. Typing works the same way.',
  'language-not-supported': 'This browser cannot recognise English on this device. Typing works the same way.',
};

class VoiceDesk extends HTMLElement {
  connectedCallback() {
    if (this.budget) return;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.budget = { ...START };
    this.turnNo = 0;
    this.live = null;          // the answer being written or spoken
    this.log = [];
    this.timers = new Set();
    this.ui = {};
    this.append(this.budgetPart(), this.talkPart());
    this.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.live) { e.preventDefault(); this.bargeIn(); } });
    this.drawBudget();
    this.findVoice();
    this.findEars();
  }

  disconnectedCallback() {
    this.turnNo += 1;
    this.live = null;
    this.timers?.forEach(clearTimeout);
    this.timers?.clear();
    this.ears?.abort();
    if (this.voice) speechSynthesis.cancel();
  }

  get value() { return this.budget ? JSON.stringify(this.budget) : undefined; }

  /* ----- part 1: the example budget ----- */

  budgetPart() {
    const { ui } = this;
    ui.fields = {};
    const fields = FIELDS.map(([key, name]) => {
      const box = h('input', { type: 'number', min: key === 'per_word' ? 1 : 0, max: 10000, step: 10, inputmode: 'numeric', oninput: () => {
        const n = Math.round(Number(box.value));
        const good = box.value.trim() !== '' && Number.isFinite(n) && n >= (key === 'per_word' ? 1 : 0) && n <= 10000;
        box.setAttribute('aria-invalid', String(!good));
        if (good) { this.budget[key] = n; this.changed(); }
      } });
      ui.fields[key] = box;
      return h('label', {}, `${name} (ms)`, box);
    });
    ui.stream = h('input', { type: 'checkbox', onchange: () => { this.budget.stream = ui.stream.checked; this.changed(); } });
    ui.total = h('p', { class: 'vd-total', role: 'status' });
    ui.pauses = h('p', { class: 'vd-soft' });
    const reset = h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.budget = { ...START }; this.fill(); this.changed(); } }, 'Reset');
    this.fill();
    return h('section', { 'aria-label': 'The budget' }, h('h4', {}, 'The budget of one turn'),
      h('p', { class: 'vd-soft' }, 'Example numbers, chosen by us. Nobody measured them.'),
      h('div', { class: 'vd-fields' }, ...fields),
      h('label', { class: 'vd-check' }, ui.stream, 'Start speaking after the first sentence, while the rest is being written'),
      ui.total, ui.pauses, h('div', { class: 'vd-row' }, reset));
  }

  fill() {
    for (const [key] of FIELDS) { this.ui.fields[key].value = this.budget[key]; this.ui.fields[key].removeAttribute('aria-invalid'); }
    this.ui.stream.checked = this.budget.stream;
  }

  changed() {
    this.drawBudget();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  drawBudget() {
    const total = firstSound(this.budget, ANSWER, this.budget.stream);
    const over = total - TARGET;
    this.ui.total.textContent = `First sound after ${ms(total)}. Target ${ms(TARGET)}: ${over > 0 ? `${ms(over)} over` : `${ms(-over)} to spare`}.`;
    const n = turns(PAUSES, this.budget.silence);
    this.ui.pauses.textContent = `One spoken request with pauses of ${PAUSES.join(', ')} ms is taken as ${n} turn${n === 1 ? '' : 's'}.`;
  }

  /* ----- part 2: talk or type ----- */

  talkPart() {
    const { ui } = this;
    ui.text = h('input', { type: 'text', autocomplete: 'off', maxlength: 300 });
    ui.text.value = 'Where is my order?';
    ui.send = h('button', { type: 'submit', class: 'btn primary' }, 'Send');
    ui.stop = h('button', { type: 'button', class: 'btn', disabled: true, onclick: () => this.bargeIn() }, 'Interrupt (Esc)');
    ui.mic = h('button', { type: 'button', class: 'btn', hidden: true, onclick: () => this.listen() }, 'Talk');
    ui.pack = h('button', { type: 'button', class: 'btn', hidden: true, onclick: () => this.fetchPack() }, 'Download the speech pack');
    ui.earsNote = h('p', { class: 'vd-soft' }, 'Checking whether this browser can recognise speech on this device…');
    ui.aloud = h('input', { type: 'checkbox', disabled: true });
    ui.voiceNote = h('span', {}, 'Speak the answers aloud');
    ui.status = h('p', { class: 'vd-soft', role: 'status' });
    ui.answer = h('p', { class: 'vd-answer' });
    ui.times = h('ul');
    ui.log = h('ul');
    const form = h('form', { class: 'vd-row', onsubmit: (e) => { e.preventDefault(); this.ask(ui.text.value, null); } },
      h('label', {}, 'Your message', ui.text), ui.send, ui.stop, ui.mic, ui.pack);
    return h('section', { 'aria-label': 'Talk or type' }, h('h4', {}, 'Talk or type'),
      h('p', { class: 'vd-soft' }, 'The answers come from a few rules of ours about a shop that does not exist. They appear at a pace set by a timer. No audio leaves this browser, and nothing is recorded.'),
      form, ui.earsNote, h('label', { class: 'vd-check' }, ui.aloud, ui.voiceNote), ui.status, ui.answer,
      h('h4', { style: 'margin-top:1rem' }, 'This turn, timed in your browser'), ui.times,
      h('h4', { style: 'margin-top:1rem' }, 'What a model would be sent next time'), ui.log);
  }

  findVoice() {
    const { ui } = this;
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      ui.voiceNote.textContent = 'This browser cannot speak. Answers are shown as text.';
      return;
    }
    const look = () => {
      // localService false means the text would go to a remote service, so those voices are not used.
      this.voice = speechSynthesis.getVoices().find((v) => v.localService && /^en\b/i.test(v.lang)) ?? null;
      ui.aloud.disabled = !this.voice;
      if (!this.voice) ui.aloud.checked = false;
      ui.voiceNote.textContent = this.voice ? 'Speak the answers aloud, with a voice of this device' : 'No English voice on this device. Answers are shown as text.';
    };
    look();
    speechSynthesis.addEventListener?.('voiceschanged', look);
  }

  async findEars() {
    const { ui } = this;
    const Ears = window.SpeechRecognition || window.webkitSpeechRecognition;
    const no = (why) => { ui.mic.hidden = true; ui.pack.hidden = true; ui.earsNote.textContent = `${why} So this page takes typing only.`; };
    if (!Ears) return no('This browser has no speech recognition.');
    // Without this check the browser may send the audio to a server. We do not offer that.
    if (typeof Ears.available !== 'function' || !('processLocally' in Ears.prototype)) return no('This browser may send your voice to a server and cannot promise to keep it here.');
    let state;
    try { state = await Ears.available({ langs: [LANG], processLocally: true }); } catch { state = 'unavailable'; }
    if (state === 'available') {
      this.Ears = Ears;
      ui.mic.hidden = false;
      ui.pack.hidden = true;
      ui.earsNote.textContent = 'Talk is on: speech is recognised on this device, in English. Your browser will ask for the microphone.';
    } else if ((state === 'downloadable' || state === 'downloading') && typeof Ears.install === 'function') {
      this.PackEars = Ears;
      ui.pack.hidden = false;
      ui.earsNote.textContent = 'This browser can recognise English on this device after it downloads a language pack. The page cannot see its size. Typing works now.';
    } else no('This browser cannot recognise English on this device.');
    return undefined;
  }

  async fetchPack() {
    const { ui } = this;
    ui.pack.disabled = true;
    ui.earsNote.textContent = 'Your browser is downloading the language pack.';
    let ok = false;
    try { ok = await this.PackEars.install({ langs: [LANG], processLocally: true }); } catch { /* said below */ }
    ui.pack.disabled = false;
    if (ok) this.findEars(); else ui.earsNote.textContent = 'The download did not work. Typing works the same way.';
  }

  listen() {
    const { ui } = this;
    if (this.ears) { this.ears.stop(); return; }
    if (this.live) this.bargeIn();          // talking over the answer stops it first, so the microphone never hears our own voice
    const ears = new this.Ears();
    ears.lang = LANG;
    ears.interimResults = true;
    ears.processLocally = true;
    if (ears.processLocally !== true) { ui.status.textContent = 'This browser would not keep the audio here, so the microphone stays off.'; return; }
    this.ears = ears;
    let said = '', quietAt = null, textAt = null, problem = '';
    ears.addEventListener('start', () => { ui.status.textContent = 'Listening. Press again when you have finished.'; });
    ears.addEventListener('speechend', () => { quietAt = performance.now(); });
    ears.addEventListener('result', (e) => {
      const all = [...e.results];
      ui.text.value = all.map((r) => r[0].transcript).join('').trim();
      if (all.every((r) => r.isFinal)) { said = ui.text.value; textAt = performance.now(); }
    });
    ears.addEventListener('error', (e) => { problem = ERRORS[e.error] ?? (e.error === 'aborted' ? '' : `Speech recognition stopped: ${e.error}.`); });
    ears.addEventListener('end', () => {
      this.ears = null;
      ui.mic.textContent = 'Talk';
      if (!this.isConnected) return;
      if (said) this.ask(said, quietAt !== null && textAt >= quietAt ? textAt - quietAt : undefined);
      else ui.status.textContent = problem || 'Nothing was recognised. Try again, or type.';
    });
    try { ears.start(); ui.mic.textContent = 'I have finished'; } catch (error) { this.ears = null; ui.status.textContent = `The microphone did not start: ${error.message}`; }
  }

  later(fn, wait) {
    const id = setTimeout(() => { this.timers.delete(id); fn(); }, wait);
    this.timers.add(id);
  }

  /** One turn. `listened`: null when typed, undefined when spoken but the browser did not say when speech ended. */
  ask(text, listened) {
    const { ui } = this;
    const words = text.trim();
    if (!words) { ui.status.textContent = 'Type a message first.'; return; }
    if (this.live) this.bargeIn();
    const turn = ++this.turnNo;
    const live = { turn, text: '', parts: [], written: false, sent: performance.now(), listened, first: null, sentence: null, voiceAsked: null, sound: null, aloud: ui.aloud.checked && !!this.voice };
    this.live = live;
    this.log.push(['user', words]);
    ui.text.value = '';
    ui.answer.textContent = '';
    ui.stop.disabled = false;
    ui.status.textContent = 'Answering.';
    const cut = cutter();
    const pieces = piecesOf(rules(words));
    const next = (i) => {
      if (turn !== this.turnNo) return;          // late: this answer was cut off
      live.first ??= performance.now();
      live.text += pieces[i];
      ui.answer.textContent = live.text;
      const done = cut.push(pieces[i]);
      if (done) { live.sentence ??= performance.now(); this.say(live, done); }
      if (i + 1 < pieces.length) this.later(() => next(i + 1), BUDGET.per_word);
      else { const rest = cut.rest(); if (rest) this.say(live, rest); live.written = true; this.maybeFinish(live); }
      this.drawTurn(live);
    };
    this.later(() => next(0), BUDGET.first_word);
    this.drawTurn(live);
  }

  say(live, sentence) {
    if (!live.aloud) return;
    const part = { text: sentence, chars: 0, done: false };
    live.parts.push(part);
    const u = new SpeechSynthesisUtterance(sentence);
    u.voice = this.voice;
    u.lang = this.voice.lang;
    const mine = () => live.turn === this.turnNo;
    u.addEventListener('start', () => { if (mine() && live.sound === null) { live.sound = performance.now(); this.drawTurn(live); } });
    // Not every browser fires this. Without it only whole sentences count as heard.
    u.addEventListener('boundary', (e) => { if (mine()) part.chars = Math.max(part.chars, e.charIndex || 0); });
    const over = () => { if (!mine()) return; part.done = true; this.maybeFinish(live); };
    u.addEventListener('end', over);
    u.addEventListener('error', () => { if (mine()) { live.failed = true; over(); } });
    live.voiceAsked ??= performance.now();
    part.utterance = u;                         // keeps the object alive until it has ended
    speechSynthesis.speak(u);
  }

  maybeFinish(live) {
    if (live !== this.live || !live.written || live.parts.some((p) => !p.done)) return;
    this.live = null;
    this.log.push(['assistant', live.text.trim()]);
    this.ui.stop.disabled = true;
    this.ui.status.textContent = `${live.failed ? 'The voice failed. The answer is in the text. ' : ''}Finished: ${live.text.trim()}`;
    this.drawTurn(live);
  }

  bargeIn() {
    const { live, ui } = this;
    if (!live) return;
    this.turnNo += 1;                           // first: every later word and event of this answer is now late
    this.live = null;
    if (live.aloud) speechSynthesis.cancel();
    const kept = live.aloud ? live.parts.map((p) => (p.done ? p.text : p.text.slice(0, p.chars).trim())).filter(Boolean).join(' ') : live.text.trim();
    if (kept) this.log.push(['assistant', `${kept} [interrupted]`]);
    ui.stop.disabled = true;
    ui.status.textContent = kept ? `Stopped. Kept what was ${live.aloud ? 'spoken' : 'shown'}: ${kept}` : 'Stopped before anything was heard. Nothing is kept of that answer.';
    this.drawTurn(live);
  }

  drawTurn(live) {
    const gap = (a, b) => (a !== null && b !== null ? ms(b - a) : 'not yet');
    const rows = [
      ['From the end of your speech to the text', live.listened === null ? 'typed, so none' : live.listened === undefined ? 'this browser did not say' : ms(live.listened)],
      ['First word (our timer)', gap(live.sent, live.first)],
      ['First whole sentence (our timer)', gap(live.sent, live.sentence)],
      ['From the first sentence to the first sound', live.aloud ? gap(live.voiceAsked, live.sound) : 'voice off'],
    ];
    this.ui.times.replaceChildren(...rows.map(([name, value]) => h('li', {}, `${name}: ${value}`)));
    this.ui.log.replaceChildren(...this.log.map(([role, text]) => h('li', {}, h('strong', {}, `${role}: `), text)));
  }
}

/* ---------- flow: voice-turn ---------- */

function voiceTurn(input) {
  const b = input ? JSON.parse(input) : START;
  const writing = writingTime(b, ANSWER, b.stream);
  const stages = [
    ['silence', 'wait for silence', b.silence], ['stt', 'speech to text', b.stt],
    ['model', b.stream ? 'model: first sentence' : 'model: whole answer', writing], ['tts', 'text to speech', b.tts],
  ];
  const total = firstSound(b, ANSWER, b.stream);
  const said = heard(ANSWER, b.stop);
  const count = wordsOf(said).length;
  const all = wordsOf(ANSWER).length;
  const scale = Math.max(total, TARGET);

  const bars = (upTo) => (layer, api) => {
    const width = api.W - 40;
    const px = (t) => 20 + (t / scale) * width;
    let at = 0;
    stages.forEach(([id, name, time], i) => {
      const start = at;
      at += time;
      if (i > upTo) return;
      const y = 16 + i * 46;
      api.text(`t-${id}`, 20, y + 6, `${name}: ${ms(time)}`, { k: id, muted: i < upTo });
      api.h('rect', { 'data-id': `bar-${id}`, class: `vd-bar${i === upTo ? ' on' : ''}`, x: px(start), y: y + 14, width: Math.max(px(at) - px(start), 1), height: 14, rx: 3 });
    });
    api.h('line', { 'data-id': 'target', class: 'vd-line', x1: px(TARGET), x2: px(TARGET), y1: 10, y2: 196 });
    api.text('target-text', Math.min(px(TARGET), api.W - 20), 214, `target ${ms(TARGET)}`, { anchor: 'end', muted: true });
  };
  const wrapWords = (text, n) => wordsOf(text).reduce((lines, w) => {
    const last = lines.at(-1);
    if (last && `${last} ${w}`.length <= n) lines[lines.length - 1] = `${last} ${w}`; else lines.push(w);
    return lines;
  }, []);
  const playback = (stopped) => (layer, api) => {
    const lines = wrapWords(ANSWER, api.narrow ? 36 : 70);
    let seen = 0;
    lines.forEach((line, i) => {
      const words = wordsOf(line);
      const mine = Math.max(0, Math.min(words.length, count - seen));
      seen += words.length;
      if (!stopped) { api.text(`l-${i}`, 20, 40 + i * 28, line, { k: 'answer' }); return; }
      const n = api.h('text', { 'data-id': `l-${i}`, class: 'ft', x: 20, y: 40 + i * 28 });
      const span = (text, opacity) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'tspan'); s.textContent = text; s.setAttribute('fill-opacity', opacity); n.append(s); };
      span(words.slice(0, mine).join(' ') + (mine && mine < words.length ? ' ' : ''), 1);
      span(words.slice(mine).join(' '), 0.4);
    });
    if (stopped) api.text('cut', 20, 56 + lines.length * 28, `heard: ${count} of ${all} words`, { on: true, k: 'heard' });
  };
  const memory = (layer, api) => {
    wrapWords(said ? `assistant: ${said} [interrupted]` : 'nothing: no word was finished', api.narrow ? 36 : 70)
      .forEach((line, i) => api.text(`m-${i}`, 20, 40 + i * 28, line, { k: 'history' }));
  };

  return {
    height: 226,
    steps: [
      { caption: 'You stop talking. Nothing can start until we are sure.', render: bars(0), data: { silence: ms(b.silence) } },
      { caption: 'The words become text.', render: bars(1), data: { stt: ms(b.stt) } },
      { caption: b.stream ? 'The model writes one sentence. That is enough to start.' : 'The model writes the whole answer before we start.', render: bars(2), data: { model: ms(writing) } },
      { caption: `First sound after ${ms(total)}.`, why: total > TARGET ? `${ms(total - TARGET)} over the target.` : `${ms(TARGET - total)} to spare.`, render: bars(3), data: { tts: ms(b.tts), total: ms(total) },
        ask: { q: `Text to speech takes ${b.tts} ms. After how many ms in total does the person hear something?`, kind: 'number', accept: total, reveal: stages.map((s) => s[2]).join(' + ') + ` = ${total}.` } },
      { caption: 'The voice plays the answer.', why: `Our example voice needs ${SPEAK_PER_WORD} ms for a word.`, render: playback(false), data: { answer: ANSWER } },
      { caption: `You interrupt after ${ms(b.stop)}. The sound stops at once.`, render: playback(true), data: { heard: said || 'nothing' },
        ask: { q: `You interrupt ${b.stop} ms after the first sound. How many whole words did you hear?`, kind: 'number', accept: count, reveal: `${b.stop} ÷ ${SPEAK_PER_WORD}, rounded down, and never more than ${all}: ${count}.` } },
      { caption: 'The conversation keeps only what was heard.', why: 'The next request to the model carries this line.', render: memory, data: { history: said ? `${said} [interrupted]` : 'nothing' } },
    ],
  };
}

if (!customElements.get('voice-desk')) customElements.define('voice-desk', VoiceDesk);
window.LA.flows.register('voice-turn', voiceTurn);
