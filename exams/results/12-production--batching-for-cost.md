# Exam result: Save 3: batching

Date: 2026-12-26. Taken by a zero-knowledge learner, lesson only (with its catch-up card).

**Score: 12 right, 0 partly, 0 wrong. Pass** (mark: 10 of 12, none wrong on 2, 4 and 8).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | At most $4,500 (15%), the eval first, routing or caching for chat. |
| 2 | Right | 24 hours is the limit; 05:50; cancel, read, sort by id, run the rest live. |
| 3 | Right | Not readable; cancel and resend the rest; smaller batches and their price. |
| 4 | Right | All five actions and the billing of the four documented results. It said correctly that billing for a missing line is not taught. |
| 5 | Right | Joined by position, two requests pass about half the time, a stable key. |
| 6 | Right | Two batches (56,888 and 3,112), bytes decide, test `total + size`. |
| 7 | Right | $6.40 against $18.80, about 82%, a small batch and cached tokens first. |
| 8 | Right | Not idempotent, ledger row before sending, do not guess between two batches. |
| 9 | Right | No real timings; the waiting times are a simulation. |
| 10 | Right | Live, 8-hour window, 8-hour window, batch. |
| 11 | Right | Twelve batches in a row, stored up to 29 days, competes for the live rate limit. |
| 12 | Right | 03:10, ids, one live request first, ledger, fix list and live re-run, logs. It did not mention removing empty texts or a test with a batch that never ends. The rubric asks for most points. |

## Parts the learner called unclear

| Item | Verdict |
|---|---|
| 3c: share readable at 23:00 or after 1 hour | Not asked. No change. |
| 4e: billing for a request with no result line | The question asked for it, but the lesson and the rubric have no such fact. Question fixed. |
| 9: real service timings | Intended. This is what the question tests. |
| 12: margin for the shop, caching threshold, request bytes | Not a gap. The margin is the job's own choice, and the bytes have to be measured. |

## Changed

- Exam, question 4: billing is now asked for (a) to (d) only. The rubric is unchanged.
- Lesson and note: no change.

## Vendor claims checked

Opened 2026-12-26: Anthropic's batch processing, pricing and rate limits pages; OpenAI's Batch API, background mode, Flex processing and pricing pages and API changelog; Google's Gemini Batch API page. Every price, discount, size limit and time limit of the batch services in the lesson agrees with them.

Background completion windows: 30% below Standard for 2 hours, 40% below for 8 hours, public beta on supported models. The windows are targets. Flex is being wound down and new models launch without it. The API changelog dates the entry Nov 17 (2026).
