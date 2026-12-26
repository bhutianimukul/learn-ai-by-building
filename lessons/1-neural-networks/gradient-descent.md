---
id: 1-neural-networks/gradient-descent
title: Gradient descent
build: The loop that trains every neural network. You write the update rule for two weights, try a learning rate that is too small, right and too large, and then train on small shuffled batches.
minutes: 20
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["weights", "training-vs-inference"]
widget: gradient-descent
sources:
  - Goodfellow, Bengio and Courville, Deep Learning, chapter 8 | https://www.deeplearningbook.org/contents/optimization.html | 2016
  - PyTorch documentation, SGD | https://docs.pytorch.org/docs/2.16/generated/torch.optim.SGD.html | opened 2026-12-26
  - Karpathy, nanoGPT, train.py | https://github.com/karpathy/nanoGPT/blob/master/train.py | opened 2026-12-26
  - DeepSeek-AI, DeepSeek-V3 Technical Report | https://arxiv.org/abs/2412.19437 | 2024-12-27
  - Ben Allal et al., SmolLM2 | https://arxiv.org/abs/2502.02737 | 2025-02-04
  - McCandlish et al., An Empirical Model of Large-Batch Training | https://arxiv.org/abs/1812.06162 | 2018-12-14
  - Goyal et al., Accurate, Large Minibatch SGD | https://arxiv.org/abs/1706.02677 | 2017-06-08
---

