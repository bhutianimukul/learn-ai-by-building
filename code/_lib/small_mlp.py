"""A multi-layer perceptron with one hidden layer, in plain Python.

Used by the lesson "A multi-layer perceptron". The widget widgets/an-mlp.js holds a JavaScript copy of this file:
change both together. Standard library only.

A net is a dictionary:
  W  one list of input weights per hidden neuron      B  one bias per hidden neuron
  v  one output weight per hidden neuron              c  the bias of the output neuron
"""
import math

XOR = ([(0, 0), (0, 1), (1, 0), (1, 1)], [0, 1, 1, 0])


def randoms(seed):
    """Numbers between 0 and 1 from a small generator that is easy to copy into another language."""
    state = seed * 7919 + 1
    while True:
        state = state * 16807 % 2147483647
        yield state / 2147483647


def moons(n=100, noise=0.15, seed=1):
    """Two half circles that hook into each other, n points in all. The label is 1 for the lower one."""
    r = randoms(seed)
    points, labels = [], []
    for i in range(n):
        angle = math.pi * next(r)
        if i % 2 == 0:
            x, y = math.cos(angle), math.sin(angle)
        else:
            x, y = 1 - math.cos(angle), 0.5 - math.sin(angle)
        points.append((x + noise * (2 * next(r) - 1), y + noise * (2 * next(r) - 1)))
        labels.append(i % 2)
    return points, labels


def relu(z):
    return z if z > 0 else 0.0


def sigmoid(z):
    if z < 0:
        return math.exp(z) / (1 + math.exp(z))
    return 1 / (1 + math.exp(-z))


def score(x, w, b):
    return sum(xi * wi for xi, wi in zip(x, w)) + b


def layer(x, W, B, activation=relu):
    """Every neuron of the layer reads the same x. The answers, side by side, are one new list."""
    return [activation(score(x, w, b)) for w, b in zip(W, B)]


def new_net(hidden, seed=1, inputs=2):
    """Random weights between -1 and 1, biases at zero."""
    r = randoms(seed)
    return {"W": [[2 * next(r) - 1 for _ in range(inputs)] for _ in range(hidden)], "B": [0.0] * hidden,
            "v": [2 * next(r) - 1 for _ in range(hidden)], "c": 0.0}


def predict(net, x, bend=True):
    """The output between 0 and 1. bend=False leaves the hidden activation out."""
    h = layer(x, net["W"], net["B"], relu if bend else float)
    return sigmoid(score(h, net["v"], net["c"]))


def loss(net, points, labels, bend=True):
    return sum((predict(net, x, bend) - t) ** 2 for x, t in zip(points, labels)) / len(points)


def accuracy(net, points, labels, bend=True):
    return sum((predict(net, x, bend) > 0.5) == bool(t) for x, t in zip(points, labels)) / len(points)


def backward(net, points, labels, bend=True):
    """The slope of the loss for every number in the net, in one pass over the points. Same shape as the net."""
    n, inputs = len(net["v"]), len(points[0])
    g = {"W": [[0.0] * inputs for _ in range(n)], "B": [0.0] * n, "v": [0.0] * n, "c": 0.0}
    for x, t in zip(points, labels):
        z = layer(x, net["W"], net["B"], float)                    # the hidden scores, before the activation
        h = [relu(s) for s in z] if bend else z
        out = sigmoid(score(h, net["v"], net["c"]))
        blame = 2 * (out - t) * out * (1 - out) / len(points)      # slope of the loss for the output score
        g["c"] += blame
        for j in range(n):
            g["v"][j] += blame * h[j]
            mine = blame * net["v"][j] * (1.0 if z[j] > 0 or not bend else 0.0)     # slope for hidden score j
            g["B"][j] += mine
            for i in range(inputs):
                g["W"][j][i] += mine * x[i]
    return g


def step(net, g, rate):
    """Move every number a little against its slope. Returns a new net."""
    return {"W": [[w - rate * d for w, d in zip(ws, ds)] for ws, ds in zip(net["W"], g["W"])],
            "B": [b - rate * d for b, d in zip(net["B"], g["B"])],
            "v": [v - rate * d for v, d in zip(net["v"], g["v"])], "c": net["c"] - rate * g["c"]}


def train(net, points, labels, steps=500, rate=1.0, bend=True):
    for _ in range(steps):
        net = step(net, backward(net, points, labels, bend), rate)
    return net


def flat(net):
    """Every number of the net in one list."""
    return [w for ws in net["W"] for w in ws] + net["B"] + net["v"] + [net["c"]]


def unflat(numbers, hidden, inputs=2):
    """The reverse of flat."""
    k = hidden * inputs
    return {"W": [numbers[j * inputs:(j + 1) * inputs] for j in range(hidden)], "B": numbers[k:k + hidden],
            "v": numbers[k + hidden:k + 2 * hidden], "c": numbers[-1]}


def nudged_slopes(net, points, labels, bend=True, nudge=1e-5):
    """The same slopes as backward, found by moving one number at a time. Two losses per number."""
    numbers, hidden, out = flat(net), len(net["v"]), []
    for i in range(len(numbers)):
        up, down = numbers.copy(), numbers.copy()
        up[i] += nudge
        down[i] -= nudge
        out.append((loss(unflat(up, hidden), points, labels, bend) - loss(unflat(down, hidden), points, labels, bend)) / (2 * nudge))
    return unflat(out, hidden)
