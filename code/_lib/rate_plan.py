"""A day of made-up traffic, a small network that learns its curve, and a training loop that asks for its rate every step.

Used by the lesson "Learning-rate schedules". The widget widgets/learning-rate-schedules.js holds a JavaScript copy of this
file: change both together. Standard library only.

A row is (time, load): the time of day from -1 (midnight) to 1 (the next midnight), and how busy the service was, with
noise. The true curve is known, because we made it: true_load(time).

A net is a list of 4 lists: w (one weight per hidden neuron), b (its bias), v (its output weight) and [c] (the output bias).

train(schedule) calls schedule(step) before every step and uses the answer as the learning rate.
"""
import math

HIDDEN = 24
STEPS = 2000
BATCH = 4


def dice(seed):
    """roll = dice(1), then roll() gives a number between 0 and 1. Easy to copy into another language."""
    state = [seed * 7919 + 1]

    def roll():
        state[0] = state[0] * 16807 % 2147483647
        return state[0] / 2147483647
    return roll


def bell(roll):
    """A bell-shaped random number around 0. About two thirds lie between -1 and 1."""
    return math.sqrt(-2 * math.log(roll())) * math.cos(2 * math.pi * roll())


def true_load(t):
    """Two busy times a day, the second one higher."""
    return math.sin(2 * math.pi * t) + 0.5 * t


def make_day(n=200, seed=3, noise=0.4):
    roll = dice(seed)
    rows = []
    for _ in range(n):
        t = 2 * roll() - 1
        rows.append((t, true_load(t) + noise * bell(roll)))
    return rows


DAY = make_day()
CLOCK = [i / 50 - 1 for i in range(101)]             # 101 times of day, to compare with the true curve


def new_net(seed=1):
    roll = dice(seed + 50)
    for _ in range(3):
        roll()
    return [[3 * bell(roll) for _ in range(HIDDEN)], [2 * bell(roll) for _ in range(HIDDEN)],
            [bell(roll) / math.sqrt(HIDDEN) for _ in range(HIDDEN)], [0.0]]


def guess(net, t):
    w, b, v, c = net
    return sum(vj * math.tanh(wj * t + bj) for wj, bj, vj in zip(w, b, v)) + c[0]


def loss(net, rows):
    """The mean squared error."""
    return sum((guess(net, t) - y) ** 2 for t, y in rows) / len(rows)


def off(net):
    """The mean squared distance to the TRUE curve, without noise. Only possible because we made the data."""
    return loss(net, [(t, true_load(t)) for t in CLOCK])


def slopes(net, rows):
    """The slope of the loss for every number of the net, in the same shape. One pass over the rows."""
    w, b, v, c = net
    gw, gb, gv, gc = [0.0] * HIDDEN, [0.0] * HIDDEN, [0.0] * HIDDEN, 0.0
    for t, y in rows:
        h = [math.tanh(wj * t + bj) for wj, bj in zip(w, b)]
        e = 2 * (sum(vj * hj for vj, hj in zip(v, h)) + c[0] - y) / len(rows)
        gc += e
        for j, hj in enumerate(h):
            gv[j] += e * hj
            m = e * v[j] * (1 - hj * hj)
            gb[j] += m
            gw[j] += m * t
    return [gw, gb, gv, [gc]]


def train(schedule, steps=STEPS, seed=1, batch=BATCH, watch=None, rows=None):
    """Trains a new network with one small random batch per step. watch(step, net, rate, batch loss) is optional.

    Stops early and returns the net as it is when a number gets larger than 1,000,000.
    """
    rows = DAY if rows is None else rows
    net, roll = new_net(seed), dice(seed + 900)
    for step in range(steps):
        part = [rows[int(roll() * len(rows))] for _ in range(batch)]
        rate = schedule(step)
        if watch:
            watch(step, net, rate, loss(net, part))
        net = [[n - rate * g for n, g in zip(ns, gs)] for ns, gs in zip(net, slopes(net, part))]
        if max(abs(n) for ns in net for n in ns) > 1e6:
            break
    return net
