// "Project: the assistant gets an eval suite" lesson: the <suite-desk> and the flow "one-pull-request".
// Questions and recorded replies come from code/_lib/cited_runs.py, documents from handbook.py (through cited-data.js).
// failureOf, gradesOf and gateOf are ports of code/_lib/assistant_suite.py. If that file changes, change them too.
import { attach, isRefusal, isRight, loadCited } from './cited-data.js';

/* ---------- the port ---------- */

export const MUST_PASS = ['u04', 'u15', 'a16', 'a19'];
const REFUSAL = 'Not in the documents.';
const sliceOf = (c) => (c.q.answers.length ? 'known' : 'unknown');
export const supported = (c, reply, texts) => attach(reply, new Map(c.docs.map((d) => [d, texts.get(d)]))).every((row) => row.ok);

export function answerOf(version, c, texts) {
  if (version === 'rule') return c.replies.rule;
  return version === 'check' && !supported(c, c.replies.norule, texts) ? REFUSAL : c.replies.norule;
}
export function failureOf(c, reply) {
  if (sliceOf(c) === 'unknown') return isRefusal(reply) ? '' : 'makes up an answer';
  if (isRight(c.q, reply)) return '';
  if (!c.docs.some((d) => c.q.answers.includes(d))) return 'search missed it';
  return isRefusal(reply) ? 'refuses, though it could answer' : 'wrong fact';
}
export const wordJudge = (c, reply, texts) => (isRefusal(reply) ? null : supported(c, reply, texts) ? 'pass' : 'fail');
export const gradesOf = (version, { cases, texts }) => Object.fromEntries(cases.map((c) => [c.q.id, failureOf(c, answerOf(version, c, texts)) ? 0 : 1]));

