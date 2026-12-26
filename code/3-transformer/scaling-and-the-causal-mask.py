"""Scaling by the square root of d, and the causal mask: remove each and watch what breaks.

Run:  python scaling-and-the-causal-mask.py

No key needed, nothing is sent anywhere. Needs only the Python standard library.
No language model runs. The four words and their matrices are invented, everything else starts from random numbers.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 to 9 in Go deeper:
  1. how large a score gets when query and key get longer
  2. what that does to the shares, with and without the division
  3. the slope of a share: what training has to work with
  4. the complete formula: divide, hide, softmax, collect
  5. no division: one query tries to learn
  6. no mask: a head that predicts coin flips
  7. the average square of a score, counted exactly
  8. hiding after softmax instead of before
  9. two ways in which a mask gives nan or an error
"""
import itertools
import math
import struct
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from attention import (INF, WK, WQ, WV, X, dot, head, hide_future, matmul, new_rng, random_matrix, rounded, show,
                       softmax, softmax_rows, transpose)


def typical_size(d, tries=200):
    """The typical distance from 0 of a score between two random vectors with d numbers."""
    rng, total = new_rng(1), 0
    for _ in range(tries):
        q, k = random_matrix(2, d, rng)
        total += dot(q, k) ** 2
    return math.sqrt(total / tries)


def largest_share(d, divide, rows=100, words=10):
    """One random query, ten random keys: the largest of the ten shares, averaged over many rows."""
    rng, total = new_rng(1), 0
    for _ in range(rows):
        q, *keys = random_matrix(1 + words, d, rng)
        scores = [dot(q, k) for k in keys]
        if divide:
            scores = [s / math.sqrt(d) for s in scores]
        total += max(softmax(scores))
    return total / rows


def slope(scores, j, eps=1e-4):
    """How fast share j moves when score j moves."""
    up = list(scores)
    up[j] += eps
    return (softmax(up)[j] - softmax(scores)[j]) / eps


def attention(Q, K, V):
    """Formula 1 of the paper, with the causal mask."""
    root = math.sqrt(len(K[0]))
    scores = [[s / root for s in row] for row in matmul(Q, transpose(K))]
    shares = softmax_rows(hide_future(scores))
    return shares, matmul(shares, V)


def learn(seed, divide, d=256, words=10, steps=50, rate=1.0):
    """A random query should learn to look at word 0. Returns the final share of word 0."""
    q, *keys = random_matrix(1 + words, d, new_rng(seed))
    shrink = 1 / math.sqrt(d) if divide else 1
    for _ in range(steps):
        shares = softmax([shrink * dot(q, k) for k in keys])
        miss = 1 - shares[0]
        # how the loss miss ** 2 moves with each score, then with each number of the query
        slopes = [-2 * miss * shares[0] * ((j == 0) - s) for j, s in enumerate(shares)]
        q = [x - rate * shrink * dot(slopes, column) for x, column in zip(q, transpose(keys), strict=True)]
    return softmax([shrink * dot(q, k) for k in keys])[0]


FLIPS = list(itertools.product((-1, 1), repeat=4))        # all 16 ways in which four coins can fall


def coin_loss(scores, w, mask):
    """Positions 0, 1 and 2 guess the next coin. The average loss."""
    shares = softmax_rows(hide_future(scores) if mask else scores)
    total = 0
    for coins in FLIPS:
        for t in range(3):
            total += math.log(1 + math.exp(-coins[t + 1] * w[0] * dot(shares[t], coins)))
    return total / (3 * len(FLIPS))


def train_on_coins(mask, steps=60, rate=3.0, eps=1e-4):
    scores, w = [[0.0] * 4 for _ in range(4)], [1.0]
    cells = [(row, j) for row in scores[:3] for j in range(4)] + [(w, 0)]
    for _ in range(steps):
        base, slopes = coin_loss(scores, w, mask), []
        for row, j in cells:
            row[j] += eps
            slopes.append((coin_loss(scores, w, mask) - base) / eps)
            row[j] -= eps
        for (row, j), s in zip(cells, slopes, strict=True):
            row[j] -= rate * s
    return scores, w


def average_square(d, size=1):
    """All vectors with d numbers of +size or -size, every one against every one."""
    vectors = list(itertools.product((-size, size), repeat=d))
    squares = [dot(q, k) ** 2 for q in vectors for k in vectors]
    return sum(squares) / len(squares)


