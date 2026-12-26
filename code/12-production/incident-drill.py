"""Break it on purpose: three incidents of one simulated service, diagnosed from traces.

    python3 code/12-production/incident-drill.py

SIMULATED traffic (code/_lib/drill_desk.py). No model runs, no network, no key. The script checks the lesson's numbers.
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from drill_desk import FIXES, INCIDENTS, average, by_ten_minutes, clock, incident, row, split, started

RIGHT = {"A": "prompt", "B": "index", "C": "app"}
FIELDS = ("topic", "channel", "model", "prompt", "passages", "tool tries")


def between(rows, begin, end):
    return [r for r in rows if begin <= r["minute"] < end]


print("1. One trace as a row")
usual, cold = row(incident("A")[0]), row(incident("A")[1201])
for r in (usual, cold):
    print(f"   {r['id']} prompt {r['prompt']}: read {r['read']}, cached {r['cached']}, written {r['written']}, ${r['cost']:.6f}")
assert round(usual["cost"], 6) == 0.00254 and round(cold["cost"], 6) == 0.007785

print("\n2. When did it start?")
starts = {}
for name, about in INCIDENTS.items():
    rows = [row(t) for t in incident(name)]
    starts[name] = {s: started(rows, s) for s in ("cost", "good", "errors")}
    print(f"   {name}:", {s: m and clock(m) for s, m in starts[name].items()}, " noticed", clock(about["noticed"]))
assert starts == {"A": {"cost": 680, "good": None, "errors": None}, "B": {"cost": None, "good": 700, "errors": None},
                  "C": {"cost": 720, "good": None, "errors": 720}}
costs = [1000 * v for _, v in by_ten_minutes([row(t) for t in incident("C")], "cost")]
print(f"   C: cost of 1,000 requests ${sum(costs[:12]) / 12:.2f} before 12:00 and ${sum(costs[12:21]) / 9:.2f} during the outage")
assert round(sum(costs[:12]) / 12, 2) == 3.27 and round(sum(costs[12:21]) / 9, 2) == 2.13

print("\n3. Who has the change? Shares of the change, first hour after the start")
shares = {}
for name, about in INCIDENTS.items():
    rows, signal = [row(t) for t in incident(name)], about["signal"]
    begin = starts[name][signal]
    before, after = between(rows, 600, begin), between(rows, begin, begin + 60)
    print(f"   {name} {signal}: {average(before, signal):.4f} -> {average(after, signal):.4f}")
    for field in FIELDS:
        shares[name, field] = {k: round(v, 2) for k, v in split(before, after, field, signal).items()}
        print(f"      {field:10} {shares[name, field]}")
assert shares["A", "prompt"] == {"v11": 0.0, "v12": 1.0} and shares["A", "topic"]["orders"] == 0.63
assert shares["B", "passages"] == {0: 0.97, 4: 0.03} and shares["B", "topic"]["returns"] == 0.99
assert shares["C", "tool tries"] == {0: -0.01, 3: 1.01} and shares["C", "prompt"] == {"v11": 0.3, "v12": 0.7}

print("\n4. Every fix on every incident, 30 minutes after it")
for name, about in INCIDENTS.items():
    signal, at = about["signal"], about["noticed"] + 15
    works = []
    for fix in FIXES:
        rows = [row(t) for t in incident(name, fix, at)]
        usual, now = average(between(rows, 600, starts[name][signal]), signal), average(between(rows, at, at + 30), signal)
        ended = abs(now - usual) < 0.1 * abs(average(between(rows, starts[name][signal], at), signal) - usual)
        works += [fix] * ended
        print(f"   {name} {FIXES[fix]:34} {now:.4f} (usual {usual:.4f}) {'fixed' if ended else 'no change'}")
    assert works == [RIGHT[name]]

print("\n5. The numbers of the postmortem")
facts = {}
for name, about in INCIDENTS.items():
    signal, begin, at = about["signal"], starts[name][about["signal"]], about["noticed"] + 15
    rows = [row(t) for t in incident(name, RIGHT[name], at)]
    usual, hit = average(between(rows, 600, begin), signal), between(rows, begin, at)
    values = [r[signal] for r in hit if r[signal] is not None]
    facts[name] = (about["noticed"] - begin, at - begin, len(hit), round(sum(values) - len(values) * usual, 2))
    print(f"   {name}: noticed after {facts[name][0]} min, fixed after {facts[name][1]}, {facts[name][2]} requests, extra {facts[name][3]}")
assert facts == {"A": (80, 95, 1140, 6.3), "B": (70, 85, 1020, -150.55), "C": (6, 21, 252, 116.42)}

print("\n6. Experiment 1: roll back the last change in C (12:21, next 30 minutes)")
for fix in (None, "prompt", "app"):
    w = between([row(t) for t in incident("C", fix, 741)], 741, 771)
    count = (sum(r["errors"] for r in w), sum(r["good"] == 0 for r in w))
    print(f"   {FIXES.get(fix, 'nothing'):24} failed {count[0]:3}, bad answers {count[1]:3} of {len(w)}")
    assert count == {None: (158, 13), "prompt": (158, 13), "app": (0, 152)}[fix]

print("\n7. Experiment 2: look for errors in B")
rows = between([row(t) for t in incident("B")], 700, 785)
bad = [r for r in rows if r["good"] == 0]
lost = [r for r in rows if r["passages"] == 0]
healthy = [r for r in between([row(t) for t in incident("B")], 600, 700) if r["topic"] == "returns"]
print(f"   bad answers {len(bad)}, with an error {sum(r['errors'] for r in bad)}, with nothing found {sum(r['passages'] == 0 for r in bad)}")
print(f"   returns, nothing found: ${1000 * average(lost, 'cost'):.2f} per 1,000, {average(lost, 'ms'):.0f} ms, {average(lost, 'good'):.0%} good")
print(f"   returns, before:        ${1000 * average(healthy, 'cost'):.2f} per 1,000, {average(healthy, 'ms'):.0f} ms, {average(healthy, 'good'):.0%} good")
assert (len(bad), sum(r["errors"] for r in bad), sum(r["passages"] == 0 for r in bad)) == (200, 0, 156)
assert (round(1000 * average(lost, "cost"), 2), round(1000 * average(healthy, "cost"), 2)) == (1.41, 2.40)

print("\n8. Exercise: which factor of the cost moved in A?")
rows = [row(t) for t in incident("A")]


def factors(rows, minutes):
    calls, tokens = sum(r["calls"] for r in rows), sum(r["read"] + r["written"] for r in rows)
    return {"requests a minute": len(rows) / minutes, "calls per request": calls / len(rows),
            "tokens per call": tokens / calls, "dollars per million tokens": 1e6 * sum(r["cost"] for r in rows) / tokens}


old, new = factors(between(rows, 600, 680), 80), factors(between(rows, 680, 840), 160)
for k in old:
    print(f"   {k:28} {old[k]:10.3f} -> {new[k]:10.3f}   x {new[k] / old[k]:.2f}")
assert [round(new[k] / old[k], 2) for k in old] == [1.0, 1.0, 1.0, 2.65]
assert round(old["dollars per million tokens"], 2) == 0.31 and round(new["dollars per million tokens"], 2) == 0.83
print("\nAll checks passed.")
