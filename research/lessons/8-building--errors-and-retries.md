# Claims sheet: 8-building/errors-and-retries

Stage 1, written 2026-12-25. No model is used in this lesson and no key was used or looked for.

## How the sources were read

- **Read as full text (verbatim).** Anthropic's doc pages were fetched with the web fetch tool as Markdown (`.md` added to the address); for these the tool returned the page text itself, and the quotations below are copied from it: `api/errors`, `api/rate-limits`, `api/handle-errors`, `cli-sdks-libraries/sdks/python`.
- **Read in the preview browser (verbatim, by script, `document.body.innerText`).** The AWS post; the AWS simulator source; `anthropics/anthropic-sdk-python` `_base_client.py`, `_constants.py`, `_client.py`; `openai/openai-python` `_base_client.py`, `_constants.py`, `_client.py`; OpenAI `guides/error-codes.md`, `guides/rate-limits.md`, `guides/agents-api/sessions.md`, the API reference overview and the Responses create reference; Anthropic `build-with-claude/streaming.md`, `build-with-claude/refusals-and-fallback.md`, `api/messages/create.md`, `cli-sdks-libraries/sdks/go.md`; the AWS Builders' Library article; the Stripe post; the Airbnb post. For the long pages only the lines that matched a search were printed, so each quotation is exact but its neighbours were not all read.
- **Seen only as a model-written extract** (the fetch tool refused to print them verbatim): `openai-python` `README.md`. Its statements are used only where the OpenAI rate-limits guide or the source file says the same thing. The first fetch of the two SDK source files was also an extract; both were then read verbatim in the browser.

## The decisions, and how they were reached

- **No model, a simulated server.** The lesson is about the client. `code/_lib/fault_server.py` holds a virtual clock, a seeded generator (mulberry32, so Python and the widget agree), a pretend API that returns documented status codes, and `storm()`, many clients against a token bucket. Every number in the prose is printed by `code/8-building/errors-and-retries.py`, which asserts them.
- **The simulation's rules are ours and are labelled so**: 50 tokens a second; an error response is free; a 200 bills input plus written output; a request the client timed out on is written in full and billed (the worst case). Whether a real vendor stops generating or bills after a client disconnect was not found in either vendor's docs: listed under Could not confirm, and the lesson says "Not public".
- **Idempotency.** Neither vendor's message endpoint documents an idempotency key (see the table). The lesson says so, shows what the SDK source does, and puts the key on the reader's own job. Tool side effects stay in `8-building/tool-calling`, which already builds `run_once`.
- **What is left to module 12**, with links: fallback to another model, circuit breakers (`12-production/fallbacks-and-outages`), a gateway (`a-model-gateway`), spend budgets (`budgets-and-graceful-failure`), a client-side token-bucket limiter and retry budgets (`rate-limits-and-timeouts`).
- **Jitter ranking.** In our toy storm, equal jitter answers more clients than full jitter, the opposite of the AWS post's ranking. The models differ (theirs is optimistic concurrency on one row; ours is a capacity limit and a fixed number of attempts). The lesson reports ours as ours and claims only what both show: no jitter is worst.
- **Runs.** The storm was run for seeds 1 to 20 for each strategy before the prose was written. Nothing was tuned to make jitter look better: the defaults (100 clients, 20 a second, base 1 s, cap 8 s, 3 attempts, seed 1) were chosen first because the no-jitter case is checkable by hand.

## Claims and sources

### AWS, Exponential Backoff and Jitter

Source: https://aws.amazon.com/blogs/architecture/exponential-backoff-and-jitter/ · "by Marc Brooker on 04 MAR 2015" · update note dated May 2023.

| Claim in the lesson | Quote |
|---|---|
| Capped exponential backoff | "Capped exponential backoff means that clients multiply their backoff by a constant after each attempt, up to some maximum value." |
| Backoff alone leaves clusters | "It's obvious that the exponential backoff is working, in that the calls are happening less and less frequently. The problem also stands out: there are still clusters of calls. Instead of reducing the number of clients competing in every round, we've just introduced times when no client is competing." |
| Jitter | "The solution isn't to remove backoff. It's to add jitter." · "we want to spread out the spikes to an approximately constant rate" |
| Their result | "In the case with 100 contending clients, we've reduced our call count by more than half. We've also significantly improved the time to completion, when compared to un-jittered exponential backoff." |
| Their ranking | "The no-jitter exponential backoff approach is the clear loser." · "Of the jittered approaches, "Equal Jitter" is the loser. It does slightly more work than "Full Jitter", and takes much longer." · "The "Full Jitter" approach uses less work, but slightly more time." (than decorrelated) |
| It is a simulation of OCC | "For the graphs in this post, I used a small simulator to model the behavior of OCC on a network with delay" · "All of the graphs and numbers from this post were generated using a simple simulation of OCC behavior." |
| Standard approach | "The return on implementation complexity of using jittered backoff is huge, and it should be considered a standard approach for remote clients." |
| 2023 update | "Update (May 2023): After 8 years, this solution continues to serve as a pillar for how Amazon builds remote client libraries for resilient systems." |

The formulas are images in the post. They were read from the author's simulator, https://github.com/aws-samples/aws-arch-backoff-simulator (the old `awslabs` address redirects here) (`src/backoff_simulator.py`, raw file): `expo(n) = min(self.cap, pow(2, n)*self.base)`; full: `random.uniform(0, v)`; equal: `v/2 + random.uniform(0, v/2)`; decorrelated: `self.sleep = min(self.cap, random.uniform(self.base, self.sleep * 3))`. Our `delay()` uses the same three formulas, with the exponent counted from the first failure (`2 ** (failures - 1)`).

### AWS Builders' Library, Timeouts, retries, and backoff with jitter

Source: https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/ (redirects to builder.aws.com) · page shows "Published Dec 5, 2019". The author's name was not found in the page text by our search; the resource entry gives no author.

