# Exam result: RL basics 3: policy gradients

Run on 2026-12-26. Learner: zero-knowledge learner, lesson only. Graded against the rubric in `exams/6-post-training/policy-gradients.md`.

**Score: 10 right, 2 partly, 0 wrong, of 12. Pass** (mark: 10 of 12, none wrong on 2, 4 and 9).

1. Partly. The learner of this lesson was described correctly. What epsilon-greedy stores and how it explores were reported as not taught.
2. Right.
3. Right.
4. Right.
5. Right. The comparison with step 0.1 used other runs than the rubric's.
6. Right.
7. Right.
8. Right.
9. Right. The learner said the lesson cannot answer it and gave no number.
10. Right. The exact correction for old samples is not in the lesson, and the rubric does not ask for it.
11. Right.
12. Partly. The number of squares Q-learning updates from one win was reported as not taught.

## Changed after the exam

- "The idea": one sentence recalls what epsilon-greedy stored and how it explored.
- Step 3: each square has four moves, and one first win taught Q-learning one square only.
- Experiment 2: the result for step 0.1 is now stated beside the result for step 2.
- Trade-offs: the names actor and critic were cut. Section 13.5 of Sutton and Barto does not count REINFORCE with a baseline as actor-critic.
- Also checked against their sources, with no change: the abstracts of Williams and of Ahmadian and colleagues, InstructGPT's use of PPO, the book's condition for a baseline and its extra factor of gamma.
- The new wording was not retested with a learner.
