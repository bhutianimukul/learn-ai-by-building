# Exam result: 11-evals/repeated-runs

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 12 right, 0 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 2, 4 and 9).

1. Compute both: right
2. Pick the measure: right
3. From counts: right
4. Same average: right
5. Suspicious improvement: right
6. The green gate: right
7. Ten ticks: right
8. Spend the budget: right. The learner did not add that the colleague's error comes out too small, which the lesson does not say in those words.
9. The trap: right
10. Temperature: right
11. Read a paper: right
12. Cumulative trace: right

The learner marked 8, 9 and 12 as unclear. None cost a point. Question 8 asked for a table that the lesson does not have. Question 9 is a trap by design. Question 12 touches a launch threshold, which is for the team to choose.

## Changed

- Exam, question 8: "the lesson's table" is now "the lesson's numbers".
- Lesson, "Set the temperature to 0": the 60% and 40% figures are no longer presented as the paper's own example. They now follow from the rounding rule the paper states.
- Lesson, "more tasks, or more attempts?": "SE" is now explained.

## Outside claims checked at the source

- τ-bench: 61.2% per attempt on retail for gpt-4o function calling, named as the best model; pass^8 under 25%; the definition of pass^k; agent at temperature 0 and simulated user at 1; $0.38 and $0.23 per task. Held.
- τ-bench estimators described as unbiased. Held.
- Anthropic's guide: the clean start, the git history case, the 0% pass rate, "pass@k for tools where one success matters", the "opposite stories" sentence. Held.
- Miller: the advice against lowering the temperature, and the one-token true-or-false case. Held, with the correction above.
- Miller: two attempts leave two thirds of the variance, four leave half, the floor is one third. Held.
