---
id: 1-neural-networks/an-mlp
title: A multi-layer perceptron
build: A small network in plain Python, one layer of neurons feeding another. You train it on XOR, which one neuron cannot do, and on two interlocking half circles. Then you write the feed-forward block of a transformer with the same function.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["neuron", "weights", "training-vs-inference"]
widget: an-mlp
sources:
  - Goodfellow, Bengio and Courville, Deep Learning, chapter 6 | https://www.deeplearningbook.org/contents/mlp.html | 2016
  - Karpathy, micrograd, nn.py and demo.ipynb | https://github.com/karpathy/micrograd | opened 2026-12-26
  - Vaswani et al., Attention Is All You Need | https://arxiv.org/abs/1706.03762 | 2017
  - Geva et al., Transformer Feed-Forward Layers Are Key-Value Memories | https://arxiv.org/abs/2012.14913 | 2020-12-29
  - Hugging Face, SmolLM2-135M, config.json | https://huggingface.co/HuggingFaceTB/SmolLM2-135M/blob/main/config.json | opened 2026-12-26
  - Hugging Face transformers, modeling_llama.py | https://github.com/huggingface/transformers/blob/main/src/transformers/models/llama/modeling_llama.py | opened 2026-12-26
  - Karpathy, nanoGPT, model.py | https://github.com/karpathy/nanoGPT/blob/master/model.py | opened 2026-12-26
---

One neuron draws one straight line, so it can never learn "exactly one of the two inputs is on". That rule is called XOR. The repair is the one you would use in code: compute something in between, and use it. Let a few neurons read the inputs, and let one more neuron read *their* answers.

That is a [[multi-layer perceptron|mlp]], or MLP. The same block sits in every layer of a transformer, and in many of them it holds more than half of all the numbers.

### What runs on this page

- **Everything is computed in your browser**, in plain Python with a short supplied file. No language model runs.
- **The data is made here**: four XOR cases, and 100 points on two half circles, from a fixed random seed. Your numbers should match the page.
- **One cell uses NumPy**, in Go deeper. It was not run when this page was written, and says so again there.

## Predict

Two neurons read the same inputs, and both have the weights 1 and 1. The first has the bias 0, the second −1. Each one keeps its score if it is above zero, and otherwise answers 0.

A third neuron reads their two answers, with the weights 1 and −2. Its score is its answer: no bias, and nothing is set to 0.

<predict-q id="p-xor" kind="number" answer="0" tolerance="0.001">

Both inputs are 1. What does the third neuron give?

<div slot="reveal">

**0.** The first neuron gives 1 + 1 = 2. The second gives 1 + 1 − 1 = 1. The third gives 1×2 − 2×1 = 0.

Now switch one input off. The first gives 1, the second gives 0, and the third gives 1. With both off, all three give 0. So the results are 0, 1, 1, 0: this is XOR, out of three small neurons. The numbers are from the Deep Learning textbook, chapter 6.

</div>
</predict-q>

## Play

The grey area is where the network says 1. Try this:

1. Press **Train 100 steps** once or twice. Four hidden neurons solve XOR. Look at the shape of the grey area.
2. Press **New random start** and train again, a few times. Does it always work?
3. Choose **Two moons** and **16** neurons, and train. Then switch the **activation** off and train once more.

<mlp-bench id="bench"></mlp-bench>

The player sends one of your points forward through the network, and then goes back to see what each neuron should change.

<flow-player flow="mlp-pass" input-from="#bench" title="One point forward, then the blame backwards"></flow-player>

## The idea

### A layer is a list of neurons

<catch-up id="neuron">

In this lesson: the first neuron of Predict has the weights `[1, 1]` and the bias 0. For the inputs `[1, 1]` its score is 2, and its activation keeps it.

</catch-up>

Put some neurons side by side and give all of them the same inputs. Each has its own weights, so each answers something else. Their answers form a new list. That is a **layer**: a list goes in, and a list comes out, one number per neuron.

A network feeds the list of one layer to the next. A layer between the inputs and the output is a [[hidden layer|hidden-layer]]. The examples say what the output should be. They never say what a hidden neuron should answer, so training has to find that out.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 230" role="img" aria-label="Two inputs feed three hidden neurons, every input to every neuron. The hidden neurons feed one output neuron.">
  <g class="ink"><circle cx="40" cy="70" r="14"/><circle cx="40" cy="140" r="14"/></g>
  <g class="ink"><circle cx="150" cy="40" r="14"/><circle cx="150" cy="105" r="14"/><circle cx="150" cy="170" r="14"/></g>
  <circle class="ink hl" cx="260" cy="105" r="14"/>
  <g class="ink" style="stroke-width:1.3"><path d="M55 66 L135 43"/><path d="M54 77 L136 100"/><path d="M52 81 L138 161"/><path d="M52 131 L138 49"/><path d="M54 134 L136 109"/><path d="M55 144 L135 166"/><path d="M164 45 L248 97"/><path d="M165 105 L245 105"/><path d="M164 165 L248 113"/></g>
  <text x="10" y="205" font-size="17">inputs</text><text x="118" y="205" font-size="17">hidden</text><text x="228" y="205" font-size="17">output</text>
  <text x="60" y="226" font-size="15" class="soft">each arrow is one weight</text>
