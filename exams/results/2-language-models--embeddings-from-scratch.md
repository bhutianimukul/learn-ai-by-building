# Embeddings and cosine similarity: exam result

Date: 2026-12-26
Learner: zero-knowledge learner, lesson only

**Score: 12 right, 0 partly, 0 wrong, 0 not taught. Pass** (pass mark 10 of 12, none wrong on 2, 4, 9).

| Q | Score | Note |
|---|---|---|
| 1 | right | 16,000; a column alone means nothing; look up takes the row. |
| 2 | right | Close, because of shared neighbours; 0.990 and 0.539. |
| 3 | right | All 6 examples. |
| 4 | right | 0 and 0.5, step −0.25, both new vectors, probability falls. |
| 5 | right | Hand example of step 2 exposes the wrong `c`. |
| 6 | right | 0.90 and 0.03, the reason, and the need for negative cases. |
| 7 | right | 0.984, same neighbours, what closeness means. |
| 8 | right | 0.388 and the safeguard. The repair was inferred from the lesson's rule, so the lesson now states it. |
| 9 | right | Claimed neither the analogy nor any English quality. |
| 10 | right | Count rows, 0.998; training gives shorter rows. |
| 11 | right | Three choices, the power 3/4, both chances, 5 against 50,000. |
| 12 | right | Two tables, both kinds of pair, ends in cosine. |

Questions called unclear: 1 and 9 are left as they are (the answer to 1 is in the lesson; 9 is a deliberate trap). 8 led to the lesson change below.

## Changes

- Lesson: added the repair after a model change (embed every document again).
- Lesson: the King and Queen result is now described as earlier work that the word2vec paper recalls, not as its authors' own finding in that paper.
- Lesson: "What training adds is size" now says "a smaller size".
- Exam rubric, question 9: same attribution correction. No change to what counts as right.

## Outside claims checked at the source

King and Queen (corrected, above); the training-time quote; the number of invented pairs, the power 3/4 and the frequent-word speedup; the GPT-2 table size; the nanoGPT line and 124M figure. All but the first hold.
