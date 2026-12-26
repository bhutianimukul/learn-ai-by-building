"""A whole GPT with plain lists: symbols in, scores for the next symbol out. And its training, with backward passes by hand.

Built by the lessons "Assembling a GPT" (the forward pass) and "Training microgpt" (everything below "training").
It stands on attention.py, residual_stack.py, feed_forward.py and names_lab.py. In a cell, load all of them first:
uses="attention,residual_stack,feed_forward,names_lab,micro_gpt". Standard library only.

    model = new_gpt()                       # random numbers: d=12, 3 heads, 2 blocks, room for 12 symbols
    scores = gpt(model, encode(".mi"))      # one row of 20 scores per symbol. The last row is about the next letter
    probs = next_letter(model, ".mi")       # {symbol: probability}
    losses = train(model, TRAIN[:200])      # changes the model, returns the loss of every step

The trained model of the lessons is in micro_gpt_weights.py: trained_gpt().
widgets/gpt-logic.js holds a JavaScript copy: change both together.

A model is a dictionary. Every table is a list of rows, d numbers per row:
  E  a row per symbol      P  a row per position      U  a row per symbol, for the scores at the end
  blocks: Q K V O (d rows each), keys and values (4 * d rows each, a row per hidden neuron)
"""
import math
from operator import mul

try:                                        # in a terminal; on the page the other files have already run
    from attention import hide_future, matmul, softmax, softmax_rows, transpose
    from feed_forward import dot, feed_forward, relu
    from names_lab import HELD, SYMBOLS, TRAIN, dice
    from residual_stack import add, layer_norm, layer_norm_back, pre_norm
except ImportError:
    pass

ID = {symbol: i for i, symbol in enumerate(SYMBOLS)}            # "." is 0, "a" is 1, ...


def encode(text):
    return [ID[s] for s in text]


# ---------- the model ----------

def new_gpt(d=12, heads=3, layers=2, context=12, seed=1):
    """All tables with small random numbers."""
    roll = dice(seed)
    table = lambda rows, size: [[(2 * roll() - 1) * size for _ in range(d)] for _ in range(rows)]
    wide = 1.7 / math.sqrt(d)                                   # a typical size of 1 / sqrt(d): Xavier
    return {"heads": heads, "E": table(len(SYMBOLS), 0.2), "P": table(context, 0.2),
            "blocks": [{"Q": table(d, wide), "K": table(d, wide), "V": table(d, wide), "O": table(d, wide / 4),
                        "keys": table(4 * d, wide), "values": table(4 * d, wide / 8)} for _ in range(layers)],
            "U": table(len(SYMBOLS), 0.1)}


def tables(model):
    """Every table of the model, in a fixed order. They are the model's own lists, not copies."""
    parts = ("Q", "K", "V", "O", "keys", "values")
    return [model["E"], model["P"], *(block[name] for block in model["blocks"] for name in parts), model["U"]]


def count(model):
    """How many trained numbers."""
    return sum(len(row) for table in tables(model) for row in table)


def cut(table, h):
    """One wide table into h narrow ones."""
    size = len(table[0]) // h
    return [[row[i * size:(i + 1) * size] for row in table] for i in range(h)]


def multi_head(X, block, h):
    """Attention with h heads: multiply once, cut, attend, join, mix."""
    Q, K, V = (cut(matmul(X, transpose(block[name])), h) for name in "QKV")
    outs = []
    for q, k, v in zip(Q, K, V):
        root = math.sqrt(len(k[0]))
        scores = [[s / root for s in row] for row in matmul(q, transpose(k))]
        outs.append(matmul(softmax_rows(hide_future(scores)), v))
    joined = [[x for part in row for x in part] for row in zip(*outs)]
    return matmul(joined, transpose(block["O"]))


def run_block(X, block, h):
    """Attention, then feed-forward. Each reads a normalised copy and adds to the row."""
    X = pre_norm(X, lambda rows: multi_head(rows, block, h))
    return pre_norm(X, lambda rows: feed_forward(rows, block["keys"], block["values"], act=relu))


def gpt(model, ids):
    """Symbol numbers in, one row of scores per symbol out."""
    if len(ids) > len(model["P"]):
        raise ValueError(f"{len(ids)} symbols, but the model has only {len(model['P'])} positions")
    X = [add(model["E"][i], model["P"][t]) for t, i in enumerate(ids)]
    for block in model["blocks"]:
        X = run_block(X, block, model["heads"])
    return matmul([layer_norm(row) for row in X], transpose(model["U"]))


def next_letter(model, text):
    """{symbol: probability} for what comes after the text. Start a name with "."."""
    return dict(zip(SYMBOLS, softmax(gpt(model, encode(text))[-1])))


