# Claims sheet: 8-building/streaming

Stage 1, written 2026-12-25. Every page below was opened on that date with the web fetch tool, not in the preview browser. The fetch tool hands a page to a small model and returns its answer. For the Anthropic pages the answer was the page's own Markdown, whole, with front matter (marked **full text** below). For the other pages it was a list of short quotations chosen by that model (marked **extract**). Stage 4 should re-open every **extract** page and compare the quotations word for word.

## The decisions, and how they were reached

**What is simulated and what is real.** No API key was available, and a model's HTTP stream cannot be produced honestly without one. So the parser is built against a **simulated stream**: bytes we wrote ourselves, in the event format Anthropic documents (`code/_lib/sse_stream.py`). The lesson says "simulated" at the top, in Play, in Code along and in the note. The vendors' real event sequences appear only as quotations from their documentation, each labelled "from the documentation".

**Timings.** The arrival times used in the Go deeper exercise "measure both clocks" (the cell `s4-measure`, moved out of Code along at Stage 3) are invented round numbers (first text at 800 ms, end at 1,400 ms, 12 output tokens), labelled as invented in the lesson and in the library. No timing of any hosted or local model is quoted anywhere. The reader's own time to first token comes from the widget, which runs the pinned `tiny` model (TinyStories 3M, about 23 MB on a first visit per AUTHORING.md) in their browser and prints what it measured.

**Nothing was run in a browser by the author.** The disk had about 440 MB free and the brief allows a cached small model only above 400 MB, so no model was loaded. The full script was run once from a terminal (output under "Numbers and outputs"). Every cell's solution, starter and wrong-answer behaviour was checked with plain Python from a terminal, not in Pyodide. Stage 2 must run every cell in the page.

**No `llm` cell.** `chat()` does not stream (AUTHORING.md: "Streaming is not here"). The lesson has no cell that can spend money. The script has `--real`, which sends one streaming request with the standard library if `ANTHROPIC_API_KEY` is set. We never ran it. Its request body copies the shape `code/_lib/llm.py` already uses (`anthropic-version: 2026-10-21`, `output_config.effort: low`), and the version header matches the curl examples on the streaming page today.

**Scope kept out, with pointers.** Retries and backoff: `8-building/errors-and-retries`. The tool loop: `8-building/tool-calling` (this lesson only joins `partial_json` pieces, in Go deeper). Why the first token is slow: `7-inference/prefill-and-decode` and `7-inference/kv-cache`. Percentiles of TTFT: `12-production/measuring-latency`. Stop buttons and waiting states: `8-building/ux-correction-and-undo`.

## Claims and sources

### The server-sent events format (The idea, Code along, Go deeper)

Source: WHATWG HTML Living Standard, section 9.2 "Server-sent events", https://html.spec.whatwg.org/multipage/server-sent-events.html. The page header read "Living Standard — Last Updated 21 December 2026". **Extract.**

| Claim in the lesson | Quote | 
|---|---|
| The format's MIME type | "This event stream format's MIME type is text/event-stream." |
| Always UTF-8 | "Event streams in this format must always be encoded as UTF-8." · "Streams must be decoded using the UTF-8 decode algorithm." |
| Three line endings | "Lines must be separated by either a U+000D CARRIAGE RETURN U+000A LINE FEED (CRLF) character pair, a single U+000A LINE FEED (LF) character, or a single U+000D CARRIAGE RETURN (CR) character." (the extract gave this in two halves) |
| Grammar | "event         = *( comment / field ) end-of-line" · "field         = 1*name-char [ colon [ space ] *any-char ] end-of-line" |
| Blank line dispatches | "If the line is empty (a blank line)" → "Dispatch the event." |
| Comment lines | "If the line starts with a U+003A COLON character (:)" → "Ignore the line." |
| One leading space removed | "If value starts with a U+0020 SPACE character, remove it from value." |
| `data` lines are joined with a line feed | "Append fieldValue to the data buffer, then append a single U+000A LINE FEED (LF) character to the data buffer." · "If the data buffer's last character is a U+000A LINE FEED (LF) character, then remove the last character from the data buffer." |
| No data, no event | "If the data buffer is an empty string, set the data buffer and the event type buffer to the empty string and return." |
| Unknown fields ignored | "The field is ignored." |
| An unfinished event at the end is dropped | "Once the end of the file is reached, any pending data must be discarded. (If the file ends in the middle of an event, before the final empty line, the incomplete event is not dispatched.)" |
| Keep-alive comments | "authors can include a comment line (one starting with a ':' character) every 15 seconds or so." The extract paraphrased the reason: legacy proxy servers drop HTTP connections after a short timeout. The lesson quotes only the words in quotation marks |
| Chunking by another layer | "Authors are also cautioned that HTTP chunking can have unexpected negative effects on the reliability of this protocol, in particular if the chunking is done by a different layer unaware of the timing requirements." |
| Buffering delays events | "block buffering or line buffering with different expected line endings can cause delays in event dispatch." |

