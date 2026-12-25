# Stage 3 walk-through: 8-building/prompting-examples

Part A, 26 December 2026. **No browser was used.** The site server was off, so nothing below was seen in a page. Every statement about a cell comes from running the cell's parts in plain Python, in the page's order (library, needed solutions, code, check), with a scratch script. The list at the end is what part B still has to check in the browser.

No model was loaded. Nothing was installed. No recorded reply was changed. The claims sheet's section "DEV analysis, fixed" was not touched.

## What the recording shows, and what was withdrawn

I read the recorded replies before changing the text.

- With no examples (`k0`), all 40 replies on the main set are one of the four label words: `feat` 31, `fix` 4, `Chore` 4, `docs` 1. The same is true of the 24 held-out replies. So the recording does not show examples teaching the form of a reply.
- With two examples (`k2`): `feat` 14, `docs` 13, `fix` 6, `chore` 6, and one reply that is not a label (`base`). What changed is which word is said.
- No run tested a reason. The lesson now says so in each place that used to give one.

Rebuilt on that:

| Place | Before | Now |
|---|---|---|
| Predict reveal | the examples "showed what kind of exchange this is" | they did not teach the label or the form; `feat` 31 to 14, `docs` 1 to 13; "No run here tested a reason"; marked as the 40 only |
| The idea, list of three things | "a model takes three kinds of thing" as a finding of this page | a statement from the research, followed by "Here the first was not needed" |
| Catch-up line for next-token prediction | "The model is continuing a pattern" | the reply is the most likely next tokens after the whole list, so changing the list can change it |
| In real models, first bullet | "the quickest way to fix the shape of a reply" | examples can change which answer is given; `feat` 31 to 14 on the 40 only; no run tested why |
| Glossary `in-context-learning` | "a model starts answering with one label word" (false) | `feat` for 31 of 40 with no examples, 14 with two; and "the GPT-3 paper, which used the term" |
| Go deeper, GPT-3 paragraph | "looks more like recognising than learning" | "this recording cannot say" |
| Recall 1 | three things a model takes | three things examples can carry, and which one this model did not need |
| Exam rubric 2(b), 12(ii) | the shape of the exchange | not the label, not the form, reason not tested |
| Script docstring | "They carry the shape of a reply" | "can carry", plus a paragraph on what the recording does not show; two new asserts (no non-label reply with `k0` in either set; `k2` said `feat` 14 and `docs` 13) |

## Claim check: every item

Must fix:

- **M1** applied, as above.
- **M2** applied. Lesson: "Their paper reports a drop of 0 to 5 percentage points for nearly all its models, and notes that the trend can depend on the dataset." Rubric 7(b) and the claims sheet's Min et al. entry match.
- **M3** applied. Honeycomb date 2023-05-26 in the wild card (`date`, `type`, `as_of` "used in 2023"), the front matter and the resource.
- **M4** applied. Go deeper says four experiments were not run on the 24. Marks in the core: Predict reveal, The idea under the table, Break it 1, Break it 2, the hand-picked bullet. The old `p-order` question is gone (see "Predictions"). The note has "noise 8, on these 40" and a line listing the four runs that exist for the 40 only.
- **M5** applied: "as half of the `feat` subjects do".
- **M6** applied: the 135M chat model "in one layout ... and wrote noise ... in the other"; the base model's `chore` is limited to four or eight examples whose labels take turns (39 and 40 of 40), with the 40 `fix` for eight `fix` examples beside it.
- **M7** applied in the lesson and in the resource `gpt3-paper`.

Should fix:

- **S1** applied: "In this order, six more added nothing." Rubric 4 too.
- **S2** applied, and corrected further with the builder's finding: the sentence about an "almost level prompt" is gone. The text gives the `N/A` spans (3.95, 2.64, 3.64) and says we do not know why.
- **S3** applied in the lesson, the cell title, the script comment and the library comment.
- **S4** applied: "We think the cause is ... That is a guess from one run."
- **S5** applied in Break it 1, recall 3 and rubric 6(c).
- **S6** applied, with Google's phrase "can sometimes affect the response". Rubric 10 matches.
- **S7** applied: one more row in the vendor table, and a one-sentence meaning for "reasoning model".
- **S8** applied in the Swiggy card: the first unsupported sentence is dropped, the second reads "A large store of examples already existed".
- **S9** applied: the pool is de-duplicated with `dict.fromkeys` and the comment says 19. The script asserts 19.
- **S10** applied in rubric 8.
- **S11** applied: the glossary sentence, "four percentage points", and "written to be harder" (in the library comment; the core no longer calls the 24 harder at all).

## Builder's findings: every item

