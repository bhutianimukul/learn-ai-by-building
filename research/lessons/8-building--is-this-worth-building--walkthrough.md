# Walk-through: 8-building/is-this-worth-building

Stage 3, 2026-12-25. Done in the preview browser at 1280 and 390 px, as a senior engineer who knows no machine learning. Files changed: the lesson, `widgets/is-this-worth-building.js`, the summary note, the exam, this lesson's entries in `content/wild.json`, `content/resources.json` and `content/glossary.json`, and one line of the claims sheet. `code/_lib/worth.py`, the full script and the expected-value card were read and left as they were.

## Core reading time

**About 19 minutes (18 to 20).** Before: 21 to 23 by the author's count, nearer 25 by mine.

| Part | Words read | Doing |
|---|---|---|
| Predict | 110 | one answer, 0.5 min |
| Play | 190 | three changes in the calculator, 1 min; the flow, 9 or 10 steps with two questions, 1.5 min |
| The idea | 490 | one question, 0.5 min |
| Code along | 670, plus a 117-word key table to look things up in | three gaps (2, 1 and 1.5 min), two cells to run and read (1 min) |
| Break it | 430 | two predictions and two runs, 1.5 min |

That is about 2,000 words of reading (just under 9 minutes at 230 words a minute) and about 10.5 minutes of doing. The margin is thin. Not counted: the 183 words of hints, and the two catch-up cards, which open by themselves for a reader who skipped the lessons they point to (about 1.5 minutes more for that reader).

How it got there:

1. **Step 4 is run-only**, as the claims sheet proposed. The cell shows the finished `examples_needed` and prints the table. The hand check (64), the "70% to 90%" example and the number-line note moved to Go deeper, "Where the wobble rule comes from". The rule and "half the gap needs four times the examples" stay in the core.
2. **"Write the case" moved from the end of Break it to the start of In real models.** It was the largest block in the core: about 480 words plus three to four minutes of writing. It is not in Go deeper, so every reader still meets it, uncollapsed, straight after the experiments. Break it ends with one sentence that points to it. Step 4 alone would not have reached 20 minutes. **The orchestrator may want to confirm this choice**, since the brief named Go deeper as the place to move things.
3. **The Air Canada card moved** from between the two experiments to In real models, beside the other two cards.
4. **The third question in The idea (`p-caught`) became prose.** The hand note directly under it showed the answer (1.5) before the reader typed it.

## Decisions from the brief

1. **Flow code panel.** It now shows the ledger as eleven lines of formulas in words (`earn = right × value of right` …), each 34 characters or fewer. The highlighted lines were mapped again and checked on every step, with and without a person checking. Beside the drawing at 1280, under it at 390.
2. **Check messages.** The s4 message fell away with decision 3. For s1, the two raw errors (`NameError` for `p * value_right`, `TypeError` for `per_request` without `(idea)`) are decoded in the first hint, which ends "No error? Press Hint again." Both errors were produced in the page and match the hint's wording.
3. **Time.** See above.
4. **The seven scripted edits** were read in the file and on the page: the `answer` attributes (0, 70; the third question is gone), the `unit-economics` term, the Break it 2 "why" sentence, the scorecard intro, the tribunal card (now moved again, with Edit), and the RAND wording (changed again for the claim check). Nothing was broken by the script.
5. **Writing box.** `noun`, `sketch="no"` and `placeholder` work: no canvas, label "Your paragraph", button "I have finished my paragraph. Show the guide".
6. **Invented numbers** are now said in: the lesson opening, the calculator header and its note, the flow's first step, the ledger hand note, the Code along intro, the line after Step 1, the eval catch-up line, the scorecard intro, Break it experiment 1, both sample paragraphs' lead-in, In real models, four places in Go deeper, the recall answer and the summary note (its line is now 16 px, was 14).

## Claim check: every Must fix and Should fix

