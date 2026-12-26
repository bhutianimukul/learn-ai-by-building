"""An MLP language model: three letters in, an embedding, a hidden layer, and probabilities for the next letter out.

Run:  python mlp-language-model.py      (about a minute; the long part is 20 passes of training, three times)

Needs only the Python standard library, code/_lib/names_lab.py and code/_lib/name_net.py from this repository.

The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. examples            4. train, against the tables     7. check the slopes by nudging
  2. forward             5. no tanh                       8. blend the net with a table
  3. one step            6. the order is lost             9. sizes, other starts, more passes, new names

Every number the lesson quotes is asserted here.
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from name_net import (ID, examples, forward, net_loss, net_name, net_probs, new_net, size_of, slopes, step, train)
from names_lab import HELD, NAMES, SYMBOLS, TRAIN, count_table, dice, follows, make_names, mean_loss, mixed, next_probs


def close(got, want, within=0.0015):
    assert abs(got - want) <= within, f"expected {want}, got {got}"


def report(net, known=set(TRAIN)):
    roll = dice(1)
    names = [net_name(net, roll) for _ in range(1000)]
    return sum(map(mixed, names)) / 1000, sum(name in known for name in names) / 1000, names


# 1. Examples
train_data, held_data = examples(TRAIN), examples(HELD)
print("1.", [("".join(SYMBOLS[i] for i in c), SYMBOLS[a]) for c, a in examples(["nila"])])
contexts = {tuple(c) for c, _ in train_data}
unseen = [(c, a) for c, a in held_data if tuple(c) not in contexts]
assert (len(train_data), len(held_data), len(contexts), len(unseen), len({tuple(c) for c, _ in unseen})) == (5663, 1402, 677, 32, 26)
assert tuple(ID[s] for s in "mos") not in contexts

# 2. Forward
net = new_net()
x, h, p = forward(net, [0, 0, ID["n"]])
print(f"2. {size_of(net)} numbers; joined {len(x) - 1}, hidden {len(h) - 1}, out {len(p)}; loss at the start {net_loss(net, held_data):.3f}")
assert (size_of(net), len(x), len(h), len(p)) == (560, 10, 17, 20)
close(net_loss(net, held_data), 2.995)
assert 27 * 10 + 200 * 31 + 27 * 201 == 11897       # Karpathy's network, counted the same way

# 3. One step
example = ([0, 0, ID["n"]], ID["i"])
before = step(new := new_net(), *example, 0.1)
after = -math.log(forward(new, example[0])[2][example[1]])
print(f"3. one example, one step: loss {before:.3f} -> {after:.3f}")
close(before, 2.978), close(after, 2.714)

# 4. Train, and compare with the tables
train(net, train_data)
broken, copied, names = report(net)
tables = {back: count_table(TRAIN, back) for back in (1, 2, 3)}
best = {back: min((mean_loss(tables[back], HELD, back, add), add) for add in (.01, .02, .05, .1, .2, .3, .5, 1)) for back in tables}
print(f"4. one pass: train {net_loss(net, train_data):.3f}  held {net_loss(net, held_data):.3f}  unseen contexts {net_loss(net, unseen):.3f}")
print(f"   rule broken {broken:.1%}  copied {copied:.1%}  {names[:6]}")
print("   best tables:", {b: (round(l, 3), a) for b, (l, a) in best.items()})
close(net_loss(net, held_data), 1.778), close(net_loss(net, train_data), 1.756), close(net_loss(net, unseen), 0.912, 0.004)
close(broken, 0.14, 0.004), close(copied, 0.029, 0.003)
close(best[1][0], 1.972), close(best[2][0], 1.864), close(best[3][0], 2.079)
assert (best[1][1], best[2][1], best[3][1]) == (.01, .05, .1)
close(mean_loss(tables[2], HELD, 2), 2.013), close(mean_loss(tables[3], HELD, 3), 2.326)
mos = net_probs(net, "mos")
close(mos["."], 0.646, 0.004)
assert max(mos, key=mos.get) == "."
print("   after mos:", sorted(((round(v, 3), s) for s, v in mos.items()), reverse=True)[:4], " table:", next_probs(tables[3], "mos", 0.1)["."])

# 5. No tanh
flat = train(new_net(bend=False), train_data)
print(f"5. no tanh: held {net_loss(flat, held_data):.3f}")
close(net_loss(flat, held_data), 1.925)

# 6. Sort the three letters: the order is lost
jumbled = train(new_net(), [(sorted(c), a) for c, a in train_data])
print(f"6. sorted letters: held {net_loss(jumbled, [(sorted(c), a) for c, a in held_data]):.3f}")
close(net_loss(jumbled, [(sorted(c), a) for c, a in held_data]), 2.135)

# 7. Slopes by nudging
def nudged(net, context, answer, table, row, column, by=1e-4):
    numbers = net[table][row]
    keep, out = numbers[column], []
    for value in (keep + by, keep - by):
        numbers[column] = value
        out.append(-math.log(forward(net, context)[2][answer]))
    numbers[column] = keep
    return (out[0] - out[1]) / (2 * by)

net7, context, answer = new_net(), [ID["n"], ID["i"], ID["n"]], ID["a"]
exact = slopes(net7, context, answer)
worst = max(abs(nudged(net7, context, answer, t, r, c) - exact[t][r][c]) for t in "EHO" for r in range(len(net7[t])) for c in range(len(net7[t][r])))
print(f"7. all {size_of(net7)} slopes: worst difference {worst:.1e}")
assert worst < 1e-7

# 8. Blend
def blend(share, names=HELD, net=net):
    total = count = 0
    for name in names:
        for before, after in follows(name, 3):
            p = share * net_probs(net, before)[after] + (1 - share) * next_probs(tables[2], before[-2:], 0.05)[after]
            total, count = total - math.log(p), count + 1
    return total / count

print("8. blend:", {share: round(blend(share), 3) for share in (0, .3, .5, .7, .9, 1)})
close(blend(0), 1.864), close(blend(.7), 1.761), close(blend(.5), 1.766), close(blend(.3), 1.785), close(blend(.9), 1.768)

# 9. Sizes, other starts, more passes, names that no choice has seen
def one(passes=1, **shape):
    return train(new_net(**shape), train_data, passes)

got = {}
for label, shape, want in [("1 number each", {"dim": 1}, 2.082), ("2 numbers each", {"dim": 2}, 1.873), ("10 numbers each", {"dim": 10}, 1.713),
                           ("4 hidden", {"hidden": 4}, 1.922), ("64 hidden", {"hidden": 64}, 1.823)]:
    got[label] = net_loss(one(**shape), held_data)
    close(got[label], want)
starts = [net_loss(train(new_net(seed=s), train_data, seed=s + 4), held_data) for s in range(1, 6)]
for a, b in zip(starts, (1.778, 1.827, 1.819, 1.833, 1.824)):
    close(a, b)
print("9.", {k: round(v, 3) for k, v in got.items()}, " five starts:", [round(s, 3) for s in starts])

NEW = make_names(1200)[1000:]
assert make_names(1200)[:1000] == NAMES and not set(NEW) & set(NAMES)
long, new_data = one(20), examples(NEW)
broken, copied, names = report(long)
print(f"   20 passes: held {net_loss(long, held_data):.3f}  new names {net_loss(long, new_data):.3f}  rule broken {broken:.1%}  copied {copied:.1%}  {names[:6]}")
print(f"   on the new names: one pass {net_loss(net, new_data):.3f}  best table {mean_loss(tables[2], NEW, 2, .05):.3f}  blend {blend(.7, NEW):.3f}")
# 113,260 steps make rounding visible: a change in the 15th digit of one weight moves this loss in its second decimal place
close(net_loss(long, held_data), 1.69, 0.02), close(net_loss(long, new_data), 1.69, 0.02), close(broken, 0.01, 0.015), close(copied, .045, .015)
close(net_loss(net, new_data), 1.765), close(mean_loss(tables[2], NEW, 2, .05), 1.856)
flat20 = one(20, bend=False)
print(f"   20 passes without tanh: held {net_loss(flat20, held_data):.3f}")
close(net_loss(flat20, held_data), 1.851, 0.02)
for symbol in "eaid":
    near = sorted((math.dist(net["E"][ID[symbol]], net["E"][j]), SYMBOLS[j]) for j in range(20) if j != ID[symbol])
    print("   one pass, rows closest to", symbol, [s for _, s in near[:3]])
ill, flat_ill = net_probs(net, "ill"), net_probs(flat, "ill")
print(f"   after ill: vowel e or i {ill['e'] + ill['i']:.3f}, without tanh {flat_ill['e'] + flat_ill['i']:.3f}")
close(ill["e"] + ill["i"], 0.917), close(flat_ill["e"] + flat_ill["i"], 0.385)
print("All numbers of the lesson hold.")