- **`m1-real` and `real()`**: now `DEV[:20]`. Verified in Python: five of each label. `DEV[::2]` was ten `fix` and ten `docs`. The script asserts the balance. With the stand-in the cell's logic still gives 0 of 20 with all 20 under `other`, for five variants.
- **Calibration**: see S2.
- **Small base model**: see M6.
- **Cross-processor reading**: see the next section.
- **Answers shown early**: see "Predictions".
- **Wrong answers accepted, unhelpful messages**: see "Cells".
- **Rubric 8**: see S10.

## The two processors

The main set ran on an AMD EPYC 9V74 and the held-out set on an AMD EPYC 7763. The sets also hold different subjects, in different numbers. So:

- "What runs on this page" now has its own bullet: two sets, two machines, compare inside one set only.
- "8 of 40 became 3 of 24" is gone. Where both spreads appear (the `p-held` reveal, Go deeper) the text says they are not to be compared and that the size of the order noise is unknown.
- Go deeper states the three ways a score on the 24 differs from a score on the 40, and that we did not test whether the processor changes a reply.
- `d3-held` prints one block per set, the second headed "on another machine: read this block on its own". The script prints the held-out block alone, with both machine names above it.
- The widget's note said the held-out subjects "are only in Go deeper". The core now quotes them, so the note reads "They are not in this box". One string changed. `node --check` was not run again after it.
- Summary note: "never set a 24 beside a 40: another machine."
- Library comment on `HELD` says the same.

## Predictions

No prediction may be answered by something shown earlier.

- `p-docs` (Predict): nothing before it shows 9.
- The old `p-order` (The idea) asked for the score of the reordered eight. The player in Play asks the same question and shows 33, and Play told the reader to press the two other orders. Replaced by `p-held`: did order still change the score on the 24 unseen subjects? The box and the player hold only the 40, so nothing earlier shows it. It also puts the held-out idea, and the link to the glossary term, into the core.
- Play no longer tells the reader to press the other orders or "8, all fix". It asks for 0, 2, 4 and 8, for the label that is never said with 8, and for both player questions to be answered before the other buttons are pressed.
- `b1-p` (23): the lean cell used to print the eight-`fix` run before Break it, and the text after it said "23 times". That cell now sits in Go deeper, after Break it.
- `b2-p` (15): the wrong-label run is not printed or named before it.

The box still offers every variant as a button. A reader who presses them all before the questions has seen the answers. The text now says so.

## Length and structure

By the author's own way of counting (tables, questions, hints and catch-up lines included) the core went from about 1,830 words and four cells to about 1,870 words and three cells, of which 134 words are hints. The words did not fall, because the dev-only marks, the two-machine warning and the new prediction cost about as much as the cuts saved.

What moved to Go deeper, nothing deleted:

- The lean cell, as "Measure the lean" (same cell id, `s3-lean`). The core defines the lean in Break it 1 in one sentence. The glossary entry `label-bias` now points to `~measure-the-lean`.
- The story "the rules only work once the examples are there" and its failure on the 24. The core gives the four scores inside each set and points there.
- The second gap of the old step 2 that was not about the idea (`right`) is now filled in.

**Honest estimate for the core: about 19 minutes, range 18 to 20.** Reading about 8 minutes. Doing about 11: one prediction, the box, a seven-step player with two questions, one more prediction, three cells with one, two and two gaps, two experiments. Front matter says 19. I did not reach 18 without deleting something the brief says to keep.

## Cells, run in plain Python

Starter of every checked cell: fails with `name '____' is not defined`, which the Code along intro explains. Solution of every checked cell passes: `s1-build`, `s2-score`, `s4-noise`, `s3-lean`, `d2-calibrate`, `d3-held`, `d4-nearest`. Cells without a check run cleanly: `b1-cell`, `b2-cell`, `d1-labels`, `d5-cost`. `m1-real` was run as plain logic with the stand-in only. The full script ends with "All checks passed."

Wrong answers that used to pass, and now fail:

| Cell | Wrong answer | Message now |
|---|---|---|
| `s4-noise` | `rights[-1] - rights[0]` | "For the scores 33, 25, 30 the gap is 8, and you returned -3 ... not the last minus the first." |
| `s4-noise` | `abs(...) > 8` and `> 9` | "beyond_noise must ask order_noise() for the noise, not use a number typed in ..." The check swaps in a noise of 2 for one call. |
| `s2-score` | `item["label"] not in reply.lower()`, and `startswith` | "The reply 'feature' is not the label feat, but it is missing from your `wrong` list ..." |
| `s2-score` | a `read_label` that skips to the first valid label | "read_label returns the first word, whatever it is. For 'not a fix' that is 'not' ..." |
| `d4-nearest` | shared words divided by length | "Rank by the number of shared words and nothing else ..." |
| `d4-nearest` | ties broken by the alphabet, either way round | "Two examples that share the same number of words must stay in the pool's order ..." |

Messages that were unhelpful:

