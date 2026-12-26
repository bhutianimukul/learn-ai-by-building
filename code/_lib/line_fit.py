"""Supplied data and small functions for the lesson "Classical ML 1: linear regression".

Everything here is made up: a disk that fills, and calls to a language model with the time each took.
Standard library only.
"""

# A disk of 100 GB, read once an hour.
HOURS = [0, 1, 2, 3, 4]
USED = [51, 52, 55, 60, 62]                   # GB in use


def dice(seed):
    """A small random number generator, so that every reader gets the same rows."""
    state = [seed]

    def roll():
        state[0] = state[0] * 16807 % 2147483647
        return state[0] / 2147483647
    return roll


def make_calls(count, seed):
    """Made-up calls. The planted truth: 0.4 s fixed, 0.1 s per 1,000 tokens read, 1.5 s per 100 written.

    Each time is then up to 0.5 s too fast or too slow.
    """
    roll, rows, seconds = dice(seed), [], []
    for _ in range(count):
        read, written = round(20 * roll(), 2), round(8 * roll(), 2)
        rows.append([1, read, written])       # the 1 is the column for the fixed part
        seconds.append(round(0.4 + 0.1 * read + 1.5 * written + roll() - 0.5, 2))
    return rows, seconds


CALLS, SECONDS = make_calls(40, 5)            # to fit on
NEW_CALLS, NEW_SECONDS = make_calls(40, 6)    # kept aside


def guess(row, weights):
    """Every input times its weight, added up: a dot product."""
    return sum(x * w for x, w in zip(row, weights))


def mse(rows, ys, weights):
    return sum((guess(r, weights) - y) ** 2 for r, y in zip(rows, ys)) / len(ys)


def solve(table, right):
    """Solves len(right) equations by elimination: the weights w with table · w = right."""
    n = len(right)
    rows = [list(map(float, table[i])) + [float(right[i])] for i in range(n)]
    for i in range(n):
        best = max(range(i, n), key=lambda r: abs(rows[r][i]))
        rows[i], rows[best] = rows[best], rows[i]
        if abs(rows[i][i]) < 1e-9:
            raise ValueError("no single answer: one column can be made from the others")
        for r in range(n):
            if r != i:
                factor = rows[r][i] / rows[i][i]
                rows[r] = [a - factor * b for a, b in zip(rows[r], rows[i])]
    return [rows[i][n] / rows[i][i] for i in range(n)]


def leaking_disk():
    """24 hourly readings: half a GB an hour, and 6 GB an hour from hour 20 on."""
    return list(range(25)), [30 + 0.5 * h + 5.5 * max(0, h - 20) for h in range(25)]


def with_characters(rows, seed=9):
    """The same calls with one more column: characters written, about 4 per token, in hundreds."""
    roll = dice(seed)
    return [r + [round(4 * r[2] + 0.1 * (roll() - 0.5), 2)] for r in rows]


def show(weights):
    return "  ".join(f"{w:8.3f}" for w in weights)
