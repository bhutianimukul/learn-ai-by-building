# Claims sheet: 8-building/prompt-versioning

Stage 1, written 2026-12-25. Every page below was opened in the preview browser on that date. Vendor doc pages (OpenAI, Anthropic, Langfuse) were read as Markdown by adding `.md` to the address. No model was run for this lesson, local or hosted. No API key was looked for or used.

## What is measured, and what is not

- Every reply on the page comes from `code/_lib/prompt_runs.py`, the recording made for `8-building/prompting-clear-instructions` (SmolLM2-1.7B-Instruct, and v3 on the 135M and 360M models; greedy; one run each). This lesson imports from that file and changes nothing in it.
- The ids, the gate decisions, the request logs and every count are computed by the lesson's own code from that recording.
- The stand-in is never used to show an effect of a prompt. The one `llm` cell says that without a key the stand-in scores 0 of 6 and that this says nothing about the prompt.
- No effect is claimed for Claude or GPT.
- The lesson says how small the test is: "Six inputs make a rough gate", and for the 5 against 4 in Break it 2: "One input changed, in one run, so do not conclude that the two sentences are bad in general."

## Dependency on the sibling lesson (check before publishing)

`code/_lib/prompt_registry.py` and `code/8-building/prompt-versioning.py` import these names from `code/_lib/prompt_runs.py`: `INPUTS`, `INSTRUCTIONS`, `RUNS`, `SIZES`, `score`, `compare`, `recorded_prompt`. All seven existed when this sheet was finished. The lesson relies on these recorded facts. If the sibling's author changes any, numbers in this lesson change:

- `score(RUNS[v])["passed"]` for v0 to v5 is 2, 0, 4, 5, 5, 3; failures are as in the table under "Numbers and outputs".
- `score(RUNS["dont"])` is 4 of 6 with `search` failing on `on_topic`, and `RUNS["dont"][5]` is `"Cats and Search: A Slow Tale"`.
- `score(SIZES["SmolLM2-360M-Instruct"])` is 0 of 6, and `SIZES["SmolLM2-135M-Instruct"]` is 0 of 6.
- `recorded_prompt(v, text)` is `INSTRUCTIONS[v] + "\n\n" + text`, and for v5 the text sits between `<report>` tags. The script asserts that `render(TEMPLATES[v], text=...)` equals it for v0, v3 and v5 on all six inputs.
- Every id in the lesson is a hash of an `INSTRUCTIONS` text. One changed character in `INSTRUCTIONS["v0"]` to `["v5"]` changes the ids quoted in the prose, the hand notes, the summary note, the glossary and the exam.

The catch-up card `prompt-eval-set` points at `8-building/prompting-clear-instructions~play`, which is a draft today.

## Claims and sources

### Chip Huyen (the plan's source)

| Claim | Quote | Source |
|---|---|---|
| Chapter 5 has a section on organising and versioning prompts | "- Organize and Version Prompts \| 233 \|" under "**5. Prompt Engineering** \| 211 \|", inside "Prompt Engineering Best Practices" | https://raw.githubusercontent.com/chiphuyen/aie-book/main/ToC.md (same file as https://github.com/chiphuyen/aie-book/blob/main/ToC.md) |

The book's text is paid and was not read. The lesson quotes nothing from it and cites only the table of contents.

### OpenAI

