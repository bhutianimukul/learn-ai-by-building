---
id: 1-neural-networks/gradient-clipping
title: Gradient clipping
build: A tiny loop whose gradient explodes, the training run that one step destroys, and the one line that contains it.
minutes: 17
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["slope-by-nudging", "vectors"]
widget: gradient-clipping
sources:
  - Pascanu, Mikolov and Bengio, On the difficulty of training Recurrent Neural Networks | https://arxiv.org/abs/1211.5063 | 2012 (ICML 2013)
  - Brown et al., Language Models are Few-Shot Learners (GPT-3), appendix B | https://arxiv.org/abs/2005.14165 | 2020
  - Chowdhery et al., PaLM, Scaling Language Modeling with Pathways, section 5 | https://arxiv.org/abs/2204.02311 | 2022
  - Karpathy, nanoGPT, train.py | https://github.com/karpathy/nanoGPT/blob/master/train.py | opened 2026-12-26
  - PyTorch 2.16 documentation, clip_grad_norm_ | https://docs.pytorch.org/docs/2.16/generated/torch.nn.utils.clip_grad_norm_.html | opened 2026-12-26
  - PyTorch 2.16 documentation, Automatic Mixed Precision examples | https://docs.pytorch.org/docs/2.16/notes/amp_examples.html | opened 2026-12-26
---

A service that has run well for weeks can be taken down by one request that is a thousand times too large. So you put a limit on the size of a request. A training run has the same weak spot: one step that is far too long can throw away everything the steps before it learned. Gradient clipping is the size limit.

### What runs on this page

- **A very small model, for real**: two weights and one number that is fed back into the model 50 times. It comes from the 2013 paper that made clipping well known. Every step you see is computed on this page, in plain Python.
- **No language model runs.** What large training runs do is quoted from their papers.

## Predict

We trained this model for 200 steps with a constant learning rate of 0.3. For 74 steps the [[gradient]], the list of slopes, never had a size above 0.21. At step 74 the loss was 0.0005, almost perfect. At that same step the gradient had a size of 174.6.

<predict-q id="p-step" kind="choice">

What is the loss one step later, and at the end of the run?

- A little worse, then it recovers within a few steps
- Much worse, then it slowly recovers
- <span data-correct>Much worse, and it never recovers</span>

<div slot="reveal">

**0.49, and it stays at 0.49 until the end.** The step was 0.3 × 174.6 ≈ 52 long. The two weights had been near (5.1, −2.7), and landed at (−22.6, −47.1). Out there the ground is flat: the slopes are 0 to many decimals. A step is rate × slope, so the weights no longer move, and the run cannot get back by itself. The run is not noisy, it is dead. No error was raised.

</div>
</predict-q>

## Play

The map shows the loss for every pair of weights: the empty band is the good valley, and the more strongly a spot is filled in, the higher the loss. There is a **cliff**: a low valley right next to a high plateau. The line is the training run. Below the map is the size of the gradient at every step, on a scale where each line is ten times the one below.

1. Leave the limit **off**. Where does the run go, and which step sends it there?
2. Set the limit to **1**. What happens at that same step?
3. Now **10**, and then **0.01**. Both fail, in different ways.
4. Try another start.

<cliff-map id="cliff"></cliff-map>

The player opens the largest gradient of your run and shows where it came from.

<flow-player flow="one-long-step" input-from="#cliff" title="The largest gradient of your run, from cause to landing"></flow-player>

## The idea

### Where a huge gradient comes from

The model does this 50 times: `x = w * sigmoid(x) + b`. The [[sigmoid]] squeezes any number into the range 0 to 1. A network that reads a sequence and hands its own output to the next round works like this. It is called a [[recurrent network|recurrent-network]].

