// "Prompt caching and semantic caching" lesson: <prompt-order>, <meaning-cache> and the flow "prefix-match".
// The logic is copied from code/_lib/two_caches.py. If that file changes, change this copy too. The texts and their
// recorded sentence vectors come from code/_lib/handbook.py and handbook_vectors.py, the files the Python cells use.
// No model runs here and no request is sent.

/* ---------- logic: start (compared with the Python) ---------- */

const INPUT = 2;
const READ = 0.1;
const WRITE = { 5: 2.5, 60: 4 };
const MINIMUM = 512;
const PARTS = {
  clock: { tokens: 20, changes: 3 },
  tools: { tokens: 1200, changes: 0 },
  rules: { tokens: 1500, changes: 0 },
  customer: { tokens: 320, changes: 2 },
  handbook: { tokens: 6000, changes: 1 },
  question: { tokens: 60, changes: 3 },
};

/** Request number i: [text, tokens] for each part, in the reader's order. */
const request = (order, i) => order.map((name) => [PARTS[name].changes >= 2 ? `${name} ${i}` : name, PARTS[name].tokens]);
const size = (parts) => parts.reduce((a, [, t]) => a + t, 0);

/** How many parts at the start of b repeat a exactly. */
function sharedParts(a, b) {
  let n = 0;
  while (n < b.length && a[n][0] === b[n][0]) n += 1;
  return n;
}

function bill(requests, breakpointAt, gapMinutes, lifetime) {
  const lastUsed = new Map();
  const total = { read: 0, written: 0, fresh: 0 };
  const kinds = requests.map((parts, i) => {
    const now = i * gapMinutes;
    const head = parts.slice(0, breakpointAt);
    const key = JSON.stringify(head);
    const tokens = size(head);
    total.fresh += size(parts.slice(breakpointAt));
    let kind = 'fresh';
    if (tokens >= MINIMUM) kind = lastUsed.has(key) && now - lastUsed.get(key) < lifetime ? 'read' : 'written';
    total[kind] += tokens;
    if (kind !== 'fresh') lastUsed.set(key, now);
    return kind;
  });
  return { ...total, kinds, dollars: (total.read * READ + total.written * WRITE[lifetime] + total.fresh * INPUT) / 1e6 };
}

const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
const codes = (text) => [...new Set(text.match(/\b[A-Z]+-?\d+\b/g) ?? [])].sort().join(' ');

/** Text -> the page that answers it, in the handbook's order: headings, then questions. */
function pages(docs, questions, noAnswer, old) {
  const page = new Map();
  for (const d of docs) if (!old.has(d.id)) page.set(d.title, d.id);
  for (const q of questions) page.set(q.text, q.answers[0]);
  for (const q of noAnswer) page.set(q.text, q.id);
  return page;
}

function runCache(page, score, threshold, sameCodes) {
  const cache = [];
  const hits = [];
  for (const question of page.keys()) {
    let best = null;
    let top = -Infinity;
    for (const stored of cache) {
      if (sameCodes && codes(stored) !== codes(question)) continue;
      const s = score(question, stored);
      if (s > top) { top = s; best = stored; }
    }
    if (best != null && top >= threshold) hits.push({ question, stored: best, score: top, right: page.get(best) === page.get(question) });
    else cache.push(question);
  }
  return hits;
}

/* ---------- logic: end ---------- */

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
const whole = (n) => Math.round(n).toLocaleString('en-US');
const usd = (d) => `$${d.toFixed(2)}`;
const small = (d) => `$${d.toFixed(5)}`;
const often = ['only with a release', 'once a day', 'for every customer', 'in every request'];
const KIND = { read: 'read from the cache', written: 'written to the cache', fresh: 'full price' };
const N = 100;
const GAPS = [0.5, 1, 2, 4, 6, 20, 45, 70];
const gapText = (g) => (g < 1 ? '30 seconds' : `${g} minute${g === 1 ? '' : 's'}`);
const fresh = () => ({ order: Object.keys(PARTS), mark: 5, gap: 0.5, lifetime: 5 });
const runOf = (s) => bill(Array.from({ length: N }, (_, i) => request(s.order, i)), s.mark, s.gap, s.lifetime);
const NONE = (N * size(request(Object.keys(PARTS), 0)) * INPUT) / 1e6;

