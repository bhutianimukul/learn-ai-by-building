# Beginner walk-through: `0-start/sampling`

Done 25 December 2026 in the built-in browser at 1280 and 390 px, tiny model on WASM, as a senior engineer who is new to machine learning and skipped every earlier lesson. Sliders, the prompt field, the flow's answers and one cell were worked with real pointer clicks and key presses. The other cell runs were started from a script that types the code into the cell's editor and presses its Run button.

## Result

- **Core time: about 20 minutes** (19.6 by the measure below, good to about 2 minutes either way). Before: 27.2. The reference lesson by the same measure: 19.9.
- All 6 points of the build file are applied. All 3 Must fix and all 7 Should fix of the check file are applied or were already done (the Gemini What's new entry and the `greedy-decoding` glossary entry were left alone, as instructed).
- `moving: true`, `review_after: 2027-01-24`.
- 10 cells, all behave from a clean state at both widths. Console clean. No sideways scroll at 390 px.
- The exam needs a fresh learner: the core, the Right now box and one rubric line changed.

## How the time was measured

The same formula as the `training-vs-inference` walk-through, so the numbers compare. Its constants make the reference lesson come out at 20 minutes.

- Prose, with questions, options, reveals, "why" texts and hints: 230 words a minute.
- Starter code: 2 seconds a line. A cell with a gap: 45 seconds, and 15 for each extra gap.
- A Break it box: 30 seconds. A question: 10 seconds. Play: 75 seconds. The flow: 8 seconds a step. A catch-up card that opens for a reader who skipped everything: 35 seconds.

| | Words | Starter lines | Gap cells | Break it boxes | Questions | Flow steps | Cards | Minutes |
|---|---|---|---|---|---|---|---|---|
| Reference lesson | 1,739 | 76 | 5 (9 gaps) | 3 | 7 | n/a | 2 | 19.9 |
| This lesson, before | 2,513 | 69 | 5 (10 gaps) | 6 | 7 | 9 | 4 | 27.2 |
| This lesson, after | 2,083 | 53 | 4 (7 gaps) | 2 | 6 | 9 | 1 | 19.6 |

After, by part: intro 0.5, Predict 0.7, Play with the flow 3.5, The idea 3.0, Code along 8.8, Break it 3.2.

Measured on the page: the flow plays its nine steps in about 40 seconds at 1280 px (slower at 390 px), plus two answers. Generating 20 tokens takes under 3 seconds. The model was in the browser's cache, so the first download of 23 MB was not timed.

Not in the formula, and about a minute together: dragging the flow's sliders after the first pass, the second run of step 2 with `0.1`, Step through in step 3, and the top-k 40 run in experiment 1. The reference lesson has follow-ups of the same kind. So "about 20" is honest, and "under 20" would not be.

The author's estimate of 22 to 25 minutes was too low. The two cuts named in the claims sheet were not enough: with those two, the merged top-k step and both control boxes gone, the measure still gave 23.5. So more had to move.

## What moved or was cut

1. **Experiment 2 (top-p 0.1 against top-k 1)** moved to Go deeper as "A small top-p is not greedy", with its question and both boxes. The temperature 0 control box went with it as one sentence.
2. **The two-prompt activity** became one question, `p-nucleus`. The old question asked what the flow had asked three minutes earlier (how many tokens reach 90%). The new one asks about `The cat sat on the`, and its reveal carries both prompts. Typing them is optional.
3. **The top-k cell is gone as a gap cell.** Step 3 now shows `top_k` complete and the reader finishes `top_p`, which has the same shape. The one gap is the test that stops the loop.
4. **The "ten scores" cell is gone.** The flow shows the scores.
5. **`count_picks`** moved from the starter of the last step into its hidden setup. The text says what it does.
6. **Three catch-up cards left the lesson**: `next-token-prediction`, `generate-loop` and `probability-distribution-basics`. The intro and one sentence in "Scores in, one token out" now say what the lesson needs from them. The core never uses the word "distribution". `needs` is `["python-comprehensions"]`, and the exam's reading list matches.
7. **Experiment 3's control box is gone.** The Play box writes the Amy story at step 3, and the experiment refers to it.
8. **"The pick"** is no longer a section of The idea. It is the first sentence of step 4, where the reader meets the code. The load balancer comparison follows the step's output.
9. About 430 words of core prose were cut.

## Longest stretches without something to do

Counted as prose words between two things to do. A question's reveal counts as prose. Before: four stretches over 150, the longest 279. After:

| Stretch | Words |
|---|---|
| End of the flow to the "add 100" question | 169, of which 36 are the cells of the hand table |
| Reveal of `p-nucleus` to the Python card | 157 |
| Output of step 4 to the question of experiment 1 | 159, with "run it again" in the middle |
| "Why" of experiment 1 to the question of experiment 2 | 186, with the top-k 40 run in the middle |
| Everything else | 128 or less |

## Found as that reader, and changed

| Found | Now |
|---|---|
| Nothing said the flagship models no longer take these settings until "In real models" | Second paragraph of the lesson, in one sentence, with the three reasons to learn it anyway |
| "token" used in the first sentence and never explained | Explained in the first paragraph, as a tappable term |
| "seed" used in Play, explained two sections later | Explained in Play step 3 |
| "trained" used without a meaning | "has only ever seen short stories" |
| "vocabulary" and "hosted model" not explained | One clause each, where first used |
| "greedy" explained inside a question's reveal | Explained after step 2, where the reader turns the temperature down to 0.1 and sees 100% |
| The idea: "Point at the top bar … `raw score (logit) 18.92`". After Play step 3 the bars belong to the generated story, and the top bar is another token | "The flow's first column was `score`: 18.92 for `␣girl`" |
| Break it: "Look at the bars. ` girl` has about 13%" came after the press, when the bars no longer show that | The reader is told to look before generating. The "why" refers to "the ten bars you saw" |
| Play step 2 did not say why ` girl` rises from 67% to 73% when top-p cuts | "Those three grow, because they are scaled up to make 100% again" |
| "Try Top-k at 2": one notch is under 3 px wide | Removed. One line says that the arrow keys move a slider one notch. Top-k 40 in experiment 1 took a click and one key press |
| Step 2 check, `s - temperature`: "should be [4.0, 2.0, 0.0]" with no direction | Says each score is divided by 0.5, and names the gap |
| Two check messages printed `0.37499999999999994` | Rounded |

## Build file, point by point

1. **91.5 against 91.1.** The sentence is gone with the old question. The flow shows 88.5% and 91.1%.
2. **`s5-sample` accepted `top_k(scores, k)`.** The check (now `s4-sample`) has the suggested assert: `sample([2, 1, 0], k=2)` with r = 0.70 must be 0. Tried: it fails with "Did top_k get probs, the probabilities?".
3. **`d1-stable`, messages that cannot appear.** The reader's own `print` stops the cell first, which cannot be changed. The text now says so, a second hint covers `OverflowError` and `ZeroDivisionError`, and the message for `biggest - s` no longer asks "not add?".
4. **`s4-topp`, wrong diagnosis.** That gap is now given, so the message is gone. The messages for the remaining gap were tried with seven wrong answers.
5. **`0.37499999999999994`.** The first line of step 3 prints rounded numbers.
6. **Order of the walk.** A comment in the code ("in list order") and two sentences after step 4.

## Check file, point by point

| Item | Done |
|---|---|
| Must 1, Opus 4.7 guide is 404 | Front matter, the Sources line and the claims sheet now cite the Opus 5.6 migration guide. Opened today: the sentence is there |
| Must 2, resource `hf-generation-strategies` | "Shows how to switch between the three in a real library", through `tools/add.py` |
| Must 3, Gemini | A bullet with the Interactions API sentence. The closing line says "ignores the field or rejects it, depending on the field and the API" |
| Should 1 | "the newest flagship models" |
| Should 2 | "Anthropic's documentation says" in the bullet, the interview answer and recall 3 |
| Should 3, min-p disputed | One passage with the arXiv 2506.13681 quotation (page opened today, dated 16 June 2025). Front matter source added. Exam rubric 6 softened |
| Should 4, GPT-6.3 | The bullet quotes the GPT-6.2 Astra guide (opened today) and says no sentence names GPT-6.3. Still Inferred |
| Should 5 | "recently, or anywhere so far, depending on the stack", with llama.cpp's `repeat_last_n` |
| Should 6 | Already done by the orchestrator |
| Should 7 | "Google's wording again", with "(after the first)" |
| Unsourced statements | "Library softmax functions usually do this". The minus-infinity remark now names nanoGPT. "The sampler still runs, with settings the vendor chose" has an Inferred label |

## Cells, final run from a clean state (1280 px, repeated at 390 px)

| Cell | Untouched starter | Solution | Wrong answers tried |
|---|---|---|---|
| `s1-softmax` | fails, "Fill the ____ gap first", line 4 | passes | 6, all fail with a fitting message. One was typed with real keys |
| `s2-temperature` | fails, line 2 | passes; with `0.1` ` girl` is 100.0% | 4 |
| `s3-cut` | fails, line 15 | passes; Step through shows `running` 0.0, 0.5, 0.8 | 7 |
| `s4-sample` | fails, line 6 | passes: 721, 776 and 224, 424, 1,000 | 8, among them `top_k(scores, k)`, which fails |
| `d0-overflow` | `OverflowError`, line 2, as the text says | n/a | n/a |
| `d1-stable` | fails, line 5 | passes | 4 |
| `d2-entropy` | fails, line 5 | passes | 4 |
| `d3-minp` | fails, line 2 | passes | 3 |
| `d4-bias`, `d5-order` | run cleanly; 7 and 2 tokens | n/a | n/a |

"Use my own sampler" was switched on in `d5-order` after step 4 passed: it runs, with the same output.

## Model boxes and flow, by real input

- Play: temperature 0.5 by a click on the slider (90%), 1.95 by End and one arrow key, top-p 0.9 by a click (3 of 50,257), top-k 2 by two arrow keys. Seed 42 at the defaults writes the Amy story.
- Typing `The cat sat on the` with top-p 0.9: "251 of 50,257 tokens can be picked", top token 9.0% before the cut.
- Flow: plays to the first question; a wrong answer (2) gets "88.5%, not yet 90% … 91.1%. Three."; a wrong second answer gets "␣girl covers 0 to 0.73". Temperature 2 by a click on its own slider: ` plant`, 0.20%. Temperature 0 by the Home key: two steps.
- Experiment 1: bars at 13% before the press, the `snail. Thin remains` text, then top-k 40 and the `duckling` text. Experiment 2: the `big boat` text. Both reasons open only after the prediction and the press. Break it then shows as done.
- Go deeper boxes: top-k 1 writes the greedy text, top-p 0.1 the `in the sun … a pretty` text. At temperature 1 both write the greedy text.
- 390 px: the flow to its last step by taps and typing, all cells, hand notes inside their frames.

## Exam and rubric

Still match. Changed: the list of files the learner may read, and rubric 6 (min-p). Question 7 now rests on Go deeper. Questions 1, 2, 3 and 12 rest on text that did not change in substance.

## Left as it is

- **At 390 px the flow's sliders are a full screen above its drawing.** The reader drags, then scrolls down. The player keeps the stage, so nothing is lost, but the redraw is not seen while dragging.
- **The flow's code panel** cuts its three longest lines at 1280 px (it scrolls sideways).
- **The claims sheet's own notes** describe the lesson as first written. One line at the top of its "Notes for later stages" points here.
- `tools/index.py` was not run, so the map still says "not written yet". `code/0-start/sampling.py` and the three catch-up cards written for this lesson (`softmax`, `temperature`, `top-p`) needed no change.
- No edit was made after the final browser run, except one blank line removed from the lesson.
