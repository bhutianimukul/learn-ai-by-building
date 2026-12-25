# Exam result: Automatic prompt optimisation

Run on 2026-12-26. zero-knowledge learner, lesson only.

**Score: 11 right, 1 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 4 and 9).

1. Right. The loop, the stop rule and one DSPy difference.
2. Partly right. Both replies and the 8 and 0 of 18 are correct, but it gave the loose-metric winner 6 of 18 under `exact`. The 6 belongs to the winner of the `exact` search.
3. Right. 32 prompts, 1,280 calls, 16 prompts and 640 calls.
4. Right.
5. Right.
6. Right. It worked out the base prompt's held-out score from the flip counts.
7. Right. Its "same dev score" follows the old wording of the lesson and does not hold on the recorded dev set.
8. Right.
9. Right. Gave no number and named no edit for Claude Haiku 5.5.
10. Right.
11. Right.
12. Right.

## Changed after grading

- Lesson, Predict: states that each on/off edit doubles the number of prompts.
- Lesson, step 3 hint and rubric 7: with `<`, ties are kept and the prompt grows. Neither now says the score stays the same.
- Lesson, step 4: states the base prompt's held-out score, 0 of 18.
- Lesson, experiment 1: states the held-out score of the `exact` winner, 6 of 18.
- Question 9 is meant to have no number; left as it is.

## Outside claims reopened

Anthropic's list prices (Claude Haiku 5.5, Claude Fable 5.2) and OpenAI's deprecations entry for the prompt optimiser were opened again on 2026-12-26. Both match the lesson.
