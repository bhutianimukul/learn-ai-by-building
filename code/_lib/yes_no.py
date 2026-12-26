"""Supplied data and small functions for the lesson "Classical ML 2: logistic regression".

Everything here is made up. A cheap model answers calls, and the label says whether its answer was
rejected (1) or fine (0). Standard library only.
"""
import math


def dice(seed):
    """A small random number generator. The page's widget has the same one, so both draw the same rows."""
    state = [seed]

    def roll():
        state[0] = state[0] * 16807 % 2147483647
        return state[0] / 2147483647
    return roll


def sigmoid(score):
    """Any number to a number between 0 and 1. Written so that a large negative score cannot overflow."""
    if score >= 0:
        return 1 / (1 + math.exp(-score))
    return math.exp(score) / (1 + math.exp(score))


def make_calls(count, seed):
    """Rows [1, question length in hundreds of words, attached text in thousands of tokens], and labels.

    The planted truth: score = -7 + 0.8 * length + 0.9 * attached. The label is then drawn with that probability.
    """
    roll, rows, labels = dice(seed), [], []
    for _ in range(count):
        length, attached = round(6 * roll(), 1), round(8 * roll(), 1)
        rows.append([1, length, attached])
        labels.append(int(roll() < sigmoid(-7 + 0.8 * length + 0.9 * attached)))
    return rows, labels


CALLS, REJECTED = make_calls(120, 6)          # to train on
NEW_CALLS, NEW_REJECTED = make_calls(400, 8)  # kept aside
WEIGHTS = [-7.07, 0.90, 0.86]                 # what step 2 arrives at, rounded

# 10,000 calls, counted by question length: (length, rejected, fine). About 1 in 20 is rejected.
TRAFFIC = [(0, 20, 2980), (1, 49, 2951), (2, 78, 1922), (3, 91, 909), (4, 139, 561), (5, 113, 187)]

# Six calls that a single cut separates perfectly: all below 3 are fine, all above are rejected.
CLEAN = ([[1, 1], [1, 2], [1, 2.5], [1, 3.5], [1, 4], [1, 5]], [0, 0, 0, 1, 1, 1])


def score(row, weights):
    """Every input times its weight, added up: a dot product."""
    return sum(x * w for x, w in zip(row, weights))


def cross_entropy(rows, labels, weights):
    """The average of -log(probability given to what really happened)."""
    total = 0
    for row, y in zip(rows, labels):
        p = sigmoid(score(row, weights))
        total -= math.log(max(p if y else 1 - p, 1e-300))      # a probability of exactly 0 has no log
    return total / len(labels)


def fit_counts(table, rate=0.3, steps=6000):
    """Logistic regression on counted traffic. Returns the two weights [start, per hundred words]."""
    b = w = 0.0
    total = sum(yes + no for _, yes, no in table)
    for _ in range(steps):
        pushes = [(x, (yes + no) * sigmoid(b + w * x) - yes) for x, yes, no in table]
        b -= rate * sum(push for _, push in pushes) / total
        w -= rate * sum(push * x for x, push in pushes) / total
    return [b, w]


def average_guess(table, weights):
    """The average probability that these weights give to the calls of a table."""
    total = sum(yes + no for _, yes, no in table)
    return sum((yes + no) * sigmoid(weights[0] + weights[1] * x) for x, yes, no in table) / total


def show(weights):
    return "  ".join(f"{w:7.3f}" for w in weights)
