"""A deep next-letter network that can be opened up: every score, every value and every slope, layer by layer,
with or without batch normalisation.

Used by the lesson "Activations, gradients and normalisation". widgets/batchnorm-and-activations.js holds a JavaScript
copy of this file and of make_names in names_lab.py: change them together. Standard library only.

A batch is a table: one row per example, one column per neuron. A net is a dictionary:
  layers   one table of weights per layer: layers[i][neuron][input]. The last layer has one neuron per symbol.
  gain, shift        one number per hidden neuron and layer. Used only with normalisation
  means, spreads     running averages of each neuron's batch mean and batch variance, for use after training
"""
import math
from operator import mul

EPS = 1e-5
CONTEXT, CODE, WIDTH, DEPTH = 3, 4, 20, 5          # letters read, numbers per letter, neurons per layer, hidden layers


# ---------- random numbers and data ----------

def draws(seed):
    """Random numbers between 0 and 1. The same seed gives the same numbers everywhere."""
    state = seed * 7919 + 1
    for _ in range(3):
        state = state * 16807 % 2147483647
    while True:
        state = state * 16807 % 2147483647
        yield state / 2147483647


def normals(seed):
    """Bell-shaped random numbers with typical size 1."""
    r = draws(seed)
    while True:
        yield math.sqrt(-2 * math.log(next(r))) * math.cos(2 * math.pi * next(r))


STARTS = ["b", "d", "f", "g", "k", "l", "m", "n", "r", "s", "t", "v", "z", "th", "sh"]
MIDDLES = ["l", "m", "n", "r", "v", "d", "th", "nd", "rn", "ll"]
ENDS = ["", "", "", "n", "r", "s", "l", "th"]
VOWELS = [["e", "i"], ["a", "o", "u"]]
SYMBOLS = list(".abdefghiklmnorstuvz")             # "." marks the start and the end of a name


def make_names(how_many, seed=1):
    """Made-up names from syllables, with the rule of the bigram lesson: all vowels bright, or all dark."""
    r, names = draws(seed), []
    choose = lambda options: options[int(next(r) * len(options))]
    while len(names) < how_many:
        vowels = VOWELS[0 if next(r) < 0.5 else 1]
        name = (choose(STARTS) if next(r) < 0.85 else "") + choose(vowels)
        for _ in range(1 if next(r) < 0.6 else 2):
            name += choose(MIDDLES) + choose(vowels)
        names.append(name + choose(ENDS))
    return names


def examples(names):
    """(the three letters before, the number of the letter that came), for every letter and every end mark."""
    out = []
    for name in names:
        text = "." * CONTEXT + name + "."
        out += [(text[i - CONTEXT:i], SYMBOLS.index(text[i])) for i in range(CONTEXT, len(text))]
    return out


def codes(seed=5):
    """Four fixed random numbers for each letter. A real model would learn them."""
    g = normals(seed)
    return {s: [next(g) for _ in range(CODE)] for s in SYMBOLS}


LETTERS = codes()
TRAIN, HELD = examples(make_names(400, 1)), examples(make_names(60, 2))


def table_of(pairs):
    """Examples as the network reads them: 12 numbers per row, and the list of right answers."""
    return [[v for letter in before for v in LETTERS[letter]] for before, _ in pairs], [answer for _, answer in pairs]


def batch(r, size=32):
    """A random batch of training examples. r = draws(seed)."""
    return table_of([TRAIN[int(next(r) * len(TRAIN))] for _ in range(size)])


# ---------- the network ----------

def tanh_slope(z, h):
    return 1 - h * h


def relu(z):
    return z if z > 0 else 0.0


def relu_slope(z, h):
    return 1.0 if z > 0 else 0.0


BENDS = {"tanh": (math.tanh, tanh_slope), "relu": (relu, relu_slope)}


def new_net(scale, seed=1, activation="tanh", norm=False, last=0.1):
    """Weights of size scale / root(inputs). scale=1 is Xavier. The last layer is made `last` times as large."""
    g, layers, inputs = normals(seed + 40), [], CONTEXT * CODE
    for i in range(DEPTH + 1):
        size = (scale if i < DEPTH else last) / math.sqrt(inputs)
        layers.append([[size * next(g) for _ in range(inputs)] for _ in range(WIDTH if i < DEPTH else len(SYMBOLS))])
        inputs = WIDTH
    return {"layers": layers, "activation": activation, "norm": norm,
            "gain": [[1.0] * WIDTH for _ in range(DEPTH)], "shift": [[0.0] * WIDTH for _ in range(DEPTH)],
            "means": [[0.0] * WIDTH for _ in range(DEPTH)], "spreads": [[1.0] * WIDTH for _ in range(DEPTH)]}


def normalise(z):
    """Every column on its own: minus its mean, divided by its standard deviation. Returns the table, means, variances."""
    n = len(z)
    columns, means, spreads = [], [], []
    for column in zip(*z):
        mean = sum(column) / n
        spread = sum((v - mean) ** 2 for v in column) / n
        root = math.sqrt(spread + EPS)
        columns.append([(v - mean) / root for v in column])
        means.append(mean)
        spreads.append(spread)
    return [list(row) for row in zip(*columns)], means, spreads


