---
id: 3-transformer/residuals-and-layernorm
title: Residual connections and normalisation
build: A stack of 12 layers that learns. First it does not. Then you add one plus sign and one small function, and compare the slopes at every layer.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["vectors", "neuron", "slope-by-nudging"]
widget: residuals-and-layernorm
sources:
  - He et al., Deep Residual Learning for Image Recognition | https://arxiv.org/abs/1512.03385 | 2015-12-10
  - Ba, Kiros and Hinton, Layer Normalization | https://arxiv.org/abs/1607.06450 | 2016-07-21
  - Vaswani et al., Attention Is All You Need | https://arxiv.org/abs/1706.03762 | 2017-06-12
  - Xiong et al., On Layer Normalization in the Transformer Architecture | https://arxiv.org/abs/2002.04745 | 2020-02-12
  - Zhang and Sennrich, Root Mean Square Layer Normalization | https://arxiv.org/abs/1910.07467 | 2019-10-16
  - Radford et al., Language Models are Unsupervised Multitask Learners (GPT-2) | https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf | 2019
  - Karpathy, nanoGPT, model.py | https://github.com/karpathy/nanoGPT/blob/master/model.py | opened 2026-12-26
  - Meta, Llama 3, model.py | https://github.com/meta-llama/llama3/blob/main/llama/model.py | opened 2026-12-26
---

