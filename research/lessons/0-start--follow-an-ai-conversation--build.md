# Build report: "Follow an AI conversation"

Built 25 December 2026. File: `widgets/follow-an-ai-conversation.js` (`<claim-decoder>` and the flow `claim-questions`). Nothing else was edited.

**Result.** Widget, flow and all nine cells work at 1280 and 390 px. The numbers quoted beside the cells match the cells' output (0 numeric mismatches). The lesson still uses the old AutomationBench example, which no longer matches the widget: 9 places in the lesson, listed below, plus 4 other files.

## Changed from the spec, after the claim check

- The worked example is now **Terminal Bench 4.1**: 21.2 for Qwen4-35B-A3B against 24.2 for Qwen3.8-Flash-Next, so *behind* by 3.0 points. The values sit in one object, `EXAMPLE`, at the top of the file. The default text is built from it.
- A bare score is never read as a share of tasks. The panel says: "It is often the share of tasks passed, but that depends on how this benchmark marks. Some give partial credit. Some report a rating."
- There is a new checkbox, **"Each task is pass or fail"**. A score becomes a number of tasks only when the task count is known (typed in the box, or written on the same line as "198 questions") *and* the box is ticked.
- For Terminal Bench 4.1 only, the panel quotes the tester: 66 pass/fail tasks, each run 3 times, with a link. Opened today: https://artificialanalysis.ai/evaluations/terminalbench-4-1 ("Its 66 tasks span…", "the task passes only if every test passes", "pass@1 averaged over three repeats per task"). It is the one fact in the widget that is not from the reader's text or a definition.
- The flow's first question is now "What does the number 21.2 tell you by itself?" (right: "it depends on how this benchmark marks"). The second is "A gap of 3.0 points on 66 pass/fail tasks is about how many tasks?" (accepts 2; 66 × 3 ÷ 100 = 1.98).

## Other departures from the spec, and why

Each avoids a guess or a false statement. Real cards showed the need for most of them.

1. **Sums.** Counts on a line are added only when joined by "plus" or "+". The spec added every count on the line, which is wrong for "220B total parameters (including 64B Engram parameters)" (Hy4.1-flash card) and for tables of several models. Otherwise the panel says it does not add them.
2. **"1M tokens" with no word such as context beside it** is not recognised ("tokens of what?"). It could be training data.
3. **A percentage on a line that names no test**, or one followed by "faster", "accuracy loss" and similar, is not recognised as a score.
4. **Versions.** In "Terminal Bench 4.1 21.2" and "73.0% for Opus 5.6", the 4.1 and 5.6 are not read as scores. "Terminal Bench 4.1" alone asks whether 4.1 is a version or a score.
5. **Two scores make a gap only if they are for the same test**, so "MMLU 91.2, GPQA 86.9" gives none.
6. **Price direction** is read after the amount first ("$4 per million input tokens and $20 per million output tokens"). The spec's rule would have called the $20 an input price.
7. **"Max Input 991K"** and **"Max Output 128K"** are shown as those limits, not as the window.
8. **`active` in the flow.** The spec showed the share at station 4 and then asked for it before station 6. The share now appears only at station 6.
9. **Flow layout.** The stations are rows (question, answer) and the claim travels down them. In six columns the longer answers did not fit.
10. **Flow tally.** Answers such as "the vendor" are not in the text, so they are counted as "by how such posts usually work". The final line for `35B` reads "2 of 6 answered by the text. Also answered: 2 by your own numbers, 2 by how such posts usually work."
11. The widget puts the decoded text under the text box, and the panel beside it on a wide screen or under it on a phone.

## Values checked in the browser

| Action | Shown | Spec |
|---|---|---|
| `35B`, line 1 | 70.0 / 35.0 / 19.7 GB, none fits 16 GB | same |
| `A3B`, line 1 | 3B ÷ 35B = 8.6% | same |
| `35B`, line 2 | also 35B + 20B + 2B = 57B: 114.0 / 57.0 / 32.1 GB | same |
| `3B activated` | 5.3% | same |
| `1,048,576` | full window of input $0.063 | same |
| `BF16`, `FP8`, `Q4_K_M` | 114.0 / 57.0 / 32.1 GB; 2.25 bits would fit | same |
| `OMLX`; `Q4_K_M` edited to `Q9_Z` | not recognised | same |
| `GGUF`, `apache-2.0` | term; licence | same |
| price | $0.00012 + $0.00018 = $0.00030; $3.00 a day; $90.00 a month | same |
| `$4/$20` | $0.018; $180.00; $5,400.00 | same |
| `It has 1M and is state of the art` | "1M of what?"; loose word with its question | same |
| Memory 128 / 64 / 48 | 57B fits from 16 bits / 8 bits / only 4.5 bits | same |
| `21.2` | behind by 3.0 points; asks for the task count and marking | new example |
| `21.2`, tasks 66, box not ticked | "is each one pass or fail?", no number of tasks | new rule |
| `21.2`, tasks 66, box ticked | 14.0 tasks, gap about 2 tasks | new example |
| `21.2`, tasks 500, box ticked | 106.0 tasks, gap about 15 tasks | new example |

All eleven ask-back strings equal those in cell `d1-askback`.

**Flow.** Default: 8 steps, two questions, "3 of 6 answered by the text. The rest are your questions." With 66 and the box ticked, station 6 reads "behind by about 2 tasks". Adding the line "Scores are cited from Artificial Analysis." fills station 3. Also walked from start to end: `35B` (second question accepts 70), `3B activated` (5.3), `Q4_K_M` (wrong answer 40 gets "Not quite", 32.1 GB), `1,048,576` (0.06), the input price (0.0003), `OMLX` and a loose phrase (three steps). With empty text, or text with nothing known, the quiet line "Click a highlighted claim in the box first." appears.

