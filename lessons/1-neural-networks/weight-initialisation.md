---
id: 1-neural-networks/weight-initialisation
title: Weight initialisation
build: A meter that shows the numbers in a deep network die or explode layer by layer, and the two starting scales, Xavier and Kaiming, that stop it.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["neuron", "weights"]
widget: weight-initialisation
sources:
  - He et al., Delving Deep into Rectifiers | https://arxiv.org/abs/1502.01852 | 2015-02-06
  - Glorot and Bengio, Understanding the difficulty of training deep feedforward neural networks | https://proceedings.mlr.press/v9/glorot10a.html | 2010
  - Karpathy, Building makemore Part 3 | https://www.youtube.com/watch?v=P6sfmUTpUmc | 2022-10-04
  - Karpathy, notebook of makemore part 3 | https://github.com/karpathy/nn-zero-to-hero/blob/73c3fcc741f0ec104ca850b1fb0df90e7e8d4cde/lectures/makemore/makemore_part3_bn.ipynb | opened 2026-12-26
  - PyTorch, source of nn.Linear | https://github.com/pytorch/pytorch/blob/main/torch/nn/modules/linear.py | opened 2026-12-26
  - PyTorch, source of nn.init | https://github.com/pytorch/pytorch/blob/main/torch/nn/init.py | opened 2026-12-26
  - nanoGPT, model.py | https://github.com/karpathy/nanoGPT/blob/3adf61e154c3fe3fca428ad6bc3818b27a3b8291/model.py | commit of 2025-11-12
  - Hu et al., LoRA | https://arxiv.org/abs/2106.09685 | 2021
---

Training changes weights a little at a time, so it needs weights to start from. Random ones, everybody says. But random how large? Get that one number wrong in a deep network and training does not go badly: it does not go at all. In this lesson you measure why, and derive the right number.

### What runs on this page

- **Plain Python, run by us.** All results in the text were printed by the cells or by the script at the end. The random numbers are seeded, so you should see the same ones.
- **The networks are small**, 16 or 64 neurons wide, and their inputs are made up. Statements about large models come from papers and source code, with links.
- **One optional NumPy cell** was not run with the real NumPy, and says so.

## Predict

A layer has 64 neurons, and each reads all 64 values of the layer before it. We draw every weight at random around 0, with a typical size of 1. The first input has numbers of typical size 1 too. We measure that the scores of layer 1 have a typical size of about 8.

<predict-q id="p-ten" kind="choice">

With no activation function in between, how large are the scores after 10 such layers?

- About 8: the layers are all alike
- About 80: 8 more per layer
- <span data-correct>About a billion</span>

<div slot="reveal">

**About a billion.** Each layer *multiplies* the size by about 8, and 8 to the power 10 is 1,073,741,824. It is compound interest. With weights 100 times smaller, each layer multiplies by 0.08, and after 10 layers almost nothing is left.

</div>
</predict-q>

## Play

Each bar is one layer of a real network. Its height is the typical size of the scores there. The scale is logarithmic: each line is 1,000 times the one below. Try these:

1. Press **Weights of size 1**, then **0.01**, with ReLU. Watch layer 10.
2. Press **Kaiming**. Then switch the activation to **tanh** and press size 1 again. The bars look calm now. Read the line below the chart before you trust them.
3. With ReLU, press **Xavier** and set the depth to 20.

<init-lab id="lab"></init-lab>

<flow-player flow="signal-through-layers" input-from="#lab" title="One signal, layer by layer"></flow-player>

## The idea

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 220" role="img" aria-label="A factor above 1 per layer explodes, below 1 dies, and exactly 1 survives.">
  <path class="ink" d="M30 110 L270 110"/>
  <path class="ink no" d="M30 110 C130 104 170 84 200 16"/>
  <path class="ink no" d="M30 110 C110 116 160 160 270 176"/>
  <path class="ink hl" d="M30 108 Q150 114 270 107"/>
  <text x="208" y="34" font-size="17">× 8 a layer</text>
  <text x="196" y="98" font-size="17">× 1</text>
  <text x="150" y="200" font-size="17">× 0.08 a layer</text>
  <text x="14" y="140" font-size="15" class="soft">layer 0</text>
</svg>
</figure>

<catch-up id="neuron">

In this lesson: a neuron with 64 inputs adds up 64 products to make its score. The bias starts at 0, so we leave it out.

</catch-up>