| Claim | Quote |
|---|---|
| Retries are selfish | "Retries are "selfish." In other words, when a client retries, it spends more of the server's time to get a higher chance of success." |
| Layers multiply | "Consider a system where the customer's call causes a five-deep stack of service calls." · "If each layer retries independently, the load on the database will increase 243x, making it unlikely to ever recover." · "our best practice is to retry at a single point in the stack." |
| Side effects | "A timeout or failure doesn't necessarily mean that side effects haven't happened." · "In general, our view is that APIs with side effects aren't safe to retry unless they provide idempotency." |
| Choosing a timeout | "we choose an acceptable rate of false timeouts (such as 0.1%)" · "Then, we look at the corresponding latency percentile on the downstream service (p99.9 in this example)." |
| Local retry limit | "We have found that we can mitigate this risk by limiting retries locally using a token bucket." (used only as a pointer to module 12) |

### Anthropic: errors, retries, timeouts

| Claim | Quote | Source |
|---|---|---|
| Status list | "429 - `rate_limit_error`: Your organization has hit a rate limit, reached its usage tier's monthly spend cap, or reached a spend limit on the Claude Code workspace." · "500 - `api_error`: An unexpected error has occurred internal to Anthropic's systems. Don't retry if the response's `x-should-retry` header is `false`" · "504 - `timeout_error`: The request timed out while processing." · "529 - `overloaded_error`: The API is temporarily overloaded." · "A 529 error can occur when the API experiences high traffic across all users." · "409 - `conflict_error` … Resolve the conflict, then retry the request." | https://platform.claude.com/docs/en/api/errors |
| 503 with overloaded | "A 503 with `overloaded_error` counts as a 5xx, not as a 529." | same |
| SDK retries | "By default, the SDK retries a failed request up to two times (three attempts in all)." · "**Whether the SDK retries:** If the response has an `x-should-retry` header (`true` or `false`), the SDK follows it. Otherwise, the SDK retries connection errors, timeouts, and the statuses 408, 409, 429, and 500 and above." · "**How long the SDK waits:** If the response has a `retry-after` header, the SDK waits as long as the header says. Otherwise, it uses exponential backoff from 0.5 to 8 seconds." · "Without the SDK, follow `x-should-retry` and `retry-after` in your own code and use backoff and a retry limit." | same, "Retries" |
| Stream errors are not retried | "When receiving a streaming response over server-sent events (SSE), an error can occur after the API returns a 200 response." · "The SDK doesn't retry an error in a stream." | same |
| Spend cap | "A tier spend-cap 429 has no `retry-after` header and keeps failing until access resumes" · "A spend-cap 429 keeps failing until access resumes, so limit your retries after a 429." · code `enforced_spend_limit_reached` | same |
| Long requests | "Consider using the streaming Messages API or Message Batches API for long-running requests, especially those over 10 minutes." · "Some networks might drop idle connections after a variable period of time, which can cause the request to fail or time out without receiving a response from Anthropic." | same, "Long requests" |
| `server_timeout` | "If a request can reach the server's time limit, you can enable Resumable Messages, which are in beta. A request that reaches the limit then ends in a 200 response with `stop_reason: "server_timeout"` instead of a `timeout_error`." | same |
| Errors arrive after SDK retries | "An error reaches your code after the SDK's own retries, if any, have failed" | https://platform.claude.com/docs/en/api/handle-errors |
| Error event in a stream | "After a stream starts, the API has already returned a 200, so it sends an error as an error event. The SDK doesn't retry the request." · "**The connection drops in mid-stream:** No error event arrives, and the connection branch in Catch errors by kind might not catch the error." | same |
| Timeouts, Python SDK | "By default, non-streaming requests time out after 10 minutes." · "Note that requests that time out are retried twice by default." · "By default, a stream that has started fails after 5 minutes with no data." | https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/python |
| The Predict trap, documented | "An expected request latency longer than the timeout for a non-streaming request will result in the client ending the connection and retrying without receiving a response." · "The SDK raises a `ValueError` if a non-streaming request is expected to take longer than approximately 10 minutes." | same, "Long requests" |
| Go SDK, create methods | "To avoid duplicate resources, the SDK retries some create methods, such as `client.Beta.Agents.New()`, in only two cases: The API returns a 429 Too Many Requests response. The SDK can't connect to the API, so it never sends the request. In both cases, the API hasn't processed the request, so a retry can't create a second resource." · "The API might have created the resource if a server error occurred or if the connection dropped or timed out after the SDK sent the request." · "Note that if a request is retried, the context timeout does not start over." | https://platform.claude.com/docs/en/cli-sdks-libraries/sdks/go |

**Anthropic Python SDK source** (`main` branch, read 2026-12-25; the claim check read `_version.py` as 2.25.0):

- `_constants.py`: `DEFAULT_TIMEOUT = httpx2.Timeout(timeout=10 * 60, connect=5.0)`, `DEFAULT_MAX_RETRIES = 2`, `DEFAULT_STREAM_IDLE_TIMEOUT = 300`, `INITIAL_RETRY_DELAY = 0.5`, `MAX_RETRY_DELAY = 8.0`.
- `_base_client.py`, `_calculate_retry_timeout`: `if retry_after is not None and retry_after > 0: return min(retry_after, 4_294_967.0)` · `sleep_seconds = min(INITIAL_RETRY_DELAY * pow(2.0, nb_retries), MAX_RETRY_DELAY)` · `# Apply some jitter, plus-or-minus half a second.` `jitter = 1 - 0.25 * random()` · `timeout = sleep_seconds * jitter`. (The comment and the code disagree; the lesson describes the code: a factor between 0.75 and 1.)
- `_should_retry`: `x-should-retry` first, then 408, 409, 429, `>= 500`.
- `_calculate_nonstreaming_timeout`: `maximum_time = 60 * 60`, `default_time = 60 * 10`, `expected_time = maximum_time * max_tokens / 128_000`, raises `ValueError("Streaming is required for operations that may take longer than 10 minutes. …")` when `expected_time > default_time`. **Our arithmetic:** that is `max_tokens` above 21,333 (600 × 128,000 ÷ 3,600 = 21,333.3), or above a per-model limit in `MODEL_NONSTREAMING_TOKENS` (8,192 for some older model ids, per the claim check). The check runs only under the condition in `resources/messages/messages.py`, read by us on 2026-12-25: `if not stream and not is_given(timeout) and self._client.timeout == DEFAULT_TIMEOUT:`. So a timeout you set yourself turns it off.
- Idempotency: `_idempotency_header: str | None`; `self._idempotency_header = None`; `**({idempotency_header: idempotency_key} if idempotency_header and idempotency_key else {})`; `def _idempotency_key(self) -> str: return f"stainless-python-retry-{uuid.uuid4()}"`; `if input_options.idempotency_key is None and input_options.method.lower() != "get": # ensure the idempotency key is reused between requests`. `_client.py` (47,995 characters) has no line containing "idempot". **Our reading (Inferred):** the SDK makes a key and reuses it across retries, and sends it only if a header name is configured, which this client does not do. We did not run the SDK to confirm that no such header is sent.

