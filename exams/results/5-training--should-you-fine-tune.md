# Exam result: Should you fine-tune at all?

Run on 2026-12-26. Zero-knowledge learner, lesson only (with its two catch-up cards and its case-study card). Graded against the rubric in `exams/5-training/should-you-fine-tune.md`.

**Score: 10 right, 2 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 1, 4 and 9).

1. Sort them: right.
2. The manual: right.
3. Payback: partly. 6 months was right. The learner compared it with 12, not with the 5 months until the base model is replaced. The lesson did not say what the 12 stands for.
4. Too good: right.
5. Read the job: right.
6. Upper limit: right.
7. Quality pays: right.
8. More rows: right.
9. The trap: right. No score was made up.
10. Icelandic: right. The learner had to infer that the 83 belongs to the tuned GPT-4.
11. A year later: right. The test set was left out of the first list and named in the next sentence.
12. Whole trace: partly. The order, the examples repair and the 40 rows were right. It did not say that at 500 texts a month the bill cannot justify tuning. The question did not ask about the bill clearly.

## Changed after the exam

- Lesson: says that 12 (`BASE_LIFE`) is the number of months the base model is expected to last, and to use a smaller number if it will go sooner.
- Lesson: the retrieval score of 83 is now tied to the tuned GPT-4.
- Lesson: the release list under "In production" now includes the test set, as the bug table already did.
- Exam, question 12: asks what the team does at each step and whether the bill could justify tuning. The rubric is unchanged.

## Source check

Five outside claims were checked against their pages on 2026-12-26: the Icelandic scores and the retrieval drop (OpenAI guide), the fine-tuning shutdown (OpenAI deprecations), the two study quotes (abstracts only), and the comment and figure from Chip Huyen's chapter summaries. All five hold.

The changed text was not put to a learner again.
