"""Supplied for the lesson "When a simple baseline beats a neural network or an LLM".

    fit_line(rows, values)              least squares: the weights of a line, and a function row -> number
    fit_network(rows, values, ...)      a network with one hidden layer for numbers, trained in plain Python
    words(text)                         the different words of a message
    per_category(messages, n)           the first n messages of every category
    coin_flip(a_only, b_only)           how often luck alone gives a split this uneven, or more so

Standard library only. The data comes from stage_lab.py, tickets.py and digit_lab.py.
"""
import math
import re


def fit_line(rows, values):
    """Solves the least-squares equations directly. The last weight is the constant."""
    X = [list(row) + [1] for row in rows]
    n = len(X[0])
    M = [[sum(r[i] * r[j] for r in X) for j in range(n)] + [sum(r[i] * v for r, v in zip(X, values))] for i in range(n)]
    for i in range(n):
        p = max(range(i, n), key=lambda k: abs(M[k][i]))
        M[i], M[p] = M[p], M[i]
        for k in range(n):
            if k != i:
                f = M[k][i] / M[i][i]
                M[k] = [a - f * b for a, b in zip(M[k], M[i])]
    weights = [M[i][n] / M[i][i] for i in range(n)]
    return weights, lambda row: sum(w * x for w, x in zip(weights, list(row) + [1]))


def fit_network(rows, values, hidden=16, rounds=60, rate=.02, seed=1):
    """Columns are scaled to -1..1 and the values to mean 0 and spread 1. One step per row, and the rate falls."""
    state = [seed * 7919 + 1]

    def roll():
        state[0] = state[0] * 16807 % 2147483647
        return state[0] / 2147483647

    low, high = [min(c) for c in zip(*rows)], [max(c) for c in zip(*rows)]
    mean = sum(values) / len(values)
    spread = math.sqrt(sum((v - mean) ** 2 for v in values) / len(values))

    def scaled(row):
        return [2 * (x - a) / (b - a) - 1 for x, a, b in zip(row, low, high)]

    W = [[2 * roll() - 1 for _ in low] for _ in range(hidden)]
    B, v, c = [0.0] * hidden, [(2 * roll() - 1) / math.sqrt(hidden) for _ in range(hidden)], 0.0
    data = [(scaled(row), (y - mean) / spread) for row, y in zip(rows, values)]
    for k in range(rounds):
        now = rate * (1 - k / rounds)
        for i in range(len(data) - 1, 0, -1):               # a new order in every round
            j = int(roll() * (i + 1))
            data[i], data[j] = data[j], data[i]
        for x, y in data:
            h = [max(0.0, sum(a * b for a, b in zip(w, x)) + b0) for w, b0 in zip(W, B)]
            miss = sum(a * b for a, b in zip(v, h)) + c - y
            c -= now * miss
            for j, hj in enumerate(h):
                if hj:
                    back = now * miss * v[j]
                    v[j] -= now * miss * hj
                    B[j] -= back
                    W[j] = [w - back * a for w, a in zip(W[j], x)]

    def guess(row):
        x = scaled(row)
        return mean + spread * (c + sum(vj * max(0.0, sum(a * b for a, b in zip(w, x)) + b0) for vj, w, b0 in zip(v, W, B)))
    return guess


def words(text):
    """The different words of a message, in lower case."""
    return set(re.findall(r"[a-z']+", text.lower()))


def per_category(messages, n):
    seen, out = {}, []
    for m in messages:
        seen[m["label"]] = seen.get(m["label"], 0) + 1
        if seen[m["label"]] <= n:
            out.append(m)
    return out


def coin_flip(a_only, b_only):
    """a_only items only A got right, b_only only B. If both were equally good, each would be a fair coin flip.

    Returns how often fair coins give a split at least this uneven.
    """
    n, k = a_only + b_only, min(a_only, b_only)
    return min(1.0, 2 * sum(math.comb(n, i) for i in range(k + 1)) / 2 ** n)
