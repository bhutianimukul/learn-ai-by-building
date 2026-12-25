# Build and browser check: `0-start/training-vs-inference`

Tested 2026-12-25 in the built-in browser at 1280 and 390 px. Most controls were operated from a script through the page's own buttons and fields. Real pointer or keyboard input: Train, Generate, the switch and typing in the training text (390 px), and the step-size slider (1280 px, click and arrow key).

## Result

- `<two-lives>`, `<step-size>` and the flow `training-step` work at both widths. Every value in the spec's tables matches.
- Cells: 11 of 11 behave at both widths.
- Numbers and outputs quoted in the prose: **0 mismatches**. Four wording points for Stage 3 are below.
- Nothing blocks. No bugs found in shared code.

## File

`widgets/training-vs-inference.js` (new). No other file was changed.

## `<two-lives>`

| Action | Result (1280) | 390 |
|---|---|---|
| Before Train | right side disabled, "Train a model first." | same |
| First Train | 22 words, 9 rows, 16 numbers, numbers changed 16 | same |
| Generate five times | `calls: 5`, numbers changed 0 each time | one press |
| Train again, no edits | numbers changed 0 | not run |
| After `the` | cat 25%, dog 25%, mat, fish, rug, bone 12.5% | not read |
| Prompt `bone` | nothing added | not run |
| Switch on | prompt `the fox`, nothing added | same |
| Fox sentence typed, Generate without Train | nothing added, "Text edited since training…" shows | line shows; Generate not pressed |
| Train | 28 words, 11 rows, 20 numbers, numbers changed 6 | 28 words, 11 rows, changed 6 |
| Generate from `the fox` | continues `sat on the …` | same |

Also tried at 1280: empty text, blank prompt, Generate during the fill animation, 600 words (shown at once, table scrolls), and words such as `constructor` and `__proto__`.

## `<step-size>` and the flow

- Step 0.1: w = 0.3, 1.38, 2.838, 2.8542, 2.91252, 2.991252, …, 2.999527608; average error 6, 0.324, 0.0175, 0.0009; w × 10 = 29.9953.
- Step 0.5: w = 1.5, 4.5, −2.25, 0.375, 5.625, −6.1875, −1.59375, 7.59375, −13.078125; average error 6, 10.5, 18.375, 32.15625; w × 10 = −130.7813.
- Also stepped through at 0.02, 0.25, 0.3, 0.45 and 0.6. An input of 0.7 gives "Pick a step size between 0.02 and 0.6."
- Both questions stop the flow. Right answers, a wrong answer (`down`) and "Show me" all give the expected message.
- Clicking the adjustment opens its data. The other clickable boxes were checked through the step data only.
- "Show all steps" gives 11 still frames with reduced motion forced in the player. The fill animation in `<two-lives>` was not tested under reduced motion.
- No text leaves its box or the frame, and the page does not scroll sideways.

## Choices made beyond the spec

- Times under 1 ms show in µs on both sides, so the two can be compared. The spec asked for ms on the left.
- After a retrain, the numbers that changed are outlined, with a one-line key.
- After Train or the switch, the old answer is replaced by "Press Generate."
- The switch's hint says "to the training text", not "on the left", because the panels are stacked on a phone.
- Displayed numbers have at most four decimals. The step 10 caption is "Prediction: w × 10 = 29.9953" (the spec had 29.995), to match the prose.
- The step 6 caption has a second line that explains "average error".
- Changing the step size keeps the reader on the same step of the flow.

## Cells (both widths)

| Cell | Untouched starter | Solution |
|---|---|---|
| `s1-changes` | "Fill the ____ gap first", line 10 | passes |
| `s2-freeze` | same, line 6 | passes |
| `s3-inference` | same, line 6 | passes, 0.56 s at 1280 and 0.81 s at 390 |
| `s4-teach` | same, line 15 | passes |
| `s5-nudge` | same, line 5 | passes; Step through records 95 steps |
| `d1-batch` | same, line 7 | passes |
| `d2-slope` | same, line 7 | passes |
| `d3-bill` | same, line 5 | passes |
| `b1-cell`, `b2-cell`, `b3-cell` | run cleanly (no check) | n/a |

- Second runs at 1280 match the prose: 0.3 converges, 0.45 diverges (63.12 after eight passes), `{'sat': 1.0}` after removing the `#`, `cat` 0.016 with `MORE * 20`.
- Sixteen wrong answers were tried at 1280. Fourteen get the check message written for them. Two raise a Python error first, as the spec predicted: `old_row[word]` (`KeyError`) and `json.dumps(model)` (`JSONDecodeError`, line 14).
- The three "why" texts stay closed after a run alone, and open once the prediction is made too.
- All 10 predict questions accept their right answer.

## Step 3 in the browser

Seeds 0, 1, 2 give `the rug the dog sat on the`, `the cat ate the dog sat on`, `the bone`. 166 different answers, 0 numbers changed. Model files 343, 354 and 355 bytes.

| Run | Train time (ms) | One call (µs) | Ratio |
|---|---|---|---|
| 1280 | 50, 97, 194 | 1.96, 1.94, 1.96 | 98,830 |
| 390 | 49, 115, 375 | 1.99, 4.49, 2.17 | 172,322 |

## Full script

`code/0-start/training-vs-inference.py` was run in the page's Python (1.5 s). It ends with "All checks passed." and its numbers agree with the lesson.

## For Stage 3

1. **Step 3 timings are noisy.** In the 390 run the last training time more than tripled, and one call went 1.99, 4.49, 2.17 µs. The prose says training time "doubles" and the call time "does not move". Add that a busy machine makes single rows jump, or time each row several times and keep the fastest.
2. **Play does not show training as slow.** On 22 words, training took about 3 to 10 µs and one Generate about 2 to 4 µs. The hand note beside the box says "slow" and "fast". Say that the gap appears with more text, in step 3.
3. **"Left" and "right" are wrong on a phone,** where the panels are stacked: lines 76, 99, 100 and 101, and "the right-hand half of the picture" at line 240.
4. **"You get different sentences"** (line 100): five presses can repeat one, because `the bone` ends at once and has a 12.5% chance.
