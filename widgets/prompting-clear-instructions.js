// "Prompting 1: say exactly what you want" lesson: the <prompt-lab> and the flow "five-edits".
// The prompts, the inputs and the replies come from code/_lib/prompt_runs.py, which holds a recording of
// SmolLM2-1.7B-Instruct. Every tick and total is computed by that file's checks, in the page's Python: nothing here
// stores a score. The live run is optional: the same model in the reader's browser, scored by the same Python.
import { getLA } from '../js/py/client.js';
import { localModel } from '../js/local-model.js';

const KIND = 'large'; // SmolLM2 1.7B Instruct, in js/local-model.js
const LIMIT = 40; // new tokens, as in the recording
const LONGEST = 256 - LIMIT; // the page gives the model at most 256 tokens, prompt and reply together
const END = '<|im_end|>';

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
const names = (list) => (list.length ? list.join(', ') : 'nothing');
const flat = (s) => s.replace(/\n/g, '↵');
const change = ({ fixed, broke }) => `fixed: ${names(fixed)} · broke: ${names(broke)}`;

/* ---------- the recording and the checks, in Python ---------- */

const MARK = '\u001eLAB';
const HARNESS = String.raw`
import json as _json

def _grade(replies):
    items = INPUTS[:len(replies)]
    return {"replies": replies, "passed": score(replies, items)["passed"],
            "failed": [failed_checks(r, i) for r, i in zip(replies, items)]}

if LIVE is None:
    _names = list(EDITS)
    _out = {"model": MODEL, "inputs": INPUTS, "checks": [c.__name__ for c in CHECKS], "versions": [
        {"id": v, "edit": EDITS[v], "instructions": INSTRUCTIONS[v], "tagged": v in TAGGED,
         "prompts": [recorded_prompt(v, i["text"]) for i in INPUTS], **_grade(RUNS[v]),
         "change": compare(RUNS[_names[n - 1]], RUNS[v]) if n else None}
        for n, v in enumerate(_names)]}
else:
    _new, _base = LIVE["replies"], RUNS[LIVE["base"]]
    _twin = next((v for v, text in INSTRUCTIONS.items()
                  if text == LIVE["instructions"] and (v in TAGGED) == LIVE["tagged"]), None)
    _out = {**_grade(_new), "change": compare(_base[:len(_new)], _new, INPUTS[:len(_new)]), "twin": _twin,
            "same": sum(a == b for a, b in zip(_new, RUNS[_twin])) if _twin else None}
print("\x1eLAB" + _json.dumps(_out, ensure_ascii=False))
`;

let library;
function loadLibrary() {
  library ??= fetch(new URL('../code/_lib/prompt_runs.py', import.meta.url), { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error('The recording could not be loaded.');
    return r.text();
  });
  library.catch(() => { library = null; });
  return library;
}

/** live: null for the recording, or {base, instructions, tagged, replies}. */
async function grade(live, onStatus) {
  const [LA, code] = await Promise.all([getLA(), loadLibrary()]);
  const result = await LA.py.run(HARNESS, {
    setup: [{ label: 'supplied prompt_runs.py', code }, { label: 'the replies', code: `import json\nLIVE = json.loads(${JSON.stringify(JSON.stringify(live))})` }],
    onStatus,
  });
  if (result.stopped) throw new Error('Python was stopped before it had scored the replies.');
  const json = result.stdout.split(MARK)[1];
  if (!json) throw new Error(result.error?.message || 'Python gave no answer.');
  return JSON.parse(json);
}
const pythonStatus = (s) => (s.startsWith('Waiting') ? s : s === 'Running…' ? 'Scoring the replies…' : 'Starting Python. The first time takes a few seconds…');

let tape = null; // the recording with its scores, once Python has made them

/* ---------- what is new in a prompt ---------- */