### OpenAI: errors, retries, timeouts

| Claim | Quote | Source |
|---|---|---|
| Overload is a 503 | "503 - Model temporarily overloaded … **Type:** `service_unavailable_error` **Code:** `server_is_overloaded` **Cause:** The model is temporarily overloaded. **Solution:** Stop retrying on `x-should-retry: false` or at the deadline or attempt limit. After the full delay, retry only requests safe to repeat." | https://developers.openai.com/api/docs/guides/error-codes |
| Overload steps | "Retry only if the request is safe to repeat. Stop if the API returns `x-should-retry: false` or the caller cancels. If an attempt may have succeeded, check your job record. Don't retry while the outcome is unknown." · "Use one retry loop with a deadline and an attempt limit for the job. Count the first send and all retries." · "Check `Retry-After-Ms` first. It gives the delay in milliseconds. If it's missing or invalid, `Retry-After` gives the wait in seconds or the earliest retry time as an HTTP date. If neither header gives a valid delay, use exponential backoff with jitter." | same |
| Slow down | "A `429` response with the `rate_limit_error` type and `slow_down` code indicates that your request rate increased faster than the service can safely handle. It can occur even when your traffic is within its requests-per-minute and tokens-per-minute limits." | same |
| 429 guidance | "If a `Retry-After` header is present, wait at least as long as it specifies before trying again. If it's missing, use exponential backoff with jitter and limit the number of retries." | same |
| Billing and quota 429s | "Retrying billing, spend, or quota errors won't restore API access." | same |
| Blocked requests | "If a policy or moderation check blocked the request, stop retries and cancel queued copies of the request." | same |
| Connection and timeout | "APIConnectionError … The SDK couldn't connect or lost the connection. … Check your connection and review any result you received. The server may already have accepted the request." · "APITimeoutError … The SDK timed out. … Retry only if the user still wants the result, time remains, and repeating the request is safe." · "Either error can occur after HTTP `200` while you read a stream. The server may still be processing the request." | same |
| After a stream | "Keep any completed result you received. Partial output alone doesn't confirm completion." · "Don't repeat work or replay output the user already received." | same |
| Video overload moved | "Video overload, for example, now returns `503` where it previously returned `429`." | same |
| How limits are counted | "Rate limits use metrics such as **RPM** (requests per minute), **RPD** (requests per day), **TPM** (tokens per minute), **TPD** (tokens per day), **IPM** (images per minute), and audio minutes per minute for some streaming audio models. Rate limits can be hit across any of the options depending on what occurs first." | https://developers.openai.com/api/docs/guides/rate-limits |
| SDK defaults | "The SDK increases the delay between attempts when it retries a request after a temporary error, such as a rate limit (HTTP `429`) or model overload (HTTP `503`). Two retries allow up to three attempts, including the original request. Each unsuccessful request can count toward your per-minute limit." · table: Python 2, TypeScript 2, Go 2, Java 2, Ruby 2, .NET 3 | same |
| SDKs differ on long waits | "For example, with `Retry-After: 90`, TypeScript 7.80.0 can retry in less than a second. Java 5.10.0 and Ruby 1.18.0 can retry after 8 seconds. By default, Python 3.74.1 and Go 4.15.0 return the error if the wait exceeds two minutes." | same |
| Stacking | "If your worker manages retries, disable SDK retries so the two layers don't multiply attempts. For example, three attempts in a worker with two SDK retries each can send nine requests." | same |
| Own retry rules | "Stop if the caller cancels, you reach the attempt limit, or you can't safely replay the request. Never replay a stream you've already started reading." · "Don't use `x-ratelimit-reset-*` to schedule a retry. These headers describe when limits reset." · "If the wait would reach or pass your deadline, return the error or defer the work. For example, if you have 10 seconds left and the server asks you to wait 90 seconds, don't retry early. A per-attempt timeout doesn't bound the whole operation." | same |
| Stream errors | "For streaming requests, these HTTP error responses apply before the stream starts. An error after streaming begins can arrive as a stream event; don't automatically replay a request after consuming output." | same |
| Output cap and limits | "An output limit that's too high can cause rate limit errors." | same |
| `Retry-After` is not a promise about billing errors | "`Retry-After` may be present on `429` responses caused by a temporary rate limit and `503` responses caused by temporary model overload. It does not mean that quota, billing, or other errors that require user action can be resolved by retrying." | same |

**OpenAI Python SDK source** (`main` branch, read 2026-12-25; 3.76.1 by the claim check):

- `_constants.py`: `DEFAULT_TIMEOUT = httpx2.Timeout(timeout=600, connect=5.0)`, `DEFAULT_MAX_RETRIES = 2`, `INITIAL_RETRY_DELAY = 0.5`, `MAX_RETRY_DELAY = 8.0`, `MAX_RETRY_AFTER_DELAY = 2 * 60`.
- `_base_client.py`, `_calculate_retry_timeout`: `# Honor server-directed delays up to two minutes.` `if retry_after is not None and math.isfinite(retry_after) and 0 < retry_after <= MAX_RETRY_AFTER_DELAY: return retry_after` · `sleep_seconds = min(INITIAL_RETRY_DELAY * pow(2.0, nb_retries), MAX_RETRY_DELAY)` · `# Reduce the calculated timeout by a random range between 0-25%` `jitter = 1 - 0.25 * random()`.
- Idempotency: the same pattern as Anthropic's (`self._idempotency_header = None`; key made and "reused between requests"); `_client.py` (70,657 characters) has no line containing "idempot".

