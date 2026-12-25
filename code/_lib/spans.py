# Supplied for the lesson "Traces" (12-production/traces).
#
# Two things live here: a small tracer, and a SIMULATED service for it to watch.
#
# The tracer writes one dictionary per span. The attribute names are the real ones from OpenTelemetry's
# semantic conventions for generative AI (status Development, read on 2026-12-26). Names that start with
# "app." are our own: the conventions have no name for them, or we chose not to look like them.
#
# The service answers one question about an order: search a handbook, ask a model, run the tool the model
# asked for, ask the model again. NO MODEL RUNS. The clock is simulated and every duration, token count
# and text is invented by us:
#
#   the service's own work   5 ms at the start, 4 ms between steps, 5 ms at the end
#   the search               `search_ms`, 90 by default. It returns 4 passages of 250 tokens
#   the model                250 ms, plus 1 ms for every 20 input tokens, plus 12.5 ms per output token
#   the first model call     900 tokens of instructions and tools, plus the passages. It writes 40 tokens
#   the tool                 `tool_ms`, 180 by default. The service gives up on it after 3,000 ms
#   the second model call    everything before, plus 40 and 60 tokens. It writes 160 tokens
#   refused=True             the model API refuses the first attempt after 60 ms. The client waits
#                            2,000 ms and tries again
#   found=False              the search returns nothing. No step fails
#
# Standard library only.
from contextlib import contextmanager

_M = 0xFFFFFFFF


def _rng(seed):
    """mulberry32: a small random generator. Returns a function that gives whole numbers of 32 bits."""
    state = seed & _M

    def draw():
        nonlocal state
        state = (state + 0x6D2B79F5) & _M
        t = state
        t = ((t ^ (t >> 15)) * (t | 1)) & _M
        t ^= (t + (((t ^ (t >> 7)) * (t | 61)) & _M)) & _M
        return (t ^ (t >> 14)) & _M
    return draw


class Clock:
    """A clock that moves only when the code says so. now() is in milliseconds."""
    def __init__(self):
        self.time = 0

    def now(self):
        return self.time

    def sleep(self, ms):
        self.time += ms


clock = Clock()
open_spans = []        # spans that have started and not ended. The innermost is last
finished = []          # spans in the order they ENDED
_draw = [_rng(1)]


def reset(seed=1):
    """An empty tracer and a clock at 0."""
    clock.time = 0
    open_spans.clear()
    finished.clear()
    _draw[0] = _rng(seed)


