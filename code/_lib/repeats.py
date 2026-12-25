"""Supplied for the lesson 11-evals/repeated-runs. Standard library only.

A cell loads this file with uses="repeats". The lesson's script imports it.

THE AGENT HERE IS A STAND-IN, not a model. For each task it tosses a weighted coin with a chance that we chose (RATES).
A real agent has such chances too, but nobody can look them up. Three stand-ins share one average, 75%:

    steady   75% on every task
    mixed    always right on two tasks, and down to 25% on the hardest
    split    always right on six tasks, always wrong on two

RUNS holds ten attempts per task for each of them, drawn with seed 212. We picked that seed because all three then
pass exactly 60 of their 80 attempts, so their average is the same on paper too.
"""
import math
import random

TASKS = ["track an order", "change an address", "cancel an order", "refund one item",
         "refund two items", "swap a size", "split a delivery", "merge two accounts"]
RATES = {
    "steady": [0.75] * 8,
    "mixed": [1, 1, 0.95, 0.9, 0.8, 0.6, 0.5, 0.25],
    "split": [1, 1, 1, 1, 1, 1, 0, 0],
}
SEED = 212


def stand_in(agent, task, rng):
    """One attempt at one task, from a clean start. 1 if the end state is right, else 0."""
    return int(rng.random() < RATES[agent][TASKS.index(task)])


def ten_runs(agent, n=10, seed=SEED):
    """n attempts at each of the 8 tasks: {task: [1, 0, 1, ...]}"""
    rng = random.Random(seed)
    return {task: [stand_in(agent, task, rng) for _ in range(n)] for task in TASKS}


RUNS = {agent: ten_runs(agent) for agent in RATES}


def mean(values):
    values = list(values)
    return sum(values) / len(values)


# ---------- when the chance p of one attempt is known ----------

def at_least_once(p, k):
    """pass@k of one task: the chance that at least one of k attempts passes."""
    return 1 - (1 - p) ** k


def every_time(p, k):
    """pass^k of one task: the chance that all k attempts pass."""
    return p ** k


# ---------- when all you have is c passes in n attempts (the estimators of the tau-bench paper) ----------

def pass_at(c, n, k):
    """Pick k of the n attempts at random. How often is at least one of them a pass?"""
    return 1 - math.comb(n - c, k) / math.comb(n, k)


def pass_hat(c, n, k):
    """Pick k of the n attempts at random. How often are all of them passes?"""
    return math.comb(c, k) / math.comb(n, k)


def report(runs, k):
    """(average pass rate, pass@k, pass^k), each averaged over the tasks."""
    rows = [(sum(r), len(r)) for r in runs.values()]
    return mean(c / n for c, n in rows), mean(pass_at(c, n, k) for c, n in rows), mean(pass_hat(c, n, k) for c, n in rows)
