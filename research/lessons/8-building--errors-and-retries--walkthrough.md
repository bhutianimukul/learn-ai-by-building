# Walk-through: 8-building/errors-and-retries

Stage 3, 2026-12-25.

**Part A: done** (everything that needs no browser). **Part B: not started.** The local site server was not running, so the page has not been opened. Nothing below says how anything looks or behaves in the page. Every result here is from plain Python in a terminal, in the order of `tools/check_lessons.py`: library, needed cells' solutions, the cell's code, the check.

## Summary

- Both mismatches from the build file are fixed.
- All five weak checks are closed, and the six unclear messages are fixed or decoded in a hint.
- 74 likely answers, right and wrong, were run against the seven checked cells. Every one gives the expected result. The seven solutions pass and the seven starters fail.
- Step 4 moved to Go deeper. The idea of an idempotency key stays in the core, with one question.
- All 12 items of the claim check were already applied by the author. Three small leftovers were fixed.
- One error in the exam rubric was found and fixed (question 1c).
- `fault_server.py`, `storm()` and the widget were not changed. The builder's proof that the JavaScript port equals the Python still holds.

## The two mismatches

| Where | Was | Now | Checked by |
|---|---|---|---|
| After step 3 | "They changed nothing else." | "They did not fix the rest. 13 calls still end in **handle**, and 6 in **stop**. Of the 174 in **use**, 9 are the wrong answer." | The script now asserts both rows of counts |
| Recall 3 | "A deadline for the whole operation stops the loop after the first attempt." | "…with a deadline of 60 seconds or less, the loop stops after the first attempt." | The script now asserts 1 request at 60 s and 2 at 61 s |

## Checks that accepted a wrong answer

| Cell | Wrong answer | New assert | What the reader is told |
|---|---|---|---|
| `s4-key` | `if DONE:` (also `len(DONE) > 0`) | A job for ticket 18 runs after ticket 17 is done. A `KeyError` is caught | "Your test said "already done" for a key that is not stored. Ask about this key, not about the whole table: `key in DONE`." |
| `s2-wait` | `min(cap, float(told))` | `retry-after: 20` must give 20.0 | "The cap is for your own guess, not for the server's number… Whether 20 seconds is too long to wait is the deadline's decision, in step 3." |
| `s2-wait` | 8 in place of `cap` | `cap=2.0` after 6 failures must give 0.5 | "wait_before must use its `cap` argument, not the number 8." |
| `s3-loop` | `failures >= 3` (also `== 3`) | `max_attempts=2` must send 2 requests | "Compare `failures` with the argument `max_attempts`, not with the number 3." |
| `d2-jitters` | 1 in place of `base`, 8 in place of `cap` | `base=2.0, cap=50.0` must give 3.0; `base=2.0, cap=2.5` must give 2.5 | "decorrelated must use its `base` argument…" and "…its `cap` argument…" |

`int(told)` still passes in `s2-wait`, as the builder advised. `>` in place of `>=` for the deadline also passes: both are defensible.

## Messages that did not explain

| Cell | Answer | Fix |
|---|---|---|
| `s2-wait` | `rng.uniform(base, ceiling)` | A new assert in front of the "no jitter" one: "Your random wait starts at `base`, not at zero…" |
| `d2-jitters` | `base * 3`, `3 ** failures` | The second message now says "The top of the range is 3 times the previous wait, not 3 times `base` and not a power of `failures`". "The low end is `base`, not 0" moved to the first assert, where it is true |
| `d1-expected` | `(1 - p ** n) / (1 - p)` | The hint and the check no longer call it the sum for unlimited attempts. The hint says it is right except at p = 1 |
| `s1-classify` | a pile name without quotes | A new first hint: each gap is text in quotes; a `NameError` such as `name 'stop' is not defined` means the quotes are missing |
| `s2-wait` | `2 ^ (failures - 1)` | A new hint decodes the `TypeError` |
| `s4-key` | a list or the job as key; `key not in DONE`, `True`, `DONE[key]` | Two new hints decode `TypeError: unhashable type` and `KeyError` |

