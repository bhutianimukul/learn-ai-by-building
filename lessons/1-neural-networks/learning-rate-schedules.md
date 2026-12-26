---
id: 1-neural-networks/learning-rate-schedules
title: Learning-rate schedules
build: Warmup and cosine decay as one small function, a race against constant rates on a real network, and a learning-rate finder that locates the ceiling in one short run.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["neuron", "slope-by-nudging"]
widget: learning-rate-schedules
sources:
  - Loshchilov and Hutter, SGDR, Stochastic Gradient Descent with Warm Restarts | https://arxiv.org/abs/1608.03983 | 2016
  - Smith, Cyclical Learning Rates for Training Neural Networks | https://arxiv.org/abs/1506.01186 | 2015
  - Goyal et al., Accurate, Large Minibatch SGD | https://arxiv.org/abs/1706.02677 | 2017
  - Liu et al., On the Variance of the Adaptive Learning Rate and Beyond | https://arxiv.org/abs/1908.03265 | 2019
  - Vaswani et al., Attention Is All You Need | https://arxiv.org/abs/1706.03762 | 2017
  - Brown et al., Language Models are Few-Shot Learners (GPT-3) | https://arxiv.org/abs/2005.14165 | 2020
  - Grattafiori et al., The Llama 3 Herd of Models | https://arxiv.org/abs/2407.21783 | 2024
  - Karpathy, nanoGPT, train.py and config/finetune_shakespeare.py | https://github.com/karpathy/nanoGPT | opened 2026-12-26
  - PyTorch 2.16 documentation, torch.optim | https://docs.pytorch.org/docs/2.16/optim.html | opened 2026-12-26
---

You do not send all traffic to a new release at once. You start with a little, raise it while nothing breaks, run at full load, and wind the old version down slowly. A training run treats its learning rate, the size of its steps, in much the same way. Here you build that plan and measure what each part of it is worth.

### What runs on this page

- **The data is made up**: 200 noisy measurements of how busy a service was at some time of day. We made the true curve, so we can measure how far a network is from the truth and not only from the noisy rows.
- **The network is real**: 24 hidden neurons and 73 numbers in plain Python, trained on this page with small random batches of 4 rows, for 2,000 steps. The numbers in the text were printed by this code. No language model runs.

## Predict

We trained this network with four constant rates. The error is the average squared distance to the true curve after 2,000 steps, so lower is better.

| rate | 0.003 | 0.01 | 0.03 | 0.06 |
|---|---|---|---|---|
| error | 0.133 | 0.087 | 0.051 | 0.098 |

<predict-q id="p-race" kind="choice">

Now a run that climbs to 0.06, the rate that did *worse* than 0.03, and then glides down to almost zero. Same 2,000 steps. Where does it end?

- Near 0.098, since most of its steps are large
- Between 0.051 and 0.098
- <span data-correct>Below 0.051, better than every constant rate</span>

<div slot="reveal">

**0.026**, half the error of the best constant rate. Large steps cover the distance early, and small steps settle at the end. A constant rate has to choose one of the two.

</div>
</predict-q>

## Play

The upper chart shows the plan: the rate at every step. The lower one shows the error, measured as the network trains. Its scale is logarithmic: each line is ten times the one below. Try these:

1. **Constant** at 0.06. Does the error ever stand still?
2. Change the shape to **cosine**. When does the error stop shaking?
3. Constant again, highest rate **0.1**. Then cosine with a warmup of 200 steps at 0.1.
4. Back to 0.06, cosine, and a planned length of 8,000. The run still stops at 2,000.

<rate-lab id="rates"></rate-lab>

The player walks through your plan and stops at five steps.

<flow-player flow="one-run-five-stops" input-from="#rates" title="Your plan, at five steps of the run"></flow-player>

## The idea

A [[learning-rate schedule|learning-rate-schedule]] is a function. The step number goes in, and the learning rate comes out. The training loop asks it before every step:

```python
rate = rate_at(step)
w = w - rate * slope          # the same update as before
```

