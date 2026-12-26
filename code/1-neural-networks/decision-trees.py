"""Decision trees: a tree that grows by information gain, and what goes wrong when it grows too far.

Run:  python decision-trees.py          no key, no network, a few seconds

Needs only the Python standard library, and code/_lib/branch_lab.py from this repository.
All data is made up: calls to a cheap model, and whether each answer was rejected.

  1. what one question is worth
  2. the best question
  3. grow, and read the tree
  4. right answers by depth, against a straight line
  5. a rule that greed cannot see
  6. pruning on kept-aside calls
  7. twelve draws: how stable is a tree?
  8. many trees that vote
  9. a random id as a column
 10. units do not matter, slanted borders do
 11. a tree for numbers
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from branch_lab import (CALLS, EITHER, EITHER_REJECTED, NAMES, NEW_CALLS, NEW_REJECTED, REJECTED,
                        dice, draw, entropy, leaf, leaves, make_calls)


def gain(labels, left, right):
    after = (len(left) * entropy(left) + len(right) * entropy(right)) / len(labels)
    return entropy(labels) - after


def best_cut(rows, labels, smallest=1):
    best = (0, None, None)
    for feature in range(len(rows[0])):
        values = sorted({row[feature] for row in rows})
        for low, high in zip(values, values[1:]):
            cut = (low + high) / 2
            left = [y for row, y in zip(rows, labels) if row[feature] <= cut]
            right = [y for row, y in zip(rows, labels) if row[feature] > cut]
            if min(len(left), len(right)) < smallest:
                continue
            gained = gain(labels, left, right)
            if gained > best[0] + 1e-9:
                best = (gained, feature, cut)
    return best


def split(rows, labels, feature, cut):
    left = [(r, y) for r, y in zip(rows, labels) if r[feature] <= cut]
    right = [(r, y) for r, y in zip(rows, labels) if r[feature] > cut]
    return zip(*left), zip(*right)


def grow(rows, labels, depth, smallest=1):
    node = leaf(labels)
    if depth == 0:
        return node
    gained, feature, cut = best_cut(rows, labels, smallest)
    if feature is None:
        return node
    left, right = split(rows, labels, feature, cut)
    return {**node, "feature": feature, "cut": cut, "gain": gained,
            "left": grow(*left, depth - 1, smallest), "right": grow(*right, depth - 1, smallest)}


def probability(tree, row):
    while "cut" in tree:
        tree = tree["left"] if row[tree["feature"]] <= tree["cut"] else tree["right"]
    return tree["share"]


def right_share(tree, rows, labels):
    return sum((probability(tree, r) >= 0.5) == bool(y) for r, y in zip(rows, labels)) / len(rows)


def prune(node, rows, labels):
    """Cut a branch off when a plain leaf makes no more mistakes on the kept-aside rows."""
    if "cut" not in node or not rows:
        return leaf_of(node)
    pairs = list(zip(rows, labels))
    yes = [(r, y) for r, y in pairs if r[node["feature"]] <= node["cut"]]
    no = [(r, y) for r, y in pairs if r[node["feature"]] > node["cut"]]
    node = {**node, "left": prune(node["left"], [r for r, _ in yes], [y for _, y in yes]),
            "right": prune(node["right"], [r for r, _ in no], [y for _, y in no])}
    as_leaf = leaf_of(node)
    return as_leaf if right_share(as_leaf, rows, labels) >= right_share(node, rows, labels) else node


def leaf_of(node):
    return {"count": node["count"], "share": node["share"]}


def straight_line(rows, labels, steps=4000, rate=0.1):
    """Logistic regression, as in the lesson with that name."""
    w = [0.0, 0.0, 0.0]
    for _ in range(steps):
        slopes = [0.0, 0.0, 0.0]
        for (a, b), y in zip(rows, labels):
            miss = 1 / (1 + math.exp(-(w[0] + w[1] * a + w[2] * b))) - y
            for j, x in enumerate((1, a, b)):
                slopes[j] += miss * x
        w = [v - rate * s / len(rows) for v, s in zip(w, slopes)]
    return w


def near(a, b, within=0.0006):
    return abs(a - b) < within


print("1. One question. A: 4|4 calls with 3|1 rejected.  B: 2|6 calls with 2|2 rejected.")
eight = [1, 1, 1, 1, 0, 0, 0, 0]
gain_a, gain_b = gain(eight, [1, 1, 1, 0], [1, 0, 0, 0]), gain(eight, [1, 1], [1, 1, 0, 0, 0, 0])
print("   gain A", round(gain_a, 3), " gain B", round(gain_b, 3), " entropy of 3 in 4", round(entropy([1, 1, 1, 0]), 3), " 2 in 6", round(entropy([1, 1, 0, 0, 0, 0]), 3))
gini = lambda ys: 2 * (sum(ys) / len(ys)) * (1 - sum(ys) / len(ys))
print("   Gini drop A", round(.5 - gini([1, 1, 1, 0]), 3), " B", round(.5 - .75 * gini([1, 1, 0, 0, 0, 0]), 3))
assert near(gain_a, 0.189) and near(gain_b, 0.311)

print("2. Best question. rejected", sum(REJECTED), "of 200, entropy", round(entropy(REJECTED), 3))
print("  ", best_cut(CALLS, REJECTED), " best on attached alone", best_cut([(r[1],) for r in CALLS], REJECTED))
assert sum(REJECTED) == 72 and best_cut(CALLS, REJECTED)[1:] == (0, 3.0) and near(best_cut(CALLS, REJECTED)[0], 0.283)

print("3. Depth 2")
two = grow(CALLS, REJECTED, 2)
draw(two)

print("4. Right answers")
table = {}
for depth in (0, 1, 2, 3, 4, 6, 99):
    t = grow(CALLS, REJECTED, depth)
    table[depth] = (leaves(t), round(right_share(t, CALLS, REJECTED), 3), round(right_share(t, NEW_CALLS, NEW_REJECTED), 3))
    print(f"   depth {depth:>2}: {table[depth][0]:>2} leaves, own calls {table[depth][1]:.1%}, new calls {table[depth][2]:.1%}")
w = straight_line(CALLS, REJECTED)
line_right = sum((w[0] + w[1] * a + w[2] * b >= 0) == bool(y) for (a, b), y in zip(NEW_CALLS, NEW_REJECTED))
planted = sum((a > 3 and b > 3) == bool(y) for (a, b), y in zip(NEW_CALLS, NEW_REJECTED))
print("   straight line on new calls:", line_right, " planted rule:", planted, "of 1000")
assert table[2] == (4, 0.895, 0.9) and table[99] == (47, 1.0, 0.828) and (line_right, planted) == (808, 900)
full = grow(CALLS, REJECTED, 99)
for smallest in (1, 5, 10, 20):
    t = grow(CALLS, REJECTED, 99, smallest)
    print(f"   at least {smallest:>2} calls per leaf: {leaves(t):>2} leaves, new calls {right_share(t, NEW_CALLS, NEW_REJECTED):.1%}")

def small_leaves(node):
    return (node["count"] <= 2) if "cut" not in node else small_leaves(node["left"]) + small_leaves(node["right"])
print("   leaves of the full tree with one or two calls:", small_leaves(full))

def loss(tree):
    total = 0
    for r, y in zip(NEW_CALLS, NEW_REJECTED):
        p = min(max(probability(tree, r), 0.001), 0.999)
        total -= math.log(p if y else 1 - p)
    return total / 1000
print("   loss on new calls, depth 2:", round(loss(two), 3), " full:", round(loss(full), 3), "(probabilities kept inside 0.001 to 0.999)")

print("5. Exactly one of two")
print("   first question gains", [round(gain(EITHER_REJECTED, [y for r, y in zip(EITHER, EITHER_REJECTED) if r[f] == 0], [y for r, y in zip(EITHER, EITHER_REJECTED) if r[f] == 1]), 3) for f in (0, 1)], " leaves", leaves(grow(EITHER, EITHER_REJECTED, 5)))
half = [(r, y) for r, y in zip(EITHER, EITHER_REJECTED) if r[0] == 0]
print("   inside the half without a file:", best_cut(*zip(*half)))

print("6. Pruning")
ASIDE, ASIDE_REJECTED = make_calls(200, 3)
cut_back = prune(full, ASIDE, ASIDE_REJECTED)
print("   leaves", leaves(full), "->", leaves(cut_back), " new calls", round(right_share(cut_back, NEW_CALLS, NEW_REJECTED), 3))
draw(cut_back)

print("7. Twelve draws of 200 calls")
firsts, deep, shallow, seconds = [], [], [], []
for seed in range(3, 15):
    rows, labels = make_calls(200, seed)
    t = grow(rows, labels, 2)
    firsts.append((NAMES[t["feature"]], round(t["cut"], 2)))
    seconds.append(tuple((NAMES[k["feature"]], round(k["cut"], 2)) for k in (t["left"], t["right"]) if "cut" in k))
    shallow.append(right_share(t, NEW_CALLS, NEW_REJECTED))
    deep.append(right_share(grow(rows, labels, 99), NEW_CALLS, NEW_REJECTED))
print("   first:", firsts)
print("   second:", seconds)
print("   depth 2:", min(shallow), "to", max(shallow), " full:", min(deep), "to", max(deep))

print("8. A forest: 50 full trees, each on 200 calls drawn with replacement")
roll = dice(4)
trees = []
for _ in range(50):
    picks = [int(roll() * 200) for _ in range(200)]
    trees.append(grow([CALLS[i] for i in picks], [REJECTED[i] for i in picks], 99))
one = [right_share(t, NEW_CALLS, NEW_REJECTED) for t in trees]
votes = [sum(probability(t, r) for t in trees) / 50 for r in NEW_CALLS]
forest = sum((v >= 0.5) == bool(y) for v, y in zip(votes, NEW_REJECTED)) / 1000
print("   one tree:", round(sum(one) / 50, 3), "on average, best", max(one), "  forest:", forest)

assert forest == 0.878 and near(sum(one) / 50, 0.811) and leaves(cut_back) == 3
assert (min(deep), max(deep), min(shallow), max(shallow)) == (0.741, 0.849, 0.866, 0.9)

print("9. A random id and a random yes/no as columns")
roll = dice(9)
def widen(rows):
    return [r + (int(roll() * 100000), int(roll() * 2)) for r in rows]
wide, wide_new = widen(CALLS), widen(NEW_CALLS)
t = grow(wide, REJECTED, 99)
credit = [0.0] * 4
def add_credit(node):
    if "cut" in node:
        credit[node["feature"]] += node["gain"] * node["count"] / 200
        add_credit(node["left"])
        add_credit(node["right"])
add_credit(t)
print("   share of the gain: length, attached, id, coin:", [round(c / sum(credit), 3) for c in credit], " new calls", right_share(t, wide_new, NEW_REJECTED))
base = right_share(t, wide_new, NEW_REJECTED)
for j, name in enumerate(("length", "attached", "id", "coin")):
    order = sorted(range(1000), key=lambda _: roll())
    mixed = [r[:j] + (wide_new[o][j],) + r[j + 1:] for r, o in zip(wide_new, order)]
    print(f"   shuffle {name:<9} new calls {base:.3f} -> {right_share(t, mixed, NEW_REJECTED):.3f}")

print("10. Units and slants")
other = [(a * 100, 2 ** b) for a, b in CALLS]
u = grow(other, REJECTED, 99)
print("   other units: same answer on", sum(probability(u, r2) == probability(full, r) for r, r2 in zip(CALLS, other)), "of 200 own calls, leaves", leaves(u))
slant = [int(a + b > 7) for a, b in CALLS]
slant_new = [int(a + b > 7) for a, b in NEW_CALLS]
t = grow(CALLS, slant, 99)
print("   border length + attached = 7:", leaves(t), "leaves, new calls", right_share(t, NEW_CALLS, slant_new))

print("11. A tree for numbers: the cut with the smallest squared misses")
def misses(values):
    middle = sum(values) / len(values)
    return sum((v - middle) ** 2 for v in values)
ATTACHED, SECONDS = [1, 2, 3, 4, 5, 6, 7, 8], [2, 2, 3, 3, 9, 9, 10, 10]
for cut in (2.5, 4.5, 6.5):
    l = [s for a, s in zip(ATTACHED, SECONDS) if a <= cut]
    r = [s for a, s in zip(ATTACHED, SECONDS) if a > cut]
    print(f"   cut {cut}: {misses(SECONDS):.1f} -> {misses(l) + misses(r):.1f}, leaves {sum(l) / len(l):.2f} and {sum(r) / len(r):.2f}")
