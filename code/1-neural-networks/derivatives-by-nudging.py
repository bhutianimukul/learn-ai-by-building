"""Derivatives by nudging: which way to move a weight, and how much it matters.

Run:  python derivatives-by-nudging.py

Needs only the Python standard library and code/_lib/nudge.py from this repository.

The idea: change one input a little, see how much the output changes, divide. That ratio is the
slope, also called the derivative. For two steps in a row the ratios multiply: the chain rule.
Training a network needs the slope of the loss for every weight.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 10 in Go deeper:
  1. slope by nudging up
  2. nudging both ways
  3. one slope for each knob, and one step downhill
  4. the chain rule on a two-step function
  5. a nudge that is too small
  6. a score that cannot be nudged: accuracy
  7. the slope of cross-entropy for each score
  8. a gradient checker that finds a wrong formula
  9. the example in micrograd's README
 10. what nudging would cost

Every number the lesson quotes is asserted here.
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from nudge import README_SAYS, X, Y, loss, miss, predict, readme_example, softmax


def near(got, want, tolerance=1e-4):
    assert abs(got - want) < tolerance, f"expected {want}, got {got}"


# ----- 1 and 2. slope by nudging ------------------------------------------------------------------

def slope_up(f, x, h):
    return (f(x + h) - f(x)) / h


def slope(f, x, h=1e-5):
    return (f(x + h) - f(x - h)) / (2 * h)


# ----- 3. many knobs --------------------------------------------------------------------------------

def gradient(f, knobs, h=1e-5):
    """One slope for each knob, moving one knob at a time."""
    slopes = []
    for i in range(len(knobs)):
        up, down = list(knobs), list(knobs)
        up[i] += h
        down[i] -= h
        slopes.append((f(up) - f(down)) / (2 * h))
    return slopes


def step(knobs, slopes, size):
    return [k - size * s for k, s in zip(knobs, slopes)]


# ----- 4. the chain rule -------------------------------------------------------------------------------

def chain(first, second, x):
    middle = first(x)
    return slope(first, x) * slope(second, middle)


# ----- 7. cross-entropy from scores ------------------------------------------------------------------------

def ce_loss(scores, target):
    return -math.log(softmax(scores)[target])


def ce_slopes(scores, target):
    return [p - (1 if i == target else 0) for i, p in enumerate(softmax(scores))]


# ----- 8. gradient checking -----------------------------------------------------------------------------------

def check_gradient(f, claimed, knobs):
    """The biggest relative gap between a claimed formula and nudging."""
    worst = 0.0
    for a, b in zip(claimed(knobs), gradient(f, knobs)):
        if a != b:
            worst = max(worst, abs(a - b) / max(abs(a), abs(b)))
    return worst


def right_formula(knobs):
    w, b = knobs
    error = predict(w, b) - Y
    return [2 * error * X, 2 * error]


def buggy_formula(knobs):
    w, b = knobs
    error = predict(w, b) - Y
    return [2 * error * X, error]           # the 2 is missing for b


def main():
    square, cube = (lambda x: x * x), (lambda x: x**3)

    print("1. x*x at 3, nudged up")
    for h, want in ((1, 7), (0.1, 6.1), (0.01, 6.01), (0.001, 6.001)):
        print(f"   h = {h:<6} {slope_up(square, 3.0, h):.4f}")
        near(slope_up(square, 3.0, h), want)

    print("2. x**3 at 2: up only, and both ways")
    for h, one, two in ((0.1, 12.61, 12.01), (0.01, 12.0601, 12.0001)):
        print(f"   h = {h:<6} {slope_up(cube, 2.0, h):.4f}   {slope(cube, 2.0, h):.4f}")
        near(slope_up(cube, 2.0, h), one)
        near(slope(cube, 2.0, h), two)

    print("3. two knobs, w = 3 and b = 1")
    knobs = [3.0, 1.0]
    slopes = gradient(loss, knobs)
    after = step(knobs, slopes, 0.01)
    print("   prediction", predict(*knobs), " loss", loss(knobs), " slopes", [round(s, 4) for s in slopes])
    print("   after one step", [round(k, 4) for k in after], " loss", round(loss(after), 4))
    near(slopes[0], -12)
    near(slopes[1], -6)
    near(loss(after), 7.29)
    path = knobs
    for _ in range(50):
        path = step(path, gradient(loss, path), 0.01)
    print("   after 50 steps", [round(k, 3) for k in path], " loss", f"{loss(path):.5f}")
    too_big = step(knobs, slopes, 0.25)
    print("   one step of 0.25:", [round(k, 3) for k in too_big], " loss", round(loss(too_big), 3))

    print("4. the chain rule")
    first = lambda w: predict(w, 1.0)
    a, b = slope(first, 3.0), slope(miss, first(3.0))
    print(f"   {a:.4f} x {b:.4f} = {a * b:.4f}   nudging the whole: {slope(lambda w: miss(first(w)), 3.0):.4f}")
    near(chain(first, miss, 3.0), -12)
    near(slope(first, 3.0) * slope(miss, 3.0), -28)      # the classic bug: second slope at the wrong place

    print("5. smaller and smaller nudges, x**3 at 2")
    for e in (1, 3, 5, 7, 9, 11, 13, 15, 16):
        h = 10.0**-e
        print(f"   1e-{e:<3} {slope(cube, 2.0, h):.10f}   off by {abs(slope(cube, 2.0, h) - 12):.1e}")
    assert slope(cube, 2.0, 1e-16) == 0 and 2.0 + 1e-16 == 2.0

    print("6. accuracy against cross-entropy")
    near(slope(lambda s: accuracy(s), 0.5), 0)
    print("   slope of accuracy", slope(accuracy, 0.5), "  slope of the loss", round(slope(average_loss, 0.5), 4))
    assert slope(accuracy, 0.5) == 0

    print("7. cross-entropy, scores [2, 1, 0], right answer 2")
    measured = gradient(lambda s: ce_loss(s, 2), [2.0, 1.0, 0.0])
    print("   nudging ", [round(m, 4) for m in measured])
    print("   formula ", [round(m, 4) for m in ce_slopes([2.0, 1.0, 0.0], 2)])
    for m, c in zip(measured, ce_slopes([2.0, 1.0, 0.0], 2)):
        near(m, c)

    print("8. gradient check")
    print(f"   right formula {check_gradient(loss, right_formula, knobs):.1e}   buggy formula {check_gradient(loss, buggy_formula, knobs):.1e}")
    assert check_gradient(loss, right_formula, knobs) < 1e-7
    near(check_gradient(loss, buggy_formula, knobs), 0.5)

    print("9. micrograd's README")
    g, (da, db) = readme_example([-4.0, 2.0]), gradient(readme_example, [-4.0, 2.0])
    print(f"   {g:.4f} {da:.4f} {db:.4f}   the README prints", README_SAYS)
    near(g, README_SAYS["g"])
    near(da, README_SAYS["dg/da"])
    near(db, README_SAYS["dg/db"])

    print("10. the bill for SmolLM2-135M")
    runs = 2 * 134_515_008
    print(f"   {runs:,} runs for one step, {runs * 0.01 / 86400:.1f} days at a hundredth of a second each")
    assert runs == 269_030_016

    relu = lambda x: max(0.0, x)
    print("a kink: relu at 0, up / down / both ways:", slope_up(relu, 0.0, 1e-5), slope_up(relu, 0.0, -1e-5), slope(relu, 0.0))
    twice = lambda x: (x + 1) * (x * 3)
    print("one input used twice, (x+1)*(3x) at 2:", round(slope(twice, 2.0), 4))
    near(slope(twice, 2.0), 15)


# ----- 6. three emails, one knob -----------------------------------------------------------------------------

EMAILS = [(2.0, 1), (1.0, 0), (-1.0, 0)]     # (a feature, is it spam?)


def spam_chance(w, x):
    return 1 / (1 + math.exp(-w * x))


def accuracy(w):
    return sum((spam_chance(w, x) > 0.5) == (y == 1) for x, y in EMAILS) / len(EMAILS)


def average_loss(w):
    given = [spam_chance(w, x) if y else 1 - spam_chance(w, x) for x, y in EMAILS]
    return sum(-math.log(p) for p in given) / len(given)


if __name__ == "__main__":
    main()
