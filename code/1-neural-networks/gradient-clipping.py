"""Gradient clipping: an exploding gradient, and the one line that contains it.

Run:  python gradient-clipping.py        (a few seconds)

Needs only the Python standard library and code/_lib/cliff_loop.py from this repository.

The steps. The lesson builds 1 to 3 in Code along, 4 and 5 in Break it, 6 to 8 in Go deeper:
  1. the blame on its way back through 50 rounds
  2. clip by norm
  3. the same training run without and with clipping
  4. five limits, twenty starting points
  5. infinity and NaN
  6. clipping by value turns the gradient
  7. Adam remembers a spike
  8. small sums from the text

Every number the lesson quotes is asserted here.
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from cliff_loop import RATE, START, STARTS, STEPS, descend, loss_at, path, sigmoid, size, slopes, tidy


def close(got, want, within):
    assert abs(got - want) <= within, f"expected {want}, got {got}"


# 1. The blame on its way back
def blame_back(w, b):
    """How much a change of x, k rounds before the end, moves the last x. One number per k from 0 to 50."""
    blame, seen = 1.0, [1.0]
    for x in reversed(path(w, b)[:-1]):
        s = sigmoid(x)
        blame = blame * w * s * (1 - s)
        seen.append(blame)
    return seen


for name, (w, b), want in (("quiet", (6.0, -2.75), 0.0), ("cliff", (5.08649637, -2.66611906), 3118.64)):
    seen = blame_back(w, b)
    print(f"1. {name}: " + "  ".join(f"{k}: {seen[k]:.4g}" for k in (0, 1, 10, 20, 30, 40, 50)))
    close(seen[50], want, 0.1)
close(blame_back(6.0, -2.75)[10], 0, 1e-4), close(blame_back(5.08649637, -2.66611906)[10], 2.87, 0.005)
close(blame_back(5.08649637, -2.66611906)[20], 15.1, 0.05), close(3118.64 ** (1 / 50), 1.175, 0.0005)
nudged = (loss_at(6.0 + 1e-6, -2.75) - loss_at(6.0 - 1e-6, -2.75)) / 2e-6
close(slopes(6.0, -2.75)[0], nudged, 1e-6)


# 2. Clip by norm
def clip(grads, limit):
    length = math.sqrt(sum(g * g for g in grads))
    if length <= limit:
        return grads
    return [g * limit / length for g in grads]


print("2. [3, 4] with limit 1:", clip([3.0, 4.0], 1.0), "  [0.3, 0.4]:", clip([0.3, 0.4], 1.0))
close(size(clip([3.0, 4.0], 1.0)), 1, 1e-12)


# 3. Without and with
def train(limit=None):
    w, b = START
    sizes = []
    for step in range(STEPS):
        grads = slopes(w, b)
        sizes.append(size(grads))
        if limit is not None:
            grads = clip(grads, limit)
        w, b = tidy(w - RATE * grads[0]), tidy(b - RATE * grads[1])
    return w, b, sizes


for limit, loss, clipped in ((None, 0.49, 0), (1.0, 0.0006, 3), (10.0, 0.479, 1)):
    w, b, sizes = train(limit)
    big = max(sizes)
    count = sum(s > limit for s in sizes) if limit else 0
    print(f"3. limit {limit}: loss {loss_at(w, b):.4f} at ({w:.2f}, {b:.2f}), largest {big:.1f} at step {sizes.index(big)}, clipped {count}")
    close(loss_at(w, b), loss, 0.0005), close(big, 174.55, 0.005)
    assert count == clipped and sizes.index(big) == 74
log = descend()
close(log[74][2], 0.0005, 0.00005), close(log[75][0], -22.59, 0.005), close(log[75][1], -47.12, 0.005)
close(sorted(s for *_, s in log[:74])[37], 0.134, 0.0005), close(log[75][3], 0, 1e-9)
close(descend(lambda g: clip(g, 1.0))[75][2], 0.396, 0.0005)

# 4. Five limits, twenty starts
for limit, want in ((None, 4), (10, 4), (1, 18), (0.1, 14), (0.01, 3)):
    change = (lambda g: clip(g, limit)) if limit else None
    good = sum(descend(change, start=s)[-1][2] < 0.01 for s in STARTS)
    print(f"4. limit {limit}: {good} of {len(STARTS)} reach a loss below 0.01")
    assert good == want
close(RATE * 0.01 * STEPS, 0.6, 1e-9)

# 5. Infinity and NaN
print("5. one inf:", clip([0.3, math.inf, -0.2], 1.0), "  one nan:", clip([0.3, math.nan, -0.2], 1.0))
got = clip([0.3, math.inf, -0.2], 1.0)
assert math.isnan(got[1]) or got[1] == math.inf


# 6. By value
def clip_value(grads, limit):
    return [max(-limit, min(limit, g)) for g in grads]


def turned(a, b):
    return math.degrees(math.acos(min(1, sum(x * y for x, y in zip(a, b)) / size(a) / size(b))))


g = [40.0, 0.5]
print("6. by value:", clip_value(g, 1), round(turned(g, clip_value(g, 1)), 1), "degrees;  by norm:", clip(g, 1), round(turned(g, clip(g, 1)), 1))
close(turned(g, clip_value(g, 1)), 25.8, 0.06), close(turned(g, clip(g, 1)), 0, 1e-3)


# 7. Adam remembers
def adam_steps(grads, rate=0.001, keep1=0.9, keep2=0.999):
    mean = square = 0.0
    steps = []
    for t, g in enumerate(grads, 1):
        mean = keep1 * mean + (1 - keep1) * g
        square = keep2 * square + (1 - keep2) * g * g
        steps.append(rate * (mean / (1 - keep1 ** t)) / (math.sqrt(square / (1 - keep2 ** t)) + 1e-8))
    return steps


grads = [1.0] * 1000 + [1000.0] + [1.0] * 8000
raw, safe = adam_steps(grads), adam_steps([min(g, 5.0) for g in grads])
for later in (0, 50, 500, 2000):
    print(f"7. {later:4} steps after the spike: {raw[1000 + later] / 0.001:.3f} of a normal step, clipped {safe[1000 + later] / 0.001:.3f}")
close(raw[1050], 0.000040, 6e-7), close(raw[3000], 0.000084, 6e-7), close(safe[1050], 0.000985, 6e-7), close(raw[1000], 0.00254, 6e-6)
close(raw[1500], 0.000036, 6e-7)
assert next(k for k in range(1060, 9001) if raw[k] > 0.0005) - 1000 == 5808

# 8. Small sums
close(1.1 ** 50, 117.4, 0.05), close(0.9 ** 50, 0.0052, 0.00005)
close((9 * -1 + 20) / 10, 1.1, 1e-9), close((9 * -1 + 1) / 10, -0.8, 1e-9)
close(1 / 65536, 0.0000153, 5e-8)
print("All numbers match the lesson.")
