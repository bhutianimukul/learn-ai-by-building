"""Just enough NumPy: three loops, each rewritten as one array operation and timed.

Run:  python just-enough-numpy.py
Needs NumPy (written against 2.4; any 2.x works).

Every section checks its own result with an assert, so a silent wrong answer
(the usual way array code fails) stops the script instead of printing nonsense.
"""
import math
import time

import numpy as np


def ms(fn, times=1):
    """Average milliseconds for one call of fn."""
    start = time.perf_counter()
    for _ in range(times):
        fn()
    # A coarse clock can report 0 elapsed time; never return exactly 0,
    # because the caller divides by this.
    elapsed = max(time.perf_counter() - start, 1e-9)
    return elapsed * 1000 / times


def report(name, t_loop, t_np):
    print(f"{name:28} loop {t_loop:8.2f} ms   numpy {t_np:7.3f} ms   about {t_loop / t_np:.0f} times faster")


# --- Shapes ------------------------------------------------------------------

a = np.arange(12)                # shape (12,): one axis
t = a.reshape(3, 4)              # same numbers, read as 3 rows of 4
assert t.shape == (3, 4) and t.ndim == 2 and t.size == 12
# reshape(4, 3) and .T both give shape (4, 3), with different numbers in
# different places. Mixing them up is a bug no shape check can catch.
assert t.T[0].tolist() == [0, 4, 8]
assert t.reshape(4, 3)[0].tolist() == [0, 1, 2]

# --- Indexing: an embedding lookup is "rows picked by a list" ----------------

E = np.array([[0.0, 0.1, 0.2],
              [1.0, 1.1, 1.2],
              [2.0, 2.1, 2.2],
              [3.0, 3.1, 3.2]])
assert np.isclose(E[2, 1], 2.1)                       # row first, then column
assert np.allclose(E[:, 0], [0.0, 1.0, 2.0, 3.0])     # ":" means every row
ids = [3, 0, 3]
X = E[ids]                                            # one row per id, repeats included
assert X.shape == (3, 3) and np.allclose(X[0], X[2])

# --- Loop 1: scale and add (one training step on every weight) ---------------


def update_loop(w, g, lr):
    out = []
    for i in range(len(w)):
        out.append(w[i] - lr * g[i])
    return out


def update_np(w, g, lr):
    # lr is one number, so it is stretched to every cell; w and g are paired
    # cell by cell. The loop still happens, in compiled code.
    return w - lr * g


assert np.allclose(update_np(np.array([1.0, 2.0, 3.0]), np.array([10.0, 0.0, -10.0]), 0.1), [0.0, 2.0, 4.0])

rng = np.random.default_rng(0)   # seeded: the same numbers on every run
w = rng.standard_normal(300_000)
g = rng.standard_normal(300_000)
w_list, g_list = w.tolist(), g.tolist()   # converted once, outside the timing
assert np.allclose(update_loop(w_list[:100], g_list[:100], 0.1), update_np(w[:100], g[:100], 0.1))
report("1. scale and add", ms(lambda: update_loop(w_list, g_list, 0.1)), ms(lambda: update_np(w, g, 0.1), 20))

# --- Loop 2: cosine similarity of one query against every row ----------------


def cosine_loop(D, q):
    q_len = sum(x * x for x in q) ** 0.5
    out = []
    for row in D:
        dot = 0.0
        for x, y in zip(row, q):
            dot += x * y
        row_len = sum(x * x for x in row) ** 0.5
        out.append(dot / (row_len * q_len))
    return out


def cosine_np(D, q):                           # D: (n, k)   q: (k,)
    dots = D @ q                               # (n, k) @ (k,) -> (n,)
    # axis=1 collapses the columns, leaving one length per ROW. axis=0 would
    # give one per column, which only raises an error when n != k.
    row_len = np.sqrt((D * D).sum(axis=1))     # (n,)
    q_len = np.sqrt((q * q).sum())
    return dots / (row_len * q_len)


D = np.array([[1.0, 0.0], [0.0, 1.0], [3.0, 4.0]])
q = np.array([3.0, 4.0])
assert np.allclose(D @ q, [3.0, 4.0, 25.0])
assert np.allclose(cosine_np(D, q), [0.6, 0.8, 1.0])
assert cosine_np(D, q).argmax() == 2           # argmax: the position of the best score