Our own statements, not from the standard: "the byte 10 never occurs inside a multi-byte UTF-8 character" (a property of UTF-8: every byte of a multi-byte character is 128 or more; `content/catchups/bytes-and-unicode.md` shows the byte values). "A read returns whatever bytes have arrived" (how sockets work; the lesson states it as ours).

### Anthropic's stream (In real models, Go deeper, the library)

Source: Anthropic, "Streaming messages", https://platform.claude.com/docs/en/build-with-claude/streaming. Undated page. **Full text.**

| Claim | Quote |
|---|---|
| How to turn it on | "When creating a Message, you can set `"stream": true` to incrementally stream the response using server-sent events (SSE)." |
| Event name and type match | "Each server-sent event includes a named event type and associated JSON data. Each event uses an SSE event name (for example, `event: message_stop`), and includes the matching event `type` in its data." |
| The flow | "1. `message_start`: contains a `Message` object with empty `content`." … "2. A series of content blocks, each of which has a `content_block_start`, any number of `content_block_delta` events, and a `content_block_stop` event. Each content block has an `index` that corresponds to its index in the final Message `content` array." … "3. One or more `message_delta` events, indicating top-level changes to the final `Message` object." "4. A final `message_stop` event." |
| Usage is cumulative | "The token counts shown in the `usage` field of the `message_delta` event are *cumulative*." |
| Ping | "Event streams might also include any number of `ping` events." |
| Error events | "The API might occasionally send errors in the event stream. For example, during periods of high usage, you might receive an `overloaded_error`, which would normally correspond to an HTTP 529 in a non-streaming context:" then `event: error` / `data: {"type": "error", "error": {"type": "overloaded_error", "message": "Overloaded"}}` |
| Unknown events | "In accordance with the versioning policy, new event types may be added, and your code should handle unknown event types gracefully." |
| The basic response, quoted whole in the lesson | The block under "Basic streaming request" → "Response", copied exactly, including `"usage": {"input_tokens": 25, "output_tokens": 1}` in `message_start` and `"usage": {"output_tokens": 15}` in `message_delta` |
| Tool input as partial JSON | "The deltas for `tool_use` content blocks correspond to updates for the `input` field of the block. To support maximum granularity, the deltas are *partial JSON strings*, whereas the final `tool_use.input` is always an *object*." · "You can accumulate the string deltas and parse the JSON once you receive a `content_block_stop` event" |
| Buffered by key and value | "By default, the API buffers each key and value in `input` until it is complete. With tools, there might be delays between streaming events while the model generates a value." |
| Strict tools; when to run | "The input of a strict tool call might arrive all at once at the end of the call. The `tool_use` block can also stay open, with no `content_block_stop` event. No block follows an open block. Run tool calls only when the stop reason is `tool_use`." |
| The tool stream in `DOC_TOOL_STREAM` | The block under "Streaming request with tool use" → "Response", copied exactly |
| Thinking arrives first | "When it thinks, the thinking block streams before the text" · "On Claude Opus 5.6 and Claude Sonnet 5.6, the summary arrives after the reasoning ends, so expect a pause before it. Any `thinking_delta` events during the pause are empty." · display `"omitted"`: "No text. This is the default on Claude 4.7 and later models and Claude Mythos Preview." |
| Recovery | "For Claude 4.6 and later models, the same capture-and-resume strategy applies, but step 2 changes: instead of placing the partial response in an assistant message, add a user message that instructs the model to continue from where it left off." · "Tool use and thinking blocks cannot be partially recovered." · "A stream with structured outputs or strict tools is the exception. If it's interrupted, don't continue from the partial output. Discard it and send the request again." |
| Use the SDK | "Use the client SDKs when using streaming mode. However, if you are building a direct API integration, you need to handle these events yourself." |
| Large outputs need streaming | "This is especially useful for requests with large `max_tokens` values, where the SDK requires streaming to avoid HTTP timeouts." |
| Bedrock's older endpoint | "Amazon Bedrock's `bedrock-runtime` endpoint does not stream plain server-sent events." |

Source: Anthropic, "Handle errors", https://platform.claude.com/docs/en/api/handle-errors. **Full text.**

