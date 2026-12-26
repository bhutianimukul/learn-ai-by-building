// "Prefill and decode" lesson: <request-board>, <pass-timer> and the flow "read-then-write".
// The calculator is a copy of code/_lib/two_phases.py: change both together. It is a best case, not a measurement.
import { addStyle, h } from './attention-logic.js';
import { localModel } from '../js/local-model.js';

const MISTRAL = { weights: 7241732096, bytesPerWeight: 2 };
const H100 = { multiplications: 990e12 / 2, bytes: 3.35e12 };
const CHIPS = {
  published: { label: 'As published', gpu: H100 },
  arithmetic: { label: 'Twice the arithmetic', gpu: { ...H100, multiplications: 2 * H100.multiplications } },
  memory: { label: 'Twice the memory speed', gpu: { ...H100, bytes: 2 * H100.bytes } },
};
const START = { prompt: 1000, answer: 200, chip: 'published' };

/* Exported for the comparison with the Python. */
export const arithmeticMs = (tokens, gpu = H100) => (1000 * tokens * MISTRAL.weights) / gpu.multiplications;
export const readingMs = (gpu = H100) => (1000 * MISTRAL.weights * MISTRAL.bytesPerWeight) / gpu.bytes;
export const passMs = (tokens, gpu = H100) => Math.max(arithmeticMs(tokens, gpu), readingMs(gpu));
export const requestMs = (prompt, answer, gpu = H100) => [passMs(prompt, gpu), (answer - 1) * passMs(1, gpu)];
export const chipOf = (name) => CHIPS[name].gpu;

const count = (n) => n.toLocaleString('en-US');
const ms = (x) => `${x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ms`;
const plural = (n, word, many = `${word}s`) => `${count(n)} ${n === 1 ? word : many}`;

class RequestBoard extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = { ...START };
    this.classList.add('al-board');
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.syncs = [];
    const slider = (key, label, max, step) => {
      const out = h('output', {});
      const input = h('input', { type: 'range', min: step, max, step, 'aria-label': label });
      input.addEventListener('input', () => { this.setup[key] = Number(input.value); this.changed(); });
      this.syncs.push(() => {
        input.value = this.setup[key];
        input.setAttribute('aria-valuetext', plural(this.setup[key], 'token'));
        out.textContent = plural(this.setup[key], 'token');
      });
      return h('label', { class: 'rb-slider' }, h('span', { class: 'al-label' }, `${label}: `), out, input);
    };
    const chips = Object.entries(CHIPS).map(([name, { label }]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.setup.chip = name; this.changed(); } }, label);
      this.syncs.push(() => b.setAttribute('aria-pressed', String(this.setup.chip === name)));
      return b;
    });
    this.first = h('span', { class: 'rb-first' });
    this.later = h('span', { class: 'rb-later' });
    this.facts = h('ul', { class: 'al-facts', role: 'status' });
    this.append(
      slider('prompt', 'Prompt', 8000, 100),
      slider('answer', 'Answer', 1000, 10),
      h('p', { class: 'al-label' }, 'The chip'),
      h('div', { class: 'al-buttons', role: 'group', 'aria-label': 'The chip' }, ...chips),
      h('div', { class: 'rb-bar', 'aria-hidden': 'true' }, this.first, this.later),
      h('p', { class: 'al-label rb-key', 'aria-hidden': 'true' }, h('i', { class: 'rb-first' }), ' prefill  ', h('i', { class: 'rb-later' }), ' decode'),
      this.facts,
    );
    this.draw();
  }

  get value() { return this.setup ? JSON.stringify(this.setup) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((f) => f());
    const { prompt, answer, chip } = this.setup;
    const gpu = chipOf(chip);
    const [first, rest] = requestMs(prompt, answer, gpu);
    this.first.style.flexGrow = first;
    this.later.style.flexGrow = rest;
    this.facts.replaceChildren(
      h('li', {}, `Prefill: 1 pass, first token after ${ms(first)}`),
      h('li', {}, `Decode: ${plural(answer - 1, 'pass', 'passes')}, one token every ${ms(passMs(1, gpu))}, ${ms(rest)} in all`),
      h('li', {}, `Total: ${ms(first + rest)}. Decode takes ${Math.round((100 * rest) / (first + rest))}%`),
    );
  }
}

/* ---------- a real model on the reader's machine ---------- */

const LENGTHS = [1, 16, 64, 256];

class PassTimer extends HTMLElement {
  connectedCallback() {
    if (this.button) return;
    this.classList.add('al-board');
    this.note = h('p', { class: 'al-label', role: 'status' }, 'Nothing is loaded yet.');
    this.button = h('button', { type: 'button', class: 'btn', onclick: () => this.measure() }, 'Load the model and time it');
    this.rows = h('tbody', {});
    this.table = h('table', {}, h('thead', {}, h('tr', {}, ...['Tokens in the pass', 'Time', 'Per token'].map((t) => h('th', { scope: 'col' }, t)))), this.rows);
    this.table.style.display = 'none';
    this.append(h('div', { class: 'al-buttons' }, this.button), this.note, this.table);
  }

