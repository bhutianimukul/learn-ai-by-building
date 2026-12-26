// "What is documented, inferred and not public": the <claim-desk> and the flow "claim-trace".
// SOURCES, CLAIMS and the label rules are copied from code/_lib/claim_desk.py. Change both.
// Nothing here is a model. Every label is computed from the sources that are ticked.

/* --- logic: compared with the Python --- */
const SOURCES = [
  { id: 'thinking-blocks', title: 'Anthropic docs, Thinking blocks', vendor: 'Anthropic', models: ['*'], topics: ['raw-thinking'], says: 'no', date: null, quote: 'A different model writes the summary, and the thinking model never receives it.' },
  { id: 'glossary', title: 'Anthropic docs, Glossary', vendor: 'Anthropic', models: ['*'], topics: ['temp-0-repeats'], says: 'no', date: null, quote: 'Even with temperature set to 0, the results will not be fully deterministic' },
  { id: 'openai-caching', title: 'OpenAI docs, Prompt caching', vendor: 'OpenAI', models: ['*'], topics: ['cache-holds-text'], says: 'no', date: null, quote: 'The prompt cache stores key-value (KV) tensors, not the tokens themselves.' },
  { id: 'fast-mode', title: 'Anthropic docs, Fast mode', vendor: 'Anthropic', models: ['*'], topics: ['fast-is-smaller'], says: 'no', date: null, quote: 'Fast mode runs the same model with a faster inference configuration.' },
  { id: 'privacy-center', title: 'Anthropic Privacy Center, model training', vendor: 'Anthropic', models: ['*'], topics: ['api-trains'], says: 'no', date: '2026-08-18', quote: 'By default, we will not use your inputs or outputs from our commercial products' },
  { id: 'gemini-report', title: 'Google, Gemini 2.5 report', vendor: 'Google', models: ['Gemini 2.5 Pro', 'Gemini 2.5 Flash'], topics: ['moe'], says: 'yes', date: '2025-12-19', quote: 'The Gemini 2.5 models are sparse mixture-of-experts (MoE)' },
  { id: 'gpt4-report', title: 'OpenAI, GPT-4 Technical Report', vendor: 'OpenAI', models: ['GPT-4'], topics: ['size', 'moe'], says: 'declines', date: '2024-03-04', quote: 'this report contains no further details about the architecture (including model size)' },
  { id: 'opus-card', title: 'Anthropic, Opus 5.6 and Sonnet 5.6 system card', vendor: 'Anthropic', models: ['Claude Opus 5.6', 'Claude Sonnet 5.6'], topics: ['size', 'moe'], says: 'silent', date: '2026-12-21', quote: '' },
  { id: 'token-counting', title: 'Anthropic docs, Token counting', vendor: 'Anthropic', models: ['Claude Opus 4.7'], topics: ['more-tokens'], says: 'yes', date: null, quote: 'The same input text produces approximately 30 percent more tokens than on earlier models.' },
  { id: 'models-old', title: 'Anthropic docs, Models overview, Opus 4.6 and 4.7 rows', vendor: 'Anthropic', models: ['Claude Opus 4.7'], topics: ['same-price'], says: 'yes', date: null, quote: '$5 / MTok' },
  { id: 'models-new', title: 'Anthropic docs, Models overview, latest models', vendor: 'Anthropic', models: ['Claude Opus 5.6'], topics: ['output-5x'], says: 'yes', date: null, quote: '$4 / input MTok, $20 / output MTok' },
  { id: 'thinking-page', title: 'Anthropic docs, Thinking', vendor: 'Anthropic', models: ['*'], topics: ['one-at-a-time'], says: 'yes', date: null, quote: 'Claude writes a response one token at a time' },
];
const CLAIMS = [
  { id: 'raw-thinking', vendor: 'Anthropic', model: 'Claude Opus 5.6', topic: 'raw-thinking', premises: [], text: "The thinking text the API shows is the model's raw thinking." },
  { id: 'temp-0', vendor: 'Anthropic', model: 'any Claude', topic: 'temp-0-repeats', premises: [], text: 'At temperature 0 the same request always gives the same answer.' },
  { id: 'cache-text', vendor: 'OpenAI', model: 'any GPT', topic: 'cache-holds-text', premises: [], text: "The prompt cache keeps a copy of your prompt's text." },
  { id: 'fast-smaller', vendor: 'Anthropic', model: 'Claude Opus 5.6', topic: 'fast-is-smaller', premises: [], text: 'Fast mode quietly gives you a smaller model.' },
  { id: 'api-trains', vendor: 'Anthropic', model: 'any Claude', topic: 'api-trains', premises: [], text: 'What you send through the API trains the next model by default.' },
  { id: 'gemini-moe', vendor: 'Google', model: 'Gemini 2.5 Pro', topic: 'moe', premises: [], text: 'Gemini 2.5 Pro is a mixture of experts.' },
  { id: 'claude-moe', vendor: 'Anthropic', model: 'Claude Opus 5.6', topic: 'moe', premises: [], text: 'Claude Opus 5.6 is a mixture of experts.' },
  { id: 'claude-size', vendor: 'Anthropic', model: 'Claude Opus 5.6', topic: 'size', premises: [], text: 'Claude Opus 5.6 has trillions of parameters.' },
  { id: 'tokenizer-bill', vendor: 'Anthropic', model: 'Claude Opus 4.7', topic: 'tokenizer-bill', premises: ['more-tokens', 'same-price'], text: 'Moving from Opus 4.6 to 4.7 raised the bill for sending the same text.' },
  { id: 'output-reason', vendor: 'Anthropic', model: 'Claude Opus 5.6', topic: 'output-reason', premises: ['output-5x', 'one-at-a-time'], text: 'Output costs five times input because writing goes one token at a time.' },
];

