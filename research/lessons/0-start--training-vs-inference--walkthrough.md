# Beginner walk-through: `0-start/training-vs-inference`

Done 25 December 2026 in the built-in browser at 1280 and 390 px, as a senior engineer who is new to machine learning and skipped every earlier lesson. Every activity was done, with two or three realistic mistakes per cell.

## Result

- **Core time: about 20 minutes** (20.4 by the measure below, which is good to about 2 minutes either way). Before: 28.1. The reference lesson by the same measure: 20.0.
- All 3 Must fix and all 10 Should fix items from the check file are applied.
- All 4 points from the build file are applied.
- 10 cells, all behave. Console clean. No sideways scroll at 390 px.
- Exam and rubric match the lesson again (4 rubric lines changed).

## How the time was measured

Nobody can time a real beginner here, so the core was counted, with one formula for this lesson before, this lesson after, and the reference lesson `tokenization-bpe`. The constants were chosen so that the reference comes out at its stated 20 minutes.

- Prose (questions, options, reveals and "why" texts included): 230 words a minute.
- Starter code: 2 seconds a line.
- A cell with a gap: 45 seconds to type, run, fix one mistake and read the output. 15 seconds for each extra gap.
- A Break it cell: 30 seconds. A question: 10 seconds.
- Play: 75 seconds. The flow: about 8 seconds a step.
- The two catch-up cards, open for a reader who skipped everything: 70 seconds.

| | Words | Starter lines | Gap cells | Break it cells | Questions | Flow steps | Minutes |
|---|---|---|---|---|---|---|---|
| Reference lesson | 1,609 | 85 | 5 | 3 | 7 | n/a | 20.0 |
| This lesson, before | 2,827 | 147 | 5 | 3 | 10 | 11 | 28.1 |
| This lesson, after | 1,995 | 100 | 3 (5 gaps) | 2 | 6 | 9 | 20.4 |

After, by part: Predict 1 min, Play 2.5, The idea 6.5 (with the flow and both catch-up cards), Code along 7, Break it 3. It is 0.4 over on paper. Cutting further would mean dropping the Play fox experiment or a kept step, so it was left there. The prose is still about 380 words longer than the reference; the lesson pays for that with three fewer cells.

## What was moved or cut to get there

In the order the claims sheet gave, then further, because the four listed moves only reached about 23 minutes.

1. **The timing table of old step 3** and its question `p-double` moved to Go deeper, into "Why the two bills scale differently", as the cell `d0-bills`. It now times each row three times and keeps the fastest.
2. **Old Break it 2** (ask outside the training data) moved to Go deeper as "Asking outside the training data" (`p-outside`, `d0-outside`). Its one new point is two sentences after step 2.
3. **Passes 2 and 3 of the flow** are gone. The flow has 9 steps. Step 8 says where two more passes bring `w`, and its second line lists the average error after each pass. The numbers still match step 3 (2.9995, 29.9953).
4. **The resend question** `p-resend` is one sentence of prose.
5. **Old steps 1, 2 and 3 are one cell.** The reader writes the comparison in `count_changes` and one call of it. Training, saving, deleting, loading and the 1,000 calls are given code in the same cell. Code along has three steps: both lives with a file in between, chatting is not training, the neural version.
6. **The second Predict question** (`p-zero`) is cut. The intro now names training and inference.
7. **Break it 1 reuses step 3's functions** (`needs="s3-nudge"`), so its cell is 8 lines, not 17. Its second run (0.3 and 0.45) is one sentence that points to Go deeper.
8. Prose tightened everywhere. No stretch between two activities is over about 160 words.

Kept as asked: old step 4 (now step 2), old step 5 (now step 3), Break it 1, old Break it 3 (now Break it 2). References to step and experiment numbers were updated through In real models and Go deeper.

## Found as the reader, and fixed

| Found | Fix |
|---|---|
| "On the left", "on the right", "the right-hand half of the picture": wrong on a phone | Panels are named: "the Training panel", "the line under the button", "the part labelled Inference" |
| "Press Generate five times. You get different sentences": five presses can repeat | "The sentences vary (a repeat is possible)" |
| Hand note in Play says slow and fast; the box reports microseconds for both | One paragraph says so, and says where the gap comes from: a real run reads trillions of words over weeks. The note now says "fast · every request", not "fast · constant" |
| "The time for one call does not move" | Gone from the core. In Go deeper: "stays in the same range", with the reason timings jump |
| `seed` and `"context": 1` were used and never explained | One clause each ("a seed that fixes the dice"), and the given code says "different dice each time" |
| "The loss went to infinity" used "loss" before it was explained | Reworded. "Loss" is first explained in Go deeper |
| Step 4 explained the rule again in 95 words, right after the flow showed it | 40 words, and the hand note carries the rest |
| "The file in between" and old step 2 said the same thing twice | The idea keeps "frozen" and the cutoff. Step 1 has the file, the 267 bytes and the words weights and checkpoint |
| Timeline hand note: the last label ran 35 units past the edge of the drawing at every width | Moved and set one size smaller. No label leaves any drawing now |
| Old step 2's output line compared two strings ("same numbers: True") | The cell points the reader's own instrument at the loaded model: 16 numbers |

