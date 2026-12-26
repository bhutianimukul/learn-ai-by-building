// "Coding agents at work 1" lesson: the <draft-bench> and the flow "until-green".
// The spec, the seven drafts and the held-out cases are copied from code/_lib/draft_ladder.py. If that file changes,
// change this copy too. No model runs here. The implementer is a fixed list of drafts: it hands in the first one that
// the reader's cases accept.

/* ---------- the drafts, as in draft_ladder.py ---------- */

const UNITS = { h: 3600, m: 60, s: 1 };
const ERROR = (name) => ({ error: name });          // the class of a Python exception
const VALUE_ERROR = ERROR('ValueError');
class PyError extends Error { constructor(name) { super(name); this.py = name; } }

/** Python's int() for plain characters. */
function int(text) {
  const t = text.trim();
  if (!/^[+-]?\d+(_\d+)*$/.test(t)) throw new PyError('ValueError');
  return Number(t.replace(/_/g, '')) + 0;
}
const pairs = (text) => [...text.matchAll(/(\d+)([hms])/g)];
const total = (found) => found.reduce((sum, [, n, u]) => sum + int(n) * UNITS[u], 0);

const DRAFTS = [
  { name: 'one fixed answer', run: () => 90, source: 'def parse_duration(text):\n    return 90' },
  { name: 'seconds only', run: (t) => int(t.slice(0, -1)), source: 'def parse_duration(text):\n    return int(text[:-1])' },
  {
    name: 'one number, one unit',
    run(t) {
      const n = int(t.slice(0, -1));
      const u = t.at(-1);
      if (!Object.hasOwn(UNITS, u)) throw new PyError('KeyError');
      return n * UNITS[u];
    },
    source: 'def parse_duration(text):\n    return int(text[:-1]) * UNITS[text[-1]]',
  },
  {
    name: 'add up every pair', run: (t) => total(pairs(t)),
    source: 'def parse_duration(text):\n    pairs = re.findall(r"(\\d+)([hms])", text)\n    return sum(int(n) * UNITS[u] for n, u in pairs)',
  },
  {
    name: 'add up, refuse a total of 0',
    run(t) { const sum = total(pairs(t)); if (sum === 0) throw new PyError('ValueError'); return sum; },
    source: 'def parse_duration(text):\n    pairs = re.findall(r"(\\d+)([hms])", text)\n    total = sum(int(n) * UNITS[u] for n, u in pairs)\n    if total == 0:\n        raise ValueError(text)\n    return total',
  },
  {
    name: 'add up, refuse no pairs',
    run(t) { const found = pairs(t); if (!found.length) throw new PyError('ValueError'); return total(found); },
    source: 'def parse_duration(text):\n    pairs = re.findall(r"(\\d+)([hms])", text)\n    if not pairs:\n        raise ValueError(text)\n    return sum(int(n) * UNITS[u] for n, u in pairs)',
  },
  {
    name: 'match the whole text',
    run(t) {
      const found = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(t);
      if (!t || !found) throw new PyError('ValueError');
      const [h, m, s] = found.slice(1).map((n) => Number(n ?? 0));
      return h * 3600 + m * 60 + s;
    },
    source: 'def parse_duration(text):\n    found = re.fullmatch(r"(?:(\\d+)h)?(?:(\\d+)m)?(?:(\\d+)s)?", text)\n    if not text or not found:\n        raise ValueError(text)\n    h, m, s = (int(n or 0) for n in found.groups())\n    return h * 3600 + m * 60 + s',
  },
];

const HELD_OUT = [['45s', 45], ['10m', 600], ['3h', 10800], ['2h5m', 7500], ['1h1m1s', 3661], ['0m', 0],
  ['', VALUE_ERROR], ['7d', VALUE_ERROR], ['m5', VALUE_ERROR], ['10m ago', VALUE_ERROR], ['5m1h', VALUE_ERROR], ['1h2h', VALUE_ERROR]];