| Claim | Quote |
|---|---|
| Error after 200; no SDK retry | "After a stream starts, the API has already returned a 200, so it sends an error as an error event. The SDK doesn't retry the request." |
| Status is 200 or missing | "Its HTTP status is the stream's 200 or is missing. So a branch for one status or for one code's class doesn't catch it." |
| A dropped connection sends no event | "**The connection drops in mid-stream:** No error event arrives, and the connection branch in Catch errors by kind might not catch the error." |

Source: Anthropic, "Claude API errors", https://platform.claude.com/docs/en/api/errors. **Full text** (read from the saved result).

| Claim | Quote |
|---|---|
| Error after a 200 | "When receiving a streaming response over server-sent events (SSE), an error can occur after the API returns a 200 response. In that case, error handling doesn't follow these standard mechanisms." |
| A stream can end silently | (PHP tab) "If the server closes the connection in mid-stream, the stream ends with no error. Check that a `message_stop` event arrived." |
| Long requests | "Consider using the streaming Messages API or Message Batches API for long-running requests, especially those over 10 minutes." · "Some networks might drop idle connections after a variable period of time, which can cause the request to fail or time out without receiving a response from Anthropic." |

Source: Anthropic, "Streaming refusals", https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/handle-streaming-refusals. **Full text.**

| Claim | Quote |
|---|---|
| A classifier can stop a stream | "Safety classifiers check a response while it streams and can stop it for a possible policy violation. The stream then ends as a refusal, sometimes after your app has shown part of the text. Your stream handler needs to detect the refusal and discard that text." |
| No error event; text cannot be taken back | "A streaming refusal closes the stream in the normal way, with no error event. The events that you already received stay as they were, so the API can't take back text that's on screen. The stop reason comes only at the end." |
| What to do | "Check the stop reason when the stream ends. On a refusal, replace the partial text with a message and remove the declined turn from the history." |
| Tools | "A refusal can come after a tool call has streamed. Wait for the stop reason before you run a tool that changes anything." |
| Cost | "A refusal partway through a stream bills the input and the output so far." |
| The refusal stream wrap, quoted in Go deeper | The block "Stream wrap", copied exactly |

Source: Anthropic, "Reducing latency", https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-latency. **Full text.**

| Claim | Quote |
|---|---|
| TTFT | "**Time to first token (TTFT):** This metric measures the time it takes for the model to generate the first token of the response, from when the prompt was sent. It's particularly relevant when you're using streaming (more on that later) and want to provide a responsive experience to your users." |
| What streaming is for | "Streaming is a feature that allows the model to start sending back its response before the full output is complete. This can significantly improve the perceived responsiveness of your application" |

Source: Anthropic support, "How do I pay for my Claude API usage?", https://support.claude.com/en/articles/8977456-how-do-i-pay-for-my-claude-api-usage. The page said "Updated this week". **Extract.**

| Claim | Quote |
|---|---|
| A disconnect does not cancel the bill | "You're billed only for successful API calls and completed tasks. Failed requests aren't charged." · "If your client disconnects or times out in the middle of a request that was on track to succeed, that request is still charged." |

### OpenAI's stream (In real models, Go deeper)

Source: OpenAI, "Streaming API responses", https://developers.openai.com/api/docs/guides/streaming-responses (read as `.md`). Undated. **Extract.**

| Claim | Quote |
|---|---|
| Typed events | "The Responses API uses semantic events for streaming." |
| Event names for text | The extract listed `response.created`, `response.output_text.delta`, `response.completed`, `error` as the common ones, and named `response.output_text.done`, `response.incomplete`, `response.failed` |
| Text is provisional | "Keep streamed text provisional until you receive response.completed." |
| A part done is not the response done | "The response.output_text.done event finalizes one text part; it does not confirm that the whole response succeeded." |
| The loop can end quietly | "The iterator can return without an exception even when the response is unfinished." |
| Three failure events | "Handle response.incomplete, response.failed, and error separately." |
| Moderation | "Note that streaming the model's output in a production application makes it more difficult to moderate" … "as partial completions may be more difficult to evaluate." (two fragments of one sentence; the lesson quotes them as two fragments) · "If you request moderation scores with a generation request, the scores arrive after the full generated output is available." · "They aren't included with partial output deltas." |

Source: OpenAI, "Function calling", https://developers.openai.com/api/docs/guides/function-calling. **Extract.**

| Claim | Quote |
|---|---|
| Arguments arrive in pieces | "you're aggregating chunks into an encoded `arguments` JSON object." |
| Event names | `response.output_item.added`, `response.function_call_arguments.delta`, `response.function_call_arguments.done`, `response.output_item.done`. The extract gave the example deltas as `{"`, `location`, `":"`, `Paris`, `,`, ` France`, `"}` and the done event's `"arguments":"{\"location\":\"Paris, France\"}"`. The lesson names the events and the joined result only |

