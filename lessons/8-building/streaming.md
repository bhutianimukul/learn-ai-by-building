---
id: 8-building/streaming
title: Streaming
build: A parser for server-sent events that survives a cut anywhere, a reply that is only trusted when the stream says it is finished, and your own time to first token against total time.
minutes: 20
moving: true
checked: 2026-12-25
review_after: 2027-01-24
needs: ["api-request", "generate-loop", "bytes-and-unicode", "stop-reason"]
widget: streaming
sources:
  - WHATWG, HTML Living Standard, 9.2 Server-sent events | https://html.spec.whatwg.org/multipage/server-sent-events.html | last updated 2026-12-21
  - Anthropic, Streaming messages | https://platform.claude.com/docs/en/build-with-claude/streaming | opened 2026-12-25
  - Anthropic, Handle errors | https://platform.claude.com/docs/en/api/handle-errors | opened 2026-12-25
  - Anthropic, Claude API errors | https://platform.claude.com/docs/en/api/errors | opened 2026-12-25
  - Anthropic, Streaming refusals | https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/handle-streaming-refusals | opened 2026-12-25
  - Anthropic, Reducing latency | https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-latency | opened 2026-12-25
  - Anthropic support, How do I pay for my Claude API usage? | https://support.claude.com/en/articles/8977456-how-do-i-pay-for-my-claude-api-usage | opened 2026-12-25
  - OpenAI, Streaming API responses | https://developers.openai.com/api/docs/guides/streaming-responses | opened 2026-12-25
  - OpenAI, Function calling | https://developers.openai.com/api/docs/guides/function-calling | opened 2026-12-25
  - OpenAI, Error codes | https://developers.openai.com/api/docs/guides/error-codes | opened 2026-12-25
  - OpenAI, Background mode | https://developers.openai.com/api/docs/guides/background | opened 2026-12-25
  - OpenAI, Chat Completions streaming events | https://developers.openai.com/api/reference/resources/chat/subresources/completions/streaming-events/ | opened 2026-12-25
  - nginx, ngx_http_proxy_module | https://nginx.org/en/docs/http/ngx_http_proxy_module.html | opened 2026-12-25
  - LinkedIn Engineering, Musings on building a Generative AI product | https://www.linkedin.com/blog/engineering/generative-ai/musings-on-building-a-generative-ai-product | 2024-04-25
---

A model writes its reply one [[token]] at a time. With [[streaming]] on, the API sends each piece as soon as it exists, so a person starts reading after a second instead of staring at a spinner for ten. The price is that your code now receives a reply in fragments, cut by the network wherever it likes, and it may never receive the end. In this lesson you build the reader for that: bytes to lines, lines to events, events to a message you only trust when the stream says it is finished.

### What runs on this page

- **The stream is simulated.** We wrote its 2,105 bytes ourselves, in the event format Anthropic documents. No model made them and no server sent them.
- **The parsers are real code**, run on those bytes: yours in Python, and the same two in the box under Play.
- **The vendors' real event sequences are quotations** from their documentation, labelled as such.
- **The only timings of a model are your own.** The meter under Play runs a tiny story model in your browser and times it. We had no API key, so this page claims no timing for Claude or GPT.

## Predict

A model's reply ends with `Total: ₹120.` It is sent as a series of small messages called events. Each event is two lines of text: a name, and a line that starts with `data:` and carries one piece of the reply.

Your program gets the bytes in two reads from the network. Its code assumes that each read holds whole events. The cut between the two reads falls in the middle of the word `data`, in the event that carries `120`.

<predict-q id="p-cut" kind="choice">

What does the user see?

- The whole reply. A cut there is harmless
- The program crashes with a parse error
- <span data-correct>`Total: ₹.` The amount is gone, and nothing reports an error</span>
- `Total: ₹120.` with a strange character in it

<div slot="reveal">

**The amount is gone and nothing complains.** The first read ends with `dat`, the second starts with `a: {…}`. Neither half looks like a `data:` line, so the code skips both, and the event that carried `120` is never seen.

Of the 2,104 places where one cut can fall in this stream, 55 do this. Another 1,545 crash. You will count them yourself.

</div>
</predict-q>

## Play

The box holds the simulated stream and two parsers. The **naive** one treats every read as whole events. The **buffered** one is what you build below. A cut is a place where one read ends and the next begins.

1. The box opens with one cut at byte **1610**. Read what each parser printed.
2. Press **Middle of é**. The letter `é` is two bytes, and the cut is between them. What does the naive parser do now?
3. Press **Between events**: 16 cuts, each exactly where an event ends. Both parsers are right. This is the case the naive one was written for.

<sse-lab id="lab"></sse-lab>

The player shows the buffered parser slowly, on two events of the stream and the cuts you chose. Press **Middle of é** in the box first, so the player has a cut inside a character to work on. Then press play. It stops twice to ask you a question.

<flow-player flow="sse-pipeline" input-from="#lab" title="Bytes to lines to events to text"></flow-player>

Now the reason anyone streams. The meter below runs a real, tiny model in your browser: 3 million [[weights]], trained on children's stories, about 23 MB. Load it, press **Generate**, then switch **Show the text** to "only when it is finished" and generate again. The model does the same work both times. Compare the column **first thing you saw at**.

<ttft-meter id="meter"></ttft-meter>

## The idea

<catch-up id="api-request">

In this lesson: the request is the same `POST`, with one more field in the body, `"stream": true`. The response is still one HTTP response with status 200. Only its body changes: it arrives slowly, in pieces, for as long as the model is writing.

</catch-up>

<catch-up id="generate-loop">

In this lesson: the loop makes one token per pass. Streaming sends the text out while the loop is still running. One piece of a stream can hold several tokens.

</catch-up>

The body of a streamed reply is text in a format called [[server-sent events|server-sent-events]], SSE for short. It is a web standard, older than today's chat models. One [[event|stream-event]] is a few lines, and a blank line ends it:

```
event: content_block_delta
data: {"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": " café"}}

```

That event carries one piece of the reply, ` café`. A piece is called a [[delta]]: it holds only what is new, and you add it to what you have. The simulated stream has 17 events, and 11 of them are text deltas.

Four rules of the format are all a model's stream needs:

| A line that… | means |
|---|---|
| is `name: value` | a field. Split at the **first** colon and drop **one** space after it |
| starts with `:` | a comment. Ignore it |
| is empty | the event is complete. Hand it on |
| has a name you do not know | ignore it |

<predict-q id="i-colon" kind="choice">

A line arrives: `data: {"a": "b: c"}`. By the first rule, what is the value of the field?

- `{"a"`
- <span data-correct>`{"a": "b: c"}`</span>
- `{"a": "b: c"}` with a space in front
- `c"}`

<div slot="reveal">

**`{"a": "b: c"}`.** JSON is full of colons, so only the first colon of the line counts. One space after it is dropped. You write these two rules in step 2.

</div>
</predict-q>

Your program does not receive events, though. It receives **bytes**, in reads of whatever size the network delivered. A read can end anywhere.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="A common mistake, crossed out: one read from the network is one event. The right version: a read is any slice of the bytes, so keep what is unfinished and wait.">
  <text x="12" y="34" font-size="22">one read = one event</text>
  <path class="ink no" d="M6 30 L232 22"/>
  <text x="246" y="34" font-size="17" class="soft">works on your laptop</text>
  <path class="ink" d="M40 48 L40 72 M33 64 L40 74 L47 64"/>
  <text x="12" y="104" font-size="22">one read = any slice of bytes</text>
  <path class="ink hl" d="M10 113 Q150 120 300 112"/>
  <text x="12" y="146" font-size="18">…"text": " caf</text>
  <path class="ink" d="M150 126 L150 156"/>
  <text x="160" y="146" font-size="18">é"}}</text>
  <text x="12" y="176" font-size="15" class="soft">keep the unfinished part. wait for the rest.</text>
</svg>
</figure>

So the reader is three small layers, and each one keeps the part it cannot finish yet:

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 300" role="img" aria-label="Three layers. Bytes become lines: keep the tail after the last line feed. Lines become events: wait for the blank line. Events become a message: wait for message_stop.">
  <text x="14" y="30" font-size="20">bytes</text>
  <path class="ink" d="M40 40 L40 70 M33 62 L40 72 L47 62"/>
  <text x="58" y="62" font-size="15" class="soft">keep the tail after the last ↵</text>
  <text x="14" y="100" font-size="20">lines</text>
  <path class="ink" d="M40 110 L40 140 M33 132 L40 142 L47 132"/>
  <text x="58" y="132" font-size="15" class="soft">wait for the blank line</text>
  <text x="14" y="170" font-size="20">events</text>
  <path class="ink" d="M40 180 L40 210 M33 202 L40 212 L47 202"/>
  <text x="58" y="202" font-size="15" class="soft">wait for message_stop</text>
  <text x="14" y="242" font-size="20">a message you can trust</text>
  <path class="ink hl" d="M12 250 Q120 257 236 249"/>
  <text x="14" y="282" font-size="15" class="soft">each layer waits for its own "done"</text>
</svg>
</figure>

<catch-up id="bytes-and-unicode">

In this lesson: `é` is the two bytes `195 169`. A read can end after `195`. Those bytes are not text until `169` arrives.

</catch-up>

One fact makes the first layer easy. Every byte of a multi-byte character is 128 or more, and a line feed is byte 10. So a line feed never hides inside a character. Split the **bytes** at line feeds first, decode whole lines after, and half a character simply waits with the rest of its line.

**What streaming buys, in numbers.** Suppose the first text arrives 800 ms after you send the request and the last event at 1,400 ms. These two numbers are invented for the arithmetic.