| Claim in the lesson | Quote | Source |
|---|---|---|
| Prompts in code | "Store production prompts in your application code. Code-managed prompts let you use typed inputs, code review, tests, and your normal deployment process to change model behavior." | https://developers.openai.com/api/docs/guides/prompt-engineering section "Version prompts in code" |
| Typed values | "Use typed function arguments or schemas for dynamic values such as customer data, files, or task options." | same |
| Staged releases | "Roll out prompt changes through your deployment system, using feature flags or configuration when you need staged releases." | same |
| Pin snapshots | "Pinning your production applications to specific [model snapshots] (like `gpt-4.1-2025-04-14` for example) to ensure consistent behavior" | same page, introduction |
| Output is not deterministic | "Because the content generated from a model is non-deterministic, prompting to get your desired output is a mix of art and science." | same |
| Hosted prompt objects shut down | "The `/v1/prompts` endpoint and reusable prompt objects [shut down] on November 30, 2026." | https://developers.openai.com/api/docs/guides/prompting/migrate-from-prompt-object |
| A request named a prompt by id and version | The page's "Legacy request with a prompt ID": `prompt={"id": prompt_id, "version": "1", "variables": {...}}` | same |
| History cannot be recovered from logs | "This can recover text from a run, but it does not restore the original template or version history." | same |
| The argument for the repository | "You get tighter engineering control: prompts live with the product code, changes go through PRs, tests and evals can run in CI, and rollout or experimentation can be managed through your own config or feature flags." | same, "What you gain" |
| One module | "Don't scatter prompts inline across the codebase. Create a small `prompts/` module, keep each prompt as a named builder function, and add lightweight eval fixtures so prompt changes are reviewed like product logic." | same |
| Notice date and replacement | Table row under "Past deprecations", columns "Shutdown date \| Affected model or feature \| Listed replacement \| Notice date": "**Nov 30, 2026** \| `/v1/prompts` and reusable prompt objects \| [Move prompts into code] \| Jun 3, 2026" | https://developers.openai.com/api/docs/deprecations |
| GPT-6 Luna price | "Input \| $0.1 \| 1M tokens", "Output \| $0.5 \| 1M tokens" | https://developers.openai.com/api/docs/models/gpt-6-luna |
| Snapshots (used in the glossary wording only) | "Snapshots let you lock in a specific version of the model so that performance and behavior remain consistent." | same |

### Anthropic

| Claim | Quote | Source |
|---|---|---|
| A model id is pinned | "Each Claude model ID identifies a pinned version of the model. When you use a model ID in an API request, the underlying model remains constant for the lifetime of that ID." | https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions |
| No silent weight change | "Anthropic does not update the weights or configuration of an existing model ID. When an updated version is available, it ships under a new model ID." | same |
| Earlier aliases | "On the Claude API, the Claude 4.5 models also have shorter aliases, such as `claude-haiku-4-5`. Each alias points to the most recent dated snapshot for its minor version." Example id on the page: `claude-haiku-4-5-20251001` | same |
| Serving stack can change behaviour | "Occasionally, infrastructure updates produce minor differences in observable behavior even when the model ID and weights have not changed." | same, "Model weights versus serving infrastructure" |
| Retirement | "**Retired:** The model is no longer available for use. Requests to retired models fail." and "Once the model is retired, requests to it fail." | https://platform.claude.com/docs/en/about-claude/model-deprecations |
| Cache key is a hash of the prefix | "Marking a block with `cache_control` writes exactly one cache entry: a hash of the prefix ending at that block." and "Because the hash is cumulative, covering everything up to and including the breakpoint, changing any block at or before the breakpoint produces a different hash on the next request." | https://platform.claude.com/docs/en/build-with-claude/prompt-caching |
| A timestamp in front defeats the cache (supports the "request id in front" row; not quoted) | "The timestamp differs, so the prefix hash at block 6 differs." | same |
| Minimum cacheable length | Table "Minimum prompt length": "512 tokens \| … Claude Haiku 5.5" | same, "Cache limitations" |
| Haiku 5.5 prices | "Claude Haiku 5.5 (for prompts up to 100,000 tokens) \| $0.10 / MTok \| $0.125 / MTok \| $0.20 / MTok \| $0.01 / MTok \| $0.50 / MTok" (columns: base input, 5m cache writes, 1h cache writes, cache hits and refreshes, output) | https://platform.claude.com/docs/en/about-claude/pricing |
| "at most about $0.004" a run of the optional cell | Ours: 6 × (300 × 0.10 + 1,024 × 0.50) ÷ 1,000,000 = $0.00325, rounded up. The 300 input tokens are an allowance, not a measurement | computed |

### Langfuse and MLflow