You can build [an attention head](#/l/3-transformer/self-attention). A GPT stacks many layers of them. If you simply put 12 layers on top of each other, two things go wrong:

- **A word forgets itself.** In [Attention](#/l/3-transformer/attention-the-idea), `cat` gave `tired` nearly all of its attention. What it collected says "described as something", and almost nothing about being a cat.
- **The first layers stop learning.** What the loss has to say never reaches them.

One plus sign repairs both. It brings a new problem, and a small function repairs that one. Together they hold every transformer in this course together.

### What runs on this page

- **Four words with invented numbers**, the same as before, and **stacks of small layers with random numbers**. The training runs are real: 24 made-up examples, a few hundred weights, plain Python. No language model runs.
- Our layers are simpler than a transformer's: one matrix, then tanh, which squeezes any number to between −1 and 1. The wiring around them is the real one.

## Predict

Training needs to know, for every number in the network: if this moves a little, how does the loss move? We call that slope the number's **blame**, as in [backpropagation](#/l/1-neural-networks/backprop-build-micrograd-1). It starts at the loss and travels back through the layers, last layer first.

<predict-q id="p-half" kind="number" answer="4096" accept="4096">

Each layer passes back half of the blame that it gets. A blame of 1 enters at the top of 12 layers. It leaves at the bottom as one part in how many?

<div slot="reveal">

**4,096.** That is 2¹², so the first layer gets 0.00024.

A weight moves in proportion to its blame. The top layer learns, and the first layer learns thousands of times more slowly: a [[vanishing gradient|vanishing-gradient]]. Hold on to that 0.00024. You will measure it in Step 4.

</div>
</predict-q>

## Play

This is a stack of real layers. The left bars show the size of the signal on its way up. The right bars show the size of the blame on its way down. Each step of a bar is a factor of 10.

1. Start with **Nothing**. Which layer gets the least blame? Then press **Add**.
2. Press **Normalise only**. The bars look healthy. Now read "output like input".
3. Set 24 layers and weight size 2. Compare **Add** with **Normalise, then add**.

<block-tower id="tower"></block-tower>

The player walks through the stack that you set up.

<flow-player flow="there-and-back" input-from="#tower" title="Up with the signal, down with the blame"></flow-player>

## The idea

### Add, do not replace

A plain layer replaces its input: `x = layer(x)`. A layer with a [[residual connection|residual-connection]] keeps the input and adds to it:

```
x = x + layer(x)
```

The layer no longer has to pass everything on. It only says what should *change*. If it has nothing to say, it answers 0, and `x` goes through untouched. The picture for engineers: a plain layer rewrites the file, a residual layer writes a patch. The comparison stops here: nobody can tell the patches apart afterwards, because they are added into the same numbers.

One rule follows. You can only add vectors of the same length. That is why every layer of a transformer takes in and gives back the same number of numbers per word.

### Why the plus saves the blame

Move `x` by a little. The output moves in two ways: directly through the plus, and through the layer. So the blame of the output comes back on two roads, and the two are added:

```
blame of x  =  blame  +  blame sent back through the layer
```

The first road multiplies by nothing. Twelve layers or a hundred, there is always a way to the bottom that shrinks nothing.

<figure class="hand-note">
<svg viewBox="0 0 440 214" role="img" aria-label="x goes through a layer and also straight past it, and both meet at a plus. The blame comes back on both roads, and the straight road does not shrink it.">
  <text x="14" y="104" font-size="22">x</text>
  <path class="ink" d="M34 98 L96 98 M86 92 L97 98 L86 104"/>
  <path class="ink" d="M102 72 L204 72 L204 124 L102 124 Z"/>
  <text x="128" y="105" font-size="21">layer</text>
  <path class="ink" d="M206 98 L252 98 M242 92 L253 98 L242 104"/>
  <circle class="ink" cx="272" cy="98" r="16"/>
  <path class="ink" d="M272 89 L272 107 M263 98 L281 98"/>
  <path class="ink" d="M290 98 L330 98 M320 92 L331 98 L320 104"/>
  <path class="ink hl" d="M50 92 C70 18 240 14 270 78 M258 70 L271 80 L276 64"/>
  <text x="112" y="28" font-size="18">the short road: × 1</text>
  <text x="338" y="104" font-size="16">x + layer(x)</text>
  <text x="14" y="164" font-size="19">up: the word stays, a change is added</text>
  <text x="14" y="194" font-size="19">down: the blame arrives twice, and is added</text>
</svg>
</figure>

<predict-q id="i-zero" kind="choice">

A layer answers 0 for every input, and its road passes no blame back. What does the layer *below* it get?

- No blame
- <span data-correct>The full blame, by the short road</span>
- Half of it

<div slot="reveal">

**The full blame.** `blame + 0`. Without the plus it would be 0, and everything below would be cut off from the loss.

</div>
</predict-q>

### The price, and the small function

Every layer adds something, so the numbers grow with depth. Larger numbers give larger slopes, and a learning rate that was fine becomes too large.

[[Layer normalisation|layer-normalisation]] sets the size back. Take one word's vector, subtract its mean, divide by its spread (the [[standard deviation|standard-deviation]]). The result has mean 0 and spread 1, whatever came in.

Where do you put it? Not on the main road, or the word would be rescaled again and again. Put it at the entrance of the layer:

```
x = x + layer(norm(x))
```

The layer reads a tidy copy. The road stays untouched. This order is called [[pre-norm]].

<figure class="hand-note">
<svg viewBox="0 0 440 178" role="img" aria-label="Crossed out: norm of x plus layer of x, a norm on the main road. Right: x plus layer of norm of x, the norm at the entrance of the layer.">
  <text x="14" y="40" font-size="22">norm( x + layer(x) )</text>
  <path class="ink no" d="M10 34 L214 27"/>
  <text x="236" y="40" font-size="17" class="soft">2017: on the road</text>
  <text x="14" y="92" font-size="22">x + layer( norm(x) )</text>
  <path class="ink hl" d="M12 101 Q110 108 212 99"/>
  <text x="236" y="92" font-size="17" class="soft">GPT-2, Llama 3</text>
  <text x="14" y="140" font-size="19">the layer reads a tidy copy</text>
  <text x="14" y="166" font-size="19">the road itself is only added to</text>
</svg>
</figure>

## Code along

Four steps, then a training run. Already loaded: `X` and `WORDS` with the four words, `show`, and from the attention lessons `matmul`, `softmax_rows` and `hide_future`.

### Step 1: keep the cat a cat

These are the scores you typed in the attention lesson. Add what each word collected to the word itself.

<py-cell id="s1-add" title="Step 1 · a word plus what it collected" uses="attention">
<script type="text/x-python" data-part="starter">
def add(a, b):
    """Two vectors of the same length, position by position."""
    return [____ for x, y in zip(a, b, strict=True)]

scores = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 4, 0, 0], [0, 0, 3, 1]]
collected = matmul(softmax_rows(hide_future(scores)), X)
show("collected", collected)
show("word + collected", [add(x, c) for x, c in zip(X, collected)])
</script>
<script type="text/x-python" data-part="solution">
def add(a, b):
    """Two vectors of the same length, position by position."""
    return [x + y for x, y in zip(a, b, strict=True)]

scores = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 4, 0, 0], [0, 0, 3, 1]]
collected = matmul(softmax_rows(hide_future(scores)), X)
show("collected", collected)
show("word + collected", [add(x, c) for x, c in zip(X, collected)])
</script>
<script type="text/x-python" data-part="check">
_a = add([1, 2], [30, 40])
assert _a != [30, 40], "You kept only the second vector. That is replacing, not adding: x + y."
assert _a == [31, 42], f"add([1, 2], [30, 40]) should be [31, 42]. You returned {_a}."
</script>
<div data-hint>One number from each vector: <code>x</code> and <code>y</code>.</div>
<div data-hint><code>x + y</code></div>
</py-cell>

`cat` collected `[0.04, 0.02, 1.93]`. After the plus it is `[2.04, 1.02, 1.93]`: a thing, alive, *and* described. A tired cat. (`zip` with `strict=True` raises an error if the lengths differ. Keep it.)

### Step 2: normalise one row

