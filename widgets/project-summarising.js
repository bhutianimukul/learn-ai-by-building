// "Project: summarising": the <summary-desk> and the flow "where-facts-go".
// The reports, facts and patterns are read from code/_lib/long_reports.py and the recorded replies from
// code/_lib/summary_runs.py, so there is one copy of each. The checks below are a port of those files: change both together.

const METHODS = [
  ['stuff', 'Stuff', 'The whole report in one request.'],
  ['map-reduce', 'Map-reduce', 'Six requests, one for each part. A seventh request joins the six short summaries.'],
  ['refine', 'Refine', 'Six requests in a row. Each gets the summary so far and the next part, and rewrites the summary.'],
  ['join', 'Join', 'The six short summaries of map-reduce, put one after another by code. No model joins them.'],
];
const STYLE = 'keep';

/* ---------- the port ---------- */

const unescape = (s) => s.replace(/\\"/g, '"');

function readReports(source) {
  const starts = [...source.matchAll(/^"id": "(\w+)", "split": "(\w+)",/gm)];
  if (!starts.length) throw new Error('no reports found');
  return starts.map((start, i) => {
    const text = source.slice(start.index, starts[i + 1]?.index ?? source.indexOf('\nREPORT = '));
    const facts = [...text.slice(text.indexOf('"facts": ['), text.indexOf('"stale": {')).matchAll(/\((\d), "([^"]*)",\s*\[((?:r"[^"]*"(?:,\s*)?)+)\]\)/g)]
      .map(([, part, sentence, list]) => ({ part: Number(part), sentence, patterns: [...list.matchAll(/r"([^"]*)"/g)].map((m) => m[1]) }));
    const stale = text.match(/"stale": \{"what": "([^"]*)", "old": r"([^"]*)", "new": r"([^"]*)"\}/);
    return {
      id: start[1], split: start[2], title: unescape(text.match(/"title": "([^"]*)"/)[1]),
      parts: [...text.matchAll(/"""([\s\S]*?)"""/g)].map((m) => m[1]), facts,
      stale: { what: stale[1], old: stale[2], new: stale[3] },
    };
  });
}

function readRuns(source) {
  const from = source.indexOf("json.loads(r'''") + 15;
  return JSON.parse(source.slice(from, source.indexOf("'''", from)));
}

const found = (pattern, text) => new RegExp(pattern, 'is').test(text);
const kept = (text, report) => report.facts.flatMap((f, i) => (f.patterns.every((p) => found(p, text)) ? [i] : []));

const numbers = (text) => new Set(text.replace(/(?<=\d),(?=\d{3})/g, '').match(/\d+/g) ?? []);
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
const TENS = 'thirty forty fifty sixty seventy eighty ninety'.split(' ');
function knownNumbers(report) {
  const text = [report.title, ...report.parts].join(' ');
  const known = numbers(text);
  for (const n of [...known]) known.add(String(Number(n)));
  const lower = text.toLowerCase();
  ONES.forEach((word, i) => { if (new RegExp(`\\b${word}\\b`).test(lower)) known.add(String(i)); });
  TENS.forEach((tens, i) => {
    for (const m of lower.matchAll(new RegExp(`\\b${tens}\\b(?:-([a-z]+))?`, 'g'))) known.add(String((i + 3) * 10 + Math.max(0, ONES.indexOf(m[1] ?? ''))));
  });
  return known;
}
const invented = (text, report) => { const known = knownNumbers(report); return [...numbers(text)].filter((n) => !known.has(n)).sort(); };
const words = (text) => text.split(/\s+/).filter(Boolean).length;