| Claim | Quote | Source |
|---|---|---|
| Versions and labels | "In Langfuse, version control & deployment of prompts is managed via `versions` and `labels`." "Each prompt version is automatically assigned a `version ID`." | https://langfuse.com/docs/prompt-management/features/prompt-version-control |
| Production label is the default | "When using a prompt without specifying a label, Langfuse will serve the version with the `production` label." | same |
| Rollback | "You can quickly rollback to a previous version by setting the `production` label to that previous version in the Langfuse UI." | same |
| No silent fallback (used in the resource note) | "If no version carries the requested label, the request fails with `404 Not Found`. Langfuse never silently falls back to `production` or `latest`" | same |
| The argument for a registry service | "With prompts in code, a simple text change requires engineering involvement, code review, and a full deployment cycle, turning a 2-minute update into hours or days of waiting." | https://langfuse.com/docs/prompt-management/overview |
| Open source; SDK caches prompts | "Manage and version your prompts in Langfuse (open source). When retrieved, they are cached by the Langfuse SDKs for low latency." | same, page description |
| MLflow versions are immutable | "Track the evolution of your prompts with Git-inspired commit-based versioning and side-by-side comparison with diff highlighting. Prompt versions in MLflow are immutable, providing strong guarantees for reproducibility." | https://mlflow.org/docs/latest/genai/prompt-registry/ |
| MLflow alias | "Alias: An mutable named reference to the prompt. For example, you can create an alias named production to refer to the version used in your production system." | same |
| MLflow commit message and holes | "Commit Message: A description of the changes made in the prompt version, similar to Git commit messages." "Prompt template text can contain variables in {{variable}} format." | same |
| MLflow is open source | "MLflow is the largest open source AI engineering platform for agents and LLMs." | https://mlflow.org/docs/latest/genai/ |

### The two incidents (In the wild)

Card `anthropic-three-changes-one-symptom`. Source: https://www.anthropic.com/research/april-23-postmortem , "An update on recent Claude Code quality reports", page shows "Published Apr 23, 2026".

| Claim | Quote |
|---|---|
| Three changes, not the API | "We’ve traced these reports to three separate changes that affected Claude Code, the Claude Agent SDK, and Claude Cowork. The API was not impacted." |
| Change 1 | "On March 4, we changed Claude Code's default reasoning effort from high to medium … We reverted this change on April 7" |
| Change 2 | "On March 26, we shipped a change to clear Claude's older thinking from sessions that had been idle for over an hour … A bug caused this to keep happening every turn for the rest of the session instead of just once … We fixed it on April 10." |
| Change 3 | "On April 16, we added a system prompt instruction to reduce verbosity. In combination with other prompt changes, it hurt coding quality and was reverted on April 20." |
| Why it was hard to see | "Because each change affected a different slice of traffic on a different schedule, the aggregate effect looked like broad, inconsistent degradation. While we began investigating reports in early March, they were challenging to distinguish from normal variation in user feedback at first, and neither our internal usage nor evals initially reproduced the issues identified." |
| Resolved | "All three issues have now been resolved as of April 20 (v2.1.116)." "As of April 23, we’re resetting usage limits for all subscribers." |
| What they changed | "We will run a broad suite of per-model evals for every system prompt change to Claude Code, continuing ablations to understand the impact of each line, and we have built new tooling to make prompt changes easier to review and audit. We've additionally added guidance to our CLAUDE.md to ensure model-specific changes are gated to the specific model they're targeting. For any change that could trade off against intelligence, we'll add soak periods, a broader eval suite, and gradual rollouts so we catch issues earlier." |

The card says "For about a month in 2026": the post says "Over the past month". The same post is the source of the sibling lesson's card `anthropic-one-prompt-line`, which tells the story of the one prompt line. This card tells the story of the three changes and the release process. The orchestrator may prefer to keep only one of the two on the In the wild page.

Card `xai-grok-unreviewed-prompt-change`. Source: https://x.com/SpaceXSI/status/1923183620606619649 . On 25 December 2026, X shows the posting account as "SpaceX Super Intelligence @SpaceXSI". The text speaks for xAI. X showed the time as "6:38 AM · May 16, 2025" in the browser's time zone; the post says the incident was "yesterday" and "On May 14", so in US time it was posted on 15 May. The lesson and the card give the date 2025-05-16 as shown, and the card does not say "two days later". The full text:

