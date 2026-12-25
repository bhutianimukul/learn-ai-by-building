"""Trusting the number 1: a range around a pass rate, and how many examples to collect.

Run:  python sample-size-and-confidence.py      no key, no network, about a second

Needs only the Python standard library, and code/_lib/eval_stats.py from this repository.

The idea: one pass rate fits many true rates. A confidence interval lists them. Make it by redrawing
your own sample (the bootstrap), or by asking of every possible truth whether your result would be
ordinary there (Wilson). Turned around, the same arithmetic says how many examples a question needs.

What is real here: the 200 grades of prompts A and B, from a recording of SmolLM2-1.7B-Instruct
(see eval_stats.py; just-enough-statistics.py checks them against the recording). The rest is
simulated from true rates that we choose. No model runs.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 and 8 in Go deeper:
  1. a bootstrap
  2. try every truth
  3. Wilson's formula, tested by the search
  4. how many examples
  5. a bootstrap of a perfect score
  6. looking twenty times
  7. exact coverage: does a method keep its promise?
  8. redraw families, not messages
"""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from eval_stats import (FAMILY, GRADES_A, GRADES_B, chance_to_see, eval_once, mean, plain, sd,
                        standard_error)


def title(text):
    print(f"\n----- {text} -----")


def close(got, want, tolerance=0.0006):
    assert abs(got - want) <= tolerance, f"expected {want}, got {got}"


def both(got, low, high, tolerance=0.0006):
    close(got[0], low, tolerance)
    close(got[1], high, tolerance)


def show(pair, digits=1):
    return f"{100 * pair[0]:.{digits}f}% to {100 * pair[1]:.{digits}f}%"


# ----- 1. redraw your own sample -------------------------------------------------------------------

def bootstrap(grades, runs=2000, seed=0):
    rng, n = random.Random(seed), len(grades)
    return [mean(rng.choices(grades, k=n)) for _ in range(runs)]


def middle_95(values):
    ordered = sorted(values)
    cut = round(0.025 * len(ordered))
    return ordered[cut], ordered[-cut - 1]


title("1. bootstrap of prompt A's 100 grades")
print("measured", mean(GRADES_A), "  middle 95% of 2,000 redraws:", show(middle_95(bootstrap(GRADES_A)), 0))
both(middle_95(bootstrap(GRADES_A)), 0.16, 0.33, 0.0101)       # one grade either way, in case choices() ever changes


# ----- 2. try every truth ----------------------------------------------------------------------------

def fits(passed, n, truth):
    return abs(passed / n - truth) <= 1.96 * standard_error(truth, n) + 1e-12


def try_every_truth(passed, n):
    kept = [i / 1000 for i in range(1001) if fits(passed, n, i / 1000)]
    return kept[0], kept[-1]


# ----- 3. the same as a formula ------------------------------------------------------------------------

def wilson(passed, n, z=1.96):
    p = passed / n
    shrink = 1 + z * z / n
    middle = (p + z * z / (2 * n)) / shrink
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / shrink
    return middle - half, middle + half


title("2 and 3. the search and the formula")
for passed, n in ((14, 20), (24, 100), (20, 20), (1, 50)):
    a, b = try_every_truth(passed, n), wilson(passed, n)
    print(f"{passed:3d} of {n:3d}:  search {show(a)}   formula {show(b)}")
for n in (5, 20, 77, 100, 400):
    for passed in range(n + 1):
        both(try_every_truth(passed, n), *wilson(passed, n), 0.00101)
assert not fits(14, 20, 0.4) and fits(14, 20, 0.5) and fits(14, 20, 0.6)
both(wilson(14, 20), 0.4810, 0.8545)
both(wilson(20, 20), 0.8389, 1.0)
both(wilson(85, 100), 0.767, 0.907)
both(wilson(95, 100), 0.888, 0.978)
both(wilson(190, 200), 0.910, 0.973)
both(wilson(700, 1000), 0.671, 0.728)
both(plain(700, 1000), 0.672, 0.728)
close(plain(1, 20)[0], -0.0455)
close((14 + 1.96 ** 2 / 2) / (20 + 1.96 ** 2), 0.668)          # the middle: about two passes and two failures added


# ----- 4. how many examples --------------------------------------------------------------------------------