| Item | What was done |
|---|---|
| Must 1, 382 in the sample paragraph | The paragraph now tests the full bot on the 400 with the 382 bar, and names the small-refunds bot as what to look at if it fails. It also opens with what the bot does (the guide's own first point), 106 words. |
| Must 2, "tells you which world you are in" | Replaced with the suggested wording: $28,000 is the most the test could be worth. Exam rubric 9 says "at most". |
| Must 3, Honeycomb Trigger measure | Card and resource changed to the suggested wording (5.8% against 3.6%, a gap they did not trust). Exam rubric 10 too. |
| Must 4, Air Canada "what happened to it afterwards" | Card, exam rubric 10 and the claims sheet changed. |
| Should 1, "every request earns" | Lesson, recall r1 and the glossary entry now say "the average request". |
| Should 2 and 3, Air Canada "He" and invented quotation | Both changed as suggested. |
| Should 4, Honeycomb "see and change" | The launch post was opened today (title "Observability, Meet Natural Language Querying with Query Assistant", by the same author, "Updated: August 27, 2024"). It has "plain English" and "tweak it with the Query Builder UI, run it again". The card quotes it by name, "our reading" uses the suggested wording, and the post is a new front-matter source. The card schema has one source field, so the second post is named in the text only. |
| Should 5, 39% | "active free-tier teams that ran manual queries". |
| Should 6 and 7, Zillow | Card: "This was price forecasting. The press release does not say what system made the forecasts", "at the company's own risk" (also in `turn` and the resource). Lesson: "Its job was to forecast prices, not to write text", "for more than the company then expected to sell it for". Exam rubric 10 follows. |
| Should 8, "seconds, not a customer" | Sample paragraph and glossary `human-in-the-loop` changed. |
| Should 9, model retirement | "A hosted model you call can be retired by its vendor", with a link to Choosing a model, which has the dated examples (checked in that file). |
| Should 10, unsourced | "Easy to overstate"; "A 2024 RAND report contains the words…"; the resource no longer says "often-quoted". |
| Should 11, Contract checker milestone | Suggested sentence used. |
| Should 12, heading | Now "Wound down, shipped as an experiment, taken to a tribunal". |
| Should 13, Zillow title | Front matter uses the page's title. |
| Should 14, resources | Both entries list this lesson. The Huyen line now mentions chapter 1's planning part, from the table of contents quoted in the claims sheet. |

## Builder's findings

| Item | What was done |
|---|---|
| 1 Flow shows Step 1's answers | Fixed (decision 1). |
| 2 s4 message | Gone with the gap. |
| 3 s1 raw errors | First hint. |
| 4 s2 without brackets | New check line for 36, 27 and 18 on the top example: "brackets are missing. Python divides before it adds…". The last message also names the formula. Tested with three forms. |
| 5 s3 "-3,720" | Prints "-$3,720". |
| 6 Number-line note | "400 examples blur everything within ±2.7". Its labels went from 14 to 16 px and its text from 16 to 17. |
| 7 Hand notes on a phone | "28.5 wrong, stopped" shortened to "28.5 stopped", so nothing runs past the edge. The quiet lines in notes 2 and 3 went from 16 to 18 px. At 390 px the smallest text is now about 12 px in the two 460-wide notes. |
| 8 `parseNumber` | Already fixed in `js/components/predict-q.js` by someone else: "-$9,800" is read as −9800. The flow keeps its text question, which works. Its code comment about the bug is now out of date. Not changed. |

## Other things found as the reader, and fixed

- "Break-even" was a column in the calculator and a caption in the flow before anything explained it. Play step 2 now defines it in one clause, and the flow's break-even step says what it is.
- The calculator said "Needs 5 examples to tell these apart". Now "Telling the assumed share from break-even needs about 5 checked examples".
- Play step 2 said "Drag share right"; the label is "Share right" and a phone reader types. Now "Move **Share right**".
- The scorecard and Break it 2 needed the Step 4 cell. A needed cell without a check hands over whatever the reader left in it, so a reader who broke Step 4 would have broken both. They now take `examples_needed` from the supplied `worth.py`, which is the same code.
- "about 40 lines of Python" is now "about 30": the reader writes or reads about 32.
- The scorecard bullet for the Contract checker now gives its $2,560.
- Break it 2 said "14 examples are enough". The lesson says the rule is not to be trusted for so few, so it now adds "use a few dozen".

## Cells, at 1280 unless noted

| Cell | Starter | Wrong answers tried | Solution |
|---|---|---|---|
| `s1-ledger` | "Fill the ____ gap first" | gain without `p`, harm with `1 - p`, one request, the slide, build cost subtracted (390): each its own message. `NameError`, `TypeError`: raw, decoded by hint 1 | Passed, output as in the prose |
| `s2-break-even` | gap message | upside down (1.11), no brackets (36), half brackets (27), no fixed cost, divided by value: each a clear message | Passed: 27.6%, 93.1%, 47.4% |
| `s3-rests-on` | gap message | quoted `"name"`, all at once, mutation: own messages. Lost keys: raw `KeyError`, decoded by hint 3 | Passed: `value_right`, `p_right`, `volume` |
| `s4-examples` | run-only: 5, 2,268, 4; has 5,000, 400, 0 | | |
| `s5-scorecard` | run-only: $4,320 and 6.9 mo; −$9,800 and never; $2,560 and 31.2 mo; milestones $1,500, $2,000, $1,200 | | |
| `b1-cell`, `b2-cell` | run-only: −$1,020, 73.1%, −$2,200, 93.6%; −$27,000, −$9,800, $7,400, $24,600; $22,920, 77.3%, 14 | | |
| `d1-targeted` | gap message | two wrong fills, each a clear message | Passed: −$9,800, −$2,200, $20,520 |
| `d2-flip` | gap message | `f(mid) > 0` and `f(mid) < 0`: the "ran to one end" message | Passed: 0.47, 33.88, None |
| `d3-ranges` | run-only: 85%, 27%, 100% | | |

Reset, Hint and Show solution were pressed on Step 1. s4, s5, b2 and Step 1 were run again at 390: no sideways scroll, and long output scrolls inside its own box.

## Everything else tried

- **Predict**: "$180" typed with real keys (wrong, reveal opens, part ticks), then "0 dollars" and "$0" (right). `p-breakeven`: 0.7 and 30 wrong, "70%" right.
- **Calculator**: real clicks and typing at 1280 (Refund bot at 94%: +$7,400, 8.1 months, 3,048 examples), a real tap on the checkbox at 390 (Reply drafts unchecked: −$1,020, break-even 73.1%, 880 examples). Reset works. Play ticks on the first change.
- **Flow**: Refund bot at 1280 (9 steps, wrong answers "18400" and "9800" get "Not quite" with the sum) and Reply drafts at 390 (10 steps, "30%" wrong, "4,320 dollars" right). One screenshot at 390 looked right.
- **Break it**: both "why" texts stay shut until the prediction and the run. A wrong choice shows the right one.
- **Writing box and scoring guide** (first test in this lesson): the guide stays shut until something is written, text is saved, the guide opens with eight points and the model paragraph. Tried with a realistic first attempt that scores about 5 of 8; the guide says what is missing.
- **Recall** (first test): r1 answered wrong and marked missed ("back tomorrow", queued for the next day), r2 typed to match, r3 revealed without typing. The part ticks.
- **Catch-ups and Before you start**: both cards render with this lesson's example. The expected-value check takes "2.5" as wrong and "$1" as right.
- **Terms**: all ten open a popover with a glossary link. **Links**: all internal anchors exist; `11-evals/sample-size-and-confidence` is still a planned lesson, as in Choosing a model.
- **Layout**: no sideways scroll at either width with Go deeper open; the margin note does not overlap the calculator, the list or the flow; no text leaves any hand note.

## Not done, and why

- **`p-breakeven` shows "the answer is 70"**, without the percent sign. Left: the question asks for a percentage and "70%" is accepted.
- **The idea now has about 215 words** between its question and Code along, with a hand note in the middle. Over the 150-word guide. A question there would cost the time just saved.
- **The writing box accepts two characters** before the guide can be opened. Shared component, not changed.
- **Recall hides nothing after "Check"** but does not repeat the reader's text beside the answer; the box stays above it. Shared component, fine.
- **Claims sheet "Numbers and outputs" table** still lists Step 4 as a checked cell and the third question. Only its Air Canada line was changed.
- **Widget comment** above `moneyAnswers` still describes the `parseNumber` bug that is now fixed.

## Unverified

- The full script from a terminal (not allowed here). It was not edited.
- CI: the s4 cell is now a cell without a check, and s2 and s3 have new assert lines. Solutions pass and starters fail in the browser; `tools/check_lessons.py` has not run.
- Firefox, Safari, a screen reader, reduced motion.
- The 5.8% and 3.6% Honeycomb figures are taken from the claim check's quotation, not opened again by this stage. The launch post was opened.
- The exam was edited in three rubric lines and not taken again.

## For the orchestrator

- **This lesson's entries in `content/wild.json`, `content/resources.json` and `content/glossary.json` are no longer shown as changed by `git status`.** A commit made during this stage ("Publish When a problem does not need an LLM") appears to have taken those files with this draft's entries in them. The edits listed above are on disk; whether all of them are in that commit was not checked.
- The browser profile: every key this stage stored for the lesson was removed, the lesson's progress entry and the writing box were put back as found, and the tab is closed.
