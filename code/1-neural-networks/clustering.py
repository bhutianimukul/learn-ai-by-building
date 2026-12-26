"""Clustering: k-means with its bill, choosing k, and two ways to be fooled.

Run:  python clustering.py        (a few seconds)

Needs only the Python standard library and code/_lib/four_kinds.py from this repository.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 and 8 in Go deeper:
  1. bring the columns to one scale
  2. k-means, with the inertia after every round
  3. several starts, keep the best
  4. inertia and silhouette for k from 1 to 7
  5. the same with raw units
  6. data without any groups
  7. compare with boxes of evenly spread points
  8. k-means++

Every number the lesson quotes is asserted here.
"""

import math
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from four_kinds import (ACCOUNTS, KINDS, assign, best_of, centre_of, dice, distance2, inertia, kmeans, matched, noise,
                        pick_rows, silhouette)


def close(got, want, within):
    assert abs(got - want) <= within, f"expected {want}, got {got}"


# 1. One scale
def standardise(rows):
    columns = []
    for column in zip(*rows):
        average = sum(column) / len(column)
        typical = math.sqrt(sum((v - average) ** 2 for v in column) / len(column))
        columns.append([(v - average) / typical for v in column])
    return list(zip(*columns))


SCALED = standardise(ACCOUNTS)
for column, name in zip(zip(*ACCOUNTS), ("calls", "night")):
    average = sum(column) / len(column)
    print(f"1. {name}: {min(column)} to {max(column)}, average {average:.2f}, typical distance "
          f"{math.sqrt(sum((v - average) ** 2 for v in column) / len(column)):.2f}")
assert (min(c for c, _ in ACCOUNTS), max(c for c, _ in ACCOUNTS)) == (19, 918)


# 2. K-means with its bill
def run(rows, k, seed=1):
    centres = pick_rows(rows, k, seed)
    labels, bills = None, []
    while True:
        new = assign(rows, centres)
        if new == labels:
            return centres, labels, bills
        labels = new
        for c in range(k):
            mine = [row for row, label in zip(rows, labels) if label == c]
            if mine:
                centres[c] = centre_of(mine)
        bills.append(inertia(rows, centres, labels))


centres, labels, bills = run(SCALED, 4)
print("2. inertia after each round:", [round(b, 1) for b in bills], " sizes", sorted(Counter(labels).values()))
assert all(a >= b for a, b in zip(bills, bills[1:])) and sorted(Counter(labels).values()) == [25, 30, 45, 60]
assert [round(b, 1) for b in bills] == [71.6, 42.1, 36.7]

# 3. Several starts
ends = [run(SCALED, 4, seed) for seed in range(1, 51)]
finals = [inertia(SCALED, c, l) for c, l, _ in ends]
good = sum(f < 37 for f in finals)
print("3. twelve starts:", [round(f, 1) for f in finals[:12]], f" best in {good} of 50, worst {max(finals):.1f}")
assert good == 35
close(min(finals), 36.67, 0.005), close(finals[1], 82.4, 0.05), close(finals[9], 84.7, 0.05), close(max(finals), 89.1, 0.05)
assert matched(ends[0][1], KINDS) == 160 and matched(ends[1][1], KINDS) == 135

# 4. Which k
for k, bill, score in ((1, 320.0, None), (2, 175.2, 0.45), (3, 88.8, 0.543), (4, 36.7, 0.653), (5, 30.0, 0.543), (6, 25.7, 0.469), (7, 22.7, 0.421)):
    centres, labels, got = best_of(SCALED, k)
    sil = silhouette(SCALED, labels) if k > 1 else None
    print(f"4. k={k}: inertia {got:6.1f}" + (f"   silhouette {sil:.3f}" if k > 1 else ""))
    close(got, bill, 0.05)
    if k > 1:
        close(sil, score, 0.0006)

# 5. Raw units
centres, labels, _ = best_of(ACCOUNTS, 4)
print("5. raw units:", matched(labels, KINDS), "of 160 with their own kind; centres", sorted((round(a), round(b, 2)) for a, b in centres),
      f"silhouette {silhouette(ACCOUNTS, labels):.3f}")
assert matched(labels, KINDS) == 107
close(silhouette(ACCOUNTS, labels), 0.56, 0.0006)
thousandths = [(calls, night * 1000) for calls, night in ACCOUNTS]
print("   night share per thousand:", matched(best_of(thousandths, 4)[1], KINDS))
assert matched(best_of(thousandths, 4)[1], KINDS) == 160

# 6. No groups
EVEN = noise(1)
for k, bill, score in ((2, 16.6, 0.357), (3, 10.1, 0.394), (4, 6.6, 0.412), (5, 5.3, 0.402), (6, 4.4, 0.382)):
    _, labels, got = best_of(EVEN, k)
    print(f"6. noise, k={k}: inertia {got:5.2f}   silhouette {silhouette(EVEN, labels):.3f}   sizes {sorted(Counter(labels).values())}")
    close(got, bill, 0.06), close(silhouette(EVEN, labels), score, 0.0006)
assert sorted(Counter(best_of(EVEN, 4)[1]).values()) == [33, 34, 43, 50]


# 7. Compare with a box
def box(rows, seed):
    roll = dice(seed)
    low, high = [min(c) for c in zip(*rows)], [max(c) for c in zip(*rows)]
    return [tuple(a + roll() * (b - a) for a, b in zip(low, high)) for _ in rows]


def share_of_box(rows, k, boxes=5):
    usual = sum(best_of(box(rows, seed), k, starts=3)[2] for seed in range(1, boxes + 1)) / boxes
    return best_of(rows, k)[2] / usual


for name, rows, wants in (("accounts", SCALED, [0.9, 0.73, 0.46, 0.46]), ("noise", EVEN, [1.03, 1.05, 1.05, 1.03])):
    got = [share_of_box(rows, k) for k in (2, 3, 4, 5)]
    print(f"7. {name}: share of a box's inertia for k 2 to 5:", [round(g, 2) for g in got])
    assert [round(g, 2) for g in got] == wants
in_boxes = [silhouette(b, best_of(b, 4)[1]) for b in (box(SCALED, seed) for seed in range(1, 21))]
print(f"   silhouette in 20 boxes at k=4: {min(in_boxes):.3f} to {max(in_boxes):.3f}")
close(min(in_boxes), 0.383, 0.0006), close(max(in_boxes), 0.449, 0.0006)


# 8. K-means++
def spread_start(rows, k, seed):
    roll = dice(seed)
    centres = [rows[int(roll() * len(rows))]]
    while len(centres) < k:
        far = [min(distance2(row, c) for c in centres) for row in rows]
        mark = roll() * sum(far)
        for row, d in zip(rows, far):
            mark -= d
            if mark <= 0:
                break
        centres.append(row)
    return centres


plus = [kmeans(SCALED, 4, start=spread_start(SCALED, 4, seed))[2] for seed in range(1, 51)]
print(f"8. best result in {good} of 50 random starts and {sum(p < 37 for p in plus)} of 50 spread starts")
assert sum(p < 37 for p in plus) == 45

# Small sums from the text
close(sum((x - 5.5) ** 2 for x in (1, 2, 9, 10)), 65, 1e-9), close(4 * 0.5 ** 2, 1, 1e-9)
print("All numbers match the lesson.")
