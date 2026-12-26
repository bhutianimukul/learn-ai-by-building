"""Backpropagation 1: a value that remembers how it was made.

Run:  python backprop-build-micrograd-1.py

Needs only the Python standard library and code/_lib/value_record.py from this repository.

The idea: a plain number forgets where it came from. A Value keeps three things: the number,
the operation that made it, and the Values that went in. From one result you can then walk
back through the whole calculation, print it as a formula, or run it again with one number
changed. The next lesson uses the same walk to find every slope at once.

The idea and the name `Value` come from Andrej Karpathy's micrograd (MIT licence, 2020,
https://github.com/karpathy/micrograd). The code is our own.

The steps:
  1. a small model and its loss, made of Values
  2. the record read back as a formula
  3. the record run again with one number changed, and slopes by nudging
  4. a stale result: a leaf changed after the fact
  5. parents in a set lose one
  6. a graph is not a tree: visits against Values
  7. a running total that keeps every example alive
"""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from value_record import Value, everything_behind, formula, replay, slope, tiny_model


def visits(v):
    """How many times a walk without a memory looks at a Value."""
    return 1 + sum(visits(parent) for parent in v.parents)


def main():
    print("1. a model with two weights, one example")
    m = tiny_model()
    loss = m["loss"]
    for name, v in m.items():
        print(f"   {name:5} = {v.data:5}   made by {v.op or 'you'}")
    assert [v.data for v in m.values()] == [2, 3, 1, 10, 6, 7, -3, 9]
    assert loss.parents == (m["error"], m["error"])
    assert (10 - m["x"]).data == 7 and (2 * m["x"]).data == 6 and (1 + m["x"]).data == 4

    print("\n2. the record, read back")
    print("   error =", formula(m["error"]))
    print("   loss  =", formula(loss))
    assert formula(m["error"]) == "(((w * x) + b) - t)"

    print("\n3. run again with one number changed")
    print("   with w = 3 the loss is", replay(loss, {m["w"]: 3.0}))
    assert replay(loss, {m["w"]: 3.0}) == 0.0
    for name, want in [("w", -18), ("x", -12), ("b", -6), ("t", 6)]:
        got = slope(loss, m[name])
        print(f"   slope for {name}: {got:.4f}")
        assert abs(got - want) < 1e-6

    print("\n4. change a leaf after the fact")
    m["w"].data = 3.0
    print("   loss.data still says", loss.data, "and a replay says", replay(loss, {}))
    assert loss.data == 9.0 and replay(loss, {}) == 0.0
    m["w"].data = 2.0

    print("\n5. parents in a set")
    print("   tuple:", len(loss.parents), " set:", len(set(loss.parents)))
    assert (len(loss.parents), len(set(loss.parents))) == (2, 1)

    print("\n6. a graph is not a tree")
    v = Value(1.0)
    for _ in range(20):
        v = v + v
    print(f"   loss: {visits(loss)} visits for {len(everything_behind(loss))} Values")
    print(f"   20 doublings: {visits(v):,} visits for {len(everything_behind(v))} Values")
    assert (visits(loss), len(everything_behind(loss))) == (15, 8)
    assert (visits(v), len(everything_behind(v)), v.data) == (2_097_151, 21, 1_048_576.0)

    print("\n7. a running total over 100 examples")
    w, b, total, plain = Value(2.0), Value(1.0), 0.0, 0.0
    for i in range(100):
        error = w * float(i) + b - 2.0 * i
        total = total + error * error
        plain += (error * error).data
    print("   the total keeps", len(everything_behind(total)), "Values alive; the plain number keeps none")
    assert total.data == plain == 100.0 and len(everything_behind(total)) == 703


if __name__ == "__main__":
    main()
