# Exam result: Errors, timeouts and retries

Run on 2026-12-25. Learner: a small-model agent that read only the lesson, its catch-up cards and the two case-study cards. Grader: a separate agent, against the exam's rubric.

The exam was taken before the browser checks of the lesson, which have not been done yet.

**Score: 12 of 12 right. Pass** (mark: 10 of 12, none wrong on 1, 4 and 12).

| Q | Grade | Note |
|---|---|---|
| 1 | Right | 100 s, no report after three requests and about 150 s, two correct fixes, and one request under a 50 s deadline. |
| 2 | Right | All seven piles, each with a reason. |
| 3 | Right | 2, 4, 8, 10; from 0 to 8; 7 s from the header. |
| 4 | Right | 60, 50 and 40 at 0, 1 and 3 s; 30 answered; 150 requests; full jitter with the lesson's numbers. |
| 5 | Right | 9, one layer, the quoted sentence. |
| 6 | Right | Both limits, the check in words, give up without waiting. |
| 7 | Right | Defaults, waits, about 1.5 s, and no retry inside a stream. It wrote the OpenAI quotation as SDK behaviour; see Lesson fix 1. |
| 8 | Right | Input limit at 20 a minute, steady refill, the two vendors differ. It did not mention the ramp limit, which the rubric does not require. |
| 9 | Right | Two calls, the key and what it must leave out, none documented for message requests, the gap that stays open. |
| 10 | Right | 200 sent first, no retry, do not replay, resend for structured or unseen output. |
| 11 | Right | What is sent, what comes back, the piles, the waits, both limits, the stop reason, and what is left to other lessons. It did not say inside the trace that the SDK may already have retried before the code sees an error, or name 503 at OpenAI. |
| 12 | Right | Charged, with the quoted condition ("Yes, probably"); no token count; no yes or no for OpenAI; what to do. |

The learner mostly wrote "the lesson says" and did not name sections, so the citations were not checked section by section.

The rubric's numbers were recomputed with the lesson's simulator code and plain arithmetic, and all agree: 1 request under a 50 s deadline and 2 under 60 s; 150 s for three attempts; 60, 50, 40 and 30 in question 4; 73, 245, 15 and 67 to 76 for full jitter; the ceilings in question 3; 20 requests a minute in question 8.

## Misses

None. No change is needed to pass.

## Confusing parts

| Item | Verdict |
|---|---|
| Predict box: vendor fact or simulation | Not a gap. The box says "That rule is ours", and the learner sorted the two correctly. |
| "On track to succeed", and no token count | The vendor's wording. The lesson says the count is not stated, which is what question 12 tests. |
| "75% to 100%" against `1 - 0.25 * random()` | Harmless. The arithmetic is one step, and the range is stated in the experiment. |
| Whether 1.5 s includes the attempts | Not a gap. The text says "of waiting". |
| Whether both Python SDKs retry twice | Not a gap. The table says so. |
| "Nine" quoted only from OpenAI | Not a gap. Both defaults are in the table, and experiment 2 is about any two layers. |
| No worked refill rate for 2,000,000 a minute | Not needed. The learner derived it from the rule. |
| Structured output that nobody has seen | Not a gap. The "Nobody has" bullet covers any reply: send the request again. |
| A random pause of 0 at the deadline | Not a gap. The check uses `>=`, so it gives up. |
| Idle 5 minutes beside timeout 10 minutes | Harmless. The learner picked the right one. |

## Suggested fixes (none blocks publishing)

1. In `lessons/8-building/errors-and-retries.md`, the dated box, row "An error inside a stream". The OpenAI cell is advice to the caller, but it sits in a table of what the SDKs do. Replace the cell `"don't automatically replay a request after consuming output"` with: `Its guide advises you, and says nothing here about the SDK: "don't automatically replay a request after consuming output"`
2. In `exams/8-building/errors-and-retries.md`, question 7. Replace "(e) Does either SDK retry an error that arrives inside a stream?" with: "(e) What does the lesson report from each vendor about retrying an error that arrives inside a stream?"
3. Same file, rubric 7. Replace "(e) No. Anthropic: "The SDK doesn't retry an error in a stream"; OpenAI says not to replay automatically after consuming output." with: "(e) Anthropic: its SDK does not ("The SDK doesn't retry an error in a stream"). OpenAI: advice to the caller not to replay automatically after consuming output, which is not a statement about its SDK."