<figure class="hand-note">
<svg viewBox="0 0 460 150" role="img" aria-label="A timeline from 0 to 1400 milliseconds. With streaming the user sees the first text at 800. Without streaming the user sees nothing until 1400. The total is the same.">
  <path class="ink" d="M20 70 L430 70"/>
  <path class="ink" d="M20 62 L20 78 M254 62 L254 78 M430 62 L430 78"/>
  <text x="12" y="100" font-size="16">0 ms</text>
  <text x="228" y="100" font-size="16">800</text>
  <text x="400" y="100" font-size="16">1400</text>
  <text x="150" y="40" font-size="18">first text: streaming</text>
  <path class="ink hl" d="M254 46 L254 60"/>
  <text x="262" y="130" font-size="18">first text: no streaming</text>
  <path class="ink" d="M430 112 L430 82"/>
  <text x="20" y="130" font-size="15" class="soft">same total. earlier start.</text>
</svg>
</figure>

The wait before the first piece of text is the [[time to first token|time-to-first-token]], TTFT. Streaming does not make the reply finish sooner: the total is 1,400 ms both ways. It moves the moment the person can start reading from 1,400 ms to 800. Count to the first **text**, not the first byte: a stream opens with events that carry no text.

It is `tail -f` on a log file: you read lines as they are written. The comparison stops at trust. A log line, once written, is a fact. A streamed sentence is a draft until the stream ends: the reply can still be cut off, [[refused|refusal]] or broken by an error after your user has read half of it.

## Code along

Three steps. Each cell has gaps marked `____`. Replace them and press **Run**. The simulated stream is loaded for you as `WIRE`, a `bytes` object. `split_at(WIRE, [460])` cuts it into two chunks at byte 460, and `every(WIRE, 7)` cuts it every 7 bytes.

### Step 1: bytes to lines

`feed` takes whatever bytes arrived and returns the lines that are now complete. Whatever follows the last line feed is not a line yet.

<py-cell id="s1-lines" title="Step 1 · LineBuffer" uses="sse_stream">
<script type="text/x-python" data-part="starter">
class LineBuffer:
    def __init__(self):
        self.tail = b""                      # bytes of a line that has not ended yet

    def feed(self, chunk):
        data = ____                          # what was left over, then the new bytes
        pieces = data.split(b"\n")           # split the BYTES first, decode after
        self.tail = ____                     # the last piece has no line feed after it yet
        return [p.decode("utf-8") for p in pieces[:-1]]

buffer = LineBuffer()
for chunk in split_at(WIRE, [470, 600, 682]):          # 682 is between the two bytes of é
    lines = buffer.feed(chunk)
    print(f"{len(chunk):5} bytes in -> {len(lines):2} whole lines out, {len(buffer.tail):3} bytes waiting")
</script>
<script type="text/x-python" data-part="solution">
class LineBuffer:
    def __init__(self):
        self.tail = b""                      # bytes of a line that has not ended yet

    def feed(self, chunk):
        data = self.tail + chunk             # what was left over, then the new bytes
        pieces = data.split(b"\n")           # split the BYTES first, decode after
        self.tail = pieces[-1]               # the last piece has no line feed after it yet
        return [p.decode("utf-8") for p in pieces[:-1]]

buffer = LineBuffer()
for chunk in split_at(WIRE, [470, 600, 682]):          # 682 is between the two bytes of é
    lines = buffer.feed(chunk)
    print(f"{len(chunk):5} bytes in -> {len(lines):2} whole lines out, {len(buffer.tail):3} bytes waiting")
</script>
<script type="text/x-python" data-part="check">
_b = LineBuffer()
assert _b.feed(b"event: pi") == [], "A chunk with no line feed in it holds no whole line yet, so feed should return []."
_got = _b.feed(b"ng\ndata: {")
assert _got == ["event: ping"], f"After b'event: pi' and then b'ng\\ndata: {{', the first whole line is 'event: ping'. You returned {_got}. The left-over bytes come first, then the new chunk: self.tail + chunk."
_got = _b.feed(b'"a": 1}\n')
assert _got == ['data: {"a": 1}'], f"The unfinished line b'data: {{' should have waited in self.tail and been joined to the next chunk. You returned {_got}. Keep the last piece of the split: self.tail = pieces[-1]."
_b = LineBuffer()
assert _b.feed("data: caf".encode() + b"\xc3") == [], "Half a line, ending in half a character, gives no line yet."
assert _b.feed(b"\xa9\n") == ["data: café"], "The two bytes of é arrived in different chunks. They must be joined before decoding."
_b, _lines = LineBuffer(), []
for _i in range(len(WIRE)):
    _lines += _b.feed(WIRE[_i:_i + 1])
assert _lines == WIRE.decode("utf-8").split("\n")[:-1], "Fed one byte at a time, the buffer should give exactly the lines of the stream."
assert _b.tail == b"", "After the whole stream, nothing should be left in the tail."
</script>
<div data-hint>If you see <code>UnicodeDecodeError</code>: a line was decoded with half of <code>é</code> in it. The half that arrived earlier was not joined on. The bytes to split are the old left-over followed by the new chunk: <code>self.tail + chunk</code>.</div>
<div data-hint><code>pieces[-1]</code> is whatever came after the last line feed. If the data ended with a line feed, it is the empty bytes <code>b""</code>, which is exactly right. If you see <code>TypeError: can only concatenate list (not "bytes") to list</code>, the mistake is two lines below the one it names: <code>self.tail</code> was given a list. It must be one piece, <code>pieces[-1]</code>, not <code>pieces</code> or a slice of it.</div>
</py-cell>

Read the third line of the output: 82 bytes in, no lines out, 96 bytes waiting. That chunk ended in the middle of `é`, and no error came. The half character waited in `tail` with the rest of its line.

### Step 2: lines to events

One event is built from several lines and handed on when the blank line arrives.

<py-cell id="s2-events" title="Step 2 · EventParser" uses="sse_stream">
<script type="text/x-python" data-part="starter">
class EventParser:
    def __init__(self):
        self.event, self.data = "", []

    def feed_line(self, line):
        if line == "":                               # a blank line: the event is complete
            event, data = self.event, self.data
            self.event, self.data = "", []
            if not data:
                return None                          # the standard: no data, no event
            return {"event": event, "data": "\n".join(data)}
        if line.startswith(":"):
            return None                              # a comment
        name, _, value = line.partition(____)        # split at the FIRST colon only
        if value.startswith(" "):
            value = ____                             # drop that one space, and only that one
        if name == "event":
            self.event = value
        elif name == "data":
            ____                                     # keep it: one event may have several data lines
        return None

parser = EventParser()
for line in WIRE.decode("utf-8").split("\n")[:12]:
    event = parser.feed_line(line)
    if event:
        print(event["event"], "->", event["data"][:60])
</script>
<script type="text/x-python" data-part="solution">
class EventParser:
    def __init__(self):
        self.event, self.data = "", []

    def feed_line(self, line):
        if line == "":                               # a blank line: the event is complete
            event, data = self.event, self.data
            self.event, self.data = "", []
            if not data:
                return None                          # the standard: no data, no event
            return {"event": event, "data": "\n".join(data)}
        if line.startswith(":"):
            return None                              # a comment
        name, _, value = line.partition(":")         # split at the FIRST colon only
        if value.startswith(" "):
            value = value[1:]                        # drop that one space, and only that one
        if name == "event":
            self.event = value
        elif name == "data":
            self.data.append(value)                  # keep it: one event may have several data lines
        return None

parser = EventParser()
for line in WIRE.decode("utf-8").split("\n")[:12]:
    event = parser.feed_line(line)
    if event:
        print(event["event"], "->", event["data"][:60])
</script>
<script type="text/x-python" data-part="check">
def _run(lines):
    _p, _out = EventParser(), []
    for _l in lines:
        _e = _p.feed_line(_l)
        if _e is not None:
            _out.append(_e)
    return _out

_got = _run(["event: ping", 'data: {"type": "ping"}', ""])
assert len(_got) == 1, f"Three lines ending in a blank line are one event. You returned {len(_got)} events. Is the value of the data line being kept? self.data.append(value)"
assert "\n" not in _got[0]["data"], f"The data came back with a line feed between its characters: {_got[0]['data'][:20]!r}. self.data must stay a list. Use self.data.append(value), not self.data = value or +=."
assert _got[0] == {"event": "ping", "data": '{"type": "ping"}'}, f"Expected the event name 'ping' and the data '{{\"type\": \"ping\"}}'. You returned {_got[0]}. partition(\":\") splits at the first colon, and value[1:] drops the one space after it."
_got = _run(['data: {"a": "b: c"}', ""])
assert _got and _got[0]["data"] == '{"a": "b: c"}', f"JSON is full of colons. Only the first colon of the line separates the name from the value. You returned {_got}."
_got = _run(["data:no space", ""])
assert _got and _got[0]["data"] == "no space", f"The space after the colon is optional: 'data:no space' is a data line too. You returned {_got}. Split at \":\" alone, not at \": \"."
_got = _run(["data:  two spaces", ""])
assert _got and _got[0]["data"] == " two spaces", f"Only ONE space is dropped, so 'data:  two spaces' keeps one. You returned {_got[0]['data']!r}. Use value[1:], not strip() or lstrip()."
_got = _run(["data: first", "data: second", ""])
assert _got and _got[0]["data"] == "first\nsecond", f"Two data lines in one event are joined with a line feed: 'first\\nsecond'. You returned {_got}. Append each value to the list."
assert _run([": keep-alive", "", "event: ping", ""]) == [], "A comment, and an event with no data line, hand nothing on."
assert len(_run(WIRE.decode("utf-8").split("\n"))) == 17, "The simulated stream holds 17 events."
</script>
<div data-hint><code>"a: b: c".partition(":")</code> gives <code>("a", ":", " b: c")</code>: everything after the first colon stays together.</div>
<div data-hint>One character off the front of a string is <code>value[1:]</code>. To keep a data line: <code>self.data.append(value)</code>. If you see <code>TypeError: string indices must be integers</code> from the loop at the bottom, <code>feed_line</code> returned a string for a data line. A data line is stored, not returned: only the blank line returns an event.</div>
</py-cell>

