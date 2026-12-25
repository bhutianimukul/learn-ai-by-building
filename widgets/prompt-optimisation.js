// "Automatic prompt optimisation" lesson: the <prompt-optimiser> and the flow "prompt-search".
// The alerts, the edits and the replies come from code/_lib/optimiser_runs.py, a RECORDING of one small model, read out
// through the page's Python. Nothing here stores a reply or a score. The metrics, both searches and the sign test are
// ported below from that file, because the box searches subsets on every click. If the file changes, change the port too.
// No model runs here.
import { getLA } from '../js/py/client.js';

/* ---------- logic: a port of code/_lib/optimiser_runs.py ---------- */

const EDITS = ['role', 'policy', 'format', 'examples']; // bit 1, 2, 4, 8 of a mask
const LABELS = ['page', 'ticket', 'ignore'];
const ALL = Array.from({ length: 16 }, (_, mask) => mask);

const editsOf = (mask) => EDITS.filter((_, bit) => (mask >> bit) & 1);
const nameOf = (mask) => editsOf(mask).join('+') || 'base';

const clean = (reply) => reply.trim().toLowerCase().replace(/\.$/, '');
const METRICS = {
  exact: (reply, label) => clean(reply) === label,
  first_word: (reply, label) => (/[a-z]+/.exec(reply.trim().toLowerCase())?.[0] ?? '') === label,
  contains: (reply, label) => reply.toLowerCase().includes(label),
};

/** `replies[mask][alert id]` is the recorded reply. A real optimiser makes a model call here. */
const isRight = (replies, mask, alert, metric) => METRICS[metric](replies[mask][alert.id], alert.label);
const score = (replies, mask, alerts, metric) => alerts.filter((a) => isRight(replies, mask, a, metric)).length;

/** Score all 16. Ties go to fewer edits, then to the lower mask. */
function searchAll(replies, alerts, metric) {
  const scores = Object.fromEntries(ALL.map((mask) => [mask, score(replies, mask, alerts, metric)]));
  const [winner] = [...ALL].sort((a, b) => scores[b] - scores[a] || editsOf(a).length - editsOf(b).length || a - b);
  return { winner, score: scores[winner], scores, tried: ALL, rounds: [], calls: 16 * alerts.length };
}

/** Add one edit at a time. Keep the best proposal only if it is strictly better. A tie goes to the lower mask. */
function hillClimb(replies, alerts, metric) {
  let current = 0;
  const scores = { 0: score(replies, 0, alerts, metric) };
  const tried = [0];
  const rounds = []; // {from, proposals, top, kept}
  for (;;) {
    const proposals = [1, 2, 4, 8].filter((bit) => !(current & bit)).map((bit) => current | bit);
    if (!proposals.length) break;
    for (const mask of proposals) scores[mask] = score(replies, mask, alerts, metric);
    tried.push(...proposals);
    const top = proposals.reduce((best, mask) => (scores[mask] > scores[best] || (scores[mask] === scores[best] && mask < best) ? mask : best));
    const kept = scores[top] > scores[current];
    rounds.push({ from: current, proposals, top, kept });
    if (!kept) break;
    current = top;
  }
  return { winner: current, score: scores[current], scores, tried, rounds, calls: tried.length * alerts.length };
}

/** [w, l]: alerts only `a` gets right, and alerts only `b` gets right. */
function flips(replies, a, b, alerts, metric) {
  let [w, l] = [0, 0];
  for (const alert of alerts) {
    const [ra, rb] = [isRight(replies, a, alert, metric), isRight(replies, b, alert, metric)];
    if (ra && !rb) w += 1;
    if (rb && !ra) l += 1;
  }
  return [w, l];
}

/** The same count against a program that prints `word` for every alert. */
function flipsFixed(replies, mask, word, alerts, metric) {
  let [w, l] = [0, 0];
  for (const alert of alerts) {
    const [mine, fixed] = [isRight(replies, mask, alert, metric), alert.label === word];
    if (mine && !fixed) w += 1;
    if (fixed && !mine) l += 1;
  }
  return [w, l];
}