> We want to update you on an incident that happened with our Grok response bot on X yesterday.
> What happened: On May 14 at approximately 3:15 AM PST, an unauthorized modification was made to the Grok response bot's prompt on X. This change, which directed Grok to provide a specific response on a political topic, violated xAI's internal policies and core values. We have conducted a thorough investigation and are implementing measures to enhance Grok's transparency and reliability.
> What we’re going to do next: - Starting now, we are publishing our Grok system prompts openly on GitHub. The public will be able to review them and give feedback to every prompt change that we make to Grok. We hope this can help strengthen your trust in Grok as a truth-seeking AI. - Our existing code review process for prompt changes was circumvented in this incident. We will put in place additional checks and measures to ensure that xAI employees can't modify the prompt without review. - We’re putting in place a 24/7 monitoring team to respond to incidents with Grok’s answers that are not caught by automated systems, so we can respond faster if all other measures fail.

The repository: https://github.com/xai-org/grok-prompts opened (page title "xai-org/grok-prompts: Prompts for our Grok chat assistant and the `@grok` bot on X."). Its README (https://raw.githubusercontent.com/xai-org/grok-prompts/main/README.md) says "We are regularly updating this repository with the system prompts that we use for the Grok chat assistant and various product features across X and grok.com." and lists ten files: seven with links ending `.j2` (among them `grok4_system_turn_prompt_v8.j2` and `grok4p1_thinking_system_turn_prompt_v2.j2`) and three `.txt`. The card does not name the political topic and does not say who made the change, because the statement does not.

### Statements that are ours, not a source's

- The four differences in "The idea" and the table "Where the comparison with code holds, and where it stops" are our analysis.
- "It is tempting to hash or diff only the text" is an opinion, worded as one.
- "An API reply usually names the model that answered": from this course's `first-api-call` lesson and `code/_lib/llm.py` (`raw["model"]` for both providers). Not re-checked on a vendor page today.
- "Git's commit ids are made the same way" (glossary, `fingerprint`): general knowledge, no page opened. A checker may want it removed or sourced.
- The table "In the repository or in a registry service" is our comparison. The only sourced cells are the two quoted arguments above it and the OpenAI shutdown.
- The section "Conversations that began under the old version" and "How strict should the gate be" are engineering advice with no source.

## A What's new entry for the orchestrator to add after the claim check

```json
{
  "date": "2026-11-30",
  "title": "OpenAI shut down its hosted prompt objects",
  "what": "The /v1/prompts endpoint and reusable prompt objects stopped working on 30 November 2026, after a notice on 3 June 2026. A request could name a stored prompt by id and version. OpenAI's listed replacement is to move prompts into application code.",
  "why": "A prompt registry you do not own can disappear, and OpenAI's migration page says old logs do not restore a template or its version history. Keep the source of truth for prompts where you control it.",
  "solidity": "Shipped",
  "lessons": ["8-building/prompt-versioning"],
  "source": {"title": "OpenAI: Migrate from prompt objects", "url": "https://developers.openai.com/api/docs/guides/prompting/migrate-from-prompt-object"}
}
```

## Widget and flow spec

File: `widgets/prompt-versioning.js`. It defines one element, `<prompt-registry>`, and registers one flow, `prompt-release`. Everything is computed in the browser from the recording. Nothing calls a model.

### Data the widget needs

Copy from `code/_lib/prompt_runs.py` at build time, and check the copy against the Python file: `INPUTS` (ids, texts, `bug`, `about`, `not_about`), `INSTRUCTIONS["v0"]` to `["v5"]`, `RUNS["v0"]` to `["v5"]`, `SIZES` (v3 on three models), and the five checks with `clean` and `score` (`widgets/prompting-clear-instructions.js` already has a JavaScript copy of the checks; the two files must agree). From `code/_lib/prompt_registry.py`: `NOTES`, `SETTINGS`, and the template rule.

