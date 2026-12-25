# How this site is built and how to write a lesson

This file is the contract between the site shell, the shared components and every lesson. Read it before changing any of them.

## Hard rules

- Static files only. GitHub Pages serves the repository root. No backend, no login, no build step, no bundler, no npm.
- Never install packages, build, lint or run test suites on the author's machine. A plain static server (`python3 -m http.server`) and the stdlib-only scripts in `tools/` are fine. Everything else runs in GitHub Actions.
- Every third-party library is loaded from a pinned CDN URL listed in `js/versions.js`. Nothing is loaded from anywhere else.
- Everything interactive computes a real result from the reader's input. A recording is labelled "recording".
- No personal names, emails, employers, local file paths or secrets anywhere in the repository.
- Plain ES modules, plain CSS, custom elements without shadow DOM (so site CSS applies). No frameworks.
- Keyboard usable, visible focus, WCAG AA contrast, `prefers-reduced-motion` respected.

## Layout of the repository

```
index.html                 the only HTML page (hash router)
css/site.css               all styles and design tokens
js/versions.js             pinned CDN URLs (single place)
js/app.js                  router, markdown rendering, navigation, pages
js/store.js                localStorage state, export/import
js/components/*.js         shared custom elements (one file each)
js/py/worker.js            Pyodide web worker
widgets/<name>.js          lesson-specific widgets (at most one per lesson)
lessons/<module>/<slug>.md one lesson
code/<module>/<slug>.py    the lesson's complete script, runnable from a terminal
code/<module>/README.md    the module project
content/curriculum.json    every module and lesson (written or not), the map
content/glossary.json      every term
content/catchups/<id>.md   shared quick catch-up cards
content/notes/<module>/<slug>.html   summary note (an SVG fragment)
content/wild.json          In the wild cards
content/resources.json     resources
content/whatsnew.json      What's new entries
content/coverage.json      coverage page data
notebooks/<module>/<slug>.ipynb      Colab notebooks (pinned versions)
tools/index.py             stdlib script: copies lesson front matter into curriculum.json
tools/check_lessons.py     CI: runs every cell and script
.github/workflows/check.yml
```

Module folder names: `0-start`, `1-neural-networks`, `2-language-models`, `3-transformer`, `4-architectures`, `5-training`, `6-post-training`, `7-inference`, `8-building`, `9-rag`, `10-agents`, `11-evals`, `12-production`, `13-inside-claude-codex`, `14-beyond-text`, `15-interpretability`, `16-frontier`.

A lesson id is `<module-folder>/<slug>`, for example `2-language-models/tokenization-bpe`.

## Routes

`#/` home · `#/progress` · `#/l/<lesson-id>` lesson · `#/l/<lesson-id>~<anchor>` lesson at a section · `#/map` · `#/notes` · `#/glossary` (`#/glossary~<term-id>`) · `#/wild` · `#/resources` · `#/new` · `#/coverage` · `#/skipped` · `#/settings` (export, import, API key).

## Global JS API (`window.LA`), provided by `js/app.js` and `js/store.js`

```js
LA.store.get(key, fallback)            // JSON from localStorage under prefix "la:"
LA.store.set(key, value)
LA.store.export() / LA.store.import(json)
LA.progress.get(lessonId)              // {state:'new'|'started'|'done'|'skipped', parts:{predict:true,...}, at:ISO}
LA.progress.set(lessonId, patch)
LA.progress.mark(lessonId, part)       // part done; fires 'la:progress' on document
LA.recall.schedule(qid, correct)       // intervals 1,3,7,21 days; miss resets to 1
LA.recall.due()                        // [{qid, lessonId, due}]
LA.lesson                              // {id, meta, el} for the lesson on screen, or null
LA.py.run(code, {onStdout, onStatus, files}) -> Promise<{ok, error, stdout}>   // Pyodide in a worker
LA.py.stop()                           // terminates the worker; next run restarts it
LA.key.get(provider) / LA.key.set(provider, value)   // memory only, never stored
LA.flows.register(name, fn)            // fn(input) -> {steps:[...]}; see flow-player
LA.goBack.remember() / LA.goBack.show()  // "Back to where you were"
LA.cdn                                 // the object exported by js/versions.js
```

Components wait for `LA` with `await window.LAReady` (a promise).

## Lesson file