/** The summary of one method, and what stood in the desk after each step on the way to it. */
function summarise(method, report, runs) {
  const get = (step) => runs[`${report.id}/${STYLE}/${step}`];
  const six = [1, 2, 3, 4, 5, 6];
  const maps = six.map((i) => get(`map${i}`));
  const joined = maps.map((m) => m[3]).join('\n\n');
  const result = (steps, text, cut, requests, wait) => ({ steps, text, cut, requests, wait });
  if (method === 'stuff') return result([{ reads: six, text: get('stuff')[3] }], get('stuff')[3], !get('stuff')[2], 1, 1);
  if (method === 'join') return result([{ reads: six, side: true, text: joined }, { byCode: true, text: joined }], joined, maps.some((m) => !m[2]), 6, 1);
  if (method === 'map-reduce') return result([{ reads: six, side: true, text: joined }, { reads: [], text: get('reduce')[3] }], get('reduce')[3], !get('reduce')[2], 7, 2);
  return result(six.map((i) => ({ reads: [i], text: get(`refine${i}`)[3] })), get('refine6')[3], !get('refine6')[2], 6, 6);
}

export const core = { readReports, readRuns, kept, invented, words, summarise, found, METHODS };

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
const NAMES = { outage: 'Outage (practice)', move: 'Move', bakery: 'Bakery', library: 'Library' };

const CSS = `
.part > summary-desk { max-width: var(--wide); clear: right; }
summary-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
summary-desk section { padding: var(--box); min-width: 0; }
summary-desk section + section { border-top: 1px solid var(--line); }
summary-desk p { margin: 0; }
.part summary-desk h4 { margin: 0 0 .6rem; }
summary-desk .sd-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .8125rem; line-height: 1.4; }
summary-desk .sd-top { display: flex; flex-wrap: wrap; gap: 1rem 2.5rem; }
summary-desk .sd-row { display: flex; flex-wrap: wrap; gap: .5rem; }
summary-desk .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
summary-desk .sd-note { margin-top: .8rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
summary-desk .sd-sum { margin: 1rem 0 0; font-weight: 600; line-height: 1.6; }
summary-desk .sd-parts { margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .6rem; }
summary-desk .sd-parts > li { margin: 0; padding: .6rem .75rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); }
summary-desk .sd-parts ul { margin: 0; padding: 0; list-style: none; display: grid; gap: .4rem; }
summary-desk .sd-fact { display: grid; grid-template-columns: 1.1rem minmax(0, 1fr); gap: .35rem; margin: 0; font-size: .875rem; line-height: 1.4; overflow-wrap: anywhere; }
summary-desk .sd-fact b { color: var(--ok); }
summary-desk .sd-fact.gone { color: var(--muted); }
summary-desk .sd-fact.gone b { color: var(--bad); }
summary-desk .sd-said { box-sizing: border-box; max-height: 17rem; overflow: auto; padding: .75rem .9rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font-size: .9375rem; line-height: 1.55; white-space: pre-wrap; overflow-wrap: anywhere; }
@container (max-width: 640px) { summary-desk .sd-parts { grid-template-columns: minmax(0, 1fr); } }
.sd-box { fill: none; stroke: var(--line); stroke-width: 1.5; } .sd-box.on { stroke: var(--accent); stroke-width: 2.5; }
.sd-dot { fill: none; stroke: var(--muted); stroke-width: 1.5; } .sd-dot.on { fill: var(--ok); stroke: var(--ok); }`;

/* ---------- <summary-desk> ---------- */

class SummaryDesk extends HTMLElement {
  async connectedCallback() {
    if (this.state) return;
    this.state = { report: 'bakery', method: 'stuff' };
    if (!document.getElementById('summary-desk-css')) document.head.append(h('style', { id: 'summary-desk-css' }, CSS));
    const wait = h('section', { role: 'status' }, 'Loading the reports…');
    this.append(wait);
    try {
      const [reports, runs] = await Promise.all(['long_reports.py', 'summary_runs.py'].map(async (file) => {
        const answer = await fetch(new URL(`../code/_lib/${file}`, import.meta.url));
        if (!answer.ok) throw new Error(`status ${answer.status}`);
        return answer.text();
      }));
      this.reports = readReports(reports);
      this.runs = readRuns(runs);
    } catch (error) {
      wait.textContent = `The reports could not be loaded (${error.message}). Reload the page to try again. The cells below work without this box.`;
      return;
    }
    wait.remove();
    this.build();
    this.changed();
  }

