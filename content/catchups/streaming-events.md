---
id: streaming-events
title: A streamed reply and its events
lesson: 8-building/streaming~the-idea
check: A streamed reply had status 200. Some text arrived, then the connection closed and no end event came. Is the text a finished answer? Answer yes or no.
answer: no|No|not finished|it is not
---
With `"stream": true` in the request, a model's API sends the reply while it is being written. It is still one HTTP response with status 200. Its body arrives in pieces, as server-sent events: a few lines of text each, ended by a blank line.

```
event: content_block_delta
data: {"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": "Hello"}}

```

Each text event carries a delta: only the new piece. Your code adds the pieces up. On Anthropic's API the stop reason and the final count of output tokens come near the end, in `message_delta`, and the last event is `message_stop`.

Three things follow:

- **The text is a draft until the end event.** A stream can finish, send an `error` event after the 200, or just stop. Only the first is a reply.
- **The network cuts the bytes anywhere**, even inside a line or a character. A reader keeps the unfinished part and joins it to the next read. The vendor's SDK does this for you.
- **Streaming changes when the first text appears, not when the last does.** The wait for the first text is the time to first token.
