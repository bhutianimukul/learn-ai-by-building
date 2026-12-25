"""Supplied for the lesson 11-evals/comparing-two-versions. Standard library only.

A cell loads this file with uses="paired". The lesson's script imports it.

Two REAL paired results, copied from earlier lessons. The script recomputes both and asserts that they are the same.

1. PROMPT_A, PROMPT_B: the check of "Your first eval" on a RECORDING of SmolLM2-1.7B-Instruct, which answered the same
   100 support messages under two prompts (2026-12-25). 1 means every field was right. FAMILY says which of 20 templates
   each message was written from, five messages per template.
2. PLACES: three searches over the 25 pages of our handbook, the same 30 questions. The number is the position of the
   first right page: 1 is best. BM25 matches words, "meaning" compares vectors recorded from all-MiniLM-L6-v2, and
   "hybrid" fuses the two lists.

Everything else here is counting and seeded random numbers. No model runs.
"""
import math
import random

PROMPT_A = [int(c) for c in "0000001000001000001110000011000110100001101000001010001011000000000010000100100000101001000000000000"]
PROMPT_B = [int(c) for c in "0001001000001000001100001101110110010001001001001110001001000000000010010101100010011001010000001000"]
FAMILY = ("acco3 ship4 bill1 acco2 ship2 ship3 acco2 bill5 ship5 bug1 bill1 bug4 bug2 bug1 ship3 ship2 bill5 ship3 "
          "acco3 bug2 acco4 ship3 bug4 ship3 acco5 acco3 acco1 bug3 bug2 acco3 bill1 ship1 bug3 acco1 acco1 bug1 "
          "bill3 bug5 ship5 acco5 acco4 bill2 bug3 bill2 bug2 acco5 bill4 bill4 acco5 ship2 acco2 acco4 acco1 bill3 "
          "acco3 acco1 bug3 acco2 bill1 bill2 acco4 bug5 bill5 bill5 ship2 ship4 ship4 bill3 ship1 ship1 bill4 bug5 "
          "bug2 acco5 bill5 acco2 bug4 bill3 acco4 ship5 bug4 ship5 bug3 bug1 ship4 ship1 ship4 bug1 bill2 bug5 ship5 "
          "bill4 bill3 bill1 bug4 bill2 ship2 bug5 ship1 bill4").split()

PLACES = {
    "BM25":    [1, 1, 1, 2, 1, 1, 1, 1, 1, 1, 7, 3, 1, 2, 3, 15, 2, 1, 9, 1, 4, 1, 1, 7, 1, 2, 1, 1, 1, 2],
    "meaning": [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 5, 8, 1, 8, 3, 2, 1, 1, 2, 2, 1, 1, 1, 1],
    "hybrid":  [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 4, 2, 2, 2, 3, 3, 1, 1, 2, 1, 2, 1, 1, 1, 1],
}
FIRST = {name: [int(p == 1) for p in places] for name, places in PLACES.items()}          # right page first: 1 or 0
RECIPROCAL = {name: [1 / p for p in places] for name, places in PLACES.items()}           # 1, 0.5, 0.33 ...


def mean(values):
    return sum(values) / len(values)


def middle_95(values):
    """Cut 2.5% off each end of a list, and return the lowest and highest value that are left."""
    ordered = sorted(values)
    cut = round(0.025 * len(ordered))
    return ordered[cut], ordered[-cut - 1]


def paired_table(a, b):
    """Count the four kinds of pair. a and b hold grades of the SAME examples in the SAME order."""
    assert len(a) == len(b), f"{len(a)} grades against {len(b)}: these are not pairs"
    pairs = list(zip(a, b))
    return {"both": pairs.count((1, 1)), "only_a": pairs.count((1, 0)),
            "only_b": pairs.count((0, 1)), "neither": pairs.count((0, 0))}


def wins_losses(a, b):
    """On how many examples does b score higher than a, and on how many lower? Works for any score."""
    return sum(y > x for x, y in zip(a, b)), sum(y < x for x, y in zip(a, b))


def sign_test(wins, losses):
    """The chance that wins + losses fair coin tosses split at least this unevenly, in either direction."""
    n = wins + losses
    ways = sum(math.comb(n, k) for k in range(max(wins, losses), n + 1))
    return min(1.0, 2 * ways / 2 ** n)


def paired_bootstrap(a, b, runs=2000, seed=0):
    """Redraw EXAMPLES, and take both grades of each. Returns the difference b - a of every redraw."""
    rng, gaps = random.Random(seed), [y - x for x, y in zip(a, b)]
    return [mean(rng.choices(gaps, k=len(gaps))) for _ in range(runs)]


def separate_bootstrap(a, b, runs=2000, seed=0):
    """Redraw a and b independently, as if they had answered different examples."""
    rng = random.Random(seed)
    return [mean(rng.choices(b, k=len(b))) - mean(rng.choices(a, k=len(a))) for _ in range(runs)]


def points(share):
    """0.08 as '+8.0'. Percentage points, with a sign."""
    return f"{100 * share:+.1f}"
