---
id: 2-language-models/batchnorm-and-activations
title: Activations, gradients and normalisation
build: A health check that finds the sick layer in a deep network, and batch normalisation, the layer that keeps the numbers in range while the network trains.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["neuron", "weights", "softmax"]
widget: batchnorm-and-activations
sources:
  - Ioffe and Szegedy, Batch Normalization | https://arxiv.org/abs/1502.03167 | 2015-02-11
  - Karpathy, Building makemore Part 3 | https://www.youtube.com/watch?v=P6sfmUTpUmc | 2022-10-04
  - Karpathy, notebook of makemore part 3 | https://github.com/karpathy/nn-zero-to-hero/blob/73c3fcc741f0ec104ca850b1fb0df90e7e8d4cde/lectures/makemore/makemore_part3_bn.ipynb | opened 2026-12-26
  - Ba, Kiros and Hinton, Layer Normalization | https://arxiv.org/abs/1607.06450 | 2016-07-21
  - Santurkar et al., How Does Batch Normalization Help Optimization? | https://arxiv.org/abs/1805.11604 | 2018-05-29
  - PyTorch, BatchNorm1d | https://docs.pytorch.org/docs/2.16/generated/torch.nn.BatchNorm1d.html | opened 2026-12-26
  - Touvron et al., LLaMA | https://arxiv.org/abs/2302.13971 | 2023-02-27
---

A service that is broken but answers 200 is worse than one that crashes. Neural networks fail like that. The loss is a normal-looking number, nothing throws, and three of five layers do no work. In this lesson you build the instruments that look inside. Then you build the layer that repairs what they find.

### What runs on this page

- **Plain Python, run by us.** All results in the text were printed by the cells or by the script at the end. Random numbers are seeded, so you should see the same ones.
- **One small network.** It reads three letters of a made-up name and predicts the next one: five hidden layers of 20 neurons, and 20 possible symbols. Each letter is given as four fixed random numbers. The names come from a program, not from real people.
- **Statements about large models** come from papers and documentation, with links.

## Predict

The network's starting weights are about three times too small. We train it for 60 steps. Before training the loss is 3.00, which is what guessing evenly among 20 symbols costs.

<predict-q id="p-silent" kind="choice">

What do you see after 60 steps?

- About 2.7. A poor start only costs some time
- <span data-correct>3.00, and no error anywhere</span>
- `nan`: the training crashes

<div slot="reveal">

**3.00.** The signal shrinks at every layer, so the last one sees almost nothing, whatever the input. The [[slopes shrink|vanishing-gradient]] on the way back too. No log line tells you. A second network with the same start plus the layer you build today reaches 2.73.

</div>
</predict-q>

## Play

Each row is a hidden layer. The bars are a [[histogram]] of its values for a batch of 32 examples. **Slope** is the typical size of the blame that arrives there on the way back.

1. Compare the starts **too small** and **too large** with **about right**. Where do the bars pile up?
2. Switch **normalisation** on, and go through the three starts again.
3. Choose ReLU and **too large**, normalisation off, and 60 steps of training. Read the line below.

<layer-xray id="xray"></layer-xray>

<flow-player flow="one-neuron-one-batch" input-from="#xray" title="One neuron, one batch, normalised"></flow-player>

## The idea

### Three pictures to recognise

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 210" role="img" aria-label="Three histograms. Everything at zero: collapsed. Everything at both ends: saturated. Spread out: healthy.">
  <path class="ink" d="M14 60 H92 M53 60 V14"/>
  <text x="112" y="34" font-size="18">all at 0</text>
  <text x="112" y="56" font-size="15" class="soft">collapsed: no signal</text>
  <path class="ink" d="M14 128 H92 M18 128 V84 M88 128 V84"/>
  <text x="112" y="102" font-size="18">all at the ends</text>
  <text x="112" y="124" font-size="15" class="soft">saturated: no slope</text>
  <path class="ink hl" d="M14 196 C34 194 38 158 53 158 C68 158 72 194 92 196"/>
  <text x="112" y="172" font-size="18">spread out</text>
  <text x="112" y="194" font-size="15" class="soft">healthy</text>
</svg>
</figure>

<catch-up id="neuron">

In this lesson: a hidden neuron adds up its weighted inputs to a **score** and bends it with tanh, which squeezes any number into −1 to 1. The result is its **value**, also called its activation.

</catch-up>

