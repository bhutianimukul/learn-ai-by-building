// "System design: a multi-tenant AI gateway" lesson: the <tenant-desk> and the flow "share-the-limit".
// The port below is a copy of code/_lib/tenant_desk.py. If that file changes, change this copy too.
// The company and all numbers are invented. No model runs here.

/* ---------- the port ---------- */

export const LIMIT = 600;
const COUNT = 40;
const WORKERS = 8;
export const minuteOf = (big) => Array.from({ length: COUNT }, (_, n) => (n === 0 ? big : n < 10 ? 20 : 4));
const sum = (list) => list.reduce((a, b) => a + b, 0);

export const RULES = {
  'first come': (asks) => {
    const part = Math.min(1, LIMIT / sum(asks));
    return asks.map((n) => n * part);
  },
  'equal caps': (asks) => asks.map((n) => Math.min(n, LIMIT / asks.length)),
  'fair share': (asks) => {
    const given = asks.map(() => 0);
    const waiting = asks.map((_, i) => i).sort((a, b) => asks[a] - asks[b]);
    let left = LIMIT;
    while (waiting.length) {
      const equal = left / waiting.length;
      const i = waiting.shift();
      given[i] = Math.min(asks[i], equal);
      left -= given[i];
    }
    return given;
  },
};

const PAIRS = [];
for (let a = 0; a < WORKERS; a++) for (let b = a + 1; b < WORKERS; b++) PAIRS.push([a, b]);
export const LAYOUTS = {
  'all 8': () => Array.from({ length: WORKERS }, (_, i) => i),
  'four groups': (n) => [2 * (n % 4), 2 * (n % 4) + 1],
  'mixed pairs': (n) => PAIRS[(n * 5) % PAIRS.length],
};
export function downWith(bad, name) {
  const crashed = new Set(LAYOUTS[name](bad));
  return Array.from({ length: COUNT }, (_, n) => n).filter((n) => LAYOUTS[name](n).every((w) => crashed.has(w)));
}

