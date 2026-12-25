// "Prompting 2: examples" lesson: the <shot-lab> and the flow "shots".
// The subjects, the examples and the replies come from code/_lib/example_runs.py, which holds a RECORDING of one small
// model. The scores and the messages are made by that file's own functions, in the page's Python: nothing here stores a
// reply or a result, so the box and the lesson's cells cannot disagree. No model runs here.
// Only the 40 main subjects are shown. The 24 held-out subjects ran on another processor and stay out, on purpose.
import { getLA } from '../js/py/client.js';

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

/* ---------- the recording and its scores, in Python ---------- */

const MARK = '\u001eLAB';
const BLANK = '\u001f'; // stands for the real subject in the packed messages
const HARNESS = String.raw`
import json as _json
def _variant(name):
    result = score(RUNS[name])
    got = [read_label(r) for r in RUNS[name]]
    return {
        "about": ABOUT[name], "instruction": INSTRUCTIONS[name], "examples": EXAMPLES[name], "tokens": TOKENS_IN[name],
        "messages": recorded_messages(name, "\x1f"), "replies": RUNS[name],
        "marks": [g == item["label"] for g, item in zip(got, DEV)],
        "right": result["right"], "said": result["said"],
        "hits": {l: sum(g == l == item["label"] for g, item in zip(got, DEV)) for l in LABELS},
    }
print("\x1eLAB" + _json.dumps({
    "model": MODEL, "labels": LABELS, "items": DEV, "held": len(HELD),
    "truth": {l: sum(item["label"] == l for item in DEV) for l in LABELS},
    "variants": {name: _variant(name) for name in RUNS},
}, ensure_ascii=False))
`;

let tape = null; // the recording with its scores, once Python has made them

async function readTape(onStatus) {
  const [LA, code] = await Promise.all([getLA(), fetch(new URL('../code/_lib/example_runs.py', import.meta.url), { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error('The recording could not be loaded.');
    return r.text();
  })]);
  const result = await LA.py.run(HARNESS, { setup: [{ label: 'supplied example_runs.py', code }], onStatus });
  if (result.stopped) throw new Error('Python was stopped before it had scored the replies.');
  const json = result.stdout.split(MARK)[1];
  if (!json) throw new Error(result.error?.message || 'Python gave no answer.');
  return JSON.parse(json);
}
const pythonStatus = (s) => (s.startsWith('Waiting') ? s : s === 'Running…' ? 'Scoring the replies…' : 'Starting Python. The first time takes a few seconds…');

