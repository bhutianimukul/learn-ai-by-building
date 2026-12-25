# Walk-through: 8-building/when-not-to-use-an-llm

Stage 3, 25 December 2026. Read as a senior engineer with no machine learning, in the preview browser at 1280 and 390 px, with no API key.

## Core reading time

About 20 minutes (Predict to Break it), at the limit. Before the changes it was about 23.

- Prose: about 1,930 words by a script that drops code, SVG and hints (Predict 195, Play 275, The idea 310 without the catch-up card, Code along 750, Break it 400), plus a 70-word opening. About 65 of the Play words are the optional small-model paragraph. 8 to 8.5 minutes.
- Activities: one prediction, three presses in the box, a seven-step flow with one question, three cells with two gaps each, two experiments with a second run each. 11 to 11.5 minutes.
- A reader who opens the eval catch-up card reads about 150 words more.

If a later stage wants margin, the next cut is the optional small-model paragraph in Play.

## What changed

### The four decisions

1. **The test was hardened after a first score.** Step 2 now says so directly under the three results, where 20 of 24 first matters: the first 24 subjects gave 23, 8 were swapped, the classifier never saw the test but we did, "that is how a test set stops being one", and 20 of 24 is "no longer a clean estimate", nor is the gap to the keyword rules' 8. Sentences that leaned on the score were qualified: "on this test, 33 of 40", "on this test, most of the gain came from the first ten examples", and $102 a day "as the size of the saving and not as a forecast". Go deeper's overfitting section applies its own rule to the classifier's 20. Recall r3, the note, the glossary entries `classifier` and `test-set`, exam question 4 and rubrics 4 and 6, the full script's docstring and `commit_notes.py`'s docstring say the same.
2. **`d4-patch` separates words from order.** The cell prints four rows. Run in the page: original 8/24 and 105/200; 12 more words 19 and 114; new order 11 and 120; both 23 and 131. The prose gives a table and credits each: the words bought 11 of the 24 and 9 of the 200, the order 3 and 15. "Twelve keywords bought 26" is gone. "200 subjects nobody read" became "that played no part in the patching" everywhere. The full script's step 6c prints and asserts the same four rows (run once from a terminal: all asserts hold).
3. **Step 4 moved to Go deeper** as its first section, "The bill, both ways", with its catch-up card, cell (id `s4-bill` kept), check and hint unchanged. The core keeps one paragraph at the end of step 3: about $0.012 per 1,000 commits, a cent a month, a link to the section, and the three non-cost reasons. The link opens the collapsed Go deeper and scrolls to the heading (tested). "Four cells" is now "Three cells". Two later references to "step 4" name the section.
4. **Small model.** The recorded line stays. It reproduced live at 390 px: "The ticket id in the commit message is 1." A sentence was added: one run of one very small model shows what the mistake looks like, not how often Claude or GPT would make it. No score for that model is quoted anywhere.

### To reach 20 minutes

- The second prediction (`p-count`, the opening count) moved from The idea to In real models, under "Keep exact values out of the model's hands". It still works there and does not count towards the Predict tick.
- The three bullets in Play that repeated the widget's own panel text became one sentence.
- Small trims in the opening, the Predict reveal, step 1 and experiment 2.

### Claim check (all Must fix and Should fix applied)

| Item | Change |
|---|---|
| M1 | See decision 2. Glossary `overfitting`, exam rubric 4 and the claims sheet's numbers line updated |
| M2 | "Each gave part of the job to a cheaper or more predictable tool." Heading: "Three teams that gave the model a smaller job". Exam rubric 12(d) |
| M3 | Thumbtack card `built` and `surprise`, resource `thumbtack-trust-safety-llm-post`, exam question 12(a) and its rubric: rules run beside the filter and the model, flagged messages go to human review, no "three layers" |
| M4 | Intercom card `built`, `happened`, `surprise`; "Where the labels come from"; exam rubric 12(c) |
| M5 | See decision 1 |
| S1 | The paper paragraph: 95 categories, 37,634 labelled requests, prompts with no examples to GPT-4o mini, 44.1% against 29.5%, "may yield", few-shot not tried. "49.5% higher" and "closing sentence" removed |
| S2 | "counting a one-word answer and no thinking tokens. A model that thinks first costs more." |
| S3 | Table cell: "the same way every time: add a test row and fix a line" |
| S4 | "which your rules cannot write"; "Neither your rules nor your classifier can write it… A person or a language model has to"; "In this design the sentence… comes from a language model"; flow caption "…is new text, so it goes to a language model." |
| S5 | "would probably copy the id correctly most of the time. "Most" is the problem" |
| S6 | "Two guides from companies that build models point the same way", with what the Anthropic sentence is about; "Its first rule is" |
| S7 | Slack card: "did about as much as the model alone", "Their evaluation section ties the 80% to nine hand-checked files", "across the files they selected for evaluation" |

