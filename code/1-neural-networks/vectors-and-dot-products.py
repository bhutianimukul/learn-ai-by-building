"""Vectors and dot products: dot, length, shadow, and one attention output.

Run:  python vectors-and-dot-products.py
      python vectors-and-dot-products.py 4,3 2,4       your own two vectors, any size

No key needed, nothing is sent anywhere. Needs only the Python standard library.

The words and all their numbers are invented. No model runs.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 to 9 in Go deeper:
  1. dot and length
  2. the shadow of one vector on another
  3. one query against every key
  4. the mix of the values: one attention output
  5. a key with a number missing
  6. a key that is ten times as long
  7. which position made the score
  8. how large the score of two random vectors is
  9. the dot product from lengths only
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from vec_ops import (KEYS, NAMES, QUERY, VALUES, WORDS, cosine, dot, length, new_rng, random_vector, shadow, softmax,
                     weighted_sum)


def scores(query, keys):
    return [dot(query, key) for key in keys]


def parts(a, b, names):
    """(name, what this position added), the largest effect first, whatever its sign."""
    rows = [(name, x * y) for name, x, y in zip(names, a, b, strict=True)]
    return sorted(rows, key=lambda row: abs(row[1]), reverse=True)


def random_pairs(d, pairs=400):
    """For random vectors with d numbers: the typical size of the dot product, and the average cosine without its sign."""
    rng = new_rng()
    squares, cosines = 0, 0
    for _ in range(pairs):
        q, k = random_vector(d, rng), random_vector(d, rng)
        squares += dot(q, k) ** 2
        cosines += abs(cosine(q, k))
    return math.sqrt(squares / pairs), cosines / pairs


def dot_from_lengths(a, b):
    both = [x + y for x, y in zip(a, b, strict=True)]
    return (length(both) ** 2 - length(a) ** 2 - length(b) ** 2) / 2


def compare(a, b):
    print(f"a = {a}   b = {b}")
    print(f"  dot {dot(a, b):g}   length of a {length(a):.3f}   length of b {length(b):.3f}")
    if length(a) and length(b):
        print(f"  shadow of b on a {shadow(b, a):.3f}   cosine {cosine(a, b):.3f}")


def main():
    if len(sys.argv) == 3:
        compare(*([float(x) for x in text.split(",")] for text in sys.argv[1:]))
        return

    print("1, 2. Two vectors")
    a, b = [4, 3], [2, 4]
    compare(a, b)
    assert dot(a, b) == 20 and length(a) == 5 and shadow(b, a) == 4
    assert round(cosine(a, b), 3) == 0.894
    assert [shadow(v, a) for v in ([-3, 4], [-4, -3], [40, 30])] == [0, -5, 50]
    assert [dot([2, 1], v) for v in ([3, 5], [2, 1], [4, 0], [0, 5])] == [11, 5, 8, 5]

    print("\n3, 4. slept looks around")
    raw = scores(QUERY, KEYS)
    shares = softmax(raw)
    for word, score, share in zip(WORDS, raw, shares):
        print(f"  {word:6} score {score:2}  share {share:.3f}")
    mix = weighted_sum(shares, VALUES)
    print("  slept receives", [round(x, 2) for x in mix])
    assert raw == [0, -2, 5, 1] and [round(s, 3) for s in shares] == [0.007, 0.001, 0.975, 0.018]
    assert [round(x, 2) for x in mix] == [3.9, 0.04]
    assert round(softmax([s / math.sqrt(3) for s in raw])[2], 3) == 0.853

    print("\n5. A number is missing")
    print("  plain zip:", sum(x * y for x, y in zip(QUERY, [2, 1])))
    assert sum(x * y for x, y in zip(QUERY, [2, 1])) == 5
    try:
        dot(QUERY, [2, 1])
        raise AssertionError("the strict dot should have refused this")
    except ValueError as error:
        print("  strict zip:", error)

    print("\n6. A key ten times as long")
    loud = KEYS[:3] + [[10 * x for x in KEYS[3]]]
    loud_shares = softmax(scores(QUERY, loud))
    print("  shares", [round(s, 3) for s in loud_shares])
    assert scores(QUERY, loud)[3] == 10 and round(loud_shares[3], 3) == 0.993
    assert round(cosine(QUERY, KEYS[2]), 3) == 0.913 and round(cosine(QUERY, loud[3]), 3) == 0.408

    print("\n7. The bill of the score of cat:", parts(QUERY, KEYS[2], NAMES))
    assert parts(QUERY, KEYS[2], NAMES) == [("names a thing", 4), ("is alive", 1), ("describes", 0)]

    print("\n8. Random vectors")
    seen = {}
    for d in (2, 4, 16, 64, 256, 768):
        size, angle = random_pairs(d)
        seen[d] = (round(size, 2), round(angle, 3))
        print(f"  d {d:3}  typical dot {size:6.2f}  divided by root d {size / math.sqrt(d):.2f}  average cosine {angle:.3f}")
    assert [seen[d][0] for d in (4, 16, 64, 256)] == [1.95, 4.35, 7.98, 15.32]
    assert [seen[d][1] for d in (2, 16, 256, 768)] == [0.642, 0.218, 0.048, 0.029]

    print("\n9. From lengths only:", round(dot_from_lengths(a, b), 9))
    assert abs(dot_from_lengths(a, b) - 20) < 1e-9
    assert 50304 * 768 == 38_633_472


if __name__ == "__main__":
    main()
