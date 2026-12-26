"""Residual connections and normalisation with plain lists: the two pieces that hold a transformer's layers together.

    layer_norm([2, 1, 0])                    # [1.22, 0, -1.22]: mean 0, spread 1
    rms_norm([2, 1, 0])                      # [1.55, 0.77, 0]: typical size 1, no mean taken away
    X = pre_norm(X, part)                    # one step of a GPT block. part: a table in, a table of the same shape out

The rest measures a stack of small layers in five wirings: plain, add, norm, post, pre. The lesson "Residual connections
and normalisation" uses it, and widgets/residuals-and-layernorm.js holds a JavaScript copy of it: change both together.
Standard library only.
"""
import math
from operator import mul

EPS = 1e-5                                   # keeps a row of equal numbers from dividing by zero


# ---------- the two pieces ----------

def typical(row):
    """The typical size of the numbers in a row: square them, average, take the root."""
    return math.sqrt(sum(v * v for v in row) / len(row))


def add(a, b):
    return [x + y for x, y in zip(a, b, strict=True)]


def layer_norm(row, gain=None, shift=None):
    """One word's vector with mean 0 and spread 1. gain and shift are trained lists, one number per position."""
    mean = sum(row) / len(row)
    spread = math.sqrt(sum((v - mean) ** 2 for v in row) / len(row) + EPS)
    out = [(v - mean) / spread for v in row]
    if gain is not None:
        out = [g * v for g, v in zip(gain, out, strict=True)]
    return out if shift is None else add(out, shift)


def rms_norm(row, gain=None):
    """One word's vector divided by its typical size. No mean is taken away, and there is no shift."""
    size = math.sqrt(sum(v * v for v in row) / len(row) + EPS)
    out = [v / size for v in row]
    return out if gain is None else [g * v for g, v in zip(gain, out, strict=True)]


def pre_norm(X, part, norm=layer_norm):
    """X + part(norm(X)), one row per word. The rows themselves are never normalised."""
    changes = part([norm(row) for row in X])
    return [add(row, change) for row, change in zip(X, changes, strict=True)]


def post_norm(X, part, norm=layer_norm):
    """norm(X + part(X)), the order of the 2017 paper."""
    return [norm(add(row, change)) for row, change in zip(X, part(X), strict=True)]


# ---------- a stack to measure ----------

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


def make_layers(depth=12, width=16, size=0.5, seed=1):
    """depth square tables of random weights. size 1 is Xavier's size, 1 / sqrt(width). Ours is half of it."""
    g = normals(seed)
    return [[[size / math.sqrt(width) * next(g) for _ in range(width)] for _ in range(width)] for _ in range(depth)]


def sample(width=16, seed=50):
    """A random row, stretched to a typical size of exactly 1."""
    g = normals(seed)
    row = [next(g) for _ in range(width)]
    size = typical(row)
    return [v / size for v in row]


def layer(W, x):
    """One small layer: a weighted sum per neuron, bent by tanh."""
    return [math.tanh(sum(map(mul, weights, x))) for weights in W]


def layer_back(W, h, blame):
    """The blame of the layer's output h, handed back to its input. Backpropagation through one layer."""
    scores = [b * (1 - v * v) for b, v in zip(blame, h)]             # through tanh
    out = [0.0] * len(W[0])
    for s, weights in zip(scores, W):
        out = [o + s * w for o, w in zip(out, weights)]
    return out


def layer_norm_back(x, blame):
    """The blame of layer_norm(x), handed back to x."""
    mean, n = sum(x) / len(x), len(x)
    spread = math.sqrt(sum((v - mean) ** 2 for v in x) / n + EPS)
    y = [(v - mean) / spread for v in x]
    level, along = sum(blame) / n, sum(map(mul, blame, y)) / n
    return [(b - level - along * v) / spread for b, v in zip(blame, y)]