  /** The flow reads this: the method, and which facts are in the text after each step. */
  get value() {
    if (!this.runs) return undefined;
    const { report, method } = this.now();
    const done = summarise(method, report, this.runs);
    return JSON.stringify({
      method, title: report.title, parts: report.facts.map((f) => f.part),
      steps: done.steps.map((s, i) => ({ reads: s.reads ?? [], side: !!s.side, byCode: !!s.byCode, kept: kept(s.text, report), words: words(s.text), same: i > 0 && s.text === done.steps[i - 1].text })),
    });
  }

  now() {
    return { report: this.reports.find((r) => r.id === this.state.report), method: this.state.method };
  }

  build() {
    const { state } = this;
    const button = (label, key, name) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { state[key] = name; this.changed(); } }, label);
      b.sync = () => b.setAttribute('aria-pressed', String(state[key] === name));
      return b;
    };
    const group = (label, buttons) => h('div', {}, h('span', { class: 'sd-label' }, label), h('div', { class: 'sd-row', role: 'group', 'aria-label': label }, ...buttons));
    const methods = METHODS.map(([name, label]) => button(label, 'method', name));
    const reports = this.reports.map((r) => button(NAMES[r.id] ?? r.id, 'report', r.id));
    this.buttons = [...methods, ...reports];
    this.about = h('p', { class: 'sd-note' });
    this.sum = h('p', { class: 'sd-sum', role: 'status' });
    this.facts = h('ul', { class: 'sd-parts' });
    this.said = h('div', { class: 'sd-said', tabindex: '0', role: 'region', 'aria-label': 'The summary' });
    this.also = h('p', { class: 'sd-note' });
    this.append(
      h('section', { 'aria-label': 'Report and method' }, h('div', { class: 'sd-top' }, group('Method', methods), group('Report', reports)), this.about, this.sum),
      h('section', { 'aria-label': 'Facts' }, h('h4', {}, 'Is the fact in the summary?'), this.facts),
      h('section', { 'aria-label': 'Summary' }, h('h4', {}, 'The recorded summary'), this.said, this.also));
  }

  changed() {
    const { report, method } = this.now();
    const done = summarise(method, report, this.runs);
    const have = kept(done.text, report);
    const extra = invented(done.text, report);
    const old = found(report.stale.old, done.text);
    const fresh = found(report.stale.new, done.text);
    this.buttons.forEach((b) => b.sync());
    this.about.textContent = METHODS.find(([name]) => name === method)[2];
    this.sum.textContent = `${have.length} of 12 facts kept, in ${words(done.text)} words. ${done.requests} ${done.requests === 1 ? 'request' : 'requests'}.`;
    this.facts.replaceChildren(...[1, 2, 3, 4, 5, 6].map((part) => h('li', {}, h('span', { class: 'sd-label' }, `Part ${part}`),
      h('ul', {}, ...report.facts.flatMap((f, i) => (f.part !== part ? [] : [h('li', { class: `sd-fact${have.includes(i) ? '' : ' gone'}` },
        h('b', { role: 'img', 'aria-label': have.includes(i) ? 'kept' : 'missing' }, have.includes(i) ? '✓' : '✗'), h('span', {}, f.sentence))]))))));
    this.said.textContent = done.text.trim();
    this.said.scrollTop = 0;
    this.also.textContent = [
      done.cut ? (method === 'join' ? 'At least one of the six texts was cut off by our limit of 120 tokens.' : 'Our limit of 300 tokens cut this text off.') : 'The model ended this text itself.',
      extra.length ? `Numbers that the report does not have: ${extra.join(', ')}.` : 'Every number in it is somewhere in the report.',
      old && fresh ? `It gives the old and the corrected value for ${report.stale.what}.` : old ? `It gives the old value for ${report.stale.what}, which part 5 corrects.` : null,
      'A recorded reply of a small model, not a live one.',
    ].filter(Boolean).join(' ');
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }
}

/* ---------- flow: where-facts-go ---------- */

