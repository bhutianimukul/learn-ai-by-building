"""Supplied for the lesson "Does the judge agree with a human?" (11-evals/does-the-judge-agree).

Working versions of what the lesson builds, under the same names. Standard library only.

"Positive" means that a failure is there, so the two rates are
  catch rate   of the replies a person fails, the share the judge fails too     (TPR, recall)
  clear rate   of the replies a person passes, the share the judge passes too   (TNR, specificity)
"""
import math
import random


def table(ours, theirs):
    """The four counts, from two lists of 'pass' and 'fail'."""
    pairs = list(zip(ours, theirs, strict=True))
    return {"caught": pairs.count(("fail", "fail")), "missed": pairs.count(("fail", "pass")),
            "false_alarms": pairs.count(("pass", "fail")), "cleared": pairs.count(("pass", "pass"))}


def rates(t):
    """(catch rate, clear rate)"""
    return t["caught"] / (t["caught"] + t["missed"]), t["cleared"] / (t["cleared"] + t["false_alarms"])


def agreement(t):
    return (t["caught"] + t["cleared"]) / sum(t.values())


def kappa(t):
    """Agreement beyond what chance gives. None when chance alone already agrees on everything."""
    n = sum(t.values())
    we_fail, judge_fails = (t["caught"] + t["missed"]) / n, (t["caught"] + t["false_alarms"]) / n
    by_chance = we_fail * judge_fails + (1 - we_fail) * (1 - judge_fails)
    return None if by_chance == 1 else (agreement(t) - by_chance) / (1 - by_chance)


def true_pass_rate(judge_says, catch, clear):
    """The pass rate a person would report, from the rate the judge reports. None when the judge cannot tell."""
    power = catch + clear - 1
    return None if power <= 0 else (judge_says + catch - 1) / power


def wilson(k, n, z=1.96):
    """A 95% interval for k of n. Built in the lesson on sample size and confidence."""
    p = k / n
    middle = p + z * z / (2 * n)
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))
    return (middle - half) / (1 + z * z / n), (middle + half) / (1 + z * z / n)


def share(k, n):
    low, high = wilson(k, n)
    return f"{k} of {n} = {k / n:.0%}  ({low:.0%} to {high:.0%})"


def draw(rate, n, rng):
    """How many of n come out 'yes' when each does so with this chance."""
    return sum(rng.random() < rate for _ in range(n))


def corrected_range(judge_says, caught, bad, cleared, good, rounds=2000, seed=0):
    """The middle 95% of corrected rates when the labelled set is drawn again and again."""
    rng, results = random.Random(seed), []
    for _ in range(rounds):
        p = true_pass_rate(judge_says, draw(caught / bad, bad, rng) / bad, draw(cleared / good, good, rng) / good)
        if p is not None:
            results.append(min(1, max(0, p)))
    results.sort()
    return results[int(0.025 * len(results))], results[int(0.975 * len(results)) - 1]
