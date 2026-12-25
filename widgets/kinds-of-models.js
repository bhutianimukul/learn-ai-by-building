// "Base, chat and reasoning models" lesson: the <kinds-play> box and the flow "three-lanes".
// The base and chat models run in the reader's browser. Recordings of the three example prompts stand in for them when
// they are not loaded, and the reasoning model (570 MB) is always a recording. Every recording is labelled.
import { localModel } from '../js/local-model.js';

const LIMIT = 40; // new tokens
const LONGEST = 180; // prompt tokens: the model reads 256, and the template and the reply need room too
const RUNTIME_MB = 6; // counted in both downloads, fetched once
const PROMPTS = ['What is the capital of France?', 'hello', 'A shop sells pens at 3 for $2. How much do 12 pens cost?'];
const KINDS = {
  base: { kind: 'small', word: 'Base', name: 'Base · SmolLM2-135M' },
  chat: { kind: 'chat', word: 'Chat', name: 'Chat · SmolLM2-135M-Instruct' },
};

/* ---------- recordings ---------- */

const RECORDED = 'recording · 25 December 2026 · WebGPU, q4f16 · likeliest token at each step · limit 40 tokens';
const END = '<|im_end|>';
// [tokens in, tokens out, what it wrote], for each model, with the template off and on.
const TAPES = {
  [PROMPTS[0]]: {
    base: {
      off: [7, 40, '\n\nThe capital of France is the capital of the country. The capital is the capital of the country.\n\nWhat is the capital of the United States?\n\nThe capital of the United'],
      on: [37, 40, 'What is the capital of the United States?nourishing\nnourishingassistant\nWhat is the capital of the United Kingdom?nourishing\nnourishingassistant\nWhat is the capital of the'],
    },
    chat: { off: [7, 1, END], on: [37, 8, `The capital of France is Paris.${END}`] },
  },
  [PROMPTS[1]]: {
    base: {
      off: [1, 40, ' fit the\nparticulars of the whole, and the whole of the parts, and the\nwhole of the parts, and the whole of the parts, and the whole of the\nparts,'],
      on: [31, 40, '\nI am a helpful AI assistant named Hugging Facepite\n\nI am a helpful AI assistant named Hugging Facepite\n\nI am a helpful AI assistant named Hugging Facepite\n\n'],
    },
    chat: {
      off: [1, 10, `, and the function should return the result.${END}`],
      on: [31, 33, `Hello! I'm here to help you with your math homework. What's been on your mind? Do you have a problem that you'd like to solve?${END}`],
    },
  },
  [PROMPTS[2]]: {
    base: {
      off: [20, 40, '\n\n(a) $1.20\n(b) $1.40\n(c) $1.60\n(d) $1.80\n(e'],
      on: [50, 40, 'A shop sells pens at 3 for $1. How much do 12 pens cost?\n\n## Problem 2:\n\nA shop sells pens at 3 for $1.'],
    },
    chat: {
      off: [20, 1, END],
      on: [50, 40, 'To find the cost of 12 pens, you can divide the cost of 12 by the price of 3. \n\n12 pens * 3/4 = 12/'],
    },
  },
};
const chatText = (p) => `<|im_start|>system\nYou are a helpful AI assistant named SmolLM, trained by Hugging Face<|im_end|>\n<|im_start|>user\n${p}<|im_end|>\n<|im_start|>assistant\n`;
const qwenText = (p) => `<|im_start|>user\n${p}<|im_end|>\n<|im_start|>assistant\n`;

function tape(prompt, which, template) {
  const [tokensIn, tokensOut, text] = TAPES[prompt][which][template ? 'on' : 'off'];
  return { received: template ? chatText(prompt) : prompt, tokensIn, text, tokensOut, stoppedBy: text.endsWith(END) ? 'end' : 'length', recording: true };
}

