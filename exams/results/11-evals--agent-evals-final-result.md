# Exam result: Agents 1: the final result

Run on 2026-12-26. Zero-knowledge learner, lesson only (with its catch-up cards and the case-study card).

**Score: 12 right, 0 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 1, 5 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | Compare the state with the goal; meeting not moved, or an extra change. |
| 2 | Right | All three lines. The learner found the starting status unclear. |
| 3 | Right | Both halves, with counts and with sets. |
| 4 | Right | Empty list, the do-nothing agent, "30 days". |
| 5 | Right | Shared world, both wrong verdicts, fresh copy per trial. |
| 6 | Right | 4 passed, 2 right, 120 and 95 euros. |
| 7 | Right | Ids and row order; drop and sort; dropping the amount goes too far. |
| 8 | Right | Replay on a fresh copy, hash, same calls not required. |
| 9 | Right | No number: the runs are scripted and no model was run. The learner found the question unclear, but it is a trap question by design. |
| 10 | Right | Broken task first; run the reference solution. |
| 11 | Right | Expected refusal, cabin upgrade first, goal too narrow. |
| 12 | Right | World, three tasks, both-way comparison, facts, two first runs. One slip: it said the do-nothing agent should pass the no-change task, although that task requires a fact, so it should pass none. The learner found the question unclear. |

## Misses

None.

## Changes

- Exam, question 2: states both starting statuses.
- Exam, question 12: says that the lesson's method is to be applied to a system it does not cover.
- Exam, rubric 8 and 12: removed two expectations the lesson does not teach ("one reference trajectory", "checked by shape").
- Lesson, "How τ-bench scores today": added that in the airline, retail and telecom tasks the agent does not have to make the reference calls.

The reworded questions have not been retaken.

## Source check

Only the author had checked the lesson's claims. The sources of the five riskiest outside claims were opened and confirm them: the τ-bench scoring parts and default judge; the unused tool-call list and the do-nothing example; the τ-bench task check (more than 40 trials, 4 of 40 failures); the Anthropic quotes on 0% and on git history; the flight-upgrade story. The SWE-bench pass rule was also confirmed.