const CSS = `
.part > :is(prompt-order, meaning-cache) { max-width: var(--wide); clear: right; }
prompt-order, meaning-cache { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
:is(prompt-order, meaning-cache) :is(p, ol, ul) { margin: 0; padding: 0; list-style: none; }
:is(prompt-order, meaning-cache) li { margin: 0; }
:is(prompt-order, meaning-cache) section { padding: var(--box); }
:is(prompt-order, meaning-cache) section + section { border-top: 1px solid var(--line); }
:is(prompt-order, meaning-cache) .tc-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
:is(prompt-order, meaning-cache) .tc-label { display: flex; justify-content: space-between; gap: 1rem; margin: 0 0 .35rem; font-size: .9375rem; }
:is(prompt-order, meaning-cache) .tc-label output { font-weight: 600; font-variant-numeric: tabular-nums; }
:is(prompt-order, meaning-cache) input[type=range] { width: 100%; min-height: 2rem; }
:is(prompt-order, meaning-cache) .btn[aria-pressed=true] { border-color: var(--text); font-weight: 700; }
:is(prompt-order, meaning-cache) .tc-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
prompt-order .tc-part { display: grid; grid-template-columns: minmax(0, 1fr) auto auto; align-items: center; gap: .3rem .9rem; padding: .5rem .75rem; border: 1px solid var(--line); border-left: 5px solid var(--muted); background: var(--bg); }
prompt-order .tc-part + .tc-part { border-top: 0; }
prompt-order .tc-part.read { border-left-color: var(--ok); }
prompt-order .tc-part.written { border-left-color: var(--bad); }
prompt-order .tc-part.marked { border-bottom: 3px solid var(--accent); }
prompt-order .tc-name { font-weight: 600; }
prompt-order .tc-kind { color: var(--muted); font-size: .875rem; text-align: right; }
prompt-order .tc-part .tc-buttons { flex-wrap: nowrap; gap: .3rem; }
prompt-order .tc-part .btn { min-width: 2.75rem; padding: .3rem .5rem; }
prompt-order .tc-part .btn[aria-pressed=true] { border-color: var(--accent); }
prompt-order .tc-controls { display: grid; grid-template-columns: 1fr 1fr; gap: 1.1rem 2.5rem; }
prompt-order .tc-sum { font-size: 1.125rem; font-weight: 600; line-height: 1.5; }
meaning-cache .tc-hit { display: grid; grid-template-columns: 3rem minmax(0, 1fr) 6.5rem; gap: .2rem .9rem; padding: .6rem 0; border-bottom: 1px solid var(--line); line-height: 1.5; }
meaning-cache .tc-hit > :first-child { font-weight: 600; font-variant-numeric: tabular-nums; }
meaning-cache .tc-hit span { display: block; }
meaning-cache .tc-right { color: var(--ok); }
meaning-cache .tc-wrong { color: var(--bad); font-weight: 600; }
meaning-cache .tc-sum { margin: 1rem 0 .4rem; font-size: 1.125rem; font-weight: 600; line-height: 1.5; }
@container (max-width: 560px) {
  prompt-order .tc-controls { grid-template-columns: minmax(0, 1fr); }
  prompt-order .tc-part { grid-template-columns: minmax(0, 1fr) auto; }
  prompt-order .tc-kind { grid-row: 2; grid-column: 1 / -1; text-align: left; }
  meaning-cache .tc-hit { grid-template-columns: 2.6rem minmax(0, 1fr); }
  meaning-cache .tc-hit > :last-child { grid-column: 2; }
}
.fb.tc-ok { stroke: var(--ok); } .fb.tc-bad { stroke: var(--bad); } .ft.tc-ok { fill: var(--ok); } .ft.tc-bad { fill: var(--bad); }
.tc-line { stroke: var(--accent); stroke-width: 3; }`;
if (!document.getElementById('two-caches-css')) document.head.append(h('style', { id: 'two-caches-css' }, CSS));

/** The flow follows an element's own events only, not every event of a field inside it. */
const quiet = (el) => { for (const type of ['input', 'change']) el.addEventListener(type, (e) => { if (e.target !== el) e.stopPropagation(); }); };

/* ---------- <prompt-order> ---------- */