/** The words of `now` that are not in `before` (longest common subsequence): [{text, fresh}]. */
function freshRuns(before, now) {
  const split = (s) => s.match(/\w+|\s+|[^\w\s]/g) ?? [];
  const a = split(before);
  const b = split(now);
  const len = Array.from({ length: a.length + 1 }, () => new Uint16Array(b.length + 1));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
  const fresh = [];
  for (let i = 0, j = 0; j < b.length;) {
    if (i < a.length && a[i] === b[j]) { fresh[j++] = false; i++; } else if (i < a.length && len[i + 1][j] >= len[i][j + 1]) i++; else fresh[j++] = true;
  }
  // A space between two new words is new too, and a space at the edge of a new part is not.
  b.forEach((w, j) => { if (/^\s+$/.test(w)) fresh[j] = !!fresh[j - 1] && !!fresh[j + 1]; });
  const runs = [];
  b.forEach((text, j) => {
    if (runs.length && runs.at(-1).fresh === fresh[j]) runs.at(-1).text += text; else runs.push({ text, fresh: fresh[j] });
  });
  return runs;
}

/** One recorded prompt in pieces: the instructions, the tags, and the customer's text ("data"). */
function promptRuns(n, i) {
  const v = tape.versions[n];
  const before = tape.versions[n - 1];
  const prompt = v.prompts[i];
  const { text } = tape.inputs[i];
  const at = prompt.lastIndexOf(text);
  const head = prompt.slice(v.instructions.length, at); // the empty line, and the opening tag
  const tags = v.tagged && !before?.tagged;
  return [
    ...(before ? freshRuns(before.instructions, v.instructions) : [{ text: v.instructions, fresh: false }]),
    { text: head, fresh: tags }, { text, data: true }, { text: prompt.slice(at + text.length), fresh: tags },
  ].filter((r) => r.text);
}

/* ---------- <prompt-lab> ---------- */