// What the reasoning model wrote. Counts are from its own tokenizer; the thinking count includes both markers.
const THOUGHTS = {
  [PROMPTS[0]]: { tokensIn: 15, thinking: 150, answer: 11, seconds: 6.4, raw: "<think>\nOkay, so I need to find out the capital of France. Let me think... I remember that France is a country in Europe, right? And I think the capital is Paris. But wait, is that correct? Let me make sure. I know that Paris is the main city in France, so maybe that's the answer. But wait, sometimes people might confuse other countries. For example, in some countries, like in the United States, the capital is Washington D.C. So maybe in France, the capital is also a city, but not the same as in the US. So if I'm thinking about the capital of France, it's definitely Paris. I think that's right. So the answer should be Paris.\n</think>\n\nThe capital of France is **Paris**.<|im_end|>" },
  [PROMPTS[1]]: { tokensIn: 9, thinking: 70, answer: 13, seconds: 2.6, raw: "<think>\nOkay, the user just said \"hello\". I need to respond appropriately. Since the user is probably testing or just greeting, I should acknowledge their greeting. Maybe say \"Hello! How can I help you today?\" to show interest. Keep it friendly and open-ended. Let me make sure the response is welcoming and not too formal.\n</think>\n\nHello! How can I help you today? 😊<|im_end|>" },
  [PROMPTS[2]]: { tokensIn: 28, thinking: 389, answer: 88, seconds: 15.8, raw: "<think>\nOkay, so there's this shop that sells pens for $2 for 3 pens. The question is asking how much 12 pens cost. Hmm, let me think about how to approach this.\n\nFirst, maybe I should figure out the cost of one pen first. If 3 pens cost $2, then one pen would cost $2 divided by 3. Let me write that down: 2 divided by 3. That would be approximately $0.6667 each. But maybe I should keep it as a fraction for exactness.\n\nSo, if 3 pens cost $2, then the price per pen is $2/3. Then, for 12 pens, I need to multiply that rate by 12. So, 12 times (2/3). Let me calculate that. 12 divided by 3 is 4, so 4 times 2 is $8. So, 12 pens would cost $8. Let me check that again to make sure.\n\nAlternatively, maybe I can think in terms of units. If 3 pens cost $2, then per 1 pen, it's $2/3. So, for 12 pens, it's 12 times $2/3. Which is the same as 12*(2/3) = (12*2)/3 = 24/3 = 8. Yep, same answer. So, that seems right.\n\nWait, another way: 3 pens cost $2. So, 3 pens = $2. So, 12 pens would be 12 divided by 3 times $2. Which is 4 times $2, which is $8. Yep, same result. So, regardless of the method, it seems like the answer is $8. So, I think that's correct.\n</think>\n\nTo find the cost of 12 pens at a 3-for-$2 ratio:\n\n1. Calculate the cost per pen:  \n   $2 (total for 3 pens) ÷ 3 = $2/3 per pen.\n\n2. Multiply by 12 pens:  \n   $2/3 × 12 = $8.\n\n**Answer:** The cost of 12 pens is $8.<|im_end|>" },
};

/* ---------- small helpers ---------- */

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
const count = (n) => `${n.toLocaleString('en')} token${n === 1 ? '' : 's'}`;
const MARKER = /(<\|[a-z_]+\|>)/;
const newline = () => h('span', { class: 'kp-nl', 'aria-hidden': 'true' }, '↵');

/** Text with its line breaks marked. */
function lines(text, cls) {
  const out = h('span', { class: cls });
  text.split('\n').forEach((line, i) => { if (i) out.append(newline(), '\n'); out.append(line); });
  return out;
}

/** What a model received: the reader's words plain, everything the template added quiet, its markers in the accent colour. */
function drawReceived(received, prompt) {
  const at = received === prompt ? 0 : received.indexOf('user\n') + 5;
  const added = (s) => s.split(MARKER).map((x) => (MARKER.test(x) ? h('span', { class: 'kp-mark' }, x) : lines(x, 'kp-added')));
  return [...added(received.slice(0, at)), lines(prompt), ...added(received.slice(at + prompt.length))];
}

/** What a model wrote: line breaks at the start as ↵↵, the end marker as a chip. */
function drawWrote(text) {
  const end = /<\|(im_end|endoftext)\|>$/.exec(text)?.[0] ?? '';
  const body = text.slice(0, text.length - end.length);
  const lead = /^\n*/.exec(body)[0].length;
  return [...Array.from({ length: lead }, newline), lines(body.slice(lead)), end ? h('span', { class: 'kp-chip' }, end) : null].filter(Boolean);
}
const WHY = {
  end: 'it wrote the end marker.', length: `it reached our limit of ${LIMIT} tokens.`, signal: 'you pressed Stop.',
};

/* ---------- one load for every box on the page ---------- */

const shared = new EventTarget(); // 'change' whenever the state below changes
const state = { loading: false, error: '', progress: {}, backend: {} };
const changed = () => shared.dispatchEvent(new Event('change'));
const loaded = () => localModel.isReady('small') && localModel.isReady('chat');

async function loadBoth() {
  if (state.loading || loaded()) return;
  Object.assign(state, { loading: true, error: '', progress: {} });
  changed();
  try {
    for (const { kind } of Object.values(KINDS)) { // one after the other: it needs less memory, and the runtime is fetched once
      const { backend } = await localModel.load(kind, { onProgress: (p) => { state.progress[kind] = p; changed(); } });
      state.backend[kind] = backend;
    }
  } catch (e) { state.error = `${e.message} You can press “Show a recording” instead.`; }
  state.loading = false;
  changed();
}

/** Runs one model on one text and reports every token. */
async function run(which, prompt, template, { signal, onStart, onToken }) {
  const { kind } = KINDS[which];
  const received = template ? await localModel.chatText('chat', [{ role: 'user', content: prompt }]) : prompt;
  const tokensIn = (await localModel.tokenize(kind, received)).ids.length;
  if (tokensIn > LONGEST + (template ? 30 : 0)) throw new Error(`That prompt is ${count(tokensIn)} long. Keep it under ${LONGEST}, so that the reply fits too.`);
  onStart({ received, tokensIn });
  let n = 0;
  const r = await localModel.generate(kind, received, {
    maxNewTokens: LIMIT, temperature: 0, signal,
    onToken: ({ text }) => onToken(text.slice(received.length), ++n),
  });
  return { received, tokensIn, text: r.text.slice(received.length), tokensOut: r.ids.length, stoppedBy: r.stoppedBy, recording: false };
}

/* ---------- <kinds-play> ---------- */

