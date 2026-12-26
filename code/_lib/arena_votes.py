"""Supplied for the lesson "Arenas and Elo" (11-evals/arenas-and-elo).

A cell loads it with uses="arena_votes". A script imports it. Standard library only. No model is called.

Every vote here is OURS. Ash, Birch, Cedar and Elm are invented models, and nobody voted.
  VOTES      24 votes, written by us so that the order of the votes matters
  simulate() makes votes from strengths that we choose, so that a ranking can be compared with the truth.
             A real arena never knows the truth.

A vote is (left, right, score). score is the left model's result: 1 won, 0.5 tie, 0 lost.

What the lesson builds, with working versions here under the same names:
  expected(ra, rb)            the chance that the left model wins, from two ratings
  run_elo(votes, k)           ratings that move after every vote
  fit(votes)                  one set of ratings for all votes at once (the Bradley-Terry model)
  rank_spread(ranges)         the best and the worst rank that the ranges allow
"""
import random

_LOG = """
Birch Ash 0 | Birch Elm 0 | Birch Ash 0 | Birch Cedar 0 | Cedar Ash 0 | Cedar Birch 0 | Elm Ash 0 | Cedar Ash 0
Elm Cedar 1 | Birch Elm 1 | Birch Elm 1 | Ash Cedar 1 | Cedar Elm 1 | Ash Birch 0.5 | Birch Cedar 1 | Ash Elm 1
Elm Ash 0 | Birch Elm 1 | Birch Cedar 1 | Birch Ash 1 | Cedar Elm 1 | Cedar Elm 0.5 | Ash Elm 0 | Cedar Ash 1
"""
VOTES = [(a, b, float(s)) for a, b, s in (v.split() for v in _LOG.replace("\n", " | ").split(" | ") if v.strip())]


def models_in(votes):
    return sorted({name for a, b, _ in votes for name in (a, b)})


def expected(ra, rb):
    """The share of battles the first model should win. 400 points are odds of 10 to 1."""
    return 1 / (1 + 10 ** ((rb - ra) / 400))


def run_elo(votes, k=32, start=1000):
    ratings = {name: float(start) for name in models_in(votes)}
    for a, b, score in votes:
        points = k * (score - expected(ratings[a], ratings[b]))
        ratings[a] += points
        ratings[b] -= points
    return ratings


def connected(votes):
    """Can every model reach every other through "took points from"? If not, some rating runs to infinity."""
    names = models_in(votes)
    beats = {n: set() for n in names}
    for a, b, s in votes:
        if s > 0:
            beats[a].add(b)
        if s < 1:
            beats[b].add(a)
    for n in names:
        seen, todo = {n}, [n]
        while todo:
            for m in beats[todo.pop()] - seen:
                seen.add(m)
                todo.append(m)
        if len(seen) < len(names):
            return False
    return True


def fit(votes, rounds=2000):
    """Bradley-Terry: the strengths under which these votes are most likely. The average rating is set to 1000."""
    from math import log10
    names = models_in(votes)
    if not connected(votes):
        raise ValueError("No finite rating: some model never took a point from the others, or never lost one.")
    points = dict.fromkeys(names, 0.0)
    met = {}
    for a, b, s in votes:
        points[a] += s
        points[b] += 1 - s
        met[a, b] = met.get((a, b), 0) + 1
        met[b, a] = met.get((b, a), 0) + 1
    strength = dict.fromkeys(names, 1.0)
    for _ in range(rounds):
        new = {n: points[n] / sum(met.get((n, m), 0) / (strength[n] + strength[m]) for m in names if m != n) for n in names}
        middle = 1.0
        for n in names:
            middle *= new[n] ** (1 / len(names))
        new = {n: new[n] / middle for n in names}
        done = max(abs(new[n] / strength[n] - 1) for n in names) < 1e-9
        strength = new
        if done:
            break
    return {n: 1000 + 400 * log10(strength[n]) for n in names}


