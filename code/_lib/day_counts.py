"""Twelve weeks of made-up daily requests, and three small ways to forecast them.

Used by the lesson 1-neural-networks/time-series. Standard library only.
The rule behind the data is planted, so a forecast can be compared with what is knowable:

    requests of a day = 200 + 1 for every day passed + the weekday's own part + noise of about 6

All counts are in thousands of requests. Day 0 is a Monday. widgets/time-series.js holds a copy of DAYS.
"""
import random

WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
PLANTED_WEEK = [0, 8, 10, 6, -4, -42, -50]


def make_days(n=84, seed=1):
    roll = random.Random(seed)
    return [round(200 + day + PLANTED_WEEK[day % 7] + roll.gauss(0, 6)) for day in range(n)]


DAYS = make_days()
CUT, AHEAD = 70, 14        # ten weeks are known, two weeks are asked for


def mae(truth, guesses):
    """Mean absolute error: the average size of the misses."""
    return sum(abs(t - g) for t, g in zip(truth, guesses)) / len(truth)


def solve(table, right):
    """The weights w with table · w = right, by elimination."""
    n = len(right)
    rows = [list(map(float, table[i])) + [float(right[i])] for i in range(n)]
    for i in range(n):
        best = max(range(i, n), key=lambda r: abs(rows[r][i]))
        rows[i], rows[best] = rows[best], rows[i]
        if abs(rows[i][i]) < 1e-9:
            raise ValueError("no single answer: one column can be made from the others, or there are too few days")
        for r in range(n):
            if r != i:
                factor = rows[r][i] / rows[i][i]
                rows[r] = [a - factor * b for a, b in zip(rows[r], rows[i])]
    return [rows[i][n] / rows[i][i] for i in range(n)]


def fit(rows, ys):
    """The weights with the lowest squared error (the normal equations of the linear regression lesson)."""
    k = len(rows[0])
    table = [[sum(r[i] * r[j] for r in rows) for j in range(k)] for i in range(k)]
    return solve(table, [sum(r[i] * y for r, y in zip(rows, ys)) for i in range(k)])


def dot(row, weights):
    return sum(x * w for x, w in zip(row, weights))


def naive(known, ahead):
    """Every coming day equals the last known day."""
    return [known[-1]] * ahead


def seasonal_naive(known, ahead):
    """Every coming day equals the last known day with the same weekday."""
    return [known[len(known) - 7 + k % 7] for k in range(ahead)]


def calendar_row(day):
    """What the calendar alone says about a day: its number, and a 1 for its weekday."""
    return [day] + [1 if day % 7 == w else 0 for w in range(7)]


def regression(known, ahead):
    """A growth per day and one level per weekday, fitted to the known days only."""
    n = len(known)
    weights = fit([calendar_row(d) for d in range(n)], known)
    return [dot(calendar_row(d), weights) for d in range(n, n + ahead)]


def new_customer(days, start=60, extra=60):
    """The same days, with a level that jumps on one day and stays there."""
    return [v + (extra if day >= start else 0) for day, v in enumerate(days)]