def nudged(f, x, blame, eps=1e-5):
    """The blame of f(x), handed back to x, measured by moving one number at a time. Slow, and good for checks."""
    out = []
    for i in range(len(x)):
        up, down = list(x), list(x)
        up[i] += eps
        down[i] -= eps
        out.append(sum(b * (p - q) for b, p, q in zip(blame, f(up), f(down))) / (2 * eps))
    return out


def forward(layers, x, wiring):
    """All values on the way up. A step is (what went into the layer, what the layer said, what left the block)."""
    steps = []
    for W in layers:
        read = layer_norm(x) if wiring in ("pre", "norm") else x
        said = layer(W, read)
        left = said if wiring in ("plain", "norm") else add(x, said)
        steps.append((x, said, left))
        x = layer_norm(left) if wiring == "post" else left
    return steps, x


def backward(layers, steps, blame, wiring):
    """The blame that arrives at the entrance of every block, first block first. Also the blame of what each layer said."""
    arrived, of_said = [], []
    for W, (x, said, left) in zip(reversed(layers), reversed(steps)):
        if wiring == "post":
            blame = layer_norm_back(left, blame)
        of_said.append(blame)
        back = layer_back(W, said, blame)
        if wiring in ("pre", "norm"):
            back = layer_norm_back(x, back)
        blame = back if wiring in ("plain", "norm") else add(blame, back)
        arrived.append(blame)
    return arrived[::-1], of_said[::-1]


def there_and_back(layers, x, blame, wiring):
    """The size of the signal after 0, 1, 2, ... layers, the size of the blame at the same places, and the output."""
    steps, out = forward(layers, x, wiring)
    arrived, _ = backward(layers, steps, blame, wiring)
    signal = [typical(x)] + [typical(s[0]) for s in steps[1:]] + [typical(out)]
    return signal, [typical(b) for b in arrived] + [typical(blame)], out


def likeness(a, b):
    """The cosine of two rows: 1 for the same direction, about 0 for nothing in common."""
    return sum(map(mul, a, b)) / (len(a) * typical(a) * typical(b))


# ---------- a stack that learns ----------

def task(rows=24, width=8, seed=3):
    """Made-up examples: the target is |first input| - 0.8, plus half the second. A straight line cannot fit it."""
    g = normals(seed)
    xs = [[next(g) for _ in range(width)] for _ in range(rows)]
    return xs, [abs(x[0]) - 0.8 + 0.5 * x[1] for x in xs]


def learn(wiring, depth=12, size=0.5, seed=1, steps=30, rate=0.05, width=8):
    """Train the stack and one output neuron. Returns the loss before every step, and after the last one."""
    layers, v = make_layers(depth, width, size, seed), [w / math.sqrt(width) for w in sample(width, seed + 90)]
    (xs, targets), losses = task(width=width), []
    for step in range(steps + 1):
        loss, gv = 0.0, [0.0] * width
        slopes = [[[0.0] * width for _ in range(width)] for _ in range(depth)]
        for x, t in zip(xs, targets):
            trail, last = forward(layers, x, wiring)
            out = layer_norm(last) if wiring == "pre" else last       # a pre-norm stack needs one final norm
            miss = sum(map(mul, v, out)) - t
            loss += miss * miss / len(xs)
            c = 2 * miss / len(xs)
            gv = [g + c * o for g, o in zip(gv, out)]
            blame = [c * w for w in v]
            if wiring == "pre":
                blame = layer_norm_back(last, blame)
            _, of_said = backward(layers, trail, blame, wiring)
            for table, b, (entered, said, _) in zip(slopes, of_said, trail):
                read = layer_norm(entered) if wiring in ("pre", "norm") else entered
                for j, (bj, hj) in enumerate(zip(b, said)):
                    s = bj * (1 - hj * hj)
                    table[j] = [g + s * r for g, r in zip(table[j], read)]
        losses.append(loss)
        if step < steps:
            layers = [[[w - rate * g for w, g in zip(ws, gs)] for ws, gs in zip(W, G)] for W, G in zip(layers, slopes)]
            v = [w - rate * g for w, g in zip(v, gv)]
    return losses