Ten of the 74 answers still stop with a raw Python error from the cell's own demo line, before the check runs: five in `s4-key` (a list or the job as key; `key not in DONE`, `True`, `DONE[key]`), the two divisions by zero in `d1-expected`, `previous * 3` in `d2-jitters`, the unquoted name in `s1-classify` and `^` in `s2-wait`. Each now has a hint that names the error. I did not restructure the cells to avoid them: the demo line is what makes the cell worth running, and the page code that shows errors is in `js/`, which is not mine to change.

## What a reader would trip on, and what changed

**Core**

- **Step 4 moved.** Code along has three steps. The cell (same id, `s4-key`) is now the first exercise of "Idempotency, in full" in Go deeper. In its place the core has a short section, "The loop cannot see a job that arrives twice": the queue story, the key `("summary", 17, "v3")`, and one choice question (`i-key`) about a key that includes the delivery number. Harder exercise 6 and the script's docstring were reworded to match. The `build` line now ends "plus an idempotency key in Go deeper".
- **The deadline and the Predict trap.** One new paragraph after step 3: under the default deadline of 30 seconds the loop sends the 120-second report once. The script asserted this already. Recall 3 and exam question 1(c) rely on it.
- **The ceiling question gave its own answer.** The sentence before it listed "1, 2, 4, 8, 8". It now says "the ceilings start 1, 2, 4".
- **Play.** "Up to the same ceiling" used a word not yet explained: now "up to the wait it had before". Task 3 says "Go back to **None**", because task 2 leaves the box on Full. "It stops twice" is now "With the starting settings it stops twice", which is what the builder found.
- **Terms explained or linked at first use:** timeout (linked in the first paragraph), SDK (in the Predict reveal, with "the vendor's client library"), 529 ("Anthropic's status for an overloaded service"), `retry-after` ("a header, which gives a wait in seconds"), ceiling ("the longest wait you allow"), streaming (in the piles table), evals, `Clock`, `Rng` and `FakeServer` (one phrase each), and the statuses 408 and 409 (a comment in step 1).
- **Simulated results are labelled where they appear:** the step 3 results ("These counts come from the simulated server, with faults drawn at rates we chose"), the first cell of The idea, the last paragraph of experiment 1 ("It measures no real service"), the new exercise cell, and the picture printed by experiment 1, which now has a title line.
- **Experiment 1** says "Seeds 1 to 20 give 67 to 76", which is what the cell prints.

**In real models and Go deeper**

- Circuit breaker and gateway have a phrase each. The module 12 links say "planned for".
- "A sampled model" is now "A model picks each word with some randomness", with a link to sampling.
- Prompt caching, tool call and structured output have a phrase and a link at first use.
- "Both vendors offer a batch API with its own limits" had no source on the claims sheet. It now quotes Anthropic's errors page only, and says what a batch API is.

**Other files**

- **Exam, question 1(c).** The rubric said a 60-second deadline gives one request. With the lesson's loop it gives two: the first attempt ends at 50 seconds, a short wait fits, and the second attempt is cut off at 60. The question now asks about a deadline of 50 seconds, which does give one request, and the rubric says so.
- **Exam, question 12.** The rubric's advice to "compare the vendor's usage report with your own log" is not in the lesson. It now gives the advice the lesson gives. Parts (a), (b) and (c) match the lesson: charged at Anthropic if on track to succeed; the token count and whether the server stops are not stated; nothing found from OpenAI.
- **Script.** Two groups of asserts added (the step 3 counts, the 60 and 61 second deadlines). It runs and ends "All checks passed."
- **Glossary, `retry-storm`.** The example said "100 clients are refused". 80 are. Replaced through `tools/add.py`.
- **Claims sheet.** The table of quoted numbers has the new rows, and a section at the end lists what part A changed.
- **Summary note and catch-up cards:** read, consistent, not changed. The shared `rate-limits` card was not touched.

## The claim check

All 3 "Must fix" and 9 "Should fix" items are in the lesson, the exam, the shared entries and the claims sheet. I read each one against the text. Leftovers fixed here:

- The front matter still said "AWS Labs" for the simulator. Now "AWS Samples".
- "They are module 12" read as if the lessons exist (the check's note on internal links). Now "planned for".
- The author did not use one suggested OpenAI quotation, because they could not find the sentence, and kept the one they had read. That is the right call and I left it.

## Each cell, in plain Python

| Cell | Where | Starter | Solution |
|---|---|---|---|
| `i-timeout` | The idea | runs: 3 requests, status None, 180 s, billed (6000, 18000) | no check |
| `s1-classify`, `s2-wait`, `s3-loop` | Code along | fails on the gap | passes |
| `b1-cell`, `b2-cell` | Break it | run | no check |
| `s4-key`, `d1-expected`, `d2-jitters`, `d3-stream` | Go deeper | fails on the gap | passes |

Every number the prose quotes was compared with this output again after the edits.

## Reading time for the core

About 1,880 words of prose with the introduction, the reveals and the "why" texts, three cells with gaps, one cell to run twice, the box and its player, two experiments and six questions.

My count is **about 20 minutes, at the top of the range**: 8 to 9 minutes of reading and 11 to 12 of doing. Before the move it was 22 to 23. A reader who writes every gap without a hint may still take 22. If part B shows it runs long, the next thing to move is the cell `i-timeout`, which repeats the Predict question in code.

## Declined

- **No change to `js/`.** A raw Python error from a reader's own line is shown as Python wrote it. Hints decode the ones found.
- **No change to the widget, `storm()` or `fault_server.py`.** Nothing in part A needed one.
- **The What's new entry was not added.** That is the orchestrator's decision, as the claims sheet says.
- **Edits to the lesson's first few lines were made with a script before I switched to the Edit tool.** The result was read back and the cells rerun. All later edits used Edit.

## Still to check in the browser (part B)

At 1280 and 390 px, by real interaction, with the console open.

**The lesson page**

1. The page renders: front matter, ten sections, three hand notes, the summary note. Code along shows three steps.
2. The piles table renders as four rows. The **handle** row holds a term link (`[[streaming]]`): confirm it does not break the row.
3. Every term link opens its popover: timeout, SDK, jitter, refusal, streaming, exponential backoff, evals, deadline, idempotency key, sampling, token bucket, prompt caching, tool call, structured output, batch API, stop reason, idempotent.
4. The three catch-up cards open. `rate-limits` is used once now, not twice as the build file says.
5. The new question `i-key` in Code along: three choices, the second is right, the reveal opens after an answer. Its link to `~idempotency-in-full` opens Go deeper at that heading and offers the way back.
6. Code along ticks when `s1-classify`, `s2-wait` and `s3-loop` have passed, without `s4-key`.
7. Both company cards, the first asking its question. Eleven resources.

**The cells**

8. Each checked cell: the untouched starter shows "Fill the ____ gap first" with the line number, and the solution passes.
9. `i-timeout` with 60 and with 200.
10. `s3-loop` with and without steps 1 and 2 finished: which version it says it used, and whether the output of the needed cells is hidden.
11. `s4-key` in its new place: it runs with nothing from Code along finished.
12. The wrong answers that end in a raw error, to see what the page shows and whether the hint is enough: `s1-classify` without quotes; `s2-wait` with `^`; `s4-key` with a list as key and with `key not in DONE`; `d1-expected` with `1 / (1 - p)`; `d2-jitters` with `previous * 3`.
13. One wrong answer per new assert, to read the message as the page shows it: `min(cap, float(told))`, `rng.uniform(base, ceiling)` and `min(8, …)` in `s2-wait`; `failures >= 3` in `s3-loop`; `if DONE:` in `s4-key`; `(previous or 1) * 3` in `d2-jitters`.
14. `b1-cell`: the new title line above the picture; the "why" opens after the answer and the run. The same for `b2-cell`.
15. Running time of `d1-expected` (2,000 calls), `b1-cell` (24 storms) and `s3-loop` (400 calls) in the browser's Python.

**The box and the player** (the builder's list, unchanged, plus the wording I changed)

16. Everything under "The box" and "The flow" in the build file's part B list.
17. The three tasks in Play against the labels on screen: a button named **None**, a button named **Full**, a field for attempts, and a result that shows when the last answer came. Reword the tasks if a label differs.
18. With the starting settings the player asks two questions.

**Time**

19. Go through the core once as the reader and time it.
