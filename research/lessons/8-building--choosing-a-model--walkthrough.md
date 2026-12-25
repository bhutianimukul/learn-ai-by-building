# Beginner walk-through: 8-building/choosing-a-model

Done 2026-12-25 in the preview browser, at 1280 and 390 px, with no API key. Every cell was run after the changes to `py-cell.js` and `llm.py`.

## Result

- Every cell behaves at both widths (table below).
- The page does not scroll sideways at 390 px.
- The core was about 26 minutes. It is now about 20 to 21 minutes: an honest estimate, not a timed run by a person.
- All four "Must fix" and all sixteen "Should fix" items of the claim check are applied, and the builder's three mismatches.
- One thing for the orchestrator: my corrections to `content/glossary.json`, `content/wild.json` and `content/resources.json` were picked up by the commit "Publish Your first API call" while I worked. They are corrections, so nothing needs undoing, but the two case-study cards for this draft lesson are now in a public commit.

## What I found as the beginner, and what I changed

| Found | Change |
|---|---|
| The opening said the harness "works on Claude, GPT and Gemini". Nothing said that no model was run. | New second paragraph, in bold: none of the three candidates is a language model, and no real model was run for any number on the page. It says the reader learns the method and links to the cell that runs a real model with their own key. Repeated in Play, on the board, in the summary note, the script and `model_choice.py`. |
| "Hinglish" appeared in the board's table before it was explained. | Explained in the first paragraph of Play. |
| "a dozen keywords" | "17 keywords" (lesson and glossary `baseline`). |
| "Find the reason beside each" is wrong on a phone. | "in each of the other two rows". |
| The button "Top-tier price" named the wrong tier. | Buttons are now "Claude Haiku 5.5 price" and "Claude Opus 5.6 price"; prose matches. |
| Play had four tasks and a long "later" line. | Three tasks. The rest is one optional paragraph, with a note that Reset brings back the first table. |
| The core was too long: 2,100 words, four cells, five questions outside the flow. | Step 4 (pricing mistakes) moved to the start of Go deeper, with its checked cell. The third question of The idea was removed and its point folded into the list. Step 3's second experiment became one sentence. Several paragraphs were shortened. Now 1,950 words, three cells, four questions and the flow's two. |
| Step 1: the likeliest answer, `keywords in text`, gave a raw `TypeError`. | The gap is now inside `any(____ for k in keywords)`, so the reader writes only `k in text`. New check message for `k in text.split()` (a two-word keyword is missed). |
| Step 2: `seconds[-1]` got a message that called it the average. | Message now says "the average, and also the last call". |
| Step 3: sorting by passes got a message about speed, and `<` for `>` got a message about `mean_s`. | Check rows reordered and one test row changed, so each mistake gets its own message. |
| Mistakes cell: `cost_of[f]` gave a raw `TypeError`. | Decoded in the first hint. |
| Break it 1 asked for a number the reader had already been told three times (rules, 0 of 4 Hinglish). | It now asks how bayes, the winner, does on the four two-issue messages. The answer, 1 of 4, is new to the reader. The explanation was rewritten to match. |
| "a sorter that never works" | "a sorter that failed all four times it was tried" (lesson and exam rubric 5). |
| Go deeper: "`link` is unknown and is skipped" | Removed. The table has a row `link | 0 | 0`, and the text gives its smoothed shares, 1 ÷ 194 and 1 ÷ 184. |
| `m1-real` counted a cut-off or refused reply as `other`. | A reply with stop reason `max_tokens` or `refusal` is now a failure. Same in the script's `--real` path. |

### Claim check items

- M1 Thumbtack: lesson sentence, both cards, the resource line and exam question and rubric 12. GPT-4o mini with no examples; tens of thousands of requests; the 49.5% is relative (44.1% against 29.5%, where the commonest category scores 28.2%).
- M2, M3 Gemini routing: "A retired model ID does not always fail"; same rates, but Carbon can spend more thinking tokens. Resource line and exam rubric 9 too.
- M4 OpenAI pinning: now Documented, from the `gpt-6-luna` page, which is added to both source lists. No "Not public" tag is left.
- S1 to S16: all applied. S7 names the two models missing from the price table and gives no prices, because I did not open Google's page myself. S8 is in the moved section. S12 changed the Grab card and the sentence under the cards.
- The What's new candidates were not touched. Candidate 1 in the claims sheet still says "a different price"; the check file has the corrected wording.

## Cells

Same result at 1280 and 390 px, after the last edit.

| Cell | Untouched starter | Wrong answers tried | Solution or plain run |
|---|---|---|---|
| s1-score | fails: "Fill the ____ gap first" | 7, all fail; 6 with their own message, `keywords in text` is a raw TypeError decoded in hint 1 | passes, 14/20 |
| s2-harness | fails | 9, all fail with a message (`time.time()` is a NameError) | passes |
| s3-decide | fails | 10, all fail with a fitting message | passes; `bar=0.80` prints `winner: None`; `"min_hinglish": 0` prints `winner: rules` |
| s4-mistakes (now Go deeper) | fails | 4, all fail; `cost_of[f]` is a raw TypeError decoded in the hint | passes: $50, $65, $120.03 |
| d1-bayes | fails | 4, all fail; two are raw errors decoded in hint 2 | passes: −36.54, −38.21 |
| d4-percentile | fails | 5, all fail; two are raw errors decoded in the hints | passes: p50 0.7, p95 1.2 |
| b1-cell, b2-cell, d2-more, d3-cascade | none | | run cleanly; numbers match the prose |
| m1-real, no key | none | | stand-in, 12/20, $0.0310, line "Model: stand-in (no key)" |

Also checked: all four questions accept right and wrong answers and show the reveal; both Break it explanations open after the prediction and the run; Predict, Play, The idea, Code along and Break it tick, and Code along ticks with three cells; the link to the moved section opens Go deeper at the heading.

## Widget and flow

- 1280 px, with real key presses, typing, a real select and clicks: bar to 80% gives no winner; Hinglish 0 gives rules with the tie line; message 18 to `account` gives 13/20 and bayes; the Opus button gives $1.24.
- 390 px: Hinglish 0 typed, the Opus button clicked, message 7 retyped and run. The two price buttons stack and nothing overflows.
- The flow was walked at both widths, with one wrong and one right answer. Captions match the board.

## Sideways scroll at 390 px

A script opened every `<details>`, scrolled the whole page so the board, flow and note loaded, then read `documentElement.scrollWidth` and `body.scrollWidth` (both 390), tried `scrollTo(500, …)` (scrollX stayed 0), and looked for any element outside a scroll container whose right edge is past 390 (none). Run again after all cells had output: same result. No text in the hand notes or the summary note crosses its viewBox.

## Time for the core

Reading 1,950 words is about 9 minutes. Predict 1, the board's three tasks and the flow 4, two questions in The idea 1, three cells 6 to 7, two experiments 2. Total 20 to 21 minutes for a reader who gets most gaps on the second try. A reader who does the optional board tasks will take longer.

## Not tested

- `m1-real` with a real key. No key was used or looked for.
- The script `code/8-building/choosing-a-model.py` from a terminal, and `--real`. It was edited (stop reason, docstring) and not run.
- Firefox, Safari, reduced motion, a screen reader, the board's "Python failed" message.
- The exam was edited where a rubric contradicted a corrected fact (5, 8, 9, 11, 12 and the wording of question 12). No learner has taken it since.

## Shared code

No bugs found in `py-cell.js` or `llm.py`. One small thing a beginner sees: the note under a cell reads "Runs first: the supplied llm; the supplied model_choice", which names files the reader has not met.
