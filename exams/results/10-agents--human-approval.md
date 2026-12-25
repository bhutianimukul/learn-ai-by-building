# Exam result: Human approval

Run on 2026-12-26. Zero-knowledge learner, lesson only (plus the case card the page shows and three catch-up cards). Grader: a separate agent, against the exam's rubric.

**Score: 11 right, 1 partly, 0 wrong of 12. Pass** (mark: 10 of 12, none wrong on 1, 3 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | 5000 runs, two separate texts, card drawn from the request. |
| 2 | Right | Runs without a question; test for the harmless tools. |
| 3 | Right | 3,000,000 ms, the refusal the model reads, clean-up before the card. |
| 4 | Right | The list as text, the process may end, one result per waiting request. The lesson did not say what `resume` does. |
| 5 | Right | Missing reason, turn limit, 3000, and what was not tested. |
| 6 | Right | Nothing runs, one message for all results, two results. |
| 7 | Partly | 40 and 2, 9 and 0, and the assumption. The pair for "always allow" (2 and 2) was only in the cell's output, not in the prose. |
| 8 | Right | Fingerprint does not help, one-step claim, not exactly once, idempotency key. |
| 9 | Right | No rate given, with the stand-in and its written slip as reasons. |
| 10 | Right | Match, refuse, ask again, optimistic locking. |
| 11 | Right | The four server duties, and why a chat message is not an approval. |
| 12 | Right | Both pauses, 300, 300, 3000, two risks. The opening question of the run was not shown in the prose. |

## Changes

- Step 3 now shows the question that starts the run and what `read_config` returns (300 now, 3000 before the deploy).
- Step 4 now says what the supplied `resume` does.
- Experiment 2 now states the third pair: 2 prompts, both wrong changes run.
- Case card: it said only read tools run without a check. The source also lets file edits inside the project run without the classifier. The card and the claims sheet were updated.

## Sources checked

The lesson had been checked only by its author. Five of its riskiest outside claims were opened at the source: the Claude Agent SDK callback and `defer`; its allow with changed input and deny message; OpenAI's rule that approval functions fail closed; OpenAI's server duties, exactly-once sentence and version marker; and the auto mode figures (93%, 0.4%, 17%) with how the classifier works. All held, apart from the omission in the case card above. The code was not run.
