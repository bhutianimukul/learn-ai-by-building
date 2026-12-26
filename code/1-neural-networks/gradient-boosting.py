"""Gradient boosting: small trees, each fitted to what the ones before it left over.

Run:  python gradient-boosting.py          no key, no network, about ten seconds

Needs only the Python standard library, and code/_lib/stage_lab.py and branch_lab.py from this repository.
All data is made up: how many seconds a call takes, and whether an answer was rejected.

  1. one round by hand
  2. rounds, on own calls and on new ones
  3. how many trees: ask the kept-aside calls
  4. a rate of 1 against a rate of 0.1
  5. five models on one table
  6. a call larger than any seen
  7. why trees fit tables: turn the columns, add useless ones
  8. boosting for yes or no
  9. XGBoost's leaf and its price for a split
 10. the page's one-column example
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from branch_lab import CALLS, NEW_CALLS, NEW_REJECTED, REJECTED
from stage_lab import (ASIDE, ASIDE_SECONDS, NEW_ROWS, NEW_SECONDS, ROWS, SECONDS, answer, average,
                       dice, draw, grow_numbers, make_day, typical_miss)


def boost(rows, values, rounds, rate, depth):
    start = average(values)
    guesses, trees = [start] * len(rows), []
    for _ in range(rounds):
        left_over = [y - g for y, g in zip(values, guesses)]
        tree = grow_numbers(rows, left_over, depth)
        trees.append(tree)
        guesses = [g + rate * answer(tree, row) for g, row in zip(guesses, rows)]
    return start, rate, trees


def predict(model, row, rounds=None):
    start, rate, trees = model
    return start + rate * sum(answer(tree, row) for tree in trees[:rounds])


def curve(model, rows, values):
    """The typical miss after 0, 1, 2, ... trees."""
    start, rate, trees = model
    guesses = [start] * len(rows)
    out = [typical_miss(guesses, values)]
    for tree in trees:
        guesses = [g + rate * answer(tree, row) for g, row in zip(guesses, rows)]
        out.append(typical_miss(guesses, values))
    return out


def fit_line(rows, values):
    """Least squares with a constant, solved exactly, as in the linear regression lesson."""
    xs = [(1,) + tuple(r) for r in rows]
    n = len(xs[0])
    table = [[sum(x[i] * x[j] for x in xs) for j in range(n)] + [sum(x[i] * y for x, y in zip(xs, values))] for i in range(n)]
    for i in range(n):
        top = max(range(i, n), key=lambda k: abs(table[k][i]))
        table[i], table[top] = table[top], table[i]
        for k in range(n):
            if k != i:
                f = table[k][i] / table[i][i]
                table[k] = [a - f * b for a, b in zip(table[k], table[i])]
    return [table[i][n] / table[i][i] for i in range(n)]


def on_line(weights, row):
    return weights[0] + sum(w * x for w, x in zip(weights[1:], row))


def score(guess, rows=NEW_ROWS, values=NEW_SECONDS):
    return typical_miss([guess(r) for r in rows], values)


def near(a, b, within=0.0051):
    return abs(a - b) < within


print("1. One round. average", round(average(SECONDS), 2), " first call", ROWS[0], SECONDS[0])
one = boost(ROWS, SECONDS, 1, 0.1, 2)
draw(one[2][0])
print("   first call: left over", round(SECONDS[0] - one[0], 2), " tree says", round(answer(one[2][0], ROWS[0]), 2), " new guess", round(predict(one, ROWS[0]), 2))
print("   typical miss: average only", round(curve(one, ROWS, SECONDS)[0], 2), " rate 0.1:", round(curve(one, ROWS, SECONDS)[1], 2), " rate 1:", round(curve(boost(ROWS, SECONDS, 1, 1, 2), ROWS, SECONDS)[1], 2))

print("2. Rounds, rate 0.1, depth 2: own calls, new calls")
slow = boost(ROWS, SECONDS, 400, 0.1, 2)
own, new, aside = curve(slow, ROWS, SECONDS), curve(slow, NEW_ROWS, NEW_SECONDS), curve(slow, ASIDE, ASIDE_SECONDS)
for k in (0, 1, 10, 30, 100, 300, 400):
    print(f"   {k:>3} trees {own[k]:.2f} {new[k]:.2f}")

print("3. How many trees")
best = min(range(401), key=lambda k: aside[k])
stop, since = 0, 0
for k in range(401):
    if aside[k] < aside[stop]:
        stop, since = k, 0
    else:
        since += 1
    if since == 30:
        break
print("   best on kept-aside calls:", best, round(aside[best], 3), " new calls", round(new[best], 3))
print("   stop after 30 rounds without a gain: stopped at", k, " best", stop, round(aside[stop], 3), " new", round(new[stop], 3))

print("4. Rate 1, depth 3")
fast = boost(ROWS, SECONDS, 200, 1, 3)
fast_own, fast_new = curve(fast, ROWS, SECONDS), curve(fast, NEW_ROWS, NEW_SECONDS)
calm = boost(ROWS, SECONDS, 200, 0.1, 3)
calm_own, calm_new = curve(calm, ROWS, SECONDS), curve(calm, NEW_ROWS, NEW_SECONDS)
for k in (1, 5, 20, 50, 200):
    print(f"   {k:>3} trees  rate 1: {fast_own[k]:.2f} {fast_new[k]:.2f}   rate 0.1: {calm_own[k]:.2f} {calm_new[k]:.2f}")

print("5. Five models on 1,000 new calls")
line = fit_line(ROWS, SECONDS)
single = {}
for depth in range(1, 9):
    tree = grow_numbers(ROWS, SECONDS, depth)
    single[depth] = (score(lambda r: answer(tree, r), ASIDE, ASIDE_SECONDS), score(lambda r: answer(tree, r)))
depth = min(single, key=lambda d: single[d][0])
roll = dice(4)
forest = []
for _ in range(100):
    picks = [int(roll() * 300) for _ in range(300)]
    forest.append(grow_numbers([ROWS[i] for i in picks], [SECONDS[i] for i in picks], 99, 2))
truth = lambda r: 1 + r[0] * (1.8 if 14 <= r[2] < 18 else 1) + (0 if r[3] else 0.8 * r[1])
results = {"average": score(lambda r: slow[0]), "line": score(lambda r: on_line(line, r)), "tree": single[depth][1],
           "forest": score(lambda r: average([answer(t, r) for t in forest])), "boosting": new[best], "planted rule": score(truth)}
for name, miss in results.items():
    print(f"   {name:<13}{miss:.2f}")
print("   the tree's depth, chosen on kept-aside calls:", depth, " line weights", [round(w, 2) for w in line])
helped = [r + (r[0] * (1 - r[3]), r[1] * (1 - r[3]), r[0] * (14 <= r[2] < 18)) for r in ROWS]
wise = fit_line(helped, SECONDS)
print("   line with the right products as columns:", round(score(lambda r: on_line(wise, r + (r[0] * (1 - r[3]), r[1] * (1 - r[3]), r[0] * (14 <= r[2] < 18)))), 2))
by_depth = [curve(boost(ROWS, SECONDS, 300, 0.1, d), NEW_ROWS, NEW_SECONDS)[-1] for d in (1, 2, 3)]
print("   boosting with depth 1, 2, 3 and 300 trees:", [round(s, 2) for s in by_depth])
assert all(near(results[k], v) for k, v in {"average": 4.51, "line": 2.23, "tree": 1.95, "forest": 1.58, "boosting": 1.33, "planted rule": 0.99}.items())
assert best == 272 and near(own[300], 0.76) and near(new[300], 1.34) and near(fast_new[200], 1.66) and near(calm_new[200], 1.35)

print("6. Larger than any seen")
for output in (5, 10, 20, 40):
    row = (output, 0, 9, 1)
    print(f"   {output * 100:>5} output tokens: planted {truth(row):.0f}  boosting {predict(slow, row, best):.1f}  line {on_line(line, row):.1f}")

print("7. Turned columns, useless columns")
spread = [(average([r[j] for r in ROWS]), (average([r[j] ** 2 for r in ROWS]) - average([r[j] for r in ROWS]) ** 2) ** 0.5) for j in range(4)]
SIGNS = [(1, 1, 1, 1), (1, -1, 1, -1), (1, 1, -1, -1), (1, -1, -1, 1)]


def turned(row):
    z = [(x - m) / s for x, (m, s) in zip(row, spread)]
    return tuple(sum(a * b for a, b in zip(signs, z)) / 2 for signs in SIGNS)


t_rows, t_aside, t_new = [[turned(r) for r in part] for part in (ROWS, ASIDE, NEW_ROWS)]
t_model = boost(t_rows, SECONDS, 300, 0.1, 2)
t_curve = curve(t_model, t_aside, ASIDE_SECONDS)
t_best = min(range(301), key=t_curve.__getitem__)
t_line = fit_line(t_rows, SECONDS)
print("   turned: boosting", round(curve(t_model, t_new, NEW_SECONDS)[t_best], 2), " line", round(score(lambda r: on_line(t_line, r), t_new), 2))
roll = dice(12)
w_rows, w_aside, w_new = [[r + tuple(roll() for _ in range(20)) for r in part] for part in (ROWS, ASIDE, NEW_ROWS)]
w_model = boost(w_rows, SECONDS, 300, 0.1, 2)
w_curve = curve(w_model, w_aside, ASIDE_SECONDS)
w_best = min(range(301), key=w_curve.__getitem__)
w_line = fit_line(w_rows, SECONDS)
print("   20 useless columns: boosting", round(curve(w_model, w_new, NEW_SECONDS)[w_best], 2), " line", round(score(lambda r: on_line(w_line, r), w_new), 2))

print("8. Yes or no")
sigmoid = lambda z: 1 / (1 + math.exp(-z))


def boost_yes_no(rows, labels, rounds, rate, depth):
    share = average(labels)
    start = math.log(share / (1 - share))
    scores, trees = [start] * len(rows), []
    for _ in range(rounds):
        tree = grow_numbers(rows, [y - sigmoid(s) for y, s in zip(labels, scores)], depth)
        trees.append(tree)
        scores = [s + rate * answer(tree, row) for s, row in zip(scores, rows)]
    return start, rate, trees


for rounds in (0, 10, 50, 150):
    model = boost_yes_no(CALLS, REJECTED, rounds, 0.5, 2)
    ps = [sigmoid(predict(model, r)) for r in NEW_CALLS]
    loss = -average([math.log(p if y else 1 - p) for p, y in zip(ps, NEW_REJECTED)])
    print(f"   {rounds:>3} trees: right {average([(p >= .5) == bool(y) for p, y in zip(ps, NEW_REJECTED)]):.1%}  loss {loss:.3f}")

print("9. Leaf and price")
leaf_value = lambda g, h, lam: -g / (h + lam)
split_gain = lambda gl, hl, gr, hr, lam, gamma: 0.5 * (gl * gl / (hl + lam) + gr * gr / (hr + lam) - (gl + gr) ** 2 / (hl + hr + lam)) - gamma
print("   three calls left over +6, +4, +5: lambda 0:", leaf_value(-15, 3, 0), " lambda 1:", leaf_value(-15, 3, 1), " one call +6, lambda 1:", leaf_value(-6, 1, 1))
print("   gain of splitting", split_gain(-15, 3, 9, 3, 1, 0), " with gamma 5:", split_gain(-15, 3, 9, 3, 1, 5))

print("10. The page's one-column example")
DAY, DAY_SECONDS = make_day(80, 5)
OTHER_DAY, OTHER_SECONDS = make_day(400, 6)
for rate, depth in ((0.1, 1), (0.1, 2), (0.3, 2), (1, 3)):
    m = boost(DAY, DAY_SECONDS, 100, rate, depth)
    a, b = curve(m, DAY, DAY_SECONDS), curve(m, OTHER_DAY, OTHER_SECONDS)
    print(f"   rate {rate}, depth {depth}: own", [round(a[k], 2) for k in (0, 1, 10, 100)], " new", [round(b[k], 2) for k in (0, 1, 10, 100)])
