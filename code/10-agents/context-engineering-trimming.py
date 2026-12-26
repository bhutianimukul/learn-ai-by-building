"""Context engineering 2: cut tool definitions, results and history, and measure what each cut costs.

Run:  python context-engineering-trimming.py        no key needed, nothing is sent anywhere

Needs only the Python standard library and code/_lib/context_run.py, trim_run.py and long_runs.py.

The agent run is scripted by us, with real token counts (o200k_base). missing() tests the window:
is a fact that the next step uses still there? It does not test a model. Part 8 does: it scores
recorded replies of two small models. To use this on your own agent, pass your requests in the same
shape, write your own NEEDS, and replace count() with your vendor's counter.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 later:
  1. clear old tool results
  2. test what the next step needs
  3. compare the cuts
  4. the bill with a prompt cache
  5. drop messages by age
  6. clear a little before every request
  7. when clearing pays
  8. two recorded models, with and without the extra text
  9. how far back a step reaches
"""

import copy
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from context_run import GUESSED, STEPS, count, make_requests
from long_runs import POSITIONS, RUNS, RUNS_17, recall
from trim_run import NEEDS, PLACEHOLDER, PRICE, clear_once, last_messages, plain_cost, shared_prefix, swap_tracker, total, window_text


def clear_old(request, keep):
    new = copy.deepcopy(request)
    results = [b for m in new["messages"] for b in m["content"] if b["type"] == "tool_result"]
    for block in results[:-keep]:
        if count(block["content"]) > count(PLACEHOLDER):
            block["content"] = PLACEHOLDER
    return new


def missing(request, needs):
    text = window_text(request)
    return [name for name, places in needs if not any(place in text for place in places)]


def report(requests):
    return (sum(total(r) for r in requests), max(total(r) for r in requests),
            [(i + 1, name) for i, r in enumerate(requests) for name in missing(r, NEEDS[i])])


def cached_cost(requests):
    dollars, before = 0, None
    for request in requests:
        read = shared_prefix(before, request) if before else 0
        dollars += (read * PRICE["read"] + (total(request) - read) * PRICE["write"]) / 1_000_000
        before = request
    return dollars


def cents(dollars):
    return round(dollars * 100, 3)


def requests_to_pay(cleared, after, read=PRICE["read"], write=PRICE["write"]):
    return math.ceil(after * (write - read) / (cleared * read))


def reach(results, value):
    for back, text in enumerate(reversed(results), start=1):
        if value in text:
            return back
    return None


def main():
    run = make_requests()
    print("1 and 2. Clear old results, and test")
    want = {3: (12190, []), 2: (10506, []), 1: (8822, [(5, "the exact text to replace")])}
    for keep, (sent, lost) in want.items():
        got = report([clear_old(r, keep) for r in run])
        print(f"   keep {keep}: {got}")
        assert (got[0], got[2]) == (sent, lost)

    print("\n3 and 4. The cuts, one after another")
    full, tail = make_requests(tracker=True), make_requests(tracker=True, log="tail")
    search, short = [swap_tracker(r) for r in full], [swap_tracker(r) for r in tail]
    rows = [("as it was", full, 24701, 4210, 1.257), ("tracker behind a search", search, 17218, 3141, 0.926), ("+ short log", short, 9886, 1919, 0.559),
            ("+ keep 2", [clear_old(r, 2) for r in short], 8643, 1457, 0.695), ("+ keep 1", [clear_old(r, 1) for r in short], 8181, 1457, 0.559)]
    for name, requests, sent, largest, cost in rows:
        got = report(requests)
        print(f"   {name:24}{got[0]:7,}{got[1]:7,}  {cents(plain_cost(requests)):.2f} / {cents(cached_cost(requests)):.2f} cents  {got[2]}")
        assert got[:2] == (sent, largest) and abs(cents(cached_cost(requests)) - cost) < 0.0011
    assert sum(map(total, run)) - sum(map(total, make_requests(log="tail"))) == 7332

    print("\n5. The newest four messages")
    cut = [last_messages(r, 4) for r in run]
    print("  ", report(cut), cents(cached_cost(cut)))
    assert report(cut)[0] == 9154 and (5, "the user's limit") in report(cut)[2] and abs(cents(cached_cost(cut)) - 1.306) < 0.001

    print("\n6. A little before every request")
    tidy = [clear_old(r, 3) for r in run]
    print("   cached:", cents(cached_cost(run)), "->", cents(cached_cost(tidy)), "  no cache:", cents(plain_cost(run)), "->", cents(plain_cost(tidy)))
    assert abs(cents(cached_cost(run)) - 0.900) < 0.001 and abs(cents(cached_cost(tidy)) - 1.075) < 0.001
    assert shared_prefix(tidy[3], tidy[4]) == 850

    print("\n7. When clearing pays")
    for at, needed, cost in ((4, 3, 0.877), (5, 5, 0.925), (6, 8, 0.980)):
        after = total(run[at - 2]) - total(run[1])
        got = requests_to_pay(1428 - 17, after), cents(cached_cost(clear_once(run, at, 1)))
        print(f"   at request {at}: {got}, {8 - at} left")
        assert got[0] == needed and abs(got[1] - cost) < 0.001
    assert requests_to_pay(50_000, 20_000) == 10

    print("\n8. Two recorded models")
    for key, small, large in (("plain-20", 33, 117), ("plain-5", 25, 72), ("oracle", 20, 23), ("closed", 0, 0)):
        got = [sum(recall(key, p, runs) for p in POSITIONS[key]) for runs in (RUNS, RUNS_17)]
        print(f"   {key:9}", got, "of", 24 * len(POSITIONS[key]))
        assert got == [small, large]

    print("\n9. How far back")
    seen, far = [], {}
    for step in STEPS:
        for name, value in step["input"].items():
            far[step["name"], name] = [reach(seen, line) for line in value.splitlines()]
        seen.append(step["result"])
    print("  ", far)
    assert far["edit_file", "old"] == [2, 2] and far["edit_file", "path"] == [3]
    assert not GUESSED, GUESSED
    print("\nAll numbers match the lesson.")


if __name__ == "__main__":
    main()
