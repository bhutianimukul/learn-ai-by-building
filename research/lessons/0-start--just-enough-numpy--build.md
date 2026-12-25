# Build report: 0-start/just-enough-numpy

Stage 2, 2026-12-25. File built: `widgets/just-enough-numpy.js` (`<np-shapes>`, flows `np-broadcast` and `np-axis`). Page runtime: Python 3.14.2, NumPy 2.4.6.

**Result:** the widget and both flows match the expected-results table. All 18 cells behave. Prose number mismatches: 0. Nothing blocks Stage 3.

## How it was tested

- In the built-in browser at 1280 × 800 and 390 × 900. Most clicks and inputs were sent by script to the page's real controls. One shape was typed and one result cell clicked with real browser input.
- The widget's shape rules were also compared with NumPy itself: 904 shape and operation pairs (900 random, 0 to 4 axes) run in the page's Pyodide. Result shapes, 230 grids of values and 411 error messages were identical. 4 cases failed only in the axes in front of `@`; there the widget quotes no NumPy message, as the spec asks.

## Widget

| Check | 1280 | 390 |
|---|---|---|
| All 16 rows of the expected-results table | pass | layout checked on 5 inputs, including 6 axes and 6 × 6 grids |
| `()` with `@` on either side, `() + ()` | pass | not repeated |
| Bad text (`abc`, `(3, 1`), size 0 | plain message, no result | not repeated |
| Input forms `3,1`, `4 3`, `4` | pass | not repeated |
| Swap, clickable result cells | pass | cell click pass |
| Arrow keys between result cells | pass | not repeated |
| Page overflow | none | none; a 6 × 6 `*` result grid scrolls 6 px inside its own box |

## Flows

| Check | 1280 | 390 |
|---|---|---|
| `np-broadcast`, default | 9 steps, as specified | 9 steps, wrong answers get the reveal |
| `np-broadcast`, 14 other inputs (failures, `@`, 1-D, 3 or more axes, `()`, bad text) | captions and numbers right | 4 of them drawn and checked for overflow |
| `np-axis`, default | 9 steps: 22, 26, 30; 6, 15, 24, 33; shares as in the spec | same |
| `np-axis`, 6 × 6, 1 row, 1 column, decimals, negatives, row total 0, 4 kinds of bad text | right | 6 × 6 only |
| Play at 2×, pause, scrubber | pass | step buttons only |
| `flow:np-broadcast`, `flow:np-axis` marked at the last step | not checked separately | pass |

After the last layout change (centred drawings, the `axis=0` note moved on narrow screens) the default inputs were re-run at both widths. The other inputs were not all redrawn.

Differences from the spec, all small:

1. `np-axis` has 9 steps, not 8. "Grid restored" is its own step before the shape question, because otherwise the cells would fly from the column totals to the row totals.
2. The choices for "What shape does x.sum(axis=1) have?" are rotated, so the right one is not always first.
3. For `*`, the arithmetic is written `20 × 3 = 60`.
4. The widget's three rows are captioned A, B and Result without repeating the shape, because the arc for `@` ran through the caption.
5. When a shape fails, positions left of the failure are not marked as stretched: NumPy never accepted them.

## Cells

Both runs, 1280 and 390, gave the same status. "Starter fails" means the message "Fill the ____ gap first", with the line number.

| Cell | Starter | Solution | Wrong answers tried, all answered helpfully |
|---|---|---|---|
| `i1-make` | runs | | |
| `s1-shape` | fails | passes | sizes swapped; `reshape(4, 3)` for `.T` |
| `s2-index` | fails | passes | `E[0]`; `E[3]`; `E[3, 0]` |
| `s3-loop1` | fails | passes | a list; `+` for `-`; `w` and `g` swapped |
| `s4-loop2` | fails | passes | `*` with axis 0 and 1; `@` with axis 0 |
| `s5-loop3` | fails | passes | axis 0 with and without `keepdims`; axis 1 without |
| `b1-cell` | runs | fix: rows add up to `[1. 1. 1.]` | |
| `b2-cell` | runs | `.copy()` and list versions leave `data` alone | |
| `b3-cell` | the `ValueError` the prose names, line 6 | fix: `(2, 2)` and both square results | |
| `d0-strides` | runs | | |
| `d1-memory` | fails | passes | `cells + size` |
| `d2-float32` | runs | | |
| `d3-softmax` | fails | passes | axis 0; no `keepdims` |
| `d4-topk` | fails | passes | `[:]`; `[-k:]` |
| `d5-where` | runs | | |
| `d6-forward` | fails | passes | `*`; argmax axis 0 |
| `d7-einsum` | fails | passes | sum over axis 0; `A.T @ A`; `A @ A` |
| `d8-tiny` | runs | | |

- Five of those wrong answers raise in the reader's own demo line, so they show NumPy's raw message, as the author's notes say: `s4` (`*` with axis 1, `@` with axis 0), `s5` (axis 1 without `keepdims`), `d3` (no `keepdims`), `d6` (`*`). The hints quote those exact shapes. `A @ A` in `d7` also shows the raw matmul message, and its hints do not quote it.
- The full script `code/0-start/just-enough-numpy.py` runs in the page and all its asserts pass.
- With its cell already run, the "why" of each Break it was closed before the prediction and opened after it, including for the `expect-error` cell. The other order (predict first, then run) was not tested.

## Numbers in the prose

Mismatches: **none**. Every output listed under "Numbers and outputs quoted in the prose" that a cell, the widget or a short script can print was compared, including `int32`, `np.float64(3.0)`, the missing `descending=` and `newshape=`, 307,200 MB and 400 MB.

Timings seen (they vary): loop 1 73× and 81×, loop 2 61× and 65×, loop 3 20× and 40×. `d8-tiny`: list 0.53 against 3.15 µs at 3 numbers, 505 against 6.5 µs at 3,000. All agree with the wording.

Not checked here: release dates, PyPI and PyTorch versions, quotations, line-number links and video timestamps. They are not printed by the page.

## For later stages

- In `np-broadcast`, the question "What is the shape of the result?" comes when all the result boxes are already on screen, as specified. It tests the notation only. Asking it after "Line them up on the right" would make it a real prediction.
- The shared catch-up card for `python-slicing` says a slice "copies out" part of a list. That is right for lists, but it sits beside `a[1:3]` in step 2, and Break it 2 then says an array slice does not copy. The Stage 3 reader should judge whether that confuses.
- On a phone, `np-axis` leaves blank space under the drawing on most steps, because the player reserves the height of the tallest step.

## Shared code

No bugs found.