## Check file

**Must fix**

1. Pinned ID against alias: In real models (text and Right now box, with the three vendors' own words), action 1, the "got worse this week" row, the production list and the interview answer. The vendor's side (serving software can change under one ID) is added. Two sources added: OpenAI's `chat-latest` page and Google's models page.
2. OpenAI API cell: the safety-classifier exception, quoted from the help page.
3. Google cell: AI Studio is a paid service on an account with active Cloud Billing or a Workspace enterprise account, quoted. The paid rules apply in the EEA, Switzerland and the UK.

**Should fix**: 1 temporary chats "while they remain temporary", and what happens to a saved one · 2 "By default," restored · 3 the Inferred step now gives its real reason · 4 "ChatGPT's memory", both forms, and the sentence that fits sense 4 · 5 PyTorch quotation cut to the part that fits · 6 "Among the models here, only the open ones publish this" · 7 "The arithmetic stores nothing" · 8 "nearly the same table" (lesson and resource) · 9 "Ben Allal et al." (front matter and resource) · 10 glossary `checkpoint`: "from megabytes to hundreds of gigabytes".

## Cells, from a clean state

Run at 1280 and again at 390 after clearing this lesson's saved state.

| Cell | Untouched starter | Solution |
|---|---|---|
| `s1-changes` | "Fill the ____ gap first", line 12 | passes: 16, 267 bytes, 1,000 calls, 166 answers, 0 |
| `s2-teach` | same, line 15 | passes: `{}`, `[]`, 0, `{'sat': 1.0}`, 6, `{}` |
| `s3-nudge` | same, line 5 | passes: 6.0000, 0.3240, 0.0175, 0.0009, 30.0 |
| `d1-batch`, `d2-slope`, `d3-bill` | same | pass |
| `b1-cell` | runs: 10.50 … 527.78. 0.3 converges, 0.45 reaches 63.12 | n/a |
| `b2-cell` | runs: 0.25 → 0.143, count 2 and 2. With `MORE * 20`: 0.016 | n/a |
| `d0-bills` | runs in 1.6 s: 45, 91, 184 ms; 343, 354, 355 bytes; 1.77 to 1.87 µs; about 102,000 to 104,000 calls in three runs | n/a |
| `d0-outside` | runs; second run gives `{'sat': 1.0}` | n/a |

Wrong answers tried, each with the message written for it: `word not in old_row`; `count_changes(empty, loaded)` (new message); `len(outputs)`; only the first gap filled (points at line 35); `train(NEWS)`; `train(TEXT + NEWS)`; `new_model = loaded`; error with the sign flipped; returning the adjustment alone; leaving out `x`. `old_row[word]` still raises `KeyError` before the check, as the hint says.

Also checked: Play (16, 0 on five calls, the fox sequence, 6); the flow at 0.1 and 0.5, both questions with a wrong and a right answer; all 8 questions; both "why" texts open after a prediction and a run; every part of the core ticks.

## Files changed

- `lessons/0-start/training-vs-inference.md`
- `widgets/training-vs-inference.js` (flow: two pass steps removed, one caption changed)
- `exams/0-start/training-vs-inference.md` (question 2 wording; rubric 2, 7 and 9)
- `content/glossary.json` (`checkpoint` example), `content/resources.json` (`smollm2-paper` title, `karpathy-makemore-1-count-table` text)

Not changed: the summary note, the three catch-up cards, `code/_lib/countlm.py`, and the full script `code/0-start/training-vs-inference.py`. The script still contains the timing table with single timings; it asserts only that one training run takes longer than one call.

## For the orchestrator

- Cell ids changed: `s2-freeze`, `s3-inference`, `s4-teach`, `s5-nudge`, `b3-cell` are now `s2-teach`, `s3-nudge`, `b2-cell`, plus `d0-bills` and `d0-outside`. The build file uses the old ids.
- One window error appears only while the preview is being resized: "ResizeObserver loop completed with undelivered notifications", from the shared flow player. It is not logged to the console and was not touched.
- One prose edit was made after the last browser run: the first line of Code along was shortened by eight words. No cell or widget changed after the final run.
- The two new source pages (`chat-latest`, Google's models page) come from the check file. This stage did not open them.
