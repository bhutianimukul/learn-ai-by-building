// "Ship 3b: migrating to a new model" lesson: the <move-bench> and the flow "move-run".
// The port below is a copy of code/_lib/move_desk.py. If that file changes, change this copy too.
// "old" and "new" are STAND-INS with habits that we invented. No model runs here.

/* ---------- the port ---------- */

const ALWAYS = 'ALWAYS offer to connect the customer to a person.';
const WHEN_ASKED = 'Offer a person only if the customer asks for one, or if the pages do not hold the answer.';
const NUMBERED = 'Write steps as a numbered list, one step per line.';
const ONLY_JSON = 'Reply with the JSON object and nothing else.';
const THOROUGH = 'Think of everything the customer may want to know, and explain it.';
const PROMPT = ['Answer from our help pages.', 'For a form, return JSON.', ALWAYS];
const EDITS = {
  'ask for thorough answers': (lines) => [...lines, THOROUGH],
  'ask for numbered steps': (lines) => [...lines, NUMBERED],
  'ask for JSON only': (lines) => [...lines, ONLY_JSON],
  'delete the ALWAYS line': (lines) => lines.filter((x) => x !== ALWAYS),
  'offer a person when asked': (lines) => lines.map((x) => (x === ALWAYS ? WHEN_ASKED : x)),
};
const KINDS = [['fact', 45], ['steps', 25], ['form', 20], ['thanks', 20], ['person', 10]];
const [CANARY_DAYS, BACK_DAYS] = [5, 3];

function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CASES = KINDS.flatMap(([kind, n]) => Array.from({ length: n }, (_, i) => ({ id: `${kind}-${String(i).padStart(2, '0')}`, kind })));
CASES.forEach((c, n) => { const draw = rng(9000 + n); c.luck = [draw(), draw(), draw(), draw()]; });

function fault(model, lines, { kind, luck: [knows, habit, slip, length] }) {
  const isNew = model === 'new';
  const has = (x) => lines.includes(x);
  if (kind === 'steps' && !has(NUMBERED) && habit > (isNew ? 0.55 : 0.92)) return 'steps in one paragraph';
  if (kind === 'form' && !has(ONLY_JSON) && habit > (isNew ? 0.65 : 0.95)) return 'text around the JSON';
  if (kind === 'thanks' && has(ALWAYS) && habit > (isNew ? 0.5 : 0.9)) return 'offers a person for no reason';
  if (kind === 'person' && !has(ALWAYS) && !has(WHEN_ASKED) && habit > 0.5) return 'does not offer a person';
  if (has(THOROUGH) && length > 0.8) return 'too long';
  if ((kind === 'fact' || kind === 'steps') && ((isNew && slip < 0.02) || knows > (isNew ? 0.95 : 0.72))) return 'wrong fact';
  return null;
}

/** Everything that follows from a choice of edits (their numbers) and the days left. */
function move(edits, days) {
  const lines = Object.values(EDITS).reduce((now, edit, i) => (edits.includes(i) ? edit(now) : now), PROMPT);
  const rows = CASES.map((c) => ({ ...c, before: fault('old', PROMPT, c), after: fault('new', lines, c) }));
  const fixed = rows.filter((r) => r.before && !r.after);
  const broken = rows.filter((r) => !r.before && r.after);
  const n = rows.length;
  const middle = (fixed.length - broken.length) / n;
  const half = (1.96 * Math.sqrt(Math.max(fixed.length + broken.length - (fixed.length - broken.length) ** 2 / n, 0))) / n;
  const must = broken.filter((r) => r.kind === 'person');
  const next = must.length || middle - half < -0.05 ? 'repair the prompt' : days >= CANARY_DAYS + BACK_DAYS ? 'start the canary' : 'ask for a decision';
  return {
    lines, rows, fixed, broken, must, middle, low: middle - half, high: middle + half, next,
    old: rows.filter((r) => !r.before).length, now: rows.filter((r) => !r.after).length,
  };
}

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
const points = (x) => `${x < 0 ? '−' : '+'}${Math.abs(100 * x).toFixed(1)}`;
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const fresh = () => ({ edits: [], days: 27 });
const NAMES = { fact: 'questions about facts', steps: 'how-to questions', form: 'forms (JSON)', thanks: '“thanks, bye”', person: '“I want a person”' };
const WHY = {
  'repair the prompt': (m) => (m.must.length ? `${plural(m.must.length, 'must-pass case')} broken. An average cannot buy that back.` : `The change is between ${points(m.low)} and ${points(m.high)} points. A drop of more than 5 is still possible.`),
  'start the canary': (m, days) => `No must-pass case is broken, the change is at least ${points(m.low)} points, and ${days} days are enough for a canary and a way back.`,
  'ask for a decision': (m, days) => `The eval is fine, but ${plural(days, 'day')} are not enough for ${CANARY_DAYS} days of canary and ${BACK_DAYS} days in which you can still go back.`,
};

