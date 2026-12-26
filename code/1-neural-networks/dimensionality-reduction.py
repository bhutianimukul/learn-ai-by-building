"""Dimensionality reduction: principal component analysis (PCA) from scratch, and what it throws away.

Run:  python dimensionality-reduction.py          no key, no network, well under a second

Needs only the Python standard library, and code/_lib/main_axis.py from this repository.
All data is made up. t-SNE and UMAP are not run here: part 6 is only the first step of t-SNE.

  1. five machines: average, covariance, best direction
  2. one number per machine, and what is lost
  3. sixty machines, five columns, two directions
  4. the same without standardising
  5. a broken machine that the map hides
  6. why cluster sizes vanish in a t-SNE plot
  7. the best direction without the covariance table
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from main_axis import (COLUMNS, FLEET, ODD, POINTS, bell, centre, components, covariance, dice, dot,
                       rebuild, shadows, show, standardise, top_direction, unit)


def shares(table, k):
    total = sum(table[i][i] for i in range(len(table)))
    return [size / total for _, size in components(table, k)]


def how_many(parts, goal):
    kept = 0
    for k, part in enumerate(parts, start=1):
        kept += part
        if kept >= goal:
            return k
    return len(parts)


def lost(row, directions):
    back = rebuild(shadows(row, directions), directions)
    return sum((a - b) ** 2 for a, b in zip(row, back))


def place(values, index):
    """1 for the largest value, 2 for the next, and so on."""
    return sorted(values, reverse=True).index(values[index]) + 1


def neighbour_shares(squares, me, width):
    """How t-SNE turns distances into shares: near machines get much, far ones almost nothing."""
    raw = [0 if j == me else math.exp(-d / (2 * width * width)) for j, d in enumerate(squares)]
    return [r / sum(raw) for r in raw] if sum(raw) else raw


def perplexity(parts):
    return math.exp(-sum(p * math.log(p) for p in parts if p > 0))


def find_width(squares, me, target):
    low, high = 0.001, 1000.0
    for _ in range(50):
        middle = math.sqrt(low * high)
        if perplexity(neighbour_shares(squares, me, middle)) < target:
            low = middle
        else:
            high = middle
    return middle


def two_groups(gap):
    """20 points close together, and the same shape 10 times as wide, `gap` away."""
    roll = dice(5)
    shape = [[bell(roll), bell(roll)] for _ in range(20)]
    return shape + [[gap + 10 * x, 10 * y] for x, y in shape]


def direction_from_rows(rows, steps):
    v = unit([1.0 + 0.1 * i for i in range(len(rows[0]))])
    for _ in range(steps):
        scores = [dot(row, v) for row in rows]
        v = unit([dot(column, scores) for column in zip(*rows)])
    return v


def main():
    print("1. five machines")
    rows = centre(POINTS)
    table = covariance(rows)
    best, size = top_direction(table)
    print("   covariance", [show(r) for r in table], " direction", show(best, 3), " spread", round(size, 2))
    assert [show(r) for r in table] == [[6.8, 2.4], [2.4, 3.2]] and show(best, 3) == [0.894, 0.447] and round(size, 6) == 8

    print("2. one number each")
    scores = [shadows(r, [best])[0] for r in rows]
    gone = sum(lost(r, [best]) for r in rows)
    print("   shadows", show(scores), " kept", round(sum(s * s for s in scores), 2), " lost", round(gone, 2), "of 50")
    assert show(scores) == [4.47, -4.47, 0, 0, 0] and round(gone, 6) == 10

    print("3. the fleet, standardised")
    fleet = standardise(FLEET)
    table = covariance(fleet)
    parts = shares(table, 5)
    two = [v for v, _ in components(table, 2)]
    print("   shares", [f"{p:.1%}" for p in parts], " needed for 90%:", how_many(parts, 0.9))
    for v in two:
        print("  ", dict(zip(COLUMNS, show(v))))
    assert [round(100 * p, 1) for p in parts] == [61.3, 36.2, 1.2, 0.7, 0.5] and how_many(parts, 0.9) == 2
    assert [show(v) for v in two] == [[0.53, 0.55, 0.54, 0.25, 0.25], [-0.23, -0.17, -0.21, 0.66, 0.66]]

    print("4. the fleet, raw")
    raw = covariance(centre(FLEET))
    per_minute = covariance(centre([[r[0] * 60, *r[1:]] for r in FLEET]))
    print("   raw shares", [f"{p:.1%}" for p in shares(raw, 2)], show(components(raw, 1)[0][0]))
    print("   requests per minute", [f"{p:.1%}" for p in shares(per_minute, 2)], show(components(per_minute, 1)[0][0]))
    raw_two = sum(shares(raw, 2))
    print(f"   the first two raw directions together: {raw_two:.2%}")
    assert raw_two > 0.999 and shares(per_minute, 1)[0] > 0.999

    print("5. the odd machine")
    far = [math.hypot(*shadows(r, two)) for r in fleet]
    gone = [lost(r, two) for r in fleet]
    print(f"   distance from the middle of the map: place {place(far, ODD)} of 60")
    print(f"   lost: place {place(gone, ODD)} of 60, {gone[ODD]:.2f}; the next is {sorted(gone)[-2]:.2f}, the average {sum(gone) / 60:.2f}")
    assert place(far, ODD) == 16 and place(gone, ODD) == 1

    print("6. the first step of t-SNE")
    for gap in (100, 1000):
        points = two_groups(gap)
        table = [[(a - c) ** 2 + (b - d) ** 2 for c, d in points] for a, b in points]
        widths = [find_width(table[i], i, 5) for i in range(40)]
        across = sum(neighbour_shares(table[20], 20, widths[20])[:20])
        print(f"   gap {gap}: average width {sum(widths[:20]) / 20:.2f} and {sum(widths[20:]) / 20:.2f}, share across the gap {across:.0e}")
        assert round(sum(widths[20:]) / sum(widths[:20]), 3) == 10 and across < 1e-20

    print("7. without the table")
    v = direction_from_rows(fleet, 50)
    print("  ", show(v))
    assert show(v) == show(two[0])


if __name__ == "__main__":
    main()
