"""One small layer, trained on a first task, and a second task that differs from it by a few independent changes.

Used by the lesson "LoRA". The widget widgets/lora.js holds a JavaScript copy of this file: change both together.
Standard library only. A matrix is a list of rows.

    W                           the base layer, OUT rows of IN numbers, trained here on task 1
    INPUTS                      40 inputs; the right answers of a task are its matrix times these inputs
    TASK_1, TASK_2              the two tasks; task_with(parts) is task 1 plus that many independent changes
    apply(M, x)                 matrix times vector
    times(P, Q)                 matrix times matrix
    flip(M)                     rows become columns
    loss(M, task)               mean squared error of a layer M on the 40 inputs
    layer_slopes(M, task)       the slope of that loss for every number of M
    train_layer(M, task)        ordinary training of every number of M: full fine-tuning
    random_table(rows, cols, size, seed)
"""

IN, OUT, COUNT = 16, 12, 40
ALPHA, STEPS = 2, 150
RATE_FULL, RATE = 2.4, 0.6              # for a whole layer, and for a pair of thin matrices


def random_table(rows, cols, size, seed):
    """Bell-shaped random numbers from a tiny generator that gives the same digits in Python and in JavaScript."""
    state, table = seed, []
    for _ in range(rows):
        row = []
        for _ in range(cols):
            total = 0
            for _ in range(12):
                state = state * 48271 % 2147483647
                total += state
            row.append((total / 2147483647 - 6) * size)
        table.append(row)
    return table


def apply(M, x):
    return [sum(m * v for m, v in zip(row, x)) for row in M]


def flip(M):
    return [list(col) for col in zip(*M)]


def times(P, Q):
    columns = flip(Q)
    return [[sum(p * q for p, q in zip(row, col)) for col in columns] for row in P]


INPUTS = random_table(COUNT, IN, 1.0, 11)
# The sums over the 40 inputs that loss and slopes need, folded into one table once. It only saves time.
_FOLDED = [[v / COUNT for v in row] for row in times(flip(INPUTS), INPUTS)]
TASK_1 = random_table(OUT, IN, 0.5, 22)
_LEFT, _RIGHT = random_table(OUT, 8, 1.0, 33), random_table(8, IN, 1.0, 44)


def task_with(parts):
    """Task 1 plus 0 to 8 independent changes. Each is one column times one row, and smaller than the one before."""
    return [[TASK_1[i][j] + sum(0.3 * 0.7 ** k * _LEFT[i][k] * _RIGHT[k][j] for k in range(parts)) for j in range(IN)] for i in range(OUT)]


TASK_2 = task_with(2)


def _wrong_by(M, task):
    gap = [[m - t for m, t in zip(a, b)] for a, b in zip(M, task)]
    return gap, times(gap, _FOLDED)


def loss(M, task):
    gap, folded = _wrong_by(M, task)
    return sum(g * f for a, b in zip(gap, folded) for g, f in zip(a, b)) / OUT


def layer_slopes(M, task):
    return [[2 * f / OUT for f in row] for row in _wrong_by(M, task)[1]]


def train_layer(M, task, steps=STEPS, rate=RATE_FULL):
    for _ in range(steps):
        M = [[m - rate * g for m, g in zip(row, slope)] for row, slope in zip(M, layer_slopes(M, task))]
    return M


W = train_layer([[0.0] * IN for _ in range(OUT)], TASK_1)