## Text it was not designed for

- **Four model cards fetched today** from Hugging Face (first 20,000 characters of each): NemoChonk-Nano-95B-A7B-Preview, Hy4.1-flash, Muse-Glimmer-1.5-30B, Nemotron-Labs-Cascade-3-30B-A3B. About 10 ms each. I read the list of distinct terms found (up to 45 of each kind), not every chip in place. Three misreads were found and fixed: a sliding-window size read as context; "1.3% average accuracy loss" read as a score; `temperature = 1.0` and `width="100%"` read as scores.
- **26 short lines** of awkward phrasing. Examples: "$20/month" and "$5 per 1K tokens" are not recognised; "modified version of the MIT license" is not called MIT; "retrieval" and "storage" do not trigger "eval" or "RAG".
- **Nonsense**: `asdf qwerty 12345 blorp` finds nothing and says so. `X7 ZORP K_9 INT3` are each not recognised. Pasted HTML stays text.

**Known limits.**
- On a line about a test, any other percentage is still offered as a score. The Muse card's "0.1% misbehavior rate" is one. In "1.3% average accuracy loss vs 2.0% for int4", the 2.0% is still a score chip.
- Many ordinary capitals on a full card (`NVIDIA`, `README`, `H100`) are marked not recognised. That is honest but noisy.
- `bits` uses the largest count in the text, which on a comparison card may belong to another model. The panel names the count it used.

## Cells

Both widths: starter, then solution, by the real Run button. At 390 px the likely wrong answers in the last column were run too.

| Cell | Starter | Solution | Wrong answer tried |
|---|---|---|---|
| `s1-weights` | fails, "Fill the ____ gap first", line 3 | passes | no `/ 8`; 60e9; 35e9: each gets its own message |
| `s2-active` | fails, line 7 | passes | memory from active: right message |
| `s3-gap` | fails, line 5 | passes | no `/ 100`: right message |
| `s4-missing` | fails, line 14 | passes | `field not in claim`: right message |
| `b1-cell` | runs; second run with 35e9 gives 70.0 / 35.0 / 19.7 | no check | |
| `b2-cell` | runs: 82, 83.6%, about 13 | no check | |
| `d1-askback` | fails, line 16 | passes | no `.lower()`: right message |
| `d2-bits` | fails, line 2 | passes: 16.00, 8.47 | bytes, not bits: right message |
| `d3-solved` | fails, line 6 | passes: 0.06 / 1.33, 11.73 / 1.89 | failure cost ignored: right message |

The full script was run in the page's Python: "all checks passed".

At 1280 px only: replacing the gap with `None` gives a raw `TypeError` in every checked cell except `s4-missing`, because the cell's own print line fails before the check runs.

## Where the lesson no longer matches the widget

1. Line 28, opening: "57.9 on AutomationBench". That line is not in the box.
2. Line 128: ""57.9" means 57.9% were marked correct." The widget says the opposite: it depends on the marking.
3. Line 343 and the check message on line 379 ("The scores are percentages"): true only for pass/fail tests.
4. Lines 356 to 359 and 371 to 374, `s3-gap` starter and solution: AutomationBench, 57.9, 55.9, "a 2-point lead". With the new values the gap is negative: 66 tasks, 21.2 and 24.2 give −1.98, which rounds to `-2`. The wording must become "behind".
5. Line 384: the `None` check uses 57.9 and 55.9. It still passes; change it for consistency.
6. Line 390: "A two-point lead…" and "the honest output is `None`". The tester does publish the size, one click away.
7. Lines 415 to 417 and 444 to 446, `s4-missing`: the `qwen` claim is AutomationBench-AA. Its counts (2 and 6 questions) hold only while `n_questions` stays `None`.
8. Line 579, Right now table: its example is AutomationBench-AA.
9. Play has no instruction for the new checkbox. Suggested fourth item: "Click **21.2**. Put 66 in the tasks box and tick pass or fail."

Other files with the old example: `code/0-start/follow-an-ai-conversation.py` (lines 143 to 151), `content/catchups/reading-a-benchmark-claim.md` (line 8), `exams/0-start/follow-an-ai-conversation.md` (line 33 names AutomationBench-AA; the claim check names line 38). The note `content/notes/0-start/follow-an-ai-conversation.html` (line 24) says "2 points on 500 tasks = 10 tasks", which needs "pass/fail".

Small wording points:
- "Every number it recognises lights up": known terms are underlined in the accent colour, not lit. The box is labelled "Select an underlined term".
- "The player stops twice to ask you something": true for the default and the five claims walked above. A licence, term, loose word or unknown term gives a three-step flow with no question. A lone price, a "max output" limit or a claim in a text with no price can stop only once.

## Looks and access

- No horizontal overflow at 390 or 1280 px. At both widths, 17 different claims were drawn at every step: no text overlapped or left the drawing.
- Click, typing, the checkbox and Enter on a focused chip were driven as real input at 390 px. Play stops at the first question.
- Chips are about 24 px high on a phone, because they sit inside running text. Lines are spaced so that neighbours do not touch.
- Not tested: a screen reader, reduced-motion mode, Firefox and Safari. The parser uses lookbehind in regular expressions, which older Safari versions lack.

## Shared code

No bugs found. The progress these tests stored for this lesson in the browser was cleared.