Source: OpenAI, "Error codes", https://developers.openai.com/api/docs/guides/error-codes. **Extract.**

| Claim | Quote |
|---|---|
| Errors after 200 | "Either error can occur after HTTP `200` while you read a stream." |
| Partial is not complete | "Partial output alone doesn't confirm completion." |
| User stop | "If the user stops a request, record the stop and close the stream." · "Never automatically retry a request the user stopped." |
| Retrying after output | "Retry only if the user still wants the result, time remains, and repeating the request is safe." · "Don't repeat work or replay output the user already received." |

Source: OpenAI, "Background mode", https://developers.openai.com/api/docs/guides/background. **Extract.**

| Claim | Quote |
|---|---|
| Cancelling | "For a synchronous response, close the connection instead." |
| Resuming | "If the connection drops, resume the stream by passing the last event's `sequence_number` as `starting_after`." |

Source: OpenAI, Chat Completions streaming events reference, https://developers.openai.com/api/reference/resources/chat/subresources/completions/streaming-events/. **Extract.**

| Claim | Quote |
|---|---|
| The usage chunk can go missing | "If the stream is interrupted or cancelled, you may not receive the final usage chunk" (the extract ended the quotation there; the search result gave the rest as "which contains the total token usage for the request.") |

### Proxies (In real models, Go deeper)

Source: nginx, `ngx_http_proxy_module`, https://nginx.org/en/docs/http/ngx_http_proxy_module.html. **Extract.**

| Claim | Quote |
|---|---|
| Buffering is on by default | "Default: `proxy_buffering on;`" |
| What it does | "When buffering is enabled, nginx receives a response from the proxied server as soon as possible, saving it into the buffers" · "When buffering is disabled, the response is passed to a client synchronously, immediately as it is received." |
| The header | "Buffering can also be enabled or disabled by passing "yes" or "no" in the "X-Accel-Buffering" response header field." |
| Read timeout default | "Default: `proxy_read_timeout 60s;`" · "Defines a timeout for reading a response from the proxied server." |

### In the wild: LinkedIn

Source: Juan Pablo Bottaro and Karthik R., "Musings on building a Generative AI product", LinkedIn Engineering, 25 April 2024, https://www.linkedin.com/blog/engineering/generative-ai/musings-on-building-a-generative-ai-product. **Extract** (date and authors confirmed by the extract). The same post already backs the card `linkedin-defensive-yaml-parser` in `8-building/structured-output`; this card uses a different section ("Capacity & Latency").

| Claim in the card | Quote |
|---|---|
| Why they stream | "a full answer might take minutes to complete, so we make all our requests stream to reduce perceived latency." |
| Streaming inside the pipeline | "What's more, we actually stream within our pipeline end to end." · "the LLM response deciding which APIs to call is progressively parsed" · "we fire API calls as soon as parameters are ready" |
| To the client | "The final synthesized response is also streamed all the way to the client using our realtime messaging infrastructure" |
| Hidden reasoning costs time | "techniques like Chain of Thought (CoT) are very effective at improving quality and reducing hallucinations." · "But they require tokens that the member never sees, hence increasing their perceived latency." |
| What they bounded first, and why it was not enough | "we initially only bounded TTFT as that mapped to member latency directly for our initial product." · "for a 200-token reasoning step, even a 10ms TBT increase means an extra 2s of latency" |
| Async | "we optimized our service throughput by building a fully async non-blocking pipeline" |

No second company is paired with it. A search for a first-party post by a team that chose not to stream found only vendor and personal blogs, so there is no pair.

## What's new candidate