const covers = (s, c, topic = c.topic) => s.vendor === c.vendor && (s.models.includes('*') || s.models.includes(c.model)) && s.topics.includes(topic);

/** [label, what the maker says] for one topic. */
function finding(claim, sources, topic = claim.topic) {
  const said = sources.filter((s) => covers(s, claim, topic)).map((s) => s.says);
  if (said.includes('yes') && said.includes('no')) return ['documented', 'conflict'];
  for (const word of ['yes', 'no']) if (said.includes(word)) return ['documented', word];
  return [said.length ? 'not public' : 'not checked', null];
}

/** finding(), plus inference: every premise must itself be documented. */
function labelOf(claim, sources) {
  const found = finding(claim, sources);
  if (found[0] === 'documented' || !claim.premises.length) return found;
  return claim.premises.every((p) => finding(claim, sources, p).join() === 'documented,yes') ? ['inferred', null] : found;
}
/* --- end of logic --- */

const topicsOf = (c) => [c.topic, ...c.premises];
const related = (c) => SOURCES.filter((s) => topicsOf(c).some((t) => s.topics.includes(t)));
const inScope = (s, c) => topicsOf(c).some((t) => covers(s, c, t));
const about = (s) => (s.models.includes('*') ? `all ${s.vendor} models` : s.models.join(', '));
const SAYS = { yes: 'says yes', no: 'says no', declines: 'declines to say', silent: 'searched: nothing there' };
const MEANS = {
  'documented,yes': 'Documented, and true: the maker says so.',
  'documented,no': 'Documented, and false: the maker says the opposite.',
  'documented,conflict': 'Documented, but the pages disagree.',
  'inferred,': 'Inferred: the maker does not say it. Each fact it rests on is documented.',
  'not public,': 'Not public: we looked where the maker would say it, and it is not there.',
  'not checked,': 'Not checked: no ticked source is about this maker, this model and this topic. That is a to-do, not a finding.',
};
const meaning = (found) => MEANS[`${found[0]},${found[1] ?? ''}`];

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

