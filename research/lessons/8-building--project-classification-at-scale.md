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

HELD has 15 messages per category, so one message is 6.7 points of recall. The lesson must say so.