None. Nothing in this lesson is a dated change. (The split in Anthropic's recovery advice between "Claude 4.5 and earlier" and "Claude 4.6 and later" is on the page, but the page gives no date for it.)

## Widget and flow spec

One file, `widgets/streaming.js`. It defines two custom elements and registers one flow. Everything computes from the reader's input. Nothing is a recording.

### Shared data

The widget needs the same bytes as `code/_lib/sse_stream.py` → `WIRE`. Do not rebuild them with `JSON.stringify`: Python's `json.dumps` writes `", "` and `": "` and JavaScript does not, so the byte counts would differ. Embed the 17 events as literal strings (copy them from Python: `python3 -c "import sys; sys.path.insert(0,'code/_lib'); import sse_stream, json; print(json.dumps([e.decode() for e in sse_stream.EVENTS], ensure_ascii=False))"`), encode with `TextEncoder`, and assert at load: total length **2105** bytes; event lengths `[271, 125, 36, 127, 129, 129, 126, 129, 127, 124, 129, 128, 126, 124, 76, 147, 52]`; event end offsets `271 396 432 559 688 817 943 1072 1199 1323 1452 1580 1706 1830 1906 2053 2105`; `é` starts at byte 681 (2 bytes), `☕` at 1191 (3 bytes), `₹` at 1572 (3 bytes).

Two parsers, both ported from `code/8-building/streaming.py`:

- **naive**: for each chunk, `new TextDecoder('utf-8', {fatal: true}).decode(chunk)` (a fresh decoder per chunk, so half a character throws), split on `\n\n`, then on `\n`; for a line that starts with `data: `, `JSON.parse(line.slice(6))`; append `delta.text` when `type` is `content_block_delta`. Outcomes: `right`, `crash: half a character` (the decode threw), `crash: half a JSON object` (the parse threw), `wrong text, no error`.
- **buffered**: `LineBuffer` (bytes; split on byte 10; keep the tail; decode whole lines), `EventParser`, `Reply`, as in the script. It also reports `stop_reason`, `usage` and whether `message_stop` arrived.

### `<sse-lab id="lab">` (Play)

A heading line that says: "Simulated stream: we wrote these 2,105 bytes in Anthropic's documented format. No model made them."

1. **The stream strip.** The whole stream as monospace text, wrapping, one event per block with a thin gap between events. Line feeds shown as a faint `↵`. Multi-byte characters carry a faint underline and a title giving their byte count. Cut marks are vertical accent-coloured bars between bytes. Clicking between two bytes adds a cut there; clicking a cut removes it. A cut inside a multi-byte character is possible only through the controls below (a click lands on character boundaries): for those, show the bar through the middle of the character.
2. **Controls** (all keyboard usable; each change recomputes at once):
   - **One cut at byte** `n`: a number field and a range slider, 1 to 2104. Sets the cut list to `[n]`. Starts at **1610**.
   - Preset buttons: **Between events** (cuts at the 16 event ends), **Middle of a line** (`[470]`), **Middle of the JSON** (`[500]`), **Inside "data: "** (`[1610]`), **Middle of é** (`[682]`), **Every N bytes** with a number field (default 64, 1 to 2104).
   - **Clear** (no cuts: one chunk).
3. **Two result panels**, stacked on a phone: "Naive parser: each read is treated as whole events" and "Buffered parser: keeps the unfinished tail". Each shows: the number of chunks; the outcome word in `--ok` or `--bad` (`wrong text, no error` is `--bad`); the text produced so far (for a crash: the text built before the crash, then the error in plain words, "chunk 2 starts with half a character" or "chunk 1 ends with half a JSON object", and the chunk's first or last 40 bytes); for the buffered parser also `stop_reason`, `usage`, and "message_stop: arrived".
4. **Every position** button: "Try one cut at all 2,104 positions". Fills a four-row table for each parser. Expected: naive `right 504`, `crash: half a JSON object 1540`, `wrong text, no error 55`, `crash: half a character 5`; buffered `right 2104`.

`el.value` is the cut list as a comma-separated string (`"1610"`), and the element fires `input` on every change. The first real input marks Play.

Expected for named inputs (from the script):

| Cuts | Naive | Buffered |
|---|---|---|
| none | right | right |
| `[1610]` | wrong text, no error: `Your café order is ready ☕. Total: ₹.` | right: `Your café order is ready ☕. Total: ₹120.` |
| `[460]` | wrong text, no error: ` café order is ready ☕. Total: ₹120.` | right |
| `[470]` (inside the `data:` JSON of "Your") | crash: half a JSON object | right |
| `[500]` | crash: half a JSON object | right |
| `[682]` | crash: half a character | right |
| `[450]` (inside the line `event: content_block_delta`) | right | right |
| between events (16 cuts) | right | right |
| every 64 bytes | crash: half a JSON object | right |
| every 1 byte | crash: half a character (no one-byte read starts with `data: `, so nothing is parsed until byte 195 fails to decode; corrected at Stage 2) | right |

The builder should confirm `[470]` and `[1610]` in the browser; `[460]`, `[682]`, every 64 and the four totals were run in Python by the author.

### `<ttft-meter id="meter">` (Play, second half)

Runs the `tiny` local model through `localModel.generate`. Nothing downloads until Load is pressed; show `localModel.info('tiny')` size on the button.

- A prompt field, starting `Once upon a time, there was a little dog who`. A second preset button, **Long prompt**, replaces it with the same sentence preceded by about 150 words of story text the builder writes (any children's story text; it is only there to make the prompt longer).
- **Tokens to write**: 20, 40 (default) or 80. Greedy (`temperature: 0`), so a run is repeatable.
- **Show the text**: a two-way switch, "as each token arrives" or "only when it is finished". The model call is identical in both. Only the rendering differs: in the second mode, collect in `onToken` and render once at the end.
- **Generate** and **Stop** (an `AbortController`; `generate` takes `signal`).
- While running: the text area, and a live line "waiting…" until the first token.
- After each run, add a row to a table: mode, prompt length in tokens (`localModel.tokenize`), time to first token, total time, tokens written, tokens per second after the first (`(n - 1) / ((total - ttft) / 1000)`), and "first thing you saw at" (equal to time to first token in the first mode, to total time in the second). Times from `performance.now()`, started when Generate is pressed and read inside `onToken`. Show milliseconds rounded to 10.
- Under the table, always: "Measured on your machine, by this page, just now. A different run gives different numbers. This is a 3-million-weight story model, not Claude or GPT." On Stop, add a row marked "stopped" with the tokens written so far.
- It fires `ttft-meter:run` `{mode, ttftMs, totalMs, tokens}` and counts as Play input.

No number from this meter is quoted in the lesson, so there is nothing to compare except that the row appears and "first thing you saw at" equals the right column for each mode.

### Flow `sse-pipeline`

`<flow-player flow="sse-pipeline" input-from="#lab" title="Bytes to lines to events to text">`

It runs the buffered parser on a short piece of the stream, so the steps stay few: the bytes from offset **432 to 688**, which are exactly two events, the text deltas `Your` and ` café` (127 + 129 = 256 bytes). Cuts: the lab's cuts that fall strictly inside 432 to 688; if there are none, use `[470, 600, 682]`. Cap at 5 cuts (keep the first five) so the flow stays under about 20 steps.

Layout (wide): four boxes in a row, **chunk** (the bytes just read, mono, long text shortened in the middle), **tail** (the line buffer's leftover bytes), **event in progress** (`event:` and `data:` collected so far), **text on screen**. Narrow: the same four stacked.

Steps, for each chunk in order:

1. "Chunk k arrives: n bytes." The chunk box lights up. `data: {chunk: "<the bytes as text, with half characters shown as their hex bytes>", bytes: n}`.
2. "The buffer joins its tail to the chunk and splits at line feeds: m whole lines, t bytes left over." The tail box shows the new tail. `why`: when the tail ends in half a character, "The tail ends with byte 195, the first half of é. It is not decoded yet." `data: {lines: [...], tail: "..."}`.
3. One step per whole line: "`event: content_block_delta` sets the event name." / "`data: {…}` is added to the data." / "A blank line: the event is complete." On the blank line the event box empties and an arrow goes to the text box; next step: "A text delta: `Your` is appended." `data: {event: {...parsed JSON...}}`.

Two questions (`ask`):

- Before step 2 of the first chunk whose end falls inside a line (with the default cuts, chunk 1, which ends at byte 470): "This chunk ends in the middle of a line. How many whole lines can the buffer hand on?" `kind: number`, `accept`: the real count (default cuts: **1**, the line `event: content_block_delta`). Reveal: "One: the `event:` line ended with a line feed. The 11 bytes after it wait in the tail." (Compute the leftover count from the real chunk; with the default cut at 470 the tail is the bytes 459 to 470, 11 bytes: `data: {"typ`. The builder must print the real value.)
- Before the step where the blank line of the first event arrives: "A blank line arrives. What does the parser do?" choices: "Hand the finished event on" (right), "Ignore it, like a comment", "Close the stream". Reveal: "A blank line is the only thing that ends an event. Until it arrives, nothing reaches your code."

If the lab's cuts leave the default in place, the last step's text box reads `Your café`. Throw `notReady` never: the flow has defaults.

Expected with the default cuts `[470, 600, 682]`: 4 chunks of 38, 130, 82 and 6 bytes. Chunk 3 ends at byte 682, between the two bytes of `é` (195 | 169). After chunk 3 the text on screen is `Your` and the tail holds the unfinished data line of ` café`, ending in byte 195. After chunk 4 the text is `Your café`.

## Numbers and outputs quoted in the prose

Output of `python3 code/8-building/streaming.py`, run once on 2026-12-25 (Python 3, macOS, a laptop):

```
The simulated stream is 2105 bytes. It carries the reply 'Your café order is ready ☕. Total: ₹120.',
which is 40 characters and 45 bytes.

1 to 3. The same stream, cut three ways:
   in one piece       1 chunks   Your café order is ready ☕. Total: ₹120.
   every 7 bytes    301 chunks   Your café order is ready ☕. Total: ₹120.
   every 1 byte    2105 chunks   Your café order is ready ☕. Total: ₹120.

4. Timing, on the invented arrival times:
   first text at 800 ms, finished at 1400 ms, 20 tokens per second while writing

5. One cut, at every possible position:
   naive     {'right': 504, 'crash: half a JSON object': 1540, 'wrong text, no error': 55, 'crash: half a character': 5}
   buffered  {'right': 2104}

   A stream that dies after three pieces:
   naive    -> 'The refund is approved.'   (looks like an answer)
   buffered -> StreamError: ended without message_stop; partial text 'The refund is approved.'
   an error event after the 200 -> StreamError: overloaded_error
   the whole reply would have been 'The refund is approved. It will not be paid until the form is signed.'

6. Anthropic's documented tool stream, cut every 5 bytes:
   [{'id': 'toolu_01T1x1fJ34qAmk2tNTrN7Up6', 'name': 'get_weather', 'input': {'location': 'San Francisco, CA'}}]

7. Line endings:
   LF, CRLF and CR all give the same reply, at chunk sizes 1, 2, 3 and 64
```

| In the prose | Value | Where it comes from |
|---|---|---|
| Size of the simulated stream | 2,105 bytes, 17 events, 11 text deltas | `len(WIRE)`, `len(EVENTS)`, `len(PIECES)` |
| The reply | `Your café order is ready ☕. Total: ₹120.` 40 characters, 45 bytes | script |
| Bytes of stream per byte of reply | 2,105 / 45, "about 47 times" (our arithmetic: 46.8) | script |
| One cut, 2,104 positions, naive | right 504, half a JSON object 1,540, wrong text and no error 55, half a character 5 | script |
| Why 55 | 11 text deltas × 5 cut positions inside the six bytes `data: ` | hand count; matches |
| Why 5 | é has 1 inside position, ☕ 2, ₹ 2 | hand count; matches |
| Naive share that works | 504 of 2,104, "about one in four" (24.0%) | our arithmetic |
| Cut at byte 1610 | naive prints `Your café order is ready ☕. Total: ₹.` with no error | checked in Python (see the cell checks) |
| Cut at byte 682 | naive raises `UnicodeDecodeError` | script |
| Naive with reads of 16, 64, 256, 1,024 bytes | crash: half a JSON object, each time | run in Python |
| Naive with one read of 4,096 bytes, or one read per event | right | run in Python |
| Invented arrival times | first byte 600 ms; first text delta's halves at 700 and 800 ms; `message_stop` at 1,400 ms; 12 output tokens | `ARRIVALS` |
| Exercise "measure both clocks" (was step 4) result | `ttft_ms` 800, `total_ms` 1400, `writing_ms` 600, `tokens_per_second` 20.0 | script |
| Usage in the simulated stream | input 14; output 1 in `message_start`, 12 in `message_delta` | library |
| Dead stream | naive returns `The refund is approved.`; the whole reply is `The refund is approved. It will not be paid until the form is signed.` | script |
| Documented tool stream | 6 `input_json_delta` pieces, the first empty; joined: `{"location": "San Francisco, CA"}`; `output_tokens` 89; text block is 13 deltas | counted in the quoted block |
| Anthropic's basic example | `output_tokens` 1 in `message_start`, 15 in `message_delta`, two text deltas `Hello` and `!` | the quoted block |

## Could not confirm

- **What a client-side cancel costs on Anthropic, exactly.** The support article says a request that "was on track to succeed" is "still charged" when the client disconnects. It does not say whether generation stops, or whether the charge is for the tokens made so far or for the whole reply that would have been made. The lesson says exactly that and tags the rest Not public.
- **What a closed connection costs on OpenAI.** The guides say to close the connection for a synchronous response and that the final usage chunk may not arrive. No page we opened says what is billed. Tagged Not public.
- **Whether Anthropic's servers escape non-ASCII characters in `data:` JSON** (`\u00e9`) or send raw UTF-8. Not documented on the pages opened. The lesson says the simulated stream sends raw UTF-8, and that a parser has to cope either way because the standard requires UTF-8.
- **Whether Anthropic's stream contains SSE comment lines.** The docs mention `ping` events only. The lesson says so.
- **OpenAI's streaming-events reference page** is 2.3 MB and the fetch tool read only its first 100,000 characters, so the per-event field lists were not confirmed. The lesson uses only the event names that the two guides (streaming, function calling) gave.
- **The WHATWG sentence on why comment lines help** was returned as a paraphrase; the lesson quotes only the fragment in quotation marks above.
- **The `EventSource` browser API** (that it cannot send a POST body) is common knowledge but no sentence for it was fetched. The lesson does not mention `EventSource`.
- **A first-party story of a team that chose not to stream**, to pair with LinkedIn: not found.
- **Any timing.** None was measured for a hosted model. The widget's local timings were not run by the author.

## Notes for later stages

- **Stage 2.** No cell was run in Pyodide. All solutions pass and all starters fail in CPython 3 from a terminal, and the wrong answers listed in each check were tried there. `____` in a starter is handled by the page as in other lessons. The cells use only `json` and `uses="sse_stream"`. Check that `b1-cell`, `b2-cell` and the two Go deeper cells print what the prose says. Step 1 should print: 470 bytes in, 10 lines out, 11 waiting; 130, 3, 14; 82, 0, 96; 1423, 38, 0. `b1-cell` cuts the stream 2 × 2,104 times; it took well under a second in CPython and was not timed in Pyodide. If it is slow there, say so.
- **Stage 2.** The widget's wire must be byte-identical to Python's (see Shared data). A lesson may have one widget file only, so embed the strings in it.
- **Stage 3.** Core word count is near the limit. If the walk-through runs over 20 minutes, move "Step 4" to Go deeper last: Predict, Play and Break it all depend on steps 1 to 3 only. The TTFT idea would then live in Play and The idea alone.
- **Stage 4.** Pages marked **extract** need a word-for-word check, above all the WHATWG quotations, the OpenAI moderation sentence (quoted in two fragments) and the LinkedIn quotations.
- **Exam.** 13 questions; pass mark 11 of 13. Question 9 is the trap: no timing of any hosted model is in the lesson.
- **Honest time for the core:** about 21 minutes as first written. After Stage 3 moved step 4 to Go deeper: about 19 minutes. Core prose is about 1,620 words (hints and catch-up cards not counted), with three Code along cells, one question in The idea, two experiments, two widgets and a flow.
- **Later lessons that this one points to and that do not exist yet:** `8-building/errors-and-retries`, `8-building/ux-correction-and-undo`, `7-inference/prefill-and-decode`, `7-inference/kv-cache`, `12-production/measuring-latency`, `12-production/streaming-and-background-jobs`. `8-building/tool-calling` is being written now.
- **A new catch-up card**, `content/catchups/streaming-events.md`, is written for later lessons (errors and retries, the UX lesson). This lesson does not use it.

## Added at Stage 3 (walk-through), 2026-12-25

These passages were not in the sheet as first written. Each was opened by the Stage 4 claim check, and its evidence is in `8-building--streaming--check.md`. The walk-through opened no page itself.

| Claim in the lesson | Passage | Page |
|---|---|---|
| A byte order mark is stripped | "The UTF-8 decode algorithm strips one leading UTF-8 Byte Order Mark (BOM), if any." | WHATWG, 9.2 |
| Fields other than `event`, `data`, `id`, `retry` | "Otherwise / The field is ignored." It applies to a field with any other name, not to `id` or `retry`. | WHATWG, 9.2 |
| `proxy_read_timeout` is about silence | "The timeout is set only between two successive read operations, not for the transmission of the whole response. If the proxied server does not transmit anything within this time, the connection is closed." | nginx, ngx_http_proxy_module |
| A dropped connection may not raise | "If the server closes the connection in mid-stream, the stream ends with no error. Check that a `message_stop` event arrived." (the PHP tab) | Anthropic, Claude API errors |
| `input_tokens` can grow in `message_delta` | The web search example has `input_tokens` 2679 in `message_start` and 10682 in the `usage` of `message_delta`. | Anthropic, Streaming messages |
| One delta can hold many words | The delta ` the current weather in New York City for you` is in a different sample from the delta `Hello`. | Anthropic, Streaming messages |
| LinkedIn on load | "TimeToFirstToken (TTFT) & TimeBetweenTokens (TBT) increase with utilization." About models they ran themselves. | LinkedIn Engineering |
| OpenAI's SDK and retries | "Either error can occur after HTTP 200 while you read a stream" and "account for any retries the SDK has already made". The page does not say the SDK never retries a stream, so the lesson now names Anthropic's SDK only. | OpenAI, Error codes |

Two glosses were added without a quotation, as plain definitions: strict tools ("a setting that forces a call's arguments to fit the tool's schema", as the lessons on tool calling and structured output describe it) and HTTP chunking ("the way a server sends a body whose length it does not know yet, block by block").
