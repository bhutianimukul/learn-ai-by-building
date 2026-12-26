"""Public benchmarks: five real items, their marking rules, and what two published scores of one model hide.

Run:  python public-benchmarks.py

Standard library only. No model is called and no key is needed.

The items, the rules and the published results are copies (sources and licences in code/_lib/bench_items.py). Every reply
here is typed by us. The tests of the SWE-bench item are rebuilt with a small stand-in for astropy's models: 13 of its 15.
The official SWE-bench program was not run.

The steps, as in the lesson:
  1. find the number, strict and flexible       2. the letter, and what guessing adds
  3. a patch and its two lists of tests         4. two real scores, task by task
then two experiments (six right answers, a wrong patch that passes), METR's time horizon, and your own mix of tasks.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from bench_items import (FAIL_TO_PASS, GPT5_RUNS, GSM8K, MMLU_PRO, PASS_TO_PASS, RUN_NEW, RUN_OLD, SAME_18, all_tasks,
                         depends, fit, flexible, letter, make_cstack, rot, run_tests, scl1, sh1, strict)

# ----- 1 and experiment 1: the number -----------------------------------------------------------------

print("strict  flexible  reply")
for reply in SAME_18:
    print(f"{str(strict(reply)):7} {str(flexible(reply)):9} {reply!r}")
key = GSM8K[0]["answer"]
assert sum(strict(r) == key for r in SAME_18) == 1 and sum(flexible(r) == key for r in SAME_18) == 4
assert flexible("I am not sure. Maybe 20, maybe 18.") == key
assert strict("His profit is $70,000.") is None and flexible("His profit is $70,000.") == GSM8K[1]["answer"]

# ----- 2: the letter ----------------------------------------------------------------------------------


def score(known, options):
    """Expected score of a model that knows a share of the answers and guesses all the others."""
    return known + (1 - known) / options


assert letter("30% of 32 is 9.60, so the answer is (F).") == MMLU_PRO[0]["answer"]
print(f"\nknows 40%: {score(0.4, 4):.0%} with 4 options, {score(0.4, 10):.0%} with 10")
assert (round(score(0.4, 4), 2), round(score(0.4, 10), 2)) == (0.55, 0.46)

# ----- 3 and experiment 2: the patch ------------------------------------------------------------------


def before(right):
    return [[1] * len(right[0]) for _ in right]


def diagonal(right):
    return [[int(i == j) for j in range(len(right[0]))] for i in range(len(right))]


def upstream(right):
    return right


print()
nested = sh1 & (rot & scl1)
for name, patch in (("before", before), ("upstream", upstream), ("diagonal", diagonal)):
    results = run_tests(make_cstack(patch))
    failed = [t for t, ok in results.items() if not ok]
    print(f"{name:9} passed {sum(results.values())} of {len(results)}   a rotation inside: {depends(nested, make_cstack(patch))[1:3]}")
    assert failed == (FAIL_TO_PASS if name == "before" else [])
assert len(PASS_TO_PASS) == 11
assert depends(nested, make_cstack(upstream)) == [[1, 0, 0, 0], [0, 1, 1, 0], [0, 1, 1, 0], [0, 0, 0, 1]]
assert depends(nested, make_cstack(diagonal)) == [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]]

# ----- 4: two real scores -----------------------------------------------------------------------------

old, new = all_tasks(RUN_OLD), all_tasks(RUN_NEW)
won, lost = sum(y > x for x, y in zip(old, new)), sum(y < x for x, y in zip(old, new))
print()
for name, run in (("version 1", old), ("version 2", new)):
    p = sum(run) / len(run)
    print(f"{name}: {sum(run)} of {len(run)} = {p:.1%}, give or take {1.96 * math.sqrt(p * (1 - p) / len(run)):.1%}")
coin = 2 * sum(math.comb(won + lost, k) for k in range(max(won, lost), won + lost + 1)) / 2 ** (won + lost)
print(f"changed {won + lost}: {won} newly solved, {lost} lost. A coin is at least that uneven with chance {coin:.2f}")
assert (len(old), sum(old), sum(new), won, lost, round(coin, 1)) == (500, 359, 364, 33, 28, 0.6)
assert len(RUN_OLD["django"]) == 231

# ----- the time horizon -------------------------------------------------------------------------------


def horizon(p, a, b):
    return 2 ** ((math.log(p / (1 - p)) - a) / b)


a, b = fit(GPT5_RUNS)
half, most = horizon(0.5, a, b), horizon(0.8, a, b)
print(f"\nGPT-5, METR's runs: 50% at {half:.0f} minutes, 80% at {most:.0f} minutes (METR publishes 203.0 and 38.3)")
assert abs(half - 203.01) < 0.5 and abs(most - 38.31) < 0.1
assert len(GPT5_RUNS) == 228 and sum(t[2] for t in GPT5_RUNS) == 1056 and sum(t[0] > 960 for t in GPT5_RUNS) == 4


def between(low, high):
    part = [t for t in GPT5_RUNS if low < t[0] <= high]
    return sum(t[1] for t in part), sum(t[2] for t in part)


assert between(60, 240) == (31, 95) and between(240, 960) == (80, 189)

# ----- your own mix -----------------------------------------------------------------------------------


def rate(tasks):
    return sum(tasks) / len(tasks)


print()
MINE = {"sympy": 0.5, "scikit-learn": 0.3, "pytest": 0.2}
seen = []
for name, run in (("version 1", RUN_OLD), ("version 2", RUN_NEW)):
    no_django = [x for project, tasks in run.items() if project != "django" for x in tasks]
    mine = sum(share * rate(run[project]) for project, share in MINE.items())
    seen.append((round(100 * rate(no_django), 1), round(100 * mine, 1)))
    print(f"{name}   all {rate(all_tasks(run)):.1%}   without Django {rate(no_django):.1%}   my mix {mine:.1%}")
assert seen == [(69.5, 75.4), (68.0, 74.3)]
print("\nall checks passed")
