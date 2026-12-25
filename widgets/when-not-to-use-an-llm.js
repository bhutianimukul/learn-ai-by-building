// "When a problem does not need an LLM": the <three-ways> bench and the flow "commit-layers".
// The data, the trained classifier and the scores come from code/_lib/commit_notes.py, run in the page's Python.
// To follow every keystroke, four small functions are repeated here in JavaScript. They use the model that Python
// trained, and the bench refuses to start unless they agree with Python on all 40 test subjects.
import { getLA } from '../js/py/client.js';
import { localModel } from '../js/local-model.js';

const EXAMPLES = [
  ['With prefix', 'fix(cart): crash when coupon is empty (PAY-1432)'],
  ['No prefix', 'checkout no longer charges twice on retry'],
  ['Trap', 'add missing null check in refund handler'],
  ['Not a ticket here', 'npe in cart svc when coupon is null'],
  ['Looks like a ticket', 'fix: decode UTF-8 names in shipping label'],
  ['Fits no label', 'rotate leaked api key'],
];
const START_THRESHOLD = 0.6;
const LIVE = 'small model, live';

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

/* ---------- Python: the lesson's own functions ---------- */

const MARK = '\u001eBENCH';
// PREFIX, TICKET, parse, train, classify and route are the ones in code/8-building/when-not-to-use-an-llm.py.
const HARNESS = String.raw`
import json as _json, re, time as _time

PREFIX = re.compile(r"^(fix|feat|docs|chore)(\([^)]*\))?!?: ")
TICKET = re.compile(r"\b[A-Z]{2,5}-\d+\b")

def parse(subject):
    m = PREFIX.match(subject)
    t = TICKET.search(subject)
    return {"label": m.group(1) if m else None, "ticket": t.group(0) if t else None}

def train(lines):
    counts = {label: {} for label in LABELS}
    totals = {label: 0 for label in LABELS}
    for text, label in lines:
        totals[label] += 1
        for w in words(text):
            counts[label][w] = counts[label].get(w, 0) + 1
    vocab = {w for seen in counts.values() for w in seen}
    return {"counts": counts, "totals": totals, "vocab": vocab}

def classify(model, text):
    shares = probabilities(model, text)
    label = max(shares, key=shares.get)
    return label, shares[label]

def route(subject, model, threshold=0.6):
    parsed = parse(subject)
    if parsed["label"]:
        return {"label": parsed["label"], "by": "rule", "ticket": parsed["ticket"]}
    label, share = classify(model, subject)
    if share >= threshold:
        return {"label": label, "by": "classifier", "ticket": parsed["ticket"]}
    return {"label": None, "by": "llm", "ticket": parsed["ticket"]}

_model = train(TRAIN)

def _ms(fn):
    start = _time.perf_counter()
    for _ in range(PASSES):
        for ex in TEST:
            fn(ex["text"])
    return (_time.perf_counter() - start) / PASSES * 1000

_results = []
for _ex in TEST:
    _label, _share = classify(_model, _ex["text"])
    _results.append({**_ex, "rule": parse(_ex["text"]), "keyword": keyword_label(_ex["text"]),
                     "top": {"label": _label, "share": _share}, "shares": probabilities(_model, _ex["text"]),
                     "by": route(_ex["text"], _model, THRESHOLD)["by"]})

print("\x1eBENCH" + _json.dumps({
    "labels": LABELS, "sections": SECTION, "keywords": KEYWORDS, "trained_on": len(TRAIN),
    "model": {**_model, "vocab": sorted(_model["vocab"])}, "results": _results,
    "ms": None if not PASSES else {
        "rule": _ms(parse), "keyword": _ms(keyword_label),
        "classifier": _ms(lambda s: classify(_model, s)), "layers": _ms(lambda s: route(s, _model, THRESHOLD))},
}))
`;
const PASSES = 10; // the 40 subjects are timed this many times, and the mean is shown

let library;
function loadLibrary() {
  library ??= (async () => {
    const r = await fetch(new URL('../code/_lib/commit_notes.py', import.meta.url), { cache: 'no-cache' });
    if (!r.ok) throw new Error('The supplied code commit_notes.py could not be loaded.');
    return { label: 'supplied commit_notes.py', code: await r.text() };
  })();
  library.catch(() => { library = null; });
  return library;
}

async function runPython({ passes, threshold }, onStatus) {
  const [LA, lib] = await Promise.all([getLA(), loadLibrary()]);
  const result = await LA.py.run(HARNESS, {
    setup: [lib, { label: 'settings', code: `PASSES = ${passes}\nTHRESHOLD = ${threshold}` }],
    onStatus,
  });
  if (result.stopped) throw new Error('Python was stopped before it finished.');
  const json = result.stdout.split(MARK)[1];
  if (!json) throw new Error(result.error?.message || 'Python gave no answer.');
  return JSON.parse(json);
}

/* ---------- the same four functions, for the text box ---------- */

const PREFIX = /^(fix|feat|docs|chore)(\([^)]*\))?!?: /;
// Python's \b and \d know every alphabet. JavaScript's do not, so they are spelled out.
const TICKET = /(?<![\p{L}\p{N}_])[A-Z]{2,5}-\p{Nd}+(?![\p{L}\p{N}_])/u;
const words = (text) => text.replace(new RegExp(TICKET, 'gu'), ' ').toLowerCase().match(/[a-z]+/g) ?? [];

