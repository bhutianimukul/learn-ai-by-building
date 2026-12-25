# Claim and link check: 8-building/streaming

Stage 4, 2026-12-25. "L" is `lessons/8-building/streaming.md`.

## Must fix

**M1. SSE is not older than language models.**
- Current (L, "The idea"): "It is a web standard, older than language models."
- Evidence: statistical language models date from the mid twentieth century (Shannon, 1948), long before the HTML standard. No source in the claims sheet.
- Suggested: "It is a web standard, older than today's chat models."

**M2. "The field is ignored" does not allow ignoring `id` or `retry`.**
- Current (L, "The rest of the standard"): "A model's API request is a `POST` that is not replayed, so step 2 ignores them, as the standard allows for any field: "The field is ignored.""
- Evidence: https://html.spec.whatwg.org/multipage/server-sent-events.html processes `event`, `data`, `id` and `retry` by name. Only the last branch says: "Otherwise / The field is ignored."
- Suggested: "A browser acts on them. A model's API request is a `POST` that is not replayed, so step 2 skips them. The standard tells every reader to ignore a field with any other name: "The field is ignored.""

**M3. The quotation does not show that a dropped connection "may not even raise".**
- Current (L, "Retrying after part of the answer is on screen"): "A dropped connection may not even raise: "**The connection drops in mid-stream:** No error event arrives"."
- Evidence: https://platform.claude.com/docs/en/api/handle-errors goes on: "No error event arrives, and the connection branch in Catch errors by kind **might not catch the error**." That is about an error of another class. https://platform.claude.com/docs/en/api/errors says the Python SDK raises `httpx2.TransportError`. Silence is documented in the PHP tab only: "If the server closes the connection in mid-stream, the stream ends with no error. Check that a `message_stop` event arrived."
- Suggested: "A dropped connection sends no error event, and it may not raise at all. Anthropic's page for its PHP SDK: "If the server closes the connection in mid-stream, the stream ends with no error. Check that a `message_stop` event arrived."" Add the errors page to this section's sources (it is already in the front matter).

**M4. A cancelled stream does deliver the input token count.**
- Current (L, "Cancelling"): "You may not, from the stream. The token count comes in the last events, which a cancelled stream never delivers."
- Evidence: on https://platform.claude.com/docs/en/build-with-claude/streaming the first event is `message_start` with `"usage": {"input_tokens": 25, "output_tokens": 1}`. The lesson's own step 3 reads it there.
- Suggested: "You may not, from the stream. The final output count comes near the end, in `message_delta`, which a cancelled stream may never deliver. Anthropic's `message_start` gives the input count at the start."
- Also change `exams/8-building/streaming.md`, rubric 11: "the usage numbers come in the last events" to "the final output count comes in the last events".

**M5. Only one vendor's SDK is documented as not retrying.**
- Current (L, interview question "The stream fails after half the answer..."): "The vendors' SDKs do not retry a failed stream for you."
- Evidence: Anthropic says "The SDK doesn't retry the request." (handle-errors). https://developers.openai.com/api/docs/guides/error-codes says "Either error can occur after HTTP 200 while you read a stream" and "account for any retries the SDK has already made". It does not say the SDK never retries a stream.
- Suggested: "Anthropic documents that its SDK does not retry an error that arrives in a stream."

**M6. `proxy_read_timeout` is about silence, not long replies.**
- Current (L, "Proxies that buffer"): "The same page lists a second default that bites long replies: `proxy_read_timeout 60s;` ... A model that thinks for more than a minute before its first byte meets that timeout"
- Evidence: https://nginx.org/en/docs/http/ngx_http_proxy_module.html, next sentence: "The timeout is set only between two successive read operations, not for the transmission of the whole response. If the proxied server does not transmit anything within this time, the connection is closed."
- Suggested: "...a second default that bites long silences: ... It is measured between two reads, not over the whole reply. A reply that sends nothing for a minute, while the model thinks, meets that timeout unless something, a `ping` for instance, is sent meanwhile."

## Should fix

**S1. Step 3 keeps a stale input count when server tools run.** L says `message_start` carries `input_tokens`, and `Reply` replaces only `output_tokens`. The web search example on the streaming page has `input_tokens` 2679 in `message_start` and 10682 in `message_delta`'s `usage`. Suggested: `self.usage.update(data["usage"])` in starter and solution (the output gap can stay `self.usage["output_tokens"] = ____` above it), or one sentence: "With server tools, `message_delta` also carries a larger `input_tokens`. Take the later value." `code/8-building/streaming.py` likely needs the same (not checked).

**S2. The byte order mark is missing.** The section is "The rest of the standard", for "a parser that reads other people's streams". The standard: "The UTF-8 decode algorithm strips one leading UTF-8 Byte Order Mark (BOM), if any." (grammar: `stream = [ bom ] *event`). The lesson's `decode("utf-8")` keeps it, so a first `event:` or `data:` line would be ignored. Suggested bullet: "**A byte order mark.** A stream may start with one, the three bytes `EF BB BF`. The standard strips it. Our parsers do not; decode the first line with `utf-8-sig`."

**S3. "Not a refund" is documented for one vendor, and for one case.** Current: "**Cancelling is closing the connection, and it is not a refund.**" and, in the bug table, "Closing the connection is not a refund". The lesson itself says OpenAI's billing is not stated. Anthropic's sentence is limited to a request "that was on track to succeed". Suggested: "**Cancelling is closing the connection. Do not count on a refund.**"