```markdown
---
id: 2-language-models/tokenization-bpe
title: Tokenization: build BPE
build: One line saying what the reader builds.
minutes: 20
moving: false
checked: 2026-12-25
review_after: 2027-06-23
needs: ["bytes-and-unicode", "what-an-llm-is"]
widget: tokenization
sources:
  - Sennrich et al. 2016, Neural Machine Translation of Rare Words with Subword Units | https://arxiv.org/abs/1508.07909 | 2016
---
```

Front matter is a tiny subset of YAML: `key: value`, JSON arrays on one line, and `sources:` as a list of `label | url | date` lines. `needs` holds catch-up ids. `review_after` is `checked` + 30 days when `moving: true`, else + 180 days. Past it the page shows "may be out of date".

The body is Markdown with these `##` sections, in this order, with exactly these headings (the shell builds the part rail and anchors from them):

```
## Predict
## Play
## The idea
## Code along
## Break it
## In real models
## Go deeper
## Summary note
## Recall
## Resources
```

The shell adds "Before you start" (from `needs`) above Predict, "Where this is used" under the title, and the full-script viewer and the next-lesson link at the end. The shell wraps Go deeper in a collapsed `<details>`. Sub-headings are `###` and get anchors from their text (`### The merge loop` → `~the-merge-loop`).

Writing rules: one concept per lesson; core (Predict to Break it) takes 15 to 20 minutes; never more than about 150 words in the core without something to do; explain every ML and maths term the first time it appears; plain words; small real numbers the reader can check by hand; compare with software ideas (tests, caches, queues, on-call) and say where the comparison stops working. Go deeper is book-chapter depth: full mechanism, derivation in small steps, harder exercises, common bugs and how to debug them, production trade-offs, interview questions with answers.

### Markdown and HTML together

Custom elements are written as HTML inside the Markdown. Put a blank line after an opening tag when its content should be parsed as Markdown. Code inside components always lives in `<script type="text/x-python">` (or `type="application/json"`) so that Markdown never touches it.

## Shared components

All are custom elements, defined in `js/components/`, loaded once by the shell.

### `<predict-q>` — part 1 and inside flows

```html
<predict-q id="p1" answer="2" accept="2|two" kind="number">

How many tokens is `strawberry` for GPT-4o?

<div slot="reveal">

It is 3 … explanation in Markdown.

</div>
</predict-q>
```
`kind`: `number`, `text` or `choice` (then `<li data-correct>` marks the right option in a list; in a Markdown list write `- <span data-correct>the right option</span>`). The reader must commit an answer before the reveal opens. The answer is stored. Marks part `predict`.

### `<py-cell>` — runnable, editable Python

```html
<py-cell id="merge-step" title="Step 2: count pairs">
<script type="text/x-python" data-part="setup">
# runs silently before the reader's code; not shown
</script>
<script type="text/x-python" data-part="starter">
def count_pairs(ids):
    counts = {}
    for a, b in zip(ids, ids[1:]):
        ____            # your line
    return counts
</script>
<script type="text/x-python" data-part="solution">
def count_pairs(ids): ...
</script>
<script type="text/x-python" data-part="check">
got = count_pairs([1, 2, 1, 2, 3])
assert got == {(1, 2): 2, (2, 1): 1, (2, 3): 1}, f"Expected (1, 2) twice. You returned {got}. Are you adding 1 each time you see a pair?"
</script>
<div data-hint>First hint (Markdown allowed).</div>
<div data-hint>Second hint.</div>
</py-cell>
```

- Buttons: Run (Ctrl/Cmd+Enter), Stop, Reset, Hint (one at a time), Show solution (asks for confirmation).
- Run executes `setup + reader code`, shows stdout, then runs `check`. A failing assert shows its message in plain words; a pass marks the step done.
- The reader's code is saved under the cell id on every edit and restored on return.
- `needs="other-cell-id"` runs that cell's current code first. `uses="tokenizer"` loads a supplied working version from `code/_lib/<name>.py`, with a toggle "use mine" when the reader finished the lesson that builds it. Code never depends on skipped work.
- `packages="numpy"` loads Pyodide packages. Pure Python and NumPy only; PyTorch does not run in Pyodide.
- A cell without `check` is a plain runnable example. `readonly` makes a display-only cell that still runs.
- `trace` adds "Step through": the cell is run under `sys.settrace`, and the recorded lines and variables are shown in a stepper (First, Previous, Next, Last and a slider).
- Checks must explain what went wrong. CI verifies that solution passes and starter fails.

### `<break-it>` — part 5

