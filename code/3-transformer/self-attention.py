"""Self-attention: one attention head, from queries, keys and values to what each word collects.

Run:  python self-attention.py

No key needed, nothing is sent anywhere. Needs only the Python standard library. The lesson also shows the head in
NumPy; this script does not use it.

All words' numbers and the three matrices are invented. No model runs. Step 8 trains two tiny matrices from random numbers.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 and 8 in Go deeper:
  1. queries, keys and values: every word through three matrices
  2. the table of scores
  3. shares, and what each word collects
  4. the same head on another sentence
  5. no matrices: every word is its own query, key and value
  6. two arguments in the wrong order
  7. a dictionary that never misses
  8. where the numbers come from: learn W_Q and W_K by nudging
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from attention import (WK, WORDS, WQ, WV, X, dot, head, hide_future, matmul, new_rng, random_matrix, rounded, show,
                       softmax, softmax_rows, transpose, weighted_lookup)

WORDS2 = ["the", "old", "grey", "bird", "sang"]
X2 = [[0, 0, 0], [0, 0, 2], [0, 0, 1], [1, 1, 0], [0, 1, 0]]

THE, TIRED, CAT, SLEPT = X
TEXTS = [[THE, TIRED, CAT, SLEPT], [THE, CAT, SLEPT], [TIRED, THE, CAT, SLEPT], [CAT, THE, SLEPT], [THE, CAT, TIRED, SLEPT]]


def ask(text, wq, wk):
    """The last word of the text asks. Returns its shares and what it collects."""
    q = [dot(row, text[-1]) for row in wq]
    shares = softmax([dot(q, [dot(row, x) for row in wk]) for x in text])
    return shares, matmul([shares], matmul(text, transpose(WV)))[0]


def loss(wq, wk):
    """The last word should collect [4, 0], what cat hands over. The average squared miss."""
    return sum((ask(t, wq, wk)[1][0] - 4) ** 2 + ask(t, wq, wk)[1][1] ** 2 for t in TEXTS) / len(TEXTS)


def learn(seed, steps=100, rate=0.03, eps=1e-4):
    rng = new_rng(seed)
    wq, wk = random_matrix(2, 3, rng, 0.1), random_matrix(2, 3, rng, 0.1)
    cells = [(row, j) for M in (wq, wk) for row in M for j in range(3)]
    first = loss(wq, wk)
    for _ in range(steps):
        base, slopes = loss(wq, wk), []
        for row, j in cells:
            row[j] += eps
            slopes.append((loss(wq, wk) - base) / eps)
            row[j] -= eps
        for (row, j), slope in zip(cells, slopes, strict=True):
            row[j] -= rate * slope
    return wq, wk, first, loss(wq, wk)


def main():
    Q, K, V = (matmul(X, transpose(W)) for W in (WQ, WK, WV))
    for name, table in (("queries", Q), ("keys", K), ("values", V)):
        show(f"1. {name}", table)
    assert Q == [[0, 0], [2, 0], [-1, 2], [1, 0]] and K == [[0, 0], [0, 2], [3, 0], [1, 0]]
    assert V == [[0, 0], [0, 4], [4, 0], [0, 0]]

    scores = matmul(Q, transpose(K))
    show("2. scores", scores)
    assert scores == [[0, 0, 0, 0], [0, 0, 6, 2], [0, 4, -3, -1], [0, 0, 3, 1]]

    shares, out = head(X, WQ, WK, WV)
    show("3. shares", shares, digits=3)
    show("   collected", out)
    assert shares == softmax_rows(hide_future(scores))
    assert rounded(shares, 3) == [[1, 0, 0, 0], [0.5, 0.5, 0, 0], [0.018, 0.981, 0.001, 0], [0.04, 0.04, 0.81, 0.11]]
    assert rounded(out) == [[0, 0], [0, 2], [0, 3.92], [3.24, 0.16]]
    open_shares, _ = head(X, WQ, WK, WV, mask=False)
    print("   tired, if it could see everything:", rounded([open_shares[1]], 3)[0])
    assert round(open_shares[1][2], 2) == 0.98
    scaled, _ = head(X, WQ, WK, WV, scale=True)
    print("   slept with scores divided by the square root of 2:", rounded([scaled[3]], 2)[0])
    assert round(scaled[3][2], 2) == 0.67

    shares2, out2 = head(X2, WQ, WK, WV)
    show("4. another sentence, same head: shares", shares2, WORDS2, digits=3)
    show("   collected", out2, WORDS2)
    assert rounded(shares2, 2)[3] == [0.08, 0.61, 0.22, 0.08, 0] and round(shares2[4][3], 2) == 0.56

    same = [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
    raw = matmul(X, transpose(X))
    shares5, _ = head(X, same, same, same)
    show("5. no matrices: scores", raw)
    show("   shares", shares5, digits=3)
    assert raw == transpose(raw) and round(shares5[2][2], 3) == 0.987
    assert round(shares5[3][2], 3) == round(shares5[3][3], 3) == 0.366

    shares6, out6 = head(X, WK, WQ, WV)
    show("6. W_Q and W_K swapped: shares", shares6, digits=3)
    print("   slept collects", rounded([out6[3]])[0])
    assert round(shares6[3][1], 2) == 0.64 and round(shares6[3][2], 2) == 0.03 and rounded([out6[3]]) == [[0.13, 2.58]]

    for sharp in (0, 1, 10):
        print(f"7. sharp {sharp:2}:", rounded([weighted_lookup([1, 0], K, V, sharp)], 3)[0])
    assert weighted_lookup([1, 0], K, V, 0) == [1, 1] and rounded([weighted_lookup([1, 0], K, V, 10)], 3) == [[4, 0]]
    assert rounded([weighted_lookup([1, 0], K, V, 1)]) == [rounded(out)[3]]

    print("8. learning W_Q and W_K")
    for seed in (2, 3):
        wq, wk, before, after = learn(seed)
        print(f"   seed {seed}: loss {before:.2f} -> {after:.3f}  W_Q {rounded(wq)}  W_K {rounded(wk)}")
        print("     slept in the first text:", rounded([ask(TEXTS[0], wq, wk)[0]])[0],
              "  sang in the new sentence:", rounded([ask(X2, wq, wk)[0]])[0])
        assert before > 8 and after < 0.01
        assert round(ask(TEXTS[0], wq, wk)[0][2], 2) == 0.98 and round(ask(X2, wq, wk)[0][3], 2) == 0.82
        assert (wq[0][1] < -1.4) == (wk[0][0] < -1.4) == (seed == 2)      # both negative, or both positive

    assert len(WORDS) == 4 and 3 * 768 * 64 == 147_456 and 12 * 147_456 == 1_769_472


if __name__ == "__main__":
    main()
