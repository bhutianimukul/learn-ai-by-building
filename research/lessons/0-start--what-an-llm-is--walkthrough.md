# Beginner walk-through: "What an LLM is"

Stage 3, 2026-12-25. Done in the built-in browser at 1280 × 800 and 390 × 844, as a senior engineer who knows no machine learning and opened this lesson having skipped every earlier one. Tiny model on the WASM backend.

**Result:** the core was about 26 minutes and is now about 20, at the limit. All 10 cells behave from a clean state. The console is clean. No sideways scroll at 390 px. Both Must fix and all eight Should fix from the claim check are applied. All three builder points are fixed.

## Time

Counted from the lesson file: every word between Predict and the end of Break it, with questions, reveals and "why" boxes, and without cell code, hints and catch-up cards.

| | Before | After | Reference lesson |
|---|---|---|---|
| Words in the core | 2,392 | 1,901 | 1,565 by the same count |
| Of those, in reveals and "why" boxes | 612 | 383 | |
| Code along cells | 5 | 4 | 5 |
| Break it experiments | 3 | 2 | 3 |
| Questions | 6 | 5 | |
| Lines of starter code to read | 108 | 85 | |
| Longest run of words without something to do | 203 | 180 (after the network box, up to step 1) | 159 |

Estimate after the changes, at 240 words a minute, with one wrong answer in two of the four cells:

| Part | Minutes |
|---|---|
| Opening and Predict (one question) | 0.9 |
| Play (one row, Write, the flow of 21 steps) | 2.3 |
| The idea (two questions, the rows widget, loading the network) | 5.0 |
| Code along (four cells, 85 lines to read) | 6.8 |
| Break it (two experiments) | 4.0 |
| Catch-up cards that open for a reader who skipped (two read, two Python ones glanced at) | 1.2 |
| **Total** | **20.2, so about 20** |

It is at the limit, not under it. A reader who gets every cell wrong once takes about 22. `minutes: 20` stays.

The author's 21 to 23 was low. By the same method the old core was about 26. It left out the reveals and "why" boxes (612 words), the four catch-up cards that open by themselves for a reader who skipped (590 words), and the time to read the code in eight cells.

## What moved to Go deeper

| Was in the core | Now |
|---|---|
| Step 5 (`step_model`, a model with one parameter) | Go deeper, "A model with one parameter, written by hand", cell `d0-function`, with `trace` |
| Break it experiment 3 (Hindi, then Python-shaped text) | Go deeper, "One more experiment", question `d-rules-p`, cell `d-rules`. Its "why" text is plain prose after the cell. |
| The second Predict question (rows possible, 35,937) | The idea, "The table cannot grow". It is the activity of that section now. |
| Play try 3 (Looks back 2 and 3) and try 4 (add a sentence) | One optional sentence beside the rows widget. Try 3 showed "Rows possible: 35,937" before the question that asks for it. |
| The hand note with the rows table | Removed. The `<table-blowup>` widget shows the same numbers for the reader's own text. Four hand notes remain in the core, two with a crossed-out mistake. |
| The Shakespeare sentence in The idea | Removed from the core. Go deeper already has it with the numbers. |
| The printed table after step 4 | One sentence with the same eight numbers. |

**Cell ids changed.** `s5-function` → `d0-function`, `b3-cell` → `d-rules`, `b3-p` → `d-rules-p`. The cell code is the same, except the seeds in `d-rules`. Nothing outside the lesson used these ids.

The core arc is now: count, divide, loop, look further back and hit the wall; then two experiments beside the real network (lookup, search). The third claim (rules) is named at the top of Break it and tested first in Go deeper.

## The author's worry: a hand-written function

Read as the beginner, the old step 5 ended: "A real LLM is `step_model` with a far longer body and with millions to trillions of parameters. You typed yours in." That says an LLM is a longer hand-written rule with more knobs. The reader wrote `last + step` from their own knowledge of counting, so "a far longer body" reads as "more rules like that, written by engineers".

Changes:

- The toy is out of the core, so the core has no hand-written model at all. The only hand-written function left is `square`, and the paragraph under the network now says where that stops: "Nobody can write down the rules of language, so a network's code holds none: it is the same arithmetic whatever the text. The parameters decide what comes out, and nobody types those in either. A training program sets them."
- In Go deeper the toy ends with a paragraph named **Where this toy misleads**: the rule and the number both came from the reader; a real LLM has neither; its code is fixed arithmetic with no rule about language, and a training program set every parameter from text. It points at harder exercise 5 (try to write the story function by hand).
- The Hindi experiment says "People wrote its code, but that code is fixed arithmetic with no rule about language in it."
- In real models: "not a set of hand-written rules: the parameters were set by a training program, not typed."

No new fact was needed. All of this restates what the lesson and claims sheet already say.

## Builder points

| Point | Fix | Verified |
|---|---|---|
| Step 3 seed check passed `sample(probs, random)` one time in three | The check now compares two runs of 300 picks from `_coin`. The "twelve seeds" test uses `_coin` too. | `sample(probs, random)` failed 7 times out of 7 with "The same seed must give the same text". Greedy, uniform `rng.choice`, `model(tokens[-1])`, `count_model(tokens)` and a missing `append` each fail with their own message. |
| Step 3 "Step through" needed 21 presses and hit the 500-step cap | `trace` is off step 3 and its sentence is gone. `trace` is on `d0-function`, where the run is 45 steps: `step_model` is called five times, each time with the list one token longer. The prose gives the step to drag to (11). | Read from the recorded steps. |
| Experiment 3, seeds 1 and 3 printed the same Hindi line | Seeds are 2, 5 and 6. | Three different Hindi lines; three different code-shaped lines after removing the `#`. |

