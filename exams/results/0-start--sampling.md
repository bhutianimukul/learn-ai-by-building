# Exam result: Sampling: temperature and top-p

Run on 2026-12-25, after the walk-through. Learner: a small-model agent that read only the lesson and one catch-up card, with no calculator. Grader: the orchestrator, against the rubric in `exams/0-start/sampling.md`.

**Score: 13 of 13 right. Pass** (mark: 11 of 13, none wrong on 1, 2, 3 and 12).

- All by-hand values match (0.73, 0.88, 0.62; 3 tokens and 0.50; 0.615 and 0.385; 2 tokens after both cuts, with the reason).
- The trace (the same request twice, two programs) named the random draw, the shared probability and the feedback of the picked token.
- The trap (why Anthropic removed the settings) was answered "not taught", and it noted that OpenAI's and Google's pages give no reason either.
- Small slip in question 5: right cause, fix and cost, but it also said the two fields together are rejected on the older API version for a reason the lesson gives for each field alone.