function parse(subject) {
  const m = PREFIX.exec(subject);
  const t = TICKET.exec(subject);
  return { label: m?.[1] ?? null, ticket: t?.[0] ?? null, prefixText: m?.[0] ?? '', ticketAt: t?.index ?? -1 };
}
const keywordLabel = (text, keywords) => {
  const seen = new Set(words(text));
  return Object.keys(keywords).find((label) => keywords[label].some((w) => seen.has(w))) ?? null;
};
/** model: what Python's train() returned, with vocab as a Set and the words under each label counted once in `sizes`. */
function probabilities(model, text) {
  const lines = Object.values(model.totals).reduce((a, b) => a + b, 0);
  const known = words(text).filter((w) => model.vocab.has(w));
  const scores = Object.entries(model.counts).map(([label, seen]) => [label, known.reduce(
    (sum, w) => sum + Math.log(((Object.hasOwn(seen, w) ? seen[w] : 0) + 1) / (model.sizes[label] + model.vocab.size)),
    Math.log(model.totals[label] / lines))]);
  const top = Math.max(...scores.map(([, s]) => s));
  const weights = scores.map(([label, s]) => [label, Math.exp(s - top)]);
  const whole = weights.reduce((sum, [, w]) => sum + w, 0);
  return Object.fromEntries(weights.map(([label, w]) => [label, w / whole]));
}
const best = (shares) => Object.entries(shares).reduce((a, [label, share]) => (!a || share > a.share ? { label, share } : a), null);

let trained = null; // set once Python has answered and the two versions agree
function accept(from) {
  const model = { ...from.model, vocab: new Set(from.model.vocab) };
  model.sizes = Object.fromEntries(Object.entries(model.counts).map(([label, seen]) => [label, Object.values(seen).reduce((a, b) => a + b, 0)]));
  const wrong = from.results.filter((r) => {
    const p = parse(r.text);
    const shares = probabilities(model, r.text);
    return p.label !== r.rule.label || p.ticket !== r.rule.ticket || keywordLabel(r.text, from.keywords) !== r.keyword
      || best(shares).label !== r.top.label || from.labels.some((l) => Math.abs(shares[l] - r.shares[l]) > 1e-6);
  });
  console.assert(!wrong.length, 'three-ways: JavaScript and Python disagree on', wrong.map((r) => r.text));
  if (wrong.length) throw new Error(`This page's copy of the classifier disagrees with the lesson's Python on ${wrong.length} of ${from.results.length} subjects.`);
  trained = { ...from, model };
}

/** A share with 2 decimals, or more when 2 would put it on the wrong side of the threshold. */
function shareText(share, threshold) {
  for (let d = 2; d < 8; d++) {
    const s = share.toFixed(d);
    if (threshold == null || (Number(s) >= threshold) === (share >= threshold)) return s;
  }
  return String(share);
}

/* ---------- the small language model ---------- */

const FEW_SHOT = (subject) => `Label each commit as Bugfix, Feature, Documentation or Maintenance.

Commit: fix crash when cart is empty
Type: Bugfix

Commit: add apple pay to checkout
Type: Feature

Commit: update readme with setup steps
Type: Documentation

Commit: bump stripe sdk to 14.2
Type: Maintenance

Commit: ${subject}
Type:`;
const TYPE_WORDS = { fix: ' Bugfix', feat: ' Feature', docs: ' Documentation', chore: ' Maintenance' };
const TICKET_PROMPT = 'Which ticket id is in this commit message? Reply with the ticket id only, or none.\nCommit message: ';
const SENTENCE_PROMPT = 'Rewrite this commit message as one short sentence for a customer, for the release notes. Reply with the sentence only.\nCommit message: ';

let typeIds;
async function smallLabel(subject) {
  typeIds ??= await Promise.all(Object.entries(TYPE_WORDS).map(async ([label, w]) => [label, (await localModel.tokenize('chat', w)).ids[0]]));
  const { logits } = await localModel.next('chat', FEW_SHOT(subject), { topN: 1 });
  return typeIds.reduce((a, b) => (logits[b[1]] > logits[a[1]] ? b : a))[0];
}
async function smallWrites(prompt, maxNewTokens, signal) {
  const text = await localModel.chatText('chat', [{ role: 'user', content: prompt }]);
  const out = await localModel.generate('chat', text, { maxNewTokens, temperature: 0, signal });
  return out.text.slice(text.length).split('<|im_end|>')[0].trim();
}

/* ---------- <three-ways> ---------- */

