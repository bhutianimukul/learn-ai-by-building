# The small network of "An MLP language model": three letters in, probabilities for the next symbol out.
# It uses the names, the dice and pick() of names_lab.py. In a cell, load both: uses="names_lab,name_net".
# widgets/mlp-language-model.js holds a copy of everything here. Plain Python, no packages.
import math
from operator import mul

try:                                        # in a terminal; on the page names_lab.py has already run
    from names_lab import SYMBOLS, dice, follows, pick
except ImportError:
    pass

ID = {symbol: i for i, symbol in enumerate(SYMBOLS)}        # "." is 0, "a" is 1, ...


def dot(a, b):
    return sum(map(mul, a, b))


def softmax(scores):
    top = max(scores)
    e = [math.exp(s - top) for s in scores]
    total = sum(e)
    return [v / total for v in e]


def examples(names, back=3):
    """(the ids of the last `back` symbols, the id of the symbol that came)"""
    return [([ID[s] for s in before], ID[after]) for name in names for before, after in follows(name, back)]


def new_net(back=3, dim=3, hidden=16, seed=1, bend=True):
    """Three tables of small random numbers. The last number of each row of H and O is a bias, and starts at 0."""
    roll = dice(seed)
    small = lambda size: (roll() * 2 - 1) * size
    joined = back * dim
    return {
        "E": [[small(1) for _ in range(dim)] for _ in SYMBOLS],                                     # a row for each symbol
        "H": [[small(1 / math.sqrt(joined)) for _ in range(joined)] + [0.0] for _ in range(hidden)],  # a row for each hidden neuron
        "O": [[small(0.1) for _ in range(hidden)] + [0.0] for _ in SYMBOLS],                        # a row for each possible answer
        "bend": bend,                                                                               # False: no tanh
    }


def size_of(net):
    return sum(len(row) for name in "EHO" for row in net[name])


def forward(net, context):
    x = [v for symbol in context for v in net["E"][symbol]] + [1.0]
    h = [dot(row, x) for row in net["H"]]
    if net["bend"]:
        h = [math.tanh(v) for v in h]
    h.append(1.0)
    return x, h, softmax([dot(row, h) for row in net["O"]])


def slopes(net, context, answer):
    """How the loss of one example changes with every number: one table of slopes for each table of the net."""
    x, h, p = forward(net, context)
    blame = p[:]
    blame[answer] -= 1                                                  # what it said, minus what happened
    to_h = [dot(blame, column) for column in zip(*net["O"])][:-1]
    if net["bend"]:
        to_h = [g * (1 - v * v) for g, v in zip(to_h, h)]               # the slope of tanh is 1 - tanh²
    to_x = [dot(to_h, column) for column in zip(*net["H"])]
    dim = len(net["E"][0])
    E = [[0.0] * dim for _ in SYMBOLS]
    for place, symbol in enumerate(context):                            # a letter may stand in two places: add
        part = to_x[place * dim:(place + 1) * dim]
        E[symbol] = [a + b for a, b in zip(E[symbol], part)]
    return {"E": E, "H": [[g * v for v in x] for g in to_h], "O": [[g * v for v in h] for g in blame]}


def step(net, context, answer, rate):
    """One example: move every number a little against its slope. Returns the loss before the move."""
    x, h, p = forward(net, context)
    loss = -math.log(p[answer])
    blame = p[:]
    blame[answer] -= 1
    to_h = [dot(blame, column) for column in zip(*net["O"])][:-1]
    if net["bend"]:
        to_h = [g * (1 - v * v) for g, v in zip(to_h, h)]
    to_x = [dot(to_h, column) for column in zip(*net["H"])]
    move(net["O"], blame, h, rate)
    move(net["H"], to_h, x, rate)
    dim = len(net["E"][0])
    for place, symbol in enumerate(context):
        part = to_x[place * dim:(place + 1) * dim]
        net["E"][symbol] = [w - rate * g for w, g in zip(net["E"][symbol], part)]
    return loss


def move(table, blames, inputs, rate):
    """For each row: every weight moves against (the blame of its neuron) x (the input it was multiplied with)."""
    for i, g in enumerate(blames):
        table[i] = [w - rate * g * v for w, v in zip(table[i], inputs)]


def train(net, data, passes=1, seed=5):
    """One random example at a time. The rate falls in a straight line from 0.1 to 0.01."""
    roll, steps = dice(seed), int(len(data) * passes)
    for t in range(steps):
        context, answer = data[int(roll() * len(data))]
        step(net, context, answer, 0.1 - 0.09 * t / steps)
    return net


def net_loss(net, data):
    return sum(-math.log(forward(net, context)[2][answer]) for context, answer in data) / len(data)


def net_probs(net, before):
    """`before` as text, for example "fen". Returns {symbol: probability}."""
    return dict(zip(SYMBOLS, forward(net, [ID[s] for s in before])[2]))


def net_name(net, roll, back=3, limit=40):
    """Write one name, letter by letter."""
    before, out = "." * back, ""
    while len(out) < limit:
        letter = pick(net_probs(net, before), roll())
        if letter == ".":
            break
        out += letter
        before = before[1:] + letter
    return out
