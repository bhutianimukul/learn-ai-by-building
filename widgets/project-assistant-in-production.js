// "Project: the assistant in production" lesson: the <watch-desk> and the flow "one-live-question".
// Questions and recorded replies come from code/_lib/cited_runs.py, documents from handbook.py (through cited-data.js).
// The day is SIMULATED. The port below is a copy of code/_lib/live_desk.py. If that file changes, change this copy too.
import { attach, isRefusal, isRight, loadCited } from './cited-data.js';

/* ---------- the port ---------- */

const REFUSAL = 'Not in the documents.';
const OPEN = 540;
const RELEASE_AT = 660;
const CLOSE = 1020;
const PER_MINUTE = 2;
const READ_MS = 20.882831581416262;      // both measured: see speeds() in live_desk.py
const WRITE_MS = 121.34404407449433;
const BASE = 'You answer questions of the staff of Brindle Lockers. Use only the documents below. Answer in one short sentence.';
const RULE = ' If the documents do not contain the answer, reply exactly: Not in the documents.';

function randomStream(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const supported = (c, reply, texts) => attach(reply, new Map(c.docs.map((d) => [d, texts.get(d)]))).every((row) => row.ok);
const wayOf = (release) => (release === 'r3' ? 'rule' : 'norule');
export function saysOf(release, c, texts) {
  const text = c.replies[wayOf(release)];
  return release === 'r2' || supported(c, text, texts) ? text : REFUSAL;
}
export function failureOf(c, reply) {
  if (!c.q.answers.length) return isRefusal(reply) ? '' : 'makes up an answer';
  if (isRight(c.q, reply)) return '';
  if (!c.docs.some((d) => c.q.answers.includes(d))) return 'search missed it';
  return isRefusal(reply) ? 'refuses, though it could answer' : 'wrong fact';
}
export function callOf(release, c, texts) {
  const prompt = `${BASE}${release === 'r3' ? RULE : ''}\n\n${c.docs.map((d) => `[${d}]\n${texts.get(d)}`).join('\n\n')}`;
  const read = Math.ceil((prompt.length + c.q.text.length) / 4);
  const written = Math.ceil(c.replies[wayOf(release)].length / 4);
  return { read, written, seconds: (read * READ_MS + written * WRITE_MS) / 1000 };
}
export function dayOf(release, { cases, texts }, backAt = null, seed = 12) {
  const draw = randomStream(seed);
  const known = {};
  return Array.from({ length: (CLOSE - OPEN) * PER_MINUTE }, (_, n) => {
    const minute = OPEN + n / PER_MINUTE;
    const c = cases[Math.floor(draw() * cases.length)];
    const live = minute >= RELEASE_AT && (backAt === null || minute < backAt) ? release : 'r1';
    known[live + c.q.id] ??= (() => {
      const text = saysOf(live, c, texts);
      return { refused: isRefusal(text), failure: failureOf(c, text), usual: failureOf(c, saysOf('r1', c, texts)) };
    })();
    return { minute, caseId: c.q.id, release: live, ...known[live + c.q.id] };
  });
}
export function alarmOf(rows, size, low, high) {
  let count = 0;
  for (let n = 1; n <= rows.length; n++) {
    count += rows[n - 1].refused;
    if (n > size) count -= rows[n - size - 1].refused;
    if (n >= size && (count / size < low || count / size > high)) return n;
  }
  return null;
}
export function damageOf(rows) {
  const hit = rows.filter((r) => r.release !== 'r1');
  const madeUp = hit.filter((r) => r.failure === 'makes up an answer');
  return { questions: hit.length, madeUp: madeUp.length, extra: madeUp.filter((r) => r.usual === '').length,
    refused: hit.filter((r) => r.failure === 'refuses, though it could answer').length };
}
export function signalsOf(release, { cases, texts }) {
  const calls = cases.map((c) => callOf(release, c, texts));
  const ordered = calls.map((c) => c.seconds).sort((a, b) => a - b);
  return { p50: ordered[Math.ceil(ordered.length / 2) - 1],
    per1000: calls.reduce((s, c) => s + c.read * 0.1 + c.written * 0.5, 0) / 1000 / cases.length,
    refused: cases.filter((c) => isRefusal(saysOf(release, c, texts))).length / cases.length };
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
const s = (tag, attrs = {}, text) => {
  const n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  if (text != null) n.textContent = text;
  return n;
};
const clock = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.floor(m) % 60).padStart(2, '0')}`;
const pct = (x) => `${Math.round(100 * x)}%`;
const CHOICES = [
  ['release', 'What goes live at 11:00', [['r1', 'Nothing new'], ['r2', 'r2: the check is lost'], ['r3', 'r3: a stricter prompt']]],
  ['alarm', 'The alarm rings under 20% refusals. “Both sides” also over 70%', [['off', 'Off'], ['low', 'Too few refusals'], ['both', 'Both sides']]],
  ['size', 'It looks at the last', [['25', '25 answers'], ['50', '50 answers'], ['100', '100 answers']]],
  ['question', 'The question for the player below', [['u04', 'Emergency number'], ['u15', 'A password'], ['a16', 'Stolen laptop'], ['a19', 'Code by phone']]],
];
const START = { release: 'r2', alarm: 'off', size: '50', question: 'u04' };

const CSS = `
.part > watch-desk { max-width: var(--wide); clear: right; }
watch-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
watch-desk p, watch-desk ul { margin: 0; }
watch-desk section { padding: var(--box); display: grid; gap: 1rem; }
watch-desk section > * { min-width: 0; }
watch-desk section + section { border-top: 1px solid var(--line); }
watch-desk .wd-label { margin: 0 0 .35rem; font-size: .9375rem; }
watch-desk .wd-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
watch-desk .btn { min-height: 2.75rem; }
watch-desk .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
watch-desk .wd-verdict { font-weight: 600; line-height: 1.6; min-height: 3.2em; }
watch-desk svg { display: block; width: 100%; height: auto; }
watch-desk .wd-axis { stroke: var(--line); } watch-desk .wd-line { fill: none; stroke: var(--text); stroke-width: 1.8; }
watch-desk .wd-limit { stroke: var(--muted); stroke-dasharray: 5 5; } watch-desk .wd-live { stroke: var(--muted); }
watch-desk .wd-ring { stroke: var(--bad); stroke-width: 2; } watch-desk text { fill: var(--muted); font-size: 13px; } watch-desk .wd-ringtext { fill: var(--bad); }
watch-desk .wd-rows { list-style: none; padding: 0; display: grid; gap: .45rem; font-size: .9375rem; line-height: 1.5; font-variant-numeric: tabular-nums; }
watch-desk .wd-rows li { margin: 0; display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr) minmax(0, 1fr); gap: .75rem; }
watch-desk .wd-rows li:first-child, watch-desk .wd-quiet { color: var(--muted); }
watch-desk .wd-quiet { font-size: .9375rem; }
watch-desk .bad { color: var(--bad); }
.fb.wd-bad { stroke: var(--bad); } .ft.wd-bad { fill: var(--bad); } .fb.wd-ok { stroke: var(--ok); } .ft.wd-ok { fill: var(--ok); }`;

/* ---------- <watch-desk> ---------- */

let loaded = null;

class WatchDesk extends HTMLElement {
  async connectedCallback() {
    if (this.wd) return;
    this.wd = { ...START };
    if (!document.getElementById('watch-desk-css')) document.head.append(h('style', { id: 'watch-desk-css' }, CSS));
    const wait = h('section', {}, h('p', { class: 'wd-quiet', role: 'status' }, 'Reading the recording …'));
    this.append(wait);
    try {
      loaded = await loadCited();
    } catch {
      wait.replaceChildren(h('p', { role: 'alert' }, 'The recording could not be read. Reload the page to try again.'));
      return;
    }
    this.syncs = [];
    const group = ([field, label, options]) => h('div', {}, h('p', { class: 'wd-label' }, label),
      h('div', { class: 'wd-buttons', role: 'group', 'aria-label': label }, ...options.map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.wd[field] = value; this.changed(); } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(this.wd[field] === value)));
        return b;
      })));
    this.verdict = h('p', { class: 'wd-verdict', role: 'status' });
    this.chart = h('div', {});
    this.rows = h('ul', { class: 'wd-rows' });
    wait.replaceWith(
      h('section', { 'aria-label': 'Settings' }, ...CHOICES.slice(0, 3).map(group)),
      h('section', { 'aria-label': 'The simulated day' }, this.verdict, this.chart, this.rows),
      h('section', { 'aria-label': 'A question for the player' }, group(CHOICES[3])));
    this.changed();
  }

  get value() { return loaded && this.wd ? JSON.stringify(this.wd) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((f) => f());
    const { release, alarm, size } = this.wd;
    const n = Number(size);
    const open = dayOf(release, loaded);
    const rang = alarm === 'off' ? null : alarmOf(open, n, 0.2, alarm === 'both' ? 0.7 : 2);
    const ringAt = rang && open[rang - 1].minute;
    const falseAlarm = ringAt && (release === 'r1' || ringAt < RELEASE_AT);
    const rows = ringAt && !falseAlarm ? dayOf(release, loaded, ringAt + 5) : open;
    const d = damageOf(rows);
    const harm = release === 'r3' ? `refused ${d.refused} questions that a document answers` : `made up ${d.madeUp} answers`;
    let say = 'A normal day. ';
    if (release !== 'r1') say = `${release} answered ${d.questions} questions and ${harm}. `;
    if (alarm === 'off') say += 'No alarm is set.';
    else if (!ringAt) say += release === 'r1' ? 'The alarm stays silent, as it should.' : 'The alarm never rings.';
    else if (falseAlarm) say += `A false alarm at ${clock(ringAt)}: nothing was wrong.${release === 'r1' ? '' : ' It came before the release, so we count no repair.'}`;
    else say += `The alarm rings at ${clock(ringAt)}, and r1 is back at ${clock(ringAt + 5)}.`;
    this.verdict.textContent = say;
    this.verdict.classList.toggle('bad', release !== 'r1' && (!ringAt || Boolean(falseAlarm)));
    this.drawChart(rows, n, alarm, ringAt, release);
    const before = signalsOf('r1', loaded);
    const after = signalsOf(release, loaded);
    const row = (...cells) => h('li', {}, ...cells.map((c) => h('span', {}, c)));
    this.rows.replaceChildren(row('For the 36 test questions', 'before', 'after 11:00'), row('Errors', '0', '0'),
      row('Half of the answers within', `${before.p50.toFixed(1)} s`, `${after.p50.toFixed(1)} s`),
      row('Dollars for 1,000', before.per1000.toFixed(3), after.per1000.toFixed(3)),
      row('Refusals', pct(before.refused), pct(after.refused)));
  }

  drawChart(rows, size, alarm, ringAt, release) {
    const W = 640;
    const H = 230;
    const x = (m) => 44 + ((m - OPEN) / (CLOSE - OPEN)) * (W - 60);
    const y = (v) => 14 + (1 - v) * (H - 46);
    const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': `Share of refusals among the last ${size} answers, from 09:00 to 17:00. ${this.verdict.textContent}` });
    for (const v of [0, 0.5, 1]) {
      svg.append(s('line', { class: 'wd-axis', x1: 44, x2: W - 16, y1: y(v), y2: y(v) }), s('text', { x: 38, y: y(v) + 4, 'text-anchor': 'end' }, pct(v)));
    }
    for (const m of [540, 660, 780, 900, 1020]) svg.append(s('text', { x: x(m), y: H - 10, 'text-anchor': m === 1020 ? 'end' : 'middle' }, clock(m)));
    if (alarm !== 'off') for (const v of alarm === 'both' ? [0.2, 0.7] : [0.2]) svg.append(s('line', { class: 'wd-limit', x1: 44, x2: W - 16, y1: y(v), y2: y(v) }));
    if (release !== 'r1') svg.append(s('line', { class: 'wd-live', x1: x(RELEASE_AT), x2: x(RELEASE_AT), y1: y(1), y2: y(0) }), s('text', { x: x(RELEASE_AT) - 6, y: y(1) + 14, 'text-anchor': 'end' }, `${release} goes live`));
    let count = 0;
    const points = [];
    rows.forEach((r, i) => {
      count += r.refused;
      if (i >= size) count -= rows[i - size].refused;
      if (i >= size - 1) points.push(`${x(r.minute).toFixed(1)},${y(count / size).toFixed(1)}`);
    });
    svg.append(s('polyline', { class: 'wd-line', points: points.join(' ') }));
    if (ringAt) svg.append(s('line', { class: 'wd-ring', x1: x(ringAt), x2: x(ringAt), y1: y(1), y2: y(0) }), s('text', { class: 'wd-ringtext', x: x(ringAt) + 6, y: y(1) + 14 }, `alarm ${clock(ringAt)}`));
    this.chart.replaceChildren(svg);
  }
}

/* ---------- flow: one-question ---------- */

function oneQuestion(input) {
  if (!loaded || !input) throw Object.assign(new Error('The recording is still loading.'), { notReady: true });
  const { release, question } = JSON.parse(input);
  const c = loaded.cases.find((k) => k.q.id === question);
  const raw = c.replies[wayOf(release)];
  const text = saysOf(release, c, loaded.texts);
  const bad = failureOf(c, text);
  const call = callOf(release, c, loaded.texts);
  const names = ['door', 'search', 'model', 'the check', 'user', 'log line'];

  const scene = ({ now, subs = {}, state = '' }) => (layer, api) => {
    names.forEach((label, i) => {
      const [x, y, w, hh] = api.narrow ? [12 + (i % 2) * 172, 10 + Math.floor(i / 2) * 84, 158, 60] : [6 + (i % 3) * 242, 12 + Math.floor(i / 3) * 104, 210, 66];
      const off = label === 'the check' && release === 'r2';
      api.box(`s${i}`, x, y, w, hh, label, { on: i === now && !state, dim: i > now, sub: subs[i] ?? (off && i <= now ? 'off' : undefined), cls: i === now && state ? `wd-${state}` : '', k: null });
    });
  };
  const steps = [
    { caption: `“${c.q.text}” The key is right, so the door opens.`, why: 'Without the key: 401, one log line, and no model call.', render: scene({ now: 0, subs: { 0: 'key is right' } }), data: { question: c.q.text } },
    { caption: `Search takes the two best documents: ${c.docs.join(' and ')}.`, why: c.q.answers.length ? 'One of them holds the answer.' : 'No document of the handbook holds the answer.', render: scene({ now: 1, subs: { 1: '2 documents' } }), data: { documents: c.docs } },
    { caption: `The model wrote (a recording): “${raw}”`, why: `About ${call.read} tokens read and ${call.written} written. ${call.seconds.toFixed(1)} seconds, computed.`, render: scene({ now: 2, subs: { 2: `${call.seconds.toFixed(1)} s` } }), data: { reply: raw } },
  ];
  const checked = release === 'r2' ? ['The check is off. The text goes through unread.', 'No error, no line in any log says so.', 'off', 'bad']
    : isRefusal(raw) ? ['The model already refused. The check has nothing to replace.', 'A refusal claims nothing.', 'nothing to do', 'ok']
      : text === raw ? ['The check compares the words with both documents. They are supported.', 'It is a comparison of words, so it can be wrong.', 'supported', 'ok']
        : ['The check does not find these words in the documents. It replaces the reply.', 'This is the code of version 3.', 'replaced', 'ok'];
  steps.push({ caption: checked[0], why: checked[1], render: scene({ now: 3, subs: { 3: checked[2] }, state: checked[3] }), data: { check: checked[2] } });
  const choices = ['the model’s reply', 'Not in the documents.'];
  steps.push({ caption: `The user reads: “${text}”`, why: bad ? `By our test suite: ${bad}.` : 'By our test suite: a good answer.', render: scene({ now: 4, subs: { 4: bad ? 'a bad answer' : 'a good answer' }, state: bad ? 'bad' : 'ok' }), data: { answer: text },
    ask: isRefusal(raw) ? undefined : { q: 'What does the user read?', choices, accept: text === raw ? choices[0] : choices[1], reveal: `“${text}”` } });
  steps.push({ caption: `The log: ${release}, status 200, refused: ${isRefusal(text) ? 'yes' : 'no'}, ${call.read} + ${call.written} tokens, ${call.seconds.toFixed(1)} s.`, why: 'No question, no answer, no key. Choose another release above and compare this line.',
    render: scene({ now: 5, subs: { 5: `refused: ${isRefusal(text) ? 'yes' : 'no'}` } }), data: { release, status: 200, refused: isRefusal(text) } });
  return { height: 264, steps };
}

if (!customElements.get('watch-desk')) customElements.define('watch-desk', WatchDesk);
window.LA.flows.register('one-live-question', oneQuestion);
