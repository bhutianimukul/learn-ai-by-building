"""Streaming: parse server-sent events by hand, and measure time to first token.

Run:  python streaming.py           no key needed, nothing is sent anywhere
      python streaming.py --real    also sends ONE streaming request to Anthropic, if
                                    ANTHROPIC_API_KEY is set, and reads the reply with the
                                    parser in this file (at most 200 output tokens)

Needs only the Python standard library and code/_lib/sse_stream.py from this repository.

The idea: a streamed reply is one HTTP response whose body arrives in pieces. The network
cuts the body wherever it likes: in the middle of a line, of a JSON object, of a character.
So the reader keeps three small pieces of state, one per layer:

    bytes  --LineBuffer-->  lines  --EventParser-->  events  --Reply-->  a message

and it only believes the message when the stream says it is finished.

What is real here. The streams in sse_stream.py are SIMULATED: we wrote the bytes, in the
event format Anthropic documents, and the arrival times are invented round numbers. One
stream, DOC_TOOL_STREAM, is Anthropic's own documented example, copied exactly. This file
runs no model unless you pass --real, and the makers of this course never ran it with a
key, so it claims no timing for any hosted model.

The steps. The lesson builds 1 to 3 in Code along, 5 in Break it, and 4, 6 and 7 in Go deeper:
  1. bytes to lines, with a buffer that survives a cut anywhere
  2. lines to events, by the rules of the server-sent events standard
  3. events to a message, and a finish() that refuses an unfinished one
  4. time to first token against total time, on the simulated arrival times
  5. the naive parser, cut at every possible byte; a stream that dies; an error after 200
  6. tool input that arrives as partial JSON
  7. line endings: LF, CRLF and CR
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from sse_stream import (ARRIVALS, CUT_WIRE, DOC_TOOL_STREAM, ERROR_WIRE, REFUND_REPLY, REFUND_WIRE, REPLY, WIRE,
                        every, split_at)


# ----- 1. bytes to lines --------------------------------------------------------------------

class LineBuffer:
    """Turns chunks of bytes into whole lines of text.

    It splits on the byte 10 (line feed) BEFORE it decodes. That byte never occurs inside a
    multi-byte UTF-8 character, so a whole line is always whole characters, and a character
    cut in half by the network simply waits in `tail` with the rest of its line.
    """

    def __init__(self):
        self.tail = b""                          # bytes of a line that has not ended yet

    def feed(self, chunk):
        pieces = (self.tail + chunk).split(b"\n")
        self.tail = pieces[-1]                   # no "\n" after it yet, so it is not a line yet
        return [p.decode("utf-8") for p in pieces[:-1]]


# ----- 2. lines to events -------------------------------------------------------------------

class EventParser:
    """The rules of the server-sent events standard that a model's stream uses.

    A line is `field: value`. A blank line ends the event. A line that starts with a colon
    is a comment. Fields other than `event` and `data` are ignored here.
    """

    def __init__(self):
        self.event, self.data = "", []

    def feed_line(self, line):
        if line == "":                           # a blank line: the event is complete
            event, data = self.event, self.data
            self.event, self.data = "", []
            if not data:                         # the standard: no data, no event
                return None
            return {"event": event, "data": "\n".join(data)}
        if line.startswith(":"):                 # a comment, often sent only to keep the connection open
            return None
        name, _, value = line.partition(":")     # the FIRST colon: JSON is full of colons
        if value.startswith(" "):
            value = value[1:]                    # exactly one space is removed, not all of them
        if name == "event":
            self.event = value
        elif name == "data":
            self.data.append(value)
        return None


# ----- 3. events to a message ---------------------------------------------------------------

class StreamError(Exception):
    """The stream did not deliver a whole reply. The text so far is in `partial`."""

    def __init__(self, why, partial=""):
        super().__init__(why)
        self.why, self.partial = why, partial


class Reply:
    """Builds the message from Anthropic's documented events."""

    def __init__(self):
        self.text, self.stop_reason, self.usage, self.done = "", None, {}, False

    def on(self, event):
        data = json.loads(event["data"])
        kind = data["type"]
        if kind == "content_block_delta" and data["delta"]["type"] == "text_delta":
            self.text += data["delta"]["text"]
        elif kind == "message_start":
            self.usage.update(data["message"]["usage"])
        elif kind == "message_delta":
            self.stop_reason = data["delta"]["stop_reason"]
            self.usage["output_tokens"] = data["usage"]["output_tokens"]     # cumulative: replace, do not add
        elif kind == "message_stop":
            self.done = True
        elif kind == "error":                    # arrives after the status was already 200
            raise StreamError(data["error"]["type"], self.text)
        # ping, and any event type added later: ignored on purpose

    def finish(self):
        if not self.done:                        # a closed connection is not the end of a reply
            raise StreamError("ended without message_stop", self.text)
        return {"text": self.text, "stop_reason": self.stop_reason, "usage": self.usage}


