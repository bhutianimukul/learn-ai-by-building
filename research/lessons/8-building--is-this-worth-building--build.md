# Build report: 8-building/is-this-worth-building

Built and tested 2026-12-25. The one file created is `widgets/is-this-worth-building.js`: the `<worth-calc>` calculator and the `worth-ledger` flow. The lesson, the shared code and the script were not changed.

## Mismatches between the prose and real output

**None (0).** Every number in the lesson that this page can compute was compared with the output of the cells, the widget or the script. The hand arithmetic was checked too: 13.3, $8,600 a point giving $17,200, 373 and 382 of 400, ±2.7 and ±5.5 points, $1,685 and 17.8 months, 1.95 to 2.0, 28,000, and the eleven keys. The heading anchors that the glossary points to exist.

Vendor quotes, prices and dates were not compared. They belong to the claim check.

## For the orchestrator to decide or fix

Nothing here blocks the lesson.

1. **The flow shows the answers to Step 1.** As the spec asks, its code panel has the finished ledger function, so a reader sees `gain`, `harm` and the `monthly_net` return in Play before filling those gaps. To avoid it, drop the code from the flow or use formulas in words.
2. **Misleading message in s4-examples.** With `gap = 1 - p` the answer is 16, and the check says the 4 is missing. Suggested wording: "Either the 4 is missing, or the gap is not p minus break_even."
3. **Two raw errors in s1-ledger that no hint explains.** `p * value_right` gives a NameError, and `per_request` without `(idea)` gives a TypeError. Suggested: one hint that covers both. The raw errors for lost keys in s3 and `^` in s4 are already explained by hints.
4. **s2-break-even without brackets** gets only "Yours gives 36.0000". Suggested: mention the brackets around the bottom of the fraction.
5. **s3-rests-on, all changes at once:** the message prints "-3,720" without a dollar sign.
6. **Number-line note.** "What 400 examples can tell apart: ±2.7" marks what they *cannot* tell apart. Suggested: "400 examples blur everything within ±2.7".
7. **Hand-drawn notes on a phone.** The 460-wide drawings shrink, so 16 px text shows at about 12 px and 14 px labels at about 10.7 px. In note 3, "28.5 wrong, stopped" runs 4 units past the edge of the drawing. It can still be read.
8. **Shared code bug, `parseNumber` in `js/components/predict-q.js`.** It loses the minus when a dollar sign follows it: `-$9,800` is read as 9800, and `checkAnswer` then marks it wrong against -9800. Confirmed by calling both functions. Suggested: turn `-$` into `-` before matching. This lesson's Predict questions are not affected, and the flow works around it.

## Where the widget differs from the spec

- The sums run in Python through the site's runner, not in JavaScript. Python starts when the calculator is within 400 px of the screen, so a first visit downloads it without a click. There is a waiting message, and a "Try again" button if it fails.
- The share-right bar runs from 0 to 100%, not 50 to 100%. Two of the break-evens (27.6% and 47.4%) would be off the shorter bar.
- The line on test examples gives the real number up to 1,000,000, then "more than 1,000,000". It has its own sentences for a gap of zero, for 100% right, and for results under 30 ("use a few dozen").
- A number the reader edits is tagged "changed by you" instead of "measured" or "guess".
- On narrow screens the month and the break-even stay visible in a line under the controls, and the table turns into cards.
- The flow has 10 steps when a person checks the answers and 9 when nobody does. The last step draws the money so far.
- The flow's month question is a text question that accepts answers within $1, in any usual spelling of a negative amount, because of the shared bug above.
- "Invented numbers" is on screen in the calculator's header and in the flow's first step.

## Calculator checks

| Case | Result | Width |
|---|---|---|
| Reply drafts, start | slide $9,000, ledger $4,320, 6.9 months, 70% against 27.6% | both |
| Refund bot, start | slide $60,000, ledger −$9,800, never, 92% against 93.1% | both |
| Contract checker, start | slide $4,800, ledger $2,560, 31.2 months, 85% against 47.4% | both |
| Refund bot at 94% | +$7,400, 8.1 months, 3,048 examples | 1280 |
| Refund bot at 93% | −$1,200, 133,745 examples | 390 |
| Refund bot, person checks | −$2,200, break-even 93.6%, 1,193 examples | 390 |
| Reply drafts, nobody checks | −$1,020, never, 73.1%, 880 examples | 1280 |

All match the claims sheet or the script's functions. At 1280 these were real clicks and keys. At 390 there were real taps on an idea and on the checkbox; the other changes were events sent by script.

- Edge cases at 390: exactly at break-even, 100% right, break-even above 100%, no break-even, no requests, and empty, negative or very large inputs. No errors, and a bad input goes back to the last good value. Reset works.
- Changes made while a lesson cell runs wait for it. 35 fast slider moves ended on the right result. After Python was stopped mid-wait, the widget said its results were old and recovered on the next change.
- No sideways scroll at 390, including with Go deeper open.

## Flow checks

- Refund bot, all 9 steps at 1280, right answers: 18,400 × $3 = $55,200, 1,600 × $40 = $64,000, 20,000 × $0.05 = $1,000, −$9,800, 1.1 points below, never.
- Reply drafts, all 10 steps at 390, wrong answers: "Not quite" with the right number, then $6,300 − $360 − $1,500 − $120 = $4,320, 42.4 points above, 6.9 months.
- Contract checker, all 10 steps at 390, and up to the month question at 1280, where the near answer "$2,561" was accepted.
- Play, speed, Show me, Restart, Show all steps and the data inspector work. The month's total is not in the data of earlier steps. No JavaScript errors.

## Cells

All ten were run at 390 and 1280.

- The six checked cells (s1, s2, s3, s4, d1, d2) fail as given with "Fill the ____ gap first", and all six solutions pass.
- `s5-scorecard`, `b1-cell`, `b2-cell` and `d3-ranges` run cleanly. The outputs equal the numbers in the claims sheet, including the 85%, 27% and 100% in d3.
- 31 other answers were tried at 390. The 30 wrong ones all fail. The remaining one, a signed gap without `abs`, is also correct and passes.
- All five Predict questions react correctly to a wrong and a right answer. Both "why" sections in Break it stay closed until the prediction and the run.
- The full script prints "All checks passed." in the browser's Python, with its import path line changed to find `worth.py`.

## Not tested

- The script from a terminal.
- After the last small fixes, two rare states were not looked at on screen again: the sentence for a gap of zero, and the bar when there is no break-even.
- The Contract checker's own line on test examples was read in cell s4, not on the widget.
- The widget's "could not start" message, reduced motion, a screen reader, Firefox and Safari.
- Recall, the writing box, the scoring guide and the catch-up cards.
