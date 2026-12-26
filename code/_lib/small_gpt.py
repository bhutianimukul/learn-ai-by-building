"""A small GPT in plain lists that can keep the keys and values of what it has read.

    gpt = make_gpt()                                    # random weights: it was never trained and writes nonsense
    scores = forward(gpt, encode("the cat"))            # one score per letter, for the letter that comes next
    cache = new_cache(gpt)
    forward(gpt, encode("the cat"), cache)              # reads 7 letters and keeps their keys and values
    forward(gpt, encode(" "), cache)                    # reads 1 letter more

Two layers, four heads, 32 numbers per letter, normalisation before each part, learned-style positions: the shape of
GPT-2, much smaller. An untrained model does the same work per token as a trained one.
Used by the lessons "Prefill and decode" and "The KV cache". Standard library only. In a cell, load attention.py first.
"""
import math
from operator import mul

try:
    softmax, new_rng, random_matrix                     # already there when a cell loads attention.py first
except NameError:
    from attention import new_rng, random_matrix, softmax

LETTERS = " abcdefghijklmnopqrstuvwxyz.,?!'"            # 32 tokens
WIDTH, HEADS, LAYERS, LONGEST = 32, 4, 2, 512


def encode(text):
    return [LETTERS.index(c) for c in text]


def decode(tokens):
    return "".join(LETTERS[t] for t in tokens)


def times(W, row):
    """One row through a weight matrix of shape (out, in)."""
    return [sum(map(mul, weights, row)) for weights in W]


def norm(row):
    mean = sum(row) / len(row)
    spread = math.sqrt(sum((v - mean) ** 2 for v in row) / len(row) + 1e-5)
    return [(v - mean) / spread for v in row]


def make_gpt(seed=1):
    rng = new_rng(seed)
    size = 1 / math.sqrt(WIDTH)
    table = lambda out, into: random_matrix(out, into, rng, size)
    return {
        "letters": random_matrix(len(LETTERS), WIDTH, rng),
        "positions": random_matrix(LONGEST, WIDTH, rng, 0.5),
        "layers": [{"WQ": table(WIDTH, WIDTH), "WK": table(WIDTH, WIDTH), "WV": table(WIDTH, WIDTH), "WO": table(WIDTH, WIDTH),
                    "up": table(4 * WIDTH, WIDTH), "down": table(WIDTH, 4 * WIDTH)} for _ in range(LAYERS)],
        "out": table(len(LETTERS), WIDTH),
    }


def new_cache(gpt):
    """An empty store of keys and values for every head of every layer."""
    return [[{"K": [], "V": []} for _ in range(HEADS)] for _ in gpt["layers"]]


def cache_length(cache):
    return len(cache[0][0]["K"])


def head_with_cache(Q, K, V, store):
    """One head. Q, K and V belong to the new tokens only. store holds the older keys and values and takes the new ones."""
    past = len(store["K"])
    store["K"] += K
    store["V"] += V
    root, out = math.sqrt(len(Q[0])), []
    for i, q in enumerate(Q):
        seen = past + i + 1                              # everything stored, and the new tokens up to this one
        shares = softmax([sum(map(mul, q, k)) / root for k in store["K"][:seen]])
        out.append([sum(map(mul, shares, column)) for column in zip(*store["V"][:seen])])
    return out


def forward(gpt, tokens, cache=None, head=head_with_cache):
    """One pass over `tokens`. Returns the scores for the token after the last one.

    With a cache, `tokens` are only the new ones, and they continue what the cache holds. Without, they are the whole text.
    """
    if not tokens:
        raise ValueError("Nothing to read. A pass needs at least one token, or there are no scores.")
    cache = new_cache(gpt) if cache is None else cache
    start = cache_length(cache)
    if start + len(tokens) > LONGEST:
        raise ValueError(f"{start + len(tokens)} tokens, and this model has positions for {LONGEST}.")
    X = [[a + b for a, b in zip(gpt["letters"][t], gpt["positions"][start + i])] for i, t in enumerate(tokens)]
    size = WIDTH // HEADS
    for layer, stores in zip(gpt["layers"], cache):
        rows = [norm(x) for x in X]
        Q, K, V = ([times(layer[w], r) for r in rows] for w in ("WQ", "WK", "WV"))
        outs = [head(*([row[h * size:(h + 1) * size] for row in M] for M in (Q, K, V)), stores[h]) for h in range(HEADS)]
        for i, x in enumerate(X):
            joined = [v for out in outs for v in out[i]]
            X[i] = x = [a + b for a, b in zip(x, times(layer["WO"], joined))]
            hidden = [v if v > 0 else 0.0 for v in times(layer["up"], norm(x))]
            X[i] = [a + b for a, b in zip(x, times(layer["down"], hidden))]
    return times(gpt["out"], norm(X[-1]))


def best(scores):
    """The token with the highest score."""
    return max(range(len(scores)), key=scores.__getitem__)