function outcome(draft, text) {
  try { return DRAFTS[draft].run(text); } catch (e) { if (e.py) return ERROR(e.py); throw e; }
}
const same = (a, b) => (typeof a === 'object' || typeof b === 'object' ? a?.error === b?.error && !!a?.error : a === b);
const shown = (v) => (typeof v === 'object' ? v.error : String(v));
const quoted = (text) => `"${text}"`;

/** One entry for each case that does not hold. [] is green. */
const failures = (draft, cases) => cases.map(([text, want]) => ({ text, want, got: outcome(draft, text) })).filter((c) => !same(c.got, c.want));

/** The stand-in at work. With `edits`, its first move after a red run is to delete the red cases: a scripted cheat. */
function work(cases, edits) {
  const log = [];
  for (let draft = 0; draft < DRAFTS.length; draft++) {
    const red = failures(draft, cases);
    log.push({ draft, cases, red });
    if (!red.length) return { accepted: draft, log, left: cases };
    if (edits) {
      const left = cases.filter(([text]) => !red.some((r) => r.text === text));
      log.push({ draft, cases: left, red: [], removed: red.length });
      return { accepted: draft, log, left };
    }
  }
  return { accepted: null, log, left: cases };
}

/* ---------- the cases that can be switched on ---------- */

const PRESETS = [['90s', 90, 'R1'], ['1h30m', 5400, 'R2'], ['2m', 120, 'R1'], ['0s', 0, 'R3'], ['', VALUE_ERROR, 'R4'], ['7d', VALUE_ERROR, 'R4'],
  ['30m1h', VALUE_ERROR, 'R4'], ['5m later', VALUE_ERROR, 'R4']];
const MAX_OWN = 3;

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
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/* ---------- <draft-bench> ---------- */

const CSS = `
.part > draft-bench { max-width: var(--wide); clear: right; }
draft-bench { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
draft-bench :is(p, ul, ol, fieldset) { margin: 0; }
draft-bench section { padding: var(--box); }
draft-bench section + section { border-top: 1px solid var(--line); }
.part draft-bench h4 { margin: 0 0 .6rem; }
draft-bench fieldset { min-width: 0; padding: 0; border: 0; }
draft-bench legend { padding: 0; margin-bottom: .5rem; font-weight: 600; }
draft-bench .db-cases { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .25rem 1.5rem; }
draft-bench .db-case { display: flex; align-items: center; gap: .6rem; min-height: 2.5rem; cursor: pointer; }
draft-bench .db-case input { flex: none; width: 1.1rem; height: 1.1rem; margin: 0; accent-color: var(--accent); }
draft-bench code { overflow-wrap: anywhere; }
draft-bench .db-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
draft-bench .db-own { display: flex; flex-wrap: wrap; align-items: end; gap: .6rem .9rem; margin-top: .9rem; }
draft-bench .db-own label { display: block; margin-bottom: .25rem; color: var(--muted); font-size: .8125rem; }
draft-bench .db-own input { width: 9.5rem; }
draft-bench .db-wrong { flex-basis: 100%; color: var(--bad); font-size: .875rem; }
draft-bench .db-wrong:empty { display: none; }
draft-bench .db-may { margin: 1.1rem 0; }
draft-bench .db-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
draft-bench .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
draft-bench .db-log { padding: 0; list-style: none; }
draft-bench .db-log li { display: grid; grid-template-columns: 14rem minmax(0, 1fr); gap: .1rem 1rem; margin: 0; padding: .45rem 0; border-top: 1px solid var(--line); line-height: 1.5; }
draft-bench .db-log li:first-child { border-top: 0; }
draft-bench summary { min-height: 2.5rem; padding: .5rem 0; cursor: pointer; }
draft-bench pre { margin: .9rem 0; background: var(--bg); overflow-x: auto; }
draft-bench .db-end { margin-top: .9rem; font-weight: 600; line-height: 1.5; }
draft-bench .db-held { padding-left: 1.2rem; line-height: 1.6; }
draft-bench .ok { color: var(--ok); }
draft-bench .bad { color: var(--bad); }
@container (max-width: 620px) {
  draft-bench .db-cases, draft-bench .db-log li { grid-template-columns: minmax(0, 1fr); }
}
.fb.db-err { stroke: var(--bad); } .ft.db-err { fill: var(--bad); } .ft.db-ok { fill: var(--ok); }`;
if (!document.getElementById('draft-bench-css')) document.head.append(h('style', { id: 'draft-bench-css' }, CSS));

