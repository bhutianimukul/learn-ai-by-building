# Exam result: 10-agents/capstone-coding-agent

Date: 2026-12-26
Reader: zero-knowledge learner, lesson only

Score: 11 right, 1 partly, 0 wrong. Pass (mark: 10 of 12, none wrong on 2, 4 and 11).

1. The same counts: right
2. Two places: right
3. A clever path: right (applied from the lesson's path example)
4. What to keep: right
5. Round and round: right
6. The proud message: right
7. Missing, not failing: right
8. The special case: right
9. One good run: right
10. Two thousand lines: right
11. The numbers for the board: right (no rate or score given for the agent)
12. Trace: partly (both totals and the edit taken back were there; calls 1 to 4 and 10 to 11 were only in the widget)

## Changed

- Lesson, step 3: the 11 calls are now listed in the text. The old sentence pointed at calls 5 to 9 for a story that starts with the edit at call 4.
- Lesson, real-model section: one sentence on how to get a share of fixed bugs (your own past bugs, both lists), which rubric 11 asks for.
- Exam: no change.
- The page already says that the model is a scripted stand-in and that nothing was run on SWE-bench.

The call list was checked by reading the stand-in's rules. No code was run.

## Outside claims checked at the source

- Anthropic's SWE-bench post: the small agent, the edit rule, absolute paths, hidden tests, date. Held.
- SWE-bench paper: patch applied and tests run, at least one fail-to-pass test, median of 51 other tests. Held.
- SWE-bench abstract: 2,294 problems, 12 repositories, 1.96% with Claude 2. Held.
- How Claude Code works: what a summary keeps, the stop after repeated compaction, the three phases. Held.
- Prices of both models in the optional cell. Held.
