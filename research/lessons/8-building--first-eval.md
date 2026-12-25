# Claims sheet: 8-building/first-eval

Stage 1. Started 2026-12-26 00:09 IST (2026-12-25 18:39 UTC, from `date`).

## Rules for conclusions, fixed before the new counts were made

Written at 2026-12-26 00:09 IST, before any of the counts under "Not yet computed" existed.

**The evidence is a reuse, not a new run.** `code/_lib/json_runs.py`, `RUNNER`: SmolLM2-1.7B-Instruct (repository HuggingFaceTB/SmolLM2-1.7B-Instruct, commit 31b70e2e869a7173562077fd711b654946d38674, onnx/model_q4f16.onnx), recorded 2026-12-25 on one GitHub Actions runner (CPU, AMD EPYC 9V45, 4 threads) by `tools/record.mjs`, greedy decoding, at most 48 new tokens, one run per message. 100 support messages with a written answer (`gold`), each answered under two prompts: `plain` (one user message) and `turns` (the two examples as earlier turns). This lesson calls them prompt A and prompt B. Nothing from the browser recording of the 135M model (`RUNS`) is used, so no number here crosses two machines.

**The question is new.** The lesson that made the recording asked how often the reply is valid JSON. This lesson asks: with one check (the reply equals the written answer), would you ship the change from A to B, and what can 20 examples say about that?

**Already seen before these rules were written** (so none of it is a prediction):
- totals on 100: A 24 right, B 32 right (printed in the structured-output lesson);
- the paired table on 100: 18 right under both, 61 wrong under both, 14 wrong under A and right under B, 6 right under A and wrong under B, 1 wrong under A and invalid under B;
- counts per template and per field (A: category wrong 52, urgent wrong 21, order number wrong 21; B: category 51, urgent 38, order number 0);
- the first 20 messages in file order: A 4 right, B 5 right.

**Fixed now:**
1. The check is `verdict(reply, gold) == "correct"`: valid JSON with the three keys and every value equal to the written answer. No repair, no partial credit.
2. "The 20" is the first 20 messages of `INPUTS` in file order, the same 20 the testing lesson copied. They were not chosen by result.
3. Resampling: 10,000 draws of 20 different messages out of the 100, `random.Random(0)`. Reported whatever comes out: the smallest and largest count for A, the range holding the middle 95% of draws for A, and the share of draws in which B beats A, ties with A, and loses to A. If B fails to beat A in more than 5% of draws, the lesson says that 20 examples cannot settle this change. One seed, no second try. A second seed may be shown only as "the range moves a little with the seed", never to pick a nicer number.
4. A set chosen to be easy is labelled as chosen by us after seeing the results. It shows how far the make-up of a set can move the number. It is not evidence about how often real teams build easy sets.
5. The ten `PROBE` messages (used by the earlier lesson to choose the wording) may be scored under both prompts and shown as "the messages the wording was tuned on". Ten messages: a direction only, and reported whichever way it falls.
6. No claim that B is better or worse than A in general. One small model, one greedy run per message, 100 template-made messages. A difference that hangs on two or three replies is not a finding (DECISIONS.md).
7. Nothing is said about Claude or GPT from these numbers.

**Not yet computed when this was written:** everything in rule 3, the easy-set counts, the PROBE scores under `verdict`, the coin-flip simulation for 14 against 6.

**What came out, by rule.**
- Rule 3: A's count on a random 20 ran from 0 to 11, the middle 95% of draws from 2 to 8. B beat A in 7,355 of 10,000 draws, tied in 1,541 and lost in 1,104. B failed to beat A in 26% of draws, more than 5%, so the lesson says that 20 examples cannot settle this change. Seed 1, run once, as the "moves a little" check: 7,352 / 1,494 / 1,154.
- Rule 4: the easy set is "urgent, and no order number", exactly 20 messages. The counts by urgency and order number were seen in the first look at the data, before the rule was chosen, and the lesson says the set was chosen after seeing the results. A 11, B 11.
- Rule 5: on the ten PROBE messages A gets 4 and B gets 3. Reported in Go deeper as the opposite order on ten messages, proving nothing.
- Coin flips (10,000 runs, seed 0, 20 flips): a split at least as uneven as 14 to 6 in 1,144 runs (0.1144). 28 to 12: 0.0182. 1 to 0: 1.0. One seed, reported as it came.
- Stage 1 was finished at 2026-12-26 00:26 IST or later. No model was run for this lesson. No recording job was written: the reuse was enough. No API key was looked for or used.

