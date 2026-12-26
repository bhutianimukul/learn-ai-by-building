# Exam result: An MLP language model

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

**Score: 12 right, 0 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 2, 4 and 9).

| Question | Score | Note |
|---|---|---|
| 1. By hand | right | four pairs |
| 2. Never seen | right | shared rows and weights |
| 3. Counting numbers | right | 540, then 40 more |
| 4. One step | right | dot and n move; blame p − y; contrast wording was unclear |
| 5. No tanh | right | 1.925, "and" rule, 92% against 39% |
| 6. Sorted letters | right | |
| 7. Slope test | right | |
| 8. Reporting | right | |
| 9. The trap | right | says the lesson gives no number; did not say how to find out, which the question had not asked |
| 10. Not the same number | right | |
| 11. Mixing | right | |
| 12. Cumulative trace | right | sizes, blame and row updates; the lesson did not say how a name is written |

## Changed

- Lesson, step 3: `move` now says that each weight moves against its slope.
- Lesson, step 4: one paragraph on how `net_name` writes a name.
- Exam, question 4: the contrast with a never-trained table is reworded. Rubric unchanged.
- Exam, question 9: now also asks how you would find out, which the rubric already listed. Rubric unchanged.

## Outside claims checked against their sources

The 24% perplexity difference on Brown, 5 passes in over 3 weeks on 40 CPUs, mixing always helps, the 16,383-word vocabulary, and the numbers in the makemore notebook (11,897 numbers, 2.126 and 2.170). All hold.