### Step 3: events to a message

This layer belongs to one vendor: the event names below are the ones Anthropic documents. Text deltas are added up. The last events say why the model stopped and how many tokens you pay for.

<catch-up id="stop-reason">

In this lesson: in a stream the stop reason is not at the top. It arrives in a `message_delta` event near the end, after all the text. Until then you do not know whether the text is a whole answer.

</catch-up>

<py-cell id="s3-reply" title="Step 3 · Reply" uses="sse_stream" needs="s1-lines,s2-events">
<script type="text/x-python" data-part="starter">
import json

class StreamError(Exception):
    def __init__(self, why, partial=""):
        super().__init__(why)
        self.why, self.partial = why, partial

class Reply:
    def __init__(self):
        self.text, self.stop_reason, self.usage, self.done = "", None, {}, False

    def on(self, event):
        data = json.loads(event["data"])
        kind = data["type"]
        if kind == "content_block_delta" and data["delta"]["type"] == "text_delta":
            self.text += ____                                # the new piece of text
        elif kind == "message_start":
            self.usage.update(data["message"]["usage"])      # input_tokens, and output_tokens so far
        elif kind == "message_delta":
            self.stop_reason = data["delta"]["stop_reason"]
            self.usage["output_tokens"] = ____               # this count is cumulative: it is the total so far
        elif kind == "message_stop":
            self.done = True
        elif kind == "error":                                # it arrives after the status was already 200
            raise StreamError(data["error"]["type"], self.text)
        # ping, and any event type added next year: ignored on purpose

    def finish(self):
        if ____:                                             # did the stream say it was finished?
            raise StreamError("ended without message_stop", self.text)
        return {"text": self.text, "stop_reason": self.stop_reason, "usage": self.usage}

def read_stream(chunks, show=None):
    lines, parser, reply = LineBuffer(), EventParser(), Reply()
    for chunk in chunks:
        for line in lines.feed(chunk):
            event = parser.feed_line(line)
            if event is None:
                continue
            before = len(reply.text)
            reply.on(event)
            if show and len(reply.text) > before:
                show(reply.text[before:])                    # render each piece as it arrives
    return reply.finish()

message = read_stream(every(WIRE, 7), show=lambda piece: print(repr(piece), end=" "))
print()
print(message)
</script>
<script type="text/x-python" data-part="solution">
import json

class StreamError(Exception):
    def __init__(self, why, partial=""):
        super().__init__(why)
        self.why, self.partial = why, partial

class Reply:
    def __init__(self):
        self.text, self.stop_reason, self.usage, self.done = "", None, {}, False

    def on(self, event):
        data = json.loads(event["data"])
        kind = data["type"]
        if kind == "content_block_delta" and data["delta"]["type"] == "text_delta":
            self.text += data["delta"]["text"]               # the new piece of text
        elif kind == "message_start":
            self.usage.update(data["message"]["usage"])      # input_tokens, and output_tokens so far
        elif kind == "message_delta":
            self.stop_reason = data["delta"]["stop_reason"]
            self.usage["output_tokens"] = data["usage"]["output_tokens"]   # this count is cumulative: it is the total so far
        elif kind == "message_stop":
            self.done = True
        elif kind == "error":                                # it arrives after the status was already 200
            raise StreamError(data["error"]["type"], self.text)
        # ping, and any event type added next year: ignored on purpose

    def finish(self):
        if not self.done:                                    # did the stream say it was finished?
            raise StreamError("ended without message_stop", self.text)
        return {"text": self.text, "stop_reason": self.stop_reason, "usage": self.usage}

def read_stream(chunks, show=None):
    lines, parser, reply = LineBuffer(), EventParser(), Reply()
    for chunk in chunks:
        for line in lines.feed(chunk):
            event = parser.feed_line(line)
            if event is None:
                continue
            before = len(reply.text)
            reply.on(event)
            if show and len(reply.text) > before:
                show(reply.text[before:])                    # render each piece as it arrives
    return reply.finish()

message = read_stream(every(WIRE, 7), show=lambda piece: print(repr(piece), end=" "))
print()
print(message)
</script>
<script type="text/x-python" data-part="check">
try:
    _m = read_stream([WIRE])
except StreamError as _e:
    raise AssertionError(f"The whole stream, which ends with message_stop, raised StreamError('{_e.why}'). finish() should raise only when the stream did NOT finish: `if not self.done`.")
assert _m["text"] == REPLY, f"The text should be the eleven pieces joined: {REPLY!r}. You returned {_m['text']!r}. The new piece is data['delta']['text']."
assert _m["usage"].get("output_tokens") != 13, "output_tokens is 13: you added the count in message_delta (12) to the count in message_start (1). The count in message_delta is cumulative. It is already the total, so replace the old value with data['usage']['output_tokens']."
assert _m["usage"] == {"input_tokens": 14, "output_tokens": 12}, f"usage should be 14 input tokens and 12 output tokens. You returned {_m['usage']}."
assert _m["stop_reason"] == "end_turn", f"The stop reason of this stream is end_turn. You returned {_m['stop_reason']!r}."
assert read_stream(every(WIRE, 1)) == read_stream([WIRE]), "Cut into single bytes, the stream should give the same message."
try:
    _bad = read_stream([CUT_WIRE])
    raise AssertionError(f"CUT_WIRE is a stream whose connection closed after three pieces, with no message_stop. read_stream returned {_bad['text']!r} as if it were a finished answer. finish() must raise StreamError when self.done is still False.")
except StreamError as _e:
    assert _e.partial == "The refund is approved.", "The StreamError should carry the text received so far in .partial, so the caller can decide what to do with it."
try:
    read_stream([ERROR_WIRE])
    raise AssertionError("ERROR_WIRE contains an error event. read_stream should raise StreamError.")
except StreamError as _e:
    assert _e.why == "overloaded_error", f"The error's type should be in .why. Yours: {_e.why!r}."
try:
    _bad = read_stream([WIRE[:WIRE.index(b"event: message_stop")]])
    raise AssertionError("This stream lost its connection after message_delta and just before message_stop. It has a stop reason, and read_stream accepted it as finished. A stop reason is not the end of the stream: only message_stop is. finish() must test self.done, not self.stop_reason.")
except StreamError:
    pass
_r = Reply()
_r.on({"event": "something_new", "data": '{"type": "something_new", "x": 1}'})
assert _r.text == "", "An event type this code has never seen must be ignored, not raise."
</script>
<div data-hint>Print one event's data to see its shape: the text of a delta is at <code>data["delta"]["text"]</code>, and the count in the last-but-one event at <code>data["usage"]["output_tokens"]</code>.</div>
<div data-hint><code>finish()</code> must complain when <code>self.done</code> is still <code>False</code>: <code>if not self.done:</code>. If the last line of the cell stops with <code>StreamError: ended without message_stop</code>, your condition is the wrong way round: it raises for a stream that did finish.</div>
</py-cell>

The stream was cut every 7 bytes, into 301 chunks, and the eleven pieces came out whole. `finish()` is the important method: a connection that closes is not the same as a reply that ended.

That is the whole reader. Measuring its two clocks in code, the first text and the last event, is an exercise in Go deeper.

## Break it

<break-it id="b1">

**Experiment 1: cut it everywhere.** Below is the naive parser from Play: decode each read, split at blank lines, parse every `data: ` line. Put one cut at each of the 2,104 possible positions, one position per run, and count what happens.

<predict-q id="b1-p" kind="choice">

At how many of the 2,104 positions does the naive parser still print the right reply?

- Nearly all of them
- About half
- <span data-correct>About one in four</span>
- None

</predict-q>

<py-cell id="b1-cell" uses="sse_stream" needs="s1-lines,s2-events,s3-reply">
<script type="text/x-python" data-part="starter">
import json

def naive(chunks):
    text = ""
    for chunk in chunks:
        for block in chunk.decode("utf-8").split("\n\n"):        # each read = whole events?
            for line in block.split("\n"):
                if line.startswith("data: "):
                    data = json.loads(line[6:])
                    if data["type"] == "content_block_delta":
                        text += data["delta"]["text"]
    return text

def outcome(parse, chunks):
    try:
        got = parse(chunks)
    except UnicodeDecodeError:
        return "crash: half a character"
    except json.JSONDecodeError:
        return "crash: half a JSON object"
    return "right" if got == REPLY else "wrong text, no error"

for name, parse in [("naive", naive), ("yours", lambda chunks: read_stream(chunks)["text"])]:
    counts = {}
    for cut in range(1, len(WIRE)):
        kind = outcome(parse, split_at(WIRE, [cut]))
        counts[kind] = counts.get(kind, 0) + 1
    print(name, counts)

print()
print("naive, cut at 1610:", naive(split_at(WIRE, [1610])))
print("naive, one read per event:", outcome(naive, EVENTS))
print("naive, reads of 64 bytes: ", outcome(naive, every(WIRE, 64)))
</script>
</py-cell>

