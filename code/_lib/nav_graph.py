"""Supplied for the lesson 9-rag/hnsw-1-the-graph: notes on a map, and a graph with one layer to walk on.

300 invented notes. A note is a number and a place. On the page a place has two numbers, so that you can draw it.
make_notes(dim=16) gives longer ones. The notes arrive one after the other, and note 0 is where every search starts.

    places, tests = make_notes()       {note: place} for 300 notes, and 40 places to ask at
    graph = build(places)              the finished graph: graph.places, graph.links {note: [notes]}, graph.start
    distance(a, b)                     squared distance. The order is the same as with the real one
    greedy(graph, place)               the simple walk. Returns (note, notes compared, the path)
    search(graph, place, ef)           the walk with a list. Returns (up to ef notes, nearest first; notes compared)
    add(graph, note, place)            look for the 3 nearest, link both ways
    exact(graph, place, k)             the true k nearest, by comparing with every note
    score(graph, tests, ef)            (recall@5, notes compared), average over the test places
    reachable(graph)                   the set of notes that a walk from the start can get to at all

The random numbers can be repeated exactly in JavaScript, so the page's widget has the same notes and links. If you change
this file, change widgets/hnsw-1-the-graph.js too. Standard library only.
"""
from bisect import insort
from heapq import heappop, heappush

TOPICS = [(170, 190), (480, 140), (820, 210), (220, 520), (560, 480), (850, 560), (330, 830), (700, 840)]


def random_numbers(seed):
    while True:
        seed = seed * 48271 % 2147483647
        yield seed / 2147483647


def make_notes(count=300, dim=2, seed=7, tests=40):
    r = random_numbers(seed)
    topics = TOPICS if dim == 2 else [[next(r) * 1000 for _ in range(dim)] for _ in range(8)]

    def place():
        topic = topics[int(next(r) * 8)]
        return tuple(int(x + (next(r) + next(r) + next(r) - 1.5) * 120) for x in topic)
    return {n: place() for n in range(count)}, [place() for _ in range(tests)]


class Graph:
    def __init__(self):
        self.places, self.links, self.start = {}, {}, None


def distance(a, b):
    return sum((x - y) ** 2 for x, y in zip(a, b))


def greedy(graph, place):
    here, path, seen = graph.start, [graph.start], {graph.start}
    while True:
        near = min(graph.links[here], key=lambda n: distance(place, graph.places[n]), default=here)
        seen |= set(graph.links[here])
        if distance(place, graph.places[near]) >= distance(place, graph.places[here]):
            return here, len(seen), path
        here = near
        path.append(here)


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


def nearest_links(graph, place, notes, most):
    """The simple rule: of these notes, the nearest ones."""
    return sorted(notes, key=lambda n: (distance(place, graph.places[n]), n))[:most]


def spread_links(graph, place, notes, most):
    """The rule of the HNSW paper: nearest first, but skip a note that is nearer to one we chose than to `place`."""
    chosen = []
    for n in nearest_links(graph, place, notes, len(notes)):
        d = distance(place, graph.places[n])
        if len(chosen) < most and all(d < distance(graph.places[c], graph.places[n]) for c in chosen):
            chosen.append(n)
    return chosen


def add(graph, note, place, M=3, ef=20, most=None, choose=nearest_links):
    """Link a new note, both ways, to M notes. With `most`, a note that has more links than that keeps `most` of them."""
    near = search(graph, place, ef)[0] if graph.places else []
    graph.places[note] = place
    graph.links[note] = choose(graph, place, near, M)
    if graph.start is None:
        graph.start = note
    for other in graph.links[note]:
        graph.links[other].append(note)
        if most and len(graph.links[other]) > most:
            graph.links[other] = choose(graph, graph.places[other], graph.links[other], most)


def build(places, add=add, **options):
    graph = Graph()
    for note, place in places.items():
        add(graph, note, place, **options)
    return graph


def exact(graph, place, k=5):
    return nearest_links(graph, place, graph.places, k)


def score(graph, tests, ef=10, search=search):
    right = compared = 0
    for place in tests:
        found, cost = search(graph, place, ef)
        right += len(set(found[:5]) & set(exact(graph, place)))
        compared += cost
    return round(right / (5 * len(tests)), 3), round(compared / len(tests), 1)


def reachable(graph):
    seen, todo = {graph.start}, [graph.start]
    while todo:
        for n in graph.links[todo.pop()]:
            if n not in seen:
                seen.add(n)
                todo.append(n)
    return seen