**Typical size** is our name for one measurement: square the numbers, average, take the square root. In code, `sqrt(mean(x * x))`. It ignores the sign. For numbers centred on 0 it is the same as the [[standard deviation|standard-deviation]].

Why does a layer multiply by 8? A score adds 64 products. Their signs are random, so they mostly cancel, but not fully. A sum of `n` random terms of size 1 has a typical size of $\sqrt{n}$, not `n`. For 64 inputs that is 8. So:

> size of the scores = size of the weights × √n × size of the inputs

Here `n` is the number of inputs to a neuron, called the [[fan-in]]. You want the size to stay the same from layer to layer. So make `size of the weights × √n` equal to 1.

<predict-q id="p-scale" kind="number" answer="0.125" tolerance="0.003">

What size should the weights have, for 64 inputs and no activation function?

<div slot="reveal">

**0.125**, which is 1/√64. This start is called [[Xavier|xavier-initialisation]] initialisation, after Xavier Glorot. (The full version also looks at the number of outputs. Go deeper has it.)

</div>
</predict-q>

An activation function changes the sum. [[ReLU|relu]] turns every negative score into 0, which throws away half of the signal. To make up for it, the weights must be √2 larger: $\sqrt{2/n}$ instead of $\sqrt{1/n}$. That is [[Kaiming|kaiming-initialisation]] initialisation, after Kaiming He.