/* ---------- <move-bench> ---------- */

const CSS = `
.part > move-bench { max-width: var(--wide); clear: right; }
move-bench { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
move-bench p { margin: 0; }
move-bench section { padding: var(--box); }
move-bench section + section { border-top: 1px solid var(--line); }
.part move-bench h4 { margin: 0 0 .6rem; }
move-bench .mb-buttons { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: 1.1rem; }
move-bench .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
move-bench .mb-label { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: .9375rem; }
move-bench .mb-label output { font-weight: 600; font-variant-numeric: tabular-nums; }
move-bench input[type=range] { width: 100%; min-height: 2rem; }
move-bench .mb-prompt { margin: 0 0 1.1rem; padding: .7rem .9rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .875rem/1.6 var(--mono); list-style: none; }
move-bench .mb-prompt li { margin: 0; overflow-wrap: anywhere; }
move-bench .mb-prompt .new { color: var(--ok); }
move-bench table { width: 100%; margin: 0; border-collapse: collapse; font-size: .9375rem; }
move-bench :is(th, td) { padding: .4rem .5rem .4rem 0; border-bottom: 1px solid var(--line); text-align: right; font-variant-numeric: tabular-nums; }
move-bench :is(th, td):first-child { text-align: left; font-weight: 400; }
move-bench thead th { color: var(--muted); font-weight: 400; font-size: .875rem; }
move-bench tfoot :is(th, td) { border-bottom: 0; font-weight: 600; }
move-bench .mb-note { color: var(--muted); font-size: .875rem; line-height: 1.5; margin-top: .75rem; }
move-bench .mb-big { font-weight: 600; line-height: 1.6; }
move-bench .bad { color: var(--bad); }
move-bench .ok { color: var(--ok); }
.fb.mb-bad { stroke: var(--bad); } .ft.mb-bad { fill: var(--bad); } .fb.mb-ok { stroke: var(--ok); } .ft.mb-ok { fill: var(--ok); }`;
if (!document.getElementById('move-bench-css')) document.head.append(h('style', { id: 'move-bench-css' }, CSS));

class MoveBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = fresh();
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `mb-${Math.random().toString(36).slice(2, 8)}`;
    this.syncs = [];
    const buttons = Object.keys(EDITS).map((name, i) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => {
        const { edits } = this.state;
        this.state.edits = edits.includes(i) ? edits.filter((x) => x !== i) : [...edits, i].sort((x, y) => x - y);
        this.changed();
      } }, name);
      this.syncs.push(() => b.setAttribute('aria-pressed', String(this.state.edits.includes(i))));
      return b;
    });
    const out = h('output', { for: `${uid}-days` });
    const days = h('input', { id: `${uid}-days`, type: 'range', min: 1, max: 60, step: 1, oninput: () => { this.state.days = Number(days.value); this.changed(); } });
    this.syncs.push(() => { days.value = this.state.days; out.textContent = plural(this.state.days, 'day'); days.setAttribute('aria-valuetext', out.textContent); });
    this.lines = h('ul', { class: 'mb-prompt', 'aria-label': 'The prompt for the new model' });
    this.body = h('tbody');
    this.foot = h('tfoot');
    this.list = h('p', { class: 'mb-note' });
    this.verdict = h('p', { class: 'mb-big', role: 'status' });
    this.why = h('p', { class: 'mb-note' });
    this.append(
      h('section', { 'aria-label': 'The prompt' }, h('h4', {}, 'Edits to the prompt'),
        h('div', { class: 'mb-buttons', role: 'group', 'aria-label': 'Edits to the prompt' }, ...buttons), this.lines,
        h('label', { class: 'mb-label', for: `${uid}-days` }, h('span', {}, 'Days until the old model ends'), out), days),
      h('section', { 'aria-label': 'The eval' }, h('h4', {}, 'Right answers, case by case'),
        h('table', {}, h('thead', {}, h('tr', {}, ...['kind of case', 'old', 'new', 'broken'].map((x) => h('th', { scope: 'col' }, x)))), this.body, this.foot), this.list),
      h('section', { 'aria-label': 'Next step' }, h('h4', {}, 'Next step'), this.verdict, this.why));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { edits, days } = this.state;
    this.syncs.forEach((f) => f());
    const m = move(edits, days);
    this.lines.replaceChildren(...m.lines.map((x) => h('li', { class: PROMPT.includes(x) ? '' : 'new' }, `${PROMPT.includes(x) ? '' : '+ '}${x}`)));
    this.body.replaceChildren(...KINDS.map(([kind, n]) => {
      const rows = m.rows.filter((r) => r.kind === kind);
      const [a, b, lost] = [rows.filter((r) => !r.before).length, rows.filter((r) => !r.after).length, m.broken.filter((r) => r.kind === kind).length];
      return h('tr', {}, h('th', { scope: 'row' }, `${NAMES[kind]}, ${n}`), h('td', {}, String(a)), h('td', { class: b < a ? 'bad' : b > a ? 'ok' : '' }, String(b)), h('td', { class: lost ? 'bad' : '' }, String(lost)));
    }));
    this.foot.replaceChildren(h('tr', {}, h('th', { scope: 'row' }, 'all 120'), h('td', {}, String(m.old)), h('td', {}, String(m.now)), h('td', {}, String(m.broken.length))));
    const kinds = {};
    m.broken.forEach((r) => { kinds[r.after] = (kinds[r.after] ?? 0) + 1; });
    this.list.textContent = m.broken.length ? `Broken: ${Object.entries(kinds).map(([k, n]) => `${k} (${n})`).join(', ')}. Fixed: ${m.fixed.length}.` : `Nothing is broken. Fixed: ${m.fixed.length}.`;
    this.verdict.replaceChildren(h('span', { class: m.next === 'start the canary' ? 'ok' : 'bad' }, `${m.next[0].toUpperCase()}${m.next.slice(1)}.`));
    this.why.textContent = WHY[m.next](m, days);
  }
}

/* ---------- flow: move-run ---------- */

