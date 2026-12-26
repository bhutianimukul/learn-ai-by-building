# Exam result: Assembling a GPT

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

**Score: 12 right, 0 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 1, 3 and 6).

| Question | Score | Note |
|---|---|---|
| 1. Trace | right | |
| 2. Rows for what? | right | |
| 3. Count | right | 4,800 |
| 4. Twice as wide | right | |
| 5. Missing information | right | attention, the only step that reads across rows |
| 6. Too good | right | |
| 7. Too long | right | |
| 8. It learns anyway | right | the leak through the mask, and the one-block test |
| 9. The first loss | right | |
| 10. The paper says 117M | right | |
| 11. Cost of the exit | right | |
| 12. Not in the lesson | right | says that the lesson cannot answer |

## What was changed

- Lesson, "In real models": the closing line of microgpt was called the end of its "first comment line". It is one line of the text at the top of the file, and the lesson now says so.

## Source check

Opened microgpt (the file and Karpathy's article), nanoGPT (`model.py` and the README), OpenAI's `gpt-2` (`model.py` and the README) and the GPT-2 paper. Confirmed: 117M in the paper's table and the README's note that the count was wrong; the scaling of residual weights by 1/√N; the table from the entrance used again at the exit; the last-row line in nanoGPT and its 124M and 1558M; microgpt's sizes, 4,192 numbers, RMSNorm and ReLU.
