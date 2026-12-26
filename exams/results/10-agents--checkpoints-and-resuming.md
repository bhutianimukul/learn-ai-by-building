# Exam result: Long-running 1: checkpoints and resuming

Run on 2026-12-26. Zero-knowledge learner, lesson only (plus three catch-up cards). Grader: a separate agent, against the exam's rubric.

**Score: 12 right, 0 partly, 0 wrong of 12. Pass** (mark: 10 of 12, none wrong on 2, 5 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | All three actions and the doubt in (b). It reported (a) and (c) as not taught. |
| 2 | Right | Moment by moment, and why more saves do not help. |
| 3 | Right | All three keys with the reason. |
| 4 | Right | Written over in place, temporary file and `os.replace`, atomic write. |
| 5 | Right | The lost reply, the new id, the safe order. |
| 6 | Right | Both gaps, both promises, one transaction on the side that pays. |
| 7 | Right | 14, 4 and moment 7. |
| 8 | Right | All three tools and the hole in the look-up. |
| 9 | Right | No rate and no sum given. |
| 10 | Right | Keys removed after 24 hours, a second payment, old facts and versions. |
| 11 | Right | The three durability modes and what is still needed. |
| 12 | Right | One refund, the key from the file, 5 model calls. It had to infer the order of the replies. |

## Changes

- "What runs on this page" now lists the five scripted replies in order.
- "The idea" now says that in the other two rows of the table no tool is waiting, so nothing in the shop is in doubt.
- The LangGraph advice about long pauses now links to its page.
- Go deeper was shortened: three repeated interview questions and two repeated rows of the bug table were removed, and some prose was tightened. No code cell changed.

The lesson is still about 7,060 words against a limit of 6,500. The rest of Go deeper is not plain repetition, and much of the count is the starter, solution and check code of the cells.

## Sources checked

The lesson had been checked only by its author. These outside claims were opened at the source and held: Stripe's key length, 24-hour removal and saved response; LangGraph's three durability modes; its note on tasks that did not finish; its advice to read state again after a long pause; the Agent SDK's notes on sessions; Temporal's retry and idempotency statements; the two quotes from Anthropic's research-system post.