big_D, big_q = rng.standard_normal((2000, 64)), rng.standard_normal(64)
D_list, q_list = big_D.tolist(), big_q.tolist()
assert np.allclose(cosine_loop(D_list, q_list), cosine_np(big_D, big_q))
report("2. cosine, 2000 x 64", ms(lambda: cosine_loop(D_list, q_list)), ms(lambda: cosine_np(big_D, big_q), 20))

# --- Loop 3: softmax over each row -------------------------------------------


def softmax_loop(rows):
    out = []
    for row in rows:
        exps = [math.exp(x) for x in row]
        total = sum(exps)
        out.append([e / total for e in exps])
    return out


def softmax_np(S):                             # S: (..., k)
    # Subtracting each row's largest score changes nothing (the factor cancels
    # top and bottom) and stops exp from overflowing on large scores.
    S = S - S.max(axis=-1, keepdims=True)
    exps = np.exp(S)
    # keepdims=True keeps the totals as (n, 1), so they line up with the rows.
    # Without it they are (n,), which lines up with the COLUMNS.
    return exps / exps.sum(axis=-1, keepdims=True)


S = np.log(np.array([[1.0, 1.0, 2.0], [1.0, 3.0, 4.0]]))   # exps are exactly these numbers
assert np.allclose(softmax_np(S), [[0.25, 0.25, 0.5], [0.125, 0.375, 0.5]])
assert np.allclose(softmax_np(np.array([[2.0, 1.0, 0.0]])), [[0.66524096, 0.24472847, 0.09003057]])
assert not np.isnan(softmax_np(np.array([[1000.0, 1001.0, 1002.0]]))).any()

big = rng.standard_normal((2000, 100))
big_list = big.tolist()
assert np.allclose(softmax_loop(big_list), softmax_np(big))
report("3. softmax, 2000 x 100", ms(lambda: softmax_loop(big_list)), ms(lambda: softmax_np(big), 20))

# --- The three ways it goes wrong without an error ---------------------------

# 1. No keepdims on a square table: every COLUMN is divided by a row's total.
N = np.array([[1.0, 1.0, 2.0], [2.0, 2.0, 4.0], [1.0, 3.0, 4.0]])
wrong = N / N.sum(axis=1)
right = N / N.sum(axis=1, keepdims=True)
assert np.allclose(wrong.sum(axis=1), [0.625, 1.25, 1.125])
assert np.allclose(right.sum(axis=1), 1.0)

# 2. A slice is a view: writing to it writes to the original.
data = np.array([[1.0, 2.0], [3.0, 4.0], [5.0, 6.0]])
batch = data[0:2]
batch -= 1.0
assert data[0, 0] == 0.0 and np.shares_memory(batch, data)
safe = data[0:2].copy()
safe -= 1.0
assert data[0, 0] == 0.0 and not np.shares_memory(safe, data)

# 3. * and @ both run on square tables and give different numbers.
A = np.array([[1, 2], [3, 4]])
assert (A * A).tolist() == [[1, 4], [9, 16]]
assert (A @ A).tolist() == [[7, 10], [15, 22]]

# --- A forward pass in four lines --------------------------------------------

E4 = np.array([[1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [0.0, 0.0, 1.0], [1.0, 1.0, 0.0]])   # (4, 3)
W = np.array([[0.0, 2.0, 0.0, 0.0], [0.0, 0.0, 3.0, 0.0], [1.0, 0.0, 0.0, 0.0]])       # (3, 4)


def forward(ids):
    X = E4[ids]                        # (len(ids), 3)  rows picked by a list
    logits = X @ W                     # (len(ids), 4)  inner sizes 3 and 3 vanish
    probs = softmax_np(logits)         # (len(ids), 4)  each row adds up to 1
    return probs, probs.argmax(axis=-1)


probs, next_ids = forward([3, 0])
assert probs.shape == (2, 4) and np.allclose(probs.sum(axis=-1), 1.0)
assert next_ids.tolist() == [2, 1]

# --- Memory is arithmetic ----------------------------------------------------

cells = 50_000 * 768
assert cells * np.dtype(np.float32).itemsize == 153_600_000     # 153.6 MB
assert cells * np.dtype(np.float64).itemsize == 307_200_000     # 307.2 MB

print("All checks passed. NumPy", np.__version__)
