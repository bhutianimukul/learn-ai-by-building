"""A long narrow valley with two weights, one steep and one flat, and an optimiser whose parts can be switched off.

Used by the lesson "AdamW". The widget widgets/adamw.js holds a JavaScript copy of this file: change both together.
Standard library only.

    slopes(w)                   [slope of the steep weight, slope of the flat weight]
    loss_at(w)                  0 at the bottom, which is at (1, 1)
    descend(update, rate)       100 steps; update(w, grads, memory, rate) returns the new weights
    parts_update(...)           an update with momentum, scaling, correction and decay as switches
"""
import math

STEEP, FLAT = 100.0, 0.1            # how fast the slope grows when you leave the bottom
START = (0.0, 0.0)
STEPS = 100
KEEP1, KEEP2, TINY = 0.9, 0.999, 1e-8


def loss_at(w):
    return (STEEP * (w[0] - 1) ** 2 + FLAT * (w[1] - 1) ** 2) / 2


def slopes(w):
    return [STEEP * (w[0] - 1), FLAT * (w[1] - 1)]


def new_memory():
    return {"t": 0, "mean": [0.0, 0.0], "square": [0.0, 0.0]}


def descend(update, rate, start=START, steps=STEPS):
    """Returns the list of weights, one pair per step. Stops early when a weight has run away."""
    w, memory = list(start), new_memory()
    path = [tuple(w)]
    for _ in range(steps):
        w = update(w, slopes(w), memory, rate)
        path.append(tuple(w))
        if max(abs(x) for x in w) > 1e6:
            break
    return path


def plain(w, grads, memory, rate):
    """Gradient descent, without any memory."""
    return [x - rate * g for x, g in zip(w, grads)]


def parts_update(momentum=True, scale=True, correct=True, decay=0.0):
    """All parts on, with a decay, is AdamW. All parts off is gradient descent."""
    def update(w, grads, memory, rate):
        memory["t"] += 1
        t, new = memory["t"], []
        for i, g in enumerate(grads):
            memory["mean"][i] = KEEP1 * memory["mean"][i] + (1 - KEEP1) * g
            memory["square"][i] = KEEP2 * memory["square"][i] + (1 - KEEP2) * g * g
            mean = memory["mean"][i] / (1 - KEEP1 ** t if correct else 1) if momentum else g
            usual = math.sqrt(memory["square"][i] / (1 - KEEP2 ** t if correct else 1)) if scale else 1.0
            new.append(w[i] - rate * mean / (usual + (TINY if scale else 0)) - rate * decay * w[i])
        return new
    return update