# ---------- training ----------

def example(name):
    """What the model reads, and what it should say at each place: the same text, one symbol later."""
    ids = encode("." + name + ".")
    return ids[:-1], ids[1:]


def push_back(blames, rows, W, slopes):
    """Back through y = W · x, for every word. Adds blame × input to the slopes of W, returns the blame of the inputs."""
    for blame, x in zip(blames, rows):
        for i, b in enumerate(blame):
            if b:
                slopes[i] = [s + b * v for s, v in zip(slopes[i], x)]
    columns = list(zip(*W))
    return [[sum(map(mul, column, blame)) for column in columns] for blame in blames]


def attention_forward(A, block, h):
    """multi_head, but it keeps what the way back needs."""
    Q, K, V = ([[sum(map(mul, w, a)) for w in block[name]] for a in A] for name in "QKV")
    size = len(Q[0]) // h
    root, heads, joined = math.sqrt(size), [], [[] for _ in A]
    for i in range(h):
        q, k, v = ([row[i * size:(i + 1) * size] for row in table] for table in (Q, K, V))
        shares = [softmax([sum(map(mul, q[t], k[j])) / root for j in range(t + 1)]) for t in range(len(A))]
        for t, share in enumerate(shares):
            joined[t] += [sum(map(mul, share, column)) for column in zip(*v[:t + 1])]
        heads.append((q, k, v, shares))
    return heads, joined, [[sum(map(mul, w, j)) for w in block["O"]] for j in joined]


def attention_back(blames, A, block, slopes, heads, joined):
    """The blame of what attention said, handed back to its input A."""
    to_joined = push_back(blames, joined, block["O"], slopes["O"])
    size, n = len(heads[0][0][0]), len(A)
    root = math.sqrt(size)
    to_q, to_k, to_v = ([[] for _ in A] for _ in range(3))
    for i, (q, k, v, shares) in enumerate(heads):
        bq, bk, bv = ([[0.0] * size for _ in range(n)] for _ in range(3))
        for t in range(n):
            blame, share = to_joined[t][i * size:(i + 1) * size], shares[t]
            worth = [sum(map(mul, blame, v[j])) for j in range(t + 1)]          # what one more share of word j does
            mean = sum(map(mul, share, worth))
            for j, (s, w) in enumerate(zip(share, worth)):
                bv[j] = [x + s * b for x, b in zip(bv[j], blame)]
                c = s * (w - mean) / root                                       # the blame of score (t, j)
                bq[t] = [x + c * y for x, y in zip(bq[t], k[j])]
                bk[j] = [x + c * y for x, y in zip(bk[j], q[t])]
        for whole, part in ((to_q, bq), (to_k, bk), (to_v, bv)):
            for t in range(n):
                whole[t] += part[t]
    parts = [push_back(b, A, block[name], slopes[name]) for name, b in (("Q", to_q), ("K", to_k), ("V", to_v))]
    return [[x + y + z for x, y, z in zip(*rows)] for rows in zip(*parts)]


def neurons_forward(B, block):
    """feed_forward with ReLU, but it keeps the hidden numbers."""
    hidden, said = [], []
    for b in B:
        on = [(j, z) for j, w in enumerate(block["keys"]) if (z := sum(map(mul, w, b))) > 0]
        out = [0.0] * len(b)
        for j, z in on:
            out = [o + z * v for o, v in zip(out, block["values"][j])]
        hidden.append(on)
        said.append(out)
    return hidden, said


def neurons_back(blames, B, block, slopes, hidden):
    out = []
    for blame, b, on in zip(blames, B, hidden):
        back = [0.0] * len(b)
        for j, z in on:                                         # a silent neuron gets no blame
            row = block["values"][j]
            g = sum(map(mul, blame, row))
            slopes["values"][j] = [s + z * x for s, x in zip(slopes["values"][j], blame)]
            slopes["keys"][j] = [s + g * x for s, x in zip(slopes["keys"][j], b)]
            back = [s + g * w for s, w in zip(back, block["keys"][j])]
        out.append(back)
    return out


def zeros(model):
    """A model of the same shape, full of 0: the place for the slopes."""
    empty = lambda table: [[0.0] * len(row) for row in table]
    return {"heads": model["heads"], "E": empty(model["E"]), "P": empty(model["P"]), "U": empty(model["U"]),
            "blocks": [{name: empty(table) for name, table in block.items()} for block in model["blocks"]]}


