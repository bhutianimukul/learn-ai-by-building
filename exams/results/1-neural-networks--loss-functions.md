# Exam result: Loss

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

**Score: 12 right, 0 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 2, 5 and 9).

| Q | Score | Note |
|---|---|---|
| 1 | right | Squared error, the mean, not a bug |
| 2 | right | All four losses; no winner without naming the loss |
| 3 | right | 6 and 4, then 42 and 4 |
| 4 | right | Changes of 0.018 and 2.3 |
| 5 | right | Flat slope, the two pushes, cross-entropy as the fix |
| 6 | right | 0.5, 0.05, and why the second misleads |
| 7 | right | Pinball at q = 0.9, 30 s, 10 of 11 |
| 8 | right | Label smoothing moves the lowest possible loss |
| 9 | right | Says the lesson does not tell; states nothing about the closed model |
| 10 | right | 12,008 and 10; the loss cannot tell a typo from a slow reply |
| 11 | right | Average of averages, 1.5 against 1.1 |
| 12 | right | Function, tokens, divisor and three checks. The learner could not say how scores become probabilities |

## Changed

- Lesson, "When the answer is a choice": added that the model gives a raw score for each token and softmax turns the scores into probabilities (from question 12).

## Outside claims checked against their sources

TRL SFT Trainer (assistant-only and completion-only behaviour and defaults), the Hugging Face gradient accumulation post, the Deep Learning book chapter 6, the nanoGPT loss line, and PyTorch `CrossEntropyLoss`. All five held.
