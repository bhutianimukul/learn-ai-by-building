"""Project: classification at scale. The whole program, and every number the lesson prints.

    python3 code/8-building/project-classification-at-scale.py

The replies are a recording of a small language model on 180 messages (code/_lib/ticket_runs.py). No model is called.
The 10,000 messages are generated, and their labels come from a stand-in: they test the plumbing, not the quality.
The small classifier needs NumPy. Without it, that part is skipped and says so.
"""
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from ticket_runs import (LABELS, MIX, REPLIES, SCORES, TEACHER, USUAL, at_scale, judged, matrix, night_tickets, precision,
                         recall, right, shifted, show, small_sorter, sort_night)
from tickets import DEV, EXTRA, HELD

# ---- the night job
night, cache = night_tickets(10_000), {}
labels, sent = sort_night(night, "guide-1", cache)
again = sort_night(night, "guide-1", cache)[1]
print(f"{len(night):,} messages, {len(cache):,} different texts, {sent:,} requests. The same night again: {again}.")
assert (len(cache), sent, again, None in labels) == (5047, 5100, 0, False)
IN, OUT = 238, 2                                         # recorded tokens per message, prompt "guide", rounded
for name, requests, price in (("live", 10_000, (0.10, 0.50)), ("batch", 10_000, (0.05, 0.25)), ("batch, no repeats", sent, (0.05, 0.25))):
    print(f"  {name:18} ${requests * (IN * price[0] + OUT * price[1]) / 1e6:.3f}")

# ---- the sorters
expected = {("names", "DEV"): 29, ("guide", "DEV"): 17, ("pack", "DEV"): 24, ("names, shifted", "DEV"): 42, ("guide, shifted", "DEV"): 50,
            ("names", "HELD"): 25, ("guide", "HELD"): 17, ("pack", "HELD"): 22, ("names, shifted", "HELD"): 51, ("guide, shifted", "HELD"): 43,
            ("small", "HELD"): 42}
print("\nright of 90            safety found, of 15")
for (name, part), want in expected.items():
    table = matrix(judged(name, {"DEV": DEV, "HELD": HELD}[part]))
    print(f"  {name:16}{part:5} {right(table):3}   {table['safety']['safety']:3}")
    assert right(table) == want, (name, part, right(table))
print("\nguide on DEV")
show(matrix(judged("guide", DEV)))
print("\nguide, shifted, on HELD")
show(matrix(judged("guide, shifted", HELD)))

# ---- real traffic
for name, queue, share in (("guide, shifted", 2887, 0.030), ("small", 1480, 0.036)):
    big = at_scale(matrix(judged(name, HELD)), MIX, 10_000)
    flagged = sum(big[truth]["safety"] for truth in LABELS)
    print(f"\n10,000 messages, {name}: {flagged:.0f} in the safety queue, {big['safety']['safety']:.0f} real, precision {precision(big, 'safety'):.1%}")
    assert round(flagged) == queue and abs(precision(big, "safety") - share) < 0.001

# ---- Go deeper
held = {r["id"]: r["label"] for r in HELD}
gaps = lambda rows: [((lambda a: a[0] - a[1])(sorted((s - u for s, u in zip(SCORES[r["id"]], USUAL)), reverse=True)),
                      shifted(SCORES[r["id"]], USUAL) == r["label"]) for r in rows]
dev = gaps(DEV)
limit = min(g for g, _ in dev if sum(ok for q, ok in dev if q >= g) / sum(q >= g for q, _ in dev) >= 0.8)
kept = [(sum(g >= limit for g, _ in p), sum(ok for g, ok in p if g >= limit)) for p in (dev, gaps(HELD))]
print("\ngap limit", round(limit, 2), "kept and right on DEV, HELD:", kept)
assert kept == [(27, 22), (18, 12)]
both = [(held[i], REPLIES["small"][i]) for i in held if REPLIES["small"][i] == REPLIES["guide, shifted"][i]]
print("both agree:", len(both), "right:", sum(a == b for a, b in both))
assert (len(both), sum(a == b for a, b in both)) == (31, 23)
changed = sum(REPLIES["pack"][i] != REPLIES["guide"][i] for i in held)
only = [sum(REPLIES[a][i] == t != REPLIES[b][i] for i, t in held.items()) for a, b in (("guide, shifted", "names, shifted"), ("names, shifted", "guide, shifted"))]
taught = sum(TEACHER[r["id"]] == r["label"] for r in DEV + EXTRA)
print("labels changed by packing:", changed, "| right only with guide, only with names:", only, "| teacher right:", taught, "of 180")
assert (changed, only, taught) == (71, [17, 25], 96)

try:
    import numpy  # noqa: F401
except ImportError:
    print("\nNumPy is not installed, so the small classifier was not trained.")
else:
    rows = DEV + EXTRA
    order = rows[:]
    random.Random("curve").shuffle(order)
    score = lambda sorter: sum(sorter(r["text"]) == r["label"] for r in HELD)
    ours = small_sorter(rows, [r["label"] for r in rows])
    assert [ours(r["text"]) for r in HELD] == [REPLIES["small"][r["id"]] for r in HELD]
    curve = [score(small_sorter(order[:k], [r["label"] for r in order[:k]])) for k in (30, 60, 120, 180)]
    shifted_teacher = score(small_sorter(rows, [TEACHER[r["id"]] for r in rows]))
    print("\nsmall classifier:", score(ours), "| 30, 60, 120, 180 examples:", curve, "| taught by the shifted model:", shifted_teacher)
    assert (score(ours), curve, shifted_teacher) == (42, [28, 29, 35, 42], 24)