</svg>
</figure>

Why does this solve XOR? The hidden layer moves the points. In Predict the four cases became new pairs:

| inputs | hidden answers | output |
|---|---|---|
| 0, 0 | 0, 0 | 0 |
| 0, 1 | 1, 0 | 1 |
| 1, 0 | 1, 0 | 1 |
| 1, 1 | 2, 1 | 0 |

The two "yes" cases have landed on the same spot. For the last neuron, one straight line is now enough.

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="Left: the four XOR cases on a square, not separable by a line. Right: after the hidden layer both yes cases sit at the point 1, 0 and a single line separates them from 0, 0 and 2, 1.">
  <text x="14" y="24" font-size="18">what the inputs say</text>
  <g class="ink"><circle cx="50" cy="140" r="7"/><circle cx="120" cy="70" r="7"/></g>
  <g style="fill:var(--ink)"><circle cx="50" cy="70" r="7"/><circle cx="120" cy="140" r="7"/></g>
  <path class="ink" d="M160 104 L208 104 M198 96 L210 104 L198 112"/>
  <text x="152" y="88" font-size="16" class="soft">hidden</text>
  <text x="240" y="24" font-size="18">what the last neuron sees</text>
  <g class="ink"><circle cx="260" cy="140" r="7"/><circle cx="400" cy="70" r="7"/></g>
  <circle cx="330" cy="140" r="8" style="fill:var(--ink)"/>
  <path class="ink hl" d="M280 147 L424 75"/>
  <text x="318" y="168" font-size="15" class="soft">both yes cases</text>
  <text x="250" y="168" font-size="15" class="soft">0, 0</text><text x="386" y="56" font-size="15" class="soft">2, 1</text>
</svg>
</figure>

### The bend is not optional

"Keep the score if it is above zero, otherwise 0" is an activation, and its name is [[ReLU|relu]]. In code it is `max(0, score)`. It is the only thing here that is not multiply-and-add. Experiment 1 takes it away.

<predict-q id="p-count" kind="number" answer="65">

A network has 2 inputs, 16 hidden neurons and 1 output neuron. Every neuron has a bias. How many numbers can training change?

<div slot="reveal">

**65.** Each hidden neuron has 2 weights and a bias: 16 × 3 = 48. The output neuron has one weight per hidden neuron and a bias: 17. This is what "number of parameters" counts in a model of any size.

</div>
</predict-q>

### Who gets the blame?

One neuron could be trained by nudging: move a number, measure the loss, move it back. With 65 numbers that takes 130 losses over all the data for a single step. Working backwards gets every slope in one pass.

Start at the end. Suppose the output score is too high. How much is hidden neuron `j` responsible? It reached the output through its weight `v[j]`, so it gets that share of the blame. If ReLU gave 0, a small change in its score would have changed nothing, so its share is 0.

<figure class="hand-note">
<svg viewBox="0 0 450 130" role="img" aria-label="Blame for a hidden neuron equals blame at the output times the weight that connects them, times one if the neuron was on, zero if it was off.">
  <text x="12" y="44" font-size="22">my blame = blame at the output</text>
  <text x="104" y="76" font-size="22">× the weight between us</text>
  <text x="104" y="108" font-size="22">× (was I on? 1 : 0)</text>
  <path class="ink hl" d="M102 116 Q190 123 286 115"/>
</svg>
</figure>

