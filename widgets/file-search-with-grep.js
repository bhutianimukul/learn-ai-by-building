// "File search with grep" lesson: the <grep-desk> and the flow "grep-or-index".
// The repository and the questions are read from code/_lib/small_repo.py, the file the Python cells use.
// The logic is in small-repo.js. No model runs here: the stand-in is a few rules of ours.
import { cut, h } from './handbook-search.js';
import { account, buildCodeIndex, indexSearch, investigate, makeTools, readRepo, tokens } from './small-repo.js';

let repo = null; // {files, questions, common, tools, index} once read
let reading = null;
function load() {
  reading ??= fetch(new URL('../code/_lib/small_repo.py', import.meta.url)).then(async (r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    const data = readRepo(await r.text());
    const tools = makeTools(data);
    repo = { ...data, tools, index: buildCodeIndex(data, tools) };
    return repo;
  }).catch((e) => { reading = null; throw e; });
  return reading;
}

const CSS = `
.part > grep-desk { max-width: var(--wide); clear: right; }
grep-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
grep-desk :is(p, ul, dl, dd) { margin: 0; padding: 0; }
grep-desk section { padding: var(--box); }
grep-desk section + section { border-top: 1px solid var(--line); }
.part grep-desk h4 { margin: 0 0 .6rem; }
grep-desk select { width: 100%; }
grep-desk .gd-label { display: block; margin-bottom: .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
grep-desk .gd-tabs { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: .9rem; }
grep-desk .gd-tabs .btn { font-family: var(--mono); }
grep-desk .gd-tabs .btn[aria-pressed=true] { border-color: var(--text); background: var(--bg); }
grep-desk form { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)) auto; gap: .75rem; align-items: end; }
grep-desk form input { box-sizing: border-box; width: 100%; margin: 0; font-family: var(--mono); font-size: .9375rem; }
grep-desk .gd-log { max-height: 26rem; overflow: auto; }
grep-desk .gd-call { padding: .7rem 0; border-top: 1px solid var(--line); }
grep-desk .gd-call:first-child { padding-top: 0; border-top: 0; }
grep-desk .gd-ask { font: 600 .875rem/1.5 var(--mono); overflow-wrap: anywhere; }
grep-desk pre { margin: .4rem 0 0; padding: .6rem .75rem; background: var(--bg); overflow-x: auto; font-size: .8125rem; }
grep-desk .gd-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
grep-desk .gd-foot { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .9rem; }
grep-desk table { width: 100%; border-collapse: collapse; font-size: .9375rem; }
grep-desk :is(th, td) { padding: .45rem .6rem .45rem 0; border-top: 1px solid var(--line); text-align: right; font-variant-numeric: tabular-nums; }
grep-desk thead th { border-top: 0; color: var(--muted); font-weight: 400; font-size: .8125rem; vertical-align: bottom; }
grep-desk :is(th, td):first-child { text-align: left; }
grep-desk .yes { color: var(--ok); }
grep-desk .no { color: var(--bad); }
@container (max-width: 640px) {
  grep-desk form { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
  grep-desk form .wide, grep-desk form .btn { grid-column: 1 / -1; }
  grep-desk table { font-size: .8125rem; }
}
.gd-hit { fill: var(--muted); } .gd-hit.on { fill: var(--accent); } .gd-line { stroke: var(--line); fill: none; }`;
if (!document.getElementById('grep-desk-css')) document.head.append(h('style', { id: 'grep-desk-css' }, CSS));

const FORMS = {
  grep: [['pattern', 'Pattern (a regular expression)', 'text', ''], ['glob', 'Only in files', 'text', '**/*'], ['limit', 'At most', 'number', 20]],
  read: [['path', 'File', 'text', ''], ['offset', 'From line', 'number', 1], ['limit', 'Lines', 'number', 14]],
  glob_files: [['pattern', 'Name pattern', 'text', 'src/**/*.py']],
};
const callText = ({ tool, args }) => `${tool}(${Object.entries(args).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(', ')})`;

