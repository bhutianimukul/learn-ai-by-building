"""Repeated runs: pass@k, pass^k, and why one average hides the difference.

Run:  python repeated-runs.py        the whole lesson, with its numbers checked. Standard library only.

The agent is a STAND-IN: a weighted coin per task, with chances we chose. It lives in code/_lib/repeats.py. No model runs.

  1. eight tasks, ten attempts each
  2. pass@k and pass^k when the chance is known
  3. the same from counts
  4. three agents with one average
  5. attempts that share an environment
  6. a gate that uses the wrong measure
  7. unbiased or not, ten of ten, more tasks or more runs, a published result
"""
import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from repeats import RATES, RUNS, TASKS, at_least_once, every_time, mean, pass_at, pass_hat, report


def close(got, want, within=0.0006):
    assert abs(got - want) <= within, f"got {got}, the lesson says {want}"


print("1. TEN ATTEMPTS PER TASK, the mixed stand-in")
for task, runs in RUNS["mixed"].items():
    print(f"   {task:19} {''.join('✓' if r else '×' for r in runs)}  {sum(runs)} of 10")
assert [sum(r) for r in RUNS["mixed"].values()] == [10, 10, 10, 8, 6, 7, 5, 4]
assert [sum(r) for r in RUNS["steady"].values()] == [7, 9, 9, 6, 6, 8, 8, 7]
assert [sum(r) for r in RUNS["split"].values()] == [10] * 6 + [0] * 2
columns = [sum(r[i] for r in RUNS["mixed"].values()) for i in range(10)]
print("   the eval as ten separate runs, passes of 8:", columns)
assert columns == [5, 5, 7, 4, 8, 5, 6, 6, 7, 7]

print("\n2. THE CHANCE IS KNOWN: 75%")
for k in (1, 2, 3, 5, 8, 10):
    print(f"   k={k:2}  at least once {at_least_once(0.75, k):.1%}   every time {every_time(0.75, k):.1%}")
close(every_time(0.75, 3), 0.4219)
close(every_time(0.75, 8), 0.1001)
close(every_time(0.75, 10), 0.0563)
close(at_least_once(0.75, 3), 0.9844)

print("\n3. FROM COUNTS: 7 of 10")
for k in (1, 3, 8):
    print(f"   k={k}  pass@k {pass_at(7, 10, k):.1%}   pass^k {pass_hat(7, 10, k):.1%}   (7/10)^k {0.7 ** k:.1%}")
close(pass_hat(7, 10, 3), 35 / 120)
close(pass_at(7, 10, 3), 119 / 120)
assert pass_hat(7, 10, 8) == 0

print("\n4. THREE AGENTS, ONE AVERAGE")
table = {}
for agent, runs in RUNS.items():
    for k in (1, 3, 8):
        table[agent, k] = [round(100 * x, 1) for x in report(runs, k)]
    truth = mean(p ** 8 for p in RATES[agent])
    print(f"   {agent:7} pass rate {table[agent, 1][0]}  pass@3 {table[agent, 3][1]}  pass^3 {table[agent, 3][2]}  "
          f"pass@8 {table[agent, 8][1]}  pass^8 {table[agent, 8][2]}   true pass^8 {truth:.1%}")
assert [table[a, 1][0] for a in RUNS] == [75, 75, 75]
assert [table[a, 8][1:] for a in RUNS] == [[100, 5.6], [100, 37.8], [75, 75]]
assert [table[a, 3][1:] for a in RUNS] == [[99.0, 40.6], [96.4, 50.5], [75, 75]]
close(mean(p ** 8 for p in RATES["mixed"]), 0.410, 0.001)

print("\n5. A SHARED ENVIRONMENT")


def ten_tries(p, rng, clean):
    """A task whose end state is 'the refund exists'. Without a clean start, a refund made earlier is still there."""
    state, grades = {"refunded": False}, []
    for _ in range(10):
        if clean:
            state = {"refunded": False}
        if rng.random() < p:
            state["refunded"] = True
        grades.append(int(state["refunded"]))        # the checker looks at the end state only
    return grades


shared = {}
for clean in (True, False):
    rng = random.Random(0)
    counts = [sum(ten_tries(0.5, rng, clean)) for _ in range(2000)]
    shared[clean] = (mean(counts) / 10, mean(pass_hat(c, 10, 3) for c in counts))
    print(f"   {'clean start ' if clean else 'left as is  '} pass rate {shared[clean][0]:.0%}   pass^3 {shared[clean][1]:.0%}")
assert [round(100 * x) for x in shared[True] + shared[False]] == [50, 12, 90, 75], shared
print("   one example, left as is:", ten_tries(0.5, random.Random(5), False))

print("\n6. TWO GATES")
for p in (0.95, 0.80):
    print(f"   true rate {p:.0%}: pass@3 {at_least_once(p, 3):.1%}   pass^3 {every_time(p, 3):.1%}")
close(at_least_once(0.95, 3) - at_least_once(0.80, 3), 0.0079)
close(every_time(0.95, 3) - every_time(0.80, 3), 0.3454)

print("\n7. GO DEEPER")


def average_estimate(estimate, p, n):
    """The mean of estimate(c) over every possible count c, weighted by its chance."""
    return sum(math.comb(n, c) * p ** c * (1 - p) ** (n - c) * estimate(c) for c in range(n + 1))


counted = average_estimate(lambda c: pass_hat(c, 10, 8), 0.75, 10)
powered = average_estimate(lambda c: (c / 10) ** 8, 0.75, 10)
print(f"   true pass^8 {0.75 ** 8:.3f}: counting gives {counted:.3f} on average, (c/n)^8 gives {powered:.3f}")
close(counted, 0.1001)
close(powered, 0.2015)

lowest = 0.05 ** (1 / 10)
print(f"   10 of 10: true rates down to {lowest:.1%} do that at least 5 times in 100, and {lowest:.3f}^8 = {lowest ** 8:.1%}")
close(lowest, 0.741)
close(lowest ** 8, 0.091)


def error(rates, tasks, k):
    """Standard error of the average pass rate: tasks drawn from the kind in `rates`, k attempts at each."""
    between = mean((p - mean(rates)) ** 2 for p in rates)
    within = mean(p * (1 - p) for p in rates)
    return math.sqrt(between / tasks + within / (tasks * k))


for tasks, k in ((8, 10), (20, 4), (80, 1)):
    print(f"   {tasks:2} tasks x {k:2} attempts: {error(RATES['mixed'], tasks, k):.1%}")
assert [round(100 * error(RATES["mixed"], t, k), 1) for t, k in ((8, 10), (20, 4), (80, 1))] == [9.9, 6.9, 4.8]
even = [i / 1000 for i in range(1001)]                        # tasks of every difficulty, as in Miller's example
ratios = [round((error(even, 100, k) / error(even, 100, 1)) ** 2, 3) for k in (2, 4, 6)]
print("   Miller's example, variance against one attempt:", ratios)
assert all(abs(r - want) < 0.002 for r, want in zip(ratios, (2 / 3, 1 / 2, 4 / 9)))

print(f"   published: 61.2% per attempt. If every task were alike, pass^8 would be {0.612 ** 8:.1%}")
close(0.612 ** 8, 0.0197)
print("\nAll checks passed.")
