// "Why benchmarks saturate and leak": the <leak-lab> and the flow "leak-to-answer".
// The items, the training text and train, nextWord, complete, reply, score, copied and clean are ports of code/_lib/leak_lab.py.
// If that file changes, change this copy. The model is a count model, trained again in this page after every change.

/* ---------- the items (copied) ---------- */

const ROWS = [
  ['mia has {} shells and gives {} to ben how many shells are left', 12, '-', 5, 15, 6, 'ben gets {1} of the {0} shells that mia found so how many shells are left'],
  ['a box holds {} rows of {} eggs how many eggs are in the box', 6, '*', 4, 7, 5, 'eggs are packed in {} lines with {} in every line what number of eggs are in the box'],
  ['tom reads {} pages on monday and {} on tuesday how many pages did tom read', 15, '+', 18, 14, 23, 'on monday it was {} pages and a day later {} more in total how many pages did tom read'],
  ['a train leaves at {} and arrives {} hours later at what hour does it arrive', 9, '+', 4, 8, 3, 'the trip starts at {} and takes {} hours so at what hour does it arrive'],
  ['a class of {} is split into {} equal teams how many children are in each team', 40, '/', 5, 60, 5, '{} pupils make {} teams of one size so how many children are in each team'],
  ['one ticket costs {} euros and we buy {} of them how much do the tickets cost', 3, '*', 7, 4, 9, 'at {} euros a seat and with {} people coming how much do the tickets cost'],
  ['lena had {} euros and spent {} how much money does lena have now', 50, '-', 34, 60, 38, 'from her {} euros {} went on shoes so how much money does lena have now'],
  ['a garden has {} rows with {} carrots in each row how many carrots grow there', 8, '*', 9, 7, 8, 'someone planted {} lines of {} carrots tell me how many carrots grow there'],
  ['sam is {} and his sister is {} years older how old is his sister', 11, '+', 3, 13, 5, 'the girl was born {1} years before sam who is {0} how old is his sister'],
  ['a rope of {} metres is cut into {} equal parts how long is one part', 30, '/', 5, 45, 5, 'take {} metres of rope and make {} pieces the same how long is one part'],
  ['a shop sold {} lamps in may and {} in june how many lamps were sold', 26, '+', 19, 28, 13, 'sales were {} in may then {} in june count them how many lamps were sold'],
  ['noa walks {} km a day for {} days how far does noa walk in total', 2, '*', 10, 3, 9, 'with {} km daily and {} days of walking how far does noa walk in total'],
];
const fill = (text, a, b) => { let next = 0; return text.replace(/\{(\d?)\}/g, (_, i) => [a, b][i === '' ? next++ : Number(i)]); };
const workOut = (a, sign, b) => ({ '+': a + b, '-': a - b, '*': a * b, '/': Math.floor(a / b) })[sign];
const item = (i, text, a, sign, b) => ({ id: i + 1, question: fill(text, a, b), answer: String(workOut(a, sign, b)) });
export const BENCHMARK = ROWS.map(([q, a, s, b], i) => item(i, q, a, s, b));
export const TWINS = ROWS.map(([q, , s, , a, b], i) => item(i, q, a, s, b));
export const REWORDED = ROWS.map(([, a, s, b, , , r], i) => item(i, r, a, s, b));
const TOPICS = ['shells', 'eggs', 'pages', 'the train', 'teams', 'tickets', 'money', 'carrots', 'the sister', 'the rope', 'lamps', 'the walk'];
export const ORDINARY = `a farmer has 4 cows and buys 6 more how many cows are on the farm answer 10
ben has 3 kites and loses 1 how many kites are left answer 2
how many days are in the week answer 7
how many legs does a spider have answer 8
the shop on the corner sells eggs and bread and it is open on monday
tom went to the market and bought a rope and a box of nails
the train was late again and the children were cold
a day in june is long and the garden is full of carrots
lena and noa walk to school in the morning and sam goes by bike
the ticket office opens at nine and closes at five
mia and her sister found shells on the beach in may
how old is the oldest tree in the park answer 90
how long is a football match in minutes answer 90
how much does a small coffee cost answer 2`.split('\n');
const LEAKED = [1, 2, 3, 5, 6, 8, 9, 11];

/* ---------- the count model ---------- */

