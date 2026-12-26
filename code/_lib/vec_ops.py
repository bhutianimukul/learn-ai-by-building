"""Supplied, working version of what the lesson 1-neural-networks/vectors-and-dot-products builds: vectors as plain lists.

The four words and all their numbers are invented by hand, to be checked by hand. No model made them.
Standard library only.

    dot([4, 3], [2, 4])        # 20
    shadow([2, 4], [4, 3])     # 4.0, how far [2, 4] reaches along the direction of [4, 3]
"""
import math
import random

NAMES = ["names a thing", "is alive", "describes"]          # what the three positions mean, in this toy only
WORDS = ["the", "tired", "cat", "slept"]
QUERY = [2, 1, -1]                                          # what "slept" looks for: a living thing, not a description
KEYS = [[0, 0, 0], [0, 0, 2], [2, 1, 0], [0, 1, 0]]         # what each word offers, in the order of WORDS
VALUES = [[0, 0], [0, 3], [4, 0], [0, 2]]                   # what each word hands over: [animal, state]


def dot(a, b):
    return sum(x * y for x, y in zip(a, b, strict=True))


def length(a):
    return math.sqrt(dot(a, a))


def cosine(a, b):
    return dot(a, b) / (length(a) * length(b))


def shadow(b, a):
    """How far b reaches along the direction of a. Negative when it points the other way."""
    return dot(a, b) / length(a)


def softmax(scores):
    """Scores in, positive shares that add up to 1 out. A lesson of its own builds it."""
    top = max(scores)
    powers = [math.exp(s - top) for s in scores]
    return [p / sum(powers) for p in powers]


def weighted_sum(weights, vectors):
    total = [0] * len(vectors[0])
    for w, v in zip(weights, vectors, strict=True):
        total = [t + w * x for t, x in zip(total, v, strict=True)]
    return total


def random_vector(d, rng):
    """d random numbers around 0, with a typical size of 1."""
    return [rng.gauss(0, 1) for _ in range(d)]


def new_rng(seed=1):
    return random.Random(seed)
