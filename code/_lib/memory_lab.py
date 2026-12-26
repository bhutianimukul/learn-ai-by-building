"""Two cells that read a sequence one symbol at a time: a plain RNN and an LSTM, with their backward passes.

Used by the lesson "RNNs and LSTMs". widgets/rnns-and-lstms.js holds a JavaScript copy of the forward passes and of
fade(): change them together. Standard library only.

A net is a dictionary: kind ("rnn" or "lstm"), width n, and tables of weights:
  x   one row per symbol: what this symbol adds to the scores (a lookup, the same as a one-hot vector times a matrix)
  h   one row per score: the weights for the last state          b   one bias per score
  y   one row per output symbol, y_b its biases
An RNN has n scores. An LSTM has 4n: n for each of forget, input, new content and output.
"""
import math
from operator import mul


def draws(seed):
    """Random numbers between 0 and 1. The same seed gives the same numbers everywhere."""
    state = seed * 7919 + 1
    for _ in range(3):
        state = state * 16807 % 2147483647
    while True:
        state = state * 16807 % 2147483647
        yield state / 2147483647


def normals(seed):
    r = draws(seed)
    while True:
        yield math.sqrt(-2 * math.log(next(r))) * math.cos(2 * math.pi * next(r))


def sigmoid(z):
    return 1 / (1 + math.exp(-z)) if z > -700 else 0.0


def dot(a, b):
    return sum(map(mul, a, b))


def new_net(kind, symbols, n=8, seed=1, scale=1.0, forget=1.0):
    """Weights of typical size scale / root(n). forget is the starting bias of the LSTM's forget gate."""
    g, scores = normals(seed + 60), n if kind == "rnn" else 4 * n
    table = lambda rows, columns, size: [[size * next(g) for _ in range(columns)] for _ in range(rows)]
    return {"kind": kind, "n": n, "x": table(symbols, scores, 0.5), "h": table(scores, n, scale / math.sqrt(n)),
            "b": [forget if kind == "lstm" and j < n else 0.0 for j in range(scores)],
            "y": table(symbols, n, 0.1), "y_b": [0.0] * symbols}


def step_scores(net, symbol, h):
    return [a + b + dot(w, h) for a, b, w in zip(net["x"][symbol], net["b"], net["h"])]


def rnn_step(net, symbol, h):
    """The whole RNN: new state = tanh(this symbol + weights x old state + bias)."""
    return [math.tanh(z) for z in step_scores(net, symbol, h)]


def lstm_step(net, symbol, h, c):
    """Returns the new h, the new c, and the four parts: forget, input, new content, output."""
    n, z = net["n"], step_scores(net, symbol, h)
    f, i = [sigmoid(v) for v in z[:n]], [sigmoid(v) for v in z[n:2 * n]]
    g, o = [math.tanh(v) for v in z[2 * n:3 * n]], [sigmoid(v) for v in z[3 * n:]]
    c = [fj * cj + ij * gj for fj, cj, ij, gj in zip(f, c, i, g)]
    return [oj * math.tanh(cj) for oj, cj in zip(o, c)], c, (f, i, g, o)


def read(net, symbols):
    """Read a list of symbol numbers. Returns one record per step; record 0 is the empty start."""
    log = [{"h": [0.0] * net["n"], "c": [0.0] * net["n"]}]
    for s in symbols:
        last = log[-1]
        if net["kind"] == "rnn":
            log.append({"s": s, "h": rnn_step(net, s, last["h"])})
        else:
            h, c, parts = lstm_step(net, s, last["h"], last["c"])
            log.append({"s": s, "h": h, "c": c, "parts": parts})
    return log


def step_back(net, log, t, dh, dc=None):
    """From the slopes for the state after step t to the slopes for the state before it.
    Returns (slopes for the scores, dh before, dc before)."""
    now = log[t]
    if net["kind"] == "rnn":
        dz, dc = [d * (1 - v * v) for d, v in zip(dh, now["h"])], None
    else:
        f, i, g, o = now["parts"]
        bent = [math.tanh(v) for v in now["c"]]
        total = [a + d * oj * (1 - v * v) for a, d, oj, v in zip(dc, dh, o, bent)]
        dz = ([d * cj * fj * (1 - fj) for d, cj, fj in zip(total, log[t - 1]["c"], f)]
              + [d * gj * ij * (1 - ij) for d, gj, ij in zip(total, g, i)]
              + [d * ij * (1 - gj * gj) for d, ij, gj in zip(total, i, g)]
              + [d * v * oj * (1 - oj) for d, v, oj in zip(dh, bent, o)])
        dc = [d * fj for d, fj in zip(total, f)]
    before = [0.0] * net["n"]
    for d, w in zip(dz, net["h"]):
        if d:
            before = [a + d * v for a, v in zip(before, w)]
    return dz, before, dc


def fade(net, symbols):
    """What is left of a slope of size 1 at the last state, 0, 1, 2 ... steps further back.
    RNN: from the last h to every earlier h. LSTM: from the last c to every earlier c."""
    log, n = read(net, symbols), net["n"]
    totals = [0.0] * (len(symbols) + 1)
    for j in range(n):
        one, none = [1.0 if k == j else 0.0 for k in range(n)], [0.0] * n
        dh, dc = (one, None) if net["kind"] == "rnn" else (none, one)
        for back in range(len(symbols) + 1):
            totals[back] += sum(v * v for v in (dh if dc is None else dc))
            if back < len(symbols):
                _, dh, dc = step_back(net, log, len(symbols) - back, dh, dc)
    return [math.sqrt(v / n) for v in totals]


