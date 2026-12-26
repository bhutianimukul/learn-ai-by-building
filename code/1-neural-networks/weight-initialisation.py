"""Weight initialisation: watch the numbers in a deep network die or explode, layer by layer, then fix the start.

    python3 code/1-neural-networks/weight-initialisation.py

Standard library only. Everything is seeded, so the printed numbers are the ones in the lesson. About ten seconds.
"""
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "_lib"))
from signal_stack import (bend, deep_net, descend, learn, make_layer, normals, relu, run, scores, slopes, stack, task, typical)

tanh = math.tanh


def good_scale(inputs, activation):
    """Xavier for tanh, Kaiming for ReLU."""
    return math.sqrt((2 if activation is relu else 1) / inputs)


def one_layer():
    print("inputs   typical size of the score, weights and inputs of size 1")
    for n in (4, 16, 64, 256):
        g = normals(1)
        x, layer = make_layer(100, n, 1.0, g), make_layer(20, n, 1.0, g)
        print(f"{n:6}   {typical(scores(x, layer)):.1f}   square root of {n}: {math.sqrt(n):.0f}")


def ten_layers():
    print("\n64 wide, 10 layers: typical size of the scores at layers 0, 1, 2, 5, 10")
    for name, scale, act in (("tanh, size 1", 1, tanh), ("tanh, size 0.01", .01, tanh), ("tanh, Xavier 0.125", good_scale(64, tanh), tanh),
                             ("relu, size 1", 1, relu), ("relu, size 0.01", .01, relu), ("relu, Xavier 0.125", good_scale(64, tanh), relu),
                             ("relu, Kaiming 0.177", good_scale(64, relu), relu)):
        s = stack(scale, act)
        print(f"  {name:20}", "  ".join(f"{s[i]:.2g}" for i in (0, 1, 2, 5, 10)))
    ends = [stack(good_scale(64, relu), relu, seed=seed)[-1] for seed in range(1, 21)]
    lows = [stack(good_scale(64, tanh), relu, seed=seed)[-1] for seed in range(1, 21)]
    print(f"  over 20 seeds, layer 10 with ReLU: Kaiming {min(ends):.2f} to {max(ends):.2f}, Xavier {min(lows):.3f} to {max(lows):.3f}")
    s = stack(good_scale(64, tanh), relu, depth=20)
    print(f"  relu, Xavier, 20 layers: {s[20]:.2g}. (1/sqrt 2)^10 = {2 ** -5:.3f}, ^20 = {2 ** -10:.5f}")
    assert max(lows) < min(ends)


def saturation():
    g = normals(1)
    x = make_layer(30, 64, 1.0, g)
    h = bend(scores(x, make_layer(64, 64, 1.0, g)), tanh)
    flat = sum(abs(v) > 0.97 for row in h for v in row) / (30 * 64)
    print(f"  tanh, size 1: {flat:.0%} of the first layer's values are beyond 0.97, where the slope is below {1 - .97 ** 2:.2f}")


def does_it_learn():
    print("\n8 hidden ReLU layers, 16 wide, 60 steps: loss at step 0, 20, 59")
    for name, scale in (("size 1", 1), ("size 0.01", .01), ("Xavier 0.25", .25), ("Kaiming 0.354", good_scale(16, relu))):
        L = learn(scale, relu)
        loss, grads = slopes(deep_net(scale), *task(), relu)
        print(f"  {name:14}", "  ".join(f"{L[i]:.3g}" for i in (0, 20, 59)), f"  first layer's slopes: {typical(grads[0]):.1g}")
    targets = task()[1]
    print(f"  always answering 0 costs {sum(t * t for t in targets) / len(targets):.3f}")
    for name, scale in (("Xavier", .25), ("Kaiming", good_scale(16, relu))):
        print(f"  {name}, last loss for seeds 1 to 6:", [round(learn(scale, relu, seed=s)[-1], 3) for s in range(1, 7)])


def one_step():
    xs, targets = task()
    print(f"\none step, inputs of size {typical(xs):.1f}")
    for name, scale in (("size 0.01", .01), ("Kaiming", good_scale(16, relu))):
        net = deep_net(scale)
        outputs = [run(net, x, relu)[0] for x in xs]
        loss, grads = slopes(net, xs, targets, relu)
        after = slopes(descend(net, grads, 0.03), xs, targets, relu)[0]
        print(f"  {name}: scores, layers 1 to 8 and output", "  ".join(f"{typical([o[i] for o in outputs]):.2g}" for i in range(len(net))))
        print(f"    loss {loss:.3f} -> {after:.3f}, slopes", "  ".join(f"{typical(g):.1g}" for g in grads))
        print("    each weight moves by about", "  ".join(f"{0.03 * typical(g):.1g}" for g in grads))


def all_the_same():
    xs, targets = task()
    print()
    for name, start in (("all 0", 0.0), ("all 0.1", 0.1)):
        net = [[[start] * 16 for _ in range(16)], [[start] * 16]]
        for step in range(60):
            loss, grads = slopes(net, xs, targets, relu)
            net = descend(net, grads, 0.03)
        print(f"every weight {name}: loss after 60 steps {loss:.3f}, different neurons in the hidden layer: {len({tuple(n) for n in net[0]})}")
    net = deep_net(good_scale(16, relu), depth=1)
    for step in range(60):
        loss, grads = slopes(net, xs, targets, relu)
        net = descend(net, grads, 0.03)
    print(f"random start: loss after 60 steps {loss:.3f}, different neurons: {len({tuple(n) for n in net[0]})}")


def residual(blocks, shrink, width=64, seed=1):
    g = normals(seed)
    x = make_layer(30, width, 1.0, g)
    for _ in range(blocks):
        # An input that always has size 1, as a normalisation layer would give, and a layer that keeps it.
        size = typical(x)
        added = scores([[v / size for v in row] for row in x], make_layer(width, width, shrink / math.sqrt(width), g))
        x = [[a + b for a, b in zip(p, q)] for p, q in zip(x, added)]
    return typical(x)


def real_models():
    print(f"\nPyTorch's Linear default is 1/sqrt(3n): for 64 inputs {1 / math.sqrt(3 * 64):.4f}; ten ReLU layers end at {stack(1 / math.sqrt(192), relu)[-1]:.1g}; factor per layer {math.sqrt(1 / 6):.3f}, ^10 = {(1 / 6) ** 5:.2g}")
    print(f"24 additions: {residual(24, 1.0):.1f} (rule {math.sqrt(25):.1f}); each shrunk by 1/sqrt(24): {residual(24, 1 / math.sqrt(24)):.2f} (rule {math.sqrt(2):.2f})")
    print(f"first loss: ln 27 = {math.log(27):.2f}, ln 50257 = {math.log(50257):.2f}; 1/sqrt(768) = {1 / math.sqrt(768):.3f}; 0.02/sqrt(24) = {0.02 / math.sqrt(24):.4f}")


if __name__ == "__main__":
    one_layer()
    ten_layers()
    saturation()
    does_it_learn()
    one_step()
    all_the_same()
    real_models()
    print("\nEvery check in this script passed.")