class PromptOrder extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = fresh();
    quiet(this);
    const uid = `po-${Math.random().toString(36).slice(2, 8)}`;
    this.list = h('ol');
    this.gapOut = h('output', { for: `${uid}-g` });
    this.gap = h('input', { id: `${uid}-g`, type: 'range', min: 0, max: GAPS.length - 1, step: 1, oninput: () => { this.state.gap = GAPS[Number(this.gap.value)]; this.changed(); } });
    this.lives = [[5, '5 minutes'], [60, '1 hour']].map(([value, label]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state.lifetime = value; this.changed(); } }, label);
      b.minutes = value;
      return b;
    });
    this.said = h('p', { class: 'tc-note', role: 'status', style: 'margin-top:.6rem' });
    this.sum = h('p', { class: 'tc-sum' });
    this.detail = h('p', { class: 'tc-note', style: 'margin-top:.3rem' });
    this.append(
      h('section', { 'aria-label': 'The prompt' },
        h('p', { class: 'tc-note', style: 'margin-bottom:.8rem' }, 'The model reads from top to bottom. Move a part with the arrows. "Mark" asks the provider to store everything down to that part. The words on the right say what happens to it in the second request.'),
        this.list, this.said),
      h('section', { 'aria-label': 'Traffic and cost' },
        h('div', { class: 'tc-controls' },
          h('div', {}, h('label', { class: 'tc-label', for: `${uid}-g` }, h('span', {}, 'Time between requests'), this.gapOut), this.gap),
          h('div', {}, h('p', { class: 'tc-label' }, 'The cache keeps a start for'), h('div', { class: 'tc-buttons', role: 'group', 'aria-label': 'Lifetime' }, ...this.lives))),
        h('div', { style: 'margin-top:1.1rem', role: 'status' }, this.sum, this.detail),
        h('button', { type: 'button', class: 'btn ghost', style: 'margin-top:.6rem', onclick: () => { this.state = fresh(); this.changed(); } }, 'Reset')));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  move(i, by) {
    const { order } = this.state;
    [order[i], order[i + by]] = [order[i + by], order[i]];
    this.changed();
    // The list was drawn again: keep the keyboard on the part that moved.
    const buttons = this.list.children[i + by].querySelectorAll('button');
    const next = buttons[by < 0 ? 0 : 1];
    (next.disabled ? buttons[by < 0 ? 1 : 0] : next).focus();
    this.said.textContent = `${order[i + by]} is now part ${i + by + 1} of ${order.length}.`;
  }

  changed() {
    this.said.textContent = '';
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { order, mark, gap, lifetime } = this.state;
    const run = runOf(this.state);
    this.list.replaceChildren(...order.map((name, i) => {
      const kind = i < mark ? run.kinds[1] : 'fresh';
      const arrow = (label, by, off) => h('button', { type: 'button', class: 'btn', disabled: off, 'aria-label': `Move ${name} ${label}`, onclick: () => this.move(i, by) }, by < 0 ? '↑' : '↓');
      return h('li', { class: `tc-part ${kind}${i === mark - 1 ? ' marked' : ''}` },
        h('div', {}, h('span', { class: 'tc-name' }, name), h('span', { class: 'tc-note' }, ` ${whole(PARTS[name].tokens)} tokens, changes ${often[PARTS[name].changes]}`)),
        h('span', { class: 'tc-kind' }, KIND[kind]),
        h('div', { class: 'tc-buttons' }, arrow('up', -1, i === 0), arrow('down', 1, i === order.length - 1),
          h('button', { type: 'button', class: 'btn', 'aria-pressed': String(i === mark - 1), 'aria-label': `Store everything down to ${name}`,
            onclick: () => { this.state.mark = i + 1; this.changed(); this.list.children[i].querySelectorAll('button')[2].focus(); } }, 'Mark')));
    }));
    this.gap.value = GAPS.indexOf(gap);
    this.gapOut.textContent = gapText(gap);
    this.gap.setAttribute('aria-valuetext', gapText(gap));
    this.lives.forEach((b) => b.setAttribute('aria-pressed', String(b.minutes === lifetime)));
    const change = Math.round(100 * (run.dollars / NONE - 1));
    this.sum.textContent = `${N} requests: ${usd(run.dollars)} of input. Without a cache: ${usd(NONE)}.`;
    this.detail.textContent = `${change > 0 ? `${change}% more` : change < 0 ? `${-change}% less` : 'The same'}. ${whole(run.read)} tokens read, ${whole(run.written)} written, ${whole(run.fresh)} at full price.`;
  }
}

/* ---------- <meaning-cache> ---------- */

