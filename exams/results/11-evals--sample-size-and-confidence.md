# Exam result: 11-evals/sample-size-and-confidence

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 12 right, 0 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 2, 6 and 9).

1. Try a truth: right
2. The perfect demo: right
3. By hand, in words: right
4. Which library call: right
5. Plan it: right
6. The dashboard race: right
7. The small set: right
8. Families again: right
9. The trap: right
10. What the data cannot say: right. The ranges came from "Just enough statistics", which the exam allows.
11. The gate: right
12. Cumulative trace: right

The learner marked 8, 9, 10 and 12 as unclear. None cost a point: the missing items (a minimum number of families, a paired comparison, a bar for "good enough") are either left to a later lesson or for the team to choose.

## Changed

- Exam rubric, question 7: a rounded figure now matches the sum beside it. No change to the lesson.

## Statistics checked

Recomputed and matching: the Wilson formula and its middle, the intervals quoted for 14 of 20, 24 of 100, 20 of 20, 19 of 20, 95 of 100, 190 of 200 and 160 of 200, exact coverage (63.9%, 92.5%, about 88%), and the sizes 323, 1,247 for each version (70% against 75%), 490 and 8,068. The reading of "95%" as a property of the method is sound.

## Outside claims checked at the source

Held: the NIST attribution to Wilson (1927) and the lower-limit advantage; Miller's bootstrap sentence, 969-question example and 1,000-question advice; the statsmodels default; `choices` drawing with replacement.

Partly checked: Brown, Cai and DasGupta. The university page refused the fetch. A second listing of the abstract confirms the criticism of the plain interval and the advice to use Wilson or Jeffreys for small n. The two quoted phrases "chaotic coverage properties" and "cannot be trusted" were not re-read word for word.

## Open

In experiment 2, "about 27 in 100" is the result of the lesson's simulation (1,000 runs, 26.6%). An exact calculation of the same rule gives about 24 in 100. The lesson's point holds. The number was left as the code prints it.