<py-cell id="s2-norm" title="Step 2 · layer normalisation" uses="residual_stack">
<script type="text/x-python" data-part="starter">
def layer_norm(row):
    """One word's numbers with mean 0 and spread 1."""
    mean = sum(row) / len(row)
    variance = ____                              # the average squared distance from the mean
    spread = math.sqrt(variance + EPS)           # EPS is 0.00001: a row of equal numbers must not divide by 0
    return [____ for v in row]

for row in ([2, 1, 0], [20, 10, 0], [5, 5, 5]):
    print(row, "->", [round(v, 2) for v in layer_norm(row)])
</script>
<script type="text/x-python" data-part="solution">
def layer_norm(row):
    """One word's numbers with mean 0 and spread 1."""
    mean = sum(row) / len(row)
    variance = sum((v - mean) ** 2 for v in row) / len(row)      # the average squared distance from the mean
    spread = math.sqrt(variance + EPS)           # EPS is 0.00001: a row of equal numbers must not divide by 0
    return [(v - mean) / spread for v in row]

for row in ([2, 1, 0], [20, 10, 0], [5, 5, 5]):
    print(row, "->", [round(v, 2) for v in layer_norm(row)])
</script>
<script type="text/x-python" data-part="check">
_o = layer_norm([10.0, 40.0])
assert abs(sum(_o)) < 1e-6, f"The mean of the result should be 0. For [10, 40] you return {[round(v, 2) for v in _o]}. Subtract the mean from each number: (v - mean) / spread, with the brackets."
assert abs(_o[1] - 1) < 1e-3, f"layer_norm([10, 40]) should be [-1, 1]: the mean is 25 and the spread 15. Yours: {[round(v, 3) for v in _o]}. Is the variance an AVERAGE of squares, divided by len(row)?"
assert abs(layer_norm([2, 1, 0])[0] - 1.2247) < 1e-3, "layer_norm([2, 1, 0]) should start with 1.22."
</script>
<div data-hint>Variance: for each <code>v</code> the square of <code>v - mean</code>. Sum them and divide by the count.</div>
<div data-hint>The last line: <code>(v - mean) / spread</code></div>
</py-cell>

