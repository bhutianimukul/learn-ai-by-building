# Claim and link check: 8-building/errors-and-retries

Stage 4, checked 2026-12-25. Quotations were read as page text in the preview browser.
SDK source read on `main`: anthropic-sdk-python 2.25.0 and openai-python 3.76.1 (from each `_version.py`).

## Must fix

### 1. Billing after a timeout IS documented by Anthropic

Evidence: https://support.claude.com/en/articles/8977456-how-do-i-pay-for-my-claude-api-usage (opened today, shows "Updated this week"):

> "You're billed only for successful API calls and completed tasks. Failed requests aren't charged."
> "Note: If your client disconnects or times out in the middle of a request that was on track to succeed, that request is still charged."

The article does not say how many tokens are billed, or whether generation stops. No equivalent OpenAI statement was found (web search of openai.com domains; only community forum posts).

Affected text and suggested wording:

- **Right now box.** Current: "Whether either vendor stops writing, or what it bills, when your client times out and hangs up: we found no statement. OpenAI says only "The server may still be processing the request." <claim-tag kind="not-public"></claim-tag>"
  Suggested: "Anthropic's billing help page: "Failed requests aren't charged", but "If your client disconnects or times out in the middle of a request that was on track to succeed, that request is still charged." <claim-tag kind="documented"></claim-tag> We found no billing statement from OpenAI for that case; its guide says a timeout "doesn't tell you whether the server finished processing the request." Neither says whether the server stops writing. <claim-tag kind="not-public"></claim-tag>" Add the article to Sources, front matter and resources.
- **Go deeper, "What a retry costs".** Current: "And a request you timed out on is the unknown one."
  Suggested: "And a request you timed out on is still charged at Anthropic if it was on track to succeed. We found no statement from OpenAI."
- **Go deeper table.** Current: "Each attempt that reaches the model is billed in tokens"
  Suggested: "An attempt can be billed even when you never see the reply". "Failed requests aren't charged" contradicts "each".
- **Idempotency, in full.** Current: "A model request is not, in two ways: each attempt is billed, and each can return a different reply." Also the interview answer "each attempt is billed".
  Suggested: "a repeat can be billed again, and can return a different reply."
- **Error map notes.** Current: ""In both cases, the API hasn't processed the request". We read that as: not billed. <claim-tag kind="inferred"></claim-tag> A 500 or a dropped connection gives no such promise."
  Suggested: "Anthropic's billing page says "Failed requests aren't charged". <claim-tag kind="documented"></claim-tag> A dropped connection is different: if the request was on track to succeed, it is still charged."
