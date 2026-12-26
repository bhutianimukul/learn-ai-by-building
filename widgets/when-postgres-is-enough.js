// "When plain Postgres is enough" lesson: the <size-desk> box and the flow "sizing-gates".
// The arithmetic and the five cases are a copy of code/_lib/sizing.py. If that file changes, change this one too.
// Nothing is measured here. RATE is an assumption, and the reader can change it.

export const CASES = {
  'help centre': { rows: 1300, numbers: 1536, qps: 5, seen: 1300 },
  'company wiki': { rows: 400000, numbers: 768, qps: 5, seen: 400000 },
  'many tenants': { rows: 20000000, numbers: 768, qps: 50, seen: 10000 },
  'product search': { rows: 5000000, numbers: 1024, qps: 50, seen: 5000000 },
  'web archive': { rows: 2000000000, numbers: 768, qps: 200, seen: 2000000000 },
};
const SERVER = { cores: 16, memory: 64, rate: 1000000 };
const LIMIT = 0.1;
const BUSY = 0.5;
const ROOM = 0.5;

const perPage = (numbers, each) => Math.floor(8160 / (Math.ceil((72 + each * numbers + 8) / 8) * 8 + 208));
export const indexGb = (rows, numbers, each = 4) => (Math.ceil(rows / perPage(numbers, each)) * 8192) / 1e9;

/** Everything that follows from the reader's numbers. */
export function weigh({ rows, numbers, qps, seen, cores, memory, rate }) {
  const seconds = (Math.min(seen, rows) * (numbers / 384)) / rate;
  const busy = qps * seconds;
  const full = indexGb(rows, numbers);
  const half = indexGb(rows, numbers, 2);
  const fast = seconds <= LIMIT;
  const calm = busy <= BUSY * cores;
  const room = ROOM * memory;
  const verdict = fast && calm ? 'scan' : full <= room ? 'index' : half <= room ? 'half index' : 'more than one server';
  return { seconds, busy, full, half, fast, calm, room, verdict };
}

const SAY = {
  scan: ['Compare with every row', 'No vector index. If a filter does the narrowing, give its column an ordinary index.'],
  index: ['An HNSW index, in one Postgres', 'It fits in half of the memory. Its speed and recall are for you to measure.'],
  'half index': ['An HNSW index with halfvec, in one Postgres', 'Only the form with two bytes per number fits in half of the memory. Measure recall.'],
  'more than one server': ['One server is too small', 'More memory, several Postgres servers, or a store that is built to be divided. Compare all three.'],
};

const nice = (x) => (x >= 100 ? Math.round(x).toLocaleString('en-US') : x >= 1 ? x.toFixed(1) : x >= 0.001 ? x.toFixed(3) : x === 0 ? '0' : 'under 0.001');
const whole = (n) => n.toLocaleString('en-US');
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

/* ---------- <size-desk> ---------- */

const CSS = `
.part > size-desk { max-width: var(--wide); clear: right; }
size-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
size-desk p { margin: 0; }
size-desk section { padding: var(--box); }
size-desk section + section { border-top: 1px solid var(--line); }
size-desk .zd-cases { display: flex; flex-wrap: wrap; gap: .5rem; margin-bottom: 1.1rem; }
size-desk .btn[aria-pressed=true] { border-color: var(--text); }
size-desk .zd-in { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: .9rem 1.2rem; }
size-desk .zd-in label { display: block; margin-bottom: .3rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
size-desk input { width: 100%; min-height: 2.75rem; box-sizing: border-box; font-variant-numeric: tabular-nums; }
size-desk input[aria-invalid=true] { border-color: var(--bad); }
size-desk .zd-wrong { margin-top: .8rem; color: var(--bad); }
size-desk .zd-wrong:empty { display: none; }
size-desk .zd-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
size-desk .zd-line { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr) minmax(0, 1fr); gap: .3rem 1rem; padding: .5rem 0; border-bottom: 1px solid var(--line); line-height: 1.4; }
size-desk .zd-line .v { font-weight: 600; font-variant-numeric: tabular-nums; }
size-desk .ok { color: var(--ok); }
size-desk .bad { color: var(--bad); }
size-desk .zd-verdict { margin-top: 1rem; color: var(--accent); font-size: 1.125rem; font-weight: 600; line-height: 1.4; }
@container (max-width: 560px) { size-desk .zd-in { grid-template-columns: repeat(2, minmax(0, 1fr)); } size-desk .zd-line { font-size: .9375rem; } }
.fb.zd-no { stroke: var(--bad); } .ft.zd-no { fill: var(--bad); } .ft.zd-yes { fill: var(--ok); }`;

