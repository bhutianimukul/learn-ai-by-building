# Exam result: Compaction 3: the alternatives

Run on 2026-12-26. Zero-knowledge learner, lesson only (plus the catch-up cards the exam lists). Grader: a separate agent, against the exam's rubric.

**Score: 11 right, 1 partly, 0 wrong of 12. Pass** (mark: 10 of 12, none wrong on 1, 2 and 5).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | Summary, clear, helpers, notes, each with a reason. |
| 2 | Right | None of the four; save the whole result when it arrives. |
| 3 | Right | Keep the result block and its id, replace only the text. |
| 4 | Right | Healthy jobs leave no line, repeated reads, record what is done. |
| 5 | Right | All sizes, job 5 and job 12. It found "no longer enough" unclear. |
| 6 | Right | The agent's own words stay; clear, test at 60%, summarise the original list. |
| 7 | Right | 35 calls in a row, and the log read again. |
| 8 | Right | With a cache all ways cost about the same. |
| 9 | Partly | No warning, test, exclude tools. It did not say to instruct Claude to save after each step, which the lesson did not say. |
| 10 | Right | About 92 jobs, an estimate; the notes must leave the list. |
| 11 | Right | Model and number of tasks missing; a vendor's claim. |
| 12 | Right | The table cannot say; what to measure. |

## Changes

- Lesson: the warning near the clearing threshold is now tied to the memory tool, as the docs place it.
- Lesson: without the warning, ask in your own prompt for a note after each step.
- Question 5 now asks at which job the list is still over 1,000 right after clearing.
- Rubric of question 9 now names the two needed parts.

## Sources checked

The lesson had been checked only by its author. Five groups of outside claims were opened at the source on 2026-12-26: the context editing page (compaction first, defaults, beta, the warning, `exclude_tools`, the full history, use with the memory tool); the memory tool page (the added instruction, memory with compaction); the engineering post (helpers' summaries, which way for which task); and the launch post (29%, 39%, 84%, no model or number of tasks given for them). All held. The last part of the context editing page was not read.
