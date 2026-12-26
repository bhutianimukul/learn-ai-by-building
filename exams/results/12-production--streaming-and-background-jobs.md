# Exam result: Ship 2: streaming and background jobs

Date: 2026-12-26
Zero-knowledge learner, lesson only.

Score: 12 right, 0 partly, 0 wrong, 0 not taught. **Pass** (mark: 10 of 12, none wrong on 3, 5 and 8).

| Q | Score | Note |
|---|---|---|
| 1 | right | All four choices and reasons |
| 2 | right | Blank line ends the event; JSON |
| 3 | right | Vendor's stream, `finally`, no refund guaranteed |
| 4 | right | Broken connection, 200 already sent, `error` is taken |
| 5 | right | 20, 50, 95. The question did not say that no steps are saved |
| 6 | right | One report, unique key, stored with the user |
| 7 | right | `BackgroundTasks` and leaving the queue at claim |
| 8 | right | Paid three times, no result, drawback of a long lease. "Error log" was unclear |
| 9 | right | `False`, decided by the `worker` column |
| 10 | right | 2,990 s against 50; running jobs per owner |
| 11 | right | No such number: the model is a stand-in that counts pieces |
| 12 | right | Full trace |

## Changes

- Lesson, Predict reveal: "At 60 the same happens to the second" now says the job is taken from the second worker.
- Lesson, Step 3: the new row's state, `queued`, is named.
- Lesson, after Step 4: B starts the job from the beginning.
- Lesson, "Which way for which work": a watched job's progress ends with a `done` event.
- Lesson and claims sheet: the Python SDK's 10-minute `ValueError` does not apply when you set your own `timeout`.
- Exam, question 5: the job saves no steps.
- Exam, question 8 and its rubric: asks whether any error is raised, in place of what the error log shows.

## Outside claims checked against their sources

FastAPI server-sent events, Celery early acknowledgement, the Anthropic Python SDK limit, OpenAI background mode, Amazon SQS visibility timeout. All hold, with the one SDK condition added above.
