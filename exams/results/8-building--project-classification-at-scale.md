# Exam result: Project: classification at scale

Run on 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly, 0 wrong, 0 not taught, of 12. Pass** (mark: 10 of 12, none wrong on 2, 4 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | Two requests; version, model and categories in the key. |
| 2 | Right | 60% and about 29%, each with its meaning for the queue. |
| 3 | Right | No version in the key, the new prompt never ran, and the repair. |
| 4 | Right | Far lower, recall carries over, compute with own traffic. It did not name the flagged share of non-fraud as a second number that carries over, though it kept each row's shares. |
| 5 | Right | All three parts. It did not say that no new request was needed, only no new prompt, labels or model. It noted that the question gave no split by category. |
| 6 | Right | Safety before, repair after, with the subtraction. |
| 7 | Right | Delivery wins too rarely; both repairs. |
| 8 | Right | -0.8, the weights go up, and the wrong direction without the minus. |
| 9 | Right | Gave no number, said why, and how to find out. "Not taught" is the intended answer here. |
| 10 | Right | 83%, 71 of 90, the new favourite word, its own test. |
| 11 | Right | Do not switch, chance, more messages, shifted guide for safety. |
| 12 | Right | 5,100 requests, the failures, unknown label quality, the scaled rows, 87 of 2,887, next steps. |

## What was changed

- Lesson: says that DEV, HELD and the training extras each hold 15 messages per category.
- Lesson: says when recall stays the same under other traffic.
- Lesson: "N/A" is called an input without content, not an empty input.
- Lesson: the batch limit now includes 256 MB. "Another model counts a little differently" lost "a little", which nothing supported.
- Exam, question and rubric 5: the question now states the 15 safety messages.
- Not changed for question 4: the lesson gives the method (scale each row), so no formula is needed.

## Outside claims checked against their sources

Claude Haiku 5.5 prices and the batch discount, the batch limit, `custom_id` rule and result order, the contextual calibration paper, and the Thumbtack paper's figures. All hold, with the two lesson edits above. One open point: the Thumbtack paper says in its main text that GPT-4o mini outperformed GPT-4o, and in its appendix that the two did not differ. The card reports the main text and is left as it is.
