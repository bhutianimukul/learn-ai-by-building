"""LangGraph 4: tracing with LangSmith. Trace one run of the refund agent and find its slowest step.

Run:  python langsmith-tracing.py          the whole lesson, with its numbers checked

Needs only the Python standard library and code/_lib. LangSmith is not used, nothing is sent, and no model runs.
The tracer (code/_lib/run_tree.py) is ours and records calls that really happen. The clock is simulated.

  1. a decorator that turns a call into a run
  2. dotted order: sorting makes a tree
  3. the slowest run, and the slowest name
  4. a function that nobody decorated
  5. a lost context: two traces for one ticket
  6. the thread id on every run
  7. two versions compared by name
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import run_tree
from run_tree import RUNS, dotted_order, handle_ticket, ms, print_tree, self_time


def section(title):
    print(f"\n--- {title}")


def by_name(runs):
    total = {}
    for run in runs:
        total[run["name"]] = total.get(run["name"], 0) + self_time(run, runs)
    return sorted(total.items(), key=lambda pair: -pair[1])


section("1 and 2. one ticket as a tree")
print(handle_ticket())
print_tree()
assert len(RUNS) == 14 and ms(RUNS[0]) == 4684
assert dotted_order(RUNS[9]) == "000000Zr01.001410Zr08.001412Zr09.001412Zr10"
assert [r["parent_run_id"] for r in RUNS if r["name"] == "pay"] == ["r09", "r09"]
assert [r["id"] for r in sorted(RUNS[::-1], key=dotted_order)] == [r["id"] for r in RUNS]

section("3. the slowest step")
slowest = max(RUNS, key=self_time)
print("run: ", slowest["name"], self_time(slowest), "\nname:", by_name(RUNS)[:3])
assert (slowest["name"], self_time(slowest)) == ("refund_order", 1500)
assert by_name(RUNS)[0] == ("call_model", 2364)
assert sum(map(self_time, RUNS)) == 4684
before = list(RUNS)
handle_ticket(wait=100)
assert ms(RUNS[0]) == 3284

section("4. pay is not decorated")
handle_ticket(skip=["pay"])
refund = next(r for r in RUNS if r["name"] == "refund_order")
print("own time of refund_order:", self_time(refund), " errors:", [r["name"] for r in RUNS if r["error"]])
assert self_time(refund) == 2150 and ms(RUNS[0]) == 4684 and not any(r["error"] for r in RUNS)

section("5. refund_order in a new thread")
handle_ticket(new_thread=["refund_order"])
traces = {t: sum(r["trace_id"] == t for r in RUNS) for t in sorted({r["trace_id"] for r in RUNS})}
print("runs in each trace:", traces)
assert traces == {"r01": 10, "r09": 4}
assert max(self_time(r) for r in RUNS if r["name"] == "tools") == 2272

section("6. the thread id")
plain, thread = run_tree.start_run, {"thread_id": "ticket-881"}
tokens = lambda: sum(r["total_tokens"] for r in RUNS if r["metadata"].get("thread_id") == "ticket-881")
run_tree.start_run = lambda name, kind, parent, inputs=None, metadata=None: plain(name, kind, parent, inputs, None if parent else thread)
handle_ticket()
only_root = tokens()
run_tree.start_run = lambda name, kind, parent, inputs=None, metadata=None: plain(name, kind, parent, inputs, {**(parent["metadata"] if parent else thread), **(metadata or {})})
handle_ticket()
print("tokens of the thread, only the root marked:", only_root, " every run marked:", tokens())
assert (only_root, tokens()) == (0, 2760)
run_tree.start_run = plain

section("7. before and after")
handle_ticket(wait=100, instructions=2700)
a, b = dict(by_name(before)), dict(by_name(RUNS))
changes = sorted(((n, b.get(n, 0) - a.get(n, 0)) for n in {*a, *b}), key=lambda x: (-abs(x[1]), x[0]))
print("total:", ms(before[0]), "->", ms(RUNS[0]), changes[:2])
assert ms(RUNS[0]) == 3884 and changes[:2] == [("refund_order", -1400), ("call_model", 600)]
print("\nAll numbers of the lesson are confirmed.")
