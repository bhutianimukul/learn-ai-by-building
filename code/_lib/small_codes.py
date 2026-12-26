"""Supplied, working version of what the lesson 9-rag/product-quantization builds, and the made-up vectors it runs on.

Plain Python, no NumPy, so that every step can be read. FAISS is not used or needed.

    codebooks = train(VECTORS[:300], pieces=8)          # 8 lists of 16 centroids
    codes = [encode(v, codebooks) for v in VECTORS]     # 8 small whole numbers per vector
    search(query, codes, codebooks, k=10)               # positions of the 10 nearest, by table lookup

VECTORS    500 vectors of 32 numbers, length 1. Invented: 25 groups, 10 hidden directions, noise. No text behind them.
QUERIES    20 more from the same source
TRUTH      for each query, the positions of its 10 nearest vectors, by exact distance
All distances are squared. Squaring keeps the order, so the nearest stays the nearest.
"""
import math
import random

DIM, CENTROIDS = 32, 16                       # 16 centroids: a code number fits in 4 bits


def unit(v):
    size = math.sqrt(sum(x * x for x in v))
    return [x / size for x in v]


def make_vectors(count, seed=7, groups=25, hidden=10):
    """[(group, vector)]. A few hidden directions make the 32 numbers depend on each other, as in real embeddings."""
    r = random.Random(seed)
    g = r.gauss
    mix = [[g(0, 1) for _ in range(hidden)] for _ in range(DIM)]
    middles = [[g(0, 1) for _ in range(hidden)] for _ in range(groups)]
    rows = []
    for _ in range(count):
        group = r.randrange(groups)
        z = [m + g(0, 0.6) for m in middles[group]]
        rows.append((group, unit([sum(a * b for a, b in zip(line, z)) + g(0, 0.6) for line in mix])))
    return rows


def distance2(a, b):
    return sum([(x - y) * (x - y) for x, y in zip(a, b)])


def nearest(piece, centroids):
    """The position of the centroid closest to this piece."""
    distances = [math.dist(piece, c) for c in centroids]        # not squared, same order, and much faster here
    return distances.index(min(distances))


def kmeans(points, k=CENTROIDS, rounds=5, seed=0):
    """k centroids: start from k of the points, then move each centroid to the middle of the points nearest to it."""
    centroids = [list(p) for p in random.Random(seed).sample(points, k)]
    for _ in range(rounds):
        near = [[] for _ in centroids]
        for p in points:
            near[nearest(p, centroids)].append(p)
        centroids = [[sum(column) / len(column) for column in zip(*group)] if group else old
                     for group, old in zip(near, centroids)]
    return centroids


def split(v, pieces):
    size = len(v) // pieces
    return [v[i:i + size] for i in range(0, len(v), size)]


def train(vectors, pieces, k=CENTROIDS, rounds=5):
    """One codebook per piece: k-means on that piece of every training vector."""
    cut = [split(v, pieces) for v in vectors]
    return [kmeans([row[j] for row in cut], k, rounds, seed=j) for j in range(pieces)]


def encode(v, codebooks):
    return [nearest(piece, book) for piece, book in zip(split(v, len(codebooks)), codebooks)]


def decode(code, codebooks):
    return [x for number, book in zip(code, codebooks) for x in book[number]]


def make_table(query, codebooks):
    return [[distance2(piece, c) for c in book] for piece, book in zip(split(query, len(codebooks)), codebooks)]


def look_up(code, table):
    return sum([row[number] for row, number in zip(table, code)])


def best(distances, k=10):
    """Positions of the k smallest. Equal distances: the lower position first."""
    return sorted(range(len(distances)), key=lambda i: (distances[i], i))[:k]


def search(query, codes, codebooks, k=10):
    table = make_table(query, codebooks)
    return best([look_up(code, table) for code in codes], k)


def exact(query, vectors, k=10):
    return best([distance2(query, v) for v in vectors], k)


def recall(truth, found):
    """The share of the true neighbours that were found, over all queries."""
    return sum(len(set(t) & set(f)) for t, f in zip(truth, found)) / sum(len(t) for t in truth)


def bytes_per_code(pieces, k=CENTROIDS):
    return pieces * math.log2(k) / 8


_rows = make_vectors(520)
GROUPS = [group for group, _ in _rows[:500]]
VECTORS, QUERIES = [v for _, v in _rows[:500]], [v for _, v in _rows[500:]]
TRUTH = [exact(q, VECTORS) for q in QUERIES]
