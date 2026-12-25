# Walk-through: 8-building/prompting-reasoning

Stage 3, 2026-12-25. Done in the preview browser at 1280 and 390 px, as a senior engineer who knows no machine learning. Files changed: the lesson, `widgets/prompting-reasoning.js` (three sentences of text), the summary note, the exam, `code/8-building/prompting-reasoning.py` (its header and one printed line), the docstring of `code/_lib/reasoning_runs.py` (no reply and no function), and this lesson's entries in `content/glossary.json`, `content/resources.json` and `content/wild.json` (through `tools/add.py`). No shared code in `js/` or `css/` was changed. No model was loaded.

## Core reading time

**About 19.5 minutes (19 to 20.5).** Before: about 21 by the same count.

| Part | Words | Doing |
|---|---|---|
| Opening and "What runs on this page" | 330 | nothing |
| Predict | 190 | one answer, 0.5 min |
| Play | 235 | three tasks in the box, 1.5 min; the flow, 7 steps with two questions, 1.5 min |
| The idea | 500 | one question, 0.5 min |
| Code along | 380 | three gaps: 1.5, 2 and 1.5 min |
| Break it | 425 | two predictions and two runs, 1.5 min |

That is about 2,070 words by a script that also counts table cells and answer choices (about 9 minutes at 230 words a minute) and about 10.5 minutes of doing. Not counted: 125 words of hints and the four catch-up cards. It is at the limit, because the statement about greedy decoding added about 250 words to the core. If the orchestrator wants more margin, the next cut is the "Way / Where the working goes / What you pay" table in The idea (about 70 words).

How it got there:

1. The second Predict question (`p-days`) is gone. Play task 1 asks the same thing on the same problem.
2. "A comparison you know" moved to Go deeper, into "Why writing it down helps".
3. The sentence about 47% after Step 2 is gone from the core. Go deeper's bill exercise has it.
4. The explanation in Experiment 1 is three paragraphs, not four. The bus paragraph in Experiment 2 is shorter.
5. Play task 2 is one problem, not two.

## The greedy decoding warning (the main item)

Qwen's page was opened in the browser on 2026-12-25: https://huggingface.co/Qwen/Qwen3-0.6B. Exact text, read from the page:

- Under `enable_thinking=True`: "For thinking mode, use Temperature=0.6, TopP=0.95, TopK=20, and MinP=0 (the default setting in generation_config.json). DO NOT use greedy decoding, as it can lead to performance degradation and endless repetitions."
- Under Best Practices: "For thinking mode (enable_thinking=True), use Temperature=0.6, TopP=0.95, TopK=20, and MinP=0. DO NOT use greedy decoding, as it can lead to performance degradation and endless repetitions." and "For non-thinking mode (enable_thinking=False), we suggest using Temperature=0.7, TopP=0.8, TopK=20, and MinP=0."
- "Adequate Output Length: We recommend using an output length of 32,768 tokens for most queries."
- "Standardize Output Format: We recommend using prompts to standardize model outputs when benchmarking. Math Problems: Include "Please reason step by step, and put your final answer within \boxed{}." in the prompt."

**Two of these are new facts that are not in the claims sheet**: the recommended output length (our limit was 1,000) and the suggested maths prompt (ours said "Output only the final number. No words, no steps."). Both come from a front-matter source and both make the same point as the greedy warning, so they are in the lesson (Go deeper, "How much of the thinking result is our settings"; the limit also in one clause of "What runs on this page"). The claim check should confirm them.

Where the lesson now says it:

| Place | What it says |
|---|---|
| "What runs on this page" (before Predict) | A bullet, "Our settings were unfair to the thinking mode", with the exact quotation, the limit, "we did not run the recommended settings", "may be partly caused by our settings", and "None is a fact about thinking in general". |
| Predict, reveal of `p-tank` (where the result first appears) | The failure "is at least partly our limit, and maybe our greedy setting too". |
| The box in Play | The think column's description and the line above the totals both say it. The flow's reveal for a cut run says the limit and the greedy setting were ours. |
| The idea, under the table | The question `i-zero` is now about this: which conclusion does 0 of 5 support? The reveal gives the 2,500-token result (2 of 5, total 17) and says the 0 of 5, the 15 and the token counts "are not a property of thinking or of models that think". |
| Code along, after Step 3 | The routing table's think scores come from settings the makers advise against. "Keep the method … Do not keep this table." |
| Experiment 1 | The 2,500-token runs: our limit cost two right answers; still greedy. |
| In real models | The list of what carries over no longer includes which way scored highest. A new paragraph says the scores, token counts and winners do not carry over. The overthinking bullet says our greedy setting may be the cause. A seventh engineer's rule: read the model's recommended settings before you compare. |
| Go deeper | A new section with the three quotations, what the recording shows (the limit cost two answers; `rolls` writes "answer is 12" seven times; `direct` and `steps` were greedy too but without a warning), and a table of which conclusions stand. Also in the `told`, `think_steps` and bill paragraphs, the cost table and one interview answer. |
| Summary note | Two lines under the table: "think ran greedy, against its makers' advice: its numbers are this setup's, not a law". The alt text says the same. |
| Recall | `r2` now asks what happened in the five runs and why it is not a finding about thinking in general. |
| Exam | Question 2 has a new part (e) on exactly this; rubric 2 marks "presents the 0 of 5 as a fact about thinking models" as wrong. Rubric 5 needs the caution for full marks. Rubric 8 calls the 13-against-15 result weak evidence. |
| Script and library | The header of each, and one printed line of the script. |
| Glossary | The `overthinking` example says the run used greedy decoding and that the setting may be the cause. |