<div slot="why">

**504 of 2,104, about one in four.** The naive parser survives a cut only where it happens to fall between lines, inside an `event:` line, which it never reads, or inside the `data: ` of an event that carries no text.

- **1,540 positions** are inside the JSON of a `data:` line. Half an object does not parse, and it crashes.
- **5 positions** are inside a character: one inside `é`, two inside `☕`, two inside `₹`. It crashes while decoding.
- **55 positions** are inside the six bytes `data: ` of a text delta: 11 deltas times 5 positions. Neither half matches, the piece is skipped, and the reply is wrong with no error. At byte 1610 the lost piece is `120`.

Your parser is right at all 2,104.

The last two lines are why this bug ships. With one read per event the naive parser is right, and in a quick test that can be what arrives. Nothing promises it. A proxy or a slow connection re-cuts the bytes. The crash is the lucky case. The 55 are the dangerous ones: a wrong answer that looks fine.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the stream that just stops.** The status was 200. Three pieces arrive: `The refund`, ` is approved`, `.` Then the connection closes. No error event, no exception from the network library, no more bytes.

<predict-q id="b2-p" kind="choice">

What should your code report?

- A finished answer: `The refund is approved.` The status was 200 and the sentence is complete
- <span data-correct>A failed reply, with the partial text kept aside</span>
- Nothing yet. Wait for more bytes
- A refusal

</predict-q>

<py-cell id="b2-cell" uses="sse_stream" needs="s1-lines,s2-events,s3-reply">
<script type="text/x-python" data-part="starter">
import json

def naive(chunks):                                   # the same naive parser as in experiment 1
    text = ""
    for chunk in chunks:
        for block in chunk.decode("utf-8").split("\n\n"):
            for line in block.split("\n"):
                if line.startswith("data: "):
                    data = json.loads(line[6:])
                    if data["type"] == "content_block_delta":
                        text += data["delta"]["text"]
    return text

print("naive:", repr(naive([CUT_WIRE])))

for name, wire in [("connection closed", CUT_WIRE), ("error event", ERROR_WIRE), ("whole stream", REFUND_WIRE)]:
    try:
        print(f"{name}: ok -> {read_stream([wire])['text']!r}")
    except StreamError as e:
        print(f"{name}: StreamError({e.why!r}), partial text {e.partial!r}")
</script>
</py-cell>

<div slot="why">

**A failed reply.** The naive parser returns `The refund is approved.` and nothing marks it as unfinished. The whole reply was `The refund is approved. It will not be paid until the form is signed.`

A stream has three ways to end, and only one is a reply:

| The stream… | What arrives | Your code |
|---|---|---|
| finished | `message_delta` with a stop reason, then `message_stop` | read the stop reason, then use the text |
| broke on the server | an `error` event, after the 200 | fail, keep the partial text aside |
| lost its connection | nothing | fail: no `message_stop` arrived |

