"""Supplied for two lessons: 11-evals/just-enough-statistics and 11-evals/sample-size-and-confidence.

A cell loads this file with uses="eval_stats". A script imports it. Standard library only.

GRADES_A and GRADES_B are real grades, not invented ones. They are the verdicts of the check in
"Your first eval" on a RECORDING that was already in this repository (code/_lib/json_runs.py):
SmolLM2-1.7B-Instruct answered 100 support messages under prompts A and B, on one GitHub Actions
runner, on 2026-12-25. 1 means every field equals the answer a person wrote down, 0 means it does
not. The order is the file's order. The makers of this course wrote the messages, from 20 templates,
five messages from each: FAMILY says which template each message came from. Both lesson scripts
recompute the grades from the recording and assert that the copies here are the same.

Everything else here is a simulation or a formula. No model runs.
"""
import math
import random

GRADES_A = [int(c) for c in "0000001000001000001110000011000110100001101000001010001011000000000010000100100000101001000000000000"]
GRADES_B = [int(c) for c in "0001001000001000001100001101110110010001001001001110001001000000000010010101100010011001010000001000"]
FAMILY = ("acco3 ship4 bill1 acco2 ship2 ship3 acco2 bill5 ship5 bug1 bill1 bug4 bug2 bug1 ship3 ship2 bill5 ship3 "
          "acco3 bug2 acco4 ship3 bug4 ship3 acco5 acco3 acco1 bug3 bug2 acco3 bill1 ship1 bug3 acco1 acco1 bug1 "
          "bill3 bug5 ship5 acco5 acco4 bill2 bug3 bill2 bug2 acco5 bill4 bill4 acco5 ship2 acco2 acco4 acco1 bill3 "
          "acco3 acco1 bug3 acco2 bill1 bill2 acco4 bug5 bill5 bill5 ship2 ship4 ship4 bill3 ship1 ship1 bill4 bug5 "
          "bug2 acco5 bill5 acco2 bug4 bill3 acco4 ship5 bug4 ship5 bug3 bug1 ship4 ship1 ship4 bug1 bill2 bug5 ship5 "
          "bill4 bill3 bill1 bug4 bill2 ship2 bug5 ship1 bill4").split()


# ---------- simulation: an eval whose true rate we choose ----------

def eval_once(p, n, rng):
    """Run one imaginary eval: n examples, each passing with chance p. Returns how many passed."""
    return sum(rng.random() < p for _ in range(n))


def many_evals(p, n, runs=2000, seed=0):
    """The pass counts of many imaginary evals, all of the same system."""
    rng = random.Random(seed)
    return [eval_once(p, n, rng) for _ in range(runs)]


def bars(counts, n, width=40):
    """Print how often each pass count came up, as rows of blocks."""
    most = max(counts.count(k) for k in set(counts))
    for k in range(min(counts), max(counts) + 1):
        times = counts.count(k)
        print(f"{k:4d} of {n}  {'█' * round(width * times / most)} {times}")


# ---------- the middle and the spread ----------

def mean(values):
    return sum(values) / len(values)


def variance(values):
    """The average squared distance from the mean."""
    m = mean(values)
    return sum((v - m) ** 2 for v in values) / len(values)


def sd(values):
    """The standard deviation: the square root of the variance, back in the units of the values."""
    return math.sqrt(variance(values))


def standard_error(p, n):
    """How far a pass rate on n examples usually lands from the true rate p."""
    return math.sqrt(p * (1 - p) / n)


def family_error(grades, family):
    """The standard error when examples come in families (equation 4 of Miller 2024, rearranged)."""
    m, n, totals = mean(grades), len(grades), {}
    for grade, name in zip(grades, family):
        totals[name] = totals.get(name, 0) + (grade - m)
    return math.sqrt(sum(t * t for t in totals.values())) / n


# ---------- intervals around one pass rate ----------

Z = 1.96            # a bell curve holds 95% of its area within 1.96 standard deviations of its middle


def plain(passed, n, z=Z):
    """The interval most people write first: the rate plus and minus 1.96 standard errors."""
    p = passed / n
    half = z * standard_error(p, n)
    return p - half, p + half


def wilson(passed, n, z=Z):
    """Every true rate for which this result would be ordinary (Wilson 1927)."""
    p = passed / n
    shrink = 1 + z * z / n
    middle = (p + z * z / (2 * n)) / shrink
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / shrink
    return middle - half, middle + half


def middle_95(values):
    """Cut 2.5% off each end of a list, and return the lowest and highest value that are left."""
    ordered = sorted(values)
    cut = round(0.025 * len(ordered))
    return ordered[cut], ordered[-cut - 1]


def bootstrap(grades, runs=2000, seed=0):
    """Redraw the eval set from itself many times. Returns the pass rate of every redraw."""
    rng, n = random.Random(seed), len(grades)
    return [sum(rng.choices(grades, k=n)) / n for _ in range(runs)]


# ---------- how many examples ----------

def to_measure(p, margin, z=Z):
    """Examples needed to know ONE pass rate near p to within plus or minus margin."""
    return math.ceil(round(z * z * p * (1 - p) / margin ** 2, 6))


def to_compare(p, better, z=Z, z_power=0.84):
    """Examples needed PER VERSION to see the step from p to better, 4 times in 5, on separate examples."""
    noise = p * (1 - p) + better * (1 - better)
    return math.ceil(round((z + z_power) ** 2 * noise / (better - p) ** 2, 6))


def clearly_better(passed_a, passed_b, n, z=Z):
    """Is B ahead of A by more than 1.96 standard errors of the difference? Two separate sets of n examples."""
    a, b = passed_a / n, passed_b / n
    return b - a > z * math.sqrt(a * (1 - a) / n + b * (1 - b) / n)


def chance_to_see(p, better, n, runs=500, seed=0):
    """In what share of imaginary comparisons does B, which really is better, come out clearly better?"""
    rng = random.Random(seed)
    return sum(clearly_better(eval_once(p, n, rng), eval_once(better, n, rng), n) for _ in range(runs)) / runs
