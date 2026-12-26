"""A multi-layer perceptron: neurons that read the answers of other neurons.

Run:  python an-mlp.py        about ten seconds, most of it in step 6

Needs only the Python standard library and code/_lib/small_mlp.py from this repository.

The steps:
  1. XOR with three hand-made neurons
  2. the slopes in one backward pass, compared with nudging
  3. training on XOR and on two moons
  4. no activation: the network is one neuron in disguise
  5. equal starting numbers: the hidden neurons stay copies
  6. how many random starts solve XOR, by width
  7. the feed-forward block of a transformer, and how many numbers it holds
"""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from small_mlp import (XOR, accuracy, backward, flat, layer, loss, moons, new_net, nudged_slopes, predict, relu, score,
                       sigmoid, train)


def close(got, want, within=0.006):
    return all(abs(g - w) <= within for g, w in zip(got, want, strict=True))


print("1. XOR by hand")
W, B, v, c = [[1, 1], [1, 1]], [0, -1], [1, -2], 0
hidden = [layer(x, W, B) for x in XOR[0]]
by_hand = [score(h, v, c) for h in hidden]
print("   hidden", hidden, " output", by_hand)
assert hidden == [[0, 0], [1, 0], [1, 0], [2, 1]] and by_hand == XOR[1]

print("2. Backward against nudging")
points, labels = moons(100)
# Not XOR: with biases of 0 the case (0, 0) sits on the bend of every ReLU, where nudging sees half of each side.
for size, data in ((3, moons(20)), (16, (points, labels))):
    net = new_net(size, seed=4)
    off = max(abs(a - b) for a, b in zip(flat(backward(net, *data)), flat(nudged_slopes(net, *data))))
    print(f"   {len(flat(net))} numbers, largest difference {off:.0e}")
    assert off < 1e-6
assert len(flat(new_net(16))) == 65

print("3. Training")
xor_net = train(new_net(8, 1), *XOR, steps=1000, rate=1.0)
print("   XOR outputs", [round(predict(xor_net, x), 2) for x in XOR[0]])
assert close([predict(xor_net, x) for x in XOR[0]], [0.02, 0.99, 0.98, 0.01])
fresh = moons(1000, seed=2)
line = train(new_net(1, 1), points, labels, 300, 3.0, bend=False)
moon_net = train(new_net(16, 1), points, labels, 300, 3.0)
got = [accuracy(line, points, labels, False), accuracy(line, *fresh, False), accuracy(moon_net, points, labels), accuracy(moon_net, *fresh)]
print("   moons: straight line", got[:2], " 16 hidden", got[2:], "(training points, fresh points)")
assert close(got, [0.88, 0.881, 1.0, 0.993], 0.0001)
by_seed = [round(100 * accuracy(train(new_net(8, s), points, labels, 300, 3.0), points, labels)) for s in (1, 2, 3)]
print("   8 hidden, seeds 1 to 3:", by_seed)
assert by_seed == [87, 100, 87]

print("4. No activation")
flat_net = train(new_net(16, 1), points, labels, 300, 3.0, bend=False)
w = [sum(vj * ws[i] for vj, ws in zip(flat_net["v"], flat_net["W"])) for i in range(2)]
b = sum(vj * bj for vj, bj in zip(flat_net["v"], flat_net["B"])) + flat_net["c"]
print("   right", accuracy(flat_net, points, labels, False), " as one neuron", [round(k, 2) for k in w], round(b, 2))
assert accuracy(flat_net, points, labels, False) == 0.88 and close([*w, b], [0.98, -4.94, 0.83])
assert all(abs(predict(flat_net, x, False) - sigmoid(score(x, w, b))) < 1e-9 for x in points)

print("5. Equal start")
tidy = train({"W": [[0.5, 0.5] for _ in range(8)], "B": [0.0] * 8, "v": [0.5] * 8, "c": 0.0}, *XOR, steps=1000, rate=1.0)
different = len({(*ws, bj) for ws, bj in zip(tidy["W"], tidy["B"])})
print("   different neurons", different, " right", round(4 * accuracy(tidy, *XOR)), "of 4")
assert different == 1 and accuracy(tidy, *XOR) == 0.75

print("6. Random starts that solve XOR, of 40")
solved = {n: [accuracy(train(new_net(n, s), *XOR, steps=1000, rate=1.0), *XOR) == 1 for s in range(1, 41)] for n in (2, 4, 8, 16)}
print("  ", {n: sum(ok) for n, ok in solved.items()})
assert [sum(ok) for ok in solved.values()] == [6, 21, 37, 40]
assert (sum(solved[2][:10]), sum(solved[8][:10])) == (2, 10)

print("7. The feed-forward block")


def feed_forward(tokens, W1, b1, W2, b2):
    return [layer(layer(x, W1, b1, relu), W2, b2, float) for x in tokens]


def count(d, hidden):
    return hidden * (d + 1) + d * (hidden + 1)


block = ([[1, 0], [0, 1], [-1, 0], [1, 1]], [0, 0, 0, -1], [[1, 0, -1, 0], [0, 1, 0, -2]], [0, 0])
tokens = [[1.0, 2.0], [-3.0, 0.5], [0.5, 0.5]]
print("  ", feed_forward(tokens, *block), f" {count(512, 2048):,}  {count(768, 3072):,}")
assert feed_forward(tokens, *block) == [[1.0, -2.0], [-3.0, 0.5], [0.5, 0.5]]
assert (count(512, 2048), count(768, 3072)) == (2099712, 4722432)
# SmolLM2-135M, from its config: three matrices per block and no biases. The other parts must add up to the known total.
d, wide, layers, vocabulary, heads, shared = 576, 1536, 30, 49152, 9, 3
feed = 3 * d * wide
attention = 2 * d * d + 2 * d * (d // heads * shared)
total = vocabulary * d + layers * (attention + feed + 2 * d) + d
print(f"   SmolLM2-135M: {feed:,} per block, {layers * feed:,} of {total:,} = {layers * feed / total:.0%}")
assert (feed, layers * feed, total) == (2654208, 79626240, 134515008)
assert loss(moon_net, points, labels) < 0.01
print("All checks passed.")
