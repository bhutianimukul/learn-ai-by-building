"""A small network and a made-up build log, with two places where a brake can be fitted.

Used by the lesson "Dropout and weight decay". The widget widgets/regularisation-and-dropout.js holds a JavaScript copy
of this file: change both together. The log and the network are the ones of the lesson "Overfitting, and
train/validation/test splits", so that the results can be compared. Standard library only.

A row is (signals, label): twelve numbers about a build, and 1 if the build failed. The true rule uses the first two
signals only. 20% of the labels are flipped. The other ten signals mean nothing.

A net is a dictionary: W, one list of weights per hidden neuron; B, one bias per hidden neuron; v, one output weight per
hidden neuron; c, the output bias.

train() leaves the two brakes to its caller:
  update(w, slope, rate, decay) -> the new value of one weight     (biases always use decay 0)
  dropout(values, p, roll)      -> the hidden values with some of them set to 0. roll() gives a number between 0 and 1
"""
import math
from operator import mul

SIGNALS = 12
HIDDEN = 16


def randoms(seed):
    """Numbers between 0 and 1 from a small generator that is easy to copy into another language."""
    state = seed * 7919 + 1
    while True:
        state = state * 16807 % 2147483647
        yield state / 2147483647


def dice(seed):
    """The same numbers from a function: roll = dice(1), then roll(), roll(), ..."""
    return randoms(seed).__next__


def normals(seed):
    """Bell-shaped random numbers around 0. About two thirds lie between -1 and 1."""
    r = randoms(seed)
    for _ in range(3):
        next(r)
    while True:
        a, b = next(r), next(r)
        yield math.sqrt(-2 * math.log(a)) * math.cos(2 * math.pi * b)


def shuffled(items, seed):
    items, r = list(items), randoms(seed + 300)
    for i in range(len(items) - 1, 0, -1):
        j = int(next(r) * (i + 1))
        items[i], items[j] = items[j], items[i]
    return items


def make_builds(n=300, seed=12, flaky=0.2):
    signal, coin, rows = normals(seed), randoms(seed + 500), []
    for _ in range(n):
        x = [next(signal) for _ in range(SIGNALS)]
        failed = int(x[0] + x[1] > 0)
        rows.append((x, 1 - failed if next(coin) < flaky else failed))
    return rows


def split3(rows, seed=1):
    rows = shuffled(rows, seed)
    third = len(rows) // 3
    return rows[:third], rows[third:2 * third], rows[2 * third:3 * third]


TRAIN, VAL, TEST = split3(sorted(make_builds(), key=lambda row: row[1]))


def new_net(seed=1, hidden=HIDDEN):
    g = normals(seed + 90)
    return {"W": [[next(g) / math.sqrt(SIGNALS) for _ in range(SIGNALS)] for _ in range(hidden)], "B": [0.0] * hidden,
            "v": [next(g) / math.sqrt(hidden) for _ in range(hidden)], "c": 0.0}


def hidden_values(net, x):
    return [math.tanh(sum(map(mul, w, x)) + b) for w, b in zip(net["W"], net["B"])]


def answer(net, h):
    """The probability that the build failed, from the hidden values."""
    z = sum(map(mul, net["v"], h)) + net["c"]
    return 1 / (1 + math.exp(-max(-30.0, min(30.0, z))))


def surprise(p, label):
    return -math.log(p if label else 1 - p)


def loss(net, rows, thin=None):
    """Cross-entropy. thin, if given, is applied to the hidden values first."""
    total = 0.0
    for x, label in rows:
        h = hidden_values(net, x)
        total += surprise(answer(net, thin(h) if thin else h), label)
    return total / len(rows)


def accuracy(net, rows):
    return sum((answer(net, hidden_values(net, x)) > 0.5) == bool(label) for x, label in rows) / len(rows)


def plain_update(w, slope, rate, decay):
    return w - rate * (slope + decay * w)


def plain_dropout(values, p, roll):
    return [0.0 if roll() < p else v / (1 - p) for v in values]


def train(decay=0.0, p=0.0, epochs=100, update=plain_update, dropout=plain_dropout, rows=None, seed=1, rate=0.2, batch=20,
          watch=None):
    """Trains a new network and returns it. watch(epoch, net), if given, is called before the start and after every epoch."""
    rows = TRAIN if rows is None else rows
    net, roll = new_net(seed), dice(seed + 700)
    if watch:
        watch(0, net)
    for epoch in range(1, epochs + 1):
        for start in range(0, len(rows), batch):
            part = rows[start:start + batch]
            gW = [[0.0] * SIGNALS for _ in net["v"]]
            gB, gv, gc = [0.0] * len(gW), [0.0] * len(gW), 0.0
            for x, label in part:
                full = hidden_values(net, x)
                h = dropout(full, p, roll) if p else full
                e = (answer(net, h) - label) / len(part)              # slope of the loss for the output score
                gc += e
                for j, hj in enumerate(h):
                    if hj == 0.0:                                     # switched off: no part in the answer, so no slope
                        continue
                    gv[j] += e * hj
                    m = e * net["v"][j] * (hj / full[j]) * (1 - full[j] * full[j])
                    gB[j] += m
                    gW[j] = [g + m * xi for g, xi in zip(gW[j], x)]
            net = {"W": [[update(w, g, rate, decay) for w, g in zip(ws, gs)] for ws, gs in zip(net["W"], gW)],
                   "B": [update(b, g, rate, 0.0) for b, g in zip(net["B"], gB)],
                   "v": [update(w, g, rate, decay) for w, g in zip(net["v"], gv)],
                   "c": update(net["c"], gc, rate, 0.0)}
        if watch:
            watch(epoch, net)
    return net


def weight_size(net):
    """The typical size of a weight: the root of the average square. Biases are left out."""
    weights = [w for ws in net["W"] for w in ws] + net["v"]
    return math.sqrt(sum(w * w for w in weights) / len(weights))
