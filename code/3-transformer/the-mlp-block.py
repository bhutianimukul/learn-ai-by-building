"""The feed-forward block: what a transformer does with each word alone, in the ReLU, GELU and SwiGLU forms.

Run:  python the-mlp-block.py

No key needed, nothing is sent anywhere. Needs only the Python standard library.

The words' numbers and the neurons are invented by hand. Step 8 really trains blocks of 28 numbers on 40 points. No
language model runs. The pieces are in code/_lib/feed_forward.py.

The steps. The lesson builds 1 to 4 in Code along, 5 and 6 in Break it, and 7 to 9 in Go deeper:
  1. two neurons read each word alone and write a change
  2. ReLU, GELU and SiLU, and their slopes
  3. the gated form, SwiGLU
  4. how many hidden neurons, how many weights
  5. no activation: two matrices melt into one
  6. a gate without an activation does not melt
  7. the approximate GELU of the GPT-2 code
  8. a race with equal weights, on two targets
  9. the slopes of one gated neuron
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from feed_forward import (BIAS, GATED_KEYS, GATED_VALUES, GATES, KEYS, ROWS, VALUES, WORDS, dot, feed_forward, gelu,
                          gelu_tanh, hidden_size, learn, relu, sigmoid, silu, spread_out, swiglu)


def r(table, digits=2):
    return [[round(v, digits) + 0 for v in row] for row in table]


def show(title, table):
    print(title)
    for word, row in zip(WORDS, r(table), strict=True):
        print(f"  {word:5}", "  ".join(f"{v:6g}" for v in row))


def slope(f, z, eps=1e-5):
    return (f(z + eps) - f(z - eps)) / (2 * eps)


def main():
    change = feed_forward(ROWS, KEYS, VALUES, BIAS)
    show("1. what the block adds", change)
    show("   the words after the plus", [[a + b for a, b in zip(x, c)] for x, c in zip(ROWS, change)])
    assert r(change) == [[0, 0, 0, 0], [0, 0, -1, 0], [0, 0, 0, 0.97], [0, 0, 0, 0]]
    assert feed_forward(ROWS[::-1], KEYS, VALUES, BIAS) == change[::-1]              # each word alone
    assert feed_forward([ROWS[2]], KEYS, VALUES, BIAS) == [change[2]]

    print("2. score    relu    gelu    silu   slope of each")
    for z in (-3, -1, 0, 1, 3):
        print(f"   {z:5}", "".join(f"{f(z):8.3f}" for f in (relu, gelu, silu)), "  ",
              "".join(f"{slope(f, z):8.3f}" for f in (relu, gelu, silu) if (f, z) != (relu, 0)))
    assert [round(f(-1), 3) for f in (gelu, silu)] == [-0.159, -0.269] and [round(f(1), 3) for f in (gelu, silu)] == [0.841, 0.731]
    assert round(slope(gelu, -1), 3) == -0.083 and round(slope(silu, -1), 3) == 0.072

    gated = swiglu(ROWS, GATED_KEYS, GATES, GATED_VALUES)
    show("3. the gated form", gated)
    assert r(gated) == [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0.87], [0, 0, 0, 0.03]]

    print("4. d = 768:", 2 * 768 * 3072, "weights plain,", hidden_size(768), "gated neurons:", 3 * 768 * hidden_size(768))
    print("   d = 576:", hidden_size(576), "gated neurons,", 3 * 576 * hidden_size(576), "weights")
    assert 2 * 768 * 3072 == 3 * 768 * 2048 == 4_718_592 and hidden_size(768) == 2048 and hidden_size(576) == 1536
    assert 3 * 576 * 1536 == 2_654_208 and hidden_size(4096, 256) == 11008 and int(8 * 4096 / 3) == 10922

    flat = feed_forward(ROWS, KEYS, VALUES, BIAS, act=float)
    show("5. without the bend", flat)
    M = [[sum(v[i] * k[j] for k, v in zip(KEYS, VALUES)) for j in range(4)] for i in range(4)]
    melted = [[dot(m, x) + s for m, s in zip(M, spread_out(BIAS, VALUES))] for x in ROWS]
    print("   one matrix:", r(M), " shift", spread_out(BIAS, VALUES))
    assert r(flat, 9) == r(melted, 9) and r(flat)[0] == [0, 0, 0.5, -3] and r(flat)[3] == [0, 0, 2.08, -1.3]

    print("6. all inputs doubled: the last number of cat grows by the factor")
    twice = [[2 * v for v in row] for row in ROWS]
    plain = [feed_forward(t, KEYS, VALUES, act=float)[2][3] for t in (ROWS, twice)]
    gate = [swiglu(t, GATED_KEYS, GATES, GATED_VALUES, act=float)[2][3] for t in (ROWS, twice)]
    print(f"   plain, no bend: {plain[1] / plain[0]:.2f}   gated, no bend: {gate[1] / gate[0]:.2f}")
    assert round(plain[1] / plain[0], 9) == 2 and round(gate[1] / gate[0], 9) == 4

    gap, where = max((abs(gelu(i / 1000) - gelu_tanh(i / 1000)), i / 1000) for i in range(-6000, 6001))
    print(f"7. exact against approximate GELU: largest gap {gap:.5f} at {where}")
    assert 0.00047 < gap < 0.00048

    print("8. the last loss, 28 numbers each, five starts")
    ends = {}
    for name, target in (("|a|", lambda a, b: abs(a)), ("a × b", lambda a, b: a * b)):
        for kind in ("relu", "swiglu"):
            ends[name, kind] = [learn(kind, target, seed) for seed in range(1, 6)]
            print(f"   {name:5} {kind:6}", "  ".join(f"{v:.4f}" for v in ends[name, kind]))
    assert all(a < b for a, b in zip(ends["|a|", "relu"], ends["|a|", "swiglu"]))
    assert all(a > b for a, b in zip(ends["a × b", "relu"], ends["a × b", "swiglu"]))

    x, k, g = [2.0, 1.0], [0.5, -1.5], [1.0, 0.5]
    out = lambda k, g: silu(dot(k, x)) * dot(g, x)
    z = dot(k, x)
    s = sigmoid(z)
    for_key = [(s + z * s * (1 - s)) * dot(g, x) * v for v in x]
    for_gate = [silu(z) * v for v in x]
    nudge = lambda i, a, b: (a[:i] + [a[i] + b] + a[i + 1:])
    e = 1e-5
    n_key = [(out(nudge(i, k, e), g) - out(nudge(i, k, -e), g)) / (2 * e) for i in range(2)]
    n_gate = [(out(k, nudge(i, g, e)) - out(k, nudge(i, g, -e))) / (2 * e) for i in range(2)]
    print("9. slopes of a gated neuron: key", r([for_key], 3)[0], " gate", r([for_gate], 3)[0])
    assert r([for_key, for_gate], 6) == r([n_key, n_gate], 6)


if __name__ == "__main__":
    main()