const CSS = `
.part > three-ways { max-width: var(--wide); clear: right; }
three-ways { display: block; scroll-margin-top: 5rem; margin: 0 0 1.75rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); container-type: inline-size; }
three-ways :is(p, table, dl, dd) { margin: 0; }
three-ways .tw-box { padding: var(--box); }
three-ways .tw-box + .tw-box { border-top: 1px solid var(--line); }
three-ways .tw-wait { min-height: 11rem; }
three-ways label { display: block; margin-bottom: .35rem; color: var(--muted); font-size: .875rem; }
three-ways input[type=text] { width: 100%; font-family: var(--mono); }
three-ways input[type=range] { width: 100%; max-width: 26rem; height: 2rem; margin: 0; }
three-ways .tw-row { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem; margin-top: .75rem; }
three-ways .tw-row .btn { font-size: .875rem; }
three-ways .btn[aria-pressed=true] { border-color: var(--text); }
three-ways .tw-panels { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
three-ways .tw-panel { padding: var(--box); }
three-ways .tw-panel + .tw-panel { border-left: 1px solid var(--line); }
three-ways .tw-panel h4 { margin: 0 0 .3rem; font-size: 1.0625rem; }
three-ways .tw-note { color: var(--muted); font-size: .875rem; line-height: 1.5; }
three-ways .tw-note + .tw-out, three-ways .tw-out + .tw-note { margin-top: .9rem; }
three-ways .tw-out { font-size: .9375rem; line-height: 1.5; }
three-ways .tw-out > * + * { margin-top: .6rem; }
three-ways dt { color: var(--muted); font-size: .8125rem; }
three-ways dd { overflow-wrap: anywhere; }
three-ways .tw-raw { white-space: pre-wrap; }
three-ways .tw-read { font: .875rem/1.7 var(--mono); overflow-wrap: anywhere; }
three-ways .tw-read u { text-decoration: underline 2px var(--accent); text-underline-offset: .25em; }
three-ways .tw-bar { display: grid; grid-template-columns: 3rem minmax(0, 1fr) 2.75rem; gap: .5rem; align-items: center; font-variant-numeric: tabular-nums; }
three-ways .tw-bar + .tw-bar { margin-top: .3rem; }
three-ways .tw-track { height: .6rem; border-radius: 3px; background: #2b2b2e; overflow: hidden; }
three-ways .tw-track i { display: block; height: 100%; background: #6f6d66; }
three-ways .tw-top .tw-track i { background: var(--accent); }
three-ways .tw-bar span:last-child { text-align: right; }
three-ways output { color: var(--text); font-variant-numeric: tabular-nums; }
three-ways .tw-scroll { margin-top: 1rem; overflow-x: auto; }
three-ways .tw-scroll table { min-width: 46rem; }
three-ways .tw-scroll :is(th, td) { padding: .5rem 1rem .5rem 0; text-align: left; vertical-align: top; }
three-ways .tw-scroll tbody th { color: var(--text); font-weight: 500; }
three-ways .tw-scroll + .tw-note { margin-top: .6rem; }
three-ways .tw-bad { color: var(--bad); }
three-ways :is(.tw-note, .tw-row):empty { display: none; }
@container (max-width: 760px) {
  three-ways .tw-panels { grid-template-columns: minmax(0, 1fr); }
  three-ways .tw-panel + .tw-panel { border-left: 0; border-top: 1px solid var(--line); }
}
.cl-track { fill: #2b2b2e; } .cl-bar { fill: #6f6d66; } .cl-bar.top { fill: var(--accent); }
.cl-limit { stroke: var(--text); stroke-width: 1.5; stroke-dasharray: 3 2; }
.cl-dot { fill: var(--accent); stroke: var(--bg); stroke-width: 2; }
.ft .cl-hit { fill: var(--accent); text-decoration: underline; }
.ft.cl-pre { white-space: pre; }`;
if (!document.getElementById('three-ways-css')) document.head.append(h('style', { id: 'three-ways-css' }, CSS));

