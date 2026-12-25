# Build report: "What an LLM is"

Stage 2, 25 December 2026. Built: `widgets/what-an-llm-is.js` (`<count-play>`, `<table-blowup>`, flow `count-table`). Tested in the preview browser at 1280 and 390 px, tiny model on the WASM backend. Buttons, inputs and keys were mostly driven by script in the page (`click()`, `input` events). Text entry in the Play box and one arrow key in the flow were native input.

## Fix in Stage 3

No quoted number or output is wrong. Three points need a decision.

1. **Step 3, seed check passes a wrong answer about one time in three.** `sample(probs, random)` (global random, not `rng`) should fail with "The same seed must give the same text". It passed in 2 of 6 runs. The check compares two short runs of `_toy`, which are equal by chance one time in three. Fix: compare two long runs of `_coin` (`max_new=300`, defined further down).
2. **Step 3, "Press Step through, then Next, to watch `tokens` grow one word at a time".** True, but slow: `tokens` first grows after 21 presses of Next, then every 13 to 16, because the stepper also walks through `sample` and `to_probs`. Only 500 steps are recorded, so the third seed stops after 3 words. Suggest telling the reader to drag the slider.
3. **Experiment 3, Hindi.** Seeds 1 and 3 print the same line. The prose is still true, but it looks like a fault. Another seed would avoid it.

Minor: three check messages cannot be reached, because the cell's own code raises first. The reader gets a clear `TypeError` instead ("cannot use 'dict' as a dict key"). They are step 3 `append(probs)`, step 4 without `tuple(...)`, and `d1` without `tuple(...)`.

## Widget and flow against the spec

| | Default story | `the cat sat on the mat. the dog sat on the log.` |
|---|---|---|
| Words, different | 90, 33 | 14, 8 |
| Seen / possible, k = 1, 2, 3 | 33/33, 56/1,089, 68/35,937 | 8/8, 10/64, 10/512 |
| Share filled | 100%, 5.1%, 0.19% | 100%, 16%, 2% |
| Row `the` | little 4 (36%), park 3 (27%), red 2, blue 2 (18% each) | cat, mat, dog, log, 25% each |
| Flow | 21 steps, asks once, accepts 36 | 21 steps, asks once, answer 25 |

All match. Also checked:

- The default text is identical to `TEXT` in step 1. Rows `.`, `little`, `a`, `lily`, `tom` and the top k = 2 rows match, as do the first six pairs.
- Flow: the probability is not in step 9's data while the question waits. Play, step, scrub limits, "Show me" and inspecting a cell work. No text overlaps or leaves the drawing in any step, for both inputs and both widths. No sideways scroll at 390 px.
- Odd input: empty, one word, two words, one repeated word, numbers, a very long word, `__proto__`, HTML tags, Hindi. No errors. Fewer than 3 words gives the message from the spec.
- Flow and writer share seed 1: both begin `once upon a little boy saw`. They use a JavaScript generator, so they do not repeat the Python cells' text for the same seed.

Choices where the spec was open:

- Each press of **Write 15 words** adds 15 more, up to 150. **New seed** adds 1 and starts again with 15 words. Changing **Looks back** rewrites the text at once, up to 15 words.
- At a missing row, or at 150 words, Write is disabled and the text says "New seed starts again."
- A row opened from a written word that is not among the first 8 is added below them.
- On wide screens the row detail sits beside the table, not under it.
- On a phone, flow step 8 shows three or four cells per row and then "+1"; selecting the row shows all of them.

## Cells (same result at both widths)

| Cell | Untouched starter | Solution or plain run |
|---|---|---|
| `s1-count` | fails, points at the gap on line 18 | passes: 90 words, 33 rows |
| `s2-probs` | fails, line 2 | passes: 0.182, 0.273, 0.182, 0.364, sum 1.0 |
| `s3-loop` (`trace`) | fails, line 20 | passes; the three texts match the claims sheet; Step through works |
| `s4-context` | fails, line 4 | passes: 33/56/68/76 |
| `s5-function` | fails, line 4 | passes; with step 5: 41 46 51 56 61 66, still passes |
| `b1-cell` | – | `ball` at 1, 3, 7 back; no row at 8 and 16 |
| `b2-cell` | – | 14 blue kite, 6 red ball |
| `b3-cell` | – | Hindi; code-shaped text after removing the `#` |
| `d1-backoff` | fails, line 5 | passes: `{'ball': 1.0}` |
| `d2-shared` | fails, line 7 | passes: `the green` no row / 50-50; 56 and 47 rows |

I also ran 25 likely wrong answers at 1280 px. 24 were rejected with a message that names the mistake or a plain Python error; the other is point 1 above. A cell whose needed step is not done runs with the supplied solution and says so. `code/0-start/what-an-llm-is.py` ran in a terminal and passed its own asserts.

## Real model

| Prompt | Prose | Page |
|---|---|---|
| `Once upon a time there was a little` | girl about 67%, boy about 18%, then bird, bunny, dog | 67%, 18%, 1.9%, 1.5%, 0.9% |
| Zorblat, both sentences | boat about 62% | 62% (ball 3.8%) |
| Zorblat, second sentence only | ball about 25%, boat gone | 25%, boat not in the top 10 |

WebGPU was not tested.

## Other numbers

Recomputed and correct: 22 of 33 to 78 of 80; 0.0156, 0.0138, 0.0007; 5/44, 4/44, 1/44, 29/44; 845 million, 0.1%, 24.6 trillion, 0.000004%; 127 trillion; about 340,000 times; 1.92 GB against 17 MB (113 times). "Under forty lines" holds by my count (about 37 for the functions experiment 3 uses). Sourced figures (Gboard, infini-gram, parameter counts) were not re-checked here: that is Stage 4.

All seven `<predict-q>` boxes accept the right answer, and the three "why" texts open after predicting and running.

## Shared code

No bugs found.