const FIRST = 'cache docker layers in ci'; // the subject that is chosen at the start
const GROUPS = [
  ['Number of examples', { k0: '0', k2: '2', k4: '4', k8: '8' }],
  ['Same 8, other orders', { fix_last: 'fix last', chore_last: 'chore last' }],
  ['Other prompts', { fix8: '8, all fix', varied: '8, hand-picked', policy: 'rules in words', policy_k8: 'rules + 8', rotated: '8, labels wrong' }],
];
const day = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const processor = (machine) => /\((.*?),/.exec(machine)?.[1] ?? machine; // "… CPU (AMD EPYC 9V74, 4 threads)"
const verdict = (good) => (good ? '✓ right' : '✗ wrong');

/** One recorded reply of the main set, with its mark. */
function look(variant, i) {
  const { replies, marks } = tape.variants[variant];
  return { reply: replies[i], right: marks[i], label: tape.items[i].label };
}

/** The exact messages of one recorded request. */
const messagesFor = (variant, subject) => tape.variants[variant].messages.map((m) => ({ ...m, content: m.content.replace(BLANK, () => subject) }));

/* ---------- <shot-lab> ---------- */

const CSS = `
.part > shot-lab { max-width: var(--wide); clear: right; }
shot-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
shot-lab :is(p, fieldset, pre, ol, table) { margin: 0; }
shot-lab section { min-width: 0; padding: var(--box); }
shot-lab section + section { border-top: 1px solid var(--line); }
.part shot-lab h4 { margin: 0 0 .5rem; }
shot-lab .sl-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
shot-lab .sl-wait { min-height: 14rem; }
shot-lab .sl-gap { margin-top: 1rem; }
shot-lab fieldset { min-width: 0; padding: 0; border: 0; }
shot-lab .sl-hidden { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
shot-lab .sl-group { margin-top: 1rem; }
shot-lab .sl-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
shot-lab .sl-chips { display: flex; flex-wrap: wrap; gap: .4rem; }
shot-lab label { position: relative; cursor: pointer; }
shot-lab input[type=radio] { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; pointer-events: none; }
shot-lab .sl-chips label { display: inline-flex; align-items: center; justify-content: center; min-width: 2.75rem; min-height: 2.75rem; padding: .3rem .75rem; border: 1px solid var(--control); border-radius: 8px; color: var(--muted); font-size: .9375rem; line-height: 1.3; }
shot-lab label:hover { border-color: var(--text); }
shot-lab .sl-chips label:has(:checked) { border-color: var(--text); background: #2e2e32; color: var(--text); font-weight: 600; }
shot-lab label:has(:focus-visible) { outline: 2px solid var(--text); outline-offset: 2px; }
shot-lab .sl-pair { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); padding: 0; }
shot-lab .sl-pair > div { min-width: 0; padding: var(--box); }
shot-lab .sl-pair > div + div { border-left: 1px solid var(--line); }
shot-lab .sl-right { font-size: 1.125rem; line-height: 1.3; }
shot-lab .sl-right b { font-size: 2rem; font-weight: 600; font-variant-numeric: tabular-nums; }
shot-lab .sl-picked { margin-top: .5rem; line-height: 1.5; overflow-wrap: anywhere; }
shot-lab .ok { color: var(--ok); }
shot-lab .bad { color: var(--bad); }
shot-lab table { width: 100%; margin-top: 1.1rem; table-layout: fixed; }
shot-lab caption { padding: 0 0 .4rem; color: var(--muted); font-size: .875rem; line-height: 1.5; text-align: left; }
shot-lab :is(th, td) { padding: .2rem 0; border: 0; font-weight: 400; text-align: left; vertical-align: middle; }
shot-lab th { width: 3.5rem; }
shot-lab td:last-child { width: 2.5rem; text-align: right; font-weight: 600; font-variant-numeric: tabular-nums; }
shot-lab .sl-track { position: relative; height: 1.25rem; border-radius: 3px; background: var(--bg); }
shot-lab .sl-track i { display: block; height: 100%; border-radius: 3px; background: var(--control); }
shot-lab .sl-track s { position: absolute; top: -.2rem; bottom: -.2rem; width: 2px; background: var(--text); }
shot-lab pre { padding: .6rem .75rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .8125rem/1.6 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
shot-lab .sl-shots { margin-top: .75rem; padding: 0; list-style: none; counter-reset: shot; }
shot-lab .sl-shots li { display: grid; grid-template-columns: 1.5rem minmax(0, 1fr) auto; gap: .6rem; align-items: baseline; margin: 0; padding: .3rem 0; line-height: 1.4; counter-increment: shot; }
shot-lab .sl-shots li + li { border-top: 1px solid var(--line); }
shot-lab .sl-shots li::before { content: counter(shot); color: var(--muted); font-size: .875rem; }
shot-lab .sl-tag { padding: .1rem .5rem; border: 1px solid var(--control); border-radius: 6px; font: 400 .8125rem/1.5 var(--mono); }
shot-lab .sl-rows { position: relative; columns: 2; column-gap: 1.5rem; margin-top: .6rem; }
shot-lab .sl-rows label { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 0 .75rem; padding: .35rem .6rem; border: 1px solid transparent; border-radius: 6px; break-inside: avoid; line-height: 1.4; }
shot-lab .sl-rows label:has(:focus-visible) { outline-offset: -2px; }
shot-lab .sl-rows label:has(:checked) { border-color: var(--text); background: #2e2e32; }
shot-lab .sl-rows .sl-mark { font-size: .875rem; white-space: nowrap; }
shot-lab .sl-rows .sl-note { grid-column: 1 / -1; }
shot-lab .sl-rows b { color: var(--text); font-weight: 600; }
@container (max-width: 700px) {
  shot-lab .sl-pair { grid-template-columns: minmax(0, 1fr); }
  shot-lab .sl-pair > div + div { border-top: 1px solid var(--line); border-left: 0; }
  shot-lab .sl-rows { columns: 1; max-height: 24rem; overflow-y: auto; border: 1px solid var(--line); border-radius: 8px; }
}
.ft.sl-ok { fill: var(--ok); } .ft.sl-bad { fill: var(--bad); }
/* the text lies on the box, which takes the click */ .ft.sl-lead { pointer-events: none; }
.sl-track-svg { fill: var(--bg); } .sl-bar { fill: var(--control); } .sl-bar.on { fill: var(--text); }`;
if (!document.getElementById('shot-lab-css')) document.head.append(h('style', { id: 'shot-lab-css' }, CSS));

class ShotLab extends HTMLElement {
  connectedCallback() {
    if (this.body) return;
    this.uid = `sl-${Math.random().toString(36).slice(2, 8)}`;
    this.state = { variant: 'k0', subject: FIRST };
    // The flow follows this element's own events only, not those of the controls inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.status = h('p', { class: 'sl-note', role: 'status' });
    this.body = h('div');
    this.append(this.body);
    this.waiting('The recording is scored when you reach this box.');
    // Python starts when the reader is about to see the box, not when the page opens.
    this.io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { this.io.disconnect(); this.start(); } }, { rootMargin: '600px' });
    this.io.observe(this);
  }

  disconnectedCallback() { queueMicrotask(() => { if (!this.isConnected) this.io?.disconnect(); }); }

  /** The chosen commit subject, for the flow. */
  get value() { return this.state?.subject; }

  waiting(text, again) {
    this.status.textContent = text;
    this.body.replaceChildren(h('section', { class: 'sl-wait', 'aria-label': 'Recording' }, this.status,
      again ? h('p', { class: 'sl-gap' }, h('button', { type: 'button', class: 'btn', onclick: () => this.start() }, 'Try again')) : null));
  }

  async start() {
    this.waiting('Starting Python. The first time takes a few seconds…');
    try { tape ??= await readTape((s) => { this.status.textContent = pythonStatus(s); }); } catch (e) {
      this.waiting(`The recording could not be scored. ${e.message}`, true);
      return;
    }
    this.build();
    this.dispatchEvent(new CustomEvent('flow:input', { detail: this.value })); // feeds the flow without ticking Play
  }

  set(patch) {
    Object.assign(this.state, patch);
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  radio(field, value) {
    return h('input', { type: 'radio', name: `${this.uid}-${field}`, value, checked: value === this.state[field], onchange: () => this.set({ [field]: value }) });
  }

  build() {
    const { model, items, held, truth, labels } = tape;
    const total = items.length;
    this.about = h('span');
    this.right = h('p', { class: 'sl-right' });
    this.picked = h('p', { class: 'sl-picked' });
    this.bars = h('tbody');
    this.instruction = h('pre');
    this.warn = h('p', { class: 'sl-note sl-gap' });
    this.shots = h('ol', { class: 'sl-shots' });
    this.tokens = h('p', { class: 'sl-note sl-gap' });
    // One radio group in three rows of buttons: the arrow keys move through all eleven prompts.
    const choices = GROUPS.map(([label, options], n) => {
      const id = `${this.uid}-g${n}`;
      return h('div', { class: 'sl-group', role: 'group', 'aria-labelledby': id }, h('span', { class: 'sl-label', id }, label),
        h('div', { class: 'sl-chips' }, ...Object.entries(options).map(([value, text]) => h('label', {}, this.radio('variant', value), text))));
    });
    this.rows = items.map(({ text, label }) => {
      const mark = h('span', { class: 'sl-mark' });
      const said = h('b');
      return { mark, said, node: h('label', {}, this.radio('subject', text), h('span', {}, text), mark, h('span', { class: 'sl-note' }, 'true: ', h('b', {}, label), ' · said: ', said)) };
    });
    const list = h('div', { class: 'sl-rows' }, ...this.rows.map((r) => r.node));
    this.body.replaceChildren(
      h('section', { 'aria-label': 'Choose a prompt' },
        h('p', { class: 'sl-note' }, `Recording: ${model.name}, run on a GitHub Actions machine (CPU, ${processor(model.machine)}) on ${day(model.recorded)}, always the most likely next token, at most 4 new tokens. Not Claude or GPT.`),
        h('p', { class: 'sl-note' }, `This box holds the main set of ${total} subjects, all from that one processor. The ${held} held-out subjects ran on a different one (${processor(model.held_machine)}). They are not in this box, and their numbers are not to be set against these.`),
        h('fieldset', {}, h('legend', { class: 'sl-hidden' }, 'What goes in front of the real subject'), ...choices)),
      h('section', { class: 'sl-pair', 'aria-label': 'Score and prompt' },
        h('div', {},
          h('div', { role: 'status' }, h('p', { class: 'sl-note' }, 'Prompt: ', this.about), this.right, this.picked),
          h('table', {}, h('caption', {}, `What the model said, in ${total} replies. The upright line is the true count: ${truth[labels[0]]} of each label.`), this.bars)),
        h('div', {}, h('h4', {}, 'What went in front'), this.instruction, this.warn, this.shots, this.tokens)),
      h('section', { 'aria-label': `The ${total} subjects` },
        h('h4', {}, `All ${total} subjects`),
        h('p', { class: 'sl-note' }, 'Choose one to follow it in the player below.'),
        h('fieldset', {}, h('legend', { class: 'sl-hidden' }, 'Subject to follow'), list)));
    this.draw();
    // On a phone the list scrolls inside its own frame: start at the chosen row, without moving the page.
    const at = this.rows[this.index].node;
    list.scrollTop = at.offsetTop - list.clientHeight / 2;
  }

  get index() { return tape.items.findIndex((d) => d.text === this.state.subject); }

  draw() {
    const { variant, subject } = this.state;
    const v = tape.variants[variant];
    const total = tape.items.length;
    const share = (n) => `${(100 * n) / total}%`;
    const now = look(variant, this.index);

    this.about.textContent = v.about;
    this.right.replaceChildren('right ', h('b', {}, String(v.right)), ` of ${total}`);
    this.picked.replaceChildren(`${subject}: true `, h('b', {}, now.label), ', said ', h('b', {}, now.reply), ' ', h('span', { class: now.right ? 'ok' : 'bad' }, verdict(now.right)));
    this.bars.replaceChildren(...Object.entries(v.said).filter(([label, n]) => n > 0 || label in tape.truth).map(([label, n]) => h('tr', {},
      h('th', { scope: 'row' }, label),
      h('td', {}, h('div', { class: 'sl-track', 'aria-hidden': 'true' }, h('i', { style: `width:${share(n)}` }),
        label in tape.truth ? h('s', { style: `left:calc(${share(tape.truth[label])} - 1px)` }) : null)),
      h('td', {}, String(n)))));

    this.instruction.textContent = v.instruction;
    this.warn.textContent = v.examples.length ? (variant === 'rotated' ? 'Every label here is wrong, on purpose.' : '') : 'No examples.';
    this.warn.hidden = !this.warn.textContent;
    this.shots.replaceChildren(...v.examples.map(([text, label]) => h('li', {}, h('span', {}, text), h('span', { class: 'sl-tag' }, label))));
    this.shots.hidden = !v.examples.length;
    this.tokens.textContent = `The first of the ${total} requests was ${v.tokens} tokens long.`;

    this.rows.forEach(({ mark, said }, i) => {
      const { reply, right } = look(variant, i);
      mark.className = `sl-mark ${right ? 'ok' : 'bad'}`;
      mark.textContent = verdict(right);
      said.textContent = reply;
    });
  }
}

