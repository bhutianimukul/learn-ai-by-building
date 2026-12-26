"""HNSW with all its layers: levels by chance, the way down, inserting, and recall against cost.

    python code/9-rag/hnsw-2-layers-and-recall.py        (about 30 seconds)

Invented notes in eight groups, with 2 or 16 numbers each (code/_lib/layered_index.py). No model, no library.
The random numbers are always the same. Costs are counts of compared notes. The one time that is printed belongs to the
machine you run it on. Standard library only.
"""
import sys
from collections import Counter
from math import log
from pathlib import Path
from time import perf_counter

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import layered_index as lib
from layered_index import build, connect, exact, make_notes, score, spread_links, walk


# Step 1: chance decides how high a note stands
def level_of(draw, M):
    return int(-log(draw) / log(M))


# Step 2: one short walk on each upper layer, then the careful one at the bottom
def search(index, place, ef=10):
    here, compared = index.start, 0
    for layer in range(len(index.layers) - 1, 0, -1):
        found, cost = walk(index, layer, here, place, 1)
        here = found[0]
        compared += cost
    found, cost = walk(index, 0, here, place, ef)
    return found, compared + cost


# Step 3: go down as a search does. From the note's own level on, link it
def add(index, note, place, level):
    index.places[note] = place
    here, top = index.start, len(index.layers) - 1
    for layer in range(top, -1, -1):
        if layer > level:
            here = walk(index, layer, here, place, 1)[0][0]
        else:
            near = walk(index, layer, here, place, index.ef_build)[0]
            here = near[0]
            connect(index, layer, note, spread_links(index, place, near, index.M))
    for _ in range(top, level):
        index.layers.append({note: []})
        index.start = note


# Step 4: the cheapest setting that is good enough
def cheapest(rows, target):
    good = [row for row in rows if row[1] >= target]
    return min(good, key=lambda row: row[2]) if good else None


# Go deeper: memory, and the smallest list for a target
def index_bytes(vectors, dim, M):
    return vectors * (dim * 4 + 2 * M * 4)


def smallest_ef(index, tests, target, k=5, most=400):
    low, high = k, most
    if score(index, tests, high)[0] < target:
        return None
    while low < high:
        middle = (low + high) // 2
        if score(index, tests, middle)[0] >= target:
            high = middle
        else:
            low = middle + 1
    return low


def sizes(index):
    return [len(layer) for layer in index.layers]


def one_layer(draw, M):
    return 0