**S4. "Whichever vendor you call" is too wide.** Current: "The end is an event, not a closed socket. Each vendor has one event that means "this reply is whole"". Evidence covers Anthropic Messages and OpenAI Responses. The Chat Completions reference (https://developers.openai.com/api/reference/resources/chat/subresources/completions/streaming-events/) describes chunks with a `finish_reason`, not named events. Suggested: "On both APIs compared here, one event means..." and, if wanted, "OpenAI's older Chat Completions stream is shaped differently."

**S5. Stronger than the source.** "So a quiet stream during a tool call is not a stalled one." The page says "there might be delays between streaming events while the model generates a value." Suggested: "So a quiet stream during a tool call is not necessarily a stalled one."

**S6. Absolutes about repeating a request.** "sending the request again produces a different second half" and "A sampled model does not write the same reply twice". No source; a short or low-temperature reply can repeat. Suggested: "sending the request again gives a new answer, which may differ" and "A sampled model may not write the same reply twice".

**S7. The chunking warning is not about compression.** After the quotation "HTTP chunking can have unexpected negative effects...", "Compression is one such layer." reads as the standard's point, and the `inferred` tag covers only "That last sentence". The standard also calls it a warning about chunking, not buffering in general. Suggested: "The SSE standard warns about a related case: ... Compression can cause the same trouble. That is our reasoning, not the standard's." and move the tag to cover both sentences.

**S8. No source as written.** "Tokens per second falls when a vendor is under load." The only support opened is LinkedIn, about models it ran itself: "TimeToFirstToken (TTFT) & TimeBetweenTokens (TBT) increase with utilization." Suggested: "LinkedIn reports that the time between tokens rose as their own servers got busier."

**S9. No source.** "The SDK for the platform hides the difference." The streaming page says only that `bedrock-runtime` "does not stream plain server-sent events." Suggested: "Use that platform's SDK. A hand-written SSE parser will not read it."

**S10. Small wording.** "Anthropic's own sample shows one delta of `Hello` and another of ` the current weather...`" These come from two different samples. Say "Anthropic's own samples show".

**S11. `content/glossary.json`, `partial-json`.** "The pieces {\"location\": and \"San and Francisco, CA\"} join into {\"location\": \"San Francisco, CA\"}." Joined as printed, the spaces are lost. The documented pieces carry leading spaces. Suggested: quote them with the spaces (`{"location":`, ` "San`, ` Francisco, CA"}`, each in quotes or code).

**S12. `content/resources.json`, `nginx-proxy-buffering`.** "The reference for the most common reason a stream arrives all at once" has no source for "most common". Suggested: "a common reason".

**S13. Minor.** "The status code was sent before the first token existed" (Break it 2, and the interview answer). The source says the 200 is returned once "a stream starts". Suggested: "before the reply was written".

## Could not open or check

- Every external link, front-matter source, resource and case-study source opened. None failed.
- Internal links whose lesson files do not exist in the repository: `8-building/errors-and-retries`, `8-building/ux-correction-and-undo`, `8-building/testing-code-that-calls-a-model`, `7-inference/prefill-and-decode`, `12-production/measuring-latency`, `12-production/streaming-and-background-jobs`. I did not check how the site renders a link to an unwritten lesson.
- What either vendor bills for tokens after a disconnect: a search of their sites found nothing. The lesson's "not public" tags stand.
- No cell, script or widget was run. The byte counts and cut counts were not re-derived by running code.

## What was checked and holds

- **WHATWG** (rendered page, "Last Updated 21 December 2026"): the UTF-8 sentence, three line endings, blank line, comment line, one optional space after the colon, data joining, the no-data return, the unfinished event at end of file, the 15-second comment sentence and the chunking sentence match word for word. M2 and S2 are the exceptions.
- **Anthropic** (full Markdown of each page): the basic sample, the error event, the refusal block and `DOC_TOOL_STREAM` match exactly (the tool stream checked by string comparison). Event order, cumulative usage, ping, unknown events, `partial_json`, key-and-value buffering, strict tools, recovery advice, structured-output exception, Bedrock note, TTFT definition, long-request and idle-connection sentences, "The SDK doesn't retry the request", and all refusal quotations match.
- **Anthropic support** (rendered): both billing sentences match word for word.
- **OpenAI** (rendered): all streaming-guide quotations including both moderation fragments, the function-calling sentence and event names, "close the connection instead", the `sequence_number` resume sentence, the error-codes sentences ("Don't repeat work..." sits in the collapsed `APITimeoutError` section) and the Chat Completions usage-chunk note match.
- **nginx** (rendered): both defaults, both buffering sentences and the `X-Accel-Buffering` sentence match (the page uses curly quotes).
- **LinkedIn** (rendered): title, authors Juan Pablo Bottaro and Karthik R., 25 April 2024, and every quotation in the card match, including the 200-token and 10ms figures. The body's "bounding the first number alone was not enough" is supported.

## What's new

The claims sheet proposes none, so none is wrong. One thing it does not mention: Anthropic has **Resumable Messages** in beta (header `resumption-2026-10-08`), linked from the streaming page. It resumes a reply that paused at `max_tokens` or the server timeout, not a dropped connection, and adds `incomplete: true` on `content_block_stop`. The lesson's text is not made false by it. If it is named, check its release date before calling it new. https://platform.claude.com/docs/en/build-with-claude/resumption-responses