A [loss](#/l/1-neural-networks/loss-functions) says how wrong a model is. A [slope](#/l/1-neural-networks/derivatives-by-nudging) says which way one weight should move. This lesson is the loop that joins them: measure the slopes, take a small step against them, repeat. A model with two weights and a model with billions are trained by that same loop. What makes it work or fail is two settings: how far you step, and how many examples you look at before each step.

### What runs on this page

- **Made-up reply times**: how long a reply took, in seconds, for how much text it held, in hundreds of tokens. Three replies you can check by hand, and 64 with noise.
- **Plain Python.** The model is `seconds = w * hundreds + b`. The weight `w` is the time per hundred tokens and `b` is the fixed start-up time.
- **No neural network is trained here.** Where a real one behaves differently, the text says so.

## Predict

The learning rate says how far each step goes. On this lesson's three replies, a rate of 0.1 takes the loss from 27.7 to 0.33 in a single step.

<predict-q id="p-double" kind="choice">

You are in a hurry and double the rate to 0.2. What is the loss after 20 steps?

- Lower than with 0.1, since every step goes further
- About the same, both arrive
- <span data-correct>Far higher than the 27.7 it started from</span>

<div slot="reveal">

**About 75,000.** Each step jumps over the lowest point and lands higher up on the other side. The slope there is steeper, so the next jump is longer.

There is no warning. The code is right, the direction of every step is right, and only the length is wrong. You will find the edge between the two, and Go deeper computes it.

</div>
</predict-q>

## Play

A map of the loss for the 64 replies. Across is `w`, up is `b`. Each ring joins points of equal loss, and the cross marks the lowest. Three things to try:

1. Batch **64**, rate 0.05. Take single steps. The first few cross the valley. What do the next twenty do?
2. Keep batch 64 and set the rate to 0.155. Take ten steps.
3. Batch **1**, rate 0.05. Take many steps. Does the path ever stand still?

<descent-bench id="db"></descent-bench>

The player takes the next step from where you are, slowly. It stops twice to ask you something.

<flow-player flow="one-batch-step" input-from="#db" title="One step, from examples to new weights"></flow-player>

## The idea

### The update rule

<catch-up id="weights">

In this lesson: the model has two, `w` and `b`. They start at 0, and training moves them.

</catch-up>

Suppose the slope of the loss for `w` is −22.7. It is negative, so raising `w` lowers the loss. You want to go against the sign, and a little further when the slope is steep. That is the whole rule:

```python
w = w - rate * slope_w
b = b - rate * slope_b
```

The list of all slopes, one per weight, is the [[gradient]]. Moving against it, step after step, is [[gradient descent|gradient-descent]]. `rate` is the [[learning rate|learning-rate]].

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 220" role="img" aria-label="A valley seen from the side. Small steps creep down. Steps that are too long jump from wall to wall and climb.">
  <path class="ink" d="M20 30 C60 190 220 190 270 30"/>
  <path class="ink hl" d="M44 92 L62 118 L82 136 L106 146 L132 150"/>
  <path class="ink no" d="M112 146 L200 128 L74 124 L240 90 L46 80 L262 48"/>
  <text x="16" y="186" font-size="17">small: creeps down</text>
  <text x="16" y="210" font-size="17">too long: climbs the walls</text>
</svg>
</figure>

<predict-q id="i-step" kind="number" answer="2.27" tolerance="0.01">

`w` is 0, its slope is −22.7 and the rate is 0.1. What is the new `w`?

<div slot="reveal">

0 − 0.1 × (−22.7) = **2.27**. Two minus signs make a plus: the slope was negative, so `w` goes up.

</div>
</predict-q>

### Three learning rates

| Rate | What the loss does |
|---|---|
| Too small | Falls, but slowly. It looks healthy and wastes your time |
| Right | Falls fast, then flattens near its lowest value |
| Too large | Swings, grows, and ends in `inf` or `nan` |

The rate is not learned. You choose it, by trying a few on short runs. The *Deep Learning* book says that choosing it "is more of an art than a science".

### You do not need all the data for one step

<catch-up id="training-vs-inference">

In this lesson: the exercise there averaged over a batch. Here you see why the size of that batch matters.

</catch-up>

An exact slope needs every example. With trillions of tokens, that is one step for one reading of all of them. So take a small random sample, a [[mini-batch]], measure the slope on it, and step at once. The slope is a little wrong, but it points roughly the right way, like a poll of 1,000 voters.

Training on random mini-batches is called [[stochastic gradient descent|sgd]], or SGD. "Stochastic" means random. One pass over all examples is an [[epoch]].

<figure class="hand-note">
<svg viewBox="0 0 440 150" role="img" aria-label="Sixty-four replies read once. As one batch they give one step. As eight batches of eight they give eight steps.">
  <text x="12" y="34" font-size="20">64 replies, read once</text>
  <path class="ink" d="M14 52 L206 52 L206 78 L14 78 Z"/>
  <text x="222" y="72" font-size="19">1 exact step</text>
  <path class="ink hl" d="M14 98 L206 98 L206 124 L14 124 Z M38 98 L38 124 M62 98 L62 124 M86 98 L86 124 M110 98 L110 124 M134 98 L134 124 M158 98 L158 124 M182 98 L182 124"/>
  <text x="222" y="118" font-size="19">8 rough steps</text>
  <text x="222" y="142" font-size="16" class="soft">same reading, same bill</text>
</svg>
</figure>

## Code along

Replace each `____` and press **Run**. `THREE` is `[(1, 3), (2, 5), (3, 7)]`: 100 tokens took 3 seconds, and so on. The exact answer is `w = 2`, `b = 1`.

### Step 1: two slopes

`miss` is the guess minus the truth. Each example votes `2 * miss * x` for the slope of `w`, because `w` is multiplied by `x` on its way to the guess. For `b` there is no `x` in between. The slope is the average vote.

<py-cell id="s1-slopes" title="Step 1 · the gradient of two weights" uses="downhill">
<script type="text/x-python" data-part="starter">
def slopes(w, b, data):
    total_w = total_b = 0
    for x, y in data:
        miss = w * x + b - y
        total_w += 2 * miss * x
        total_b += ____                          # b is not multiplied by anything
    return total_w / len(data), ____             # the average vote for each weight

print("loss at w = 0, b = 0:", round(loss(0, 0, THREE), 2))
print("slopes there:", slopes(0, 0, THREE))
print("slopes at the answer:", slopes(2, 1, THREE))
</script>
<script type="text/x-python" data-part="solution">
def slopes(w, b, data):
    total_w = total_b = 0
    for x, y in data:
        miss = w * x + b - y
        total_w += 2 * miss * x
        total_b += 2 * miss                      # b is not multiplied by anything
    return total_w / len(data), total_b / len(data)

print("loss at w = 0, b = 0:", round(loss(0, 0, THREE), 2))
print("slopes there:", slopes(0, 0, THREE))
print("slopes at the answer:", slopes(2, 1, THREE))
</script>
<script type="text/x-python" data-part="check">
_h = 1e-5
for _w, _b, _d in [(0, 0, THREE), (1.5, -2, THREE), (1, 1, CALLS)]:
    _got = slopes(_w, _b, _d)
    _nudged = (loss(_w, _b + _h, _d) - loss(_w, _b - _h, _d)) / (2 * _h)
    assert abs(_got[1] - _nudged) < 1e-4, f"At w = {_w}, b = {_b}, nudging b gives a slope of {_nudged:.4f}, and yours is {_got[1]:.4f}. Each example adds 2 * miss, and the total is divided by len(data)."
    assert abs(_got[0] - (loss(_w + _h, _b, _d) - loss(_w - _h, _b, _d)) / (2 * _h)) < 1e-4, "Keep the lines for w as they were."
</script>
<div data-hint>The vote for <code>w</code> is <code>2 * miss * x</code>. For <code>b</code>, leave out the <code>x</code>.</div>
<div data-hint>The second result is <code>total_b / len(data)</code>.</div>
</py-cell>

At zero both slopes are negative, so both weights must rise. At the answer both are 0: flat ground, nothing left to do. In a network nobody writes these formulas. [Backpropagation](#/l/1-neural-networks/backprop-build-micrograd-2) computes them.

### Step 2: the loop

<py-cell id="s2-loop" title="Step 2 · step, and repeat" uses="downhill" needs="s1-slopes">
<script type="text/x-python" data-part="starter">
def step(w, b, batch, rate):
    slope_w, slope_b = slopes(w, b, batch)
    return ____, ____                            # both weights move against their slope

def train(data, rate, steps):
    w = b = 0
    for _ in range(steps):
        w, b = step(w, b, data, rate)
    return w, b

for n in (0, 1, 2, 20):
    w, b = train(THREE, 0.1, n)
    print(f"after {n:>2} steps: w = {w:.3f}  b = {b:.3f}  loss = {loss(w, b, THREE):.5f}")
</script>
<script type="text/x-python" data-part="solution">
def step(w, b, batch, rate):
    slope_w, slope_b = slopes(w, b, batch)
    return w - rate * slope_w, b - rate * slope_b

def train(data, rate, steps):
    w = b = 0
    for _ in range(steps):
        w, b = step(w, b, data, rate)
    return w, b

for n in (0, 1, 2, 20):
    w, b = train(THREE, 0.1, n)
    print(f"after {n:>2} steps: w = {w:.3f}  b = {b:.3f}  loss = {loss(w, b, THREE):.5f}")
</script>
<script type="text/x-python" data-part="check">
_w, _b = step(0, 0, THREE, 0.1)
assert _w > 0, f"w moved to {_w:.3f}, away from the answer. The slope is negative and w should rise: subtract, w - rate * slope_w."
assert abs(_w - 2.26667) < 1e-4 and abs(_b - 1) < 1e-4, f"One step from 0, 0 at rate 0.1 should give w = 2.267 and b = 1.000. You got {_w:.3f} and {_b:.3f}. Multiply each slope by the rate, and use slope_b for b."
</script>
<div data-hint><code>w - rate * slope_w</code>, and the same for <code>b</code>.</div>
</py-cell>

One step does most of the work. Then it creeps: after 20 steps `b` is 0.938 and still not 1. Go deeper shows why, and removes it.

### Step 3: read the rate from the loss

You never see the map of a real model. You see the loss. Write the test that turns two losses into a verdict.

<py-cell id="s3-rates" title="Step 3 · too small, right, too large" uses="downhill" needs="s1-slopes,s2-loop">
<script type="text/x-python" data-part="starter">
def verdict(start, end):
    if ____:                                     # it got worse
        return "too large"
    if end > start / 100:                        # less than 99% of the way
        return "too small"
    return "fine"

start = loss(0, 0, THREE)
for rate in (0.001, 0.1, 0.19):
    w, b = ____                                  # 20 steps on THREE at this rate
    end = loss(w, b, THREE)
    print(f"rate {rate:<6} loss {start:.2f} -> {end:.4f}   {verdict(start, end)}")
</script>
<script type="text/x-python" data-part="solution">
def verdict(start, end):
    if end > start:                              # it got worse
        return "too large"
    if end > start / 100:                        # less than 99% of the way
        return "too small"
    return "fine"

start = loss(0, 0, THREE)
for rate in (0.001, 0.1, 0.19):
    w, b = train(THREE, rate, 20)
    end = loss(w, b, THREE)
    print(f"rate {rate:<6} loss {start:.2f} -> {end:.4f}   {verdict(start, end)}")
</script>
<script type="text/x-python" data-part="check">
assert verdict(27, 1600) == "too large", "The loss went from 27 to 1600. That is worse: end > start."
assert verdict(27, 17) == "too small" and verdict(27, 0.001) == "fine", "A loss that fell from 27 to 17 is too small a rate, and one that fell to 0.001 is fine. Is your first test the right way round?"
assert abs(end - 1653.2) < 1, f"The last run, 20 steps at rate 0.19, should end at a loss of about 1653. Yours ended at {end:.4f}. Use train(THREE, rate, 20)."
</script>
<div data-hint>Worse means the loss at the end is higher than at the start.</div>
<div data-hint><code>train(THREE, rate, 20)</code></div>
</py-cell>

0.001 has fallen to 17.7, 0.1 to 0.0005, and 0.19 has climbed to 1,653. The step from "best" to "broken" is less than a factor of two.

### Step 4: mini-batches

Now the 64 noisy replies. No line fits them all, and the lowest possible loss is 0.301. Every run below reads each reply **once**. Only the batch size differs.

<py-cell id="s4-batches" title="Step 4 · one epoch, three batch sizes" uses="downhill" needs="s1-slopes,s2-loop">
<script type="text/x-python" data-part="starter">
def one_epoch(w, b, data, size, rate):
    for i in range(0, len(data), size):
        batch = ____                             # `size` examples, starting at i
        w, b = ____                              # step on this batch only
    return w, b

data = shuffled(CALLS, dice(1))                  # random order, the same on every run
for size in (64, 8, 1):
    w, b = one_epoch(0, 0, data, size, 0.05)
    print(f"batch {size:>2}: {64 // size:>2} steps, loss {loss(w, b, CALLS):.3f}")
</script>
<script type="text/x-python" data-part="solution">
def one_epoch(w, b, data, size, rate):
    for i in range(0, len(data), size):
        batch = data[i:i + size]                 # `size` examples, starting at i
        w, b = step(w, b, batch, rate)           # step on this batch only
    return w, b

data = shuffled(CALLS, dice(1))                  # random order, the same on every run
for size in (64, 8, 1):
    w, b = one_epoch(0, 0, data, size, 0.05)
    print(f"batch {size:>2}: {64 // size:>2} steps, loss {loss(w, b, CALLS):.3f}")
</script>
<script type="text/x-python" data-part="check">
_all = one_epoch(0, 0, data, 64, 0.05)
_eight = one_epoch(0, 0, data, 8, 0.05)
assert _all != _eight, "Batch 64 and batch 8 ended in the same place. Step on `batch`, not on all of `data`, and cut it with data[i:i + size]."
_w, _b = step(*step(0, 0, THREE[:2], 0.05), THREE[2:], 0.05)
_g = one_epoch(0, 0, THREE, 2, 0.05)
assert abs(_g[0] - _w) < 1e-9 and abs(_g[1] - _b) < 1e-9, f"With three examples and batches of 2, the first step uses the first two and the second step the third. That gives w = {_w:.3f}. Yours is {_g[0]:.3f}. The slice is data[i:i + size]."
</script>
<div data-hint>A slice from <code>i</code> to <code>i + size</code>: <code>data[i:i + size]</code>.</div>
<div data-hint><code>step(w, b, batch, rate)</code></div>
</py-cell>

Same reading, very different progress: 3.983 after one exact step, 0.331 after eight rough ones. But 64 steps on single examples end at 0.676, worse than eight. Rougher is not always better: each single reply pulls the line its own way, and the replies that came last leave their mark on where it ends. The second experiment shows the jumping.

## Break it

<break-it id="b1">

**Experiment 1: train in log order.** The log holds 48 replies. Then the hardware was upgraded and every reply takes half the time. 16 more replies follow. You train for 20 epochs with batches of 8, once in log order and once shuffled. The old replies are three quarters of the data.

<predict-q id="b1-p" kind="choice">

Which replies does the model trained in **log order** fit best at the end?

- The 48 old ones, since there are three times as many
- Both equally, since it read all of them 20 times
- <span data-correct>The 16 new ones</span>

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · log order against shuffled" uses="downhill" needs="s1-slopes,s2-loop,s4-batches">
<script type="text/x-python" data-part="starter">
log = OLD + NEW

for order in ("log order", "shuffled"):
    w = b = 0
    roll = dice(1)
    for epoch in range(20):
        data = log if order == "log order" else shuffled(log, roll)
        w, b = one_epoch(w, b, data, 8, 0.05)
    print(f"{order:<10} loss on all {loss(w, b, log):.2f}, on old {loss(w, b, OLD):.2f}, on new {loss(w, b, NEW):.2f}")
</script>
</py-cell>

<div slot="why">

**The new ones:** a loss of 0.72 on them and 3.09 on the old. On all replies, log order gives 2.50 and shuffling 1.16.

Every epoch ends with two batches of new replies only. Their slopes point to the new line, and nothing after them pulls back. The weights remember what came last. The book calls random selection "crucial" for this reason, since many datasets are stored so that neighbours resemble each other.

It is easy to do by accident. PyTorch's `DataLoader` has `shuffle` set to `False` by default. (If the old hardware is gone for good, the old rows should leave the data. Order is not the tool for that.)

</div>
</break-it>

<break-it id="b2">

**Experiment 2: batches of one, for a long time.** Batch size 1, rate 0.05, 40 epochs. The lowest possible loss is 0.301.

<predict-q id="b2-p" kind="choice">

What does the loss do during the last 20 epochs?

- It sits at 0.301
- It keeps falling slowly towards 0.301
- <span data-correct>It keeps jumping, up to more than three times the lowest value</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · never at rest" uses="downhill" needs="s1-slopes,s2-loop,s4-batches">
<script type="text/x-python" data-part="starter">
def long_run(size, late_rate):
    w = b = 0
    roll, late = dice(1), []
    for epoch in range(1, 41):
        rate = 0.05 if epoch <= 20 else late_rate
        w, b = one_epoch(w, b, shuffled(CALLS, roll), size, rate)
        if epoch > 20:
            late.append(loss(w, b, CALLS))
    return f"lowest {min(late):.3f}  average {sum(late) / 20:.3f}  highest {max(late):.3f}"

print("batch 1, rate stays 0.05:    ", long_run(1, 0.05))
print("batch 1, then rate 0.005:    ", long_run(1, 0.005))
print("batch 64, rate stays 0.05:   ", long_run(64, 0.05))
</script>
</py-cell>

<div slot="why">

It jumps between **0.302 and 1.171**, 0.581 on average. At the lowest point the *average* slope is zero. The slope of one single reply is not: that reply was a bit too slow or too fast, and it pulls the line its way.

Cutting the rate to 0.005 halfway leaves the same pulls and makes each ten times shorter. The average drops to 0.306. This is why training runs lower the rate towards the end, the subject of [Learning-rate schedules](#/l/1-neural-networks/learning-rate-schedules).

So when a loss curve is noisy and flat, ask which it is: finished, or rattling?

</div>
</break-it>

## In real models

- **The rule is the one you wrote.** PyTorch's `torch.optim.SGD`, without its optional extras, does `p = p - lr * g` for each weight `p` and slope `g`.
- **Large models use a relative of it.** AdamW adds a memory of earlier slopes and gives every weight its own step length. nanoGPT, DeepSeek-V3 and SmolLM2 all use it. You build it in [AdamW](#/l/5-training/adamw). The loop around it does not change.
- **The batch is counted in tokens and split over machines.** nanoGPT's default run uses 40 small batches of 12 texts with 1,024 tokens each for one step: 491,520 tokens. They do not fit in memory together, so the slopes are added up first and the weights move once. This is [[gradient accumulation|gradient-accumulation]]. One whole step is then: take the next batch in random order, cut it into parts that fit in memory, compute each part's slopes by backpropagation and add them weighed by size, divide by the total size, move the weights once, and clear the slopes.
- **The rate changes during the run.** DeepSeek-V3 raised it from 0 to 0.00022 during the first 2,000 steps, held it, then lowered it along a curve to 0.000022.
- **Fine-tuning has the same dials.** SmolLM2's chat fine-tuning ran 2 epochs with batches of 128 texts at a rate of 0.0003.

<right-now checked="2026-12-26">

**Settings that were published.** <claim-tag kind="documented"></claim-tag> They belong to one model and one optimiser each, so they are not defaults for you.

| Run | Highest rate |
|---|---|
| nanoGPT, default (124M GPT-2) | 0.0006 |
| DeepSeek-V3, pretraining | 0.00022 |
| SmolLM2, pretraining | 0.0005 |

Sources: [nanoGPT train.py](https://github.com/karpathy/nanoGPT/blob/master/train.py) · [DeepSeek-V3 report](https://arxiv.org/abs/2412.19437) · [SmolLM2 paper](https://arxiv.org/abs/2502.02737)

</right-now>

### Splitting a batch and getting the average wrong

A step split into parts should equal the step in one piece. In a widely used library it did not. What would you test first?

<wild-card id="huggingface-accumulated-loss" ask></wild-card>

**What to do with this as an engineer**

1. Try rates in factors of about three on a short run, and take one clearly below the first that breaks.
2. Plot the loss of every run. Rising or `nan`: rate too high. A straight slow fall: too low. Flat and noisy: lower the rate or raise the batch.
3. Log the rate, batch size, seed and data order with every run.

## Go deeper

### Why against the slope, and why only a little

A slope is a promise about the immediate neighbourhood. If the slopes are −22.7 and −10, a tiny move of `dw` and `db` changes the loss by about `-22.7 * dw - 10 * db`. This is a [dot product](#/l/1-neural-networks/vectors-and-dot-products) of the gradient and the move. For a fixed length of move, it is lowest when the move points exactly against the gradient.

The promise fades with distance, because the slope itself changes as you walk. How fast it changes is the **curvature**: how sharply the valley bends. In a paper the rule looks like this:

$$\theta \leftarrow \theta - \eta \, \nabla L(\theta)$$

θ ("theta") is all the weights in one list. η ("eta") is the learning rate. ∇L ("nabla L") is the list of slopes of the loss. It is your `step`.

### Where the edge is

Take one weight whose loss is a bowl with curvature `c`. The slope at distance `d` from the lowest point is `c * d`. One step leaves a distance of `d - rate * c * d`, which is `d * (1 - rate * c)`.

So each step multiplies the distance by `1 - rate * c`. Beyond `rate = 2 / c` that factor is below −1, and every step ends further away. For our three replies the sharpest curvature is 11.09, so the edge is 2 ÷ 11.09 = **0.180**. That is why 0.1 worked and 0.19 did not.

With two weights there is a sharp direction (11.09) and a flat one (0.24), 46 times flatter. One rate serves both. It must be small enough for the sharp wall, and then it is far too small for the flat floor. At 0.1 the flat direction shrinks by only 2.4% per step. This is the creeping you saw, and it is called [[ill-conditioning]].

<figure class="hand-note">
<svg viewBox="0 0 440 170" role="img" aria-label="A long narrow valley: the path crosses it at once and then creeps along the floor. After centring, the valley is nearly round and the path goes straight in.">
  <ellipse class="ink" cx="110" cy="72" rx="98" ry="20" transform="rotate(-24 110 72)"/>
  <path class="ink hl" d="M22 40 L48 98 L60 92 L70 90 L79 86 L88 82"/>
  <text x="10" y="150" font-size="17">46 : 1, creeps</text>
  <path class="ink" d="M214 76 L256 76 M245 68 L258 76 L245 84"/>
  <ellipse class="ink" cx="346" cy="72" rx="62" ry="52"/>
  <path class="ink hl" d="M284 24 L336 66 L346 72"/>
  <text x="286" y="150" font-size="17">1.5 : 1, walks in</text>
</svg>
</figure>

### Exercise: change the valley, not the step

The valley is narrow because every `x` is positive: raising `w` or raising `b` does nearly the same. Subtract the average `x` and the two weights stop getting in each other's way. `curvatures(data)` returns the sharpest and the flattest curvature.

<py-cell id="d1-centre" title="Exercise · centre the input" uses="downhill" needs="s1-slopes,s2-loop">
<script type="text/x-python" data-part="starter">
def centre(data):
    average = sum(x for x, _ in data) / len(data)
    return [(____, y) for x, y in data]

def largest_rate(data):
    sharpest, flattest = curvatures(data)
    return ____                                  # beyond this rate the distance grows

def steps_needed(data, rate):
    lowest, w, b, n = loss(*best_line(data), data), 0, 0, 0
    while loss(w, b, data) - lowest > 0.0001:
        w, b = step(w, b, data, rate)
        n += 1
    return n

for name, data, rate in [("as it is", THREE, 0.1), ("centred", centre(THREE), 0.5)]:
    print(f"{name:<9} edge {largest_rate(data):.3f}, rate {rate}: {steps_needed(data, rate)} steps")
</script>
<script type="text/x-python" data-part="solution">
def centre(data):
    average = sum(x for x, _ in data) / len(data)
    return [(x - average, y) for x, y in data]

def largest_rate(data):
    sharpest, flattest = curvatures(data)
    return 2 / sharpest                          # beyond this rate the distance grows

def steps_needed(data, rate):
    lowest, w, b, n = loss(*best_line(data), data), 0, 0, 0
    while loss(w, b, data) - lowest > 0.0001:
        w, b = step(w, b, data, rate)
        n += 1
    return n

for name, data, rate in [("as it is", THREE, 0.1), ("centred", centre(THREE), 0.5)]:
    print(f"{name:<9} edge {largest_rate(data):.3f}, rate {rate}: {steps_needed(data, rate)} steps")
</script>
<script type="text/x-python" data-part="check">
_c = centre(THREE)
assert abs(sum(x for x, _ in _c)) < 1e-9, f"After centring, the x values should add up to 0. Yours are {[x for x, _ in _c]}. Subtract the average: x - average."
assert [y for _, y in _c] == [3, 5, 7], "Leave y alone."
assert abs(largest_rate(THREE) - 0.1803) < 1e-3, f"The edge for THREE is 2 / 11.09 = 0.180. Yours is {largest_rate(THREE):.3f}. The sharpest direction breaks first, so divide 2 by `sharpest`."
</script>
<div data-hint><code>x - average</code> moves the middle of the data to 0.</div>
<div data-hint>From the text above: the edge is 2 divided by the sharpest curvature.</div>
</py-cell>

From 56 steps to 5, and the edge moved from 0.180 to 1.000. The model is the same line. Only the coordinates changed. If you centre in training, you must subtract the same number when you serve.

A network has millions of such pairs inside, and you cannot centre them once by hand. Normalisation layers do it on the way through, and Adam adapts the step length per weight. Both are answers to this one picture.

### How rough is a small batch?

We drew 4,000 random batches of each size at `w = 2, b = 1` and measured how far the slope of `w` was from the exact one, typically (the root of the average squared distance):

| Batch size | Typical error of the slope |
|---|---|
| 1 | 2.58 |
| 4 | 1.28 |
| 16 | 0.65 |
| 64 | 0.32 |

Four times the examples, half the error. The error falls with the square root of the size, as for any average. The book's own example: 10,000 examples cost 100 times more than 100 and cut the error by 10.

So larger batches give less and less. They are still used, because hardware can work through them in parallel. A study by McCandlish and others measures a "gradient noise scale" that "predicts the largest useful batch size". When you do raise the batch, the steps are fewer and steadier, and the rate can often rise too. Goyal and others used a "linear scaling rule", rate in proportion to batch, up to 8,192 images with a warmup (a rate that starts low and rises over the first steps). It is a starting point to test, not a law.

### Exercise: one step in parts

Your batch does not fit in memory. Compute the slopes part by part, and make them equal to the slopes of the whole batch. The parts have different sizes.

<py-cell id="d2-accumulate" title="Exercise · gradient accumulation" uses="downhill" needs="s1-slopes">
<script type="text/x-python" data-part="starter">
def accumulate(w, b, parts):
    sum_w = sum_b = count = 0
    for part in parts:
        slope_w, slope_b = slopes(w, b, part)        # averages over this part
        sum_w += ____                                # how much should this part weigh?
        sum_b += ____
        count += len(part)
    return sum_w / count, sum_b / count

parts = [CALLS[:4], CALLS[4:24], CALLS[24:]]         # 4, 20 and 40 replies
naive = [slopes(0, 0, part)[0] for part in parts]
print("whole batch:        ", round(slopes(0, 0, CALLS)[0], 3))
print("average of averages:", round(sum(naive) / 3, 3))
print("accumulated:        ", round(accumulate(0, 0, parts)[0], 3))
</script>
<script type="text/x-python" data-part="solution">
def accumulate(w, b, parts):
    sum_w = sum_b = count = 0
    for part in parts:
        slope_w, slope_b = slopes(w, b, part)        # averages over this part
        sum_w += slope_w * len(part)                 # back to a total
        sum_b += slope_b * len(part)
        count += len(part)
    return sum_w / count, sum_b / count

parts = [CALLS[:4], CALLS[4:24], CALLS[24:]]         # 4, 20 and 40 replies
naive = [slopes(0, 0, part)[0] for part in parts]
print("whole batch:        ", round(slopes(0, 0, CALLS)[0], 3))
print("average of averages:", round(sum(naive) / 3, 3))
print("accumulated:        ", round(accumulate(0, 0, parts)[0], 3))
</script>
<script type="text/x-python" data-part="check">
for _w, _b in [(0, 0), (1.5, 2)]:
    _want, _got = slopes(_w, _b, CALLS), accumulate(_w, _b, parts)
    assert abs(_got[0] - _want[0]) < 1e-6 and abs(_got[1] - _want[1]) < 1e-6, f"At w = {_w}, b = {_b} the whole batch gives {_want[0]:.3f} and {_want[1]:.3f}. Yours gives {_got[0]:.3f} and {_got[1]:.3f}. Turn each average back into a total: slope * len(part)."
</script>
<div data-hint>A part of 40 replies should count ten times as much as a part of 4.</div>
<div data-hint><code>slope_w * len(part)</code>, and the same for <code>b</code>.</div>
</py-cell>

nanoGPT simply divides each part's loss by the number of parts. That is right for it, because every part holds the same number of tokens. In fine-tuning, where replies have different lengths, it is not.

### Valleys with more than one floor

A line has one lowest point. A network's loss does not, so descent may end in a place that is not the best. The book argues that in high dimensions true dead ends (local minima) are rare compared with **saddle points**: flat spots that go down in some directions and up in others. It also notes that networks "often do not arrive at a region of small gradient" at all. In practice you stop on a budget or when the loss on held-out data stops improving, which is the subject of [Overfitting and splits](#/l/1-neural-networks/overfitting-and-splits).

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| Loss grows, then `nan` | Rate too high | Divide the rate by 10. If the loss now falls, that was it |
| Loss grows from the first step at any rate | Sign: adding the slope | One tiny step must lower the loss of that same batch |
| Loss does not move | Rate far too low, or the slopes are 0 | Print the size of the change against the size of the weight |
| Loss falls and rises in waves, once per epoch | Data in order | Turn on shuffling |
| It broke when the batch size changed | The rate was tuned for the other batch | Tune again after every change of batch size |
| Slopes grow every step | Old slopes were never cleared | In PyTorch, call `zero_grad()` for every step |

The best first test is Karpathy's: "overfit a single batch of only a few examples". If the loop cannot get two examples right, more data will not help.

### In production

- **A slow rate is the expensive mistake.** A diverging run stops within minutes. A rate ten times too low looks healthy and burns the whole budget.
- **Resuming needs more than the weights**: the step count, the rate, the place in the data order and the optimiser's memory.
- **Compare runs by examples read, not by steps.** A step with batch 1 and a step with batch 64 cost different amounts.

### Harder exercises

1. Add momentum: keep `v = 0.9 * v + slope` for each weight and step with `v`. Count the steps on `THREE` at rate 0.02, with and without it.
2. Find the edge for `CALLS` by trying rates, then compare with `largest_rate(CALLS)`, 0.150.
3. Multiply every `x` in `THREE` by 100, as if you counted tokens and not hundreds. What happens to the edge, and why should inputs have similar scales?

### Interview questions

**What does the learning rate do, and how do you choose it?**
It scales the step against the gradient. Too small wastes compute, too large diverges. Try values a factor of three apart on short runs, look at the loss curves, and stay below the first that breaks.

**Why mini-batches and not the full dataset?**
The slope from a sample is noisy, but its error falls only with the square root of the size, while the cost rises in proportion. Many rough steps beat one exact step. In our example eight steps on batches of 8 reached 0.331, and one full step 3.983, for the same reading.

**Your loss is flat but noisy. Is training finished?**
Not necessarily. With a fixed rate, small batches keep the weights jumping around the lowest point. Lower the rate or raise the batch. If the loss drops, it was noise.

**Why shuffle?**
Otherwise a batch holds one kind of example, and the weights drift to whatever came last. In our experiment the loss on all data was 2.50 in log order and 1.16 shuffled.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1" answer="w = w - rate * slope">

Write the update rule for one weight. The slope is negative: does the weight go up or down?

<div slot="answer">

`w = w - rate * slope`. With a negative slope the weight goes up, because raising it lowers the loss.

</div>
</recall-q>
<recall-q id="r2">

The loss rises from step to step. The loss falls in an almost straight, slow line. What do you do in each case?

<div slot="answer">

Rising: the rate is too large, so lower it, for example by ten. Slow and straight: it is probably too small, so raise it by about three and compare.

</div>
</recall-q>
<recall-q id="r3" answer="Half">

You make the batch four times larger. What happens to the typical error of the slope, and what does it cost?

<div slot="answer">

The error halves, because it falls with the square root of the size. Each step costs four times as much reading.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="goodfellow-dl-optimization,3b1b-gradient-descent,karpathy-training-recipe,pytorch-sgd,karpathy-nanogpt-train,mccandlish-large-batch"></res-list>
