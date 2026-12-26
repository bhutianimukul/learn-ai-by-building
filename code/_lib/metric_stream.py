"""Two weeks of made-up hourly metrics with three planted faults, z-scores, and an isolation forest.

Used by the lesson 1-neural-networks/anomaly-detection. Standard library only.
Each hour has two numbers: requests per second, and the latency of a typical request in ms.
The planted rule: traffic is low at 3 am and high at 3 pm, and latency rises with traffic.
widgets/anomaly-detection.js holds a copy of the numbers and of the forest.
"""
import math
import random
from statistics import mean, median, stdev

HOURS = 14 * 24
SPIKE, SLOW_NIGHT, QUIET_DAY = 190, 219, 278        # hour numbers of the three faults
FAULTS = {SPIKE: "spike", SLOW_NIGHT: "slow night", QUIET_DAY: "quiet afternoon"}


def make_stream(seed=1):
    """Two lists, traffic and latency, with nothing wrong in them."""
    roll = random.Random(seed)
    traffic, latency = [], []
    for hour in range(HOURS):
        day_part = 0.5 - 0.5 * math.cos(2 * math.pi * (hour % 24 - 3) / 24)     # 0 at 3 am, 1 at 3 pm
        requests = 100 + 400 * day_part + roll.gauss(0, 12)
        traffic.append(round(requests))
        latency.append(round(100 + 0.25 * requests + roll.gauss(0, 8)))
    return traffic, latency


def with_faults(traffic, latency):
    traffic, latency = list(traffic), list(latency)
    latency[SPIKE] = 420                               # higher than anything normal
    latency[SLOW_NIGHT] = 215                          # normal at 3 pm, but this is 3 am
    traffic[QUIET_DAY], latency[QUIET_DAY] = 120, 130  # normal at 3 am, but this is 2 pm
    return traffic, latency


CLEAN_TRAFFIC, CLEAN_LATENCY = make_stream()
TRAFFIC, LATENCY = with_faults(CLEAN_TRAFFIC, CLEAN_LATENCY)


def clock(hour):
    """'day 7, 22:00' for hour 190."""
    return f"day {hour // 24}, {hour % 24:02d}:00"


# ---------- z-scores ----------

def z_scores(values):
    """How many standard deviations each value lies from the mean."""
    m, s = mean(values), stdev(values)
    return [(v - m) / s for v in values]


def robust_z(values):
    """The same idea with medians, which a few wild values cannot move."""
    m = median(values)
    spread = median(abs(v - m) for v in values)
    return [0.6745 * (v - m) / spread for v in values]


def against_same_hour(values):
    """Each value minus the median of the same hour of the day, over all days."""
    usual = [median(values[h::24]) for h in range(24)]
    return [v - usual[i % 24] for i, v in enumerate(values)]


# ---------- the isolation forest ----------

def dice(seed):
    """Random numbers from 0 to 1, the same in Python and in the page's JavaScript."""
    state = seed

    def roll():
        nonlocal state
        state = (state * 1664525 + 1013904223) % 2 ** 32
        return state / 2 ** 32
    return roll


def average_path(n):
    """The c(n) of the paper: about how many cuts it takes to isolate one of n ordinary points."""
    if n < 2:
        return 0.0
    if n == 2:
        return 1.0
    return 2 * (math.log(n - 1) + 0.5772156649) - 2 * (n - 1) / n


def grow(rows, limit, roll, depth=0):
    """A leaf is the number of rows left in it. A branch is (column, cut, left, right)."""
    if depth >= limit or len(rows) <= 1:
        return len(rows)
    column = int(roll() * len(rows[0]))
    low, high = min(r[column] for r in rows), max(r[column] for r in rows)
    if low == high:
        return len(rows)
    cut = low + roll() * (high - low)
    return (column, cut,
            grow([r for r in rows if r[column] < cut], limit, roll, depth + 1),
            grow([r for r in rows if r[column] >= cut], limit, roll, depth + 1))


def path_length(row, tree):
    """Cuts until the row is alone, plus an estimate for the rows a leaf still holds."""
    cuts = 0
    while isinstance(tree, tuple):
        column, cut, left, right = tree
        tree = left if row[column] < cut else right
        cuts += 1
    return cuts + average_path(tree)


def sample(rows, size, roll):
    rows = list(rows)
    for i in range(size):
        j = i + int(roll() * (len(rows) - i))
        rows[i], rows[j] = rows[j], rows[i]
    return rows[:size]


def forest_scores(rows, trees=100, size=256, seed=1, ask=None):
    """One score per row: near 1 is odd, 0.5 or less is ordinary. `ask` scores other rows than the training rows."""
    roll = dice(seed)
    size = min(size, len(rows))
    limit = math.ceil(math.log2(size))
    grown = [grow(sample(rows, size, roll), limit, roll) for _ in range(trees)]
    return [2 ** (-mean(path_length(r, t) for t in grown) / average_path(size)) for r in (rows if ask is None else ask)]


def top(scores, k):
    """The k hours with the highest scores."""
    return sorted(range(len(scores)), key=lambda i: (-scores[i], i))[:k]


def place(scores, hour):
    """1 for the highest score, 2 for the next, and so on."""
    return top(scores, len(scores)).index(hour) + 1
