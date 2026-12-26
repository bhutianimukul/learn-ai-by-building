# Exam result: LangGraph 4: tracing with LangSmith

## Round 2

Date: 2026-12-26. A new zero-knowledge learner, lesson only, after the repairs below. The first round failed.

**Score: 10 right, 2 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 4 and 9).

1. Right.
2. Right.
3. Right.
4. Right.
5. Right.
6. Right. The learner noted that the lesson lists the situations differently in two places.
7. Right.
8. Right.
9. Right: no number and no page, because LangSmith was not run.
10. Right.
11. Partly. The ways, the two fields and the 14 days were right. The list of what goes by default named only inputs and outputs, without what they contain.
12. Partly. Runs, times, error, wait and what the customer saw were right; the parent of the `tools` node was missing. The lesson shows it: a slip.

### Changed after round 2 (not re-examined)

- Lesson: the section on what leaves your building now says in one sentence what goes to the vendor by default.
- Lesson: the interview answer on lost context now also names `asyncio` before Python 3.11.

## Round 1

Date: 2026-12-26. Learner: zero-knowledge learner, lesson only.

**Score: 9 right, 3 partly, 0 wrong. Fail** (mark: 10 of 12, none wrong on 2, 4 and 9).

1. Right.
2. Right.
3. Right.
4. Right.
5. Partly. The retry, the unmarked attempt and the fix were right; where the time went was missing. The question did not ask for it.
6. Right.
7. Partly. Id, parent and depth were right. The lesson did not say that the root's id is the trace id, what unit the times have, or that the prefix search needs the dot.
8. Right.
9. Right: no number and no page, because LangSmith was not run.
10. Right.
11. Right.
12. Partly. Runs, parents, error and wait were right; what the customer saw was incomplete. The lesson did not say it.

### Changed after round 1

- Lesson: the root's id is the trace id, times are in ms, and the prefix for a search ends with a dot.
- Lesson: the customer saw only a slow answer, the refund of 60 euros went through and no error was shown.
- Lesson: "self time" is now also called own time where it first appears.
- Exam: question 5 now asks where the time of the failed attempt appears. Rubric unchanged.

## Sources checked

Five outside claims were opened at their sources and hold: plan prices and trace retention; the thread metadata on all runs; thread pools and `asyncio` before 3.11 breaking the nesting, with the two remedies; the settings and hiding of inputs and outputs, with background sending; the environment variables, wrapping of other libraries and the sampling rate.