The three check messages that cannot be reached (the cell's own code raises a clear `TypeError` first) are left as they are.

## What the beginner hit, and the fix

| Where | Problem | Fix |
|---|---|---|
| Opening | "In Run a tiny model the stand-in model was a table that somebody typed by hand" means nothing to a reader who skipped it. | The opening says what a language model is, in one sentence, and does not lean on lesson 1. |
| The idea, steps 3 | "the network in lesson 1", "the loop from lesson 1", "the picker from lesson 1", "the tiny network from lesson 1". | Each is said in its own words: "the interface every language model has", "`sample` picks a token at random, weighted by the probabilities", "a small network, trained on children's stories, that runs in your browser". |
| Play | "Click `the` in the table": the row for `the` is already open. | "The row for `the` is open … Click another row." |
| Play, step 3 | "seed" used with no meaning given. | Play: "New seed starts again with different picks." Step 3: "A seed fixes the random picks, so the same seed always gives the same text." |
| The idea | Two catch-up cards (312 words) opened back to back before anything to do. | The generate-loop card is at step 3, where the loop is written. |
| The idea | "prompt" used before it was explained. | "the whole prompt (the text in the box)". |
| The idea, function section | 203 words before the network box. | The network box comes right after the definition of parameters (128 words). |
| In real models | "vocabulary" used without a meaning. | "knows 50,257 different tokens. That set is called its vocabulary." |
| Step 3 heading | "the same loop": the same as what? | "Step 3: the loop that writes". |
| Break it | Three "why" boxes of 142 to 166 words. | Two, of 145 and 125. |
| Go deeper, Step through | The stepper also records the check's own calls to `step_model` after the cell ends (9 steps). | The prose says so. See "Shared code". |

## Claim check

| Item | Change |
|---|---|
| Must fix 1, DeepSeek | The row is "DeepSeek-V4.1-Flash-1214": about 763 billion in its files (Hugging Face's total), and the base card's "552B backbone parameters" and separate memory of "196B parameters", quoted. Every row says whose number it is. The base card is in the box's sources and in the front matter. |
| Must fix 2, textbook quote | "the textbook states the result in one sentence". |
| Should fix 1, 2, Gboard card | "For English it was a 5-gram model"; "about one time in six on logged text". |
| Should fix 3 | "A copy of the training text is not inside it." The exam rubric uses the same words. |
| Should fix 4 | "A citation you can trust comes from a search step in that software, not from the model's memory", labelled Inferred. |
| Should fix 5 | "Anthropic and OpenAI publish no number for theirs", in the lesson, the interview answer and the `parameters` card. |
| Should fix 6 | "Early published samples", in the lesson and in the resource line. |
| Should fix 7 | The resource says 26 pages. |
| Should fix 8 | SmolLM2: "134,515,008 in its files (Hugging Face's total, from the file metadata). Its maker's card says 135M." |

Also: "One open model publishes a count of about 2.8 trillion" is now "The maker of one open model states about 2.8 trillion".

## Cells, from a clean state (same at both widths)

| Cell | Untouched starter | Solution or plain run |
|---|---|---|
| `s1-count` | fails, gap on line 18 | passes: 90 words, 33 rows |
| `s2-probs` | fails, line 2 | passes: sum 1.0 |
| `s3-loop` | fails, line 20 | passes: the three texts as before |
| `s4-context` | fails, line 4 | passes: 33, 56, 68, 76; the `k = 2` sample ends `tom loved the red` |
| `b1-cell` | – | `ball` at 1, 3, 7 back; no row at 8 and 16 |
| `b2-cell` | – | 14 blue kite, 6 red ball |
| `d-rules` | – | three different Hindi lines; code-shaped text after removing the `#` |
| `d0-function` | fails, line 4 | passes; with step 5: 41 46 51 56 61 66; Step through gives 45 steps |
| `d1-backoff` | fails, line 5 | passes: `{'ball': 1.0}` |
| `d2-shared` | fails, line 7 | passes: 56 and 47 rows |

Wrong answers tried and rejected with a message that names the mistake: step 1 `= 1` and `row[nxt] + 1` (a plain `KeyError`); step 2 `len(row)` and counts unchanged; step 3 the six listed above; step 4 `V * k` and a wrong slice; `d0` without `str` and with the step written in; `d1` with `tokens[-1:]`.

Also checked by real interaction: six of the seven questions take a wrong answer and show the answer (`p-shakespeare` was not touched); the flow runs to its question; both "why" boxes open after a prediction and a run; Predict, Play, Code along and Break it tick. The network gives girl 67% and boy 18%; boat 62%; ball 25% without the first sentence. WebGPU was not tested.

## The exam

Questions are unchanged. Three rubric lines changed wording only: questions 2 and 8 name "the Hindi experiment at the top of Go deeper" where they said "experiment 3", and question 11 says "a copy of the training text". Question 13 (`step_model`) is answered from Go deeper, which the learner reads. Every other rubric line still matches a sentence in the lesson.

## Shared code and other notes

- **Stepper records the check.** With `trace`, the steps go on after the cell's last line into the calls the check makes to the reader's functions. Seen on `d0-function` (steps 37 to 45). It is in `js/py/worker.js`, which this stage may not edit. Worth a look: tracing should stop when the code phase ends.
- `content/resources.json` and `content/wild.json`: two lines each were changed for the claim check. A commit made by the orchestrator while this stage ran ("Publish Messages") already contains them.
- The claims sheet's "Numbers and outputs quoted in the prose" still lists step 5 and experiment 3 under their old places. The numbers are unchanged.
- The front-matter date for the DeepSeek base card is "opened 2026-12-25", taken from the claim check, which read the card that day.
- `tools/index.py` was not run. Nothing was committed by this stage.
