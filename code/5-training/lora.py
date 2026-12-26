"""LoRA from scratch: a frozen layer, a thin pair of matrices beside it, and the merge.

Run:  python lora.py        (a few seconds)

Needs only the Python standard library and code/_lib/adapter_lab.py from this repository.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 and 8 in Go deeper:
  1. a new adapter: A random, B zero
  2. the forward pass
  3. counting
  4. training the pair, and merging it
  5. a rank that is too small
  6. merged and still switched on
  7. how many independent changes does a fine-tune contain?
  8. one base, many adapters
  9. both matrices at zero, and small sums from the text

Every number the lesson quotes is asserted here. No language model is trained.
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from adapter_lab import (ALPHA, IN, INPUTS, OUT, RATE, STEPS, TASK_1, TASK_2, W, apply, flip, layer_slopes, loss,
                         random_table, task_with, times, train_layer)


def close(got, want, within):
    assert abs(got - want) <= within, f"expected {want}, got {got}"


# The lab itself: the folded loss equals the plain one, and a slope equals a nudge.
plain_loss = sum((o - y) ** 2 for x in INPUTS for o, y in zip(apply(W, x), apply(TASK_2, x))) / len(INPUTS) / OUT
close(loss(W, TASK_2), plain_loss, 1e-12)
up, down = [row[:] for row in W], [row[:] for row in W]
up[3][5] += 1e-4
down[3][5] -= 1e-4
close((loss(up, TASK_2) - loss(down, TASK_2)) / 2e-4, layer_slopes(W, TASK_2)[3][5], 1e-8)
print(f"0. the base layer: loss {loss(W, TASK_1):.4f} on task 1, {loss(W, TASK_2):.4f} on task 2")
close(loss(W, TASK_1), 0, 1e-6), close(loss(W, TASK_2), 1.5479, 0.00005)


# 1. A new adapter
def new_adapter(rank, seed=55):
    A = random_table(rank, IN, 0.25, seed)
    B = [[0.0] * rank for _ in range(OUT)]
    return A, B


# 2. The forward pass
def forward(x, A, B, scale):
    added = apply(B, apply(A, x))
    return [w + scale * a for w, a in zip(apply(W, x), added)]


A, B = new_adapter(2)
assert forward(INPUTS[0], A, B, 1.0) == apply(W, INPUTS[0])


# 3. Counting
def trainable(rank, inputs, outputs):
    return rank * (inputs + outputs)


for rank, inputs, outputs, want, share in ((2, 16, 12, 56, 29.2), (8, 768, 768, 12_288, 2.08), (8, 4096, 4096, 65_536, 0.39)):
    n, whole = trainable(rank, inputs, outputs), inputs * outputs
    print(f"3. rank {rank}, {inputs} in, {outputs} out: {n:,} of {whole:,} numbers, {100 * n / whole:.2f}%")
    assert n == want
    close(100 * n / whole, share, 0.04)
assert 4096 * 4096 == 16_777_216 and 768 * 768 == 589_824


# 4. Train and merge
def merge(A, B, scale):
    change = times(B, A)
    return [[W[i][j] + scale * change[i][j] for j in range(IN)] for i in range(OUT)]


def moved(M, slopes, rate):
    return [[m - rate * s for m, s in zip(a, b)] for a, b in zip(M, slopes)]


def adapt(task, rank, steps=STEPS, start=None):
    A, B = start or new_adapter(rank)
    scale = ALPHA / rank
    for _ in range(steps):
        G = layer_slopes(merge(A, B, scale), task)
        slope_B, slope_A = times(G, flip(A)), times(flip(B), G)
        A, B = moved(A, slope_A, RATE * scale), moved(B, slope_B, RATE * scale)
    return A, B, scale


A, B, scale = adapt(TASK_2, 2)
merged = merge(A, B, scale)
print(f"4. rank 2: loss on task 2 {loss(merged, TASK_2):.4f}; merged layer on task 1 {loss(merged, TASK_1):.4f}")
close(loss(merged, TASK_2), 0, 5e-5), close(loss(merged, TASK_1), 1.5478, 0.00006)
gap = max(abs(p - q) for x in INPUTS for p, q in zip(forward(x, A, B, scale), apply(merged, x)))
print(f"4. largest gap between adapter and merged layer: {gap:.1e}")
assert gap < 1e-12
full = train_layer(W, TASK_2)
close(loss(full, TASK_2), 0, 5e-5), close(loss(full, TASK_1), 1.5479, 0.00006)
close(loss(merge(*adapt(TASK_2, 1)), TASK_2), 0.3441, 0.00005)

# 5. A rank that is too small
four = task_with(4)
print(f"5. a task with 4 changes, base loss {loss(W, four):.4f}")
close(loss(W, four), 1.8898, 0.00005)
for rank, want in ((1, (0.7058, 0.7058)), (2, (0.2570, 0.2570)), (4, (0.0009, 0.0000)), (8, (0.0122, 0.0010))):
    got = [loss(merge(*adapt(four, rank, steps)), four) for steps in (150, 300)]
    print(f"5. rank {rank}: after 150 steps {got[0]:.4f}, after 300 {got[1]:.4f}")
    close(got[0], want[0], 0.00006), close(got[1], want[1], 0.00006)

# 6. Merged, and still on
twice = [[m + scale * c for m, c in zip(a, b)] for a, b in zip(merged, times(B, A))]
print(f"6. the change applied twice: loss {loss(twice, TASK_2):.4f}")
close(loss(twice, TASK_2), 1.5478, 0.00006)


# 7. The sizes of the independent changes
def strongest(D, rounds=60):
    v = [1.0] * len(D[0])
    for _ in range(rounds):
        v = apply(flip(D), apply(D, v))
        length = math.sqrt(sum(x * x for x in v))
        v = [x / length for x in v]
    u = apply(D, v)
    size = math.sqrt(sum(x * x for x in u))
    return size, [x / size for x in u], v


def sizes(D, how_many):
    out = []
    for _ in range(how_many):
        size, u, v = strongest(D)
        out.append(size)
        D = [[d - size * a * b for d, b in zip(row, v)] for row, a in zip(D, u)]
    return out


for name, task, count, want in (("task 2", TASK_2, 3, (3.68, 2.21, 0.0)), ("8 changes", task_with(8), 8, (3.80, 2.30, 1.68, 0.84, 0.67, 0.49, 0.20, 0.16))):
    tuned = train_layer(W, task)
    got = sizes([[t - w for t, w in zip(a, b)] for a, b in zip(tuned, W)], count)
    print(f"7. {name}:", [round(s, 2) for s in got])
    for g, w in zip(got, want):
        close(g, w, 0.006)

# 8. One base, many adapters
print(f"8. 100 customers: {192 + 100 * 56:,} numbers with adapters, {100 * 192:,} with 100 layers")
assert 192 + 100 * 56 == 5792 and 100 * 192 == 19_200

# 9. Both at zero, and small sums
stuck = adapt(TASK_2, 2, start=([[0.0] * IN for _ in range(2)], [[0.0] * 2 for _ in range(OUT)]))
print(f"9. A and B both start at 0: loss {loss(merge(*stuck), TASK_2):.4f}")
close(loss(merge(*stuck), TASK_2), 1.5479, 0.00005)
close(350 + 0.035 * 100, 353.5, 1e-9), close(350_000 / 35, 10_000, 1e-9)
# the rank at which a pair has as many numbers as a square layer of 4,096
assert trainable(2048, 4096, 4096) == 4096 * 4096
print("All numbers match the lesson.")
