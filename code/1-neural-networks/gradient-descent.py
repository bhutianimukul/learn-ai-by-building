"""Gradient descent: measure the slopes, step against them, repeat.

Run:  python gradient-descent.py

Needs only the Python standard library and code/_lib/downhill.py from this repository.

The idea: every weight moves against its slope, by the slope times the learning rate. The slope
may come from a small random batch, which is rough but cheap.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. the slopes of two weights
  2. the update rule in a loop
  3. a learning rate that is too small, right, and too large
  4. one epoch with three batch sizes
  5. training in log order
  6. batches of one never settle
  7. the largest rate, and centring the input
  8. how rough the slope of a small batch is
  9. one step in parts: gradient accumulation

Every number the lesson quotes is asserted here.
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from downhill import CALLS, NEW, OLD, THREE, best_line, curvatures, dice, loss, shuffled


def near(got, want, tolerance=5e-4):
    assert abs(got - want) < tolerance, f"expected {want}, got {got}"


def slopes(w, b, data):
    total_w = total_b = 0
    for x, y in data:
        miss = w * x + b - y
        total_w += 2 * miss * x
        total_b += 2 * miss
    return total_w / len(data), total_b / len(data)


def step(w, b, batch, rate):
    slope_w, slope_b = slopes(w, b, batch)
    return w - rate * slope_w, b - rate * slope_b


def train(data, rate, steps):
    w = b = 0
    for _ in range(steps):
        w, b = step(w, b, data, rate)
    return w, b


def one_epoch(w, b, data, size, rate):
    for i in range(0, len(data), size):
        w, b = step(w, b, data[i:i + size], rate)
    return w, b


def long_run(size, late_rate):
    """The loss after each of the epochs 21 to 40."""
    w = b = 0
    roll, late = dice(1), []
    for epoch in range(1, 41):
        w, b = one_epoch(w, b, shuffled(CALLS, roll), size, 0.05 if epoch <= 20 else late_rate)
        if epoch > 20:
            late.append(loss(w, b, CALLS))
    return late


def centre(data):
    average = sum(x for x, _ in data) / len(data)
    return [(x - average, y) for x, y in data]


def largest_rate(data):
    return 2 / curvatures(data)[0]


def steps_needed(data, rate):
    lowest, w, b, n = loss(*best_line(data), data), 0, 0, 0
    while loss(w, b, data) - lowest > 0.0001:
        w, b = step(w, b, data, rate)
        n += 1
    return n


def slope_error(size, draws=4000):
    """How far the slope of w, from a random batch, is from the exact one at w = 2, b = 1."""
    exact, total = slopes(2, 1, CALLS)[0], 0
    for _ in range(draws):
        batch = [CALLS[int(ROLL() * 64)] for _ in range(size)]
        total += (slopes(2, 1, batch)[0] - exact) ** 2
    return (total / draws) ** 0.5


ROLL = dice(3)


def accumulate(w, b, parts):
    sum_w = sum_b = count = 0
    for part in parts:
        slope_w, slope_b = slopes(w, b, part)
        sum_w += slope_w * len(part)
        sum_b += slope_b * len(part)
        count += len(part)
    return sum_w / count, sum_b / count


def main():
    print("1. slopes at 0, 0:", slopes(0, 0, THREE), "  loss:", round(loss(0, 0, THREE), 2))
    near(slopes(0, 0, THREE)[0], -22.667)
    near(slopes(0, 0, THREE)[1], -10)
    near(loss(0, 0, THREE), 27.667)
    assert slopes(2, 1, THREE) == (0, 0)

    print("\n2. rate 0.1")
    for n, want in [(1, 0.33185), (2, 0.00527), (20, 0.00055)]:
        w, b = train(THREE, 0.1, n)
        print(f"   after {n:>2} steps: w = {w:.3f}  b = {b:.3f}  loss = {loss(w, b, THREE):.5f}")
        near(loss(w, b, THREE), want, 1e-5)
    near(b, 0.938)

    print("\n3. 20 steps at each rate")
    for rate, want, tolerance in [(0.001, 17.7, 0.05), (0.1, 0.0005, 1e-4), (0.19, 1653, 1), (0.2, 75_000, 500)]:
        end = loss(*train(THREE, rate, 20), THREE)
        print(f"   {rate:<6} {end:.4f}")
        near(end, want, tolerance)

    print("\n4. one epoch, 64 noisy replies. Lowest possible loss:", round(loss(*best_line(CALLS), CALLS), 3))
    near(loss(*best_line(CALLS), CALLS), 0.301)
    data = shuffled(CALLS, dice(1))
    for size, want in [(64, 3.983), (8, 0.331), (1, 0.676)]:
        end = loss(*one_epoch(0, 0, data, size, 0.05), CALLS)
        print(f"   batch {size:>2}: {end:.3f}")
        near(end, want)

    print("\n5. 20 epochs in log order, and shuffled: loss on all, old, new")
    log = OLD + NEW
    for order, wants in [("log order", (2.50, 3.09, 0.72)), ("shuffled", (1.16, 0.75, 2.40))]:
        w, b, roll = 0, 0, dice(1)
        for _ in range(20):
            w, b = one_epoch(w, b, log if order == "log order" else shuffled(log, roll), 8, 0.05)
        got = [loss(w, b, part) for part in (log, OLD, NEW)]
        print(f"   {order:<10}", *(f"{g:.2f}" for g in got))
        for g, want in zip(got, wants):
            near(g, want, 0.006)

    print("\n6. epochs 21 to 40: lowest, average, highest")
    for size, late_rate, wants in [(1, 0.05, (0.302, 0.581, 1.171)), (1, 0.005, (0.301, 0.306, 0.321)), (64, 0.05, (0.304, 0.305, 0.307))]:
        late = long_run(size, late_rate)
        got = min(late), sum(late) / 20, max(late)
        print(f"   batch {size:>2}, late rate {late_rate:<6}", *(f"{g:.3f}" for g in got))
        for g, want in zip(got, wants):
            near(g, want, 6e-4)

    print("\n7. curvatures, edge, steps")
    for data, rate, edge, ratio, count in [(THREE, 0.1, 0.180, 46, 56), (centre(THREE), 0.5, 1.0, 1.5, 5)]:
        sharp, flat = curvatures(data)
        print(f"   sharp {sharp:.2f}  flat {flat:.2f}  edge {largest_rate(data):.3f}  steps at {rate}: {steps_needed(data, rate)}")
        near(largest_rate(data), edge, 1e-3)
        near(sharp / flat, ratio, 0.2)
        assert steps_needed(data, rate) == count
    near(curvatures(THREE)[0], 11.09, 0.01)
    near(0.1 * curvatures(THREE)[1], 0.024)
    near(largest_rate(CALLS), 0.150)

    print("\n8. typical error of the slope of w")
    for size, want in [(1, 2.58), (4, 1.28), (16, 0.65), (64, 0.32)]:
        got = slope_error(size)
        print(f"   batch {size:>2}: {got:.2f}")
        near(got, want, 0.006)

    print("\n9. one batch in parts of 4, 20 and 40")
    parts = [CALLS[:4], CALLS[4:24], CALLS[24:]]
    whole, naive = slopes(0, 0, CALLS)[0], sum(slopes(0, 0, p)[0] for p in parts) / 3
    print(f"   whole {whole:.3f}  average of averages {naive:.3f}  accumulated {accumulate(0, 0, parts)[0]:.3f}")
    near(accumulate(0, 0, parts)[0], whole, 1e-9)
    assert abs(naive - whole) > 0.5
    assert 5 * 8 * 12 * 1024 == 491_520

    print("\nEvery number checked.")


if __name__ == "__main__":
    main()