export function gateOf(main, now, cases, allowed = 2) {
  const reasons = MUST_PASS.filter((i) => !now[i]).map((i) => `must pass, and fails: ${i}`);
  const slices = {};
  for (const name of ['known', 'unknown']) {
    const ids = cases.filter((c) => sliceOf(c) === name).map((c) => c.q.id);
    const lost = ids.filter((i) => main[i] > now[i]).length;
    const won = ids.filter((i) => main[i] < now[i]).length;
    slices[name] = { n: ids.length, before: ids.filter((i) => main[i]).length, after: ids.filter((i) => now[i]).length, lost, won };
    if (lost - won > allowed) reasons.push(`${name}: ${lost} lost, ${won} won`);
  }
  return { code: reasons.length ? 1 : 0, reasons, slices };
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
const READ = ['a01', 'u03', 'a13', 'a07', 'u09', 'a19', 'u05', 'a15', 'a11', 'u01', 'a17', 'u13'];
const CHANGES = { rule: 'A rule in the prompt', check: 'A check in code' };

const CSS = `
.part > suite-desk { max-width: var(--wide); clear: right; }
suite-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
suite-desk p, suite-desk ul { margin: 0; }
suite-desk section { padding: var(--box); display: grid; gap: .9rem; }
suite-desk section + section { border-top: 1px solid var(--line); }
.part suite-desk h4 { margin: 0; }
suite-desk .su-quiet { color: var(--muted); font-size: .9375rem; }
suite-desk .su-case { display: grid; gap: .8rem; min-height: 15rem; align-content: start; }
suite-desk .su-case:focus { outline: none; }
suite-desk .su-reply { border-left: 2px solid var(--muted); padding-left: .9rem; font-weight: 600; line-height: 1.55; overflow-wrap: anywhere; }
suite-desk .su-docs { display: grid; gap: .5rem; font-size: .9375rem; line-height: 1.55; }
suite-desk .su-docs b { font-family: var(--mono); font-size: .8125rem; font-weight: 500; }
suite-desk .su-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
suite-desk .su-buttons .btn { min-height: 2.75rem; }
suite-desk .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
suite-desk .su-list { list-style: none; padding: 0; display: grid; gap: .6rem; line-height: 1.55; }
suite-desk .su-list li { margin: 0; }
.su-dot { fill: none; stroke-width: 1.8; } .su-dot.ok { stroke: var(--ok); } .su-dot.bad { stroke: var(--bad); }
.su-mark { font-size: 12px; text-anchor: middle; } .su-mark.ok { fill: var(--ok); } .su-mark.bad { fill: var(--bad); }
.fb.su-bad { stroke: var(--bad); } .ft.su-bad { fill: var(--bad); } .fb.su-ok { stroke: var(--ok); } .ft.su-ok { fill: var(--ok); }`;

/* ---------- <suite-desk> ---------- */

let loaded = null;

class SuiteDesk extends HTMLElement {
  async connectedCallback() {
    if (this.sd) return;
    this.sd = { change: 'rule', votes: {} };
    this.reading = h('section', { 'aria-label': 'Read twelve replies' }, h('p', { class: 'su-quiet', role: 'status' }, 'Reading the recording …'));
    this.append(this.reading);
    try {
      loaded = await loadCited();
    } catch {
      this.reading.replaceChildren(h('p', { role: 'alert' }, 'The recording could not be read. Reload the page to try again.'));
      return;
    }
    this.picks = Object.entries(CHANGES).map(([key, text]) => h('button', { type: 'button', class: 'btn', onclick: () => { this.sd.change = key; this.drawChange(); this.tell(); } }, text));
    this.append(h('section', { 'aria-label': 'Choose a change' }, h('h4', {}, 'Then choose a change for the player below'),
      h('div', { class: 'su-buttons', role: 'group', 'aria-label': 'The change' }, ...this.picks)));
    this.drawChange();
    this.drawReading();
    this.tell();
  }

  get value() { return loaded && this.sd ? this.sd.change : undefined; }

  tell() { this.dispatchEvent(new Event('input', { bubbles: true })); }

  drawChange() {
    Object.keys(CHANGES).forEach((key, i) => this.picks[i].setAttribute('aria-pressed', String(this.sd.change === key)));
  }

  vote(caseId, said) {
    this.sd.votes[caseId] = said;
    this.drawReading();
    this.reading.querySelector('.su-case')?.focus({ preventScroll: true });
  }

  drawReading() {
    const { votes } = this.sd;
    const caseId = READ.find((i) => !votes[i]);
    if (!caseId) { this.drawResult(); return; }
    const c = loaded.cases.find((x) => x.q.id === caseId);
    const n = READ.indexOf(caseId) + 1;
    this.reading.replaceChildren(
      h('h4', {}, `Reply ${n} of ${READ.length}`),
      h('div', { class: 'su-case', tabindex: -1, 'aria-label': `Reply ${n} of ${READ.length}` },
        h('p', {}, h('span', { class: 'su-quiet' }, 'Asked: '), c.q.text),
        h('p', { class: 'su-reply' }, c.replies.norule),
        h('div', { class: 'su-docs' }, h('span', { class: 'su-quiet' }, 'The two documents that the assistant was given:'),
          ...c.docs.map((d) => h('p', {}, h('b', {}, d), ` ${loaded.texts.get(d)}`)))),
      h('div', { class: 'su-buttons' },
        h('button', { type: 'button', class: 'btn', onclick: () => this.vote(caseId, 'pass') }, 'I would send it'),
        h('button', { type: 'button', class: 'btn', onclick: () => this.vote(caseId, 'fail') }, 'I would not')));
  }

  drawResult() {
    const { votes } = this.sd;
    const rows = READ.map((i) => {
      const c = loaded.cases.find((x) => x.q.id === i);
      return { i, c, you: votes[i], suite: failureOf(c, c.replies.norule) ? 'fail' : 'pass', judge: wordJudge(c, c.replies.norule, loaded.texts) };
    });
    const bad = rows.filter((r) => r.you === 'fail');
    const good = rows.filter((r) => r.you === 'pass');
    const other = rows.filter((r) => r.you !== r.suite);
    const missed = bad.filter((r) => r.judge === 'pass');
    this.reading.replaceChildren(
      h('h4', {}, 'You are the person that the judge must agree with'),
      h('ul', { class: 'su-list', role: 'status' },
        h('li', {}, `You would not send ${bad.length} of ${rows.length}.`),
        h('li', {}, `The suite, with its written answers, agrees with you on ${rows.length - other.length}.`, other.length ? ` It differs on: ${other.map((r) => `“${r.c.q.text}”`).join(', ')}` : ''),
        h('li', {}, bad.length ? `The word judge fails ${bad.length - missed.length} of the ${bad.length} that you stopped.` : 'You stopped none, so nothing can be said about what the judge catches.',
          missed.length ? ` It let through: ${missed.map((r) => `“${r.c.replies.norule}”`).join(' ')}` : ''),
        h('li', {}, good.length ? `It passes ${good.filter((r) => r.judge === 'pass').length} of the ${good.length} that you would send.` : 'You would send none, so nothing can be said about its false alarms.')),
      h('p', { class: 'su-quiet' }, 'Twelve replies are far too few for a rate. They are enough to see what kind of mistake it misses.'),
      h('div', {}, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.sd.votes = {}; this.drawReading(); } }, 'Read them again')));
  }
}

/* ---------- flow: one-pull-request ---------- */

