"""Supplied for the lesson 9-rag/hnsw-2-layers-and-recall: a small HNSW index, with all its layers.

Invented notes in eight groups. make_notes(400) gives places with two numbers (a map), make_notes(400, dim=16) longer ones.
Each note also has one random number between 0 and 1 (its draw), which decides on how many layers it stands.

    places, tests, draws = make_notes(400)
    index = build(places, draws, M=8, ef_build=40)
    index.places  {note: place}       index.layers  [{note: [notes]}, ...], the bottom first
    index.start   the note where every search begins, on the top layer
    level_of(draw, M)                 the highest layer of a note
    walk(index, layer, start, place, ef)    the graph search on ONE layer. Returns (up to ef notes, nearest first; notes compared)
    search(index, place, ef)          down through the layers, then the walk at the bottom. Returns the same two things
    spread_links(index, place, notes, most)   of these notes, the ones worth a link: near, and in different directions
    connect(index, layer, note, links)      store the links of a new note, and the links back. Full notes keep their best
    add(index, note, place, level)    put a note on its layers
    exact(index, place, k)            the true k nearest, by comparing with every note
    score(index, tests, ef)           (recall@5, notes compared), average over the test places

Both random sequences can be repeated exactly in JavaScript, so the page's widget has the same index. If you change this
file, change widgets/hnsw-2-layers-and-recall.js too. Standard library only.
"""
from bisect import insort
from heapq import heappop, heappush
from math import log

TOPICS = [(170, 190), (480, 140), (820, 210), (220, 520), (560, 480), (850, 560), (330, 830), (700, 840)]


def random_numbers(seed):
    while True:
        seed = seed * 48271 % 2147483647
        yield seed / 2147483647


def make_notes(count=400, dim=2, seed=7, tests=40):
    r, coins = random_numbers(seed), random_numbers(seed + 1000)
    topics = TOPICS if dim == 2 else [[next(r) * 1000 for _ in range(dim)] for _ in range(8)]

    def place():
        topic = topics[int(next(r) * 8)]
        return tuple(int(x + (next(r) + next(r) + next(r) - 1.5) * 200) for x in topic)
    return {n: place() for n in range(count)}, [place() for _ in range(tests)], [next(coins) for _ in range(count)]


class Index:
    def __init__(self, M=8, ef_build=40):
        self.M, self.ef_build = M, ef_build
        self.places, self.layers, self.start = {}, [], None


def distance(a, b):
    return sum((x - y) ** 2 for x, y in zip(a, b))        # squared: the order is the same


def level_of(draw, M):
    return int(-log(draw) / log(M))


def walk(index, layer, start, place, ef):
    links = index.layers[layer]
    first = (distance(place, index.places[start]), start)
    seen, todo, best = {start}, [first], [first]
    while todo:
        far, here = heappop(todo)
        if len(best) == ef and far > best[-1][0]:
            break
        for n in links[here]:
            if n not in seen:
                seen.add(n)
                d = distance(place, index.places[n])
                if len(best) < ef or d < best[-1][0]:
                    heappush(todo, (d, n))
                    insort(best, (d, n))
                    del best[ef:]
    return [n for _, n in best], len(seen)


def search(index, place, ef=10):
    here, compared = index.start, 0
    for layer in range(len(index.layers) - 1, 0, -1):
        found, cost = walk(index, layer, here, place, 1)
        here, compared = found[0], compared + cost
    found, cost = walk(index, 0, here, place, ef)
    return found, compared + cost


def spread_links(index, place, notes, most):
    chosen = []
    for d, n in sorted((distance(place, index.places[n]), n) for n in notes):
        if len(chosen) < most and all(d < distance(index.places[c], index.places[n]) for c in chosen):
            chosen.append(n)
    return chosen


def connect(index, layer, note, links):
    layer_links, room = index.layers[layer], index.M if layer else 2 * index.M
    layer_links[note] = links
    for other in links:
        layer_links[other].append(note)
        if len(layer_links[other]) > room:
            layer_links[other] = spread_links(index, index.places[other], layer_links[other], room)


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


def build(places, draws, M=8, ef_build=40, level_of=level_of, add=add):
    index = Index(M, ef_build)
    for (note, place), draw in zip(places.items(), draws):
        add(index, note, place, level_of(draw, M))
    return index


def exact(index, place, k=5):
    return [n for _, n in sorted((distance(place, p), n) for n, p in index.places.items())[:k]]


def score(index, tests, ef=10, search=search):
    right = compared = 0
    for place in tests:
        found, cost = search(index, place, ef)
        right += len(set(found[:5]) & set(exact(index, place)))
        compared += cost
    return round(right / (5 * len(tests)), 3), round(compared / len(tests), 1)