async function readFile(file) {
  const r = await fetch(new URL(`../code/_lib/${file}`, import.meta.url));
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return r.text();
}
function pick(text, name) {
  const json = text.match(new RegExp(`^${name} = json\\.loads\\(r"""([\\s\\S]*?)"""\\)`, 'm'))?.[1];
  if (!json) throw new Error(`no ${name}`);
  return JSON.parse(json);
}

class MeaningCache extends HTMLElement {
  async connectedCallback() {
    if (this.state) return;
    this.state = { threshold: 0.95, sameCodes: false };
    quiet(this);
    const uid = `mc-${Math.random().toString(36).slice(2, 8)}`;
    this.out = h('output', { for: `${uid}-t` });
    this.range = h('input', { id: `${uid}-t`, type: 'range', min: 0.3, max: 0.99, step: 0.01, disabled: true, oninput: () => { this.state.threshold = Number(this.range.value); this.changed(); } });
    this.guard = h('input', { type: 'checkbox', disabled: true, onchange: () => { this.state.sameCodes = this.guard.checked; this.changed(); } });
    this.sum = h('p', { class: 'tc-sum', role: 'status' }, 'Loading the recorded vectors…');
    this.list = h('ul');
    this.append(h('section', { 'aria-label': 'Semantic cache' },
      h('label', { class: 'tc-label', for: `${uid}-t` }, h('span', {}, 'Answer from the cache at a similarity of'), this.out),
      this.range,
      h('label', { style: 'display:flex;gap:.6rem;align-items:center;min-height:2.5rem' }, this.guard, 'and only if codes such as BX-210 are the same'),
      this.sum, this.list));
    this.out.textContent = '0.95';
    this.range.value = 0.95;
    try {
      const [handbook, file] = await Promise.all([readFile('handbook.py'), readFile('handbook_vectors.py')]);
      const old = new Set(Object.keys(JSON.parse(handbook.match(/^OLD = (\{.*?\})/m)[1])));
      this.page = pages(pick(handbook, 'DOCS'), pick(handbook, 'QUESTIONS'), pick(handbook, 'NO_ANSWER'), old);
      const vectors = pick(file, 'VECTORS');
      const seen = new Map();
      this.score = (a, b) => {
        const key = a < b ? `${a}\n${b}` : `${b}\n${a}`;
        if (!seen.has(key)) seen.set(key, dot(vectors[a], vectors[b]));
        return seen.get(key);
      };
      this.range.disabled = false;
      this.guard.disabled = false;
      this.draw();
    } catch (error) {
      this.sum.textContent = `The recorded vectors could not be loaded (${error.message}). Reload the page to try again. The Python cells below do the same work.`;
    }
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { threshold, sameCodes } = this.state;
    this.out.textContent = threshold.toFixed(2);
    const hits = runCache(this.page, this.score, threshold, sameCodes).sort((a, b) => b.score - a.score);
    const wrong = hits.filter((x) => !x.right).length;
    this.sum.textContent = `${this.page.size} questions: ${hits.length} answered from the cache, ${wrong} of them wrong.`;
    this.list.replaceChildren(...hits.map((x) => h('li', { class: 'tc-hit' },
      h('span', {}, x.score.toFixed(2)),
      h('div', {}, h('span', {}, x.question), h('span', { class: 'tc-note' }, `got the answer to: ${x.stored}`)),
      h('span', { class: x.right ? 'tc-right' : 'tc-wrong' }, x.right ? 'right page' : 'wrong page'))));
  }
}

/* ---------- flow: prefix-match ---------- */

