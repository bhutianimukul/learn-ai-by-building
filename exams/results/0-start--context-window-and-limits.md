# Exam result: Context window and token limits

Run on 2026-12-25, after the walk-through. Learner: a small-model agent that read only the lesson, two catch-up cards and the lesson's two case-study cards, with no calculator. Grader: the orchestrator, against the rubric in `exams/0-start/context-window-and-limits.md`.

**Score: 13 of 13 right. Pass** (mark: 11 of 13, none wrong on 1, 2 and 11).

- The trace (a refactor that stops halfway through a function) told the output cap from the full window by stop reason and `usage`, and ruled out the rate limit with the reason.
- All by-hand values match: 1,800 free, 300 left after thinking, then 3,000; the bucket's 13 seconds and 300 tokens; about 3 requests a minute at 600,000 tokens each.
- The trap was refused: no number invented for thinking tokens, or for where accuracy drops on Claude Opus 5.6.
