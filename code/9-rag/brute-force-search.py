"""Exact nearest-neighbour search in NumPy: the best k without a full sort, timed, computed for more rows, and in blocks.

    python code/9-rag/brute-force-search.py                         times 1,000, 10,000 and 100,000 rows
    python code/9-rag/brute-force-search.py --sizes 1000 1000000    any sizes. A million rows of 384 numbers are 1.5 GB, and
                                                                    several times that while they are made

Needs NumPy. The rows are random numbers. Times belong to the machine that runs this, so nothing is asserted about them.
"""
import heapq
import sys
from math import ceil
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from full_scan import ASK, SMALL, clock, recall, rows


# Step 1: the best k, without sorting everything
def top_k(scores, k):
    k = min(k, len(scores))
    some = np.argpartition(-scores, k - 1)[:k]
    return some[np.argsort(-scores[some])]


# Step 2: the bill
def bill(n, d, bytes_each=4):
    multiplications = n * d
    return multiplications, multiplications * bytes_each / 1e9


# Step 3: measure small, compute large
def computed_ms(n, measured):
    largest = max(measured)
    return measured[largest] * n / largest


# Step 4: more rows than memory
def search_blocks(blocks, q, k):
    ids, best, start = np.array([], dtype=int), np.array([]), 0
    for block in blocks:
        scores = block @ q
        here = top_k(scores, k)
        ids = np.concatenate([ids, here + start])
        best = np.concatenate([best, scores[here]])
        keep = top_k(best, k)
        ids, best = ids[keep], best[keep]
        start += len(block)
    return ids


# Experiment 1: every server returns only its own best few
def ask_servers(servers, q, each, k=10):
    numbers, scores = [], []
    for held in servers:
        s = SMALL[held] @ q
        best = top_k(s, each)
        numbers.append(held[best])
        scores.append(s[best])
    numbers, scores = np.concatenate(numbers), np.concatenate(scores)
    return numbers[top_k(scores, k)]


# Go deeper
def cores(n, d, per_second, gb_per_s, busy=0.6):
    return ceil(n * d * 4 / 1e9 / gb_per_s * per_second / busy)


def scan(scores, k):
    best, changes = [], 0
    for i, s in enumerate(scores):
        if len(best) < k:
            heapq.heappush(best, (s, i))
            changes += 1
        elif s > best[0][0]:
            heapq.heapreplace(best, (s, i))
            changes += 1
    return [i for s, i in sorted(best, reverse=True)], changes


def expected_changes(n, k):
    return sum(min(1, k / i) for i in range(1, n + 1))


def main(sizes):
    for q in ASK:
        scores = SMALL @ q
        assert top_k(scores, 10).tolist() == np.argsort(-scores)[:10].tolist()
        assert search_blocks([SMALL[:300], SMALL[300:1500], SMALL[1500:]], q, 10).tolist() == top_k(scores, 10).tolist()
    print("top_k and search_blocks agree with a full sort on", len(ASK), "questions")
    assert top_k(SMALL @ ASK[0], 1).tolist() == [354]
    assert bill(1_000_000, 384) == (384_000_000, 1.536)

    by_topic = [np.array([i for i in range(2000) if i % 8 // 2 == s]) for s in range(4)]
    spread = [np.array([i for i in range(2000) if i // 8 % 4 == s]) for s in range(4)]
    found = {}
    for name, servers in (("a topic on one server", by_topic), ("topics spread out", spread)):
        for each in (3, 5, 10):
            found[name, each] = round(sum(recall(ask_servers(servers, q, each), top_k(SMALL @ q, 10)) for q in ASK) / len(ASK), 3)
            print(f"{name:22} each sends {each:>2}: {found[name, each]:.3f}")
    assert list(found.values()) == [0.402, 0.604, 1.0, 0.886, 0.998, 1.0]

    runs = [scan((SMALL @ q).tolist(), 10) for q in ASK]
    changes = sum(c for _, c in runs) / len(runs)
    print("changes of the list:", changes, " expected:", round(expected_changes(2_000, 10), 1), " for a million rows:", round(expected_changes(1_000_000, 10), 1))
    assert changes == 61.06 and round(expected_changes(2_000, 10), 1) == 62.5 and round(expected_changes(1_000_000, 10), 1) == 124.6
    assert (cores(1_000_000, 384, 5, 3.4), cores(10_000_000, 384, 5, 3.4), cores(1_000_000, 384, 50, 3.4)) == (4, 38, 38)

    D, q = rows(2_000), rows(1, seed=99)[0]
    assert D.dtype == np.float32 and (D @ q).dtype == np.float32 and (D @ q.astype(np.float64)).dtype == np.float64

    every, measured = rows(max(sizes)), {}
    print("\nrows of 384 numbers, one search on THIS machine:")
    for n in sorted(sizes):
        part = every[:n]
        measured[n] = clock(lambda: top_k(part @ q, 10))
        print(f"  {n:>9,}: {measured[n]:8.2f} ms   measured")
    if max(sizes) < 1_000_000:
        print(f"  {1_000_000:>9,}: {computed_ms(1_000_000, measured):8.2f} ms   COMPUTED from the largest size")


if __name__ == "__main__":
    args = sys.argv[1:]
    main([int(a) for a in args[1:]] if args[:1] == ["--sizes"] else [1_000, 10_000, 100_000])
