"""One number that is fed back 50 times, two weights, and a loss with a cliff in it.

Used by the lesson "Gradient clipping". The widget widgets/gradient-clipping.js holds a JavaScript copy of this file:
change both together. Standard library only.

The model is the one-neuron example from Pascanu, Mikolov and Bengio (2013), figure 6:

    x starts at 0.5, then 50 times:  x = w * sigmoid(x) + b
    the loss is (sigmoid(x) - 0.7) ** 2

    loss_at(w, b)               the loss
    path(w, b)                  the 51 values of x
    slopes(w, b)                [slope for w, slope for b], by walking back through the 50 rounds
    size(grads)                 the length of the gradient, its norm
    descend(change, start)      200 steps of gradient descent; change(grads) may alter the slopes before each step
"""
import math

ROUNDS = 50
TARGET = 0.7
RATE = 0.3
STEPS = 200
START = (6.0, -2.75)
# 20 starting points on both sides of the cliff
STARTS = [(5 + 0.375 * i, -(5 + 0.375 * i) / 2 + 0.1 + 0.25 * k) for i in range(5) for k in range(4)]


def sigmoid(x):
    """Squeezes any number into 0 to 1."""
    return 0.0 if x < -700 else 1 / (1 + math.exp(-x))


def path(w, b):
    xs = [0.5]
    for _ in range(ROUNDS):
        xs.append(w * sigmoid(xs[-1]) + b)
    return xs


def loss_at(w, b):
    return (sigmoid(path(w, b)[-1]) - TARGET) ** 2


def slopes(w, b):
    xs = path(w, b)
    out = sigmoid(xs[-1])
    blame = 2 * (out - TARGET) * out * (1 - out)
    slope_w = slope_b = 0.0
    for x in reversed(xs[:-1]):
        s = sigmoid(x)
        slope_w += blame * s
        slope_b += blame
        blame *= w * s * (1 - s)
    return [slope_w, slope_b]


def size(grads):
    return math.sqrt(sum(g * g for g in grads))


def tidy(x):
    """Rounds to 8 decimals, so that every computer walks exactly the same path."""
    return math.floor(x * 1e8 + 0.5) / 1e8


def descend(change=None, start=START, rate=RATE, steps=STEPS):
    """Returns a list with one row per step: (w, b, loss, size of the slopes before any change). The last row is the end."""
    w, b = start
    log = []
    for _ in range(steps):
        grads = slopes(w, b)
        log.append((w, b, loss_at(w, b), size(grads)))
        if change:
            grads = change(grads)
        w, b = tidy(w - rate * grads[0]), tidy(b - rate * grads[1])
    log.append((w, b, loss_at(w, b), size(slopes(w, b))))
    return log