`[2, 1, 0]` and `[20, 10, 0]` give the same row, `[1.22, 0, −1.22]`. The *pattern* survives, the size is gone. Notice also what the function does not see: other words, or other texts. That is the difference from the coming lesson on [batch normalisation](#/l/2-language-models/batchnorm-and-activations).

A real layer norm then multiplies each position by a trained **gain** and adds a trained **shift**, so that the model can choose another size where it wants one. They start at 1 and 0, which changes nothing.

### Step 3: one step of a block

Now put both together, for a whole text. `part` is any function that takes a table with one row per word and gives back a table of the same shape. Here it is the plain average of the first attention lesson.

<py-cell id="s3-block" title="Step 3 · x + part(norm(x))" uses="attention,residual_stack" needs="s1-add,s2-norm">
<script type="text/x-python" data-part="starter">
def pre_norm(X, part):
    """One step of a GPT block. Each row: the word itself, plus what the part says about tidy copies."""
    changes = part(____)
    return [____ for row, change in zip(X, changes, strict=True)]

def look(rows):
    """Every word collects the average of the words so far."""
    return matmul(look_back(len(rows)), rows)

show("after one step", pre_norm(X, look))
</script>
<script type="text/x-python" data-part="solution">
def pre_norm(X, part):
    """One step of a GPT block. Each row: the word itself, plus what the part says about tidy copies."""
    changes = part([layer_norm(row) for row in X])
    return [add(row, change) for row, change in zip(X, changes, strict=True)]

def look(rows):
    """Every word collects the average of the words so far."""
    return matmul(look_back(len(rows)), rows)

show("after one step", pre_norm(X, look))
</script>
<script type="text/x-python" data-part="check">
_seen = []
def _spy(rows):
    _seen.append(rows)
    return [[1.0] * len(rows[0]) for _ in rows]
_t = [[2.0, 1.0, 0.0], [30.0, 0.0, 0.0]]
_o = pre_norm(_t, _spy)
assert _seen[0] != _t, "The part got the raw rows. Give it the tidy copies: [layer_norm(row) for row in X]."
assert len(_seen[0]) == 2 and abs(_seen[0][0][0] - 1.2247) < 1e-3, "Normalise each row on its own: [layer_norm(row) for row in X]."
assert _o != [[1.0] * 3] * 2, "You return only the change. The word itself is lost. Add it: add(row, change)."
assert _o == [[3.0, 2.0, 1.0], [31.0, 1.0, 1.0]], f"With a part that always answers 1, every number should rise by exactly 1. You returned {_o}. Add to the ORIGINAL row, not to its tidy copy."
</script>
<div data-hint>The part reads a table. Build it with <code>layer_norm</code>, one row at a time.</div>
<div data-hint><code>[layer_norm(row) for row in X]</code> and <code>add(row, change)</code></div>
</py-cell>

A GPT block is this function called twice: once with attention as the part, once with [the feed-forward block](#/l/3-transformer/the-mlp-block).

### Step 4: twelve layers, up and down

Now the measurement. We send one random row through 12 layers, and a blame of size 1 back. The weights are half as large as [Xavier's rule](#/l/1-neural-networks/weight-initialisation) says: a start that is a bit too small. `layer_back` is supplied. It sends blame back through one layer. No normalisation yet, to see what the plus does alone.

<py-cell id="s4-stack" title="Step 4 · measure the blame at the first layer" uses="residual_stack" needs="s1-add">
<script type="text/x-python" data-part="starter">
def up_and_down(layers, x, blame, shortcut):
    said = []
    for W in layers:                                         # up: the signal
        h = layer(W, x)
        said.append(h)
        x = ____ if shortcut else h
    for W, h in zip(reversed(layers), reversed(said)):       # down: the blame, last layer first
        back = layer_back(W, h, blame)
        blame = ____ if shortcut else back
    return typical(x), typical(blame)                        # typical: the usual size of the numbers in a row

layers = make_layers(depth=12)
for shortcut in (False, True):
    signal, blame = up_and_down(layers, sample(), sample(seed=60), shortcut)
    print(f"shortcut {shortcut!s:5}  signal at the top {signal:.5f}   blame at the first layer {blame:.5f}")
</script>
<script type="text/x-python" data-part="solution">
def up_and_down(layers, x, blame, shortcut):
    said = []
    for W in layers:                                         # up: the signal
        h = layer(W, x)
        said.append(h)
        x = add(x, h) if shortcut else h
    for W, h in zip(reversed(layers), reversed(said)):       # down: the blame, last layer first
        back = layer_back(W, h, blame)
        blame = add(blame, back) if shortcut else back
    return typical(x), typical(blame)                        # typical: the usual size of the numbers in a row

layers = make_layers(depth=12)
for shortcut in (False, True):
    signal, blame = up_and_down(layers, sample(), sample(seed=60), shortcut)
    print(f"shortcut {shortcut!s:5}  signal at the top {signal:.5f}   blame at the first layer {blame:.5f}")
</script>
<script type="text/x-python" data-part="check">
_s, _b = up_and_down(layers, sample(), sample(seed=60), True)
assert abs(_s - 2.5463) < 0.001, f"With the shortcut the signal at the top should be 2.546. Yours is {_s:.3f}. Going up: add(x, h)."
assert _b > 0.01, f"The blame at the first layer is still only {_b:.5f}. On the way down the plus gives two roads: add(blame, back)."
assert abs(_b - 0.8474) < 0.001, f"The blame at the first layer should be 0.847. Yours is {_b:.3f}. Add what came in from above and what the layer sent back: add(blame, back)."
</script>
<div data-hint>Up: the old <code>x</code> plus what the layer said.</div>
<div data-hint>Down: <code>add(blame, back)</code>. The blame arrives by both roads.</div>
</py-cell>

There is the 0.00024 from Predict. Each of our plain layers passes back about half. With the shortcut, 0.85 arrives: about 3,500 times more. The same weights, the same input, one plus.

Look at the signal too. It grew from 1 to 2.55. That is the price.

### Now let it learn

`learn` is supplied. It trains the stack on 24 examples for 30 steps, with [gradient descent](#/l/1-neural-networks/gradient-descent). `"plain"` replaces, `"pre"` is your Step 3.

<py-cell id="s5-learn" title="Twelve layers in training" uses="residual_stack">
<script type="text/x-python" data-part="starter">
for depth, wiring in ((2, "plain"), (12, "plain"), (12, "pre")):
    losses = learn(wiring, depth=depth)
    print(f"{depth:2} layers, {wiring:5}  loss {losses[0]:.3f} -> {losses[-1]:.3f}")
</script>
</py-cell>

Two plain layers learn: 0.634 to 0.362. Twelve plain layers do **not move**: 0.702 to 0.702. A deeper network is *worse*, and not from [overfitting](#/l/1-neural-networks/overfitting-and-splits), because this is the loss on the training examples themselves. With both pieces, twelve layers reach 0.130.

## Break it

<break-it id="b1">

**Experiment 1: the plus without the normalisation.** The shortcut alone gave the first layer its blame. So who needs `layer_norm`? We start with weights of the full Xavier size this time (`size=1`).

<predict-q id="b1-p" kind="choice">

What happens to 12 layers with the plus only?

- They learn as well as with both
- They do not move
- <span data-correct>The loss explodes</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · no normalisation" uses="residual_stack">
<script type="text/x-python" data-part="starter">
for wiring in ("add", "pre"):
    losses = learn(wiring, size=1)
    print(f"{wiring:4} loss {losses[0]:.2f} -> {losses[-1]:,.3f}   highest on the way {max(losses):,.2f}")
# try: learn("add", size=1, rate=0.01)      the default rate is 0.05
</script>
</py-cell>

<div slot="why">

**From 10.49 to more than a million on the way.** Every layer adds, and nothing sets the size back. The signal arrives at the top more than three times as large as it started. Large outputs make large misses, large misses make large slopes, and a step of the usual learning rate jumps too far. The next loss is larger still.

With a learning rate of 0.01 the same stack learns: 0.183 after 30 steps. So the plus alone is not wrong, it is fragile. The right learning rate now depends on the depth and on the starting weights. With the normalisation, the same start goes from 1.96 to 0.155 at the old rate.

We ran three random starts. Without the normalisation all three went above 60,000 at a rate of 0.05. With it none went above 2.1.

Your last number for the plus alone will not match ours. An exploding run makes the smallest rounding difference huge, and computers round a little differently. On our Mac the first start ended at 671,682, and on a Linux machine at 541,719. The second start fell back to 309 on the Mac and to 1.2 on Linux. So never trust only the last loss of a run: look at the whole curve.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the normalisation without the plus.** `x = layer(norm(x))`. It resets the size at every layer, so nothing can shrink away. In our stack the first layer now gets a blame of 0.56, which is healthy.

<predict-q id="b2-p" kind="choice">

The size is right and the blame arrives. How does it learn, compared with both pieces (0.130)?

- About equally well
- <span data-correct>It learns, but clearly worse</span>
- Not at all

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · no shortcut" uses="residual_stack">
<script type="text/x-python" data-part="starter">
for wiring in ("norm", "pre"):
    losses = learn(wiring)
    _, _, out = there_and_back(make_layers(), sample(), sample(seed=60), wiring)
    print(f"{wiring:4} loss {losses[0]:.3f} -> {losses[-1]:.3f}   output like input: {likeness(sample(), out):.2f}")
</script>
</py-cell>

<div slot="why">

**0.465 against 0.130.** "Output like input" is the [[cosine similarity|cosine-similarity]] of what goes in and what comes out, before training: 1 means the same direction, about 0 means nothing in common. With the plus it is 0.66 in this stack, without it 0.30. Over 20 random stacks the averages are 0.56 and −0.03.

So a healthy size is not enough. Without the plus, every random layer stirs the word again, and after 12 of them the output says nothing about the word that came in. Training must first teach every layer to pass things on. With the plus they pass things on from the start.

The paper that made this shortcut famous met the same thing. Its plain networks *had* normalisation (batch normalisation), and the authors checked that the slopes were healthy. The deeper plain network was still worse, on the training data. They write that the difficulty is "unlikely to be caused by vanishing gradients". Three starts of a tiny network prove no law, but they point the same way.

</div>
</break-it>

## In real models

**The 2017 paper** puts the normalisation on the road: the output of each step is `LayerNorm(x + Sublayer(x))`, where a sublayer is attention or the feed-forward block. This order is called **post-norm**.

**GPT-2 moved it.** Its paper: "Layer normalization was moved to the input of each sub-block", and one more "was added after the final self-attention block". Here is the block in Karpathy's nanoGPT:

```python
def forward(self, x):
    x = x + self.attn(self.ln_1(x))
    x = x + self.mlp(self.ln_2(x))
    return x
```

That is your `pre_norm`, twice. The final one is called `ln_f`. It is there because the road itself was never normalised, and the output layer should not read numbers whose size depends on the depth.

**Llama 3 uses the same wiring with a shorter norm.** RMSNorm divides by the typical size and subtracts no mean. You build it in Go deeper.

**The road has a name.** People call the running sum the [[residual stream|residual-stream]]. Every layer reads from it and writes to it. This picture is the start of [interpretability](#/l/15-interpretability/reading-activations-with-hooks).

<figure class="hand-note">
<svg viewBox="0 0 440 190" role="img" aria-label="One long road. Attention reads a normalised copy and adds to the road, the feed-forward block does the same, this repeats, and one final norm stands before the output.">
  <path class="ink hl" d="M14 128 L418 128 M406 121 L420 128 L406 135"/>
  <text x="14" y="154" font-size="17" class="soft">the road: never normalised itself</text>
  <path class="ink" d="M46 126 L46 76 L66 76 M146 76 L160 76 L160 122 M154 113 L160 124 L166 113"/>
  <text x="70" y="64" font-size="17">norm,</text>
  <text x="70" y="84" font-size="17">attention</text>
  <path class="ink" d="M190 126 L190 76 L208 76 M298 76 L312 76 L312 122 M306 113 L312 124 L318 113"/>
  <text x="212" y="64" font-size="17">norm,</text>
  <text x="212" y="84" font-size="17">feed-fwd</text>
  <text x="336" y="84" font-size="17">… × 12,</text>
  <text x="336" y="106" font-size="17">last norm</text>
  <text x="14" y="28" font-size="20">read a copy, add a change, again</text>
  <text x="14" y="180" font-size="17" class="soft">each + is one residual connection</text>
</svg>
</figure>

**What it costs.** nanoGPT's default model has 768 numbers per token, 12 layers and 25 norms: two per layer and the final one. With a gain and a shift per number that is 25 × 2 × 768 = 38,400 weights, in a model of about 124 million. The plus costs no weights at all.

**What to do with this as an engineer**

1. In any model code, find the line with `x = x + …`. Then look at what is normalised: the copy, or `x` itself.
2. When a deep model does not learn, print the size of the signal and of the slopes *per layer*. A single number for the whole model hides the layer that is wrong. First make sure that it is not overfitting: an overfitting model has a *low* loss on its training data and a worse one on data it has not seen. Here the training loss itself stays high.
3. Never change the kind or the place of a norm in a model with loaded weights. The shapes still fit, and the numbers are wrong.

## Go deeper

### 4,096 roads

Write the slope of one layer as `s`. A plain stack multiplies twelve of them: `s₁ × s₂ × … × s₁₂`. A residual stack multiplies `(1 + s₁) × (1 + s₂) × …`. Multiply that out for two layers:

```
(1 + s₁)(1 + s₂)  =  1 + s₁ + s₂ + s₁s₂
```

Four terms, four roads: past both layers, through the first only, through the second only, through both. Twelve layers have 2¹² = 4,096 roads. The plain stack has only the last one, the longest. If all other roads fade, the term 1 is still there.

It is not a guarantee. If every `s` is +0.5, then 1.5¹² is 130, and the blame explodes. In a real layer `s` is a matrix with positive and negative numbers, which mostly cancel. In the widget, with 24 layers and weights of twice Xavier's size, the plus alone gives the first layer a blame of 60. With pre-norm it is 7.6. The shortcut cures vanishing. The normalisation holds back exploding.

### RMSNorm

The authors of RMSNorm asked which half of layer norm does the work: taking the mean away, or dividing by the size? They guessed the second, and dropped the first.

<py-cell id="d1-rms" title="Exercise · RMSNorm" uses="residual_stack">
<script type="text/x-python" data-part="starter">
def rms_norm(row, gain=None):
    """Divide by the root of the average square. No mean, no shift. gain: one trained number per position."""
    size = ____                                   # remember EPS, inside the root
    out = [v / size for v in row]
    return out if gain is None else ____

short = lambda row: [round(v, 2) for v in row]
print("rms  ", short(rms_norm([2, 1, 0])), "  layer", short(layer_norm([2, 1, 0])))
print("rms  ", short(rms_norm([12, 11, 10])), "  layer", short(layer_norm([12, 11, 10])), "  everything + 10")
print("gain ", short(rms_norm([2, 1, 0], gain=[1, 3, 1])))
</script>
<script type="text/x-python" data-part="solution">
def rms_norm(row, gain=None):
    """Divide by the root of the average square. No mean, no shift. gain: one trained number per position."""
    size = math.sqrt(sum(v * v for v in row) / len(row) + EPS)      # remember EPS, inside the root
    out = [v / size for v in row]
    return out if gain is None else [g * v for g, v in zip(gain, out, strict=True)]

short = lambda row: [round(v, 2) for v in row]
print("rms  ", short(rms_norm([2, 1, 0])), "  layer", short(layer_norm([2, 1, 0])))
print("rms  ", short(rms_norm([12, 11, 10])), "  layer", short(layer_norm([12, 11, 10])), "  everything + 10")
print("gain ", short(rms_norm([2, 1, 0], gain=[1, 3, 1])))
</script>
<script type="text/x-python" data-part="check">
_o = rms_norm([3.0, 4.0])
assert min(_o) > 0, f"RMSNorm keeps the sign. For [3, 4] you return {[round(v, 2) for v in _o]}. Do not subtract a mean."
assert abs(_o[0] - 3 / 12.5 ** 0.5) < 1e-4, f"rms_norm([3, 4]) should be [0.85, 1.13]: the average square is 12.5, its root 3.54. Yours: {[round(v, 2) for v in _o]}. Average, not sum."
assert rms_norm([0.0, 0.0]) == [0.0, 0.0], "A row of zeros should stay zero."
_g = rms_norm([3.0, 4.0], [2.0, 0.0])
assert abs(_g[0] - 2 * _o[0]) < 1e-9 and _g[1] == 0, "The gain multiplies position by position: g * v."
</script>
<div data-hint>Square, average, add <code>EPS</code>, take the root.</div>
<div data-hint><code>[g * v for g, v in zip(gain, out, strict=True)]</code></div>
</py-cell>

Add 10 to every number. Layer norm does not notice. RMSNorm gives `[1.09, 1.0, 0.91]`: the shared 10 now fills nearly everything, and the pattern is flat. That is what is lost. The paper's experiments found "comparable performance" and a running time between 7% and 64% lower on their models. Treat the time as theirs: it depends on how much of your model's time goes into norms.

Another difference is smaller than it looks. Layer norm has a gain and a shift per position, RMSNorm only a gain. nanoGPT can also drop the shift, with `bias=False`.

### Blame through a normalisation

A norm is a function like any other, so blame travels back through it. The mean and the spread depend on *all* numbers of the row, so moving one number moves every output.

Call the output `yᵢ = (xᵢ − m) / s`. If `xᵢ` moves by a little, three things happen:

1. `yᵢ` moves directly, by 1/s.
2. The mean `m` moves by 1/n, so *every* output falls by 1/(n·s).
3. The spread `s` moves by yᵢ/n, so every output `yⱼ` changes by −yⱼyᵢ/(n·s).

Multiply each change by the blame `bⱼ` of the output it hits, and add up:

$$\text{blame of } x_i = \frac{b_i - \text{mean}(b) - y_i\,\text{mean}(b \cdot y)}{s}$$

<py-cell id="d2-back" title="Exercise · back through layer norm" uses="residual_stack">
<script type="text/x-python" data-part="starter">
def norm_back(x, blame):
    """The blame of layer_norm(x), handed back to x."""
    n = len(x)
    y = layer_norm(x)
    mean = sum(x) / n
    spread = math.sqrt(sum((v - mean) ** 2 for v in x) / n + EPS)
    level = sum(blame) / n                                    # 2. the part that goes through the mean
    along = ____                                              # 3. the average of blame times output
    return [____ for b, v in zip(blame, y)]

short = lambda row: [round(v, 3) for v in row]
print("formula:", short(norm_back([2.0, 1.0, 0.0], [1.0, 0.0, 0.0])))
print("nudging:", short(nudged(layer_norm, [2.0, 1.0, 0.0], [1.0, 0.0, 0.0])))
print("an input ten times as large:", short(norm_back([20.0, 10.0, 0.0], [1.0, 0.0, 0.0])))
</script>
<script type="text/x-python" data-part="solution">
def norm_back(x, blame):
    """The blame of layer_norm(x), handed back to x."""
    n = len(x)
    y = layer_norm(x)
    mean = sum(x) / n
    spread = math.sqrt(sum((v - mean) ** 2 for v in x) / n + EPS)
    level = sum(blame) / n                                    # 2. the part that goes through the mean
    along = sum(b * v for b, v in zip(blame, y)) / n          # 3. the average of blame times output
    return [(b - level - along * v) / spread for b, v in zip(blame, y)]

short = lambda row: [round(v, 3) for v in row]
print("formula:", short(norm_back([2.0, 1.0, 0.0], [1.0, 0.0, 0.0])))
print("nudging:", short(nudged(layer_norm, [2.0, 1.0, 0.0], [1.0, 0.0, 0.0])))
print("an input ten times as large:", short(norm_back([20.0, 10.0, 0.0], [1.0, 0.0, 0.0])))
</script>
<script type="text/x-python" data-part="check">
_x, _b = [0.1, 0.5, -2.0, 1.0], [1.0, -1.0, 0.5, 2.0]
_mine, _true = norm_back(_x, _b), nudged(layer_norm, _x, _b)
assert abs(sum(_mine)) < 1e-6, "The blame of a row should add up to 0, since adding the same number to all of x changes nothing. Subtract level."
assert max(abs(p - q) for p, q in zip(_mine, _true)) < 1e-5, f"Nudging says {[round(v, 3) for v in _true]}, you say {[round(v, 3) for v in _mine]}. Each number: b - level - along * v, all of it divided by spread."
</script>
<div data-hint><code>along</code> is an average over the row: multiply blame and output pair by pair, add up, divide by <code>n</code>.</div>
<div data-hint><code>(b - level - along * v) / spread</code></div>
</py-cell>

Read the formula from the end. **The blame is divided by the size of the input.** A row ten times as large gets a tenth: 0.02 instead of 0.204. That works like a brake: large numbers move less. It also shows why a norm on the main road is different from one at the entrance of a layer. On the road, the *whole* blame is divided again at every step. At the entrance, only the part that went through the layer is.

### Before or after: the evidence

A tidy-minded colleague shortens your block:

```python
x = layer_norm(x)
x = x + layer(x)
```

Nothing complains. But the norm is back on the road: the second line adds to the tidy copy, and the original is gone. Repeat it, and the steps run `norm, add, norm, add`. After the first one, every add is followed by a norm: that is the post-norm chain. One run, 20 random stacks:

<py-cell id="d3-order" title="Before or after" uses="residual_stack">
<script type="text/x-python" data-part="starter">
for wiring in ("post", "pre"):
    like = 0
    for seed in range(1, 21):
        x = sample(seed=seed + 100)
        _, _, out = there_and_back(make_layers(size=1, seed=seed), x, sample(seed=seed + 200), wiring)
        like += likeness(x, out) / 20
    print(f"{wiring:4} output like input: {like:.2f}")
</script>
</py-cell>

With post-norm, 0.09 is left of the word that came in, with pre-norm 0.41. Each norm on the road divides everything so far by the grown size, so old contributions fade step by step. In training, our small stack learned with both orders: post-norm ended at 0.206, 0.154 and 0.264, pre-norm at 0.130, 0.134 and 0.187. That is a hint and no more.

For the real thing, read Xiong and others (2020). In a post-norm transformer the slopes near the *output* are large at the start, so training needs a **warm-up**: a [learning rate](#/l/1-neural-networks/learning-rate-schedules) that begins tiny and rises. With pre-norm the slopes are "well-behaved at initialization", and they could leave the warm-up out. Post-norm works too, and the original transformer was trained that way. It just asks for more care.

### Why the road still grows

Pre-norm does not normalise the road. With 12 layers of Xavier's size our signal ends at 2.88, and with 48 layers at 3.54. That is allowed, because every reader normalises first, and `ln_f` does it for the last one.

One effect is easy to miss: when the road is long, each new patch is small beside it. The same change of size 0.5 is half of a road of size 1, and a seventh of a road of size 3.5. GPT-2 also starts the layers' last matrices smaller, by 1/√N for N residual layers. You built that correction in [Weight initialisation](#/l/1-neural-networks/weight-initialisation~go-deeper).

### Common bugs

| Symptom | Likely cause | Check |
|---|---|---|
| Deep model does not move, a shallow one learns | The shortcut is missing | Print the blame per layer. Does it fall by a factor at each? |
| Loss explodes, sooner with more layers | No norm, or a learning rate that fits another depth | Print the signal per layer |
| "Tidied" block trains worse than before | `x = norm(x)` overwrote the road | Is the thing you add to the raw `x`? |
| Loaded weights, fluent nonsense | Wrong kind or place of norm, wrong `eps`, or `ln_f` forgotten | Compare one hidden row with the original program |
| Great training loss, useless in use | The norm took its mean over the whole text, so later words leak into earlier ones | Change the last word. No earlier row may change |
| Sizes do not match at the plus | The part changes the width | It must give back as many numbers as it got |

The leak deserves a second look. In our four words, one mean for the *whole table* turns `the` into `[−0.65, −0.65, −0.65]`. Change only the last word, and `the` becomes `[−0.47, −0.47, −0.47]`. The [mask](#/l/3-transformer/scaling-and-the-causal-mask) hid the future, and the norm let it back in. In NumPy it is the difference between `x.mean()` and `x.mean(axis=-1, keepdims=True)`.

### Harder exercises

1. In Step 4 use `make_layers(depth=12, size=3)`. Which wiring has the larger blame now, and why does the plain stack no longer vanish?
2. Change `s5-learn` to 24 plain layers and to 24 pre-norm layers. Predict first.
3. Set one matrix in the middle of the stack to zeros. What arrives at the first layer, with and without the shortcut? (Without: exactly 0. With: that layer is just skipped.)
4. A row has one number of 100 and 767 numbers near 0. What does `layer_norm` do to the 767? (The spread is about 3.6, so the 100 becomes about 27.7, and the small ones move to −0.04.)

### Interview questions

**Why do transformers need residual connections?** For the signal: a layer adds a change and does not have to pass on everything it was told. For the gradient: the plus gives it a road on which nothing multiplies it. So the first layers learn even in a deep stack.

**Layer norm or batch norm for text, and why?** Layer norm. It uses the numbers of one token only. So it does not depend on the batch or on the length of the text, and it does the same in training and in serving.

**Pre-norm against post-norm?** Post-norm is `norm(x + f(x))`, pre-norm is `x + f(norm(x))`. Pre-norm leaves the main road untouched, so training is stable without a warm-up. It needs one final norm before the output layer.

**What does RMSNorm leave out?** The mean and the shift. It divides by the root of the average square and multiplies by a gain. It is cheaper, and the paper found comparable quality.

**You add 20 layers and the training loss gets worse. Overfitting?** No, overfitting lowers the training loss. It is a problem of optimisation. I would print the signal and slope sizes per layer and check the shortcut and the norms.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

What does the plus in `x = x + layer(x)` do for the signal, and what for the blame?

<div slot="answer">

The word stays and only a change is added. The blame gets a second road on which it is multiplied by nothing, so it reaches the first layer.

</div>
</recall-q>
<recall-q id="r2">

What exactly does layer normalisation compute, and over which numbers?

<div slot="answer">

Over the numbers of one token: subtract their mean, divide by their spread. Then a trained gain and shift. It never looks at other tokens or other texts.

</div>
</recall-q>
<recall-q id="r3">

Write one step of a pre-norm block. Why does the model need one more norm at the very end?

<div slot="answer">

`x = x + part(norm(x))`. The road itself is never normalised and grows with depth, so the output layer needs a normalised copy too.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="he-resnet-2015,xiong-prenorm-2020,ba-layernorm-2016,zhang-rmsnorm-2019,karpathy-nanogpt-block"></res-list>
