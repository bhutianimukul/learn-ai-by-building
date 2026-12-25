# Build and browser check: `0-start/sampling`

Tested 2026-12-25 in the built-in browser, tiny model on WASM (read from the browser's cache, so the 23 MB download was not timed). The page's own buttons, sliders and fields were operated from a script; no physical pointer or key presses. Screenshots were looked at for three states: the pick step and the cut step at 1280 px, the pick step at 390 px.

## Result

- Widget and flow work at 1280 and 390 px. Every row of the spec's expected-values table matches.
- Cells: 12 of 12 behave, at both widths.
- Break it: every "why" opens only after a prediction **and** a generate, at both widths.
- Numbers in the prose: **1 small mismatch** (91.5 against 91.1). One check accepts a wrong answer. Nothing blocks.

## File

`widgets/sampling.js` (new): `<sample-dials>` and the flow `sample-step`. Nothing else was touched.

## For Stage 3 to fix

1. **91.5 against 91.1.** "Top-k and top-p", reveal of `p-nucleus`: "67 + 22 = 89 … Adding ` bird` gives 91.5." The real sums are 88.5 and 91.1, and the flow shows both. The prose adds rounded numbers. Suggested: "about 89 … about 91".
2. **`s5-sample` accepts a wrong second gap.** `probs = top_k(scores, k)` (raw scores, not `probs`) passes. The check only tries `k=1`, and `k=2` together with `p=0.5`; both give position 0 either way. A check that catches it: `sample([2.0, 1.0, 0.0], k=2, rng=_Fixed(0.70))` must be 0. The right bar is 0.731 | 0.269; raw scores give 0.667 | 0.333 and position 1.
3. **`d1-stable`, message that cannot appear.** With `math.exp(s)` or `math.exp(s + biggest)` the reader's own `print` overflows before the check runs. They see "OverflowError on line 5, math range error", not the written message. The same holds for the ZeroDivisionError message. Printing after the check is not possible, so a hint could cover it.
4. **`s4-topp`, wrong diagnosis.** `running += 1` and `running += i` get "It looks as if running grew by p itself". The advice that follows is still right.
5. **`s3-topk` and `s4-topp` print `0.37499999999999994`** on their first line. The check messages say 0.375. Rounding in the starter would avoid the question.
6. **Order of the walk.** The code panel and the Python cells walk the tokens in list order (alphabetical in the cells). The Play box and the flow walk from the most likely down. The same `r` can therefore land on a different token in a cell than in the flow. No sentence says so.

## Widget and flow

Live, prompt `Once upon a time, there was a little`, seed 42 (r = 0.6011):

| Settings | Shown | Chosen |
|---|---|---|
| T 1, top-p 0.9 | 66.9, 21.7, 2.5, 1.2, 0.90, 0.65, 0.62, 0.55, 0.38, 0.33%, others 4.3%; first question 3; after the cut 73.4, 23.8, 2.8% | ` girl` |
| T 0.5, top-p 0.9 | 90.3%, 9.5%; kept 1 | ` girl` |
| T 2, top-p 0.9 | 13.0%, 7.4%; ten hold 31.9%; kept 1,420 | ` plant`, 0.20% |
| T 2, no cut | | ` snail`, 0.12% |
| T 2, top-k 40 | kept 40; ` girl` 28.7% | ` duck` |
| T 1, top-k 2 | 75.5%, 24.5% | ` girl` |
| T 1, top-k 5, top-p 0.9 | kept 2 (95.0%) | ` girl` |
| T 1, no cut, r forced to 0.99 | | ` star` |
| T 0 | two steps | ` girl` |
| Copied, defaults | 69.7%, 22.7%, 2.6%; first question 2; 75.4%, 24.6% | ` girl` |

Also checked:

| Check | 1280 | 390 |
|---|---|---|
| Copied mode says so in the strip and in the first caption, then switches to live after Load | yes | yes (switch; copied steps not walked one by one) |
| Default run, all 9 steps, both questions | yes | yes |
| All other settings above except the forced r | yes | yes (last steps compared) |
| Drawing stays in its frame, page does not scroll sideways | yes | yes |
| Play stops at the first question | yes | not confirmed (the model was loaded during the run) |
| Flow's token equals the first token of the shared generate function: 4 settings × 2 seeds | yes | not run |
| New seed, "Show all steps" (9 frames, no errors), inspector | yes | not run |
| Empty prompt (plain message), and four other prompts | yes | not run |

Choices made beyond the spec, or against it:

- **Copied scores have two decimals, not four.** With four decimals ` girl` is 69.9%, which contradicts the spec's own 69.7% and the lesson's cells. With two decimals the flow and the cells agree.
- **Questions stop after one full pass.** The lesson says "Then drag its sliders and watch every stage redraw", but the player asks again whenever an answer changes. So after the reader reaches the last step, slider changes redraw without questions. A new prompt, or loading the model, brings them back.
- **The reader stays on the same stage** when a slider changes the number of steps.
- Step 6 is split in two, as the spec allowed: slices end to end, then the line sweeps to p.
- With top-k on and top-p off, one extra step lays the survivors on the number line.
- With one survivor the question about `r` is skipped, because it has only one possible answer.
- `r` and the slice edges get more decimals when two do not show which slice holds `r` (0.601 at temperature 2). Percentages under 1% have two decimals.

The code panel is about 43 characters wide at 1280 px, so its three longest lines scroll sideways.

## Cells (both widths)

| Cell | Starter | Solution |
|---|---|---|
| `s0-scores` (no check) | runs cleanly, 151.94 | n/a |
| `s1-softmax` | fails: "Fill the ____ gap first", line 4 | passes |
| `s2-temperature` | same, line 2 | passes |
| `s3-topk` | same, line 3 | passes |
| `s4-topp` | same, line 7 | passes |
| `s5-sample` | same, line 6 | passes |
| `d0-overflow` (`expect-error`) | `OverflowError`, line 2, "math range error", as the prose says | n/a |
| `d1-stable` | same, line 5 | passes |
| `d2-entropy` | same, line 5 | passes |
| `d3-minp` | same, line 2 (the top-p half prints first) | passes |
| `d4-bias` (no check) | runs cleanly | n/a |
| `d5-order` (no check) | runs cleanly | n/a |

- 36 wrong answers were run at 390 px. 35 failed; the one that passed is item 2 above. The other messages fit, apart from items 3 and 4.
- Each cell shows only its own output, not that of the cells it needs.
- Step through on `s4-topp`: 33 steps, `running` goes 0.0, 0.5, 0.8.
- `s2-temperature` with `0.1`: ` girl` 100.0%.
- The full script `code/0-start/sampling.py` was run in the page's Python: all its assertions pass.

## Break it

All generated texts equal the prose, at both widths: temperature 0 (twice, and after New seed), temperature 2, temperature 2 with top-k 40, top-k 1 and top-p 0.1 at temperature 2 and at 1, Amy, and the big boat.

## Numbers in the prose

| Prose | Measured |
|---|---|
| 67%, 90%, 13% for ` girl` at T 1, 0.5, 2 | 67, 90, 13 |
| 3 of 50,257; top-k 2 leaves two; logit 18.92 | same |
| 50,247 others share about 4% | 4.3% |
| ` after` 98%, keeps 1; ` The cat sat on the` 9%, keeps about 250 | 98.1%, 1; 9.0%, 251 |
| 721, 424, 1,000; ten tokens turn up; only two with p 0.9 | same |
| 92.5%; the two reach 89% in the Play box | 92.5%; 88.5% |
| T 2: top ten about 32%; keeps about 1,400 | 31.9%; 1,420 |
| 0.22 bits; 8.3 bits, about 300 tokens | 0.22; 8.27, 310 |
| 1.33 bits, like 2.5; T 2 like 6 | same |
| min-p keeps 2 and top-p 7; 40.8%, 8.0% | same |
| Order: 7 and 2. Bias: ` girl` 0.0%, ` boy` leads | same |
| Top token over 10% at every step at T 1, under 10% at some step at T 2 | lowest 23.1%; lowest 3.5% |
| ` bird` makes 91.5 | **91.1** |

Arithmetic such as `exp(1.12)` and the quotations were not re-checked here.

## Shared code

No bugs found.
