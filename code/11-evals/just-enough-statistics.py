"""Just enough statistics for evals: how far a pass rate moves when nothing changed.

Run:  python just-enough-statistics.py          no key, no network, about a second

Needs only the Python standard library, and code/_lib/eval_stats.py, first_eval.py and json_runs.py
from this repository.

The idea: an eval set is a random draw of examples, so its pass rate is a random draw too. Simulate
one system many times and count how far the scores scatter. One line of arithmetic, the standard
error, predicts that scatter. Then put it beside every pass rate you report.

What is real here: 200 grades, from a recording of SmolLM2-1.7B-Instruct made on 2026-12-25 for an
earlier lesson. Everything else is simulated from a true rate that we choose. No model runs.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. mean, variance, standard deviation
  2. one system, 2,000 evals
  3. the formula against the count
  4. a report line for real grades
  5. the same rows, ten times
  6. a perfect score
  7. the exact chance, by the binomial formula
  8. examples that come in families
  9. dividing by n or by n - 1
"""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
import first_eval
from eval_stats import FAMILY, GRADES_A, GRADES_B, bars


def title(text):
    print(f"\n----- {text} -----")


def close(got, want, tolerance=5e-5):
    assert abs(got - want) <= tolerance, f"expected {want}, got {got}"


# ----- the real grades are what the recording says ---------------------------------------------

for prompt, grades in (("A", GRADES_A), ("B", GRADES_B)):
    again = [int(first_eval.passes(first_eval.ask(prompt, e), e["gold"])) for e in first_eval.INBOX]
    assert again == grades, f"the grades of prompt {prompt} no longer match the recording"
assert FAMILY == [e["id"][:-1] for e in first_eval.INBOX]


# ----- 1. the middle and the spread --------------------------------------------------------------

def mean(values):
    return sum(values) / len(values)


def variance(values):
    m = mean(values)
    return sum((v - m) ** 2 for v in values) / len(values)


def sd(values):
    return math.sqrt(variance(values))


title("1. five grades: 1 1 1 1 0")
five = [1, 1, 1, 1, 0]
print(f"mean {mean(five)}, variance {variance(five):.2f}, standard deviation {sd(five):.2f}")
close(variance(five), 0.16)
close(sd(five), 0.4)


# ----- 2. one system, many evals -----------------------------------------------------------------

def eval_once(p, n, rng):
    return sum(rng.random() < p for _ in range(n))


def many_evals(p, n, runs=2000, seed=0):
    rng = random.Random(seed)
    return [eval_once(p, n, rng) for _ in range(runs)]


title("2. a system that is truly right 80% of the time, 2,000 evals of 20 examples")
counts = many_evals(0.8, 20)
bars(counts, 20)
assert counts[:4] == [14, 14, 15, 15] and counts.count(16) == 446 and (min(counts), max(counts)) == (10, 20)
close(mean(counts) / 20, 0.80145)


# ----- 3. the formula ------------------------------------------------------------------------------

def standard_error(p, n):
    return math.sqrt(p * (1 - p)) / math.sqrt(n)


title("3. the scatter, counted and predicted")
print("  n   counted   formula")
for n, want in ((20, 0.0875), (80, 0.0449), (320, 0.0222)):
    scatter = sd([k / n for k in many_evals(0.8, n)])
    print(f"{n:3d}   {scatter:.4f}    {standard_error(0.8, n):.4f}")
    close(scatter, want)
for n, want in ((20, 0.9565), (100, 0.967)):
    limit = 2 * standard_error(0.8, n) + 1e-9
    close(mean([abs(k / n - 0.8) <= limit for k in many_evals(0.8, n)]), want)


# ----- 4. report real grades -----------------------------------------------------------------------

def report(name, grades):
    n, rate = len(grades), mean(grades)
    se = standard_error(rate, n)
    low, high = rate - 2 * se, rate + 2 * se
    print(f"{name}: {rate:.0%} (standard error {100 * se:.1f} points, n = {n}), ordinary range {low:.0%} to {high:.0%}")
    return se