def read_stream(chunks, show=None):
    """Chunks of bytes in, the finished message out. `show` is called with each new piece of text."""
    lines, parser, reply = LineBuffer(), EventParser(), Reply()
    for chunk in chunks:
        for line in lines.feed(chunk):
            event = parser.feed_line(line)
            if event is None:
                continue
            before = len(reply.text)
            reply.on(event)
            if show and len(reply.text) > before:
                show(reply.text[before:])
    return reply.finish()                        # whatever is still in the buffers is dropped, as the standard says


# ----- 4. time to first token ---------------------------------------------------------------

def measure(arrivals):
    """`arrivals` is a list of (milliseconds since the request was sent, bytes that arrived then)."""
    lines, parser = LineBuffer(), EventParser()
    first_text_ms = done_ms = None
    output_tokens = 0
    for ms, chunk in arrivals:
        for line in lines.feed(chunk):
            event = parser.feed_line(line)
            if event is None:
                continue
            data = json.loads(event["data"])
            # The clock stops when the event is COMPLETE, which is when its blank line arrives.
            if first_text_ms is None and data["type"] == "content_block_delta" and data["delta"]["type"] == "text_delta":
                first_text_ms = ms
            if data["type"] == "message_delta":
                output_tokens = data["usage"]["output_tokens"]
            if data["type"] == "message_stop":
                done_ms = ms
    writing_ms = done_ms - first_text_ms
    return {"ttft_ms": first_text_ms, "total_ms": done_ms, "writing_ms": writing_ms,
            "tokens_per_second": output_tokens / (writing_ms / 1000)}


# ----- 5. what breaks -----------------------------------------------------------------------

def naive(chunks):
    """The parser most people write first: it treats each read as whole events."""
    text = ""
    for chunk in chunks:
        for block in chunk.decode("utf-8").split("\n\n"):
            for line in block.split("\n"):
                if line.startswith("data: "):
                    data = json.loads(line[6:])
                    if data["type"] == "content_block_delta":
                        text += data["delta"]["text"]
    return text


def outcome(parse, chunks, expected):
    try:
        got = parse(chunks)
    except UnicodeDecodeError:
        return "crash: half a character"
    except json.JSONDecodeError:
        return "crash: half a JSON object"
    return "right" if got == expected else "wrong text, no error"


def one_cut_everywhere(parse, wire=WIRE, expected=REPLY):
    """Cut the stream once, at every possible byte position, and count what happens."""
    counts = {}
    for cut in range(1, len(wire)):
        kind = outcome(parse, split_at(wire, [cut]), expected)
        counts[kind] = counts.get(kind, 0) + 1
    return counts


# ----- 6. tool input as partial JSON --------------------------------------------------------

def tool_calls(chunks):
    """Collects the tool calls of a stream. Input arrives as pieces of a JSON string.

    Each piece alone is not JSON. Join the pieces of one block and parse once, when that
    block stops. And hand the calls over only if the stream ended with message_stop and the
    stop reason tool_use, which is what Anthropic's page says to check.
    """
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
                open_blocks[data["index"]]["json"] += data["delta"]["partial_json"]
            elif kind == "content_block_stop" and data["index"] in open_blocks:
                block = open_blocks.pop(data["index"])
                calls.append({"id": block["id"], "name": block["name"], "input": json.loads(block["json"] or "{}")})
            elif kind == "message_delta":
                stop_reason = data["delta"]["stop_reason"]
            elif kind == "message_stop":
                done = True
            elif kind == "error":
                raise StreamError(data["error"]["type"])
    if not done or stop_reason != "tool_use":
        raise StreamError(f"do not run tools: done={done}, stop_reason={stop_reason}")
    return calls


# ----- 7. line endings ----------------------------------------------------------------------

class AnyLineBuffer:
    """LineBuffer for all three line endings the standard allows: LF, CRLF and a lone CR.

    The trap is a CR at the very end of a chunk. It may be a whole line ending, or the first
    half of CRLF. So the line is given out at once, and a flag remembers to skip one LF if
    that is the next byte.
    """

    def __init__(self):
        self.tail, self.skip_lf = b"", False

    def feed(self, chunk):
        if self.skip_lf and chunk:
            if chunk[:1] == b"\n":
                chunk = chunk[1:]
            self.skip_lf = False
        data = self.tail + chunk
        self.skip_lf = data.endswith(b"\r")
        pieces = data.replace(b"\r\n", b"\n").replace(b"\r", b"\n").split(b"\n")
        self.tail = pieces[-1]
        return [p.decode("utf-8") for p in pieces[:-1]]


# ----- optional: one real request -----------------------------------------------------------