const FIELDS = [['rows', 'Vectors in the table', 1e12], ['seen', 'Rows one search may see', 1e12], ['numbers', 'Numbers per vector', 1900], ['qps', 'Searches per second, peak', 1e6],
  ['cores', 'Cores', 1024], ['memory', 'Memory, GB', 100000], ['rate', 'Rows per second and core (assumed)', 1e9]];

class SizeDesk extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    const id = `zd-${Math.random().toString(36).slice(2, 8)}`;
    this.state = { ...CASES['many tenants'], ...SERVER };
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.caseButtons = Object.keys(CASES).map((name) => h('button', { type: 'button', class: 'btn', onclick: () => { this.state = { ...CASES[name], ...SERVER }; this.fill(); this.changed(); } }, name));
    this.fields = Object.fromEntries(FIELDS.map(([key]) => [key, h('input', { id: `${id}-${key}`, type: 'text', inputmode: 'decimal', autocomplete: 'off', 'aria-describedby': `${id}-w`, oninput: () => this.read(), onblur: () => this.fill(key) })]));
    this.wrong = h('p', { class: 'zd-wrong', id: `${id}-w`, role: 'status' });
    this.lines = h('div');
    this.verdict = h('p', { class: 'zd-verdict', role: 'status' });
    this.more = h('p', { class: 'zd-note' });
    this.append(
      h('section', { 'aria-label': 'Your numbers' },
        h('div', { class: 'zd-cases', role: 'group', 'aria-label': 'Five invented cases' }, ...this.caseButtons),
        h('div', { class: 'zd-in' }, ...FIELDS.map(([key, label]) => h('div', {}, h('label', { for: `${id}-${key}` }, label), this.fields[key]))), this.wrong),
      h('section', { 'aria-label': 'Verdict' }, this.lines, this.verdict, this.more,
        h('p', { class: 'zd-note', style: 'margin-top:.6rem' }, 'Computed from your numbers. Nothing was measured.')));
    this.fill();
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  fill(only) {
    for (const [key] of FIELDS) if (!only || (only === key && this.fields[key].getAttribute('aria-invalid') !== 'true')) this.fields[key].value = whole(this.state[key]);
    if (!only) { this.wrong.textContent = ''; for (const f of Object.values(this.fields)) f.removeAttribute('aria-invalid'); }
  }

  read() {
    const next = {};
    let problem = '';
    for (const [key, label, most] of FIELDS) {
      const text = this.fields[key].value.replace(/[,\s_]/g, '');
      const n = Number(text);
      const integer = !['qps'].includes(key);
      const good = text !== '' && Number.isFinite(n) && n > 0 && n <= most && (!integer || Number.isInteger(n));
      this.fields[key].setAttribute('aria-invalid', String(!good));
      if (!good && !problem) problem = `${label}: write a ${integer ? 'whole ' : ''}number above 0, at most ${whole(most)}.`;
      next[key] = n;
    }
    if (!problem && next.seen > next.rows) { problem = 'One search cannot see more rows than the table has.'; this.fields.seen.setAttribute('aria-invalid', 'true'); }
    this.wrong.textContent = problem;
    if (problem) return;
    this.state = next;
    this.changed();
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const s = this.state;
    const w = weigh(s);
    const names = Object.keys(CASES);
    this.caseButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(Object.entries({ ...CASES[names[i]], ...SERVER }).every(([k, v]) => s[k] === v))));
    const line = (what, value, good, limit) => h('div', { class: 'zd-line' }, h('span', {}, what), h('span', { class: 'v' }, value), h('span', { class: good ? 'ok' : 'bad' }, `${good ? '✓' : '✗'} ${limit}`));
    this.lines.replaceChildren(
      line('One scan', `${nice(w.seconds)} s`, w.fast, `limit ${LIMIT} s`),
      line('Cores kept busy', nice(w.busy), w.calm, `limit ${nice(BUSY * s.cores)}`),
      line('Index in full', `${nice(w.full)} GB`, w.full <= w.room, `limit ${nice(w.room)} GB`),
      line('Index with halfvec', `${nice(w.half)} GB`, w.half <= w.room, `limit ${nice(w.room)} GB`));
    [this.verdict.textContent, this.more.textContent] = SAY[w.verdict];
  }
}