const CSS = `
.part > kinds-play { max-width: var(--wide); }
kinds-play { display: block; clear: right; margin: 0 0 1.75rem; padding: var(--box); border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
kinds-play p { margin: 0; }
kinds-play label, kinds-play .kp-label { display: block; margin: 0 0 .4rem; color: var(--muted); font-size: .875rem; }
kinds-play textarea { box-sizing: border-box; width: 100%; min-height: 4.4rem; margin: 0; }
kinds-play .kp-row { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; margin-top: .75rem; }
kinds-play .kp-row .btn { min-height: 2.75rem; }
kinds-play .kp-row.presets .btn { min-height: 2.25rem; padding: .3rem .75rem; font-size: .875rem; font-weight: 400; text-align: left; }
kinds-play .kp-note { margin-top: .85rem; color: var(--muted); font-size: .9375rem; line-height: 1.5; }
kinds-play .kp-note:empty { display: none; }
kinds-play .kp-note.bad { color: var(--bad); }
kinds-play .kp-loads { display: grid; gap: .75rem; max-width: 30rem; margin-top: 1rem; }
kinds-play .kp-loads p { color: var(--muted); font-size: .875rem; line-height: 1.5; }
kinds-play .kp-meter { height: 6px; margin: .35rem 0; overflow: hidden; border-radius: 3px; background: var(--line); }
kinds-play .kp-meter i { display: block; width: 0; height: 100%; background: var(--text); }
kinds-play .kp-switches { display: flex; flex-wrap: wrap; gap: 1rem 2rem; margin-top: 1rem; }
kinds-play fieldset { min-width: 0; margin: 0; padding: 0; border: 0; }
kinds-play legend { padding: 0; margin-bottom: .4rem; color: var(--muted); font-size: .875rem; }
kinds-play .kp-switch { display: inline-flex; border: 1px solid var(--control); border-radius: 8px; overflow: hidden; }
kinds-play .kp-switch label { display: flex; align-items: center; min-height: 2.75rem; margin: 0; padding: 0 1.1rem; color: var(--muted); font-size: .9375rem; cursor: pointer; }
kinds-play .kp-switch input { position: absolute; opacity: 0; pointer-events: none; }
kinds-play .kp-switch label:has(:checked) { background: #2e2e32; color: var(--text); font-weight: 600; }
kinds-play .kp-switch label:has(:focus-visible) { outline: 2px solid var(--accent); outline-offset: -2px; }
kinds-play .kp-switch label:has(:disabled) { cursor: progress; }
kinds-play .kp-panels { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr)); gap: 1rem 1.5rem; margin-top: 1.25rem; }
kinds-play .kp-panel { display: grid; align-content: start; gap: .8rem; min-width: 0; padding-top: 1rem; border-top: 1px solid var(--line); }
kinds-play .kp-name { font-size: 1rem; font-weight: 600; }
kinds-play .kp-tape { color: var(--muted); font-size: .8125rem; }
kinds-play .kp-text { padding: .7rem .8rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .875rem/1.6 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
kinds-play .kp-text.wait { color: var(--muted); }
kinds-play :is(.kp-added, .kp-nl) { color: var(--muted); }
kinds-play .kp-nl { user-select: none; }
kinds-play .kp-mark { color: var(--accent); }
kinds-play .kp-chip { display: inline-block; padding: 0 .4rem; border: 1px solid var(--accent); border-radius: 5px; color: var(--accent); line-height: 1.45; }
kinds-play .kp-under { margin-top: .35rem; color: var(--muted); font-size: .875rem; line-height: 1.5; font-variant-numeric: tabular-nums; }
@container (max-width: 560px) { kinds-play .kp-panels { grid-template-columns: minmax(0, 1fr); } kinds-play .kp-row:not(.presets) .btn { width: 100%; } }`;
if (!document.getElementById('kinds-play-css')) document.head.append(h('style', { id: 'kinds-play-css' }, CSS));

class KindsPlay extends HTMLElement {
  last = null;

  connectedCallback() {
    this.onShared ||= () => this.sync();
    shared.addEventListener('change', this.onShared);
    if (!this.area) this.build();
    this.sync();
    Promise.all([localModel.probe(), localModel.cached('small'), localModel.cached('chat')]).then(([, small, chat]) => {
      this.have = { small, chat };
      this.sync();
    });
  }

  disconnectedCallback() {
    shared.removeEventListener('change', this.onShared);
    this.abort?.abort();
  }

  get value() { return this.area ? this.area.value : this.getAttribute('prompt') ?? PROMPTS[0]; }

