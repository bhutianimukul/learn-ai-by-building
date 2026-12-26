# Exam result: Tokenizers in practice

Date: 2026-12-26
Learner: zero-knowledge learner, lesson only

**Score: 11 right, 1 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 2, 3 and 9).

| Q | Topic | Result | Note |
|---|---|---|---|
| 1 | Cut a number | right | |
| 2 | Review this code | right | Names `split_special_tokens=True` and encoding apart. The lesson does not show where the argument is passed. |
| 3 | Broken Hindi | right | |
| 4 | Support ticket | right | |
| 5 | Sum of parts | right | |
| 6 | Limit of three | right | |
| 7 | Positions | right | |
| 8 | Same file, other pattern | right | |
| 9 | Hosted API | right | Says correctly that the lesson does not settle it. |
| 10 | Smallest count | right | The reason for `[UNK]` is in the earlier lesson and is not needed for the answer. |
| 11 | Two start markers | right | |
| 12 | Cumulative trace | partly | Left out the rule that a prompt must not end in a space, which the lesson states. Learner slip. Stopping the stream at the model's marker is an exercise and is not required by the rubric. |

## Changes

None to the lesson or the exam. No miss came from an unclear or silent lesson or question.

## Source check

Five outside claims were checked against their sources and hold: tiktoken's default refusal and its two switches; the GPT-4o pattern and the `o200k_harmony` marker ids; the Transformers `split_special_tokens` default; the advice on `add_special_tokens=False`; the three library versions and release dates.
