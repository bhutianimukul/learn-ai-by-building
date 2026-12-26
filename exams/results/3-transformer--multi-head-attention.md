# Exam result: Multiple heads

Date: 2026-12-26

Reader: zero-knowledge learner, lesson only

**Score: 11 right, 1 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 1, 4 and 5).

| Question | Score | Note |
|---|---|---|
| 1. One is not enough | right | |
| 2. By hand | right | |
| 3. Shapes | right | |
| 4. The cut | right | |
| 5. Silent | right | noted that the leak test of the earlier lesson was not explained here |
| 6. Asking louder | right | noted that the question said "the result", while the lesson multiplies the query matrix |
| 7. More heads | right | |
| 8. Useless? | right | |
| 9. The picture | right | |
| 10. Head 5 | right | |
| 11. Trace | right | |
| 12. Beyond the lesson | partly | said that the lesson does not tell, but did not say where to look |

## What was changed

- Lesson, Experiment 1: says in one line what the leak test does.
- Lesson, "How many heads?": says where to find how many heads a model has, and how to find how many a task needs.
- Exam, question 6: the factor 10 applies to the sum of the query matrices.
- Exam, rubric 12: the 12 heads are BERT's, as in the lesson, not nanoGPT's.

## Outside claims checked

Confirmed against the sources: the paper's formula, its 8 heads of 64 numbers, its cost statement, the 0.9 BLEU and Table 3 figures; the BERT figures (86.8% and 94.3%, 12 layers of 12 heads, the "no-op" reading); the pruning result of Voita and others (38 of 48 encoder heads, 0.15 BLEU); the quote from Michel and others; the quoted lines of gpt.py and nanoGPT. No claim needed correcting.