**Our arithmetic from both SDKs' constants:** first retry waits 0.5 × (0.75 to 1) = 0.375 to 0.5 s; second retry waits 1.0 × (0.75 to 1) = 0.75 to 1.0 s; so with no `retry-after`, two default retries add at most 1.5 s of waiting.

### Rate limits

| Claim | Quote | Source |
|---|---|---|
| Three counters | "The rate limits for the Messages API are measured in requests per minute (RPM), input tokens per minute (ITPM), and output tokens per minute (OTPM) for each model class. If you exceed any of the rate limits, you get a 429 error describing which rate limit was exceeded. When the response has a `retry-after` header, wait that many seconds before retrying." | https://platform.claude.com/docs/en/api/rate-limits |
| Token bucket | "The API uses the token bucket algorithm to do rate limiting. This means that your capacity is continuously replenished up to your maximum limit, rather than being reset at fixed intervals." | same |
| Shorter intervals | "For instance, a rate of 60 requests per minute (RPM) might be enforced as 1 request per second. Short bursts of requests can exceed the limit and trigger rate limit errors." | same |
| Output counting | "OTPM limits apply in real time and count only the tokens that the model generates. Setting a higher `max_tokens` … value has no rate limit downside." | same |
| Input counting | "ITPM rate limits are estimated at the beginning of each request, and the estimate is adjusted during the request to reflect the actual number of input tokens used." · "**The API's default ITPM rate limits count only uncached input tokens.**" | same |
| Ramp limits | "A ramp limit caps how fast your organization's token usage on a model can grow. After a sharp increase in usage, requests can return a 429 error even while you're under your ITPM and OTPM rate limits. A burst of requests within a few seconds can also count as a sharp increase." · code `ramp_limit_exceeded` · "Start scheduled or bulk jobs at a low rate and spread requests evenly, rather than sending everything at once." | same |
| `retry-after` | "The number of seconds to wait until you can retry the request. Earlier retries might fail. Not every 429 carries it; the spend-cap 429 never does" | same, "Response headers" |
| Start tier row used as the example | Claude Haiku 5.5, Start tier: 4,000 RPM, 2,000,000 ITPM, 400,000 OTPM | same, "Limits by model and tier" |

### 200s that are not answers

| Claim | Quote | Source |
|---|---|---|
| Refusal | "A refusal ends the response before any output or partway through it. The HTTP status is still 200, so error handlers and automatic retries don't catch it." · "The same model usually declines the same request again." · "**Cost:** A refusal partway through is billed." · "**Rate limits:** A refused request counts against your rate limits, whether or not it's billed." · "**Count refusals separately:** Error rates don't include them." | https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback |
| Stream recovery | "For Claude 4.6 and later models, the same capture-and-resume strategy applies, but step 2 changes: instead of placing the partial response in an assistant message, add a user message that instructs the model to continue from where it left off." · "Tool use and thinking blocks cannot be partially recovered. You can resume streaming from the most recent text block." · "A stream with structured outputs or strict tools is the exception. If it's interrupted, don't continue from the partial output. Discard it and send the request again." · "during periods of high usage, you might receive an `overloaded_error`, which would normally correspond to an HTTP 529 in a non-streaming context" | https://platform.claude.com/docs/en/build-with-claude/streaming |

### Idempotency: what each vendor documents

| Claim | Evidence |
|---|---|
| Anthropic's Create a Message reference documents no idempotency key | `api/messages/create.md`, 164,011 characters of text, zero matches for "idempot". A site search for "idempotency key Messages API" returned no page about one. Other Anthropic pages do discuss it for other APIs (search snippets only, not opened: the Plugins API "no endpoint accepts an Idempotency-Key"; the routines trigger endpoint). Those are not used in the lesson |
| OpenAI's Responses create reference documents none that we could see | The rendered reference page (6,331 characters of visible text, collapsed sections not expanded) and the API overview (8,301 characters): zero matches. Listed under Could not confirm because the page was not fully expanded |
| OpenAI documents one for a neighbouring API | "Retrying session creation can create another session and run the initial input again. The API supports `Idempotency-Key` for messages in an existing session. For session creation, neither an explicit header nor `idempotencyKey` in the Node SDK guarantees a single session." · "Send the key in the `Idempotency-Key` header. Within the 24-hour replay window, retry with the same key, session ID, and message to recover the original outcome when available." · "Generate a new key for each distinct submission, even when the message text is identical." https://developers.openai.com/api/docs/guides/agents-api/sessions |
| `X-Client-Request-Id` is for looking a request up, not for removing duplicates | "In cases like timeouts or network issues when you can't get the X-Request-Id response header, you can share the X-Client-Request-Id value with the support team to look up whether OpenAI received the request and when." https://developers.openai.com/api/reference/overview . That it does not deduplicate is our reading: the page describes no such effect |

### In the wild

**Stripe** · https://stripe.com/blog/idempotency · "Designing robust and predictable APIs with idempotency" · 22 February 2017 · Brandur Leach · engineering blog.

- "In many others though, the success of the operation is ambiguous from the perspective of the client, and it doesn't know whether retrying the operation is safe."
- "When performing a request, a client generates a unique ID to identify just that operation and sends it up to the server along with the normal payload."
- "The Stripe API implements idempotency keys on mutating endpoints (i.e. anything under POST in our case) by allowing clients to pass a unique value in with the special Idempotency-Key header"
- "If the above Stripe request fails due to a network connection error, you can safely retry it with the same idempotency key, and the customer is charged only once."
- "This is known as the thundering herd problem." · "We can address thundering herd by adding some amount of random "jitter" to each client's wait time."
- "The Stripe Ruby library retries on failure automatically with an idempotency key using increasing backoff times and jitter."
- The post gives no measured result. The card says so. `as_of`: "described in 2017".