To find the slope of the loss, [backpropagation](#/l/1-neural-networks/backprop-build-micrograd-2) walks back through all 50 rounds, and at every round it multiplies by that round's local slope. Fifty multiplications in a row:

| Local slope of every round | After 50 rounds |
|---|---|
| 0.9 | 0.005 |
| 1 | 1 |
| 1.1 | 117 |

A little below 1 and the signal is gone: the [[vanishing gradient|vanishing-gradient]] you met in [weight initialisation](#/l/1-neural-networks/weight-initialisation). A little above 1 and it is an [[exploding gradient|exploding-gradient]].

<figure class="hand-note">
<svg viewBox="0 0 460 190" role="img" aria-label="A low valley beside a steep cliff. At the cliff the slope is huge, so an unclipped step flies off the page. A clipped step keeps its direction and lands close by.">
  <path class="ink" d="M20 40 L150 44 Q166 46 168 120 Q170 144 220 146 Q300 142 440 128"/>
  <text x="26" y="30" font-size="17">high plateau</text>
  <text x="250" y="172" font-size="17">the good valley</text>
  <path class="ink no" d="M174 132 Q270 20 436 24"/>
  <text x="262" y="24" font-size="17">rate × 174.6</text>
  <path class="ink hl" d="M174 134 Q190 104 212 130"/>
  <text x="208" y="110" font-size="17">rate × 1, same direction</text>
  <text x="44" y="112" font-size="17">the cliff</text>
</svg>
</figure>

The loss has a cliff at such places. A gradient tells you the direction and the steepness *right here*. On a cliff the steepness is huge and holds only for a hair's width. The step length is rate × steepness, so the update trusts the slope most exactly where it is valid for the shortest distance.

### The one line

Keep the direction. Limit the length. The length of a gradient is its [[norm|vector-length]]: square every slope, add them up, take the square root. If it is over the limit, scale the whole list down:

```python
grads = [g * limit / norm for g in grads]       # only when norm > limit
```

This is [[gradient clipping|gradient-clipping]]. Below the limit nothing changes at all.

<predict-q id="i-hand" kind="number" answer="0.6" accept="0.6|.6" tolerance="0.001">

The slopes are 3 and 4, and the limit is 1. What does the first slope become?

<div slot="reveal">

The norm is √(9 + 16) = 5. Everything is multiplied by 1/5, so 3 becomes **0.6** and 4 becomes 0.8. The new norm is 1, and the ratio 3 : 4 is untouched.

</div>
</predict-q>

A size limit on requests rejects the request. Clipping does not: the step is still taken, only shorter. There the comparison ends.

## Code along

Already loaded: `path(w, b)` gives the 51 values of x, `slopes(w, b)` the gradient, and `sigmoid`, `START`, `RATE` and `loss_at(w, b)`. `tidy` rounds a weight to 8 decimals, so that every computer walks the same path.

### Step 1: watch the blame grow

Walk back from round 50 and multiply by the local slope each time. The local slope of `w * sigmoid(x) + b` for x is `w * s * (1 - s)`, where `s` is `sigmoid(x)`.

<py-cell id="s1-blame" title="Step 1 · fifty multiplications" uses="cliff_loop">
<script type="text/x-python" data-part="starter">
def blame_back(w, b):
    """How much a change of x, k rounds before the end, moves the last x."""
    blame, seen = 1.0, [1.0]
    for x in reversed(path(w, b)[:-1]):
        s = sigmoid(x)
        blame = ____                                 # multiply by this round's local slope
        seen.append(blame)
    return seen

for name, w, b in (("where the run starts", 6.0, -2.75), ("at the cliff", 5.08649637, -2.66611906)):
    seen = blame_back(w, b)
    print(name)
    for k in (0, 10, 20, 30, 40, 50):
        print(f"   {k:2} rounds back: {seen[k]:.4g}")
</script>
<script type="text/x-python" data-part="solution">
def blame_back(w, b):
    """How much a change of x, k rounds before the end, moves the last x."""
    blame, seen = 1.0, [1.0]
    for x in reversed(path(w, b)[:-1]):
        s = sigmoid(x)
        blame = blame * w * s * (1 - s)              # multiply by this round's local slope
        seen.append(blame)
    return seen

for name, w, b in (("where the run starts", 6.0, -2.75), ("at the cliff", 5.08649637, -2.66611906)):
    seen = blame_back(w, b)
    print(name)
    for k in (0, 10, 20, 30, 40, 50):
        print(f"   {k:2} rounds back: {seen[k]:.4g}")
</script>
<script type="text/x-python" data-part="check">
_q, _c = blame_back(6.0, -2.75), blame_back(5.08649637, -2.66611906)
assert abs(_q[1] - 0.2832) < 0.001, f"One round back from the end, at the start of the run, the blame is 0.283. Yours is {_q[1]:.4g}. The local slope is w * s * (1 - s)."
assert _q[2] < _q[1], "The blame does not build up from round to round. Multiply the old blame by the local slope: blame * w * s * (1 - s)."
assert abs(_c[50] - 3118.6) < 5, f"At the cliff the blame should grow to about 3,119. Yours is {_c[50]:.4g}."
</script>
<div data-hint>The new blame is the old blame times the local slope.</div>
<div data-hint><code>blame * w * s * (1 - s)</code></div>
</py-cell>

At the start of the run, only the last few rounds count: ten rounds back almost nothing is left. At the cliff the same 50 rounds multiply the signal by **3,119**, about 1.17 per round. No single round looks wrong.

### Step 2: the clip

<py-cell id="s2-clip" title="Step 2 · same direction, limited length" uses="cliff_loop">
<script type="text/x-python" data-part="starter">
import math

def clip(grads, limit):
    length = ____                                    # the norm of the whole list
    if length <= limit:
        return grads
    return [____ for g in grads]                     # the same factor for every slope

print(clip([3.0, 4.0], 1.0))
print(clip([0.3, 0.4], 1.0))
print(clip([92.3, 148.2], 1.0))
</script>
<script type="text/x-python" data-part="solution">
import math

def clip(grads, limit):
    length = math.sqrt(sum(g * g for g in grads))    # the norm of the whole list
    if length <= limit:
        return grads
    return [g * limit / length for g in grads]       # the same factor for every slope

print(clip([3.0, 4.0], 1.0))
print(clip([0.3, 0.4], 1.0))
print(clip([92.3, 148.2], 1.0))
</script>
<script type="text/x-python" data-part="check">
_g = clip([3.0, 4.0], 1.0)
assert _g != [1.0, 1.0], "You cut each slope on its own. That turns the step: 3 and 4 became equal. Scale both by limit / length."
assert abs(_g[0] - 0.6) < 1e-9 and abs(_g[1] - 0.8) < 1e-9, f"[3, 4] with limit 1 should become [0.6, 0.8]. Yours: {_g}. The norm is the square root of 9 + 16."
assert clip([0.3, 0.4], 1.0) == [0.3, 0.4], "A gradient below the limit must stay as it is."
_n = clip([-3.0, 4.0], 2.0)
assert abs(_n[0] + 1.2) < 1e-9 and abs(_n[1] - 1.6) < 1e-9, f"[-3, 4] with limit 2 should become [-1.2, 1.6]. Yours: {_n}. Square the slopes, so that minus signs do not matter, and multiply by limit."
</script>
<div data-hint><code>math.sqrt(sum(g * g for g in grads))</code></div>
<div data-hint>Each slope becomes <code>g * limit / length</code>.</div>
</py-cell>

### Step 3: put it in the loop

The clip has one right place: after the slopes are known and before the weights move. Note that we log the size *before* clipping.

<py-cell id="s3-loop" title="Step 3 · the same run, without and with" uses="cliff_loop" needs="s2-clip">
<script type="text/x-python" data-part="starter">
def train(limit=None):
    w, b = START
    sizes = []
    for step in range(200):
        grads = slopes(w, b)
        sizes.append(size(grads))                    # log the real size
        if limit is not None:
            grads = ____
        w, b = tidy(w - RATE * grads[0]), tidy(b - RATE * grads[1])
    return w, b, sizes

for limit in (None, 1.0):
    w, b, sizes = train(limit)
    typical, largest = sorted(sizes[:74])[37], max(sizes)
    clipped = 0 if limit is None else sum(s > limit for s in sizes)
    print(f"limit {limit}: loss {loss_at(w, b):.4f} at ({w:.2f}, {b:.2f})")
    print(f"   typical size {typical:.3f}, largest {largest:.1f} at step {sizes.index(largest)}, clipped {clipped} of 200")
</script>
<script type="text/x-python" data-part="solution">
def train(limit=None):
    w, b = START
    sizes = []
    for step in range(200):
        grads = slopes(w, b)
        sizes.append(size(grads))                    # log the real size
        if limit is not None:
            grads = clip(grads, limit)
        w, b = tidy(w - RATE * grads[0]), tidy(b - RATE * grads[1])
    return w, b, sizes

for limit in (None, 1.0):
    w, b, sizes = train(limit)
    typical, largest = sorted(sizes[:74])[37], max(sizes)
    clipped = 0 if limit is None else sum(s > limit for s in sizes)
    print(f"limit {limit}: loss {loss_at(w, b):.4f} at ({w:.2f}, {b:.2f})")
    print(f"   typical size {typical:.3f}, largest {largest:.1f} at step {sizes.index(largest)}, clipped {clipped} of 200")
</script>
<script type="text/x-python" data-part="check">
_w, _b, _s = train(1.0)
assert loss_at(_w, _b) < 0.1, f"With the limit the run should survive. Yours ends at a loss of {loss_at(_w, _b):.2f}. Clip the slopes, and pass the limit."
assert abs(loss_at(_w, _b) - 0.0006) < 0.0005, f"The clipped run should end at a loss of about 0.0006. Yours: {loss_at(_w, _b):.4f}. Use the limit that train was given."
assert max(_s) > 100, "The logged sizes are the clipped ones. Log first, then clip: otherwise you never see the spike."
</script>
<div data-hint>You wrote the function in step 2. It takes the slopes and the limit.</div>
<div data-hint><code>clip(grads, limit)</code></div>
</py-cell>

Both runs are identical up to step 74. Then the first takes a step of length 52 and dies. The second takes a step of length 0.3, climbs to a loss of 0.396 for a while, and comes back. Three of 200 steps were clipped. Together they decide the run.

That climb matters: **clipping does not prevent a bad step. It keeps you close enough to return.**

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 190" role="img" aria-label="The order of one training step: slopes, log the size, clip, move the weights.">
  <text x="20" y="34" font-size="19">1  slopes</text>
  <text x="20" y="72" font-size="19">2  log the size</text>
  <text x="20" y="110" font-size="19">3  clip</text>
  <text x="20" y="148" font-size="19">4  move the weights</text>
  <path class="ink hl" d="M16 118 Q46 122 80 116"/>
  <path class="ink" d="M190 66 Q226 84 196 104 M206 100 L195 104 L200 93"/>
  <text x="150" y="180" font-size="16" class="soft">never the other way</text>
</svg>
</figure>

## Break it

<break-it id="b1">

**Experiment 1: how high should the limit be?** Twenty starting points on both sides of the cliff, 200 steps each. A run counts as good when it ends with a loss below 0.01. Without clipping, 4 of 20 are good.

<predict-q id="b1-p" kind="choice">

Typical gradients here have a size of about 0.1. Which limit gives the most good runs?

- 0.01: the safest, since every step is tiny
- 0.1: the typical size
- <span data-correct>1: well above typical, far below a spike</span>
- 10: it touches only the very worst steps

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · four limits, twenty starts" uses="cliff_loop" needs="s2-clip">
<script type="text/x-python" data-part="starter">
for limit in (0.01, 0.1, 1.0, 10.0):
    ends = [descend(lambda g: clip(g, limit), start=start)[-1][2] for start in STARTS]
    good = sum(loss < 0.01 for loss in ends)
    print(f"limit {limit:<5} {good:2} of {len(ends)} good  " + "#" * good)
</script>
</py-cell>

<div slot="why">

The counts are **3, 14, 18 and 4**.

- **0.01 is a slow run in disguise.** Nearly every step is clipped, so nearly every step has the same length: 0.3 × 0.01 = 0.003. In 200 steps you can travel 0.6 at most. Most runs do not arrive.
- **10 is no protection.** A step of 0.3 × 10 = 3 still jumps out of the valley. It does as badly as no limit at all.
- **1** leaves ordinary steps alone and cuts the spikes.

This is one small problem with one learning rate, so do not copy the number. Copy the method: log the sizes, find the typical one, set the limit several times above it. What a limit allows is `rate × limit`. If you change the rate, the longest step changes too.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: the gradient is infinite.** A number overflows somewhere in the network, and one slope becomes `inf`, Python's infinity. Clipping is on, with limit 1.

<predict-q id="b2-p" kind="choice">

What does the clip make of it?

- A step of length 1, as always
- A step of 0: the norm is infinite, so everything is scaled to 0
- <span data-correct>Weights that are no longer numbers</span>

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · one infinite slope" uses="cliff_loop" needs="s2-clip">
<script type="text/x-python" data-part="starter">
import math

print("one inf:", clip([0.3, math.inf, -0.2], 1.0))
print("one nan:", clip([0.3, math.nan, -0.2], 1.0))

for guard in (False, True):
    w, b = START
    skipped = 0
    for step in range(60):
        grads = slopes(w, b)
        if step == 30:
            grads = [math.inf, grads[1]]             # the overflow
        if guard and not math.isfinite(size(grads)):
            skipped += 1
            continue                                 # do not touch the weights
        grads = clip(grads, 1.0)
        w, b = w - RATE * grads[0], b - RATE * grads[1]
    print(f"guard {guard}: w = {w:.3f}, b = {b:.3f}, skipped {skipped}")
</script>
</py-cell>

<div slot="why">

The healthy slopes do become 0. But the infinite one becomes infinity ÷ infinity, and that has no answer: Python gives `nan`, "not a number". With one `nan` in the list, the norm is `nan` too, and *every* slope turns into `nan`. After the step so do the weights, and every later step keeps them that way.

**Clipping is a limit on size, not a check for validity.** You need both: if the norm is not finite, skip the step and leave the weights alone. Count the skipped steps and raise an alert when they are more than a rare event. In PyTorch, `clip_grad_norm_` does not stop for this by default; its option `error_if_nonfinite=True` makes it raise an error.

</div>
</break-it>

## In real models

<right-now checked="2026-12-26">

**Limits that were published.** <claim-tag kind="documented"></claim-tag>

| Run | What the source says |
|---|---|
| GPT-3, 2020 | "we clip the global norm of the gradient at 1.0" |
| PaLM, 2022 | "global norm gradient clipping … with a value of 1.0 for all models" |
| nanoGPT, defaults | `grad_clip = 1.0`, with the comment "or disable if == 0.0" |

Sources: [GPT-3, appendix B](https://arxiv.org/abs/2005.14165) · [PaLM, section 5](https://arxiv.org/abs/2204.02311) · [nanoGPT](https://github.com/karpathy/nanoGPT/blob/master/train.py)

</right-now>

- **"Global" means one norm for all weights together.** PyTorch computes it "as if the norms of the individual gradients were concatenated into a single vector". So one factor scales everything, and the direction of the whole step survives.
- **It is not only for recurrent networks.** These three are Transformers. They have no 50 rounds with the same weight, but they have many layers, and rare batches that hit a sharp place.
- **The number 1.0 is a habit, not a law.** It belongs to their models, losses and optimisers. The fact that our toy also liked 1 is a coincidence.
- **Clipping did not make PaLM's training calm.** For the largest model the authors "observed spikes in the loss roughly 20 times during training, despite the fact that gradient clipping was enabled". They went back to a checkpoint from about 100 steps before the spike and skipped 200 to 500 batches. The same batches did not cause a spike when they met other weights.

**What to do with this as an engineer**

1. Always log the norm before clipping, next to the loss and the learning rate. It costs nothing: you compute it anyway.
2. Watch the *share* of clipped steps. A few in a hundred: a guard rail. Nearly all: the limit is now setting your step length, and your learning rate no longer means what you think.
3. Keep checkpoints. The last defence against a spike is to go back.

## Go deeper

### When does it explode? The condition

Take the simplest loop, `x = w * x`. After T rounds the slope of the last x for the first is $w^T$. It explodes when |w| > 1 and vanishes when |w| < 1. With many numbers in x, w is a matrix, and the role of |w| is played by its largest [[eigenvalue]]: the strongest factor by which the matrix stretches any direction that it does not turn.

Our loop has a sigmoid in it, so each round multiplies by `w * s * (1 - s)`. The product `s * (1 - s)` is at most 1/4, at s = 0.5. So a round can multiply by more than 1 only when

$$\frac{w}{4} > 1, \quad\text{that is}\quad w > 4.$$

This is the paper's condition, and it is **necessary but not sufficient**. The run started at w = 6, well above 4, and its blame vanished: x had moved to a place where the sigmoid is flat, and there `s * (1 - s)` is tiny. At the cliff, x stays near 0.5 for more than thirty rounds, as if undecided whether to go up or down. Each of those rounds multiplies by a little more than 1. That indecision *is* the cliff: a hair more b, and x ends high. A hair less, and it ends low.

So exploding gradients are a property of a place, not of a model. That is why a run can look healthy for days and then hit one.

### Exercise: by value or by norm?

There is a second kind of clipping. **Clip by value** cuts each slope on its own into the range −limit to limit. In PyTorch it is `clip_grad_value_`. Compare what the two do to the direction.

<py-cell id="d1-value" title="Harder 1 · which one turns the step?" uses="cliff_loop" needs="s2-clip">
<script type="text/x-python" data-part="starter">
import math

def clip_value(grads, limit):
    return [____ for g in grads]                     # each slope alone, into -limit ... limit

def turned(a, b):
    """The angle between two steps, in degrees."""
    cosine = ____                                    # dot product, divided by both lengths
    return math.degrees(math.acos(min(1.0, cosine)))

grads = [40.0, 0.5]
for name, new in (("by value", clip_value(grads, 1.0)), ("by norm", clip(grads, 1.0))):
    print(f"{name}: {[round(g, 4) for g in new]}  turned by {turned(grads, new):.1f} degrees")
</script>
<script type="text/x-python" data-part="solution">
import math

def clip_value(grads, limit):
    return [max(-limit, min(limit, g)) for g in grads]      # each slope alone, into -limit ... limit

def turned(a, b):
    """The angle between two steps, in degrees."""
    cosine = sum(x * y for x, y in zip(a, b)) / (size(a) * size(b))      # dot product, divided by both lengths
    return math.degrees(math.acos(min(1.0, cosine)))

grads = [40.0, 0.5]
for name, new in (("by value", clip_value(grads, 1.0)), ("by norm", clip(grads, 1.0))):
    print(f"{name}: {[round(g, 4) for g in new]}  turned by {turned(grads, new):.1f} degrees")
</script>
<script type="text/x-python" data-part="check">
assert clip_value([-7.0, 0.5, 3.0], 1.0) == [-1.0, 0.5, 1.0], f"[-7, 0.5, 3] with limit 1 should become [-1, 0.5, 1]. Yours: {clip_value([-7.0, 0.5, 3.0], 1.0)}. Mind the negative side."
assert abs(turned([1.0, 0.0], [0.0, 2.0]) - 90) < 1e-6, f"[1, 0] and [0, 2] stand at 90 degrees. Yours: {turned([1.0, 0.0], [0.0, 2.0]):.1f}."
assert abs(turned([1.0, 0.0], [3.0, 3.0]) - 45) < 1e-6, f"[1, 0] and [3, 3] are 45 degrees apart. Yours: {turned([1.0, 0.0], [3.0, 3.0]):.1f}. Divide by both lengths, size(a) * size(b)."
</script>
<div data-hint>A cut on both sides: <code>max(-limit, min(limit, g))</code>.</div>
<div data-hint>The cosine from the lesson on dot products: the products added up, divided by <code>size(a) * size(b)</code>.</div>
</py-cell>

By value the step turns by **25.8 degrees**: the slopes were 80 to 1 and are now 2 to 1. By norm it does not turn. The 2013 paper chose the norm for its cleaner theory and says that in practice the two behave similarly. By value has one advantage: a single broken slope does not shrink all the others. The runs in the table above use the global norm.

<figure class="hand-note">
<svg viewBox="0 0 440 170" role="img" aria-label="A long flat arrow is the gradient. By norm it becomes a short arrow in the same direction. By value it becomes a short arrow that points somewhere else.">
  <path class="ink" d="M24 60 L404 52 M390 44 L406 52 L391 61"/>
  <text x="150" y="38" font-size="18">the gradient</text>
  <path class="ink hl" d="M24 112 L104 110 M92 102 L106 110 L93 118"/>
  <text x="24" y="148" font-size="18">by norm: shorter</text>
  <path class="ink no" d="M240 122 L312 88 M297 87 L313 87 L304 101"/>
  <text x="240" y="148" font-size="18">by value: turned</text>
</svg>
</figure>

There is a middle way, one norm per layer. It protects healthy layers from a broken one, and it turns the overall step a little.

### Adam already divides by the size. Why clip?

[[Adam|adam-optimiser]] is a widely used optimiser, the rule that turns slopes into steps. GPT-3 was trained with it. It keeps two running averages for each weight: one of the slope and one of its square. The step is the first divided by the root of the second. If all slopes become a thousand times larger, its steps stay the same. So is clipping pointless with Adam?

Give it slopes of 1 for 1,000 steps, one spike of 1,000, and then slopes of 1 again.

<py-cell id="d2-adam" title="Harder 2 · what Adam remembers" uses="cliff_loop">
<script type="text/x-python" data-part="starter">
import math

def adam_steps(grads, rate=0.001, keep1=0.9, keep2=0.999):
    mean = square = 0.0
    steps = []
    for t, g in enumerate(grads, 1):
        mean = keep1 * mean + (1 - keep1) * g
        square = ____                                # the same running average, for g * g, with keep2
        mean_fair = mean / (1 - keep1 ** t)          # corrects for the start at 0
        square_fair = square / (1 - keep2 ** t)
        steps.append(rate * mean_fair / (math.sqrt(square_fair) + 1e-8))
    return steps

grads = [1.0] * 1000 + [1000.0] + [1.0] * 8000
raw = adam_steps(grads)
safe = adam_steps(____)                              # the same slopes, none above 5
for later in (0, 50, 500, 2000):
    print(f"{later:4} steps after the spike: {raw[1000 + later] / 0.001:.3f} of a normal step, clipped {safe[1000 + later] / 0.001:.3f}")
</script>
<script type="text/x-python" data-part="solution">
import math

def adam_steps(grads, rate=0.001, keep1=0.9, keep2=0.999):
    mean = square = 0.0
    steps = []
    for t, g in enumerate(grads, 1):
        mean = keep1 * mean + (1 - keep1) * g
        square = keep2 * square + (1 - keep2) * g * g      # the same running average, for g * g, with keep2
        mean_fair = mean / (1 - keep1 ** t)          # corrects for the start at 0
        square_fair = square / (1 - keep2 ** t)
        steps.append(rate * mean_fair / (math.sqrt(square_fair) + 1e-8))
    return steps

grads = [1.0] * 1000 + [1000.0] + [1.0] * 8000
raw = adam_steps(grads)
safe = adam_steps([min(g, 5.0) for g in grads])      # the same slopes, none above 5
for later in (0, 50, 500, 2000):
    print(f"{later:4} steps after the spike: {raw[1000 + later] / 0.001:.3f} of a normal step, clipped {safe[1000 + later] / 0.001:.3f}")
</script>
<script type="text/x-python" data-part="check">
_a = adam_steps([2.0] * 10)
assert abs(_a[-1] - 0.001) < 1e-6, f"With equal slopes, Adam's step equals the rate, 0.001. Yours is {_a[-1]:.6f}. The average of squares is keep2 * square + (1 - keep2) * g * g."
assert abs(raw[1050] / 0.001 - 0.040) < 0.002, f"50 steps after the spike the unclipped step should be 0.040 of normal. Yours: {raw[1050] / 0.001:.3f}."
assert abs(safe[1050] / 0.001 - 0.985) < 0.002, f"With slopes limited to 5 it should be 0.985 of normal. Yours: {safe[1050] / 0.001:.3f}. Limit every slope with min(g, 5.0)."
</script>
<div data-hint>Copy the line for <code>mean</code>, with <code>keep2</code> and <code>g * g</code>.</div>
<div data-hint>All slopes here are positive, so <code>[min(g, 5.0) for g in grads]</code> is enough.</div>
</py-cell>

The spike itself does little harm: that step is 2.5 times normal. The harm comes after. The running average of squares takes in a thousandth of the spike's square, a million, so it jumps from 1 to about 1,000. It forgets that by only a thousandth per step. Fifty steps later the weight moves at **4%** of its normal speed, and 2,000 steps later at 8%. It takes more than 5,800 steps to get back to half speed. With slopes limited to 5, it runs at 98.5% after fifty steps.

So with plain gradient descent clipping protects the *weights*, and with Adam it also protects the *optimiser's memory*. It must happen before Adam sees the slopes.

### The right place in a real loop

A real training step has more parts, and the clip belongs at one place among them:

1. Run the batch, or several small batches one after the other, and add up the slopes ([gradient accumulation](#/l/1-neural-networks/gradient-descent)).
2. Average them, also over machines.
3. **Unscale.** Training with 16-bit numbers often multiplies the loss by a large factor, so that small slopes do not round to 0. Every slope is then too large by that factor.
4. Take the norm, log it, check that it is finite, clip.
5. Let the optimiser move the weights. Clear the slopes.

Suppose you clip before you unscale. The factor is 65,536, the true norm is 0.5 and the limit 1. The scaled norm is 32,768, so it is cut to 1, and unscaling leaves a norm of 1 ÷ 65,536 = 0.000015. Nothing crashes, and the model hardly learns. In PyTorch the fix is one line, `scaler.unscale_(optimizer)`, before the clip. We did not run PyTorch for this lesson; the order is from its documentation and from nanoGPT.

### What clipping costs

Clipping is not neutral. Suppose nine small batches say "slope −1" and one says "+20". Their average is +1.1. Clip each batch at 1 before you average, and you get (−9 + 1) ÷ 10 = **−0.8**: the opposite direction. If the rare batch is a broken row, that is a gift. If it is your rare but important case, you have told the model to ignore it.

So look at what gets clipped. Save the ids of the batches behind the largest norms. In ordinary data work those rows are the first place to look for a wrong unit, a duplicated document or a label in the wrong column.

### What clipping does not fix

| Problem | Why clipping does not help | What does |
|---|---|---|
| Vanishing gradients | It only shortens. It cannot lift 0.00001 | [Initialisation](#/l/1-neural-networks/weight-initialisation), other architectures |
| A learning rate that is too high | Steps of `rate × limit` still overshoot | A [lower rate or a schedule](#/l/1-neural-networks/learning-rate-schedules) |
| `inf` and `nan` | They are not a size | Skip the step, find the overflow |
| Bad data | It hides the symptom | Look at the batch |

### Common bugs

| What you see | Likely cause | How to check |
|---|---|---|
| Clipping is on and changes nothing | It runs after the optimiser's step, or on slopes that were already cleared | Print the norm right before the step |
| The logged norm never exceeds the limit | You log it after clipping | Log the value from before. PyTorch's function returns it |
| The model hardly learns with 16-bit training | Clipped before unscaling | Compare the norm with a run in 32 bits |
| Almost every step is clipped | The limit is below the typical norm, or the loss is a sum and not an average | Compare the limit with the middle value of the logged norms |
| All weights are `nan` | One infinite slope went through the clip | Check that the norm is finite, before the step |
| The step is smaller in a bigger model | A norm grows with the number of weights | Log typical norms again after every change of model |

About the last row: a million slopes of 0.001 each have a norm of √(1,000,000 × 0.000001) = 1. Ten thousand of them have a norm of 0.1. A limit belongs to one model.

### Harder exercises

1. Extend `clip` to a list of layers, each with its own list of slopes, with one global norm. Then write the version with one norm per layer, and find an input where they differ most.
2. Set the limit automatically: twice the middle value of the last 50 norms. Test it on the 20 starting points. What happens at the very first steps?
3. Lower `RATE` to 0.03 and drop the clipping. How many starts are good after 200 steps, and after 2,000?

### Interview questions

**What is gradient clipping, and why by norm?**
If the norm of the whole gradient is over a limit, multiply the gradient by limit ÷ norm. The direction stays and the length is bounded, so no single step is longer than rate × limit (with plain gradient descent). By value would bend the direction.

**How do you choose the limit?**
Log the norms of a healthy stretch and set the limit several times above the typical value, or start from a known setup for the same model. Then watch the share of clipped steps. In our experiment one tenth of the typical value and a hundred times the typical value both failed.

**The loss spiked although clipping was on. What now?**
Check the logged norm, the learning rate and the batch of that step. Go back to a checkpoint before the spike and skip those batches, as the PaLM team did. If it returns, lower the rate, or look for overflow.

**Adam normalises its steps. Is clipping then useless?**
No. A spike stays in its running average of squares for thousands of steps and makes all later steps too small. Clipping keeps it out.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

Why can a gradient become huge although no single part of the network looks wrong?

<div slot="answer">

Backpropagation multiplies one local slope per round or layer. Factors just above 1 multiply up: 1.1 fifty times is 117, and at our cliff the product was 3,119.

</div>
</recall-q>
<recall-q id="r2">

Write the clip in one line, and say what it keeps and what it changes.

<div slot="answer">

If norm > limit: every slope × limit ÷ norm. It keeps the direction and limits the length. Below the limit nothing changes. It comes after the slopes (and after unscaling), and before the optimiser's step.

</div>
</recall-q>
<recall-q id="r3">

What goes wrong with a limit that is far too low, and with one that is far too high?

<div slot="answer">

Too low: every step is clipped, so all steps have the same small length and the run does not arrive. Too high: a spike still jumps out of the valley. Set it several times above the typical norm.

</div>
</recall-q>
</recall-set>

Next: [PyTorch 1: tensors and shapes](#/l/1-neural-networks/pytorch-tensors-and-shapes), where these loops become a few library calls.

## Resources

<res-list ids="pascanu-difficulty-rnn,karpathy-nanogpt-train,pytorch-clip-grad-norm,palm-paper"></res-list>