def new_id(n_bytes):
    """A random id in hexadecimal: 16 bytes for a trace, 8 for a span."""
    return "".join(f"{_draw[0]():08x}" for _ in range(n_bytes // 4))


@contextmanager
def span(name, kind="INTERNAL", remote=None):
    """Time a block of code. The span that is open now becomes the parent.

    `remote` is a parent in another process: {"trace_id": ..., "span_id": ...}, read from a header.
    """
    parent = open_spans[-1] if open_spans else remote
    record = {
        "name": name,
        "kind": kind,
        "trace_id": parent["trace_id"] if parent else new_id(16),
        "span_id": new_id(8),
        "parent_id": parent["span_id"] if parent else None,
        "start_ms": clock.now(),
        "status": "UNSET",
        "attributes": {},
    }
    open_spans.append(record)
    try:
        yield record
    except Exception as error:
        record["status"] = "ERROR"
        record["status_description"] = str(error)
        record["attributes"]["error.type"] = type(error).__name__
        raise
    finally:
        record["end_ms"] = clock.now()
        open_spans.pop()
        finished.append(record)


# ----- the simulated service ------------------------------------------------------------------------

QUESTION = "Where is order 1042? Write to customer@example.com"
ANSWERS = {
    True: "Order 1042 left the warehouse on Tuesday. Delivery takes 3 to 5 working days.",
    False: "Order 1042 left the warehouse on Tuesday. Delivery takes about two weeks.",      # nothing was found: a guess
}


def call_model(request):
    """The stand-in for a model API. It sleeps on the simulated clock and returns counts and a text."""
    if request.get("refused"):
        clock.sleep(60)                                         # refused at once ...
        clock.sleep(2000)                                       # ... and the client waits before it tries again
    clock.sleep(250 + request["input_tokens"] // 20 + request["output_tokens"] * 25 // 2)
    return {
        "model": "example-small-2026-10-01",                    # the exact version that answered. Invented
        "input_tokens": request["input_tokens"],
        "output_tokens": request["output_tokens"],
        "finish_reason": request["finish"],
        "text": request.get("text", ""),
    }


def chat(request, content=False):
    """One traced model call."""
    model = "example-small"
    with span(f"chat {model}", kind="CLIENT") as s:
        s["attributes"].update({
            "gen_ai.operation.name": "chat",
            "gen_ai.provider.name": "example",
            "gen_ai.request.model": model,
        })
        reply = call_model(request)
        s["attributes"].update({
            "gen_ai.response.model": reply["model"],
            "gen_ai.usage.input_tokens": reply["input_tokens"],
            "gen_ai.usage.output_tokens": reply["output_tokens"],
            "gen_ai.response.finish_reasons": [reply["finish_reason"]],
        })
        if request.get("refused"):
            s["attributes"]["app.retries"] = 1
        if content:
            s["attributes"]["gen_ai.input.messages"] = [{"role": "user", "parts": [{"type": "text", "content": QUESTION}]}]
            if reply["text"]:
                s["attributes"]["gen_ai.output.messages"] = [{"role": "assistant", "parts": [{"type": "text", "content": reply["text"]}]}]
        return reply


def search(search_ms, found, content=False):
    with span("retrieval") as s:
        s["attributes"].update({"gen_ai.operation.name": "retrieval", "gen_ai.retrieval.top_k": 4})
        clock.sleep(search_ms)
        passages = 4 if found else 0
        s["attributes"]["app.documents.returned"] = passages
        if content:
            s["attributes"]["gen_ai.retrieval.query.text"] = QUESTION
        return passages


TOOL_LIMIT_MS = 3000


def get_order(tool_ms, content=False):
    with span("execute_tool get_order") as s:
        s["attributes"].update({
            "gen_ai.operation.name": "execute_tool",
            "gen_ai.tool.name": "get_order",
            "gen_ai.tool.call.id": "call_1",
        })
        if content:
            s["attributes"]["gen_ai.tool.call.arguments"] = {"order_id": "1042"}
        clock.sleep(min(tool_ms, TOOL_LIMIT_MS))
        if tool_ms > TOOL_LIMIT_MS:
            raise TimeoutError(f"get_order gave no answer in {TOOL_LIMIT_MS} ms")
        return "shipped on Tuesday"


def handle_request(search_ms=90, tool_ms=180, found=True, refused=False, content=False, seed=1):
    """One request through the service. Returns (the finished spans, the answer)."""
    reset(seed)
    with span("POST /ask", kind="SERVER") as root:
        root["attributes"].update({"http.request.method": "POST", "http.route": "/ask"})
        clock.sleep(5)
        passages = search(search_ms, found, content)
        clock.sleep(4)
        first = {"input_tokens": 900 + 250 * passages, "output_tokens": 40, "finish": "tool_call", "refused": refused}
        chat(first, content)
        clock.sleep(4)
        try:
            get_order(tool_ms, content)
            text = ANSWERS[found]
        except TimeoutError:
            text = "I could not look up your order. Please try again later."       # the failure is handled here
        clock.sleep(4)
        chat({"input_tokens": first["input_tokens"] + 100, "output_tokens": 160, "finish": "stop", "text": text}, content)
        clock.sleep(5)
        root["attributes"]["http.response.status_code"] = 200
    return list(finished), text


# ----- a second service, in another process ---------------------------------------------------------

def make_traceparent(s):
    """The W3C header that carries a trace to the next service: version, trace id, span id, flags."""
    return f"00-{s['trace_id']}-{s['span_id']}-01"


def read_traceparent(header):
    """The parent named in the header, or None when there is no usable header."""
    parts = (header or "").split("-")
    if len(parts) != 4 or len(parts[1]) != 32 or len(parts[2]) != 16:
        return None
    return {"trace_id": parts[1], "span_id": parts[2]}


@contextmanager
def other_process():
    """Code in here cannot see the spans that are open outside, as in a different process."""
    saved = list(open_spans)
    open_spans.clear()
    try:
        yield
    finally:
        open_spans[:] = saved


def orders_service(headers):
    """The order database's own small service. It reads the header if it is there."""
    with other_process():
        with span("GET /orders/{id}", kind="SERVER", remote=read_traceparent(headers.get("traceparent"))):
            clock.sleep(20)
            with span("SELECT orders", kind="CLIENT"):
                clock.sleep(150)
            clock.sleep(10)


# ----- what a careless service records ---------------------------------------------------------------

EMAIL = "customer@example.com"
KEY = "sk-example-not-a-real-key"


def careless_request(fail=False):
    """A traced request in which somebody recorded everything. The secrets are made up."""
    spans, _ = handle_request(content=True, tool_ms=9000 if fail else 180)
    by_name = {s["name"]: s for s in spans}
    by_name["POST /ask"]["attributes"]["user.email"] = EMAIL
    by_name["POST /ask"]["attributes"]["http.request.header.authorization"] = [f"Bearer {KEY}"]
    if fail:
        by_name["execute_tool get_order"]["status_description"] = (
            f"timed out: https://orders.example.com/v1/1042?email={EMAIL}&key={KEY}")
    return spans


def leaks(spans):
    """Every place where the made-up address or the made-up key can still be read."""
    found = []
    for s in spans:
        fields = {**s["attributes"], "status_description": s.get("status_description", "")}
        found += [(s["name"], field) for field, value in fields.items() if EMAIL in str(value) or KEY in str(value)]
    return found


# ----- reading a trace ------------------------------------------------------------------------------

def duration(s):
    return s["end_ms"] - s["start_ms"]


def self_time(s, spans):
    """Milliseconds in which this span ran and none of its children did. Children may overlap."""
    covered, reached = 0, s["start_ms"]
    children = sorted((c for c in spans if c["parent_id"] == s["span_id"]), key=lambda c: c["start_ms"])
    for c in children:
        begin, end = max(c["start_ms"], reached), min(c["end_ms"], s["end_ms"])
        if end > begin:
            covered += end - begin
            reached = end
    return duration(s) - covered


def show(spans, width=40):
    """Print the tree as a waterfall: one line per span, in the order they started."""
    ids = {s["span_id"] for s in spans}
    roots = [s for s in spans if s["parent_id"] not in ids]
    zero = min(s["start_ms"] for s in spans)
    scale = width / max(1, max(s["end_ms"] for s in spans) - zero)

    def line(s, depth):
        left = int((s["start_ms"] - zero) * scale)
        bar = max(1, round(duration(s) * scale))
        mark = "  ERROR " + s["attributes"].get("error.type", "") if s["status"] == "ERROR" else ""
        print(f"{'  ' * depth + s['name']:28}{duration(s):6} ms |{' ' * left}{'#' * bar}{mark}")
        for c in sorted((c for c in spans if c["parent_id"] == s["span_id"]), key=lambda c: c["start_ms"]):
            line(c, depth + 1)

    for root in sorted(roots, key=lambda s: s["start_ms"]):
        line(root, 0)
