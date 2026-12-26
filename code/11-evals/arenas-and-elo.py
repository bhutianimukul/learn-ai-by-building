"""Arenas and Elo: from pairwise votes to a leaderboard, and what the leaderboard cannot say.

Run:  python arenas-and-elo.py        no key, no network, standard library only

Every vote is invented. The models Ash, Birch, Cedar, Dune, Elm and Fern do not exist. The simulated votes
come from strengths that we chose, so each ranking can be compared with the truth.

  1. a rating gap is a win rate
  2. Elo, vote by vote: the order of the votes changes the leader
  3. one fit over all votes (Bradley-Terry): the order does not matter
  4. the rank spread, by Arena's published rule
  5. break it: publish the best of ten entries; voters who like long answers
  6. go deeper: votes needed for a gap, control for length, three models in a circle
"""
import sys
from math import ceil, sqrt
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from arena_votes import (LENGTH, TRUTH, VOTES, best_of, expected, fit, fit_with_length, models_in, rank_spread,
                         ranges, run_elo, show, simulate, simulate_lengths)


def rounded(ratings):
    return {name: round(r) for name, r in ratings.items()}


print("1. a gap is a win rate")
for gap in (0, 23, 100, 200, 400):
    print(f"   ahead by {gap:3}: wins {expected(1000 + gap, 1000):.3f}")
assert [round(expected(1000 + g, 1000), 2) for g in (0, 23, 100, 200, 400)] == [0.5, 0.53, 0.64, 0.76, 0.91]
assert round(32 * expected(1200, 1000), 1) == 24.3 and round(32 * expected(1000, 1200), 1) == 7.7

print("2. Elo, vote by vote")
cast, back = run_elo(VOTES), run_elo(VOTES[::-1])
print("   as cast"); show(cast)
print("   backwards"); show(back)
assert (round(cast["Birch"]), round(cast["Ash"])) == (1057, 1037)
assert (round(back["Birch"]), round(back["Ash"])) == (1013, 1078)


def fit_all(votes, rounds=300):
    """The lesson's own version of the fit: add up every surprise, then move. Slower than fit(), same answer."""
    names = models_in(votes)
    ratings = {name: 1000.0 for name in names}
    battles = {name: sum(name in (a, b) for a, b, _ in votes) for name in names}
    for _ in range(rounds):
        left_over = {name: 0.0 for name in names}
        for a, b, score in votes:
            surprise = score - expected(ratings[a], ratings[b])
            left_over[a] += surprise
            left_over[b] -= surprise
        for name in names:
            ratings[name] += 700 * left_over[name] / battles[name]
    return ratings


print("3. all votes at once")
once = fit_all(VOTES)
show(once)
assert rounded(once) == rounded(fit(VOTES)) == rounded(fit_all(VOTES[::-1])) == {"Ash": 1121, "Birch": 1071, "Cedar": 929, "Elm": 879}


def board(votes):
    scores, limits = fit(votes), ranges(votes)
    spread = rank_spread(limits)
    for place, name in enumerate(sorted(scores, key=scores.get, reverse=True), 1):
        print(f"   {place}. {name:6} {scores[name]:5.0f}  range {limits[name]}  rank {spread[name]}  truth {TRUTH[name]}")
    return scores, limits, spread


print("4. rank and rank spread, 1,200 simulated votes")
scores, limits, spread = board(simulate(TRUTH, 1200))
assert (round(scores["Birch"]), round(scores["Ash"])) == (1057, 1044)
assert spread["Birch"] == spread["Ash"] == (1, 3) and spread["Cedar"] == (1, 6)

print("5. break it: one model of true rating 1000 enters N times, the best score is published")
for battles in (300, 1000, 3000):
    print(f"   {battles:5} votes each:", [round(best_of(n, battles)) for n in (1, 2, 5, 10)])
assert [round(best_of(10, n)) for n in (300, 1000, 3000)] == [1031, 1017, 1010] and round(best_of(1, 1000)) == 1000

print("   voters who like long answers, 2,400 votes")
long_votes = simulate_lengths(TRUTH, LENGTH, taste=60, n=2400, seed=1)
scores, limits, spread = board([v[:3] for v in long_votes])
assert round(scores["Dune"]) == 1092 and limits["Dune"] == (1072, 1115) and spread["Dune"] == (1, 1)

print("6. votes per model to separate two ratings")
needed = {gap: ceil((1.96 * 347 * sqrt(2) / gap) ** 2) for gap in (100, 50, 23, 5)}
print("  ", needed, f"  1,000 votes: ± {1.96 * 347 / sqrt(1000):.1f}")
assert needed[100] == 93 and needed[23] == 1749 and needed[5] == 37006 and round(1.96 * 347 / sqrt(1000), 1) == 21.5

ratings, taste = fit_with_length(long_votes)
print("   with length controlled:", rounded(ratings), f"  points per doubling {taste:.0f}, we set 60")
assert round(ratings["Dune"]) == 984 and round(taste) == 66
assert sorted(ratings, key=ratings.get, reverse=True).index("Dune") == 3

circle = [(a, b, float(i < 7)) for a, b in (("Poet", "Coder"), ("Coder", "Tutor"), ("Tutor", "Poet")) for i in range(10)]
print("   a circle of three:", rounded(fit(circle)))
assert set(rounded(fit(circle)).values()) == {1000}
try:
    fit([("Ash", "Elm", 1.0)])
    raise AssertionError("a model that never lost must have no finite rating")
except ValueError as error:
    print("   one win only:", error)
print("\nAll checks passed.")
