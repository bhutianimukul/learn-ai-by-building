"""Checkpoints and resuming: save an agent run after every step, kill it at every moment, and refund the customer once.

Run:  python checkpoints-and-resuming.py

Standard library only. No model is called and no key is needed. The model is a SCRIPTED STAND-IN: five replies that we
wrote. The file, the shop and its tools are real code (code/_lib/checkpoints.py and code/_lib/shop_world.py).

The steps, as in the lesson:
  1. save, load          a new file beside the old one, then a swap
  2. run                 one thing per turn of the loop, and a save after each
  3. crash_everywhere    kill the run at all 18 moments and count refunds, emails and model calls
  4. run_tool_once       the shop stores a key together with the effect
then two experiments (one save per round, a notebook of our own), and two parts of Go deeper: a tool that takes no key,
and a log in place of a file.
"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import checkpoints as c
from checkpoints import (CALLS, PATH, REQUEST, WRITES, crash_everywhere, load, note_first, note_last, run, run_per_round,
                         run_tool, run_tool_once, run_unsaved, save, start_clean, waiting)
from shop_world import fresh_world

# ----- 1: a save that cannot leave half a file ------------------------------------------------------------

start_clean()
assert load(PATH) is None
first = [{"role": "user", "content": REQUEST}]
save(PATH, first)
try:
    save(PATH, first + [object()])                  # dies half way
except TypeError:
    pass
assert load(PATH) == first

# ----- 2 and 3: kill it everywhere --------------------------------------------------------------------------

print(f"{'':32}moments  refunds at the end, one digit per crash  model calls")
table = {}
for title, loop, tool in [("saves nothing", run_unsaved, run_tool), ("saves every step", run, run_tool),
                          ("saves every step, with a key", run, run_tool_once), ("one save per round, with a key", run_per_round, run_tool_once),
                          ("our note first, then the act", run, note_first), ("the act first, then our note", run, note_last)]:
    rows = table[title] = crash_everywhere(loop, tool)
    print(f"{title:32}{len(rows):5}    {''.join(str(r['refunds']) for r in rows):41}{sum(r['calls'] for r in rows):4}")


def odd(title):
    return [(r["point"], r["refunds"], r["emails"]) for r in table[title] if (r["refunds"], r["emails"]) != (1, 1)]


assert [r["point"] for r in table["saves nothing"] if r["refunds"] > 1] == list(range(11, 19))
assert sum(r["calls"] for r in table["saves nothing"]) == 140 and sum(r["calls"] for r in table["saves every step"]) == 95
assert odd("saves every step") == [(11, 2, 1), (15, 1, 2)]
assert odd("saves every step, with a key") == []
assert odd("one save per round, with a key") == [(8, 2, 1), (11, 1, 2)]
assert odd("our note first, then the act") == [(11, 0, 1), (16, 1, 0)]
assert odd("the act first, then our note") == [(11, 2, 1), (16, 1, 2)]

# Moments 10 and 11 leave the same file and a different shop.
left = []
for point in (10, 11):
    start_clean()
    world = fresh_world()
    c.plan_crash(point)
    try:
        run(PATH, world)
    except c.Killed:
        left.append((load(PATH), len(world["refunds"])))
assert left[0][0] == left[1][0] and [n for _, n in left] == [0, 1]
print("\nMoments 10 and 11: the same file, and 0 against 1 refunds in the shop.")

# A key that names the work survives a lost reply.
by_work = lambda q: f"run-7:{q['name']}:{q['input'].get('order_id') or q['input'].get('customer')}"
assert all((r["refunds"], r["emails"]) == (1, 1) for r in crash_everywhere(run_per_round, lambda w, q: run_tool_once(w, q, key=by_work)))

# ----- Go deeper: a tool that takes no key ---------------------------------------------------------------------


def settle(world, request):
    """This request was waiting when the process started. Maybe it ran, maybe not."""
    def block(text, failed=False):
        return {"type": "tool_result", "tool_use_id": request["id"], "content": text, "is_error": failed}
    if request["name"] not in WRITES:
        return run_tool(world, request)
    if request["name"] == "refund_order":
        want = request["input"]
        there = [r for r in world["refunds"] if r["order"] == want["order_id"] and r["amount"] == want["amount"]]
        return block(f"already refunded: {there[0]['id']}") if there else run_tool(world, request)
    return block("Unknown whether this ran before a crash. A person has to check.", failed=True)


def run_careful(path, world, tool=run_tool):
    messages = load(path)
    if messages and waiting(messages):
        messages.append({"role": "user", "content": [settle(world, r) for r in waiting(messages)]})
        save(path, messages)
    return run(path, world, tool)


rows = crash_everywhere(run_careful)
print("Without a key, looking first:", [(r["point"], r["refunds"], r["emails"]) for r in rows if (r["refunds"], r["emails"]) != (1, 1)])
assert [(r["point"], r["refunds"], r["emails"]) for r in rows if (r["refunds"], r["emails"]) != (1, 1)] == [(14, 1, 0)]

# ----- Go deeper: a log in place of a file ------------------------------------------------------------------------


def written(messages):
    whole = sum(len(json.dumps(messages[:n])) for n in range(1, len(messages) + 1))
    return whole, sum(len(json.dumps(m)) + 1 for m in messages)


start_clean()
run(PATH, fresh_world())
assert len(CALLS) == 5 and len(load(PATH)) == 10
print("Characters written, whole list against log:", written(load(PATH)), written([{"role": "user", "content": "x" * 2000}] * 200))
assert written(load(PATH)) == (9805, 1723)
start_clean()
print("\nAll numbers of the lesson hold.")