**Does "each way wins somewhere" still stand?** Not as written, so it is gone. The opening now says "In this recording no one way was best on every kind of problem", which holds.

- Direct on lookups: stands. All three were right, and thinking must write tokens that direct does not.
- Thinking mode on two-step problems and big sums: stands as recorded, under a setting said to hurt it. Margins of one and two problems, each run once.
- Written steps on multi-step problems: **does not stand.** It is 3 against 0 under our limit and 3 against 2 with 2,500 tokens (`tank` and `rolls` right, `pencils` wrong; computed from `EXTRA_RUNS["think_long"]`). The lesson now says "scored highest" in place of "wins", and the Go deeper table says "Not a difference to build on".
- "Steps and think tie at 15, and think costs four times the tokens": only in this setup. With the 2,500-token runs, think would be 17 of 20 for 9,823 tokens (8,812 − 3,000 + 1,752 + 1,194 + 1,065).

The second hand note and the summary note crossed out "more thinking = a better answer". The evidence for that was the greedy runs, so both now cross out "more thinking can't hurt", which rests on cost and the limit.

The model was not run again.

## The disclosure about choices made after results

Kept and made stronger. "What runs on this page" has it as its own bullet. Go deeper now names both parser changes, says the scores they moved (`direct` and the answer-first replies) should be treated "as chosen with the results in view", says in bold that `direct` was redefined after the `told` result was seen and that the choice made `direct` look better (8 of 20 against 1), and mentions the dropped mode (answer line first in words).

## Builder's findings

| Item | What was done |
|---|---|
| 1 `s1-answer` hint quotes an error the page does not show | "If you see a `TypeError` that mentions `'NoneType'`…". Seen: the page says "argument of type 'NoneType' is not a container or iterable". |
| 2 Go deeper under `d1-told` | The builder's wording. Checked against the cell's output. |
| 3 "token by token" | "The player shows what stands before the answer in each way". |
| `i-zero` repeats Play item 3 | Changed, not dropped: see above. Play item 3 now also asks the reader to open the thinking of a cut run. |
| `s2-score`, the number in place of a comparison | The starter is now `correct = ____` then `right += bool(correct)`, so nothing raises. The check says: "You counted 19 for steps: every reply in which a number was found. `correct` must be a comparison…" |
| `s2-score`, `RUNS` in place of the argument | The check catches the KeyError and says to use the `run` given, because RUNS holds only the first 20. |
| `s2-score`, the whole run passed to `final_answer` (found here) | Still a raw TypeError ("got 'dict'"). A new second hint decodes it. |
| `d4-held`, both KeyErrors | The starter catches the KeyError ("The table has no entry 'days'. Its keys are kinds…") and asserts that the mode is a way of answering ("'lookup' is not a way of answering. That is the problem's kind…"). |
| `d0-bill`, "You got 3000" | New message: only the three cut runs were counted; a wrong number is wasted too. |
| Empty area beside the first hand note at 1280 | The figure now comes first in The idea and sits beside the catch-up card. No gap. |
| Predict code block scrolls at 390 | Five short lines. No scroll. |
| Solution comments far to the right | Not changed. Cosmetic. |

## Claim check: every Must fix and Should fix

All applied, none disputed.

| Item | What was done |
|---|---|
| M1 | Suggested wording, and the next bullet now opens "The reason for that exception". Exam question 8 asks when Anthropic suggests the fallback and which models it excepts; rubric 8 follows. |
| M2 | Suggested wording in Go deeper and the parenthesis in Experiment 2. The refusal box also quotes the JSON-field cause. Exam rubric 6 follows. |
| M3, M4, M5, M7, M8 | Suggested wordings. M8 also in the summary note ("cut or no answer, + a bill"). |
| M6 | See the section above. It goes further than the suggestion. |
| S1 | The think bullet in Play gives the added sentence and says it was picked after trying others. The dropped mode is in Go deeper. |
| S2 to S12, S15 | Suggested wordings. S12 also in the glossary entry and exam rubric 7. S10 also in exam rubric 12. |
| S13 | Card and exam rubric 11: "had shown the trade". |
| S14 | Liu et al. and the two unused Anthropic pages removed from the front matter. |