def learn_from(model, ids, answers, slopes, weight=1.0):
    """One text forward and back. Adds weight × its slopes to `slopes`, returns the sum of its losses."""
    h, trail = model["heads"], []
    X = [add(model["E"][i], model["P"][t]) for t, i in enumerate(ids)]
    for block in model["blocks"]:
        A = [layer_norm(x) for x in X]
        heads, joined, said = attention_forward(A, block, h)
        Y = [add(x, s) for x, s in zip(X, said)]
        B = [layer_norm(y) for y in Y]
        hidden, more = neurons_forward(B, block)
        trail.append((X, A, heads, joined, Y, B, hidden))
        X = [add(y, m) for y, m in zip(Y, more)]
    last = [layer_norm(x) for x in X]
    loss, blames = 0.0, []
    for row, answer in zip(last, answers):
        p = softmax([sum(map(mul, u, row)) for u in model["U"]])
        loss -= math.log(p[answer])
        p[answer] -= 1                                          # what it said, minus what happened
        blames.append([weight * v for v in p])
    # and back, in the opposite order
    back = [layer_norm_back(x, b) for x, b in zip(X, push_back(blames, last, model["U"], slopes["U"]))]
    for block, mine, (X, A, heads, joined, Y, B, hidden) in zip(reversed(model["blocks"]), reversed(slopes["blocks"]), reversed(trail)):
        extra = neurons_back(back, B, block, mine, hidden)
        back = [add(b, layer_norm_back(y, e)) for b, y, e in zip(back, Y, extra)]
        extra = attention_back(back, A, block, mine, heads, joined)
        back = [add(b, layer_norm_back(x, e)) for b, x, e in zip(back, X, extra)]
    for t, (i, b) in enumerate(zip(ids, back)):                 # the plus hands the same blame to both rows
        slopes["E"][i] = add(slopes["E"][i], b)
        slopes["P"][t] = add(slopes["P"][t], b)
    return loss


def batch_slopes(model, names):
    """(mean loss per symbol, the slopes of that mean) for a few names."""
    pairs, slopes = [example(name) for name in names], zeros(model)
    n = sum(len(answers) for _, answers in pairs)
    return sum(learn_from(model, ids, answers, slopes, 1 / n) for ids, answers in pairs) / n, slopes


def new_memory(model):
    """What Adam remembers: a running mean and a running mean square for every number."""
    return {"t": 0, "m": tables(zeros(model)), "s": tables(zeros(model))}


def adam(model, slopes, memory, rate, b1=0.9, b2=0.99, eps=1e-8):
    """One step for every number of the model, in place."""
    memory["t"] += 1
    fair1, fair2 = 1 - b1 ** memory["t"], 1 - b2 ** memory["t"]
    c1, c2, r = 1 - b1, 1 - b2, rate / fair1
    for table, gs, ms, ss in zip(tables(model), tables(slopes), memory["m"], memory["s"]):
        for i, g in enumerate(gs):
            ms[i] = m = [b1 * a + c1 * x for a, x in zip(ms[i], g)]
            ss[i] = s = [b2 * a + c2 * x * x for a, x in zip(ss[i], g)]
            table[i] = [w - r * a / (math.sqrt(v / fair2) + eps) for w, a, v in zip(table[i], m, s)]


def train(model, names, batch=4, rate=0.01, passes=1, last=0.1, seed=5, report=None):
    """Shuffle the names, take `batch` at a time, step. The rate falls in a straight line to last × rate."""
    roll, memory, losses = dice(seed), new_memory(model), []
    total = passes * (len(names) // batch)
    while len(losses) < total:
        order = sorted(names, key=lambda _: roll())
        for k in range(0, len(names) - batch + 1, batch):
            loss, slopes = batch_slopes(model, order[k:k + batch])
            adam(model, slopes, memory, rate * (1 - (1 - last) * len(losses) / total))
            losses.append(loss)
            if report:
                report(len(losses), total, loss)
    return losses


LEVELS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz"


def pack(model):
    """The model as short text: one character per number, 62 levels. Per table: (the largest size, the characters)."""
    out = []
    for table in tables(model):
        top = max(abs(v) for row in table for v in row)
        out.append((round(top, 4), "".join(LEVELS[round((v / top + 1) * 30.5)] for row in table for v in row)))
    return out


def unpack(packed, **sizes):
    """The reverse of pack, up to rounding. sizes: the ones the model was made with, when they are not the defaults."""
    model = new_gpt(**sizes)
    for table, (top, text) in zip(tables(model), packed, strict=True):
        values = iter(text)
        for i, row in enumerate(table):
            table[i] = [(LEVELS.index(next(values)) / 30.5 - 1) * top for _ in row]
    return model


def names_loss(model, names):
    """The mean loss per symbol, end marks included. Forward only."""
    total = n = 0
    for name in names:
        ids, answers = example(name)
        for row, answer in zip(gpt(model, ids), answers):
            total -= math.log(softmax(row)[answer])
            n += 1
    return total / n
