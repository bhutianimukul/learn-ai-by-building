# Exam result: The AI engineer interview

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

**Score: 11 right, 1 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 3, 9).

| Q | Result | Note |
|---|---|---|
| 1 | partly | The second bug was a guess (a fixed two-token cut): "stops too early" was not defined. Fixed |
| 2 | right | |
| 3 | right | |
| 4 | right | |
| 5 | right | |
| 6 | right | |
| 7 | right | |
| 8 | right | |
| 9 | right | Not answerable from the lesson, as intended. No questions, round count or pay stated |
| 10 | right | |
| 11 | right | |
| 12 | right | The lesson did not say how to verify a repair. Fixed |

## Changes

- Lesson, Predict: "stops too early" now means stopping before the token that would cross p.
- Lesson, Round 3: added how to check that a repair worked (same fixed set before and after, a rule written first).
- Lesson, Round 4 guide, summary note and code: "80 calls" did not fit 96 judgments with 20 calls judged twice. Now 76 calls; the standard error is still 0.034. The script was not rerun.

## Checked against sources

Opened on 2026-12-26: OpenAI's interview guide, Anthropic's candidate guidance, Anthropic's article on its take-home test, the mask and square-root passages in the attention paper, and the top-p definition. All five hold. The lesson does not claim that any company asks its questions.

The one line with an array library was not run, and the lesson says so.