This is backpropagation for one hidden layer. [Backpropagation 1](#/l/1-neural-networks/backprop-build-micrograd-1) and [2](#/l/1-neural-networks/backprop-build-micrograd-2) build it for any formula.

## Code along

Three steps. Already loaded: `score(x, w, b)`, which is multiply-and-add with a bias, `relu`, `sigmoid`, and `XOR`, a pair of the four points and their labels. A network is a dictionary: `W` and `B` hold the weights and biases of the hidden neurons, `v` and `c` those of the output neuron.

### Step 1: a layer, and XOR by hand

<py-cell id="s1-layer" title="Step 1 · a layer" uses="small_mlp">
<script type="text/x-python" data-part="starter">
def layer(x, W, B, activation=relu):
    # One row of W and one bias per neuron. Every neuron reads the same x.
    return [____ for w, b in zip(W, B)]

W, B = [[1, 1], [1, 1]], [0, -1]       # the two hidden neurons of Predict
v, c = [1, -2], 0                      # the output neuron

points, labels = XOR
for x, wanted in zip(points, labels):
    hidden = layer(x, W, B)
    output = score(____, v, c)         # what does the last neuron read?
    print(x, "hidden", hidden, " output", output, " wanted", wanted)
</script>
<script type="text/x-python" data-part="solution">
def layer(x, W, B, activation=relu):
    # One row of W and one bias per neuron. Every neuron reads the same x.
    return [activation(score(x, w, b)) for w, b in zip(W, B)]

W, B = [[1, 1], [1, 1]], [0, -1]       # the two hidden neurons of Predict
v, c = [1, -2], 0                      # the output neuron

points, labels = XOR
for x, wanted in zip(points, labels):
    hidden = layer(x, W, B)
    output = score(hidden, v, c)       # what does the last neuron read?
    print(x, "hidden", hidden, " output", output, " wanted", wanted)
</script>
<script type="text/x-python" data-part="check">
_h = layer((0, 0), [[1, 1], [1, 1]], [0, -1])
assert list(_h) != [0, -1], "The second neuron's score is -1 and it came through unchanged. Put each score through the activation."
assert list(_h) == [0, 0], f"For the inputs 0, 0 both neurons should answer 0. Yours: {_h}."
assert len(layer((1, 2), [[1, 0], [0, 1], [1, 1]], [0, 0, 0])) == 3, "Three neurons must give three answers: one per row of W."
assert layer((1, 1), [[1, 1]], [-3], activation=float) == [-1.0], "Use the activation that was passed in, not always relu."
assert output == 0, f"For the last case the output should be 2 - 2 = 0. Yours is {output}. The last neuron reads the hidden answers, not x."
</script>
<div data-hint>One neuron is <code>activation(score(x, w, b))</code>.</div>
<div data-hint>The last neuron never sees the point. Its input is <code>hidden</code>.</div>
</py-cell>

### Step 2: the slopes, backwards

The last neuron now gets a sigmoid, which turns its score into an output between 0 and 1. The loss is the average squared miss. Fill in the hidden neuron's share. The cell checks it against nudging.

<py-cell id="s2-backward" title="Step 2 · blame flows back" uses="small_mlp">
<script type="text/x-python" data-part="starter">
def backward(net, points, labels):
    n = len(net["v"])
    g = {"W": [[0.0, 0.0] for _ in range(n)], "B": [0.0] * n, "v": [0.0] * n, "c": 0.0}
    for x, t in zip(points, labels):
        z = layer(x, net["W"], net["B"], float)                 # hidden scores, before ReLU
        h = [relu(s) for s in z]                                # hidden answers
        out = sigmoid(score(h, net["v"], net["c"]))
        blame = 2 * (out - t) * out * (1 - out) / len(points)   # slope for the output score
        g["c"] += blame
        for j in range(n):
            g["v"][j] += blame * h[j]
            mine = blame * ____ * (1 if ____ else 0)            # slope for hidden score j
            g["B"][j] += mine
            for i in range(2):
                g["W"][j][i] += mine * x[i]
    return g

net, data = new_net(hidden=3, seed=4), moons(20)                # 20 made-up points. You meet them in step 3
fast, slow = flat(backward(net, *data)), flat(nudged_slopes(net, *data))
print("backward", [round(s, 4) for s in fast[:6]])
print("nudging ", [round(s, 4) for s in slow[:6]])
print("largest difference over all", len(fast), "numbers:", f"{max(abs(a - b) for a, b in zip(fast, slow)):.0e}")
</script>
<script type="text/x-python" data-part="solution">
def backward(net, points, labels):
    n = len(net["v"])
    g = {"W": [[0.0, 0.0] for _ in range(n)], "B": [0.0] * n, "v": [0.0] * n, "c": 0.0}
    for x, t in zip(points, labels):
        z = layer(x, net["W"], net["B"], float)                 # hidden scores, before ReLU
        h = [relu(s) for s in z]                                # hidden answers
        out = sigmoid(score(h, net["v"], net["c"]))
        blame = 2 * (out - t) * out * (1 - out) / len(points)   # slope for the output score
        g["c"] += blame
        for j in range(n):
            g["v"][j] += blame * h[j]
            mine = blame * net["v"][j] * (1 if z[j] > 0 else 0) # slope for hidden score j
            g["B"][j] += mine
            for i in range(2):
                g["W"][j][i] += mine * x[i]
    return g

net, data = new_net(hidden=3, seed=4), moons(20)                # 20 made-up points. You meet them in step 3
fast, slow = flat(backward(net, *data)), flat(nudged_slopes(net, *data))
print("backward", [round(s, 4) for s in fast[:6]])
print("nudging ", [round(s, 4) for s in slow[:6]])
print("largest difference over all", len(fast), "numbers:", f"{max(abs(a - b) for a, b in zip(fast, slow)):.0e}")
</script>
<script type="text/x-python" data-part="check">
_p, _l = moons(20)                      # no point sits exactly on a bend here
for _seed in (1, 2, 3):
    _net = new_net(5, _seed)
    _a, _b = backward(_net, _p, _l), nudged_slopes(_net, _p, _l)
    assert max(abs(p - q) for p, q in zip(_a["v"], _b["v"])) < 1e-6, "The slopes of the output weights are off. Leave those lines as they were."
    _off = max(abs(p - q) for p, q in zip(_a["B"], _b["B"]))
    assert _off < 1e-6, f"The hidden biases differ from nudging by up to {_off:.4f}. The blame comes back through the weight net['v'][j], and only if the score z[j] was above 0."
    assert max(abs(p - q) for p, q in zip(flat(_a), flat(_b))) < 1e-6, "The hidden weights differ from nudging. Leave the last two lines as they were."
</script>
<div data-hint>Which number connects hidden neuron <code>j</code> to the output? It is in <code>net["v"]</code>.</div>
<div data-hint>ReLU lets a change through only where the score is above zero: <code>z[j] &gt; 0</code>.</div>
</py-cell>

The check uses other points than XOR for a reason. With biases of 0, the case (0, 0) sits exactly on the bend of every ReLU, where the slope is different on each side. There nudging and the formula disagree, and neither is a bug.

### Step 3: train it on two moons

Two half circles hook into each other, with a little noise. No straight line separates them. One training step is: find the slopes, then move every number against its slope. `step(net, slopes, rate)` does the moving. The run may take several seconds.

<py-cell id="s3-moons" title="Step 3 · the training loop" uses="small_mlp">
<script type="text/x-python" data-part="starter">
def train(net, points, labels, steps, rate, bend=True):
    for _ in range(steps):
        slopes = backward(net, points, labels, bend)
        net = ____                      # one step. The old net is not changed: keep the new one
    return net

xor_net = train(new_net(8, seed=1), *XOR, steps=1000, rate=1.0)
print("XOR outputs", [round(predict(xor_net, x), 2) for x in XOR[0]], " wanted", XOR[1])

points, labels = moons(100)
line = train(new_net(1, seed=1), points, labels, steps=300, rate=3.0, bend=False)    # no ReLU: a plain neuron
moon_net = train(new_net(16, seed=1), points, labels, steps=300, rate=3.0)
print("two moons, one straight line:", round(100 * accuracy(line, points, labels, bend=False)), "of 100 right")
print("two moons, 16 hidden neurons:", round(100 * accuracy(moon_net, points, labels)), "of 100 right")
</script>
<script type="text/x-python" data-part="solution">
def train(net, points, labels, steps, rate, bend=True):
    for _ in range(steps):
        slopes = backward(net, points, labels, bend)
        net = step(net, slopes, rate)   # one step. The old net is not changed: keep the new one
    return net

xor_net = train(new_net(8, seed=1), *XOR, steps=1000, rate=1.0)
print("XOR outputs", [round(predict(xor_net, x), 2) for x in XOR[0]], " wanted", XOR[1])

points, labels = moons(100)
line = train(new_net(1, seed=1), points, labels, steps=300, rate=3.0, bend=False)    # no ReLU: a plain neuron
moon_net = train(new_net(16, seed=1), points, labels, steps=300, rate=3.0)
print("two moons, one straight line:", round(100 * accuracy(line, points, labels, bend=False)), "of 100 right")
print("two moons, 16 hidden neurons:", round(100 * accuracy(moon_net, points, labels)), "of 100 right")
</script>
<script type="text/x-python" data-part="check">
_start = new_net(8, 1)
_one = train(_start, *XOR, steps=1, rate=1.0)
assert isinstance(_one, dict) and set(_one) == {"W", "B", "v", "c"}, "net should be a network again after each step: net = step(net, slopes, rate)."
assert flat(_one) != flat(_start), "The network did not change. Keep what step returns."
assert loss(_one, *XOR) < loss(_start, *XOR), "After one step the loss should be lower. Pass the slopes and the rate as they are: step already goes against the slope."
assert accuracy(xor_net, *XOR) == 1, "XOR should be solved after 1,000 steps from this start."
assert accuracy(moon_net, points, labels) == 1, "All 100 moon points should be right after 300 steps."
</script>
<div data-hint><code>step</code> takes the network, the slopes and the rate, and returns a new network.</div>
<div data-hint><code>net = step(net, slopes, rate)</code></div>
</py-cell>

XOR is solved: 0.02, 0.99, 0.98 and 0.01. On the moons, one straight line gets 88 of 100 right, and 16 hidden neurons get all 100. Nobody told a hidden neuron what to look for.

## Break it

<break-it id="b1">

**Experiment 1: remove the bend.** Keep the 16 hidden neurons, but let every score pass unchanged. No ReLU.

<predict-q id="b1-p" kind="choice">

How many of the 100 moon points will this network get right?

- All 100. It still has 65 numbers to learn with
- About 95. A bit worse than with ReLU
- <span data-correct>88. The same as one straight line</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · 16 neurons, no activation" uses="small_mlp">
<script type="text/x-python" data-part="starter">
points, labels = moons(100)
net = train(new_net(16, seed=1), points, labels, steps=300, rate=3.0, bend=False)
print("right:", round(100 * accuracy(net, points, labels, bend=False)), "of 100")

# Multiply the two layers out into a single neuron.
w = [sum(v * ws[i] for v, ws in zip(net["v"], net["W"])) for i in range(2)]
b = sum(v * bj for v, bj in zip(net["v"], net["B"])) + net["c"]
print("one neuron with weights", [round(k, 2) for k in w], "and bias", round(b, 2))
x = points[7]
print("network:", round(predict(net, x, bend=False), 6), "  that one neuron:", round(sigmoid(score(x, w, b)), 6))
</script>
</py-cell>

<div slot="why">

**88**, and the last lines show why. A sum of sums is a sum. Without a bend the whole network can be multiplied out into one neuron, with the weights 0.98 and −4.94 and the bias 0.83. It gives the same answer to the last printed digit. You trained 65 numbers and got a model with three.

With ReLU this cannot be done, because which neurons are on depends on the input. [Matrices](#/l/1-neural-networks/matrices) shows the same collapse for whole layers.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a tidy start.** Random starting numbers look sloppy. Start all 8 hidden neurons at the same value, 0.5, and train on XOR.

<predict-q id="b2-p" kind="number" answer="1">

After 1,000 steps, how many *different* hidden neurons are there among the 8?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · all neurons start equal" uses="small_mlp">
<script type="text/x-python" data-part="starter">
tidy = {"W": [[0.5, 0.5] for _ in range(8)], "B": [0.0] * 8, "v": [0.5] * 8, "c": 0.0}

for name, start in [("all equal", tidy), ("random   ", new_net(8, seed=1))]:
    net = train(start, *XOR, steps=1000, rate=1.0)
    different = {(*w, b) for w, b in zip(net["W"], net["B"])}
    print(name, " different neurons:", len(different), "  right:", round(4 * accuracy(net, *XOR)), "of 4")
</script>
</py-cell>

<div slot="why">

**One.** Equal neurons read the same inputs, give the same answer, get the same blame and take the same step. They stay copies for ever. You paid for 8 neurons and have one, 8 times, and it gets 3 of 4 right.

Random starts are what lets neurons become different. For runs you can repeat, keep them random and fix the seed, as `new_net(hidden, seed)` does: the same seed gives the same start. How large the random numbers should be is a separate question: see [weight initialisation](#/l/1-neural-networks/weight-initialisation).

</div>
</break-it>

## In real models

The paper that introduced the transformer describes the second half of each layer in one line:

$$\mathrm{FFN}(x) = \max(0,\ xW_1 + b_1)\,W_2 + b_2$$

Read it with your own names. `x` is the list of numbers for one token. $xW_1 + b_1$ is the scores of a hidden layer, `max(0, …)` is ReLU, and the rest is an output layer. It is your MLP, with these differences:

- **The output is a list, not one number.** In that paper, 512 numbers go in, 2,048 hidden neurons answer, and 512 numbers come out. There is no sigmoid at the end.
- **It works on one token at a time**, "applied to each position separately and identically". Mixing tokens is attention's job.
- **Nobody labels its output.** It is trained by the blame that comes back from the model's next-token loss, through all the layers above it. <claim-tag kind="documented"></claim-tag> for the formula, the sizes and the quote.

### Where the numbers are

| model | one feed-forward block | numbers in it |
|---|---|---|
| the 2017 transformer | 512 → 2,048 → 512 | 2,099,712 |
| nanoGPT's default, the size of small GPT-2 | 768 → 3,072 → 768 | 4,722,432 |
| SmolLM2-135M | 576 → 1,536 → 576, with an extra matrix | 2,654,208 |

The last column is our multiplication, from the published sizes. SmolLM2 has 30 such blocks. Together they hold 79,626,240 of the model's 134,515,008 numbers, which is 59%. A 2020 paper puts it at "two-thirds of a transformer model's parameters" in general. When someone says a model is big, most of what they mean is this block.

That paper also offers a way to read it. The weights into a hidden neuron are a *key*: they decide which text switches it on. The weights out of it are a *value*: what it adds to the token when it is on. You can see both in Predict. The second neuron switches on for "both", and it adds −2. <claim-tag kind="documented"></claim-tag> for the reading; Predict as an example of it is ours.

SmolLM2's block has a third matrix because its hidden layer is *gated*: one layer's answers multiply another's. [The feed-forward block](#/l/3-transformer/the-mlp-block) covers that form.

## Go deeper

### It can, but will it?

The textbook gives a famous result, the universal approximation theorem. In short: a network with one hidden layer can get as close as you like to almost any function you would meet, if it has enough hidden neurons. Then it adds: "We are not guaranteed, however, that the training algorithm will be able to learn that function." <claim-tag kind="documented"></claim-tag>

You can measure that gap. Two hidden neurons are enough for XOR: Predict proves it. Does training find such a setting?

<py-cell id="d1-starts" title="Harder 1 · ten random starts" uses="small_mlp">
<script type="text/x-python" data-part="starter">
def solved(hidden, starts=10):
    """How many random starts end with all four XOR cases right?"""
    count = 0
    for seed in range(1, starts + 1):
        net = train(____, *XOR, steps=1000, rate=1.0)     # a fresh network each time
        if ____:
            count += 1
    return count

for hidden in [2, 8]:
    print(hidden, "hidden neurons: solved from", solved(hidden), "of 10 starts")
</script>
<script type="text/x-python" data-part="solution">
def solved(hidden, starts=10):
    """How many random starts end with all four XOR cases right?"""
    count = 0
    for seed in range(1, starts + 1):
        net = train(new_net(hidden, seed), *XOR, steps=1000, rate=1.0)     # a fresh network each time
        if accuracy(net, *XOR) == 1:
            count += 1
    return count

for hidden in [2, 8]:
    print(hidden, "hidden neurons: solved from", solved(hidden), "of 10 starts")
</script>
<script type="text/x-python" data-part="check">
_two, _eight = solved(2), solved(8)
assert _two not in (0, 10), f"You count {_two} of 10 for two neurons. Use a different start each time, new_net(hidden, seed), and count only an accuracy of exactly 1."
assert _two == 2, f"With two neurons, 2 of these 10 starts solve all four cases. You count {_two}. An accuracy of 0.75 is not solved."
assert _eight == 10, f"With eight neurons all 10 starts should work. You count {_eight}."
</script>
<div data-hint><code>new_net(hidden, seed)</code> gives a new random start for every seed.</div>
<div data-hint>Solved means <code>accuracy(net, *XOR) == 1</code>.</div>
</py-cell>

The full script of this lesson does it for 40 starts per size, with 1,000 steps each:

| hidden neurons | 2 | 4 | 8 | 16 |
|---|---|---|---|---|
| starts that solved XOR | 6 of 40 | 21 of 40 | 37 of 40 | 40 of 40 |

With two neurons both must start in a useful place. With 16 it is enough that some do. So spare neurons buy an easier search, and not only more expressive power. This is one small task with one learning rate: take the direction from it, not the percentages.

It also means that one failed run proves little. Before you call a model too small, try other seeds.

### The block, for real

Now write the formula from the paper. Your `layer` is used twice: once with ReLU, once without.

<py-cell id="d2-ffn" title="Harder 2 · a transformer's feed-forward block" uses="small_mlp">
<script type="text/x-python" data-part="starter">
def feed_forward(tokens, W1, b1, W2, b2):
    out = []
    for x in tokens:                            # each token alone
        hidden = layer(x, W1, b1)
        out.append(layer(____, W2, b2, ____))   # the second layer has no bend. float leaves a number as it is
    return out

def count(d, hidden):
    """Numbers in one block: d in, `hidden` neurons, d out, a bias for each neuron."""
    return ____

W1, b1 = [[1, 0], [0, 1], [-1, 0], [1, 1]], [0, 0, 0, -1]        # 4 hidden neurons, each reads 2 numbers
W2, b2 = [[1, 0, -1, 0], [0, 1, 0, -2]], [0, 0]                  # 2 output neurons, each reads 4
tokens = [[1.0, 2.0], [-3.0, 0.5], [0.5, 0.5]]
print("in ", tokens)
print("out", feed_forward(tokens, W1, b1, W2, b2))
print("2017 transformer:", f"{count(512, 2048):,}", "  nanoGPT:", f"{count(768, 3072):,}")
</script>
<script type="text/x-python" data-part="solution">
def feed_forward(tokens, W1, b1, W2, b2):
    out = []
    for x in tokens:                            # each token alone
        hidden = layer(x, W1, b1)
        out.append(layer(hidden, W2, b2, float))   # the second layer has no bend. float leaves a number as it is
    return out

def count(d, hidden):
    """Numbers in one block: d in, `hidden` neurons, d out, a bias for each neuron."""
    return hidden * (d + 1) + d * (hidden + 1)

W1, b1 = [[1, 0], [0, 1], [-1, 0], [1, 1]], [0, 0, 0, -1]        # 4 hidden neurons, each reads 2 numbers
W2, b2 = [[1, 0, -1, 0], [0, 1, 0, -2]], [0, 0]                  # 2 output neurons, each reads 4
tokens = [[1.0, 2.0], [-3.0, 0.5], [0.5, 0.5]]
print("in ", tokens)
print("out", feed_forward(tokens, W1, b1, W2, b2))
print("2017 transformer:", f"{count(512, 2048):,}", "  nanoGPT:", f"{count(768, 3072):,}")
</script>
<script type="text/x-python" data-part="check">
_o = feed_forward([[1.0, 2.0], [-3.0, 0.5]], W1, b1, W2, b2)
assert _o[0] != [1.0, 0.0], "Your second layer still bends: the -2 became 0. Pass float as the activation of the second layer."
assert _o == [[1.0, -2.0], [-3.0, 0.5]], f"For these two tokens the block should give [[1.0, -2.0], [-3.0, 0.5]]. Yours: {_o}. The second layer reads the hidden answers."
assert feed_forward(tokens[::-1], W1, b1, W2, b2) == feed_forward(tokens, W1, b1, W2, b2)[::-1], "Reversing the tokens should only reverse the answers."
assert count(2, 16) != 64 and count(512, 2048) != 2 * 512 * 2048, "You counted the weights and left out the biases: one for every hidden neuron and one for every output."
assert count(512, 2048) == 2099712, f"512 in, 2,048 hidden and 512 out make 2,099,712 numbers. You count {count(512, 2048):,}."
</script>
<div data-hint>The second layer reads <code>hidden</code>, and its activation is <code>float</code>.</div>
<div data-hint>A hidden neuron has <code>d + 1</code> numbers and an output neuron has <code>hidden + 1</code>.</div>
</py-cell>

The check reverses the order of the tokens, and the answers come out reversed and otherwise the same. The block cannot know what stands next to a token. Everything a token learns about its neighbours reaches this block through attention.

### The same in NumPy, for every point at once

The loops go away when you stack the points into a grid, one point per row. `X @ W.T` is then all the hidden scores, with one row per point and one column per neuron. Our `W` holds one *row* per neuron, so it is flipped with `.T`. The formula in the paper keeps one *column* per neuron and needs no flip.

**This cell was not run when the page was written**, because that machine had no NumPy. It compares itself with the plain version, so it tells you if the two disagree.

<py-cell id="d3-numpy" title="100 points in three lines" uses="small_mlp" packages="numpy">
<script type="text/x-python" data-part="starter">
import numpy as np

points, labels = moons(100)
net = new_net(16, seed=1)
X, W, B, v = np.array(points), np.array(net["W"]), np.array(net["B"]), np.array(net["v"])

hidden = np.maximum(0, X @ W.T + B)            # (100, 2) @ (2, 16) gives (100, 16)
scores = hidden @ v + net["c"]                 # (100, 16) @ (16,) gives (100,)
outputs = 1 / (1 + np.exp(-scores))

plain = np.array([predict(net, x) for x in points])
print(hidden.shape, outputs.shape, "same as the loops:", np.allclose(outputs, plain))
</script>
</py-cell>

### Is 100 of 100 good?

It is a score on the points the network was trained on. Asked about 1,000 fresh points from the same two moons, the 16-neuron network gets 99.3% right, and the straight line 88.1%. So here it learned the shape and not the points. That is not guaranteed, and a network with more numbers than examples can simply memorise: see [overfitting and splits](#/l/1-neural-networks/overfitting-and-splits).

Karpathy's micrograd, the small library behind the backpropagation lessons, has the same experiment in its demo notebook. It uses 100 moon points, two hidden layers of 16, 337 numbers, and 100 steps. The output saved in that notebook starts at 50% and ends at 100%. <claim-tag kind="documented"></claim-tag>

### Wider or deeper

You can add neurons to a layer (*width*), or layers to the network (*depth*). A deeper layer works on what the layer below computed, as a function calls other functions. The textbook's summary: deeper networks "are often able to use far fewer units per layer and far fewer parameters", but "tend to be harder to optimize". <claim-tag kind="documented"></claim-tag>

A transformer uses both. The hidden layer is wide, 4 times the token's size in the 2017 paper, and the block is repeated in every layer. What makes a stack of 30 trainable is a pair of tricks: [residual connections and normalisation](#/l/3-transformer/residuals-and-layernorm).

People count layers differently. micrograd's README calls its network "2-layer" and says it has "two 16-node hidden layers", so the output layer is left out of the count. Others count it. Ask for the sizes, such as 2 → 16 → 16 → 1.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| A large network is only as good as a straight line | The activation is missing between two layers | Train on XOR. Without a bend it cannot pass |
| Hidden neurons are all the same | Equal starting numbers | Count the different rows of `W`, as in Experiment 2 |
| Some hidden neurons are 0 for every example | Dead ReLU neurons: no blame reaches them | For each neuron, count the points where its score is above 0 |
| It learns, but slowly or badly | A slip in the backward pass. Training often hides it | Compare with nudged slopes on a network of 3 neurons |
| XOR works from one seed and fails from another | Bad luck in a small network | More seeds, then more neurons |
| Shapes do not fit | One row per neuron here, one column per neuron there | Write the shape beside each line |

A good first test for any new network code: can it get a handful of examples completely right? XOR is four. If it cannot do that, more data will not help.

### In production

- **Try the simple model first.** On the moons a straight line gets 88%. Depending on the job, 12 points may or may not pay for a model that nobody can read. [Baseline first](#/l/1-neural-networks/baseline-first) makes that a habit.
- **Width is a price.** For the block above, twice the hidden neurons means about twice the numbers to store and to multiply for every token.
- **Save the code with the weights.** The 65 numbers mean nothing without "2 → 16 → 1, ReLU, sigmoid at the end". That is why a model file comes with a configuration file.

Where the comparison with functions stops: you write a function for a purpose, and you can test it alone. A hidden neuron's purpose, if it has one, is something you find out afterwards.

### Harder exercises

1. In Play, solve XOR and look at the edge of the grey area. How many straight pieces can one hidden neuron add? (One bend each: a ReLU changes direction only where its score is zero.)
2. Change Predict's network by hand so that it computes "both the same". (Weights −1 and 2, and the bias 1, in the last neuron: it is 1 minus XOR.)
3. Train the moons with 8 hidden neurons from the seeds 1, 2 and 3. One gets 100, two get 87. Explain it with Harder 1.

### Interview questions

**Why does a network need a nonlinear activation?**
Without it, layers of multiply-and-add collapse into a single one. Any depth then draws only a straight border. The activation makes the result depend on which neurons are on.

**What does a hidden layer do for XOR?**
It moves the points. In the textbook's solution both yes cases land on the same spot, (1, 0), and the output neuron needs one line.

**Why not start all weights at zero, or at the same value?**
Equal neurons get equal blame and stay equal, so the layer behaves like one neuron. Random starts break the tie.

**How do you know that your backward pass is right?**
A gradient check: on a tiny network, compare each slope with a nudged one. They should agree to many digits, away from the exact bend of a ReLU.

**Where is the MLP in a transformer, and how much of the model is it?**
It is the feed-forward block after attention in each layer, applied to each token alone: expand, activation, project back. In SmolLM2-135M it holds 59% of the parameters.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

How do a hidden layer and one output neuron solve XOR, when one neuron alone cannot?

<div slot="answer">

The hidden neurons turn each input pair into a new pair, and a bend (ReLU) makes that more than a sum. In the hand-made network both yes cases land on (1, 0). The output neuron can then separate them with one straight line.

</div>
</recall-q>
<recall-q id="r2">

You remove the activation, or you start all hidden neurons equal. What happens in each case, and why?

<div slot="answer">

Without the activation the layers multiply out into one neuron: 88 of 100 moon points, as with a straight line. With equal starts all hidden neurons get the same blame and stay copies, so 8 neurons work as one: 3 of 4 XOR cases.

</div>
</recall-q>
<recall-q id="r3">

Write the feed-forward block of a transformer in one line, and say what it does not see.

<div slot="answer">

`max(0, x·W1 + b1)·W2 + b2`: a hidden layer with ReLU, then a layer without. In 2017 it was 512 → 2,048 → 512. It works on one token at a time and never sees the other tokens. That is attention's job.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="karpathy-micrograd-video,karpathy-micrograd,goodfellow-deep-learning-ch6,vaswani-attention-2017,geva-ff-key-value-memories"></res-list>
