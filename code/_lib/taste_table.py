"""Supplied data and small functions for the lesson "Classical ML 8: recommendation systems".

Everything here is made up: 60 users, 40 films, and two hidden tastes that were planted.
A rating is a tuple (user, film, stars). Standard library only.
"""
import math

USERS, FILMS = 60, 40


def dice(seed):
    """A small random number generator, so that every reader gets the same rows."""
    state = [seed * 7919 + 1]

    def roll():
        state[0] = state[0] * 16807 % 2147483647
        return state[0] / 2147483647
    for _ in range(3):                                  # the first numbers of nearby seeds look alike
        roll()
    return roll


def bell(roll):
    """One random number from the bell curve: average 0, spread 1."""
    return math.sqrt(-2 * math.log(roll())) * math.cos(2 * math.pi * roll())


def shuffled(items, seed):
    items, roll = list(items), dice(seed)
    for i in range(len(items) - 1, 0, -1):
        j = int(roll() * (i + 1))
        items[i], items[j] = items[j], items[i]
    return items


def make_ratings(seed=77, per_user=16):
    """stars = 3.5 + user's habit + film's quality + match of two tastes + noise, kept between 1 and 5."""
    roll = dice(seed)
    habit = [0.35 * bell(roll) for _ in range(USERS)]
    quality = [0.45 * bell(roll) for _ in range(FILMS)]
    taste = [[0.85 * bell(roll) for _ in range(2)] for _ in range(USERS)]
    trait = [[0.85 * bell(roll) for _ in range(2)] for _ in range(FILMS)]
    rows = []
    for u in range(USERS):
        for i in shuffled(range(FILMS), 1000 + u)[:per_user]:
            stars = 3.5 + habit[u] + quality[i] + dot(taste[u], trait[i]) + 0.3 * bell(roll)
            rows.append((u, i, round(2 * min(5, max(1, stars))) / 2))        # half stars
    return rows


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


RATINGS = shuffled(make_ratings(), 9)
TRAIN, HELD_OUT = RATINGS[:720], RATINGS[720:]          # three quarters to learn from


def rmse(rows, guess):
    """The typical miss in stars. guess is a function of user and film."""
    return math.sqrt(sum((stars - guess(u, i)) ** 2 for u, i, stars in rows) / len(rows))


def new_model(k, seed=3, users=USERS, films=FILMS, average=None):
    """k small random numbers per user and per film, and biases that start at 0."""
    roll = dice(seed)
    if average is None:
        average = sum(stars for _, _, stars in TRAIN) / len(TRAIN)
    return {"average": average, "bu": [0.0] * users, "bi": [0.0] * films,
            "p": [[0.1 * bell(roll) for _ in range(k)] for _ in range(users)],
            "q": [[0.1 * bell(roll) for _ in range(k)] for _ in range(films)]}


def predict(m, u, i):
    return m["average"] + m["bu"][u] + m["bi"][i] + dot(m["p"][u], m["q"][i])


def sgd_step(m, u, i, stars, rate=0.03, rent=0.05):
    """One rating: look at the miss, and nudge everything that took part in the guess."""
    miss = stars - predict(m, u, i)
    m["bu"][u] += rate * (miss - rent * m["bu"][u])
    m["bi"][i] += rate * (miss - rent * m["bi"][i])
    p, q = m["p"][u], m["q"][i]
    m["p"][u] = [a + rate * (miss * b - rent * a) for a, b in zip(p, q)]
    m["q"][i] = [b + rate * (miss * a - rent * b) for a, b in zip(p, q)]
    return miss


def train(k, epochs=60, rate=0.03, rent=0.05, rows=TRAIN, seed=3):
    m = new_model(k, seed)
    for epoch in range(epochs):
        for u, i, stars in shuffled(rows, 100 + epoch):
            sgd_step(m, u, i, stars, rate, rent)
    return m


def solve(table, right):
    """The numbers w with table times w = right, by elimination."""
    n = len(right)
    rows = [list(row) + [y] for row, y in zip(table, right)]
    for c in range(n):
        best = max(range(c, n), key=lambda r: abs(rows[r][c]))
        rows[c], rows[best] = rows[best], rows[c]
        for r in range(n):
            if r != c:
                f = rows[r][c] / rows[c][c]
                rows[r] = [a - f * b for a, b in zip(rows[r], rows[c])]
    return [rows[c][n] / rows[c][c] for c in range(n)]


def show(v, digits=2):
    return [round(x, digits) + 0.0 for x in v]