function moveRun(input) {
  const { edits, days } = input ? JSON.parse(input) : fresh();
  const plain = move([], days);
  const m = move(edits, days);
  const place = (api) => (api.narrow
    ? { request: [90, 6, 180, 62], old: [8, 106, 164, 62], fresh: [188, 106, 164, 62], diff: [60, 206, 240, 62], next: [60, 306, 240, 62] }
    : { request: [8, 84, 160, 66], old: [212, 20, 150, 66], fresh: [212, 148, 150, 66], diff: [404, 84, 140, 66], next: [582, 84, 132, 66] });
  const scene = ({ request, cls, old, now, diff, diffCls, next, nextCls, on }) => (layer, api) => {
    const p = place(api);
    const box = (id, label, sub, c = '') => api.box(id, ...p[id], label, { sub, cls: c, on: on === id, dim: sub == null, k: id });
    box('request', 'the request', request, cls);
    box('old', 'old model', old);
    box('fresh', 'new model', now);
    box('diff', 'case by case', diff, diffCls);
    if (api.narrow) box('next', next ?? 'next step', next ? plural(days, 'day') + ' left' : null, nextCls);
    else box('next', next ? next.replace(/^(\w+ \w+) /, '$1\n') : 'next step', next ? undefined : null, nextCls);
    const link = (id, a, b, active) => {
      const [ax, ay, aw, ah] = p[a];
      const [bx, by, bw, bh] = p[b];
      if (api.narrow) api.arrow(id, Math.max(ax + 20, Math.min(ax + aw - 20, bx + bw / 2)), ay + ah + 3, Math.max(bx + 20, Math.min(bx + bw - 20, ax + aw / 2)), by - 4, { dim: !active });
      else api.arrow(id, ax + aw + 3, ay + ah / 2, bx - 4, by + bh / 2, { dim: !active });
    };
    link('a1', 'request', 'old', old != null);
    link('a2', 'request', 'fresh', now != null);
    link('a3', 'old', 'diff', diff != null);
    link('a4', 'fresh', 'diff', diff != null);
    link('a5', 'diff', 'next', next != null);
  };
  const names = Object.keys(EDITS).filter((_, i) => edits.includes(i));
  const steps = [
    {
      caption: 'Only the model id is changed. The new model answers with an error.',
      why: 'Temperature 0, thinking switched off, and a half-written reply at the end: this new model accepts none of the three.',
      render: scene({ request: '3 settings refused', cls: 'mb-bad', on: 'request' }), data: { request: { temperature: 0, thinking: { type: 'disabled' }, last_message: 'assistant' } },
    },
    {
      caption: 'The request is repaired. Both models answer the same 120 cases with the old prompt.',
      why: 'Same cases, same judge, same prompt. Only the model differs.',
      render: scene({ request: 'accepted', old: `${plain.old} right`, now: `${plain.now} right`, on: 'fresh' }), data: { old: { right: plain.old }, fresh: { right: plain.now } },
    },
    {
      caption: `Case by case: ${plain.fixed.length} fixed, ${plain.broken.length} broken.`,
      why: 'The totals are equal. The answers are not.',
      render: scene({ request: 'accepted', old: `${plain.old} right`, now: `${plain.now} right`, diff: `${plain.broken.length} broken`, diffCls: 'mb-bad', on: 'diff' }),
      data: { diff: { fixed: plain.fixed.map((r) => r.id).join(' '), broken: plain.broken.map((r) => r.id).join(' ') } },
      ask: { q: `Both models are right on ${plain.old} of 120. How many cases that worked before are broken now?`, choices: ['0', String(plain.broken.length), '30'], accept: String(plain.broken.length), reveal: `${plain.broken.length}. As many others were fixed, so the total hides them.` },
    },
  ];
  if (names.length) {
    steps.push({
      caption: `With your ${plural(names.length, 'edit')}: ${m.now} right, ${m.broken.length} broken.`,
      why: `${names.join(', ')}.`,
      render: scene({ request: 'new prompt', old: `${m.old} right`, now: `${m.now} right`, diff: `${m.broken.length} broken`, diffCls: m.broken.length ? 'mb-bad' : 'mb-ok', on: 'diff' }),
      data: { request: { prompt: m.lines }, diff: { fixed: m.fixed.length, broken: m.broken.map((r) => r.id).join(' ') } },
    });
  }
  const good = m.next === 'start the canary';
  steps.push({
    caption: `${plural(days, 'day')} left. Next step: ${m.next}.`,
    why: WHY[m.next](m, days),
    render: scene({ request: 'accepted', old: `${m.old} right`, now: `${m.now} right`, diff: `${m.broken.length} broken`, diffCls: m.broken.length ? 'mb-bad' : 'mb-ok', next: m.next, nextCls: good ? 'mb-ok' : 'mb-bad', on: 'next' }),
    data: { next: { step: m.next, change: `${points(m.low)} to ${points(m.high)} points`, must_pass_broken: m.must.length, days_left: days } },
    ask: {
      q: `The change is between ${points(m.low)} and ${points(m.high)} points, ${plural(m.must.length, 'must-pass case')} broken, ${plural(days, 'day')} left. What now?`,
      choices: ['repair the prompt', 'start the canary', 'ask for a decision'], accept: m.next, reveal: WHY[m.next](m, days),
    },
  });
  return { height: 240, steps };
}

if (!customElements.get('move-bench')) customElements.define('move-bench', MoveBench);
window.LA.flows.register('move-run', moveRun);
