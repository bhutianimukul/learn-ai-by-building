---
id: 5-training/adamw
title: AdamW
build: An optimiser used to train language models, one part at a time: a running mean, a usual size, a correction and weight decay outside the division.
minutes: 19
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["slope-by-nudging", "weights"]
widget: adamw
sources:
  - Kingma and Ba, Adam, A Method for Stochastic Optimization (abstract) | https://arxiv.org/abs/1412.6980 | 2014
  - Loshchilov and Hutter, Decoupled Weight Decay Regularization | https://arxiv.org/abs/1711.05101 | 2017
  - Brown et al., Language Models are Few-Shot Learners (GPT-3), appendix B | https://arxiv.org/abs/2005.14165 | 2020
  - PyTorch 2.16 documentation, AdamW | https://docs.pytorch.org/docs/2.16/generated/torch.optim.AdamW.html | opened 2026-12-26
  - PyTorch 2.16 documentation, Adam | https://docs.pytorch.org/docs/2.16/generated/torch.optim.Adam.html | opened 2026-12-26
  - Karpathy, nanoGPT, train.py and model.py | https://github.com/karpathy/nanoGPT/blob/master/model.py | opened 2026-12-26
---

A client that calls many servers should not use one timeout for all of them. A good client remembers how long each server usually takes and judges every answer against that. [Gradient descent](#/l/1-neural-networks/gradient-descent) has one timeout for everybody: a single learning rate for all weights. AdamW gives every weight its own memory.

### What runs on this page

- **Two weights and a valley, for real.** Every step you see is computed on this page, in plain Python.
- **No language model is trained.** Settings of large runs are quoted from papers and code. We did not run PyTorch for this lesson.

## Predict

Two weights stand at 0. The slope of the first is −100, and the slope of the second is −0.1. Plain gradient descent with a learning rate of 0.1 would move them by 10 and by 0.01.

<predict-q id="p-first" kind="choice">

Now AdamW takes its very first step, also with a rate of 0.1. How far do the two weights move?

- By 10 and 0.01, as plain gradient descent does
- By 1 and 0.1: the difference is smaller, but it is there
- <span data-correct>By 0.1 and 0.1: both the same</span>

<div slot="reveal">

**Both move by 0.1, which is the learning rate.** AdamW divides each slope by the usual size of *that weight's* slopes. At the first step, the usual size is the slope itself, so 100 ÷ 100 = 1 and 0.1 ÷ 0.1 = 1. The sign is left, and the rate decides the length.

</div>
</predict-q>

## Play

The map is a valley with two weights. From left to right it is steep, from bottom to top it is almost flat. The rings join places with the same loss. The best place is (1, 1). Below the map: how far each weight moves at every step, on a scale where each line is a hundred times the one below.

1. All parts are off, so this is plain gradient descent, close to its best rate. Which weight arrives, and which does not?
2. Raise the rate to **0.03** to hurry the slow one. What happens?
3. Go back to 0.019 and tick **divide by usual size**. Look at the two lines in the lower chart.
4. Add the **running mean**, and set the rate to **0.1**. Then try another start.

<optimiser-parts id="parts"></optimiser-parts>

The player takes one step of your run apart. You choose the step in the box above.

<flow-player flow="adamw-one-step" input-from="#parts" title="One step of your run, from slope to new weight"></flow-player>

## The idea

### One rate cannot fit two weights

Here the steep slope grows 1,000 times faster than the flat one. The steep weight allows a rate of 0.02 at most: above it, every step lands further away than it started. With 0.019 the steep weight is home after 100 steps, and the flat one has covered 17% of its way. That is the whole problem. A real network has millions of weights, and their slopes differ by large factors too.

An [[optimiser]] is the rule that turns slopes into steps. AdamW adds four small ideas to plain gradient descent.

### 1. Remember the direction

Do not use today's slope alone. Keep a running mean: 0.9 × the old mean + 0.1 × the new slope. This is called [[momentum]]. Slopes that flip from step to step cancel. Slopes that agree stay.

### 2. Divide by the usual size

Keep a second running mean, of the *squared* slopes. Its square root is the usual size of this weight's slopes. We square first, so that plus and minus do not cancel. Then:

$$\text{step} = \text{rate} \times \frac{\text{mean}}{\text{usual size}}$$

Look at the units. If all slopes of a weight become 1,000 times larger, both numbers grow 1,000 times and the step stays the same. What is left is a ratio near 1 when the slopes agree, and near 0 when they contradict each other. This is [[RMS scaling|rms-scaling]], from "root mean square".

<predict-q id="i-ratio" kind="number" answer="0.02" accept="0.02|.02" tolerance="0.0005">

A weight has a running mean of 3 and a usual size of 15. The rate is 0.1. How long is its step?

<div slot="reveal">

0.1 × 3 ÷ 15 = **0.02**. With a mean of 0.003 and a usual size of 0.015 it is also 0.02.

</div>
</predict-q>

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="Two weights. Slopes that flip, plus 10 and minus 10, have a mean near 0 and a usual size of 10: a tiny step. Slopes that agree, 0.5 each time, have a mean of 0.5 and a usual size of 0.5: a full step.">
  <text x="16" y="32" font-size="18">+10  −10  +10  −10</text>
  <text x="16" y="60" font-size="16" class="soft">mean −0.5, usual size 10</text>
  <path class="ink" d="M250 38 L268 38 M262 33 L269 38 L262 43"/>
  <text x="290" y="44" font-size="18">a tiny step</text>
  <text x="16" y="112" font-size="18">0.5  0.5  0.5  0.5</text>
  <text x="16" y="140" font-size="16" class="soft">mean 0.5, usual size 0.5</text>
  <path class="ink hl" d="M250 118 L330 118 M318 110 L332 118 L318 126"/>
  <text x="344" y="124" font-size="18">a full step</text>
  <text x="16" y="178" font-size="17">agreement sets the length, not steepness</text>
</svg>
</figure>

### 3. Correct the empty start

Both averages start at 0, and that 0 is not a measurement. After one slope of 2, the running mean is 0.1 × 2 = 0.2. So divide by the share that has been filled: 1 − 0.9 = 0.1, and 0.2 ÷ 0.1 = 2. This is the [[bias correction|bias-correction]]. It fades out by itself.

### 4. Decay outside the division

[Weight decay](#/l/1-neural-networks/regularisation-and-dropout) pulls every weight a little towards 0. If you add that pull to the slope, it gets divided by the usual size as well, and weights with steep slopes hardly feel it. The W in AdamW stands for weight decay applied on its own, after the division. The first three parts alone are called [[Adam|adam-optimiser]].

## Code along

Already loaded: `slopes(w)` and `loss_at(w)` for the valley of Play, `new_memory()` with room for two weights, and `descend(update, rate)`, which takes 100 steps from (0, 0).

### Step 1: a running mean

<py-cell id="s1-mean" title="Step 1 · what flips cancels" uses="valley">
<script type="text/x-python" data-part="starter">
def running_mean(seen, keep=0.9):
    mean = 0.0
    for g in seen:
        mean = ____                       # keep most of the old mean, add a little of g
    return mean

across = [10.0, -10.0] * 20               # jumps from one wall of the valley to the other
along = [0.5] * 40                        # always the same way
print(f"across {running_mean(across):.3f}")
print(f"along  {running_mean(along):.3f}")
</script>
<script type="text/x-python" data-part="solution">
def running_mean(seen, keep=0.9):
    mean = 0.0
    for g in seen:
        mean = keep * mean + (1 - keep) * g      # keep most of the old mean, add a little of g
    return mean

across = [10.0, -10.0] * 20               # jumps from one wall of the valley to the other
along = [0.5] * 40                        # always the same way
print(f"across {running_mean(across):.3f}")
print(f"along  {running_mean(along):.3f}")
</script>
<script type="text/x-python" data-part="check">
_a = running_mean([0.5] * 40)
assert abs(_a - 5) > 0.2, "Your mean of forty times 0.5 is about 5. The new slope must be weighted too: (1 - keep) * g. Otherwise this is a sum, not a mean."
assert abs(_a - 0.4926) < 0.001, f"Forty slopes of 0.5 should give a mean of about 0.493. Yours: {_a:.4g}. Use keep * mean + (1 - keep) * g."
assert abs(running_mean([10.0, -10.0] * 20) + 0.5185) < 0.001, "The flipping slopes should give about -0.519."
</script>
<div data-hint>Two parts that add up to 1: <code>keep</code> of the old mean, and the rest of the new slope.</div>
<div data-hint><code>keep * mean + (1 - keep) * g</code></div>
</py-cell>

The slopes were 20 times larger across than along. In the running mean, both are about 0.5.

### Step 2: the correction

<py-cell id="s2-fair" title="Step 2 · a mean that started empty" uses="valley" needs="s1-mean">
<script type="text/x-python" data-part="starter">
def fair(average, keep, t):
    """The running mean after t slopes, corrected for its start at 0."""
    return ____

for t in (1, 2, 10, 100):
    raw = running_mean([2.0] * t)
    print(f"after {t:3} slopes of 2:  raw {raw:.3f}   corrected {fair(raw, 0.9, t):.3f}")
</script>
<script type="text/x-python" data-part="solution">
def fair(average, keep, t):
    """The running mean after t slopes, corrected for its start at 0."""
    return average / (1 - keep ** t)

for t in (1, 2, 10, 100):
    raw = running_mean([2.0] * t)
    print(f"after {t:3} slopes of 2:  raw {raw:.3f}   corrected {fair(raw, 0.9, t):.3f}")
</script>
<script type="text/x-python" data-part="check">
assert abs(fair(0.2, 0.9, 1) - 2) < 1e-9, f"After one slope of 2 the raw mean is 0.2 and the corrected one 2. Yours: {fair(0.2, 0.9, 1):.4g}. Divide by the share that is filled, 1 - keep ** t."
assert abs(fair(0.38, 0.9, 2) - 2) < 1e-9, f"After two slopes of 2 the raw mean is 0.38 and should become 2. Yours: {fair(0.38, 0.9, 2):.4g}. The share after t steps is 1 - keep ** t."
</script>
<div data-hint>After t steps, <code>keep ** t</code> of the average is still the empty start.</div>
<div data-hint><code>average / (1 - keep ** t)</code></div>
</py-cell>

### Step 3: Adam

`ratios` returns one number per weight: mean ÷ usual size. The tiny `1e-8` prevents a division by 0.

<py-cell id="s3-adam" title="Step 3 · divide by the usual size" uses="valley" needs="s2-fair">
<script type="text/x-python" data-part="starter">
import math

def ratios(grads, memory):
    memory["t"] += 1
    t, out = memory["t"], []
    for i, g in enumerate(grads):
        memory["mean"][i] = 0.9 * memory["mean"][i] + 0.1 * g
        memory["square"][i] = ____                       # the same, for the square of g, with 0.999 and 0.001
        usual = ____                                     # correct memory["square"][i], then take the root
        out.append(fair(memory["mean"][i], 0.9, t) / (usual + 1e-8))
    return out

def adam(w, grads, memory, rate):
    return [x - rate * r for x, r in zip(w, ratios(grads, memory))]

print("first step:", descend(adam, 0.1)[1])
for name, rule, rate in (("plain", plain, 0.019), ("Adam ", adam, 0.1)):
    end = descend(rule, rate)[-1]
    print(f"{name} at {rate}: loss {loss_at(end):.4f} at ({end[0]:.3f}, {end[1]:.3f})")
</script>
<script type="text/x-python" data-part="solution">
import math

def ratios(grads, memory):
    memory["t"] += 1
    t, out = memory["t"], []
    for i, g in enumerate(grads):
        memory["mean"][i] = 0.9 * memory["mean"][i] + 0.1 * g
        memory["square"][i] = 0.999 * memory["square"][i] + 0.001 * g * g
        usual = math.sqrt(fair(memory["square"][i], 0.999, t))
        out.append(fair(memory["mean"][i], 0.9, t) / (usual + 1e-8))
    return out

def adam(w, grads, memory, rate):
    return [x - rate * r for x, r in zip(w, ratios(grads, memory))]

print("first step:", descend(adam, 0.1)[1])
for name, rule, rate in (("plain", plain, 0.019), ("Adam ", adam, 0.1)):
    end = descend(rule, rate)[-1]
    print(f"{name} at {rate}: loss {loss_at(end):.4f} at ({end[0]:.3f}, {end[1]:.3f})")
</script>
<script type="text/x-python" data-part="check">
_m = new_memory()
_r = ratios([-100.0, -0.1], _m)
assert abs(_m["square"][0] - 10) < 1e-6, f"After one slope of -100 the mean of squares is 0.001 * 10,000 = 10. Yours: {_m['square'][0]:.4g}. Use 0.999 * old + 0.001 * g * g."
assert abs(_r[0] + 1) < 1e-4 and abs(_r[1] + 1) < 1e-4, f"At the first step both ratios should be -1. Yours: {[round(x, 4) for x in _r]}. The usual size is math.sqrt(fair(memory['square'][i], 0.999, t)): correct with 0.999, then take the root."
_r = ratios([100.0, -0.1], _m)
assert abs(_r[0] - 0.0526) < 0.001, f"After -100 and +100 the ratio should be about 0.053. Yours: {_r[0]:.4g}."
</script>
<div data-hint>The square line is the line above it, with <code>g * g</code>, 0.999 and 0.001.</div>
<div data-hint><code>math.sqrt(fair(memory["square"][i], 0.999, t))</code></div>
</py-cell>

Plain gradient descent, close to its best rate, ends at a loss of **0.0342**. Adam ends at **0.0004**, with a rate of 0.1 that makes plain gradient descent run away to millions within 7 steps. Its two weights walk side by side, although one slope is 1,000 times the other.

### Step 4: the W

To see the decay alone, we use two *idle* weights: their slopes flip between plus and minus and teach nothing. One has slopes of ±10, the other of ±0.1. Both start at 1.

<py-cell id="s4-adamw" title="Step 4 · decay inside or outside" uses="valley" needs="s3-adam">
<script type="text/x-python" data-part="starter">
def adam_l2(w, grads, memory, rate, decay):
    grads = [g + decay * x for g, x in zip(grads, w)]            # the pull goes in with the slope
    return [x - rate * r for x, r in zip(w, ratios(grads, memory))]

def adamw(w, grads, memory, rate, decay):
    return [____ for x, r in zip(w, ratios(grads, memory))]      # Adam's step, and the pull on its own

def idle(rule):
    w, memory = [1.0, 1.0], new_memory()
    for step in range(1000):
        sign = 1 if step % 2 == 0 else -1
        w = rule(w, [10 * sign, 0.1 * sign], memory, 0.01, 0.1)
    return [round(x, 3) for x in w]

print("inside: ", idle(adam_l2))
print("outside:", idle(adamw))
</script>
<script type="text/x-python" data-part="solution">
def adam_l2(w, grads, memory, rate, decay):
    grads = [g + decay * x for g, x in zip(grads, w)]            # the pull goes in with the slope
    return [x - rate * r for x, r in zip(w, ratios(grads, memory))]

def adamw(w, grads, memory, rate, decay):
    return [x - rate * r - rate * decay * x for x, r in zip(w, ratios(grads, memory))]      # Adam's step, and the pull on its own

def idle(rule):
    w, memory = [1.0, 1.0], new_memory()
    for step in range(1000):
        sign = 1 if step % 2 == 0 else -1
        w = rule(w, [10 * sign, 0.1 * sign], memory, 0.01, 0.1)
    return [round(x, 3) for x in w]

print("inside: ", idle(adam_l2))
print("outside:", idle(adamw))
</script>
<script type="text/x-python" data-part="check">
_w = adamw([2.0, -2.0], [0.0, 0.0], new_memory(), 0.1, 0.5)
assert abs(_w[0] - 2) > 1e-9, "With slope 0 the weight did not move. The pull is missing: subtract rate * decay * x as well."
assert abs(_w[0] - 1) > 1e-9, "The pull is not multiplied by the rate. Subtract rate * decay * x."
assert abs(_w[0] - 1.9) < 1e-9 and abs(_w[1] + 1.9) < 1e-9, f"Weights 2 and -2 with slope 0, rate 0.1 and decay 0.5 should become 1.9 and -1.9. Yours: {_w}."
_w = adamw([1.0, 1.0], [3.0, -3.0], new_memory(), 0.1, 0.0)
assert abs(_w[0] - 0.9) < 1e-6, "Without decay, adamw must take the same step as adam: x - rate * r."
</script>
<div data-hint>Start from the line in <code>adam</code>: <code>x - rate * r</code>.</div>
<div data-hint><code>x - rate * r - rate * decay * x</code></div>
</py-cell>

Inside the division, the first weight keeps **0.889** and the second falls to **0.000**: same setting, opposite results. Outside, both end at **0.361**. Now the decay number means the same for every weight.

You have built AdamW. Its memory is the price: two extra numbers for every weight.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 200" role="img" aria-label="AdamW in four lines: mean, usual size, correct both, then the weight loses rate times mean over size, and rate times decay times the weight.">
  <text x="14" y="32" font-size="18">1  mean of slopes</text>
  <text x="14" y="66" font-size="18">2  root of mean square</text>
  <text x="14" y="100" font-size="18">3  correct both</text>
  <text x="14" y="134" font-size="18">4  − rate × mean / size</text>
  <text x="32" y="164" font-size="18">− rate × decay × w</text>
  <path class="ink hl" d="M30 172 Q100 178 186 171"/>
  <text x="32" y="192" font-size="15" class="soft">this line is the W</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: leave out the correction.** Both averages start too small. The mean is on top of the division and the usual size is below.

<predict-q id="b1-p" kind="choice">

How long is the first step without the correction?

- Shorter than the rate, since the mean is too small
- Exactly the rate, since the two mistakes cancel
- <span data-correct>About three times the rate</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · without the correction" uses="valley">
<script type="text/x-python" data-part="starter">
import math

for name, correct in (("with", True), ("without", False)):
    path = descend(parts_update(correct=correct), 0.1)
    print(f"{name:8} first step {path[1][0]:.3f}, steep weight goes as far as {max(a for a, b in path):.2f}")

print("ratio for steady slopes, without the correction:")
for t in (1, 2, 5, 12, 100, 1000):
    print(f"   step {t:4}: {(1 - 0.9 ** t) / math.sqrt(1 - 0.999 ** t):.2f}")
</script>
</py-cell>

<div slot="why">

The first step is **0.316** in place of 0.1. The mean is 10 times too small, since 0.1 of it is filled. The mean of squares is 1,000 times too small, but we take its root, so the usual size is only about 32 times too small. And 32 ÷ 10 = 3.16. It gets worse before it gets better: with steady slopes the ratio is 4.25 at step 2, climbs to **6.57** at step 12, and is still 1.26 after 1,000 steps.

So the steps are far too long exactly at the start, when the weights are worst and the memory is thinnest. The run overshoots to 1.68, against 1.27 with the correction.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: resume from an incomplete checkpoint.** A run crashes after step 50. You saved the weights, and nobody saved the optimiser's memory. The new process loads the weights and starts with an empty memory. The loss was 0.0012.

<predict-q id="b2-p" kind="choice">

What is the loss one step later?

- 0.0012: the weights are what matters
- About 0.01: slightly worse
- <span data-correct>About 0.45: hundreds of times worse</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · weights without memory" uses="valley" needs="s3-adam">
<script type="text/x-python" data-part="starter">
import copy

w, memory = [0.0, 0.0], new_memory()
for step in range(50):
    w = adam(w, slopes(w), memory, 0.1)
print(f"at the save:            loss {loss_at(w):.4f}")

for name, state in (("memory restored", memory), ("memory lost", new_memory())):
    state, v = copy.deepcopy(state), list(w)
    v = adam(v, slopes(v), state, 0.1)
    print(f"{name:16} +1 step loss {loss_at(v):.4f}")
</script>
</py-cell>

<div slot="why">

With its memory, the run goes on: the loss is 0.0112 after the next step, a normal wobble for this rate. Without it, the loss jumps to **0.4534**.

The weights were almost at the bottom, so today's slopes were small. The full memory knew that slopes of 100 had occurred, so it took a small step. The empty memory compares the tiny slope with itself, finds a ratio of 1, and takes a full step of 0.1. To a fresh Adam, every slope looks usual.

**A checkpoint is weights + optimiser memory + step counter.** The loss often recovers, so nobody notices the bug. Look at the loss right after every resume.

</div>
</break-it>

## In real models

<right-now checked="2026-12-26">

**Settings in the open.** <claim-tag kind="documented"></claim-tag>

| | keep, mean | keep, squares | weight decay | rate |
|---|---|---|---|---|
| PyTorch 2.16 `AdamW`, defaults | 0.9 | 0.999 | 0.01 | 0.001 |
| nanoGPT, defaults | 0.9 | 0.95 | 0.1 | 0.0006 at most |
| GPT-3, 2020 | 0.9 | 0.95 | 0.1 | scheduled |

Sources: [PyTorch](https://docs.pytorch.org/docs/2.16/generated/torch.optim.AdamW.html) · [nanoGPT](https://github.com/karpathy/nanoGPT/blob/master/train.py) · [GPT-3, appendix B](https://arxiv.org/abs/2005.14165)

</right-now>

- **The names in the documentation.** `betas` are our two "keep" numbers, `eps` is the tiny 1e-8, `lr` is the rate and `weight_decay` the decay.
- **Two language-model setups shorten the second memory.** With 0.95 in place of 0.999, the usual size rests on roughly the last 20 steps and not on the last 1,000. (The rule of thumb is 1 ÷ (1 − keep).) It follows changes faster and is noisier.
- **Not every weight decays.** nanoGPT decays "all weight tensors in matmuls + embeddings", and "all biases and layernorms don't". The code decides by shape: two dimensions or more.
- **`Adam` and `AdamW` are two classes.** In PyTorch, `Adam(weight_decay=…)` puts the pull inside the division unless you also pass `decoupled_weight_decay=True`.

**What to do with this as an engineer**

1. Start from the published settings of a similar run. Tune the rate first.
2. Save the optimiser's state with the weights, and test the resume: the loss before and after should match.
3. Count the memory. A model with 7 billion weights at 4 bytes each takes 28 GB. AdamW's two numbers per weight add **56 GB**, before the slopes and the activations.

## Go deeper

### The whole update, in symbols

Papers write g for the slope, m for the running mean, v for the mean of squares and θ for the weights. β₁ and β₂ are the two keeps, η is the rate and λ is the decay:

$$m = \beta_1 m + (1-\beta_1) g \qquad v = \beta_2 v + (1-\beta_2) g^2$$

$$\hat m = \frac{m}{1-\beta_1^t} \qquad \hat v = \frac{v}{1-\beta_2^t} \qquad \theta = \theta - \eta \frac{\hat m}{\sqrt{\hat v} + \epsilon} - \eta \lambda \theta$$

Everything happens per weight. No weight knows about another. That makes AdamW cheap: a few operations per number, and any number of machines can each update their own part.

**Where the correction comes from.** Suppose every slope is g. After one step, m = (1 − β₁)g. After two, m = (1 − β₁)g + β₁(1 − β₁)g = (1 − β₁²)g. After t steps, m = (1 − β₁ᵗ)g. Divide by the bracket and g is back. For slopes that vary, the same division makes the weights inside the average add up to 1.

**A detail of the decay.** The 2017 paper writes the decay so that it is not multiplied by the learning rate, only by the schedule. PyTorch multiplies it by the rate, as our cell does. So a `weight_decay` from a paper and one from a PyTorch script need not mean the same. When the rate falls along a schedule, PyTorch's decay falls with it.

### The step is a vote, not a measure of steepness

Look at the ratio once more. The mean is large when the slopes agree. The usual size is large when they are large, whatever their sign. So mean ÷ usual size asks: *how much do the recent slopes agree?* Steady slopes give 1. Our ±10 slopes gave 0.053.

Two consequences:

- **The learning rate has a meaning.** It is roughly the most a weight moves in one step. With 0.001, a weight of size 0.1 needs about 100 agreeing steps to double. In plain gradient descent the rate alone tells you nothing of the kind.
- **Steep is not important.** A weight with tiny but steady slopes moves at full speed. That is what saved the flat weight in Play. It also means that Adam cannot see that a weight hardly matters.

And decay competes with that vote. The pull is rate × decay × w. With a decay of 0.1 and a weight of 1, it equals a vote of 0.1. A weight that the data clearly needs wins easily. An idle weight has a vote near 0 and fades.

How fast? At nanoGPT's highest rate of 0.0006 and a decay of 0.1, an idle weight loses 0.00006 of itself per step and halves in about 11,550 steps, as you saw in [regularisation](#/l/1-neural-networks/regularisation-and-dropout).

### Exercise: the rate is also a floor

Near the bottom of a valley the true slopes go to 0, and plain gradient descent takes smaller and smaller steps by itself. Does Adam? Real slopes come from small batches, so they carry noise. Here the noise is ±10 on the steep slope and ±0.01 on the flat one.

<py-cell id="d1-floor" title="Harder 1 · a rate that stays, a rate that falls" uses="valley" needs="s3-adam">
<script type="text/x-python" data-part="starter">
import math, random

def constant(p):
    return 1.0

def cosine(p):
    """1 at the start (p = 0), 0 at the end (p = 1), along half a cosine wave."""
    return ____

def noisy_end(shape, seed, rate=0.03, steps=1000):
    rng, w, memory = random.Random(seed), [0.0, 0.0], new_memory()
    for k in range(steps):
        grads = [s + rng.gauss(0, n) for s, n in zip(slopes(w), (10, 0.01))]
        w = adam(w, grads, memory, ____)          # the rate, times the shape at this point of the run
    return loss_at(w)

for shape in (constant, cosine):
    print(f"{shape.__name__:9} mean loss of 10 runs: {sum(noisy_end(shape, s) for s in range(10)) / 10:.4f}")
</script>
<script type="text/x-python" data-part="solution">
import math, random

def constant(p):
    return 1.0

def cosine(p):
    """1 at the start (p = 0), 0 at the end (p = 1), along half a cosine wave."""
    return (1 + math.cos(math.pi * p)) / 2

def noisy_end(shape, seed, rate=0.03, steps=1000):
    rng, w, memory = random.Random(seed), [0.0, 0.0], new_memory()
    for k in range(steps):
        grads = [s + rng.gauss(0, n) for s, n in zip(slopes(w), (10, 0.01))]
        w = adam(w, grads, memory, rate * shape(k / steps))      # the rate, times the shape at this point of the run
    return loss_at(w)

for shape in (constant, cosine):
    print(f"{shape.__name__:9} mean loss of 10 runs: {sum(noisy_end(shape, s) for s in range(10)) / 10:.4f}")
</script>
<script type="text/x-python" data-part="check">
assert abs(cosine(0) - 1) < 1e-9 and abs(cosine(1)) < 1e-9, f"cosine(0) should be 1 and cosine(1) should be 0. Yours: {cosine(0):.3f} and {cosine(1):.3f}. Use (1 + math.cos(math.pi * p)) / 2."
assert abs(cosine(0.25) - 0.8536) < 0.001, "After a quarter of the run the shape should be at 0.854. A straight line would be at 0.75."
_c, _f = (sum(noisy_end(s, k) for k in range(10)) / 10 for s in (constant, cosine))
assert abs(_c - 0.0656) < 0.002, f"With the constant rate the mean loss should be 0.0656. Yours: {_c:.4f}. Pass rate * shape(k / steps)."
assert abs(_f - 0.0033) < 0.0005, f"With the falling rate it should be 0.0033. Yours: {_f:.4f}. Use the shape: rate * shape(k / steps)."
</script>
<div data-hint>The cosine goes from 1 to −1. Add 1 and halve it.</div>
<div data-hint>k counts steps, so <code>k / steps</code> is the part of the run that is done.</div>
</py-cell>

**0.0656 against 0.0033**: 20 times lower, from the falling rate alone. The averages are of ten runs each on a toy. The reason is general: Adam divides the shrinking slopes by a shrinking usual size, so its steps do not shrink by themselves. The rate is their floor. nanoGPT and GPT-3 both combine their optimiser with a falling [schedule](#/l/1-neural-networks/learning-rate-schedules).

### Exercise: the word that appears once in a hundred steps

An embedding table has one row per token. A common token gets a slope at every step. A rare one gets a slope of exactly 0 most of the time. With plain gradient descent, a weight that is seen 100 times less moves 100 times less. And with Adam?

<py-cell id="d2-rare" title="Harder 2 · a common and a rare weight" uses="valley" needs="s3-adam">
<script type="text/x-python" data-part="starter">
def travel(rule, every, steps=10_000, rate=0.001):
    """How far two weights go. The first gets a slope of -1 at every step, the second at every `every`-th step."""
    w, memory = [0.0, 0.0], new_memory()
    for k in range(steps):
        rare = ____                               # -1.0 when k is a multiple of every, else 0.0
        w = rule(w, [-1.0, rare], memory, rate)
    return w

for name, rule in (("plain", plain), ("Adam ", adam)):
    common, rare = travel(rule, 100)
    print(f"{name}: common {common:.3f}, rare {rare:.3f}, {____:.0f} times less")
</script>
<script type="text/x-python" data-part="solution">
def travel(rule, every, steps=10_000, rate=0.001):
    """How far two weights go. The first gets a slope of -1 at every step, the second at every `every`-th step."""
    w, memory = [0.0, 0.0], new_memory()
    for k in range(steps):
        rare = -1.0 if k % every == 0 else 0.0    # -1.0 when k is a multiple of every, else 0.0
        w = rule(w, [-1.0, rare], memory, rate)
    return w

for name, rule in (("plain", plain), ("Adam ", adam)):
    common, rare = travel(rule, 100)
    print(f"{name}: common {common:.3f}, rare {rare:.3f}, {common / rare:.0f} times less")
</script>
<script type="text/x-python" data-part="check">
_p, _a = travel(plain, 100), travel(adam, 100)
assert abs(_p[1] - 0.1) < 1e-6, f"With plain gradient descent the rare weight should travel 100 * 0.001 = 0.1. Yours: {_p[1]:.4g}. It gets a slope at steps 0, 100, 200 and so on."
assert abs(_a[1] - 0.967) < 0.002, f"With Adam the rare weight should travel 0.967. Yours: {_a[1]:.4g}."
assert abs(travel(plain, 1)[1] - 10) < 1e-6, "With every = 1 the second weight should behave like the first."
</script>
<div data-hint><code>k % every == 0</code> is true at every <code>every</code>-th step.</div>
<div data-hint>The second gap is a division: how many times the rare distance fits into the common one.</div>
</py-cell>

**100 times less with plain gradient descent, 10 times less with Adam.** The usual size of the rare weight is small, because it averages in all the zeros: a mean square of 1/100 has a root of 1/10. So each rare slope counts about ten times as much. The abstract of the Adam paper names this case: it calls the method appropriate for "very noisy and/or sparse gradients".

There are two traps in it. With momentum, the rare weight keeps moving for dozens of steps after its token was seen, on old news. And the decay pulls at *every* step, seen or not.

### What Adam cannot see

Our valley lies parallel to the axes: one weight is steep, the other is flat. Turn the same valley by 45 degrees. Now every step has to move both weights together, and both weights have steep slopes. A rate per weight does not help, because no single weight is the problem.

The lesson's script runs it: 100 steps, starting as far from the bottom as before.

| Adam, 100 steps | Loss, straight valley | Loss, turned valley | Way left along the flat direction |
|---|---|---|---|
| rate 0.03 | 0.0013 | 0.0498 | 99% |
| rate 0.1 | 0.0004 | 0.0461 | 95% |

Plain gradient descent does not care how the valley is turned, and gets 0.0342 at a rate of 0.019. So here Adam is *worse* than plain gradient descent. Real networks are neither perfectly straight nor all turned. This is the opening for methods that look at whole matrices of weights, such as Muon, in [Newer optimizers](#/l/5-training/newer-optimizers).

### Trade-offs

| Choice | You gain | You pay |
|---|---|---|
| AdamW and not plain gradient descent | One rate serves weights with very different slopes | Two extra numbers per weight |
| A longer second memory (0.999) | A calm usual size | A [spike](#/l/1-neural-networks/gradient-clipping) stays in it for thousands of steps |
| A shorter one (0.95) | Follows changes, forgets spikes | A noisier step length |
| More decay | Idle weights fade | Useful weights are held back too: with 0.1 our run ended at 0.978 and not at 1 |

What did the paper find? For image classifiers, Loshchilov and Hutter report a 15% relative improvement in test error with decoupled decay over the version inside the division, at Adam's default rate. They add that the result "must be verified on a wider range of tasks".

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| The loss jumps right after a resume | The optimiser's state was not saved, or not loaded | Compare the loss before and after. Print the step counter |
| Decay does almost nothing, or far too much | `Adam` with `weight_decay`, not `AdamW` | Print the class. With a fresh optimiser, set all slopes to 0 for one step: each weight must shrink by the same share |
| The loss wobbles and stops falling | A constant rate: the floor | Lower the rate by ten and watch for a drop |
| A weight frozen by setting its slope to 0 keeps shrinking | Its slope is 0, but it is still in the optimiser, so it decays | Compare the weight before and after |
| Out of memory in training, though the model loaded | The two averages, the slopes and the activations come on top | Add 8 bytes per trained weight to your estimate, then the rest |
| Normalisation layers or biases drift to 0 | Decay is applied to all parameters | List the groups with their decay |

The fourth row follows from the update: the decay never asks whether the slope is 0. Take frozen weights out of the optimiser.

### Harder exercises

1. Set the first keep to 0 in `ratios` and repeat Step 3. What does the run look like near the bottom, and what do you lose when the slopes are noisy?
2. In Experiment 2, restore the averages but reset the step counter to 0. Predict the effect of the correction first.
3. Write `adamw` with two groups, one with decay and one without. Check it with the one-step test from the bug table.

### Interview questions

**Explain AdamW in a minute.**
For each weight it keeps a running mean of the slopes and one of the squared slopes, both corrected for their start at 0. The step is rate × mean ÷ root of the mean square. So the length depends on how much the slopes agree, and not on their scale. Weight decay is subtracted separately, so it acts equally on all weights.

**What is the difference between Adam with L2 and AdamW?**
With L2 the pull is part of the slope and gets divided by the weight's usual slope size. Weights with steep slopes are hardly decayed. AdamW applies the pull outside. For plain gradient descent the two are the same.

**Why is there a bias correction, and what happens without it?**
The averages start at 0. The mean of squares fills up much more slowly than the mean, so the divisor is too small and the first steps are too long: 3.16 times the rate at step 1, up to 6.57 times at step 12 with the usual settings.

**Adam adapts the step. Why still use a schedule?**
It adapts to the scale of the slopes, not to the distance from the goal. Near the bottom its steps stay about as long as the rate allows, so the loss hovers. A falling rate lets it settle.

**How much memory does AdamW need?**
Two numbers per trained weight. At 4 bytes each, that is 8 bytes per weight: 56 GB for 7 billion. This is one reason to train fewer weights, as [LoRA](#/l/5-training/lora) does.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Two weights have slopes of 100 and 0.1. Why does AdamW move both by the same amount at its first step?

<div slot="answer">

It divides each slope by the usual size of that weight's own slopes. At step 1 the usual size is the slope itself, so both ratios are 1, and the step is the rate.

</div>
</recall-q>
<recall-q id="r2">

What does the W change, and why does it matter?

<div slot="answer">

Weight decay is applied outside the division by the usual size: − rate × decay × w. Inside, weights with steep slopes hardly decay, and weights with small slopes decay far too much.

</div>
</recall-q>
<recall-q id="r3">

What belongs in a checkpoint of an AdamW run, and what happens if you forget it?

<div slot="answer">

The weights, both running averages and the step counter. With an empty memory every slope looks usual, so the first steps are full steps even near the bottom. Our loss jumped from 0.0012 to 0.45.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="kingma-adam,loshchilov-adamw,pytorch-adamw,karpathy-nanogpt-train"></res-list>
