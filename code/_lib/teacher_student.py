"""A trained teacher, a smaller student, and invented pump readings for them to judge.

Used by the lesson "Distillation". The widget widgets/distillation.js holds a JavaScript copy of this file: change both
together. Standard library only.

    STATES                       the three answers: "fine", "worn", "failing"
    readings(count, seed)        [(x, state number)]: x is [heat, shake], both centred on 0
    new_net(hidden, seed)        2 inputs, one hidden tanh layer, 3 outputs. A net is {"W", "b", "V", "c"}
    scores(net, x)               the three raw scores (logits)
    soften(z, T)                 softmax of the scores divided by T
    step(net, x, slopes, rate)   one step downhill, given the slope of the loss for each of the three scores
    fit_labels(net, rows, ...)   ordinary training on labels
    fit_teacher(net, inputs, T, ...)   training on the teacher's softened answers
    right(net, rows), agree(net, other, rows)   the share of rows where the top answer is right, or the same as another net's
    TEACHER                      a net with 24 hidden units, already trained on 1,500 labelled readings
    size(net)                    how many numbers it has
"""

import math

STATES = ["fine", "worn", "failing"]


def dice(seed):
    """A tiny generator that gives the same numbers in Python and in JavaScript."""
    state = seed * 7919 % 2147483647

    def roll():
        nonlocal state
        state = state * 48271 % 2147483647
        return state / 2147483647
    for _ in range(5):
        roll()
    return roll


def bell(roll):
    """A bell-shaped random number, mean 0, spread 1."""
    return sum(roll() for _ in range(12)) - 6


def readings(count, seed):
    """States lie along a bent path and overlap, so near a border two equal readings can have different states."""
    roll, rows = dice(seed), []
    for _ in range(count):
        state = min(2, int(roll() * 3))
        along = -1.35 + 1.35 * state + 0.42 * bell(roll)
        rows.append(([along, 0.9 * along * along - 1.1 + 0.42 * bell(roll)], state))
    return rows


def new_net(hidden, seed):
    roll = dice(seed)
    return {"W": [[bell(roll) * 0.7, bell(roll) * 0.7] for _ in range(hidden)], "b": [bell(roll) * 0.7 for _ in range(hidden)],
            "V": [[bell(roll) * 0.2 for _ in range(hidden)] for _ in STATES], "c": [0.0] * len(STATES)}


def size(net):
    return sum(len(row) for row in net["W"] + net["V"]) + len(net["b"]) + len(net["c"])


def _hidden(net, x):
    return [math.tanh(w[0] * x[0] + w[1] * x[1] + b) for w, b in zip(net["W"], net["b"])]


def _out(net, h):
    return [sum(v * a for v, a in zip(row, h)) + c for row, c in zip(net["V"], net["c"])]


def scores(net, x):
    return _out(net, _hidden(net, x))


def soften(z, T=1.0):
    top = max(z)
    exps = [math.exp((v - top) / T) for v in z]
    total = sum(exps)
    return [e / total for e in exps]


def step(net, x, slopes_for, rate):
    """slopes_for(z) gives the slope of the loss for each score. The rest is backpropagation through one hidden layer."""
    h = _hidden(net, x)
    d = slopes_for(_out(net, h))
    back = [sum(d[k] * net["V"][k][j] for k in range(len(d))) * (1 - h[j] * h[j]) for j in range(len(h))]
    for k, dk in enumerate(d):
        row = net["V"][k]
        for j, a in enumerate(h):
            row[j] -= rate * dk * a
        net["c"][k] -= rate * dk
    for j, g in enumerate(back):
        net["W"][j][0] -= rate * g * x[0]
        net["W"][j][1] -= rate * g * x[1]
        net["b"][j] -= rate * g


def fit_labels(net, rows, passes=60, rate=0.05):
    for _ in range(passes):
        for x, state in rows:
            step(net, x, lambda z: [p - (k == state) for k, p in enumerate(soften(z))], rate)
    return net


def fit_teacher(net, inputs, T=2.0, passes=60, rate=0.05, teacher=None):
    """The loss is T² times the cross-entropy with the teacher's answers at T, so its slope is T × (student − teacher)."""
    targets = [soften(scores(teacher or TEACHER, x), T) for x in inputs]
    for _ in range(passes):
        for x, t in zip(inputs, targets):
            step(net, x, lambda z: [T * (p - q) for p, q in zip(soften(z, T), t)], rate)
    return net


def top(z):
    return max(range(len(z)), key=lambda k: z[k])


def right(net, rows):
    return sum(top(scores(net, x)) == state for x, state in rows) / len(rows)


def agree(net, other, rows):
    return sum(top(scores(net, x)) == top(scores(other, x)) for x, _ in rows) / len(rows)


# new_net(24, seed=3) after 15 passes over readings(1500, seed=1) at rate 0.03, rounded to 3 decimals.
# code/5-training/distillation.py trains it again and compares.
TEACHER = {
    "W": [[-1.005, -0.459], [-0.947, 0.022], [0.886, 0.057], [-1.009, 0.267], [0.628, 0.38], [0.268, 1.139],
          [0.245, -2.225], [-1.383, 0.053], [1.212, -0.182], [0.54, 0.258], [-0.107, -0.438], [1.136, -1.207],
          [-0.447, -0.644], [1.434, 0.01], [0.385, -0.599], [-1.243, 0.289], [-0.069, -0.839], [1.274, -1.85],
          [0.793, -0.489], [-1.521, 0.038], [1.22, -0.462], [-0.905, -0.347], [0.879, -0.317], [-1.338, -0.594]],
    "b": [-0.707, -0.669, 0.221, 0.205, -0.474, 1.41, -1.217, -0.342, -0.355, -0.407, 0.385, 0.427,
          -0.171, 0.367, 1.923, 0.376, 0.08, -1.396, 1.513, -0.215, -0.453, 0.814, 0.24, 1.553],
    "V": [[0.58, 0.583, -0.666, 0.902, -0.182, -0.333, -0.172, 0.982, -0.937, 0.067, 0.037, -0.689,
           0.124, -1.088, -0.184, 0.877, 0.001, -0.134, -0.568, 1.201, -0.825, 0.234, -0.574, -0.145],
          [-0.222, -0.216, 0.114, 0.086, -0.467, 0.026, -0.209, -0.313, -0.238, 0.062, 0.596, 0.706,
           0.272, 0.331, 0.123, 0.121, 0.463, -0.533, 0.319, -0.117, -0.019, 0.419, 0.175, 1.072],
          [-0.612, -0.151, 0.399, -0.565, 0.321, 0.386, 0.589, -0.466, 0.751, 0.683, 0.005, 0.156,
           -0.241, 0.697, -0.259, -0.97, -0.021, 1.003, -0.039, -1.194, 0.888, -0.715, 0.159, -1.065]],
    "c": [-0.163, 0.426, -0.263],
}