function whereFactsGo(input) {
  if (!input) throw Object.assign(new Error('Waiting for the reports above to load.'), { notReady: true });
  const { method, title, parts, steps } = JSON.parse(input);
  const six = [1, 2, 3, 4, 5, 6];

  // Six boxes, one per part. Two dots under each: its two facts, filled when the text holds them.
  const draw = (api, reads, have, line) => {
    const N = api.narrow;
    const left = N ? 10 : 20;
    const step = N ? 57 : 113;
    const wide = step - (N ? 8 : 14);
    api.text('head', left, 24, N ? 'the six parts' : 'the six parts of the report', { muted: true });
    six.forEach((part, i) => {
      const x = left + i * step;
      const on = reads.includes(part);
      api.h('rect', { 'data-id': `part-${part}`, x, y: 38, width: wide, height: 44, rx: 6, class: `sd-box${on ? ' on' : ''}` });
      api.text(`num-${part}`, x + wide / 2 - 5, 66, String(part), { on, muted: !on, mono: true });
      parts.forEach((p, f) => {
        if (p !== part) return;
        const second = f > 0 && parts[f - 1] === part;
        api.h('circle', { 'data-id': `fact-${f}`, cx: x + wide / 2 + (second ? 1 : -1) * (N ? 10 : 14), cy: 140, r: N ? 6 : 8, class: `sd-dot${have.includes(f) ? ' on' : ''}` });
      });
    });
    api.text('sub', left, 116, N ? 'facts in the text now' : 'their facts, two each: filled when the text holds it now', { muted: true });
    api.text('line', left, 182, line, { on: true });
  };
  const count = (s) => `${s.kept.length} of 12 facts, ${s.words} words`;
  const out = [{
    caption: 'Twelve facts, two in each part.', why: title, render: (l, api) => draw(api, [], [], 'no text yet'), data: { method, facts: parts.length },
  }];
  steps.forEach((s, i) => {
    const before = i ? steps[i - 1] : { kept: [], words: 0 };
    const gained = s.kept.filter((f) => !before.kept.includes(f)).length;
    const lost = before.kept.filter((f) => !s.kept.includes(f)).length;
    const gone = parts.filter((p, f) => before.kept.includes(f) && !s.kept.includes(f));
    let caption; let why; let ask;
    if (method === 'stuff') {
      caption = 'One request reads all six parts.'; why = 'It writes until it stops, or until the limit stops it.';
      ask = { q: 'How many of the 12 facts are in the summary?', accept: String(s.kept.length), reveal: `${s.kept.length} of 12.` };
    } else if (s.side) {
      caption = 'Six requests, one for each part.'; why = 'Each part gets its own space, so none can push another out.';
    } else if (s.byCode) {
      caption = 'Code puts the six texts one after another.'; why = 'Nothing is lost here, and nothing gets shorter.';
    } else if (method === 'map-reduce') {
      caption = 'One more request joins the six texts.'; why = lost ? `Lost in the joining: ${lost} facts, from part ${[...new Set(gone)].join(', ')}.` : 'No fact was lost.';
      ask = { q: `The six texts hold ${before.kept.length} facts. How many are left?`, accept: String(s.kept.length), reveal: `${s.kept.length}. The joining lost ${lost}.` };
    } else {
      caption = i ? `Request ${i + 1} gets the summary and part ${i + 1}.` : 'Request 1 reads part 1.';
      why = s.same ? 'The reply is word for word the text from before.' : `New facts in the text: ${gained}. Lost: ${lost}.`;
      if (i === 2) ask = { q: 'How many facts of part 3 come into the summary?', choices: ['0', '1', '2'], accept: String(s.kept.filter((f) => parts[f] === 3).length), reveal: why };
    }
    out.push({ caption, why, render: (l, api) => draw(api, s.reads, s.kept, count(s)), data: { 'facts kept': s.kept.length, words: s.words, 'same text as before': s.same }, ...(ask ? { ask } : {}) });
  });
  return { height: 200, steps: out };
}

if (!customElements.get('summary-desk')) customElements.define('summary-desk', SummaryDesk);
window.LA.flows.register('where-facts-go', whereFactsGo);
export { whereFactsGo };