# ---------- training ----------

def shares(row):
    top = max(row)
    e = [math.exp(v - top) for v in row]
    total = sum(e)
    return [v / total for v in e]


def predict(net, h):
    return shares([dot(w, h) + b for w, b in zip(net["y"], net["y_b"])])


def slopes(net, symbols, answers):
    """answers[t] is the symbol to predict after reading symbol t, or None. Returns the summed loss and all slopes."""
    log, loss, n = read(net, symbols), 0.0, net["n"]
    g = {"x": {}, "h": [[0.0] * n for _ in net["h"]], "b": [0.0] * len(net["b"]),
         "y": [[0.0] * n for _ in net["y"]], "y_b": [0.0] * len(net["y_b"])}
    dh, dc = [0.0] * n, [0.0] * n
    for t in range(len(symbols), 0, -1):
        h = log[t]["h"]
        if answers[t - 1] is not None:
            p = predict(net, h)
            loss -= math.log(p[answers[t - 1]])
            for j, pj in enumerate(p):
                d = pj - (j == answers[t - 1])
                g["y_b"][j] += d
                g["y"][j] = [a + d * v for a, v in zip(g["y"][j], h)]
                dh = [a + d * v for a, v in zip(dh, net["y"][j])]
        dz, dh, dc = step_back(net, log, t, dh, dc)
        old = log[t - 1]["h"]
        g["b"] = [a + d for a, d in zip(g["b"], dz)]
        row = g["x"].get(symbols[t - 1])
        g["x"][symbols[t - 1]] = dz if row is None else [a + d for a, d in zip(row, dz)]
        if t > 1:
            g["h"] = [[a + d * v for a, v in zip(row, old)] for row, d in zip(g["h"], dz)]
    return loss, g


def rows_of(net):
    """Every row of weights as (table name, row number). The two bias lists count as one row each."""
    return [(name, k) for name in ("x", "h", "y") for k in range(len(net[name]))] + [("b", None), ("y_b", None)]


def learner(net, rate=0.02, limit=5.0):
    """Returns learn(list of (symbols, answers)): one Adam step on them, with the gradient clipped at `limit`."""
    memory, count = {}, 0

    def learn(examples):
        nonlocal count
        count += 1
        total, sums, spoken = 0.0, {}, 0
        for symbols, answers in examples:
            loss, g = slopes(net, symbols, answers)
            total += loss
            spoken += sum(a is not None for a in answers)
            for name, k in rows_of(net):
                row = g[name] if k is None else g[name].get(k) if name == "x" else g[name][k]
                if row is not None:
                    old = sums.get((name, k))
                    sums[name, k] = row if old is None else [a + b for a, b in zip(old, row)]
        norm = math.sqrt(sum(v * v for row in sums.values() for v in row)) / spoken
        shrink = min(1.0, limit / norm if norm else 1.0) / spoken
        fix_m, fix_v = 1 - 0.9 ** count, 1 - 0.99 ** count
        for name, k in rows_of(net):
            weights = net[name] if k is None else net[name][k]
            m, v = memory.get((name, k)) or ([0.0] * len(weights), [0.0] * len(weights))
            row = sums.get((name, k)) or [0.0] * len(weights)
            m = [0.9 * a + 0.1 * shrink * d for a, d in zip(m, row)]
            v = [0.99 * a + 0.01 * (shrink * d) ** 2 for a, d in zip(v, row)]
            memory[name, k] = m, v
            weights[:] = [w - rate * a / fix_m / (math.sqrt(b / fix_v) + 1e-8) for w, a, b in zip(weights, m, v)]
        return total / spoken

    return learn


def write(net, symbols, r, limit=40):
    """Sample one symbol after another, starting from symbol 0, until symbol 0 comes again. r = draws(seed)."""
    h, c, s, out = [0.0] * net["n"], [0.0] * net["n"], 0, ""
    while len(out) < limit:
        if net["kind"] == "rnn":
            h = rnn_step(net, s, h)
        else:
            h, c, _ = lstm_step(net, s, h, c)
        point, s, edge = next(r), 0, 0.0
        for k, p in enumerate(predict(net, h)):
            edge += p
            if point < edge:
                s = k
                break
        if s == 0:
            break
        out += symbols[s]
    return out


def test_loss(net, examples):
    """The average loss per answer, without learning."""
    total = spoken = 0
    for symbols, answers in examples:
        log = read(net, symbols)
        for t, a in enumerate(answers, 1):
            if a is not None:
                total -= math.log(predict(net, log[t]["h"])[a])
                spoken += 1
    return total / spoken


# ---------- the memory test ----------

def recall_task(r, gap):
    """The first symbol is 0 or 1. Then come `gap` random symbols from 2 to 5. At the end: which one was first?"""
    first = int(next(r) * 2)
    return [first] + [2 + int(next(r) * 4) for _ in range(gap)], [None] * gap + [first]


def recall_test(kind, gap, steps=100, seed=1, forget=1.0, reverse=False):
    """Train on `steps` batches of 8 fresh examples, then return the share of 100 new ones answered right."""
    net, r = new_net(kind, 6, 8, seed, forget=forget), draws(seed + 7)
    learn = learner(net)

    def example():
        symbols, answers = recall_task(r, gap)
        return (symbols[::-1] if reverse else symbols), answers

    for _ in range(steps):
        learn([example() for _ in range(8)])
    right = 0
    for _ in range(100):
        symbols, answers = example()
        p = predict(net, read(net, symbols)[-1]["h"])
        right += p.index(max(p)) == answers[-1]
    return right / 100
