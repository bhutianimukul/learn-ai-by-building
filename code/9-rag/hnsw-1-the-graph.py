"""A graph you can walk: greedy search, a list that forgives, and links that are made on arrival.

    python code/9-rag/hnsw-1-the-graph.py        (about 5 seconds)

300 invented notes with two numbers each, and a graph with one layer (code/_lib/nav_graph.py). No model, no library.
The random numbers are always the same. Every cost is a count of compared notes. Standard library only.
"""
import sys
from bisect import insort
from heapq import heappop, heappush
from math import sqrt
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from nav_graph import Graph, build, distance, exact, make_notes, nearest_links, reachable, score, spread_links


# Step 1: always step to the linked note that is nearest to the question
def greedy(graph, place):
    here, path, seen = graph.start, [graph.start], {graph.start}
    while len(path) < 100:
        near = min(graph.links[here], key=lambda n: distance(place, graph.places[n]))
        seen |= set(graph.links[here])
        if distance(place, graph.places[near]) >= distance(place, graph.places[here]):
            return here, len(seen), path
        here = near
        path.append(here)
    raise RuntimeError("100 steps and no end. The walk needs a reason to stop.")


# Step 2: keep a list of the best ef notes, and go on while one of them has unseen neighbours
def search(graph, place, ef=10):
    first = (distance(place, graph.places[graph.start]), graph.start)
    seen, todo, best = {graph.start}, [first], [first]
    while todo:
        far, here = heappop(todo)
        if len(best) == ef and far > best[-1][0]:
            break
        for n in graph.links[here]:
            if n not in seen:
                seen.add(n)
                d = distance(place, graph.places[n])
                if len(best) < ef or d < best[-1][0]:
                    heappush(todo, (d, n))
                    insort(best, (d, n))
                    del best[ef:]
    return [n for _, n in best], len(seen)


# Step 3: a new note is a search, and M links in both directions
def add(graph, note, place, M=3, ef=20):
    near = search(graph, place, ef)[0] if graph.places else []
    graph.places[note] = place
    graph.links[note] = near[:M]
    for other in graph.links[note]:
        graph.links[other].append(note)
    if graph.start is None:
        graph.start = note


# Experiment 2: the new note knows the old ones, and nobody knows the new one
def add_one_way(graph, note, place, M=3, ef=20):
    near = search(graph, place, ef)[0] if graph.places else []
    graph.places[note] = place
    graph.links[note] = near[:M]
    if graph.start is None:
        graph.start = note


# Go deeper: can each note be found at its own place?
def not_found(graph, ef=10):
    return [n for n, place in graph.places.items() if search(graph, place, ef)[0][0] != n]


