"""AdamW from scratch: a running mean, a usual size, a correction, and weight decay outside the division.

Run:  python adamw.py        (a few seconds)

Needs only the Python standard library and code/_lib/valley.py from this repository.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, 7 to 9 in Go deeper:
  1. a running mean of the slopes
  2. the correction for an empty memory
  3. divide by the usual size: Adam
  4. weight decay, outside the division: AdamW
  5. no correction
  6. a resume that forgot the optimiser's memory
  7. a rate that stays high never settles
  8. a weight that is seen once in 100 steps
  9. a tilted valley, and small sums from the text

Every number the lesson quotes is asserted here.
"""

import math
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from valley import FLAT, START, STEEP, descend, loss_at, new_memory, parts_update, plain, slopes


def close(got, want, within):
    assert abs(got - want) <= within, f"expected {want}, got {got}"


# 1. A running mean
def running_mean(seen, keep=0.9):
    mean = 0.0
    for g in seen:
        mean = keep * mean + (1 - keep) * g
    return mean


across, along = [10.0, -10.0] * 20, [0.5] * 40
print(f"1. across {running_mean(across):.3f}, along {running_mean(along):.3f}")
close(running_mean(across), -0.519, 0.0005), close(running_mean(along), 0.493, 0.0005)


# 2. The correction
def fair(average, keep, t):
    return average / (1 - keep ** t)


for t in (1, 10, 100):
    mean = running_mean([2.0] * t)
    print(f"2. after {t} slopes of 2: raw {mean:.3f}, corrected {fair(mean, 0.9, t):.3f}")
    close(fair(mean, 0.9, t), 2, 1e-9)
close(running_mean([2.0]), 0.2, 1e-9), close(running_mean([2.0] * 10), 1.303, 0.0005)


# 3. Adam
def ratios(grads, memory):
    memory["t"] += 1
    t, out = memory["t"], []
    for i, g in enumerate(grads):
        memory["mean"][i] = 0.9 * memory["mean"][i] + 0.1 * g
        memory["square"][i] = 0.999 * memory["square"][i] + 0.001 * g * g
        usual = math.sqrt(fair(memory["square"][i], 0.999, t))
        out.append(fair(memory["mean"][i], 0.9, t) / (usual + 1e-8))
    return out


def adam(w, grads, memory, rate):
    return [x - rate * r for x, r in zip(w, ratios(grads, memory))]


path = descend(adam, 0.1)
print("3. first Adam step at rate 0.1:", path[1], " slopes were", slopes(START))
close(path[1][0], 0.1, 1e-6), close(path[1][1], 0.1, 1e-6)
assert slopes(START) == [-STEEP, -FLAT] and STEEP / FLAT == 1000
for name, rule, rate, want in (("plain", plain, 0.019, 0.0342), ("Adam", adam, 0.1, 0.0004), ("Adam", adam, 0.03, 0.0013)):
    end = descend(rule, rate)[-1]
    print(f"3. {name} at {rate}: loss {loss_at(end):.4f} at ({end[0]:.3f}, {end[1]:.3f})")
    close(loss_at(end), want, 0.00005)
close(descend(plain, 0.019)[-1][1], 0.173, 0.0005)
runaway = descend(plain, 0.1)
assert len(runaway) - 1 == 7 and runaway[-1][0] > 1e6
close(descend(plain, 0.02)[-1][0], 0, 1e-9)                  # jumps between 0 and 2 for ever
close(loss_at(START), 50.05, 1e-9)
assert all(abs(a - b) < 1e-6 for a, b in descend(adam, 0.1))  # both weights move together
flip = new_memory()
for g in across:
    last = ratios([g, 0.5], flip)
print("3. ratio of flipping slopes and of steady slopes:", [round(r, 3) for r in last])
close(last[0], -0.053, 0.0005), close(last[1], 1, 1e-6)
own, lib = descend(adam, 0.03)[-1], descend(parts_update(), 0.03)[-1]
close(own[0], lib[0], 1e-12), close(own[1], lib[1], 1e-12)


# 4. AdamW
def adamw(w, grads, memory, rate, decay=0.01):
    return [x - rate * r - rate * decay * x for x, r in zip(w, ratios(grads, memory))]


def adam_l2(w, grads, memory, rate, decay=0.01):
    grads = [g + decay * x for g, x in zip(grads, w)]
    return [x - rate * r for x, r in zip(w, ratios(grads, memory))]


for name, rule, want in (("inside", adam_l2, (0.889, 0.000)), ("outside", adamw, (0.361, 0.361))):
    w, memory = [1.0, 1.0], new_memory()
    for step in range(1000):
        sign = 1 if step % 2 == 0 else -1
        w = rule(w, [10 * sign, 0.1 * sign], memory, 0.01, 0.1)
    print(f"4. decay {name} the division, after 1,000 idle steps:", [round(x, 3) for x in w])
    close(w[0], want[0], 0.0005), close(w[1], want[1], 0.0005)