def hide_after(scores, repair=True):
    """Softmax first, then zeros for the future. repair: divide each row by what is left."""
    rows = [[s if j <= t else 0 for j, s in enumerate(row)] for t, row in enumerate(softmax_rows(scores))]
    return [[s / sum(row) for s in row] for row in rows] if repair else rows


def main():
    sizes = {d: round(typical_size(d), 1) for d in (4, 64, 1024)}
    print("1. typical size of a score:", sizes, " square roots:", [math.sqrt(d) for d in sizes])
    assert sizes == {4: 2.1, 64: 7.7, 1024: 31.8}

    for d, expected in ((4, (0.53, 0.32)), (64, (0.89, 0.32)), (256, (0.94, 0.32))):
        got = (round(largest_share(d, False), 2), round(largest_share(d, True), 2))
        print(f"2. d = {d:3}: largest share {got[0]:.2f} as it is, {got[1]:.2f} divided")
        assert got == expected

    small, large = [0, 0, 3, 1], [0, 0, 24, 8]
    print(f"3. slope of cat's share: {slope(small, 2):.3f} for {small}, {slope(large, 2):.7f} for {large}")
    assert round(slope(small, 2), 3) == 0.154 == round(softmax(small)[2] * (1 - softmax(small)[2]), 3)
    assert 1.1e-7 < slope(large, 2) < 1.2e-7 and round(softmax(large)[2], 4) == 1

    Q, K, V = (matmul(X, transpose(W)) for W in (WQ, WK, WV))
    shares, out = attention(Q, K, V)
    show("4. shares", shares, digits=3)
    show("   collected", out)
    assert (shares, out) == head(X, WQ, WK, WV, scale=True)
    assert rounded([shares[3]]) == [[0.08, 0.08, 0.67, 0.16]] and rounded([out[3]]) == [[2.7, 0.32]]

    for rate in (0.1, 1, 10):
        plain = [learn(s, False, rate=rate) for s in range(1, 11)]
        divided = [learn(s, True, rate=rate) for s in range(1, 11)]
        print(f"5. rate {rate}: reached 0.5: {sum(x > 0.5 for x in plain)} of 10 as it is,",
              f"{sum(x > 0.5 for x in divided)} of 10 divided")
        if rate == 1:
            assert (sum(x > 0.5 for x in plain), sum(x > 0.5 for x in divided)) == (3, 10)
            print("   ", rounded([plain])[0], rounded([divided])[0])

    for mask in (True, False):
        scores, w = train_on_coins(mask)
        trained, writing = coin_loss(scores, w, mask), coin_loss(scores, w, True)
        print(f"6. mask {mask}: training loss {trained:.3f}, loss while writing {writing:.3f}")
        print("    position 0 looks at", rounded([softmax_rows(hide_future(scores) if mask else scores)[0]])[0])
        assert (round(trained, 3), round(writing, 3)) == ((0.693, 0.693) if mask else (0.007, 2.066))
    assert round(math.log(2), 3) == 0.693

    print("7. average square:", [average_square(d) for d in (1, 2, 3, 4)], " numbers of size 3:", average_square(4, 3))
    assert [average_square(d) for d in (1, 2, 3, 4)] == [1, 2, 3, 4] and average_square(4, 3) == 324 == 81 * 4

    raw = matmul(Q, transpose(K))
    print("8. rows add up to", [round(sum(r), 3) for r in hide_after(raw, repair=False)], "without the repair")
    assert [round(sum(r), 3) for r in hide_after(raw, repair=False)] == [0.25, 0.005, 0.993, 1]
    assert rounded(hide_after(raw), 9) == rounded(softmax_rows(hide_future(raw)), 9)
    try:
        hide_after([[0, 800], [0, 0]])
        raise AssertionError("expected a division by zero")
    except ZeroDivisionError:
        print("   scores 0 and 800: nothing is left to repair")
    assert softmax_rows(hide_future([[0, 800], [0, 0]]))[0] == [1, 0]

    print("9. a row where everything is hidden:", softmax([-INF, -INF]))
    assert all(math.isnan(x) for x in softmax([-INF, -INF]))
    try:
        struct.pack("e", -1e9)
        raise AssertionError("expected an overflow")
    except OverflowError as error:
        print("   -1e9 as a 16-bit number:", error)
    assert struct.unpack("e", struct.pack("e", 65504))[0] == 65504 and 1024 * 1025 // 2 == 524_800


if __name__ == "__main__":
    main()