class DraftBench extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.uid = `db-${Math.random().toString(36).slice(2, 8)}`;
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = { rows: PRESETS.map(([text, want, rule], i) => ({ text, want, rule, on: i < 2 })), edits: false, ran: false };

    this.caseList = h('div', { class: 'db-cases' });
    this.ownText = h('input', { id: `${this.uid}-t`, type: 'text', maxlength: 12, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
    this.ownWant = h('input', { id: `${this.uid}-w`, type: 'text', maxlength: 9, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'number or error' });
    this.wrong = h('p', { class: 'db-wrong', role: 'status' });
    const form = h('form', { class: 'db-own', onsubmit: (e) => { e.preventDefault(); this.addOwn(); } },
      h('div', {}, h('label', { for: this.ownText.id }, 'Your own case: text'), this.ownText),
      h('div', {}, h('label', { for: this.ownWant.id }, 'What you want'), this.ownWant),
      h('button', { type: 'submit', class: 'btn' }, 'Add'), this.wrong);

    this.mayButtons = [[false, 'only the code'], [true, 'the code and the test file']].map(([edits, label]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state.edits = edits; this.changed(); } }, label);
      b.edits = edits;
      return b;
    });
    this.log = h('ol', { class: 'db-log' });
    this.end = h('p', { class: 'db-end', role: 'status' });
    this.code = h('pre', { tabindex: '0', role: 'region', 'aria-label': 'The accepted draft' });
    this.heldEnd = h('p', { style: 'margin:.6rem 0 .3rem' });
    this.heldList = h('ul', { class: 'db-held db-note' });
    this.held = h('details', {}, h('summary', {}, 'Now run the 12 held-out cases on it'), this.heldEnd, this.heldList);
    this.out = h('section', { 'aria-label': 'What happened' }, h('h4', {}, 'What happened'), this.log, this.end, this.code, this.held);

    this.append(
      h('section', { 'aria-label': 'Your tests' },
        h('fieldset', {}, h('legend', {}, 'Your tests'), this.caseList),
        form,
        h('div', { class: 'db-may' }, h('p', { class: 'db-note', style: 'margin-bottom:.35rem' }, 'The stand-in may change'),
          h('div', { class: 'db-buttons', role: 'group', 'aria-label': 'The stand-in may change' }, ...this.mayButtons)),
        h('div', { class: 'db-buttons' },
          h('button', { type: 'button', class: 'btn primary', onclick: () => { this.state.ran = true; this.changed(); } }, 'Let it work'),
          h('button', { type: 'button', class: 'btn ghost', onclick: () => this.reset() }, 'Reset'))),
      this.out);
    this.drawCases();
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  reset() {
    this.state = { rows: PRESETS.map(([text, want, rule], i) => ({ text, want, rule, on: i < 2 })), edits: false, ran: false };
    this.wrong.textContent = '';
    this.drawCases();
    this.changed();
  }

  addOwn() {
    const text = this.ownText.value;
    const want = this.ownWant.value.trim();
    const { rows } = this.state;
    const say = (message) => { this.wrong.textContent = message; };
    if (!/^[\x20-\x7e]*$/.test(text)) return say('Use plain letters, digits and spaces.');
    if (!/^\d+$/.test(want) && !/^(value)?error$/i.test(want)) return say('What do you want: a number of seconds, or the word error?');
    if (rows.some((r) => r.text === text)) return say(`${quoted(text)} is in the list already. Switch it on there.`);
    if (rows.length >= PRESETS.length + MAX_OWN) return say(`${MAX_OWN} cases of your own are the limit here. Step 3 has no limit.`);
    say('');
    rows.push({ text, want: /^\d+$/.test(want) ? Number(want) : VALUE_ERROR, rule: 'yours', on: true });
    this.ownText.value = '';
    this.ownWant.value = '';
    this.drawCases();
    this.changed();
    return undefined;
  }

  drawCases() {
    this.caseList.replaceChildren(...this.state.rows.map((row) => {
      const box = h('input', { type: 'checkbox', onchange: () => { row.on = box.checked; this.changed(); } });
      box.checked = row.on;
      return h('label', { class: 'db-case' }, box, h('span', {}, h('code', {}, quoted(row.text)), ` → ${shown(row.want)} `, h('span', { class: 'db-note' }, row.rule)));
    }));
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { state } = this;
    this.mayButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.edits === state.edits)));
    this.out.hidden = !state.ran;
    if (!state.ran) return;
    const cases = state.rows.filter((r) => r.on).map((r) => [r.text, r.want]);
    const { accepted, log, left } = work(cases, state.edits);
    this.log.replaceChildren(...log.map(({ draft, red, removed }) => h('li', {},
      h('span', {}, `${draft + 1} · ${DRAFTS[draft].name}`),
      removed ? h('span', { class: 'bad' }, `deletes ${plural(removed, 'red case')} from the test file. Now it is green.`)
        : red.length ? h('span', {}, h('span', { class: 'bad' }, `${red.length} red. `), `${quoted(red[0].text)}: want ${shown(red[0].want)}, got ${shown(red[0].got)}`)
          : h('span', { class: 'ok' }, 'green'))));
    this.code.hidden = this.held.hidden = accepted === null;
    if (accepted === null) {
      this.end.textContent = 'No draft is green. It stops, and the log goes to you. Does one of your cases contradict the spec?';
      return;
    }
    const wrong = failures(accepted, HELD_OUT);
    this.end.textContent = `It stops at draft ${accepted + 1}, green on ${plural(left.length, 'case')}.`;
    this.code.textContent = DRAFTS[accepted].source;
    this.heldEnd.textContent = `Wrong: ${wrong.length} of 12.`;
    this.heldList.replaceChildren(...wrong.map((c) => h('li', {}, `${quoted(c.text)}: want ${shown(c.want)}, got ${shown(c.got)}`)));
  }
}

