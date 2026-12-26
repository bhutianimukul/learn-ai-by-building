"""Logistic regression: a yes/no classifier from scratch, its boundary, and what its probabilities are worth.

Run:  python logistic-regression.py          no key, no network, about a second

Needs only the Python standard library, and code/_lib/yes_no.py from this repository.
All data is made up: calls to a cheap model, and whether each answer was rejected.

  1. a score, then a probability
  2. train it
  3. the decision boundary
  4. a threshold from two costs
  5. fewer "no" rows, wrong probabilities, and the repair
  6. data that one cut separates perfectly
  7. is 30% really 30%?
  8. a price on large weights
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from yes_no import (CALLS, CLEAN, NEW_CALLS, NEW_REJECTED, REJECTED, TRAFFIC, WEIGHTS,
                    average_guess, cross_entropy, fit_counts, make_calls, score, show, sigmoid)


def probability(row, weights):
    return sigmoid(score(row, weights))


def gradient(rows, labels, weights):
    misses = [probability(r, weights) - y for r, y in zip(rows, labels)]
    return [sum(m * r[j] for m, r in zip(misses, rows)) / len(rows) for j in range(len(weights))]


def train(rows, labels, rate, steps, penalty=0):
    weights = [0.0] * len(rows[0])
    for _ in range(steps):
        slopes = gradient(rows, labels, weights)
        slopes = [s + penalty * w * (j > 0) for j, (s, w) in enumerate(zip(slopes, weights))]
        weights = [w - rate * s for w, s in zip(weights, slopes)]
    return weights


def attached_at(length, weights, threshold=0.5):
    b, w_length, w_attached = weights
    cut = math.log(threshold / (1 - threshold))
    return (cut - b - w_length * length) / w_attached


def outcomes(rows, labels, weights, threshold):
    said = [probability(r, weights) >= threshold for r in rows]
    missed = sum(1 for s, y in zip(said, labels) if y and not s)
    false = sum(1 for s, y in zip(said, labels) if s and not y)
    return missed, false


def buckets(rows, labels, weights, size=0.2):
    piles = {}
    for r, y in zip(rows, labels):
        p = probability(r, weights)
        piles.setdefault(min(int(p / size), round(1 / size) - 1), []).append((p, y))
    return [(len(v), sum(p for p, _ in v) / len(v), sum(y for _, y in v) / len(v)) for _, v in sorted(piles.items())]


print("0. 0.8 more score: 50% ->", round(sigmoid(0.8), 3), "  2% ->", round(sigmoid(math.log(0.02 / 0.98) + 0.8), 4), " exp(0.8) =", round(math.exp(0.8), 3))
print("1. [1, 4, 5]:", round(score([1, 4, 5], WEIGHTS), 2), round(probability([1, 4, 5], WEIGHTS), 3))

print("2. Train. rejected:", sum(REJECTED), "of", len(REJECTED), " new:", sum(NEW_REJECTED), "of", len(NEW_REJECTED))
for steps in (0, 100, 1000, 3000):
    w = train(CALLS, REJECTED, 0.2, steps)
    print(f"   {steps:>5} steps", show(w), " loss", round(cross_entropy(CALLS, REJECTED, w), 4), " largest slope", round(max(map(abs, gradient(CALLS, REJECTED, w))), 5))
print("   new calls: loss", round(cross_entropy(NEW_CALLS, NEW_REJECTED, WEIGHTS), 4), " right", sum((probability(r, WEIGHTS) >= .5) == y for r, y in zip(NEW_CALLS, NEW_REJECTED)))
print("   average guess", round(sum(probability(r, w) for r in CALLS) / 120, 4), " average label", round(sum(REJECTED) / 120, 4))

print("3. Boundary")
for t in (0.5, 0.1, 0.9):
    print("   threshold", t, [round(attached_at(x, WEIGHTS, t), 2) for x in (0, 3, 6)])

print("4. Costs: a rejected answer shown 10, a needless strong call 1")
for t in (0.5, 0.3, 1 / 11, 0.03):
    m, f = outcomes(NEW_CALLS, NEW_REJECTED, WEIGHTS, t)
    print(f"   threshold {t:.3f}: missed {m}, false alarms {f}, cost {10 * m + f}")
print("   never escalate:", 10 * sum(NEW_REJECTED), " always:", len(NEW_REJECTED) - sum(NEW_REJECTED))

print("5. Fewer no rows")
real = sum(y for _, y, _ in TRAFFIC) / 10000
full = fit_counts(TRAFFIC)
thin = fit_counts([(x, y, n * 0.1) for x, y, n in TRAFFIC])
fixed = [thin[0] + math.log(0.1), thin[1]]
print("   real rate", real, " kept rows", round(sum(y + n * .1 for _, y, n in TRAFFIC)))
for name, w in (("all rows", full), ("10% of no", thin), ("repaired", fixed)):
    print(f"   {name:<10}", show(w), " average guess", round(average_guess(TRAFFIC, w), 4), " at 5:", round(sigmoid(w[0] + 5 * w[1]), 3))

print("6. Perfectly separated")
for steps in (100, 1000, 10000):
    w = train(*CLEAN, 1.0, steps)
    print(f"   {steps:>6} steps", show(w), " loss", round(cross_entropy(*CLEAN, w), 5), " cut at", round(-w[0] / w[1], 2), " p(3.2) =", round(probability([1, 3.2], w), 3))

print("7. Buckets")
for n, p, y in buckets(NEW_CALLS, NEW_REJECTED, WEIGHTS):
    print(f"   {n:>4} calls  said {p:.2f}  happened {y:.2f}")
loud = [2 * w for w in WEIGHTS]
for n, p, y in buckets(NEW_CALLS, NEW_REJECTED, loud):
    print(f"   doubled {n:>4} calls  said {p:.2f}  happened {y:.2f}")
print("   doubled: loss", round(cross_entropy(NEW_CALLS, NEW_REJECTED, loud), 4))

# The numbers the lesson prints.
def near(a, b, within=0.0006):
    return abs(a - b) < within


trained = train(CALLS, REJECTED, 0.2, 3000)
assert [round(w, 2) for w in trained] == WEIGHTS and sum(REJECTED) == 46 and sum(NEW_REJECTED) == 158
assert near(probability([1, 4, 5], WEIGHTS), 0.696) and near(sigmoid(math.log(0.02 / 0.98) + 0.8), 0.0434)
assert [round(attached_at(3, WEIGHTS, t), 1) for t in (0.1, 0.5, 0.9)] == [2.5, 5.1, 7.6]
assert [outcomes(NEW_CALLS, NEW_REJECTED, WEIGHTS, t) for t in (0.5, 1 / 11)] == [(45, 31), (4, 129)]
assert near(average_guess(TRAFFIC, full), 0.049) and near(average_guess(TRAFFIC, thin), 0.245) and near(average_guess(TRAFFIC, fixed), 0.049)
assert near(sigmoid(full[0] + 5 * full[1]), 0.378) and near(sigmoid(thin[0] + 5 * thin[1]), 0.859)
ranges = []
for seed in range(1, 13):                      # twelve draws of 120 calls from the same truth
    rows, labels = make_calls(120, seed)
    ranges.append(train(rows, labels, 0.2, 3000)[1])
print(f"   weight for length over 12 draws: {min(ranges):.2f} to {max(ranges):.2f}")
assert (round(min(ranges), 2), round(max(ranges), 2)) == (0.42, 1.09)

print("8. Penalty")
for penalty in (0, 0.01, 0.1):
    for steps in (1000, 10000):
        w = train(*CLEAN, 0.5, steps, penalty)
        print(f"   penalty {penalty:<5} {steps:>6} steps", show(w), " p(3.2) =", round(probability([1, 3.2], w), 3), " p(5) =", round(probability([1, 5], w), 3))
