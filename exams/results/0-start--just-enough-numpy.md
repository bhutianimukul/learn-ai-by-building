# Exam result: Just enough NumPy

Run on 2026-12-25, after the walk-through. Learner: a small-model agent that read only the lesson and its seven catch-up cards. Grader: the orchestrator, against the rubric in `exams/0-start/just-enough-numpy.md`.

**Score: 12 right, 1 partly right, 0 wrong. Pass** (mark: 11 of 13, none wrong on 1, 3 and 10).

- **Question 1 (trace), partly right.** Every step and shape was correct except attention: the learner said only that attention "keeps the shape" and did not describe scoring every token against every other with `q @ k.T`. The lesson shows that line in "In real models", so this is an omission, not a gap. It made no claim about Claude's internals.
- Question 10 (how `g` is computed) was correctly answered "not taught".
- All by-hand values and memory sizes match the rubric.