## Other things found as the reader, and fixed

- "Token" was used in the first sentence with only a glossary link. Now explained in six words.
- "Greedy decoding" appeared nowhere in the core. Now introduced where the setting is described.
- `direct` was hard to picture ("the reply was started for the model"). Now: "We wrote the first word of the reply ourselves, `Answer:`, and the model had to carry on from there".
- The think runs' limit of 1,000 tokens was first mentioned in a reveal. Play now states it.
- Bold cells in the scores table were not explained. One sentence says what bold marks.
- "Direct wins", "thinking wins", "written steps win" read as rules. Now "was enough" and "scored highest".
- The last interview answer said "Thinking … did not help the model that set the tank problem up wrongly". That model has no thinking mode. Now "Written steps did not help…".

## Cells, at 1280

| Cell | Untouched starter | Solution | Wrong answers tried |
|---|---|---|---|
| `s1-answer` | "Fill the ____ gap first", line 6 | passes | `reply`, `[0]`, `found[0]`, `found`: each its own message. `None`: raw TypeError, decoded by hint 1 |
| `s2-score` | same, line 8 | passes | the number; `problem["answer"]`; `RUNS[...]`; `run["thinking"]`; `len(run["reply"])`: each its own message. The whole run: raw TypeError, decoded by hint 2 |
| `s3-route` | same, line 5 | passes | key parts swapped; positive `right`: each its own message |
| `d4-held` | same, line 7 | passes | by id; kind alone: the two new messages |
| `d0-bill` | not tried again | passes | `run["cut"]`; `is None`: the new message |
| `d3-vote` | not tried again | passes | `if a`: the message about 0 |
| `b1-cell`, `b2-cell`, `d1-told`, `d2-both`, `d5-other` | run cleanly; every number in the prose matches the output | | |
| `m1-real` | not run in this stage (the builder ran it without a key) | | |

## What the builder did not test

- **Play stopping at an unanswered question: confirmed.** With `tank`, Space on the focused player played steps 1 and 2 and stopped at the question of step 3, with focus on the first choice. After the answer, play went on by itself and stopped again at step 5. After that answer it ran to step 7.
- **The flow by keyboard only: works.** Space to play, Tab and Enter to choose, focus returns to the player after each answer. One thing to know, by design and not a bug: after an answer the player waits up to nine seconds for the reveal to be read and then goes on, so a Space pressed in that time pauses it.
- **Predict by keyboard:** arrow keys choose, Tab then Enter checks. Enter on a radio button does nothing, which is the shared component's behaviour.
- **The box by keyboard:** arrow keys move between problems and the flow follows.
- **Recall:** the three questions reveal; "I missed it" on `r2` says "back tomorrow" and stores the date.
- **Case card:** asks first, takes a typed answer, shows the three parts and the source link after "Show what they did".
- **Links:** 25 outside addresses, all ones the claim check opened; Qwen's page was opened again here. Twelve glossary links resolve, no `[[…]]` left as text, 15 resources listed, four claim tags drawn.
- **390 px:** no sideways scroll on the page; the flow's text stays inside its drawing; no text leaves a hand note or the summary note. The box is about 2,800 px high there, as before.

## Left open

- **The core is at the limit**, 19 to 20.5 minutes. See the first section for the next cut.
- **The two new facts from Qwen's page** (output length, maths prompt) need the claim check.
- **The summary note still circles the highest score in each row**, the multi-step one included. The two caveat lines are directly under the table. A redraw without circles would be cleaner.
- **The summary note was edited with one script of asserted string replacements**, not with the Edit tool (the coordinates of eleven lines had to move). Every other file was changed with Edit, and the JSON files through `tools/add.py`.
- **Not seen in the browser after the last edits**: the removal of one paragraph from the `i-zero` reveal, the reworded second hint of `s2-score`, and four words in "Asking in words…". The page was loaded and walked after every other change.
- **`s1-answer` with `None`** and **`s2-score` with the whole run** still show a raw TypeError before the check. Hints decode both.
- **The claims sheet** still says the lesson "does not claim a cause" and still describes the old `i-zero`, the old second Predict question and the old widget text. This file and the build report are the current description.
- `m1-real` was not run with a key. Reduced motion, print and a screen reader were not tested.

State: this lesson's stored answers, code, recall mark and case-card state were removed from the shared profile, with its entries in `la:recall`. `la:last` still names this lesson. The tab is closed.