/* ---------- flow: sizing-gates ---------- */

function sizingGates(input) {
  const s = input ? JSON.parse(input) : { ...CASES['many tenants'], ...SERVER };
  const w = weigh(s);
  const gates = [
    { name: 'scan it all?', yes: w.fast && w.calm, a: `${nice(w.seconds)} s each`, b: `${nice(w.busy)} cores busy`,
      caption: `A scan compares ${whole(s.seen)} rows: ${nice(w.seconds)} s.`, why: `${nice(s.qps)} searches per second × ${nice(w.seconds)} s = ${nice(w.busy)} busy cores. Allowed: ${LIMIT} s and ${nice(BUSY * s.cores)} cores.`,
      data: { rows_seen: s.seen, seconds: w.seconds, cores_busy: w.busy } },
    { name: 'index fits?', yes: w.full <= w.room, a: `${nice(w.full)} GB`, b: `room: ${nice(w.room)} GB`,
      caption: `An index over all ${whole(s.rows)} rows: ${nice(w.full)} GB.`, why: `The filter does not make it smaller: the index holds the whole table. Allowed: half of ${whole(s.memory)} GB.`,
      data: { rows_in_index: s.rows, gigabytes: w.full, room: w.room } },
    { name: 'half size fits?', yes: w.half <= w.room, a: `${nice(w.half)} GB`, b: `room: ${nice(w.room)} GB`,
      caption: `With two bytes per number: ${nice(w.half)} GB.`, why: 'The numbers take half the space. The links stay as large, and whole pages decide how much is saved.',
      data: { gigabytes: w.half, room: w.room } },
  ];
  const stop = gates.findIndex((g) => g.yes);
  const passed = stop < 0 ? gates : gates.slice(0, stop + 1);
  const [verdict] = SAY[w.verdict];

  const draw = (upTo, done) => (l, api) => {
    gates.forEach((g, i) => {
      const x = api.narrow ? 60 : 14 + i * 236;
      const y = api.narrow ? 12 + i * 96 : 30;
      const shown = i <= upTo;
      const W = api.narrow ? 240 : 204;
      api.box(`gate-${i}`, x, y, W, 62, shown ? `${g.name}\n${g.a}` : g.name, { on: i === upTo && !done, dim: !shown, k: null, cls: shown && !g.yes ? 'zd-no' : '' });
      if (shown) api.text(`says-${i}`, api.narrow ? x + W + 8 : x, api.narrow ? y + 36 : y + 86, g.yes ? 'yes' : 'no', { k: null, cls: g.yes ? 'zd-yes' : 'zd-no' });
      if (shown && !api.narrow) api.text(`also-${i}`, x + 34, y + 86, g.b, { muted: true, size: 13, k: null });
      if (i < 2) {
        if (api.narrow) api.arrow(`to-${i}`, 180, y + 64, 180, y + 92, { dim: i >= upTo });
        else api.arrow(`to-${i}`, x + W + 4, y + 31, x + 232, y + 31, { dim: i >= upTo });
      }
    });
    if (done) api.box('verdict', api.narrow ? 14 : 160, api.narrow ? 306 : 142, api.narrow ? 332 : 400, 46, verdict, { on: true, size: 14, k: 'verdict' });
  };

  return {
    height: 200,
    steps: [
      ...passed.map((g, i) => ({ caption: g.caption, why: g.why, render: draw(i, false), data: g.data,
        ask: i === 0 ? { q: `One search takes ${nice(w.seconds)} s, and ${nice(s.qps)} arrive per second. Is a scan good enough, with limits of ${LIMIT} s and ${nice(BUSY * s.cores)} busy cores?`, choices: ['Yes', 'No'], accept: g.yes ? 'Yes' : 'No',
          reveal: `${nice(w.seconds)} s ${w.fast ? 'is within' : 'is over'} the limit, and ${nice(w.busy)} busy cores ${w.calm ? 'are within' : 'are over'} theirs.` } : undefined })),
      { caption: `${verdict}.`, why: SAY[w.verdict][1], render: draw(passed.length - 1, true), data: { verdict: w.verdict } },
    ],
  };
}

if (!document.getElementById('size-desk-css')) document.head.append(h('style', { id: 'size-desk-css' }, CSS));
if (!customElements.get('size-desk')) customElements.define('size-desk', SizeDesk);
window.LA.flows.register('sizing-gates', sizingGates);
