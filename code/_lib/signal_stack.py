"""Push random inputs through a stack of layers and measure how big the numbers are at each one.

Used by the lesson "Weight initialisation". The widget widgets/weight-initialisation.js holds a JavaScript copy of
stack(): change both together. Standard library only.

A layer is a list of neurons, and a neuron is a list of weights. There are no biases in stack(): they start at zero.
"""
import math
from operator import mul


def normals(seed):
    """Bell-shaped random numbers with typical size 1, from a small generator that is easy to copy."""
    state = seed * 7919 + 1
    for _ in range(3):
        state = state * 16807 % 2147483647
    while True:
        state = state * 16807 % 2147483647
        a = state / 2147483647
        state = state * 16807 % 2147483647
        yield math.sqrt(-2 * math.log(a)) * math.cos(2 * math.pi * state / 2147483647)


def typical(rows):
    """The typical size of the numbers in a table: square them, average, take the root. The sign does not matter."""
    numbers = [x for row in rows for x in row]
    return math.sqrt(sum(x * x for x in numbers) / len(numbers))


def relu(z):
    return z if z > 0 else 0.0


def same(z):
    return z


def make_layer(neurons, inputs, scale, g):
    """Weights drawn around 0 with typical size `scale`."""
    return [[scale * next(g) for _ in range(inputs)] for _ in range(neurons)]


def scores(rows, layer):
    """Every neuron's weighted sum, for every row."""
    return [[sum(map(mul, weights, row)) for weights in layer] for row in rows]


def bend(rows, activation):
    return [[activation(z) for z in row] for row in rows]


def stack(scale, activation, width=64, depth=10, seed=1, rows=30):
    """The typical size of the scores at every layer. sizes[0] is the input itself."""
    g = normals(seed)
    x = make_layer(rows, width, 1.0, g)
    sizes = [typical(x)]
    for _ in range(depth):
        z = scores(x, make_layer(width, width, scale, g))
        sizes.append(typical(z))
        x = bend(z, activation)
    return sizes


# ---------- a deep net that learns ----------

def slope_of(activation, z, h):
    """How much the activation passes on when the score moves a little."""
    if activation is relu:
        return 1.0 if z > 0 else 0.0
    if activation is math.tanh:
        return 1 - h * h
    return 1.0


def deep_net(scale, width=16, depth=8, inputs=16, seed=1):
    """depth hidden layers and one output neuron, all with weights of typical size `scale`. Biases are left out."""
    g = normals(seed + 20)
    return [make_layer(width, inputs if i == 0 else width, scale, g) for i in range(depth)] + [make_layer(1, width, scale, g)]


def run(net, x, activation):
    """Scores and values of every layer for one input. The last layer is not bent."""
    zs, hs = [], [x]
    for i, layer in enumerate(net):
        z = [sum(map(mul, weights, hs[-1])) for weights in layer]
        zs.append(z)
        hs.append(z if i == len(net) - 1 else [activation(v) for v in z])
    return zs, hs


def slopes(net, xs, targets, activation):
    """The mean squared error, and its slope for every weight: backpropagation, last layer first."""
    grads = [[[0.0] * len(weights) for weights in layer] for layer in net]
    total = 0.0
    for x, t in zip(xs, targets):
        zs, hs = run(net, x, activation)
        error = hs[-1][0] - t
        total += error * error / len(xs)
        blame = [2 * error / len(xs)]
        for i in range(len(net) - 1, -1, -1):
            for j, b in enumerate(blame):
                if b:
                    grads[i][j] = [g + b * h for g, h in zip(grads[i][j], hs[i])]
            if i:
                back = [sum(b * weights[k] for b, weights in zip(blame, net[i])) for k in range(len(hs[i]))]
                blame = [s * slope_of(activation, z, h) for s, z, h in zip(back, zs[i - 1], hs[i])]
    return total, grads


def descend(net, grads, rate):
    """Move every weight a little against its slope. Returns a new net."""
    return [[[w - rate * g for w, g in zip(ws, gs)] for ws, gs in zip(layer, layer_g)] for layer, layer_g in zip(net, grads)]


def task(rows=24, inputs=16, seed=3):
    """Made-up examples: the target is |first input| - 0.8, plus half the second. A straight line cannot fit it."""
    g = normals(seed)
    xs = make_layer(rows, inputs, 1.0, g)
    return xs, [abs(x[0]) - 0.8 + 0.5 * x[1] for x in xs]


def learn(scale, activation, steps=60, rate=0.03, **shape):
    """The loss after every step, from the untrained net on."""
    xs, targets = task()
    net, losses = deep_net(scale, **shape), []
    for _ in range(steps):
        loss, grads = slopes(net, xs, targets, activation)
        losses.append(loss)
        net = descend(net, grads, rate)
    return losses
