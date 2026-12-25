---
id: rate-limits
title: Rate limits
lesson: 0-start/context-window-and-limits~step-3-a-rate-limit-in-tokens-per-minute
check: Your account may use 600 tokens per minute, refilled steadily. You have just used all 600. How many seconds until a 100-token request can pass?
answer: 10|ten|10 seconds|10s
---
A provider limits how much each account may use per minute. The limits count requests and tokens, so one very large request can use as much allowance as many small ones. Anthropic, for example, counts requests per minute, input tokens per minute and output tokens per minute, each on its own.

Go over any one of them and the API answers with HTTP status 429 and writes nothing. The response usually says how many seconds to wait, in a header called `retry-after`.

The allowance usually does not reset on the minute. It refills steadily, like a bucket under a dripping tap: a limit of 600 tokens per minute gives back 10 tokens every second. Empty the bucket, and a 100-token request fits again 10 seconds later.

A rate limit is about time. It is a different thing from the context window, which limits the size of one request, and from the output limit, which caps one reply.