- Template for v0 to v4: `INSTRUCTIONS[v] + "\n\n{{text}}"`. For v5: `INSTRUCTIONS["v5"] + "\n\n<report>\n{{text}}\n</report>"`.
- Models, in this order in the select: `SmolLM2-135M-Instruct`, `SmolLM2-360M-Instruct`, `SmolLM2-1.7B-Instruct`. Shown as 135M, 360M, 1.7B.
- Settings, fixed and shown read-only: `{"decoding": "greedy", "max_new_tokens": 40}`.
- Recorded replies exist for exactly eight (template, model) pairs: the six templates on 1.7B, and the v3 template on 135M and 360M. Any other pair has no recording.

### The id

`id = first 10 hex digits of SHA-256(UTF-8 bytes of S)`, where S is the JSON text of `{"model": …, "settings": {"decoding": "greedy", "max_new_tokens": 40}, "template": …}` with keys in alphabetical order at both levels and no spaces. `JSON.stringify` of an object built in that key order gives the same string as Python's `json.dumps(…, sort_keys=True, ensure_ascii=False, separators=(",", ":"))` for these inputs. The flow function is synchronous, so the widget needs a synchronous SHA-256 (a small pure JavaScript one; `crypto.subtle` is asynchronous).

For the v3 template on 1.7B, S is exactly:

```
{"model":"SmolLM2-1.7B-Instruct","settings":{"decoding":"greedy","max_new_tokens":40},"template":"Write a title for this bug report. An engineer will read it in a list of open issues. Reply with the title only, on one line, in at most 8 words.\n\n{{text}}"}
```

(the two line breaks are written `\n\n` inside the JSON string), and its id is `4cace8dd2b`.

Expected ids and results (verify all of them):

| Number | Template | Model | Id | Recorded result | Failed inputs |
|---|---|---|---|---|---|
| #0 | v0 | 1.7B | `a66633dc4f` | 2 of 6 | login, currency, thanks, search |
| #1 | v1 | 1.7B | `7fe07d097f` | 0 of 6 | all six |
| #2 | v2 | 1.7B | `6e719bf40c` | 4 of 6 | thanks, search |
| #3 | v3 | 1.7B | `4cace8dd2b` | 5 of 6 | thanks |
| #4 | v4 | 1.7B | `96a3725c23` | 5 of 6 | thanks |
| #5 | v5 | 1.7B | `7dc672c6e4` | 3 of 6 | currency, thanks, search |
| | v3 | 360M | `725677f5ff` | 0 of 6 | all six |
| | v3 | 135M | `037f00c20c` | 0 of 6 | all six |
| | v3 plus one space at the end | 1.7B | `7bbbec5648` | no recording | |

### `<prompt-registry id="reg">`

Starting state: versions #0 to #3 registered and evaluated, with the notes from `NOTES`. The label `production` points at #3 (the moves list holds #0, #2, #3; #1 was blocked). The Candidate box holds the v4 template, the 1.7B model, and an empty note.

Parts, top to bottom (they stack on a phone, so the lesson never says left or right):

1. **Candidate.** A textarea with the template. A model select. The settings as read-only text. A note field. Preset buttons **#0** to **#5** that load that edit's template into the textarea, set the model to 1.7B and put `NOTES[v]` in the note field. Under them, live on every keystroke:
   - **id**: the fingerprint of what the box holds now.
   - **result**: "5 of 6 (recording)" with the failed input ids, when a recording exists for this exact template and model. Otherwise: "not evaluated: nobody ran this exact request".
   - **status**: "registered as #n" or "not registered".
   - Buttons: **Register** (needs a non-empty note, unless the id is already registered, in which case it says "already registered as #n" and adds nothing) and **Promote** (enabled when the candidate is registered).