title("4. real grades")
close(report("A, first 20", GRADES_A[:20]), 0.0894)
close(report("A, all 100 ", GRADES_A), 0.0427)
close(report("B, all 100 ", GRADES_B), 0.0466)


# ----- 5 and 6. where the formula misleads ---------------------------------------------------------

def family_error(grades, family):
    """Add up inside each family before squaring, so errors that point the same way pile up."""
    m, totals = mean(grades), {}
    for grade, name in zip(grades, family):
        totals[name] = totals.get(name, 0) + (grade - m)
    return math.sqrt(sum(t ** 2 for t in totals.values())) / len(grades)


title("5. the same 100 rows, copied ten times")
rows = GRADES_A * 10
print(f"formula on 1,000 rows: {100 * standard_error(mean(rows), 1000):.2f} points")
print(f"counting messages:     {100 * family_error(rows, list(range(100)) * 10):.2f} points")
close(standard_error(mean(rows), 1000), 0.0135)
close(family_error(rows, list(range(100)) * 10), 0.0427)

title("6. 20 of 20")
print("formula:", standard_error(1.0, 20))
for truth, want in ((0.99, 0.8240), (0.95, 0.3670), (0.90, 0.1190), (0.80, 0.0135)):
    perfect = many_evals(truth, 20).count(20) / 2000
    print(f"true rate {truth:.0%}: a perfect score in {perfect:.1%} of evals")
    close(perfect, want, 0.0006)


# ----- 7. the exact chance -------------------------------------------------------------------------

def chance_of(k, n, p):
    return math.comb(n, k) * p ** k * (1 - p) ** (n - k)


title("7. exact chances at a true rate of 80%, n = 20")
at_most_14 = sum(chance_of(k, 20, 0.8) for k in range(15))
print(f"exactly 16: {chance_of(16, 20, 0.8):.4f}   20: {chance_of(20, 20, 0.8):.4f}   14 or fewer: {at_most_14:.4f}")
close(chance_of(16, 20, 0.8), 0.2182)
close(at_most_14, 0.1958)


def within_two(p, n):
    limit = 2 * standard_error(p, n) + 1e-12
    return sum(chance_of(k, n, p) for k in range(n + 1) if abs(k / n - p) <= limit)


print("share of scores within two standard errors of the true rate:")
TABLE = {0.5: (0.979, 0.959, 0.965, 0.954), 0.8: (0.967, 0.956, 0.967, 0.956), 0.95: (0.914, 0.925, 0.966, 0.950)}
for p, row in TABLE.items():
    got = [within_two(p, n) for n in (10, 20, 100, 1000)]
    print(f"  {p:.0%}: " + "  ".join(f"{x:.1%}" for x in got))
    for x, want in zip(got, row):
        close(x, want, 0.0006)


# ----- 8. families -----------------------------------------------------------------------------------

title("8. 100 messages from 20 templates")
for prompt, grades, want in (("A", GRADES_A, 0.0610), ("B", GRADES_B, 0.0767)):
    p = mean(grades)
    print(f"{prompt}: plain {100 * standard_error(p, 100):.1f} points, by template {100 * family_error(grades, FAMILY):.1f} points")
    close(family_error(grades, FAMILY), want)


# ----- 9. n or n - 1 --------------------------------------------------------------------------------

title("9. variance of 5 simulated grades at p = 0.8 (the truth is 0.16)")
rng = random.Random(1)
sets = [[int(rng.random() < 0.8) for _ in range(5)] for _ in range(4000)]
by_n = mean([variance(s) for s in sets])
print(f"dividing by n: {by_n:.3f}   dividing by n - 1: {by_n * 5 / 4:.3f}")
assert abs(by_n - 0.128) < 0.004 and abs(by_n * 5 / 4 - 0.16) < 0.005

# exercise 3: 50 easy and 50 hard examples, in fixed numbers
mixed = math.sqrt((0.95 * 0.05 + 0.45 * 0.55) / 2 / 100)
close(mixed, 0.0384)
close(standard_error(0.7, 100), 0.0458)

print("\nall checks passed")