/** The exact two-sided sign test. */
function signP(w, l) {
  const n = w + l;
  let [ways, tail] = [1, 0]; // ways = comb(n, k)
  for (let k = 0; k <= n; k++) {
    if (k >= Math.max(w, l)) tail += ways;
    ways = (ways * (n - k)) / (k + 1);
  }
  return n ? Math.min(1, (2 * tail) / 2 ** n) : 1;
}

/** What a prompt answers, counted. `other` is a reply that is not one of the three words. */
function saidOf(replies, mask, alerts) {
  const counts = { page: 0, ticket: 0, ignore: 0, other: 0 };
  for (const a of alerts) {
    const word = clean(replies[mask][a.id]);
    counts[LABELS.includes(word) ? word : 'other'] += 1;
  }
  return counts;
}

/** The best fixed answer on these alerts. With a tie between labels: the one this prompt itself says most, then page, ticket, ignore. */
function fixedWord(replies, mask, alerts) {
  const count = (label) => alerts.filter((a) => a.label === label).length;
  const said = saidOf(replies, mask, alerts);
  const [word] = [...LABELS].sort((a, b) => count(b) - count(a) || said[b] - said[a] || LABELS.indexOf(a) - LABELS.indexOf(b));
  return { word, right: count(word) };
}

/** Dev subset number k of size n: the alerts shuffled (Fisher-Yates) by the mulberry32 generator seeded with 100 n + k, the
 *  first n taken, then put back in their first order. It is the page's own generator: Experiment 2 draws other subsets. */
function subset(dev, n, k) {
  if (n >= dev.length) return dev;
  let seed = 100 * n + k;
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const order = dev.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order.slice(0, n).sort((a, b) => a - b).map((i) => dev[i]);
}

const percent = (right, n) => `${Math.round((100 * right) / n)}%`;
const verdict = ([w, l]) => {
  const p = signP(w, l);
  return { w, l, p: Number(p.toFixed(4)), verdict: p >= 0.05 ? 'within noise' : w > l ? 'real' : 'real, and worse' };
};
const inWords = ({ w, l, p, verdict: v }) => `${w} to ${l}, p = ${p.toFixed(3)}, ${v}`;

/* ---------- the recording, read out by Python ---------- */

const MARK = '\u001eOPT';
const HARNESS = String.raw`
import json as _json
print("\x1eOPT" + _json.dumps({
    "model": MODEL, "machine": MACHINE, "base": BASE, "about": ABOUT, "shots": SHOTS,
    "texts": {"role": ROLE, "policy": POLICY, "format": FORMAT}, "dev": DEV, "held": HELD,
    "replies": {mask: {i: r["reply"] for i, r in rows.items()} for mask, rows in RUNS.items()},
}, ensure_ascii=False))
`;

let tape = null; // the recording, once Python has read it

async function readTape(onStatus) {
  const [LA, code] = await Promise.all([getLA(), fetch(new URL('../code/_lib/optimiser_runs.py', import.meta.url), { cache: 'no-cache' }).then((r) => {
    if (!r.ok) throw new Error('The recording could not be loaded.');
    return r.text();
  })]);
  const result = await LA.py.run(HARNESS, { setup: [{ label: 'supplied optimiser_runs.py', code }], onStatus });
  if (result.stopped) throw new Error('Python was stopped before it had read the replies.');
  const json = result.stdout.split(MARK)[1];
  if (!json) throw new Error(result.error?.message || 'Python gave no answer.');
  return JSON.parse(json);
}
const pythonStatus = (s) => (s.startsWith('Waiting') ? s : s === 'Running…' ? 'Reading the replies…' : 'Starting Python. The first time takes a few seconds…');