if __name__ == "__main__":
    places, tests, draws = make_notes(400)
    index = build(places, draws)
    mine = build(places, draws, level_of=level_of, add=add)
    assert mine.layers == index.layers and mine.start == index.start == 52
    print("the map: layers, bottom first", sizes(index), " recall and compared", score(index, tests, 10, search))
    assert sizes(index) == [400, 44, 4] and score(index, tests, 10, search) == (1.0, 44.1)
    assert [level_of(d, 8) for d in draws[:6]] == [1, 0, 0, 0, 0, 1]

    print("\n16 numbers per note, 400 notes, ef_build 40\n M  links   " + "".join(f"  list {ef:3}      " for ef in (5, 10, 20, 40)))
    places, tests, draws = make_notes(400, dim=16)
    rows, table = [], {}
    for M in (4, 8, 16):
        index = build(places, draws, M=M)
        table[M] = [score(index, tests, ef, search) for ef in (5, 10, 20, 40)]
        rows += [((M, ef), *s) for ef, s in zip((5, 10, 20, 40), table[M])]
        links = sum(len(l) for layer in index.layers for l in layer.values())
        print(f"{M:2} {links:6}   " + "   ".join(f"{r:.3f} {c:6.1f}" for r, c in table[M]))
    assert table == {4: [(0.885, 46.3), (0.955, 57.0), (0.995, 68.6), (1.0, 82.3)],
                     8: [(0.95, 55.7), (0.995, 67.8), (1.0, 81.3), (1.0, 100.0)],
                     16: [(0.95, 57.1), (0.995, 69.2), (1.0, 83.5), (1.0, 105.1)]}, table
    print("cheapest with recall 0.95:", cheapest(rows, 0.95), "  0.99:", cheapest(rows, 0.99), "  1.0:", cheapest(rows, 1.0))
    assert cheapest(rows, 0.95)[0] == (8, 5) and cheapest(rows, 0.99)[0] == (8, 10) and cheapest(rows, 1.0)[0] == (8, 20)

    index = build(places, draws)
    for name, run in (("index, list of 10", lambda q: search(index, q)), ("every note", lambda q: exact(index, q))):
        start = perf_counter()
        for q in tests:
            run(q)
        print(f"{name}: {(perf_counter() - start) / 40 * 1000:.2f} ms per question on this machine")

    print("\nExperiment 1: no upper layers, on the map")
    for count in (200, 800, 3200):
        p, t, d = make_notes(count)
        layers, flat = build(p, d), build(p, d, level_of=one_layer)
        pair = score(layers, t), score(flat, t)
        print(f"{count:5} notes {sizes(layers)}: with layers {pair[0]}, one layer {pair[1]}")
        assert pair == {200: ((1.0, 43.1), (1.0, 39.5)), 800: ((1.0, 48.5), (1.0, 62.6)), 3200: ((1.0, 59.9), (1.0, 120.3))}[count]
    print("  the same with 16 numbers per note, three sets of notes")
    for count in (800, 3200):
        for seed in (7, 1, 2):
            p, t, d = make_notes(count, 16, seed)
            pair = score(build(p, d), t), score(build(p, d, level_of=one_layer), t)
            print(f"{count:5} notes, set {seed}: with layers {pair[0]}, one layer {pair[1]}")
            assert pair == {(800, 7): ((0.965, 84.6), (0.99, 90.4)), (800, 1): ((0.975, 84.2), (0.98, 100.2)), (800, 2): ((0.955, 85.9), (0.955, 95.4)),
                            (3200, 7): ((0.895, 128.7), (0.85, 144.6)), (3200, 1): ((0.895, 126.6), (0.6, 138.2)), (3200, 2): ((0.91, 121.5), (0.545, 154.4))}[count, seed]

    print("\nExperiment 2: M = 4, built with a list of 4 or of 40, recall and compared for search lists of 10, 40 and 160")
    ends = []
    for seed in (7, 1, 2, 3, 4):
        p, t, d = make_notes(400, 16, seed)
        cheap, good = ([score(build(p, d, 4, ef_build), t, ef) for ef in (10, 40, 160)] for ef_build in (4, 40))
        ends.append(cheap[-1][0])
        print(f"set {seed}: {cheap}   {good}")
        assert good[1][0] == 1.0
        if seed == 7:
            assert cheap == [(0.525, 44.1), (0.71, 78.6), (0.725, 160.8)] and good == [(0.955, 57.0), (1.0, 82.3), (1.0, 259.8)]
    assert ends == [0.725, 0.935, 1.0, 0.965, 0.825]

    count, real = [0], lib.distance

    def counted(a, b):
        count[0] += 1
        return real(a, b)

    lib.distance, spent = counted, []
    for ef_build in (4, 40):
        count[0] = 0
        build(places, draws, 4, ef_build)
        spent.append(count[0])
    lib.distance = real
    print("distances computed for the cheap and for the good build:", spent)
    assert spent == [17_825, 73_799]

    print("\nmemory:",index_bytes(10_000_000, 1024, 16), index_bytes(10_000_000, 1024, 64), index_bytes(10_000_000, 128, 16))
    assert index_bytes(10_000_000, 1024, 16) == 42_240_000_000 and index_bytes(10_000_000, 1024, 64) == 46_080_000_000

    p, t, d = make_notes(400, 16, tests=120)
    mine, others = t[:40], t[40:]
    ef = smallest_ef(index, mine, 0.99)
    print("smallest list for 0.99:", ef, score(index, mine, ef), " on 80 other questions:", score(index, others, ef), score(index, others, 20))
    assert ef == 10 and score(index, mine, 10)[0] == 0.995 and score(index, others, 10)[0] == 0.983 and score(index, others, 20)[0] == 1.0

    small = build(places, draws, M=4)
    found = {ef: Counter(len(set(small_found[:5]) & set(exact(small, q))) for q in tests for small_found in [search(small, q, ef)[0]]) for ef in (5, 10)}
    print("M = 4, questions by how many of their 5 were found:", found)
    assert found == {5: {5: 22, 4: 13, 3: 5}, 10: {5: 32, 4: 7, 3: 1}}

    print("\nhow steep the pyramid is: 800 notes on the map, M = 8")
    p, t, d = make_notes(800)
    for name, factor in (("one layer", 0), ("1/ln(8)", 1 / log(8)), ("1", 1), ("4", 4)):
        g = build(p, d, level_of=lambda draw, M: int(-log(draw) * factor))
        links = sum(len(l) for layer in g.layers for l in layer.values())
        print(f"{name:10} {len(g.layers):2} layers, {links:6} links, compared {score(g, t)[1]}")
        assert (len(g.layers), links, score(g, t)[1]) == {"one layer": (1, 4780, 62.6), "1/ln(8)": (3, 5237, 48.5), "1": (6, 6829, 61.9), "4": (23, 17440, 137.4)}[name]
