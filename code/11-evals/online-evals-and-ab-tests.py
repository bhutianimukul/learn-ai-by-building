"""Online checks and A/B tests: the analysis, on simulated traffic.

Run:  python online-evals-and-ab-tests.py

Standard library only. No model is called. The users, their questions, the judge and its mistakes are MADE UP
by code/_lib/online.py, so the truth is known and every method can be compared with it.

The steps, as in the lesson:
  1. bucket       two piles from live traffic: one to count, one to read
  2. arm_of       one user, one version
  3. split_gap    is the split fair?
  4. readout      one person, one number
then a test of nothing counted in two ways, a crash that wins the test, how many users a test needs, and a
judge that prefers one version.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from online import CATCH, CLEAR, arm_of, bucket, change_range, mean, per_conversation, per_user, points, readout, split_gap, traffic, true_rate

# ----- Predict: 10,000 against 9,400 --------------------------------------------------------------------


def chance(gap):
    """How often a fair coin gives a gap of this many standard errors or more, on either side."""
    return math.erfc(gap / math.sqrt(2))


gap = split_gap(10_000, 9_400)
print(f"10,000 against 9,400: {gap:.2f} standard errors, by luck 1 time in {1 / chance(gap):,.0f}")
print(f"our limit of 3.5:     1 time in {1 / chance(3.5):,.0f}")
assert round(gap, 2) == 4.31 and 60_000 < 1 / chance(gap) < 61_000 and 2_100 < 1 / chance(3.5) < 2_200

# ----- Step 1: two piles --------------------------------------------------------------------------------

log = traffic(2000, seed=2)
count_pile = [r for r in log if bucket(r["id"]) < 10]
read_pile = [r for r in log if r["down"]]
truth = mean([r["right"] for r in log])
print(f"\n{len(log)} conversations, truly right {truth:.1%}")
for name, pile in [("random 10%", count_pile), ("thumbs down", read_pile)]:
    says = mean([r["judge"] for r in pile])
    print(f"  {name:12}{len(pile):4}  judge {says:.1%}  corrected {true_rate(says, CATCH, CLEAR):.1%}  truly right {mean([r['right'] for r in pile]):.1%}")
assert (len(log), len(count_pile), len(read_pile)) == (9885, 980, 775)
assert round(truth, 3) == 0.697
assert round(true_rate(mean([r["judge"] for r in count_pile]), CATCH, CLEAR), 3) == 0.693
assert round(true_rate(mean([r["judge"] for r in read_pile]), CATCH, CLEAR), 3) == 0.065

# ----- Step 2: one user, one version ----------------------------------------------------------------------

users = [f"u{n:05d}" for n in range(2000)]
first, second = ([arm_of(u, test) for u in users] for test in ("short-prompt", "new-search"))
same = sum(a == b for a, b in zip(first, second))
print(f"\nB in the first test {first.count('B')} of 2000, same letter in both tests {same}")
assert (first.count("B"), same) == (1000, 979)

# ----- Steps 3 and 4: the readout -------------------------------------------------------------------------

print("\nB really is 3 points better, 6,000 users:")
verdicts = [readout(traffic(6000, seed, effect=0.03)) for seed in (1, 2, 3)]
for v in verdicts:
    print("  ", v)
assert ["B is better" in str(v) for v in verdicts] == [True, True, False]

# ----- Experiment 1: 200 tests of nothing -----------------------------------------------------------------

alarms = {"by user": 0, "by conversation": 0}
for seed in range(1, 201):
    rows = traffic(300, seed)
    for name, numbers in [("by user", per_user), ("by conversation", per_conversation)]:
        low, high = change_range(numbers(rows, "A"), numbers(rows, "B"))
        alarms[name] += low > 0 or high < 0
print("\n200 tests of two equal versions, a difference found:", alarms)
assert alarms == {"by user": 12, "by conversation": 45}

# ----- Experiment 2: a crash that wins ---------------------------------------------------------------------

rows = traffic(8000, seed=2, lose=0.3)
a, b = per_user(rows, "A"), per_user(rows, "B")
low, high = change_range(a, b)
print(f"\nB crashes for some: A {len(a)} users, B {len(b)}, gap {split_gap(len(a), len(b)):.1f}. Range {points(low, high)}")
assert (len(a), len(b)) == (3968, 3457) and round(split_gap(len(a), len(b)), 1) == 5.9
assert (round(100 * low, 1), round(100 * high, 1)) == (1.2, 4.1)
assert "split" in str(readout(rows))

# ----- Go deeper: how many users ----------------------------------------------------------------------------


def users_needed(sd, gap, catch=1.0, clear=1.0):
    seen = gap * (catch + clear - 1)
    return math.ceil(round(16 * sd ** 2 / seen ** 2, 6))


marks = per_user(traffic(6000, seed=1), "A")
m = mean(marks)
sd = math.sqrt(mean([(x - m) ** 2 for x in marks]))
sizes = [users_needed(0.33, g, *j) for g in (0.03, 0.01) for j in ((1, 1), (CATCH, CLEAR))]
days = [math.ceil(2 * n / 400) for n in sizes]
print(f"\nstandard deviation per user {sd:.2f}. Users per version {sizes}, days {days}")
assert round(sd, 2) == 0.33 and sizes == [1936, 3442, 17424, 30976] and days == [10, 18, 88, 155]

# ----- Go deeper: a judge that takes sides --------------------------------------------------------------------


def says(right, catch, clear):
    return right * clear + (1 - right) * (1 - catch)


def true_gap(says_a, says_b, rates_a, rates_b):
    return true_rate(says_b, *rates_b) - true_rate(says_a, *rates_a)


on_a, on_b = (0.80, 0.95), (0.60, 0.95)
a, b = says(0.70, *on_a), says(0.70, *on_b)
pooled, own = true_gap(a, b, on_a, on_a), true_gap(a, b, on_a, on_b)
print(f"\nboth 70% right. The judge says A {a:.1%}, B {b:.1%}. One correction {100 * pooled:+.1f}, one for each {100 * own:+.1f} points")
assert round(b - a, 4) == 0.06 and round(pooled, 4) == 0.08 and abs(own) < 1e-9
