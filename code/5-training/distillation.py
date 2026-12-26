"""Distillation: a student with 27 numbers learns from the softened answers of a teacher with 147.

Run:  python distillation.py        (about 5 seconds)

Needs only the Python standard library and code/_lib/teacher_student.py from this repository.

The steps. The lesson builds 1 to 3 in Code along, 4 and 5 in Break it, 6 and 7 in Go deeper:
  0. the teacher is trained again and compared with the stored one
  1. temperature
  2. the slope of the loss, checked by nudging
  3. labels, top answers and soft answers
  4. the missing T squared
  5. a teacher with a bad habit
  6. a state that nobody named
  7. very high temperature

Every number the lesson quotes is asserted here. No language model is trained.
"""

import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from teacher_student import (TEACHER, agree, dice, fit_labels, fit_teacher, new_net, readings, right, scores, size, soften,
                             step, top)


def close(got, want, within=0.0006):
    assert abs(got - want) <= within, f"expected {want}, got {got}"


test = readings(1000, seed=77)

# 0. The teacher
again = fit_labels(new_net(24, 3), readings(1500, seed=1), passes=15, rate=0.03)
for key, kept in TEACHER.items():
    pairs = zip(sum(again[key], []), sum(kept, [])) if isinstance(kept[0], list) else zip(again[key], kept)
    assert all(abs(a - b) <= 0.00051 for a, b in pairs), key
assert (size(TEACHER), size(new_net(4, 1))) == (147, 27)
close(right(TEACHER, test), 0.932)
print(f"0. teacher: {size(TEACHER)} numbers, {right(TEACHER, test):.1%} right")

# 1. Temperature
for x, T, want in (([0.7, -0.6], 1, [0.000, 0.391, 0.609]), ([-1.3, 0.4], 1, [0.998, 0.002, 0.000]), ([-1.3, 0.4], 4, [0.818, 0.175, 0.008])):
    got = soften(scores(TEACHER, x), T)
    print("1.", x, f"T={T}", [round(p, 3) for p in got])
    for g, w in zip(got, want):
        close(g, w)
close(soften([4, 0], 1)[0], 0.982), close(soften([4, 0], 4)[0], 0.731)


# 2. The slope
def distil_loss(z, q, T):
    return T * T * -sum(qk * math.log(pk) for qk, pk in zip(q, soften(z, T)))


def distil_slopes(z, q, T):
    return [T * (pk - qk) for pk, qk in zip(soften(z, T), q)]


student = [1.0, 0.5, -0.5]
for T in (1, 2, 10):
    q = soften(scores(TEACHER, [0.7, -0.6]), T)
    for k, slope in enumerate(distil_slopes(student, q, T)):
        up, down = student[:], student[:]
        up[k] += 1e-5
        down[k] -= 1e-5
        close(slope, (distil_loss(up, q, T) - distil_loss(down, q, T)) / 2e-5, 1e-5)
print("2. the slope T × (p − q) equals the nudged slope at T = 1, 2 and 10")

# 3. Three ways to learn from 20 readings
totals = [0, 0, 0]
for s in range(1, 9):
    rows = readings(20, seed=100 + s)
    inputs = [x for x, _ in rows]
    totals[0] += right(fit_labels(new_net(4, s), rows), test) / 8
    totals[1] += right(fit_labels(new_net(4, s), [(x, top(scores(TEACHER, x))) for x in inputs]), test) / 8
    totals[2] += right(fit_teacher(new_net(4, s), inputs), test) / 8
print("3. labels, top answers, soft answers:", [f"{t:.1%}" for t in totals])
for got, want in zip(totals, (0.879, 0.901, 0.926)):
    close(got, want)
alone = sum(right(fit_labels(new_net(4, s), readings(1500, seed=1), passes=15, rate=0.03), test) for s in (1, 2, 3, 4)) / 4
print(f"   the same student with the teacher's 1,500 labels: {alone:.1%}")
close(alone, 0.936, 0.001)


# 4. The missing T squared
def school(T, factor):
    total = 0
    for s in range(1, 5):
        net, inputs = new_net(4, s), [x for x, _ in readings(20, seed=100 + s)]
        targets = [soften(scores(TEACHER, x), T) for x in inputs]
        for _ in range(60):
            for x, q in zip(inputs, targets):
                step(net, x, lambda z: [factor * (p - t) for p, t in zip(soften(z, T), q)], 0.05)
        total += right(net, test) / 4
    return total


close(school(20, 20), 0.930), close(school(20, 1 / 20), 0.577)
print("4. at T = 20: 93.0% with the factor, 57.7% without")

# 5. A teacher with a bad habit
roll = dice(5)
records = [(x, 1 if state == 2 and roll() < 0.5 else state) for x, state in readings(400, seed=2)]
bad = fit_labels(new_net(8, 3), records, passes=12)
taught = fit_teacher(new_net(4, 1), [x for x, _ in readings(200, seed=301)], passes=20, teacher=bad)
failing = [row for row in test if row[1] == 2]
print(f"5. agreement {agree(taught, bad, test):.1%}; failing found: teacher {right(bad, failing):.1%}, student {right(taught, failing):.1%}")
close(agree(taught, bad, test), 0.982), close(right(bad, test), 0.731), close(right(taught, test), 0.721)
close(right(bad, failing), 0.333), close(right(taught, failing), 0.304)

# 6. A state that nobody named
rows = [(x, top(scores(TEACHER, x))) for x, state in readings(400, seed=301) if state != 2]
assert len(rows) == 266
rows = [row for row in rows if row[1] != 2]
assert len(rows) == 255
close(right(TEACHER, failing), 0.953)
for s, want in ((1, 0.772), (2, 0.202), (3, 0.822), (4, 0.667)):
    plain = right(fit_labels(new_net(4, s), rows, passes=15), failing)
    soft = right(fit_teacher(new_net(4, s), [x for x, _ in rows], passes=15), failing)
    print(f"6. start {s}: top answers {plain:.1%}, soft answers {soft:.1%}")
    assert plain == 0
    close(soft, want)

# 7. Very high temperature
v = scores(TEACHER, [0.7, -0.6])
zm, vm = sum(student) / 3, sum(v) / 3
limit = [((a - zm) - (b - vm)) / 3 for a, b in zip(student, v)]
hot = distil_slopes(student, soften(v, 1000), 1000)
print("7. limit", [round(d, 3) for d in limit], " at T = 1000", [round(d, 3) for d in hot])
assert all(abs(a - b) < 0.01 for a, b in zip(limit, hot))
close(limit[0], 3.03, 0.005), close(distil_slopes(student, soften(v, 1), 1)[0], 0.547)
print("All numbers hold.")
