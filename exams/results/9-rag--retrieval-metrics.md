# Exam result: Measuring 1: recall@k, MRR, nDCG

Date: 2026-12-26. Zero-knowledge learner, lesson only (plus the catch-up cards and the Dropbox card).

Score: 12 right, 0 partly, 0 wrong. Pass (10 of 12 needed, none wrong on 2, 5 and 9).

| Q | Result | Note |
|---|---|---|
| 1 | right | |
| 2 | right | |
| 3 | right | |
| 4 | right | |
| 5 | right | |
| 6 | right | |
| 7 | right | Applied the lesson's precision@3 ceiling to k = 5. |
| 8 | right | |
| 9 | right | Correctly said that it cannot be answered, and gave 27 of 30 only as a ceiling. This is intended. |
| 10 | right | |
| 11 | right | The link from clicks to experiment 2 is an inference, which the question asks for. |
| 12 | right | |

## Changed

Nothing in the lesson or the exam.

## Outside claims checked against their sources

- scikit-learn 1.10.0, `_ranking.py`: the gain is the label itself, the discount is 1 / log2(position + 1), and the ideal is built from all labels with the same k. This matches the lesson's `ndcg_at_k`. By default scikit-learn also averages tied scores. Compared by reading the source, not by running it.
- Manning and others, section 8.4: the 2^label − 1 gain and the sentence on precision at k. The Stanford server refused the connection, so a university-hosted copy of the 2009 online edition was read.
- BEIR: nDCG@10 and its reason, 18 datasets, and the TREC-COVID figures.
- Anthropic, Contextual Retrieval: 1 minus recall@20, 5.7% to 1.9%, and 20 pieces passed to the model.
- Dropbox: the quotes, the 1 to 5 scale, the error range 0 to 16, offline use and data without customer content.

All held.
