"""A meter that counts what attention costs, for the lesson "Why full attention is expensive".

    meter = Meter()
    meter.dot([1, 2], [3, 4])                  # 11, and meter.multiplications is now 2
    whole_table(Q, K, V, meter)                # one head that builds the whole table, then hides the future
    meter.peak                                 # the most table cells that were held at the same time

It counts multiplications in the attention step. It ignores additions, softmax and the division by the root.
Standard library only. In a cell, load attention.py first.
"""
import math
from operator import mul

try:
    softmax, new_rng, random_matrix                     # already there when a cell loads attention.py first
except NameError:
    from attention import new_rng, random_matrix, softmax


class Meter:
    def __init__(self):
        self.multiplications = 0
        self.held = 0
        self.peak = 0

    def dot(self, a, b):
        if len(a) != len(b):
            raise ValueError(f"A dot product needs two lists of the same length. These have {len(a)} and {len(b)} numbers.")
        self.multiplications += len(a)
        return sum(map(mul, a, b))

    def hold(self, cells):
        """These table cells now take up memory."""
        self.held += cells
        self.peak = max(self.peak, self.held)

    def drop(self, cells):
        """These table cells are free again."""
        self.held -= cells


def project(X, WQ, WK, WV, meter):
    """Queries, keys and values: every row through three matrices."""
    return [[[meter.dot(weights, x) for weights in W] for x in X] for W in (WQ, WK, WV)]


def whole_table(Q, K, V, meter):
    """One head as in the self-attention lesson: all scores first, then hide the future, then shares, then mix."""
    root, n = math.sqrt(len(Q[0])), len(Q)
    scores = [[meter.dot(q, k) / root for k in K] for q in Q]
    meter.hold(n * n)
    shares = [softmax([s if j <= t else -math.inf for j, s in enumerate(row)]) for t, row in enumerate(scores)]
    out = [[meter.dot(row, column) for column in zip(*V)] for row in shares]
    meter.drop(n * n)
    return out


def random_text(n, width, seed=1):
    """n rows of random numbers. The bill depends on the sizes, not on what the text says."""
    return random_matrix(n, width, new_rng(seed))