**Airbnb** · https://medium.com/airbnb-engineering/accelerating-large-scale-test-migration-with-llms-9565c208023b · "Accelerating large-scale test migration with LLMs" · Charles Covey-Brandt · 13 March 2025 · engineering blog.

- "updating nearly 3.5K React component test files from Enzyme to use React Testing Library (RTL)"
- "We'd originally estimated this would take 1.5 years of engineering time to do by hand, but — using a combination of frontier models and robust automation — we finished the entire migration in just 6 weeks."
- "we found the most effective route to improve outcomes was simply brute force: retry steps multiple times until they passed or we reached a limit."
- "We updated our steps to use dynamic prompts for each retry, giving the validation errors and the most recent version of the file to the LLM, and built a loop runner that ran each step up to a configurable number of attempts."
- "some finishing successfully after a few retries, and most by 10 attempts"
- "we successfully migrated 75% of our target files in just four hours"
- "After running this "sample, tune, sweep" loop for 4 days, we had pushed our completed files from 75% to 97% of the total files, and had just under 100 files remaining."
- "By this point, we had retried many of these long tail files anywhere between 50 to 100 times, and it seemed we were pushing into a ceiling of what we could fix via automation."
- "Rather than invest in more tuning, we opted to manually fix the remaining files"
- `as_of`: "used in 2025".

### Statements labelled Inferred or Not public in the lesson

- **Documented (Anthropic), after the claim check:** "You're billed only for successful API calls and completed tasks. Failed requests aren't charged." and "Note: If your client disconnects or times out in the middle of a request that was on track to succeed, that request is still charged." https://support.claude.com/en/articles/8977456-how-do-i-pay-for-my-claude-api-usage , read by us in the browser on 2026-12-25 (the page shows "Updated this week").
- **Inferred:** the two Python SDKs do not send an idempotency header on message requests (source reading above).
- **Not public:** how many tokens Anthropic charges for such a request; whether either vendor's server stops writing; any OpenAI billing statement for a request the client gave up on. OpenAI says only "The server may still be processing the request."
- **Ours:** every number from the simulation; the 21,333 `max_tokens` threshold; the 1.5 s total of default waits; the expected-attempts formula.

## What's new candidate

