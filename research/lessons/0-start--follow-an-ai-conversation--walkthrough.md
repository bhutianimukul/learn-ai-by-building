# Beginner walk-through: "Follow an AI conversation"

Walked on 25 December 2026 at 1280 and 390 px, as a senior engineer who skipped every earlier lesson. Every activity was done by real input: the predict questions, the decoder, the flow, and every cell through its Run button.

**Result.** The worked example is now Terminal Bench 4.1 everywhere. AutomationBench-AA is used once, as the version story. All 6 Must fix and the open Should fix items of the claim check are applied. The core is 20 minutes, with no slack.

## What I found as the reader

1. **The page taught a wrong reading.** "57.9 means 57.9% were marked correct", "a 2-point lead", and a step 3 built on it. The widget already said the opposite, so the prose and the screen disagreed in nine places.
2. **The skill was read about, not practised.** The reader never answered the boss. The four-line reply sat in Go deeper as text. The opening did not mention a boss at all.
3. **Too long.** My measure of the draft was about 22.5 minutes: four Code along cells, three meeting questions, three catch-up cards that open by themselves for this reader, and two long experiments.
4. **Play did not match the screen.** "Every number lights up" (terms are underlined). No instruction for the new tasks box and checkbox. "Paste a line from another release" promised more than the decoder does.
5. **Step 2 (total against active) repeated** the question in The idea and the A3B panel of the decoder.
6. **"Fine-tuned often means…"** had no source, and sat in the core.
7. **A gap replaced by `None`** gives a raw `TypeError` before the check can speak (build report).
8. **Three "Before you start" cards** each ask a question before the lesson begins. One of them was needed only by the meeting question about fine-tuning.

## What I changed

### The example (lesson, script, exam, note, catch-up card)

- **Opening.** The boss forwards the post with one line: "New open model beats Opus at a tenth of the price. Should we switch?" The quoted lines are ones the box holds, and the chart score is 21.2 on Terminal Bench 4.1.
- **The idea, Score.** A score is often the share of tasks passed, but not always (partial credit, ratings). "21.2" is not a fact until you know the size, the version and the marking.
- **Step 2 (was step 3), `s2-gap`.** Terminal Bench 4.1, 21.2 against 24.2. From the card alone the output is `None`. With the tester's 66 pass-or-fail tasks it is `-2`: the new model is behind by about 2 tasks. New check messages: for `abs()` or swapped scores (returns 2), and for a swapped subtraction on the first test (returns -20). The text gives the tester's 21.7 today as one attempt in 198, labelled as our sum.
- **Step 3 (was step 4), `s3-missing`.** The claim dict is the Terminal Bench row. The second claim is the boss's line. Counts are still 2 and 6.
- **New question `p-reply`, after step 3.** The reader picks the reply to the boss. Each wrong choice is a mistake the lesson has just taught against: sizing the 4-bit build from the name (under 20 GB, real 32.9), and subtracting two scores from two posts.
- **Experiment 2 is now the version story** (`b2`, `b2-p`, `b2-cell`). Card: 57.9 against 55.9, no version. Tester's pages today, v1.5: 49.1 against 54.8. The cell prints "ahead by 2.0", "behind by 5.7" and `False` for "same version". The why quotes the tester on what changed (100 private tasks three times, in place of 657 once; partial credit) and says the card's version, 1.0.6, is our inference. It ends: a score without its version is not a claim you can check.
- **Script.** Section 3 uses Terminal Bench and asserts `-2`, `None`, and 42 and 43 of 198. New section 6 is the version story. Sections renumbered to 9.
- **Exam.** Question 12 names Terminal Bench 4.1. Question 4(b) says pass-or-fail. New question 14 on the version flip. Rubric 1, 4, 12 and 13 changed to match. Pass mark is now 12 of 14.
- **Note.** Item 3 reads: a gap in points becomes a count of tasks; pass or fail, 3 points on 66 tasks is about 2; no size, marking or version means ask; same name, new version, the ranking flipped.
- **Catch-up `reading-a-benchmark-claim`.** No "57.9 is the percentage marked correct". Counting needs pass-or-fail tasks. New bullet "Which version?". "Flawed tests or descriptions".

### Claim check

