# Exam result: LangGraph 2: checkpoints and time travel

Run on 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 12 right, 0 partly right, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 5 and 9).

1. Count: right (6, then 8; no old checkpoint changed).
2. Debugging session: right (the refund is paid again; the model may differ; test tools).
3. Four calls: right.
4. No effect: right.
5. Three keys: right.
6. Shared thread: right.
7. Correction: right.
8. Next morning: right. The learner noted that the lesson does not show how to copy state to a new thread.
9. Trap: right (no time and no slowdown given).
10. Storage: right (21, 5,050).
11. Deploy: right.
12. Trace: right (2/0/5, 3/60/7, 5/60 and 30/11; ends on the fork).

## Changed

- "Which branch": the lesson now says that it does not show how to copy the state.
- LangGraph code: added that the fork needs `rule: str` in the State, and a `model` that reads it. The State of the lesson before has no `rule`.
- "Changing the code": the docs also list renaming or removing a State key as risky. Added to the lesson and the claims sheet.

## Claims checked against sources

- Replay runs the nodes again; `update_state` does not roll back.
- A replay saves a `fork` checkpoint first (source of 1.3.6).
- Safe and unsafe graph changes (one gap, fixed above).
- The idempotency key built from durable state.
- Versions 1.3.6 and 3.2.0 with their dates, and `SqliteSaver.from_conn_string`.

LangGraph itself was not run, and the page says so. The stand-in script passes all its checks.