function prefixMatch(input) {
  const state = input ? JSON.parse(input) : fresh();
  const { order, mark, gap, lifetime } = state;
  const [one, two] = [request(order, 1), request(order, 2)];
  const same = sharedParts(one, two);
  const run = runOf(state);
  const kind = run.kinds[1];
  const head = size(two.slice(0, mark));
  const rest = size(two) - head;
  const short = head < MINIMUM;
  const late = !short && same >= mark && kind === 'written';
  const read = kind === 'read' ? head : 0;
  const rate = { read: READ, written: WRITE[lifetime], fresh: INPUT };
  const price = (k) => (head * rate[k] + rest * INPUT) / 1e6;
  const first = short ? 'fresh' : 'written';

  const col = (api, c) => (api.narrow ? { x: c ? 184 : 8, w: 168 } : { x: c ? 390 : 20, w: 310 });
  const top = 34;
  const row = 44;
  /** Both requests, part by part. `upto`: how many parts of request 2 have been compared. */
  const both = ({ upto = 0, line = false, colour = null, foot = [] } = {}) => (layer, api) => {
    [one, two].forEach((parts, c) => {
      const { x, w } = col(api, c);
      api.text(`h${c}`, x, 20, `request ${c + 1}`, { muted: true });
      parts.forEach(([text, tokens], i) => {
        const compared = c === 1 && i < upto;
        const cls = colour && c === 1 ? (i < mark ? { read: 'tc-ok', written: 'tc-bad', fresh: '' }[colour] : '') : compared ? (i < same ? 'tc-ok' : 'tc-bad') : '';
        api.box(`p${c}-${i}`, x, top + i * row, w, 36, api.narrow ? text : `${text}, ${whole(tokens)} tokens`, { cls, dim: c === 1 && upto > same && i > same, k: null });
      });
    });
    if (line) {
      const y = top + mark * row - 4;
      api.h('line', { 'data-id': 'mark', class: 'tc-line', x1: 8, x2: api.narrow ? 352 : 704, y1: y, y2: y });
    }
    foot.forEach((t, i) => api.text(`foot${i}`, 8, top + order.length * row + 22 + i * 25, t, { on: i === foot.length - 1 }));
  };
  const why = kind === 'read' ? `The first ${mark} parts are the same as before, so they are read at ${READ * 100 / INPUT}% of the price.`
    : short ? `${whole(head)} tokens are fewer than ${MINIMUM}. They are not stored, and no error says so.`
      : late ? `The start is the same, but ${gapText(gap)} passed and the cache keeps it for ${lifetime} minutes.`
        : `Part ${same + 1}, ${order[same]}, is different, and it stands above the mark.`;

  return {
    height: 380,
    steps: [
      { caption: 'Two requests, one after the other. The model reads each from the top.', why: 'A number after a name means that the text is new in each request.', render: both(), data: { order } },
      { caption: `The mark: store everything down to ${order[mark - 1]}, ${whole(head)} tokens.`, why: 'Request 1 pays extra to write that start into the cache.', render: both({ line: true }), data: { stored_tokens: head } },
      { caption: same ? `Compare from the top. The first ${same === 1 ? 'part is' : `${same} parts are`} the same.` : `Compare from the top. Part 1, ${order[0]}, is already different.`, why: 'Nothing after the first difference can be reused, even if it is the same text.',
        render: both({ line: true, upto: Math.min(same + 1, order.length) }), data: { same_parts: same },
        ask: { q: 'How many parts at the top are the same in both requests?', kind: 'number', accept: same, reveal: same === 0 ? 'None. The first part changes every time, so the comparison ends at once.' : `${same}. Then ${order[same]} is different and the comparison ends.` } },
      { caption: read ? `Request 2 reads ${whole(read)} tokens from the cache.` : 'Request 2 reads nothing from the cache.', why, render: both({ line: true, upto: 0, colour: kind }), data: { read, reason: why },
        ask: { q: 'How many tokens does request 2 read from the cache?', kind: 'number', accept: read, reveal: why } },
      { caption: kind === 'read' ? `Request 1 costs ${small(price(first))}, request 2 only ${small(price(kind))}.` : `Request 2 costs ${small(price(kind))}, the same as request 1.`, why: `Without a cache each costs ${small((size(two) * INPUT) / 1e6)}. Input only.`,
        render: both({ line: true, colour: kind, foot: [`request 1: ${small(price(first))}`, `request 2: ${small(price(kind))}`] }), data: { request_1: small(price(first)), request_2: small(price(kind)) } },
      { caption: `${N} requests: ${usd(run.dollars)}. Without a cache: ${usd(NONE)}.`, why: run.dollars > NONE ? 'The cache made it dearer: every request pays to write and none reads.' : 'One write, then cheap reads.',
        render: both({ line: true, colour: kind, foot: [`${N} requests: ${usd(run.dollars)}`, `no cache: ${usd(NONE)}`] }), data: { read: whole(run.read), written: whole(run.written), full_price: whole(run.fresh) } },
    ],
  };
}

if (!customElements.get('prompt-order')) customElements.define('prompt-order', PromptOrder);
if (!customElements.get('meaning-cache')) customElements.define('meaning-cache', MeaningCache);
window.LA.flows.register('prefix-match', prefixMatch);
