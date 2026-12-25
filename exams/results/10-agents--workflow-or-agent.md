# Exam result: When a plain workflow beats an agent

2026-12-26, zero-knowledge learner, lesson only.

**Score: 11 right, 1 partly right, 0 wrong. Passed** (mark: 10 of 12, none wrong on 2, 5 and 9).

1. Name it: right.
2. Ten steps: right.
3. Two order numbers: right.
4. Three results: right.
5. Yesterday 38, today 33: right.
6. Who won?: right.
7. New traffic: right.
8. Price of a mistake: right. One slip: it said 2 extra mistakes, and the figure is 1.45. The lesson did not print the totals at $5 and $40.
9. The trap: right.
10. Right every time: partly. It did not explain the gap by the number of decisions that must all be right. The lesson gave no explanation.
11. Misread, no harm: right.
12. Cumulative trace: right. It could not tell where the sender's email comes from, which the lesson did not say.

## Changed in the lesson

- Said that every message comes with the sender's email address.
- Stated the two limits of the refund policy (90 and 30 days).
- Added the totals at $5 and $40 and the 1.45 extra mistakes behind the tipping point.
- Explained why the agent is right in all 8 tries on fewer messages.

The exam is unchanged and has not been run again after these changes.

## Outside claims checked against their sources

All five held: Anthropic's definitions and advice on workflows and agents, including the gate; the token multiples; the pass^k example and quote; the τ-bench figures; the Claude Haiku 5.5 prices.

## Open

In step 1, a wrong first gap such as `len(ids) > 1` raises a bare `IndexError` in the cell's own print loop. The check does not run after an error, so an assert in the check cannot replace that message.
