# Exam result: Training against inference

Run on 2026-12-25, after the walk-through. Learner: a small-model agent that read only the lesson and two catch-up cards. Grader: the orchestrator, against the rubric in `exams/0-start/training-vs-inference.md`.

**Score: 13 of 13 right. Pass** (mark: 11 of 13, none wrong on 1, 3 and 12).

- The trace (your name in a chat) separated context, memory features, frozen weights and later training runs, and marked the lesson's own inference about memory as an inference.
- The data-use question kept the three vendors apart, with the exceptions, and said to read the page for the exact product and plan.
- The trap (Opus 5.6's training cost) was refused. Open-model figures were given only as scale.
- All sums match, including 37.5 days and the step-size overshoot.
