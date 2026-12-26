"""Dropout and weight decay, from scratch, on a network that memorises its data.

Run:  python regularisation-and-dropout.py          (about 10 seconds)
      python regularisation-and-dropout.py --logs   (also the comparison over 20 logs, about a minute)

Needs only the Python standard library and code/_lib/two_brakes.py from this repository.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 and 8 in Go deeper:
  1. one weight that pays rent
  2. dropout on four values
  3. four networks and their gap
  4. which weights could not pay
  5. dropout left on while measuring
  6. too much weight decay
  7. the rent inside or outside Adam's division
  8. one full network against the average of many thinned ones

Every number the lesson quotes is asserted here.
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from two_brakes import TEST, TRAIN, VAL, accuracy, answer, dice, hidden_values, loss, make_builds, split3, train


def close(got, want, within=0.0006):
    assert abs(got - want) <= within, f"expected {want}, got {got}"


# 1. Weight decay
def update(w, slope, rate, decay):
    return w - rate * (slope + decay * w)


close(update(2.0, 0.0, 0.2, 0.03), 1.988)
idle = useful = 2.0
for _ in range(500):
    idle, useful = update(idle, 0.0, 0.2, 0.03), update(useful, useful - 2, 0.2, 0.03)
print(f"1. idle weight {idle:.3f}, useful weight {useful:.3f}")
close(idle, 0.099), close(useful, 1.942), close(0.994 ** 500, 0.049)


# 2. Dropout
def dropout(values, p, roll):
    return [0.0 if roll() < p else v / (1 - p) for v in values]


roll = dice(1)
layer = [1.0, 3.0, 2.0, 2.0]
for _ in range(4):                                                   # the lesson's cell prints four draws first
    dropout(layer, 0.5, roll)
sums = [sum(dropout(layer, 0.5, roll)) for _ in range(10_000)]
print(f"2. average sum with dropout {sum(sums) / len(sums):.2f}, without {sum(layer)}")
close(sum(sums) / len(sums), 7.98, 0.006)

# 3. Four networks
SETTINGS = {"plain": (0, 0), "weight decay": (0.03, 0), "dropout": (0, 0.5), "both": (0.03, 0.5)}
WANT = {"plain": (0.096, 1.086, 0.990, 0.61), "weight decay": (0.423, 0.633, 0.210, 0.66),
        "dropout": (0.328, 0.733, 0.406, 0.64), "both": (0.449, 0.630, 0.181, 0.63)}
nets = {}
print("3.                train    val    gap   right on val")
for name, (decay, p) in SETTINGS.items():
    net = nets[name] = train(decay, p, update=update, dropout=dropout)
    a, b = loss(net, TRAIN), loss(net, VAL)
    print(f"   {name:13} {a:6.3f} {b:6.3f} {b - a:6.3f}   {accuracy(net, VAL):.0%}")
    for got, want in zip((a, b, b - a, accuracy(net, VAL)), WANT[name]):
        close(got, want)
assert accuracy(nets["plain"], TRAIN) == 1


# 4. The weights on real and on meaningless signals
def typical(net, first, last):
    sizes = [abs(w) for weights in net["W"] for w in weights[first:last]]
    return sum(sizes) / len(sizes)


for name, net in nets.items():
    print(f"4. {name:13} real {typical(net, 0, 2):.3f}   noise {typical(net, 2, 12):.3f}")
close(typical(nets["plain"], 0, 2), 0.382), close(typical(nets["plain"], 2, 12), 0.364)
close(typical(nets["weight decay"], 0, 2), 0.168), close(typical(nets["weight decay"], 2, 12), 0.052)

# 5. Dropout left on
net, roll = nets["dropout"], dice(1)
on = [round(loss(net, VAL, lambda h: dropout(h, 0.5, roll)), 3) for _ in range(5)]
print("5. dropout left on:", on)
assert on == [0.787, 0.705, 0.634, 0.778, 0.852]

# 6. Too much decay
for decay, want in ((0.1, (None, 0.607, None)), (0.3, (0.666, 0.689, 0.023))):
    net = train(decay, 0, update=update, dropout=dropout)
    a, b = loss(net, TRAIN), loss(net, VAL)
    answers = [answer(net, hidden_values(net, x)) for x, _ in VAL]
    print(f"6. decay {decay}: train {a:.3f}  val {b:.3f}  gap {b - a:.3f}  right {accuracy(net, VAL):.0%}  answers {min(answers):.2f} to {max(answers):.2f}")
    for got, w in zip((a, b, b - a), want):
        w is None or close(got, w)
assert accuracy(net, VAL) == 0.48 and round(min(answers), 2) == 0.40 and round(max(answers), 2) == 0.49
close(math.log(2), 0.693)

# Go deeper: the lowest point of each run, and a network whose survivors were not scaled
for name, low, epoch in (("plain", 0.621, 5), ("weight decay", 0.615, 6)):
    curve = []
    train(*SETTINGS[name], watch=lambda _, n: curve.append(loss(n, VAL)))
    print(f"   {name}: lowest validation loss {min(curve):.3f} at epoch {curve.index(min(curve))}")
    close(min(curve), low)
    assert curve.index(min(curve)) == epoch
unscaled = train(0, 0.5, dropout=lambda values, p, roll: [0.0 if roll() < p else v for v in values])
print(f"   dropout without scaling: validation loss {loss(unscaled, VAL):.3f}")
close(loss(unscaled, VAL), 1.085)


# 7. Rent inside or outside the division
def rent_inside(w, slope, usual, rate, decay):
    return w - rate * (slope + decay * w) / usual


def rent_outside(w, slope, usual, rate, decay):
    return w - rate * slope / usual - rate * decay * w


for usual, inside, outside in ((10, 0.990, 0.905), (0.1, 0.368, 0.905)):
    a = b = 1.0
    for _ in range(1000):
        a, b = rent_inside(a, 0.0, usual, 0.001, 0.1), rent_outside(b, 0.0, usual, 0.001, 0.1)
    print(f"7. usual slope {usual}: inside {a:.3f}, outside {b:.3f}")
    close(a, inside), close(b, outside)
close(math.log(0.5) / math.log(1 - 0.0006 * 0.1), 11552, 1)
close(math.log(0.5) / math.log(1 - 0.2 * 0.03), 115, 0.5)

# 8. The crowd
net = nets["dropout"]


def crowd(net, x, runs):
    h, roll = hidden_values(net, x), dice(3)
    return [answer(net, dropout(h, 0.5, roll)) for _ in range(runs)]


for (x, _), want in zip(VAL, ((0.246, 0.283), (0.962, 0.943), (0.884, 0.856), (0.795, 0.768))):
    answers = crowd(net, x, 2000)
    full = answer(net, hidden_values(net, x))
    print(f"8. full {full:.3f}   crowd {sum(answers) / 2000:.3f}   from {min(answers):.3f} to {max(answers):.3f}")
    close(full, want[0]), close(sum(answers) / 2000, want[1])
    if want[0] == 0.246:
        close(min(answers), 0.013), close(max(answers), 0.872)
apart = sum(abs(answer(net, hidden_values(net, x)) - sum(crowd(net, x, 500)) / 500) for x, _ in VAL) / len(VAL)
close(apart, 0.024)

if "--logs" in sys.argv:
    ends, lows = {n: [] for n in SETTINGS}, {n: [] for n in SETTINGS}
    for seed in range(12, 32):
        rows, val, _ = split3(sorted(make_builds(seed=seed), key=lambda row: row[1]))
        for name, setting in SETTINGS.items():
            curve = []
            train(*setting, rows=rows, watch=lambda _, n: curve.append(loss(n, val)))
            ends[name].append(curve[-1]), lows[name].append(min(curve))
    for name in SETTINGS:
        better = sum(a < b for a, b in zip(ends[name], ends["plain"]))
        print(f"   20 logs, {name}: ends at {sum(ends[name]) / 20:.3f}, lowest {sum(lows[name]) / 20:.3f}, better than plain in {better}")
        assert name == "plain" or better == 20
    for name, want in (("plain", 0.616), ("weight decay", 0.610), ("both", 0.606)):
        close(sum(lows[name]) / 20, want)

print("All numbers match the lesson.")