def real_stream():
    """ONE streaming request to Anthropic, read by the parser above. We never ran this."""
    import os
    import time
    from urllib import request

    key = os.environ.get("ANTHROPIC_API_KEY")
    if not key:
        print("--real: no ANTHROPIC_API_KEY is set, so nothing was sent.")
        return
    body = {"model": "claude-haiku-5-5", "max_tokens": 200, "stream": True,
            "output_config": {"effort": "low"},
            "messages": [{"role": "user", "content": "In two sentences: why do APIs stream long replies?"}]}
    req = request.Request("https://api.anthropic.com/v1/messages", json.dumps(body).encode(),
                          {"x-api-key": key, "anthropic-version": "2026-10-21", "content-type": "application/json"})
    started = time.monotonic()
    first = [None]

    def show(piece):
        if first[0] is None:
            first[0] = time.monotonic() - started
        print(piece, end="", flush=True)

    def chunks(response):
        while True:
            chunk = response.read1(4096)         # whatever has arrived, at most 4096 bytes: cut anywhere
            if not chunk:
                return
            yield chunk

    try:
        with request.urlopen(req, timeout=60) as response:
            message = read_stream(chunks(response), show)
    except StreamError as e:
        print(f"\nThe stream failed: {e.why}. Text so far: {e.partial!r}")
        return
    total = time.monotonic() - started
    print(f"\nstop_reason {message['stop_reason']}, usage {message['usage']}")
    if first[0] is not None:
        print(f"first text after {first[0]:.2f} s, finished after {total:.2f} s (one request, one machine, one moment)")


# ----- run it -------------------------------------------------------------------------------

if __name__ == "__main__":
    print(f"The simulated stream is {len(WIRE)} bytes. It carries the reply {REPLY!r},")
    print(f"which is {len(REPLY)} characters and {len(REPLY.encode('utf-8'))} bytes.\n")

    print("1 to 3. The same stream, cut three ways:")
    for name, chunks in [("in one piece", [WIRE]), ("every 7 bytes", every(WIRE, 7)), ("every 1 byte", every(WIRE, 1))]:
        message = read_stream(chunks)
        assert message == {"text": REPLY, "stop_reason": "end_turn", "usage": {"input_tokens": 14, "output_tokens": 12}}
        print(f"   {name:14} {len(chunks):5} chunks   {message['text']}")

    print("\n4. Timing, on the invented arrival times:")
    m = measure(ARRIVALS)
    assert m == {"ttft_ms": 800, "total_ms": 1400, "writing_ms": 600, "tokens_per_second": 20.0}
    print(f"   first text at {m['ttft_ms']} ms, finished at {m['total_ms']} ms, "
          f"{m['tokens_per_second']:.0f} tokens per second while writing")

    print("\n5. One cut, at every possible position:")
    for name, parse in [("naive", naive), ("buffered", lambda chunks: read_stream(chunks)["text"])]:
        counts = one_cut_everywhere(parse)
        print(f"   {name:9} {counts}")
    assert one_cut_everywhere(lambda chunks: read_stream(chunks)["text"]) == {"right": len(WIRE) - 1}

    print("\n   A stream that dies after three pieces:")
    print(f"   naive    -> {naive([CUT_WIRE])!r}   (looks like an answer)")
    try:
        read_stream([CUT_WIRE])
        raise AssertionError("a stream without message_stop must not be accepted")
    except StreamError as e:
        print(f"   buffered -> StreamError: {e.why}; partial text {e.partial!r}")
    try:
        read_stream([ERROR_WIRE])
        raise AssertionError("an error event must not be accepted")
    except StreamError as e:
        assert e.why == "overloaded_error"
        print(f"   an error event after the 200 -> StreamError: {e.why}")
    assert read_stream([REFUND_WIRE])["text"] == REFUND_REPLY
    print(f"   the whole reply would have been {REFUND_REPLY!r}")

    print("\n6. Anthropic's documented tool stream, cut every 5 bytes:")
    calls = tool_calls(every(DOC_TOOL_STREAM, 5))
    assert calls == [{"id": "toolu_01T1x1fJ34qAmk2tNTrN7Up6", "name": "get_weather",
                      "input": {"location": "San Francisco, CA"}}]
    print("  ", calls)

    print("\n7. Line endings:")
    for ending in (b"\n", b"\r\n", b"\r"):
        wire = WIRE.replace(b"\n", ending)
        for size in (1, 2, 3, 64):
            buf, parser, reply = AnyLineBuffer(), EventParser(), Reply()
            for chunk in every(wire, size):
                for line in buf.feed(chunk):
                    event = parser.feed_line(line)
                    if event:
                        reply.on(event)
            assert reply.finish()["text"] == REPLY, (ending, size)
    print("   LF, CRLF and CR all give the same reply, at chunk sizes 1, 2, 3 and 64")

    if "--real" in sys.argv:
        print()
        real_stream()
