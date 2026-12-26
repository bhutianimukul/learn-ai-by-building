# Exam result: System design: a support agent with tools

Run on 2026-12-26. Zero-knowledge learner, lesson only (plus three catch-up cards and one case card). Grader: a separate agent, against the exam's rubric.

**Score: 11 right, 1 partly, 0 wrong of 12. Pass** (mark: 10 of 12, none wrong on 2, 4 and 9).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | Four gates, `send_sms` among them. It could not tell whether sending counts as a change. |
| 2 | Right | Customer and amount go, and the limit of a fooled model. The `reason` argument was not taught. |
| 3 | Right | 675 chats, 32.5 hours, 44.75 hours. |
| 4 | Right | Friendly tests, hostile tests that end with nothing changed, the prompt is advice. |
| 5 | Right | The sum, the handover to a person, one transaction. |
| 6 | Right | $2,000 and two ways. The lesson did not say how many stopped days to allow. |
| 7 | Right | People who gave up count as contained. Measure solved. |
| 8 | Right | The log decides, and the model's line is marked. |
| 9 | Right | No number and no model given. |
| 10 | Right | 65.0 of 70 hours, 2,153 chats, what brings refunds in. |
| 11 | Right | "Not found", and both other modes. The modes and the customer's answer were thinly taught. |
| 12 | Partly | Tools, gates, handover, tests and rollout. No number for the daily limit or the worst day, and no cap per customer. |

## Changes

Lesson:

- Step 1 now says that sending counts as a change, so `send_ticket_again` is "check".
- "Play" now says what "Model decides", "Code checks" and "Person approves" mean.
- Step 2 now says what the customer is told after "not found".
- Step 3 now names the two other limits: $5,000 on the worst day, 70 wrong actions a month.
- The fuse exercise now says which `allowed` fits its data.

Exam:

- Question 2 no longer has a `reason` argument, which the lesson never discusses.
- Question 12 now says to choose your own numbers.

## Sources checked

The lesson had been checked only by its author. These outside claims were opened at the source and held: the two quotes and the warning from Anthropic's "Building effective agents"; τ-bench's two numbers; Nubank's three triggers and its trade-off; the case card's figures, quotes and three tools from the same paper; the two price pairs on the vendors' price pages.
