"""Recommendation systems: matrix factorisation from scratch on a small ratings table.

Run:  python recommendation-systems.py          no key, no network, about two seconds

Needs only the Python standard library, and code/_lib/taste_table.py from this repository.
All data is made up. No two-tower network is trained here: part 6 is only the arithmetic of its loss.

  1. averages: the baseline to beat
  2. tastes learned from the ratings
  3. too many tastes and no rent
  4. clicks only, then with unseen films as zeros
  5. a new user: a few ratings against fixed film tastes
  6. the popular item as an unfair negative
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from taste_table import (FILMS, HELD_OUT, RATINGS, TRAIN, USERS, dice, dot, new_model, predict, rmse,
                         sgd_step, show, shuffled, solve, train)


def averages(rows):
    """The overall average, then each film's and each user's average distance from it."""
    middle = sum(stars for _, _, stars in rows) / len(rows)
    film, user = {}, {}
    for i in range(FILMS):
        mine = [s - middle for _, f, s in rows if f == i]
        film[i] = sum(mine) / len(mine) if mine else 0
    for u in range(USERS):
        mine = [s - middle - film[f] for v, f, s in rows if v == u]
        user[u] = sum(mine) / len(mine) if mine else 0
    return middle, film, user


def score(m, rows):
    return rmse(rows, lambda u, i: predict(m, u, i))


def train_on_clicks(clicks, zeros_per_click):
    """Every click is a 1. Every sampled film without a click is a 0."""
    seen, roll = set(clicks), dice(5)
    rows = [(u, i, 1) for u, i in clicks]
    for u, _ in clicks:
        for _ in range(zeros_per_click):
            film = int(roll() * FILMS)
            while (u, film) in seen:
                film = int(roll() * FILMS)
            rows.append((u, film, 0))
    m = new_model(2, average=sum(r[2] for r in rows) / len(rows))
    for epoch in range(60):
        for u, i, target in shuffled(rows, 100 + epoch):
            sgd_step(m, u, i, target)
    return m, rows


def right_order(guess, clicks, later):
    """How often a later click gets a higher score than a film the same user never clicked. 0.5 is a coin."""
    known, future, wins, pairs = set(clicks), set(later), 0, 0
    for u, i in later:
        for j in range(FILMS):
            if (u, j) not in known and (u, j) not in future:
                gap = guess(u, i) - guess(u, j)
                wins += 0.5 if abs(gap) < 1e-9 else gap > 0
                pairs += 1
    return wins / pairs


def fold_in(m, rows, rent=1.0):
    """A new user's habit and tastes, from their ratings, with the films left as they are."""
    inputs = [[1, *m["q"][i]] for _, i, _ in rows]
    targets = [s - m["average"] - m["bi"][i] for _, i, s in rows]
    n = len(m["q"][0]) + 1
    table = [[sum(x[a] * x[b] for x in inputs) + (rent if a == b else 0) for b in range(n)] for a in range(n)]
    return solve(table, [sum(x[a] * t for x, t in zip(inputs, targets)) for a in range(n)])


def batch_shares(scores, how_often=None):
    if how_often:
        scores = [s - math.log(q) for s, q in zip(scores, how_often)]
    raw = [math.exp(s) for s in scores]
    return [r / sum(raw) for r in raw]


def main():
    print(f"{len(RATINGS)} ratings of {USERS} users and {FILMS} films, {len(RATINGS) / USERS / FILMS:.0%} of the table")
    print("1. averages")
    middle, film, user = averages(TRAIN)
    flat = rmse(HELD_OUT, lambda u, i: middle)
    base = rmse(HELD_OUT, lambda u, i: middle + film[i] + user[u])
    print(f"   held-out miss: everyone the average {middle:.2f} -> {flat:.2f}; with film and user averages -> {base:.2f}")
    assert (round(middle, 2), round(flat, 2), round(base, 2)) == (3.60, 0.80, 0.74)

    print("2. and 3. tastes (100 rounds)")
    results = {}
    for k, rent in ((0, 0.05), (1, 0.05), (2, 0.05), (5, 0.05), (10, 0.05), (10, 0)):
        m = train(k, 100, rent=rent)
        results[k, rent] = (round(score(m, TRAIN), 2), round(score(m, HELD_OUT), 2))
        print(f"   {k:2} tastes, rent {rent}: training {results[k, rent][0]:.2f}, held out {results[k, rent][1]:.2f}")
    assert results[2, 0.05] == (0.28, 0.40)

    print("4. clicks")
    clicks = [(u, i) for u, i, s in TRAIN if s >= 4]
    later = [(u, i) for u, i, s in HELD_OUT if s >= 4]
    print(f"   {len(clicks)} clicks, {len(later)} later ones")
    for zeros in (0, 2):
        m, rows = train_on_clicks(clicks, zeros)
        new = [predict(m, u, i) for u in range(USERS) for i in range(FILMS) if (u, i) not in set(clicks)]
        order = right_order(lambda u, i: predict(m, u, i), clicks, later)
        print(f"   {zeros} zeros per click: training miss {score(m, rows):.3f}, unseen films {min(new):.2f} to {max(new):.2f}, right order {order:.2f}")
    counts = [sum(i == f for _, i in clicks) for f in range(FILMS)]
    print(f"   most clicked first: right order {right_order(lambda u, i: counts[i], clicks, later):.2f}")

    print("5. new users")
    old = [r for r in RATINGS if r[0] < 50]
    m = new_model(2, average=sum(r[2] for r in old) / len(old))
    for epoch in range(100):
        for u, i, s in shuffled(old, 100 + epoch):
            sgd_step(m, u, i, s)
    misses = {}
    for n in (0, 1, 3, 5, 8):
        squares = []
        for u in range(50, 60):
            mine = [r for r in RATINGS if r[0] == u]
            w = fold_in(m, mine[:n])
            squares += [(s - m["average"] - m["bi"][i] - dot(w, [1, *m["q"][i]])) ** 2 for _, i, s in mine[8:]]
        misses[n] = round(math.sqrt(sum(squares) / len(squares)), 2)
    print("   miss on 8 further ratings, by ratings known:", misses)
    assert misses[8] < misses[3] < misses[0]

    print("6. shares in a batch")
    plain, fair = batch_shares([2, 2, 2]), batch_shares([2, 2, 2], [0.01, 0.5, 0.01])
    print("  ", show(plain), show(fair))
    assert show(plain) == [0.33, 0.33, 0.33] and show(fair) == [0.5, 0.01, 0.5]


if __name__ == "__main__":
    main()
