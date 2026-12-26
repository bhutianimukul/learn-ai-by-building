"""Activations, gradients and normalisation: open a deep next-letter network, see why it is sick, and normalise it.

    python3 code/2-language-models/batchnorm-and-activations.py

Standard library only. Everything is seeded, and every number the lesson quotes is asserted. About half a minute.
"""
import copy
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from norm_lab import (HELD, SYMBOLS, TRAIN, WIDTH, backward, batch, draws, flat, forward, held_loss, loss_of, new_net,
                      normalise, shares, size, spread, table_of, train)


def near(got, want, tolerance=0.006):
    assert abs(got - want) <= tolerance, f"got {got}, the lesson says {want}"


def open_up(net):
    """Flat share, spread and slope size of every hidden layer, on one fresh batch."""
    x, answers = batch(draws(77))
    log = forward(net, x)
    blame = backward(net, log, answers)["blame"]
    return [(sum(abs(v) > 0.97 for v in flat(h)) / len(flat(h)), spread(flat(h)), size(flat(b))) for h, b in zip(log["h"], blame)]


def patients():
    print(f"{len(TRAIN)} training examples, {len(HELD)} held back, {len(SYMBOLS)} symbols: guessing evenly costs {math.log(len(SYMBOLS)):.3f}")
    print("\nstart, then per layer: flat share, spread, slope size")
    seen = {}
    for scale in (0.3, 5 / 3, 5):
        for norm in (False, True):
            rows = seen[scale, norm] = open_up(new_net(scale, norm=norm))
            print(f"{scale:.2f} {'norm' if norm else 'bare'}  " + "  ".join(f"{i + 1}: {f:.0%} {s:.2g} {b:.2g}" for i, (f, s, b) in enumerate(rows)))
            if norm:
                near(rows[4][1], 0.64)
    near(seen[0.3, False][4][1], 0.0021, 0.0001)
    near(seen[0.3, False][0][2], 0.0000038, 1e-7)
    near(seen[5 / 3, False][0][0], 0.26)
    near(seen[5 / 3, False][0][2], 0.00071, 1e-5)
    near(seen[5, False][0][0], 0.72)
    near(seen[5, False][4][0], 0.56)


def small_sums():
    table, means, spreads = normalise([[2.0], [4.0], [6.0], [8.0]])
    print("\n2, 4, 6, 8 ->", [round(row[0], 2) for row in table], "mean", means[0], "variance", spreads[0])
    for pair in ((3.0, 40.0), (3.0, 3.1)):
        out = [round(row[0], 2) for row in normalise([[v] for v in pair])[0]]
        print("a batch of two,", pair, "->", out)
        assert out == [-1, 1]


def cure():
    print("\nheld-back loss after 60 steps, three starts")
    lesson = {("tanh", 0.3): [3, 3, 3, 2.73, 2.75, 2.81], ("tanh", 5 / 3): [2.68, 2.54, 2.61, 2.70, 2.61, 2.66],
              ("tanh", 5): [2.73, 2.77, 2.77, 2.74, 2.77, 2.78], ("relu", 0.3): [3, 3, 3, 2.40, 2.49, 2.47],
              ("relu", math.sqrt(2)): [2.53, 2.68, 2.54, 2.49, 2.52, 2.47], ("relu", 5): [3, 3, math.nan, 2.62, 2.62, 2.59]}
    for (activation, scale), want in lesson.items():
        ends = []
        for norm in (False, True):
            for seed in (1, 2, 3):
                net = new_net(scale, seed=seed, activation=activation, norm=norm)
                train(net, 60)
                ends.append(held_loss(net))
        print(f"  {activation} {scale:.2f}  bare " + "  ".join(f"{v:.2f}" for v in ends[:3]) + "   normalised " + "  ".join(f"{v:.2f}" for v in ends[3:]))
        assert all(math.isnan(b) if math.isnan(a) else abs(a - b) < 0.0151 for a, b in zip(ends, want)), (ends, want)


def serving():
    net = new_net(5 / 3, norm=True)
    train(net, 60)
    x, answers = table_of(HELD)
    alone = [forward(net, [row])["out"][0] for row in x]
    different = len({tuple(round(v, 6) for v in out) for out in alone})
    print(f"\nafter 60 steps: held-back loss {held_loss(net):.3f} in serving mode")
    print(f"training mode, one row at a time: {different} different answer, loss {loss_of(alone, answers):.3f}")
    near(held_loss(net), 2.70)
    near(loss_of(alone, answers), 2.91)
    assert different == 1 and len({before for before, _ in HELD}) == 215
    t, h = table_of([("..t", 0)])[0], SYMBOLS.index("h")
    chances = [round(shares(forward(net, t + x[k:k + 31])["out"][0])[h], 3) for k in (0, 40, 80, 120)]
    print("the chance of h after t with four sets of companions:", chances,
          " in serving mode:", round(shares(forward(net, t, False)["out"][0])[h], 3))
    assert chances == [0.047, 0.034, 0.036, 0.038]


def last_layer():
    print("\nnormalised network, by the size of the last layer")
    for last, first, after in ((0.1, 2.99, 2.70), (10, 12.41, 3.69)):
        net = new_net(5 / 3, norm=True, last=last)
        losses = train(net, 60)
        print(f"  {last:4}: first loss {losses[0]:.2f}, held-back loss after 60 steps {held_loss(net):.2f}")
        near(losses[0], first)
        near(held_loss(net), after)


def dead():
    net = new_net(5, activation="relu")
    losses = train(net, 60)
    x, _ = batch(draws(77))
    count = [sum(max(column) == 0 for column in zip(*h)) for h in forward(net, x)["h"]]
    print("\nReLU, start 5, bare: first losses", [round(v) for v in losses[:2]], " last", round(losses[-1], 3), " dead neurons per layer", count, "of", WIDTH)
    assert [round(v) for v in losses[:2]] == [90, 626] and count == [0, 20, 20, 20, 20]


def moves():
    print("\nsize of one step relative to the weights, rate 0.3, after 60 steps, per layer")
    for scale in (0.3, 5 / 3):
        net = new_net(scale)
        train(net, 60)
        x, answers = batch(draws(77))
        grads = backward(net, forward(net, x), answers)
        print(f"  bare {scale:.2f} ", " ".join(f"{0.3 * size(flat(g)) / size(flat(w)):.4f}" for g, w in zip(grads["layers"], net["layers"])))


def ten_times():
    """Ten times larger weights in a normalised layer: the same output, slopes ten times smaller."""
    net = new_net(5 / 3, norm=True, last=1)
    big = copy.deepcopy(net)
    big["layers"][1] = [[10 * w for w in ws] for ws in big["layers"][1]]
    x, answers = batch(draws(77))
    a, b = forward(net, x), forward(big, x)
    gap = max(abs(p - q) for p, q in zip(flat(a["out"]), flat(b["out"])))
    slopes = [size(flat(backward(n, log, answers)["layers"][1])) for n, log in ((net, a), (big, b))]
    print(f"\nlayer 2 times ten: outputs differ by at most {gap:.1g}, slopes {slopes[0]:.4f} -> {slopes[1]:.4f}")
    assert gap < 0.0001
    near(slopes[0] / slopes[1], 10, 0.01)


if __name__ == "__main__":
    patients()
    small_sums()
    cure()
    serving()
    last_layer()
    dead()
    moves()
    ten_times()
