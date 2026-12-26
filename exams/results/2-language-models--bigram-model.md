# Exam result: A bigram model

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

**Score: 12 right, 0 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 2, 5 and 9).

| Question | Score | Note |
|---|---|---|
| 1. By hand | right | 8 examples, both rows, 1/3 |
| 2. One row | right | last letter only, Markov assumption |
| 3. Smoothing sum | right | 4/24, 1/24, row adds up to 6 with the old total |
| 4. Reading a loss | right | |
| 5. It will not stop | right | checks for the missing end mark first |
| 6. The rule | right | |
| 7. Which would you ship? | right | held-out loss and copying |
| 8. Two roads | right | |
| 9. The trap | right | says the lesson gives no such number |
| 10. The filter | right | |
| 11. Comparing | right | |
| 12. Cumulative trace | right | |

## What was changed

- Lesson, "How much to add": "a corpus with 1,446 words" now reads "1,446 different words". The source gives 1,446 as the vocabulary size, not the length of the corpus.
- Exam: no change.

## Source check

Opened the textbook chapter, the makemore README and the bigram notebook. Confirmed: the Markov assumption; add-one "does not perform well enough"; the `want to` figures (0.66 to 0.26) and their cause; the 32K names of 2018; 27 symbols, 228,146 examples and the last loss of 2.48.
