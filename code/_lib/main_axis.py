"""Supplied data and small functions for the lesson "Classical ML 7: dimensionality reduction".

Everything here is made up: five small machines, and a fleet of 60 with five numbers each.
Standard library only.
"""
import math

POINTS = [[54, 32], [46, 28], [49, 32], [51, 28], [50, 30]]      # five machines: CPU %, memory in GB
COLUMNS = ["requests/s", "CPU %", "network MB/s", "memory %", "open files"]
ODD = 17                                                          # this machine's CPU is 12 points too high


def dice(seed):
    """A small random number generator, so that every reader gets the same rows."""
    state = [seed]

    def roll():
        state[0] = state[0] * 16807 % 2147483647
        return state[0] / 2147483647
    return roll


def bell(roll):
    """One random number from the bell curve: average 0, spread 1."""
    return math.sqrt(-2 * math.log(roll())) * math.cos(2 * math.pi * roll())


def make_fleet(count=60, seed=2024, odd=ODD):
    """Two hidden causes, load and leak, and five numbers that follow them, each with some noise."""
    roll, rows = dice(seed), []
    for i in range(count):
        load, leak = bell(roll), bell(roll)
        noise = [bell(roll) for _ in range(5)]
        rows.append([round(500 + 150 * load + 25 * noise[0]),
                     round(45 + 10 * load + 2 * noise[1] + (12 if i == odd else 0), 1),
                     round(20 + 5 * load + 1 * noise[2], 1),
                     round(60 + 8 * leak + 1.5 * noise[3], 1),
                     round(900 + 120 * leak + 25 * noise[4])])
    return rows


FLEET = make_fleet()


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def unit(v):
    size = math.sqrt(dot(v, v))
    return [x / size for x in v]


def averages(rows):
    return [sum(column) / len(rows) for column in zip(*rows)]


def centre(rows):
    middle = averages(rows)
    return [[x - m for x, m in zip(row, middle)] for row in rows]


def standardise(rows):
    """Every column to average 0 and variance 1."""
    rows = centre(rows)
    spreads = [math.sqrt(sum(x * x for x in column) / len(rows)) for column in zip(*rows)]
    return [[x / s for x, s in zip(row, spreads)] for row in rows]


def covariance(centred):
    """How each pair of columns moves together. The variances are on the diagonal."""
    columns = list(zip(*centred))
    return [[dot(a, b) / len(centred) for b in columns] for a in columns]


def times(table, v):
    return [dot(row, v) for row in table]


def top_direction(table, steps=200):
    """Power iteration: multiply by the table, cut back to length 1, repeat."""
    v = unit([1.0 + 0.1 * i for i in range(len(table))])
    for _ in range(steps):
        v = unit(times(table, v))
    return v, dot(v, times(table, v))          # the direction, and the variance along it


def take_out(table, v, size):
    """The table without the spread along v."""
    return [[c - size * a * b for c, b in zip(row, v)] for row, a in zip(table, v)]


def components(table, k):
    """The first k directions, best first, each with its variance."""
    found = []
    for _ in range(k):
        v, size = top_direction(table)
        found.append((v, size))
        table = take_out(table, v, size)
    return found


def shadows(row, directions):
    return [dot(row, v) for v in directions]


def rebuild(scores, directions):
    return [sum(s * v[i] for s, v in zip(scores, directions)) for i in range(len(directions[0]))]


def show(v, digits=2):
    return [round(x, digits) + 0.0 for x in v]