2. **Versions.** A table: number, id, note, model, result, and the word `production` on the row the label points at. Clicking a row shows its template.
3. **The gate's answer**, after Promote: either "production moved from #3 to #4" or "Blocked: … has no eval result" or "Blocked: … breaks ['currency', 'search']". The rule is `promote` in `code/_lib/prompt_registry.py`: blocked without a result; blocked if the candidate fails an input that the current production version does not fail; otherwise the label moves and the move is added to a visible list of moves (from, to, reason; the reason is the candidate's note).
4. **Requests.** A button **Send the six reports** appends six lines to a request log: input id, the recorded reply of the production version for that input, the five check marks, and the stamp (the version's id). A summary per id under the log: "96a3725c23: 5 of 6 passed". A button **Roll back** moves `production` to where it was before its last move and adds the move to the list (disabled when there is no earlier position). A button **Reset** restores the starting state.

`el.value` returns a JSON string of `{template, model, note, production}` so that `<flow-player input-from="#reg">` reruns the flow when the candidate or the label changes. Fire a bubbling `input` event on every such change. The Play part ticks on the first real input.

What the four "things to try" in the lesson must give:

1. Starting candidate: id `96a3725c23`, "5 of 6 (recording)", fails `thanks`. One space typed at the end: another id, "not evaluated". Space deleted: `96a3725c23` and 5 of 6 again.
2. With a note, Register adds #4. Promote: "production moved from #3 to #4" (nothing breaks: both fail only `thanks`). Preset #5, Register adds #5 with 3 of 6. Promote: "Blocked: 7dc672c6e4 breaks ['currency', 'search']". The label stays on #4.
3. Preset #3, then model 360M: id `725677f5ff`, 0 of 6, "not registered". (If the reader registers and promotes it: blocked, breaks safari, upload, login, currency, search, when production is #4 or #3.)
4. Send the six reports with production on #4: six lines stamped `96a3725c23`, 5 of 6. Roll back: production on #3. Send again: six lines stamped `4cace8dd2b`, 5 of 6. The log now shows two ids.

A candidate with no `{{text}}` hole, or with another hole name, shows "This template needs the hole {{text}}" in place of the result and cannot be registered.

### Flow `prompt-release`

`<flow-player flow="prompt-release" input-from="#reg" title="One candidate, from text to production">`. Input: the widget's `value`. With no widget value yet, use the starting state. The flow shows one release of the candidate against the current production version. Code shown beside it (each line 34 characters or fewer):

```
vid = fingerprint(t, model, s)
v = register(reg, t, model, s, note)
evaluate(v)
promote(reg, "production", vid)
serve(reg, item, log)
```

Steps, for the starting state (candidate = v4 template on 1.7B, production = #3):

| # | Caption | Line | Drawing | Data on click |
|---|---|---|---|---|
| 1 | "The candidate is three things: a template, a model, the settings." | 1 | Three boxes | the template text, the model name, the settings object |
| 2 | "Written as one string, always in the same way." why: "Keys in alphabetical order, so two people get the same string." | 1 | The three boxes merge into one long box (text cut with …) | the full string S |
| 3 | "Hashed. The first 10 hex digits are the id: 96a3725c23." | 1 | An arrow to an id box | `{id}` |
| 4 | ask first: "Is this id already in the registry?" choices Yes / No, accept "No" here; reveal: "No. The registry holds a66633dc4f, 7fe07d097f, 6e719bf40c, 4cace8dd2b." Caption: "Not in the registry yet: it becomes #4." (If the id is registered: accept "Yes", caption "Already registered as #n. Nothing is added.") | 2 | The row of version boxes, the new one added at the end | the list of ids |
| 5 | "The eval: six recorded replies, five checks each. 5 of 6 pass." why: "The result is stored on this id." | 3 | Six small marks under the version, one red | passed, total, failed inputs |
| 6 | "Production today is #3. It fails: thanks. The candidate fails: thanks." | 4 | Two rows of six marks, production above the candidate | both failed lists |
| 7 | ask first: "Production fails thanks. The candidate fails thanks. Does the gate let the label move?" choices "Yes, it moves" / "No, it is blocked"; accept "Yes, it moves"; reveal: "Yes. The candidate fails nothing that passes today." Caption: "The gate opens. The label moves from #3 to #4." | 4 | The `production` arrow travels from #3 to #4 | the move: from, to, reason |
| 8 | "A request arrives. It asks for production, and gets 96a3725c23." | 5 | A request box, an arrow to the label, on to #4 | the first input's text |
| 9 | "The hole is filled, the reply comes back, and it is stamped with the id." | 5 | A reply box with the id attached by a small tag | the filled prompt, the recorded reply, the stamp |

Variants the flow must handle, all computed from the input:

- **No recording** (for example a space added): step 5 caption "No recording for this id: not evaluated." Step 6 is skipped. Step 7 asks "This version has no eval result. Does the gate let the label move?", accept "No, it is blocked", reveal "No. A version with no result never ships." Steps 8 and 9 serve the current production version, with captions that name its id.
- **Blocked by a broken input** (preset #5 while production is #4): step 6 "Production today is #4. It fails: thanks. The candidate fails: currency, thanks, search." Step 7 accept "No, it is blocked", reveal "No. currency and search pass today and would fail." Caption "Blocked. The label stays on #4." Steps 8 and 9 serve #4.
- **The candidate is the production version**: step 4 "Already registered as #n", step 7 caption "The label already points here."
- Template without `{{text}}`: throw `new Error('This template needs the hole {{text}}.')`.

Do not put the answer to an ask in the previous step's `data`: step 3's data holds only the id, and step 6's data holds the two failed lists, which is what the question is asked about, not the gate's decision.

Narrow layout: the three boxes of step 1 stack, the version boxes wrap in two rows.

## Numbers and outputs quoted in the prose

All were produced by running the cells' code with Python 3 from a terminal, and again in the page's own Pyodide worker (through `cell.prelude()` and `LA.py.run`), with the same output.

| Where | What the prose says | Real output |
|---|---|---|
| Predict | same text on the 360M model: 0 of 6 | `score(SIZES["SmolLM2-360M-Instruct"])["passed"]` = 0 |
| The idea, table | ids `4cace8dd2b`, `725677f5ff`, `7bbbec5648` | step 1's solution prints exactly these, then `4cace8dd2b` again for the reordered settings |
| Step 2 | "Four versions, not five. The paste came back as #3 with its old note." | `versions: 4 \| the paste is number 3 with the note: add the 8-word limit` |
| Step 3 | "Two versions were blocked"; fall from 5 to 3 | `#0 2/6 promoted`, `#1 0/6 BLOCKED: 7fe07d097f breaks ['safari', 'upload']`, `#2 4/6 promoted`, `#3 5/6 promoted`, `#4 5/6 promoted`, `#5 3/6 BLOCKED: 7dc672c6e4 breaks ['currency', 'search']` |
| Step 3, stored result | `{"passed": 5, "total": 6, "failed": ["thanks"]}` | `evaluate` on #3 and on #4 |
| Step 4 | three replies stamped `96a3725c23`, three `4cace8dd2b` | `{'96a3725c23': (3, 3), '4cace8dd2b': (2, 3)}` |
| Break it 1, first run | old version #3, 5 of 6, gate open, the model did 0 of 6 | `the registry says: #3 on SmolLM2-1.7B-Instruct, 5/6`, `the gate says: open`, `the 360M model did: 0 of 6` |
| Break it 1, `ID_COVERS = "all"` | becomes #4, 0 of 6, five inputs named | `the registry says: #4 on SmolLM2-360M-Instruct, 0/6`, `the gate says: BLOCKED, 87a2092c79 breaks ['safari', 'upload', 'login', 'currency', 'search']`. The id differs from the page's ids because this cell hashes a list, not the object; the prose does not quote it |
| Break it 2 | stamp of #3, stored 5 of 6, served 4 of 6, verify finds it, the cats reply | `{'4cace8dd2b'}`, `5/6`, `4/6`, `['4cace8dd2b']`, `"Cats and Search: A Slow Tale"` |
| Optional cell, no key | stand-in: 0 of 6, blocked | `#5 6e84dbfb5e 0/6 the text of #4, on the model my key reaches`, `gate: BLOCKED, … breaks ['safari', 'upload', 'login', 'currency', 'search']` (run in the page with no key) |
| Go deeper, rollout | 105 of 1,000 at 10% | `0% -> 0`, `10% -> 105`, `50% -> 498`, `100% -> 1000` |
| Go deeper, prefix | 214, 11 and 20 | `214 of 309`, `11 of 323`, `20 of 309` |
| Go deeper, first bad | search fails in #2, passes in #3 and #4, fails in #5; currency first fails in #5; safari never from #2 | `currency first fails in #5 7dc672c6e4: put the report between tags`, `search first fails in #2 6e719bf40c: say the format`, `safari never fails` |
| Glossary, gradual rollout | 105 of 1,000 test ids | as above |

Checks were tried against these wrong answers, and each fires with the message meant for it: step 1 (`"model": BIG`; `sort_keys=False`; another key name; the model left out), step 2 (`vid in reg`; nothing stored), step 3 (`"eval" not in candidate`; `i in was_failing`; `True`), step 4 (label hard-coded; the number as the stamp), rollout (`<=`; `>`; `random`), first bad (`not in`). One case gives a raw Python error before the check: step 4 with the whole version as the stamp raises `TypeError … unhashable type: 'dict'` from the cell's own last line. The second hint decodes it.

## Could not confirm

- Chip Huyen's chapter text. Only the table of contents is public. Nothing is quoted from the chapter.
- The exact posting time of the xAI statement in US time. X showed "6:38 AM · May 16, 2025" in the browser's time zone.
- Why X shows the account as "SpaceX Super Intelligence @SpaceXSI". Not investigated and not stated in the lesson beyond the source line.
- Whether Anthropic's Console or any current Anthropic product has prompt versioning. The docs index (`llms.txt`) lists versions for skills, plugins, agents and memory, and no page on prompt versions. The lesson says nothing about it.
- Any measured cost of a cold cache after a prompt release. The section gives list prices and reasoning, and no measurement.
- LangSmith, PromptLayer, Braintrust and other tools were not opened and are not mentioned.
- The effect of a trailing space on any model. The recording has no such run, and the lesson says so.

## Notes for later stages

- **Core time, honestly: about 20 to 21 minutes.** Counted words in Predict to Break it: about 1,800, including options, reveals and card text. Four Code along steps, two experiments, two questions outside the cells. If the walk-through measures more than 20, the first things to move to Go deeper are the fourth "thing to try" in Play (the rollback is shown again in step 4) and the predict question about the space in "The idea".
- The widget and the flow do not exist yet. Until they do, the page shows an empty box in Play.
- `moving: false` with a 180-day review, as in the plan. The lesson does hold a dated box with vendor facts and prices. The orchestrator may prefer `moving: true`.
- New files: `code/_lib/prompt_registry.py` (supplied working versions of everything the cells build, loaded with `uses="prompt_runs,prompt_registry"`, in that order; no cell uses `needs`), `content/catchups/prompt-eval-set.md`.
- Added through `tools/add.py`: 10 glossary entries (`fingerprint`, `prompt-template`, `prompt-version`, `prompt-registry`, `release-label`, `release-gate`, `rollback`, `gradual-rollout`, `immutable`, `model-snapshot`), 5 resources, 2 case-study cards. The glossary id `alias` already exists with the Python meaning, so the lesson says "label".
- The resource list also uses five existing entries: `openai-prompt-engineering-guide`, `anthropic-model-ids-versioning`, `anthropic-prompt-caching`, `anthropic-claude-code-quality-postmortem`, `huyen-ai-engineering-toc`. Their `lessons` arrays do not name this lesson, and the Huyen entry's note describes chapters 1 and 4 only. I did not replace entries written for other lessons.
- The version numbers #0 to #5 match the sibling lesson's v0 to v5 on purpose. Dictionary keys in code stay `"v0"` to `"v5"`.
- In the browser `hashlib.sha256` works in the Pyodide worker (all cells ran there).
- The optional `llm` cell makes six requests with a key and none of the other cells can call a model. With a real key every checked cell behaves the same, because none of them calls `chat()`.
- For the exam: question 9 is the one the lesson cannot answer. Question 12 is the cumulative trace.
