# Build report: 8-building/choosing-a-model

Built 2026-12-25: `widgets/choosing-a-model.js`, with the element `<choice-board>` and the flow `choose-model`. No other file was changed. Tested in the preview browser at 1280 and 390 px, with no API key.

## Mismatches between the prose and the page

1. **Go deeper, "How the small classifier learns": "`link` is unknown and is skipped" is wrong.** `link` is in the vocabulary, from the training line "reset link is not working" (account). It is not skipped. Its count is 0 under billing and 0 under delivery, so smoothing gives it log(1 ÷ 194) for billing and log(1 ÷ 184) for delivery. The quoted scores, −36.54 and −38.21, include it. A reader who follows the prose by hand gets other numbers. Fix: remove that sentence and add a table row `link | 0 | 0`.
2. **Play: "a dozen keywords in plain Python".** `KEYWORDS` holds 17 (6 billing, 6 delivery, 5 account).
3. **Play, step 1: "Find the reason beside each of the other two."** True at 1280 px. At 390 px the reason is on its own line under the row. "Find the reason in each of the other two rows" fits both.

Every other number I compared agrees with real output:

| Where | Real value |
|---|---|
| Passes | rules 14, bayes 15, stand-in 12 of 20 |
| Tokens | 3,866 in, 466 out; 193.3 and 23.3 a message; $0.0006196 for 20; $0.03098 per 1,000 |
| Predict reveal, a million messages | $1,239.20 and $30.98 |
| Delays | sum 20.2 s, mean 1.01, slowest 5.0, nineteen at 1.2 s or less |
| Step 4 | mistakes $50, $65, $120; totals $50.00, $65.00, $120.03; Opus price $1.24 |
| Break it 1 | rules 8/8 2/4 0/4 4/4; bayes 7/8 3/4 4/4 1/4; stand-in 8/8 2/4 0/4 2/4 |
| Break it 2 | rules 14 to 14, bayes 15 to 14; bayes sends the reworded message to account |
| Go deeper | 36 lines, 10 and 10, vocabulary 132, 62 and 52 words, the seven table rows; 15 to 16 with 4 fixed and 3 broken; cascade 18; p50 0.7, p95 1.2 |
| Cost box | $0.01324 |

I checked numbers that this page can compute. Vendor quotes, prices and dates are for the claim check.

## Where the widget differs from the spec

- **No stored answers.** The spec asks for the default answers to be embedded. The builder's brief forbids a stored table, so the board runs the Python when the reader comes within 400 px of it. The messages, labels, kinds, prices and candidate facts come from Python too. Consequence: a reader's first visit downloads Pyodide without a click, and the board shows "Starting Python…" until it is ready. If Python fails, the board says so and offers **Try again**.
- **The decision is JavaScript arithmetic**, as the spec asks. The candidates' answers are not.
- **The flow has two frames.** Messages and lanes come first, then the gates, so that it fits a phone. Candidate boxes keep their ids and travel between the frames.
- **When one candidate drops**, the caption reads "One drops out: rules" ("rules drops out" reads badly).
- **Gate 2 asks nothing** when no Hinglish message has to pass, or when nobody reached the gate.
- **Message text is a wrapping text area**, so long messages can be read whole. Enter runs the candidates. The list scrolls inside a fixed height, with the winner and the three scores repeated above it.
- An empty new message shows "Write the message first." straight away.

## The board, checked against the spec

| State | rules | bayes | stand-in | Winner | Widths |
|---|---|---|---|---|---|
| Defaults | 14/20, fails Hinglish | 15/20 | 12/20, $0.0310, 5.00 s, mean 1.01 s; fails Hinglish, too slow | bayes | both |
| Bar 80% | fails Hinglish | below the bar: 15/20 | fails Hinglish, too slow | none | both |
| Bar 70%, Hinglish 0 | winner, tie line shown | still in | too slow | rules | both |
| Same, message 18 to account | 13/20, below the bar | 16/20 | 11/20, too slow | bayes | both |
| Top-tier price | unchanged | unchanged | $1.24 | bayes | 1280 |
| Text may not leave | unchanged | winner | sends data outside, fails Hinglish, too slow | bayes | 1280 |
| Own-server cost $1 each, limit 5 s, Hinglish 0, bar 60% | $1.00 | $1.00 | $0.0310 | stand-in | 1280 |

- So changing a label, the bar, a limit or a cost each changes the winner.
- The first four states at 1280 px were set with real key presses, typing and a real select. The rest, and 390 px, used scripted events and clicks on the same controls.
- **Against the lesson's own Python:** 250 random settings, with random label and kind changes, went through the board and through the lesson's step 2 and step 3 solutions. Passes, cost, slowest, mean, reasons and winner agreed in all 250.
- **Edited text goes through Python.** "Refund chahiye bhai", "My package never showed up." and "hello" gave the labels, tokens and delays in the spec.
- Also worked: "not run" marks, a disabled Run button, Reset, the 40-message limit, the floor of 4, and an empty or negative number returning to the last good value.
- Not tested: the "Python failed" message, Firefox, Safari, reduced motion, a screen reader.

## The flow

- Ten steps with two questions, walked at both widths. Captions and reasons match the board in the defaults and after edits, including no winner, a tie, the data rule off and a stand-in win.
- While a message has no answers it shows "Press Run the candidates on the board first." in the quiet style.
- Right and wrong answers both show the reveal. The data opened on the bar step held only the bar, not the winner.
- Play, step, restart and the inspector work. The page does not scroll sideways at 390 px.

## Cells

Same result at 1280 and 390 px.

| Cell | Untouched starter | Solution, or plain run |
|---|---|---|
| s1-score | fails: "Fill the ____ gap first", line 10 | passes |
| s2-harness | fails, line 6 | passes |
| s3-decide | fails, line 9 | passes |
| s4-mistakes | fails, line 4 | passes |
| d1-bayes | fails, line 6 | passes |
| d4-percentile | fails, line 5 | passes |
| b1-cell, b2-cell, d2-more, d3-cascade | none | run cleanly |
| m1-real, no key | none | runs cleanly: stand-in, 12/20, $0.0310 |

- The step 3 experiments work: `bar=0.80` prints `winner: None`, and `"min_hinglish": 0` prints `winner: rules`.
- Fourteen likely wrong answers were tried at 390 px. All failed. Ten got the message written for them.
- The other four stop in the reader's own code before the check runs: `keywords in text`, a missing `+ 1`, `seen[w]`, and a rank without `ceil`. The hints decode all four, but the reader has to open a hint.
- With real keys, `m1-real` was not run.
- Both Break it explanations open after the prediction and the run. All four questions outside Predict accept the right answer.
- The full script, `code/8-building/choosing-a-model.py`, ran in Pyodide with its import lines removed because the libraries were already loaded. All its asserts passed. It was not run from a terminal, and `--real` was not run.

## Shared code

No bugs found. `js/components/py-cell.js` and `code/_lib/llm.py` were being edited by another agent during these tests, so the cells deserve one more run when that work is finished.
