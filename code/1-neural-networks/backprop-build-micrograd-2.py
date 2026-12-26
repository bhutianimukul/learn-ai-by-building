"""Backpropagation 2: gradients flow back.

Run:  python backprop-build-micrograd-2.py

Needs only the Python standard library and code/_lib/value_engine.py from this repository.

The idea: each operation knows how fast its result moves when one input moves. Start at the
loss with a slope of 1 and walk back. Each Value gives each parent its local slope times its
own slope, and the parent adds up what arrives. A Value takes its turn only after everyone
who used it. One walk gives the slope for every number, and nudging checks each of them.

The idea and the names `Value` and `backward` come from Andrej Karpathy's micrograd (MIT
licence, 2020, https://github.com/karpathy/micrograd). The code is our own. The three numbers
of step 6 are the ones printed in micrograd's README, read on 2026-12-26.

The steps:
  1. backward() on the small model, against nudging
  2. overwrite instead of add
  3. the wrong order
  4. slopes left over from an earlier walk
  5. what it costs, and a graph 5,000 steps deep
  6. the example from micrograd's README
  7. a corner, and how small a nudge should be
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from value_engine import Value, in_order, nudge, squared_error, tiny_model


def walk(order, add=True):
    order[0].grad = 1.0
    for v in order:
        for parent, slope in zip(v.parents, v.slopes):
            parent.grad = (parent.grad if add else 0.0) + slope * v.grad


def by_level(out):
    order = [out]
    for v in order:
        for parent in v.parents:
            if parent not in order:
                order.append(parent)
    return order


def two_depths(x):
    h = x * 2
    return h + h * h


def main():
    print("1. backward() against nudging")
    m = tiny_model()
    m["loss"].backward()
    nudged = nudge(squared_error, [2.0, 3.0, 1.0, 10.0])
    for name, n, want in zip("wxbt", nudged, (-18, -12, -6, 6)):
        print(f"   {name}: grad {m[name].grad:6}   nudged {n:.6f}")
        assert m[name].grad == want and abs(n - want) < 1e-6

    print("\n2. overwrite instead of add")
    m = tiny_model()
    walk(in_order(m["loss"])[::-1], add=False)
    print("  ", {name: m[name].grad for name in "wxbt"})
    assert [m[name].grad for name in "wxbt"] == [-9, -6, -3, 3]

    print("\n3. h = x * 2, out = h + h * h, at x = 3")
    for label, find, want in [("level by level", by_level, 2), ("topological", lambda o: in_order(o)[::-1], 26)]:
        x = Value(3.0)
        walk(find(two_depths(x)))
        print(f"   {label:15} x.grad = {x.grad}")
        assert x.grad == want
    assert abs(nudge(two_depths, [3.0])[0] - 26) < 1e-6

    print("\n4. leftover slopes")
    w = Value(2.0)
    for _ in range(2):
        error = w * 3.0 + 1.0 - 10.0
        (error * error).backward()
    m = tiny_model()
    m["loss"].backward()
    m["loss"].backward()
    print("   two graphs:", w.grad, "  one graph twice:", m["w"].grad)
    assert (w.grad, m["w"].grad) == (-36, -90)

    print("\n5. cost: operations by nudging and by one walk back")
    for n, want in [(10, 21), (100, 201), (1000, 2001)]:
        total = Value(0.5) * 1.0
        for i in range(2, n + 1):
            total = total + Value(0.5) * float(i)
        error = total - 7.0
        ops = sum(1 for v in in_order(error * error) if v.parents)
        print(f"   {n:5} weights: {ops:6,} operations   {2 * n * ops:10,}   {2 * ops:6,}")
        assert ops == want
    c = Value(0.0)
    total = c
    for _ in range(5000):
        total = total + c
    total.backward()
    print("   5,000 additions deep: grad", c.grad)
    assert c.grad == 5001

    print("\n6. the example from micrograd's README")
    a, b = Value(-4.0), Value(2.0)
    c = a + b
    d = a * b + b**3
    c += c + 1
    c += 1 + c + (-a)
    d += d * 2 + (b + a).relu()
    d += 3 * d + (b - a).relu()
    e = c - d
    f = e**2
    g = f / 2.0
    g += 10.0 / f
    g.backward()
    got = f"{g.data:.4f} {a.grad:.4f} {b.grad:.4f}"
    print("  ", got)
    assert got == "24.7041 138.8338 645.5773"

    print("\n7. a corner, and the size of a nudge")
    v = Value(0.0)
    v.relu().backward()
    at_corner = nudge(lambda x: max(x, 0.0), [0.0])[0]
    print("   relu at 0: grad", v.grad, " nudged", at_corner)
    assert v.grad == 0 and abs(at_corner - 0.5) < 1e-9
    for h, low, high in [(1e-1, 5e-3, 5e-2), (1e-4, 1e-9, 1e-7), (1e-10, 1e-7, 1e-5), (1e-12, 1e-4, 1e-2)]:
        gap = abs(nudge(lambda x: x**3, [2.0], h)[0] - 12)
        print(f"   x ** 3 at 2, h = {h:g}: off by {gap:.0e}")
        assert low < gap < high


if __name__ == "__main__":
    main()