/** Everything that follows from the reader's choices. */
function solve({ metric, n, subset: k, search }) {
  const alerts = subset(tape.dev, n, k);
  return { alerts, ...(search === 'all' ? searchAll : hillClimb)(tape.replies, alerts, metric) };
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

const RULES = { exact: 'the whole reply is the word', first_word: 'the first word', contains: 'the word appears' };
const SEARCHES = { climb: 'add one edit at a time', all: 'score all 16' };

/* ---------- <prompt-optimiser> ---------- */

const CSS = `
.part > prompt-optimiser { max-width: var(--wide); clear: right; }
prompt-optimiser { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
prompt-optimiser :is(p, pre, dl, dd, ol, ul) { margin: 0; }
prompt-optimiser section { min-width: 0; padding: var(--box); }
prompt-optimiser section + section { border-top: 1px solid var(--line); }
.part prompt-optimiser h4 { margin: 0 0 .5rem; }
prompt-optimiser .po-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
prompt-optimiser .po-wait { min-height: 14rem; }
prompt-optimiser .po-gap { margin-top: .9rem; }
prompt-optimiser .po-groups { display: flex; flex-wrap: wrap; gap: 1rem 2.5rem; margin: 1rem 0 1.1rem; }
prompt-optimiser .po-label { display: block; margin: 0 0 .35rem; color: var(--muted); font-size: .875rem; line-height: 1.4; }
prompt-optimiser .po-buttons { display: flex; flex-wrap: wrap; gap: .4rem; }
prompt-optimiser .btn[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
prompt-optimiser .po-edits { display: grid; grid-template-columns: 6rem minmax(0, 1fr); gap: .7rem 1rem; line-height: 1.5; }
prompt-optimiser .po-edits dt { font: 600 .9375rem/1.6 var(--mono); }
prompt-optimiser pre { padding: .5rem .7rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); font: 400 .8125rem/1.6 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
prompt-optimiser .po-list { margin-top: .75rem; padding: 0; list-style: none; }
prompt-optimiser .po-list li { margin: 0; }
prompt-optimiser .po-row { display: grid; grid-template-columns: 16.5rem minmax(0, 1fr) 5.5rem 9.5rem; gap: .2rem 1rem; align-items: center; width: 100%; min-height: 2.75rem; padding: .35rem .6rem; border: 1px solid transparent; border-radius: 6px; background: transparent; color: var(--text); font: 400 .9375rem/1.4 var(--sans); text-align: left; cursor: pointer; }
prompt-optimiser .po-row:hover { border-color: var(--control); }
prompt-optimiser .po-row[aria-pressed=true] { border-color: var(--text); background: #2e2e32; }
prompt-optimiser .po-row:focus-visible { outline-offset: -2px; }
prompt-optimiser .po-name { font: 400 .875rem/1.4 var(--mono); overflow-wrap: anywhere; }
prompt-optimiser .po-count { font-variant-numeric: tabular-nums; white-space: nowrap; }
prompt-optimiser .po-fate { color: var(--muted); font-size: .8125rem; }
prompt-optimiser .po-win { color: var(--accent); font-weight: 600; }
prompt-optimiser .po-track { position: relative; display: block; height: .9rem; border-radius: 3px; background: var(--bg); }
prompt-optimiser .po-track i { display: block; height: 100%; border-radius: 3px; background: var(--control); }
prompt-optimiser .po-track.win i { background: var(--accent); }
prompt-optimiser .po-track s { position: absolute; top: -.2rem; bottom: -.2rem; width: 2px; background: var(--text); }
prompt-optimiser .po-facts { margin-top: .9rem; line-height: 1.6; }
prompt-optimiser .po-reply { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 4.75rem; gap: .15rem 1rem; padding: .45rem 0; border-top: 1px solid var(--line); font-size: .9375rem; line-height: 1.45; }
prompt-optimiser .po-reply q { overflow-wrap: anywhere; white-space: pre-line; }
prompt-optimiser .po-reply b { font-weight: 600; }
prompt-optimiser .po-pair { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 1rem 2rem; margin-top: 1rem; line-height: 1.6; }
prompt-optimiser .po-pair > div { min-width: 0; }
@container (max-width: 760px) {
  prompt-optimiser .po-row { grid-template-columns: minmax(0, 1fr) auto; }
  prompt-optimiser .po-track { grid-column: 1 / -1; order: 3; }
  prompt-optimiser .po-fate { grid-column: 1 / -1; order: 4; }
}
@container (max-width: 560px) {
  prompt-optimiser .po-edits { grid-template-columns: minmax(0, 1fr); gap: .3rem; }
  prompt-optimiser .po-edits dt:not(:first-child) { margin-top: .7rem; }
  prompt-optimiser .po-reply, prompt-optimiser .po-pair { grid-template-columns: minmax(0, 1fr); }
}
.po-svg-track { fill: var(--bg); } .po-svg-bar { fill: var(--control); } .po-svg-bar.on { fill: var(--text); }`;
if (!document.getElementById('prompt-optimiser-css')) document.head.append(h('style', { id: 'prompt-optimiser-css' }, CSS));

class PromptOptimiser extends HTMLElement {
  connectedCallback() {
    if (this.body) return;
    this.state = { metric: 'exact', n: 18, subset: 0, search: 'climb', ran: false };
    this.shown = null; // the prompt whose replies are listed; null means the winner
    this.opened = false; // the held-out panel
    this.status = h('p', { class: 'po-note', role: 'status' });
    this.body = h('div');
    this.append(this.body);
    this.waiting('The recording is read when you reach this box.');
    // Python starts when the reader is about to see the box, not when the page opens.
    this.io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { this.io.disconnect(); this.start(); } }, { rootMargin: '600px' });
    this.io.observe(this);
  }

  disconnectedCallback() { queueMicrotask(() => { if (!this.isConnected) this.io?.disconnect(); }); }

  /** The settings, for the flow. */
  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  waiting(text, again) {
    this.status.textContent = text;
    this.body.replaceChildren(h('section', { class: 'po-wait', 'aria-label': 'Recording' }, this.status,
      again ? h('p', { class: 'po-gap' }, h('button', { type: 'button', class: 'btn', onclick: () => this.start() }, 'Try again')) : null));
  }

  async start() {
    this.waiting('Starting Python. The first time takes a few seconds…');
    try { tape ??= await readTape((s) => { this.status.textContent = pythonStatus(s); }); } catch (e) {
      this.waiting(`The recording could not be read. ${e.message}`, true);
      return;
    }
    this.build();
    this.dispatchEvent(new CustomEvent('flow:input', { detail: this.value })); // feeds the flow without ticking Play
  }

  /** A changed control hides the result: a new search is a new run. */
  set(patch) {
    Object.assign(this.state, { ran: false }, patch);
    this.shown = null;
    this.opened = false;
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  build() {
    const button = (label, onclick, cls = 'btn') => h('button', { type: 'button', class: cls, onclick }, label);
    this.picks = [];
    const group = (label, field, options, ...more) => {
      const made = options.map(([value, text]) => {
        const b = button(text, () => { if (this.state[field] !== value) this.set({ [field]: value, ...(field === 'n' ? { subset: 0 } : {}) }); });
        b.sync = () => b.setAttribute('aria-pressed', String(this.state[field] === value));
        this.picks.push(b);
        return b;
      });
      return h('div', {}, h('span', { class: 'po-label' }, label), h('div', { class: 'po-buttons', role: 'group', 'aria-label': label }, ...made, ...more));
    };
    this.other = button('Other 6', () => this.set({ subset: this.state.subset + 1 }), 'btn ghost');
    this.using = h('p', { class: 'po-note', role: 'status' });
    this.result = h('section', { 'aria-label': 'The search' });
    this.replies = h('section', { 'aria-label': 'Replies' });
    this.held = h('section', { 'aria-label': 'The held-out set' });
    const { model, machine, base, texts, shots, about } = tape;
    const when = /(\d{4}-\d\d-\d\d)/.exec(machine.dev)?.[1];
    const day = when && new Date(`${when}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    const textOf = (edit) => texts[edit] ?? shots.map(([alert, label]) => `Alert: ${alert}\nAnswer: ${label}`).join('\n\n');
    this.body.replaceChildren(
      h('section', { 'aria-label': 'Settings' },
        h('p', { class: 'po-note' }, `Recording: ${model.name} on a GitHub Actions machine (CPU)${day ? `, ${day}` : ''}, greedy, at most 12 new tokens. Not Claude or GPT.`),
        h('div', { class: 'po-groups' },
          group('Counts as right', 'metric', Object.entries(RULES)),
          group('Dev alerts', 'n', [6, 12, 18].map((n) => [n, String(n)]), this.other),
          group('Search', 'search', Object.entries(SEARCHES))),
        this.using,
        h('p', { class: 'po-gap' }, button('Run the search', () => this.set({ ran: true }), 'btn primary'))),
      h('section', { 'aria-label': 'The base prompt and the four edits' },
        h('h4', {}, 'The base prompt and the four edits'),
        h('dl', { class: 'po-edits' },
          h('dt', {}, 'base'), h('dd', {}, h('pre', {}, base)),
          ...EDITS.flatMap((edit) => [h('dt', {}, edit), h('dd', {}, h('p', { class: 'po-note', style: 'margin-bottom:.3rem' }, about[edit]), h('pre', {}, textOf(edit)))]))),
      this.result, this.replies, this.held);
    this.draw();
  }

  draw() {
    const { metric, n, search, ran } = this.state;
    const found = solve(this.state);
    this.picks.forEach((b) => b.sync());
    this.other.hidden = n === 18;
    this.other.textContent = `Other ${n}`;
    this.using.textContent = n === 18 ? 'In use: all 18 dev alerts, six of each kind.' : `In use: ${found.alerts.map((a) => a.id).join(' ')} (p, t and i are page, ticket and ignore).`;
    this.replies.hidden = !ran;
    this.drawHeld(found);
    if (!ran) {
      this.result.replaceChildren(h('p', { class: 'po-note' }, 'No search has run with these settings.'));
      return;
    }
    const { alerts, winner, scores, tried, rounds, calls } = found;
    const { replies } = tape;
    const fixed = fixedWord(replies, winner, alerts);
    const share = (k) => `${(100 * k) / n}%`;
    const shown = this.shown ?? winner;
    const fate = (mask) => {
      if (search === 'all') return '';
      if (mask === 0) return 'the start';
      const r = rounds.findIndex((round) => round.proposals.includes(mask));
      return `round ${r + 1}, ${rounds[r].kept && rounds[r].top === mask ? 'kept' : 'not kept'}`;
    };
    const row = (mask) => h('li', {}, h('button', { type: 'button', class: 'po-row', 'data-mask': mask, 'aria-pressed': String(mask === shown), onclick: () => this.show(mask) },
      h('span', { class: 'po-name' }, nameOf(mask)),
      h('span', { class: `po-track${mask === winner ? ' win' : ''}`, 'aria-hidden': 'true' }, h('i', { style: `width:${share(scores[mask])}` }), h('s', { style: `left:calc(${share(fixed.right)} - 1px)` })),
      h('span', { class: 'po-count' }, h('span', { class: 'sr-only' }, 'right '), `${scores[mask]} of ${n}`),
      h('span', { class: 'po-fate' }, mask === winner ? h('span', { class: 'po-win' }, 'winner') : null, mask === winner && fate(mask) ? ' · ' : null, fate(mask) || null)));
    const said = saidOf(replies, winner, alerts);
    const against = verdict(flipsFixed(replies, winner, fixed.word, alerts, metric));
    this.result.replaceChildren(
      h('h4', {}, search === 'all' ? 'All 16 prompts' : 'The prompts it scored, in order'),
      h('p', { class: 'po-note' }, `Bars: right of ${n}, when ${metric === 'first_word' ? 'the first word must be the right one' : metric === 'contains' ? 'the right word may appear anywhere' : 'the whole reply must be the word'}. The upright mark is one fixed word: ${fixed.right} of ${n}. Choose a prompt to read its replies.`),
      h('ol', { class: 'po-list' }, ...tried.map(row)),
      h('div', { class: 'po-facts' },
        h('p', { role: 'status' }, 'Winner: ', h('b', {}, nameOf(winner)), `, ${scores[winner]} of ${n}.`),
        h('p', {}, h('b', {}, 'What it said: '), `page ${said.page} · ticket ${said.ticket} · ignore ${said.ignore} · not one of the words ${said.other}`),
        h('p', {}, `Against a fixed “${fixed.word}”: ${inWords(against)}`),
        h('p', {}, `Prompts scored: ${tried.length} · model calls this stands for: ${tried.length} × ${n} = ${calls}${search === 'all' ? '' : ` · all 16 would be ${16 * n}`}`)));
    this.drawReplies(shown, shown === winner, alerts);
  }

  drawReplies(mask, isWinner, alerts) {
    const { metric } = this.state;
    this.replies.replaceChildren(
      h('h4', {}, `Replies of ${isWinner ? 'the winner, ' : ''}${nameOf(mask)}`),
      h('p', { class: 'po-note', style: 'margin-bottom:.6rem' }, 'As recorded. A reply that stops in the middle was cut at 12 tokens.'),
      ...alerts.map((a) => {
        const good = isRight(tape.replies, mask, a, metric);
        return h('div', { class: 'po-reply' }, h('span', {}, a.text),
          h('span', {}, h('b', {}, a.label), ' · said ', h('q', {}, tape.replies[mask][a.id])),
          h('span', { class: good ? 'ok' : 'bad' }, good ? '✓ right' : '✗ wrong'));
      }));
  }

  /** Show another prompt's replies. The search and its settings stay as they are, so the flow is not told. */
  show(mask) {
    this.shown = mask;
    const found = solve(this.state);
    this.result.querySelectorAll('.po-row').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.mask) === mask)));
    this.drawReplies(mask, mask === found.winner, found.alerts);
  }

  drawHeld({ alerts, winner }) {
    const { ran, n } = this.state;
    if (!this.opened) {
      this.held.replaceChildren(h('button', { type: 'button', class: 'btn', disabled: !ran, title: ran ? null : 'Run the search first',
        onclick: () => { this.opened = true; this.drawHeld(solve(this.state)); this.held.querySelector('h4').focus(); } }, 'Open the held-out set'));
      return;
    }
    const { replies, held } = tape;
    const side = (title, note, set) => {
      const fixed = fixedWord(replies, winner, set);
      return h('div', {}, h('p', {}, h('b', {}, title)), h('p', { class: 'po-note' }, note),
        h('p', {}, `base ${score(replies, 0, set, 'exact')} of ${set.length} · winner ${score(replies, winner, set, 'exact')} of ${set.length}`),
        h('p', {}, `winner against base: ${inWords(verdict(flips(replies, winner, 0, set, 'exact')))}`),
        h('p', {}, `winner against a fixed “${fixed.word}”: ${inWords(verdict(flipsFixed(replies, winner, fixed.word, set, 'exact')))}`));
    };
    this.held.replaceChildren(
      h('h4', { tabindex: '-1' }, `The held-out set, for ${nameOf(winner)}`),
      h('p', { class: 'po-note' }, 'Scored the way production reads the reply, whatever the search counted: the whole reply must be the word. “6 to 0” means six alerts only the first got right, and none only the second.'),
      h('div', { class: 'po-pair' },
        side(`Held-out: ${held.length} alerts the search never saw`, 'This is the result to report.', held),
        side(`Dev: the ${n} alerts it searched on`, 'The search chose on these, so this is optimistic.', alerts)));
  }
}

/* ---------- flow: prompt-search ---------- */

function promptSearch(input) {
  if (!tape) throw Object.assign(new Error('This starts when the box above has read the recording.'), { notReady: true });
  const state = input ? JSON.parse(input) : { metric: 'exact', n: 18, subset: 0, search: 'climb', ran: true };
  if (!state.ran) throw Object.assign(new Error('Press "Run the search" above first.'), { notReady: true });
  const { metric } = state;
  const { replies, held } = tape;
  const found = solve({ ...state, search: 'climb' });
  const { alerts, winner, scores, rounds } = found;
  const n = alerts.length;
  const all = searchAll(replies, alerts, metric);

  /* ----- drawing: the current prompt as chips, the proposals of the round as rows with a bar ----- */

  const bar = (api, x, y, w, right, total, on) => {
    api.h('rect', { x, y, width: w, height: 8, rx: 2, class: 'po-svg-track' });
    if (right) api.h('rect', { x, y, width: (w * right) / total, height: 8, rx: 2, class: `po-svg-bar${on ? ' on' : ''}` });
  };
  const board = ({ current, calls, proposals = [], scored = false, keep = null }) => (layer, api) => {
    const { narrow } = api;
    const spots = narrow ? [[6, 32, 108], [126, 32, 108], [246, 32, 108], [6, 74, 168], [186, 74, 168]] : [0, 1, 2, 3, 4].map((i) => [6, 32 + i * 44, 130]);
    api.text('head-prompt', 6, 18, 'the prompt now', { muted: true, size: 13 });
    ['base', ...EDITS].forEach((edit, i) => {
      const [x, y, w] = spots[i];
      const on = i === 0 || Boolean(current & (1 << (i - 1)));
      api.box(`chip-${edit}`, x, y, w, 34, edit, { on, dim: !on, size: 14, k: 'prompt' });
    });
    const [px, pw] = narrow ? [6, 348] : [176, 538];
    const top = narrow ? 134 : 18;
    api.text('best', px, top, `now: ${scores[current]} of ${n}`, { size: 14, k: 'right' });
    api.text('calls', px + pw, top, `calls: ${calls}`, { size: 14, anchor: 'end', k: 'calls' });
    if (!proposals.length) { bar(api, px, top + 12, pw, scores[current], n, true); return; }
    proposals.forEach((mask, i) => {
      const y = top + 14 + i * 52;
      const off = keep !== null && keep !== mask;
      api.box(`prop-${mask}`, px, y, pw, 44, '', { on: keep === mask, dim: off, k: scored ? 'scores' : 'proposals' });
      const g = api.g({ 'data-id': `row-${mask}`, opacity: off ? 0.45 : 1, 'pointer-events': 'none' });
      g.append(api.text(null, px + 12, y + 20, nameOf(mask), { size: 14 }), api.text(null, px + pw - 12, y + 20, scored ? `${scores[mask]} of ${n}` : '?', { size: 14, anchor: 'end' }));
      g.append(api.h('rect', { x: px + 12, y: y + 29, width: pw - 24, height: 7, rx: 2, class: 'po-svg-track' }));
      if (scored && scores[mask]) g.append(api.h('rect', { x: px + 12, y: y + 29, width: ((pw - 24) * scores[mask]) / n, height: 7, rx: 2, class: `po-svg-bar${keep === mask ? ' on' : ''}` }));
    });
  };

  /* ----- the steps ----- */

  let calls = n;
  const steps = [{ caption: `Start: the base prompt, scored on ${n} alerts.`, render: board({ current: 0, calls }), data: { prompt: 'base', right: scores[0], calls } }];
  rounds.forEach(({ from, proposals, top, kept }, r) => {
    const before = calls;
    calls += proposals.length * n;
    const names = proposals.map(nameOf);
    steps.push({ caption: `Round ${r + 1}: propose every prompt with one more edit.`, render: board({ current: from, calls: before, proposals }), data: { prompt: nameOf(from), right: scores[from], calls: before, proposals: names } });
    steps.push({
      caption: `Score each proposal on the same ${n} alerts.`, render: board({ current: from, calls, proposals, scored: true }),
      data: { prompt: nameOf(from), right: scores[from], calls, scores: Object.fromEntries(proposals.map((m) => [nameOf(m), scores[m]])) },
      ask: r === 0 ? { q: `Four proposals, ${n} alerts each. How many model calls does this round add?`, kind: 'number', accept: 4 * n, reveal: `4 × ${n} = ${4 * n}: each proposal is run on every alert.` } : undefined,
    });
    steps.push({
      caption: kept ? `Keep ${nameOf(top)}: ${scores[top]} beats ${scores[from]}.` : `Stop: the best proposal scores ${scores[top]}, no better than ${scores[from]}.`,
      why: kept ? '' : 'An edit that adds nothing is not kept. The prompt stays short.',
      render: board({ current: kept ? top : from, calls, proposals, scored: true, keep: kept ? top : -1 }),
      data: { prompt: nameOf(kept ? top : from), right: scores[kept ? top : from], calls, scores: Object.fromEntries(proposals.map((m) => [nameOf(m), scores[m]])) },
    });
  });
  steps.push({
    caption: `The search is over: ${nameOf(winner)}, ${scores[winner]} of ${n} on the alerts it was chosen on.`,
    why: `Calls: ${calls}. ${state.search === 'all' ? `Scoring all 16 takes ${16 * n} and finds ${nameOf(all.winner)}, ${all.score} of ${n}.` : `Scoring all 16 would take ${16 * n}.`}`,
    render: board({ current: winner, calls }), data: { prompt: nameOf(winner), right: scores[winner], calls, all16: 16 * n },
  });

  const [a, b] = [scores[winner] / n, score(replies, winner, held, 'exact') / held.length];
  const h18 = score(replies, winner, held, 'exact');
  const base = verdict(flips(replies, winner, 0, held, 'exact'));
  const word = fixedWord(replies, winner, held).word;
  const fixed = verdict(flipsFixed(replies, winner, word, held, 'exact'));
  steps.push({
    caption: 'The held-out set decides.',
    why: `Against a program that always prints “${word}”: ${inWords(fixed)}.${state.search === 'all' ? ` The best of all 16, ${nameOf(all.winner)}, gets ${score(replies, all.winner, held, 'exact')} of ${held.length} here.` : ''}`,
    render: (layer, api) => {
      const [w, x2] = api.narrow ? [348, 6] : [340, 374];
      const panel = (id, x, y, title, rows, total) => {
        api.text(`${id}-t`, x, y, title, { muted: true, size: 13 });
        rows.forEach(([who, right], i) => {
          api.text(`${id}-n${i}`, x, y + 28 + i * 42, who, { size: 14, k: id });
          api.text(`${id}-r${i}`, x + w, y + 28 + i * 42, `${right} of ${total}`, { size: 14, anchor: 'end', k: id });
          bar(api, x, y + 35 + i * 42, w, right, total, i === 1);
        });
      };
      panel('dev', 6, 20, `dev, ${n} alerts: ${RULES[metric]}`, [['base', scores[0]], [nameOf(winner), scores[winner]]], n);
      const y = api.narrow ? 146 : 20;
      panel('held', x2, y, `held-out, ${held.length} alerts: ${RULES.exact}`, [['base', score(replies, 0, held, 'exact')], [nameOf(winner), h18]], held.length);
      api.text('test', x2, y + 122, `against base: ${inWords(base)}`, { size: 14, on: true, k: 'against_base' });
    },
    data: {
      dev: { counts_as_right: RULES[metric], base: scores[0], winner: scores[winner], of: n },
      held: { counts_as_right: RULES.exact, base: score(replies, 0, held, 'exact'), winner: h18, of: held.length },
      against_base: base, against_fixed_word: { word, ...fixed },
    },
    ask: {
      q: `The winner scored ${scores[winner]} of ${n} on the alerts the search used (${percent(scores[winner], n)}). On ${held.length} alerts it never saw, when the whole reply must be the word, is its share right higher, lower or the same?`,
      choices: ['higher', 'lower', 'the same'], accept: [Math.abs(a - b) < 1e-9 ? 'the same' : b > a ? 'higher' : 'lower'],
      reveal: `${h18} of ${held.length} (${percent(h18, held.length)}) on the held-out alerts.`,
    },
  });
  return { height: 270, steps };
}

if (!customElements.get('prompt-optimiser')) customElements.define('prompt-optimiser', PromptOptimiser);
window.LA.flows.register('prompt-search', promptSearch);
