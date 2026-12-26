"""The AI engineer interview: top-p, attention, a trace and two follow-ups, with the tests to say aloud.

    python3 code/12-production/the-ai-engineer-interview.py

Arithmetic and invented traces (code/_lib/mock_loop.py). No model runs, no network, no key.
The script checks the numbers of the lesson.
"""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from mock_loop import (K, Q, STAGES, TRACES, V, dot, mix, show, softmax, top_p_1, top_p_2, top_p_3, top_p_4,
                       weights_1, weights_2, weights_3, weights_4)

TOP_P = (top_p_1, top_p_2, top_p_3, top_p_4)


def rounded(row, digits=3):
    return [round(x, digits) for x in row]


print("1. Top-p: which test separates the four versions?")
for probs, p in (([0.5, 0.3, 0.15, 0.05], 0.8), ([0.5, 0.3, 0.15, 0.05], 0.7), ([0.05, 0.5, 0.3, 0.15], 0.7)):
    results = [rounded(f(probs, p)) for f in TOP_P]
    print(f"   {probs} p={p}: {len({tuple(r) for r in results})} different results, the right one is {results[2]}")
assert [rounded(f([0.5, 0.3, 0.2], 0.8)) for f in TOP_P[:3]] == [[0.625, 0.375, 0.0]] * 3
assert len({tuple(rounded(f([0.05, 0.5, 0.3, 0.15], 0.7))) for f in TOP_P}) == 4
assert rounded(top_p_3([0.5, 0.3, 0.15, 0.05], 0.8)) == [0.625, 0.375, 0.0, 0.0]

print("\n2. Attention: four versions")
for f in (weights_1, weights_2, weights_3, weights_4):
    print("  ", f.__doc__)
    show(f(Q, K))
right, late = weights_2(Q, K), weights_3(Q, K)
assert rounded(right[1]) == [0.269, 0.731, 0.0] and rounded(mix(right, V)[1], 2) == [2.69, 7.31]
assert rounded(weights_4(Q, K)[1]) == [0.119, 0.881, 0.0]
assert rounded(mix(late, V)[0], 2) == [4.22, 0.0] and round(sum(late[1]), 2) == 0.79 and round(1 - sum(late[0]), 2) == 0.58

print("\n3. Where was the fact lost?")
lost = {name: next((s for s in STAGES if t["fact"] not in t[s]), None) for name, t in TRACES.items()}
print("  ", lost)
assert lost == {"A": "prompt", "B": "search", "C": "answer", "D": "index"}

print("\n4. The numbers of the scoring guides")
print(f"   standard error of 90% on 76 calls: {math.sqrt(0.9 * 0.1 / 76):.3f}   judgments in 8 hours: {8 * 60 // 5}")
question = (3000 * 1 + 200 * 5) / 1_000_000
print(f"   one question ${question}, 2,000 a day ${2000 * question:.0f}, ten times that ${20000 * question:.0f}")
assert round(math.sqrt(0.9 * 0.1 / 76), 3) == 0.034 and question == 0.004

print("\n5. A rounding edge")
print("   0.7 + 0.2 =", 0.7 + 0.2, " kept:", sum(x > 0 for x in top_p_3([0.7, 0.2, 0.1], 0.9)))
assert sum(x > 0 for x in top_p_3([0.7, 0.2, 0.1], 0.9)) == 3 and sum(x > 0 for x in top_p_3([0.5, 0.3, 0.2], 0.8)) == 2

print("\n6. One token at a time")
keys, values, outputs = [], [], []
for q, k, v in zip(Q, K, V):
    keys.append(k)
    values.append(v)
    row = softmax([dot(q, key) / math.sqrt(len(k)) for key in keys])
    outputs.append([sum(w * x[j] for w, x in zip(row, values)) for j in range(len(v))])
assert [rounded(o, 6) for o in outputs] == [rounded(o, 6) for o in mix(right, V)]
scratch, cached = sum(t * t for t in range(1, 1001)), sum(range(1, 1001))
print(f"   same outputs. Dot products for 1,000 tokens: {scratch:,} from scratch, {cached:,} with the cache")
assert (scratch, cached) == (333_833_500, 500_500)

print("\n7. Why the square root?")
found = {}
for d in (4, 64, 1024):
    rng = random.Random(0)
    scores = [dot([rng.gauss(0, 1) for _ in range(d)], [rng.gauss(0, 1) for _ in range(d)]) for _ in range(400)]
    mean = sum(scores) / 400
    spread = math.sqrt(sum((s - mean) ** 2 for s in scores) / 400)
    tops = [sum(max(softmax([s / by for s in scores[i:i + 10]])) for i in range(0, 400, 10)) / 40 for by in (1, math.sqrt(d))]
    found[d] = (round(spread, 1), round(tops[0], 2), round(tops[1], 2))
    print(f"   length {d:4}: spread {spread:5.1f}, root {math.sqrt(d):4.0f}, largest of ten weights raw {tops[0]:.2f}, scaled {tops[1]:.2f}")
assert found == {4: (1.8, 0.48, 0.29), 64: (8.4, 0.86, 0.33), 1024: (31.1, 0.96, 0.31)}
print("\nAll numbers of the lesson hold.")