Not added (orchestrator's decision). Corrected after the claim check; the changelog entry was read by us in the browser on 2026-12-25, under the heading "Sep 2" in the 2026 part of the page:

> "Updated API errors so applications can distinguish traffic that increases too quickly from temporary model overload. Traffic that increases too quickly can return a 429 error with the slow_down code. Temporary model overload returns a 503 error with the server_is_overloaded code."

The rate-limits guide adds: "On endpoints that previously returned `503` with the `slow_down` code for both conditions, rapid traffic increases now return `429` with `slow_down`. Model overload remains `503` but uses `server_is_overloaded`."

```json
{"date": "2026-09-02",
 "title": "OpenAI: traffic spikes and model overload now return different errors",
 "what": "A fast rise in traffic returns 429 with the code slow_down. Model overload returns 503 with the code server_is_overloaded. On most endpoints both were a 503 with slow_down before.",
 "why": "A handler that matched slow_down on a 503, or that catches only rate limit errors for \"try again later\", now misses a case.",
 "solidity": "Shipped",
 "lessons": ["8-building/errors-and-retries"],
 "source": "https://developers.openai.com/api/docs/changelog"}
```

## Widget and flow spec

One file, `widgets/errors-and-retries.js`. It defines one custom element, `<retry-storm>`, and registers one flow, `one-client`. Everything computes from the reader's settings. Nothing is a recording. The heading line of the widget says: **"Simulated: pretend clients, a pretend server, a virtual clock. No request is sent anywhere."**

### The simulation (port of `storm()` in `code/_lib/fault_server.py`; the Python file is the reference)

Random numbers: mulberry32, one generator per run, seeded with the seed field.

```js
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
```

Test vectors: seed 1 gives `0.6270739405881613, 0.002735721180215478, 0.5274470399599522`; seed 42 gives `0.6011037519201636, 0.44829055899754167`. Assert these at load.

- State: `tokens = perSecond` (the bucket starts full and holds at most `perSecond`), `last = 0`.
- Events: a queue ordered by `(time, client)`, both ascending. Start with `(0, c, attempt 1)` for every client `c` from 0.
- For each event in order: `tokens = Math.min(perSecond, tokens + (t - last) * perSecond); last = t; accepted = t >= outage && tokens >= 1`. If accepted, `tokens -= 1`, count it, `doneAt = t`. Else if `attempt >= maxAttempts`, the client gives up. Else draw the wait **now** (one generator, draws in event order) and push `(t + wait, c, attempt + 1)`.
- Wait after `k` failed attempts, with `expo = Math.min(cap, base * 2 ** (k - 1))`: `none`: `expo`. `full`: `expo * u`. `equal`: `expo / 2 + (expo / 2) * u`. `sdk`: `expo * (1 - 0.25 * u)`. `decorrelated`: `Math.min(cap, base + (prev * 3 - base) * u)` where `prev` is that client's previous wait, or `base` before its first. `u` is one draw. Python's `uniform(low, high)` is `low + (high - low) * u`; keep that exact form so the floats agree.
- Tenths: `Math.floor(Math.round(t * 1000) / 100)`. `retryPeak` is the largest count in one tenth among events with `attempt >= 2`.

### `<retry-storm id="storm">` (Play)

Controls, all keyboard usable, each change recomputes at once:

| Control | Range | Starts at |
|---|---|---|
| Clients that fail together | 10 to 500 | 100 |
| Server takes, per second | 5 to 100 | 20 |
| Attempts each (the first try counts) | 1 to 8 | 3 |
| First wait, seconds (`base`) | 0.25 to 4, step 0.25 | 1 |
| Longest wait, seconds (`cap`) | 1 to 60 | 8 |
| Server is down for the first, seconds (`outage`) | 0 to 30 | 0 |
| Jitter | None · Full (0 to the ceiling) · Equal (half fixed, half random) · SDK style (75% to 100% of the ceiling) · Decorrelated | None |
| Seed | integer | 1 |

Output:

1. **A timeline**: x is virtual time in tenths of a second, from 0 to the last event (at least 4 s); each bar is the number of requests in that tenth, split into accepted (`--ok`) and refused (`--bad`). A thin line at `perSecond / 10` marks what the server can take in a tenth. Hovering or focusing a bar shows "1.0 s to 1.1 s: 80 requests, 20 answered". When "compare" is on (a checkbox, on by default), a second, dimmed timeline of the same settings with jitter None sits above it, on the same axes, labelled "the same clients, no jitter".
2. **Five numbers** in a row (stacked on a phone), each with the no-jitter value beside it when compare is on: answered, gave up, requests sent, last answer at (seconds, 1 decimal), busiest tenth of a second of retries.
3. Below: "Seed 1. Another seed gives another draw. Try three." and a **Next seed** button.

`el.value` is a JSON string of the settings (`{"clients":100,"perSecond":20,"maxAttempts":3,"base":1,"cap":8,"outage":0,"jitter":"none","seed":1}`), and the element fires `input` on every change. The first real change marks Play.

Expected for named inputs (from Python, the builder should confirm each):

| Settings (others at their start values) | answered | gave up | sent | last answer at | retry peak |
|---|---|---|---|---|---|
| start values (no jitter) | 60 | 40 | 240 | 3.0 | 80 |
| jitter full | 73 | 27 | 245 | 2.9104 | 15 |
| jitter sdk | 69 | 31 | 241 | 2.8816 | 33 |
| jitter equal | 79 | 21 | 241 | 2.9637 | 17 |
| jitter decorrelated | 100 | 0 | 201 | 9.34 | 7 |
| attempts 5, no jitter | 100 | 0 | 300 | 15.0 | 80 |
| attempts 5, full | 99 | 1 | 287 | 7.8011 | 15 |
| outage 5, attempts 5, no jitter | 40 | 60 | 480 | 15.0 | 100 |
| outage 5, attempts 5, full | 86 | 14 | 484 | 11.3127 | 18 |
| full, seed 2 | 72 | 28 | 247 | 2.8835 | 17 |
| clients 500, per second 50, attempts 4, full, seed 3 | 327 | 173 | 1694 | 6.5455 | 68 |
| clients 10 | 10 | 0 | 10 | 0.0 | 0 |

No jitter, start values, requests per tenth: tenth 0: 100, tenth 10: 80, tenth 30: 60, nothing else. Full jitter, seed 1, tenths 0 to 9: `105, 12, 11, 6, 14, 8, 8, 15, 8, 12`.

### Flow `one-client`

`<flow-player flow="one-client" input-from="#storm" title="One client, attempt by attempt">`

It follows **the client that was answered last**: among accepted events, the largest time, and on a tie the largest client number. If nobody was answered, follow client 0. It reads the settings from the storm's `value` and reruns the same simulation, recording for the followed client each attempt's time, the bucket's `tokens` just before the decision, and each wait with its `expo` and its draw `u`.

Layout (wide): a client box at one side, a server box at the other with a small gauge "tokens in the bucket", an arrow between them for the request and the reply, and under them a time axis with a mark per attempt. Narrow: client, arrow, server stacked, axis below.

Steps, per attempt `k` of the followed client:

1. "t = T s. Attempt k is sent." `data: {attempt: k, at: T}`.
2. Refused: "The bucket is empty: N requests got here first. The server answers 529, overloaded." `why`: "Nothing was written and nothing is billed, in this simulation." `data: {status: 529, type: "overloaded_error", tokens_in_bucket: x}`. Accepted: "There is room. The server answers 200." `data: {status: 200}` and the flow ends with "Answered on attempt k, T s after the first try."
3. After a refusal that is not the last allowed attempt: "A 529 is worth trying again. How long to wait?" then the wait: "Ceiling: min(cap, base × 2^(k−1)) = E s. This client's draw: W s." For None: "No jitter: it waits exactly E s, and so does every other refused client." `data: {failures: k, ceiling: E, draw: u, wait: W}`.
4. After a refusal on the last allowed attempt: "That was attempt k of k. The wrapper stops and returns the error." `why`: "The caller decides what the user sees. Another model or a queue is a decision for module 12."

Two questions (`ask`):

- Before the first wait step where `k = 2` (the second failure), or `k = 1` if there is only one failure: "It has failed k times. First wait base s, longest cap s. What is the ceiling for this wait, in seconds?" `kind: number`, `accept: E`, `tolerance: 0.001`. Reveal: "base × 2^(k−1) = E, and never more than cap."
- Before the step that shows the result of the last attempt in the story (when the story has at least 2 attempts): "This is attempt k of maxAttempts. If it is refused, what does the wrapper do?" choices: "Return the error to the caller" (right when `k == maxAttempts`) and "Wait, then try again" (right when `k < maxAttempts`), plus "Send the same request twice at once" (never right). Reveal names the limit.

Never put the wait or the outcome in the previous step's `data`.

Expected stories (time, attempt, accepted):

| Settings | Followed client | Story |
|---|---|---|
| start values | 59 | (0, 1, refused), (1, 2, refused), (3, 3, answered) |
| jitter full | 94 | (0, 1, refused), (0.9779, 2, refused), (2.9104, 3, answered) |
| jitter sdk | 40 | (0, 1, refused), (0.9285, 2, refused), (2.8816, 3, answered) |
| attempts 5, no jitter | 99 | 0, 1, 3, 7 refused; 15 answered |
| attempts 5, full | 65 | 0, 0.1272, 1.8357, 2.1165 refused; 7.8011 answered |
| clients 10 | 9 | (0, 1, answered): a one-attempt story, no questions |

With the start values the first question's answer is 2 (ceiling after the second failure) and the second question's right choice is "Return the error to the caller".

### Not in the spec, on purpose

No live network call, no real timer: the page must never sleep. No latency model: every decision in the storm is instant, and the lesson says so.

## Numbers and outputs quoted in the prose

All printed by `python3 code/8-building/errors-and-retries.py`, which asserts the ones marked ✓.

| Where | Number | From |
|---|---|---|
| Predict, The idea cell | 6,000 tokens ÷ 50 a second = 120 s; timeout 60 s; 3 requests, 0 answers, 180 s; billed 6,000 in and 18,000 out ✓; with a 200 s timeout 1 request, 120 s, billed 2,000 and 6,000 ✓ | script step 1 |
| The idea | ceilings 1, 2, 4, 8, 8 s ✓ (`min(8, 2 ** (k - 1))`) | step 3 |
| Step 1 | the 13 verdicts ✓ | step 2 |
| Step 2 | `Rng(1)` draws for failures 1 to 6: 0.63, 0.01, 2.11, 7.85, 7.75, 2.25 s | step 3 |
| Step 3 | scripted runs: use after 3 requests; gave_up after 3; stop after 1; handle after 1; deadline: 1 request ✓; the report under a 30 s deadline: 1 request, 30 s ✓ | step 4 |
| Step 3 | 200 calls, seed 7: one attempt: 128 use (7 of them wrong), 54 gave up, 13 handle, 5 stop, 200 requests, billed 56,400 + 13,300. Three attempts: 174 use (9 wrong), 7 gave up, 13 handle, 6 stop, 272 requests, billed 74,800 + 17,900 | step 4 (the verdict counts, the wrong answers and the request counts are asserted ✓ since the walk-through; the billed tokens are printed only) |
| Step 3, Recall 3 | the 120 s report with a 60 s timeout: deadline 30 or 60 s gives 1 request ✓; deadline 61 s gives 2 ✓ | step 4 |
| Go deeper, "Idempotency, in full" (was Step 4) | without a key 2 notes and 2 requests; with a key 1 and 1 ✓ | step 5 |
| Play, Break it 1 | no jitter 60 answered, 40 gave up, 240 requests, retry peak 80 ✓; full 73, 27, 245, 15 ✓; sdk 69, 31, 241, 33 ✓; full over seeds 1 to 20: 67 to 76 ✓ | step 6 |
| Play | 5 attempts: none 100 answered, 300 requests, last at 15.0 s ✓; full 99 answered, 287 requests ✓, last at 7.8 s | step 6 |
| Break it 2 | 3, 9, 27 requests ✓ | step 7 |
| Go deeper | expected attempts 1.39 ✓; simulated 1.385 over 2,000 calls; gave up 0.027 by formula, 0.021 simulated | step 8 |
| Go deeper | five strategies: none 60/240/3.00/80; full 73/245/2.91/15; equal 79/241/2.96/17; sdk 69/241/2.88/33; decorrelated 100/201/9.34/7 | step 9 |
| Go deeper | equal over seeds 1 to 20: 75 to 79 answered; sdk: 69 to 72; decorrelated: 99 to 100 | run by the author in a scratch session, not in the script; the lesson's cell `d2-jitters` prints seed 1 only |
| Go deeper | SDK default waits 0.375 to 0.5 s and 0.75 to 1.0 s; 1.5 s at most; `max_tokens` above 21,333 | our arithmetic from the SDK constants |

## Could not confirm

- **OpenAI Responses create and idempotency: resolved by the claim check**, which read the full Markdown of the reference (about 697,000 characters) with zero matches for "idempot". The lesson still says "we found none".
- **Whether the Python SDKs send any idempotency header on message requests.** Read from source only; not run.
- **Billing after a client disconnect or timeout: resolved for Anthropic** (charged, see above). Still not found: the number of tokens charged, whether the server stops writing, and anything from OpenAI.
- **The AWS Builders' Library article's author.** Not found by our text search; left out.
- **`openai-python` README wording** on retries and timeouts: seen as an extract only. Not quoted.
- **`retry-after-ms` on Anthropic's API.** OpenAI documents it; Anthropic's pages name only `retry-after`. The lesson attributes it to OpenAI only.

## Notes for later stages

- **Builder.** `storm()` in Python is the reference. Port it literally (the `uniform` form above matters for float equality) and assert the two test vectors and the first three rows of the table at load, in a dev-only check. The flow reruns the same simulation, so its numbers must equal the widget's.
- **Cells.** Every cell uses `uses="fault_server"`, which also defines working versions of `classify`, `wait_before`, `call_with_retries` and `key_for`. So Break it and Go deeper cells do not need the reader's code, and a starter with `____` still fails because the reader's `def` replaces the supplied one. The author ran every cell in a terminal Python harness that copies the order of `tools/check_lessons.py` (library, needed cells' solutions, the cell, the check): all seven checked cells (`s1-classify`, `s2-wait`, `s3-loop`, `s4-key`, `d1-expected`, `d2-jitters`, `d3-stream`) pass with the solution and fail with the starter (a `NameError` on `____`), and the three plain cells (`i-timeout`, `b1-cell`, `b2-cell`) run. Nothing was run in the browser.
- **Likely wrong answers tried against the checks** are listed beside each check message in the lesson. The builder or the walk-through should still try them in the browser.
- **Timing.** Honest count for the core: about 1,650 words, four cells with gaps, one runnable cell, two experiments, five questions. About 20 minutes; Step 3 is the slow one. If it runs over, move Step 4 (the job key) to Go deeper: `8-building/tool-calling` already builds `run_once`.
- **Front matter** says `moving: false` because the plan's line has no (m). The SDK numbers in the Right now box will age faster than 180 days. The orchestrator may prefer `moving: true`.
- **The streaming lesson** is being written at the same time. This lesson links to `8-building/streaming` for the mechanics and repeats only the three-way decision after a failed stream. If that lesson's `finish()` changes name, the sentence in "A 200 that fails later" needs the new name: it currently does not name the function.
- **Exam.** Question 12 has three parts: (a) is answerable (Anthropic charges a timed-out request that was on track to succeed); (b) and (c) are the parts the lesson cannot answer (how many tokens, whether the server stopped, and OpenAI's billing). Question 11 is the cumulative trace.
- **Nothing was checked in a browser.** The local site server was not running during this stage. For the builder, in the browser at 1280 and 390 px: the page renders (front matter, ten sections, three hand notes, the summary note SVG); every `<py-cell>` behaves in Pyodide as it did in the terminal; the "gap still there" message appears for a starter; `i-timeout` prints a different ledger with `timeout = 200` (1 request, status 200, 120 s, billed (2000, 6000)); the three `<catch-up>` cards open (`rate-limits` is used twice, in The idea and in Go deeper: confirm a repeated card id is allowed, and if not, drop the second); both `<wild-card>` entries render and the first asks its question; `[[...]]` terms resolve; the `<res-list>` shows ten entries; the widget and flow match the tables above.
- **Wrong answers tried in the terminal harness** (each fires the named message): step 1 refusal as retry, spend cap as retry, no response as stop; step 2 the header as a string, no jitter, `2 ** failures`, no cap, equal jitter (`rng.random() * ceiling` passes, correctly); step 3 `>` for `>=`, no attempt limit, `pause >= deadline_s`, no deadline check, `clock.now` without `start`; step 4 a key with `delivery`, ticket only, a constant, never looking the key up; `d1` the shifted sum; `d2` drawing from 0, no cap; `d3` keeping every block. Two wrong answers raise a raw Python error from the cell's own demo line before the check runs (`1 / (1 - p)` gives `ZeroDivisionError`; `previous * 3` gives `TypeError`): each has a hint that decodes it.
- **`FakeServer.send` clamps a negative timeout to zero**, so a loop that runs past its deadline gets an instant timeout and the check's own message, not a raw assertion from the clock.
- **Error map table.** The OpenAI cells for "their time limit was reached" and for a refusal inside a 200 say "not read": we did not open an OpenAI page for either today.
- **Shared entries added with `tools/add.py`:** 7 glossary (`exponential-backoff`, `jitter`, `retry-storm`, `timeout`, `deadline`, `retry-after`, `overloaded-error`), 4 resources (`aws-backoff-and-jitter`, `aws-backoff-simulator`, `aws-builders-timeouts-retries`, `stripe-idempotency-post`), 2 wild (`stripe-idempotency-keys`, `airbnb-retry-until-valid`). The lesson also lists six existing resources; their `lessons` fields were not changed.
- **The Stripe card has no measured result**, and says so. It is from 2017 and not about AI. If the claim check or the orchestrator finds it too far from the topic, the lesson reads well with the Airbnb card alone: delete the paragraph that introduces it and the `<wild-card id="stripe-idempotency-keys" ask>` line, and reword "The first card above" in "Idempotency, in full".

## After the claim check (2026-12-25)

All 3 must-fix and all 9 should-fix items were applied, in the lesson, the exam, the shared entries and this sheet. The evidence for the two that change meaning was reopened by the author:

- **Billing after a timeout.** The help page was read in the browser; both sentences are quoted above. Changed: the intro, the Predict reveal (one added sentence; the answer is unchanged), the Right now box, the error-map note, the comparison table, "What a retry costs", "Idempotency, in full", two interview answers, exam question 12 and its rubric, a comment in `fault_server.py`. "Not public" is kept only for the token count, for whether the server stops writing, and for OpenAI.
- **The SDK's long-request check.** `messages.py` was read in the browser; the condition is quoted above. The Go deeper passage now says the check guards a related trap, is off once you set a timeout, and does not catch the Predict case. The Predict reveal's quotation (a latency longer than the timeout "will result in the client ending the connection and retrying without receiving a response") is from the SDK page and is still right.
- **One suggested wording not used.** The check file suggests quoting OpenAI's guide as saying a timeout "doesn't tell you whether the server finished processing the request." We searched the rate-limits guide for it and did not find that sentence, so the lesson keeps the sentence we did read on the error-codes page: "The server may still be processing the request."
- **Other changes.** 402 added to the error map. "Neither SDK retries" split by vendor. The jitter conclusion limited to the two simulations. "does not offer you" became "we found documented for neither". The interview answer on refill names Anthropic. The simulator link is the new address. SDK versions are in the box. The OpenAI idempotency cell is firmer. The Airbnb card's two phrases are corrected. The Stripe card and its introduction say 2017, not an AI story, no measured result.
- **Orchestrator's decisions applied.** The second `rate-limits` catch-up card is now one sentence. Links to lessons not yet written say "planned for" or "will build on".
- **Spec and library.** The widget and flow spec did not change. `fault_server.py` changed in comments only (and, before the check, `send` clamps a negative timeout to zero; `storm()` is untouched). The script and all ten cells were rerun in the terminal after the changes: all pass.

## After the walk-through, part A (2026-12-25)

Details are in `8-building--errors-and-retries--walkthrough.md`. What changes this sheet:

- **Code along has three steps.** The cell `s4-key` (same id, same code) moved to Go deeper, "Idempotency, in full". The idea stays in the core as a short section with one question (`i-key`). The timing note above ("four cells with gaps") is out of date: three cells with gaps, one runnable cell, two experiments, six questions.
- **No new vendor fact.** One sentence changed its source: "Both vendors offer a batch API with its own limits" had no quotation on this sheet, so it now quotes Anthropic's errors page only ("the streaming Messages API or Message Batches API for long-running requests, especially those over 10 minutes", in the table above).
- **Two sentences that did not fit the output were corrected** (the builder's two mismatches): after step 3, and Recall 3. The script now asserts the step 3 counts and the 60 and 61 second deadlines.
- **Exam question 1(c)** asks about a deadline of 50 seconds, not 60. With the lesson's loop, 60 seconds gives 2 requests, not the 1 the rubric claimed.
- **`fault_server.py`, `storm()` and the widget were not changed**, so the builder's proof that the port is equal still holds.
