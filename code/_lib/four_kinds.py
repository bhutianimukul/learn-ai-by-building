"""160 made-up accounts of an API, and k-means with everything you need to doubt its answer.

Used by the lesson "Clustering". The widget widgets/clustering.js holds a JavaScript copy of this file: change both
together. Standard library only.

An account is (calls per day, share of its calls made at night). We planted four kinds, so we can check what k-means finds.
Real data has no such list.

    ACCOUNTS, KINDS            the rows, and the planted kind (0 to 3) of each
    standardise(rows)          every column with average 0 and typical distance 1
    distance2(a, b)            the squared distance
    assign(rows, centres)      the number of the nearest centre, for every row
    kmeans(rows, k, seed)      (centres, labels, inertia) after one run from k random rows
    best_of(rows, k, starts)   the run with the lowest inertia
    inertia(rows, centres, labels)   the sum of squared distances to the own centre
    silhouette(rows, labels)   between -1 and 1: how much nearer the own cluster is than the next one
    matched(labels, kinds)     how many rows sit in a cluster where their own kind is the most common
    noise(seed)                160 rows with no groups at all, spread evenly over a square
"""
import math
from collections import Counter

# centre of calls, centre of night share, how many
PLANTED = [(210, 0.16, 60), (260, 0.72, 30), (690, 0.24, 45), (760, 0.82, 25)]


def dice(seed):
    """roll = dice(1), then roll() gives a number between 0 and 1. Easy to copy into another language."""
    state = [seed * 7919 + 1]

    def roll():
        state[0] = state[0] * 16807 % 2147483647
        return state[0] / 2147483647
    return roll


def make_accounts(seed=5):
    roll, rows, kinds = dice(seed), [], []
    for kind, (calls, night, count) in enumerate(PLANTED):
        for _ in range(count):
            a = calls + (roll() + roll() + roll() - 1.5) * 190
            b = night + (roll() + roll() + roll() - 1.5) * 0.2
            rows.append((math.floor(a), math.floor(100 * min(1, max(0, b))) / 100))
            kinds.append(kind)
    return rows, kinds


ACCOUNTS, KINDS = make_accounts()


def noise(seed=1, count=160):
    roll = dice(seed)
    return [(roll(), roll()) for _ in range(count)]


def standardise(rows):
    columns = []
    for column in zip(*rows):
        average = sum(column) / len(column)
        typical = math.sqrt(sum((v - average) ** 2 for v in column) / len(column))
        columns.append([(v - average) / typical for v in column])
    return list(zip(*columns))


def distance2(a, b):
    return sum((x - y) ** 2 for x, y in zip(a, b))


def assign(rows, centres):
    return [min(range(len(centres)), key=lambda c: distance2(row, centres[c])) for row in rows]


def centre_of(rows):
    return tuple(sum(column) / len(rows) for column in zip(*rows))


def inertia(rows, centres, labels):
    return sum(distance2(row, centres[label]) for row, label in zip(rows, labels))


def pick_rows(rows, k, seed):
    """k different rows, at random."""
    roll, left = dice(seed), list(rows)
    return [left.pop(int(roll() * len(left))) for _ in range(k)]


def kmeans(rows, k, seed=1, start=None):
    centres = list(start or pick_rows(rows, k, seed))
    labels = None
    while True:
        new = assign(rows, centres)
        if new == labels:
            return centres, labels, inertia(rows, centres, labels)
        labels = new
        for c in range(k):
            mine = [row for row, label in zip(rows, labels) if label == c]
            if mine:
                centres[c] = centre_of(mine)


def best_of(rows, k, starts=10):
    return min((kmeans(rows, k, seed) for seed in range(1, starts + 1)), key=lambda run: run[2])


def silhouette(rows, labels):
    groups = {}
    for row, label in zip(rows, labels):
        groups.setdefault(label, []).append(row)
    total = 0.0
    for row, label in zip(rows, labels):
        if len(groups[label]) == 1:
            continue
        near = {c: sum(math.sqrt(distance2(row, other)) for other in group) for c, group in groups.items()}
        own = near[label] / (len(groups[label]) - 1)
        other = min(near[c] / len(groups[c]) for c in groups if c != label)
        total += (other - own) / max(own, other)
    return total / len(rows)


def matched(labels, kinds):
    return sum(Counter(kind for label, kind in zip(labels, kinds) if label == c).most_common(1)[0][1] for c in set(labels))