close((1 - 0.01 * 0.1) ** 1000, 0.368, 0.0005)
for decay, want in ((0.01, 0.995), (0.1, 0.978)):
    end = descend(lambda w, g, m, r: adamw(w, g, m, r, decay), 0.1)[-1]
    print(f"4. AdamW with decay {decay} ends at", [round(x, 3) for x in end])
    close(end[0], want, 0.0005)

# 5. No correction
bare = descend(parts_update(correct=False), 0.1)
print(f"5. first step without the correction: {bare[1][0]:.3f}, furthest {max(a for a, _ in bare):.2f} against {max(a for a, _ in path):.2f}")
close(bare[1][0], 0.316, 0.0005), close(max(a for a, _ in bare), 1.68, 0.005), close(max(a for a, _ in path), 1.27, 0.005)


def factor(t):
    return (1 - 0.9 ** t) / math.sqrt(1 - 0.999 ** t)


close(factor(1), 3.16, 0.005), close(factor(12), 6.57, 0.005), close(factor(100), 3.24, 0.005), close(factor(1000), 1.26, 0.005)
assert max(range(1, 5000), key=factor) == 12

# 6. Resume without the memory
w, memory = [0.0, 0.0], new_memory()
for _ in range(50):
    w = adam(w, slopes(w), memory, 0.1)
before = loss_at(w)
kept = loss_at(adam(w, slopes(w), {"t": 50, "mean": list(memory["mean"]), "square": list(memory["square"])}, 0.1))
lost = loss_at(adam(w, slopes(w), new_memory(), 0.1))
print(f"6. loss at the save {before:.4f}; one step later, memory restored {kept:.4f}, memory lost {lost:.4f}")
close(before, 0.0012, 0.00005), close(kept, 0.0112, 0.00005), close(lost, 0.4534, 0.00005)


# 7. A constant rate never settles
def noisy_end(shape, rate, seed, steps=1000):
    rng, w, memory = random.Random(seed), [0.0, 0.0], new_memory()
    for k in range(steps):
        grads = [s + rng.gauss(0, n) for s, n in zip(slopes(w), (10, 0.01))]
        w = adam(w, grads, memory, rate * shape(k / steps))
    return loss_at(w)


def cosine(p):
    return (1 + math.cos(math.pi * p)) / 2


for name, shape, want in (("constant", lambda p: 1, 0.0656), ("cosine", cosine, 0.0033)):
    mean = sum(noisy_end(shape, 0.03, seed) for seed in range(10)) / 10
    print(f"7. {name}: mean loss of 10 noisy runs {mean:.4f}")
    close(mean, want, 0.00005)

# 8. A rare weight
for every, adam_want, plain_want in ((1, 10.0, 10.0), (100, 0.967, 0.1)):
    w, memory = [0.0, 0.0], new_memory()
    for k in range(10_000):
        w = adam(w, [-1.0 if k % every == 0 else 0.0, 0.0], memory, 0.001)
    print(f"8. a slope every {every} steps: Adam moved {w[0]:.3f}, plain {0.001 * 10_000 / every:.3f}")
    close(w[0], adam_want, 0.0005), close(0.001 * 10_000 / every, plain_want, 1e-9)


# 9. A tilted valley: the same shape, turned by 45 degrees. u is the steep direction, v the flat one.
def tilted_run(rate, steps=100):
    r2 = math.sqrt(2)
    w, memory = [0.0, -r2], new_memory()                     # u = -1 and v = -1, as far from the bottom as before
    for _ in range(steps):
        u, v = (w[0] + w[1]) / r2, (w[1] - w[0]) / r2
        w = adam(w, [(STEEP * u - FLAT * v) / r2, (STEEP * u + FLAT * v) / r2], memory, rate)
    u, v = (w[0] + w[1]) / r2, (w[1] - w[0]) / r2
    return (STEEP * u * u + FLAT * v * v) / 2, v


for rate, loss, left in ((0.03, 0.0498, -0.991), (0.1, 0.0461, -0.954), (0.3, None, None), (1.0, None, None)):
    got, v = tilted_run(rate)
    print(f"9. tilted valley, Adam at {rate}: loss {got:.4f}, still {-v:.3f} from the bottom along the flat direction")
    if loss:
        close(got, loss, 0.00005), close(v, left, 0.0005)

close(math.log(0.5) / math.log(1 - 0.0006 * 0.1), 11_552, 1)
assert 7_000_000_000 * 2 * 4 / 1e9 == 56 and 7_000_000_000 * 4 / 1e9 == 28
print("All numbers match the lesson.")
