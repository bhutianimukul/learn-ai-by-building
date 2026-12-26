"""Supplied, working version of what the two position lessons of module 3 build: clock hands, rows of positions, RoPE.

Loaded next to attention.py, whose toy sentence it extends. The matrices here are invented by hand too.
Standard library only.

    quarter_hand(3)              # [-1, 0], the hand of a clock that takes a quarter turn per word
    position_rows(4, 6)          # the table of "Attention Is All You Need", 4 positions with 6 numbers each
    turn([3, 0], 3 * HOUR)       # [0, 3], an arrow turned by a right angle
    rope(Q, [HOUR])              # row p of Q, turned by p hours

Two conventions, both the usual ones. A position row stores (sin, cos): a clock hand that starts at 12 and runs
clockwise, as (how far right, how far up). RoPE turns (x, y) the other way round, against the clock.
"""
import math

FULL_TURN = 2 * math.pi             # Python measures an angle as the way a hand of length 1 travels: 6.28 for a full turn
HOUR = FULL_TURN / 12               # one hour on a clock face

# The words of attention.py with two empty places at the end, where a position can go.
X5 = [[0, 0, 0, 0, 0], [0, 0, 2, 0, 0], [2, 1, 0, 0, 0], [0, 1, 0, 0, 0]]
WQ_BACK = [[0, 0, 0, 0, -5], [0, 0, 0, 5, 0]]       # asks for the hand a quarter turn back, 5 times as long
WK_HAND = [[0, 0, 0, 1, 0], [0, 0, 0, 0, 1]]        # shows its own hand
WV5 = [[2, 0, 0, 0, 0], [0, 0, 2, 0, 0]]            # hands over [a thing, a description], as before


def quarter_hand(p):
    """The hand of a clock with four positions, as [how far right, how far up]."""
    return [[0, 1], [1, 0], [0, -1], [-1, 0]][p % 4]


def add_positions(X, rows):
    """Every word vector plus the row of its position."""
    return [[x + p for x, p in zip(word, row, strict=True)] for word, row in zip(X, rows)]


def speeds(d, base=10000):
    """How far each of the d / 2 clocks turns per word. The first turns 1, the later ones less and less."""
    return [1 / base ** (2 * i / d) for i in range(d // 2)]


def position_rows(n, d, base=10000):
    """Row p: for each clock, how far right and how far up its hand is after p words."""
    return [[f(p * speed) for speed in speeds(d, base) for f in (math.sin, math.cos)] for p in range(n)]


def turn(pair, angle):
    """The arrow [x, y] turned against the clock by an angle."""
    (x, y), c, s = pair, math.cos(angle), math.sin(angle)
    return [x * c - y * s, x * s + y * c]


def rope(rows, speeds, start=0):
    """Row p, cut into pairs, each pair turned by (start + p) * its speed."""
    return [[v for i, speed in enumerate(speeds) for v in turn(row[2 * i:2 * i + 2], (start + p) * speed)]
            for p, row in enumerate(rows)]