class ThreeWays extends HTMLElement {
  connectedCallback() {
    if (this.body) return;
    this.uid = `tw-${Math.random().toString(36).slice(2, 8)}`;
    this.threshold = START_THRESHOLD;
    this.lm = null; // the small model's answers for the subject in the box
    this.status = h('p', { class: 'tw-note', role: 'status' });
    this.body = h('div');
    this.append(this.body);
    this.waiting('The classifier is trained when you reach this box.');
    this.io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { this.io.disconnect(); this.start(); } }, { rootMargin: '400px' });
    this.io.observe(this);
  }

  disconnectedCallback() {
    queueMicrotask(() => {
      if (this.isConnected) return;
      this.io?.disconnect();
      clearTimeout(this.timer);
      this.job?.abort();
      this.allJob?.abort();
    });
  }

  waiting(text, again) {
    this.status.textContent = text;
    this.body.replaceChildren(h('section', { class: 'tw-box tw-wait', 'aria-label': 'Three ways' }, this.status,
      again ? h('p', { class: 'tw-row' }, h('button', { type: 'button', class: 'btn', onclick: () => this.start() }, 'Try again')) : null));
  }

  async start() {
    this.failed = false;
    this.waiting('Training the classifier on 200 labelled subjects…');
    try {
      accept(await runPython({ passes: 0, threshold: this.threshold }, (s) => {
        this.status.textContent = s.startsWith('Waiting') ? s : `Training the classifier on 200 labelled subjects…${s === 'Running…' ? '' : ' Python is starting. The first time takes a few seconds.'}`;
      }));
    } catch (e) {
      this.failed = true;
      this.waiting(`The classifier could not be trained. ${e.message}`, true);
      this.announce();
      return;
    }
    this.build();
    this.announce();
  }

  /** Feeds the flow without ticking Play, because the reader did nothing. */
  announce() { this.dispatchEvent(new CustomEvent('flow:input', { detail: this.value })); }
  emit() { this.dispatchEvent(new Event('input', { bubbles: true })); }

  get subject() { return this.box?.value.trim() ?? ''; }

  get value() {
    if (this.failed) return JSON.stringify({ failed: true });
    if (!this.box) return JSON.stringify({ starting: true });
    const { subject, threshold, lm } = this;
    const { label, ticket } = parse(subject);
    const shares = probabilities(trained.model, subject);
    return JSON.stringify({
      subject, rule: { label, ticket }, keyword: keywordLabel(subject, trained.keywords), shares, top: best(shares),
      unknown: this.unknown(subject), threshold, lm,
    });
  }

  unknown(subject) { return [...new Set(words(subject).filter((w) => !trained.model.vocab.has(w)))]; }

  /* ----- building ----- */

  build() {
    const id = (name) => `${this.uid}-${name}`;
    const panel = (title, what, ...rest) => h('section', { class: 'tw-panel', 'aria-label': title }, h('h4', {}, title), h('p', { class: 'tw-note' }, what), ...rest);

    this.box = h('input', { type: 'text', id: id('subject'), value: EXAMPLES[0][1], maxlength: 120, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false',
      oninput: () => this.changed() });
    this.examples = EXAMPLES.map(([name, text]) => h('button', { type: 'button', class: 'btn', onclick: () => {
      this.box.value = text;
      this.changed();
      this.emit();
    } }, name));

    this.rules = h('div', { class: 'tw-out' });
    this.classifier = h('div', { class: 'tw-out' });
    this.small = h('div', { class: 'tw-out', tabindex: '-1' });
    this.smallStatus = h('p', { class: 'tw-note', role: 'status' });

    this.cut = h('output', { for: id('cut') });
    this.slider = h('input', { type: 'range', id: id('cut'), min: 0.25, max: 0.95, step: 0.05, value: this.threshold, oninput: () => {
      this.threshold = Number(this.slider.value);
      this.draw();
    } });
    this.allButton = h('button', { type: 'button', class: 'btn', onclick: () => this.runAll() }, 'Run all 40');
    this.stopButton = h('button', { type: 'button', class: 'btn', hidden: true, onclick: () => this.allJob?.abort() }, 'Stop');
    this.allStatus = h('span', { class: 'tw-note', role: 'status' });
    this.table = h('div', {});

    this.body.replaceChildren(
      h('section', { class: 'tw-box', 'aria-label': 'Commit subject' },
        h('label', { for: id('subject') }, 'Commit subject'), this.box, h('div', { class: 'tw-row', role: 'group', 'aria-label': 'Examples' }, ...this.examples)),
      h('div', { class: 'tw-box tw-panels', style: 'padding: 0' },
        panel('Rules', 'Two regular expressions. Not a model.', this.rules),
        panel('Classifier', `Naive Bayes, trained in this page on ${trained.trained_on} labelled subjects. Not a language model.`, this.classifier),
        panel('Language model', 'Optional. SmolLM2 135M Instruct, a very small language model, runs in your browser. What it gets wrong says little about Claude or GPT. No hosted model is called from this box.', this.small, this.smallStatus)),
      h('section', { class: 'tw-box', 'aria-label': 'All 40 test subjects' },
        h('label', { for: id('cut') }, 'Threshold: the classifier’s answer is kept from a share of ', this.cut), this.slider,
        h('div', { class: 'tw-row' }, this.allButton, this.stopButton, this.allStatus), this.table));
    this.draw();
  }

  changed() {
    this.lm = null;
    this.draw();
    this.askSmall();
  }

  /* ----- drawing ----- */

  draw() {
    const { subject } = this;
    this.cut.textContent = this.threshold.toFixed(2);
    this.slider.setAttribute('aria-valuetext', this.threshold.toFixed(2));
    this.examples.forEach((b, i) => b.setAttribute('aria-pressed', String(EXAMPLES[i][1] === subject)));
    const pair = (name, ...value) => h('div', {}, h('dt', {}, name), h('dd', {}, ...value));
    if (!subject) {
      const empty = () => h('p', { class: 'tw-note' }, 'Type a commit subject first.');
      this.rules.replaceChildren(empty());
      this.classifier.replaceChildren(empty());
    } else {
      const { sections, labels } = trained;
      const p = parse(subject);
      const keyword = keywordLabel(subject, trained.keywords);
      this.rules.replaceChildren(
        h('p', { class: 'tw-read' }, ...pieces(subject).map(([text, hit]) => (hit ? h('u', {}, text) : text))),
        h('dl', { class: 'tw-out' },
          pair('section:', p.label ? `${p.label} (${sections[p.label]})` : 'no answer (no prefix)'),
          pair('ticket:', p.ticket ?? 'none')),
        h('p', { class: 'tw-note' }, `keyword rules would say: ${keyword ?? 'nothing'}`));

      const shares = probabilities(trained.model, subject);
      const top = best(shares);
      const known = words(subject).some((w) => trained.model.vocab.has(w));
      const kept = top.share >= this.threshold;
      this.classifier.replaceChildren(
        h('div', {}, ...labels.map((label) => h('div', { class: `tw-bar${label === top.label ? ' tw-top' : ''}` },
          h('span', {}, label), h('span', { class: 'tw-track' }, h('i', { style: `width: ${(shares[label] * 100).toFixed(2)}%` })),
          h('span', {}, label === top.label ? shareText(shares[label], this.threshold) : shares[label].toFixed(2))))),
        h('p', {}, `threshold ${this.threshold}: ${kept ? 'kept' : 'passed on'}`),
        p.label ? h('p', { class: 'tw-note' }, 'This subject has a prefix, so in the layers the rule answers first.') : '',
        h('p', { class: 'tw-note' }, known ? `words it has never seen: ${this.unknown(subject).join(', ') || 'none'}`
          : 'No known word: all four labels tie at 0.25, and the first one is shown.'));
    }
    this.drawSmall();
    this.drawTable();
  }

  drawSmall() {
    if (!localModel.isReady('chat') || !this.smallOn) {
      if (!this.loadButton) {
        this.loadButton = h('button', { type: 'button', class: 'btn', onclick: () => this.loadSmall() }, 'Load the small model');
        this.small.replaceChildren(h('p', { class: 'tw-note' }, `About ${localModel.info('chat').sizeMB} MB, once.`), this.loadButton);
      }
      return;
    }
    if (!this.subject) { this.small.replaceChildren(h('p', { class: 'tw-note' }, 'Type a commit subject first.')); return; }
    const part = this.lm ?? this.partial ?? {};
    const line = (name, value, note, raw) => h('div', {}, h('dt', {}, `${name} `, h('span', {}, `· ${LIVE}`)),
      h('dd', raw ? { class: 'tw-raw' } : {}, value ?? '…'), note ? h('p', { class: 'tw-note' }, note) : null);
    this.small.replaceChildren(h('dl', { class: 'tw-out' },
      line('section', part.label && `${part.label} (${trained.sections[part.label]})`, 'chosen from four allowed words by their scores'),
      line('ticket', part.ticket === '' ? '(it wrote nothing)' : part.ticket, null, true),
      line('sentence',part.sentence === '' ? '(it wrote nothing)' : part.sentence, null, true)));
  }

  drawTable() {
    const { run } = this;
    if (!run) return;
    const n16 = run.results.slice(0, 16);
    const n24 = run.results.slice(16);
    const right = (list, get) => list.filter((r) => get(r) === r.label).length;
    const keptNow = n24.filter((r) => r.top.share >= this.threshold);
    const ms = (x) => `${x < 10 ? x.toFixed(2) : Math.round(x).toLocaleString('en-US')} ms`;
    const rows = [
      ['Rules (prefix and ticket patterns)', `${right(n16, (r) => r.rule.label)}`, `${right(n24, (r) => r.rule.label)} (answers ${n24.filter((r) => r.rule.label).length || 'none'})`,
        `${run.results.filter((r) => r.rule.ticket === r.ticket).length}`, ms(run.ms.rule)],
      ['Keyword rules', `${right(n16, (r) => r.keyword)}`, `${right(n24, (r) => r.keyword)} (answers ${n24.filter((r) => r.keyword).length})`, 'not its job', ms(run.ms.keyword)],
      ['Classifier', `${right(n16, (r) => r.top.label)}`, `${right(n24, (r) => r.top.label)}`, 'cannot: an id is not on its list of labels', ms(run.ms.classifier)],
      [`Layers, threshold ${this.threshold}`, `${right(n16, (r) => r.rule.label)}, by the rule`,
        `${right(keptNow, (r) => r.top.label)} right of ${keptNow.length} kept, ${n24.length - keptNow.length} passed on`,
        `${run.results.filter((r) => r.rule.ticket === r.ticket).length} (always from the rule)`, ms(run.ms.layers)],
    ];
    if (run.small) {
      const got = run.small.labels;
      const score = (list, from) => {
        const seen = list.filter((_, i) => got[from + i]);
        return seen.length ? `${list.filter((r, i) => got[from + i] === r.label).length}${seen.length < list.length ? ` of the first ${seen.length}` : ''}` : 'not run';
      };
      rows.push([`Small language model (${LIVE})`, score(n16, 0), score(n24, 16), 'not run', run.small.ms ? ms(run.small.ms) : got.length < 40 ? `${got.length} of 40 run` : '']);
    } else rows.push(['Small language model', 'not loaded', 'not loaded', 'not run', '']);
    const heads = ['Tool', 'Section right, 16 with prefix', 'Section right, 24 without', 'Ticket right, 40', 'Time for 40 on your machine'];
    // Kept in place while the numbers change, so a sideways scroll is not lost.
    if (!this.rows) {
      this.rows = h('tbody');
      this.table.replaceChildren(
        h('div', { class: 'tw-scroll', tabindex: '0', role: 'region', 'aria-label': 'Results on the 40 test subjects' },
          h('table', {}, h('thead', {}, h('tr', {}, ...heads.map((t) => h('th', { scope: 'col' }, t)))), this.rows)),
        h('p', { class: 'tw-note' }, `Time: on your machine, this run. The first four rows are the lesson’s Python in this page, the mean of ${PASSES} passes. The small model runs once.`));
    }
    this.rows.replaceChildren(...rows.map(([name, ...cells]) => h('tr', {}, h('th', { scope: 'row' }, name), ...cells.map((c) => h('td', {}, c)))));
  }

  /* ----- the small model ----- */

  async loadSmall() {
    this.loadButton.disabled = true;
    this.smallStatus.textContent = 'Starting…';
    try {
      await localModel.load('chat', { onProgress: (p) => { this.smallStatus.textContent = p.text; } });
    } catch (e) {
      this.loadButton.disabled = false;
      this.smallStatus.textContent = e.message;
      return;
    }
    this.smallOn = true;
    this.smallStatus.textContent = '';
    const focused = document.activeElement === this.loadButton || document.activeElement === document.body;
    this.drawSmall();
    if (focused) this.small.focus({ preventScroll: true });
    this.askSmall(0);
  }

  /** Three answers for the subject in the box. A newer subject cancels an older one. */
  askSmall(wait = 400) {
    clearTimeout(this.timer);
    this.job?.abort();
    this.partial = null;
    if (!this.smallOn || !this.subject || this.allJob) return;
    const job = (this.job = new AbortController());
    const { subject } = this;
    this.timer = setTimeout(async () => {
      const step = async (key, work) => {
        const value = await work;
        if (job.signal.aborted) throw job.signal;
        this.partial = { ...this.partial, [key]: value };
        this.drawSmall();
      };
      this.smallStatus.textContent = 'The small model is working…';
      try {
        await step('label', smallLabel(subject));
        await step('ticket', smallWrites(TICKET_PROMPT + subject, 12, job.signal));
        await step('sentence', smallWrites(SENTENCE_PROMPT + subject, 40, job.signal));
        this.lm = this.partial;
        this.smallStatus.textContent = '';
        this.emit();
      } catch (e) {
        if (!job.signal.aborted) this.smallStatus.textContent = e.message;
      }
    }, wait);
  }

  /* ----- all 40 ----- */

  async runAll() {
    if (this.allJob) return;
    const job = (this.allJob = new AbortController());
    clearTimeout(this.timer);
    this.job?.abort();
    if (!this.lm) this.smallStatus.textContent = '';
    this.allButton.disabled = true;
    this.allStatus.textContent = 'Running the 40 subjects…';
    try {
      const { results, ms } = await runPython({ passes: PASSES, threshold: this.threshold }, (s) => { if (s.startsWith('Waiting')) this.allStatus.textContent = s; });
      this.run = { results, ms };
      this.drawTable();
      if (this.smallOn) await this.runSmall(job.signal);
      this.allStatus.textContent = job.signal.aborted ? 'Stopped.' : 'Done.';
    } catch (e) { this.allStatus.textContent = `It could not finish. ${e.message}`; }
    this.stopButton.hidden = true;
    this.allButton.disabled = false;
    this.allJob = null;
    this.drawTable();
    if (!this.lm) this.askSmall(0);
  }

  async runSmall(signal) {
    const { run } = this;
    run.small = { labels: [], ms: null };
    this.stopButton.hidden = false;
    const start = performance.now();
    for (const [i, r] of run.results.entries()) {
      if (signal.aborted) return;
      this.allStatus.textContent = `Small model: ${i + 1} of ${run.results.length}`;
      run.small.labels.push(await smallLabel(r.text));
      this.drawTable();
    }
    run.small.ms = performance.now() - start;
  }
}

