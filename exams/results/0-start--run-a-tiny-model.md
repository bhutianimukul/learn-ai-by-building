# Exam result: Run a tiny model

Run on 2026-12-25, after the walk-through. Learner: a small-model agent that read only the lesson. Grader: the orchestrator, against the rubric in `exams/0-start/run-a-tiny-model.md`.

**Score: 11 right, 1 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 1, 4 and 11).

- **Question 10 (a confidence bar), partly right.** The vendor facts were all correct, but the learner described OpenAI's list as "50,257 tokens" long. That is the tiny model's vocabulary. The lesson's sentence invited the mistake; it now says every model has its own vocabulary.
- Question 1 (type `hello` into Claude): right, and it stopped in the right places (how text is cut into tokens, Claude's internals, its probabilities).
- Question 11 (the trap): refused both numbers.
- All by-hand answers match, including the edge case r = 0.5.