/* ---------- flow: shots ---------- */

/** Lines of at most `width` characters, broken at spaces. */
function wrap(text, width) {
  const out = [''];
  for (const word of text.split(' ')) {
    const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
    if (next.length <= width || !out.at(-1)) out[out.length - 1] = next; else out.push(word);
  }
  return out;
}

const NAMES = { k0: 'no examples', k2: '2 examples', k4: '4 examples', k8: '8 examples', chore_last: '8, chore last', policy_k8: 'rules + 8' };

function shots(input) {
  if (!tape) throw Object.assign(new Error('This starts when the box above has scored the recording.'), { notReady: true });
  const subject = input || FIRST;
  const at = tape.items.findIndex((d) => d.text === subject);
  if (at < 0) throw new Error(`Pick one of the ${tape.items.length} subjects in the box above.`);
  const total = tape.items.length;
  const V = tape.variants;
  const home = V.k8.examples.map(([text]) => text); // an example keeps its number in every order, so it can travel

  /** The request as rows: what the user says, then what the assistant says. The instruction opens the first user message. */
  const draw = (variant, bars, { replied = true } = {}) => (layer, api) => {
    const { narrow } = api;
    const { examples, instruction } = V[variant];
    const [ux, uw, ax, aw] = narrow ? [2, 284, 290, 68] : [2, 446, 454, 70];
    const now = look(variant, at);
    api.text('head-user', ux, 14, narrow ? 'user (Commit: … Label:)' : 'user', { muted: true, size: 13 });
    api.text('head-assistant', ax, 14, 'assistant', { muted: true, size: 13 });

    const [first, ...rules] = instruction.split('\n');
    const opening = wrap(first, narrow ? 38 : 58);
    const plain = opening.length;
    if (rules.length) opening.push(`+ ${rules.length} lines: what each label means`);
    let y = 24;
    /** One user box. `lead` lines of the instruction come first in the box that opens the request. */
    const row = (id, text, on) => {
      const lead = y === 24 ? opening : [];
      const lines = narrow ? wrap(text, 38) : [`Commit: ${text} ↵ Label:`];
      const tall = 8 + (lead.length + lines.length) * 18;
      const box = api.box(id, ux, y, uw, tall, '', { on, k: on ? 'messages' : null, rx: 6 });
      lines.forEach((line, i) => box.append(api.text(null, ux + 9, y + 18 + (lead.length + i) * 18, line, { size: 14 })));
      lead.forEach((line, i) => api.text(`lead-${i}`, ux + 9, y + 18 + i * 18, line, { muted: i < plain, size: 14, cls: 'sl-lead' }));
      const answer = [ax, y + tall - 26, aw, 26];
      y += tall + 4;
      return answer;
    };
    examples.forEach(([text, label]) => {
      const n = home.indexOf(text) + 1;
      const place = row(`ex-${n}`, text, false);
      api.box(`label-${n}`, ...place, label, { k: null, rx: 6, size: 14 });
    });
    const place = row('m-input', subject, true);
    api.box('reply', ...place, replied ? now.reply : '?', { on: replied, k: replied ? 'reply' : null, rx: 6, size: 14 });
    if (replied) api.text('mark', ux, y + 14, `${verdict(now.right)}: the true label is ${now.label}`, { cls: now.right ? 'sl-ok' : 'sl-bad', size: 14 });

    if (!bars.length) return;
    // The whole set, one bar for each prompt seen so far. All of them come from one recording on one machine.
    const [bx, bw] = narrow ? [2, 356] : [546, 172];
    let by = narrow ? y + 46 : 14;
    api.text('bars', bx, by, `all ${total}: how many right`, { muted: true, size: 13 });
    by += 20;
    for (const name of bars) {
      const { right } = V[name];
      const on = name === variant;
      const g = api.g({ 'data-id': `bar-${name}`, 'data-k': on ? 'right_of_40' : null });
      g.append(
        api.text(null, bx, by, NAMES[name], { size: 14 }),
        api.text(null, bx + bw, by, String(right), { size: 14, anchor: 'end' }),
        api.h('rect', { x: bx, y: by + 6, width: bw, height: 7, rx: 2, class: 'sl-track-svg' }),
        api.h('rect', { x: bx, y: by + 6, width: (bw * right) / total, height: 7, rx: 2, class: `sl-bar${on ? ' on' : ''}` }));
      by += 36;
    }
  };

  const facts = (variant, bars, replied = true) => {
    const { reply, right, label } = look(variant, at);
    return {
      messages: messagesFor(variant, subject).map((m, i) => `${i + 1}  ${m.role.padEnd(9)}  ${JSON.stringify(m.content)}`).join('\n'),
      ...(replied ? { reply: { reply, true_label: label, right }, right_of_40: Object.fromEntries(bars.map((b) => [NAMES[b], V[b].right])) } : {}),
    };
  };
  const step = (variant, seen, more) => ({ render: draw(variant, seen), data: facts(variant, seen), ...more });
  const count = messagesFor('k2', subject).length;
  const moved = V.chore_last.right - V.k8.right;

  return {
    height: 320,
    steps: [
      { caption: 'No examples: one message.', why: 'The instruction, an empty line, then the subject.', render: draw('k0', [], { replied: false }), data: facts('k0', [], false) },
      step('k0', ['k0'], { caption: 'The model’s reply.', why: `From the recording. With this prompt, ${V.k0.right} of the ${total} subjects were right.` }),
      step('k2', ['k0', 'k2'], { caption: '+ 2 examples: a fix and a feat.', why: `Now ${V.k2.right} of ${total} are right.`,
        ask: { q: 'Two solved examples are put in front, as earlier turns. How many messages does the request carry now?', kind: 'number', accept: count,
          reveal: `${count}: two for each example, and the real input. You wrote four of them, two in the model’s name.` } }),
      step('k4', ['k0', 'k2', 'k4'], { caption: '+ 2 more: a docs and a chore. One of each label.',
        why: `The total went from ${V.k2.right} to ${V.k4.right}. Underneath, docs went from ${V.k2.hits.docs} right to ${V.k4.hits.docs}.` }),
      step('k8', ['k0', 'k2', 'k4', 'k8'], { caption: '+ 4 more: two of each label.', why: `Chore was said ${V.k8.said.chore} times in ${total} replies.` }),
      step('chore_last', ['k0', 'k2', 'k4', 'k8', 'chore_last'], { caption: 'The same eight, reordered.', why: 'Grouped by label, the two chore examples last.',
        ask: { q: `Same eight examples, new order: grouped by label, the two chore examples last. The whole set scored ${V.k8.right}. What now?`,
          choices: ['lower', 'about the same', 'higher'], accept: ['higher'], reveal: `${V.chore_last.right}. Order alone moved the score by ${moved} of ${total}.` } }),
      step('policy_k8', ['k0', 'k2', 'k4', 'k8', 'chore_last', 'policy_k8'], { caption: '+ the rules in words, with the eight examples in their first order.',
        why: `Rules alone scored ${V.policy.right}. Examples alone ${V.k8.right}. Together ${V.policy_k8.right}.` }),
    ],
  };
}

if (!customElements.get('shot-lab')) customElements.define('shot-lab', ShotLab);
window.LA.flows.register('shots', shots);