```html
<break-it id="b1">

**Experiment.** Remove the `sorted` … what happens to the merges?

<predict-q …>…</predict-q>
<py-cell …>…</py-cell>

<div slot="why">

Why it happened.

</div>
</break-it>
```
The why text opens after the reader has predicted and run.

### `<flow-player>` — animated flows

```html
<flow-player flow="bpe-merges" input-from="#tok-text" title="BPE, one merge at a time"></flow-player>
```

The widget file registers the flow. `fn` is synchronous and gets the input's string value (or the `flow:input` event detail, or `undefined` when there is no input):

```js
LA.flows.register('double', (input) => {
  const n = Number(input ?? 3);
  if (Number.isNaN(n)) throw new Error('Write a number.');      // shown in the player as a plain message
  const draw = (v, x) => (layer, api) => api.box('n', api.narrow ? 20 : x, 30, 90, 56, v, { on: true });
  return {
    code: 'y = x * 2\nprint(y)',          // optional, shown beside the flow
    height: 300,                           // optional minimum height (wide layout)
    steps: [
      { caption: `Start with ${n}.`, why: 'Smaller second line.', line: 1, render: draw(n, 40), data: { n } },
      { caption: `Doubled: ${n * 2}.`, line: 2, render: draw(n * 2, 300), data: { n: n * 2 },
        ask: { q: 'What is printed?', kind: 'number', accept: n * 2, reveal: `${n} × 2 = ${n * 2}.` } },
    ],
  };
});
```

Step fields: `caption` (one line), `why` (optional), `line` (1-based, or `[from, to]`), `render(layer, api)`, `data` (object), `ask` (optional). `render` redraws the whole step into that step's `<g>` layer and must be pure, because it is also called to measure. `ask` is `{q, accept, reveal, kind: 'text'|'number', choices, tolerance}`; `accept` is `'a|b'`, an array or a number, and with `choices` it is the text of the right choice. The question appears before the step is drawn. Never put the answer in the previous step's `data`: the reader can open it while the question waits.

| `api` member | What it does |
|---|---|
| `W`, `H`, `narrow`, `prev` | `W` is 720, or 360 when `narrow` (the player is under 560px wide; lay out top to bottom). `prev` is the previous step's `data`. |
| `h(tag, attrs, text?)`, `g(attrs)` | Create, append and return an SVG element. |
| `box(id, x, y, w, h, label, opts)` | A rounded box with centred text; `\n` in the label makes lines. opts: `on, dim, sub, mono, size, rx, cls, k, arc`. `k` defaults to `id`; `k: null` turns inspection off. |
| `arrow(id, x1, y1, x2, y2, opts)` | opts: `on, dim, dash, bend, label, lx, ly, anchor, k, cls`. |
| `text(id, x, y, str, opts)` | opts: `anchor, mono, muted, on, dim, size, cls, k`. |
| `hand(x, y, str, opts)` | A handwriting annotation. opts: `id, anchor`. |

Animation: the outermost element with a `data-id` is what moves between steps (the helpers set it from `id`), so keep ids stable and put a `data-id` on any `<g>` that moves. Position, size, `d`, `points`, transform, paint, opacity and font size animate; paths with arcs jump. `arc: -44` curves the travel path so two elements that swap do not collide. An element with `data-k="key"` is clickable only if `key` is in that step's `data`; strings show as text and objects as JSON.

The player gives play, pause, step back and forward, speed, restart, a scrubber, keyboard control (Space, ←, →, Home, End), reduced-motion still frames with "Show all steps", loading on scroll and pausing off screen. It never autoplays. It fires `flow-player:step` `{flow, index, total}` and marks part `flow:<name>` at the last step. `widgets/dev-fixture.js` is a small working example and `widgets/tokenization.js` a full one.

### Hand notes

```html
<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 320 180" role="img" aria-label="Text becomes bytes, bytes become ids">
  <text x="10" y="30">text → bytes → ids</text>
  <path class="ink" d="…"/>
</svg>
</figure>
```
Real `<text>` in the handwriting font, `class="ink"` strokes, `class="ink hl"` for the one highlighted thing, `class="ink no"` for a crossed-out mistake. One point per note. `data-side="margin"` floats it beside the column on wide screens and inline on phones.

### `<catch-up>` — quick catch-up cards

```html
<catch-up id="dot-product">

In this lesson: the score between "cat" and "dog" is `0.2*0.3 + 0.9*0.8 = 0.78`.

</catch-up>
```
The shared body comes from `content/catchups/dot-product.md`:

```markdown
---
id: dot-product
title: Dot product
lesson: 1-neural-networks/vectors-and-dot-products~the-idea
check: What is [1, 2] · [3, 4]?
answer: 11
---
Two or three plain lines, one tiny example with numbers, optionally a py-cell.
```
The card opens in place. It opens automatically when the lesson it points to is not done, and stays closed when it is. It links to the exact section and sets "Back to where you were".

### Terms

Write `[[token]]` or `[[tokens|token]]` (shown text | glossary id). Tapping shows the short meaning in a popover and a link to the glossary. `content/glossary.json` entries: `{id, term, short, example, loose (optional: how people use it loosely), sketch (optional SVG), lesson}`.

### Other blocks

- `<right-now checked="2026-12-25">` … `</right-now>`: the dated snapshot box (names, versions, prices, scores). Replaceable without touching the lesson.
- `<claim-tag kind="documented|inferred|not-public">`: evidence label for claims about closed models.
- `<wild-card id="notion-vector-search">`: rendered from `content/wild.json`. `ask` attribute makes it ask "what would you do?" first.
- `<recall-set>` with three `<recall-q id="…" answer="…">question<div slot="answer">…</div></recall-q>`: the reader answers from memory, reveals, and marks right or wrong; missed ones return after 1, 3, 7 and 21 days.
- `<res-list ids="a,b,c">`: resources from `content/resources.json` (`{id, title, url, kind, cost:'free'|'paid', adds, date}`).
- `<summary-note>`: includes `content/notes/<lesson-id>.html`.
- `<api-key provider="anthropic|openai">`: memory-only key field with the spending-limit warning.
- `<model-play>`: a small language model running in the reader's browser, with real next-token probabilities. See "The local model" below.
- `<design-canvas id>` and `<scoring-guide>`: interview practice.
- `<colab-link notebook="9-rag/pgvector">`.

## Data files

`content/curriculum.json`:
```json
{"modules":[{"id":"0-start","n":0,"title":"See the whole thing","blurb":"…","project":"…",
  "lessons":[{"id":"0-start/what-an-llm-is","title":"…","build":"…","status":"planned|written",
              "moving":false,"minutes":20,"needs":[],"checked":"","review_after":""}]}],
 "order":["0-start","8-building","9-rag","10-agents","11-evals","12-production","13-inside-claude-codex","1-neural-networks","2-language-models","3-transformer","4-architectures","5-training","6-post-training","7-inference","14-beyond-text","15-interpretability","16-frontier"]}
```
A lesson with `status: "planned"` shows on the map as "not written yet" and has no page. `tools/index.py` copies each written lesson's front matter into this file.

`content/wild.json` entries: `{id, company, industry, country, topics:[…], lessons:[…], problem, built, happened, surprise, turn (optional), source:{title,url,date,type}, as_of}`.

`content/whatsnew.json` entries: `{date, title, what, why, solidity:'Shipped'|'Replicated'|'Single paper'|'Vendor claim', lessons:[…], source}`.

`content/coverage.json` entries: `{topic, status:'covered'|'planned'|'left out', where, reason, from}`.

## Design

Dark, minimal, premium. Near-black background, off-white text, one accent colour used only for the thing the reader should act on. One reading column of about 70 characters; widgets and code may go wider. No gradients, badges, stat cards, marketing sections or streak pressure. Motion only where it explains something.

Tokens (in `css/site.css`): `--bg #0c0c0d`, `--surface #151516`, `--line #262628`, `--text #ebe8e1`, `--muted #98958d`, `--accent #e6c36a`, `--ok #8fcf9b`, `--bad #e58b7a`, `--ink #efe6cf` (hand notes), `--hand` (handwriting font), `--mono`, `--sans`.

## How parts get ticked, and other behaviour authors rely on