  build() {
    const uid = `kp-${Math.random().toString(36).slice(2, 8)}`;
    this.swap = this.getAttribute('mode') === 'swap';
    // Only a new prompt is news for the flow, so a switch or a button inside stays quiet.
    this.addEventListener('change', (e) => { if (e.target !== this) e.stopPropagation(); });
    this.area = h('textarea', { id: `${uid}-text`, rows: 2, maxlength: 1500, spellcheck: 'false', autocapitalize: 'off', oninput: () => this.promptChanged() });
    this.area.value = this.getAttribute('prompt') ?? PROMPTS[0];
    this.presets = PROMPTS.map((p) => h('button', { type: 'button', class: 'btn', onclick: () => this.setPrompt(p) }, p));
    this.loadButton = h('button', { type: 'button', class: 'btn primary', onclick: () => { this.pressed = true; loadBoth(); } });
    this.sendButton = h('button', { type: 'button', class: 'btn', onclick: () => (this.abort ? this.abort.abort() : this.send()) });
    this.tapeButton = h('button', { type: 'button', class: 'btn', onclick: () => this.showTape() }, 'Show a recording');
    this.bars = Object.fromEntries(Object.values(KINDS).map(({ kind, word }) => {
      const bar = h('i');
      const meter = h('div', { class: 'kp-meter', role: 'progressbar', 'aria-label': `${word} model`, 'aria-valuemin': 0, 'aria-valuemax': 100 }, bar);
      const text = h('p');
      return [kind, { bar, meter, text, row: h('div', {}, h('p', {}, `${word} model`), meter, text) }];
    }));
    this.loads = h('div', { class: 'kp-loads', hidden: true }, ...Object.values(this.bars).map((b) => b.row));
    this.status = h('p', { class: 'kp-note', 'aria-live': 'polite' });
    this.after = h('p', { class: 'kp-note', 'aria-live': 'polite' });
    this.panels = h('div', { class: 'kp-panels', hidden: true });
    this.append(h('div', {}, h('label', { for: this.area.id }, 'Prompt'), this.area),
      h('div', { class: 'kp-row presets', role: 'group', 'aria-label': 'Example prompts' }, ...this.presets));
    if (this.swap) {
      this.pick = { model: 'chat', template: false };
      const choose = (legend, key, options) => h('fieldset', {}, h('legend', {}, legend), h('div', { class: 'kp-switch' },
        ...options.map(([word, v]) => h('label', {}, h('input', { type: 'radio', name: `${uid}-${key}`, checked: this.pick[key] === v, onchange: () => { this.pick[key] = v; this.clear(); } }), word))));
      this.switches = h('div', { class: 'kp-switches' }, choose('Model', 'model', [['Base', 'base'], ['Chat', 'chat']]), choose('Template', 'template', [['On', true], ['Off', false]]));
      this.append(this.switches);
    }
    this.append(h('div', { class: 'kp-row' }, this.loadButton, this.sendButton, this.tapeButton), this.loads, this.status, this.panels, this.after);
  }

  /** Match the controls to what is loaded and what is running. */
  sync() {
    if (!this.area) return;
    const ready = loaded();
    const busy = !!this.abort;
    this.loadButton.hidden = ready;
    this.loadButton.disabled = state.loading;
    this.loadButton.textContent = state.loading ? 'Loading…' : state.error ? 'Try again' : this.loadWords();
    this.sendButton.disabled = !ready;
    this.sendButton.classList.toggle('primary', ready && !busy);
    this.sendButton.textContent = busy ? 'Stop' : this.swap ? 'Run' : 'Send to both';
    this.tapeButton.disabled = busy;
    this.area.disabled = busy;
    for (const b of this.presets) b.disabled = busy;
    this.switches?.querySelectorAll('input').forEach((i) => { i.disabled = busy; });
    this.loads.hidden = !state.loading;
    for (const [kind, b] of Object.entries(this.bars)) {
      const p = state.progress[kind];
      b.bar.style.width = `${(p?.fraction ?? 0) * 100}%`;
      b.meter.setAttribute('aria-valuenow', Math.round((p?.fraction ?? 0) * 100));
      b.text.textContent = p?.text ?? 'Waiting for the first model.';
    }
    if (state.error) this.say(state.error, true);
    else if (ready && !busy && !this.told) {
      this.told = true;
      const slow = Object.values(state.backend).includes('wasm');
      this.say(`Both models are ready, running on ${slow ? 'your processor (WASM). It is slower than a graphics card, so a reply can take a minute' : 'your graphics card (WebGPU)'}.`);
      if (this.pressed && (document.activeElement === document.body || !document.activeElement)) this.sendButton.focus({ preventScroll: true });
    } else if (state.loading) this.say('');
  }

  loadWords() {
    const need = Object.values(KINDS).filter(({ kind }) => !localModel.isReady(kind) && !this.have?.[kind]);
    if (!need.length) return 'Load both models (already downloaded)';
    const mb = need.reduce((n, { kind }) => n + localModel.info(kind).sizeMB, 0) - (need.length - 1) * RUNTIME_MB;
    return `Load both models (about ${Math.round(mb / 10) * 10} MB)`;
  }

  say(text, bad) {
    this.status.classList.toggle('bad', !!bad);
    if (this.status.textContent !== text) this.status.textContent = text;
  }