const CSS = `
claim-desk { display: block; scroll-margin-top: 7rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
claim-desk section { padding: var(--box); }
claim-desk section + section { border-top: 1px solid var(--line); }
claim-desk p { margin: 0; }
claim-desk label.cd-pick { display: block; margin-bottom: .35rem; color: var(--muted); font-size: .875rem; }
claim-desk select { width: 100%; min-height: 2.75rem; }
claim-desk .cd-who { margin-top: .6rem; color: var(--muted); font-size: .875rem; line-height: 1.5; }
claim-desk .cd-buttons { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: 1rem; }
claim-desk .btn[aria-pressed=true] { border-color: var(--text); }
claim-desk .cd-label { font-weight: 600; line-height: 1.5; }
claim-desk .cd-guess { margin-top: .3rem; color: var(--muted); font-size: .9375rem; }
claim-desk .cd-list { margin: 1rem 0 0; padding: 0; list-style: none; }
claim-desk .cd-list li { margin: 0; padding: .75rem 0; border-top: 1px solid var(--line); }
claim-desk .cd-list label { display: flex; gap: .65rem; align-items: flex-start; min-height: 1.75rem; line-height: 1.5; }
claim-desk .cd-list input { flex: none; width: 1.15rem; height: 1.15rem; margin-top: .2rem; }
claim-desk .cd-more { margin: .25rem 0 0 1.8rem; font-size: .9375rem; line-height: 1.55; overflow-wrap: anywhere; }
claim-desk .cd-more.soft { color: var(--muted); }`;
if (!document.getElementById('claim-desk-css')) document.head.append(h('style', { id: 'claim-desk-css' }, CSS));

const GUESSES = ['documented', 'inferred', 'not public'];

class ClaimDesk extends HTMLElement {
  connectedCallback() {
    if (this.state) return;
    // The flow follows this element's own events, not those of the fields inside it.
    for (const type of ['input', 'change']) this.addEventListener(type, (e) => { if (e.target !== this) e.stopPropagation(); });
    this.state = { claim: CLAIMS[0].id, off: [], guess: null };
    const uid = `cd-${Math.random().toString(36).slice(2, 8)}`;
    const select = h('select', { id: uid, onchange: () => { this.state = { claim: select.value, off: [], guess: null }; this.rows(); this.changed(); } },
      ...CLAIMS.map((c, i) => h('option', { value: c.id }, `${i + 1}. ${c.text}`)));
    this.ui = {
      who: h('p', { class: 'cd-who' }),
      buttons: GUESSES.map((g) => h('button', { type: 'button', class: 'btn', onclick: () => { this.state.guess = g; this.changed(); } }, g[0].toUpperCase() + g.slice(1))),
      label: h('p', { class: 'cd-label', role: 'status' }),
      guess: h('p', { class: 'cd-guess' }),
      list: h('ul', { class: 'cd-list' }),
    };
    this.ui.after = h('section', { 'aria-label': 'The evidence' }, this.ui.label, this.ui.guess, this.ui.list);
    this.append(
      h('section', { 'aria-label': 'The claim' },
        h('label', { class: 'cd-pick', for: uid }, 'The claim'), select, this.ui.who,
        h('div', { class: 'cd-buttons', role: 'group', 'aria-label': 'Your label' }, ...this.ui.buttons)),
      this.ui.after);
    this.rows();
    this.draw();
  }

  get value() { return this.state ? JSON.stringify(this.state) : undefined; }
  get claim() { return CLAIMS.find((c) => c.id === this.state.claim); }

  rows() {
    const c = this.claim;
    this.ui.list.replaceChildren(...related(c).map((s) => {
      const box = h('input', { type: 'checkbox', onchange: () => {
        this.state.off = box.checked ? this.state.off.filter((id) => id !== s.id) : [...this.state.off, s.id];
        this.changed();
      } });
      box.checked = true;
      return h('li', {},
        h('label', {}, box, h('span', {}, s.title)),
        h('p', { class: 'cd-more' }, s.quote ? `“${s.quote}”` : 'We searched its text for the size and the design of the model and found nothing.'),
        h('p', { class: 'cd-more soft' }, `About ${about(s)}. ${s.date ? `Dated ${s.date}` : 'Living page, no date'}, opened 2026-12-26.${inScope(s, c) ? '' : ' Not about this maker and this model, so it cannot settle this claim.'}`));
    }));
  }

  changed() {
    this.draw();
    this.dispatchEvent(new Event('input', { bubbles: true }));
  }

  draw() {
    const { ui, state, claim } = this;
    ui.who.textContent = `About ${claim.vendor}, ${claim.model}. Pick a label before you see the evidence.`;
    ui.buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(state.guess === GUESSES[i])));
    ui.after.hidden = !state.guess;
    if (!state.guess) { ui.label.textContent = ''; return; }
    const found = labelOf(claim, SOURCES.filter((s) => !state.off.includes(s.id)));
    ui.label.textContent = meaning(found);
    ui.guess.textContent = `You said: ${state.guess}. Untick a source to see what the label rests on.`;
  }
}