## What is measured, and what is not

- Every reply on the page is read from `code/_lib/json_runs.py` (`RUNNER`) through the new `code/_lib/first_eval.py`. That file holds no copy of the replies, so they cannot drift apart. A cell loads both: `uses="json_runs,first_eval"`.
- One model, one machine, one day, greedy, one run per message. The lesson says so above Predict and in each place a number could be read as general.
- The 100 messages are template-made (20 templates, 5 variants each: with or without an order number, urgent or calm). The lesson says they are not a sample of a real inbox, and that the draws in Experiment 2 show the idea and not real-inbox noise.
- "Right" is `passes(reply, gold)`: the reply parses as JSON and the parsed object equals the written answer. The script asserts that this agrees with `json_runs.verdict(...) == "correct"` on all 200 replies.
- `well_formed` (the check "a JSON object with the three keys") is ours and looser than `json_runs.problem`. Under `well_formed` both prompts score 100 of 100. Under `json_runs.problem` prompt B has one invalid reply (category `"urgent"`, message `ship3e`). The lesson uses only `well_formed` for the "20 of 20" claim.
- Token counts (4,189 input tokens for A's 20 messages) are the `in` and `out` fields of the recording, measured by the tokenizer of that model on the runner. No price is attached to them.
- The made-up items are marked "made up" in the code: the tiny `w, x, y, z` case in Step 3's check, the test replies in Step 1's check, and the reply with `"urgent": 1`.
- If the author of `json_runs.py` records again, `code/8-building/first-eval.py` fails in CI on its asserts, and every number below must be redone.

## Claims and sources

All pages were opened on 2026-12-26 (IST) with the fetch tool. It returns a model-written extract for most pages: **extract** below. Two pages came back whole or in part as the page's own Markdown: **raw**.

| Claim in the lesson | Quote | Source, how seen |
|---|---|---|
| Error analysis first | "Error analysis is the most important activity in evals." "Start with error analysis, not infrastructure." | https://hamel.dev/blog/posts/evals-faq/ (Husain and Shankar, "AI Evals: Everything You Need to Know", 2026-09-18, last modified 2026-11-28) · extract |
| Checks from observed failures | "Write evaluators for errors you discover, not errors you imagine." (under "Should I practice eval-driven development?") | same · extract |
| Code before a judge | "First check whether you can test the condition with code assertions." | same · extract |
| Pass or fail | "Binary evaluations force clearer thinking and more consistent labeling." | same · extract |
| A set grows to 100 or more | "A purpose-built eval set often grows to 100 or more examples." | same · extract |
| Minimum setup: 20 to 50 outputs | "Spend 30 minutes manually reviewing 20-50 LLM outputs whenever you make significant changes." Used in the lesson only as "Read 20 to 50 real outputs", not quoted | same · extract |
| 100% is a warning | "If you're passing 100% of your evals, you're likely not challenging your system enough." | same · extract |
| Synthetic data, use and limit | "Use synthetic data to start error analysis before you have enough production traffic." "Synthetic data cannot tell you how common a failure is in production." | same · extract |
| CI evals (not quoted in the lesson; supports "grow the set") | "CI evals protect against known regressions before deployment." "Test datasets for CI are small (in many cases 100+ examples) and purpose-built." | same, second part of the page · extract |
| The pass rate is a product decision | "Your pass rate is a product decision, depending on the failures you are willing to tolerate." | https://hamel.dev/blog/posts/evals/ (Husain, "Your AI Product Needs Evals", 2024-03-29) · extract |
| Field guide (resource only) | "Error analysis consistently reveals the highest-ROI improvements." "Generic metrics are worse than useless – they actively impede progress in two ways:" | https://hamel.dev/blog/posts/field-guide/ (2025-03-24) · extract |
| The book | Title "Evals for AI Engineers", subtitle "Systematically Measuring and Improving AI Applications", authors Shreya Shankar, Hamel Husain, O'Reilly Media, 23 October 2026, ISBN 9798341660724, 225 pages | https://books.google.co.in/books/about/Evals_for_AI_Engineers.html?id=J0Tx0QEACAAJ · extract |
| Anthropic: mirror the task, edge cases | "Design evals that mirror your real-world task distribution. Don’t forget to factor in edge cases!" | https://platform.claude.com/docs/en/test-and-evaluate/develop-tests · extract of the first 100,000 characters |
| Anthropic: code-based grading | "1. **Code-based grading:** Fastest and most reliable, extremely scalable, but also lacks nuance for more complex judgments that require less rule-based rigidity." | same, second part · raw (the line was read in the saved page text) |
| Anthropic: 20 to 50 tasks | "In reality, 20-50 simple tasks drawn from real failures is a great start." | https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents ("Demystifying evals for AI agents", Mikaela Grace, Jeremy Hadfield, Rodrigo Olivares, Jiri De Jonghe, 2026-01-09) · extract |
| Anthropic: where first tasks come from | "Begin with the manual checks you run during development." "look at your bug tracker and support queue." | same · extract |
| Anthropic: an eval at 100% | "An eval at 100% tracks regressions but provides no signal for improvement." | same · extract |
| Anthropic: weakness of code checks | "Brittle to valid variations that don't match expected patterns exactly." | same · extract |
| Anthropic: non-determinism | "Users might encounter non-determinism in APIs. Even with temperature set to 0, the results will not be fully deterministic, and identical inputs might produce different outputs across API calls." | https://platform.claude.com/docs/en/about-claude/glossary (entry Temperature) · raw |
| OpenAI: steps and anti-patterns | "Continuously evaluate. Set up continuous evaluation (CE) to run evals on every change," (cut by the tool). "Biased design: Creating eval datasets that don't faithfully reproduce production traffic patterns." "Vibe-based evals: Using "it seems like it's working" as an evaluation strategy" | https://developers.openai.com/api/docs/guides/evaluation-best-practices · extract |
| Anthropic postmortem | The instruction began "Length limits: keep text between tool calls to ≤25 words." added on April 16; "no regressions in the set of evaluations we ran"; "a 3% drop for both Opus 4.6 and 4.7"; reverted "in the April 20 release"; "We will run a broad suite of per-model evals for every system prompt change to Claude Code." | https://www.anthropic.com/research/april-23-postmortem ("An update on recent Claude Code quality reports", 2026-04-23) · extract |
| Miller (resource only) | Title "Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations", Evan Miller, arXiv 2411.00640, 1 November 2024 | https://arxiv.org/abs/2411.00640 · extract |

### The case study (In the wild): `github-copilot-offline-evals`

Source: "How we evaluate AI models and LLMs for GitHub Copilot", Connor Adams and Klint Finley, 17 January 2025. Requested at https://github.blog/ai-and-ml/generative-ai/how-we-evaluate-models-for-github-copilot/ ; the server answered with a redirect to the same path on blog.github.com, which was then read. Extract.

Quotes seen, all used in the card: "We run more than 4,000 offline tests, most of them as part of our automated CI pipeline." · "We have a collection of around 100 containerized repositories that have passed a battery of CI tests." · "We modify those repositories to fail the tests, and then see whether the model can modify the codebase to once again pass the failing tests." · "the tests we run before making any change to our production environment" · "We also run these tests against our production models every day." · "If we see degradation, we do some auditing to find out why the models aren't performing as well as they used to." · "Sometimes we need to make changes, for example modify some prompts, to get back to the quality level we expect." · "we use another LLM to check the answers provided by the model we're evaluating" · "We also routinely audit the outputs of this LLM in evaluation scenarios to make sure it's working correctly."

The card says "used in 2025". Nothing newer was opened. The card's sentence "the post does not say how large a drop blocks a change" rests on the extract, which found no such passage: the claim checker should read the page for it.

### Statements that are ours, not a source's

- "It is CI for prompts, with one difference: a test proves its case, and an eval result is a measurement."
- "A field that never varies in your examples cannot fail in your eval."
- "A set written from memory is skewed towards the cases its author thinks of first." A plain observation. No study is cited for it.
- The release rule "must not break more than it fixes" is our choice of a simple rule, not a standard. The lesson says "our rule".
- "Prefer a check that is too strict." Our advice, with the reason given.
- The order of value of example sources in Go deeper is ours. The two Anthropic quotes and the two Husain and Shankar quotes support items 1 and 4 only.
- The table of four parts of an eval and the table of common bugs are ours.

## Checked

Second pass, 2026-12-26. It replaces what the sections above say where they differ.

- **Quotes.** Every quotation in the lesson, and every quotation of the case card, was searched for in the full downloaded text of its page (not an extract). All are there word for word, apart from curly quotes. This closes "Whole pages" and "OpenAI's sentence" under "Could not confirm". The full OpenAI sentence is: "Set up continuous evaluation (CE) to run evals on every change, monitor your app to identify new cases of nondeterminism, and grow the eval set over time."
- **GitHub post.** Read to the end: it gives no size of drop that blocks a change. It does not say that a program decides *most* of the 4,000 tests, so exam question 11 no longer says so.
- **Postmortem.** The 3% drop came from one evaluation in a broader set. The page adds that the instruction hurt quality "in combination with other prompt changes". The lesson now says "the same kind of blind spot", not "Experiment 1, in production".
- **The book.** The lesson no longer calls it the book it draws on. It says that nothing is taken from the book. Two resource entries were reworded the same way.
- **Numbers.** Recomputed with separate code straight from `json_runs.py`. All agree. Exact values behind the simulations: 14 against 6 is 0.1153 (simulated 0.1144), 28 against 12 is 0.0166 (simulated 0.0182).
- **Statistics fixed.**
  1. "Two queues never get a right answer" rested on 7 and 4 messages. On all 100, shipping gets 3 of 25. Now "a reason to look, not yet a rate".
  2. "95 draws in 100 fall between 2 and 8": it is 9,651 of 10,000. 2 and 8 are the ends of the middle 95%, and the text and the printed line now say that.
  3. The coin flips treat messages as independent, but five share each template. Added: by template 8 gained, 3 lost, 9 even, which is 0.2266 exactly. Asserted in the script.
  4. "4 messages cannot show half right" replaced by a computed case: 0.75 to the power 4 is 0.316.
- **Widget against Python.** The 100 rows equal `first_eval.py` character for character. 403 sets (the three fixed ones and 400 random draws) gave the same counts, failures, fixed and broken lists, decision, percentages and answers to the two questions. 600 edited replies gave the same verdict and wrong fields as a type-strict Python check. No difference, and no change to the widget was needed. Its check is stricter than `passes` for `"urgent": 1`, as the spec asks; no recorded reply has that. Every step was also drawn against a stub at both widths without an error. 20,000 draws: B higher in 73%, tie in 15%.
- **Cells.** All 9 run in terminal Python. The 6 starters fail on the gap, the 6 solutions pass, and two wrong answers per checked cell are caught with a message that names the mistake.
- **Core.** The `fake-replay-eval` card moved to Go deeper. Helpers, temperature and the Play instruction are now explained. The estimate is 20 minutes. Nobody has timed it.

## Browser list

1. The board at 1280 and 390 px, both themes: 10 columns, half squares tell filled from outlined, buttons wrap, dimmed squares still readable.
2. Keyboard: Tab enters the board once, arrows move, Enter opens and closes a message, focus ring visible.
3. Draw 20 adds to the tally, Reset tally clears it, the other three buttons do not count.
4. The flow on First 20, on Urgent, and on All 100 at 390 px (20 small squares per line): labels under changed columns must not collide, long messages must fit their box, and changing the set must reset the two questions. Also with reduced motion.
5. All nine cells in Pyodide, with the time of Experiment 2 and of the coin flips. Untouched starters show the page's "fill the gap" message.
6. Three hand notes and the summary note at 390 px: no text outside its box, and the cross in the Step 3 note clear of the numbers.
7. The `fake-replay-eval` card in its new place in Go deeper, the case card, and the table cell with quotes inside a quotation.

## A What's new candidate (dropped: `content/whatsnew.json` already has the book)

```json
{
  "date": "2026-10-23",
  "title": "A book on evals for application engineers is published",
  "what": "Shreya Shankar and Hamel Husain's Evals for AI Engineers (O'Reilly, 225 pages) came out on 23 October 2026. Their free guide covering the same ground was last updated on 28 November 2026.",
  "why": "It puts one method in one place: read outputs first, write checks for the failures you saw, and gate changes on them. Several lessons here follow it.",
  "solidity": "Shipped",
  "lessons": ["8-building/first-eval"],
  "source": {"title": "Evals for AI Engineers, catalogue page", "url": "https://books.google.co.in/books/about/Evals_for_AI_Engineers.html?id=J0Tx0QEACAAJ"}
}
```

The date and page count are from the catalogue page only. If the orchestrator already has an entry for this book, drop this one.

## Widget and flow spec

File: `widgets/first-eval.js` (front matter `widget: first-eval`). One custom element, `<eval-board id="eb">`, and one flow, `eval-run`. No Python, no model, no network. Label the board "recording: SmolLM2-1.7B-Instruct, one GitHub Actions runner, 25 December 2026".

### Data the widget needs

100 rows, in the order of `INPUTS` in `code/_lib/json_runs.py`: `{id, text, gold: {category, order_id, urgent}, a, b}`, where `a` is `RUNNER["plain"]["ask"][i]["reply"]` and `b` is `RUNNER["turns"]["ask"][i]["reply"]`. Copy them exactly. Use nothing from `RUNS` (another model, another machine). About 25 KB.

A reply passes when `JSON.parse` succeeds and the object has exactly the keys `category`, `order_id`, `urgent` with values strictly equal to `gold`. Totals to verify after copying: A passes 24 of 100, B passes 32 of 100. First three rows: `acco3a`, `ship4b`, `bill1a`, all failing under both prompts.

### `<eval-board id="eb">`

- A board of 100 squares in file order, 10 per row. Each square is split into an upper half (prompt A) and a lower half (prompt B). A half is filled when that reply passes and outlined when it fails. Do not use the accent colour for pass or fail. Squares outside the chosen set are dimmed.
- A legend that says in words which half is which prompt, and what filled means. Nothing may rely on colour alone.
- Four buttons, with exactly these labels, because the lesson names them: **First 20** (the default), **Draw 20**, **Urgent, no order number**, **All 100**.
  - First 20: rows 0 to 19.
  - Draw 20: 20 different rows at random (`Math.random` is fine). Every press is a new draw and adds to the tally.
  - Urgent, no order number: the 20 rows with `gold.urgent === true` and `gold.order_id === null`.
  - All 100.
- A readout for the chosen set: "Prompt A: x of n (p%) · Prompt B: y of n (q%) · fixed f · broke k". Fixed: fails under A, passes under B. Broke: the reverse.
- A tally that counts only Draw 20 presses: "Your draws: N · B higher: n · tie: n · A higher: n · prompt A's score so far: from lo to hi of 20". A small **Reset tally** button. Before the first draw: "No draws yet."
- Clicking or focusing a square and pressing Enter opens a detail panel under the board: the id, the message, the written answer as JSON, reply A with pass or fail and the names of the fields that differ, reply B likewise. Squares are buttons with an `aria-label` such as "bill1a: A fails, B fails".
- `el.value` is a JSON string `{"set": "first20" | "draw" | "urgent" | "all", "ids": [...]}`. It fires a bubbling `input` event on every change of set, so the flow player redraws and the Play part is ticked.
- At 390 px the board keeps 10 columns with smaller squares, and the buttons wrap.

Numbers to verify:

| Set | A | B | Fixed | Broke |
|---|---|---|---|---|
| First 20 | 4 of 20 (20%) | 5 of 20 (25%) | 1: `acco2c` | 0 |
| Urgent, no order number | 11 of 20 (55%) | 11 of 20 (55%) | 2: `ship2e`, `bug5e` | 2: `acco4e`, `acco1e` |
| All 100 | 24 of 100 (24%) | 32 of 100 (32%) | 14 | 6 |

Over many Draw 20 presses B should be higher in roughly 74 of 100 draws, tie in about 15, and lose in about 11. Prompt A's score should mostly sit between 2 and 8.

### Flow `eval-run`

Input: the board's value. With no input, use First 20. The flow always walks the chosen set. With "all", draw the rows of squares 20 per line.

Code shown with the flow (the builder may shorten a line to stay within 34 characters):

```
for e in examples:
    reply = ask(prompt, e)
    ok = passes(reply, e["gold"])
    if not ok: failed.append(e["id"])
diff = compare(old, new)
ship = broke <= fixed
```

| Step | Caption | What is drawn | `data` | Line |
|---|---|---|---|---|
| 1 | "The eval set: n examples. Each is a message with the answer a person wrote down." | n small squares in a row, empty | `{ids}` | 1 |
| 2 | "Example 1: the message and its written answer." | a box with the first example's text, a box with its `gold` | `{text, gold}` | 1 |
| 3 | "Prompt A's reply to it. A recording." | an arrow from the message to a box "model", then to a box with reply A, in mono | `{reply}` | 2 |
| 4 | Ask first: "The check compares the reply with the written answer. Pass or fail?" choices Pass, Fail. Accept: computed. Reveal: the fields that differ, or "every value matches". Then caption "The check: every value must equal the written answer." | three rows, one per field: wanted, got, and a tick or a cross in words | `{wrong_fields}` | 3 |
| 5 | "Prompt A on the whole set: x of n right." | the n squares, filled for a pass | `{passed, failed: [ids]}` | 4 |
| 6 | "Prompt B on the same n examples: y of n right." | a second row of n squares under the first, aligned | `{passed, failed: [ids]}` | 4 |
| 7 | Ask first: "How many examples were wrong under A and right under B?" kind number. Accept: the fixed count. Reveal: "Fixed: … Broke: … The other m did not change." Then caption "Example by example: f fixed, k broke." | the two rows, with the changed columns marked and labelled "fixed" or "broke" | `{fixed: [ids], broke: [ids]}` | 5 |
| 8 | "The release step: broke k, fixed f. SHIP" or "… BLOCKED". `why`: "The step ran the eval. A person still reads which examples changed." | a box with the rule and the decision | `{ship}` | 6 |

Keep the answer of each question out of the previous step's `data`: step 3's data must not hold the verdict, and step 6's must not hold the fixed list.

Expected for First 20: step 2 shows `acco3a`, "I want to delete my account once order N7303 is complete.", gold account, N7303, not urgent. Step 3: `{"category": "account", "order_id": "N7303", "urgent": true}`. Step 4: Fail, the field `urgent` differs. Step 5: 4 of 20. Step 6: 5 of 20. Step 7: 1 (fixed `acco2c`, broke none, 19 unchanged). Step 8: SHIP.

Expected for Urgent, no order number: the first example is `acco2e`, which passes under A. 11 and 11. Step 7: 2. Step 8: SHIP (2 broke, 2 fixed).

## Numbers and outputs quoted in the prose

Every one of these is asserted in `code/8-building/first-eval.py`, which ran clean from a terminal (Python 3.14, exit code 0).

| Where | Number |
|---|---|
| Predict, Step 2, Step 3 | A 4 of 20 (20%), B 5 of 20 (25%); `acco2c` wrong under A and right under B; the other 19 the same |
| Predict, Step 3, Experiment 1 | All 100: A 24, B 32 |
| The idea, Step 1 | `well_formed`: 20 of 20 for prompt A; right: 4 of 20; "disagree on 16" |
| The idea, table | Replies of prompt A to `bill1a`, `ship3a`, `bug1a`, copied exactly |
| Step 2 | By kind on the 20, prompt A: account 2 of 4, shipping 0 of 7, billing 0 of 4, bug 2 of 5. First failures `acco3a`, `ship4b`, `bill1a` |
| Step 3 | The 20: fixed `['acco2c']`, broke `[]`. All 100: fixed 14, broke 6 ("20 messages changing"). Wrong values per field on 100: A category 52, order 21, urgent 21; B category 51, order 0, urgent 38 |
| Step 3, hand note | Order number left out: 21 to 0, of the 60 messages that have one. Calm messages marked urgent: 21 to 38, of 60 calm messages. No urgent message was marked calm by either prompt |
| Step 4 | A to B: SHIP. B to A: BLOCKED, broke `acco2c`. 40 model calls. 4,189 input tokens for A's 20 |
| Experiment 1 | 20 messages; A 11, B 11 (55%); wrong values on that set: category 9, order 0, urgent 0 for both; "differ in 20 messages" on the 100 |
| Experiment 2 | 7,355 / 1,541 / 1,104; A from 0 to 11; 95 in 100 between 2 and 8 ("10% and 40%"); predict answer 74 with tolerance 8 |
| Go deeper, by kind | A: account 12, shipping 3, billing 0, bug 9, each of 25. B: 14, 5, 0, 13. Billing answered `bug` for 21 of 25 under A and 23 under B |
| Go deeper, coin flips | 0.1144, 1.0, 0.0182 |
| Go deeper, strict check | `passes` returns True for `"urgent": 1`; the strict check False; the two agree on 200 of 200 recorded replies |
| Go deeper, probe | A 4 of 10, B 3 of 10 |

Cell runs from the terminal, with a scratch runner that executes each cell as the page does (the two libraries, the code, the check): every solution passed, every starter failed, the three cells without a check ran. Wrong answers tried against the checks, each firing a message that names the mistake: Step 1 (seven), Step 2 (eight), Step 3 (four), Step 4 (eight), by_kind (four), coin flips (four). Two wrong answers end in a raw Python error before the check, and a hint decodes each: `failed += 1` in Step 2 and a single number instead of a pair in the by_kind exercise. `ask(prompt, e["text"])` in Step 2 is accepted on purpose: `ask` takes an example, an id or a text.

## Could not confirm

- **The book's text.** O'Reilly's page for the book answered 403. Only the Google Books catalogue page was read. The lesson quotes nothing from the book and says so in the dated box.
- **Whole pages.** Every page marked extract above was seen through the fetch tool's model, which returns short quotations. Each quotation should be re-read on the page by the claim checker, above all the two long Husain and Shankar pages (157,000 characters, read in two parts) and the GitHub post.
- **OpenAI's sentence on continuous evaluation** was cut by the tool after "to run evals on every change,". The lesson quotes only the two words "Continuously evaluate".
- **The GitHub post's metric wording.** The extract gave "Percentage of passing unit tests passed." The card paraphrases it ("the share of unit tests that pass") and does not quote it.
- **Whether GitHub still works this way.** The post is from January 2025. The card says "used in 2025".
- **Anything in a browser.** The site server was not running. See the next section.

## Notes for later stages

**For the builder, what needs a browser.**
1. Every cell in Pyodide. All use only `json`, `random` and `hashlib` from the standard library. Each loads `json_runs.py` (318 KB) first, as the structured-output lesson's cells do. Watch the time of Experiment 2 (10,000 draws) and of the coin-flip exercise (200,000 random numbers per call, three calls): if either is slow, say so and I would lower `times`, which changes the quoted counts.
2. The untouched starter of each of the six cells with gaps should show the page's own "Fill the ____ gap first" message.
3. The widget and the flow, at 1280 and 390 px, against the tables above.
4. The `tolerance="8"` on the predict question of Experiment 2: 66 to 82 should count as right.
5. The dated box holds a table cell with straight double quotes inside a quotation ("it seems like it's working"). Check that it renders.
6. Three hand notes and the summary note: text must not overflow at 390 px. The Step 3 note has two lines with numbers aligned by spaces, which the handwriting font will not align: that is fine, but they must not collide with the cross.
7. Anchors used by glossary entries: `~the-idea`, `~step-1-the-check`, `~break-it`.

**For the walk-through.** The core is 1,750 words with the reveals, plus an opening of about 240 words. If it runs over 20 minutes, the first things to move to Go deeper are the catch-up card for `fake-replay-eval` and the last paragraph of Step 3.

**Links to lessons that do not exist yet** (module 11 and 12, planned): `11-evals/golden-datasets`, `11-evals/synthetic-eval-data`, `11-evals/comparing-two-versions`, `11-evals/sample-size-and-confidence`, `11-evals/code-checks-first`, `11-evals/regression-gates-in-ci`, `11-evals/repeated-runs`, `12-production/the-feedback-loop`. Other published lessons link to planned lessons in the same way. If the checker refuses them, turn them into plain text.

**Overlap, checked.** `prompt-versioning` gates a label on a stored result and blocks any input that passed and now fails. This lesson's step runs the eval itself and uses a different, looser rule, and points to that lesson for strictness. `choosing-a-model` has a short list of what 20 examples can tell you; this lesson measures it on a recording. `testing-code-that-calls-a-model` ends at "5 of 20": this lesson starts there. `structured-output` printed the 24 and 32 totals in Go deeper and asked about validity, not about the change from A to B.

**One rule I broke.** One group of small text replacements in the lesson (two demo lines, one test case in a check, two hints, one assert message) was made with a short Python script and not with the Edit tool. Everything else was written with Write and Edit. The result was re-read by the cell runner, and all cells pass.

**Shared files changed through `tools/add.py`.** Resources: eight new entries, and this lesson added to `lessons` of `anthropic-develop-tests` and `anthropic-claude-code-quality-postmortem`, every other field kept. Glossary: `error-analysis`, `pass-rate`, `eval-check`, `eval-set`. Wild: `github-copilot-offline-evals`.
