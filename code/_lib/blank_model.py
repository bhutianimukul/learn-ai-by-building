# A very small encoder that fills blanks in names, and its twin that may only look to the left.
# Used by "Encoders: BERT and masked language models". It uses the names and the dice of names_lab.py.
# In a cell, load names_lab, blank_model and (for the finished weights) blank_weights.
# widgets/encoders-and-bert.js holds a copy of forward. Plain Python, no packages.
#
# One attention layer with two heads. A score is query · key / sqrt(4), plus a number for the distance between the two
# places. What a place read is added to what it was (a residual), and one table turns that into 20 scores.
import math
from operator import mul

try:                                        # in a terminal; on the page names_lab.py has already run
    from names_lab import HELD, SYMBOLS, TRAIN, dice
except ImportError:
    pass

MASK = len(SYMBOLS)                         # token 20, written "_". Tokens 0 to 19 are the symbols of names_lab
PAD = len(SYMBOLS) + 1                      # token 21, fills short names up in a batch. It must never be read
TOKENS = SYMBOLS + ["_", "~"]
FAR, WIDTH, HEAD = 6, 8, 4                  # largest distance with its own number, numbers per token, numbers per head


def to_tokens(text):
    """'n_la' -> the ids of . n _ l a . : the dot marks the start and the end."""
    return [0] + [TOKENS.index(s) for s in text] + [0]


def dot(a, b):
    return sum(map(mul, a, b))


def softmax(scores):
    top = max(scores)
    e = [math.exp(s - top) for s in scores]
    total = sum(e)
    return [v / total for v in e]


def new_model(seed=1):
    roll = dice(seed)
    table = lambda rows, columns, size: [[(roll() * 2 - 1) * size for _ in range(columns)] for _ in range(rows)]
    return {"E": table(MASK + 1, WIDTH, 0.5), "O": table(len(SYMBOLS), WIDTH + 1, 0.1),
            "heads": [{"Q": table(HEAD, WIDTH, 0.4), "K": table(HEAD, WIDTH, 0.4), "V": table(HEAD, WIDTH, 0.4),
                       "D": [0.0] * (2 * FAR + 1)} for _ in range(2)]}


def size_of(model):
    count = lambda rows: sum(len(row) for row in rows)
    return count(model["E"]) + count(model["O"]) + sum(count(h[m]) for h in model["heads"] for m in "QKV") + sum(len(h["D"]) for h in model["heads"])


def pack(model):
    """All weights in hundredths, one row per line."""
    heads = [row for h in model["heads"] for row in h["Q"] + h["K"] + h["V"]] + [h["D"] for h in model["heads"]]
    return "\n".join(" ".join(str(round(v * 100)) for v in row) for row in model["E"] + model["O"] + heads)


def unpack(text):
    rows = [[int(v) / 100 for v in line.split()] for line in text.split("\n") if line]
    take = lambda n: [rows.pop(0) for _ in range(n)]
    E, O = take(MASK + 1), take(len(SYMBOLS))
    heads = [{"Q": take(HEAD), "K": take(HEAD), "V": take(HEAD)} for _ in range(2)]
    for h in heads:
        h["D"] = take(1)[0]
    return {"E": E, "O": O, "heads": heads}


def allowed(side, ids, i):
    """The places that place i may look at. 'both': all of them. 'left': itself and earlier ones. Never padding."""
    return [j for j in range(len(ids)) if ids[j] != PAD and (side == "both" or j <= i)]


def distance(i, j):
    return max(-FAR, min(FAR, j - i)) + FAR


def look(model, ids, i, side):
    """Everything that place i does: the places it saw, for each head its query, keys, values, shares and result."""
    places = allowed(side, ids, i)
    xs = [model["E"][ids[j]] for j in places]
    me, heads = model["E"][ids[i]], []
    for h in model["heads"]:
        q = [dot(row, me) for row in h["Q"]]
        ks = [[dot(row, x) for row in h["K"]] for x in xs]
        vs = [[dot(row, x) for row in h["V"]] for x in xs]
        shares = softmax([dot(q, k) / math.sqrt(HEAD) + h["D"][distance(i, j)] for k, j in zip(ks, places)])
        heads.append((q, ks, vs, shares, [dot(shares, column) for column in zip(*vs)]))
    out = [a + b for a, b in zip(heads[0][4] + heads[1][4], me)] + [1.0]
    return places, xs, heads, out


