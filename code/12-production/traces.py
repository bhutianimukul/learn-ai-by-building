"""Traces: one request as a tree of timed steps.

Run:  python traces.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/spans.py from this repository.

The service is a SIMULATION. No model runs: durations, token counts and texts are invented, and so
are the email address and the key. The attribute names are OpenTelemetry's, read on 2026-12-26. The
gen_ai.* names have the status Development, which means they may still change.

The steps, as in the lesson:
  1. the tracer: a span is a timed block with a parent
  2. a model call described in the agreed names
  3. self time: where the time really went
  4. an exporter with an allow-list
  5. two processes, without and with a traceparent header
  6. a secret that leaves through an error message
  7. children that overlap, two users at once, and sampling
"""
import asyncio
import contextvars
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from spans import (careless_request, chat, clock, duration, finished, handle_request, leaks, make_traceparent,
                   orders_service, read_traceparent, reset, self_time, show, span)


def title(text):
    print(f"\n--- {text}")


# ----- 1. the tracer ---------------------------------------------------------------------------

title("1. two nested spans, in the order they ended")
reset()
with span("POST /ask", kind="SERVER"):
    clock.sleep(5)
    with span("retrieval"):
        clock.sleep(90)
    clock.sleep(10)
for s in finished:
    print(f"{s['name']:10} {s['start_ms']:3} to {s['end_ms']:3} ms  span {s['span_id'][:6]}  parent {str(s['parent_id'])[:6]}")
assert [s["name"] for s in finished] == ["retrieval", "POST /ask"]
assert finished[0]["parent_id"] == finished[1]["span_id"] and finished[0]["trace_id"] == finished[1]["trace_id"]


# ----- 2. one model call -----------------------------------------------------------------------

title("2. a model call in the agreed names")
reset()
chat({"input_tokens": 1900, "output_tokens": 40, "finish": "tool_call"})
for key, value in finished[0]["attributes"].items():
    print(f"{key:32} {value}")
assert finished[0]["name"] == "chat example-small" and duration(finished[0]) == 845


# ----- 3. where the time went ------------------------------------------------------------------

title("3. four versions of the same request")
expected = {"normal": 3487, "slow tool": 4707, "refused once": 5547, "nothing found": 3387}
settings = {"normal": {}, "slow tool": {"tool_ms": 1400}, "refused once": {"refused": True}, "nothing found": {"found": False}}
for name, setting in settings.items():
    spans, answer = handle_request(**setting)
    print(f"\n{name}: the user reads: {answer}")
    show(spans)
    root = spans[-1]
    assert duration(root) == expected[name] and self_time(root, spans) == 22
    assert sum(self_time(s, spans) for s in spans) == duration(root)
    assert all(s["status"] == "UNSET" for s in spans)              # none of the four contains an error
assert spans[0]["attributes"]["app.documents.returned"] == 0       # the only sign of the wrong answer


# ----- 4. export from an allow-list ------------------------------------------------------------

SAFE = {
    "gen_ai.operation.name", "gen_ai.provider.name", "gen_ai.request.model", "gen_ai.response.model",
    "gen_ai.usage.input_tokens", "gen_ai.usage.output_tokens", "gen_ai.response.finish_reasons",
    "gen_ai.tool.name", "gen_ai.tool.call.id", "gen_ai.retrieval.top_k", "error.type",
    "http.request.method", "http.route", "http.response.status_code", "app.retries", "app.documents.returned",
}


def export(spans):
    """Copies of the spans with only the attributes somebody has reviewed."""
    return [{**s, "attributes": {k: v for k, v in s["attributes"].items() if k in SAFE}} for s in spans]


title("4. an allow-list")
raw = careless_request()
print("before:", leaks(raw))
print("after: ", leaks(export(raw)))
assert len(leaks(raw)) == 5 and leaks(export(raw)) == []


# ----- 5. another process ----------------------------------------------------------------------

title("5. the order lookup in another process")
for send_header in (False, True):
    reset()
    with span("POST /ask", kind="SERVER"):
        with span("execute_tool get_order") as tool:
            orders_service({"traceparent": make_traceparent(tool)} if send_header else {})
    traces = len({s["trace_id"] for s in finished})
    print("with the header:" if send_header else "without the header:", traces, "trace(s)")
    show(finished)
    assert traces == (1 if send_header else 2)
header = "00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01"       # the example of the W3C page
assert make_traceparent(read_traceparent(header)) == header


# ----- 6. the side door ------------------------------------------------------------------------

title("6. the same exporter, on a failed request")
exported = export(careless_request(fail=True))
print(leaks(exported))
assert leaks(exported) == [("execute_tool get_order", "status_description")]


# ----- 7. overlap, concurrency, sampling -------------------------------------------------------

title("7. children side by side")


def fake(span_id, parent_id, start, end):
    return {"span_id": span_id, "parent_id": parent_id, "start_ms": start, "end_ms": end}


together = [fake("root", None, 0, 320), fake("search", "root", 10, 310), fake("tool", "root", 12, 312)]
print("lengths subtracted:", 320 - 300 - 300, "  covered once:", self_time(together[0], together))
assert self_time(together[0], together) == 18

title("7. two users at once: who is the parent of each model call?")
current = contextvars.ContextVar("current", default=None)
shared, parents = [], {}


async def ask(user):
    shared.append(user)
    current.set(user)
    await asyncio.sleep(0)
    parents[user] = (shared[-1], current.get())


async def two_users():
    await asyncio.gather(ask("A"), ask("B"))


asyncio.run(two_users())
for user, (by_list, by_context) in parents.items():
    print(f"model call of {user}: shared list says {by_list}, context variable says {by_context}")
assert parents == {"A": ("B", "A"), "B": ("B", "B")}

title("7. 2,000 requests, two ways to keep a few")
kept = {"all": [], "head": [], "tail": []}
for i in range(2000):
    spans, _ = handle_request(tool_ms=9000 if i % 100 == 37 else 180, refused=(i % 50 == 11), seed=i + 1)
    failed = any(s["status"] == "ERROR" for s in spans)
    slow = duration(spans[-1]) > 5000
    chosen = int(spans[0]["trace_id"][-8:], 16) % 20 == 0
    row = (failed, slow)
    kept["all"].append(row)
    if chosen:
        kept["head"].append(row)
    if failed or slow or chosen:
        kept["tail"].append(row)
counts = {name: (len(rows), sum(f for f, _ in rows), sum(s for _, s in rows)) for name, rows in kept.items()}
print(f"{'':6}{'kept':>6}{'failed':>8}{'slow':>6}")
for name, (n, f, s) in counts.items():
    print(f"{name:6}{n:6}{f:8}{s:6}")
assert counts == {"all": (2000, 20, 60), "head": (113, 1, 4), "tail": (169, 20, 60)}

print("\nall checks passed")
