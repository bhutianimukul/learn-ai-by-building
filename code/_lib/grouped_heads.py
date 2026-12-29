"""Heads that share keys and values, for the lesson "Grouped-query attention".

    WQ_WHO, WQ_HOW                                   # two questions for the four words of attention.py
    attend(Q, K, V)                                  # one query head. K and V hold all rows, Q the last ones
    grouped_forward(gpt, tokens, cache, pick)        # the small GPT, with as many KV heads as its W_K has room for
    cache_numbers(cache)                             # how many numbers the cache holds
    questions, keys = trained_pair()                 # two heads that learned a small task, each with its own W_K
    task_loss(questions, keys)                       # 0.04

pick(h, heads, kv_heads) says which KV head the query head h uses.
Standard library only. In a cell, load attention.py and small_gpt.py first.
"""
import math
import random
from operator import mul

try:
    WQ, softmax                                         # already there when a cell loads the two files first
    HEADS, WIDTH, norm, times
except NameError:
    from attention import WQ, softmax
    from small_gpt import HEADS, WIDTH, norm, times

SIZE = WIDTH // HEADS                                   # numbers in one query, key or value of the small GPT: 8
WQ_WHO = WQ                                             # "a living thing?"
WQ_HOW = [[0, 0, 0], [0, 2, 0]]                         # "a description?"


def cut(table, size):
    """Cut every row into pieces of `size` numbers. Returns one table per head."""
    return [[row[at:at + size] for row in table] for at in range(0, len(table[0]), size)]


def attend(Q, K, V):
    """One query head. K and V hold every row so far, Q belongs to the last len(Q) of them. No word sees a later one."""
    past, root, out = len(K) - len(Q), math.sqrt(len(Q[0])), []
    for i, q in enumerate(Q):
        seen = past + i + 1
        shares = softmax([sum(map(mul, q, k)) / root for k in K[:seen]])
        out.append([sum(map(mul, shares, column)) for column in zip(*V[:seen])])
    return out


def empty_cache(gpt):
    """One store per KV head of each layer. The number of rows in W_K says how many there are."""
    return [[{"K": [], "V": []} for _ in range(len(layer["WK"]) // SIZE)] for layer in gpt["layers"]]


def cache_numbers(cache):
    return sum(len(row) for layer in cache for store in layer for table in store.values() for row in table)


def grouped_forward(gpt, tokens, cache, pick):
    """One pass of the small GPT over the new tokens. Like forward() in small_gpt.py, but KV heads may be shared."""
    start = len(cache[0][0]["K"])
    X = [[a + b for a, b in zip(gpt["letters"][t], gpt["positions"][start + i])] for i, t in enumerate(tokens)]
    for layer, stores in zip(gpt["layers"], cache):
        rows = [norm(x) for x in X]
        Qs, Ks, Vs = (cut([times(layer[w], r) for r in rows], SIZE) for w in ("WQ", "WK", "WV"))
        for store, K, V in zip(stores, Ks, Vs):         # every key and value is stored once, whoever uses it
            store["K"] += K
            store["V"] += V
        outs = []
        for h, Q in enumerate(Qs):
            store = stores[pick(h, len(Qs), len(stores))]
            outs.append(attend(Q, store["K"], store["V"]))
        for i, x in enumerate(X):
            joined = [v for out in outs for v in out[i]]
            x = [a + b for a, b in zip(x, times(layer["WO"], joined))]
            hidden = [v if v > 0 else 0.0 for v in times(layer["up"], norm(x))]
            X[i] = [a + b for a, b in zip(x, times(layer["down"], hidden))]
    return times(gpt["out"], norm(X[-1]))


# ---------- a task that needs two heads, from the lesson "Multiple heads": the last word should receive [4, 4] ----------

_the, _tired, _cat, _slept = [0, 0, 0], [0, 0, 2], [2, 1, 0], [0, 1, 0]
_TEXTS = [[_the, _tired, _cat, _slept], [_tired, _the, _cat, _slept], [_cat, _tired, _the, _slept]]


def task_loss(questions, keys):
    """Average squared distance from [4, 4]. questions: one W_Q per query head. keys: one W_K per KV head."""
    total, per = 0, len(questions) // len(keys)
    for text in _TEXTS:
        got = [0, 0]                                    # [the thing, the description], added over the heads
        for h, wq in enumerate(questions):
            q = times(wq, text[-1])
            shares = softmax([sum(map(mul, q, times(keys[h // per], x))) for x in text])
            got[0] += sum(s * 2 * x[0] for s, x in zip(shares, text))
            got[1] += sum(s * 2 * x[2] for s, x in zip(shares, text))
        total += (got[0] - 4) ** 2 + (got[1] - 4) ** 2
    return total / len(_TEXTS)


def task_train(questions, keys, steps, rate=0.03, eps=1e-4):
    """Nudge every weight, go downhill. Returns new matrices and leaves the old ones alone."""
    questions, keys = ([[row[:] for row in M] for M in group] for group in (questions, keys))
    cells = [(row, j) for M in questions + keys for row in M for j in range(len(row))]
    for _ in range(steps):
        base, slopes = task_loss(questions, keys), []
        for row, j in cells:
            row[j] += eps
            slopes.append((task_loss(questions, keys) - base) / eps)
            row[j] -= eps
        for (row, j), slope in zip(cells, slopes):
            row[j] -= rate * slope
    return questions, keys


def small_matrix(rng):
    return [[rng.gauss(0, 0.3) for _ in range(3)] for _ in range(2)]


def trained_pair(seed=1):
    """Two query heads with a W_K each, trained for 60 steps."""
    rng, questions, keys = random.Random(seed), [], []
    for _ in range(2):
        questions.append(small_matrix(rng))
        keys.append(small_matrix(rng))
    return task_train(questions, keys, 60)