Everything else stays as in [gradient descent](#/l/1-neural-networks/gradient-descent). The usual plan has two parts.

<figure class="hand-note">
<svg viewBox="0 0 460 206" role="img" aria-label="The rate over a run. A short straight climb called warmup, a peak, then a long smooth curve down to a small floor. Below: early steps cover distance, late steps settle.">
  <path class="ink" d="M30 14 L30 150 L440 150"/>
  <path class="ink hl" d="M32 148 L74 34 Q130 34 210 78 Q310 138 430 141"/>
  <text x="84" y="28" font-size="18">the peak</text>
  <text x="38" y="176" font-size="17">warmup</text>
  <text x="196" y="66" font-size="18">cosine decay</text>
  <text x="372" y="130" font-size="17">floor</text>
  <text x="150" y="176" font-size="17" class="soft">cover distance</text>
  <text x="336" y="176" font-size="17" class="soft">settle</text>
  <text x="38" y="200" font-size="16" class="soft">do not fall over</text>
</svg>
</figure>

### Down at the end: decay

A [[mini-batch]] gives a rough slope. Even at the best possible weights, four random rows pull a little to one side, and the next four to another. So the weights keep jumping around the goal, and the size of the jump is rate × slope. A smaller rate means smaller jumps. Lowering the rate over the run is called decay.

But a small rate from the start covers too little ground. So: large first, small later.

The most used shape is the **cosine**. It is half of a wave: slow to leave the top, fast in the middle, and slow to land. With `progress` going from 0 to 1:

```python
share = 0.5 * (1 + math.cos(math.pi * progress))      # 1 at the start, 0 at the end
```

`math.cos(0)` is 1, `math.cos(math.pi / 2)` is 0 and `math.cos(math.pi)` is −1. That is all you need to know about it here.

<predict-q id="i-half" kind="number" answer="0.03" tolerance="0.0005" accept="0.03|.03">

The peak is 0.06 and the rate decays to 0. What is it halfway down, at `progress = 0.5`?

<div slot="reveal">

The share is `0.5 × (1 + 0) = 0.5`, so the rate is **0.03**. A quarter of the way the share is 0.85, and three quarters of the way 0.15.

</div>
</predict-q>

### Up at the start: warmup

At step 0 the weights are random. The loss can bend sharply there, and a step that is safe later may be too long now. [[Warmup|lr-warmup]] starts with a tiny rate and raises it in a straight line for the first steps.

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 214" role="img" aria-label="A narrow steep valley: a long step jumps out over the wall. A wide flat valley: the same step stays inside.">
  <path class="ink" d="M20 20 Q44 176 70 176 Q96 176 120 20"/>
  <path class="ink no" d="M44 122 L128 34"/>
  <text x="22" y="204" font-size="16">sharp: out</text>
  <path class="ink" d="M160 60 Q196 172 224 172 Q252 172 288 60"/>
  <path class="ink hl" d="M182 118 L262 124"/>
  <text x="184" y="204" font-size="16">wide: fine</text>
  <text x="152" y="36" font-size="16" class="soft">the same step</text>
</svg>
</figure>

There is a hard limit behind this. In a valley with curvature `c` (how sharply it bends), steps grow instead of shrink once the rate is above `2 / c`. For our network at step 0, `c` is 27.5, so the limit is about **0.073**. A rate of 0.06 is below it and 0.1 is above. Remember that for the first experiment.

## Code along

Already loaded: `train(schedule, seed=1)`, which trains a new network and asks `schedule(step)` for the rate before every step, and `off(net)`, the error against the true curve.

### Step 1: the plan as a function

<py-cell id="s1-plan" title="Step 1 · warmup, then cosine" uses="rate_plan">
<script type="text/x-python" data-part="starter">
import math

def rate_at(step, peak=0.06, warmup=200, total=2000, floor=0.0006):
    if step < warmup:
        return peak * ____                           # a straight line: 1/200 of the peak, 2/200, ... up to all of it
    if step >= total:
        return floor
    progress = ____                                  # 0 when the warmup ends, 1 at step total
    share = 0.5 * (1 + math.cos(math.pi * progress))
    return floor + share * (peak - floor)

for step in (0, 99, 199, 200, 650, 1100, 1550, 1999, 5000):
    print(f"step {step:5}  rate {rate_at(step):.5f}  " + "#" * round(600 * rate_at(step)))
</script>
<script type="text/x-python" data-part="solution">
import math

def rate_at(step, peak=0.06, warmup=200, total=2000, floor=0.0006):
    if step < warmup:
        return peak * (step + 1) / warmup            # a straight line: 1/200 of the peak, 2/200, ... up to all of it
    if step >= total:
        return floor
    progress = (step - warmup) / (total - warmup)    # 0 when the warmup ends, 1 at step total
    share = 0.5 * (1 + math.cos(math.pi * progress))
    return floor + share * (peak - floor)

for step in (0, 99, 199, 200, 650, 1100, 1550, 1999, 5000):
    print(f"step {step:5}  rate {rate_at(step):.5f}  " + "#" * round(600 * rate_at(step)))
</script>
<script type="text/x-python" data-part="check">
assert rate_at(0) != 0, "The first rate is 0, so the first step does nothing. Use step + 1."
assert abs(rate_at(0) - 0.0003) < 1e-9, f"At step 0 the rate should be 1/200 of the peak: 0.0003. Yours is {rate_at(0):.6f}."
assert abs(rate_at(199) - 0.06) < 1e-9, f"The last warmup step should reach the peak, 0.06. Yours is {rate_at(199):.5f}."
assert abs(rate_at(200) - 0.06) < 1e-9, f"The cosine must start where the warmup ended. At step 200 your rate is {rate_at(200):.5f} and not 0.06, so progress is not 0 there. Subtract the warmup from step."
_m = rate_at(1100)
assert abs(_m - 0.0303) < 1e-6, f"Step 1100 is halfway between 200 and 2000, so the rate should be halfway between floor and peak: 0.0303. Yours is {_m:.5f}. How many steps does the cosine have?"
assert abs(rate_at(1999) - 0.0006) < 1e-5, "The rate should land on the floor at the end."
</script>
<div data-hint>At step 0 the first of 200 parts is done, at step 199 all of them.</div>
<div data-hint>Progress counts from the end of the warmup: <code>(step - warmup) / (total - warmup)</code>.</div>
</py-cell>

This is nearly line for line the `get_lr` function in nanoGPT's `train.py`.

### Step 2: the race

Five runs with the same starting weights, the same batches and the same number of steps. Only the plan differs.

<py-cell id="s2-race" title="Step 2 · four constants against one plan" uses="rate_plan" needs="s1-plan">
<script type="text/x-python" data-part="starter">
errors = {}
for rate in (0.003, 0.01, 0.03, 0.06):
    net = train(lambda step: rate)                   # the same answer for every step
    errors[rate] = off(net)

net = train(____)                                    # the plan from step 1
errors["plan"] = off(net)

for name, error in errors.items():
    print(f"{name:>6}  error {error:.3f}  " + "#" * round(300 * error))
</script>
<script type="text/x-python" data-part="solution">
errors = {}
for rate in (0.003, 0.01, 0.03, 0.06):
    net = train(lambda step: rate)                   # the same answer for every step
    errors[rate] = off(net)

net = train(rate_at)                                 # the plan from step 1
errors["plan"] = off(net)

for name, error in errors.items():
    print(f"{name:>6}  error {error:.3f}  " + "#" * round(300 * error))
</script>
<script type="text/x-python" data-part="check">
assert abs(errors["plan"] - errors[0.06]) > 1e-9, "The last run used 0.06 at every step. Pass the function itself, so that train can ask it at every step."
assert errors["plan"] < errors[0.03], f"The plan should end below the best constant rate. Yours ended at {errors['plan']:.3f}."
assert abs(errors["plan"] - 0.0255) < 0.001, f"The plan should end at about 0.026. Yours: {errors['plan']:.3f}."
</script>
<div data-hint><code>train</code> wants a function that takes a step and returns a rate. You wrote one.</div>
<div data-hint>Pass <code>rate_at</code> without brackets. <code>rate_at(0)</code> would pass one number.</div>
</py-cell>

One start could be luck, so we repeated all five with 60 different starting networks. The middle results were 0.144, 0.087, 0.067 and 0.106 for the constants and **0.043** for the plan.

Look at 0.003 as well. It never shook. It just did not get there in time.

### Step 3: find the ceiling

What peak should you pick for a network you know nothing about? Do a short run in which the rate grows by the same factor at every step, from far too small to far too large, and watch where the loss blows up. This is a [[learning-rate finder|lr-finder]]. The idea is from a 2015 paper by Leslie Smith, who calls it the "LR range test".

<py-cell id="s3-finder" title="Step 3 · one short run, one ceiling" uses="rate_plan">
<script type="text/x-python" data-part="starter">
def growing(step, low=0.001, high=1.0, steps=200):
    return low * (high / low) ** ____                # 0.001 at step 0, 1.0 at step 199, the same factor each time

def ceiling(seed=1):
    seen = []                                        # (rate, loss of that batch) for every step
    train(growing, steps=200, seed=seed, watch=lambda step, net, rate, loss: seen.append((rate, loss)))
    normal = sum(loss for _, loss in seen[:20]) / 20
    for i in range(20, len(seen)):
        recent = sum(loss for _, loss in seen[i - 9:i + 1]) / 10      # one batch of 4 is too noisy to trust
        if recent > ____:                            # four times the normal loss
            return seen[i][0]

print("ceiling", round(ceiling(), 3))
print("other starts", [round(ceiling(seed), 3) for seed in range(2, 9)])
</script>
<script type="text/x-python" data-part="solution">
def growing(step, low=0.001, high=1.0, steps=200):
    return low * (high / low) ** (step / (steps - 1))      # 0.001 at step 0, 1.0 at step 199, the same factor each time

def ceiling(seed=1):
    seen = []                                        # (rate, loss of that batch) for every step
    train(growing, steps=200, seed=seed, watch=lambda step, net, rate, loss: seen.append((rate, loss)))
    normal = sum(loss for _, loss in seen[:20]) / 20
    for i in range(20, len(seen)):
        recent = sum(loss for _, loss in seen[i - 9:i + 1]) / 10      # one batch of 4 is too noisy to trust
        if recent > 4 * normal:                      # four times the normal loss
            return seen[i][0]

print("ceiling", round(ceiling(), 3))
print("other starts", [round(ceiling(seed), 3) for seed in range(2, 9)])
</script>
<script type="text/x-python" data-part="check">
assert abs(growing(0) - 0.001) < 1e-12, f"At step 0 the rate should be 0.001. Yours is {growing(0)}."
assert abs(growing(199) - 1.0) < 1e-9, f"At step 199 the rate should be 1.0. Yours is {growing(199):.4g}. The exponent must run from 0 to 1: step / (steps - 1)."
_c = ceiling()
assert _c is not None, "The loss never passed your limit. Compare with 4 * normal."
assert abs(_c - 0.0911) < 0.002, f"The ceiling for the first network should be about 0.091. Yours is {_c:.4f}. The limit is four times normal."
</script>
<div data-hint>An exponent of 0 gives <code>low</code>, and an exponent of 1 gives <code>high</code>. A <code>TypeError</code> about <code>NoneType</code> means that <code>ceiling</code> never saw the loss pass your limit, or that the rate shot up before it began to look.</div>
<div data-hint><code>step / (steps - 1)</code> and <code>4 * normal</code></div>
</py-cell>

The ceiling is 0.091 for our network. Over 20 starts it lies between 0.082 and 0.143. The formula said 0.073. The finder needs a few steps to notice, so it reports a little late.

<figure class="hand-note">
<svg viewBox="0 0 440 176" role="img" aria-label="The loss against a growing rate: flat for a long time, then a sudden climb at the ceiling. The peak to choose lies clearly to the left of the climb.">
  <path class="ink" d="M26 12 L26 132 L420 132"/>
  <path class="ink" d="M30 92 Q90 84 150 92 Q230 98 290 88 Q326 80 340 16"/>
  <text x="352" y="36" font-size="17">ceiling</text>
  <path class="ink hl" d="M262 130 L262 100 M255 109 L262 98 L269 109"/>
  <text x="150" y="122" font-size="17">start here</text>
  <text x="34" y="40" font-size="17" class="soft">loss</text>
  <text x="196" y="158" font-size="17" class="soft">rate, growing at every step</text>
</svg>
</figure>

**The finder gives you a ceiling, not the best rate.** Stay clearly below it. We took 0.06, about two thirds. A more careful peak of 0.03, a third, ends at 0.050 with the same plan. Try two or three values below the ceiling in short runs and compare.

## Break it

<break-it id="b1">

**Experiment 1: above the limit, with and without warmup.** The peak is 0.1, above the limit of 0.073 for our first network. Twelve starting networks, each trained twice: once starting at the peak, once with 200 steps of warmup. A run counts as exploded when its error ends above 1.

<predict-q id="b1-p" kind="choice">

What does the warmup do for the twelve runs?

- Nothing. 0.1 is too high, so they all explode in both cases
- <span data-correct>Fewer explode, but some still do</span>
- With warmup none explode

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · a peak of 0.1" uses="rate_plan" needs="s1-plan">
<script type="text/x-python" data-part="starter">
for warmup in (0, 200):
    results = [off(train(lambda step: rate_at(step, peak=0.1, warmup=warmup, floor=0.001), seed=seed)) for seed in range(1, 13)]
    exploded = [seed for seed, error in enumerate(results, 1) if error > 1]
    print(f"warmup {warmup:3}: {len(exploded)} of 12 exploded: {exploded}")
    print("   the others end at", [round(error, 3) for error in results if error <= 1])
</script>
</py-cell>

<div slot="why">

Without warmup **7 of 12** explode, with it **2 of 12**. Over 60 starts it was 30 against 9.

We measured the curvature of the first network along the way. It starts at 27.5, where 0.1 is too fast. While the rate climbs, the network moves to a place that bends less: 20.2 at step 200, where the limit is 2 ÷ 20.2 = 0.099. From there it can take the big steps. Started at full speed, it never gets there.

Warmup is not free safety, though. Two runs still explode. And at a peak of 0.06, which is below the limit from the start, the warmup changed nothing: 0.0255 with it and 0.0253 without. It buys you a higher peak. It does not improve a rate that was fine.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the plan and the run have different lengths.** You always train for 2,000 steps. The plan was written for 500, for 2,000 or for 8,000.

<predict-q id="b2-p" kind="choice">

Which plan ends worst?

- <span data-correct>500: the rate is at the floor for three quarters of the run</span>
- 2,000
- 8,000: the rate is still high when the run stops

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · the wrong length" uses="rate_plan" needs="s1-plan">
<script type="text/x-python" data-part="starter">
for total in (500, 2000, 8000):
    net = train(lambda step: rate_at(step, total=total))
    print(f"planned {total:5}  last rate {rate_at(1999, total=total):.4f}  error {off(net):.3f}")
</script>
</py-cell>

<div slot="why">

The errors are **0.081, 0.026 and 0.067**. The short plan froze the network before it arrived. The long plan ends at a rate of 0.053, so the network is still jumping: it never got its quiet phase.

Neither run shows an error. The usual cause is one number changed and not the other: a run is cut short, or the batch size doubles and an epoch has half as many steps. An epoch is one pass over all the rows, so it takes rows ÷ batch size steps: 200 rows in batches of 4 make 50. So compute the plan's length from the run. Never type it twice.

</div>
</break-it>

## In real models

<right-now checked="2026-12-26">

**Plans that were published.** <claim-tag kind="documented"></claim-tag>

| Run | Warmup | Peak | After that |
|---|---|---|---|
| Transformer, 2017 | 4,000 steps | follows from a formula | falls with 1 / √step |
| GPT-3, 2020 | first 375 million tokens | not looked up here | cosine to 10% of the peak, over 260 billion tokens |
| Llama 3 405B, 2024 | 8,000 steps | 0.00008 | cosine to 0.0000008, planned over 1,200,000 steps |
| nanoGPT, defaults | 2,000 steps | 0.0006 | cosine to 0.00006 at step 600,000 |

Sources: [Transformer](https://arxiv.org/abs/1706.03762) · [GPT-3](https://arxiv.org/abs/2005.14165) · [Llama 3](https://arxiv.org/abs/2407.21783) · [nanoGPT](https://github.com/karpathy/nanoGPT/blob/master/train.py)

</right-now>

Four things to notice:

- **The warmup is short.** 8,000 of 1,200,000 steps is 0.7%, and nanoGPT's is 0.3%. Ours was 10%, because our whole run has only 2,000 steps.
- **The peaks are far below ours.** They belong to other networks and to AdamW, another optimiser. A rate cannot be carried from one setup to another. The shape can.
- **The plan is counted in steps or in tokens**, never in hours. If the hardware gets faster, the plan stays the same.
- **Removing the warmup can break a Transformer.** A 2019 paper trained a translation model with Adam and reports that "removing the warmup stage increases the training loss from 3 to around 10".

**What to do with this as an engineer**

1. Fine-tuning from a guide? Look for four numbers: peak, warmup, shape, total steps. If you change the batch size or the number of epochs, the total steps change too.
2. Plot the rate next to the loss in every run. A sudden change in the loss often has its reason in that second line.
3. For a very short fine-tuning a constant rate can do. nanoGPT's Shakespeare example fine-tunes GPT-2 for 20 steps at a constant 0.00003.

## Go deeper

### How large is the jumping?

Take one weight whose best value is 0, in a valley with curvature 1. Its slope is `w`, and a random batch adds noise with an average square of 1. One step is `w - rate * (w + noise)`.

Call `D` the average squared distance from 0. In one step the distance shrinks by the factor `1 - rate`, so `D` shrinks by its square, and the noise adds `rate * rate`:

$$D_{\text{next}} = (1-\eta)^2 D + \eta^2$$

Here $\eta$ ("eta") is the rate. The jumping settles where `D` stays the same. Put $D$ on both sides, note that $1 - (1-\eta)^2 = \eta(2-\eta)$, and you get

$$D = \frac{\eta}{2-\eta}$$

For small rates this is about half the rate. Cut the rate by ten and the leftover error falls by about ten. It does not reach 0 at any constant rate.

<py-cell id="d1-hover" title="Harder 1 · the error that a constant rate cannot remove" uses="rate_plan">
<script type="text/x-python" data-part="starter">
def hover(rate, steps=40_000):
    """The average squared distance from the best value 0, once the start is forgotten."""
    w, roll, total = 0.0, dice(5), 0.0
    for _ in range(steps):
        noisy_slope = w + bell(roll)
        w = ____                                     # one step of gradient descent
        total += w * w
    return total / steps

def predicted(rate):
    return ____                                      # the formula above

for rate in (0.5, 0.1, 0.01):
    print(f"rate {rate:<5} measured {hover(rate):.4f}   formula {predicted(rate):.4f}")
</script>
<script type="text/x-python" data-part="solution">
def hover(rate, steps=40_000):
    """The average squared distance from the best value 0, once the start is forgotten."""
    w, roll, total = 0.0, dice(5), 0.0
    for _ in range(steps):
        noisy_slope = w + bell(roll)
        w = w - rate * noisy_slope                   # one step of gradient descent
        total += w * w
    return total / steps

def predicted(rate):
    return rate / (2 - rate)                         # the formula above

for rate in (0.5, 0.1, 0.01):
    print(f"rate {rate:<5} measured {hover(rate):.4f}   formula {predicted(rate):.4f}")
</script>
<script type="text/x-python" data-part="check">
assert abs(predicted(1.0) - 1.0) < 1e-9 and abs(predicted(0.5) - 1 / 3) < 1e-9, f"For a rate of 0.5 the formula gives 0.5 / 1.5 = 0.333. Yours gives {predicted(0.5):.3f}."
_h = hover(0.1)
assert _h < 1, "The distance grows. Step against the slope: w - rate * noisy_slope."
assert abs(_h - 0.0526) < 0.004, f"At rate 0.1 the measured value should be near 0.053. Yours is {_h:.4f}. Use the noisy slope and the whole rate."
</script>
<div data-hint>The update is the one you know: <code>w - rate * noisy_slope</code>.</div>
<div data-hint>The formula is <code>rate / (2 - rate)</code>. The brackets matter.</div>
</py-cell>

Measured: 0.3340, 0.0541 and 0.0055. Formula: 0.3333, 0.0526 and 0.0050. A real network has many weights and many curvatures, so there is no such neat formula for it. The direction holds: less rate, less leftover error, as in the race.

### Exercise: warm restarts

The cosine comes from the paper *SGDR*, and there it did more. The rate falls along the cosine, jumps back to the peak, and falls again, several times in one run. Each jump is a "warm restart": the weights stay, only the rate starts over. The authors report that this needs "2× to 4× fewer epochs" than the schedules then in use, on image tasks.

<py-cell id="d2-restarts" title="Harder 2 · jump back to the peak" uses="rate_plan">
<script type="text/x-python" data-part="starter">
import math

def with_restarts(step, cycle=500, peak=0.06, floor=0.0006):
    progress = ____                                  # 0 at steps 0, 500, 1000, ...
    return floor + 0.5 * (1 + math.cos(math.pi * progress)) * (peak - floor)

print([round(with_restarts(step), 4) for step in (0, 250, 499, 500, 750, 999, 1000)])
for cycle in (500, 1000, 2000):
    print("a restart every", cycle, "steps: error", round(off(train(lambda step: with_restarts(step, cycle))), 4))
</script>
<script type="text/x-python" data-part="solution">
import math

def with_restarts(step, cycle=500, peak=0.06, floor=0.0006):
    progress = (step % cycle) / cycle                # 0 at steps 0, 500, 1000, ...
    return floor + 0.5 * (1 + math.cos(math.pi * progress)) * (peak - floor)

print([round(with_restarts(step), 4) for step in (0, 250, 499, 500, 750, 999, 1000)])
for cycle in (500, 1000, 2000):
    print("a restart every", cycle, "steps: error", round(off(train(lambda step: with_restarts(step, cycle))), 4))
</script>
<script type="text/x-python" data-part="check">
assert abs(with_restarts(0) - 0.06) < 1e-9, "Step 0 should be at the peak."
assert abs(with_restarts(250) - 0.0303) < 1e-6, f"Step 250 is halfway through the first cycle: 0.0303. Yours is {with_restarts(250):.4f}. Divide by the cycle."
assert abs(with_restarts(500) - 0.06) < 1e-9, f"At step 500 the rate should jump back to 0.06. Yours is {with_restarts(500):.4f}. Which operator gives the remainder of a division?"
assert abs(with_restarts(750) - 0.0303) < 1e-6, "The second cycle should look like the first."
</script>
<div data-hint><code>%</code> gives the remainder: <code>750 % 500</code> is 250.</div>
<div data-hint><code>(step % cycle) / cycle</code></div>
</py-cell>

On our problem restarts do not help. The errors are 0.0275, 0.0271 and 0.0253, and the last has no restart inside the run. Over 40 starts the middle values were 0.044, 0.043 and 0.043. The runs in the table above use a single descent.

Restarts have one clear use: at the end of each cycle you hold a network that had its quiet phase, so you can stop there. With a single cosine you must finish the plan.

### Other shapes

| Shape | Rate after the warmup | Known from |
|---|---|---|
| Constant | stays at the peak | very short fine-tuning |
| Steps | divided by a fixed factor at chosen moments | PyTorch's `StepLR`, `MultiStepLR` |
| Linear | a straight line down | a simple baseline |
| Cosine | slow, fast, slow | GPT-3, Llama 3 405B, nanoGPT |
| 1 / √step | falls quickly at first, then ever more slowly | the 2017 Transformer |

The last one needs no planned length, which is its strength. It also never gives the run a real quiet phase.

### Why the start is the dangerous part

There are two reasons in the literature, and both may hold at once.

1. **The place.** Goyal and others, who trained with batches of 8,192 images, say that their rule for large rates breaks "when the network is changing rapidly", which is common early in training. They start low and raise the rate by a constant amount per step. They also tried a constant low rate followed by a jump, and found that leaving it "can cause the training error to spike".
2. **The optimiser.** Adam and AdamW divide each step by a running estimate of the usual slope size. After a few steps that estimate rests on very little data. Liu and others argue that warmup works because it keeps steps small until the estimate is good.

Our network has no Adam in it, so what you saw in Experiment 1 is the first reason. The same paper by Liu and others warns that there is no "guarantee that warmup would bring consistent improvements". We saw that too.

### The finder in practice

- Use the batch size of the real run. On our network the middle ceiling of 20 starts was 0.071 with batches of 1, 0.108 with 4 and 0.120 with 32.
- Throw the network away afterwards. It has been blown up. Start the real run from fresh weights.
- It looks only at the first few hundred steps. The Llama 3 team chose one starting rate from small experiments, for the part of the model that reads images, and reports that the findings "did not generalize well to very long training schedules". They had to lower the rate during training.

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| The loss explodes in the first steps | Peak too high, or no warmup | Print the rate of the first ten steps, and run the finder |
| The loss gets worse right after a resume | The step counter started at 0 again, so warmup and peak come back | Save the step with the weights, and log the rate |
| The first step does nothing | `step / warmup` is 0 at step 0 | Use `step + 1` |
| The loss is flat for most of the run | The plan ended early and the rate sits at the floor | Compare the plan's length with the run's |
| The loss is still noisy at the end | The plan is longer than the run | The last rate should be the floor |
| The whole plan is shifted by one | In PyTorch, `scheduler.step()` came before `optimizer.step()` | PyTorch warns that this "will skip the first value" of the schedule |

One more, with gradient accumulation (several small batches per weight update): count weight updates, not batches. With 4 batches per update, a schedule that is called per batch finishes in a quarter of the run.

### In production

- **Extending a finished run is not free.** The plan ended at the floor. Going on there changes little, and going back to the peak undoes part of the quiet phase before it helps. Decide the length first.
- **A bad loss in the middle of a cosine run is no verdict.** Much of the gain comes in the last part, when the rate falls, and a higher peak jumps more until then. Judge two runs when their plans end. If you must look earlier, compare them at the same share of their plan, and do not stop one on that alone. To decide sooner, give each a shorter but complete plan.
- **When a run explodes late**, the schedule may not be the cause. One bad batch can do it, and the fix for that is to limit the size of a single step: [gradient clipping](#/l/1-neural-networks/gradient-clipping).

### Harder exercises

1. Write the 2017 Transformer's shape: rise in a straight line for `warmup` steps, then fall with 1 / √step. Make the two meet at the peak. Race it against the cosine.
2. Save the network at step 1,000 of the plan. Continue it once with the right step number and once from step 0. Plot both errors.
3. Give `train` another batch size (`batch=1`, `batch=32`) and run the race again. Which plan gains most from the larger batch, and why?

### Interview questions

**Why warm up and then decay, and not one good constant rate?**
A constant rate must be small enough to settle and large enough to travel. A schedule separates the two. Warmup protects the first steps, when the loss bends sharply and an adaptive optimiser's estimates are still poor. In our race the plan ended at 0.026 and the best constant at 0.051.

**How do you choose the peak?**
Take a known setup's value if model, optimiser and batch size match. Otherwise run a finder for the ceiling, and compare two or three values clearly below it on short runs with a full schedule each.

**You double the batch size and keep the number of epochs. What happens to the schedule?**
There are half as many steps, so the warmup and total must be computed again, or the run stops while the rate is high. The peak may need a change too. Test it.

**A resumed run jumps to a higher loss. What do you check first?**
The learning rate after the resume. If the step was not restored, the run is warming up again towards the peak. Then check the optimiser's state and the place in the data.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Describe the usual schedule from the first to the last step, and what each part is for.

<div slot="answer">

A short straight climb (warmup), so that the first steps do not blow up. A peak clearly below the ceiling, to cover distance. Then a cosine down to a small floor, so that the jumping caused by random batches dies out.

</div>
</recall-q>
<recall-q id="r2">

What does a learning-rate finder do, and what does it not tell you?

<div slot="answer">

One short run in which the rate grows by a fixed factor at each step until the loss blows up. It gives the ceiling. It does not give the best rate: take a value clearly below, compare a few, and throw the finder's network away.

</div>
</recall-q>
<recall-q id="r3">

You stop a run at 2,000 steps, but its cosine was planned for 8,000. What went wrong, and how do you prevent it?

<div slot="answer">

The rate was still near the peak at the end, so the network never settled: 0.067 and not 0.026 in our run. Compute the plan's length from the real number of weight updates, in one place.

</div>
</recall-q>
</recall-set>

Next: [gradient clipping](#/l/1-neural-networks/gradient-clipping), for the single step that is far too large.

## Resources

<res-list ids="loshchilov-sgdr,smith-cyclical-lr,goyal-large-minibatch,pytorch-optim-schedulers,karpathy-nanogpt-train"></res-list>
