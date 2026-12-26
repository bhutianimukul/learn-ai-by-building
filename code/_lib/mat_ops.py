"""Supplied, working version of what the lesson 1-neural-networks/matrices builds: a matrix as a list of rows.

Every number is invented by hand, to be checked by hand. No model made them.
Standard library only.

    apply(TURN, [3, 1])                    # [-1, 3]
    apply(matmul(TURN, STRETCH), [3, 1])   # [-1, 6], stretch first, then turn
"""
import random

STRETCH = [[2, 0], [0, 1]]          # doubles the first number
TURN = [[0, -1], [1, 0]]            # a quarter turn to the left
W = [[2, 1, -1], [0, 1, 1]]         # a small layer: 3 numbers in, 2 numbers out
B = [0, 10]                         # its bias: one number per output
WORDS = ["the", "tired", "cat", "slept"]
X = [[0, 0, 0], [0, 0, 2], [2, 1, 0], [0, 1, 0]]     # one row per word, in the order of WORDS


def dot(a, b):
    return sum(x * y for x, y in zip(a, b, strict=True))


def shape(M):
    return (len(M), len(M[0]))


def transpose(M):
    """Rows become columns: the number in row i, column j moves to row j, column i."""
    return [list(column) for column in zip(*M, strict=True)]


def apply(M, v):
    return [dot(row, v) for row in M]


def matmul(A, B):
    """The one matrix that does B first and then A."""
    return transpose([apply(A, column) for column in transpose(B)])


def relu(v):
    """Negative numbers become 0. This is the bend that a matrix cannot make."""
    return [max(0, x) for x in v]


def random_matrix(rows, columns, rng):
    """Small whole numbers, so that every result is exact."""
    return [[rng.randint(-2, 2) for _ in range(columns)] for _ in range(rows)]


def new_rng(seed=1):
    return random.Random(seed)
