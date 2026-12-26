"""Supplied, working version of what the first lessons of module 3 build: attention with plain lists, one row per word.

The four words, their numbers and the three matrices are invented by hand, to be checked by hand. No model made them.
Standard library only.

    look_back(4)[2]                          # [1/3, 1/3, 1/3, 0], a plain average of the words so far
    shares, out = head(X, WQ, WK, WV)        # one attention head
    shares, out = head(X, WQ, WK, WV, mask=False, scale=True)

A weight matrix has the shape (out, in), as in the matrices lesson: Q = X @ WQ.T.
"""
import math
import random

INF = math.inf
NAMES = ["names a thing", "is alive", "describes"]            # what the three positions of X mean, in this toy only
WORDS = ["the", "tired", "cat", "slept"]
X = [[0, 0, 0], [0, 0, 2], [2, 1, 0], [0, 1, 0]]              # one row per word, in the order of WORDS

WQ = [[-1, 1, 1], [1, 0, 0]]        # what a word looks for:  [a living thing, a description]
WK = [[1, 1, 0], [0, 0, 1]]         # what a word offers:     [a living thing, a description]
WV = [[2, 0, 0], [0, 0, 2]]         # what a word hands over: [a thing, a description]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b, strict=True))


def transpose(M):
    return [list(column) for column in zip(*M, strict=True)]


def matmul(A, B):
    """Every row of A dotted with every column of B."""
    columns = transpose(B)
    return [[dot(row, column) for column in columns] for row in A]


def softmax(scores):
    """One row of scores in, positive shares that add up to 1 out. A score of -INF gets the share 0."""
    top = max(scores)
    powers = [math.exp(s - top) for s in scores]
    total = sum(powers)
    return [p / total for p in powers]


def softmax_rows(table):
    return [softmax(row) for row in table]


def look_back(n):
    """Row t gives equal shares to the words 0..t, and 0 to the words after it."""
    return [[1 / (t + 1) if j <= t else 0 for j in range(n)] for t in range(n)]


def hide_future(scores):
    """Row t keeps the scores of the words 0..t. Every later word gets -INF."""
    return [[s if j <= t else -INF for j, s in enumerate(row)] for t, row in enumerate(scores)]


def head(X, WQ, WK, WV, *, mask=True, scale=False, source=None):
    """One attention head. Returns (shares, outputs), one row per word.

    source: where keys and values come from. Left out, it is X itself: self-attention.
    """
    source = X if source is None else source
    Q, K, V = matmul(X, transpose(WQ)), matmul(source, transpose(WK)), matmul(source, transpose(WV))
    scores = matmul(Q, transpose(K))
    if scale:
        scores = [[s / math.sqrt(len(K[0])) for s in row] for row in scores]
    if mask:
        scores = hide_future(scores)
    shares = softmax_rows(scores)
    return shares, matmul(shares, V)


def weighted_lookup(query, keys, values, sharp=1):
    """A dictionary lookup that never misses: a mix of all values, more of those whose key fits the query."""
    shares = softmax([sharp * dot(query, k) for k in keys])
    return matmul([shares], values)[0]


def rounded(table, digits=2):
    """The table with short numbers, for printing. Adding 0 turns -0.0 into 0.0."""
    return [[round(x, digits) + 0 for x in row] for row in table]


def show(title, table, names=WORDS, digits=2):
    """Print a table with one named row per word."""
    print(title)
    width = max(len(n) for n in names)
    for name, row in zip(names, rounded(table, digits), strict=True):
        print(f"  {name:{width}}", "  ".join(f"{x:6g}" for x in row))


def new_rng(seed=1):
    return random.Random(seed)


def random_matrix(rows, columns, rng, size=1.0):
    return [[rng.gauss(0, size) for _ in range(columns)] for _ in range(rows)]