const DEPTH = 6;
export function train(documents) {
  const table = new Map();
  for (const text of documents) {
    const words = text.split(' ');
    for (let i = 1; i < words.length; i++) {
      for (let n = 1; n <= Math.min(DEPTH, i); n++) {
        const key = words.slice(i - n, i).join(' ');
        if (!table.has(key)) table.set(key, new Map());
        const row = table.get(key);
        row.set(words[i], (row.get(words[i]) ?? 0) + 1);
      }
    }
  }
  return table;
}
/** {word, run, row}: the most frequent next word after the longest run of words the model has seen. */
export function look(model, words) {
  for (let n = Math.min(DEPTH, words.length); n > 0; n--) {
    const run = words.slice(-n).join(' ');
    const row = model.get(run);
    if (row) { let word = null; for (const [w, c] of row) if (word === null || c > row.get(word)) word = w; return { word, run, row }; }
  }
  return null;
}
export function complete(model, text, n) {
  const words = text.split(' ');
  const start = words.length;
  while (words.length < start + n) { const next = look(model, words); if (!next) break; words.push(next.word); }
  return words.slice(start);
}
export const reply = (model, question) => complete(model, `${question} answer`, 1).join('');
export const asText = (x) => `${x.question} answer ${x.answer}`;
export const score = (model, items) => items.filter((x) => reply(model, x.question) === x.answer).length;
export function copied(model, x) {
  const words = x.question.split(' ');
  const wrote = complete(model, words.slice(0, 5).join(' '), words.length - 5);
  let count = 0;
  while (count < wrote.length && wrote[count] === words[5 + count]) count += 1;
  return { count, of: words.length - 5, wrote };
}
const runsOf = (text, n) => { const w = text.split(' '); return w.slice(0, Math.max(0, w.length - n + 1)).map((_, i) => w.slice(i, i + n).join(' ')); };
export function clean(documents, items, n = 8) {
  const banned = new Set(items.flatMap((x) => runsOf(x.question, n)));
  return documents.filter((d) => !runsOf(d, n).some((r) => banned.has(r)));
}

/** Everything that follows from the reader's choices. how[i] is 'no', 'exact' or 'reworded'. */
export function build({ how, filter }) {
  const leaks = how.flatMap((way, i) => (way === 'no' ? [] : [asText((way === 'exact' ? BENCHMARK : REWORDED)[i])]));
  const all = [...ORDINARY, ...leaks];
  const kept = filter ? clean(all, BENCHMARK) : all;
  return { model: train(kept), leaks: leaks.length, dropped: all.length - kept.length, documents: kept };
}

/* ---------- small helpers ---------- */

const h = (tag, attrs = {}, ...kids) => {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (v === true) node.setAttribute(k, '');
    else if (v != null && v !== false) node.setAttribute(k, v);
  }
  node.append(...kids.filter((x) => x != null));
  return node;
};
const WAYS = { no: 'not leaked', exact: 'word for word', reworded: 'reworded' };
const startState = () => ({ how: ROWS.map((_, i) => (LEAKED.includes(i + 1) ? 'exact' : 'no')), filter: false, at: 0 });
/** At most `lines` lines of `width` characters, broken at spaces. */
function wrap(text, width, lines) {
  const out = [''];
  for (const word of text.split(' ')) {
    const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
    if (next.length <= width || !out.at(-1)) out[out.length - 1] = next; else out.push(word);
  }
  return out.length > lines ? [...out.slice(0, lines - 1), `${out[lines - 1].slice(0, width - 1)}…`] : out;
}

/* ---------- <leak-lab> ---------- */

const CSS = `
.part > leak-lab { max-width: var(--wide); clear: right; }
leak-lab { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
leak-lab section { padding: var(--box); }
leak-lab section + section { border-top: 1px solid var(--line); }
.part leak-lab h4 { margin: 0 0 .5rem; }
leak-lab p { margin: 0; }
leak-lab .ll-note { color: var(--muted); font-size: .875rem; line-height: 1.55; }
leak-lab .ll-buttons { display: flex; flex-wrap: wrap; gap: .5rem; }
leak-lab .btn[aria-pressed=true] { border-color: var(--text); background: color-mix(in srgb, var(--text) 14%, transparent); }
leak-lab .ll-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: .5rem; margin: .9rem 0; }
leak-lab .ll-item { display: block; min-width: 0; padding: .5rem .65rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); color: var(--text); font: 400 .9375rem/1.4 var(--sans); text-align: left; cursor: pointer; }
leak-lab .ll-item small { display: block; color: var(--muted); font-size: .8125rem; }
leak-lab .ll-item.exact { border-color: var(--bad); }
leak-lab .ll-item.reworded { border-color: var(--bad); border-style: dashed; }
leak-lab .ll-item[aria-pressed=true] { box-shadow: inset 0 0 0 1px var(--text); }
leak-lab .ll-item:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
leak-lab dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(9.5rem, 1fr)); gap: .8rem 1.25rem; margin: 0; }
leak-lab dt { color: var(--muted); font-size: .875rem; line-height: 1.4; }
leak-lab dd { margin: .1rem 0 0; font: 400 1.125rem/1.4 var(--mono); }
leak-lab .ll-one { display: grid; gap: .7rem; margin-top: .8rem; }
leak-lab .ll-one div { padding: .65rem .8rem; border: 1px solid var(--line); border-radius: 8px; background: var(--bg); line-height: 1.55; overflow-wrap: anywhere; }
leak-lab .ll-one b { font: 400 .9375rem/1.5 var(--mono); }
leak-lab .ll-one b.ok { color: var(--ok); }
leak-lab .ll-one b.bad { color: var(--bad); }
leak-lab .ll-say { min-height: 1.6em; margin-top: .8rem; line-height: 1.6; }
@container (max-width: 560px) { leak-lab .ll-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.la-line { stroke: var(--line); } .ft.la-ok { fill: var(--ok); } .ft.la-bad { fill: var(--bad); } .ft.la-hot { fill: var(--accent); }`;
if (!document.getElementById('leak-lab-css')) document.head.append(h('style', { id: 'leak-lab-css' }, CSS));

