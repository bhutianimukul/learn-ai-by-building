# Build and browser check: `0-start/run-a-tiny-model`

Tested 2026-12-25 in the built-in browser, tiny model on WASM (read from the browser's cache, so the 23 MB download itself was not timed). The page's own buttons and fields were operated, mostly from a script. Real pointer clicks: the "Load the model above first." link, the Load button, Run the loop, and the model box.

## Result

- Widget and flow: work at 1280 and 390 px. Every value in the expected-values table matches.
- Cells: 9 of 9 behave, at both widths.
- Break it: all three open their "why" only after a prediction **and** a generate.
- Numbers in the prose that were measured: **0 mismatches**. Four wording points for Stage 3 are below. Nothing blocks.

## Files

- New: `widgets/run-a-tiny-model.js` (`<gen-loop>` and the flow `generate-loop`).
- `js/local-model.js`: `localModel.piece(kind, id)`.
- `js/components/model-play.js`: attributes `temperature`, `top-k`, `top-p`, `seed`. Out-of-range values are clamped, unreadable ones fall back to the default (1, 0, 1, 42).
- `js/components/break-it.js`: without a `<py-cell>`, a `<model-play>` counts as run on `model-play:generated` (`model-play:next` when its mode is `next`). The waiting line then says "run the model" instead of "run the cell".
- `AUTHORING.md`: one line for each of the three.

## Widget and flow

| Check | 1280 | 390 |
|---|---|---|
| Not loaded: controls disabled, flow hidden, link scrolls to Play and focuses its Load button | yes | disabled and hidden checked; link not clicked |
| Loading in Play enables the box | yes | yes |
| Greedy run, all 20 steps, both questions (`,` and 6) | yes | yes |
| Seed 7 run, all 20 steps, number line | yes | yes |
| Seed 42 run | values only | not run |
| Drawing stays inside its frame, page does not scroll sideways | yes | yes |

Measured values:

| Call | Tokens in | Greedy | Seed 7: r | Seed 7: pick |
|---|---|---|---|---|
| 1 | 4 | `,` 80.2% | 0.0117 | `,` 80.2% |
| 2 | 5 | `␣there` 96.6% | 0.0620 | `␣there` 96.6% |
| 3 | 6 | `␣was` 97.6% | 0.9769 | `␣were` 1.8%, place 2, slice starts at 0.9756 |
| 4 | 7 | `␣a` 98.2% | 0.6990 | `␣two` 97.6% |
| 5 | 8 | `␣little` 54.1% | 0.5214 | `␣friends` 59.0% |
| 6 | 9 | `␣girl` 66.9% | 0.4055 | `,` 58.9% |

- Greedy text `Once upon a time, there was a little girl`; seed 7 text `Once upon a time, there were two friends,`.
- Seed 42: r = 0.6011, 0.4483, 0.8525, 0.6697, 0.1748, 0.5266; all land on the top token.
- Top fives for calls 1, 5 and 6 match the spec.
- Also tried: empty text (plain message), one-token text, 25 tokens with Hindi (strip shows the last tokens and "+17 earlier"), a pick at place 574 (named on a sixth row), and a run ended by the end token (`They lived happily ever after. The end.`, seed 1: 2 calls, 8 steps, stops on line 6).
- Play stops at a question. The end of the flow marks `flow:generate-loop`.

Choices made beyond the spec:
- Token names in captions are in quotes, because `Greedy takes the top bar: ,, 80.2%` was hard to read.
- The greedy question names the text, so a new text asks again. An already answered question is not asked twice: a Sample run after a Greedy run on the same text stops once, not twice.
- After a new run the flow goes back to step 1.
- Choices that the shared checker cannot tell apart (it ignores case and most punctuation) get their token id added.

## Cells (both widths)

| Cell | Starter | Solution |
|---|---|---|
| `s0-table` (no check) | runs cleanly: 31 tokens, 52 rows | n/a |
| `s1-call` | fails: "Fill the ____ gap first", line 2 | passes |
| `s2-greedy` | same, line 4 | passes |
| `s3-loop` | same, line 5 | passes |
| `s4-sample` | same, line 6 | passes |
| `s5-memory` | same, line 4 | passes |
| `d1-probability` | same, line 5 | passes |
| `d2-all-stories` | same, line 7 | passes |
| `d3-stream` | same, line 6 | passes |

- Twelve likely wrong answers were also run at 1280 px. All failed with a message that fits.
- `s2-greedy`, small point: with `p < best_p` the reader gets the "returned None" message. The message written for a reversed comparison (`_got != "x"`) does not fire for that mistake. The message shown is still helpful.
- Step through on `s3-loop` opens (239 steps) and shows `tokens` growing.
- The full script `code/0-start/run-a-tiny-model.py` was run in the page's Python: all its assertions pass.

## Break it

At both widths: before anything, "Predict, then run the model. The reason opens after that."; after the prediction only, "Run the model to see why."; after generating, open. Generating first (experiment 2) shows "Write your prediction to see why." and opens on the prediction. A `mode="next"` experiment fires `model-play:next` as soon as the model is ready, so there "run" is satisfied on load. No lesson uses that today.

## Numbers in the prose

All match:

| Prose | Measured |
|---|---|
| ` girl` 67%, ` boy` 22% | 66.87, 21.67 |
| 50,257 numbers, none exactly zero, top ten about 96% | 50,257; smallest 6.9e-17; 95.7% |
| `Once upon a time`: `,` 80%, ` there` 20% | 80.2, 19.6 |
| Tom's pet: ` dog` 71%, then about 9% with ` mom` about 10% on top | 71.2; 8.98 and 9.93 |
| France: ` a` 19%, ` the` 9%, ` Paris` around 200th, about 0.04% | 19.2, 9.08, 195th, 0.036% |
| Hindi: 16 characters, 23 tokens, `ing` 43% | 16, 23, 43.1 |
| `def add(a, b): return`: ` to` 14% | 14.3 |
| Greedy texts (temperature 0): story, France, "What is the capital of France?", Hindi, code | same words |
| Third seed 7 pick ` were`, about 2%, two friends | 1.8% |
| Stand-in: 31 tokens, 52 rows, 0.8 and 0.2, seed 1 story, 0.0197568, 198 stories, 0.04704 | same |

Not measured here: "66.7% and 67.5% on two backends", the file sizes 41.7 MB and 17 MB, the parameter counts, the 973 lines of `run.c`.

## For Stage 3 (wording, not wrong numbers)

1. **Experiment 1, "generate again: a different story".** The box starts at seed 42. At temperature 1 that story opens with the same words as the greedy one, up to `… named Lily. She loved to`. One new seed tried (6420) stayed the same even longer, up to `play outside in the`. It looks like the same story. `seed="7"` on `mp-b1` gives `Once upon a time, there were two friends, Tom and Sue. …`, which is clearly different.
2. **Temperature.** The three experiments tell the reader to drag Temperature to 0. `temperature="0"` on `mp-b1`, `mp-b2` and `mp-b3` now does it. The instructions would have to change with it, including "drag Temperature back to 1" in experiment 1, which stays correct.
3. **"The player stops twice to ask you something"** is true for the first run. See the note on answered questions above.
4. **"At any step, click the model box to see its top 20".** At step 1 the box says "Not called yet." The top 20 is there from step 2 on.

## Shared code, not changed

- The code panel beside the flow is about 38 characters wide at 1280 px, so the comments in the spec's code are cut off until the reader scrolls sideways.
- `normalise()` in `js/components/predict-q.js` reduces `.`, `!`, `?` and quote marks to an empty string, so a flow or question whose choices are punctuation marks would accept any of them. This widget works around it.