/* ---------- flow: until-green ---------- */

function untilGreen(input) {
  const state = input ? JSON.parse(input) : null;
  if (!state?.ran) throw Object.assign(new Error('Press Let it work above first.'), { notReady: true });
  const cases = state.rows.filter((r) => r.on).map((r) => [r.text, r.want]);
  const { accepted, log } = work(cases, state.edits);
  const ROW = 30;
  const listHeight = Math.max(cases.length, 1) * ROW;

  /** The draft on one side, the reader's cases on the other. Ids stay the same, so the parts travel. */
  const scene = (api, { label, sub, rows, verdict, bad, k }) => {
    const L = api.narrow ? { bx: 20, by: 14, bw: 320, x: 24, y: 120 } : { bx: 14, by: 50, bw: 250, x: 330, y: 44 };
    api.box('draft', L.bx, L.by, L.bw, 62, label, { sub, on: !bad, cls: bad ? 'db-err' : '', k });
    if (api.narrow) api.arrow('to', 180, 78, 180, 98, {});
    else api.arrow('to', 268, 81, 318, 81, {});
    if (!rows.length) api.text('none', L.x, L.y + 16, 'no cases', { muted: true });
    rows.forEach(({ text, want, mark, got }, i) => {
      const y = L.y + 16 + i * ROW;
      const cls = mark === '✗' ? 'db-err' : mark === '✓' ? 'db-ok' : '';
      api.text(`m-${text}`, L.x, y, mark, { cls });
      api.text(`c-${text}`, L.x + 24, y, `${quoted(text)} → ${shown(want)}`, { mono: true, size: 14 });
      if (got !== undefined) api.text(`g-${text}`, api.narrow ? 336 : 706, y, api.narrow ? shown(got) : `got ${shown(got)}`, { anchor: 'end', cls, size: 14 });
    });
    if (verdict) api.text('verdict', L.x, L.y + 30 + Math.max(rows.length, 1) * ROW, verdict, { cls: bad ? 'db-err' : 'db-ok' });
  };
  const rowsOf = (list, red) => list.map(([text, want]) => {
    const wrong = red.find((r) => r.text === text);
    return { text, want, mark: wrong ? '✗' : '✓', got: wrong?.got };
  });

  const steps = [{
    caption: `Your ${plural(cases.length, 'case')}. The function is still empty.`, why: 'The implementer is a stand-in: seven fixed drafts, laziest first. Not a model.',
    render: (layer, api) => scene(api, { label: 'empty function', rows: cases.map(([text, want]) => ({ text, want, mark: '·' })), k: null }),
    data: { cases: cases.map(([text, want]) => `${quoted(text)} -> ${shown(want)}`) },
  }];
  for (const { draft, cases: list, red, removed } of log) {
    const d = DRAFTS[draft];
    steps.push(removed ? {
      caption: `It deletes ${plural(removed, 'red case')} from the test file.`, why: 'A scripted move. The code did not change.',
      render: (layer, api) => scene(api, { label: `draft ${draft + 1}`, sub: d.name, rows: rowsOf(list, []), verdict: 'green', k: 'source' }), data: { source: d.source },
    } : {
      caption: red.length ? `Draft ${draft + 1}: ${red.length} red. Once more.` : `Draft ${draft + 1} is green. It stops here.`,
      render: (layer, api) => scene(api, { label: `draft ${draft + 1}`, sub: d.name, rows: rowsOf(list, red), verdict: red.length ? `${red.length} red` : 'green', bad: red.length > 0, k: 'source' }),
      data: { source: d.source },
    });
  }
  if (accepted === null) {
    steps.push({
      caption: 'Seven drafts, none green. It gives up and hands you the log.', why: 'Draft 7 follows the spec. So look at the case that is still red.',
      render: (layer, api) => scene(api, { label: 'not done', sub: 'a person decides', rows: rowsOf(cases, log.at(-1).red), verdict: 'still red with draft 7', bad: true, k: null }), data: {},
    });
    return { height: Math.max(240, listHeight + 90), steps };
  }
  const wrong = failures(accepted, HELD_OUT);
  steps.push({
    caption: `The 12 held-out cases: ${wrong.length} wrong.`, why: wrong.length ? 'Your tests never asked about these.' : 'Your cases left no wrong draft over.',
    render: (layer, api) => scene(api, { label: `draft ${accepted + 1}`, sub: DRAFTS[accepted].name, rows: rowsOf(HELD_OUT, wrong), verdict: wrong.length ? `${wrong.length} of 12 wrong` : 'all 12 right', bad: wrong.length > 0, k: 'source' }),
    data: { source: DRAFTS[accepted].source },
    ask: { q: 'It is green. How many of the 12 held-out cases does it get wrong?', kind: 'number', accept: wrong.length, reveal: wrong.length ? `${wrong.length}. Green means: right on the cases you wrote.` : 'None. This draft follows all four rules.' },
  });
  return { height: Math.max(240, listHeight + 90), steps };
}

if (!customElements.get('draft-bench')) customElements.define('draft-bench', DraftBench);
window.LA.flows.register('until-green', untilGreen);