def simulate(truth, n, seed=0):
    """n votes between random pairs. The better model wins as often as expected() says. No ties."""
    rng = random.Random(seed)
    votes = []
    for _ in range(n):
        a, b = rng.sample(sorted(truth), 2)
        votes.append((a, b, float(rng.random() < expected(truth[a], truth[b]))))
    return votes


def simulate_lengths(truth, usual, taste, n, seed=0):
    """Voters who like long answers. Returns (left, right, score, longer).

    An answer has between half and twice its model's usual number of words. `longer` counts doublings: 1 means
    the left answer is twice as long, -2 means the right one is four times as long. Each doubling is worth
    `taste` rating points to a voter."""
    from math import log2
    rng = random.Random(seed)
    votes = []
    for _ in range(n):
        a, b = rng.sample(sorted(truth), 2)
        longer = log2(usual[a] / usual[b]) + rng.uniform(-1, 1) - rng.uniform(-1, 1)
        votes.append((a, b, float(rng.random() < expected(truth[a] + taste * longer, truth[b])), longer))
    return votes


def fit_with_length(votes, rounds=60):
    """Bradley-Terry with one extra number: the rating points that voters give per doubling of length.

    Repeated small corrections: move each rating by its average surprise, then the length number by its own."""
    names = models_in(v[:3] for v in votes)
    ratings, per_doubling = dict.fromkeys(names, 1000.0), 0.0
    met = {n: sum(n in v[:2] for v in votes) for n in names}
    size = sum(v[3] ** 2 for v in votes)
    step = 4 * 400 / 2.302585                              # turns an average surprise into rating points
    for _ in range(rounds):
        gain, long_gain = dict.fromkeys(names, 0.0), 0.0
        for a, b, score, longer in votes:
            surprise = score - expected(ratings[a] + per_doubling * longer, ratings[b])
            gain[a] += surprise
            gain[b] -= surprise
            long_gain += surprise * longer
        for n in names:
            ratings[n] += step * gain[n] / met[n]
        per_doubling += step * long_gain / size
        middle = sum(ratings.values()) / len(names)
        ratings = {n: r - middle + 1000 for n, r in ratings.items()}
    return ratings, per_doubling


def best_of(variants, battles, tries=2000, seed=0):
    """One model of true rating 1000 enters `variants` times. Each entry is measured on its own `battles`
    against opponents of rating 1000. Returns the average of the best measured rating."""
    from math import log10, sqrt
    rng = random.Random(seed)
    total = 0.0
    for _ in range(tries):
        top = max(rng.gauss(0.5, 0.5 / sqrt(battles)) for _ in range(variants))     # a win rate, with its luck
        total += 1000 + 400 * log10(top / (1 - top))
    return total / tries


def ranges(votes, runs=200, seed=0):
    """A 95% range for each rating: redraw the votes, fit again, cut 2.5% off each end."""
    rng = random.Random(seed)
    tries = [fit(rng.choices(votes, k=len(votes))) for _ in range(runs)]
    out = {}
    for n in models_in(votes):
        values = sorted(t[n] for t in tries)
        cut = round(0.025 * runs)
        out[n] = (round(values[cut]), round(values[-cut - 1]))
    return out


def rank_spread(ranges_):
    """Arena's published rule. Best: 1 + models surely above me. Worst: 1 + models possibly above me."""
    out = {}
    for me, (low, high) in ranges_.items():
        others = [r for name, r in ranges_.items() if name != me]
        out[me] = (1 + sum(o[0] > high for o in others), 1 + sum(o[1] > low for o in others))
    return out


def show(ratings, extra=None):
    for place, (name, r) in enumerate(sorted(ratings.items(), key=lambda kv: -kv[1]), 1):
        print(f"{place}. {name:6} {r:6.0f}" + (f"   {extra[name]}" if extra else ""))


# Six invented models. TRUTH is what an arena would like to find out. LENGTH is words in a usual answer.
TRUTH = {"Ash": 1060, "Birch": 1050, "Cedar": 1000, "Dune": 990, "Elm": 960, "Fern": 940}
LENGTH = {"Ash": 120, "Birch": 120, "Cedar": 120, "Dune": 480, "Elm": 120, "Fern": 120}
