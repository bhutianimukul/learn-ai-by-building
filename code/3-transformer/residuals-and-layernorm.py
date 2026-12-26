"""Residual connections and normalisation: what lets a transformer stack many layers.

Run:  python residuals-and-layernorm.py

No key needed, nothing is sent anywhere. Needs only the Python standard library.

The words' numbers are invented. The stacks are made of random numbers, and steps 5 to 7 really train them on 24 made-up
examples. No language model runs. The pieces are in code/_lib/residual_stack.py.

The steps. The lesson builds 1 to 5 in Code along, 6 and 7 in Break it, and 8 to 11 in Go deeper:
  1. add what a word collected to the word itself
  2. layer normalisation of one row
  3. one step of a block: X + part(norm(X))
  4. 12 layers, forward and back, with and without the shortcut
  5. the same 12 layers in training
  6. the shortcut without normalisation
  7. normalisation without the shortcut
  8. before or after: what is left of the input
  9. RMSNorm
 10. the blame on its way back through a normalisation
 11. normalising the whole text at once lets the future leak
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve()
sys.path.insert(0, str(HERE.parents[1] / "_lib"))
from attention import X, hide_future, look_back, matmul, rounded, show, softmax_rows
from residual_stack import (add, layer_norm, layer_norm_back, learn, likeness, make_layers, nudged, pre_norm, rms_norm,
                            sample, there_and_back, typical)

SCORES = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 4, 0, 0], [0, 0, 3, 1]]         # typed by hand in "Attention: every token ..."
WIRINGS = ("plain", "add", "norm", "post", "pre")


def r(numbers, digits=2):
    return [round(v, digits) + 0 for v in numbers]


def average(wiring, size=0.5, depth=12, seeds=20):
    """First blame and likeness to the input, averaged over random stacks."""
    first = like = 0
    for seed in range(1, seeds + 1):
        x = sample(seed=seed + 100)
        _, blame, out = there_and_back(make_layers(depth, size=size, seed=seed), x, sample(seed=seed + 200), wiring)
        first += blame[0] / seeds
        like += likeness(x, out) / seeds
    return first, like


def main():
    collected = matmul(softmax_rows(hide_future(SCORES)), X)
    show("1. collected", collected)
    added = [add(x, c) for x, c in zip(X, collected)]
    show("   word + collected", added)
    assert rounded(collected)[2] == [0.04, 0.02, 1.93] and rounded(added)[2] == [2.04, 1.02, 1.93]
    assert rounded(added)[3] == [1.62, 1.92, 0.08]

    print("2. layer_norm([2, 1, 0]) =", r(layer_norm([2, 1, 0])), " times ten:", r(layer_norm([20, 10, 0])))
    assert r(layer_norm([2, 1, 0])) == r(layer_norm([20, 10, 0])) == [1.22, 0, -1.22]
    print("   with gain 2 and shift 1:", r(layer_norm([2, 1, 0], [2] * 3, [1] * 3)))
    assert r(layer_norm([2, 1, 0], [2] * 3, [1] * 3)) == [3.45, 1, -1.45]

    look = lambda rows: matmul(look_back(len(rows)), rows)
    out = pre_norm(X, look)
    show("3. one pre-norm step with a plain average", out)
    assert rounded(out)[2] == [2.17, 0.76, 0.06]

    print("4. twelve layers, weights of half Xavier's size")
    first = {}
    for wiring in WIRINGS:
        signal, blame, _ = there_and_back(make_layers(), sample(), sample(seed=60), wiring)
        first[wiring] = blame[0]
        print(f"   {wiring:5}  signal {signal[0]:.2f} -> {signal[-1]:.5f}   blame {blame[-1]:.2f} -> {blame[0]:.5f}")
    assert round(first["plain"], 5) == 0.00024 and round(first["add"], 2) == 0.85

    print("5. to 7. training, 30 steps: the loss before and after, for three starts")
    end, peak = {}, {}
    for depth, size, wiring in ((2, 0.5, "plain"), (12, 0.5, "plain"), (12, 0.5, "add"), (12, 0.5, "norm"), (12, 0.5, "post"),
                                (12, 0.5, "pre"), (12, 1, "add"), (12, 1, "pre")):
        runs = [learn(wiring, depth, size, seed) for seed in (1, 2, 3)]
        end[depth, size, wiring] = [round(run[-1], 3) for run in runs]
        peak[depth, size, wiring] = [max(run) for run in runs]
        print(f"   {depth:2} layers, size {size}, {wiring:5}", "  ".join(f"{run[0]:.3f} -> {run[-1]:.3f}" for run in runs))
    assert end[12, 0.5, "plain"] == [0.702] * 3 and end[2, 0.5, "plain"] == [0.362, 0.386, 0.366]
    assert end[12, 0.5, "pre"] == [0.130, 0.134, 0.187] and end[12, 0.5, "norm"] == [0.465, 0.454, 0.450]
    # The last loss of an exploding run differs from machine to machine, so only its highest loss is checked.
    assert min(peak[12, 1, "add"]) > 10_000 and max(peak[12, 1, "pre"]) < 2.1 and max(end[12, 1, "pre"]) < 0.24
    print("   highest loss on the way, size 1:  add", [f"{p:,.0f}" for p in peak[12, 1, "add"]], " pre", r(peak[12, 1, "pre"], 2))

    slow = [learn("add", 12, 1, seed, rate=0.01)[-1] for seed in (1, 2, 3)]
    print("   12 layers, size 1, add, learning rate 0.01:", r(slow, 3))
    assert r(slow, 3) == [0.183, 0.074, 0.023]

    print("8. averages over 20 random stacks: first blame, likeness of output and input")
    for size in (0.5, 1):
        for wiring in ("norm", "post", "pre"):
            blame, like = average(wiring, size)
            print(f"   size {size}  {wiring:5} {blame:.2f}  {like:.2f}")
    for depth in (12, 48):
        signal, _, _ = there_and_back(make_layers(depth, size=1), sample(), sample(seed=60), "pre")
        print(f"   pre-norm, {depth} layers of Xavier's size: the signal ends at {signal[-1]:.2f}")

    print("9. rms_norm([2, 1, 0]) =", r(rms_norm([2, 1, 0])))
    print("   everything + 10: layer_norm", r(layer_norm([12, 11, 10])), " rms_norm", r(rms_norm([12, 11, 10])))
    assert r(rms_norm([2, 1, 0])) == [1.55, 0.77, 0] and r(rms_norm([12, 11, 10])) == [1.09, 1.0, 0.91]

    x, blame = [2.0, 1.0, 0.0], [1.0, 0.0, 0.0]
    back = layer_norm_back(x, blame)
    print("10. blame through layer_norm:", r(back, 3), " ten times larger input:", r(layer_norm_back([20.0, 10.0, 0.0], blame), 3))
    for a, b in ((x, blame), (sample(6), sample(6, 9)), ([0.1, 0.5, -2.0, 1.0], [1.0, -1.0, 0.5, 2.0])):
        assert max(abs(p - q) for p, q in zip(layer_norm_back(a, b), nudged(layer_norm, a, b))) < 1e-6

    def whole_text(rows):
        """The mistake: one mean and one spread for the whole text."""
        flat = layer_norm([v for row in rows for v in row])
        return [flat[i:i + 3] for i in range(0, len(flat), 3)]
    other = X[:3] + [[0, 9, 0]]                                          # only the last word is different
    print("11. first word, normalised with the whole text:", r(whole_text(X)[0]), "->", r(whole_text(other)[0]))
    assert whole_text(X)[0] != whole_text(other)[0] and layer_norm(X[0]) == layer_norm(other[0])
    assert 25 * 2 * 768 == 38_400 and round(typical([2, 1, 0]), 2) == 1.29


if __name__ == "__main__":
    main()
