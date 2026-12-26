"""A small network, a made-up build log with flaky labels, and the tools to watch the network memorise it.

Used by the lesson "Overfitting, and train/validation/test splits". The widget widgets/overfitting-and-splits.js holds a
JavaScript copy of this file: change both together. Standard library only.

A row is (signals, label): twelve numbers about a build, and 1 if the build failed. The true rule uses the first two
signals only. Some labels are then flipped, the way a flaky test flips a build. The other ten signals mean nothing.

A net is a dictionary: W, one list of weights per hidden neuron; B, one bias per hidden neuron; v, one output weight per
hidden neuron; c, the output bias. train_epoch CHANGES the net it is given.
"""
import copy
import math
from operator import mul

SIGNALS = 12


def randoms(seed):
    """Numbers between 0 and 1 from a small generator that is easy to copy into another language."""
    state = seed * 7919 + 1
    while True:
        state = state * 16807 % 2147483647
        yield state / 2147483647


def normals(seed):
    """Bell-shaped random numbers around 0. About two thirds lie between -1 and 1."""
    r = randoms(seed)
    for _ in range(3):
        next(r)
    while True:
        a, b = next(r), next(r)
        yield math.sqrt(-2 * math.log(a)) * math.cos(2 * math.pi * b)


def shuffled(items, seed):
    """A new list in a random order that depends only on the seed."""
    items, r = list(items), randoms(seed + 300)
    for i in range(len(items) - 1, 0, -1):
        j = int(next(r) * (i + 1))
        items[i], items[j] = items[j], items[i]
    return items


def make_builds(n, seed=12, flaky=0.2):
    """n made-up builds. flaky is the share of labels that get flipped. At 0.5 the labels are coin flips."""
    signal, coin, rows = normals(seed), randoms(seed + 500), []
    for _ in range(n):
        x = [next(signal) for _ in range(SIGNALS)]
        failed = int(x[0] + x[1] > 0)
        rows.append((x, 1 - failed if next(coin) < flaky else failed))
    return rows


def new_net(hidden, seed=1):
    g = normals(seed + 90)
    return {"W": [[next(g) / math.sqrt(SIGNALS) for _ in range(SIGNALS)] for _ in range(hidden)], "B": [0.0] * hidden,
            "v": [next(g) / math.sqrt(hidden) for _ in range(hidden)], "c": 0.0}


def size_of(net):
    """How many numbers training can change."""
    return len(net["v"]) * (SIGNALS + 2) + 1


def forward(net, x):
    """The hidden values, and the probability that this build failed."""
    h = [math.tanh(sum(map(mul, w, x)) + b) for w, b in zip(net["W"], net["B"])]
    z = sum(map(mul, net["v"], h)) + net["c"]
    return h, 1 / (1 + math.exp(-max(-30.0, min(30.0, z))))


def loss(net, rows):
    """Cross-entropy: the average of -log(probability given to the label that was right)."""
    total = 0.0
    for x, label in rows:
        p = forward(net, x)[1]
        total -= math.log(p if label else 1 - p)
    return total / len(rows)


def accuracy(net, rows):
    return sum((forward(net, x)[1] > 0.5) == bool(label) for x, label in rows) / len(rows)


def train_epoch(net, rows, rate=0.2, batch=20):
    """One pass over the rows, one small step after every batch. Changes net in place."""
    for start in range(0, len(rows), batch):
        part = rows[start:start + batch]
        gW = [[0.0] * SIGNALS for _ in net["v"]]
        gB, gv, gc = [0.0] * len(net["v"]), [0.0] * len(net["v"]), 0.0
        for x, label in part:
            h, p = forward(net, x)
            e = (p - label) / len(part)                    # slope of the loss for the output score
            gc += e
            for j, hj in enumerate(h):
                gv[j] += e * hj
                m = e * net["v"][j] * (1 - hj * hj)        # slope for hidden score j
                gB[j] += m
                gW[j] = [g + m * xi for g, xi in zip(gW[j], x)]
        net["c"] -= rate * gc
        net["v"] = [v - rate * g for v, g in zip(net["v"], gv)]
        net["B"] = [b - rate * g for b, g in zip(net["B"], gB)]
        net["W"] = [[w - rate * g for w, g in zip(ws, gs)] for ws, gs in zip(net["W"], gW)]


def split3(rows, seed=1):
    """Shuffle once, then cut into three equal piles: train, validation, test."""
    rows = shuffled(rows, seed)
    third = len(rows) // 3
    return rows[:third], rows[third:2 * third], rows[2 * third:3 * third]


def keep_best(net, train, val, epochs=60, patience=15):
    """Train, and return (the net from the epoch with the lowest validation loss, that epoch, that loss)."""
    best, best_epoch, best_loss = copy.deepcopy(net), 0, loss(net, val)
    for epoch in range(1, epochs + 1):
        train_epoch(net, train)
        now = loss(net, val)
        if now < best_loss:
            best, best_epoch, best_loss = copy.deepcopy(net), epoch, now
        elif epoch - best_epoch >= patience:
            break
    return best, best_epoch, best_loss


# The log of the lesson: 300 builds, written with all the passed builds first.
LOG = sorted(make_builds(300), key=lambda row: row[1])


def retried_builds(builds=100, retries=3, seed=5):
    """Every build appears `retries` times: nearly the same signals, the same label. Rows are (signals, label, build id)."""
    g, rows = normals(seed + 40), []
    for number, (x, label) in enumerate(make_builds(builds, seed)):
        rows += [([xi + 0.05 * next(g) for xi in x], label, number) for _ in range(retries)]
    return rows