| Item | Done |
|---|---|
| Must 2 | Catch-up card rewritten |
| Must 3 | Right now: two new rows (the tester's pages today; size and marking of the tests), a line that the version is inferred with its tag, four Artificial Analysis sources in the front matter and the source line |
| Must 4 | See above |
| Must 5 | "Who measured" row rewritten: some rows labelled, Terminal-Bench 4.1 not |
| Must 6 | "Different testers" removed. The text now says we cannot tell, and gives the one source that ran both: 74% and 22%, same harness |
| Should 1 | Task counts are in step 2, the experiment and Right now |
| Should 2 | Thinking limits added to the Context row |
| Should 3 | "Three pages, three wordings" |
| Should 4 | "About two thousand numbers" |
| Should 5 | Step 1 text: the `Q4_K_M` files leave out the MTP part, so the match is partly luck |
| Should 6 | "7 to 9 times", now in Go deeper |
| Should 7, 8 | Vendor named in both places |
| Should 9 | "Is sometimes used for", in both places |
| Should 10 | No quotation marks around the benchmark name |
| Should 13, 14 | `content/resources.json`: "for many of them"; the Anthropic URL. Lesson sources use both redirect targets |
| Must 1, Should 11, 12 | Already done by the orchestrator. Not touched |

### Length and order

- **Moved to Go deeper:** the old step 2 (now the exercise `d0-active`), the SWE-bench Verified experiment (now `d4-p` and `d4-ceiling`, at the top of "A benchmark that broke"), and the meeting questions `m-open` and `m-tuned` with the training catch-up card (at the top of "Eleven loose words").
- **`needs`** is now `["parameters", "token"]`. The training card is still shown where it is used, in Go deeper.
- **The idea:** Score now comes before Context, so no stretch runs long without a question. Three link sentences to other lessons were cut from the core.
- **Play:** three numbered items. The third matches the tasks box and checkbox. One sentence states the decoder's limits. "The player stops twice" is now tied to selecting 21.2, where it is true.
- **Code along intro:** says that an error naming `NoneType` means an empty gap.

### Other files

- `content/glossary.json`: three `lesson` anchors pointed at headings that no longer exist (`active-parameters`, `dense-model`, `percentage-point`). Fixed. The `percentage-point` example no longer reuses 55.9 and 57.9.
- The widget was not changed.

## Cells, from a clean state, by the Run button

| Cell | Starter | Solution | Wrong answers tried |
|---|---|---|---|
| `s1-weights` | fails, line 3 | passes | no `/ 8`; 60e9; `None` (raw TypeError naming NoneType) |
| `s2-gap` | fails, line 5 | passes: 30, None, -2 | no `/ 100`; `abs()`; swapped; one score only: each gets its own message |
| `s3-missing` | fails, line 14 | passes: 2 and 6 | `field not in claim`; `is None`; test reversed |
| `b1-cell` | runs; second run with 35e9 changes every line | no check | |
| `b2-cell` | runs: ahead 2.0, behind 5.7, False | no check | |
| `d0-active` | fails, line 7 | passes | memory from active |
| `d1-askback` | fails, line 16 | passes | |
| `d2-bits` | fails, line 2 | passes: 16.00, 8.47 | |
| `d3-solved` | fails, line 6 | passes | |
| `d4-ceiling` | runs: 82, 83.6%, about 13 | no check | |

Both experiments open their "why" after the answer and one run. The full script prints "all checks passed" with local `python3`. Console: no errors or warnings. At 390 px the page does not scroll sideways, and the note's text stays inside its drawing. `grep` finds 57.9 only in the version story (experiment 2, Right now, script section 6, exam question 14).

## Time for the core

Reading at 200 words a minute, plus time for each activity.

| Part | Words | Activities | Minutes |
|---|---|---|---|
| Predict | 117 | 1 question | 1.0 |
| Play | 151 | decoder, 3 items; flow with 2 questions | 3.5 |
| The idea | 528 | 2 questions, 2 catch-up cards | 4.4 |
| Code along | 577 | 3 cells, 1 question | 7.9 |
| Break it | 359 | 2 questions, 2 runs | 3.2 |
| **Total** | **1,732** | | **20.0** |

The word counts include the choices and reveals. The longest stretch of plain prose between two activities is about 150 words. There is no slack: a reader who also plays with the prices in the decoder goes over.

## Not verified, and for the orchestrator

- I did not open Artificial Analysis myself. Every figure from it (49.1, 54.8, 21.7, 66, 100, 657, 74% and 22%, mini-swe-agent, both quotations) is taken from the claim check. The check does not name the page that shows 74% and 22%. The lesson links the tester's Terminal-Bench page and the two model pages.
- "Apache 2.0 allows commercial use" stays as the author wrote it. The claims sheet labels it inferred.
- The claims sheet's own sections "Widget and flow spec" and "Numbers and outputs quoted in the prose" still describe the old example. I do not own that file.
- The build report uses the old cell ids. Now: `s2-gap` (was `s3-gap`), `s3-missing` (was `s4-missing`), `d0-active` (was `s2-active`), `d4-ceiling` (was `b2-cell`).
- The exam has 14 questions and a new pass mark. A fresh learner should take it.
- `tools/index.py` was not run, so `needs` in `curriculum.json` is unchanged.
- Not tested: a screen reader, reduced motion, Firefox and Safari.
- My test progress for this lesson was removed from the browser.
