# Exam result: Rate limits, timeouts and retry budgets

Run on 2026-12-26. Zero-knowledge learner, lesson only.

**Score: 10 right, 2 partly, 0 wrong, 0 not taught. Pass** (mark: 10 of 12, none wrong on 2, 6 and 10). The pass is exactly at the mark. The two fixes below were not re-examined.

| Q | Grade | Note |
|---|---|---|
| 1 | Partly | Rates and limits right. For (c), "A's requests are left with less": did not say that A has to wait or gets 429s. |
| 2 | Right | Organisation-wide count, 29 and 101 against 28 and 103, one shared limiter with two buckets. |
| 3 | Right | Big job never fits (12 jobs), idle and busy workers, emergency setting. |
| 4 | Right | 2 s, the added waits, tokens 0 and requests 1. |
| 5 | Right | 2 accepted, and the limiter's send times. |
| 6 | Right | 21 calls for nobody, same 79 answered, nothing gets faster. |
| 7 | Right | 7 s, stop before the call, send time left because clocks differ. |
| 8 | Right | 11,000, 30,000, nothing, and the cost when failures are common. |
| 9 | Right | Settling, 70 s against 17.5 s, the two vendors' statements. |
| 10 | Right | No share can be given; the vendor limits and the 500-token point. |
| 11 | Right | 14, refuse on arrival, half-full rule or batch API. |
| 12 | Partly | Waited out the `retry-after` and then stopped before writing, ending at about 6 s. The deadline forbids the wait, so the request ends at about 3 s. |

## Changes to the lesson

- Predict reveal (for question 1): added that the short-question feature then has to wait or is refused, although it sends few tokens.
- Step 4, last paragraph (for question 12): added that a retry is checked against the deadline before waiting out a `retry-after`, even when the budget allows it. The lesson had not said this for retries.

No change to the exam or rubric.

## Unclear notes with no change

| Item | Verdict |
|---|---|
| Question 5, the twentieth send time is worked out, not printed | The question does not require it, and the pattern given is correct. |
| Question 9, a measured cap 4 times too high against 20 times here | The question asks what the lesson measured. |
| Question 9, the vendors disagree | That is the answer the rubric asks for. |
| Question 10, not taught | Intended: the question tests that simulated numbers are not carried over. |
| Question 12, the budget's decision for one request | The question gives no traffic numbers. The deadline decides it either way. |

## Source check

The lesson had been checked only by its author, so five outside claims or groups of claims were opened again on 2026-12-26. All hold.

1. Anthropic's Start tier for Claude Haiku 5.5: 4,000 requests, 2,000,000 input and 400,000 output tokens a minute.
2. Anthropic's statements on organisation scope, shared rows, the token bucket, estimate then adjust, `max_tokens`, the ramp step and the response headers.
3. OpenAI's statements on scope, shared families, pacing across workers, the ramp rule of thumb, `slow_down`, reset headers and a high output limit.
4. Google SRE book, chapter 21: both retry budgets, 3X and 1.1x, the four levels of importance, and the throttling formula (read from the page's image).
5. Deadlines: the book's 30, 23 and 19 seconds and "a few hundred milliseconds" (chapter 22), and gRPC's reason for sending time left.

No code cell changed. Nothing was run; the lesson checker was not run after the edit.