- **Predict** ticks when every `<predict-q>` inside the `## Predict` section is answered. Questions elsewhere (in The idea, in a `<break-it>`, in a flow) never tick it.
- **Play** ticks on the first real input or click in that section. **The idea, In real models, Go deeper, Summary note** tick when the end of the section has been on screen. **Code along** ticks when every cell with a check has passed. **Break it** ticks when every "why" is open. **Recall** ticks when every question is marked.
- **`<predict-q>`**: `kind="text"` needs `accept` (a `|`-separated list); `answer` alone is only displayed. `tolerance` works for numbers. It fires `predict-q:answered` `{id, value, correct}` and stores `predict:<lesson>:<id>`.
- **`<py-cell>`**: every cell needs an `id`. `saves="name"` stores the reader's passing code (with its prelude) as their own version of a supplied library; `expect-error` marks a cell that is meant to fail and must really fail in CI. Order of execution, in the browser and in CI: `uses`, `setup`, the `needs` chain, the code, the check. `needs` uses the reader's code only if that exact code passed, otherwise the solution, and says which. It fires `py-cell:run` `{id, ok, stdout, stopped}` and `py-cell:pass` `{id}`. Store keys: `code:`, `passed:`, `mine:<name>`, `use-mine:<name>`. `input()` and threads do not work in the browser; `asyncio.run()` does.
- **`<break-it>`** needs an `id` and a `<div slot="why">`. The why opens after the reader has answered its predict-q and run its cell once.
- **Recall**: only missed questions are queued, at 1, 3, 7 and 21 days, and return on `#/review`.
- **Hand notes**: `<text class="soft">` is quiet, muted ink for secondary labels.
- **Maths**: `$…$` and `$$…$$` render with KaTeX; a dollar amount such as "$3 in, $15 out" stays text.
- **A custom element alone on its line is a block**, so lesson widgets such as `<tok-play>` may be written on one line.
- **`LA.render(markdown)`** returns a promise of a DocumentFragment, for widgets that need to render Markdown. **`LA.cdn.models`** holds the pinned small local models.

## The local model

```html
<model-play id="mp" prompt="Once upon a time"></model-play>
<model-play id="gen" mode="generate" controls="temperature,top-k,top-p,seed"></model-play>
```

| Attribute | Values |
|---|---|
| `kind` | `tiny` (default: TinyStories 3M, about 23 MB on a first visit) or `small` (SmolLM2 135M, about 124 MB). |
| `prompt` | Starting text. |
| `mode` | `next` (default: the top next tokens as bars; clicking a bar appends it) or `generate` (bars plus a generate loop). |
| `controls` | Any of `temperature,top-k,top-p,seed`. |
| `id` | Lets `<flow-player input-from="#id">` read `.value`. |

Nothing downloads until the reader presses Load. Members: `el.value`, `el.setPrompt(str)`, `await el.next()`. Events (bubbling): `input`, `model-play:ready` `{kind, backend}`, `model-play:next` `{prompt, top}`, `model-play:generated` `{text}`. Several on one page share one model.

Widgets use the same model through `LA.model` (or `import { localModel } from '../js/local-model.js'`):

```js
localModel.info(kind)                        // {id, sizeMB, label}; kinds: tiny, small, embed
await localModel.load(kind, {onProgress})    // -> {kind, backend, id}
await localModel.tokenize(kind, text)        // {ids, pieces}
await localModel.next(kind, textOrIds, {topN = 50})   // {ids, pieces, logits, probs, top:[{id, piece, logit, prob}], ms, truncated}
localModel.softmax(logits, temperature = 1)
localModel.sample(logits, {temperature = 1, topK = 0, topP = 1, rng})   // {id, probs, kept}; temperature 0 is greedy
localModel.rng(seed)
await localModel.generate(kind, text, {maxNewTokens = 20, temperature, topK, topP, seed, onNext, onToken, signal})
await localModel.embed(texts)                // [Float32Array(384)], after load('embed'); localModel.cosine(a, b)
```

The tiny model was trained on children's stories. It continues "Once upon a time" well and knows nothing about the world, so choose prompts that suit it and say so to the reader. Backends differ in the last digit, so write "about 67%", never an exact probability. `next` reads at most the last 256 tokens.

## Adding a lesson

1. Write `lessons/<module>/<slug>.md`, `code/<module>/<slug>.py`, the summary note in `content/notes/<module>/<slug>.html`, and at most one `widgets/<name>.js`.
2. Add shared entries with `python3 tools/add.py glossary|wild|resources|whatsnew entries.json`. It locks the file, so several writers can run at once. Write catch-up cards as their own files in `content/catchups/`.
3. If `PLAN.md` changed, run `python3 tools/plan_to_curriculum.py`. Then always run `python3 tools/index.py`. Until then the lesson shows as "not written yet".
4. Write the lesson's exam in `exams/<module>/<slug>.md` (see `exams/README.md`): about twelve situation questions with a rubric, including one cumulative trace question and one question the lesson cannot answer. A learner agent that may read only the lesson takes it. Every miss is fixed in the lesson, and the exam is run again on a fresh learner until it passes.
5. The reference lesson is `lessons/2-language-models/tokenization-bpe.md`. Match its depth and its density of things to do.