  async measure() {
    this.button.disabled = true;
    try {
      const { backend } = await localModel.load('tiny', { onProgress: (p) => { this.note.textContent = p?.text ?? 'Loading the model.'; } });
      const { ids } = await localModel.tokenize('tiny', 'Once upon a time there was a little girl who had a red ball. ');
      const text = Array.from({ length: 256 }, (_, i) => ids[i % ids.length]);
      this.rows.replaceChildren();
      this.table.style.display = '';
      for (const length of LENGTHS) {
        this.note.textContent = `Timing passes with ${plural(length, 'token')}.`;
        const times = [];
        for (let i = 0; i < 7; i++) times.push((await localModel.next('tiny', text.slice(0, length), { topN: 1 })).ms);
        const middle = times.slice(2).sort((a, b) => a - b)[2];             // the first two runs warm up
        this.rows.append(h('tr', {}, h('td', {}, count(length)), h('td', {}, `${middle.toFixed(1)} ms`), h('td', {}, `${(middle / length).toFixed(2)} ms`)));
      }
      this.note.textContent = `Measured on your machine (${backend}). The middle of five runs, after two to warm up.`;
    } catch (error) {
      this.note.textContent = `That did not work: ${error.message}`;
    }
    this.button.disabled = false;
  }
}

/* ---------- flow: read-then-write ---------- */

function readThenWrite(input) {
  const { prompt, answer, chip } = input ? JSON.parse(input) : START;
  const gpu = chipOf(chip);
  const [first, rest] = requestMs(prompt, answer, gpu);
  const one = passMs(1, gpu);
  const limit = (tokens) => (arithmeticMs(tokens, gpu) > readingMs(gpu) ? 'the arithmetic' : 'the weights on their way');
  const shown = Math.min(3, answer - 1);
  // stage 1: prompt known. 2: prefill done. 3...: one decode pass each. last: all passes
  const draw = (stage, all = false) => (layer, api) => {
    const s = api.narrow ? 1 : 1.9;
    const left = api.narrow ? 6 : 24;
    const line = (i, y, tokens, time, on) => {
      api.box(`in${i}`, left, y, (i ? 62 : 128) * s, 40, tokens, { on, size: 14, k: null });
      api.arrow(`a${i}`, left + 134 * s, y + 20, left + 166 * s, y + 20, { on });
      api.box(`m${i}`, left + 172 * s, y, 74 * s, 40, 'model', { on, size: 14, k: null });
      api.text(`t${i}`, left + 254 * s, y + 25, time, { size: 14, mono: true, on });
    };
    api.text('head', left, 20, all ? 'all passes of this answer' : `pass ${Math.max(1, stage - 1)} of ${count(answer)}`, { size: 15 });
    line(0, 34, plural(prompt, 'token'), stage > 1 ? ms(first) : '', stage < 3 && !all);
    for (let i = 1; i <= Math.min(stage - 2, shown); i++) line(i, 34 + i * 54, '1 token', ms(one), i === stage - 2 && !all);
    if (all && answer - 1 > shown) api.text('more', left, 34 + (shown + 1) * 54 + 14, `and ${plural(answer - 1 - shown, 'pass', 'passes')} more like these`, { size: 14, muted: true });
  };
  const steps = [
    { caption: `The prompt: ${plural(prompt, 'token')}, all known.`, why: 'So they can go through the model together.', render: draw(1), data: { prompt, answer } },
    { caption: `Prefill: one pass, ${ms(first)}. The first token is there.`, why: `What we waited for: ${limit(prompt)}.`, render: draw(2), data: { 'tokens in the pass': prompt, 'arithmetic, ms': arithmeticMs(prompt, gpu).toFixed(2), 'weights, ms': readingMs(gpu).toFixed(2) } },
  ];
  for (let i = 1; i <= shown; i++) steps.push({
    caption: `Decode: token ${i + 1} needs its own pass, ${ms(one)}.`,
    why: i === 1 ? 'Only the new token goes in. Still, all weights travel again.' : `It had to wait for token ${i}.`,
    render: draw(i + 2), data: { 'tokens in the pass': 1, 'arithmetic, ms': arithmeticMs(1, gpu).toFixed(3), 'weights, ms': readingMs(gpu).toFixed(2) },
    ask: i === 1 ? { q: `The answer has ${count(answer)} tokens. One is there. How many more passes?`, kind: 'number', accept: answer - 1, reveal: `${count(answer)} − 1 = ${count(answer - 1)}.` } : undefined,
  });
  steps.push({ caption: `In all: ${ms(first)} to read, ${ms(rest)} to write the rest.`, why: 'A best case for one user alone on the GPU.', render: draw(shown + 2, true), data: { 'prefill, ms': first.toFixed(1), 'decode, ms': rest.toFixed(1), passes: answer } });
  return { height: 300, steps };
}

addStyle();
if (!document.getElementById('request-board-css')) {
  document.head.append(h('style', { id: 'request-board-css' }, `
request-board .rb-slider { display: block; margin-bottom: .75rem; }
request-board .rb-bar { display: flex; height: 1.75rem; gap: 2px; margin: .25rem 0 .5rem; }
request-board .rb-bar span { min-width: 3px; flex-basis: 0; border-radius: 3px; }
request-board .rb-first { background: var(--accent); }
request-board .rb-later { background: var(--muted); }
request-board .rb-key { white-space: pre-wrap; }
request-board .rb-key i { display: inline-block; width: .75rem; height: .75rem; border-radius: 2px; }
pass-timer td, pass-timer th { text-align: left; padding: .25rem 1.25rem .25rem 0; font-variant-numeric: tabular-nums; }`));
}
if (!customElements.get('request-board')) customElements.define('request-board', RequestBoard);
if (!customElements.get('pass-timer')) customElements.define('pass-timer', PassTimer);
window.LA.flows.register('read-then-write', readThenWrite);