/** The subject cut into [text, matched by a pattern?]. which: 'both', 'prefix' or 'ticket'. */
function pieces(subject, which = 'both') {
  const p = parse(subject);
  const cuts = [];
  if (which !== 'ticket' && p.label) cuts.push([0, p.prefixText.trimEnd().length]);
  if (which !== 'prefix' && p.ticket) cuts.push([p.ticketAt, p.ticketAt + p.ticket.length]);
  const out = [];
  let at = 0;
  for (const [a, b] of cuts) {
    if (a < at) continue; // a ticket inside the scope, already marked
    if (a > at) out.push([subject.slice(at, a), false]);
    out.push([subject.slice(a, b), true]);
    at = b;
  }
  if (at < subject.length) out.push([subject.slice(at), false]);
  return out;
}

/* ---------- flow: commit-layers ---------- */

/** Text broken into at most `max` lines of n characters. */
function wrap(text, n, max = 9) {
  const lines = [];
  for (let w of text.replace(/\s+/g, ' ').trim().split(' ')) {
    if (lines.length && `${lines.at(-1)} ${w}`.length <= n) { lines[lines.length - 1] += ` ${w}`; continue; }
    while (w.length > n) { lines.push(w.slice(0, n)); w = w.slice(n); }
    lines.push(w);
  }
  if (lines.length > max) { lines.length = max; lines[max - 1] = `${lines[max - 1].slice(0, n - 1)}…`; }
  return lines;
}

