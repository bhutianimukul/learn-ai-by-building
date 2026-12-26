"""The feed-forward block of a transformer with plain lists: each word alone through a layer of hidden neurons and back.

    feed_forward(ROWS, KEYS, VALUES, BIAS)              # keys, activation, values. One row per word in and out
    swiglu(ROWS, GATED_KEYS, GATES, GATED_VALUES)       # the gated form, three matrices and no bias

keys[j] and values[j] belong to hidden neuron j: what switches it on, and what it then adds to the word. PyTorch stores
the second matrix the other way round, as (out, hidden).
The words, their numbers and the neurons are invented by hand. widgets/the-mlp-block.js holds a JavaScript copy of the
arithmetic: change both together. Standard library only.
"""
import math
from operator import mul

WORDS = ["the", "tired", "cat", "slept"]
FACTS = ["names a thing", "is alive", "describes", "a described thing"]      # what the four positions mean, in this toy only
# the four words after "Residual connections": each word plus what it collected. Position 4 is still empty
ROWS = [[0, 0, 0, 0], [0, 0, 3, 0], [2.04, 1.02, 1.93, 0], [1.62, 1.92, 0.08, 0]]

KEYS = [[1, 0, 1, 0], [-2, 0, 1, 0]]         # neuron 1: a thing AND described.   neuron 2: described, but not a thing
BIAS = [-3, -1]
VALUES = [[0, 0, 0, 1], [0, 0, -0.5, 0]]     # neuron 1 writes a new fact.        neuron 2 takes some "describes" away

# the gated form, one neuron: "names a thing" goes through the activation, "describes" is the gate
GATED_KEYS, GATES, GATED_VALUES = [[1, 0, 0, 0]], [[0, 0, 1, 0]], [[0, 0, 0, 0.25]]


# ---------- activations ----------

def relu(z):
    return z if z > 0 else 0.0


def gelu(z):
    """z times the chance that a bell-shaped random number is smaller than z."""
    return z * 0.5 * (1 + math.erf(z / math.sqrt(2)))


def gelu_tanh(z):
    """The approximation in OpenAI's GPT-2 code."""
    return 0.5 * z * (1 + math.tanh(math.sqrt(2 / math.pi) * (z + 0.044715 * z ** 3)))


def sigmoid(z):
    if z < 0:
        return math.exp(z) / (1 + math.exp(z))
    return 1 / (1 + math.exp(-z))


def silu(z):
    """z times sigmoid(z). The GLU paper calls it Swish."""
    return z * sigmoid(z)


# ---------- the two blocks ----------

def dot(a, b):
    return sum(map(mul, a, b))


def spread_out(hidden, values):
    """Each neuron's value times how strongly it is on, all added up: one row."""
    return [sum(h * v for h, v in zip(hidden, column)) for column in zip(*values, strict=True)]


def feed_forward(X, keys, values, bias=None, act=relu, shift=None):
    """One row per word in, one row per word out. No row sees another. shift is the bias of the way back."""
    bias = [0] * len(keys) if bias is None else bias
    out = []
    for x in X:
        hidden = [act(dot(k, x) + b) for k, b in zip(keys, bias, strict=True)]
        change = spread_out(hidden, values)
        out.append(change if shift is None else [c + s for c, s in zip(change, shift, strict=True)])
    return out


def swiglu(X, keys, gates, values, act=silu):
    """The gated form: a second dot product decides how much of each neuron passes."""
    return [spread_out([act(dot(k, x)) * dot(g, x) for k, g in zip(keys, gates, strict=True)], values) for x in X]


def hidden_size(d, multiple=1):
    """Hidden neurons of a gated block with as many weights as 4 × d plain ones, rounded up to a multiple."""
    size = int(2 * 4 * d / 3)
    return multiple * ((size + multiple - 1) // multiple)


# ---------- a small race ----------

def randoms(seed):
    """Numbers between -1 and 1 from a small generator."""
    state = seed * 7919 + 1
    while True:
        state = state * 16807 % 2147483647
        yield 2 * state / 2147483647 - 1


def points(target, n=40, seed=5):
    """Rows [a, b, 1] with a and b between -1.5 and 1.5, and the answers. The 1 stands in for a bias."""
    r = randoms(seed)
    rows = [[1.5 * next(r), 1.5 * next(r), 1.0] for _ in range(n)]
    return rows, [target(a, b) for a, b, _ in rows]


def learn(kind, target, seed=1, steps=300, rate=0.2, weights=28):
    """Train a block with one output and `weights` numbers. kind: "relu" or "swiglu". Returns the last loss."""
    xs, ts = points(target)
    r = randoms(seed)
    gated = kind == "swiglu"
    n = weights // (7 if gated else 4)
    keys, gates = ([[next(r) for _ in range(3)] for _ in range(n)] for _ in range(2))
    values = [next(r) for _ in range(n)]
    for step in range(steps + 1):
        loss, dk, dg, dv = 0.0, [[0.0] * 3 for _ in keys], [[0.0] * 3 for _ in keys], [0.0] * n
        for x, t in zip(xs, ts):
            z = [dot(k, x) for k in keys]
            if gated:
                s = [sigmoid(v) for v in z]
                a, slope = [v * q for v, q in zip(z, s)], [q + v * q * (1 - q) for v, q in zip(z, s)]
                g = [dot(w, x) for w in gates]
            else:
                a, slope, g = [relu(v) for v in z], [1.0 if v > 0 else 0.0 for v in z], [1.0] * n
            miss = sum(v * p * q for v, p, q in zip(values, a, g)) - t
            loss += miss * miss / len(xs)
            c = 2 * miss / len(xs)
            for j in range(n):
                dv[j] += c * a[j] * g[j]
                to_key = c * values[j] * slope[j] * g[j]
                dk[j] = [d + to_key * v for d, v in zip(dk[j], x)]
                if gated:
                    to_gate = c * values[j] * a[j]
                    dg[j] = [d + to_gate * v for d, v in zip(dg[j], x)]
        if step < steps:
            keys = [[w - rate * d for w, d in zip(ws, ds)] for ws, ds in zip(keys, dk)]
            gates = [[w - rate * d for w, d in zip(ws, ds)] for ws, ds in zip(gates, dg)]
            values = [w - rate * d for w, d in zip(values, dv)]
    return loss
