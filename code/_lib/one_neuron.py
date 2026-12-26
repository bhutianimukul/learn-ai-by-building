"""One neuron in plain Python: weights, a bias and an activation, trained by nudging.

Used by the lesson "A neuron". The widget widgets/a-neuron.js holds a JavaScript copy of this file:
change both together. Standard library only.
"""
import math

CASES = [(0, 0), (0, 1), (1, 0), (1, 1)]          # every pair of two on/off inputs
GATES = {"AND": [0, 0, 0, 1], "OR": [0, 1, 1, 1], "XOR": [0, 1, 1, 0]}     # the wanted answers, in that order


def sigmoid(z):
    """Squash any number into the range 0 to 1. sigmoid(0) is 0.5."""
    if z < 0:                                      # the same value, written so that exp never overflows
        return math.exp(z) / (1 + math.exp(z))
    return 1 / (1 + math.exp(-z))


def score(x, w, b):
    """Multiply each input by its weight, add up, add the bias."""
    return sum(xi * wi for xi, wi in zip(x, w)) + b


def neuron(x, w, b):
    return sigmoid(score(x, w, b))


def loss(w, b, targets, cases=CASES):
    """The average squared miss over all the cases."""
    return sum((neuron(x, w, b) - t) ** 2 for x, t in zip(cases, targets)) / len(cases)


def slopes(w, b, targets, cases=CASES, nudge=1e-4):
    """How much the loss changes per unit of each number, found by moving that number a little both ways."""
    numbers = [*w, b]
    out = []
    for i in range(len(numbers)):
        up, down = numbers.copy(), numbers.copy()
        up[i] += nudge
        down[i] -= nudge
        out.append((loss(up[:-1], up[-1], targets, cases) - loss(down[:-1], down[-1], targets, cases)) / (2 * nudge))
    return out[:-1], out[-1]


def train(targets, w=(0.0, 0.0), b=0.0, cases=CASES, steps=1000, rate=2.0):
    """Repeat: find the slopes, move every number a little against its slope."""
    w = list(w)
    for _ in range(steps):
        dw, db = slopes(w, b, targets, cases)
        w = [wi - rate * d for wi, d in zip(w, dw)]
        b -= rate * db
    return w, b


def right(w, b, targets, cases=CASES):
    """How many cases get the wanted answer. The neuron says 1 when its score is above zero."""
    return sum((score(x, w, b) > 0) == bool(t) for x, t in zip(cases, targets))


def best_on_grid(targets, limit=3.0, step=0.5):
    """Try every (w1, w2, b) on a grid. Return the most cases any of them gets right, and how many were tried."""
    n = round(2 * limit / step) + 1
    values = [-limit + i * step for i in range(n)]
    best = max(right((w1, w2), b, targets) for w1 in values for w2 in values for b in values)
    return best, n ** 3
