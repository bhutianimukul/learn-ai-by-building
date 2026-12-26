"""Position 2: RoPE. Turn queries and keys by their position, and the score knows only the distance.

Run:  python rope.py

No key needed, nothing is sent anywhere. Needs only the Python standard library.
The words' numbers and the matrices of the head are invented. No model runs, and nothing is trained.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 and 8 in Go deeper:
  1. turn an arrow
  2. turn every query and key by its position; move the text by 100 places
  3. RoPE inside the head
  4. many pairs, many speeds
  5. only the query is turned
  6. a new word that starts again at position 0
  7. two layouts of the pairs, and weights loaded into the wrong one
  8. the base: how fast the fit fades with the distance
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from attention import (WK, WQ, WV, X, dot, head, hide_future, matmul, new_rng, random_matrix, rounded, show, softmax,
                       softmax_rows, transpose)
from positions import FULL_TURN, HOUR, rope, speeds, turn


def score_table(Q, K):
    return matmul(Q, transpose(K))


def rope_head(X, WQ, WK, WV, clock):
    """The head of the self-attention lesson, with queries and keys turned. The values stay as they are."""
    Q, K, V = (matmul(X, transpose(W)) for W in (WQ, WK, WV))
    shares = softmax_rows(hide_future(score_table(rope(Q, clock), rope(K, clock))))
    return shares, matmul(shares, V)


def to_halves(row):
    """[x0, y0, x1, y1] becomes [x0, x1, y0, y1]."""
    return row[0::2] + row[1::2]


def rope_halves(row, clock, p):
    """RoPE for the other layout: number i belongs together with number i + half."""
    half = len(clock)
    pairs = [turn([row[i], row[i + half]], p * clock[i]) for i in range(half)]
    return [x for x, _ in pairs] + [y for _, y in pairs]


def fade(distance, d, base):
    """The average fit of two equal arrows over all d / 2 pairs, at this distance."""
    return sum(math.cos(distance * speed) for speed in speeds(d, base)) / (d // 2)


def main():
    print("1. [3, 0] turned by 0, 1, 2, 3 hours:", rounded([turn([3, 0], h * HOUR) for h in range(4)]))
    assert rounded([turn([3, 0], 3 * HOUR), turn([0, 2], 3 * HOUR)]) == [[0, 3], [-2, 0]]

    Q, K = matmul(X, transpose(WQ)), matmul(X, transpose(WK))
    tables = [score_table(rope(Q, [HOUR], start), rope(K, [HOUR], start)) for start in (0, 100)]
    show("2. scores, text starts at position 0", tables[0])
    show("   scores, text starts at position 100", tables[1])
    assert rounded(tables[0], 9) == rounded(tables[1], 9) and rounded(tables[0])[3] == [0, 1.73, 2.6, 1]

    shares, out = rope_head(X, WQ, WK, WV, [HOUR])
    show("3. shares with RoPE", shares, digits=3)
    show("   collected", out)
    assert rounded(shares, 3)[3] == [0.044, 0.248, 0.589, 0.119] and rounded(out)[3] == [2.36, 0.99]
    assert rounded(rope_head(X, WQ, WK, WV, [0])[1], 9) == rounded(head(X, WQ, WK, WV)[1], 9)

    clock = speeds(4)
    print("4. speeds", clock, " [1, 0, 1, 0] at position 1:", rounded(rope([[1, 0, 1, 0]], clock, 1), 3)[0])
    rng = new_rng(1)
    q, k = random_matrix(2, 4, rng)
    far = {(a, b): dot(rope([q], clock, a)[0], rope([k], clock, b)[0]) for a, b in ((7, 5), (1007, 1005), (7, 4))}
    print("   the same two rows at", {where: round(s, 4) for where, s in far.items()})
    assert abs(far[7, 5] - far[1007, 1005]) < 1e-9 and abs(far[7, 5] - far[7, 4]) > 0.01

    only = [score_table(rope(Q, [HOUR], start), K)[3] for start in (0, 100)]
    print("5. only the query turned, row of slept:", rounded(only))
    assert rounded(only) == [[0, 2, 0, 0], [0, -1, -2.6, -0.87]]

    kept = rope(K, [HOUR])[:3]
    for name, p in (("right", 3), ("restarted", 0)):
        scores = [dot(turn(Q[3], p * HOUR), key) for key in [*kept, turn(K[3], p * HOUR)]]
        print(f"6. slept at position {p} ({name}): scores {rounded([scores])[0]} shares {rounded([softmax(scores)], 3)[0]}")
    assert rounded([scores]) == [[0, -1, 1.5, 1]] and rounded([softmax(scores)], 3) == [[0.117, 0.043, 0.523, 0.317]]

    q, k = [1, 0, 2, 0], [2, 0, 0, 1]
    clock = [HOUR, HOUR / 10]
    for a, b in ((0, 0), (3, 1), (103, 101)):
        near = dot(rope([q], clock, a)[0], rope([k], clock, b)[0])
        good = dot(rope_halves(to_halves(q), clock, a), rope_halves(to_halves(k), clock, b))
        bad = dot(rope_halves(q, clock, a), rope_halves(k, clock, b))
        print(f"7. positions {a}, {b}: neighbours {near:.2f}  halves, reordered {good:.2f}  halves, not reordered {bad:.2f}")
        assert abs(near - good) < 1e-9 and (abs(near - bad) < 1e-9) == (a == b)

    for base in (10_000, 1_000_000):
        row = [round(fade(k, 64, base), 2) for k in (0, 1, 10, 100, 1000, 10_000)]
        print(f"8. base {base:9,}: fit at distance 0, 1, 10, 100, 1000, 10000: {row}, slowest pair: a full turn in {FULL_TURN / speeds(64, base)[-1]:,.0f} words")
    assert row == [1, 0.97, 0.76, 0.63, 0.47, 0.23]


if __name__ == "__main__":
    main()