const CSS = `
.part > prompt-lab { max-width: var(--wide); clear: right; }
prompt-lab { display: block; scroll-margin-top: 5rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
prompt-lab :is(p, fieldset, ul) { margin: 0; }
prompt-lab section { padding: var(--box); }
prompt-lab section + section { border-top: 1px solid var(--line); }
prompt-lab h4 { margin: 0 0 .6rem; }
prompt-lab .pl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
prompt-lab .pl-note.bad { color: var(--bad); }
prompt-lab .pl-note:empty { display: none; }
prompt-lab .pl-wait { min-height: 14rem; }
prompt-lab .pl-gap { margin-top: 1rem; }
prompt-lab fieldset { min-width: 0; padding: 0; border: 0; }
prompt-lab :is(legend, .pl-label) { display: block; padding: 0; margin: 0 0 .4rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
prompt-lab input[type=radio] { position: absolute; opacity: 0; pointer-events: none; }
prompt-lab .pl-versions { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: .5rem; margin-top: 1rem; }
prompt-lab .pl-versions label { display: grid; align-content: start; gap: .15rem; min-height: 2.75rem; padding: .5rem .65rem; border: 1px solid var(--control); border-radius: 8px; color: var(--muted); font-size: .8125rem; line-height: 1.35; cursor: pointer; }
prompt-lab .pl-versions b { color: var(--text); font: 600 .9375rem/1.3 var(--mono); }
prompt-lab .pl-versions label:hover { border-color: var(--text); }
prompt-lab .pl-versions label:has(:checked) { border-color: var(--text); background: #2e2e32; color: var(--text); }
prompt-lab label:has(:focus-visible) { outline: 2px solid var(--text); outline-offset: 2px; }
prompt-lab .pl-score { font-size: 1.0625rem; font-variant-numeric: tabular-nums; }
prompt-lab .pl-score b { font-weight: 620; }
prompt-lab .pl-change { min-height: 1.5em; }
prompt-lab .pl-prompt { min-height: 10.5rem; margin: 0; padding: .8rem .9rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .875rem/1.6 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
prompt-lab .pl-data { color: var(--muted); }
prompt-lab .pl-new { background: none; color: var(--accent); text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: .25em; }
prompt-lab .pl-legend { margin-top: .4rem; }
prompt-lab .pl-rows { margin-top: 1rem; border-bottom: 1px solid var(--line); }
prompt-lab .pl-row { display: grid; grid-template-columns: 5.25rem minmax(0, 1fr) repeat(5, 4.6rem); gap: .5rem; align-items: center; margin: 0; padding: .55rem .6rem; border-top: 1px solid var(--line); }
prompt-lab label.pl-row { cursor: pointer; }
prompt-lab label.pl-row:hover { background: #1b1b1d; }
prompt-lab label.pl-row:has(:checked) { background: #2e2e32; }
prompt-lab .pl-heads { border-top: 0; color: var(--muted); font: 400 .75rem/1.3 var(--mono); }
prompt-lab .pl-heads span { text-align: center; }
prompt-lab .pl-heads span:first-child { text-align: left; }
prompt-lab .pl-id { font-size: .875rem; font-weight: 600; }
prompt-lab .pl-reply { min-width: 0; font: 400 .875rem/1.5 var(--mono); overflow-wrap: anywhere; }
prompt-lab .pl-reply.wait { color: var(--muted); }
prompt-lab .pl-marks { display: contents; }
prompt-lab .pl-mark { text-align: center; font-size: .9375rem; }
prompt-lab .pl-mark.ok { color: var(--ok); }
prompt-lab .pl-mark.bad { color: var(--bad); font-weight: 700; }
prompt-lab .pl-mark b { display: none; font: 400 .75rem/1.3 var(--mono); }
prompt-lab .pl-buttons { display: flex; flex-wrap: wrap; align-items: center; gap: .6rem; margin-top: 1rem; }
prompt-lab .pl-meter { height: 6px; max-width: 30rem; margin: 1rem 0 .4rem; overflow: hidden; border-radius: 3px; background: var(--line); }
prompt-lab .pl-meter i { display: block; width: 0; height: 100%; background: var(--text); }
prompt-lab .pl-edit { margin-top: 1.1rem; }
prompt-lab textarea { min-height: 7rem; margin: 0; font: 400 .875rem/1.6 var(--mono); }
prompt-lab .pl-check { display: flex; align-items: center; gap: .6rem; min-height: 2.75rem; font-size: .9375rem; cursor: pointer; }
prompt-lab .pl-check input { flex: none; width: 1.125rem; height: 1.125rem; margin: 0; }
@container (max-width: 760px) {
  prompt-lab .pl-versions { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  prompt-lab .pl-heads { display: none; }
  prompt-lab .pl-row { grid-template-columns: minmax(0, 1fr); gap: .3rem; padding-block: .75rem; }
  prompt-lab .pl-marks { display: flex; flex-wrap: wrap; gap: .1rem .9rem; }
  prompt-lab .pl-mark b { display: inline; color: var(--muted); }
}
.ft.pl-ok { fill: var(--ok); } .ft.pl-bad { fill: var(--bad); }
.pl-track { fill: #2b2b2e; } .pl-fill { fill: var(--text); }`;
if (!document.getElementById('prompt-lab-css')) document.head.append(h('style', { id: 'prompt-lab-css' }, CSS));

/** The parts of one input's row, and a function that fills them. */
function rowParts(item) {
  const reply = h('span', { class: 'pl-reply' });
  const marks = h('span', { class: 'pl-marks' });
  return {
    parts: [h('span', { class: 'pl-id' }, item.id), reply, marks],
    /** failed: the names of the failed checks, or null when the reply has not been scored. */
    set(text, failed) {
      reply.classList.toggle('wait', failed == null);
      reply.textContent = flat(text);
      marks.replaceChildren(...(failed == null ? [] : tape.checks.map((name) => {
        const bad = failed.includes(name);
        const said = `${name}: ${bad ? 'fails' : 'passes'}`;
        return h('span', { class: `pl-mark ${bad ? 'bad' : 'ok'}`, role: 'img', 'aria-label': said, title: said }, h('b', {}, `${name} `), bad ? '✗' : '✓');
      })));
    },
  };
}
const heads = () => h('div', { class: 'pl-row pl-heads', 'aria-hidden': 'true' }, h('span', {}, 'input'), h('span', { style: 'text-align:left' }, 'reply'), ...tape.checks.map((c) => h('span', {}, c)));

