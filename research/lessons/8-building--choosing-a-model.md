# Claims sheet: 8-building/choosing-a-model

Written 25 December 2026 by the Stage 1 author. Every page below was opened on that day. "Fetch" means a fetch tool that returns the page as Markdown (Anthropic's pages come back as their own Markdown source) or as an extract with quotations. "Browser" means the page was opened in the preview browser and the quoted text was read from the page's own text with a script. Every quotation used from OpenAI's and Google's pages, and both case studies, was read in the browser.

Curly apostrophes inside quotations are the page's own (Anthropic and Grab use ’).

## Claims, with their support

### A. Vendors' advice on choosing

| # | Claim in the lesson | Quote | Source, how opened |
|---|---|---|---|
| A1 | Anthropic: start small | "For many applications, starting with a faster, more cost-effective model such as Claude Haiku 5.5 can be the optimal approach" · step 4 "Upgrade only if necessary for specific capability gaps." | platform.claude.com/docs/en/about-claude/models/choosing-a-model · fetch (page Markdown) |
| A2 | Anthropic: or start strong | "For complex tasks where intelligence matters most, start with a highly capable model, then optimize for efficiency" · step 4 "As you refine your workflow, try a lower effort level or a more efficient model." (lesson quotes "try a lower effort level or a more efficient model"; "effort" is a link on the page) | same |
| A3 | "Most workloads start with Claude Opus 5.6" | "Most workloads start with Claude Opus 5.6." (first line under "Model selection matrix") | same |
| A4 | "Tuning effort often works better than switching models." | exact sentence in "Establish key criteria" | same |
| A5 | "Create benchmark tests specific to your use case. Having a good evaluation set is the most important step in the process." | exact; "Create benchmark tests" is a link | same |
| A6 | "Multimodel strategies" that "pair a lower-cost model with a frontier model so that most tokens are billed at the lower rate" (Go deeper) | "Multimodel strategies pair a lower-cost model with a frontier model so that most tokens are billed at the lower rate." | same, section "Combine models" |
| A7 | OpenAI: "For most API workflows, start with GPT-6.2 Sol at medium reasoning effort." | exact | developers.openai.com/api/docs/guides/model-selection · browser |
| A8 | OpenAI: "The best way to find the right model for your workflow is to experiment with different models and reasoning settings to see what works" | exact, section "Experiment" (the page's sentence ends with a full stop) | same · browser |
| A9 | OpenAI: "experiment using the same inputs to compare results and keep the lightest setting that meets your quality bar." | "If you can, experiment using the same inputs to compare results and keep the lightest setting that meets your quality bar." | same · browser |
| A10 | Google: "Pick a Gemini model by matching its reasoning depth, response speed, and token price to your task." | exact, first sentence | aistudio.google.com/docs/choosing-a-model · browser |
| A11 | Google: "Before switching to a larger or smaller model, tune `thinking_level`" then "pick the lowest `thinking_level` that passes your quality bar." | "Before switching to a larger or smaller model, tune thinking_level." · "Then pick the lowest thinking_level that passes your quality bar." | same · browser |
| A12 | "Two of the three use the words 'quality bar'. None of the pages tells you to choose from a public ranking." | The author's reading of A1 to A11 and the three pages. OpenAI and Google use "quality bar"; Anthropic's page does not. No page opened mentions a leaderboard. | author's count |

### B. Families, speed labels, names

| # | Claim | Quote | Source |
|---|---|---|---|
| B1 | Anthropic's current models and their order | table "Latest models": Claude Fable 5.2, Claude Opus 5.6, Claude Sonnet 5.6, Claude Haiku 5.5 | platform.claude.com/docs/en/models/overview · fetch |
| B2 | Anthropic speed labels Moderate, Moderate, Fast, Fastest | row "Comparative latency": Moderate, Moderate, Fast, Fastest | same |
| B3 | "Relative to the current lineup. Actual latency depends on prompt length, output length, and thinking effort." | exact, footnote "Comparative latency" | same |
| B4 | Prices used as inputs: Opus 5.6 $4 / $20, Haiku 5.5 "From $0.10 / input MTok, From $0.50 / output MTok" | row "Pricing" | same |
| B5 | OpenAI's four models: GPT-6.3 Astra, GPT-6.2 Sol, GPT-6.1 Terra, GPT-6 Luna, no speed label | "Flagship models" cards; each card shows reasoning levels, prices, limits, no speed word. The model-selection page was not searched for a speed label beyond the quotes above. | developers.openai.com/api/docs/models · browser |
| B6 | `gpt-6-luna` $0.10 / $0.50 (cost box of the real-model cell) | Standard text-token prices: input "$0.1", output "$0.5" per million tokens, as returned by a fetch extract of the model page. Not re-read in the browser. | developers.openai.com/api/docs/models/gpt-6-luna · fetch extract |
| B7 | Google's four models and labels: Carbon Deliberate, Neon Moderate, Helium Fast, 3.5 Flash-Lite Fastest | table: "gemini-4-carbon Deliberate … gemini-4-neon Moderate … gemini-helium Fast … gemini-3.5-flash-lite Fastest" | aistudio.google.com/docs/choosing-a-model · browser |
| B8 | "None of the three tables gives a time in seconds." | author's reading of B2, B5, B7 | author's reading |
| B9 | Anthropic: "Each Claude model ID identifies a pinned version of the model." | exact, first sentence | platform.claude.com/docs/en/about-claude/models/model-ids-and-versions · fetch |
| B10 | "Anthropic does not update the weights or configuration of an existing model ID. When an updated version is available, it ships under a new model ID." | exact | same |
| B11 | "Model weights are fixed for a given ID, but the serving infrastructure around the model can change over time." | exact | same |
| B12 | Google stable: "Stable models usually don't change. Most production apps should use a specific stable model." | exact | aistudio.google.com/docs/models · browser |
| B13 | Google latest: "This alias will get hot-swapped with every new release of a specific model variation. A 2-week notice will be provided through email before the version behind latest is changed." Example `gemini-flash-latest` | exact; "For example: gemini-flash-latest." | same · browser |
| B14 | OpenAI's models page lists one ID per model, such as `gpt-6.2-sol`; the pages opened do not say whether what is behind an ID can change | The models page and the GPT-6.2 Sol page (fetch extract) show "Model ID gpt-6.2-sol" and no snapshot section. Tagged not-public in the lesson. This is "not stated on the pages opened", not proof that OpenAI states it nowhere. | developers.openai.com/api/docs/models (browser), /models/gpt-6.2-sol (fetch extract) |

### C. Deprecation

| # | Claim | Quote | Source |
|---|---|---|---|
| C1 | "For publicly released models, Anthropic gives at least 60 days’ notice before retirement." | exact | platform.claude.com/docs/en/about-claude/model-deprecations · fetch |
| C2 | After retirement "requests to it fail" | "Once the model is retired, requests to it fail." | same |
| C3 | `claude-opus-4-5-20251101` deprecated 23 November 2026, retires 22 January 2027 | status table row: "claude-opus-4-5-20251101 · Deprecated · November 23, 2026 · January 22, 2027" | same |
| C4 | OpenAI: "Generally available models: At least 6 months." | exact, under "we provide the following minimum notice periods before model retirement" | developers.openai.com/api/docs/deprecations · browser |
| C5 | OpenAI preview models "may be retired with much shorter notice, such as 2 weeks." | "Preview models, identified by preview in the model name, may be retired with much shorter notice, such as 2 weeks." | same · browser |
| C6 | Google: "We will communicate the exact shutdown date to users with advance notice" | "We will communicate the exact shutdown date to users with advance notice to ensure a smooth transition to a replacement model." | aistudio.google.com/docs/deprecations · browser |
| C7 | Google preview models "will be deprecated with at least 2 weeks notice." | "Preview models will typically have billing enabled, might come with more restrictive rate limits and will be deprecated with at least 2 weeks notice." | aistudio.google.com/docs/models · browser |
| C8 | "API requests to gemini-4-argon from existing projects automatically route to gemini-4-carbon at Gemini Carbon rates." from 15 December 2026 | "Effective December 15, 2026, API requests to gemini-4-argon from existing projects automatically route to gemini-4-carbon at Gemini Carbon rates." | aistudio.google.com/docs/deprecations · browser |

### D. Evaluation and latency guidance (Go deeper)

| # | Claim | Quote | Source |
|---|---|---|---|
| D1 | "Prioritize volume over quality: More questions with slightly lower signal automated grading is better than fewer questions with high-quality human hand-graded evals." | as returned by the fetch extract. **Not re-read in the browser. Stage 4: confirm word for word.** | platform.claude.com/docs/en/test-and-evaluate/develop-tests · fetch extract |
| D2 | "Time to first token (TTFT)", which matters "when you’re using streaming" | "**Time to first token (TTFT):** This metric measures the time it takes for the model to generate the first token of the response, from when the prompt was sent. It’s particularly relevant when you’re using streaming …" | platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-latency · fetch (page Markdown) |
| D3 | "It’s always better to first engineer a prompt that works well without model or prompt constraints, and then try latency reduction strategies afterward." | exact | same |
| D4 | Latency for a hosted model has three parts (network and queueing, wait for first token, the answer token by token) | The author's summary. D2 supports the middle part. The lesson [Tokens and cost] already quotes OpenAI's latency guide for input delaying the first token and output setting the rest. Inferred. | author's summary |
| D5 | Chip Huyen, *AI Engineering* (O'Reilly Media, 2025), chapter 4 has sections "Model Selection Workflow", "Model Build Versus Buy", "Navigate Public Benchmarks" | ToC lines under "4. Evaluate AI Systems": "Model Selection", "- Model Selection Workflow", "- Model Build Versus Buy", "- Navigate Public Benchmarks". Publisher and year from the repository README: "Chip Huyen, AI Engineering. O'Reilly Media, 2025." The chapter itself was not read. | github.com/chiphuyen/aie-book (ToC.md, README) · fetch |

### E. In the wild

**Thumbtack** (arxiv.org/abs/2504.04277, abstract page, browser). Title "Beyond the Hype: Embeddings vs. Prompting for Multiclass Classification Tasks". Authors Marios Kokkodis, Richard Demsyn-Jones, Vijay Raghavan. v1 5 April 2025, v3 11 November 2025. Every quotation in the card is from the abstract:

- "we build embeddings-based softmax models that predict the professional category (e.g., handyman, bathroom remodeling)"
- "We then compare against prompts that ask state-of-the-art LLM models to solve the same problem."
- "the embeddings approach outperforms the best LLM prompts in terms of accuracy, calibration, latency, and financial cost"
- "the embeddings approach has 49.5% higher accuracy than the prompting approach"
- "the embeddings approach is 14 and 81 times faster than prompting in processing images and text respectively, while under realistic deployment assumptions, it can be up to 10 times cheaper"
- "we deployed a variation of the embeddings approach, and through A/B testing we observed performance consistent with our offline analysis"
- "for multiclass classification problems that can leverage proprietary datasets, an embeddings-based approach may yield unequivocally better results"

Only the abstract was read, not the paper's body. The card's "years of requests that staff already labelled" in the `turn` question is the scenario put to the reader, not a claim about Thumbtack. "It could win only because they had labelled data of their own" is marked "Our reading". It is a preprint.

**Grab** (engineering.grab.com/llm-powered-data-classification, browser). Editor's note: "originally published in October 2023 and has been updated …". Page date in `research/in-the-wild.md`: 15 July 2024.

- "The data governance team provided classification rules and used regex classifiers, alongside the third-party tool’s own machine learning classifiers, to discover sensitive information."
- "The third-party tool did not allow customisations of its machine learning classifiers, and the regex patterns produced too many false positives during our evaluation."
- "Building in-house classifiers would require a dedicated data science team to train a customised model."
- "They would need to invest a significant amount of time to understand data governance rules thoroughly and prepare datasets with manually labelled training data."
- "They can express governance requirements through text prompts, and the LLM can be customised effortlessly without code or model training."
- "Regarding classification accuracy, we found that it is surprisingly accurate with its great semantic understanding."
- "For acknowledged tables, users on average change less than one tag."
- "Cost wise, for the current load, it is extremely affordable contrary to common intuition."

The page writes "GPT3.5"; the card writes GPT-3.5 outside quotation marks. "Grab had no labelled data and no team to produce it" is the author's reading of the third and fourth quotes. Grab already has a card for another lesson (`grab-limits-shaped-design`); the new card `grab-llm-replaced-regex` has a different angle.

## Widget and flow spec

One file, `widgets/choosing-a-model.js`. It defines the element `<choice-board>` and registers the flow `choose-model`. The lesson has:

```html
<choice-board id="board"></choice-board>
<flow-player flow="choose-model" input-from="#board" title="Twenty messages, three candidates, one winner"></flow-player>
```

Rules that must hold:

- The three candidates' answers come from the supplied Python (`code/_lib/llm.py` and `code/_lib/model_choice.py`) run in Pyodide. Do not reimplement the keyword rules, naive Bayes or the stand-in in JavaScript.
- The decision (limits, bar, cheapest, fastest, tie to the first row) is plain arithmetic over those answers and is done in JavaScript, live, with no Python run. It must give the same result as `decide` in the lesson's step 3.
- So that the board works at once, embed the default answers (the table under "Default data" below) in the widget. They were produced by the Python on 2026-12-25. Python is needed only after the reader edits or adds a message text.
- Never show a row as Claude, GPT or Gemini. The third row is always called **stand-in**.

### `<choice-board id="board">`

State: `examples` (list of `{text, label, kind}`), `answers` (per text: `{rules, bayes, standin, in, out, delay}`), `settings`.

Layout, top to bottom (stack on a phone; do not rely on left or right):

1. **Result table**, one row per candidate, in this order: rules, bayes, stand-in. Columns: candidate · passed (`14/20`) · $ per 1,000 (4 decimals under $0.10, else 2) · slowest (`5.00 s`) · mean · status. Status is `winner` (accent colour, the only accent on the board), `still in`, or `out: <reasons joined by ", ">`. Under the table one line: "No candidate passes. That is a result: improve a candidate, find another, or change a limit knowingly." when there is no winner, else "Winner: bayes. Cheapest of the candidates that pass every limit and the bar." When the winner tied with another on cost and slowest, add "Tie on cost and speed: the first listed wins."
2. A fixed note under the table: "None of these is Claude, GPT or Gemini. stand-in: rules where a hosted model would go. Its tokens are estimated and its delays are simulated."
3. **Settings** (each change recomputes the table at once):
   - `quality bar`: range 0 to 100%, step 5, default 70. Shown as "70% = 14 of 20".
   - `Hinglish messages that must pass`: number 0 to the count of hinglish examples, default 3.
   - `slowest call allowed (seconds)`: number, step 0.5, default 2.
   - `customer text may leave our servers`: checkbox, default on.
   - `tokens the longest input needs`: number, default 2,000.
   - `stand-in price, $ per million tokens`: two numbers, input default 0.10, output default 0.50, and two buttons: **Small-model price** (0.10 / 0.50, labelled "Claude Haiku 5.5 list price") and **Top-tier price** (4 / 20, labelled "Claude Opus 5.6 list price"). A note: "A price changes the cost column only. The answers are still the stand-in's."
   - `own-server cost, $ per 1,000 calls` for rules and for bayes: two numbers, default 0. Note: "Running your own code is not free. Put your estimate here."
   - **Reset** restores the default examples and settings.
4. **Examples table**, one row per message, numbered from 1: text (editable input) · label (select: billing, delivery, account, other) · kind (select: plain, negation, hinglish, two issues) · three marks, one per candidate: a tick, or a cross with the wrong answer beside it (`✗ billing`), with `aria-label` "rules: wrong, answered billing". A row whose text was edited and not yet run shows "not run" in place of the marks and counts as failed for all three until run. Buttons: **Add a message** (blank text, label other, kind plain), **Remove** per row (keep at least 4 rows), and **Run the candidates**, enabled only when some text has no answers.
5. A status line (`role="status"`) for Python loading.

Arithmetic (must match the lesson's Python):

- `passed` = examples whose answer equals the label. `total` = number of examples.
- cost per 1,000: rules and bayes: their "own-server cost" setting. stand-in: `sum(in × price_in + out × price_out) ÷ 1,000,000 ÷ total × 1000`.
- delays: rules and bayes 0 for every example; stand-in the `delay` of each text. `slowest` = max, `mean` = average.
- facts: rules and bayes `hosted: false`, `context: none`; stand-in `hosted: true`, `context: 1,000,000`.
- reasons, in this order: "sends data outside" if hosted and the checkbox is off · "fails Hinglish" if hinglish passes < the setting · "too slow" if slowest > the limit · "context too small" if context is a number and < the setting.
- a row with no reasons and `passed ÷ total < bar` gets the single reason "below the bar: 13/20".
- winner = among rows with no reasons, the smallest `(cost per 1,000, slowest)`; on a full tie the earlier row.

Changing a label or a kind recomputes at once (answers are kept per text). Changing a text clears that row's answers.

**Run the candidates**: fetch `code/_lib/llm.py` and `code/_lib/model_choice.py` once (as `loadLib` in `js/components/py-cell.js` does) and call `LA.py.run(HARNESS, {setup: [llm.py, model_choice.py, {label: 'the texts', code: 'import json\nTEXTS = json.loads(' + JSON.stringify(JSON.stringify(texts)) + ')'}], onStatus})` with no keys. `HARNESS`:

```python
import json as _json
_out = {}
for _t in TEXTS:
    _a = standin_answer(_t)
    _out[_t] = {"rules": rules_predict(_t), "bayes": bayes_predict(_t), "standin": _a["label"],
                "in": _a["input_tokens"], "out": _a["output_tokens"], "delay": simulated_delay(_t)}
print("\x1eANSWERS" + _json.dumps(_out, ensure_ascii=False))
```

Send only the texts that have no answers. An empty text is not sent: show "Write the message first." on that row. Limit: 40 messages.

Value and events: `el.value` returns a JSON string of `{examples, answers, settings}`. The board dispatches a bubbling `input` event on every change, so the flow player rebuilds. It marks Play on the first change (the shell does that on the first input or click in the section).

### Default data (verify against the Python)

Totals with the defaults: rules 14/20, bayes 15/20, stand-in 12/20. Stand-in tokens: 3,866 in, 466 out. Stand-in delays sum to 20.2 s: mean 1.01 s, slowest 5.0 s.

| # | label | kind | rules | bayes | stand-in | in | out | delay s | text |
|---|---|---|---|---|---|---|---|---|---|
| 1 | billing | plain | billing | billing | billing | 190 | 8 | 0.9 | I was charged twice for the same order. |
| 2 | billing | plain | billing | billing | billing | 191 | 8 | 0.6 | Please send me the invoice for last month. |
| 3 | delivery | plain | delivery | delivery | delivery | 194 | 9 | 0.7 | My parcel has not arrived and the tracking page is stuck. |
| 4 | delivery | plain | delivery | billing | delivery | 190 | 9 | 1.2 | I need the tracking link for my order. |
| 5 | account | plain | account | account | account | 193 | 8 | 0.7 | I forgot my password and the reset email never comes. |
| 6 | account | plain | account | account | account | 194 | 8 | 1.2 | The OTP is not coming to my phone, so I cannot sign in. |
| 7 | other | plain | other | other | other | 187 | 58 | 0.6 | Do you have a store in Pune? |
| 8 | other | plain | other | other | other | 190 | 58 | 0.9 | How do I become a seller on your site? |
| 9 | delivery | negation | billing | billing | delivery | 194 | 9 | 0.5 | I do not want a refund, just tell me where my parcel is. |
| 10 | billing | negation | billing | billing | delivery | 197 | 9 | 0.7 | This is not about delivery. My card was charged after I cancelled. |
| 11 | account | negation | billing | account | billing | 197 | 8 | 0.7 | No problem with the payment. I simply cannot log in since morning. |
| 12 | billing | negation | billing | billing | billing | 200 | 8 | 0.6 | The order arrived fine, no complaints there, but the bill shows a wrong amount. |
| 13 | delivery | hinglish | other | delivery | other | 192 | 58 | 0.7 | Mera saman abhi tak nahi aaya, kab tak aayega? |
| 14 | billing | hinglish | other | billing | other | 196 | 58 | 0.9 | Paise kat gaye par order confirm nahi hua, paisa wapas chahiye. |
| 15 | account | hinglish | other | account | other | 193 | 58 | 0.7 | Khata khul nahi raha, baar baar galat bata raha hai. |
| 16 | delivery | hinglish | other | delivery | other | 191 | 58 | 0.6 | Bhai teen din ho gaye, saman kahan pahuncha? |
| 17 | billing | two issues | billing | account | billing | 194 | 8 | 0.8 | I was charged twice and I also cannot log in to check. |
| 18 | delivery | two issues | delivery | account | delivery | 193 | 9 | 1.1 | The parcel is late and the app keeps logging me out. |
| 19 | billing | two issues | billing | account | account | 196 | 8 | 5.0 | Cannot sign in, and my refund from last week is still missing. |
| 20 | billing | two issues | billing | billing | delivery | 194 | 9 | 1.1 | You delivered the wrong item and I want my money back. |

Three texts to test the Python path: "Refund chahiye bhai" → rules billing, bayes billing, stand-in billing, 185 in, 8 out, 0.8 s. "My package never showed up." → rules other, bayes delivery, stand-in other, 187 in, 58 out, 0.6 s. "hello" → rules other, bayes billing, stand-in other, 181 in, 59 out, 1.1 s.

### Numbers the board must show for the steps in Play

| State | rules | bayes | stand-in | Winner |
|---|---|---|---|---|
| Defaults | 14/20 · $0 · 0 s · out: fails Hinglish | 15/20 · $0 · 0 s · winner | 12/20 · $0.0310 · slowest 5.00 s, mean 1.01 s · out: fails Hinglish, too slow | bayes |
| Bar 80% | out: fails Hinglish | out: below the bar: 15/20 | out: fails Hinglish, too slow | none |
| Bar 70%, Hinglish 0 | winner (tie on cost and speed with bayes, first listed) | still in | out: too slow | rules |
| Same, and message 18 relabelled account | 13/20 · out: below the bar: 13/20 | 16/20 · winner | 11/20 · out: too slow | bayes |
| Defaults, then Top-tier price | unchanged | unchanged | $1.24 per 1,000 (1.2392) | bayes |
| Defaults, "may leave our servers" off | unchanged | winner | out: sends data outside, fails Hinglish, too slow | bayes |

### Flow `choose-model`

Input: the board's `value`. If any example has no answers, throw `Object.assign(new Error('Press Run the candidates on the board first.'), {notReady: true})`. No `code` panel. Drawing: the 20 (or N) messages as a grid of small squares; three lanes, one per candidate, each ending in a counter; then four gates in a row (data rule, Hinglish, latency, context), then the bar, then a podium box. On a narrow player stack these top to bottom. Keep ids stable: `m1…mN` for squares, `c-rules`, `c-bayes`, `c-standin` for candidate boxes, `g-data`, `g-lang`, `g-time`, `g-context`, `g-bar`, `win`.

Steps (captions use the board's live numbers; the defaults are shown):

1. "20 messages, each with the queue a person chose." Squares only, coloured by kind in muted tones with a legend. `data`: per message `{text, label, kind}`.
2. "rules answers all 20: 14 pass." Squares copy into the rules lane; failed ones are marked in the `--bad` colour. `why`: "The 6 failures: 2 negation, 4 Hinglish." (computed by kind). `data` for a failed square: `{text, wanted, got}`.
3. "bayes answers all 20: 15 pass." Same, bayes lane.
4. "stand-in answers all 20: 12 pass. It costs $0.0310 per 1,000 and its slowest call took 5.00 s." `why`: "Estimated tokens at the price you set. Simulated delays."
5. "Gate 1, the data rule: may customer text leave your servers?" With the default (yes) nobody drops. If off, stand-in drops out and its box dims and moves below the gate with the label "sends data outside".
6. **Ask before drawing gate 2**: `q`: "Gate 2: at least 3 of the 4 Hinglish messages must pass. Which candidates are still in after it?" `choices`: built from the candidates still in before this gate, as the possible sets, for the defaults: "all three", "only bayes", "rules and bayes", "none"; `accept`: the true set ("only bayes"); `reveal`: "rules passed 0 of 4 and the stand-in 0 of 4. bayes passed 4 of 4." Then the step: "Gate 2, language: rules and stand-in drop out." (Do not put hinglish counts in step 5's `data`.)
7. "Gate 3, latency: the slowest call may take 2 s." Draws each remaining candidate's slowest and mean against the limit line; drops any that fail. With the defaults nobody new drops (the stand-in is already out; show "would also fail: 5.00 s" dimmed beside it).
8. "Gate 4, context: the longest input needs 2,000 tokens." Nobody drops with the defaults.
9. "The bar: 70% is 14 of 20." Drops candidates that passed the gates and are below the bar, with "below the bar: 13/20".
10. **Ask before drawing the winner**: `q`: "Who wins?" `choices`: the three names and "nobody"; `accept`: the winner's name or "nobody"; `reveal`: for the defaults "bayes: it is the only candidate left. With more than one left, the cheapest wins, then the fastest." When several are left, the reveal names the costs compared. Then the step: "Winner: bayes." with the `why` line "rules: fails Hinglish. stand-in: fails Hinglish, too slow." built from the reasons. When nobody wins: "No winner. No candidate passes every limit and the bar."

The answer to an ask must not appear in the previous step's `data`.

## Numbers and outputs quoted in the prose

All produced by `python3` on 2026-12-25 from `code/_lib/model_choice.py`, and the same in Pyodide (checked for the three pass counts and the 20.2 s total).

| Where | Number | Real output |
|---|---|---|
| Predict reveal | $1,239 against $31 for a million messages | 3,866 in + 466 out per 20 messages → Opus 5.6 ($4/$20): $1,239.20 per million messages; Haiku 5.5 ($0.10/$0.50): $30.98. Computed by this lesson from the stand-in's estimated tokens, not a vendor figure. |
| Predict | "40 times as much per token" | $4 ÷ $0.10 and $20 ÷ $0.50 |
| Play and step 1 | rules 14/20, six failures: 2 negation, 4 Hinglish | step 1 output |
| Catch-up token-pricing | 193 tokens in, 23 out, $0.00062 for 20, $0.031 per 1,000 | 3,866 ÷ 20 = 193.3; 466 ÷ 20 = 23.3; $0.0006196; $0.03098 |
| Catch-up latency | mean 1.01 s, nineteen at 1.2 s or less, one at 5.0 s | sorted delays: 0.5, 0.6×4, 0.7×6, 0.8, 0.9×3, 1.1×2, 1.2×2, 5.0 |
| Step 2 table | rules 14/20 0.0000 0.00s 0.00s · bayes 15/20 0.0000 0.00s 0.00s · stand-in 12/20 0.0310 5.00s 1.01s | exact |
| Step 3 | rules out: fails Hinglish · bayes still in · stand-in out: fails Hinglish, too slow · winner: bayes | exact |
| Step 3 experiments | bar 0.80 → winner None (bayes "below the bar: 15/20") · min_hinglish 0 → winner rules | exact |
| Step 4 | rules $50.00, bayes $65.00, stand-in $120.00 mistakes; totals $50.00, $65.00, $120.03; bayes misses 2 billing of 5, rules 1 billing of 6 | exact |
| Step 4 prose | Opus price $1.24 per 1,000; one billing miss in twenty = $25 per 1,000; "twenty times what it costs" | $1.2392; 0.50 ÷ 20 × 1000 = 25; 25 ÷ 1.24 = 20.2 |
| Break it 1 | rules 8/8, 2/4, 0/4, 4/4 · bayes 7/8, 3/4, 4/4, 1/4 · stand-in 8/8, 2/4, 0/4, 2/4 | exact |
| Break it 2 | rules 14/20 → 14/20 · bayes 15/20 → 14/20 | exact |
| Real-model cell, no key | 12 of 20 | exact; the printed times are measured and are not quoted |
| Cost box | at most about $0.014 | 20 × (1,500 × $0.10 + 1,024 × $0.50) ÷ 1,000,000 = $0.01324. The 1,500 input tokens per request is the author's allowance, not a measurement: the stand-in estimates about 193, and a real request adds the vendor's own tool-use overhead. |
| Go deeper, by hand | 36 lines, 10 billing, 10 delivery, vocabulary 132, 62 and 52 words; word counts in the table; scores −36.54 and −38.21 | exact |
| Go deeper, more data | 15 → 16; 4 fixed, 3 broken, 2 of the 3 are billing messages | exact (broken: invoice, "No problem with the payment", "The order arrived fine") |
| Go deeper, cascade | rules 14, bayes 15, cascade 18; the two left are the negations | exact |
| Go deeper, percentile | p50 0.7, p95 1.2, slowest 5.0; rank 19 | exact |
| Play step 4 | relabel message 18 → rules 13/20, bayes 16/20 (stand-in 11/20) | computed |

## Could not confirm

- **A real model's results on the 20 examples.** No key was used. The lesson shows no recording and says so.
- **`gpt-6-luna` at $0.10 / $0.50** (cost box) was read through a fetch extract only, not in the browser. See B6.
- **OpenAI on pinning.** Whether an OpenAI model ID such as `gpt-6.2-sol` is a fixed snapshot is not stated on the two pages opened. The lesson says only that, with a not-public tag.
- **Anthropic develop-tests quotation (D1)** came through a fetch extract and was not re-read in the browser.
- **The body of the Thumbtack paper.** Only the abstract was read.
- **Chip Huyen, chapter 4.** Only the table of contents and the README were opened.
- **The tool-use token overhead of `claude-haiku-5-5` and `gpt-6-luna`**, hence the allowance in the cost box.
- No Karpathy video chapter matches this lesson, so none is given.

## What's new entries to consider (not added)

1. `date`: 2026-12-15 · `title`: Google routes a deprecated Gemini model to its successor · `what`: From 15 December 2026, requests to `gemini-4-argon` from existing projects are answered by `gemini-4-carbon` and billed at Gemini Carbon rates. · `why`: The model ID in your code can stay the same while a different model answers at a different price. Log the `model` field of every response and re-run your examples. · `solidity`: Shipped · `lessons`: [8-building/choosing-a-model] · `source`: https://aistudio.google.com/docs/deprecations
2. `date`: 2026-11-23 · `title`: Claude Opus 4.5 retires on 22 January 2027 · `what`: Anthropic deprecated `claude-opus-4-5-20251101` on 23 November 2026, with `claude-opus-5-6` or `claude-opus-5-5` as replacements. · `why`: 60 days is the minimum notice Anthropic gives for publicly released models. · `solidity`: Shipped · `lessons`: [8-building/choosing-a-model] · `source`: https://platform.claude.com/docs/en/about-claude/model-deprecations

## Notes for later stages

- **Files.** Lesson `lessons/8-building/choosing-a-model.md`; script `code/8-building/choosing-a-model.py` (runs with no key; `--real` sends the 20 examples through `chat()`); supplied library `code/_lib/model_choice.py` (new); note `content/notes/8-building/choosing-a-model.html`; exam `exams/8-building/choosing-a-model.md`; catch-up cards `eval-basics` and `latency-percentile` (new); 13 glossary entries, 2 wild cards and 10 new resources added through `tools/add.py`, and the `lessons` lists of `anthropic-model-ids-versioning` and `grab-llm-classification-post` extended.
- **Glossary entries are already in `content/glossary.json`** and point at this unpublished lesson: candidate, eval, exact-match, baseline, latency, p95, hard-limit, quality-bar, leaderboard, naive-bayes, model-id, deprecation, cascade. If this lesson is not published soon, the orchestrator may want to hold them back.
- **Catch-up pointers.** `eval-basics` and `latency-percentile` point at this lesson's `~the-idea`, because the lessons that own them (`8-building/first-eval`, `12-production/measuring-latency`) are not written. Move the pointers when they are.
- **Cells load the library with `uses="llm,model_choice"`**, not with the `llm` attribute, so no key reaches them and the stand-in always answers. The library also passes `provider="standin"`. Only the cell `m1-real` has the `llm` attribute and can spend money.
- **Cells that need another cell print that cell's output first** (steps 3 and 4 and both Break it cells repeat the step 1 or step 2 output above their own). If that looks noisy in the browser, the fix is in the shell, not the lesson.
- **The fake clock.** `CLOCK` is one shared object that only ever moves forward. Each row is timed by differences, so earlier runs do not matter.
- **Reader edits to `KEYWORDS` in step 1** flow into the Break it 2 cell and the Go deeper cells that need `s1-score`, and not into step 2's harness, which uses the supplied rules. The numbers in the prose assume unchanged keywords.
- **Step 3's check** rejects a fixed number in place of `limits["max_slowest_s"]`, `mean_s` in place of `slowest_s`, `>=`, a bar compared with the pass count, `<=`, a key of cost alone, of passes, and of (slowest, cost). All were run; see the wrong-answer runs in the author's scratch folder (`wrong.py`).
- **Raw Python errors a reader can hit before a check runs**: step 1 `keywords in text` (TypeError, decoded in hint 1); Go deeper `d1-bayes` (KeyError, ValueError, decoded in hint 2); `d4-percentile` (TypeError, IndexError, decoded in the hints).
- **Length.** The core is about 2,150 words of prose by the same count that gives 1,960 for Tokens and cost. Honest estimate 21 to 23 minutes. First cuts if it must come down: the second paragraph of the Predict reveal, the tie explanation after step 3 (move to Go deeper), and the third paragraph after step 4.
- **Links to lessons not yet written**: `8-building/first-eval`, `8-building/when-not-to-use-an-llm`, `11-evals/sample-size-and-confidence`, `12-production/routing-cheap-and-strong`, `12-production/measuring-latency`, `7-inference/self-hosting-against-an-api`. All six ids exist in `content/curriculum.json`.
- **Exam.** Question 1 is the cumulative question from the brief. Question 11 is the one the lesson cannot answer. Questions 4 (c) and 13 rely on Go deeper.
- **Another draft exists in the same module** (`code/8-building/first-api-call.py` appeared while this lesson was written). This lesson does not link to it.
