# Claims sheet: 8-building/project-classification-at-scale

## Analysis plan, written 2026-12-26 before any model ran

Data: `code/_lib/tickets.py`. 270 messages that we wrote and labelled (one person). EXTRA, DEV and HELD hold 90 each, 15 per category, split by a seeded shuffle.

Jobs: `classify-dev-names`, `classify-dev-guide`, `classify-extra-guide`, `classify-held-names`, `classify-held-guide`. Prompts are not changed after the DEV replies are seen.

1. **Reading a reply.** `read_label`: the first word, if it is one of the six categories. Anything else counts as wrong and is reported as "unreadable". `read_pack` for ten in one request: a missing line counts as wrong.
2. **Choosing the prompt.** `names` or `guide`, whichever has more DEV messages right. A tie goes to `names`, which is shorter.
3. **Main result.** Accuracy, and precision and recall per category, on HELD. Both prompts and the packs are reported, whatever they show. The recall of `safety` is reported separately.
4. **Ten in one request.** The same 90 messages with `guide`, alone and packed. Report how many labels change, and in which direction.
5. **Small classifier.** Logistic regression on word counts, NumPy in the page. Its settings (steps, learning rate, penalty, single words or pairs) are chosen by five-fold cross-validation inside DEV + EXTRA only. Then one training on all 180 and one score on HELD. Also a curve with fewer training messages.
6. **Model as teacher.** The same classifier with the model's `guide` labels of DEV + EXTRA in place of ours. One score on HELD.
7. **Raw scores.** The first-step scores of the category words (lower case and capital) give the gap between the best two categories. A limit on this gap for "send to a person" is chosen on DEV and tested on HELD.
8. **10,000 messages.** No model labelled 10,000 messages. The lesson takes the HELD recall per category and a stated traffic mix, and computes the expected table. The batch, cache and retry code runs on 10,000 generated requests against a fake batch server; labels there come from a stand-in and are not used for quality.

### Added after DEV and EXTRA were read, before any HELD reply was opened

- DEV: `names` 29 of 90, `guide` 17 of 90 (85 of the 90 replies are safety), packs of ten 24 of 90. By rule 2 the chosen prompt is `names`.
- The `guide` replies nearly all say safety. So one step was added: **shift**. For each category take the higher of its two spellings' scores, subtract the average of that score over the 90 DEV messages (no label is used), and pick the highest. DEV: `guide` 17 -> 50, `names` 29 -> 42. The averages are frozen here and used on HELD. The final version is `guide` with the shift.
- Rule 6 as planned uses the raw `guide` labels, which are nearly all one word. Reported, and next to it the same classifier with the shifted labels.
- Rule 7: the gap is between the best two shifted scores of `guide`. The limit is the one that keeps the most DEV messages with at least 80 in 100 of the kept ones right.
- Classifier settings by five-fold cross-validation over DEV + EXTRA: words and pairs, penalty 0.03, 100 steps, learning rate 1 (75 of 180).

### Results (all in `code/8-building/project-classification-at-scale.py`)

HELD, of 90: names 25, guide 17, pack 22, names shifted 51, guide shifted 43, small classifier 42. The final version stays the guide with the shift, as chosen on DEV, although the shifted names did better on HELD. The lesson says so. Student of the raw guide 15, of the shifted guide 24. Gap limit: DEV 22 of 27, HELD 12 of 18. Every number of the plan is reported.

### Outside claims, opened 2026-12-26

| Claim | Quote | Source |
|---|---|---|
| Batch limit | "limited to either 100,000 Message requests or 256 MB in size" | platform.claude.com/docs/en/build-with-claude/batch-processing |
| custom_id | "Must be 1 to 64 characters and contain only alphanumeric characters, hyphens, and underscores" | same |
| Haiku 5.5 prices | $0.10 and $0.50 per MTok, batch $0.05 and $0.25, prompts up to 100,000 tokens | platform.claude.com/docs/en/about-claude/pricing |
| Bias and repair | "the bias of language models towards predicting certain answers, e.g., those that are placed near the end of the prompt"; "a content-free test input such as "N/A"" | arxiv.org/abs/2102.09690 (abstract) |

### Could not confirm

- Why the longer prompt scored lower. The lesson marks its idea as a guess.
- How any larger model would do. The lesson gives no number.
- The NumPy cell ran here only against a small replacement for NumPy (same operations, pure Python). CI runs the real one.

### Browser list

1. `<ticket-board>`: all four sorters, DEV disabled for the small classifier, a click on a cell and on a message, focus kept after a click, the slider with keys, 390 px (short headings), both themes.
2. Flow `one-word-habit`: narrow and wide, long messages are cut, negative bars, the two questions.
3. Step 4 loads NumPy and trains in the page.

HELD has 15 messages per category, so one message is 6.7 points of recall. The lesson must say so.
