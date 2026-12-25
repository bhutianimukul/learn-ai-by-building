# Exam result: Estimate cost and latency before building

Run on 2026-12-26. Learner: zero-knowledge learner, lesson only (with its three catch-up cards). Grader: a separate agent, against the exam's rubric.

**Score: 11 right, 1 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 1, 2 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | $0.01415, $8,490, and the small step ignored. |
| 2 | Right | 1.9 s, 11.9 s, and both changes. |
| 3 | Right | 3.6 times the average, 2.16 million against 2 million. |
| 4 | Right | The minute fits, the $500 monthly cap does not. |
| 5 | Right | 3,900 against 1,000, the mean, and why. The learner could not say when the ordinary conversation is right. |
| 6 | Right | 10 s, and checking or translating paragraph by paragraph. |
| 7 | Right | Order by swing, measure output tokens, all-high is a worst case. |
| 8 | Right | 24, 72, and requests waiting behind the pool. |
| 9 | Right | The speeds are assumptions, and how to measure them. |
| 10 | Right | A ceiling, not the value, and the shared cause, as the lesson then stated it. |
| 11 | Right | $0.04, $0.02, rounds and a limit on them. |
| 12 | Partly | Steps, sources, limits and what cannot be told, but no low, likely and high values and no totals. |

## Misses

- **12**: the question did not say that the learner may choose figures, so no totals were worked out. Leaving out the ranges was also the learner's slip.

## Changes

- Lesson, slow stages: "the sum of p95s is a safe ceiling for independent stages" was too strong. The lesson's own small test set breaks it. It now calls the sum a rough ceiling, gives the counterexample and drops "If the ceiling meets your target, stop". The sentence that said all three stages must be slow to reach the sum was also corrected.
- Lesson, Experiment 1: one sentence on what the typical question is good for (question 5).
- Rubric, question 10: matched to the corrected claim.
- Question 12: now asks the learner to choose figures, mark them as assumed, give ranges and work out the totals.

The reworded questions and the changed text have not been retaken.

## Outside claims checked

Opened on 2026-12-26 and confirmed: the two price points on both vendors' pages; the per-minute limits, monthly caps, short-interval and ramp limit wording; cached input against the limits at both vendors; the latency ranking and thinking setting on the models page; the quotes from OpenAI's latency guide and Google's workbook.
