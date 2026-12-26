"""Attention, the idea: every word collects from the words before it, three ways with one result.

Run:  python attention-the-idea.py

No key needed, nothing is sent anywhere. Needs only the Python standard library. The lesson also shows the same thing in
NumPy; this script does not use it.

All numbers are invented. No model runs.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 to 9 in Go deeper:
  1. average the words so far, with a loop
  2. the same with one matrix product
  3. the same with scores, minus infinity and softmax
  4. scores that differ
  5. hide with 0 instead of minus infinity
  6. one important word in a longer text
  7. the plain average in one pass
  8. a test that finds a look into the future
  9. order, and what a word keeps of itself
"""
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from attention import INF, X, hide_future, look_back, matmul, rounded, show, softmax, softmax_rows, transpose


def collect(X):
    """Row t of the result is the average of the rows 0..t of X."""
    out = []
    for t in range(len(X)):
        seen = X[:t + 1]
        out.append([sum(column) / len(seen) for column in transpose(seen)])
    return out


def collect_fast(X):
    """The same, touching each row only once."""
    total, out = [0] * len(X[0]), []
    for t, row in enumerate(X):
        total = [a + b for a, b in zip(total, row, strict=True)]
        out.append([s / (t + 1) for s in total])
    return out


def who_notices(mix, X, j):
    """Change word j. Return the positions whose output is different."""
    before = mix(X)
    after = mix([[x + 5 for x in row] if i == j else row for i, row in enumerate(X)])
    return [t for t in range(len(X)) if before[t] != after[t]]


def main():
    loop = collect(X)
    show("1. with a loop", loop)
    assert rounded(loop) == [[0, 0, 0], [0, 0, 1], [0.67, 0.33, 0.67], [0.5, 0.5, 0.5]]

    print("2. with one matrix product: same", rounded(matmul(look_back(4), X), 9) == rounded(loop, 9))
    assert rounded(matmul(look_back(4), X), 9) == rounded(loop, 9)

    zeros = [[0] * 4 for _ in range(4)]
    print("3. with softmax: same shares", rounded(softmax_rows(hide_future(zeros)), 9) == rounded(look_back(4), 9))
    assert rounded(softmax_rows(hide_future(zeros)), 9) == rounded(look_back(4), 9)
    assert hide_future([[5, 6], [7, 8]]) == [[5, -INF], [7, 8]]

    shares = softmax_rows(hide_future([[0, 0, 0, 0], [0, 0, 0, 0], [0, 4, 0, 0], [0, 0, 3, 1]]))
    collected = matmul(shares, X)
    show("4. shares", shares, digits=3)
    show("   collected", collected)
    assert rounded([shares[3]]) == [[0.04, 0.04, 0.81, 0.11]] and rounded([shares[2]], 3) == [[0.018, 0.965, 0.018, 0]]
    assert rounded([collected[3]]) == [[1.62, 0.92, 0.08]]
    assert round(math.exp(3), 2) == 20.09 and round(math.exp(1), 2) == 2.72 and round(2 + math.exp(3) + math.exp(1), 2) == 24.80
    assert round(softmax([0, 3, 0])[1], 2) == 0.91

    leaky = softmax_rows([[0] * 4 for _ in range(4)])
    print("5. hidden with 0, the first word gives to the future:", sum(leaky[0][1:]))
    assert sum(leaky[0][1:]) == 0.75

    print("6. share of one word among n:")
    found = {(s, n): round(softmax([s] + [0] * (n - 1))[0], 3) for s in (0, 3, 7) for n in (4, 100, 1000)}
    for (s, n), share in found.items():
        print(f"   score {s}, {n:5} words: {share:.3f}")
    assert found[3, 4] == 0.870 and found[3, 1000] == 0.020 and found[7, 1000] == 0.523 and found[0, 1000] == 0.001
    assert round(math.log(999), 2) == 6.91 and round(math.log(99_999), 2) == 11.51 and round(math.log(10), 1) == 2.3
    assert round(math.exp(2), 2) == 7.39
    assert softmax([0, 0, 6, 0])[2] > 0.99 > softmax([0, 0, 5, 0])[2]
    old = softmax([-3, -2, -1, 0])
    assert round(old[0], 3) == 0.032 and round(math.exp(-3), 2) == 0.05 and round(sum(map(math.exp, (-3, -2, -1, 0))), 2) == 1.55

    assert rounded(collect_fast(X), 9) == rounded(loop, 9) and sum(range(1, 1001)) == 500_500
    print("7. rows added for 1,000 words: 500,500 with a loop in a loop, 1,000 in one pass")
    assert (1024 * 1024, 1024 * 1025 // 2) == (1_048_576, 524_800)

    def masked(X):
        return matmul(look_back(len(X)), X)

    def unmasked(X):
        return matmul(softmax_rows([[0] * len(X) for _ in X]), X)

    print("8. who notices a change of cat? masked:", who_notices(masked, X, 2), " unmasked:", who_notices(unmasked, X, 2))
    assert who_notices(masked, X, 2) == [2, 3] and who_notices(unmasked, X, 2) == [0, 1, 2, 3]
    assert who_notices(masked, X, 0) == [0, 1, 2, 3]

    swapped = [X[1], X[0], X[2], X[3]]
    print("9. slept, after 'tired the cat' instead of 'the tired cat':", collect(swapped)[3])
    assert collect(swapped)[3] == collect(X)[3] == [0.5, 0.5, 0.5]
    assert rounded([collected[2]]) == [[0.04, 0.02, 1.93]]
    assert rounded([[a + b for a, b in zip(X[2], collected[2], strict=True)]]) == [[2.04, 1.02, 1.93]]


if __name__ == "__main__":
    main()
