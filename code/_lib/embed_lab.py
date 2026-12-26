"""Supplied, working versions of what the lesson 9-rag/choosing-an-embedding-model builds.

Load handbook, handbook_long, agentic_search, pieces and three_models first. Standard library only.

    ranking(model, q)                      piece ids, best first, for one question of pieces.py
    places(model, questions)               the place of the first right piece, one number per question
    mrr(places)                            the mean of 1 / place
    better_worse(old, new)                 how many questions the new model places better, and how many worse
    coin_chance(better, worse)             how often a fair coin splits at least this unevenly, two-sided
    cut(vector, size)                      the first `size` numbers, scaled back to length 1

A model is a name from three_models.MODELS. Options of ranking and places:
    size=64            keep only the first 64 numbers of every vector
    bare="question"    the question was embedded without the model's prefix. bare="both": the pieces too
"""
import math
from operator import mul


def dot(a, b):
    return sum(map(mul, a, b))


def cut(vector, size):
    short = vector[:size]
    length = math.sqrt(dot(short, short))
    return [x / length for x in short]


_CACHE = {}


def vectors(model, what, size=None):
    """{id: vector}. what is "pieces", "questions", "bare pieces" or "bare questions"."""
    key = (model, what, size)
    if key not in _CACHE:
        full = unpack(model, what)
        _CACHE[key] = {i: cut(v, size) for i, v in full.items()} if size else full
    return _CACHE[key]


def scores(model, q, size=None, bare=None):
    question = vectors(model, "bare questions" if bare else "questions", size)[q["id"]]
    store = vectors(model, "bare pieces" if bare == "both" else "pieces", size)
    return {i: dot(question, v) for i, v in store.items()}


def ranking(model, q, size=None, bare=None):
    found = scores(model, q, size, bare)
    return sorted(found, key=lambda i: (-found[i], i))


def places(model, questions, size=None, bare=None):
    return [place(ranking(model, q, size, bare), q) for q in questions]


def mrr(places):
    return sum(1 / p for p in places) / len(places)


def within(places, k):
    return sum(p <= k for p in places)


def better_worse(old, new):
    return sum(n < o for o, n in zip(old, new)), sum(n > o for o, n in zip(old, new))


def coin_chance(better, worse):
    n = better + worse                                  # ties say nothing, so they are left out
    if n == 0:
        return 1.0
    tail = sum(math.comb(n, i) for i in range(max(better, worse), n + 1)) / 2 ** n
    return min(1.0, 2 * tail)


def storage_gb(vectors_stored, size, bytes_per_number=4):
    return vectors_stored * size * bytes_per_number / 1e9


def embedding_cost(tokens, price_per_million):
    return tokens / 1e6 * price_per_million
