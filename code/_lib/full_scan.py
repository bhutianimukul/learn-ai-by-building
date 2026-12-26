"""Supplied for the lesson 9-rag/brute-force-search: rows to search, a clock, and a small set with known answers.

Needs NumPy.

    rows(n, d)            n random rows of d numbers, 32 bits each, length 1. For timing only: they mean nothing
    clock(work)           milliseconds for one call of work(), the quickest of three measurements
    SMALL, ASK            2,000 rows of 16 numbers around 8 topics, and 50 questions. Always the same numbers
    top_k(scores, k)      row numbers of the k highest scores, best first
    recall(found, true)   the share of the true ones that was found

Row i of SMALL belongs to topic i % 8.
"""
from time import perf_counter

import numpy as np


def random_numbers(seed):
    while True:
        seed = seed * 48271 % 2147483647
        yield seed / 2147483647


def unit(M):
    return M / np.linalg.norm(M, axis=1, keepdims=True)


def rows(n, d=384, seed=7):
    return unit(np.random.default_rng(seed).standard_normal((n, d), dtype=np.float32))


def small(n=2000, d=16, questions=50, seed=7):
    r = random_numbers(seed)
    topics = [[next(r) - 0.5 for _ in range(d)] for _ in range(8)]

    def near(topic):
        return [c + (next(r) - 0.5) * 1.2 for c in topics[topic]]

    data = [near(i % 8) for i in range(n)]
    asked = [near(int(next(r) * 8)) for _ in range(questions)]
    return unit(np.array(data)), unit(np.array(asked))


SMALL, ASK = small()


def clock(work, at_least=0.04):
    best = float("inf")
    for _ in range(3):
        calls, start = 0, perf_counter()
        while perf_counter() - start < at_least:        # one call may be shorter than the clock can see
            work()
            calls += 1
        best = min(best, (perf_counter() - start) / calls)
    return best * 1000


def top_k(scores, k):
    k = min(k, len(scores))
    some = np.argpartition(-scores, k - 1)[:k]
    return some[np.argsort(-scores[some])]


def recall(found, true):
    return len(set(map(int, found)) & set(map(int, true))) / len(true)