export function factsOf(design) {
  const asks = minuteOf(design.big);
  const given = RULES[design.rule](asks);
  const refused = sum(asks) - sum(given);
  return {
    quiet: (100 * sum(given.slice(1))) / sum(asks.slice(1)),
    wasted: Math.min(refused, LIMIT - sum(given)),
    readers: design.cache === 'shared' ? COUNT - 1 : 0,
    down: downWith(0, design.workers).length,
    big: given[0],
  };
}
export function brokenLimits(design) {
  const f = factsOf(design);
  return [f.quiet < 99 && 'quiet customers', f.wasted > 1e-6 && 'wasted limit', f.readers > 0 && 'leaks', f.down > 10 && 'crash'].filter(Boolean);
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
const whole = (x) => Math.round(x).toLocaleString('en-US');
const short = (x) => (Math.abs(x - Math.round(x)) < 0.05 ? whole(x) : x.toFixed(1));
const CHOICES = [
  ['rule', 'The vendor’s limit', [['first come', 'First come'], ['equal caps', 'Equal caps'], ['fair share', 'Fair share']]],
  ['cache', 'The cache of old answers', [['shared', 'One for all'], ['own', 'Customer in the key']]],
  ['workers', 'The 8 workers', [['all 8', 'All for all'], ['four groups', 'Four groups'], ['mixed pairs', 'Mixed pairs']]],
];
const BIG = [200, 300, 400, 600, 1000, 1500, 2000, 2500, 3000];
const START = { big: 2000, rule: 'first come', cache: 'shared', workers: 'all 8' };

/* ---------- <tenant-desk> ---------- */

const CSS = `
.part > tenant-desk { max-width: var(--wide); clear: right; }
tenant-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
tenant-desk p, tenant-desk ul { margin: 0; }
tenant-desk section { padding: var(--box); }
tenant-desk section + section { border-top: 1px solid var(--line); }
.part tenant-desk h4 { margin: 0 0 .9rem; }
tenant-desk .tn-controls { display: grid; gap: 1.1rem; }
tenant-desk .tn-label { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: .9375rem; }
tenant-desk .tn-label output { font-weight: 600; font-variant-numeric: tabular-nums; }
tenant-desk input[type=range] { width: 100%; min-height: 2rem; }
tenant-desk .tn-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
tenant-desk .btn { min-height: 2.75rem; }
tenant-desk .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
tenant-desk .tn-verdict { font-weight: 600; line-height: 1.6; }
tenant-desk .tn-rows { list-style: none; padding: 0; margin: 1rem 0 0; display: grid; gap: .5rem; }
tenant-desk .tn-rows li { margin: 0; display: grid; grid-template-columns: 1.2rem minmax(0, 1.5fr) minmax(0, .9fr) minmax(0, .8fr); gap: .25rem .75rem; font-size: .9375rem; line-height: 1.5; font-variant-numeric: tabular-nums; }
tenant-desk .tn-rows .tn-allowed { color: var(--muted); }
tenant-desk .bad { color: var(--bad); }
tenant-desk .ok { color: var(--ok); }
@container (max-width: 520px) {
  tenant-desk .tn-rows li { grid-template-columns: 1.2rem minmax(0, 1fr) auto; }
  tenant-desk .tn-rows .tn-allowed { grid-column: 2 / -1; font-size: .875rem; }
}
.fb.tn-bad { stroke: var(--bad); } .ft.tn-bad { fill: var(--bad); } .fb.tn-ok { stroke: var(--ok); } .ft.tn-ok { fill: var(--ok); }`;
if (!document.getElementById('tenant-desk-css')) document.head.append(h('style', { id: 'tenant-desk-css' }, CSS));

class TenantDesk extends HTMLElement {
  connectedCallback() {
    if (this.setup) return;
    this.setup = { ...START };
    // The flow follows this element's own events only.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    const uid = `tn-${Math.random().toString(36).slice(2, 8)}`;
    this.syncs = [];
    const out = h('output', { for: uid });
    const slider = h('input', { id: uid, type: 'range', min: 0, max: BIG.length - 1, step: 1, oninput: () => { this.setup.big = BIG[Number(slider.value)]; this.changed(); } });
    this.syncs.push(() => {
      slider.value = BIG.indexOf(this.setup.big);
      out.textContent = `${whole(this.setup.big)} a minute`;
      slider.setAttribute('aria-valuetext', out.textContent);
    });
    const group = ([field, label, options]) => h('div', {}, h('div', { class: 'tn-label' }, label),
      h('div', { class: 'tn-buttons', role: 'group', 'aria-label': label }, ...options.map(([value, text]) => {
        const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.setup[field] = value; this.changed(); } }, text);
        this.syncs.push(() => b.setAttribute('aria-pressed', String(this.setup[field] === value)));
        return b;
      })));
    this.verdict = h('p', { class: 'tn-verdict', role: 'status' });
    this.rows = h('ul', { class: 'tn-rows' });
    this.append(
      h('section', { 'aria-label': 'Your design' }, h('h4', {}, 'Three things that 40 customers share'), h('div', { class: 'tn-controls' },
        ...CHOICES.map(group),
        h('div', {}, h('label', { class: 'tn-label', for: uid }, h('span', {}, 'The large customer sends'), out), slider),
        h('div', {}, h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.setup = { ...START }; this.changed(); } }, 'Reset')))),
      h('section', { 'aria-label': 'What it means' }, h('h4', {}, 'Four limits'), this.verdict, this.rows));
    this.draw();
  }

  get value() { return this.setup ? JSON.stringify(this.setup) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    this.syncs.forEach((f) => f());
    const f = factsOf(this.setup);
    const broken = brokenLimits(this.setup);
    this.verdict.replaceChildren(broken.length
      ? h('span', { class: 'bad' }, `Breaks: ${broken.join(', ')}.`)
      : h('span', { class: 'ok' }, 'Keeps every limit.'));
    const row = (limit, name, value, allowed) => {
      const bad = broken.includes(limit);
      return h('li', { class: bad ? 'bad' : '' }, h('span', { 'aria-hidden': 'true' }, bad ? '✗' : '✓'), h('span', {}, name), h('span', {}, value),
        h('span', { class: 'tn-allowed' }, allowed));
    };
    this.rows.replaceChildren(
      row('quiet customers', 'Requests of the other 39, answered', `${whole(f.quiet)}%`, 'at least 99%'),
      row('wasted limit', 'Places unused while somebody is refused', `${whole(f.wasted)} of ${LIMIT}`, 'allowed 0'),
      row('leaks', 'Customers who can read an old answer of the large one', String(f.readers), 'allowed 0'),
      row('crash', 'Down when the large one sends a request that crashes workers', `${f.down} of 40`, 'at most 10'),
      h('li', {}, h('span', { 'aria-hidden': 'true' }, '·'), h('span', {}, 'The large customer gets'), h('span', {}, whole(f.big)), h('span', { class: 'tn-allowed' }, `of ${whole(this.setup.big)}`)));
  }
}

/* ---------- flow: share-the-limit ---------- */

