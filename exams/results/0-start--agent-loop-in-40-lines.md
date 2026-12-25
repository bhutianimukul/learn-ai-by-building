# Exam result: An agent in 40 lines

Run on 2026-12-25, after the walk-through. Learner: a small-model agent that read only the lesson, three catch-up cards and the lesson's two case-study cards. Grader: the orchestrator, against the rubric in `exams/0-start/agent-loop-in-40-lines.md`.

**Score: 13 of 13 right. Pass** (mark: 11 of 13, none wrong on 1, 2 and 13).

- The trace ("ask Opus to write code and run the tests") kept deciding and running apart, resent the whole list each turn, and named what the lesson does not teach.
- By hand: 5 calls, 9 and 10 messages, 1,500 tokens.
- The trap: no turn limit invented for Claude Code, and the wording of Anthropic's added prompt correctly called not public.
- The lesson was tested with the stand-in model only. The real-key path is untested.