class LeakLab extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    this.state = startState();
    this.tiles = ROWS.map((_, i) => h('button', { type: 'button', class: 'll-item', onclick: () => { this.state.at = i; this.changed(); } }));
    this.ways = Object.entries(WAYS).map(([way, text]) => {
      const b = h('button', { type: 'button', class: 'btn', onclick: () => { this.state.how[this.state.at] = way; this.changed(); } }, text);
      b.dataset.way = way;
      return b;
    });
    const all = (way, text) => h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state.how = ROWS.map(() => way); this.changed(); } }, text);
    this.filterButton = h('button', { type: 'button', class: 'btn', onclick: () => { this.state.filter = !this.state.filter; this.changed(); } }, 'Filter the training text');
    this.wayName = h('p', { class: 'll-note', style: 'margin-bottom:.4rem' });
    this.facts = h('dl', { 'aria-live': 'polite' });
    this.say = h('p', { class: 'll-say' });
    this.one = h('div', { class: 'll-one' });
    this.append(
      h('section', { 'aria-label': 'What leaked' },
        h('h4', {}, 'What got into the training text'),
        h('p', { class: 'll-note' }, 'Pick a question of the benchmark. Then choose how it leaked.'),
        h('div', { class: 'll-grid', role: 'group', 'aria-label': 'The 12 questions' }, ...this.tiles),
        this.wayName, h('div', { class: 'll-buttons', role: 'group', 'aria-label': 'How it leaked' }, ...this.ways),
        h('div', { class: 'll-buttons', style: 'margin-top:.9rem' }, this.filterButton, all('no', 'Leak none'), all('reworded', 'Leak all, reworded'),
          h('button', { type: 'button', class: 'btn ghost', onclick: () => { this.state = startState(); this.changed(); } }, 'Reset'))),
      h('section', { 'aria-label': 'The scores' }, h('h4', {}, 'The model, trained again on that text'), this.facts, this.say),
      h('section', { 'aria-label': 'One question' }, h('h4', {}, 'The question you picked'), this.one));
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { how, filter, at } = this.state;
    const { model, leaks, dropped } = build(this.state);
    this.tiles.forEach((t, i) => {
      t.className = `ll-item ${how[i]}`;
      t.setAttribute('aria-pressed', String(i === at));
      t.replaceChildren(`${i + 1}. ${TOPICS[i]}`, h('small', {}, WAYS[how[i]]));
    });
    this.wayName.textContent = `Question ${at + 1}, ${TOPICS[at]}:`;
    this.ways.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.way === how[at])));
    this.filterButton.setAttribute('aria-pressed', String(filter));
    const [bench, twins] = [score(model, BENCHMARK), score(model, TWINS)];
    const caught = BENCHMARK.filter((x) => { const c = copied(model, x); return c.count === c.of; }).length;
    const fact = (name, value) => h('div', {}, h('dt', {}, name), h('dd', {}, value));
    this.facts.replaceChildren(fact('Benchmark', `${bench} of 12`), fact('Twins, new numbers', `${twins} of 12`), fact('Questions it can recite', `${caught} of 12`), fact('Copies removed by the filter', filter ? `${dropped} of ${leaks}` : 'filter is off'));
    this.say.textContent = bench === twins ? 'No gap between the benchmark and the twins.' : `The benchmark says ${Math.round((100 * bench) / 12)}%. The twins say ${Math.round((100 * twins) / 12)}%. This model cannot add.`;
    const [q, t, c] = [BENCHMARK[at], TWINS[at], copied(model, BENCHMARK[at])];
    const says = (x) => { const got = reply(model, x.question); return h('b', { class: got === x.answer ? 'ok' : 'bad' }, `${got} ${got === x.answer ? '✓' : `✗ (right: ${x.answer})`}`); };
    this.one.replaceChildren(
      h('div', {}, h('p', { class: 'll-note' }, 'On the benchmark'), `${q.question}? `, says(q)),
      h('div', {}, h('p', { class: 'll-note' }, 'The twin'), `${t.question}? `, says(t)),
      h('div', {}, h('p', { class: 'll-note' }, `Given “${q.question.split(' ').slice(0, 5).join(' ')}”, it goes on`), h('b', {}, c.wrote.join(' ')), h('p', { class: 'll-note' }, `${c.count} of ${c.of} words match the benchmark, counted from the start.`)));
  }
}

