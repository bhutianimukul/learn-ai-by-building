"""A bigram model: count which letter follows which, write names from the table, and measure the loss.

Run:  python bigram-model.py      (a few seconds)

Needs only the Python standard library and code/_lib/names_lab.py from this repository.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. count                       4. the loss                       7. the same table by gradient descent
  2. a row as probabilities      5. no end mark                    8. how much to add
  3. write names                 6. one, two, three letters back   9. names against noise

Every number the lesson quotes is asserted here.
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from names_lab import HELD, NAMES, SYMBOLS, TRAIN, count_table, dice, mean_loss, mixed, pick, write_name


def close(got, want, within=0.0006):
    assert abs(got - want) <= within, f"expected {want}, got {got}"


# 1. Count
def count(names):
    table = {}
    for name in names:
        text = "." + name + "."
        for before, after in zip(text, text[1:]):
            row = table.setdefault(before, {})
            row[after] = row.get(after, 0) + 1
    return table


toy = count(["nila", "lina", "nina"])
assert toy == {".": {"n": 2, "l": 1}, "n": {"i": 2, "a": 2}, "i": {"l": 1, "n": 2}, "l": {"a": 1, "i": 1}, "a": {".": 3}}
table = count(TRAIN)
everything = sum(sum(row.values()) for row in table.values())
filled = sum(len(row) for row in table.values())
print(f"1. {len(TRAIN)} names, {everything} examples, {filled} of {len(SYMBOLS) ** 2} cells filled")
assert (len(NAMES), len(SYMBOLS), everything, filled, sum(table["v"].values())) == (1000, 20, 5663, 143, 142)
assert not any(mixed(name) for name in NAMES) and not set(HELD) & set(TRAIN)


# 2. A row as probabilities
def probs(row, add=1):
    total = sum(row.values()) + add * len(SYMBOLS)
    return {s: (row.get(s, 0) + add) / total for s in SYMBOLS}


print(f"2. after v: i {probs(table['v'], 0)['i']:.3f}, with add-one {probs(table['v'])['i']:.3f}, z {probs(table['v'])['z']:.3f}")
close(probs(table["v"], 0)["i"], 0.261), close(probs(table["v"])["i"], 0.235), close(probs(table["v"])["z"], 0.006)


# 3. Write
def write(table, roll, limit=40):
    before, name = ".", ""
    while len(name) < limit:
        letter = pick(probs(table[before], add=0), roll())
        if letter == ".":
            break
        name += letter
        before = letter
    return name


roll = dice(3)
names = [write(table, roll) for _ in range(10)]
print("3.", names)
assert names == ["ten", "zilede", "nuth", "sarnoren", "th", "bidodeliremu", "iro", "kondullllullles", "nir", "athilallllovindomen"]
roll = dice(3)
assert "snnzgosgtglosb" in [write_name({}, roll) for _ in range(3)]       # a model that knows nothing


# 4. The loss
def loss(table, names, add=1):
    total = examples = 0
    for name in names:
        text = "." + name + "."
        for before, after in zip(text, text[1:]):
            total += -math.log(probs(table.get(before, {}), add)[after])
            examples += 1
    return total / examples


print(f"4. knows nothing {loss({}, HELD):.3f}, counted {loss(table, TRAIN):.3f}, held out {loss(table, HELD):.3f}, emma {loss(table, ['emma']):.3f}")
close(loss({}, HELD), math.log(20)), close(math.log(20), 2.996), close(math.log(27), 3.296)
close(loss(table, TRAIN), 1.967), close(loss(table, HELD), 2.012), close(loss(table, ["emma"]), 3.085), close(loss(table, ["vime"]), 2.139)
assert "m" not in table["m"]
close(loss(table, HELD), mean_loss(table, HELD), 1e-9)

# 5. No end mark
endless = {}
for name in TRAIN:
    text = "." + name
    for before, after in zip(text, text[1:]):
        row = endless.setdefault(before, {})
        row[after] = row.get(after, 0) + 1
roll = dice(3)
lengths = [len(write(endless, roll)) for _ in range(3)]
print("5. lengths without an end mark", lengths)
assert lengths == [40, 40, 40]

# 6. One, two, three letters back
for back, rows, broken_want, copied_want, held_want in ((1, 20, 0.40, 0.0055, 2.012), (2, 134, 0.24, 0.036, 2.013), (3, 677, 0, 0.133, 2.326)):
    longer, roll = count_table(TRAIN, back), dice(1)
    made = [write_name(longer, roll, back, add=0) for _ in range(2000)]
    broken, copied = sum(map(mixed, made)) / 2000, sum(name in TRAIN for name in made) / 2000
    print(f"6. {back} back: {len(longer)} rows, rule broken {broken:.1%}, copied {copied:.1%}, held-out loss {mean_loss(longer, HELD, back):.3f}")
    assert len(longer) == rows
    close(broken, broken_want, 0.005), close(copied, copied_want), close(mean_loss(longer, HELD, back), held_want)


# 7. Gradient descent
def softmax(scores):
    e = {s: math.exp(w) for s, w in scores.items()}
    total = sum(e.values())
    return {s: v / total for s, v in e.items()}


def learn(table, steps, rate=50):
    W = {before: {s: 0.0 for s in SYMBOLS} for before in table}
    for _ in range(steps):
        for before, row in table.items():
            n = sum(row.values())
            p = softmax(W[before])
            for s in SYMBOLS:
                W[before][s] -= rate * (n / everything) * (p[s] - row.get(s, 0) / n)
    return W


def loss_of(W, table):
    return sum(-n * math.log(softmax(W[b])[s]) for b, row in table.items() for s, n in row.items()) / everything


for steps, want in ((0, 2.996), (10, 2.096), (100, 1.944), (500, 1.929)):
    W = learn(table, steps)
    print(f"7. {steps:3} steps: loss {loss_of(W, table):.3f}")
    close(loss_of(W, table), want)
close(softmax(W["v"])["i"], 0.259), close(37 / 142, 0.261)

# 8. How much to add
for add, want_train, want_held in ((0, 1.925, 1.971), (0.1, 1.930, 1.976), (1, 1.967, 2.012), (10, 2.192, 2.230), (100, 2.699, 2.715)):
    print(f"8. add {add:<4} counted {mean_loss(table, TRAIN, add=add):.3f}  held out {mean_loss(table, HELD, add=add):.3f}")
    close(mean_loss(table, TRAIN, add=add), want_train), close(mean_loss(table, HELD, add=add), want_held)
assert mean_loss(table, ["emma"], add=0) == math.inf

# 9. Names against noise
ranked = sorted(loss(table, [name]) for name in TRAIN)
limit = ranked[int(0.99 * len(ranked))]
roll = dice(9)
noise = ["".join(SYMBOLS[1 + int(roll() * 19)] for _ in name) for name in HELD]
missed = [text for text in noise if loss(table, [text]) <= limit]
false_alarms = sum(loss(table, [name]) > limit for name in HELD)
print(f"9. limit {limit:.2f}, missed {missed}, false alarms {false_alarms} of {len(HELD)}")
assert missed == ["bash"] and false_alarms == 5

print("All numbers match the lesson.")
