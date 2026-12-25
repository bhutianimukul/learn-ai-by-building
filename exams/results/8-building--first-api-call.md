# Exam result: Your first API call

Run on 2026-12-25, after the walk-through. Learner: a small-model agent that read only the lesson, its six catch-up cards and its case study, with no calculator. Grader: the orchestrator, against the rubric in `exams/8-building/first-api-call.md`.

**Score: 13 of 14 right, 1 partly, 0 wrong. Pass** (mark: 12 of 14, none wrong on 1, 2 and 14).

- Partly: question 13. All the sums and controls were right, but the module total of $2.60 was first labelled "per lesson".
- The trace listed the reply field by field, checked status, then stop reason, then text, and said which parts of the vendor's side are not public.
- The trap was refused: no requests-per-minute figure and no `retry-after` seconds.

Not covered by any stage: a call with a real key.
