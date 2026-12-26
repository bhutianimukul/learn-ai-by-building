"""Position 1: attention does not see the order of the words, and three ways to show it.

Run:  python positional-encoding.py

No key needed, nothing is sent anywhere. Needs only the Python standard library.
The words' numbers and the matrices of the heads are invented. No model runs. Step 7 trains 16 numbers from random ones.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 and 8 in Go deeper:
  1. six orders of the sentence, one result
  2. a clock hand for every position, added to the word
  3. a head that finds the word before it
  4. many clocks: the table of "Attention Is All You Need"
  5. the plain count as a position
  6. one clock and a longer text
  7. a learned table, and its rows that no training text reached
  8. two layers with a mask see some order without any positions
"""
import math
import sys
from itertools import permutations
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from attention import WK, WORDS, WQ, WV, X, dot, head, matmul, new_rng, random_matrix, rounded, show, softmax, transpose
from positions import FULL_TURN, WK_HAND, WQ_BACK, WV5, X5, add_positions, position_rows, quarter_hand

ORDERS = [(*first, 3) for first in permutations(range(3))]         # slept stays last


def look_one_back(n, clocks):
    """The last of n words asks for the hands of the position before it. Returns its shares."""
    hands = [[f(p * speed) for speed in clocks for f in (math.sin, math.cos)] for p in range(n)]
    return softmax([5 * dot(hands[n - 2], h) for h in hands])


def before_shares(table, wq, t):
    """Word t asks with its position row through wq. The keys are the rows themselves. It sees the words 0..t."""
    query = [dot(row, table[t]) for row in wq]
    return softmax([dot(query, table[j]) for j in range(t + 1)])


def miss(table, wq, longest=4):
    """How far the share of the word before is from 1, squared, averaged over the words 1, 2, 3."""
    return sum((1 - before_shares(table, wq, t)[t - 1]) ** 2 for t in range(1, longest)) / (longest - 1)


def learn_table(seed, steps=150, rate=2.0, eps=1e-4):
    rng = new_rng(seed)
    table, wq = random_matrix(6, 2, rng), random_matrix(2, 2, rng)
    start, first = [row[:] for row in table], miss(table, wq)
    cells = [(row, j) for M in (table, wq) for row in M for j in range(2)]
    for _ in range(steps):
        base, slopes = miss(table, wq), []
        for row, j in cells:
            row[j] += eps
            slopes.append((miss(table, wq) - base) / eps)
            row[j] -= eps
        for (row, j), slope in zip(cells, slopes, strict=True):
            row[j] -= rate * slope
    moved = [math.dist(a, b) for a, b in zip(start, table, strict=True)]
    return table, wq, first, moved


def layer(X):
    """One head, and what it collects [a thing, a description] added to the word's own vector."""
    _, out = head(X, WQ, WK, WV)
    return [[x[0] + thing, x[1], x[2] + description] for x, (thing, description) in zip(X, out, strict=True)]


def main():
    results = [rounded([head([X[i] for i in order], WQ, WK, WV)[1][3]])[0] for order in ORDERS]
    print("1. slept collects, in six orders:", results)
    assert results == [[3.24, 0.16]] * 6

    rows = [[0, 0, 0, *quarter_hand(p)] for p in range(4)]
    placed = add_positions(X5, rows)
    show("2. words with their positions", placed)
    assert placed[2] == [2, 1, 0, 0, -1]

    print("3. slept collects from the word before it:")
    found = {}
    for order in ORDERS:
        shares, out = head(add_positions([X5[i] for i in order], rows), WQ_BACK, WK_HAND, WV5)
        found[order] = rounded([out[3]])[0]
        print("  ", " ".join(WORDS[i] for i in order), rounded([shares[3]], 3)[0], found[order])
        assert rounded([shares[3]], 3) == [[0, 0.007, 0.987, 0.007]]
    assert found[0, 1, 2, 3] == [3.95, 0.03] and found[0, 2, 1, 3] == [0.03, 3.95]

    table = position_rows(4, 4)
    print("4.", rounded(table, 3))
    assert rounded(table, 3)[1] == [0.841, 0.54, 0.01, 1] and rounded(table, 3)[0] == [0, 1, 0, 1]
    long = position_rows(200, 4)
    products = [round(dot(long[a], long[a + 1]), 2) for a in (0, 7, 150)]
    print("   one apart, at three places:", products, " two apart:", round(dot(long[7], long[9]), 2))
    assert products == [1.54] * 3 and round(dot(long[7], long[9]), 2) == 0.58

    count = [w + 3 * p for w, p in zip([0, 0, 3, 1], range(4), strict=True)]
    clock = [w + dot(quarter_hand(3), quarter_hand(p)) for w, p in zip([0, 0, 3, 1], range(4), strict=True)]
    print("5. count:", count, rounded([softmax(count)])[0], " clock:", clock, rounded([softmax(clock)])[0])
    assert count == [0, 3, 9, 10] and rounded([softmax(count)]) == [[0, 0, 0.27, 0.73]]
    assert clock == [0, -1, 3, 2] and rounded([softmax(clock)]) == [[0.03, 0.01, 0.7, 0.26]]

    quarter = FULL_TURN / 4
    one, two = look_one_back(8, [quarter]), look_one_back(8, [quarter, quarter / 4])
    print("6. one clock:", rounded([one])[0], " two clocks:", rounded([two])[0])
    assert rounded([one]) == [[0, 0, 0.49, 0, 0, 0, 0.49, 0]] and rounded([two]) == [[0, 0, 0.01, 0, 0, 0, 0.98, 0]]

    for seed in (1, 2, 3):
        table, wq, first, moved = learn_table(seed)
        print(f"7. seed {seed}: miss {first:.3f} -> {miss(table, wq):.3f}, rows moved", rounded([moved])[0],
              " share of the word before, words 1 to 5:", [round(before_shares(table, wq, t)[t - 1], 2) for t in range(1, 6)])
        assert moved[4:] == [0, 0] and min(moved[:4]) > 0

    for order in ((0, 1, 2, 3), (0, 2, 1, 3)):
        once = layer([X[i] for i in order])
        twice = layer(once)
        print("8.", " ".join(WORDS[i] for i in order), "| slept after 1 layer", rounded([once[3]])[0], "after 2", rounded([twice[3]])[0])
        assert rounded([once[3]]) == [[3.24, 1, 0.16]]


if __name__ == "__main__":
    main()
