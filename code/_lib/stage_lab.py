"""Supplied data and small functions for the lesson "Classical ML 5: gradient boosting".

Everything here is made up: how many seconds a call to a model takes. Standard library only.
The tree for numbers is the one from the decision trees lesson, with a faster search for the best cut.
"""

COLUMNS = ["output", "attached", "hour", "cached"]  # hundreds of tokens, thousands of tokens, 0 to 24, 0 or 1


def dice(seed):
    """A small random number generator. The page's widget has the same one, so both draw the same rows."""
    state = [seed]

    def roll():
        state[0] = state[0] * 16807 % 2147483647
        return state[0] / 2147483647
    return roll


def make_timings(count, seed):
    """Rows (output, attached, hour, cached) and seconds.

    The planted truth: 1 second, plus 1 per hundred output tokens (1.8 between 14:00 and 18:00),
    plus 0.8 per thousand attached tokens unless they are cached. Then some luck of up to 3 seconds
    either way, mostly less.
    """
    roll, rows, seconds = dice(seed), [], []
    for _ in range(count):
        output, attached = round(10 * roll(), 1), round(8 * roll(), 1)
        hour, cached = round(24 * roll(), 1), int(roll() < 0.4)
        took = 1 + output * (1.8 if 14 <= hour < 18 else 1) + (0 if cached else 0.8 * attached)
        rows.append((output, attached, hour, cached))
        seconds.append(round(max(0.2, took + 2 * (roll() + roll() + roll()) - 3), 1))
    return rows, seconds


def make_day(count, seed):
    """The page's one-column example: the same question asked at different hours of the day."""
    roll, rows, seconds = dice(seed), [], []
    for _ in range(count):
        hour = round(24 * roll(), 1)
        took = 4 + (3 if 9 <= hour < 14 else 7 if 14 <= hour < 18 else 0)
        rows.append((hour,))
        seconds.append(round(took + 2 * (roll() + roll() + roll()) - 3, 1))
    return rows, seconds


ROWS, SECONDS = make_timings(300, 1)           # to train on
ASIDE, ASIDE_SECONDS = make_timings(300, 2)     # kept aside, to choose the number of trees
NEW_ROWS, NEW_SECONDS = make_timings(1000, 3)   # for the final score only


def average(values):
    return sum(values) / len(values)


def typical_miss(guesses, values):
    """The root of the average squared miss, in seconds. Large misses count more."""
    return average([(g - v) ** 2 for g, v in zip(guesses, values)]) ** 0.5


def grow_numbers(rows, values, depth, smallest=5):
    """A tree for numbers. Every cut leaves the smallest squared misses around the two averages.

    Smallest squared misses is the same as the largest sum**2 / count on both sides, added up,
    so two running totals are enough while the border moves from row to row.
    """
    total, count = sum(values), len(values)
    node = {"value": total / count, "count": count}
    if depth == 0:
        return node
    best = (total * total / count + 1e-9, None, None)
    for column in range(len(rows[0])):
        order = sorted(range(count), key=lambda i: rows[i][column])
        left = 0.0
        for k in range(1, count):
            left += values[order[k - 1]]
            low, high = rows[order[k - 1]][column], rows[order[k]][column]
            if low == high or k < smallest or count - k < smallest:
                continue
            kept = left * left / k + (total - left) ** 2 / (count - k)
            if kept > best[0] + 1e-9:
                best = (kept, column, (low + high) / 2)
    _, column, cut = best
    if cut is None:
        return node
    yes = [i for i in range(count) if rows[i][column] <= cut]
    no = [i for i in range(count) if rows[i][column] > cut]
    node["feature"], node["cut"] = column, cut
    node["left"] = grow_numbers([rows[i] for i in yes], [values[i] for i in yes], depth - 1, smallest)
    node["right"] = grow_numbers([rows[i] for i in no], [values[i] for i in no], depth - 1, smallest)
    return node


def answer(tree, row):
    """Walk down to a leaf and return its value."""
    while "cut" in tree:
        tree = tree["left"] if row[tree["feature"]] <= tree["cut"] else tree["right"]
    return tree["value"]


def draw(tree, names=COLUMNS, depth=0):
    """Prints a tree as indented questions."""
    pad = "    " * depth
    if "cut" not in tree:
        print(f"{pad}{tree['value']:+.2f}  ({tree['count']} calls)")
        return
    print(f"{pad}{names[tree['feature']]} <= {tree['cut']:.4g}?")
    print(f"{pad}  yes:")
    draw(tree["left"], names, depth + 1)
    print(f"{pad}  no:")
    draw(tree["right"], names, depth + 1)