function shareTheLimit(input) {
  const { rule, big } = input ? JSON.parse(input) : START;
  const groups = [['30 small', 30, 4], ['9 middle', 9, 20], ['1 large', 1, big]];
  const wish = 300 + big;
  const enough = wish <= LIMIT;

  // got: {row: number for each customer of the group}. now: the row that is on.
  const scene = ({ got = {}, now = -1, note = '' }) => (layer, api) => {
    const x0 = 12;
    const wide = api.narrow ? 336 : 696;
    const inner = wide - 8;
    api.box('limit', x0, 26, wide, 34, '', { k: null });
    let x = x0 + 4;
    groups.forEach(([label, n], i) => {
      if (got[i] === undefined) return;
      const w = (inner * got[i] * n) / LIMIT;
      if (w < 1) return;
      api.box(`p${i}`, x, 30, Math.max(3, w - 2), 26, w > 92 ? `${label}: ${short(got[i] * n)}` : '', { on: i === now, k: null, size: 12 });
      x += w;
    });
    api.text('cap', x0, 16, `${LIMIT} places a minute`, { size: 13, muted: true });
    groups.forEach(([label, , wants], i) => {
      const y = 78 + i * 50;
      const full = got[i] !== undefined && got[i] >= wants - 1e-6;
      const cls = got[i] === undefined ? '' : full ? 'tn-ok' : 'tn-bad';
      api.box(`g${i}`, x0, y, api.narrow ? 100 : 130, 40, label, { on: i === now && !cls, cls, k: null, dim: now >= 0 && i !== now && got[i] === undefined });
      const words = got[i] === undefined ? `each wants ${whole(wants)}` : `each wants ${whole(wants)}, gets ${short(got[i])}`;
      api.text(`t${i}`, x0 + (api.narrow ? 112 : 148), y + 25, words, { size: 15 });
    });
    if (note) api.text('note', x0, 244, note, { size: 14, muted: true });
  };

  const steps = [{ caption: `The customers want ${whole(wish)} requests. The vendor takes ${LIMIT}.`, why: enough ? 'Today there is room for all. Move the slider above to month end.' : `${whole(wish - LIMIT)} must be refused. The rule decides whose.`,
    render: scene({}), data: { wanted: wish, limit: LIMIT } }];
  const asks = minuteOf(big);
  const given = RULES[rule](asks);
  const per = [given[39], given[1], given[0]];
  const quiet = factsOf({ ...START, rule, big }).quiet;

  if (rule === 'first come') {
    const part = Math.min(1, LIMIT / wish);
    steps.push({ caption: enough ? 'Everything fits. Nobody is refused.' : `No rule. Everybody gets the same part: ${LIMIT} / ${whole(wish)} = ${whole(100 * part)}%.`,
      why: enough ? 'A calm day tells you nothing about the rule.' : 'Requests arrive mixed. Who sends most, gets most.',
      render: scene({ got: per, now: 2 }), data: { part: `${whole(100 * part)}%` },
      ask: enough ? undefined : { q: 'A small customer wants 4. What part of its requests is answered, in percent?', kind: 'number', accept: Math.round(100 * part), tolerance: 2, reveal: `${whole(100 * part)} of 100. The same part as the large one.` } });
    steps.push({ caption: `The other 39 are served ${whole(quiet)}%. The large one gets ${whole(per[2])} places.`, why: enough ? 'Try 2,000.' : 'They did nothing different. Try Fair share.', render: scene({ got: per }), data: { others: `${whole(quiet)}%` } });
  } else if (rule === 'equal caps') {
    steps.push({ caption: `One cap for all: ${LIMIT} / 40 = 15 a minute.`, why: 'Written once, and never looked at again.', render: scene({ now: 1 }), data: { cap: 15 } });
    steps.push({ caption: 'Small ones use 4 of 15. Middle ones want 20 and are cut.', why: 'This happens on every day, also on a calm one.', render: scene({ got: { 0: per[0], 1: per[1] }, now: 1 }), data: { small: 4, middle: 15 } });
    steps.push({ caption: `The large one gets 15. In all, ${whole(sum(given))} of ${LIMIT} places are used.`, why: 'The rest is empty while people are refused.',
      render: scene({ got: per, now: 2, note: `${whole(LIMIT - sum(given))} places stay empty` }), data: { used: sum(given) },
      ask: { q: 'The large one gets 15 as well. How many of the 600 places are used in all?', kind: 'number', accept: Math.round(sum(given)), reveal: '30 × 4 + 9 × 15 + 15 = 270.' } });
  } else {
    let left = LIMIT;
    let people = 40;
    const got = {};
    groups.forEach(([label, n, wants], i) => {
      const equal = left / people;
      const each = Math.min(wants, equal);
      const last = i === 2;
      const before = { left, people };
      got[i] = each;
      const now = { ...got };
      left -= each * n;
      people -= n;
      steps.push({ caption: `${label}: the equal share is ${whole(before.left)} / ${before.people} = ${short(equal)}. ${n === 1 ? 'It wants' : 'Each wants'} ${whole(wants)}, and gets ${short(each)}.`,
        why: last ? (each < wants ? 'Only the one who asks for too much is cut.' : 'Room for all.') : `${whole(left)} places are left for ${people} customer${people === 1 ? '' : 's'}.`,
        render: scene({ got: now, now: i, note: last ? '' : `left: ${whole(left)}` }), data: { [label]: short(each) },
        ask: last ? { q: `${whole(before.left)} places are left, and one customer waits. It wants ${whole(wants)}. How many does it get?`, kind: 'number', accept: Math.round(each), reveal: `The smaller of ${whole(wants)} and ${whole(before.left)}.` } : undefined });
    });
    steps.push({ caption: `The other 39 are served ${whole(quiet)}%, whatever the large one does.`, why: 'Unused places moved to the one who could use them.', render: scene({ got: { ...got } }), data: { others: `${whole(quiet)}%` } });
  }
  return { height: 256, steps };
}

if (!customElements.get('tenant-desk')) customElements.define('tenant-desk', TenantDesk);
window.LA.flows.register('share-the-limit', shareTheLimit);
