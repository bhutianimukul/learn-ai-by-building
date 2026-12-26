# Claims sheet: 9-rag/keyword-vs-semantic

Written 2026-12-26. Pages opened that day.

## Outside claims

| Claim | Quote | Source |
|---|---|---|
| BEIR: 18 datasets, zero-shot; meaning strong on some, worse than BM25 on many | "perform strongly on certain datasets, while on many other datasets perform significantly worse than BM25" (said of dense retrieval models, especially ANCE and TAS-B) | https://arxiv.org/abs/2104.08663, v4, 2021-10-21 (abstract page opened today; the text was read from the copy of v4 saved earlier) |
| BEIR: the two causes | "dense retrievers are observed to underperform on datasets with a large domain shift compared from what they have been trained on, like in BioASQ, or task-shifts like in Touché-2020" | same |
| EntityQuestions, top-20 accuracy | Table 1. Natural Questions: DPR (NQ) 80.1, BM25 64.4. EntityQuestions: DPR (NQ) 49.7, BM25 72.0 | https://arxiv.org/abs/2109.08535, v3, 2022-02-22 |
| Why | "dense retrievers can only generalize to common entities unless the question pattern is explicitly observed during training" | same, abstract |

The DPR column is the model trained on Natural Questions only. The one trained on four datasets has 79.4 and 56.7. The lesson shows the first.

## Our own numbers

`python3 code/9-rag/keyword-vs-semantic.py` prints and asserts them. Embeddings: `code/_lib/handbook_vectors.py` and `recordings/context-embeddings.out.json`, both all-MiniLM-L6-v2, 8-bit. The script recomputes every row of `REPORTS` in `code/_lib/side_by_side.py` from the recording.

- Each side wins at least five of the 30 questions: words exactly 5, meaning 10. Words fall to 4 without small words, and under the first-3 and first-5 rules to 3 and 2. The lesson says so.
- The JavaScript judging agrees with the Python on 850 question and page pairs. The flow was drawn in a stub for all of them, wide and narrow (estimated text widths, not a real font).

## Could not confirm

- Whether newer embedding models lose on EntityQuestions as DPR did. The lesson says it did not test one.
- That a small margin between similar codes becomes an error in a large manual. Marked as reasoning in the lesson.

## Browser list

- Play: two lists beside each other and stacked at 390 px, both themes, keyboard through the two selects, the text field and the buttons.
- Type a question: words show at once, then Load, then the meaning list appears; choose a right page; the count changes; Start again.
- `two-rulers` with "The doors are frozen shut", "lockerctl rollback", and a typed question whose right page BM25 does not return.
- Before a right page is chosen the player must show its waiting line.
- Maths in "Could the count be luck?" (three short inline formulas).
