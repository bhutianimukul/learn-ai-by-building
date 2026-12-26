"""Multi-head attention: several heads side by side, joined and mixed.

Run:  python multi-head-attention.py

No key needed, nothing is sent anywhere. Needs only the Python standard library. The lesson also shows the cut in
NumPy; this script does not use it.

The four words and the matrices are invented. No language model runs. Step 8 trains small heads from random numbers.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 and 8 in Go deeper:
  1. two heads with two questions
  2. join what they collect
  3. mix the joined numbers back to the width of a word
  4. the same with one large matrix, cut into heads
  5. the wrong cut: each head reads half of the text
  6. one head that asks both questions
  7. switch off one head and see who changes
  8. training: one head against two
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from attention import (WK, WORDS, WQ, WV, X, dot, head, hide_future, matmul, new_rng, random_matrix, rounded, show,
                       softmax, softmax_rows, transpose)

WQ_HOW = [[0, 0, 0], [0, 2, 0]]                        # the second head: a living thing asks for a description
HEADS = [(WQ, WK, WV), (WQ_HOW, WK, WV)]
W_O = [[0.5, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0.5]]   # (3, 4): names a thing <- head 1, describes <- head 2


def join(first, second):
    return [a + b for a, b in zip(first, second, strict=True)]


def attend(Q, K, V):
    """The head of the last lesson, from finished queries, keys and values."""
    root = len(K[0]) ** 0.5
    return matmul(softmax_rows(hide_future([[s / root for s in row] for row in matmul(Q, transpose(K))])), V)


def cut(table, h):
    """One wide table into h narrow ones. Each keeps all words and takes its own columns."""
    size = len(table[0]) // h
    return [[row[i * size:(i + 1) * size] for row in table] for i in range(h)]


def multi_head(X, big_q, big_k, big_v, W_O, h, cut=cut, glue=lambda outs: join(*outs)):
    Q, K, V = (cut(matmul(X, transpose(W)), h) for W in (big_q, big_k, big_v))
    return matmul(glue([attend(*one) for one in zip(Q, K, V, strict=True)]), transpose(W_O))


def wrong_cut(table, h):
    """Same shapes, wrong numbers: all numbers in one long line, dealt out head by head."""
    n, size = len(table), len(table[0]) // h
    line = [x for row in table for x in row]
    return [[line[(i * n + t) * size:(i * n + t + 1) * size] for t in range(n)] for i in range(h)]


def wrong_glue(outs):
    line = [x for out in outs for row in out for x in row]
    width = len(line) // len(outs[0])
    return [line[t * width:(t + 1) * width] for t in range(len(outs[0]))]


def who_notices(mix, X, j):
    """Change word j. Which positions get another result?"""
    changed = [[x + 5 for x in row] if i == j else row for i, row in enumerate(X)]
    return [t for t, (a, b) in enumerate(zip(mix(X), mix(changed), strict=True)) if a != b]


THE, TIRED, CAT, SLEPT = X
TEXTS = [[THE, TIRED, CAT, SLEPT], [TIRED, THE, CAT, SLEPT], [CAT, TIRED, THE, SLEPT]]


def ask(text, wq, wk):
    """The last word asks. Returns its shares and what it collects."""
    q = [dot(row, text[-1]) for row in wq]
    shares = softmax([dot(q, [dot(row, x) for row in wk]) for x in text])
    return shares, matmul([shares], matmul(text, transpose(WV)))[0]


def loss(heads):
    """The heads together should bring [4, 4]: the cat, in full, and the tiredness, in full."""
    total = 0
    for text in TEXTS:
        thing, description = (sum(column) for column in zip(*[ask(text, *h)[1] for h in heads], strict=True))
        total += (thing - 4) ** 2 + (description - 4) ** 2
    return total / len(TEXTS)


def learn(n, seed, steps=60, rate=0.03, eps=1e-4):
    rng = new_rng(seed)
    heads = [(random_matrix(2, 3, rng, 0.3), random_matrix(2, 3, rng, 0.3)) for _ in range(n)]
    cells = [(row, j) for h in heads for M in h for row in M for j in range(3)]
    for _ in range(steps):
        base, slopes = loss(heads), []
        for row, j in cells:
            row[j] += eps
            slopes.append((loss(heads) - base) / eps)
            row[j] -= eps
        for (row, j), slope in zip(cells, slopes, strict=True):
            row[j] -= rate * slope
    return heads, loss(heads)


def main():
    (shares1, out1), (shares2, out2) = [head(X, *matrices, scale=True) for matrices in HEADS]
    show("1. head 1, shares", shares1, digits=3)
    show("   head 2, shares", shares2, digits=3)
    assert rounded([shares1[3], shares2[3]], 3) == [[0.081, 0.081, 0.674, 0.164], [0.05, 0.849, 0.05, 0.05]]
    assert rounded([out1[3], out2[3]]) == [[2.7, 0.32], [0.2, 3.4]]

    joined = join(out1, out2)
    show("2. joined", joined)
    assert rounded(joined)[3] == [2.7, 0.32, 0.2, 3.4]

    mixed = matmul(joined, transpose(W_O))
    show("3. mixed", mixed)
    assert rounded(mixed)[2:] == [[0.01, 0, 1.79], [1.35, 0, 1.7]]

    big = (WQ + WQ_HOW, WK + WK, WV + WV)
    fast = multi_head(X, *big, W_O, h=2)
    print("4. one matrix, cut: same result:", rounded(fast, 9) == rounded(mixed, 9))
    print("   long query of slept:", matmul(X, transpose(big[0]))[3])
    assert rounded(fast, 9) == rounded(mixed, 9) and matmul(X, transpose(big[0]))[3] == [1, 0, 0, 2]

    identity = [[1 if i == j else 0 for j in range(4)] for i in range(4)]
    right = who_notices(lambda x: multi_head(x, *big, identity, 2), X, 1)
    wrong = who_notices(lambda x: multi_head(x, *big, identity, 2, wrong_cut, wrong_glue), X, 1)
    print("5. change tired. Who notices, right cut:", [WORDS[t] for t in right], " wrong cut:", [WORDS[t] for t in wrong])
    assert right == [1, 2, 3] and wrong == [1]
    table = [[f"{word}{i}" for i in range(4)] for word in ("the", "tired", "cat", "slept")]
    assert wrong_cut(table, 2)[0] == [["the0", "the1"], ["the2", "the3"], ["tired0", "tired1"], ["tired2", "tired3"]]

    both = [[a + b for a, b in zip(r, s, strict=True)] for r, s in zip(WQ, WQ_HOW, strict=True)]
    for sharp, expected in ((1, [1.18, 2.39]), (10, [0, 4])):
        shares, out = head(X, [[sharp * x for x in row] for row in both], WK, WV, scale=True)
        print(f"6. one head, both questions, {sharp:2} times: shares", rounded([shares[3]])[0], " collects", rounded([out[3]])[0])
        assert rounded([out[3]]) == [expected] and sum(out[3]) <= 4 + 1e-9

    for h in (0, 1):
        outs = [[[0 if i == h else x for x in row] for row in out] for i, out in enumerate((out1, out2))]
        less = matmul(join(*outs), transpose(W_O))
        change = [round(sum(abs(a - b) for a, b in zip(r, s, strict=True)), 2) for r, s in zip(mixed, less, strict=True)]
        print(f"7. without head {h + 1}: change per word", change)
        assert change == [[0, 0, 0.01, 1.35], [0, 1, 1.79, 1.7]][h]

    for n, seed, expected in ((1, 1, 8.58), (2, 1, 0.04), (2, 2, 0.05)):
        heads, end = learn(n, seed)
        print(f"8. {n} head(s), seed {seed}: loss {end:.2f}, slept looks at", rounded([ask(TEXTS[0], *h)[0] for h in heads]))
        assert round(end, 2) == expected
        tops = [max(range(4), key=ask(TEXTS[0], *h)[0].__getitem__) for h in heads]
        assert n == 1 or tops == ([1, 2] if seed == 1 else [2, 1])

    assert 3 * 768 * 768 == 1_769_472 and 768 * 768 == 589_824 and 1_769_472 + 589_824 == 2_359_296
    assert 12 * 1024 * 1024 == 12_582_912


if __name__ == "__main__":
    main()