You know from [weight initialisation](#/l/1-neural-networks/weight-initialisation) that a wrong starting size multiplies up, layer by layer. A histogram of the values shows which way it went:

- **Collapsed.** All values sit close to 0. The next layer cannot tell the examples apart.
- **Saturated.** The values sit at −1 and 1, where tanh is flat. Its slope there is close to 0, so little blame gets through. This is [[saturation|saturated-output]]. We count a value as flat beyond 0.97, the limit Karpathy uses in his lecture.
- **Dead**, with [[ReLU|relu]]. A neuron answers 0 for every example, so its slope is 0 every time and it cannot come back by its own learning. We call it a [[dead neuron|dead-neuron]].

A good start prevents this at step 0. But then training moves all layers at once, and nobody holds the sizes in place.

### So put the size back, at every layer

The idea of [[batch normalisation|batch-normalisation]] is direct. If you want scores with mean 0 and spread 1, compute the mean and the spread, and make it so. For one neuron, over the examples of the batch:

$$\hat z = \frac{z - \text{mean}}{\sqrt{\text{variance} + \epsilon}} \qquad\quad s = \text{gain}\cdot \hat z + \text{shift}$$

The [[variance]] is the average squared distance from the mean, and its root is the [[standard deviation|standard-deviation]]. The tiny $\epsilon$, here 0.00001, prevents a division by zero. `s` then goes into tanh.

<predict-q id="p-hand" kind="number" answer="1.34" tolerance="0.02">

In a batch of four, a neuron has the scores 2, 4, 6 and 8. Their mean is 5 and their variance is 5. What does 8 become?

<div slot="reveal">

(8 − 5) / √5 = 3 / 2.236 = **1.34**. The four become −1.34, −0.45, 0.45 and 1.34.

</div>
</predict-q>

**Gain and shift** are two weights per neuron, and they are trained. They start at 1 and 0. Mean 0 and spread 1 is a good place to start, not a law: if a neuron works better with a wider spread, it can learn that.

**At serving time there is no batch.** One user sends one name. So during training the layer also keeps a running average of the means and variances it sees. After training it uses those stored numbers in place of the batch's own. The layer has two modes, and mixing them up is the classic bug. You will cause it below.

<figure class="hand-note">
<svg viewBox="0 0 440 130" role="img" aria-label="Training mode uses the mean and variance of this batch and updates the running averages. Serving mode uses the stored averages.">
  <text x="12" y="30" font-size="19">training</text>
  <text x="122" y="30" font-size="17">mean and variance of this batch</text>
  <text x="122" y="54" font-size="15" class="soft">and note them in a running average</text>
  <path class="ink hl" d="M10 38 Q46 43 84 37"/>
  <text x="12" y="98" font-size="19">serving</text>
  <text x="122" y="98" font-size="17">the stored averages, always</text>
  <text x="122" y="121" font-size="15" class="soft">same input, same answer</text>
  <path class="ink hl" d="M10 106 Q44 111 78 105"/>
</svg>
</figure>

## Code along

Loaded for you: `new_net(scale)` makes a network, where scale 1 is the Xavier size and 5/3 suits tanh. `batch(draws(77))` gives 32 examples and their answers. `forward(net, x)` returns everything it computed: `log["z"]` holds the scores and `log["h"]` the values, one table per hidden layer, one row per example.

### Step 1: a histogram

<py-cell id="s1-hist" title="Step 1 · count the values into bins" uses="norm_lab">
<script type="text/x-python" data-part="starter">
def histogram(values, bins=10):
    """Count values between -1 and 1 into equal bins."""
    counts = [0] * bins
    for v in values:
        k = int((v + 1) / 2 * bins)        # -1 lands in bin 0
        counts[____] += 1                  # and where does exactly 1.0 land?
    return counts

x, answers = batch(draws(77))
for name, scale in (("too small", 0.3), ("about right", 5 / 3), ("too large", 5)):
    log = forward(new_net(scale), x)
    for i in (0, 4):
        print(f"{name:12} layer {i + 1}", histogram(flat(log["h"][i])))
</script>
<script type="text/x-python" data-part="solution">
def histogram(values, bins=10):
    """Count values between -1 and 1 into equal bins."""
    counts = [0] * bins
    for v in values:
        k = int((v + 1) / 2 * bins)        # -1 lands in bin 0
        counts[min(k, bins - 1)] += 1      # and where does exactly 1.0 land?
    return counts

x, answers = batch(draws(77))
for name, scale in (("too small", 0.3), ("about right", 5 / 3), ("too large", 5)):
    log = forward(new_net(scale), x)
    for i in (0, 4):
        print(f"{name:12} layer {i + 1}", histogram(flat(log["h"][i])))
</script>
<script type="text/x-python" data-part="check">
try:
    _h = histogram([-1.0, -0.95, 0.05, 1.0])
except IndexError:
    raise AssertionError("A value of exactly 1.0 gives k = 10, and the last bin is number 9. Python's tanh(40) is exactly 1.0, so this happens. Use min(k, bins - 1).")
assert sum(_h) == 4, f"Four values went in and {sum(_h)} were counted. Add 1 per value."
assert _h == [2, 0, 0, 0, 0, 1, 0, 0, 0, 1], f"-1 and -0.95 belong in the first bin, 0.05 in the sixth and 1.0 in the last. You got {_h}."
</script>
<div data-hint>An IndexError? tanh of a large score is exactly 1.0, which gives <code>k = 10</code>. The last bin is number 9.</div>
<div data-hint><code>min(k, bins - 1)</code></div>
</py-cell>

Layer 5 of the network that starts too small has all 640 values in the two middle bins. The one that starts too large has most of them in the first and the last.

### Step 2: two numbers instead of a picture

You cannot look at pictures for 100 layers. Turn each one into numbers that can raise an alert. The limits 0.1 and 0.5 below are ours: choose your own by looking at a healthy run.

<py-cell id="s2-report" title="Step 2 · a verdict per layer" uses="norm_lab" needs="s1-hist">
<script type="text/x-python" data-part="starter">
def flat_share(values):
    """The share of values beyond 0.97 or -0.97, where tanh hardly has a slope."""
    return ____

def verdict(values):
    if spread(values) < 0.1:               # spread: the standard deviation
        return "collapsed"
    if ____:
        return "saturated"
    return "ok"

for name, scale in (("too small", 0.3), ("about right", 5 / 3), ("too large", 5)):
    net = new_net(scale)
    log = forward(net, x)
    blame = backward(net, log, answers)["blame"]
    for i in (0, 4):
        h = flat(log["h"][i])
        print(f"{name:12} layer {i + 1}: spread {spread(h):.2g}, flat {flat_share(h):.0%}, slope {size(flat(blame[i])):.2g}  {verdict(h)}")
</script>
<script type="text/x-python" data-part="solution">
def flat_share(values):
    """The share of values beyond 0.97 or -0.97, where tanh hardly has a slope."""
    return sum(abs(v) > 0.97 for v in values) / len(values)

def verdict(values):
    if spread(values) < 0.1:               # spread: the standard deviation
        return "collapsed"
    if flat_share(values) > 0.5:
        return "saturated"
    return "ok"

for name, scale in (("too small", 0.3), ("about right", 5 / 3), ("too large", 5)):
    net = new_net(scale)
    log = forward(net, x)
    blame = backward(net, log, answers)["blame"]
    for i in (0, 4):
        h = flat(log["h"][i])
        print(f"{name:12} layer {i + 1}: spread {spread(h):.2g}, flat {flat_share(h):.0%}, slope {size(flat(blame[i])):.2g}  {verdict(h)}")
</script>
<script type="text/x-python" data-part="check">
_f = flat_share([-0.99, 0.99, 0.5, 0.0])
assert abs(_f - 0.25) > 1e-9, "You counted only one side. tanh is flat at -1 too: use abs(v)."
assert abs(_f - 2) > 1e-9, "That is a count. Divide by len(values) to get a share."
assert abs(_f - 0.5) < 1e-9, f"Two of the four values -0.99, 0.99, 0.5, 0.0 are flat, so the share is 0.5. Yours is {_f}."
assert verdict([1.0, -1.0, 0.99, -0.99]) == "saturated", "All four values sit at the ends. That should be 'saturated': test flat_share(values) > 0.5."
assert verdict([0.6, -0.6, 0.2, -0.99]) == "ok", "Only one of four values is flat here. That layer is 'ok'."
</script>
<div data-hint>A comparison counts as 1 or 0, so <code>sum(abs(v) > 0.97 for v in values)</code> is a count.</div>
<div data-hint>The second test asks whether more than half of the values are flat.</div>
</py-cell>

| Start | Layer 1 | Layer 5 | Slope at layer 1 |
|---|---|---|---|
| Too small (0.3) | spread 0.3 | spread 0.0021, collapsed | 0.0000038 |
| About right (5/3) | 26% flat | spread 0.58, 2% flat | 0.00071 |
| Too large (5) | 72% flat, saturated | 56% flat, saturated | 0.0058 |

Layer 1 of the first network looks fine. You must look at all layers.

### Step 3: normalise

<py-cell id="s3-norm" title="Step 3 · one neuron, one batch" uses="norm_lab" needs="s1-hist,s2-report">
<script type="text/x-python" data-part="starter">
def norm_column(z, gain=1.0, shift=0.0):
    """z: the scores of ONE neuron, one per example in the batch."""
    mean = ____
    variance = ____                        # the average squared distance from the mean
    return [gain * (v - mean) / math.sqrt(variance + EPS) + shift for v in z]

print([round(v, 2) for v in norm_column([2, 4, 6, 8])])

def values_of_last_layer(net, rows):
    for layer in net["layers"][:DEPTH]:
        z = [[sum(map(mul, w, row)) for w in layer] for row in rows]
        columns = [norm_column(column) for column in zip(*z)]       # zip(*z): from rows to columns
        rows = [[math.tanh(v) for v in row] for row in zip(*columns)]
    return flat(rows)

for name, scale in (("too small", 0.3), ("about right", 5 / 3), ("too large", 5)):
    h = values_of_last_layer(new_net(scale), x)
    print(f"{name:12} layer 5: spread {spread(h):.2f}, flat {flat_share(h):.0%}  {verdict(h)}")
</script>
<script type="text/x-python" data-part="solution">
def norm_column(z, gain=1.0, shift=0.0):
    """z: the scores of ONE neuron, one per example in the batch."""
    mean = sum(z) / len(z)
    variance = sum((v - mean) ** 2 for v in z) / len(z)             # the average squared distance from the mean
    return [gain * (v - mean) / math.sqrt(variance + EPS) + shift for v in z]

print([round(v, 2) for v in norm_column([2, 4, 6, 8])])

def values_of_last_layer(net, rows):
    for layer in net["layers"][:DEPTH]:
        z = [[sum(map(mul, w, row)) for w in layer] for row in rows]
        columns = [norm_column(column) for column in zip(*z)]       # zip(*z): from rows to columns
        rows = [[math.tanh(v) for v in row] for row in zip(*columns)]
    return flat(rows)

for name, scale in (("too small", 0.3), ("about right", 5 / 3), ("too large", 5)):
    h = values_of_last_layer(new_net(scale), x)
    print(f"{name:12} layer 5: spread {spread(h):.2f}, flat {flat_share(h):.0%}  {verdict(h)}")
</script>
<script type="text/x-python" data-part="check">
_n = norm_column([2, 4, 6, 8])
assert abs(sum(_n)) < 1e-6, f"The result should have mean 0. Yours has mean {sum(_n) / 4:.3f}. Is mean the sum divided by the number of scores?"
assert abs(_n[3] - 2.006) > 0.01, "You took the root twice. variance is the average squared distance; the root comes in the line below."
assert abs(_n[3] - 0.67) > 0.01, "You did not divide the squared distances by the number of scores."
assert abs(_n[3] - 1.3416) < 0.001, f"8 should become 3 / sqrt(5) = 1.34. Yours is {_n[3]:.3f}. The variance of 2, 4, 6, 8 is 5."
assert abs(norm_column([2, 4, 6, 8], 2, 1)[3] - 3.683) < 0.001, "With gain 2 and shift 1, 8 should become 2 * 1.34 + 1."
</script>
<div data-hint><code>mean = sum(z) / len(z)</code></div>
<div data-hint>For the variance, average <code>(v - mean) ** 2</code> over the scores.</div>
</py-cell>

All three starts now give layer 5 a spread of 0.64, with 3% flat. Whatever size the weights have, dividing by the spread removes it.

### Step 4: remember for later, and train

`train` runs forward, your `remember`, backward and a step of [gradient descent](#/l/1-neural-networks/gradient-descent), 60 times. `held_loss` then scores 437 examples that were held back, in serving mode.

<py-cell id="s4-train" title="Step 4 · running averages, and the cure" uses="norm_lab" needs="s1-hist,s2-report,s3-norm">
<script type="text/x-python" data-part="starter">
def moved(old, new, momentum=0.1):
    """Move the stored number one tenth of the way to the new one."""
    return ____

def remember(net, log):                    # train() calls this after every forward pass
    for i, (means, variances) in enumerate(log["stats"]):
        net["means"][i] = [moved(old, new) for old, new in zip(net["means"][i], means)]
        net["spreads"][i] = [moved(old, new) for old, new in zip(net["spreads"][i], variances)]

print("stored 2.0, new batch says 3.0:", moved(2.0, 3.0))
for name, norm in (("bare", False), ("normalised", True)):
    net = new_net(0.3, norm=norm)          # the start that is too small
    losses = train(net, 60)
    print(f"{name:10} first loss {losses[0]:.2f}, held-back loss after 60 steps {held_loss(net):.2f}")
</script>
<script type="text/x-python" data-part="solution">
def moved(old, new, momentum=0.1):
    """Move the stored number one tenth of the way to the new one."""
    return (1 - momentum) * old + momentum * new

def remember(net, log):                    # train() calls this after every forward pass
    for i, (means, variances) in enumerate(log["stats"]):
        net["means"][i] = [moved(old, new) for old, new in zip(net["means"][i], means)]
        net["spreads"][i] = [moved(old, new) for old, new in zip(net["spreads"][i], variances)]

print("stored 2.0, new batch says 3.0:", moved(2.0, 3.0))
for name, norm in (("bare", False), ("normalised", True)):
    net = new_net(0.3, norm=norm)          # the start that is too small
    losses = train(net, 60)
    print(f"{name:10} first loss {losses[0]:.2f}, held-back loss after 60 steps {held_loss(net):.2f}")
</script>
<script type="text/x-python" data-part="check">
_m = moved(2.0, 3.0)
assert abs(_m - 2.9) > 1e-9, "You kept a tenth of the old number and took nine tenths of the new one. One batch is noisy, so the old number gets the weight 0.9."
assert abs(_m - 2.3) > 1e-9, "The old number must shrink too: (1 - momentum) * old + momentum * new. Otherwise the average grows without end."
assert abs(_m - 2.1) < 1e-9, f"A tenth of the way from 2.0 to 3.0 is 2.1. Yours is {_m}."
assert abs(moved(5.0, 5.0) - 5.0) < 1e-9, "If the batch agrees with the stored number, nothing should change."
</script>
<div data-hint>Nine tenths of the old number plus one tenth of the new one.</div>
<div data-hint><code>(1 - momentum) * old + momentum * new</code></div>
</py-cell>

The bare network ends where it began, at 3.00. The normalised one reaches 2.73 from the same weights. Those are seconds of training: neither is a good model.

## Break it

<break-it id="b1">

**Experiment 1: forget to switch modes.** A normalised network is trained and deployed, but the server leaves it in training mode. Requests arrive one at a time, so every batch has one row.

<predict-q id="b1-p" kind="choice">

437 requests come in, with 215 different inputs. How many different answers go out?

- 215: every input gets its own
- <span data-correct>1: everyone gets the same answer</span>
- None: it divides by zero and crashes

<div slot="reveal">

One. Run it, then read why.

</div>
</predict-q>

<py-cell id="b1-mode" title="Serving in training mode" uses="norm_lab">
<script type="text/x-python" data-part="starter">
net = new_net(5 / 3, norm=True)
train(net, 60)
x, answers = table_of(HELD)
for name, training in (("training mode", True), ("serving mode", False)):
    outs = [forward(net, [row], training)["out"][0] for row in x]        # one request at a time
    different = len({tuple(round(v, 6) for v in out) for out in outs})
    print(f"{name}: {different} different answers, loss {loss_of(outs, answers):.2f}")

h = SYMBOLS.index("h")
row = table_of([("..t", 0)])[0]
print("chance of h after t, training mode, with four different sets of 31 other rows:")
print([round(shares(forward(net, row + x[k:k + 31])["out"][0])[h], 3) for k in (0, 40, 80, 120)])
</script>
</py-cell>

<div slot="why">

With one row the mean *is* the score. So `z − mean` is 0 for every neuron, and the input is gone. What is left is the learned shift. The loss is 2.91 instead of 2.70: no crash, a model that seems a bit worse than in your tests. The guard against dividing by zero is what makes it silent.

The second print shows the milder form of the same bug. The same row gets 0.047, 0.034, 0.036 or 0.038, depending on who else is in the batch. In serving mode it is always 0.036. For a web service that is state leaking between requests.

In PyTorch the switch is `model.eval()`.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: a sick last layer.** The hidden layers are normalised. The last layer, which makes the 20 scores for the 20 symbols, is not. We start its weights at ten times the Xavier size.

<predict-q id="b2-p" kind="number" answer="12.4" tolerance="3">

An untrained network that guesses evenly has a loss of ln 20 = 3.00. What is the first loss of this one?

<div slot="reveal">

12.4. Four times worse than knowing nothing.

</div>
</predict-q>

<py-cell id="b2-last" title="The first loss is a health check" uses="norm_lab">
<script type="text/x-python" data-part="starter">
print("guessing evenly:", round(math.log(20), 2))
for last in (0.1, 10):
    net = new_net(5 / 3, norm=True, last=last)
    losses = train(net, 60)
    print(f"last layer {last:4}: first loss {losses[0]:5.2f}, held-back loss after 60 steps {held_loss(net):.2f}")
</script>
</py-cell>

<div slot="why">

Large random scores become extreme probabilities: the network is certain, and wrong. The first steps are spent on making it less certain. After 60 steps it is at 3.69, still worse than guessing, where the small last layer is at 2.70.

You can check this before you spend any money. For a choice among `n` options the first loss should be close to ln n, because a network that knows nothing should say so. If it is far above, look at the last layer. Normalisation inside does not protect the output.

</div>
</break-it>

## In real models

- **Batch normalisation comes from image models.** Its authors reported "the same accuracy with 14 times fewer training steps" on their image classifier. That includes other changes, such as a higher learning rate and no dropout.
- **Language models normalise too, but each token on its own.** [[Layer normalisation|layer-normalisation]] takes the mean and the spread over the neurons of one example, not over the batch. No companions, no running averages, no two modes. You build it in Go deeper, and [the transformer module](#/l/3-transformer/residuals-and-layernorm) puts it in its place.
- **LLaMA** uses a shorter form, RMSNorm: it divides by the typical size and does not subtract a mean. It normalises the *input* of each sub-layer, the two parts that make up a block.
- **If you load an older image or audio model**, check for batch normalisation first. Fine-tuning it with small batches, or serving it without `eval()`, are the two ways to break it.

<right-now checked="2026-12-26">

PyTorch 2.16 documents these defaults for `BatchNorm1d`: momentum 0.1, eps 0.00001, gain and shift trainable and starting at 1 and 0.

</right-now>

## Go deeper

### The way back through the layer

[Backpropagation](#/l/1-neural-networks/backprop-build-micrograd-1) needs the slope of the loss for each score `z`. Here is the twist: one score changes the mean and the spread, and so it changes the result of *every* row. Take one neuron with `n` rows, and call the slope that arrives at row `i` `d[i]`.

1. The gain multiplies, so `d` is multiplied by the gain.
2. Dividing by the root of the variance multiplies the slope by `1 / root`.
3. Moving `z[i]` up also moves the mean up by `1/n`, which pushes all rows down. So subtract the average of `d`.
4. Moving `z[i]` also changes the spread, by an amount proportional to its normalised value `u[i]`. So subtract `u[i]` times the average of `d × u`.

> slope for z[i] = gain / root × ( d[i] − mean(d) − u[i] × mean(d × u) )

Steps 3 and 4 say that the part of the blame which only asks for "all higher" or "all wider" is removed. Asking for it is useless: the normalisation would undo it at once. The gain and the shift get those two wishes instead: their slopes are `sum(d × u)` and `sum(d)`.

<py-cell id="d1-back" title="Harder · backward through the normalisation" uses="norm_lab">
<script type="text/x-python" data-part="setup">
def column(z, gain=1.0):
    mean = sum(z) / len(z)
    variance = sum((v - mean) ** 2 for v in z) / len(z)
    u = [(v - mean) / math.sqrt(variance + EPS) for v in z]
    return u, variance, [gain * v for v in u]
</script>
<script type="text/x-python" data-part="starter">
def back(d, u, variance, gain=1.0):
    """d: slope of the loss for each result. Returns the slope for each score z."""
    n = len(d)
    mean_d = sum(d) / n
    mean_du = ____
    return [gain / math.sqrt(variance + EPS) * (____) for di, ui in zip(d, u)]

z, d = [2.0, 4.0, 6.0, 9.0], [0.3, -0.1, 0.5, 0.2]       # made-up slopes
u, variance, out = column(z)                             # given: normalised scores, variance, results
print("yours ", [round(v, 5) for v in back(d, u, variance)])

def nudged(i, gain=1.0, e=1e-5):
    up, down = z.copy(), z.copy()
    up[i] += e
    down[i] -= e
    return sum(k * (a - b) for k, a, b in zip(d, column(up, gain)[2], column(down, gain)[2])) / (2 * e)
print("nudged", [round(nudged(i), 5) for i in range(4)])
</script>
<script type="text/x-python" data-part="solution">
def back(d, u, variance, gain=1.0):
    """d: slope of the loss for each result. Returns the slope for each score z."""
    n = len(d)
    mean_d = sum(d) / n
    mean_du = sum(di * ui for di, ui in zip(d, u)) / n
    return [gain / math.sqrt(variance + EPS) * (di - mean_d - ui * mean_du) for di, ui in zip(d, u)]

z, d = [2.0, 4.0, 6.0, 9.0], [0.3, -0.1, 0.5, 0.2]       # made-up slopes
u, variance, out = column(z)                             # given: normalised scores, variance, results
print("yours ", [round(v, 5) for v in back(d, u, variance)])

def nudged(i, gain=1.0, e=1e-5):
    up, down = z.copy(), z.copy()
    up[i] += e
    down[i] -= e
    return sum(k * (a - b) for k, a, b in zip(d, column(up, gain)[2], column(down, gain)[2])) / (2 * e)
print("nudged", [round(nudged(i), 5) for i in range(4)])
</script>
<script type="text/x-python" data-part="check">
_g, _w = back(d, u, variance), [nudged(i) for i in range(4)]
_root = math.sqrt(variance + EPS)
assert not all(abs(a - di / _root) < 1e-6 for a, di in zip(_g, d)), "You treated the mean and the variance as constants. They move with every score: subtract mean_d and ui * mean_du."
assert not all(abs(a - (di - sum(d) / 4) / _root) < 1e-6 for a, di in zip(_g, d)), "The mean is accounted for, the variance is not. Subtract ui * mean_du as well."
assert all(abs(a - b) < 1e-6 for a, b in zip(_g, _w)), f"Nudging each score gives {[round(v, 5) for v in _w]}. Yours: {[round(v, 5) for v in _g]}. mean_du is the average of d times u."
assert all(abs(a - nudged(i, 3.0)) < 1e-6 for i, a in enumerate(back(d, u, variance, 3.0))), "Right for a gain of 1, wrong for a gain of 3."
</script>
<div data-hint><code>mean_du</code> is the average of <code>di * ui</code> over the rows.</div>
<div data-hint>Inside the brackets: <code>di - mean_d - ui * mean_du</code>.</div>
</py-cell>

The four slopes add up to 0, as step 3 promises. In the lesson's library this formula agrees with nudging to about ten decimals, for every weight we tested.

### The size of the weights becomes a learning rate

Multiply all weights of a normalised layer by 10. The scores are ten times larger, the spread too, and the division cancels it: the output is the same. We measured it, and the outputs differ by less than 0.0001.

The slopes are not the same. They became 10 times *smaller* (0.0034 instead of 0.034), while the weights are 10 times larger. So one step moves the weights by a share that is 100 times smaller. The size of the weights no longer changes what the layer computes. It sets how fast the layer learns.

That explains a disappointing row. These are held-back losses after 60 steps, for three random starts each:

| tanh network | Bare | Normalised |
|---|---|---|
| Start too small (0.3) | 3.00, 3.00, 3.00 | 2.73, 2.75, 2.81 |
| About right (5/3) | 2.68, 2.54, 2.61 | 2.70, 2.61, 2.66 |
| Too large (5) | 2.73, 2.77, 2.77 | 2.74, 2.77, 2.78 |

| ReLU network | Bare | Normalised |
|---|---|---|
| Too small (0.3) | 3.00, 3.00, 3.00 | 2.40, 2.49, 2.47 |
| About right (√2) | 2.53, 2.68, 2.54 | 2.49, 2.52, 2.47 |
| Too large (5) | 3.00, 3.00, `nan` | 2.62, 2.62, 2.59 |

Read it honestly. Normalisation rescued the collapsed starts and the exploding ReLU start. It did not beat a good start of the tanh network, and it did not help the saturated one: healthy histograms, but large weights, so tiny relative steps. This is one small network with one learning rate and three starts. It is no verdict on the method.

### A dead layer, up close

The bare ReLU network that starts too large has a first loss of 90, and then 626. By the end of 60 steps the loss is 2.996, which is guessing. All 20 neurons of layers 2 to 5 answer 0 for every example of our test batch. The slopes are 0 as well, so more training changes nothing: go back to a checkpoint or start again. Common causes are a learning rate or a start that is too large. [Gradient clipping](#/l/1-neural-networks/gradient-clipping) limits the step that does the killing.

### Layer normalisation

Same formula, other direction. A batch is a table with one row per example and one column per neuron. Batch normalisation works down each column. Layer normalisation works along each row.

<figure class="hand-note">
<svg viewBox="0 0 440 170" role="img" aria-label="A table with examples as rows and neurons as columns. Batch normalisation takes one column, layer normalisation one row.">
  <path class="ink" d="M40 40 H190 M40 70 H190 M40 100 H190 M40 130 H190 M40 40 V130 M78 40 V130 M115 40 V130 M153 40 V130 M190 40 V130"/>
  <path class="ink hl" d="M82 34 H111 V136 H82 Z"/>
  <text x="50" y="26" font-size="16" class="soft">neurons →</text>
  <text x="40" y="158" font-size="16" class="soft">rows: examples</text>
  <text x="214" y="58" font-size="19">down a column:</text>
  <text x="214" y="82" font-size="19">batch norm</text>
  <text x="214" y="116" font-size="19">along a row:</text>
  <text x="214" y="140" font-size="19">layer norm</text>
</svg>
</figure>

<py-cell id="d2-layer" title="Harder · normalise each row on its own" uses="norm_lab">
<script type="text/x-python" data-part="starter">
def layer_norm(table):
    """table[example][neuron]. Every row gets mean 0 and spread 1, without looking at other rows."""
    out = []
    for row in ____:
        mean = sum(row) / len(row)
        variance = sum((v - mean) ** 2 for v in row) / len(row)
        out.append(____)
    return out

x, _ = batch(draws(77))
weights = new_net(5 / 3)["layers"][0]
z = [[sum(map(mul, w, row)) for w in weights] for row in x]
print("row 1 in a batch of 32:", [round(v, 3) for v in layer_norm(z)[0][:4]])
print("row 1 alone:           ", [round(v, 3) for v in layer_norm(z[:1])[0][:4]])
print("batch norm, row 1 alone:", [round(v, 3) for v in normalise(z[:1])[0][0][:4]])
</script>
<script type="text/x-python" data-part="solution">
def layer_norm(table):
    """table[example][neuron]. Every row gets mean 0 and spread 1, without looking at other rows."""
    out = []
    for row in table:
        mean = sum(row) / len(row)
        variance = sum((v - mean) ** 2 for v in row) / len(row)
        out.append([(v - mean) / math.sqrt(variance + EPS) for v in row])
    return out

x, _ = batch(draws(77))
weights = new_net(5 / 3)["layers"][0]
z = [[sum(map(mul, w, row)) for w in weights] for row in x]
print("row 1 in a batch of 32:", [round(v, 3) for v in layer_norm(z)[0][:4]])
print("row 1 alone:           ", [round(v, 3) for v in layer_norm(z[:1])[0][:4]])
print("batch norm, row 1 alone:", [round(v, 3) for v in normalise(z[:1])[0][0][:4]])
</script>
<script type="text/x-python" data-part="check">
_o = layer_norm([[1.0, 3.0], [10.0, 40.0], [5.0, 5.0]])
assert len(_o) == 3 and len(_o[0]) == 2, f"3 examples with 2 neurons each go in, so 3 rows of 2 must come out. You returned {len(_o)} rows of {len(_o[0])}. Go over the rows, not over zip(*table)."
assert abs(_o[0][0] + 1) < 1e-4 and abs(_o[0][1] - 1) < 1e-4, f"The row 1, 3 has mean 2 and variance 1, so it becomes -1, 1. Yours: {[round(v, 2) for v in _o[0]]}."
assert abs(_o[1][1] - 1) < 1e-4, f"The row 10, 40 has a standard deviation of 15, so it becomes -1, 1 as well. Yours: {[round(v, 2) for v in _o[1]]}. Did you divide by the variance and not by its root?"
assert _o[2] == [0.0, 0.0], "A row with two equal numbers should become 0, 0."
</script>
<div data-hint>One loop over the rows of <code>table</code>.</div>
<div data-hint>Append <code>[(v - mean) / math.sqrt(variance + EPS) for v in row]</code>.</div>
</py-cell>

| | Batch normalisation | Layer normalisation |
|---|---|---|
| Statistics over | the batch, per neuron | the neurons, per example |
| Depends on the other rows | yes, in training mode | never |
| Stored averages | yes, two per neuron | none |
| Training and serving | two modes | the same computation |
| Batch of 1 | fails in training mode | fine |
| Sequences of different lengths | statistics differ per position | fine |
| Trained gain and shift | per neuron | per neuron |

The rows on other rows, batches of 1 and sequence lengths are why language models use the right-hand column. The layer-norm paper names the same reasons: batch normalisation depends on the batch size, and "it is not obvious how to apply it to recurrent neural networks", which are [the next lesson](#/l/2-language-models/rnns-and-lstms).

### Why does it help? This is disputed

The 2015 paper said: training moves the input distribution of every layer, it called this internal covariate shift, and normalising reduces it. In 2018 Santurkar and others tested that and found that stable distributions have "little to do with the success of BatchNorm". Their explanation is that it makes the loss surface "significantly smoother", so the slopes stay true for longer steps. In an interview, give both and say which came later.

Practical side effect: since a row's result depends on random companions, training is a bit noisy. The 2015 paper found this acts against overfitting, so [dropout](#/l/1-neural-networks/regularisation-and-dropout) could be reduced or removed.

### What to log

| Instrument | Healthy | Sick | First thing to try |
|---|---|---|---|
| First loss | about ln(number of options) | far above | smaller last layer |
| Spread of the values, per layer | similar at all depths | shrinks or grows with depth | starting size, normalisation |
| Flat share (tanh, sigmoid) | a few to some tens of percent | above half | smaller start |
| Dead share (ReLU), over many batches | small | growing | lower rate, clipping |
| Slope size, per layer | same order at all depths | falls by a factor per layer | the same as for the spread |
| Step size ÷ weight size, per layer | about 0.001 | 0.0001 or 0.1 | the learning rate |

The last line is a rule of thumb from Karpathy's lecture notebook, for a long training run. In our 60 quick steps the hidden layers of the good network were at about 0.01, so we were training fast. The collapsed one was at 0.0001. Log these every few hundred steps, not every step: they cost a pass over all values.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Good in training, worse and the same answer for every request in production | Served in training mode with a batch of 1 | Send two different inputs, compare the outputs |
| The answer changes with the traffic | Training mode, with batches | Send one input in two different batches |
| Validation loss is erratic early in a run | Running averages have not settled | Validate in both modes and compare |
| Worse after fine-tuning with batches of 2 | Statistics from too few rows. Two scores always become −1 and 1: 3 and 40 do, and so do 3 and 3.1, so the size of the gap is lost | Fix: freeze the stored averages, or use larger batches. In a new model, layer normalisation |
| Evaluation in the loop damages training | `eval()` was called and `train()` never again | Log the mode with each step |
| A small mismatch between two libraries | Variance divided by n or by n − 1 | PyTorch uses n for the batch and n − 1 for the stored average |

### Harder exercises

1. Add a bias to each neuron before the normalisation, and train. Print its slope. Why is it always 0, and which number does its job?
2. Train with batches in which all rows start with the same letter. Compare the loss in training mode and in serving mode.
3. Replace `normalise` by your `layer_norm` in a copy of the library, with its backward pass. Is the collapsed start rescued as well?

### Interview questions

**The loss does not go down. What do you look at before changing anything?**
The first loss against ln n, then per layer the spread, the flat or dead share and the slope size. They separate "no signal", "no slope" and "wrong learning rate". Changing the learning rate first can hide all three.

**What does batch normalisation do in training and in serving?**
In training: per neuron, subtract the batch mean, divide by the batch's standard deviation, then apply a trained gain and shift, and update running averages. In serving: the same formula with the stored averages, so the answer depends on the input alone.

**Why do transformers not use it?**
Layer normalisation needs no batch: it works for any length and any batch size, and it is the same in training and in serving. With batch normalisation, tokens from other people's texts would enter the statistics.

**A model does well offline and poorly behind the API. Batch normalisation is in it. Your first test?**
Two different inputs, one at a time. Equal answers mean that it runs in training mode.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Name the three sick histograms and what each one does to learning.

<div slot="answer">

Collapsed: all values near 0, so no signal reaches the next layer. Saturated: values at the flat ends, so little slope comes back. Dead (ReLU): 0 for every example, so slope 0 and no way back.

</div>
</recall-q>
<recall-q id="r2">

Write down batch normalisation for one neuron, and say what is different at serving time.

<div slot="answer">

(z − batch mean) / √(batch variance + ε), then × gain + shift. When serving, the mean and variance are the running averages stored during training.

</div>
</recall-q>
<recall-q id="r3">

What should the first loss of a classifier with n options be, and what does a much higher one tell you?

<div slot="answer">

About ln n: 3.00 for 20 options. Much higher means that the untrained network is certain and wrong, so the last layer's weights are too large.

</div>
</recall-q>
</recall-set>

Next: [RNNs and LSTMs](#/l/2-language-models/rnns-and-lstms), where the same layer is applied again and again, once per letter.

## Resources

<res-list ids="karpathy-makemore-3-video,ioffe-batchnorm-2015,ba-layernorm-2016,santurkar-batchnorm-2018,pytorch-batchnorm1d"></res-list>
