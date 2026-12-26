"""A neuron: multiply, add, squash, and three numbers that training finds.

Run:  python a-neuron.py

Needs only the Python standard library and code/_lib/one_neuron.py from this repository.

The steps:
  1. one neuron with hand-made numbers acts as AND
  2. the loss, and training by nudging, for AND and OR
  3. no bias: the answer for all-zero input is stuck at 0.5
  4. XOR: training ends at 0.5 everywhere, and no setting on a grid gets more than 3 of 4
  5. which of the 16 rules for two on/off inputs one neuron can follow
  6. a third input, x1 * x2, makes XOR possible
  7. the slopes in one pass, compared with nudging
  8. a saturated neuron is stuck
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from one_neuron import CASES, GATES, best_on_grid, loss, neuron, right, score, sigmoid, slopes, train


def close(got, want, within=0.006):
    return all(abs(g - w) <= within for g, w in zip(got, want, strict=True))


def outputs(w, b, cases=CASES):
    return [neuron(x, w, b) for x in cases]


def show(name, w, b, targets, cases=CASES):
    print(f"   {name}: w {[round(v, 2) + 0.0 for v in w]}  b {b:.2f}  loss {loss(w, b, targets, cases):.4f}  "
          f"outputs {[round(o, 2) for o in outputs(w, b, cases)]}  right {right(w, b, targets, cases)} of 4")


print("1. Hand-made AND: weights 1 and 1, bias -1.5")
print("   scores", [score(x, [1, 1], -1.5) for x in CASES], " outputs", [round(o, 3) for o in outputs([1, 1], -1.5)])
assert score((1, 1), [1, 1], -1.5) == 0.5
assert [score(x, [1, 1], -0.5) > 0 for x in CASES] == [False, True, True, True]            # bias -0.5 gives OR
assert close([sigmoid(z) for z in (-5, -0.5, 0, 0.5, 5)], [0.007, 0.38, 0.5, 0.62, 0.993])
assert loss([0, 0], 0, GATES["AND"]) == 0.25
assert close([loss([1, 1], -1.5, GATES["AND"])], [0.115], 0.0005) and loss([10, 10], -15, GATES["AND"]) < 0.0005

print("2. Trained from zero, 1,000 steps")
for gate, numbers in {"AND": [5.48, 5.48, -8.31], "OR": [6.18, 6.18, -2.84]}.items():
    w, b = train(GATES[gate])
    show(gate, w, b, GATES[gate])
    assert close([*w, b], numbers) and right(w, b, GATES[gate]) == 4
assert close(outputs(*train(GATES["AND"])), [0.0, 0.06, 0.06, 0.93])
assert abs(train(GATES["AND"], steps=1)[1] + 0.25) < 1e-6

print("3. Without a bias")
for gate in ("OR", "AND"):
    w = [0.0, 0.0]
    for _ in range(1000):
        w = [wi - 2.0 * d for wi, d in zip(w, slopes(w, 0.0, GATES[gate])[0])]
    show(gate, w, 0.0, GATES[gate])
    assert neuron((0, 0), w, 0.0) == 0.5
assert close(w, [0, 0])

print("4. XOR")
w, b = train(GATES["XOR"], w=(1.0, -1.0), b=0.5)
print("   trained: outputs", [round(o, 2) for o in outputs(w, b)], f" loss {loss(w, b, GATES['XOR']):.3f}")
assert close(outputs(w, b), [0.5] * 4) and close([loss(w, b, GATES["XOR"])], [0.25], 0.0005)
best = {gate: best_on_grid(targets) for gate, targets in GATES.items()}
print("   best on the grid (right, settings tried):", best)
assert best == {"AND": (4, 2197), "OR": (4, 2197), "XOR": (3, 2197)}

print("5. The 16 rules")
rules = [[(k >> i) & 1 for i in range(4)] for k in range(16)]
impossible = [rule for rule in rules if best_on_grid(rule)[0] < 4]
print(f"   found a neuron for {16 - len(impossible)} of 16. Not for {impossible}")
assert impossible == [[0, 1, 1, 0], [1, 0, 0, 1]]

print("6. XOR with a third input, x1 * x2")
cases3 = [(x1, x2, x1 * x2) for x1, x2 in CASES]
w, b = train(GATES["XOR"], w=(0.0, 0.0, 0.0), cases=cases3)
show("XOR", w, b, GATES["XOR"], cases3)
assert close(w, [5.2, 5.2, -10.86]) and close(outputs(w, b, cases3), [0.08, 0.94, 0.94, 0.05])


def fast_slopes(w, b, targets):
    dw, db = [0.0, 0.0], 0.0
    for x, t in zip(CASES, targets):
        o = neuron(x, w, b)
        blame = 2 * (o - t) * o * (1 - o) / len(CASES)
        dw = [d + blame * xi for d, xi in zip(dw, x)]
        db += blame
    return dw, db


print("7. Slopes in one pass, against nudging")
for w, b, gate in (([1.0, -2.0], 0.5, "OR"), ([0.3, 0.8], -1.0, "AND"), ([-1.5, 2.0], 0.2, "XOR")):
    (fw, fb), (nw, nb) = fast_slopes(w, b, GATES[gate]), slopes(w, b, GATES[gate])
    print("  ", gate, [round(v, 6) for v in [*fw, fb]], [round(v, 6) for v in [*nw, nb]])
    assert close([*fw, fb], [*nw, nb], 1e-6)

print("8. OR from a bias of -12")
w, b = train(GATES["OR"], b=-12.0)
show("OR", w, b, GATES["OR"])
assert close([b], [-11.98]) and right(w, b, GATES["OR"]) == 1 and close([loss(w, b, GATES["OR"])], [0.75], 0.001)
assert close([sigmoid(10) * (1 - sigmoid(10))], [0.000045], 1e-6)

print("In real models: hidden neurons", 3072 * 12, "and", 1536 * 30)
assert (3072 * 12, 1536 * 30) == (36864, 46080)
print("All checks passed.")
