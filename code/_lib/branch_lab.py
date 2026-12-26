"""Supplied data and small functions for the lesson "Classical ML 4: decision trees".

Everything here is made up. A cheap model answers calls, and the label says whether its answer was
rejected (1) or fine (0). Standard library only.
"""
import math

NAMES = ["length", "attached"]      # hundreds of words, thousands of tokens


def dice(seed):
    """A small random number generator. The page's widget has the same one, so both draw the same rows."""
    state = [seed]

    def roll():
        state[0] = state[0] * 16807 % 2147483647
        return state[0] / 2147483647
    return roll


def make_calls(count, seed):
    """Rows (question length, attached text) and labels.

    The planted truth: a call is hard only when it is long AND has much attached (length above 3 and
    attached above 3). A hard call is rejected 9 times in 10, any other call 1 time in 10.
    """
    roll, rows, labels = dice(seed), [], []
    for _ in range(count):
        length, attached = round(6 * roll(), 1), round(8 * roll(), 1)
        hard = length > 3 and attached > 3
        rows.append((length, attached))
        labels.append(int(roll() < (0.9 if hard else 0.1)))
    return rows, labels


CALLS, REJECTED = make_calls(200, 1)            # to grow the tree on
NEW_CALLS, NEW_REJECTED = make_calls(1000, 2)   # kept aside

# Eight calls by two yes/no columns: was a file attached, was search switched on?
# The answer is rejected when exactly one of the two is true.
EITHER = [(0, 0), (0, 0), (0, 1), (0, 1), (1, 0), (1, 0), (1, 1), (1, 1)]
EITHER_REJECTED = [0, 0, 1, 1, 1, 1, 0, 0]


def entropy(labels):
    """How mixed a group of 0s and 1s is, in bits: 0 for all the same, 1 for half and half."""
    if not labels:
        return 0.0
    p = sum(labels) / len(labels)
    return -sum(q * math.log2(q) for q in (p, 1 - p) if q > 0)


def leaf(labels):
    """The end of a branch: how many calls arrived, and which share of them was rejected."""
    return {"count": len(labels), "share": sum(labels) / len(labels)}


def draw(node, names=NAMES, depth=0):
    """Prints a tree as indented questions."""
    pad = "    " * depth
    if "cut" not in node:
        print(f"{pad}{node['count']} calls, {node['share']:.0%} rejected")
        return
    print(f"{pad}{names[node['feature']]} <= {node['cut']:g}?")
    print(f"{pad}  yes:")
    draw(node["left"], names, depth + 1)
    print(f"{pad}  no:")
    draw(node["right"], names, depth + 1)


def leaves(node):
    """How many ends the tree has."""
    return 1 if "cut" not in node else leaves(node["left"]) + leaves(node["right"])