- `s2-score`, `got == item["label"]`: now "the test is the wrong way round", before the message about `reply`.
- `s1-build`, bare `label`: still a raw `string indices must be integers` from the reader's own print loop, before the check can run. The first hint now names that error and the tuple one. The starter's comment now shows the shape `{"role": ..., "content": ...}`.
- `s4-noise`, `abs(a - b)`: still a raw `unsupported operand type(s) for -: 'str' and 'str'`. The docstring in the starter now says that `a` and `b` are names and to compare `right(a)` with `right(b)`, and the second hint names the error.
- `s3-lean`, a list in place of a count: a new hint names `'int' and 'list'`.

Still passing, and correct: `sorted(rights)[-1] - sorted(rights)[0]`, `order_noise(ORDERS)`, `shared(e[0], text)`.

## Read-through as the reader

- Terms explained or linked at first use: prompt, few-shot, weights, token, zero-shot, held-out set, lean, variant, noise, reasoning model, tokenizer, context window, inference time, demonstration, pre-training data, classifier, vector search, plain text with no chat format. In-context learning was already linked and explained where it appears.
- "You chose what to say in this lesson" was wrong: the makers chose. Now "We chose".
- "because the format is one of the things the model copies" was not supported by any run. The reason given now is Google's advice and "one more thing you changed without meaning to".
- "it cannot tell that it never said them. That is the trick" is now "nothing in the request marks them as yours", with a pointer to experiment 2.
- Every id used exists: eleven glossary ids (`tokenizer`, `context-window` and `classifier` are newly linked), two wild cards, thirteen resources, three catch-up cards, all equal to `needs`. The three shared JSON files still parse.

## Files changed

`lessons/8-building/prompting-examples.md`, `code/8-building/prompting-examples.py`, `code/_lib/example_runs.py` (two comments only), `widgets/prompting-examples.js` (one string), `content/notes/8-building/prompting-examples.html`, `exams/8-building/prompting-examples.md` (rubrics 2, 4, 5, 6, 7, 8, 10, 12; no question changed), `content/glossary.json` (`in-context-learning`, `label-bias`), `content/wild.json` (the two cards of this lesson), `content/resources.json` (`gpt3-paper`, `honeycomb-hard-stuff-post`), and the claims sheet (Min et al. entry, the Honeycomb line under "Could not confirm", and a new section before the appendix).

## Declined or not done

- The builder's report file was not created: it was refused by a permission check, and I was told not to create it.
- The widget's flow was left as built. It still asks the order question, which is now the only place that question is asked.
- `node --check` was not run after the one-string change to the widget.
- `tools/check_lessons.py` was not run. Its two parsing helpers were imported by the scratch script.
- The exam was not taken.

## To check in the browser (part B), at 1280 and 390 px

Nothing in this list has been seen.

1. The page loads with ten sections and the part rail, and no console error.
2. `<shot-lab>`: it starts Python, scores the recording and shows right 15 of 40 for 0 examples. Buttons 0, 2, 4, 8 give 15, 25, 26, 25. With 8 the `chore` bar is 0. Its two note lines read correctly, the second ending "They are not in this box, and their numbers are not to be set against these."
3. Play's words match the screen: a button group for 0, 2, 4, 8; "right"; bars for what the model said; the player under the box.
4. The player: seven steps, two questions asked before their step is drawn, and no answer readable in the previous step's data. Its last question reveals 33.
5. `p-docs` accepts 9. `p-held` shows three choices and marks the second right. `b1-p` accepts 20 to 26. `b2-p` marks "About 15" right.
6. Each checked cell: the untouched starter shows the `____` message; the solution passes. Seven cells.
7. The `s4-noise` check in the page: `> 8` fails with the "number typed in" message. This relies on the check sharing its globals with the reader's code in the worker.
8. The raw errors in the page for `s1-build` with `label` and `s4-noise` with `abs(a - b)`: is the text the page shows the text the hints quote?
9. `s4-noise` and `s3-lean` need `s2-score`: is step 2's output printed again above their own, and does that confuse?
10. `d3-held`: two blocks, readable at 390 px.
11. `m1-real` with no key: "Model: stand-in", 0 of 20.
12. Both Break it boxes: the why opens only after the prediction and one run.
13. Catch-up cards open with this lesson's line. Popovers work for all eleven linked terms. The `label-bias` popover's link lands on "Measure the lean" in Go deeper.
14. The vendor table with its new row: the cell with `<example>` in backticks renders as text.
15. Both wild cards render; Honeycomb shows 2023; the second asks first.
16. The resource list shows thirteen entries.
17. The summary note: four small lines at the foot fit inside the picture at both widths, and "← not needed here" does not run into the line beside it.
18. The three hand notes in the core.
19. Dollar amounts stay text. The minus signs in "−10" show.
20. Time the core from Predict to the end of Break it.