/* ---------- flow: claim-trace ---------- */

function claimTrace(input) {
  const state = input ? JSON.parse(input) : null;
  if (!state?.guess) throw Object.assign(new Error('Pick a label above first.'), { notReady: true });
  const claim = CLAIMS.find((c) => c.id === state.claim);
  const used = related(claim).filter((s) => !state.off.includes(s.id));
  const good = used.filter((s) => inScope(s, claim));
  const found = labelOf(claim, used);
  const short = (s, n) => { const t = s.title.split(', ').slice(1).join(', '); return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t; };

  const draw = ({ sources = [], scoped = false, says = false, result = false }) => (layer, api) => {
    const n = Math.max(sources.length, 1);
    const mid = api.narrow ? 0 : 20 + (n * 74 - 18) / 2;
    if (api.narrow) api.box('claim', 20, 10, 320, 56, claim.model, { sub: claim.topic, on: true, k: 'claim' });
    else api.box('claim', 10, mid - 28, 170, 56, claim.model, { sub: claim.topic, on: true, k: 'claim' });
    sources.forEach((s, i) => {
      const fits = inScope(s, claim);
      const [x, y, w] = api.narrow ? [20, 104 + i * 74, 320] : [250, 20 + i * 74, 240];
      const sub = says && fits ? SAYS[s.says] : about(s).length > 30 ? `${about(s).slice(0, 29)}…` : about(s);
      api.box(`s-${s.id}`, x, y, w, 56, short(s, 28), { sub, dim: scoped && !fits, on: scoped && fits, k: 'sources' });
      if (!api.narrow) api.arrow(`a-${s.id}`, 184, mid, 246, y + 28, { dim: scoped && !fits });
    });
    if (!sources.length) api.text('none', api.narrow ? 180 : 370, api.narrow ? 134 : mid + 5, 'no source is ticked', { anchor: 'middle', muted: true });
    if (result) {
      if (api.narrow) api.box('label', 20, 118 + n * 74, 320, 52, found[0], { on: true, k: 'label' });
      else {
        api.arrow('to-label', 496, mid, 556, mid, { on: true });
        api.box('label', 560, mid - 28, 150, 56, found[0], { on: true, k: 'label' });
      }
    }
  };
  const list = (rows) => rows.map((s) => ({ title: s.title, about: about(s), says: SAYS[s.says], quote: s.quote }));
  const plain = (rows) => rows.map((s) => ({ title: s.title, about: about(s) }));

  return {
    height: 200,
    steps: [
      { caption: 'A claim is about one maker, one model and one topic.', why: claim.text, render: draw({}), data: { claim } },
      { caption: used.length === 1 ? '1 ticked source is about the topic.' : `${used.length} ticked sources are about the topic.`,
        why: claim.premises.length ? 'The maker does not state this claim. These pages state the facts it rests on.' : 'The maker and the model are not compared yet.',
        render: draw({ sources: used }), data: { claim, sources: plain(used) } },
      { caption: 'Keep those about this maker and this model.', why: used.length > good.length ? 'The dimmed ones are about somebody else.' : '',
        render: draw({ sources: used, scoped: true }), data: { claim, sources: plain(good) },
        ask: { q: 'How many of these sources are about this maker and this model?', kind: 'number', accept: good.length, reveal: `${good.length} of ${used.length}.` } },
      { caption: good.length ? 'Read what the kept ones say.' : 'Nothing is left to read.', render: draw({ sources: used, scoped: true, says: true }), data: { claim, sources: list(good) } },
      { caption: meaning(found), render: draw({ sources: used, scoped: true, says: true, result: true }), data: { claim, sources: list(good), label: found[0] },
        ask: { q: 'Which label follows?', choices: ['documented', 'inferred', 'not public', 'not checked'], accept: found[0], reveal: meaning(found) } },
    ],
  };
}

if (!customElements.get('claim-desk')) customElements.define('claim-desk', ClaimDesk);
window.LA.flows.register('claim-trace', claimTrace);