Your `finish()` covers the third row with one line. The status code was sent before the reply was written, so it cannot tell you how the reply ended. What to do after the failure is the next lesson: [Errors, timeouts and retries](#/l/8-building/errors-and-retries).

</div>
</break-it>

## In real models

What lasts, on both APIs compared here:

- **A streamed reply is one HTTP response whose body arrives slowly.** The format is server-sent events for both Anthropic's Messages API and OpenAI's Responses API. <claim-tag kind="documented"></claim-tag>
- **The events are the vendor's own.** The SSE layer you built in steps 1 and 2 is the same everywhere. Step 3 is rewritten for each API.
- **The end is an event, not a closed socket.** On both APIs one event means "this reply is whole", and both vendors document that a stream can stop without it. OpenAI's older Chat Completions stream is shaped differently: chunks with a `finish_reason`, not named events.
- **Unknown event types are normal.** Ignore them. Do not crash on them.
- **Use the vendor's SDK in production.** Anthropic's page says so directly: "Use the client SDKs when using streaming mode. However, if you are building a direct API integration, you need to handle these events yourself." You built the parser to know what the SDK does, and what a proxy in front of it can break.

<right-now checked="2026-12-25">

**Anthropic's event sequence, from the documentation.** This is the example response on the page "Streaming messages", copied exactly. It is the vendor's sample, not something we received. <claim-tag kind="documented"></claim-tag>

```
event: message_start
data: {"type": "message_start", "message": {"id": "msg_1nZdL29xx5MUA1yADyHTEsnR8uuvGzszyY", "type": "message", "role": "assistant", "content": [], "model": "claude-opus-5-6", "stop_reason": null, "stop_sequence": null, "usage": {"input_tokens": 25, "output_tokens": 1}}}

event: content_block_start
data: {"type": "content_block_start", "index": 0, "content_block": {"type": "text", "text": ""}}

event: ping
data: {"type": "ping"}

event: content_block_delta
data: {"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": "Hello"}}

event: content_block_delta
data: {"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": "!"}}

event: content_block_stop
data: {"type": "content_block_stop", "index": 0}

event: message_delta
data: {"type": "message_delta", "delta": {"stop_reason": "end_turn", "stop_sequence":null}, "usage": {"output_tokens": 15}}

event: message_stop
data: {"type": "message_stop"}
```

| Event | What the same page says about it |
|---|---|
| `message_start` | "contains a `Message` object with empty `content`" |
| `content_block_start` / `_delta` / `_stop` | "Each content block has an `index` that corresponds to its index in the final Message `content` array." |
| `message_delta` | "The token counts shown in the `usage` field of the `message_delta` event are *cumulative*." |
| `ping` | "Event streams might also include any number of `ping` events." |
| `error` | "during periods of high usage, you might receive an `overloaded_error`, which would normally correspond to an HTTP 529 in a non-streaming context" |
| anything else | "new event types may be added, and your code should handle unknown event types gracefully." |

One more thing about `usage`. When the model uses tools that run on Anthropic's servers, such as web search, `message_delta` also carries `input_tokens`, and it can be larger than the count in `message_start`: 2679 at the start and 10682 at the end in the page's web search example. Take the later value. The `Reply` of step 3 replaces only `output_tokens`, which is enough for a reply without such tools.

The error event, as the page prints it:

```
event: error
data: {"type": "error", "error": {"type": "overloaded_error", "message": "Overloaded"}}
```

**Tool input arrives as pieces of a JSON string.** From the same page's tool example: <claim-tag kind="documented"></claim-tag>

```
event: content_block_delta
data: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":"{\"location\":"}}

event: content_block_delta
data: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":" \"San"}}
```

"To support maximum granularity, the deltas are *partial JSON strings*, whereas the final `tool_use.input` is always an *object*." No single piece is valid JSON. Go deeper joins them.

**OpenAI's Responses API, for contrast.** Its guide says: "The Responses API uses semantic events for streaming." The names differ and the three layers do not. <claim-tag kind="documented"></claim-tag>

| What you need | Anthropic, Messages API | OpenAI, Responses API |
|---|---|---|
| A piece of text | `content_block_delta` with a `text_delta` | `response.output_text.delta` |
| A piece of tool input | `content_block_delta` with an `input_json_delta` | `response.function_call_arguments.delta` |
| The reply is whole | `message_stop`, after a `message_delta` with the stop reason | `response.completed` |
| It did not finish | stop reason `max_tokens` (the reply hit its length limit) or `refusal`, an `error` event, or no `message_stop` | `response.incomplete`, `response.failed`, `error` |

OpenAI's guide on the same point as experiment 2: "Keep streamed text provisional until you receive response.completed." And: "The iterator can return without an exception even when the response is unfinished."

Sources: [Anthropic: streaming messages](https://platform.claude.com/docs/en/build-with-claude/streaming) · [OpenAI: streaming API responses](https://developers.openai.com/api/docs/guides/streaming-responses) · [OpenAI: function calling](https://developers.openai.com/api/docs/guides/function-calling)

</right-now>

### What streaming changes for you

Six things stop being true once a reply arrives in pieces. Each has a longer section in Go deeper.

1. **Two clocks.** The person waits for the first token. Your code waits for the last event. Measure both, and do not let a good first number hide a slow second one.
2. **Checks that need the whole reply run late.** The stop reason, a JSON parse and a schema check can only pass at the end. By then the text may be on screen.
3. **A reply can be withdrawn.** Anthropic documents that a safety check can stop a stream "sometimes after your app has shown part of the text", and that "the API can't take back text that's on screen." Your interface needs a way to replace what it showed. <claim-tag kind="documented"></claim-tag>
4. **Cancelling is closing the connection. Do not count on a refund.** Anthropic's billing help says: "If your client disconnects or times out in the middle of a request that was on track to succeed, that request is still charged." <claim-tag kind="documented"></claim-tag>
5. **Anything between you and the model can buffer.** A proxy that collects the response before passing it on turns your stream back into one late block. nginx does this by default.
6. **A retry is no longer invisible.** After half an answer is on screen, sending the request again gives a new answer, which may differ from the half the person has read. OpenAI's guide: "Don't repeat work or replay output the user already received." The rules are in [Errors, timeouts and retries](#/l/8-building/errors-and-retries).

Why the first token takes as long as it does, and why the tokens after it come faster, is a property of how the model runs. That is module 7: [Prefill and decode](#/l/7-inference/prefill-and-decode).

### One team that streams all the way through

<wild-card id="linkedin-streams-end-to-end" ask></wild-card>

**What to do with this as an engineer**

1. Read a stream with the vendor's SDK, and know the three layers under it.
2. Treat every piece of text as a draft until the end event. Read the stop reason before you store, act on or bill for a reply.
3. Count a stream that ends without its end event as a failure, and log how much text had arrived.
4. Record time to first token and total time for every request, as two numbers.
5. Test the whole path, proxy included, with a reply long enough to show whether pieces arrive one by one.

## Go deeper

### The rest of the standard

The four rules in The idea are enough for a model's stream. The standard has more, and a parser that reads other people's streams needs it. Each quotation is from the WHATWG HTML Living Standard, section 9.2.

- **Encoding.** "Event streams in this format must always be encoded as UTF-8." There is no other choice to negotiate.
- **Three line endings.** Lines end with a carriage return and a line feed, a line feed alone, or a carriage return alone. A server on another platform, or a proxy that rewrites line endings, can send any of them. The exercise below handles all three.
- **Several `data` lines.** Each one is appended to a buffer followed by a line feed, and the last line feed is removed when the event is handed on. That is the `"\n".join` in step 2.
- **No data, no event.** "If the data buffer is an empty string, set the data buffer and the event type buffer to the empty string and return." So `event: ping` followed by a blank line hands on nothing. Anthropic's `ping` carries a `data` line, which is why you do see it.
- **Other fields.** `id` and `retry` exist for browsers that reconnect on their own, and a browser acts on them. A model's API request is a `POST` that is not replayed, so step 2 skips them. For a field with any other name, the standard tells every reader what to do: "The field is ignored."
- **A byte order mark.** A stream may start with one: the three bytes `EF BB BF`, an optional marker that some programs put at the start of UTF-8 text. The standard strips it: "The UTF-8 decode algorithm strips one leading UTF-8 Byte Order Mark (BOM), if any." Our parsers do not, so the mark would stay glued to the first field name and that line would be ignored. For other people's streams, decode the first line with `utf-8-sig`, Python's name for UTF-8 with that mark removed.
- **The end of the file.** "Once the end of the file is reached, any pending data must be discarded. (If the file ends in the middle of an event, before the final empty line, the incomplete event is not dispatched.)" That is why `read_stream` drops whatever is left in its buffers.
- **Comments as keep-alives.** The standard suggests that "authors can include a comment line (one starting with a ':' character) every 15 seconds or so", so that something on the path does not close a quiet connection. Anthropic's pages describe `ping` events for its stream. We found no mention of comment lines there. <claim-tag kind="not-public"></claim-tag>

<py-cell id="d1-endings" title="Exercise · three line endings" uses="sse_stream" needs="s1-lines,s2-events,s3-reply">
<script type="text/x-python" data-part="starter">
class AnyLineBuffer:
    """LineBuffer for LF, CRLF and a lone CR."""
    def __init__(self):
        self.tail, self.skip_lf = b"", False

    def feed(self, chunk):
        if self.skip_lf and chunk:               # the last chunk ended with CR:
            if chunk[:1] == b"\n":               # if LF comes next, it was a CRLF cut in half
                chunk = chunk[1:]
            self.skip_lf = False
        data = self.tail + chunk
        self.skip_lf = ____                      # True when this data ends with a CR
        pieces = data.replace(b"\r\n", b"\n").replace(____, b"\n").split(b"\n")
        self.tail = pieces[-1]
        return [p.decode("utf-8") for p in pieces[:-1]]

def read_with(buffer, chunks):
    parser, reply = EventParser(), Reply()
    for chunk in chunks:
        for line in buffer.feed(chunk):
            event = parser.feed_line(line)
            if event:
                reply.on(event)
    return reply.finish()["text"]

for name, ending in [("LF", b"\n"), ("CRLF", b"\r\n"), ("CR", b"\r")]:
    wire = WIRE.replace(b"\n", ending)
    print(name, [read_with(AnyLineBuffer(), every(wire, size)) == REPLY for size in (1, 2, 3, 64)])
</script>
<script type="text/x-python" data-part="solution">
class AnyLineBuffer:
    """LineBuffer for LF, CRLF and a lone CR."""
    def __init__(self):
        self.tail, self.skip_lf = b"", False

    def feed(self, chunk):
        if self.skip_lf and chunk:               # the last chunk ended with CR:
            if chunk[:1] == b"\n":               # if LF comes next, it was a CRLF cut in half
                chunk = chunk[1:]
            self.skip_lf = False
        data = self.tail + chunk
        self.skip_lf = data.endswith(b"\r")      # True when this data ends with a CR
        pieces = data.replace(b"\r\n", b"\n").replace(b"\r", b"\n").split(b"\n")
        self.tail = pieces[-1]
        return [p.decode("utf-8") for p in pieces[:-1]]

def read_with(buffer, chunks):
    parser, reply = EventParser(), Reply()
    for chunk in chunks:
        for line in buffer.feed(chunk):
            event = parser.feed_line(line)
            if event:
                reply.on(event)
    return reply.finish()["text"]

for name, ending in [("LF", b"\n"), ("CRLF", b"\r\n"), ("CR", b"\r")]:
    wire = WIRE.replace(b"\n", ending)
    print(name, [read_with(AnyLineBuffer(), every(wire, size)) == REPLY for size in (1, 2, 3, 64)])
</script>
<script type="text/x-python" data-part="check">
_b = AnyLineBuffer()
assert _b.feed(b"data: a\r") == ["data: a"], "A lone CR ends a line, so b'data: a\\r' gives ['data: a'] at once. Replace b'\\r' with b'\\n' before splitting."
_got = _b.feed(b"\n\r\n")
assert _got == [""], f"The chunk before ended with CR and this one starts with LF: together they are ONE line ending, cut in half. After it comes one empty line. You returned {_got}. Set self.skip_lf = data.endswith(b'\\r')."
for _ending in (b"\n", b"\r\n", b"\r"):
    _wire = WIRE.replace(b"\n", _ending)
    for _size in (1, 2, 3, 5, 64, 5000):
        try:
            _text = read_with(AnyLineBuffer(), every(_wire, _size))
        except StreamError as _e:
            raise AssertionError(f"With the line ending {_ending!r} and chunks of {_size} bytes, the stream did not finish: {_e.why}. An extra empty line ends an event early and loses its data.")
        assert _text == REPLY, f"With the line ending {_ending!r} and chunks of {_size} bytes the reply was {_text!r}."
</script>
<div data-hint>The second <code>replace</code> turns every CR that is still there into a line feed: <code>.replace(b"\r", b"\n")</code>.</div>
<div data-hint>A <code>JSONDecodeError</code> or a <code>StreamError</code> from the last lines means lines are being split in the wrong places. A CR at the very end of the data is the trap: it may be half of a CRLF. Remember it with <code>self.skip_lf = data.endswith(b"\r")</code>.</div>
</py-cell>

The trap is a carriage return at the very end of a read. It may be a whole line ending or the first half of one. The buffer hands the line on at once and remembers to skip one line feed if that is the next byte. Wait instead, and a stream that ends each event with a lone carriage return would stall until the next event.

### Tool input: joining partial JSON

When a model asks for a [[tool]], the request's arguments are a JSON object, and in a stream that object arrives as pieces of text. Anthropic's field for a piece is `partial_json`. The pieces from its documented example are:

```
""    "{\"location\":"    " \"San"    " Francisc"    "o,"    " CA\"}"
```

None of the six is JSON. Joined, they are `{"location": "San Francisco, CA"}`. This is [[partial JSON|partial-json]]: the rule is to join the pieces of one block and parse once, when the block stops. `DOC_TOOL_STREAM` is that documented example, copied exactly.

<py-cell id="d2-tool" title="Exercise · collect a tool call from a stream" uses="sse_stream" needs="s1-lines,s2-events,s3-reply">
<script type="text/x-python" data-part="starter">
import json

def tool_calls(chunks):
    lines, parser = LineBuffer(), EventParser()
    open_blocks, calls, stop_reason, done = {}, [], None, False
    for chunk in chunks:
        for line in lines.feed(chunk):
            event = parser.feed_line(line)
            if event is None:
                continue
            data = json.loads(event["data"])
            kind = data["type"]
            if kind == "content_block_start" and data["content_block"]["type"] == "tool_use":
                block = data["content_block"]
                open_blocks[data["index"]] = {"id": block["id"], "name": block["name"], "json": ""}
            elif kind == "content_block_delta" and data["delta"]["type"] == "input_json_delta":
                open_blocks[data["index"]]["json"] += ____            # one more piece of the string
            elif kind == "content_block_stop" and data["index"] in open_blocks:
                block = open_blocks.pop(data["index"])
                calls.append({"id": block["id"], "name": block["name"], "input": ____})   # parse ONCE, now
            elif kind == "message_delta":
                stop_reason = data["delta"]["stop_reason"]
            elif kind == "message_stop":
                done = True
    if ____:                                                          # when is it NOT safe to run the tools?
        raise StreamError(f"do not run tools: done={done}, stop_reason={stop_reason}")
    return calls

print(tool_calls(every(DOC_TOOL_STREAM, 5)))
</script>
<script type="text/x-python" data-part="solution">
import json

def tool_calls(chunks):
    lines, parser = LineBuffer(), EventParser()
    open_blocks, calls, stop_reason, done = {}, [], None, False
    for chunk in chunks:
        for line in lines.feed(chunk):
            event = parser.feed_line(line)
            if event is None:
                continue
            data = json.loads(event["data"])
            kind = data["type"]
            if kind == "content_block_start" and data["content_block"]["type"] == "tool_use":
                block = data["content_block"]
                open_blocks[data["index"]] = {"id": block["id"], "name": block["name"], "json": ""}
            elif kind == "content_block_delta" and data["delta"]["type"] == "input_json_delta":
                open_blocks[data["index"]]["json"] += data["delta"]["partial_json"]            # one more piece of the string
            elif kind == "content_block_stop" and data["index"] in open_blocks:
                block = open_blocks.pop(data["index"])
                calls.append({"id": block["id"], "name": block["name"], "input": json.loads(block["json"] or "{}")})   # parse ONCE, now
            elif kind == "message_delta":
                stop_reason = data["delta"]["stop_reason"]
            elif kind == "message_stop":
                done = True
    if not done or stop_reason != "tool_use":                         # when is it NOT safe to run the tools?
        raise StreamError(f"do not run tools: done={done}, stop_reason={stop_reason}")
    return calls

print(tool_calls(every(DOC_TOOL_STREAM, 5)))
</script>
<script type="text/x-python" data-part="check">
_want = [{"id": "toolu_01T1x1fJ34qAmk2tNTrN7Up6", "name": "get_weather", "input": {"location": "San Francisco, CA"}}]
try:
    _got = tool_calls([DOC_TOOL_STREAM])
except StreamError as _e:
    raise AssertionError(f"The documented stream ends with the stop reason tool_use and message_stop, so its call is safe to hand on. Yours raised: {_e.why}. Raise only when `not done or stop_reason != \"tool_use\"`.")
assert _got and isinstance(_got[0]["input"], dict), f"input should be a dict, parsed from the joined string with json.loads. Yours is a {type(_got[0]['input']).__name__ if _got else 'missing call'}."
assert _got == _want, f"Expected {_want}. You returned {_got}."
assert tool_calls(every(DOC_TOOL_STREAM, 1)) == _want, "Cut into single bytes, the result should be the same."
_cut = DOC_TOOL_STREAM[:DOC_TOOL_STREAM.index(b"event: message_delta")]
try:
    tool_calls([_cut])
    raise AssertionError("This stream lost its connection after the tool block closed: no stop reason, no message_stop. tool_calls returned the call anyway. Raise StreamError when `not done or stop_reason != \"tool_use\"`.")
except StreamError:
    pass
_cut = DOC_TOOL_STREAM[:DOC_TOOL_STREAM.index(b"event: message_stop")]
try:
    tool_calls([_cut])
    raise AssertionError("This stream has the stop reason tool_use, and then lost its connection before message_stop. tool_calls returned the call anyway. A stop reason alone is not the end of the stream. Both must hold: raise when `not done or stop_reason != \"tool_use\"`.")
except StreamError:
    pass
_no_args = b"".join([
    sse("content_block_start", {"type": "content_block_start", "index": 0, "content_block": {"type": "tool_use", "id": "toolu_simulated_01", "name": "get_time", "input": {}}}),
    sse("content_block_delta", {"type": "content_block_delta", "index": 0, "delta": {"type": "input_json_delta", "partial_json": ""}}),
    sse("content_block_stop", {"type": "content_block_stop", "index": 0}),
    sse("message_delta", {"type": "message_delta", "delta": {"stop_reason": "tool_use", "stop_sequence": None}, "usage": {"output_tokens": 20}}),
    sse("message_stop", {"type": "message_stop"})])
try:
    _got = tool_calls([_no_args])
except StreamError:
    raise
except ValueError:
    raise AssertionError("A simulated call to a tool with no arguments: its only piece is the empty string, and json.loads(\"\") raises. Parse `block[\"json\"] or \"{}\"`, so that an empty string becomes an empty object.")
assert _got == [{"id": "toolu_simulated_01", "name": "get_time", "input": {}}], f"A tool call whose only piece is the empty string should give the input {{}}. You returned {_got}."
_other = DOC_TOOL_STREAM.replace(b'"stop_reason":"tool_use"', b'"stop_reason":"max_tokens"')
try:
    tool_calls([_other])
    raise AssertionError("This stream ended with the stop reason max_tokens. The call may be cut short. Check the stop reason too, not only `done`.")
except StreamError:
    pass
</script>
<div data-hint>The piece is at <code>data["delta"]["partial_json"]</code>. Parse the joined string with <code>json.loads(block["json"] or "{}")</code>: the pieces of a call can add up to an empty string, as in the check's simulated tool with no arguments.</div>
<div data-hint>Two things must both be true before a tool may run: the stream finished, and the stop reason is <code>tool_use</code>. Raise when either is missing. If the last line stops with <code>StreamError: do not run tools: done=True, stop_reason=tool_use</code>, the condition is the wrong way round.</div>
</py-cell>

Three points from Anthropic's pages that the exercise leans on: <claim-tag kind="documented"></claim-tag>

- "You can accumulate the string deltas and parse the JSON once you receive a `content_block_stop` event".
- "By default, the API buffers each key and value in `input` until it is complete. With tools, there might be delays between streaming events while the model generates a value." So a quiet stream during a tool call is not necessarily a stalled one.
- "Run tool calls only when the stop reason is `tool_use`." The page adds that with strict tools, a setting that forces a call's arguments to fit the tool's schema, a block "can also stay open, with no `content_block_stop` event".

OpenAI's shape is the same idea under other names: `response.function_call_arguments.delta` carries the pieces, and its guide says "you're aggregating chunks into an encoded `arguments` JSON object." <claim-tag kind="documented"></claim-tag>

Showing half-finished arguments to a user, such as a search query as it is typed, needs a parser that accepts unfinished JSON. Running the tool does not, and must not. The loop around tools is in [Tool calling](#/l/8-building/tool-calling).

### Two clocks, and what hides in the first one

Anthropic's latency page defines the first clock: "**Time to first token (TTFT):** This metric measures the time it takes for the model to generate the first token of the response, from when the prompt was sent." <claim-tag kind="documented"></claim-tag>

**Exercise: measure both clocks.** `ARRIVALS` is a list of `(milliseconds, bytes)`: when each read arrived, counted from the moment the request was sent. **These times are invented**, chosen so you can check the result by hand. The first text delta is split over two reads, at 700 and 800 ms.

<py-cell id="s4-measure" title="Exercise · measure two clocks" uses="sse_stream" needs="s1-lines,s2-events">
<script type="text/x-python" data-part="starter">
import json

def measure(arrivals):
    lines, parser = LineBuffer(), EventParser()
    first_text_ms = done_ms = None
    output_tokens = 0
    for ms, chunk in arrivals:
        for line in lines.feed(chunk):
            event = parser.feed_line(line)
            if event is None:
                continue
            data = json.loads(event["data"])
            if first_text_ms is None and ____:          # is this event a piece of TEXT?
                first_text_ms = ms
            if data["type"] == "message_delta":
                output_tokens = data["usage"]["output_tokens"]
            if data["type"] == "message_stop":
                done_ms = ms
    writing_ms = ____                                    # from the first text to the end
    return {"ttft_ms": first_text_ms, "total_ms": done_ms, "writing_ms": writing_ms,
            "tokens_per_second": output_tokens / (writing_ms / 1000)}

m = measure(ARRIVALS)
print("first byte at", ARRIVALS[0][0], "ms")
print(m)
print("with streaming the user starts reading at", m["ttft_ms"], "ms; without it, at", m["total_ms"], "ms")
</script>
<script type="text/x-python" data-part="solution">
import json

def measure(arrivals):
    lines, parser = LineBuffer(), EventParser()
    first_text_ms = done_ms = None
    output_tokens = 0
    for ms, chunk in arrivals:
        for line in lines.feed(chunk):
            event = parser.feed_line(line)
            if event is None:
                continue
            data = json.loads(event["data"])
            if first_text_ms is None and data["type"] == "content_block_delta" and data["delta"]["type"] == "text_delta":          # is this event a piece of TEXT?
                first_text_ms = ms
            if data["type"] == "message_delta":
                output_tokens = data["usage"]["output_tokens"]
            if data["type"] == "message_stop":
                done_ms = ms
    writing_ms = done_ms - first_text_ms                 # from the first text to the end
    return {"ttft_ms": first_text_ms, "total_ms": done_ms, "writing_ms": writing_ms,
            "tokens_per_second": output_tokens / (writing_ms / 1000)}

m = measure(ARRIVALS)
print("first byte at", ARRIVALS[0][0], "ms")
print(m)
print("with streaming the user starts reading at", m["ttft_ms"], "ms; without it, at", m["total_ms"], "ms")
</script>
<script type="text/x-python" data-part="check">
_m = measure(ARRIVALS)
assert _m["ttft_ms"] != 600, "ttft_ms is 600. That is when the first BYTE arrived: the message_start event, which carries no text. Time to first token is the first text delta: data['type'] == 'content_block_delta' and data['delta']['type'] == 'text_delta'."
assert _m["ttft_ms"] == 800, f"The first text delta is complete at 800 ms. You returned {_m['ttft_ms']}."
_think = sse("content_block_delta", {"type": "content_block_delta", "index": 0, "delta": {"type": "thinking_delta", "thinking": ""}})
_m2 = measure(ARRIVALS[:3] + [(650, _think)] + ARRIVALS[3:])
assert _m2["ttft_ms"] == 800, f"A content_block_delta can also carry thinking or tool input, which the user does not read. With a thinking delta at 650 ms, the first TEXT is still at 800 ms. You returned {_m2['ttft_ms']}. Check data['delta']['type'] == 'text_delta' as well."
assert _m["total_ms"] == 1400, f"The stream ends at 1400 ms. You returned {_m['total_ms']}."
assert _m["writing_ms"] != 1400, "writing_ms is 1400, the whole request. The model was not sending text for the first 800 ms. Subtract: done_ms - first_text_ms."
assert _m["writing_ms"] == 600, f"From the first text (800 ms) to the end (1400 ms) is 600 ms. You returned {_m['writing_ms']}."
assert abs(_m["tokens_per_second"] - 20.0) < 1e-9, f"12 output tokens in 0.6 seconds is 20 tokens per second. You returned {_m['tokens_per_second']}."
_m3 = measure([(_ms * 2, _chunk) for _ms, _chunk in ARRIVALS])
assert _m3["writing_ms"] == 1200, f"With every arrival twice as late, the first text is at 1600 ms and the end at 2800 ms, so the writing took 1200 ms. You returned {_m3['writing_ms']}. Compute it from the two times, done_ms - first_text_ms. Do not write a fixed number."
</script>
<div data-hint>If you see <code>KeyError: 'delta'</code>: the first event, <code>message_start</code>, has no <code>delta</code>. Test the event's type first, with <code>and</code>: Python stops at the first part that is false.</div>
<div data-hint>The condition is <code>data["type"] == "content_block_delta" and data["delta"]["type"] == "text_delta"</code>. The time spent writing is <code>done_ms - first_text_ms</code>.</div>
<div data-hint>If you see <code>TypeError: unsupported operand type(s) for -: 'int' and 'NoneType'</code>: <code>first_text_ms</code> is still <code>None</code>, so your condition was never true. The event's own type is <code>content_block_delta</code>. <code>text_delta</code> is the type of the <code>delta</code> inside it.</div>
</py-cell>

**800 ms** is how long the person waits before reading. **1,400 ms** is how long your code waits before it may trust the reply. **20 [[tokens per second|tokens-per-second]]** is the pace in between. The clock stopped at 800 and not at 700: half an event is nothing you can show.

Four things to keep straight when you measure it:

- **First byte is not first token.** In the exercise above the first byte came at 600 ms and the first text at 800. `message_start` and `ping` are bytes without text.
- **First token is not first visible token.** A [[reasoning model|reasoning-model]], one that thinks in text before it answers, sends its thinking first. Anthropic's page: "When it thinks, the thinking block streams before the text". On current models the thinking text is left out by default, so the person sees nothing while it happens. Decide which moment you measure, the first event of any kind or the first text the person can read, and name it in the metric.
- **Measure it where the person is.** A number taken on your server leaves out the network to the phone and everything in between.
- **One number is not a distribution.** Report percentiles, such as the time that 95 of 100 requests stay under. [Measuring latency](#/l/12-production/measuring-latency) builds that.

Streaming does not shorten the total. If your code needs the whole reply before it can do anything, such as a batch job that stores a summary, streaming gives the user nothing. It can still be the right call for a different reason. Anthropic's errors page: "Some networks might drop idle connections after a variable period of time", and it recommends streaming or batches "for long-running requests, especially those over 10 minutes." A stream keeps bytes moving, so the connection is not idle.

### Checks that need the whole reply

A check is something your code verifies before it lets a reply through. With streaming, each one moves to a point in time:

| Check | Earliest moment it can run |
|---|---|
| "Is the text a forbidden word?" | on every piece, but a word can be split across two pieces |
| "Is this valid JSON, and does it fit the [[schema|json-schema]]?" | when the block is complete |
| "Did the model finish, or was it cut off or refused?" | at `message_delta`, after all the text |
| "How many tokens am I paying for?" | at `message_delta` |
| "May I run this tool?" | at `message_stop` |

So there are three designs, and you choose one per feature:

1. **Stream to the screen, check at the end, replace on failure.** Best for chat text. The person may read something you later withdraw.
2. **Buffer, check, then show.** Best when a wrong reply is costly: a figure in a quote, a medical instruction, anything stored. You give up the early start. A progress message is honest here, and fake typing is not.
3. **Stream the safe part, hold the rest.** Show prose as it arrives and hold structured parts, such as a tool call or a JSON block, until they pass.

[[Structured output|structured-output]], a reply that must be JSON of a fixed shape, is the clearest case for the second design. Anthropic's page says of an interrupted stream with structured outputs or strict tools: "don't continue from the partial output. Discard it and send the request again." <claim-tag kind="documented"></claim-tag>

### Moderation and refusals in a stream

A check on the vendor's side can stop a stream after text has gone out. Anthropic documents what that looks like: <claim-tag kind="documented"></claim-tag>

```
event: content_block_stop
data: {"type":"content_block_stop","index":0}

event: message_delta
data: {"type":"message_delta","delta":{"stop_reason":"refusal","stop_sequence":null,"stop_details":{"type":"refusal","category":"cyber","explanation":"This request was declined because it could enable cyber harm."}},"usage":{"output_tokens":18}}

event: message_stop
data: {"type":"message_stop"}
```

From the same page: "A streaming refusal closes the stream in the normal way, with no error event." So your `Reply` from step 3 returns normally, with `stop_reason` equal to `refusal`. Nothing raises. The page's instruction: "Check the stop reason when the stream ends. On a refusal, replace the partial text with a message and remove the declined turn from the history." It also says what the refusal costs: "A refusal partway through a stream bills the input and the output so far."

Your own moderation has the same timing problem. OpenAI's streaming guide warns that streaming "makes it more difficult to moderate", "as partial completions may be more difficult to evaluate", and that moderation scores requested with a reply "arrive after the full generated output is available." <claim-tag kind="documented"></claim-tag> If a reply must pass a filter of yours before anyone reads it, that feature is design 2 above.

### Cancelling: what stops, and what is still billed

A person presses Stop. Your code closes the connection. Three separate questions follow.

**Does the model stop?** Not documented on the pages we opened, for either vendor. OpenAI's guide says only how to cancel: "For a synchronous response, close the connection instead." <claim-tag kind="not-public"></claim-tag>

**What are you charged?** Anthropic's billing help: "You're billed only for successful API calls and completed tasks. Failed requests aren't charged." Then the note that matters here: "If your client disconnects or times out in the middle of a request that was on track to succeed, that request is still charged." <claim-tag kind="documented"></claim-tag> The page does not say whether the charge covers the tokens written up to the disconnect or the reply that would have been written. <claim-tag kind="not-public"></claim-tag> For OpenAI we found no statement about what a closed stream costs. <claim-tag kind="not-public"></claim-tag>

**How do you know the amount?** You may not, from the stream. The final output count comes near the end, in `message_delta`, which a cancelled stream may never deliver. Anthropic's `message_start` gives the input count at the start. OpenAI's reference says of its Chat Completions stream: "If the stream is interrupted or cancelled, you may not receive the final usage chunk". <claim-tag kind="documented"></claim-tag> Log your own estimate for cancelled requests, the input you sent and the pieces you received, and reconcile with the vendor's usage report.

Two rules follow whatever the billing turns out to be. A stop button saves the person's time and does not reliably save money, so a cap on `max_tokens`, the request field that limits the length of the reply, is still your cost control. And a stop is not a failure: OpenAI's guide says "Never automatically retry a request the user stopped."

The interface side of stopping, such as keeping the partial answer and letting the person edit and resend, is in [Design: correction, waiting and undo](#/l/8-building/ux-correction-and-undo).

### Proxies that buffer

The symptom: streaming works on your laptop, and in production the whole answer appears at once after a long wait. The total time is unchanged and the time to first token equals it. Something on the path collected the response before passing it on. This is [[proxy buffering|proxy-buffering]].

nginx, a common reverse proxy (a server that sits in front of yours and forwards each request to it), documents it: the default is `proxy_buffering on;`, and "When buffering is enabled, nginx receives a response from the proxied server as soon as possible, saving it into the buffers". With it off, "the response is passed to a client synchronously, immediately as it is received." A response can also switch it off for itself: "Buffering can also be enabled or disabled by passing "yes" or "no" in the "X-Accel-Buffering" response header field." <claim-tag kind="documented"></claim-tag>

The same page lists a second default that bites long silences: `proxy_read_timeout 60s;`, "a timeout for reading a response from the proxied server." It is measured between two reads, not over the whole reply: "If the proxied server does not transmit anything within this time, the connection is closed." A reply that sends nothing for a minute, while the model thinks, meets that timeout unless something, a `ping` for instance, is sent meanwhile.

The SSE standard warns about a related case, HTTP chunking, which is the way a server sends a body whose length it does not know yet, block by block: "HTTP chunking can have unexpected negative effects on the reliability of this protocol, in particular if the chunking is done by a different layer unaware of the timing requirements." Compression can cause the same trouble: a compressor may hold bytes back until it has enough to compress well. Those last two statements are our reasoning, not the standard's. <claim-tag kind="inferred"></claim-tag>

How to find the layer: measure time to first token at each hop. Call the vendor directly from the server, then through each proxy in turn, then from a real device. The hop where first token jumps to equal the total is the one that buffers. And remember experiment 1: a proxy that does pass bytes on promptly still re-cuts them, so reads will not line up with events.

### Retrying after part of the answer is on screen

Before streaming, a failed request was invisible: retry it and the person never knows. With streaming, a failure can arrive after half an answer. What the vendors document: <claim-tag kind="documented"></claim-tag>

- Anthropic's SDK does not retry it for you: "After a stream starts, the API has already returned a 200, so it sends an error as an error event. The SDK doesn't retry the request."
- A dropped connection sends no error event ("**The connection drops in mid-stream:** No error event arrives"), and it may not raise at all. Anthropic's errors page, in the part for its PHP SDK: "If the server closes the connection in mid-stream, the stream ends with no error. Check that a `message_stop` event arrived."
- Anthropic's recovery advice for current models is to send a new request that contains the partial text and asks the model to go on: "add a user message that instructs the model to continue from where it left off." It notes the limit: "Tool use and thinking blocks cannot be partially recovered."
- OpenAI's guide: "Retry only if the user still wants the result, time remains, and repeating the request is safe." For its background mode it documents a real resume: "If the connection drops, resume the stream by passing the last event's `sequence_number` as `starting_after`."

The choices, for text already shown:

| Option | The person sees | The risk |
|---|---|---|
| Start again, replace the text | the answer restart | a different answer than the one they were reading |
| Ask the model to continue | the answer carry on | a seam: a repeated or changed sentence at the join. You pay for the partial text again as input |
| Stop and offer a retry button | an honest error | none, and the most friction |

A model picks each token with some randomness, so it may not write the same reply twice, and "start again" is not the [[idempotent]] retry you know from HTTP. And if the partial reply already triggered something, a tool call or a saved record, a retry can do it twice. Backoff, limits and idempotency are the whole of [Errors, timeouts and retries](#/l/8-building/errors-and-retries).

### Rendering pieces

Three small things go wrong on the way to the screen, after the parser has done its job.

- **Formatting arrives broken.** The text is often Markdown. Half of a code fence or of a link is on screen for a moment. Render what you have each time, and accept that the layout shifts, or hold back an unfinished block.
- **Appending per token is slow.** Updating the page once per event can mean hundreds of updates a second. Collect pieces and update on a timer or once per frame.
- **A piece is not a token and not a word.** Vendors group tokens into deltas as they choose. Anthropic's own samples show one delta of `Hello` and, in another sample, one of ` the current weather in New York City for you`. Count tokens from `usage`, never from the number of events.

### Common bugs, and how to find them

| Symptom | Usual cause | How to check |
|---|---|---|
| Works locally, crashes in production with a JSON error | Each read was treated as whole events | Cut a recorded stream at every byte, as in experiment 1 |
| Now and then a word or a number is missing, no error | A cut fell inside `data: ` and both halves were skipped | Same test. Count "wrong text, no error" |
| `UnicodeDecodeError`, or `�` in replies with accents, Hindi or emoji | Bytes decoded per read, not per whole line | Feed a stream with multi-byte characters one byte at a time |
| The whole answer appears at once in production | A proxy or a compressor buffers | Time to first token at each hop |
| Replies end in the middle of a sentence and are stored as complete | The end of the connection was taken for the end of the reply | Require the end event. Alert on streams without one |
| A status 200 in the logs for a request the user saw fail | The error came as an event after the 200 | Log the stream's own outcome: stop reason, error type, or "no end event" |
| Output token counts are a little too high | A cumulative count was added to the earlier one | Compare with the vendor's usage report for one request |
| A new SDK or API version breaks the reader | The code raised on an event type it did not know | Feed it an invented event type in a test |
| A tool ran with half its arguments | Pieces were parsed, or the tool run, before the stream finished | Run tools only after the end event and the stop reason `tool_use` |
| The connection closes after about a minute of silence | A read timeout on a proxy, during a long think | Check proxy timeouts. Look for `ping` events arriving |
| Stop was pressed and the bill did not shrink | Closing the connection is not a documented refund | Cap `max_tokens`. Reconcile with the usage report |

### In production

- **Record the stream's outcome as its own field.** `finished`, `cut_off`, `refused`, `error_event`, `no_end_event`, `cancelled_by_user`. The HTTP status cannot carry it.
- **Two latency metrics per request**, first visible token and total, with the count of output tokens beside them. LinkedIn's team, in the story above, reports that the time between tokens rose as their own servers got busier, and that bounding the first number alone was not enough.
- **Your server is a proxy too.** If a browser talks to your backend and your backend talks to the model, your backend must pass pieces on as they arrive, and it must notice when the browser has gone and close the upstream request. [Ship 2: streaming and background jobs](#/l/12-production/streaming-and-background-jobs) builds that endpoint.
- **Keep a recorded stream in your tests.** A file of real bytes, replayed at several chunk sizes, catches the bugs in the table above without a network. The line between such a test and an eval is in [Testing code that calls a model](#/l/8-building/testing-code-that-calls-a-model).
- **Not every platform streams SSE.** Anthropic's page notes that "Amazon Bedrock's `bedrock-runtime` endpoint does not stream plain server-sent events." <claim-tag kind="documented"></claim-tag> Use that platform's SDK. A hand-written SSE parser will not read it.

### Harder exercises

1. Write `EVENTS_BY_BYTE`: for each event of `WIRE`, the byte offset where it ends. Use it to list which kinds of position are safe for the naive parser (between events, inside an `event:` line, and where else?), then count them in code and check that the total is 504.
2. Add a `max_buffer` argument to `LineBuffer` and raise when `tail` grows past it. A server that never sends a line feed would otherwise make your process hold the whole stream in memory. Pick the limit from the longest line in `DOC_TOOL_STREAM` and say what margin you allowed.
3. Extend `Reply` to keep every content block, not only the text: a list of `{"type": "text", "text": …}` and `{"type": "tool_use", …}` in `index` order. Run it on `DOC_TOOL_STREAM` and check that it matches the `content` array a non-streaming call would return.
4. Write an OpenAI version of step 3 from the event names in the table under "In real models": text from `response.output_text.delta`, done at `response.completed`, failure on `response.failed`, `response.incomplete` and `error`. You will have to write the simulated stream yourself. Label it as simulated.
5. Make `read_stream` a generator that yields each piece of text and raises `StreamError` at the end if the stream did not finish. What can a caller no longer do, compared with the version that returns a message?
6. With a key, run `python streaming.py --real` from the full script several times. Write down first text and total for each run. How much do they vary? We never ran this, so there is no answer here to compare with.
7. In the meter under Play, use **Long prompt** and compare time to first token with the short prompt. One thing you see there is the page's doing, not the model's: this page reads the whole text again for every token, so a longer prompt slows every token, not only the first. [Prefill and decode](#/l/7-inference/prefill-and-decode) explains the first token.

### Interview questions

**Streaming works in development and the whole answer appears at once in production. Where do you look?**
At whatever sits between the model and the user: a reverse proxy, a load balancer, a compression layer, your own backend if it collects the response before forwarding. Measure time to first token at each hop. The hop where it jumps to equal the total time is buffering. nginx buffers proxied responses by default.

**Your parser splits each network read on blank lines and parses the events. What is wrong with it?**
A read is an arbitrary slice of bytes. It can end inside a line, inside a JSON object or inside a multi-byte character. The parser must keep the unfinished tail and join it to the next read. The worst failure is silent: a cut inside the field name makes both halves look like lines to ignore, and a piece of the reply vanishes.

**The HTTP status was 200. How can the request have failed?**
The status is sent before the reply is written. After that, the vendor can only report a problem inside the body: an error event, a stop reason of refusal or max_tokens, or nothing at all if the connection drops. A reply is whole only when the end event has arrived and the stop reason says the model finished.

**Does streaming make the response faster?**
No. The total time is about the same. It moves the moment the person can start reading from the end of the reply to its first token. For a batch job that needs the whole reply it gives the user nothing, though it can still keep a long connection from going idle.

**A user presses Stop halfway through a long answer. What happens to the cost?**
Closing the connection is how you cancel. Do not count on it as a refund: Anthropic's billing help says a request that was on track to succeed is still charged when the client disconnects, and the final output count that would tell you the amount may never arrive on a cancelled stream. Cap the output with max_tokens, log your own estimate, and never auto-retry a request the user stopped.

**You validate the model's JSON against a schema. How does that work with streaming?**
The object is only complete at the end, so the check runs at the end. Either buffer the reply and show nothing until it passes, or stream only the parts that need no check. For tool calls: join the argument pieces, parse once when the block closes, and run the tool only after the end event with the stop reason tool_use.

**The stream fails after half the answer is on screen. Retry?**
It is a product decision as much as a technical one. A new request gives a new answer, which may differ, so replacing the text can change what the person was reading, and asking the model to continue can leave a seam. If the partial reply already caused a side effect, a retry can repeat it. Anthropic documents that its SDK does not retry an error that arrives in a stream.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="bytes to lines (keep the tail), lines to events (wait for the blank line), events to a message (wait for the end event)">

Name the three layers of a stream reader, and what each one waits for.

<div slot="answer">

Bytes to lines: keep the tail after the last line feed. Lines to events: wait for the blank line. Events to a message: wait for the end event, `message_stop` on Anthropic's API, and read the stop reason before using the text. Split the bytes at line feeds before decoding, so half a character waits with its line.

</div>
</recall-q>
<recall-q id="r2">

A stream had status 200. Three pieces of text arrived and then the connection closed with no error. Is the text an answer? Name the three ways a stream can end.

<div slot="answer">

No. It finished (a stop reason, then the end event), or it broke on the server (an error event after the 200), or it lost its connection (nothing arrives). Only the first is a reply, and even then the stop reason decides whether the text is whole. In this lesson the dead stream read `The refund is approved.` and the full reply added that it would not be paid until a form was signed.

</div>
</recall-q>
<recall-q id="r3">

What does streaming change about the time a reply takes, and what does it not change? Use the lesson's invented numbers.

<div slot="answer">

It does not change the total: 1,400 ms either way. It changes when the person can start reading: at the first text, 800 ms, and not at the end. Time to first token is counted to the first complete text event, not to the first byte: a stream opens with events that carry no text. Your code still has to wait for the end before it trusts the reply.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="whatwg-server-sent-events,anthropic-streaming-messages,anthropic-streaming-refusals,anthropic-handle-errors,anthropic-api-errors,openai-streaming-responses,openai-error-codes,anthropic-reducing-latency,nginx-proxy-buffering,linkedin-musings-genai-product"></res-list>
