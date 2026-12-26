# Exam result: Residual connections and normalisation

Date: 2026-12-26
Learner: zero-knowledge learner, lesson only

**Score: 10 right, 2 partly, 0 wrong, out of 12. Pass** (mark: 10, and none wrong on questions 2, 4 and 8).

| # | Question | Result | Note |
|---|---|---|---|
| 1 | One step | Right | |
| 2 | By hand | Right | |
| 3 | Blame | Right | |
| 4 | Which piece is missing | Right | |
| 5 | Deeper is worse | Partly | Did not say that overfitting also means a worse loss on held-out data. The lesson does not say it either |
| 6 | The tidy-up | Right | Unsure of the name: the two lines read as norm then add, the lesson wrote "add, norm" |
| 7 | The final norm | Right | |
| 8 | The leak | Right | |
| 9 | RMSNorm | Right | |
| 10 | Counting | Right | |
| 11 | Fixed learning rate | Right | |
| 12 | Not in the lesson | Partly | Said it is not taught, but not where to look. The question did not ask |

## Changes

- Lesson, "Before or after": the repeated two-line block is now written as `norm, add, norm, add`, with why that is the post-norm chain.
- Exam, question 12: now asks where to look if the answer is not known. Rubric unchanged.

## Sources checked

Five outside claims were compared with their sources and hold: the ResNet paper on plain networks and vanishing gradients, the 2017 post-norm formula, GPT-2's placement and scaling of norms and weights, Xiong and others on warm-up, and the RMSNorm abstract. The nanoGPT and Llama 3 wiring also matches.

## Open

- Question 5: the rubric asks for held-out data, which the lesson does not mention. Neither was changed.