def forward(net, x, training=True):
    """Everything the network computes for a batch. training=False uses the running averages, not the batch."""
    bend, _ = BENDS[net["activation"]]
    log = {"read": [x], "z": [], "u": [], "s": [], "h": [], "stats": []}
    for i, layer in enumerate(net["layers"]):
        z = [[sum(map(mul, w, row)) for w in layer] for row in log["read"][-1]]
        if i == DEPTH:
            log["out"] = z
            return log
        u = s = z
        if net["norm"]:
            if training:
                u, means, spreads = normalise(z)
            else:
                means, spreads = net["means"][i], net["spreads"][i]
                u = [[(v - m) / math.sqrt(sp + EPS) for v, m, sp in zip(row, means, spreads)] for row in z]
            log["stats"].append((means, spreads))
            s = [[g * v + b for g, v, b in zip(net["gain"][i], row, net["shift"][i])] for row in u]
        h = [[bend(v) for v in row] for row in s]
        for name, table in (("z", z), ("u", u), ("s", s), ("h", h), ("read", h)):
            log[name].append(table)


def shares(row):
    """Softmax: scores become probabilities."""
    top = max(row)
    e = [math.exp(v - top) for v in row]
    total = sum(e)
    return [v / total for v in e]


def loss_of(out, answers):
    """The average of -log(probability of the right letter)."""
    return -sum(math.log(max(shares(row)[a], 1e-300)) for row, a in zip(out, answers)) / len(answers)


def backward(net, log, answers):
    """The slope of the loss for every weight, gain and shift. blame[i] is the slope for the values h of hidden layer i."""
    _, slope = BENDS[net["activation"]]
    n = len(answers)
    d = [[(p - (j == a)) / n for j, p in enumerate(shares(row))] for row, a in zip(log["out"], answers)]
    grads, gains, shifts, blame = [], [], [], []
    for i in range(DEPTH, -1, -1):
        if i < DEPTH:
            blame.append(d)
            d = [[b * slope(s, h) for b, s, h in zip(*rows)] for rows in zip(d, log["s"][i], log["h"][i])]
            if net["norm"]:
                columns = []
                for j, (dc, uc) in enumerate(zip(zip(*d), zip(*log["u"][i]))):
                    all_d, all_du = sum(dc), sum(map(mul, dc, uc))
                    shifts.append(all_d)
                    gains.append(all_du)
                    k = net["gain"][i][j] / math.sqrt(log["stats"][i][1][j] + EPS)
                    columns.append([k * (v - all_d / n - u * all_du / n) for v, u in zip(dc, uc)])
                d = [list(row) for row in zip(*columns)]
        reads = list(zip(*log["read"][i]))
        by_neuron = list(zip(*d))
        grads.append([[sum(map(mul, dc, column)) for column in reads] for dc in by_neuron])
        if i:
            into = list(zip(*net["layers"][i]))                 # the weights that leave each neuron of the layer below
            d = [[sum(map(mul, row, w)) for w in into] for row in d]
    pack = lambda flat: [flat[k:k + WIDTH] for k in range(0, len(flat), WIDTH)][::-1]
    return {"layers": grads[::-1], "gain": pack(gains), "shift": pack(shifts), "blame": blame[::-1]}


def step(net, grads, rate):
    """Move every number a little against its slope. Changes the net."""
    for name in ("layers", "gain", "shift"):
        if name == "layers":
            for layer, layer_g in zip(net[name], grads[name]):
                for k, (ws, gs) in enumerate(zip(layer, layer_g)):
                    layer[k] = [w - rate * g for w, g in zip(ws, gs)]
        elif net["norm"]:
            net[name] = [[w - rate * g for w, g in zip(ws, gs)] for ws, gs in zip(net[name], grads[name])]


def remember(net, log, momentum=0.1):
    """Keep running averages of the batch means and variances, for use after training."""
    n = len(log["out"])
    for i, (means, spreads) in enumerate(log["stats"]):
        net["means"][i] = [(1 - momentum) * old + momentum * new for old, new in zip(net["means"][i], means)]
        net["spreads"][i] = [(1 - momentum) * old + momentum * new * n / (n - 1) for old, new in zip(net["spreads"][i], spreads)]


def train(net, steps=60, rate=0.3, seed=9, size=32):
    """Plain gradient descent on random batches. Returns the loss of every batch."""
    r, losses = draws(seed), []
    for _ in range(steps):
        x, answers = batch(r, size)
        log = forward(net, x)
        losses.append(loss_of(log["out"], answers))
        remember(net, log)
        step(net, backward(net, log, answers), rate)
    return losses


def held_loss(net, training=False):
    x, answers = table_of(HELD)
    return loss_of(forward(net, x, training)["out"], answers)


# ---------- instruments ----------

def flat(table):
    return [v for row in table for v in row]


def spread(numbers):
    """The standard deviation: the typical distance from the mean."""
    mean = sum(numbers) / len(numbers)
    return math.sqrt(sum((v - mean) ** 2 for v in numbers) / len(numbers))


def size(numbers):
    """The typical size: square, average, take the root."""
    return math.sqrt(sum(v * v for v in numbers) / len(numbers))