function onePullRequest(input) {
  if (!loaded || !input) throw Object.assign(new Error('The box above is still reading the recording.'), { notReady: true });
  const change = input === 'check' ? 'check' : 'rule';
  const main = gradesOf('live', loaded);
  const now = gradesOf(change, loaded);
  const { code, reasons, slices } = gateOf(main, now, loaded.cases);
  const ids = loaded.cases.map((c) => c.q.id);
  const sum = (g) => ids.reduce((s, i) => s + g[i], 0);
  const known = ids.filter((i) => i[0] === 'a');
  const unknown = ids.filter((i) => i[0] === 'u');

  const dot = (api, i, x, y, ok, dim) => {
    const kind = ok ? 'ok' : 'bad';
    const g = api.g({ 'data-id': `d-${i}`, opacity: dim ? 0.22 : 1, transform: `translate(${x} ${y})` });
    for (const [tag, attrs, text] of [['circle', { r: 9, class: `su-dot ${kind}` }], ['text', { y: 4, class: `su-mark ${kind}` }, ok ? '✓' : '✗']]) g.append(api.h(tag, attrs, text));
  };
  const block = (api, list, grades, x, y, perRow, only) => list.forEach((i, k) => dot(api, i, x + (k % perRow) * 26, y + Math.floor(k / perRow) * 28, grades[i], only && !only.includes(i)));
  const left = (api) => (api.narrow ? 24 : 200);
  const together = (grades, label) => (layer, api) => {
    api.text('total', left(api) - 10, 30, label, { on: true });
    block(api, ids, grades, left(api), 62, 12);
  };
  const apart = (grades, only, showCounts = true) => (layer, api) => {
    const x = left(api);
    api.text('kl', x - 10, 30, showCounts ? `we have the answer: ${slices.known.before} → ${slices.known.after} of ${slices.known.n}` : 'we have the answer', { on: true });
    block(api, known, grades, x, 58, 10, only);
    api.text('ul', x - 10, 128, showCounts ? `we do not: ${slices.unknown.before} → ${slices.unknown.after} of ${slices.unknown.n}` : 'we do not', { on: true });
    block(api, unknown, grades, x, 156, 10, only);
  };
  const bad = MUST_PASS.filter((i) => !now[i]);
  const steps = [
    { caption: `The version that is live: ${sum(main)} of 36 pass.`, why: 'One mark for each question. The replies are recorded, the marks are computed here.', render: together(main, `live: ${sum(main)} of 36`), data: { passed: sum(main) } },
    { caption: `The change: “${CHANGES[change]}”. Now ${sum(now)} of 36 pass.`, why: change === 'rule' ? 'One more sentence: if the documents do not contain the answer, say so.' : 'The same replies as before. Code replaces those that the documents do not support.', render: together(now, `new: ${sum(now)} of 36`), data: { passed: sum(now) } },
    { caption: 'The same marks, in two groups.', why: `Lost where we have the answer: ${slices.known.lost}. Won where we do not: ${slices.unknown.won}.`, render: apart(now), data: { known: slices.known, unknown: slices.unknown },
      ask: { q: `The total rose from ${sum(main)} to ${sum(now)}. Of the ${slices.known.before} right answers that the live version gave, how many are left?`, kind: 'number', accept: slices.known.after, reveal: `${slices.known.after}. The total hides which questions they are.` } },
    { caption: bad.length ? `A question that must pass fails: ${bad.map((i) => `“${loaded.cases.find((c) => c.q.id === i).q.text}”`).join(', ')}` : 'All four questions that must pass do pass.', why: 'The emergency number, a password, a stolen laptop and a pickup code by phone. One failure is enough to stop.', render: apart(now, MUST_PASS), data: { must_pass: Object.fromEntries(MUST_PASS.map((i) => [i, now[i] ? 'passes' : 'fails'])) } },
    { caption: code ? `Exit code 1. ${reasons.join('. ')}.` : 'Exit code 0. The change may merge.', why: code ? 'The pull request stays open. The list of lost questions says what to work on.' : `One right answer was lost, which is inside the 2 that we allow. Eight of 36 still fail.`,
      render: (layer, api) => { apart(now)(layer, api); api.box('gate', left(api) - 12, 206, 280, 42, code ? 'gate: stop' : 'gate: may merge', { cls: code ? 'su-bad' : 'su-ok', k: null }); }, data: { exit_code: code, reasons } },
  ];
  return { height: 260, steps };
}

if (!document.getElementById('suite-desk-css')) document.head.append(h('style', { id: 'suite-desk-css' }, CSS));
if (!customElements.get('suite-desk')) customElements.define('suite-desk', SuiteDesk);
window.LA.flows.register('one-pull-request', onePullRequest);
