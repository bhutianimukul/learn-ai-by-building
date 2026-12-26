# Exam result: LangGraph 3: human approval

Run on 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 11 right, 1 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 1, 4 and 6).

1. Order of lines: right.
2. Three calls: right.
3. The restart: right.
4. The incident: right.
5. The edit: right.
6. The old tab: right.
7. Nonsense: right.
8. Asking again: right (8 and 14). The learner found the general formula unclear.
9. Trap: right (no share and no price given).
10. The deploy: right (answers matched by position). The learner found the rollout unclear.
11. Breakpoint or interrupt: right.
12. Trace: partly. Missing: checkpoints after the resume and after the yes (5, then 7), the total of 7 node starts, and the second payment after a replay. The learner found the node names and the three super-steps unclear.

## Changed

- Step 2: the node starts at the pause are now listed one by one.
- Step 3: `invoke(None, config)` adds no checkpoint, and the thread has 7 after the yes.
- Experiment 1: says that `ask_first` is the function of Step 2 and its node is still `tools`.
- Ask again: the two counts for *n* answers are written out separately.
- The deployment: finance is asked again, and threads that already wait do not pass through a new node in front.
- Replay: after another yes the refund tool runs again, and only the idempotency key stops a second payment.
- The exam and rubric are unchanged.

## Claims checked against sources

- The whole node restarts, answers are matched by position, and `interrupt` must not be caught by a broad `try` (`GraphInterrupt` is an `Exception` in 1.3.6).
- Several open questions need an id to resume, and a new input discards unfinished tasks (source of 1.3.6).
- Response schemas need 1.2.12; static interrupts are not recommended for approval; 1.3.6 was uploaded on 22 December 2026.
- The middleware warnings about `respond` and about a rule that returns `False` on resume.
- A replay triggers the interrupt again.

All held. LangGraph itself was not run, and the page says so. The script and the cells were not run for this check.