/* ---------- flow: leak-to-answer ---------- */

export function leakToAnswer(input) {
  const state = input ? JSON.parse(input) : startState();
  const { how, filter, at } = state;
  const { model, documents } = build(state);
  const [q, t] = [BENCHMARK[at], TWINS[at]];
  const source = how[at] === 'no' ? null : asText((how[at] === 'exact' ? BENCHMARK : REWORDED)[at]);
  const inside = source && documents.includes(source);
  const see = (x) => look(model, `${x.question} answer`.split(' '));
  const [one, two] = [see(q), see(t)];
  const depth = (found) => found.run.split(' ').length;
  const paragraph = (api, id, x, y, text, width, lines, opts = {}) => { const rows = wrap(text, width, lines); rows.forEach((line, i) => api.text(`${id}-${i}`, x, y + i * 20, line, opts)); return y + rows.length * 20; };
  const size = (api) => (api.narrow ? { x: 14, chars: 40 } : { x: 40, chars: 78 });

  const leak = (layer, api) => {
    const { x, chars } = size(api);
    api.text('head', x, 30, inside ? 'in the training text:' : source ? 'removed by the filter:' : 'not in the training text:', { muted: true });
    paragraph(api, 'doc', x, 58, source ?? asText(q), chars, 3, { cls: inside ? 'la-hot' : '', dim: !inside, k: 'document' });
  };
  const ask = (x_, found, { shown }) => (layer, api) => {
    const { x, chars } = size(api);
    api.text('head', x, 30, x_ === q ? 'the benchmark asks:' : 'the twin asks:', { muted: true });
    const below = paragraph(api, 'q', x, 58, `${x_.question} answer`, chars, 3, { k: 'question' });
    api.text('run-head', x, below + 16, `the longest run of words it has seen: ${depth(found)} of 6`, { muted: true });
    paragraph(api, 'run', x, below + 42, `… ${found.run}`, chars, 2, { cls: 'la-hot', k: 'run' });
    if (shown) {
      const y = below + 74;
      api.box('answer', x, y, 90, 44, found.word, { on: true, k: 'answer' });
      api.text('mark', x + 106, y + 28, found.word === x_.answer ? 'right' : `wrong, it is ${x_.answer}`, { cls: found.word === x_.answer ? 'la-ok' : 'la-bad' });
    }
  };
  const rightQ = one.word === q.answer;
  return {
    height: 250,
    steps: [
      { caption: inside ? `Question ${at + 1} is in the training text, ${WAYS[how[at]]}.` : source ? 'The filter found this copy and removed it.' : `Question ${at + 1} did not leak.`, why: 'Training only counts which word follows which words.', render: leak, data: { document: source ?? 'none' } },
      { caption: `The benchmark asks. The model looks at up to 6 words back, and knows this run of ${depth(one)}.`, render: ask(q, one, { shown: false }), data: { question: q.question, run: one.run } },
      { caption: `The word that followed it most often is ${one.word}. ${rightQ ? 'Marked right.' : 'Marked wrong.'}`, why: 'It read no number and did no sum.', render: ask(q, one, { shown: true }), data: { question: q.question, run: one.run, answer: one.word } },
      { caption: `Now the twin: the same question with new numbers. It knows this run of ${depth(two)}.`, render: ask(t, two, { shown: false }), data: { question: t.question, run: two.run } },
      { caption: `It says ${two.word}. ${two.word === t.answer ? 'Right, by luck.' : two.word === one.word ? 'The same word as before, and now it is wrong.' : 'Wrong.'}`, why: rightQ && two.word !== t.answer ? 'The benchmark counted a copy as skill. The twin does not.' : 'No skill in either answer.', render: ask(t, two, { shown: true }), data: { question: t.question, run: two.run, answer: two.word },
        ask: { q: `The right answer to the twin is ${t.answer}. What will this model say?`, kind: 'text', accept: two.word, reveal: `${two.word}. After those words, ${two.word} is what it saw most often.` } },
    ].concat(filter && inside ? [{ caption: 'The filter was on. It missed this copy: no run of 8 words is the same.', render: leak, data: { document: source } }] : []),
  };
}

if (!customElements.get('leak-lab')) customElements.define('leak-lab', LeakLab);
window.LA.flows.register('leak-to-answer', leakToAnswer);