The same multiplying happens on the way back. [Backpropagation](#/l/1-neural-networks/an-mlp) sends blame from the last layer to the first, through the same weights. If each layer shrinks it, the first layers get slopes of almost 0 and never learn. Those are [[vanishing gradients|vanishing-gradient]]. If each layer enlarges it, one step throws the weights far away: exploding gradients.

<figure class="hand-note">
<svg viewBox="0 0 440 120" role="img" aria-label="tanh: one over the square root of n, Xavier. ReLU: the square root of two over n, Kaiming.">
  <text x="12" y="34" font-size="20">tanh:   1 / √n</text>
  <text x="200" y="34" font-size="18">Xavier</text>
  <text x="12" y="72" font-size="20">ReLU:  √(2 / n)</text>
  <text x="200" y="72" font-size="18">Kaiming</text>
  <path class="ink hl" d="M10 81 Q80 87 158 80"/>
  <text x="12" y="106" font-size="14.5" class="soft">the 2 pays for the half that ReLU sets to 0. n = inputs per neuron</text>
</svg>
</figure>

## Code along

Loaded for you: `make_layer(neurons, inputs, scale, g)` draws weights of size `scale` with the random generator `g = normals(seed)`. `scores(rows, layer)` gives every neuron's weighted sum for every row. `bend(rows, activation)` applies `relu` or `tanh`.

### Step 1: a meter

<py-cell id="s1-meter" title="Step 1 · the typical size, and the square-root rule" uses="signal_stack">
<script type="text/x-python" data-part="setup">
from math import tanh
</script>
<script type="text/x-python" data-part="starter">
import math

def size(rows):
    numbers = [x for row in rows for x in row]
    return ____                     # square them, average, take the root

print(size([[3, -4]]))              # by hand: (9 + 16) / 2 = 12.5, and its root
for n in (4, 16, 64, 256):
    g = normals(1)
    x, layer = make_layer(100, n, 1.0, g), make_layer(20, n, 1.0, g)
    print(n, "inputs: scores of size", round(size(scores(x, layer)), 1))
</script>
<script type="text/x-python" data-part="solution">
import math

def size(rows):
    numbers = [x for row in rows for x in row]
    return math.sqrt(sum(x * x for x in numbers) / len(numbers))     # square them, average, take the root

print(size([[3, -4]]))              # by hand: (9 + 16) / 2 = 12.5, and its root
for n in (4, 16, 64, 256):
    g = normals(1)
    x, layer = make_layer(100, n, 1.0, g), make_layer(20, n, 1.0, g)
    print(n, "inputs: scores of size", round(size(scores(x, layer)), 1))
</script>
<script type="text/x-python" data-part="check">
_s = size([[3, -4]])
assert abs(_s - 0.5) > 1e-9 and abs(_s + 0.5) > 1e-9, "You averaged 3 and -4, and the signs cancelled. Square each number first."
assert abs(_s - 12.5) > 1e-9, "12.5 is the average of the squares. Take the square root of it."
assert abs(_s - 12.5 ** 0.5) < 1e-9, f"size([[3, -4]]) should be the root of 12.5, about 3.54. Yours is {_s}."
assert abs(size([[2, 2], [2, 2]]) - 2) < 1e-9, "Four numbers of size 2 have a typical size of 2. Divide by len(numbers)."
</script>
<div data-hint>The average of the squares is <code>sum(x * x for x in numbers) / len(numbers)</code>.</div>
<div data-hint>Wrap that in <code>math.sqrt(...)</code>.</div>
</py-cell>

You should see 1.8, 4.0, 7.6 and 15.6. The rule says 2, 4, 8 and 16. It is about averages, so one random draw misses it a little.

### Step 2: ten layers

<py-cell id="s2-stack" title="Step 2 · measure every layer" uses="signal_stack" needs="s1-meter">
<script type="text/x-python" data-part="starter">
def layer_sizes(scale, activation, width=64, depth=10, seed=1):
    g = normals(seed)
    x = make_layer(30, width, 1.0, g)              # 30 made-up inputs
    sizes = [size(x)]
    for _ in range(depth):
        z = scores(x, make_layer(width, width, scale, g))
        sizes.append(____)                         # measure the scores
        x = ____                                   # what does the next layer read?
    return sizes

for name, activation in (("relu", relu), ("tanh", tanh)):
    for scale in (1, 0.01):
        s = layer_sizes(scale, activation)
        print(f"{name}, weights {scale}: layer 1 {s[1]:.2g}, layer 5 {s[5]:.2g}, layer 10 {s[10]:.2g}")
</script>
<script type="text/x-python" data-part="solution">
def layer_sizes(scale, activation, width=64, depth=10, seed=1):
    g = normals(seed)
    x = make_layer(30, width, 1.0, g)              # 30 made-up inputs
    sizes = [size(x)]
    for _ in range(depth):
        z = scores(x, make_layer(width, width, scale, g))
        sizes.append(size(z))                      # measure the scores
        x = bend(z, activation)                    # what does the next layer read?
    return sizes

for name, activation in (("relu", relu), ("tanh", tanh)):
    for scale in (1, 0.01):
        s = layer_sizes(scale, activation)
        print(f"{name}, weights {scale}: layer 1 {s[1]:.2g}, layer 5 {s[5]:.2g}, layer 10 {s[10]:.2g}")
</script>
<script type="text/x-python" data-part="check">
_got, _want = layer_sizes(1, relu, width=16, depth=4), stack(1, relu, width=16, depth=4)
_raw = stack(1, same, width=16, depth=4)
assert len(_got) == 5, f"4 layers and the input make 5 sizes. You returned {len(_got)}."
assert not all(abs(a - b) < 1e-6 * b for a, b in zip(_got, _raw)), "The next layer read the raw scores, so there was no activation function. It should read bend(z, activation)."
assert all(abs(a - b) < 1e-6 * b for a, b in zip(_got, _want)), f"The sizes should be {[round(v, 2) for v in _want]}. Yours are {[round(v, 2) for v in _got]}. Measure the scores z, before the bend, and pass bend(z, activation) on."
</script>
<div data-hint>Measure <code>z</code> with the meter from Step 1: <code>size(z)</code>.</div>
<div data-hint>The next layer reads the values after the activation function: <code>bend(z, activation)</code>.</div>
</py-cell>

| | Layer 1 | Layer 5 | Layer 10 |
|---|---|---|---|
| ReLU, weights of size 1 | 7.7 | 6,600 | 23,000,000 |
| ReLU, weights of size 0.01 | 0.077 | 0.00000066 | 0.00000000000023 |
| tanh, weights of size 1 | 7.7 | 7.3 | 7.3 |

The last line looks healthy and is not. tanh squeezes everything into −1 to 1, so nothing can explode. But 78% of the values in layer 1 are beyond 0.97 or −0.97. The curve is nearly flat there: its slope is below 0.06, so little blame gets through. This is [[saturation|saturated-output]].

### Step 3: the right scale

<py-cell id="s3-scale" title="Step 3 · Xavier and Kaiming" uses="signal_stack" needs="s1-meter,s2-stack">
<script type="text/x-python" data-part="starter">
def good_scale(inputs, activation):
    if activation is relu:
        return ____            # Kaiming
    return ____                # Xavier

for name, activation in (("relu", relu), ("tanh", tanh)):
    scale = good_scale(64, activation)
    s = layer_sizes(scale, activation)
    print(f"{name}, weights {scale:.3f}: layer 1 {s[1]:.2g}, layer 5 {s[5]:.2g}, layer 10 {s[10]:.2g}")
</script>
<script type="text/x-python" data-part="solution">
def good_scale(inputs, activation):
    if activation is relu:
        return math.sqrt(2 / inputs)      # Kaiming
    return math.sqrt(1 / inputs)          # Xavier

for name, activation in (("relu", relu), ("tanh", tanh)):
    scale = good_scale(64, activation)
    s = layer_sizes(scale, activation)
    print(f"{name}, weights {scale:.3f}: layer 1 {s[1]:.2g}, layer 5 {s[5]:.2g}, layer 10 {s[10]:.2g}")
</script>
<script type="text/x-python" data-part="check">
_x, _k = good_scale(64, tanh), good_scale(64, relu)
assert abs(_x - 1 / 64) > 1e-9, "1/64 is the square of the right size. Sizes grow with the square root of the number of inputs, so divide by the root: math.sqrt(1 / inputs)."
assert abs(_x - 0.125) < 1e-9, f"Xavier for 64 inputs is 1/8 = 0.125. Yours is {_x}."
assert abs(_k - 0.25) > 1e-9, "You doubled the size. The 2 belongs under the root: math.sqrt(2 / inputs)."
assert abs(_k - (2 / 64) ** 0.5) < 1e-9, f"Kaiming for 64 inputs is the root of 2/64, about 0.177. Yours is {_k}."
</script>
<div data-hint>Xavier: one over the square root of <code>inputs</code>.</div>
<div data-hint>Kaiming: <code>math.sqrt(2 / inputs)</code>.</div>
</py-cell>

With ReLU, layer 10 is now at 0.67 instead of 23 million. Over 20 different seeds it ended between 0.67 and 3.18: not exactly 1, but alive. With tanh and Xavier it is at 0.22. tanh pulls every value a little towards 0, so the signal still fades, slowly.

### Step 4: does it learn?

Eight hidden ReLU layers, 16 wide, on 24 made-up examples. `slopes` returns the loss (here the mean squared error, see [loss functions](#/l/1-neural-networks/loss-functions)) and its slope for every weight. `descend` takes one step of [gradient descent](#/l/1-neural-networks/gradient-descent). Always answering 0 costs 0.426.

<py-cell id="s4-learn" title="Step 4 · same network, three starts" uses="signal_stack" needs="s1-meter,s2-stack,s3-scale">
<script type="text/x-python" data-part="starter">
xs, targets = task()

def train(scale, steps=60, rate=0.03):
    net, losses = deep_net(scale), []
    for _ in range(steps):
        loss, grads = slopes(net, xs, targets, relu)
        losses.append(loss)
        net = ____                                   # one step downhill
    return losses

for name, scale in (("0.01", 0.01), ("1", 1), ("Kaiming", ____)):       # each layer has 16 inputs
    losses = train(scale)
    print(f"{name:8} first loss {losses[0]:.3g}, last loss {losses[-1]:.3g}")
</script>
<script type="text/x-python" data-part="solution">
xs, targets = task()

def train(scale, steps=60, rate=0.03):
    net, losses = deep_net(scale), []
    for _ in range(steps):
        loss, grads = slopes(net, xs, targets, relu)
        losses.append(loss)
        net = descend(net, grads, rate)              # one step downhill
    return losses

for name, scale in (("0.01", 0.01), ("1", 1), ("Kaiming", good_scale(16, relu))):       # each layer has 16 inputs
    losses = train(scale)
    print(f"{name:8} first loss {losses[0]:.3g}, last loss {losses[-1]:.3g}")
</script>
<script type="text/x-python" data-part="check">
_l = train(good_scale(16, relu), steps=21)
assert abs(_l[0] - 0.481) < 0.001, f"The untrained Kaiming network has a loss of 0.481. Yours starts at {_l[0]:.3f}. Record the loss before the step."
assert abs(_l[20] - _l[0]) > 1e-9, "The loss did not move at all. Put the new network back into net: net = descend(net, grads, rate)."
assert abs(_l[20] - 0.223) < 0.001, f"After 20 steps the loss should be 0.223. Yours is {_l[20]:.3g}. Call descend(net, grads, rate) once per step."
assert abs(scale - (2 / 16) ** 0.5) < 1e-9, f"The last start should be Kaiming for 16 inputs, about 0.354. You used {scale:.3f}."
</script>
<div data-hint><code>descend(net, grads, rate)</code> returns a new network. Store it in <code>net</code>.</div>
<div data-hint>The layers are 16 wide here: <code>good_scale(16, relu)</code>.</div>
</py-cell>

- **0.01**: the loss is 0.426 at the start and 0.426 at the end. The slopes in the first layer have a size of about 0.00000000000001. Nothing crashes and nothing learns.
- **1**: the first loss is 3.6 million, and then `nan`, "not a number".
- **Kaiming**: from 0.481 to 0.061. The slopes in the first layer start at a size of about 0.03.

Same network, same data, same training code. Only the start differs.

One training step, followed through (the inputs have a size of 1; the script at the end prints these):

| One step | Start 0.01 | Kaiming start |
|---|---|---|
| Forward: size of the scores, layer 1 → 4 → 8 | 0.04 → 0.00000069 → 0.00000000000024, so the output is about 0 | 1.4 → 1.1 → 0.59: stays near 1 |
| Loss | 0.426, that of answering 0 | 0.481 |
| Blame back: slopes in layer 8 and layer 1 | both about 0.00000000000001 | 0.02 and 0.03 |
| Update, then the loss again | weights move by about 0.0000000000000003: still 0.426 | hidden layers move by about 0.0006 to 0.0009: 0.441 |

## Break it

<break-it id="b1">

**Experiment 1: no randomness.** Give all 16 neurons of a hidden layer exactly the same weights, 0.1 everywhere, and train.

<predict-q id="b1-p" kind="number" answer="1">

After 60 steps, how many *different* neurons does the hidden layer hold?

<div slot="reveal">

One, 16 times over.

</div>
</predict-q>

<py-cell id="b1-same" title="Sixteen copies of one neuron" uses="signal_stack">
<script type="text/x-python" data-part="starter">
xs, targets = task()

def run_it(name, net):
    for _ in range(60):
        loss, grads = slopes(net, xs, targets, relu)
        net = descend(net, grads, 0.03)
    different = len({tuple(neuron) for neuron in net[0]})
    print(f"{name}: loss {loss:.3f}, different neurons {different}")

run_it("all 0.1", [[[0.1] * 16 for _ in range(16)], [[0.1] * 16]])
run_it("all 0  ", [[[0.0] * 16 for _ in range(16)], [[0.0] * 16]])
run_it("random ", deep_net(math.sqrt(2 / 16), depth=1))
</script>
</py-cell>

<div slot="why">

Equal neurons read the same inputs, give the same output and get the same blame, so they take the same step and stay equal for ever. You pay for 16 neurons and own one: the loss ends at 0.388, against 0.070 from a random start. With all zeros nothing moves at all, and the loss stays at 0.426. Randomness is there to make neurons different. This is called breaking the symmetry. Biases may start at 0, because the weights already differ.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the right rule for the wrong activation.** Use Xavier with ReLU. Each layer is off only by a factor of √2, so it passes on about 0.71 of the size.

<predict-q id="b2-p" kind="choice">

What is left of a signal of size 1 after 20 layers?

- About 0.7
- About 0.1
- <span data-correct>About 0.001</span>

<div slot="reveal">

0.71 to the power 20 is about 0.001. Run it.

</div>
</predict-q>

<py-cell id="b2-xavier" title="A small error, twenty times" uses="signal_stack">
<script type="text/x-python" data-part="starter">
for name, scale in (("Xavier ", math.sqrt(1 / 64)), ("Kaiming", math.sqrt(2 / 64))):
    s = stack(scale, relu, width=64, depth=20)
    print(name, " ".join(f"{s[i]:.2g}" for i in (1, 5, 10, 15, 20)))
for name, scale in (("Xavier ", math.sqrt(1 / 16)), ("Kaiming", math.sqrt(2 / 16))):
    losses = learn(scale, relu)
    print(name, f"training, 8 layers: loss {losses[0]:.3f} -> {losses[-1]:.3f}")
</script>
</py-cell>

<div slot="why">

After 20 layers Xavier leaves 0.00075. In training, eight layers are enough to feel it: from 0.427 to 0.420 in 60 steps, where Kaiming goes from 0.481 to 0.061. A factor that is slightly wrong is harmless in 2 layers and fatal in 30. That is what the Kaiming paper saw: with 22 layers both starts converged, theirs sooner. With 30 layers its own start converged and Xavier "completely stalls".

</div>
</break-it>

## In real models

- **GPT-2-style models use a small fixed size.** nanoGPT, a public GPT trainer, draws weights with a standard deviation of 0.02. For a layer with 768 inputs, 1/√768 is 0.036, so 0.02 is the same order of size and not a mystery number.
- **They correct for depth.** In such a model each block *adds* its output to the signal, and additions pile up. nanoGPT makes the last weights of each addition smaller by 1/√(2 × number of layers), "per GPT-2 paper". You build this in Go deeper.
- **They also re-scale while running.** [Normalisation layers](#/l/3-transformer/residuals-and-layernorm) bring the size back to about 1 at every block, so a poor start hurts less than in our bare stack. It still costs time.
- **LoRA starts half of its new weights at zero, on purpose.** [LoRA](#/l/5-training/lora) fine-tunes a model by adding `B × A × x` to a layer. The paper uses "a random Gaussian initialization for A and zero for B", so the addition is zero "at the beginning of training" and the model starts exactly as it was. B still learns, because A is random and gives each part of it a different slope. In Experiment 1 nothing was random, so nothing could tell the neurons apart.
- **If you fine-tune, most weights are not initialised at all**: you load them. Only new parts, such as a new output layer, start at random.

## Go deeper

### Where √n and the 2 come from

Work with the average of the squares, the size squared. For numbers centred on 0 it is the [[variance]].

1. One product `w × x` of two independent numbers centred on 0: its average square is the average square of `w` times the average square of `x`.
2. A sum of `n` independent products: the squares add up, because the cross terms, such as `2 × a × b`, are as often negative as positive and average to 0. So average square of the score = `n` × (weight size)² × (input size)².
3. Take the root: score size = √n × weight size × input size.
4. With ReLU the inputs of the next layer are `max(0, z)`. Half of the scores are negative and become 0. The other half keep their squares. So the average square is halved: `n/2` instead of `n`.
5. The size is constant when `(n/2) × (weight size)² = 1`, so the weight size is √(2/n).

"Independent" holds exactly at the start and not after training. Initialisation is a promise about step 0 only.

### Two directions, two fans

On the way back, a layer's blame is summed over its *outputs*. That count is the **fan-out**. A layer with 512 inputs and 2,048 outputs cannot satisfy both directions, so Glorot and Bengio compromise: size = √(2 / (fan-in + fan-out)). For equal fans this is 1/√n again. He et al. show that for ReLU either direction alone is good enough.

PyTorch multiplies by a [[gain|init-gain]] for the activation: √2 for ReLU, 5/3 for tanh, 1 for none. The 5/3 makes up for the squeeze you saw in Step 3.

| Name | Size of the weights | For |
|---|---|---|
| Xavier (Glorot) | gain × √(2 / (fan-in + fan-out)) | tanh, sigmoid |
| Kaiming (He) | gain / √fan-in | ReLU and relatives |
| Uniform version of either | even draws from −b to b, with b = √3 × size | same scale, another shape |

### The default nobody chose

What does PyTorch's `nn.Linear(64, 64)` start with? The source calls `kaiming_uniform_(self.weight, a=math.sqrt(5))`, and its comment says that this is the same as even draws between −1/√n and 1/√n. The name says Kaiming. Work out the size.

<py-cell id="d1-default" title="Harder · how large is PyTorch's default?" uses="signal_stack">
<script type="text/x-python" data-part="starter">
def default_size(inputs):
    bound = 1 / math.sqrt(inputs)          # even draws between -bound and bound
    return ____                            # the table above links the bound to the size

def factor_per_relu_layer(inputs, size):
    return ____                            # what one layer does to the size, with ReLU

n = 64
print("default", round(default_size(n), 4), " Kaiming", round(math.sqrt(2 / n), 4))
f = factor_per_relu_layer(n, default_size(n))
print("factor per layer", round(f, 3), " after 10 layers", f"{f ** 10:.1g}")
print("measured", f"{stack(default_size(n), relu)[-1]:.1g}")
</script>
<script type="text/x-python" data-part="solution">
def default_size(inputs):
    bound = 1 / math.sqrt(inputs)          # even draws between -bound and bound
    return bound / math.sqrt(3)            # the table above links the bound to the size

def factor_per_relu_layer(inputs, size):
    return size * math.sqrt(inputs / 2)    # what one layer does to the size, with ReLU

n = 64
print("default", round(default_size(n), 4), " Kaiming", round(math.sqrt(2 / n), 4))
f = factor_per_relu_layer(n, default_size(n))
print("factor per layer", round(f, 3), " after 10 layers", f"{f ** 10:.1g}")
print("measured", f"{stack(default_size(n), relu)[-1]:.1g}")
</script>
<script type="text/x-python" data-part="check">
assert abs(default_size(64) - 0.125) > 1e-9, "0.125 is the bound, the largest possible weight. Typical draws are smaller: the bound is the root of 3 times the size."
assert abs(default_size(64) - 0.0721688) < 1e-5, f"The size is bound / sqrt(3), about 0.0722 for 64 inputs. Yours is {default_size(64):.4f}."
assert abs(factor_per_relu_layer(64, math.sqrt(2 / 64)) - 1) < 1e-9, "With the Kaiming size the factor must be exactly 1. The factor is size * sqrt(inputs / 2): ReLU halves the average square."
</script>
<div data-hint>b = √3 × size, so size = b / √3.</div>
<div data-hint>Step 5 of the derivation: (n/2) × size² is the factor for the average square. Take its root.</div>
</py-cell>

The default keeps 0.41 of the size per ReLU layer: after 10 layers about 0.0001 by the rule, and 0.00009 measured. (Our cell draws bell-shaped weights of that size. Only the size matters for the rule.) Most PyTorch networks survive this because they have normalisation layers or few layers. If you build a deep, plain ReLU stack, set the initialisation yourself.

### Adding instead of multiplying

In a transformer the signal is not replaced by each layer. It is kept, and each layer's output is added: `x = x + layer(x)`. This is a [residual connection](#/l/3-transformer/residuals-and-layernorm). If each addition has size 1, average squares add up: after `k` additions the size is √(1 + k). With 12 blocks and 2 additions in each, `k` is 24.

<py-cell id="d2-residual" title="Harder · the GPT-2 correction" uses="signal_stack">
<script type="text/x-python" data-part="starter">
def residual_size(blocks, shrink, width=64):
    g = normals(1)
    x = make_layer(30, width, 1.0, g)
    for _ in range(2 * blocks):                      # two additions per block
        now = typical(x)
        steady = [[v / now for v in row] for row in x]          # what a normalisation layer does
        out = scores(steady, make_layer(width, width, shrink / math.sqrt(width), g))
        x = ____                                     # keep x and add out, number by number
    return typical(x)

print("no correction:", round(residual_size(12, 1.0), 2))
print("corrected:    ", round(residual_size(12, ____), 2))      # 1 / sqrt(2 * blocks)
</script>
<script type="text/x-python" data-part="solution">
def residual_size(blocks, shrink, width=64):
    g = normals(1)
    x = make_layer(30, width, 1.0, g)
    for _ in range(2 * blocks):                      # two additions per block
        now = typical(x)
        steady = [[v / now for v in row] for row in x]          # what a normalisation layer does
        out = scores(steady, make_layer(width, width, shrink / math.sqrt(width), g))
        x = [[a + b for a, b in zip(p, q)] for p, q in zip(x, out)]     # keep x and add out, number by number
    return typical(x)

print("no correction:", round(residual_size(12, 1.0), 2))
print("corrected:    ", round(residual_size(12, 1 / math.sqrt(2 * 12)), 2))      # 1 / sqrt(2 * blocks)
</script>
<script type="text/x-python" data-part="check">
_a = residual_size(12, 1.0)
assert abs(_a - 1) > 0.15, "The size is still about 1, so x was replaced by out and not added to. Keep the old value: a + b."
assert abs(_a - 5) < 0.3, f"24 additions of size 1 should end near the root of 25, which is 5. Yours is {_a:.2f}."
assert abs(residual_size(12, 1 / math.sqrt(24)) - 1.40) < 0.05, "With the correction the size should end near 1.4."
</script>
<div data-hint>Two nested <code>zip</code>s: one over rows, one over the numbers of a row.</div>
<div data-hint>The correction for 12 blocks is <code>1 / math.sqrt(2 * 12)</code>.</div>
</py-cell>

<figure class="hand-note">
<svg viewBox="0 0 440 120" role="img" aria-label="Replacing multiplies the size by a factor at every layer. Adding grows it only like a square root.">
  <text x="12" y="34" font-size="19">x = layer(x)</text>
  <text x="200" y="34" font-size="19">factor × factor × …</text>
  <text x="12" y="76" font-size="19">x = x + layer(x)</text>
  <text x="200" y="76" font-size="19">√(1 + additions)</text>
  <path class="ink hl" d="M198 85 Q270 91 344 84"/>
  <text x="12" y="108" font-size="16" class="soft">24 additions: only 5 times larger</text>
</svg>
</figure>

Without the correction the size ends at 5.0, with it at 1.40. The rule says √25 = 5 and √2 = 1.41. In nanoGPT's code this is one line: `std=0.02/math.sqrt(2 * config.n_layer)`, which for 12 layers gives 0.0041.

### The first loss is a free test

Before any training, a model that chooses among `V` options should give each about the same probability. Its cross-entropy loss is then `ln(V)`, with `ln` the natural logarithm:

- 27 letters: ln 27 = **3.30**
- GPT-2's 50,257 tokens: ln 50,257 = **10.82**

If your first loss is far above that, the network starts out sure and wrong: the weights of the last layer are too large. Make those smaller. Karpathy's makemore lecture does so on a small name generator with 27 characters, and its notebook records what each repair brought:

| Change, one after another | Validation loss at the end |
|---|---|
| Original | 2.168 |
| Last layer starts small, so it is not "confidently wrong" | 2.13 |
| tanh layer no longer saturated at the start | 2.103 |
| Kaiming scale instead of hand-picked factors | 2.107 |

The last line is no better than the one before. The formula replaced guessing, and did not beat a good guess. The network has one hidden layer. In deep ones the start matters more.

### The same meter in NumPy

We did not run this cell with the real NumPy, only with a small imitation of the calls it makes. NumPy draws other random numbers, so expect other digits: a tiny size for 0.01, millions for 1, and something near 1 for Kaiming.

<py-cell id="d3-numpy" title="Optional · ten layers in NumPy" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

n = 64
for name, scale in (("0.01", 0.01), ("1", 1.0), ("Kaiming", (2 / n) ** 0.5)):
    rng = np.random.default_rng(1)
    x = rng.normal(size=(30, n))
    for _ in range(10):
        z = x @ (scale * rng.normal(size=(n, n)))
        x = np.maximum(0, z)
    print(name, float(np.sqrt(np.mean(z ** 2))))
</script>
</py-cell>

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| Loss is `nan` within a few steps | Weights too large, or the learning rate | Print the typical size of every layer's scores at step 0 |
| Loss sits at the value of a constant answer | Signal or slopes died | Print the typical size of every layer's scores and slopes at step 0. A trend over layers is the sign |
| First loss far above ln(V) | Last layer starts too large | Shrink the last layer's weights |
| Many ReLU neurons output 0 for every input | One huge step pushed them there | They get slope 0 and stay dead. Lower the rate, fix the start |
| A wide layer behaves worse than a narrow one | A fixed size such as 0.01 or 1 that ignores fan-in | Divide by √fan-in |

[Gradient clipping](#/l/1-neural-networks/gradient-clipping) and [warmup](#/l/1-neural-networks/learning-rate-schedules) protect the first steps too. They limit the damage of a bad step. They do not bring a dead signal back.

### Interview questions

**Why not start all weights at zero?** Equal neurons get equal slopes and stay equal, and with every layer at zero nothing moves at all. Zero is fine for biases, and for one factor of a product whose other factor is random, as in LoRA.

**Xavier or Kaiming?** Xavier for tanh and sigmoid, Kaiming for ReLU. The difference is √2 per layer, which after 20 layers is a factor of about 1,000.

**Your 30-layer ReLU network trains at 10 layers and not at 30. First step?** Print the typical size of scores and slopes per layer before training. If they shrink or grow steadily, fix the scale, or add normalisation and residual connections.

**What does good initialisation not do?** It does not promise a better final model. It keeps the first steps useful, and the weights leave the starting scale as they learn.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="sqrt(n)">Weights and inputs have size 1. How large is a neuron's score with n inputs?<div slot="answer">About √n: random signs mostly cancel. With 64 inputs it is about 8.</div></recall-q>
<recall-q id="r2" answer="Xavier 1/sqrt(n), Kaiming sqrt(2/n)">Which two starting sizes do you use for tanh and for ReLU?<div slot="answer">tanh: 1/√n, Xavier. ReLU: √(2/n), Kaiming. The 2 pays for the half that ReLU sets to 0.</div></recall-q>
<recall-q id="r3" answer="they stay identical">Why must the weights of a layer differ from neuron to neuron?<div slot="answer">Equal neurons get equal slopes and stay equal. Sixteen of them do the work of one.</div></recall-q>
</recall-set>

## Resources

<res-list ids="karpathy-makemore-3-video,he-init-paper,pytorch-init-source"></res-list>

Next: [dropout and weight decay](#/l/1-neural-networks/regularisation-and-dropout), which act on the weights *during* training. The lesson before this one was [overfitting and splits](#/l/1-neural-networks/overfitting-and-splits).
