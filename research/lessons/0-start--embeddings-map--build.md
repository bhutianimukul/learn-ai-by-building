# Build report: "Embeddings" (`0-start/embeddings-map`)

Stage 2, 2026-12-25. Tested in the built-in browser at 1280 and 390 px.

## Written

- `widgets/embeddings-map.js`: `<embed-map>` and the flow `embed-search`.
- `js/local-model.js`: `embed(texts)` now runs one text per forward pass. Checked: a sentence embedded alone and in a list with a much longer one gives 384 identical numbers.
- `AUTHORING.md`, "The local model": one line saying so.

## Mismatches

Prose against the page: **0**. Every measured number in "Numbers and outputs quoted in the prose" that a cell, the widget or the model prints was compared, and all agree. The vendor, price and leaderboard rows were not checked (Stage 4).

Two numbers in the spec differ from the page. Neither is quoted in the lesson.

| Spec | Real value |
|---|---|
| Second number of the query vector is −0.034 | −0.033498, shown as −0.033 (`REAL` rounds it to −0.0335, and rounding that again gave −0.034) |
| The Hindi points are 0.72 from the nearest other point | 0.70, measured from the closer of the two. The other values match: 0.04 apart, 40.4% kept |

## The element, against the spec's numbers

| What | Result |
|---|---|
| 10×10 cosine table | Every entry matches at 3 decimals |
| Map coordinates | All 10 match at 3 decimals |
| Eigenvalues 1 and 2, trace, kept | 2.032, 1.551, 7.445, 48.1% (shown as 48%) |
| Query scores, sentences 1 to 10 | 0.130, 0.140, 0.032, 0.311, −0.002, 0.452, 0.370, 0.059 (0.0595), 0.051, 0.011 |
| Sorted order | 6, 7, 4, 2, 1, 8, 9, 3, 10, 5 |
| Running sum against sentence 1 | 0.020, 0.051, 0.115, 0.130 |
| Two Hindi sentences | Score 0.86 with each other, outlined as the closest pair |
| Sentence 6, nearest | 7 at 0.48, then 4 at 0.34 |
| Sentence 7 on the map | 0.16 from 5 and 0.15 from 6, as the prose says; table 0.02 and 0.48 |

Interaction:

- **1280 px:** Load, click on a sentence, Search, add the Hindi pair, a map point chosen with Enter (focus stays on it), Reset.
- **390 px:** Load, tap on a map point, Add a sentence with typed text, an empty row (left off the map), the 12-row limit, removing rows down to 2, a blank search, Reset, Search.
- The page never scrolls sideways. At 390 px the table scrolls inside its own box.
- Clicks were partly real pointer events and partly `.click()` from a script. Typing and the Enter key were real.

## The flow

16 steps for ten sentences. Stepped to the end at 1280; steps 1 to 5 at 390. The question comes before step 4. Its choices are 4, 5, 6 and 7, a right and a wrong answer both give the correct verdict, and no score is in the data before it. "Show all steps" with reduced motion forced draws all 16 without errors. Automatic playback with the Play button was not timed.

## Cells

All 13 were run at both widths, with the same output at each.

| Cell | Untouched starter | Solution or plain run |
|---|---|---|
| `s1-dot`, `s2-length`, `s3-cosine`, `s4-nearest`, `s5-search`, `d2-meanpool`, `d4-normalize` | Fails: "Fill the ____ gap first", with the line number | Passed |
| `b1-cell` | – | 0.70, 0.73, 0.72, 0.16 |
| `b2-cell` | – | 0.05, 0.11, 0.86, 0.69 |
| `b3-cell` | – | First run: weather 0.04 on top, password fourth of five. With `store = B`: password 0.50 on top |
| `d1-long` | – | 0.52, 0.30, 0.16, 0.09 |
| `d3-contrastive` | – | 0.997, 0.705, 1.000; average loss 0.117 |
| `d5-truncate` | – | Matches the table in the claims sheet, row by row |

- Thirteen likely wrong answers were tried across the seven checked cells. Twelve get the message written for them. In `s5-search`, `(REAL[d], d)` stops with Python's `TypeError … list.__format__` in the print loop, before the check can explain it.
- All three "why" panels open after the prediction and the run.
- The full script ran in the page's Python: "all checks passed", with the numbers the lesson quotes.
- The Hindi token pieces match the prose. The 512-token cut was confirmed: a word after it changes nothing (cosine 1.0), a word before it does (0.994).

## Choices the next stage should know

- **Before a search the flow shows the shared player's error text**, as the spec asks: "This flow could not be drawn: Press Load the embedding model, then Search." The first half reads like a fault. The "run a tiny model" widget hides its player until there is something to play.
- The spec's "ask before drawing" is its own step ("Now the question is compared with every sentence"), so the answer is not mixed with sentence 1's score.
- The code panel uses two lines (`score = dot(…)`, then `scored.append((score, d))`), because the spec's single line was cut off at 1280 px. It has 8 lines, not 7.
- On wide screens the map sits beside the sentences, and Nearest beside the table. On phones Nearest comes between the sentences and the map.
- Sentences keep their row number in the results and the flow, so they still match the map when a row is empty.
- With 11 sentences "Add two Hindi sentences" is off, because only one would fit. A reader who followed Play item 3 first must remove one or press Reset. A line under the buttons says so.
- If a sentence changes after a search, the results and the flow are recomputed.

## Not tested

- A first visit with a real download, and a failed download. The model was already in this browser's cache.
- Safari and Firefox.

## Shared-code bugs

None beyond the `embed` one fixed here.
