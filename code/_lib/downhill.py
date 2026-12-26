"""Supplied data and small functions for the lesson "Gradient descent".

Made-up reply times: how long a reply took (y, in seconds) for how much text it held
(x, in hundreds of tokens). Three of them lie exactly on a line. The other 64 have noise.
Standard library only.
"""

THREE = [(1, 3), (2, 5), (3, 7)]              # y = 2 * x + 1, exactly


def dice(seed):
    """A small random number generator. The page's widget has the same one, so both draw the same."""
    state = [seed]

    def roll():
        state[0] = state[0] * 16807 % 2147483647
        return state[0] / 2147483647
    return roll


def shuffled(items, roll):
    items = list(items)
    for i in range(len(items) - 1, 0, -1):
        j = int(roll() * (i + 1))
        items[i], items[j] = items[j], items[i]
    return items


def make_calls(count=64, seed=7):
    """Replies of 0 to 4 hundred tokens, on the line y = 2 * x + 1, up to 1 second too fast or too slow."""
    roll, calls = dice(seed), []
    for _ in range(count):
        x = 4 * roll()
        calls.append((x, 2 * x + 1 + 2 * roll() - 1))
    return calls


CALLS = make_calls()
# The same kind of log in the order it was written: 48 replies, then an upgrade that halves every time, then 16 more.
OLD = make_calls(48)
NEW = [(x, y / 2) for x, y in make_calls(16, seed=11)]


def loss(w, b, data):
    """The mean squared error of the guesses w * x + b."""
    return sum((w * x + b - y) ** 2 for x, y in data) / len(data)


def best_line(data):
    """The w and b with the lowest loss, from a formula. It exists for a line, not for a network."""
    n = len(data)
    mx, my = sum(x for x, _ in data) / n, sum(y for _, y in data) / n
    w = sum((x - mx) * (y - my) for x, y in data) / sum((x - mx) ** 2 for x, _ in data)
    return w, my - w * mx


def curvatures(data):
    """How sharply the loss bends in its sharpest and in its flattest direction."""
    n = len(data)
    a, c = 2 * sum(x * x for x, _ in data) / n, 2 * sum(x for x, _ in data) / n
    middle, spread = (a + 2) / 2, (((a - 2) / 2) ** 2 + c * c) ** 0.5
    return middle + spread, middle - spread