if __name__ == "__main__":
    places, tests = make_notes()
    graph = build(places)
    assert build(places, add=add).links == graph.links

    walks = [greedy(graph, q) for q in tests]
    right = sum(w[0] == exact(graph, q, 1)[0] for w, q in zip(walks, tests))
    compared = sum(w[1] for w in walks) / 40
    steps = sum(len(w[2]) - 1 for w in walks) / 40
    print(f"greedy: the nearest note for {right} of 40 questions, {compared:.0f} compared, {steps:.1f} steps")
    assert (right, compared, steps) == (33, 37.15, 2.8)
    stuck = tests[6]
    print("stuck: ", stuck, greedy(graph, stuck), "the nearest is", exact(graph, stuck, 1), " with a list of 10:", search(graph, stuck)[0][:3])
    assert stuck == (652, 497) and greedy(graph, stuck) == (214, 48, [0, 3, 5, 214]) and exact(graph, stuck, 1) == [145]
    assert search(graph, stuck)[0][0] == 145

    print("\nlist (ef)  recall@5  compared")
    table = {ef: score(graph, tests, ef, search) for ef in (5, 10, 20, 40, 300)}
    for ef, (recall, cost) in table.items():
        print(f"{ef:9} {recall:9.3f} {cost:9.1f}")
    assert table == {5: (0.905, 41.6), 10: (0.92, 45.7), 20: (1.0, 56.9), 40: (1.0, 72.5), 300: (1.0, 300.0)}

    print("\nlinks per new note:", {M: score(build(places, M=M), tests, 10) for M in (1, 2, 3, 5, 8)})
    assert score(build(places, M=1), tests, 10) == (0.75, 28.9) and score(build(places, M=8), tests, 10) == (1.0, 75.6)
    counts = sorted(len(l) for l in graph.links.values())
    print("links in all:", sum(counts), " fewest:", counts[0], " most:", counts[-1])
    assert (sum(counts), counts[0], counts[-1]) == (1788, 3, 22)

    assert [max(map(len, build(places, M=M).links.values())) for M in (1, 3, 8)] == [9, 22, 46]
    print("not found at their own place, lists of 10, 20 and 40:", [len(not_found(graph, ef)) for ef in (10, 20, 40)])
    assert [len(not_found(graph, ef)) for ef in (10, 20, 40)] == [12, 8, 0]
    assert len(not_found(build(places, most=6), 40)) == 165

    print("\nExperiment 1: at most 6 links, the nearest ones stay")
    for name, rule in (("nearest", nearest_links), ("spread", spread_links)):
        for seed in (7, 1, 2, 3, 4):
            p, t = make_notes(seed=seed)
            g = build(p, most=6, choose=rule)
            print(f"{name:8} set {seed}: reachable {len(reachable(g)):3} of 300, not found {len(not_found(g)):3}, links {sum(map(len, g.links.values()))},", [score(g, t, ef) for ef in (5, 10, 80)])
            if seed == 7:
                assert (len(reachable(g)), len(not_found(g)), score(g, t, 10), score(g, t, 80)[0]) == (
                    (135, 165, (0.435, 38.5), 0.44) if name == "nearest" else (300, 0, (1.0, 44.8), 1.0))
            assert (len(reachable(g)) <= 170) == (name == "nearest")

    one_way = build(places, add=add_one_way)
    print("\nExperiment 2: links in one direction. Reachable:", len(reachable(one_way)), " score:", score(one_way, tests))
    assert len(reachable(one_way)) == 1 and score(one_way, tests) == (0.01, 1.0)

    print("\narrived     mean length of its own links    links it has now")
    ages = []
    for first, last in ((1, 20), (20, 60), (60, 150), (150, 300)):
        own = [sqrt(distance(places[n], places[o])) for n in range(first, last) for o in graph.links[n] if o < n]
        ages.append((round(sum(own) / len(own)), round(sum(len(graph.links[n]) for n in range(first, last)) / (last - first), 1)))
        print(f"{first:3} to {last - 1:3} {ages[-1][0]:20} {ages[-1][1]:26}")
    assert ages == [(281, 14.2), (82, 9.4), (51, 6.2), (35, 3.8)], ages

    sorted_places = {n: places[n] for n in sorted(places, key=lambda n: places[n])}
    in_order = build(sorted_places)
    hops = sum(len(greedy(in_order, q)[2]) - 1 for q in tests) / 40
    print("\narrival from left to right:", score(in_order, tests, 10), score(in_order, tests, 20), f"{hops:.2f} steps instead of {steps}")
    assert score(in_order, tests, 20) == (0.93, 59.1) and round(hops, 2) == 9.05

    print("\nnotes   compared, list of 20   recall@5   most links")
    for count in (100, 300, 1000, 3000):
        p, t = make_notes(count)
        g = build(p)
        recall, cost = score(g, t, 20)
        print(f"{count:5} {cost:15} {recall:16} {max(map(len, g.links.values())):10}")
        assert (cost, recall) == {100: (42.7, 1.0), 300: (56.9, 1.0), 1000: (75.0, 0.975), 3000: (85.8, 0.98)}[count]
