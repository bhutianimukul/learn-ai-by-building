"""Caching inside the loop: ten turns of a coding session, and what a change in the middle does to the bill.

Run:  python3 code/13-inside-claude-codex/caching-in-the-loop.py      (standard library only, under a second)

What is real:      the rules (Anthropic's prompt caching guide) and the prices, both read on 26 December 2026.
What is invented:  the session. Ten turns with sizes we chose, one request for each turn.
What did not run:  any model, any API, Claude Code, Codex.

1. the calm session     2. one change at turn 6     3. a break     4. another model for one turn
5. twenty steps back    6. when compaction pays
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from loop_cache import (ADDED, HEAD, LOOK_BACK, PRICES, Cache, clock, compacted, edited, hit_rate, noted, run, session,
                        show, size, total)

s = session()


def cost(rows):
    return total(rows, "dollars")


print("1. The calm session, Claude Opus 5.6")
calm = run(s)
show(calm)
plain = total(calm, "sent") * PRICES["Opus 5.6"]["input"] / 1e6
print(f"without a cache: ${plain:.3f}")
assert (total(calm, "sent"), total(calm, "read"), total(calm, "written")) == (331_800, 286_600, 45_200)
assert size(HEAD) + sum(ADDED) == 45_200
assert f"{cost(calm):.3f} {plain:.3f} {hit_rate(calm):.1%}" == "0.283 1.327 86.4%"

print("\n2. One change at turn 6")
changes = {
    "a note in a message": noted(s), "compaction": compacted(s), "the project's rules": edited(s, "project"),
    "the system prompt": edited(s, "system"), "a tool": edited(s, "tools"), "a clock, every turn": clock(s),
}
found = {}
for name, requests in changes.items():
    rows = run(requests)
    found[name] = (rows[5]["read"], rows[5]["written"], round(cost(rows), 3))
    print(f"{name:21} turn 6 reads {rows[5]['read']:6,}, writes {rows[5]['written']:6,}. session ${cost(rows):.3f} ({cost(rows) / cost(calm) - 1:+.0%})")
assert found == {
    "a note in a message": (33_000, 3_100, 0.284), "compaction": (16_000, 6_500, 0.287),
    "the project's rules": (16_000, 20_000, 0.365), "the system prompt": (0, 36_000, 0.442),
    "a tool": (0, 36_000, 0.442), "a clock, every turn": (0, 36_000, 1.659)}
assert round(cost(run(edited(s, "tools"))) / cost(calm) - 1, 2) == 0.56
assert round(cost(run(clock(s))) / plain, 2) == 1.25

print("\n3. Ten minutes away before turn 6")
for lifetime in (5, 60):
    for pause in (0, 10):
        rows = run(s, pause=pause, lifetime=lifetime)
        print(f"lifetime {lifetime:2} min, break {pause:2} min: turn 6 reads {rows[5]['read']:6,}. hit rate {hit_rate(rows):.1%}, ${cost(rows):.3f}")
hour = cost(run(s, lifetime=60))
assert f"{cost(run(s, pause=10)):.3f} {hour:.3f} {hour / cost(calm):.2f}" == "0.442 0.419 1.48"
first = next(at for at in range(2, 11) if cost(run(s, pause=10, at=at)) > hour)
print(f"one hour is the cheaper lifetime if the break comes before turn {first} or later")
assert first == 5

print("\n4. Turn 6 on another model")
turn6 = {}
for model in PRICES:
    rows = run(s, models={6: model})
    turn6[model] = rows[5]["dollars"]
    print(f"{model:10} turn 6 ${rows[5]['dollars']:.4f}, session ${cost(rows):.3f}")
assert [round(v, 4) for v in turn6.values()] == [0.0216, 0.09, 0.0045]
assert round(turn6["Sonnet 5.6"] / turn6["Opus 5.6"], 1) == 4.2

print("\n5. Twenty steps back: the last request ended at block 15")


def grown(n):
    return HEAD + [(f"step {i}", "v1", 500) for i in range(1, n - 2)]


for now, marks in ((34, [2, 34]), (35, [2, 35]), (35, [2, 15, 35])):
    cache = Cache()
    cache.send(grown(15), 0)
    read, _ = cache.send(grown(now), 1, marks=marks)
    print(f"now {now} blocks, marks at {marks}: {read} blocks read")
    assert read == (2 if marks == [2, 35] else 15)
assert LOOK_BACK == 20

print("\n6. After how many turns does a compaction pay?")
P = PRICES["Opus 5.6"]


def payback(conversation, summary, system=16_000, project=2_000, ask=200):
    once = ((system + project + conversation) * P["read"] + ask * P["write_5m"]
            + summary * P["output"] + (project + summary) * P["write_5m"])
    return once / ((conversation - summary) * P["read"])


answers = {c: round(payback(c, m), 1) for c, m in ((15_000, 1_500), (100_000, 3_000), (300_000, 3_000))}
print(answers)
assert answers == {15_000: 20.4, 100_000: 5.6, 300_000: 2.5}
print("\nAll numbers as in the lesson.")
