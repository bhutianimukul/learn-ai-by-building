# Supplied for the lesson "Streaming" (8-building/streaming).
#
# Two kinds of thing live here, and the lesson keeps them apart:
#
#   1. SIMULATED streams. We wrote these bytes ourselves, in the event format that
#      Anthropic documents for its Messages API. No model produced them and no server
#      sent them. The arrival times in ARRIVALS are invented round numbers, chosen so
#      the arithmetic can be checked by hand. They are not measurements of anything.
#   2. One DOCUMENTED EXAMPLE, copied exactly from Anthropic's public docs on
#      2026-12-25: DOC_TOOL_STREAM. It is the vendor's sample of a stream with a tool
#      call in it. Nobody ran a model to make it for this course.
#
# Standard library only.
import json


def sse(event, data):
    """One server-sent event as bytes: an event line, a data line, a blank line."""
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n".encode("utf-8")


def _delta(text):
    return sse("content_block_delta",
               {"type": "content_block_delta", "index": 0, "delta": {"type": "text_delta", "text": text}})


def _start(model_id, input_tokens):
    return sse("message_start", {"type": "message_start", "message": {
        "id": "msg_simulated_01", "type": "message", "role": "assistant", "content": [],
        "model": model_id, "stop_reason": None, "stop_sequence": None,
        "usage": {"input_tokens": input_tokens, "output_tokens": 1}}})


_BLOCK_START = sse("content_block_start",
                   {"type": "content_block_start", "index": 0, "content_block": {"type": "text", "text": ""}})
_PING = sse("ping", {"type": "ping"})
_BLOCK_STOP = sse("content_block_stop", {"type": "content_block_stop", "index": 0})
_STOP = sse("message_stop", {"type": "message_stop"})


def _end(stop_reason, output_tokens):
    return sse("message_delta", {"type": "message_delta",
                                 "delta": {"stop_reason": stop_reason, "stop_sequence": None},
                                 "usage": {"output_tokens": output_tokens}})


# ---------- 1. simulated streams ----------

# The pieces of the reply, in the order they are sent. Three of them hold a character
# that takes more than one byte in UTF-8: é is 2 bytes, ☕ is 3 and ₹ is 3.
PIECES = ["Your", " café", " order", " is", " ready", " ☕", ".", " Total", ": ₹", "120", "."]
REPLY = "".join(PIECES)                      # "Your café order is ready ☕. Total: ₹120."

# The events of the main stream, one bytes object each, in order.
EVENTS = ([_start("simulated-model", 14), _BLOCK_START, _PING]
          + [_delta(p) for p in PIECES]
          + [_BLOCK_STOP, _end("end_turn", 12), _STOP])

# The whole stream as one bytes object: what the network would carry, start to end.
WIRE = b"".join(EVENTS)

# A stream that dies part of the way through. The connection closes after the third
# text delta: no content_block_stop, no message_delta, no message_stop.
REFUND_PIECES = ["The refund", " is approved", ".", " It will not", " be paid until", " the form is signed."]
REFUND_REPLY = "".join(REFUND_PIECES)
CUT_WIRE = b"".join([_start("simulated-model", 21), _BLOCK_START] + [_delta(p) for p in REFUND_PIECES[:3]])

# The same start, then an error event. The error event itself is copied from
# Anthropic's "Streaming messages" page ("Example error").
ERROR_EVENT = b'event: error\ndata: {"type": "error", "error": {"type": "overloaded_error", "message": "Overloaded"}}\n\n'
ERROR_WIRE = CUT_WIRE + ERROR_EVENT

# The whole refund reply, finished properly, for comparison.
REFUND_WIRE = b"".join([_start("simulated-model", 21), _BLOCK_START] + [_delta(p) for p in REFUND_PIECES]
                       + [_BLOCK_STOP, _end("end_turn", 17), _STOP])

# Invented arrival times, in milliseconds after the request was sent. Each item is
# (time, bytes that arrived at that time). The first text delta is split over two
# reads on purpose: its first half arrives at 700 ms and its second half at 800 ms.
_first = _delta(PIECES[0])
ARRIVALS = ([(600, _start("simulated-model", 14)), (620, _BLOCK_START), (640, _PING),
             (700, _first[:40]), (800, _first[40:])]
            + [(800 + 55 * i, _delta(p)) for i, p in enumerate(PIECES[1:], start=1)]
            + [(1370, _BLOCK_STOP), (1390, _end("end_turn", 12)), (1400, _STOP)])


def split_at(data, cuts):
    """Cut `data` into chunks at the byte positions in `cuts`. A cut at 5 means: after byte 5."""
    edges = [0] + sorted(c for c in set(cuts) if 0 < c < len(data)) + [len(data)]
    return [data[a:b] for a, b in zip(edges, edges[1:])]


def every(data, size):
    """Cut `data` into chunks of `size` bytes. The last one may be shorter."""
    return [data[i:i + size] for i in range(0, len(data), size)]


# ---------- 2. the vendor's documented example ----------

# Anthropic, "Streaming messages", the response under "Streaming request with tool use".
# https://platform.claude.com/docs/en/build-with-claude/streaming
DOC_TOOL_STREAM = r'''event: message_start
data: {"type":"message_start","message":{"id":"msg_014p7gG3wDgGV9EUtLvnow3U","type":"message","role":"assistant","model":"claude-opus-5","stop_sequence":null,"usage":{"input_tokens":472,"output_tokens":2},"content":[],"stop_reason":null}}

event: content_block_start
data: {"type":"content_block_start","index":0,"content_block":{"type":"text","text":""}}

event: ping
data: {"type": "ping"}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"Okay"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":","}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" let"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"'s"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" check"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" the"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" weather"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" for"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" San"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" Francisco"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":","}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":" CA"}}

event: content_block_delta
data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":":"}}

event: content_block_stop
data: {"type":"content_block_stop","index":0}

event: content_block_start
data: {"type":"content_block_start","index":1,"content_block":{"type":"tool_use","id":"toolu_01T1x1fJ34qAmk2tNTrN7Up6","name":"get_weather","input":{}}}

event: content_block_delta
data: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":""}}

event: content_block_delta
data: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":"{\"location\":"}}

event: content_block_delta
data: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":" \"San"}}

event: content_block_delta
data: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":" Francisc"}}

event: content_block_delta
data: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":"o,"}}

event: content_block_delta
data: {"type":"content_block_delta","index":1,"delta":{"type":"input_json_delta","partial_json":" CA\"}"}}

event: content_block_stop
data: {"type":"content_block_stop","index":1}

event: message_delta
data: {"type":"message_delta","delta":{"stop_reason":"tool_use","stop_sequence":null},"usage":{"output_tokens":89}}

event: message_stop
data: {"type":"message_stop"}

'''.encode("utf-8")
