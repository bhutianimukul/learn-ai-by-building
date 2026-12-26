// "Context engineering 2: trim it": the <trim-bench> and the flow "trim-run".
// The run is read from code/_lib/context_run.py and the facts, prices and replacement texts from code/_lib/trim_run.py,
// so there is one copy of each. The functions here are the JavaScript twins of the ones in those files.

const between = (py) => JSON.parse(py.slice(py.indexOf("json.loads(r'''") + 15, py.indexOf("''')")));
const dumps = (v) => (Array.isArray(v) ? `[${v.map(dumps).join(', ')}]`
  : v && typeof v === 'object' ? `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${dumps(x)}`).join(', ')}}` : JSON.stringify(v));
const expand = (lines) => lines.flatMap((l) => (typeof l === 'string' ? [l]
  : Array.from({ length: l.repeat }, (_, n) => l.line.replaceAll('{nn}', String(n).padStart(2, '0')).replaceAll('{n}', n + 1))));
const sum = (list) => list.reduce((a, b) => a + b, 0);
const TAIL = 10;

/** One piece of a request. lines: [text, tokens] per line, because a cache compares from the start. */
const piece = (category, lines, counts) => ({ category, text: lines.join('\n'), lines: lines.map((l, i) => [l + (i < lines.length - 1 ? '\n' : ''), counts[i]]), tokens: sum(counts) });

export function build(data, trim, { tools = 'all', tail = false, keep = 'all', messages = 'all' } = {}) {
  const c = data.counts;
  const head = data.tools.map((t) => piece('tools', [dumps(t)], c[t.name]));
  if (tools === 'all') head.push(...data.tracker.map((t) => piece('tools', [dumps(t)], c[t.name])));
  else if (tools === 'find') head.push(piece('tools', [dumps(trim.find_tools)], [trim.find_tools_count]));
  head.push(piece('instructions', data.system, c.system));
  const file = expand(data.file);
  // Each message is a list of pieces.
  const list = [[piece('files', ['<file path="conventions.md">', ...file, '</file>'], c.file), piece('history', [data.question], c.question)]];
  const gone = () => piece('results', [trim.placeholder], [trim.placeholder_count]);
  const out = [];
  const add = () => {
    const results = list.flat().filter((p) => p.category === 'results');
    const old = new Set(keep === 'all' ? [] : results.slice(0, Math.max(0, results.length - Number(keep))).filter((p) => p.tokens > trim.placeholder_count));
    const kept = messages === 'all' ? list : list.slice(-Number(messages));
    out.push([...head, ...kept.flat().map((p) => (old.has(p) ? gone() : p))]);
  };
  add();
  data.steps.forEach((s, i) => {
    list.push([piece('history', [s.say], c[`say ${i + 1}`]), piece('history', [dumps({ name: s.name, input: s.input })], c[`call ${i + 1}`])]);
    let lines = s.result === 'file' ? file : expand(s.result);
    let counts = c[`result ${i + 1}`];
    if (i === 0 && tail) { lines = lines.slice(-TAIL); counts = counts.slice(-TAIL); }
    list.push([piece('results', lines, counts)]);
    add();
  });
  return out;
}

export const total = (request) => sum(request.map((p) => p.tokens));
export function missing(request, needs) {
  const text = request.filter((p) => p.category !== 'tools').map((p) => p.text).join('\n');
  return needs.filter(([, options]) => !options.some((o) => text.includes(o))).map(([name]) => name);
}
export function prefix(before, now) {
  const a = before.flatMap((p) => p.lines);
  const b = now.flatMap((p) => p.lines);
  let tokens = 0;
  for (let i = 0; i < Math.min(a.length, b.length) && a[i][0] === b[i][0]; i += 1) tokens += b[i][1];
  return tokens;
}
/** Dollars for the run: without a cache, and with one. */
export function costs(requests, price) {
  let cached = 0;
  requests.forEach((r, i) => {
    const read = i ? prefix(requests[i - 1], r) : 0;
    cached += read * price.read + (total(r) - read) * price.write;
  });
  return { plain: (sum(requests.map(total)) * price.input) / 1e6, cached: cached / 1e6 };
}

/* ---------- <trim-bench> ---------- */

const num = (n) => Math.round(n).toLocaleString('en-US');
const cents = (d) => `${(d * 100).toFixed(2)} cents`;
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
const CATEGORIES = ['tools', 'instructions', 'files', 'history', 'results'];
const LABELS = ['Tool definitions', 'Instructions', 'File', 'History', 'Tool results'];
const CHOICES = {
  tools: ['The issue tracker', [['all', 'all ten definitions'], ['find', 'one search tool instead'], ['none', 'not connected']]],
  tail: ['The log', [['', 'all 45 lines'], ['1', 'only its last 10 lines']]],
  keep: ['Old tool results', [['all', 'keep them all'], ['3', 'keep the newest 3'], ['2', 'keep the newest 2'], ['1', 'keep the newest 1']]],
  messages: ['Old messages', [['all', 'keep them all'], ['4', 'send only the newest 4']]],
};

const CSS = `
.part > trim-bench { max-width: var(--wide); clear: right; }
trim-bench { --t-tools: #86aed3; --t-instructions: #bba4dc; --t-files: #8fcf9b; --t-history: #d9d3c5; --t-results: #dc9d62;
  display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
trim-bench section { padding: var(--box); }
trim-bench section + section { border-top: 1px solid var(--line); }
trim-bench :is(p, table) { margin: 0; }
trim-bench .tb-set { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .8rem 1rem; }
trim-bench .tb-set label { color: var(--muted); font-size: .875rem; line-height: 1.5; }
trim-bench .tb-set select { display: block; width: 100%; margin-top: .25rem; }
trim-bench .tb-row { display: grid; grid-template-columns: 5.5rem minmax(0, 1fr) 3.6rem; gap: .2rem .75rem; align-items: center; padding: .4rem 0; font-size: .9375rem; }
trim-bench .tb-bar { display: flex; height: .9rem; border-radius: 4px; overflow: hidden; background: var(--bg); }
trim-bench .tb-n { text-align: right; font-variant-numeric: tabular-nums; }
trim-bench .tb-lost { grid-column: 2 / -1; font-size: .875rem; }
trim-bench .bad { color: var(--bad); }
${CATEGORIES.map((k) => `trim-bench .tb-${k} { background: var(--t-${k}); }`).join('\n')}
trim-bench .tb-key { display: flex; flex-wrap: wrap; gap: .2rem 1rem; margin-bottom: .6rem; color: var(--muted); font-size: .8125rem; }
trim-bench .tb-key i { display: inline-block; width: .7rem; height: .7rem; margin-right: .4rem; border-radius: 3px; }
trim-bench table { width: 100%; border-collapse: collapse; font-size: .9375rem; }
trim-bench :is(td, th) { padding: .4rem .5rem .4rem 0; border-bottom: 1px solid var(--line); text-align: left; font-weight: 400; }
trim-bench :is(td, th).n { text-align: right; font-variant-numeric: tabular-nums; }
@container (max-width: 640px) { trim-bench .tb-set { grid-template-columns: repeat(2, minmax(0, 1fr)); } trim-bench .tb-row { grid-template-columns: 4.6rem minmax(0, 1fr) 3rem; gap: .2rem .5rem; } }
.tbf-tools { fill: #86aed3; } .tbf-instructions { fill: #bba4dc; } .tbf-files { fill: #8fcf9b; } .tbf-history { fill: #d9d3c5; } .tbf-results { fill: #dc9d62; }
.tbf-new { opacity: 1; } .tbf-read { opacity: .4; } .tbf-frame { fill: none; stroke: var(--control, #6b6962); }
.ft.tb-err { fill: var(--bad); }`;

let DATA = null;
let TRIM = null;
let reading = null;
const load = () => {
  reading ??= Promise.all(['context_run', 'trim_run'].map(async (name) => {
    const answer = await fetch(new URL(`../code/_lib/${name}.py`, import.meta.url));
    if (!answer.ok) throw new Error(`HTTP ${answer.status}`);
    return between(await answer.text());
  })).then(([a, b]) => { DATA = a; TRIM = b; });
  return reading;
};

class TrimBench extends HTMLElement {
  async connectedCallback() {
    if (this.state) return;
    this.state = { tools: 'all', tail: '', keep: 'all', messages: 'all' };
    if (!document.getElementById('trim-bench-css')) document.head.append(h('style', { id: 'trim-bench-css' }, CSS));
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    try { await load(); } catch (e) {
      reading = null;
      this.append(h('section', {}, h('p', {}, 'The run could not be loaded. Reload the page to try again.')));
      console.warn(e);
      return;
    }
    const selects = Object.entries(CHOICES).map(([field, [label, options]]) => {
      const select = h('select', { onchange: () => { this.state[field] = select.value; this.draw(); this.dispatchEvent(new Event('input', { bubbles: true })); } },
        ...options.map(([value, text]) => h('option', { value }, text)));
      return h('label', {}, label, select);
    });
    this.rows = h('div');
    this.sums = h('tbody');
    this.say = h('p', { role: 'status', style: 'margin-top:.9rem;line-height:1.6' });
    this.append(
      h('section', { 'aria-label': 'What to trim' }, h('div', { class: 'tb-set' }, ...selects)),
      h('section', { 'aria-label': 'The seven requests' },
        h('div', { class: 'tb-key', 'aria-hidden': 'true' }, ...CATEGORIES.map((k, i) => h('span', {}, h('i', { class: `tb-${k}` }), LABELS[i]))), this.rows),
      h('section', { 'aria-label': 'The whole run' },
        h('table', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'The whole run'), h('th', { scope: 'col', class: 'n' }, 'As it was'), h('th', { scope: 'col', class: 'n' }, 'Trimmed'))), this.sums), this.say));
    this.draw();
    // Tell the flow that the run is there now.
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  get value() { return DATA && this.state ? JSON.stringify(this.state) : undefined; }

  draw() {
    const now = build(DATA, TRIM, this.state);
    const was = build(DATA, TRIM);
    const room = DATA.window - DATA.reserve;
    const widest = Math.max(...was.map(total));
    let lost = 0;
    this.rows.replaceChildren(...now.map((r, i) => {
      const gone = missing(r, TRIM.needs[i]);
      lost += gone.length;
      const t = total(r);
      return h('div', { class: 'tb-row' }, h('span', {}, `Request ${i + 1}`),
        h('span', { class: 'tb-bar', 'aria-hidden': 'true' }, ...CATEGORIES.map((k) => h('span', { class: `tb-${k}`, style: `width:${(100 * sum(r.filter((p) => p.category === k).map((p) => p.tokens))) / widest}%` }))),
        h('span', { class: `tb-n${t > room ? ' bad' : ''}` }, num(t)),
        gone.length ? h('span', { class: 'tb-lost bad' }, `Not in the window: ${gone.join(', ')}`) : null,
        t > room ? h('span', { class: 'tb-lost bad' }, `Does not fit: ${num(room)} is the limit`) : null);
    }));
    const a = costs(was, TRIM.price);
    const b = costs(now, TRIM.price);
    const row = (name, x, y) => h('tr', {}, h('td', {}, name), h('td', { class: 'n' }, x), h('td', { class: 'n' }, y));
    this.sums.replaceChildren(
      row('Tokens sent', num(sum(was.map(total))), num(sum(now.map(total)))),
      row('Input cost, no cache', cents(a.plain), cents(b.plain)),
      row('Input cost, with a prompt cache', cents(a.cached), cents(b.cached)));
    this.say.textContent = lost ? `${lost} ${lost === 1 ? 'fact that a next step needs is' : 'facts that next steps need are'} gone.` : 'Every fact that a next step needs is still in the window.';
    this.say.className = lost ? 'bad' : '';
  }
}

/* ---------- flow: trim-run ---------- */

function trimRun(input) {
  if (!input || !DATA) throw Object.assign(new Error('The run is loading.'), { notReady: true });
  const requests = build(DATA, TRIM, JSON.parse(input));
  const { price } = TRIM;
  const widest = Math.max(...requests.map(total));
  let dollars = 0;
  const steps = requests.map((r, i) => {
    const read = i ? prefix(requests[i - 1], r) : 0;
    const t = total(r);
    const gone = missing(r, TRIM.needs[i]);
    const again = i ? total(requests[i - 1]) - read : 0;      // text of the last request that has to be paid in full again
    dollars += (read * price.read + (t - read) * price.write) / 1e6;
    const spent = dollars;
    const step = {
      caption: `Request ${i + 1}: ${num(t)} tokens, ${num(read)} of them from the cache.`,
      why: gone.length ? `The next step needs ${gone.join(' and ')}, and it is not in the window.` : again > 0 ? 'Something earlier changed. Everything after it is written to the cache again, at the high price.' : i ? 'Only the new part is written. The rest is read at the low price.' : 'Nothing is in the cache yet.',
      data: { tokens: t, from_cache: read, written: t - read, needed: TRIM.needs[i].map(([name]) => name), missing: gone, cents_so_far: Number((spent * 100).toFixed(3)) },
      render: (layer, api) => {
        const x = api.narrow ? 14 : 24;
        const wide = (api.narrow ? 332 : 672) / widest;
        api.text('title', x, 26, `request ${i + 1}`, { size: 15, k: null });
        let at = x;
        let seen = 0;
        r.forEach((p, j) => {
          const w = p.tokens * wide;
          const old = seen + p.tokens <= read;
          api.h('rect', { 'data-id': `p${j}`, 'data-k': 'tokens', class: `tbf-${p.category} ${old ? 'tbf-read' : 'tbf-new'}`, x: at, y: 40, width: Math.max(0.5, w - 0.6), height: 40 });
          at += w;
          seen += p.tokens;
        });
        api.text('key', x, 104, 'faded: read from the cache', { size: 13, muted: true, k: null });
        TRIM.needs[i].forEach(([name], n) => {
          const bad = gone.includes(name);
          api.text(`need-${n}`, x, 138 + n * 24, `${bad ? '✗' : '✓'} ${name}`, { size: 15, cls: bad ? 'tb-err' : '', k: 'needed' });
        });
        api.text('spent', x, 138 + 4 * 24 + 14, `spent so far: ${cents(spent)}`, { size: 15, k: 'cents_so_far' });
      },
    };
    if (i === 4) step.ask = { q: 'The next step replaces a text in the settings file, so it needs the exact text. Is that text still in the window?', choices: ['Yes', 'No'], accept: gone.includes('the exact text to replace') ? 'No' : 'Yes', reveal: gone.includes('the exact text to replace') ? 'No. The result that held it was removed one request too early.' : 'Yes. The file was read two steps ago, and that result is still there.' };
    return step;
  });
  return { height: 270, steps };
}

if (typeof document !== 'undefined') {
  if (!customElements.get('trim-bench')) customElements.define('trim-bench', TrimBench);
  window.LA.flows.register('trim-run', trimRun);
}