### Build report

Both phrases fixed: "by counting words, here in your browser", and the table "the 16 with a prefix, the 24 without".

### Found in the walk-through

- Flow, last step, for a subject with no ticket: the caption said code "adds the ticket id itself". It now says "This subject has no ticket id to add."

## Tested by real interaction

At 1280 px unless marked. Editors were filled by script and each cell's own Run button was pressed.

| Cell | Starter | Wrong answers tried | Solution |
|---|---|---|---|
| `s1-parse` | "Fill the ____ gap first", line 9 | no guard: AttributeError explained in the rows and by the check; `group(0)`: "the whole prefix" | passes, 0 of 6 failed |
| `s2-train` | gap message, line 7 | `= 1` and `max(shares)`: "your count is 1"; `max(shares.values())`: "came out as the number"; `counts[label][w] + 1`: raw KeyError, decoded by hint 1 | passes: 0, 14/8, 20, share 0.93 |
| `s3-route` | gap message, line 6 | ticket `None`; `<`; fixed 0.6; `label >=`: raw TypeError, decoded by hint 1 | passes: 16/16, 17/15, 7. With 0.9: 8/8, 16 |
| `s4-bill` (Go deeper) | gap message | divided by sent; times 1000 only | passes: $0.0117, $0.0020, $585, $102 |
| `d2-sweep` | gap message | `==`; `+= 1` | passes, six rows as the table |
| `d5-guard` | gap message | `True` for an id; `all(True…)` | passes: publish, hold, hold |
| `b1-cell`, `b2-cell` | run; second runs give `None`, `OPS-311`, `None` and 17 for 80 lines | | |
| `d1-byhand`, `d3-outside`, `d4-patch`, `d6-time` | run cleanly, numbers as the prose | | |
| `m1-real` | no key: says nothing was sent | | not tested with a key |

Also: Predict answered wrong then shown the answer; both experiments answered wrong, run, and the why opened; the flow on **Trap** with the wrong answer ("Not quite. 0.58 is below 0.6") through all 7 steps; No prefix 0.93, Trap 0.58, Run all 40 (16, 0, 40 · 9, 8 · 15, 20 · 15 right of 17 kept, 7 passed on); the Thumbtack card's question; recall (three marked); hints and solution on one cell; `p-count` in its new place.

**"Try again"**, not tested before: Python was made to fail before the box started. The box showed "The classifier could not be trained. …" with a Try again button, and the flow showed its quiet line. With Python restored, a real click on Try again trained the classifier and the flow drew itself.

**Phone, after the last label edits**: screenshots at 390 px of the box and of the flow at the bars step. The narrow labels ("two patterns", "threshold 0.6", "language\nmodel") fit; no text leaves the drawing in any of the 7 steps and no two labels overlap (checked by script). The small model's three headings fit their panel. No page is wider than the screen. The summary note's new lines fit at both widths.

## Not changed, and why

- **The idea now runs about 310 words with no question**, only the catch-up card and a hand note. Moving `p-count` was the price of 20 minutes.
- **Two raw Python errors remain** (KeyError in step 2, TypeError in step 3). The first hint of each cell decodes them, and the starter comment warns about the first.
- **Resources owned by other lessons** were not edited: `anthropic-building-effective-agents` (its address redirects) and `thumbtack-embeddings-vs-prompting-paper`.
- **The summary note keeps 16, 17, 7**, with a new line saying they come from a test that was changed after a score.
- Front matter stays at `minutes: 20`.

## Unverified

- `m1-real` with a real key. A failed model download. A screen reader. The small model on WebAssembly (the builder's result stands).
- The new facts in S1, M3 and M4 come from the claim check's quotations. I did not reopen the pages.
- `content/wild.json` was changed by another agent while I worked. My edits were six small replacements; the file parses.

## For the orchestrator

- Shared shell: the in-lesson link from the core into Go deeper does not offer "Back to where you were". A reader who follows "The bill, both ways" has only the browser's back button.
- Browser profile: the lesson's 24 saved keys and its entries in the progress and recall records were removed. The small model's cached files were left as found.
