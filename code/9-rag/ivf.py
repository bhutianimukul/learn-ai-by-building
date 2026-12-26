"""An IVF index from nothing: k-means cells, one list per cell, and a search that opens only the nearest ones.

    python code/9-rag/ivf.py        (a few seconds)

1,000 invented notes with two numbers each (code/_lib/near_cells.py), then the same with 16 numbers, then a recording:
384 real embeddings of 384 numbers and 60 questions, from recordings/context-embeddings.out.json. The recording holds 96
passages in four versions each, so it is a small and unusual set. No FAISS, no database. Standard library only.
"""
import json
import sys
from heapq import nsmallest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "code" / "_lib"))
from near_cells import NOTES, TESTS, build, dist, exact, first_month, make_notes, score


# Step 1: which cell, and what is in it?
def nearest_cell(place, centres):
    return min(range(len(centres)), key=lambda c: dist(place, centres[c]))


def fill(notes, centres):
    lists = [[] for _ in centres]
    for i, place in enumerate(notes):
        lists[nearest_cell(place, centres)].append(i)
    return lists


# Step 2: k-means
def average(places):
    return tuple(sum(axis) / len(axis) for axis in zip(*places))


def kmeans(notes, nlist, rounds=10):
    centres = [notes[i * len(notes) // nlist] for i in range(nlist)]
    for _ in range(rounds):
        groups = [[] for _ in centres]
        for place in notes:
            groups[nearest_cell(place, centres)].append(place)
        centres = [average(group) if group else old for group, old in zip(groups, centres)]
    return centres


# Step 3: open only the nearest cells
def search(index, question, nprobe, k=10):
    notes, centres, lists = index
    cells = nsmallest(nprobe, range(len(centres)), key=lambda c: dist(question, centres[c]))
    candidates = [i for c in cells for i in lists[c]]
    best = nsmallest(k, ((dist(question, notes[i]), i) for i in candidates))
    return [i for _, i in best], len(centres) + len(candidates)


# Step 4: what does each cell buy?
def measure(index, nprobe, questions):
    found = distances = 0
    for question in questions:
        got, work = search(index, question, nprobe)
        found += len(set(exact(index[0], question)) & set(got))
        distances += work
    return found / (10 * len(questions)), distances / len(questions)


# Go deeper
def fewest_probes(index, target):
    for nprobe in range(1, len(index[1]) + 1):
        recall, distances = score(index, nprobe)
        if recall >= target:
            return nprobe, round(recall, 3), round(distances, 1)


def imbalance(lists):
    total = sum(len(notes) for notes in lists)
    return len(lists) * sum(len(notes) ** 2 for notes in lists) / total ** 2


def expected_distances(lists):
    return len(lists) + sum(len(notes) for notes in lists) / len(lists) * imbalance(lists)


def short(pair):
    return round(pair[0], 3), round(pair[1], 1)


def main():
    assert kmeans([(1,), (2,), (9,), (10,)], 2, rounds=3) == [(1.5,), (9.5,)]
    centres = kmeans(NOTES, 32)
    index = (NOTES, centres, fill(NOTES, centres))
    lengths = [len(notes) for notes in index[2]]
    print("32 cells, lists from", min(lengths), "to", max(lengths))
    assert (min(lengths), max(lengths)) == (13, 54)

    question, truth = (396, 308), exact(NOTES, (396, 308))
    one = [(len(set(search(index, question, p)[0]) & set(truth)), search(index, question, p)[1]) for p in (1, 2, 3)]
    print("the question of the page:", one)
    assert one == [(5, 85), (7, 127), (10, 179)]

    table = {p: short(measure(index, p, TESTS)) for p in (1, 2, 3, 4, 8, 32)}
    print("\nnprobe: (recall@10, distances)")
    for nprobe, row in table.items():
        print(f"  {nprobe:>2}: {row}")
    assert table == {1: (0.778, 66.9), 2: (0.944, 101.1), 3: (0.992, 135.4), 4: (0.999, 169.3), 8: (1.0, 304.0), 32: (1.0, 1032.0)}

    many = build(NOTES, 128)
    print("\n128 cells:", {p: short(score(many, p)) for p in (1, 4)})
    assert short(score(many, 1)) == (0.546, 136.1) and short(score(many, 4)) == (0.971, 159.8)

    early = build(NOTES, 32, train_on=first_month(NOTES))
    print("trained on the first", len(first_month(NOTES)), "notes:", {p: short(score(early, p)) for p in (1, 4)}, "longest list", max(map(len, early[2])))
    assert len(first_month(NOTES)) == 168 and max(map(len, early[2])) == 390
    assert short(score(early, 1)) == (0.851, 272.9) and short(score(early, 4)) == (0.994, 413.5)
    for name, lists, bend, cost in (("all", index[2], 1.11, 66.7), ("early", early[2], 6.79, 244.1)):
        print(f"  {name}: imbalance {imbalance(lists):.2f}, expected distances {expected_distances(lists):.1f}")
        assert round(imbalance(lists), 2) == bend and round(expected_distances(lists), 1) == cost

    cheapest = {nlist: fewest_probes(build(NOTES, nlist), 0.95) for nlist in (8, 16, 32, 64, 128)}
    print("\nfewest probes for a recall of 0.95:", cheapest)
    assert [row[2] for row in cheapest.values()] == [265.6, 147.4, 135.4, 115.6, 159.8]

    notes, tests = make_notes(dim=16)
    longer = build(notes, 32)
    print("\n16 numbers per note:", {p: short(score(longer, p, tests=tests)) for p in (1, 2, 4, 8)}, "imbalance", round(imbalance(longer[2]), 2))
    assert short(score(longer, 1, tests=tests)) == (0.556, 90.3) and short(score(longer, 4, tests=tests)) == (0.942, 183.1)

    vectors = list(json.loads((ROOT / "recordings" / "context-embeddings.out.json").read_text(encoding="utf-8"))["vectors"].values())
    questions, rows = [tuple(v) for v in vectors[:60]], [tuple(v) for v in vectors[60:]]
    real = build(rows, 20)
    found = {p: short(score(real, p, tests=questions)) for p in (1, 2, 4, 8, 20)}
    print(f"\nrecording: {len(rows)} embeddings of {len(rows[0])} numbers, 20 cells:", found)
    assert [found[p] for p in (1, 2, 4, 8)] == [(0.558, 40.3), (0.763, 64.4), (0.872, 107.0), (0.963, 188.8)]


if __name__ == "__main__":
    main()