class GrepDesk extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    const uid = `gd-${Math.random().toString(36).slice(2, 8)}`;
    this.uid = uid;
    this.state = { question: 'r03', tool: 'grep', history: [] };
    // The flow follows this element's own events only, not every event of a field inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.question = h('select', { id: `${uid}-q`, onchange: () => this.set({ question: this.question.value, history: [] }) });
    this.tabs = Object.keys(FORMS).map((tool) => h('button', { type: 'button', class: 'btn', onclick: () => { this.state.tool = tool; this.form(); } }, tool));
    this.fields = h('form', { onsubmit: (e) => { e.preventDefault(); this.run(); } });
    this.log = h('div', { class: 'gd-log', tabindex: '0', role: 'region', 'aria-label': 'Calls and results' });
    this.table = h('div', { role: 'status' });
    this.append(
      h('section', { 'aria-label': 'Question' }, h('label', { class: 'gd-label', for: this.question.id }, 'You are the model. Find the text that answers:'), this.question),
      h('section', { 'aria-label': 'Tools' },
        h('div', { class: 'gd-tabs', role: 'group', 'aria-label': 'Tool' }, ...this.tabs), this.fields,
        h('div', { class: 'gd-foot' },
          h('button', { type: 'button', class: 'btn', onclick: () => this.play() }, 'Let the stand-in search'),
          h('button', { type: 'button', class: 'btn ghost', onclick: () => this.set({ history: [] }) }, 'Start again'))),
      h('section', { 'aria-label': 'What came back' }, h('h4', {}, 'What came back'), this.log),
      h('section', { 'aria-label': 'Count' }, h('h4', {}, 'The count so far'), this.table));
    this.log.append(h('p', { class: 'gd-note' }, 'Reading the repository…'));
    load().then(() => {
      this.question.replaceChildren(...repo.questions.map((q) => h('option', { value: q.id }, q.text)));
      this.question.value = this.state.question;
      this.form();
      this.set({});
    }, () => { this.log.replaceChildren(h('p', { class: 'no' }, 'The repository could not be read. Reload the page to try again.')); });
  }

  get value() { return this.state ? JSON.stringify({ question: this.state.question }) : undefined; }

  form(values = {}) {
    const { tool } = this.state;
    this.tabs.forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === tool)));
    this.inputs = {};
    this.fields.replaceChildren(...FORMS[tool].map(([name, label, type, start]) => {
      const input = h('input', { id: `${this.uid}-${name}`, type, ...(type === 'number' ? { min: 1, max: 200 } : { maxlength: 80, spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off' }) });
      input.value = values[name] ?? start;
      this.inputs[name] = input;
      return h('div', { class: type === 'text' && name !== 'glob' ? 'wide' : '' }, h('label', { class: 'gd-label', for: input.id }, label), input);
    }), h('button', { type: 'submit', class: 'btn primary' }, 'Run'));
  }

  run() {
    if (!repo) return;
    const { tool, history } = this.state;
    const args = {};
    for (const [name, , type, start] of FORMS[tool]) {
      const raw = this.inputs[name].value.trim();
      args[name] = type === 'number' ? Math.max(1, Math.floor(Number(raw)) || start) : raw || start;
    }
    if (!args.pattern && !args.path) { this.inputs[FORMS[tool][0][0]].focus(); return; }
    this.set({ history: [...history, { tool, args, result: repo.tools[tool](args) }] });
  }

  play() {
    if (!repo) return;
    this.set({ history: investigate(this.asked, repo.tools, repo.common).history });
  }

  get asked() { return repo.questions.find((q) => q.id === this.state.question); }

  set(patch) {
    Object.assign(this.state, patch);
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    if (!repo) return;
    const { history } = this.state;
    this.log.replaceChildren(...(history.length ? history.map((c) => {
      const hit = c.tool === 'grep' && c.result.match(/^([^:\n]+):(\d+):/);
      return h('div', { class: 'gd-call' }, h('p', { class: 'gd-ask' }, callText(c)), h('pre', { tabindex: '0', role: 'region', 'aria-label': `Result of ${c.tool}` }, c.result),
        h('p', { class: 'gd-note' }, `about ${tokens(c.result)} tokens`),
        hit ? h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state.tool = 'read'; this.form({ path: hit[1], offset: Math.max(1, Number(hit[2]) - 3) }); this.inputs.path.focus(); } }, 'Read around the first hit') : null);
    }) : [h('p', { class: 'gd-note' }, 'Nothing yet. Run a tool, or let the stand-in search.')]));
    this.log.scrollTop = this.log.scrollHeight;
    const mine = account(this.asked, history);
    const other = indexSearch(this.asked, repo.index, repo.common);
    const row = (name, r, calls, started = true) => h('tr', {}, h('th', { scope: 'row' }, name), h('td', {}, calls), h('td', {}, String(r.returned)), h('td', {}, started ? String(r.sent) : '0'),
      h('td', { class: r.found ? 'yes' : 'no' }, r.found ? 'yes' : 'no'));
    this.table.replaceChildren(h('table', {},
      h('thead', {}, h('tr', {}, ...['', 'tool calls', 'tokens returned', 'tokens read in all', 'answer in view'].map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, row('you, or the stand-in', mine, String(mine.calls), history.length > 0), row('index, best 3 pieces', other, '1'))));
  }
}

/* ---------- flow: grep-or-index ---------- */