- **Intro.** "A failed attempt can still cost money." Suggested: "An attempt that fails at your end can still cost money."
- **Exam question 12 and its rubric.** This was meant to be the question the lesson cannot answer, and its rubric marks a documented answer as unavailable. New answer for Anthropic: charged, if on track to succeed; whether the server stopped writing is not stated. For an unanswerable part, ask how many output tokens were billed, or ask the same question about OpenAI.
- **Claims sheet** "Could not confirm" and "Not public" entries need the same correction (author's file).

The simulation's rule (the server writes and bills a timed-out request) now has support at Anthropic. The Predict reveal can stay.

### 2. "Anthropic's Python SDK refuses the Predict trap before it starts" is false

The Predict case has a 60 s client timeout and 6,000 tokens. The SDK check runs only when the call is not streaming, no `timeout` is passed, and the client timeout is the default. From `resources/messages/messages.py`:

> `if not stream and not is_given(timeout) and self._client.timeout == DEFAULT_TIMEOUT:`

The SDK page says the same: "Passing stream=True or overriding the timeout option at the client or request level disables this error." With a 60 s timeout nothing is refused, and 6,000 tokens is far below the threshold anyway.

Also wrong: "By our arithmetic the error starts at any `max_tokens` above 21,333." `_constants.py` has `MODEL_NONSTREAMING_TOKENS` with 8,192 for the Claude Opus 4 and 4.1 ids, and the check is `expected_time > default_time or (max_nonstreaming_tokens and max_tokens > max_nonstreaming_tokens)`.

Suggested: "Anthropic's Python SDK guards a related trap, only if you keep its default timeout. A non-streaming call that it expects to take more than about 10 minutes raises a `ValueError`. Setting your own timeout turns the check off, so it does not catch the Predict case. <claim-tag kind="documented"></claim-tag> Its source estimates the time from `max_tokens`: one hour for 128,000 tokens. By our arithmetic the error starts above 21,333, or lower for a few older models."

Source: https://github.com/anthropics/anthropic-sdk-python/blob/main/src/anthropic/resources/messages/messages.py

### 3. What's new candidate: wrong framing and wrong date

Current: date 2026-12-25, "OpenAI: model overload is a 503, not a 429".

The change is dated in https://developers.openai.com/api/docs/changelog under **Sep 2** (2026):

> "Updated API errors so applications can distinguish traffic that increases too quickly from temporary model overload. Traffic that increases too quickly can return a 429 error with the slow_down code. Temporary model overload returns a 503 error with the server_is_overloaded code."

The rate-limits guide says overload did not move from 429 for most endpoints:

> "On endpoints that previously returned `503` with the `slow_down` code for both conditions, rapid traffic increases now return `429` with `slow_down`. Model overload remains `503` but uses `server_is_overloaded`."

Only video requests moved overload from 429 to 503.

Suggested: date 2026-09-02 · title "OpenAI: traffic spikes and model overload now return different errors" · what: "A fast rise in traffic returns 429 `slow_down`; model overload returns 503 `server_is_overloaded`. On most endpoints both were 503 `slow_down` before." · why: "A handler that matched `slow_down` on a 503, or catches only `RateLimitError`, now misses a case." · source: the changelog. It is almost four months old; the orchestrator decides whether it is still news.

## Should fix

1. **402 is missing.** https://platform.claude.com/docs/en/api/errors lists "402 - billing_error: There's an issue with your billing or payment information." The error map row "A spend cap or an empty balance" and the stop pile omit it. Suggested Anthropic cell: add "A billing problem: 402 `billing_error`". The lesson's `classify` already returns "stop" for it.
2. **"Neither SDK retries for you here."** Anthropic documents this ("The SDK doesn't retry the request"). The OpenAI quote is advice to the caller ("don't automatically replay a request after consuming output"), not a statement about its SDK. Suggested: "Anthropic's SDK does not retry here, and OpenAI tells you not to replay output you have consumed."
3. **"So the ranking of jitters depends on the system. Jitter against no jitter does not."** The evidence is two simulations. Suggested: "So the ranking of jitters depends on the system. In both of these simulations, no jitter came last."
4. **"the server-side fix that a model's message endpoint does not offer you"** (and the Stripe resource's "what a model vendor's message endpoint does not offer you"). The evidence is that none was found documented. Suggested: "that we found documented for neither vendor's message endpoint".
5. **Interview answer: "They refill continuously, so a burst fails inside a legal minute."** Only Anthropic documents this. Nothing about refill was found in OpenAI's rate-limits guide. Suggested: "Anthropic's refill continuously, ...".
6. **Simulator link has moved.** https://github.com/awslabs/aws-arch-backoff-simulator now redirects to https://github.com/aws-samples/aws-arch-backoff-simulator. Update the front matter, `resources.json` (title "AWS Labs: ...") and the claims sheet.
7. **SDK versions are not given.** The dated box states source-code constants. Suggested addition: "Read on `main`: anthropic 2.25.0, openai 3.76.1." The quoted "Python 3.74.1" is OpenAI's guide's version; the two-minute cap is still in 3.76.1 (`MAX_RETRY_AFTER_DELAY = 2 * 60`).
8. **OpenAI idempotency can now be stated more firmly.** The full Markdown of the create-response reference (`.../resources/responses/methods/create.md`, about 697,000 characters), the expanded rendered page and `reference/overview.md` have zero matches for "idempot". Suggested table cell: "No idempotency key in the reference page or the API overview". Keep "we found none".
9. **Airbnb card.** "A model's first attempt at a file often did not pass the tests." The post does not say "often". Suggested: "Many files passed only after retries." Also "most simple files finished "by 10 attempts"" should read "of the simple-to-medium files it could migrate, most finished "by 10 attempts"".

## Could not open or check

- **Everything linked opened.** Redirects: Builders' Library to builder.aws.com (title and "Published Dec 5, 2019" match; author shows as "Marc"); Stripe to `/in/blog/idempotency`; the simulator as above.
- **Not confirmed:** whether either vendor's server stops generating after a disconnect; OpenAI billing for a timed-out request; that no SDK sends an idempotency header at run time (source reading only; nothing was run).
- **Internal links** to the four module 12 lessons and `8-building/testing-code-that-calls-a-model` have no lesson file yet (they are in `PLAN.md`). "is built in [Rate limits, timeouts and retries]" reads as if it exists.
- **Not checked:** simulation numbers and code (builder's stage); the three catch-up cards; OpenAI's full SDK retry policy in `_retry.py` (the lesson cites the guide for that cell).

## Checked and correct

- **Anthropic:** 409, 429, 500, 504, 529 meanings; "A 503 with `overloaded_error` counts as a 5xx"; SDK retries (2; 408, 409, 429, 500+; `x-should-retry`; `retry-after`; 0.5 to 8 s); stream errors; spend cap code and missing `retry-after`; ramp limit code; token bucket and token-counting quotes; Claude Haiku 5.5 Start row (4,000 / 2,000,000 / 400,000); timeouts (10 minutes; 5 minutes idle); long-request quotes; Go SDK quotes (said of create methods); refusal quotes; stream-recovery quotes.
- **SDK source:** 600 s and 5 s connect, 2 retries, 0.5 and 8.0, `jitter = 1 - 0.25 * random()` in both; idempotency key made per non-GET request and no header name set in either `_client.py`.
- **OpenAI:** 503 `server_is_overloaded`, `slow_down`, spend codes, `rate_limit_exceeded`, retry-count table, `retry-after-ms` first, the quoted retry, stream, deadline and stacking lines, Agents API `Idempotency-Key` and 24-hour window, `X-Client-Request-Id`.
- **AWS:** all quotes, the 2015 date and 2023 update, the three formulas in the simulator. The post does not pick full jitter over decorrelated ("less clear": full does less work, takes slightly more time), and the lesson does not claim it does. Builders' quotes, 243x and 0.1% are correct.
- **Stripe card:** every quote, author and date match. It is honest: 2017 (`as_of`), not an AI company, no measurement reported.
- **Airbnb card:** every quote, number, author and date match; see Should fix 9.