def to_measure(p, margin):
    return math.ceil(1.96 ** 2 * p * (1 - p) / margin ** 2)


def to_compare(a, b):
    noise = a * (1 - a) + b * (1 - b)
    return math.ceil((1.96 + 0.84) ** 2 * noise / (b - a) ** 2)


title("4. how many examples")
print("one rate near 70%, plus or minus 5 points:", to_measure(0.70, 0.05))
assert to_measure(0.70, 0.05) == 323
for (a, b), want in {(0.7, 0.9): 59, (0.7, 0.8): 291, (0.7, 0.75): 1247, (0.7, 0.72): 8068, (0.9, 0.95): 432, (0.24, 0.32): 490}.items():
    print(f"from {a:.0%} to {b:.0%}: {to_compare(a, b)} for each version")
    assert abs(to_compare(a, b) - want) <= 1
for size, want in ((100, 0.14), (400, 0.36), (1247, 0.83)):
    share = chance_to_see(0.70, 0.75, size)
    print(f"  {size:4d} each: a real 5-point gain shows up in {share:.0%} of 500 simulated tries")
    close(share, want, 0.0051)
close(2.8 * math.sqrt(0.42 / 100), 0.181)                      # the smallest gap 100 examples each can show
close((1.96 + 0.84) ** 2 * (1 / 9) / 0.03 ** 2, 968, 2)        # Miller's worked example says about 969


# ----- 5. a perfect score -------------------------------------------------------------------------------------

title("5. 20 of 20")
print("bootstrap:", show(middle_95(bootstrap([1] * 20)), 0), "  Wilson:", show(wilson(20, 20), 0))
both(middle_95(bootstrap([1] * 20)), 1.0, 1.0)
both(middle_95(bootstrap([1] * 19 + [0])), 0.85, 1.0, 0.0501)


# ----- 6. looking twenty times -----------------------------------------------------------------------------------

title("6. true rate 70%: one look at 400 examples, or a look after every 20")
rng, runs, at_end, at_any = random.Random(0), 1000, 0, 0
for _ in range(runs):
    passed, alarms = 0, []
    for n in range(20, 401, 20):
        passed += eval_once(0.70, 20, rng)
        low, high = wilson(passed, n)
        alarms.append(not low <= 0.70 <= high)
    at_end += alarms[-1]
    at_any += any(alarms)
print(f"wrong at the end: {at_end / runs:.1%}   wrong at any look: {at_any / runs:.1%}")
close(at_end / runs, 0.055)
close(at_any / runs, 0.266)


# ----- 7. exact coverage ---------------------------------------------------------------------------------------------

def coverage(method, truth, n):
    total = 0
    for k in range(n + 1):
        low, high = method(k, n)
        if low <= truth <= high:
            total += math.comb(n, k) * truth ** k * (1 - truth) ** (n - k)
    return total


title("7. how often the range contains the truth, 20 examples")
for truth, a, b in ((0.5, 0.959, 0.959), (0.7, 0.947, 0.975), (0.8, 0.921, 0.956), (0.9, 0.876, 0.957), (0.95, 0.639, 0.925)):
    print(f"  truth {truth:.0%}:  plain {coverage(plain, truth, 20):.1%}   Wilson {coverage(wilson, truth, 20):.1%}")
    close(coverage(plain, truth, 20), a)
    close(coverage(wilson, truth, 20), b)
close(coverage(plain, 0.95, 100), 0.877)


# ----- 8. families ------------------------------------------------------------------------------------------------------

def family_bootstrap(grades, family, runs=2000, seed=0):
    groups = {}
    for grade, name in zip(grades, family):
        groups.setdefault(name, []).append(grade)
    groups, rng = list(groups.values()), random.Random(seed)
    return [mean([g for group in rng.choices(groups, k=len(groups)) for g in group]) for _ in range(runs)]


title("8. 100 messages from 20 templates")
for name, grades, want in (("A", GRADES_A, (0.13, 0.36)), ("B", GRADES_B, (0.17, 0.48))):
    rates = family_bootstrap(grades, FAMILY)
    print(f"{name}: by message {show(middle_95(bootstrap(grades)), 0)}, by template {show(middle_95(rates), 0)} (scatter {100 * sd(rates):.1f} points)")
    both(middle_95(rates), *want, 0.0101)

print("\nall checks passed")
