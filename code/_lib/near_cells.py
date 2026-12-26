"""Supplied for the lesson 9-rag/ivf: 1,000 invented notes on a map, k-means cells, and a search that opens only a few cells.

A note is a number and a place. On the page a place has two numbers, so that you can draw it. make_notes(dim=16) makes
longer ones. The notes sit around eight topics, and some topics have more notes than others.

    NOTES, TESTS                      1,000 places, and 100 test questions from the same topics
    exact(notes, question, k)         the true k nearest, by comparing with every note
    nearest_cell(place, centres)      the number of the nearest centre
    kmeans(notes, nlist)              nlist centres, after 10 rounds
    fill(notes, centres)              one list of note numbers per cell
    search(index, question, nprobe)   (the 10 nearest found, distances computed). index is (notes, centres, lists)
    score(index, nprobe, search)      (recall@10, distances computed), average over the 100 test questions
    first_month(notes)                only the notes near the first two topics
    imbalance(lists)                  1.0 when all lists have the same length, more when they do not

The random numbers can be repeated exactly in JavaScript, so the page's widget has the same notes and the same cells. If you
change this file, change widgets/ivf.js too. Standard library only.
"""
from heapq import nsmallest
from math import dist

# x, y, and how often a new note is about this topic
TOPICS = [(170, 190, 1), (420, 130, 1), (190, 520, 1), (450, 420, 3), (300, 800, 1), (650, 680, 3), (820, 260, 2), (840, 820, 1)]
K = 10


def random_numbers(seed):
    while True:
        seed = seed * 48271 % 2147483647
        yield seed / 2147483647


def make_notes(count=1000, tests=100, dim=2, seed=7):
    r = random_numbers(seed)
    bag = [t for t in TOPICS for _ in range(t[2])]

    def place():
        topic = bag[int(next(r) * len(bag))]
        return tuple(int(topic[i % 2] + (next(r) + next(r) + next(r) - 1.5) * 200) for i in range(dim))

    return [place() for _ in range(count)], [place() for _ in range(tests)]


NOTES, TESTS = make_notes()


def exact(notes, question, k=K):
    return [i for _, i in nsmallest(k, ((dist(question, p), i) for i, p in enumerate(notes)))]


def nearest_cell(place, centres):
    return min(range(len(centres)), key=lambda c: dist(place, centres[c]))


def kmeans(notes, nlist, rounds=10):
    centres = [notes[i * len(notes) // nlist] for i in range(nlist)]       # start on notes, evenly picked
    for _ in range(rounds):
        groups = [[] for _ in centres]
        for place in notes:
            groups[nearest_cell(place, centres)].append(place)
        centres = [tuple(sum(axis) / len(group) for axis in zip(*group)) if group else old
                   for group, old in zip(groups, centres)]
    return centres


def fill(notes, centres):
    lists = [[] for _ in centres]
    for i, place in enumerate(notes):
        lists[nearest_cell(place, centres)].append(i)
    return lists


def build(notes, nlist, train_on=None):
    centres = kmeans(train_on or notes, nlist)
    return notes, centres, fill(notes, centres)


def search(index, question, nprobe, k=K):
    notes, centres, lists = index
    cells = nsmallest(nprobe, range(len(centres)), key=lambda c: dist(question, centres[c]))
    candidates = [i for c in cells for i in lists[c]]
    best = nsmallest(k, ((dist(question, notes[i]), i) for i in candidates))
    return [i for _, i in best], len(centres) + len(candidates)


_truth = {}


def score(index, nprobe, search=search, tests=TESTS):
    found = compared = 0
    for question in tests:
        key = (id(index[0]), question)
        if key not in _truth:
            _truth[key] = set(exact(index[0], question))
        got, work = search(index, question, nprobe)
        found += len(_truth[key] & set(got))
        compared += work
    return found / (K * len(tests)), compared / len(tests)


def first_month(notes):
    return [p for p in notes if min(range(len(TOPICS)), key=lambda t: dist(p, TOPICS[t][:2])) < 2]


def imbalance(lists):
    total = sum(len(notes) for notes in lists)
    return len(lists) * sum(len(notes) ** 2 for notes in lists) / total ** 2