function layersFlow(input) {
  const wait = (text) => { throw Object.assign(new Error(text), { notReady: true }); };
  let state = null;
  try { state = JSON.parse(input); } catch { /* the bench is not there yet */ }
  if (state?.failed) wait('This needs the classifier in the box above, and it could not be trained.');
  if (!state || state.starting || !trained) wait('The classifier is still training. One moment.');
  const { subject, rule, shares, top, threshold, lm } = state;
  if (!subject) wait('Type a commit subject in the box above.');

  const { sections, labels } = trained;
  const byRule = !!rule.label;
  const kept = !byRule && top.share >= threshold;
  const label = rule.label ?? (kept ? top.label : null);
  const share = shareText(top.share, threshold);
  const calls = label ? 1 : 2;
  const ticket = rule.ticket ?? 'none';
  const sectionBy = byRule ? 'rule' : kept ? 'classifier' : 'language model, or a person';
  const sentence = lm ? lm.sentence.replace(/\s+/g, ' ') || '(it wrote nothing)' : null;

  // at: the layer the commit is in (null before the first). slots: what is filled. from: arrows [layer, slot].
  const picture = ({ at = null, slots = {}, from = [], mark, bars, line }) => (layer, api) => {
    const { narrow } = api;
    const perLine = narrow ? 37 : 76;
    /* the subject, in lines, with the matched part marked */
    const rows = [[]];
    let room = perLine;
    for (const [text, hit] of mark ? pieces(subject, mark) : [[subject, false]]) {
      for (let w of text.match(/\s*\S+|\s+/g) ?? []) {
        if (w.length > room && room < perLine) { rows.push([]); room = perLine; w = w.trimStart(); }
        while (w.length > room) { rows.at(-1).push([w.slice(0, room), hit]); w = w.slice(room); rows.push([]); room = perLine; }
        if (w) { rows.at(-1).push([w, hit]); room -= w.length; }
      }
    }
    const boxH = 20 + rows.length * 20;
    const g = api.g({ 'data-id': 'subject', 'data-k': 'subject' });
    g.append(api.h('rect', { x: 4, y: 4, width: api.W - 8, height: boxH, rx: 8, class: `fb${at == null ? ' on' : ''}` }));
    rows.forEach((parts, i) => {
      const t = api.h('text', { x: 16, y: 28 + i * 20, class: 'ft mono cl-pre' });
      parts.forEach(([s, hit]) => t.append(api.h('tspan', hit ? { class: 'cl-hit' } : {}, s)));
      g.append(t);
    });

    /* three layers on one side, three answers on the other */
    const L = narrow ? { x: 4, w: 140 } : { x: 4, w: 270 };
    const S = narrow ? { x: 184, w: 172 } : { x: 400, w: 316 };
    const hBox = 58;
    const y = (i) => boxH + 42 + i * 90;
    const names = [['rule', 'rule', narrow ? 'two patterns' : 'prefix and ticket patterns'], ['classifier', 'classifier', narrow ? `threshold ${threshold}` : `word counts, threshold ${threshold}`], ['lm', narrow ? 'language\nmodel' : 'language model', narrow ? null : 'writes new text']];
    names.forEach(([id, name, sub], i) => api.box(id, L.x, y(i), L.w, hBox, name, { sub, on: at === i }));
    const spots = ['ticket', 'section', 'sentence'];
    spots.forEach((id, i) => {
      const filled = slots[id];
      api.text(`t-${id}`, S.x, y(i) - 8, id, { muted: true });
      api.box(id, S.x, y(i), S.w, hBox, filled ? filled.lines(narrow ? 21 : 40).join('\n') : '', { sub: filled ? filled.by : null, dim: !filled, on: filled?.fresh });
    });
    for (const [a, b] of from) api.arrow(`a-${b}`, L.x + L.w + 4, y(a) + hBox / 2, S.x - 4, y(b) + hBox / 2, { on: true });
    if (at != null) api.h('circle', { 'data-id': 'commit', cx: L.x + (narrow ? 13 : 20), cy: y(at) + hBox / 2, r: narrow ? 6 : 8, class: 'cl-dot' });
    else api.h('circle', { 'data-id': 'commit', cx: L.x + (narrow ? 13 : 20), cy: 4 + boxH, r: narrow ? 6 : 8, class: 'cl-dot' });

    const base = y(2) + hBox + 26;
    if (bars) {
      const b = api.g({ 'data-id': 'shares', 'data-k': 'shares' });
      const x0 = narrow ? 58 : 80;
      const w = narrow ? 230 : 540;
      labels.forEach((l, i) => {
        const yy = base + i * 24;
        b.append(
          api.h('text', { x: 4, y: yy + 12, class: 'ft' }, l),
          api.h('rect', { x: x0, y: yy + 2, width: w, height: 12, rx: 3, class: 'cl-track' }),
          api.h('rect', { x: x0, y: yy + 2, width: Math.max(1, shares[l] * w), height: 12, rx: 3, class: `cl-bar${l === top.label ? ' top' : ''}` }),
          api.h('text', { x: x0 + w + 10, y: yy + 12, class: 'ft' }, l === top.label ? share : shares[l].toFixed(2)));
      });
      api.h('path', { 'data-id': 'limit', d: `M ${x0 + threshold * w} ${base - 4} V ${base + 92}`, class: 'cl-limit' });
      api.text('limit-t', x0 + threshold * w, base + 108, `threshold ${threshold}`, { anchor: 'middle', muted: true });
    }
    if (line) {
      const parts = [
        ['l-section', label ? sections[label] : '?', sectionBy, narrow ? 352 : label ? 140 : 220],
        ['l-sentence', wrap(sentence ?? '[sentence]', narrow ? 42 : label ? 46 : 34, 3).join('\n'), lm ? LIVE : 'language model', narrow ? 352 : rule.ticket ? 0 : -1],
        ...(rule.ticket ? [['l-ticket', `(${rule.ticket})`, 'rule', narrow ? 352 : 130]] : []),
      ];
      const fixed = parts.reduce((sum, p) => sum + Math.max(0, p[3]), 0);
      const free = 712 - fixed - (parts.length - 1) * 8;
      let x = 4;
      let yy = base;
      const deep = 40 + 19 * parts[1][1].split('\n').length;
      for (const [id, text, by, w0] of parts) {
        const w = w0 > 0 ? w0 : free;
        const hh = narrow && id !== 'l-sentence' ? 52 : deep;
        api.box(id, x, yy, w, hh, text, { sub: by, k: 'by' });
        if (narrow) yy += hh + 8; else x += w + 8;
      }
      if (!narrow) yy += deep + 8;
      api.text('calls', 4, yy + 18, `Language-model calls for this commit: ${calls}${label ? '' : narrow ? '' : ', if a model picks the section'}`, { k: 'model_calls' });
    }
  };

  const slot = (text, by, fresh) => ({ lines: (n) => wrap(text, n, by ? 1 : 2), by, fresh });
  const T = (fresh) => slot(ticket, 'rule', fresh);
  const section = (fresh) => (label ? slot(`${label} (${sections[label]})`, sectionBy, fresh) : slot(sectionBy, null, fresh));
  const write = (fresh) => (sentence ? slot(sentence, LIVE, fresh) : slot('written by a language model', null, fresh));
  const prefix = parse(subject).prefixText;

  const steps = [
    { caption: 'One commit arrives. It needs three answers.', why: 'A ticket id, a section, and a sentence for customers.', render: picture({}), data: { subject } },
    {
      caption: 'The ticket pattern scans the whole subject.', why: 'An exact value. Code finds it or says there is none.',
      render: picture({ at: 0, slots: { ticket: T(true) }, from: [[0, 0]], mark: 'ticket' }), data: { ticket },
    },
    byRule
      ? { caption: `The subject starts with “${prefix.trimEnd()}”. The rule answers: ${rule.label}.`, why: 'The classifier is not needed.', render: picture({ at: 0, slots: { ticket: T(), section: section(true) }, from: [[0, 1]], mark: 'prefix' }), data: { rule: { label_by_rule: rule.label } } }
      : { caption: 'No prefix at the start. The rule has no answer, and says so.', why: 'The commit moves on to the classifier.', render: picture({ at: 1, slots: { ticket: T() } }), data: { rule: { label_by_rule: null } } },
  ];
  if (!byRule) {
    const choices = ['Its answer is kept', 'The commit is passed on'];
    steps.push({
      caption: `The classifier’s best label is ${top.label}, with a share of ${share}.`, why: `The threshold is ${threshold}. The share is ${kept ? 'at least' : 'below'} that.`,
      ask: {
        q: `The classifier’s best label is ${top.label} with a share of ${share}. The threshold is ${threshold}. What happens?`,
        choices, accept: [choices[kept ? 0 : 1]], reveal: `${share} is ${kept ? 'at least' : 'below'} ${threshold}.`,
      },
      render: picture({ at: 1, slots: { ticket: T() }, bars: true }), data: { shares, classifier: { threshold } },
    }, kept
      ? { caption: `Kept. The section is ${top.label}.`, why: 'No model call was needed for the section.', render: picture({ at: 1, slots: { ticket: T(), section: section(true) }, from: [[1, 1]], bars: true }), data: { section: { label: top.label, by: 'classifier' }, shares } }
      : { caption: 'Passed on. A language model, or a person, picks the section.', why: 'A low share is the classifier saying it is not sure.', render: picture({ at: 2, slots: { ticket: T(), section: section(true) }, from: [[2, 1]], bars: true }), data: { section: { label: null, by: sectionBy }, shares } });
  }
  steps.push(
    {
      caption: 'The sentence for customers is new text, so it goes to a language model.',
      why: lm ? 'It is not on any list of answers. This one is what the small model wrote, unchecked.' : 'It is not on any list of answers.',
      render: picture({ at: 2, slots: { ticket: T(), section: section(), sentence: write(true) }, from: [[2, 2]] }), data: { sentence: lm ? { text: lm.sentence, by: LIVE } : 'No model has written it here. Load the small model above to see one try.' },
    },
    {
      caption: rule.ticket ? 'Code puts the line together, and adds the ticket id itself.' : 'Code puts the line together. This subject has no ticket id to add.', why: 'Under each piece: the layer it came from.',
      render: picture({ at: 2, slots: { ticket: T(), section: section(), sentence: write() }, line: true }),
      data: { by: { ticket: 'rule', section: sectionBy, sentence: lm ? LIVE : 'language model' }, model_calls: calls },
    });
  return { height: 300, steps };
}

if (!customElements.get('three-ways')) customElements.define('three-ways', ThreeWays);
window.LA.flows.register('commit-layers', layersFlow);