def fill(model, ids, i, side="both"):
    """The probabilities of the 20 symbols for place i."""
    out = look(model, ids, i, side)[3]
    return softmax([dot(row, out) for row in model["O"]])


def learn(model, ids, i, answer, side, rate):
    """One step for one blank. Returns the loss before the step."""
    places, xs, heads, out = look(model, ids, i, side)
    p = softmax([dot(row, out) for row in model["O"]])
    loss = -math.log(max(p[answer], 1e-12))
    blame = p[:]
    blame[answer] -= 1
    to_out = [dot(blame, column) for column in zip(*model["O"])][:-1]
    for r, g in enumerate(blame):
        model["O"][r] = [w - rate * g * v for w, v in zip(model["O"][r], out)]
    E, me = model["E"], xs[places.index(i)]
    to_me = to_out[:]                                                       # the residual hands its slope straight on
    to_xs = [[0.0] * WIDTH for _ in xs]
    for n, h in enumerate(model["heads"]):
        q, ks, vs, shares, _ = heads[n]
        g = to_out[n * HEAD:(n + 1) * HEAD]
        pull = [dot(g, v) for v in vs]
        mean = dot(shares, pull)
        to_scores = [a * (b - mean) for a, b in zip(shares, pull)]          # through softmax
        to_q = [dot(to_scores, column) / math.sqrt(HEAD) for column in zip(*ks)]
        to_me = [a + dot(to_q, column) for a, column in zip(to_me, zip(*h["Q"]))]
        Kc, Vc = list(zip(*h["K"])), list(zip(*h["V"]))
        sum_k, sum_v = [0.0] * WIDTH, [0.0] * WIDTH
        for t, (x, s, a) in enumerate(zip(xs, to_scores, shares)):
            back_k = [s * v / math.sqrt(HEAD) for v in q]
            to_xs[t] = [b + dot(back_k, kc) + a * dot(g, vc) for b, kc, vc in zip(to_xs[t], Kc, Vc)]
            sum_k = [b + s * v for b, v in zip(sum_k, x)]
            sum_v = [b + a * v for b, v in zip(sum_v, x)]
        for r in range(HEAD):
            h["Q"][r] = [w - rate * to_q[r] * v for w, v in zip(h["Q"][r], me)]
            h["K"][r] = [w - rate * q[r] / math.sqrt(HEAD) * v for w, v in zip(h["K"][r], sum_k)]
            h["V"][r] = [w - rate * g[r] * v for w, v in zip(h["V"][r], sum_v)]
        for j, s in zip(places, to_scores):
            h["D"][distance(i, j)] -= rate * s
    for j, slope in zip(places, to_xs):
        E[ids[j]] = [w - rate * s for w, s in zip(E[ids[j]], slope)]
    E[ids[i]] = [w - rate * s for w, s in zip(E[ids[i]], to_me)]
    return loss


def blanks(names):
    """Every way to blank one letter: (ids with a mask, the place, the letter that was there)."""
    out = []
    for name in names:
        ids = to_tokens(name)
        for i in range(1, len(ids) - 1):
            out.append((ids[:i] + [MASK] + ids[i + 1:], i, ids[i]))
    return out


def train_blanks(model, data, steps, side, rate=0.1, seed=3):
    """One random blank at a time. The rate falls in a straight line to a tenth. Returns the mean loss of each tenth."""
    roll, losses = dice(seed), []
    for t in range(steps):
        ids, i, answer = data[int(roll() * len(data))]
        losses.append(learn(model, ids, i, answer, side, rate * (1 - 0.9 * t / steps)))
    part = steps // 10
    return [sum(losses[k * part:(k + 1) * part]) / part for k in range(10)]


def grade(model, data, side):
    """(the share of blanks whose likeliest symbol is right, the perplexity)"""
    right = total = 0
    for ids, i, answer in data:
        p = fill(model, ids, i, side)
        right += p.index(max(p)) == answer
        total -= math.log(p[answer])
    return right / len(data), math.exp(total / len(data))