  setPrompt(p) {
    this.area.value = p;
    this.promptChanged();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  promptChanged() {
    this.clear();
    if (!state.error) this.say('');
  }

  /** The panels belong to one prompt and one setting. */
  clear() {
    this.panels.hidden = true;
    this.panels.replaceChildren();
    this.after.textContent = '';
  }

  panel(which, tape_) {
    const received = h('div', { class: 'kp-text' });
    const inCount = h('p', { class: 'kp-under' });
    const wrote = h('div', { class: 'kp-text wait' }, 'Reading…');
    const outCount = h('p', { class: 'kp-under' });
    const el = h('section', { class: 'kp-panel', 'aria-label': KINDS[which].name },
      h('div', {}, h('p', { class: 'kp-name' }, KINDS[which].name), tape_ ? h('p', { class: 'kp-tape' }, RECORDED) : null),
      h('div', {}, h('p', { class: 'kp-label' }, 'The model received'), received, inCount),
      h('div', {}, h('p', { class: 'kp-label' }, 'It wrote'), wrote, outCount));
    return {
      el,
      start: ({ received: text, tokensIn }, prompt) => { received.replaceChildren(...drawReceived(text, prompt)); inCount.textContent = count(tokensIn); },
      write: (text, n) => { wrote.classList.remove('wait'); wrote.replaceChildren(...drawWrote(text)); outCount.textContent = `${count(n)} so far`; },
      end: (r) => {
        wrote.classList.remove('wait');
        wrote.replaceChildren(...(r.text ? drawWrote(r.text) : ['(nothing)']));
        outCount.textContent = `${count(r.tokensOut)}. Stopped because ${WHY[r.stoppedBy]}`;
      },
    };
  }

  jobs() { return this.swap ? [[this.pick.model, this.pick.template]] : [['base', false], ['chat', true]]; }

  async send() {
    const prompt = this.value;
    if (this.abort || !loaded()) return;
    if (!prompt.trim()) { this.say('Type a prompt first.', true); return; }
    const { signal } = (this.abort = new AbortController());
    this.clear();
    this.say('');
    this.sync();
    const jobs = this.jobs().map(([which, template]) => ({ which, template, panel: this.panel(which, false) }));
    this.panels.replaceChildren(...jobs.map((j) => j.panel.el));
    this.panels.hidden = false;
    try {
      const results = await Promise.all(jobs.map(async ({ which, template, panel }) => {
        const r = await run(which, prompt, template, { signal, onStart: (s) => panel.start(s, prompt), onToken: panel.write });
        panel.end(r);
        return r;
      }));
      if (!signal.aborted) this.done(prompt, jobs, results, false);
    } catch (e) {
      this.abort.abort();
      this.clear();
      this.say(e.message, true);
    } finally {
      this.abort = null;
      this.sync();
    }
  }

  showTape() {
    let note = '';
    if (!TAPES[this.value]) {
      this.setPrompt(PROMPTS[0]);
      note = 'There are recordings for the three example prompts only, so the prompt is now the first one.';
    }
    const prompt = this.value;
    const jobs = this.jobs().map(([which, template]) => ({ which, template, panel: this.panel(which, true) }));
    const results = jobs.map(({ which, template, panel }) => {
      const r = tape(prompt, which, template);
      panel.start(r, prompt);
      panel.end(r);
      return r;
    });
    this.panels.replaceChildren(...jobs.map((j) => j.panel.el));
    this.panels.hidden = false;
    if (!state.error) this.say(note);
    this.done(prompt, jobs, results, true);
  }

  done(prompt, jobs, results, recording) {
    const result = { prompt, recording };
    jobs.forEach(({ which }, i) => { result[which] = results[i]; });
    this.last = result;
    if (this.swap) {
      const { model, template } = this.pick;
      this.after.textContent = `Now try ${model === 'chat' ? 'Base' : 'Chat'} with the template ${template ? 'Off' : 'On'}.`;
      this.dispatchEvent(new CustomEvent('model-play:generated', { bubbles: true, detail: { text: results[0].received + results[0].text } }));
    } else {
      this.after.textContent = 'Both models take the likeliest token at every step.';
      this.dispatchEvent(new CustomEvent('flow:input', { detail: result }));
    }
    this.dispatchEvent(new CustomEvent('kinds-play:result', { bubbles: true, detail: result }));
  }
}
if (!customElements.get('kinds-play')) customElements.define('kinds-play', KindsPlay);

/* ---------- flow: three-lanes ---------- */

const F = 13; // font size of the raw text
const CW = F * 0.602; // width of one character of it
const LH = 18;
const flat = (s) => s.replace(/\n/g, '↵');
const cut = (s, n) => { const c = Array.from(s); return c.length > n ? `${c.slice(0, n - 1).join('')}…` : s; };

/** Splits text into at most `max` lines of `n` characters, at spaces where it can. */
function wrap(s, n, max) {
  const out = [];
  let rest = flat(s).trim();
  while (rest && out.length < max) {
    const c = Array.from(rest);
    if (c.length <= n) { out.push(rest); return out; }
    if (out.length === max - 1) { out.push(cut(rest, n)); return out; }
    const head = c.slice(0, n + 1).join('');
    const at = head.lastIndexOf(' ') > n / 2 ? head.lastIndexOf(' ') : Array.from(head).slice(0, n).join('').length;
    out.push(rest.slice(0, at));
    rest = rest.slice(at).trim();
  }
  return out;
}

function threeLanes(input) {
  const prompt = typeof input === 'object' && input ? input.prompt : String(input ?? PROMPTS[0]);
  const live = [typeof input === 'object' ? input : null, document.querySelector('#kp')?.last].find((r) => r?.prompt === prompt && r.base && r.chat);
  if (!live && !TAPES[prompt]) {
    throw Object.assign(new Error('Press “Send to both” above first, or pick one of the three example prompts.'), { notReady: true });
  }
  const base = live?.base ?? tape(prompt, 'base', false);
  const chat = live?.chat ?? tape(prompt, 'chat', true);
  const own = !!THOUGHTS[prompt]; // the reasoning model was recorded on this very prompt
  const asked = own ? prompt : PROMPTS[2];
  const think = THOUGHTS[asked];
  const total = think.thinking + think.answer;
  const [thinking, answer] = think.raw.replace('<think>\n', '').split('\n</think>\n\n');
  const source = (r) => (r.recording ? RECORDED : 'run just now in your browser');
  const brief = (r) => (r.recording ? 'recording · 25 Dec 2026' : 'live, in your browser'); // the full settings are in the box's data
  const stop = (r) => (r.stoppedBy === 'end' ? 'the model wrote its end marker' : `limit of ${LIMIT} tokens`);
  const plain = (r) => r.text.replace(/<\|(im_end|endoftext)\|>$/, '');

  const geometry = (narrow) => {
    const L = narrow
      ? { x: 52, w: 300, out: 52, ow: 300, model: { x: 4, w: 28 } }
      : { x: 8, w: 280, out: 414, ow: 298, model: { x: 318, w: 66 } };
    L.chars = Math.floor((L.w - 20) / CW);
    L.ochars = Math.floor((L.ow - 20) / CW);
    const heights = { base: 34, chat: 5 * LH + 32, think: 3 * LH + 32 }; // the inputs
    const outs = { base: 3 * LH + 14, chat: 3 * LH + 14, think: 4 * LH + 14 + 8 + 2 * LH + 14 };
    let y = 24;
    L.lanes = {};
    for (const k of ['base', 'chat', 'think']) {
      const iy = y + 26;
      const oy = narrow ? iy + heights[k] + 48 : iy;
      const bottom = Math.max(iy + heights[k] + 22, oy + outs[k] + 22);
      L.lanes[k] = { y, iy, ih: heights[k], oy, bottom };
      y = bottom + 8;
    }
    L.top = 24;
    L.bottom = y - 8;
    return L;
  };
  const cache = {};
  const at = (api) => (cache[api.narrow] ??= geometry(api.narrow));
  const mono = (api, id, x, y, s, o = {}) => api.text(id, x, y, s, { mono: true, size: F, ...o });

  /** The reader's prompt, as the piece that travels from lane to lane. */
  const piece = (api, id, x, y, text, { hidden, on } = {}) => {
    const L = at(api);
    const s = cut(flat(text), L.chars - 1);
    const g = api.g({ 'data-id': id, class: 'fbox', opacity: hidden ? 0 : null });
    g.append(api.h('rect', { x, y, width: Math.max(40, Array.from(s).length * CW + 14).toFixed(1), height: 24, rx: 5, class: `fb${on ? ' on' : ''}` }),
      mono(api, null, x + 7, y + 17, s));
    return g;
  };
  const frame = (api, id, x, y, w, hh, k, dim) => api.box(id, x, y, w, hh, '', { k: k ?? null, dim });

  const lane = (api, k, name, { note, source: from } = {}) => {
    const L = at(api);
    const { iy, oy } = L.lanes[k];
    api.text(`name-${k}`, L.x, iy - 9, name);
    if (note) api.text(`note-${k}`, L.x + 78, iy - 9, note, { muted: true, size: 13 });
    if (from) api.text(`source-${k}`, L.out, oy - 9, from, { muted: true, size: 13 });
  };

  /** s: {base, chat: 0|1|2, think, lit, out: 0..3, key: the lane that opens in the inspector} */
  const draw = (s) => (layer, api) => {
    const L = at(api);
    const { x, w, lanes } = L;
    if (s.start) {
      const py = lanes.base.iy + 5;
      for (const id of ['p-think', 'p-chat']) piece(api, id, x + 8, py, id === 'p-think' ? asked : prompt, { hidden: true });
      piece(api, 'p-base', x + 8, py, prompt, { on: true }).setAttribute('data-k', 'prompt');
      return;
    }
    const m = L.model;
    if (s.model) {
      const g = api.g({ 'data-id': 'model', class: 'fbox' });
      g.append(api.h('rect', { x: m.x, y: L.top, width: m.w, height: L.bottom - L.top, rx: 10, class: `fb${s.lit ? ' on' : ''}` }));
      const cy = (L.top + L.bottom) / 2;
      g.append(api.narrow
        ? api.h('text', { x: m.x + m.w / 2, y: cy, class: 'ft', 'text-anchor': 'middle', 'dominant-baseline': 'central', transform: `rotate(-90 ${m.x + m.w / 2} ${cy})` }, 'model')
        : api.h('text', { x: m.x + m.w / 2, y: cy, class: 'ft', 'text-anchor': 'middle' }, 'model'));
    }
    const into = (k) => {
      const l = lanes[k];
      const y = l.iy + l.ih / 2;
      if (api.narrow) api.arrow(`in-${k}`, x - 2, y, m.x + m.w + 1, y, { on: s.lit });
      else api.arrow(`in-${k}`, x + w + 4, y, m.x - 3, y, { on: s.lit });
    };
    const from = (k) => {
      const l = lanes[k];
      const y = l.oy + 26;
      api.arrow(`out-${k}`, m.x + m.w + 2, y, L.out - 3, y, {});
    };

    // Base: the text as it is.
    const b = lanes.base;
    lane(api, 'base', 'base', { source: s.out >= 1 && brief(base) });
    frame(api, 'in-base-box', x, b.iy, w, b.ih, s.key === 'base' ? 'received' : null);
    piece(api, 'p-base', x + 8, b.iy + 5, prompt, { on: s.key === 'base' });
    api.text('n-base', x, b.iy + b.ih + 16, `${count(base.tokensIn)} in`, { muted: true, size: 13 });

    // Chat: the same words inside a template.
    const c = lanes.chat;
    if (s.chat) {
      lane(api, 'chat', 'chat', { source: s.out >= 2 && brief(chat) });
      const box = frame(api, 'in-chat-box', x, c.iy, w, c.ih, s.key === 'chat' ? 'received' : null);
      const row = (i) => c.iy + 20 + i * LH;
      box.append(
        mono(api, null, x + 10, row(0), '<|im_start|>system', { muted: true }),
        mono(api, null, x + 10, row(1), `${cut('You are a helpful AI assistant named SmolLM, trained by Hugging Face', L.chars - END.length)}${END}`, { muted: true }),
        mono(api, null, x + 10, row(2), '<|im_start|>user', { muted: true }),
        mono(api, null, x + 10, row(4) + 11, END, { muted: true }));
      if (s.chat === 2) {
        mono(api, 'open-chat', x + 10 + 11 * CW, row(4) + 11, '<|im_start|>assistant', { on: true });
        api.text('n-chat', x, c.iy + c.ih + 16, `${count(chat.tokensIn)} in`, { muted: true, size: 13 });
      }
      piece(api, 'p-chat', x + 8, row(2) + 7, prompt, { on: s.key === 'chat' && s.chat === 1 });
    } else piece(api, 'p-chat', x + 8, b.iy + 5, prompt, { hidden: true });

    // Reasoning: another template.
    const r = lanes.think;
    if (s.think) {
      lane(api, 'think', 'reasoning', { note: !own && 'on the pens question', source: s.out >= 3 && 'recording · Qwen3-0.6B · 25 Dec 2026' });
      const box = frame(api, 'in-think-box', x, r.iy, w, r.ih, s.key === 'think' ? 'received' : null);
      const row = (i) => r.iy + 20 + i * LH;
      box.append(
        mono(api, null, x + 10, row(0), '<|im_start|>user', { muted: true }),
        mono(api, null, x + 10, row(2) + 11, `${END} <|im_start|>assistant`, { muted: true }));
      piece(api, 'p-think', x + 8, row(0) + 7, asked, { on: s.key === 'think' });
      api.text('n-think', x, r.iy + r.ih + 16, `${count(think.tokensIn)} in`, { muted: true, size: 13 });
    } else piece(api, 'p-think', x + 8, b.iy + 5, asked, { hidden: true });

    if (s.model) for (const k of ['base', 'chat', 'think']) into(k);

    // What came out.
    const written = (id, l, res, k) => {
      const hh = 3 * LH + 14;
      const box = frame(api, `out-${id}`, L.out, l.oy, L.ow, hh, k);
      const end = res.stoppedBy === 'end';
      const rows = wrap(plain(res), L.ochars, end ? 2 : 3);
      rows.forEach((t, i) => box.append(mono(api, null, L.out + 10, l.oy + 20 + i * LH, t)));
      if (end) box.append(mono(api, null, L.out + 10, l.oy + 20 + rows.length * LH, END, { on: true }));
      api.text(`o-${id}`, L.out, l.oy + hh + 16, `${count(res.tokensOut)} out · ${end ? 'wrote its end marker' : 'stopped by our limit'}`, { muted: true, size: 13 });
      from(id);
    };
    if (s.out >= 1) written('base', b, base, s.key === 'out-base' ? 'wrote' : null);
    if (s.out >= 2) written('chat', c, chat, s.key === 'out-chat' ? 'wrote' : null);
    if (s.out >= 3) {
      const th = 4 * LH + 14;
      const tb = frame(api, 'out-thinking', L.out, r.oy, L.ow, th, 'thinking');
      tb.append(api.text(null, L.out + 10, r.oy + 20, `thinking · ${count(think.thinking)}`, { muted: true }));
      wrap(thinking, L.ochars, 3).forEach((t, i) => tb.append(mono(api, null, L.out + 10, r.oy + 20 + (i + 1) * LH, t, { muted: true })));
      const ay = r.oy + th + 8;
      const ab = frame(api, 'out-answer', L.out, ay, L.ow, 2 * LH + 14, 'answer');
      ab.append(api.text(null, L.out + 10, ay + 20, `answer · ${count(think.answer)}`),
        mono(api, null, L.out + 10, ay + 20 + LH, cut(flat(answer.replace(END, '')), L.ochars - END.length - 1)),
        mono(api, null, L.out + L.ow - 10, ay + 20 + LH, END, { on: true, anchor: 'end' }));
      from('think');
    }
  };

  /** The last step: output tokens as lengths. */
  const drawBars = (layer, api) => {
    const x = api.narrow ? 6 : 120;
    const full = api.narrow ? 270 : 500;
    const scale = full / Math.max(total, base.tokensOut, chat.tokensOut);
    const row = api.narrow ? 72 : 64;
    [['base', 'base', [[base.tokensOut, false]]], ['chat', 'chat', [[chat.tokensOut, false]]], ['think', 'reasoning', [[think.thinking, true], [think.answer, false]]]].forEach(([k, name, parts], i) => {
      const y = 40 + i * row;
      api.text(`name-${k}`, api.narrow ? x : x - 14, api.narrow ? y - 8 : y + 19, name, { anchor: api.narrow ? null : 'end' });
      let at_ = x;
      const g = api.g({ 'data-id': `bar-${k}`, 'data-k': 'output tokens' });
      for (const [n, quiet] of parts) {
        const width = Math.max(2, n * scale);
        g.append(api.h('rect', { x: at_.toFixed(1), y, width: width.toFixed(1), height: 28, rx: 3, style: `fill:var(${quiet ? '--control' : '--text'})` }));
        at_ += width;
      }
      g.append(api.text(null, at_ + 8, y + 19, parts.reduce((n, [v]) => n + v, 0).toLocaleString('en'), {}));
    });
    api.text('key', x, 40 + 3 * row + 4, `Grey is thinking: ${think.thinking} of the ${total}.`, { muted: true });
  };

  const chatEnds = chat.stoppedBy === 'end';
  const choices = [END, '<|im_start|>assistant', '<|im_start|>user'];
  return {
    height: 420,
    steps: [
      { caption: 'One prompt.', data: { prompt }, render: draw({ start: true }) },
      { caption: 'A base model receives your text as it is.', why: 'Nothing is added.', data: { received: base.received, tokens: base.tokensIn }, render: draw({ key: 'base' }) },
      {
        caption: 'A chat model receives it inside a template.', why: 'The quiet lines are added by code, on every request.',
        data: { received: chat.received.replace(/<\|im_start\|>assistant\n$/, ''), added_by: 'the chat template' }, render: draw({ key: 'chat', chat: 1 }),
      },
      {
        caption: 'The last line opens the assistant’s turn.', why: 'Nobody has replied yet. The model’s continuation will be the reply.',
        data: { received: chat.received, tokens: chat.tokensIn }, render: draw({ key: 'chat', chat: 2 }),
        ask: {
          q: 'One more line is added at the very end of the chat model’s input. Which one?', choices, accept: ['<|im_start|>assistant'],
          reveal: 'The template opens the assistant’s turn and stops. The model’s continuation is the reply.',
        },
      },
      {
        caption: own ? 'A reasoning model gets a template too.' : 'A reasoning model gets a template too. This one is a recording.',
        why: own ? 'This model’s template adds no system prompt.' : 'There is no recording for your prompt, so this lane shows the pens question.',
        data: { received: qwenText(asked), tokens: think.tokensIn }, render: draw({ key: 'think', chat: 2, think: true }),
      },
      { caption: 'The same kind of machine reads all three.', why: 'Each one only predicts the next token, again and again.', render: draw({ chat: 2, think: true, model: true, lit: true }) },
      {
        caption: 'Base: it continues the text.', why: base.stoppedBy === 'end' ? undefined : 'It had no reason to stop, so our limit stopped it.',
        data: { wrote: base.text, tokens: base.tokensOut, stopped: stop(base), source: source(base) }, render: draw({ chat: 2, think: true, model: true, out: 1, key: 'out-base' }),
      },
      {
        caption: chatEnds ? 'Chat: a reply, then the end marker.' : 'Chat: a reply, cut off by our limit.',
        why: chatEnds ? 'The code that runs the model stops when it sees that marker.' : 'It had not written its end marker yet.',
        data: { wrote: chat.text, tokens: chat.tokensOut, stopped: stop(chat), source: source(chat) }, render: draw({ chat: 2, think: true, model: true, out: 2, key: 'out-chat' }),
      },
      {
        caption: 'Reasoning: thinking first, then the answer.', why: `This recording took ${think.seconds} seconds.`,
        data: { thinking, answer, thinking_tokens: think.thinking, answer_tokens: think.answer, seconds: think.seconds, recording: 'Qwen3-0.6B, q4f16, WebGPU, 25 December 2026, greedy, limit 800' },
        render: draw({ chat: 2, think: true, model: true, out: 3 }),
        ask: {
          q: `The reasoning model wrote ${total} tokens in all${own ? '' : ' for the pens question'}. Its answer is ${think.answer} tokens. How many tokens came before the first word of the answer?`,
          kind: 'number', accept: think.thinking, reveal: `${think.thinking} thinking tokens, written first and billed as output.`,
        },
      },
      {
        caption: `${own ? 'Same question' : 'Output'}: ${count(base.tokensOut)}, ${count(chat.tokensOut)} and ${count(total)}${own ? '' : ' (reasoning on the pens question)'}.`,
        why: 'With a paid model, you pay for every one of them at the output price.',
        data: { 'output tokens': { base: base.tokensOut, chat: chat.tokensOut, reasoning: total, 'of which thinking': think.thinking } }, render: drawBars,
      },
    ],
  };
}

window.LA.flows.register('three-lanes', threeLanes);