function grepOrIndex(input) {
  if (!repo) throw Object.assign(new Error('The repository is still loading.'), { notReady: true });
  const id = input ? JSON.parse(input).question : 'r03';
  const question = repo.questions.find((q) => q.id === id);
  const run = investigate(question, repo.tools, repo.common);
  const other = indexSearch(question, repo.index, repo.common);
  const most = Math.max(run.sent, other.sent);

  const wrapText = (text, width) => text.split(' ').reduce((out, w) => { if (`${out.at(-1)} ${w}`.length > width) out.push(w); else out[out.length - 1] = `${out.at(-1)} ${w}`.trim(); return out; }, ['']);
  const head = (api) => wrapText(question.text, api.narrow ? 38 : 84).slice(0, 2).forEach((line, i) => api.text(`q-${i}`, 10, 24 + i * 20, line, { k: 'question' }));
  /** The bar at the bottom: everything the model has read so far, over all its calls. */
  const bars = (api, upTo, showOther = false) => {
    const y = api.narrow ? 312 : 262;
    const width = api.W - (api.narrow ? 90 : 230);
    const x = api.narrow ? 10 : 150;
    const draw = (name, label, value, top) => {
      api.text(`l-${name}`, 10, api.narrow ? top - 6 : top + 12, label, { muted: true, size: 13 });
      api.h('rect', { 'data-id': `b-${name}`, class: `gd-hit${name === 'grep' ? ' on' : ''}`, x, y: top, width: Math.max(2, (value / most) * width), height: 14, rx: 3 });
      api.text(`n-${name}`, x + Math.max(2, (value / most) * width) + 8, top + 12, String(value), { mono: true, size: 13, k: 'sent' });
    };
    draw('grep', 'read with grep', account(question, run.history.slice(0, upTo)).sent, y);
    if (showOther) draw('index', 'read with the index', other.sent, y + (api.narrow ? 42 : 28));
  };
  const lines = (api, text, y, k) => {
    const all = text.split('\n');
    const room = api.narrow ? 7 : 6;
    all.slice(0, room).forEach((line, i) => {
      const hit = line.match(/^([^:]+):(\d+):(.*)$/);
      const short = hit && api.narrow ? `${hit[1].split('/').at(-1)}:${hit[2]}  ${hit[3]}` : line.replace('\t', '  ');
      api.text(`r-${i}`, 20, y + i * 21, cut(short, api.narrow ? 40 : 84), { mono: true, size: api.narrow ? 12 : 13, k });
    });
    if (all.length > room) api.text('more', 20, y + room * 21, `and ${all.length - room} more lines`, { muted: true, size: 13, k });
  };

  const steps = [{
    caption: 'The question. Nothing has been read.', why: 'The model knows the tools, and not one line of the repository.',
    render: (layer, api) => { head(api); api.box('files', api.W / 2 - 80, 90, 160, 60, '19 files', { sub: 'about 1,706 tokens', k: 'files' }); bars(api, 0); },
    data: { question: question.text, files: repo.tools.visible() },
  }];
  run.history.forEach((call, i) => {
    const miss = call.result.startsWith('No matches');
    const isRead = call.tool === 'read';
    const n = call.result.split('\n').length;
    steps.push({
      caption: isRead ? `Read lines ${call.args.offset} to ${call.args.offset + call.args.limit - 1} of ${call.args.path.split('/').at(-1)}.` : miss ? `grep ${call.args.pattern}: no line has it.` : `grep ${call.args.pattern}: ${n} ${n === 1 ? 'line' : 'lines'} back.`,
      why: miss ? 'An empty result is information. Try another word.' : isRead ? 'Only this part of the file goes to the model.' : question.kind === 'every' ? 'grep returns every match, and says so when it cuts the list.' : 'Path, line number, line. Enough to know where to look.',
      render: (layer, api) => {
        head(api);
        api.box('call', 10, 58, api.W - 20, 38, cut(isRead ? `read ${call.args.path}` : `grep ${call.args.pattern}`, api.narrow ? 34 : 70), { on: true, mono: true, k: 'request' });
        lines(api, call.result, 122, 'result');
        bars(api, i + 1);
      },
      data: { request: { [call.tool]: call.args }, result: call.result, sent: account(question, run.history.slice(0, i + 1)).sent },
      ...(i === 1 ? { ask: { q: 'The model is called again. Does it read the grep result a second time?', choices: ['Yes', 'No'], accept: 'Yes', reveal: 'Yes. Each call sends the whole conversation again. That is why the bar grows by more than the new lines.' } } : {}),
    });
  });
  steps.push({
    caption: run.found ? 'The text that answers the question is in view.' : 'The stand-in stops, and the answer is not in view.',
    why: `The index put 3 pieces in front of the model in one go: the answer is ${other.found ? 'in them' : 'not complete in them'}.`,
    render: (layer, api) => {
      head(api);
      const w = api.narrow ? api.W - 20 : 330;
      api.box('call', 10, 76, w, 64, `grep and read: ${run.found ? 'found' : 'not found'}`, { sub: `${run.calls} tool calls, ${run.returned} tokens returned`, on: true, k: 'grep' });
      api.box('idx', api.narrow ? 10 : 370, api.narrow ? 156 : 76, w, 64, `index: ${other.found ? 'found' : 'not complete'}`, { sub: `1 search, ${other.returned} tokens returned`, k: 'index' });
      bars(api, run.history.length, true);
    },
    data: { grep: { found: run.found, calls: run.calls, returned: run.returned, sent: run.sent }, index: { found: other.found, pieces: other.ids, returned: other.returned, sent: other.sent }, sent: run.sent },
  });
  return { height: 320, steps };
}

if (!customElements.get('grep-desk')) customElements.define('grep-desk', GrepDesk);
window.LA.flows.register('grep-or-index', grepOrIndex);
