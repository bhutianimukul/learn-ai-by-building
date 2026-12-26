"""Linear regression: one line, two ways to find it, and three ways to be fooled by it.

Run:  python linear-regression.py          no key, no network, about a second

Needs only the Python standard library, and code/_lib/line_fit.py from this repository.
All data is made up: a disk that fills, and the time taken by calls to a language model.

  1. the line through one input, by formula
  2. the same line by gradient descent
  3. several inputs: the normal equations
  4. hours until the disk is full
  5. a window that hides a leak
  6. two columns that say the same thing
  7. better than answering the average?
  8. ridge: a price on large weights
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from line_fit import (CALLS, HOURS, NEW_CALLS, NEW_SECONDS, SECONDS, USED,
                      guess, leaking_disk, mse, show, solve, with_characters)


def fit_line(xs, ys):
    mx, my = sum(xs) / len(xs), sum(ys) / len(ys)
    w = sum((x - mx) * (y - my) for x, y in zip(xs, ys)) / sum((x - mx) ** 2 for x in xs)
    return w, my - w * mx


def gradient(rows, ys, weights):
    misses = [guess(r, weights) - y for r, y in zip(rows, ys)]
    return [2 * sum(m * r[j] for m, r in zip(misses, rows)) / len(ys) for j in range(len(weights))]


def descend(rows, ys, rate, steps):
    weights = [0.0] * len(rows[0])
    for _ in range(steps):
        weights = [w - rate * g for w, g in zip(weights, gradient(rows, ys, weights))]
    return weights


def fit(rows, ys, penalty=0):
    k = len(rows[0])
    table = [[sum(r[i] * r[j] for r in rows) for j in range(k)] for i in range(k)]
    right = [sum(r[i] * y for r, y in zip(rows, ys)) for i in range(k)]
    for i in range(1, k):                      # the fixed part, column 0, pays nothing
        table[i][i] += penalty
    return solve(table, right)


def hours_left(xs, ys, limit):
    w, b = fit_line(xs, ys)
    if w <= 0:
        return None
    return (limit - b) / w - xs[-1]


def r_squared(rows, ys, weights, average):
    ours = sum((guess(r, weights) - y) ** 2 for r, y in zip(rows, ys))
    lazy = sum((average - y) ** 2 for y in ys)
    return 1 - ours / lazy


def near(a, b, within=0.0006):
    return abs(a - b) < within


print("1. By formula")
w, b = fit_line(HOURS, USED)
misses = [w * x + b - y for x, y in zip(HOURS, USED)]
print(f"   w = {w}, b = {b}, misses {misses}, sum {sum(misses)}")
assert (w, b) == (3, 50) and sum(misses) == 0

print("2. By gradient descent")
disk = [[1, h] for h in HOURS]
for steps in (10, 100, 300):
    b2, w2 = descend(disk, USED, 0.1, steps)
    print(f"   after {steps:>3} steps: w = {w2:.3f}, b = {b2:.3f}")
assert near(w2, 3) and near(b2, 50)

print("3. Several inputs")
exact = fit(CALLS, SECONDS)
print("   normal equations:   ", show(exact), " mse", round(mse(CALLS, SECONDS, exact), 4))
for steps in (100, 1000, 5000):
    slow = descend(CALLS, SECONDS, 0.005, steps)
    print(f"   {steps:>5} steps downhill:", show(slow), " mse", round(mse(CALLS, SECONDS, slow), 4))
assert all(near(x, y) for x, y in zip(slow, exact))
print("   rate 0.01, 100 steps:", descend(CALLS, SECONDS, 0.01, 100))

print("4. Hours left:", round(hours_left(HOURS, USED, 100), 2))
print("   first and last reading only:", round((100 - 62) / ((62 - 51) / 4), 2))
assert near(hours_left(HOURS, USED, 100), 12.667)

print("5. A leak")
xs, ys = leaking_disk()
print("   now", ys[-1], "GB. truth:", round((100 - ys[-1]) / 6, 2))
for window in (24, 12, 4):
    left = hours_left(xs[-window - 1:], ys[-window - 1:], 100)
    print(f"   last {window} h: slope {fit_line(xs[-window-1:], ys[-window-1:])[0]:.3f}, {left:.1f} hours left")

print("6. The same thing twice")
wide = with_characters(CALLS)
twins = fit(wide, SECONDS)
print("   without characters:", show(exact), " mse", round(mse(CALLS, SECONDS, exact), 4))
print("   with characters:   ", show(twins), " mse", round(mse(wide, SECONDS, twins), 4))
half = fit(wide[:20], SECONDS[:20])
other = fit(wide[20:], SECONDS[20:])
print("   first 20 calls:    ", show(half))
print("   last 20 calls:     ", show(other))
print("   without, halves    ", show(fit(CALLS[:20], SECONDS[:20])), "|", show(fit(CALLS[20:], SECONDS[20:])))
call = [1, 10, 4, 16]
print("   guesses for one call:", round(guess(call, half), 2), round(guess(call, other), 2))
broken = [1, 10, 4, 0]
print("   characters missing (0):", round(guess(broken, half), 2), round(guess(broken, other), 2))
try:
    fit([r + [4 * r[2]] for r in CALLS], SECONDS)
    raise SystemExit("an exact copy should have no single answer")
except ValueError as error:
    print("   exact copy:", error)

print("7. Against the average")
average = sum(SECONDS) / len(SECONDS)
print("   average", round(average, 3), " kept-aside R2:", round(r_squared(NEW_CALLS, NEW_SECONDS, exact, average), 4),
      " typical miss", round(mse(NEW_CALLS, NEW_SECONDS, exact) ** 0.5, 3))
only = fit([r[:2] for r in CALLS], SECONDS)
print("   tokens read only:", show(only), " R2:", round(r_squared([r[:2] for r in NEW_CALLS], NEW_SECONDS, only, average), 4))

print("8. Ridge")
wide_new = with_characters(NEW_CALLS, 10)
for penalty in (0, 0.1, 1, 10, 1000):
    a, c = fit(wide[:20], SECONDS[:20], penalty), fit(wide[20:], SECONDS[20:], penalty)
    print(f"   penalty {penalty:<5}", show(a), "|", show(c), " kept-aside mse", round(mse(wide_new, NEW_SECONDS, a), 4), round(mse(wide_new, NEW_SECONDS, c), 4))

# The numbers the lesson prints.
assert [round(v, 3) for v in exact] == [0.526, 0.084, 1.504]
assert [round(hours_left(xs[-n - 1:], ys[-n - 1:], 100), 1) for n in (24, 12, 4)] == [52.0, 22.2, 6.0]
assert [round(v, 1) for v in half] == [0.4, 0.1, 15.8, -3.6] and [round(v, 1) for v in other] == [0.6, 0.1, 12.9, -2.9]
assert [round(guess(broken, v), 1) for v in (half, other)] == [64.6, 53.1]
assert near(r_squared(NEW_CALLS, NEW_SECONDS, exact, average), 0.9923) and near(mse(NEW_CALLS, NEW_SECONDS, exact) ** 0.5, 0.322)
gentle = fit(wide[:20], SECONDS[:20], 1)
assert [round(v, 2) for v in gentle[2:]] == [0.10, 0.35] and round(guess(broken, gentle), 1) == 1.7
print("   penalty 1, characters missing:", round(guess(broken, gentle), 2))