class PromptLab extends HTMLElement {
  connectedCallback() {
    if (this.body) return;
    this.uid = `pl-${Math.random().toString(36).slice(2, 8)}`;
    this.version = 0;
    this.input = 'search';
    // The flow follows this element's own events only, not every key pressed in a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.status = h('p', { class: 'pl-note', role: 'status' });
    this.body = h('div');
    this.append(this.body);
    this.waiting('The recording is scored when you reach this box.');
    // Python starts when the reader is about to see the box, not when the page opens.
    this.io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { this.io.disconnect(); this.start(); } }, { rootMargin: '400px' });
    this.io.observe(this);
  }

  disconnectedCallback() {
    queueMicrotask(() => {
      if (this.isConnected) return;
      this.io?.disconnect();
      this.abort?.abort();
      if (this.asked) localModel.release(KIND); // more than 1 GB of graphics memory
    });
  }

  /** The id of the chosen input, for the flow. */
  get value() { return this.input; }
  get index() { return tape.inputs.findIndex((i) => i.id === this.input); }

  waiting(text, again) {
    this.status.textContent = text;
    this.body.replaceChildren(h('section', { class: 'pl-wait', 'aria-label': 'Prompt lab' }, this.status,
      again ? h('p', { class: 'pl-gap' }, h('button', { type: 'button', class: 'btn', onclick: () => this.start() }, 'Try again')) : ''));
  }

  async start() {
    this.waiting('Starting Python. The first time takes a few seconds…');
    try { tape ??= await grade(null, (s) => { this.status.textContent = pythonStatus(s); }); } catch (e) {
      this.waiting(`The recording could not be scored. ${e.message}`, true);
      return;
    }
    this.build();
    this.dispatchEvent(new CustomEvent('flow:input', { detail: this.value })); // feeds the flow without ticking Play
  }

  emit() { this.dispatchEvent(new Event('input', { bubbles: true })); }

  build() {
    const radio = (group, value, checked, pick) => h('input', { type: 'radio', name: `${this.uid}-${group}`, value, checked, onchange: () => { pick(); this.draw(); this.emit(); } });
    const date = new Date(`${tape.model.recorded}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    this.scoreLine = h('span');
    this.changeLine = h('p', { class: 'pl-note pl-change' });
    this.promptBox = h('pre', { class: 'pl-prompt', tabindex: '0', 'aria-label': 'The prompt that was sent' });
    this.promptLabel = h('p', { class: 'pl-label' });
    this.legend = h('p', { class: 'pl-note pl-legend' });
    this.rows = tape.inputs.map((item) => {
      const row = rowParts(item);
      row.el = h('label', { class: 'pl-row' }, radio('input', item.id, item.id === this.input, () => { this.input = item.id; }), ...row.parts);
      return row;
    });
    const recording = h('section', { 'aria-label': 'Recording' },
      h('p', { class: 'pl-note' }, `Recording: ${tape.model.name}, run in a browser on ${date}, greedy, at most ${LIMIT} new tokens. Not Claude or GPT.`),
      h('fieldset', {}, h('legend', { class: 'sr-only' }, 'Version of the prompt'), h('div', { class: 'pl-versions' },
        ...tape.versions.map((v, n) => h('label', {}, radio('version', v.id, n === this.version, () => { this.version = n; }), h('b', {}, v.id), v.edit)))),
      h('div', { class: 'pl-gap', 'aria-live': 'polite' }, h('p', { class: 'pl-score' }, this.scoreLine), this.changeLine),
      h('div', { class: 'pl-gap' }, this.promptLabel, this.promptBox, this.legend),
      h('fieldset', { class: 'pl-rows' }, h('legend', {}, 'The six replies. Pick one to see its prompt.'), heads(), ...this.rows.map((r) => r.el)));
    this.live = h('section', { 'aria-label': 'Run the model yourself' });
    this.body.replaceChildren(recording, this.live);
    this.draw();
    this.buildLive().catch((e) => {
      console.warn(e);
      this.live.replaceChildren(h('p', { class: 'pl-note' }, 'The optional live run could not be prepared. Reload the page to try again. The recording above and every exercise work without it.'));
    });
  }

  draw() {
    const v = tape.versions[this.version];
    this.scoreLine.replaceChildren(`${v.id}: `, h('b', {}, `passed ${v.passed} of ${tape.inputs.length}`));
    this.changeLine.textContent = v.change ? `Against ${tape.versions[this.version - 1].id}, ${change(v.change)}` : 'A reply passes when all five checks pass.';
    this.promptLabel.textContent = `Prompt ${v.id} with the input “${this.input}”`;
    this.promptBox.replaceChildren(...promptRuns(this.version, this.index).map((r) => (r.fresh ? h('mark', { class: 'pl-new' }, r.text) : r.data ? h('span', { class: 'pl-data' }, r.text) : r.text)));
    this.legend.textContent = `${this.version ? 'Underlined: new in this version. ' : ''}Grey: the customer’s text.`;
    this.rows.forEach((row, i) => row.set(v.replies[i], v.failed[i]));
    if (this.copyButton) this.copyButton.textContent = `Start again from ${v.id}`;
  }

  /* ----- the optional live run ----- */

  async buildLive() {
    const title = h('h4', {}, 'Optional: change the prompt and run the model yourself');
    const say = (text) => h('p', { class: 'pl-note' }, text);
    this.live.replaceChildren(title, say('Checking whether this browser can run the model…'));
    const gpu = await localModel.probe();
    if (!gpu.ok || !gpu.f16) {
      this.live.replaceChildren(title, say(`Not available here. The model needs WebGPU, which lets a page use the graphics card, and ${gpu.ok ? 'this graphics card does not offer the 16-bit numbers that the model file uses' : 'this browser does not offer it'}. The recording above and every exercise work without it.`));
      return;
    }
    const size = `${(localModel.info(KIND).sizeMB / 1000).toFixed(1)} GB`;
    this.have = await localModel.cached(KIND);
    this.loadWords = () => (this.have ? 'Load the model (already downloaded)' : `Download the model (about ${size})`);

    this.loadButton = h('button', { type: 'button', class: 'btn', onclick: () => (this.loading ? this.stopLoading() : this.load()) });
    this.bar = h('i');
    this.meter = h('div', { class: 'pl-meter', role: 'progressbar', 'aria-label': 'Loading the model', 'aria-valuemin': 0, 'aria-valuemax': 100, hidden: true }, this.bar);
    this.liveStatus = h('p', { class: 'pl-note pl-gap' });
    this.area = h('textarea', { id: `${this.uid}-own`, rows: 5, maxlength: 900, spellcheck: 'false' });
    this.tags = h('input', { type: 'checkbox' });
    this.runButton = h('button', { type: 'button', class: 'btn', onclick: () => (this.abort ? this.abort.abort() : this.run()) });
    this.copyButton = h('button', { type: 'button', class: 'btn', onclick: () => this.copy() });
    this.freeButton = h('button', { type: 'button', class: 'btn ghost', onclick: () => this.free() }, 'Unload the model');
    this.editor = h('div', { class: 'pl-edit', hidden: true },
      h('label', { class: 'pl-label', for: this.area.id }, 'Your instructions. Each of the six texts is added under them.'), this.area,
      h('label', { class: 'pl-check' }, this.tags, h('span', {}, 'put the text between ', h('code', {}, '<report>'), ' tags')),
      h('div', { class: 'pl-buttons' }, this.runButton, this.copyButton, this.freeButton));
    this.verdict = h('div', { class: 'pl-gap', hidden: true, 'aria-live': 'polite' });
    this.liveRows = tape.inputs.map((item) => {
      const row = rowParts(item);
      row.el = h('div', { class: 'pl-row' }, ...row.parts);
      return row;
    });
    this.results = h('div', { class: 'pl-rows', role: 'group', 'aria-label': 'Live replies', hidden: true }, heads(), ...this.liveRows.map((r) => r.el));
    this.live.replaceChildren(title,
      say(`This downloads the model of the recording, about ${size}, into this browser. It runs on your graphics card through WebGPU, and what you write stays in the browser. It needs a computer with several GB of free memory. You do not need it: the lesson uses the recording.`),
      h('div', { class: 'pl-buttons' }, this.loadButton), this.meter, this.editor, this.liveStatus, this.verdict, this.results);
    this.copy();
    this.draw();
    this.sync();
  }

  /** Put the chosen version's instructions in the editor. */
  copy() {
    const v = tape.versions[this.version];
    this.base = v.id;
    this.area.value = v.instructions;
    this.tags.checked = v.tagged;
  }

  say(text, bad) {
    this.liveStatus.classList.toggle('bad', !!bad);
    if (this.liveStatus.textContent !== text) this.liveStatus.textContent = text;
  }

  sync() {
    const ready = localModel.isReady(KIND);
    const busy = !!this.abort;
    this.loadButton.hidden = ready;
    this.loadButton.textContent = this.loading ? 'Stop loading' : this.loadWords();
    this.meter.hidden = !this.loading;
    this.editor.hidden = !ready && !this.loading;
    this.runButton.disabled = !ready;
    this.runButton.classList.toggle('primary', ready && !busy);
    this.runButton.textContent = busy ? 'Stop' : 'Run on the six inputs';
    for (const x of [this.area, this.tags, this.copyButton]) x.disabled = busy;
    this.freeButton.hidden = !ready || busy;
  }

  async load() {
    const mine = (this.loading = {}); // a second press of the button must not be mistaken for the first
    this.asked = true;
    this.say('');
    this.sync();
    let problem = '';
    try {
      await localModel.load(KIND, { onProgress: (p) => {
        if (this.loading !== mine) return;
        this.bar.style.width = `${p.fraction * 100}%`;
        this.meter.setAttribute('aria-valuenow', Math.round(p.fraction * 100));
        this.say(p.text);
      } });
      if (!this.isConnected || this.loading !== mine) localModel.release(KIND); // stopped before the worker had started
    } catch (e) { problem = `${e.message} The recording above still works.`; }
    if (this.loading !== mine) return;
    this.loading = null;
    this.have = await localModel.cached(KIND);
    this.say(problem || 'The model is ready. Change the instructions and run them, or run them unchanged and compare with the recording.', !!problem);
    this.sync();
  }

  stopLoading() {
    this.loading = null;
    localModel.release(KIND);
    this.say(`Stopped. ${this.have ? '' : 'An unfinished download starts again from the beginning. '}The recording above still works.`);
    this.sync();
  }

  free() {
    localModel.release(KIND);
    this.say(`Unloaded. The memory is free again.${this.have ? ' The download is still in this browser’s cache.' : ''}`);
    this.sync();
    this.loadButton.focus({ preventScroll: true });
  }

  async run() {
    const instructions = this.area.value.trim();
    if (this.abort || !localModel.isReady(KIND)) return;
    if (!instructions) { this.say('Write some instructions first.', true); return; }
    const tagged = this.tags.checked;
    const { base } = this;
    const { signal } = (this.abort = new AbortController());
    const replies = [];
    this.verdict.hidden = true;
    this.results.hidden = true;
    this.say('Reading the prompts…');
    this.sync();
    let problem = '';
    try {
      const asked = [];
      for (const { text } of tape.inputs) {
        const content = tagged ? `${instructions}\n\n<report>\n${text}\n</report>` : `${instructions}\n\n${text}`; // the layout of recorded_prompt
        asked.push(await localModel.chatText(KIND, [{ role: 'user', content }]));
      }
      const sizes = await Promise.all(asked.map(async (t) => (await localModel.tokenize(KIND, t)).ids.length));
      const over = Math.max(...sizes) - LONGEST;
      if (over > 0) throw new Error(`These instructions are too long for this page by ${over} tokens. A request may have ${LONGEST} tokens, so that the reply fits too. Shorten them and run again.`);
      this.liveRows.forEach((r) => r.set('waiting', null));
      this.results.hidden = false;
      for (const [i, prompt] of asked.entries()) {
        this.say(`Input ${i + 1} of ${asked.length}: ${tape.inputs[i].id}. The model is writing, one token at a time.`);
        this.liveRows[i].set('…', null);
        const r = await localModel.generate(KIND, prompt, {
          maxNewTokens: LIMIT, temperature: 0, signal,
          onToken: ({ text }) => this.liveRows[i].set(text.slice(prompt.length).replace(END, '') || '…', null),
        });
        if (r.stoppedBy === 'signal') break;
        replies.push(r.text.slice(prompt.length).replace(END, ''));
      }
    } catch (e) { problem = e.message; }
    for (let i = replies.length; i < this.liveRows.length; i++) this.liveRows[i].set('not run', null);
    this.results.hidden = !replies.length;
    if (replies.length) {
      try { this.showLive(await grade({ base, instructions, tagged, replies }, (s) => this.say(pythonStatus(s))), base); } catch (e) { problem ||= `The replies could not be scored. ${e.message}`; }
    }
    this.abort = null;
    this.say(problem ? `${problem} The recording above still works.` : signal.aborted ? 'Stopped.' : 'Done.', !!problem);
    this.sync();
  }

  showLive(got, base) {
    const n = got.replies.length;
    const all = tape.inputs.length;
    got.replies.forEach((r, i) => this.liveRows[i].set(r, got.failed[i]));
    const lines = [h('p', { class: 'pl-score' }, 'Live run: ', h('b', {}, `passed ${got.passed} of ${n}`), n < all ? ` (stopped early, ${all - n} not run)` : ''),
      h('p', { class: 'pl-note' }, `Against the recording of ${base}, ${change(got.change)}`)];
    if (got.twin) {
      lines.push(h('p', { class: 'pl-note' }, `This is the recorded prompt ${got.twin}, unchanged. ${got.same === n
        ? `Your browser gave the recorded reply for all ${n}.`
        : `Your browser gave the recorded reply for ${got.same} of ${n}. Another graphics card or browser rounds differently, and that can change a close choice between two tokens.`}`));
    }
    this.verdict.replaceChildren(...lines);
    this.verdict.hidden = false;
  }
}

/* ---------- flow: five-edits ---------- */

/** Runs of text broken into lines of at most `n` characters, at spaces where possible. */
function wrapRuns(runs, n) {
  const lines = [[]];
  let used = 0;
  const put = (text, run) => {
    const line = lines.at(-1);
    if (line.length && line.at(-1).run === run) line.at(-1).text += text; else line.push({ text, run });
    used += text.length;
  };
  const down = () => { lines.push([]); used = 0; };
  for (const run of runs) {
    for (const word of run.text.match(/\n|[^\S\n]+|[^\s]+/g) ?? []) {
      if (word === '\n') { down(); continue; }
      if (/^\s/.test(word)) { if (used && used < n) put(' ', run); continue; }
      if (used && used + word.length > n) down();
      for (let i = 0; i < word.length; i += n) { if (i) down(); put(word.slice(i, i + n), run); }
    }
  }
  return lines;
}

function fiveEdits(input) {
  if (!tape) throw Object.assign(new Error('This starts when the box above has scored the recording.'), { notReady: true });
  const id = input || 'search';
  const at = tape.inputs.findIndex((i) => i.id === id);
  if (at < 0) throw new Error('Pick one of the six inputs in the box above.');
  const { versions } = tape;
  const total = tape.inputs.length;

  const draw = (n, answered) => (layer, api) => {
    const { narrow } = api;
    const x = narrow ? 4 : 8;
    const w = narrow ? 352 : 704;
    const F = narrow ? 12 : 13;
    const LH = narrow ? 17 : 18;
    const chars = Math.floor((w - 24) / (F * 0.602));
    const v = versions[n];
    /** A labelled box of monospaced lines. Returns the y under it. */
    const block = (key, y, label, runs) => {
      const lines = wrapRuns(runs, chars);
      const tall = lines.length * LH + 18;
      api.text(`label-${key}`, x, y + 12, label, { muted: true, size: 13 });
      const box = api.box(key, x, y + 20, w, tall, '');
      const words = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      words.setAttribute('data-id', `${key}-${v.id}`);
      lines.forEach((line, i) => {
        const t = api.h('text', { x: x + 12, y: y + 20 + 9 + LH * i + F, class: 'ft mono', style: `font-size:${F}px` });
        for (const { text, run } of line) {
          const span = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
          if (run.fresh) span.setAttribute('style', 'fill:var(--accent)');
          else if (run.data) span.setAttribute('style', 'fill:var(--muted)');
          span.textContent = text;
          t.append(span);
        }
        words.append(t);
      });
      words.setAttribute('pointer-events', 'none'); // a click on the words opens the box behind them
      box.after(words);
      return y + 20 + tall;
    };

    let y = block('prompt', 4, `prompt ${v.id}, input “${id}”`, promptRuns(n, at)) + 14;
    if (!answered) return;
    y = block('reply', y, 'reply (recording)', [{ text: flat(v.replies[at]) }]) + 14;

    const per = narrow ? 3 : 5;
    const gap = 8;
    const cw = (w - gap * (per - 1)) / per;
    tape.checks.forEach((name, i) => {
      const bad = v.failed[at].includes(name);
      const cx = x + (i % per) * (cw + gap);
      const cy = y + Math.floor(i / per) * 38;
      const g = api.box(`check-${name}`, cx, cy, cw, 30, '', { k: bad ? 'failed' : null });
      g.append(api.text(null, cx + cw / 2, cy + 20, `${bad ? '✗' : '✓'} ${name}`, { anchor: 'middle', size: 13, cls: bad ? 'pl-bad' : 'pl-ok' }));
    });
    y += Math.ceil(tape.checks.length / per) * 38 + 8;

    const long = narrow ? 190 : 480;
    const g = api.g({ 'data-id': 'bar', 'data-k': 'passed' });
    g.append(api.h('rect', { x, y, width: long, height: 16, rx: 4, class: 'pl-track' }),
      api.h('rect', { x, y, width: (long * v.passed) / total, height: 16, rx: 4, class: 'pl-fill' }));
    api.text('score', x + long + 12, y + 13, `passed ${v.passed} of ${total}`, {});
  };

  const facts = (n) => {
    const v = versions[n];
    return { prompt: v.prompts[at], reply: v.replies[at], failed: v.failed[at].length ? v.failed[at] : 'no check failed', passed: `${v.passed} of ${total} inputs pass all five checks with ${v.id}` };
  };
  const inBars = (n) => `Whole set: ${versions[n - 1].passed} before, ${versions[n].passed} after. ${versions[n].change.fixed.length ? `Fixed: ${names(versions[n].change.fixed)}.` : 'Nothing fixed.'} ${versions[n].change.broke.length ? `Broke: ${names(versions[n].change.broke)}.` : 'Nothing broken.'}`;
  const edit = (n, caption, ask) => ({ caption, why: inBars(n), ask, render: draw(n, true), data: facts(n) });
  const fails = (n, check) => versions[n].failed.filter((f) => f.includes(check)).length;
  const spare = tape.inputs.findIndex((i) => !i.bug);
  // The check that no reply failed in v0 and some fail in v1. The reader guessed v1's score in the box, so this asks why.
  const fresh = tape.checks.find((c) => fails(0, c) === 0 && fails(1, c) > 0);

  return {
    height: 380,
    steps: [
      { caption: 'The vague prompt: five words.', why: 'Grey is the customer’s text.', render: draw(0, false), data: { prompt: versions[0].prompts[at] } },
      { caption: 'The model’s reply.', why: 'The five marks are for this input. The bar is for the whole set of six.', render: draw(0, true), data: facts(0) },
      edit(1, '+ the task and the audience.', fresh && {
        q: `Version 1 adds the task and the audience, and the whole set falls from ${versions[0].passed} of ${total} to ${versions[1].passed}. Which check failed for no reply before and fails for ${fails(1, fresh)} now?`,
        choices: tape.checks, accept: [fresh],
        reveal: `${fails(1, fresh)} titles now start with a label, “Bug Report:”, so they fail ${fresh}. Also, ${fails(1, 'short')} are over 8 words, up from ${fails(0, 'short')}. The prompt does not say “title only” yet.`,
      }),
      edit(2, '+ the format: title only, on one line.'),
      edit(3, '+ the limit: at most 8 words.'),
      edit(4, '+ what to do when the input does not fit.', {
        q: 'Version 4 adds a rule for texts that are not bug reports. Which input is it meant to fix?',
        choices: tape.inputs.map((i) => i.id), accept: [tape.inputs[spare].id],
        reveal: `The thank-you note. It still got the title ${versions[4].replies[spare]}: on this model the rule changed no pass or fail.`,
      }),
      edit(5, '+ instructions separated from data, with tags.'),
    ],
  };
}

if (!customElements.get('prompt-lab')) customElements.define('prompt-lab', PromptLab);
window.LA.flows.register('five-edits', fiveEdits);
