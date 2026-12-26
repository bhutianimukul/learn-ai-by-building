---
id: 1-neural-networks/derivatives-by-nudging
title: Derivatives by nudging numbers
build: A function that measures any slope by nudging, one slope for each knob of a small model, one step of training with them, and the chain rule on a two-step function.
minutes: 18
moving: false
checked: 2026-12-26
review_after: 2027-06-24
needs: ["weights"]
widget: derivatives-by-nudging
sources:
  - Karpathy, The spelled-out intro to neural networks and backpropagation (building micrograd) | https://www.youtube.com/watch?v=VMj-3S1tku0 | 2022-08-16
  - Karpathy, micrograd (README) | https://github.com/karpathy/micrograd | opened 2026-12-26
  - Goodfellow, Bengio and Courville, Deep Learning, chapter 4 (section 4.3) | https://www.deeplearningbook.org/contents/numerical.html | 2016
  - Stanford CS231n, Neural Networks Part 3 (gradient checks) | https://cs231n.github.io/neural-networks-3/ | opened 2026-12-26
  - PyTorch 2.16, gradcheck | https://docs.pytorch.org/docs/2.16/generated/torch.autograd.gradcheck.gradcheck.html | opened 2026-12-26
---

A model has a number inside it, a weight, and it makes a wrong prediction. Should the weight go up or down, and does this weight matter much? You can answer both without any calculus: change the weight a little, run the model again, and look. The answer is one number, the **slope**. Training a neural network is mostly the work of finding that number for every weight.

### What runs on this page

Everything is computed by plain Python in your browser. The main model has two weights and one example, so you can check it by hand. No trained model is used.

## Predict

`f(x) = x * x`. At `x = 3` it gives 9. Now nudge `x` up by a tiny amount, to 3.001.

<predict-q id="p-square" kind="number" answer="6" tolerance="0.05">

The output moves too. About how many times bigger is its move than the nudge?

<div slot="reveal">

**About 6 times.** 3.001 × 3.001 = 9.006001. The input moved by 0.001 and the output by 0.006001, and 0.006001 ÷ 0.001 = 6.001.

That ratio is the slope of `f` at 3. School calls it the [[derivative]] and gets it with rules. You got it with two calls and a division. At another `x` the answer is different: at `x = 5` it is about 10.

</div>
</predict-q>

## Play

This model makes one prediction: `prediction = w × 2 + 1`. The right answer is 10. The [[loss]] is how wrong it is, squared: `(prediction − 10)²`. Squaring makes a miss on either side count as positive. The curve shows the loss for every weight `w`. Three things to try:

1. At `w = 3`, change the nudge from 1 down to 0.01. The straight line goes through the two points that were measured. Where does the slope settle?
2. Set the nudge back to 1 and choose **both ways**. What is the slope now?
3. Press **One step downhill** several times. Why do the steps get smaller?

<nudge-bench id="bench"></nudge-bench>

The player follows one nudge from your settings through both steps of the model.

<flow-player flow="two-ratios" input-from="#bench" title="One nudge, two ratios"></flow-player>

## The idea

### A slope is an exchange rate

<figure class="hand-note" data-side="margin">
<svg viewBox="0 0 300 230" role="img" aria-label="Slope equals how far the output moved, divided by how far you moved the input. The sign says which way, the size says how much it matters.">
  <text x="14" y="36" font-size="20">slope  =</text>
  <text x="104" y="24" font-size="19">output moved</text>
  <path class="ink" d="M102 32 L230 32"/>
  <text x="104" y="54" font-size="19">input moved</text>
  <path class="ink hl" d="M12 66 Q120 73 232 65"/>
  <text x="14" y="104" font-size="18">+  they move together</text>
  <text x="14" y="132" font-size="18">−  they move opposite ways</text>
  <text x="14" y="160" font-size="18">0  nothing happens here</text>
  <text x="14" y="196" font-size="16" class="soft">sign: which way.</text>
  <text x="14" y="218" font-size="16" class="soft">size: how much it matters.</text>
</svg>
</figure>

If a slope is 6, one unit of input buys about 6 units of output, as long as you buy very little. The rate changes as you move, so a slope belongs to a place: "the slope of `f` at 3".

The sign tells you which way to go. We want the loss to go **down**. If the slope is positive, raising the weight raises the loss, so lower the weight. If it is negative, raise the weight. In short: **move against the slope**.

The nudge has a traditional name in code, `h`. A big `h` gives a blurred answer, because the rate changed on the way. For `x * x` at 3:

| `h` | slope measured |
|---|---|
| 1 | 7 |
| 0.1 | 6.1 |
| 0.01 | 6.01 |
| 0.001 | 6.001 |

The number it settles on, 6, is the derivative. Nudging gives you a close estimate of it.

### Two steps in a row: the ratios multiply

Our model has two steps. The weight makes a prediction, and the prediction makes a loss. Follow a nudge.

<figure class="hand-note">
<svg viewBox="0 0 460 170" role="img" aria-label="A nudge of w is multiplied by 2 on its way to the prediction, and by minus 6 on its way to the loss. Together: minus 12.">
  <text x="14" y="50" font-size="23">w</text>
  <path class="ink" d="M40 43 L140 43 M130 36 L142 43 L130 50"/>
  <text x="74" y="32" font-size="19">× 2</text>
  <text x="152" y="50" font-size="21">prediction</text>
  <path class="ink" d="M258 43 L356 43 M346 36 L358 43 L346 50"/>
  <text x="284" y="32" font-size="19">× −6</text>
  <text x="368" y="50" font-size="21">loss</text>
  <text x="120" y="104" font-size="23">2 × −6 = −12</text>
  <path class="ink hl" d="M118 113 Q190 120 262 112"/>
  <text x="14" y="146" font-size="16" class="soft">gears: the second turns 2 for 1, the third −6 for 1.</text>
  <text x="14" y="165" font-size="16" class="soft">the numbers are for w = 3.</text>
</svg>
</figure>

<predict-q id="p-chain" kind="number" answer="-12">

At `w = 3` the prediction moves 2 for every 1 that `w` moves. The loss moves −6 for every 1 that the prediction moves. How far does the loss move for every 1 that `w` moves, if the nudge is tiny?

<div slot="reveal">

**−12.** Multiply: 2 × −6. This is the [[chain rule|chain-rule]]. It is like changing euros to dollars and dollars to yen: you multiply the two rates.

</div>
</predict-q>

A deep network is hundreds of steps in a row. The chain rule is why nobody needs a formula for the whole thing. It is enough to know the ratio of each small step.

## Code along

Four steps. Replace each `____` and press **Run**. Already loaded: `predict(w, b)`, which is `w * 2 + b`; `miss(prediction)`, which is `(prediction - 10) ** 2`; and `loss([w, b])`, which does both.

### Step 1: nudge up and divide

A function can be passed to a function, as a callback is. So `slope_up` takes any `f`.

<py-cell id="s1-up" title="Step 1 · slope by nudging up" uses="nudge">
<script type="text/x-python" data-part="starter">
def slope_up(f, x, h):
    moved = ____                 # how far the output moves when x moves by h
    return ____                  # per unit of nudge

def square(x):
    return x * x

for h in [1, 0.1, 0.01, 0.001]:
    print(f"h = {h:<6} slope of x*x at 3: {slope_up(square, 3, h):.4f}")
</script>
<script type="text/x-python" data-part="solution">
def slope_up(f, x, h):
    moved = f(x + h) - f(x)      # how far the output moves when x moves by h
    return moved / h             # per unit of nudge

def square(x):
    return x * x

for h in [1, 0.1, 0.01, 0.001]:
    print(f"h = {h:<6} slope of x*x at 3: {slope_up(square, 3, h):.4f}")
</script>
<script type="text/x-python" data-part="check">
_s = slope_up(lambda x: x * x, 3, 0.001)
assert isinstance(_s, (int, float)), f"slope_up should return a number. It returned {_s!r}."
assert abs(_s + 6.001) > 1e-6, "You returned -6.001: the subtraction is the wrong way round. Take the new output minus the old one, so that a rising function has a positive slope."
assert abs(_s - 0.006001) > 1e-6, "You returned 0.006, which is how far the output moved. A slope is a ratio: divide by the nudge h."
assert abs(_s - 6.001) < 1e-6, f"For x*x at 3 with h = 0.001 the slope is (9.006001 - 9) / 0.001 = 6.001. Yours is {_s}."
assert abs(slope_up(lambda x: 5 * x + 2, 7, 0.5) - 5) < 1e-9, "5*x + 2 rises 5 for every 1, everywhere. Yours gives something else, so check that you use f and h, not fixed numbers."
</script>
<div data-hint>The new output is <code>f(x + h)</code>. The old one is <code>f(x)</code>.</div>
<div data-hint><code>moved = f(x + h) - f(x)</code>, then <code>moved / h</code>.</div>
</py-cell>

### Step 2: nudge both ways

Going up only, the measurement leans towards the upper side. Measure one nudge below and one above instead, and most of that lean cancels.

<py-cell id="s2-both" title="Step 2 · both ways" uses="nudge" needs="s1-up">
<script type="text/x-python" data-part="starter">
def slope(f, x, h=1e-5):         # 1e-5 is 0.00001
    return (____ - ____) / ____

def cube(x):
    return x ** 3                # the true slope at 2 is 12

for h in [0.1, 0.01]:
    print(f"h = {h:<5} up only {slope_up(cube, 2, h):.4f}   both ways {slope(cube, 2, h):.4f}")
print("with the default h:", round(slope(cube, 2), 6))
</script>
<script type="text/x-python" data-part="solution">
def slope(f, x, h=1e-5):         # 1e-5 is 0.00001
    return (f(x + h) - f(x - h)) / (2 * h)

def cube(x):
    return x ** 3                # the true slope at 2 is 12

for h in [0.1, 0.01]:
    print(f"h = {h:<5} up only {slope_up(cube, 2, h):.4f}   both ways {slope(cube, 2, h):.4f}")
print("with the default h:", round(slope(cube, 2), 6))
</script>
<script type="text/x-python" data-part="check">
_s = slope(lambda x: x ** 3, 2, 0.1)
assert abs(_s - 24.02) > 1e-6, "You got 24.02, twice the answer. From x - h to x + h is a distance of 2 * h, so divide by that."
assert abs(_s - 0.1201) > 1e-6, "You got 0.1201. Python reads `/ 2 * h` as `(... / 2) * h`. Put brackets around it: / (2 * h)."
assert abs(_s + 12.01) > 1e-6, "The sign is flipped. Take the upper output minus the lower one."
assert abs(_s - 12.61) > 1e-6, "You got 12.61, the answer for nudging up only. The second output should be one nudge below x: f(x - h)."
assert abs(_s - 12.01) < 1e-6, f"For x**3 at 2 with h = 0.1 it should be (9.261 - 6.859) / 0.2 = 12.01. Yours is {_s}."
assert abs(slope(lambda x: x ** 3, 2) - 12) < 1e-6, "With the default h the answer should be very close to 12."
</script>
<div data-hint>One output is taken at <code>x + h</code>, the other at <code>x - h</code>. How far apart are those two places?</div>
<div data-hint><code>(f(x + h) - f(x - h)) / (2 * h)</code>. The brackets around <code>2 * h</code> matter.</div>
</py-cell>

With `h = 0.1`, up only is off by 0.61 and both ways by 0.01. From here on we use `slope`.

### Step 3: many knobs, then one step of training

A model has many weights. Give each its own slope by the rule you use when debugging a configuration: **change one thing at a time, and put it back.** The list of all the slopes is called the [[gradient]].

The model's second knob is `b`, a [[bias]]: a number added at the end. We start at `w = 3`, `b = 1`, where the prediction is 7 and the loss is 9.

<py-cell id="s3-gradient" title="Step 3 · one slope for each knob" uses="nudge">
<script type="text/x-python" data-part="starter">
def gradient(f, knobs, h=1e-5):
    slopes = []
    for i in range(len(knobs)):
        up, down = list(knobs), list(knobs)      # fresh copies, so every other knob stays put
        ____                                     # move only knob i of `up`
        down[i] -= h
        slopes.append((f(up) - f(down)) / (2 * h))
    return slopes

def step(knobs, slopes, size):
    return [____ for k, s in zip(knobs, slopes)]     # move each knob against its slope

knobs = [3.0, 1.0]
slopes = gradient(loss, knobs)
print("loss", loss(knobs), "  slopes for w and b:", [round(s, 4) for s in slopes])
better = step(knobs, slopes, 0.01)
print("knobs", [round(k, 4) for k in better], "  loss", round(loss(better), 4))
</script>
<script type="text/x-python" data-part="solution">
def gradient(f, knobs, h=1e-5):
    slopes = []
    for i in range(len(knobs)):
        up, down = list(knobs), list(knobs)      # fresh copies, so every other knob stays put
        up[i] += h                               # move only knob i of `up`
        down[i] -= h
        slopes.append((f(up) - f(down)) / (2 * h))
    return slopes

def step(knobs, slopes, size):
    return [k - size * s for k, s in zip(knobs, slopes)]     # move each knob against its slope

knobs = [3.0, 1.0]
slopes = gradient(loss, knobs)
print("loss", loss(knobs), "  slopes for w and b:", [round(s, 4) for s in slopes])
better = step(knobs, slopes, 0.01)
print("knobs", [round(k, 4) for k in better], "  loss", round(loss(better), 4))
</script>
<script type="text/x-python" data-part="check">
_k = [3.0, 1.0]
_g = gradient(loss, _k)
assert _k == [3.0, 1.0], "gradient changed the knobs it was given. Work on the copies `up` and `down`."
assert len(_g) == 2, f"Two knobs need two slopes. You returned {len(_g)}."
assert abs(_g[0] + 6) > 1e-3, "The slope for w is -6, half of what it should be: `up` never moved, or moved the wrong way. Move knob i up by h: up[i] += h."
assert abs(_g[0]) > 1e-3, "The slope for w is 0. `up` and `down` moved the same way. Move `up` up: up[i] += h."
assert abs(_g[0] + 12) < 1e-3 and abs(_g[1] + 6) < 1e-3, f"The slopes should be about -12 for w and -6 for b. Yours are {_g}. Is only knob i moved?"
_b = step([3.0, 1.0], [-12.0, -6.0], 0.01)
assert abs(_b[0] - 2.88) > 1e-9, "w went down to 2.88 and the loss goes up. The slope is negative, so w must rise. Subtract: k - size * s."
assert abs(_b[0] - 3.12) < 1e-9 and abs(_b[1] - 1.06) < 1e-9, f"With size 0.01 the knobs should become 3.12 and 1.06. Yours are {_b}. Each one is k - size * s."
</script>
<div data-hint>Knob number <code>i</code> of the copy: <code>up[i] += h</code>.</div>
<div data-hint>Against the slope means minus: <code>k - size * s</code>.</div>
</py-cell>

The slope for `w` is −12 and for `b` −6. Both are negative, so both should rise. And `w` matters twice as much here, because it is multiplied by the input 2 on its way. After one small step the loss is down from 9 to 7.29. That is one step of training. How far to step, and how to repeat it, is the lesson on [gradient descent](#/l/1-neural-networks/gradient-descent).

### Step 4: the chain rule

Now get the −12 without nudging the whole model. Measure each step alone and multiply. One question needs care: **where** do you measure the second step?

<py-cell id="s4-chain" title="Step 4 · multiply the two slopes" uses="nudge" needs="s1-up,s2-both">
<script type="text/x-python" data-part="starter">
def chain(first, second, x):
    middle = ____                                    # what goes into the second step
    return slope(first, x) * slope(second, ____)

def first(w):
    return predict(w, 1.0)       # the weight makes a prediction

print("first step at w = 3:      ", round(slope(first, 3.0), 4))
print("second step at", first(3.0), ":     ", round(slope(miss, first(3.0)), 4))
print("multiplied:               ", round(chain(first, miss, 3.0), 4))
print("nudging the whole at once:", round(slope(lambda w: miss(first(w)), 3.0), 4))
</script>
<script type="text/x-python" data-part="solution">
def chain(first, second, x):
    middle = first(x)                                # what goes into the second step
    return slope(first, x) * slope(second, middle)

def first(w):
    return predict(w, 1.0)       # the weight makes a prediction

print("first step at w = 3:      ", round(slope(first, 3.0), 4))
print("second step at", first(3.0), ":     ", round(slope(miss, first(3.0)), 4))
print("multiplied:               ", round(chain(first, miss, 3.0), 4))
print("nudging the whole at once:", round(slope(lambda w: miss(first(w)), 3.0), 4))
</script>
<script type="text/x-python" data-part="check">
_c = chain(lambda w: w * 2 + 1, lambda p: (p - 10) ** 2, 3.0)
assert abs(_c + 28) > 1e-3, "You got -28. The second slope was measured at 3, the weight. But the second step never sees the weight. It receives the prediction, first(3) = 7, so measure it there."
assert abs(_c + 12) < 1e-3, f"2 times -6 is -12. Yours is {_c}. `middle` is first(x), and the second slope is taken at middle."
_d = chain(lambda x: x * x, lambda y: y ** 3, 2.0)
assert abs(_d - 192) < 1e-2, f"For x*x and then y**3, at x = 2: the first slope is 4, the second is 48 at y = 4, so 192. Yours is {_d}."
</script>
<div data-hint>The second step receives the output of the first: <code>first(x)</code>.</div>
<div data-hint><code>middle = first(x)</code>, and <code>slope(second, middle)</code>.</div>
</py-cell>

Both ways give −12. The second step's ratio also has a formula, `2 * (prediction − 10)`, which at 7 is −6. To use the chain rule you must know the number that came out of the first step, here 7. So a program that trains a network runs the model forward first and **keeps every number in the middle**. That is exactly what you build next, in [a value that remembers](#/l/1-neural-networks/backprop-build-micrograd-1).

## Break it

<break-it id="b1">

**Experiment 1: a perfect nudge.** Smaller nudges gave better answers. So use a very small one: 0.0000000000000001, which Python writes as `1e-16`. The true slope of `x ** 3` at 2 is 12.

<predict-q id="b1-p" kind="number" answer="0">

What slope does the computer measure?

</predict-q>

<py-cell id="b1-cell" title="Experiment 1 · smaller and smaller" uses="nudge" needs="s1-up,s2-both">
<script type="text/x-python" data-part="starter">
def cube(x):
    return x ** 3

for e in [1, 3, 5, 7, 9, 11, 13, 15, 16]:
    h = 10.0 ** -e
    s = slope(cube, 2.0, h)
    print(f"h = 1e-{e:<3} slope {s:.10f}   off by {abs(s - 12):.0e}")
print("2.0 + 1e-16 == 2.0 is", 2.0 + 1e-16 == 2.0)
</script>
</py-cell>

<div slot="why">

**0.** Python stores a number with about 16 digits. `2.0 + 1e-16` needs more, so it rounds back to 2.0. Both outputs are equal and the difference is 0.

Read the column "off by". It improves down to `1e-5` and then gets worse. Two errors pull in opposite directions. A large nudge is blurred. A small nudge subtracts two nearly equal numbers, so the digits that agree cancel and mostly rounding is left. The best nudge is in the middle, and that is why the default is `1e-5`.

With 32-bit numbers, which have only about 6 reliable digits and are PyTorch's default, the trouble starts much earlier. Do slope measurements in 64.

</div>
</break-it>

<break-it id="b2">

**Experiment 2: nudge the score you really care about.** A one-weight spam filter reads three emails. You want accuracy: how many of the three it gets right. At `w = 0.5` it gets two. So nudge `w` and see which way raises accuracy.

<predict-q id="b2-p" kind="number" answer="0">

What is the slope of accuracy at `w = 0.5`?

</predict-q>

<py-cell id="b2-cell" title="Experiment 2 · accuracy against cross-entropy" uses="nudge" needs="s1-up,s2-both">
<script type="text/x-python" data-part="starter">
import math
EMAILS = [(2.0, True), (1.0, False), (-1.0, False)]        # (a number read from the email, is it spam?)

def spam_chance(w, x):
    return 1 / (1 + math.exp(-w * x))                      # squeezes any number into 0..1

def accuracy(w):
    return sum((spam_chance(w, x) > 0.5) == spam for x, spam in EMAILS) / 3

def cross_entropy(w):                                      # average of -log(chance given to the truth)
    truth = [spam_chance(w, x) if spam else 1 - spam_chance(w, x) for x, spam in EMAILS]
    return sum(-math.log(p) for p in truth) / 3

for w in [0.4, 0.5, 0.6]:
    print(f"w = {w}   accuracy {accuracy(w):.4f}   loss {cross_entropy(w):.4f}")
print("slope of accuracy:", slope(accuracy, 0.5), "  slope of the loss:", round(slope(cross_entropy, 0.5), 4))
</script>
</py-cell>

<div slot="why">

**0.** A tiny nudge does not flip any of the three answers, so accuracy does not move. It is a staircase: flat almost everywhere, with sudden jumps. A slope of 0 says nothing about which way to go.

[Cross-entropy](#/l/1-neural-networks/entropy-and-cross-entropy) moves with every nudge, because it looks at how much belief sits on the truth. Its slope here is −0.0977: raise `w`.

That is why models are trained on a loss and judged on other scores. The loss has to be something a nudge can move.

</div>
</break-it>

## In real models

**The same two facts run every training step.** The slope of the loss for a weight says which way to move it. The chain rule gives that slope from the ratios of small steps. The Deep Learning book puts the first one so: the derivative "tells us how to change x in order to make a small improvement in y".

**But nobody trains by nudging, because of the bill.** Two runs of the model for each weight, for one step of training. The small model SmolLM2-135M has 134,515,008 weights, so one step takes 269,030,016 runs. If one run took a hundredth of a second (our assumption, for scale), that is 31 days for one step. And training takes many steps.

[Backpropagation](#/l/1-neural-networks/backprop-build-micrograd-2) removes the bill. It runs the model forward once and keeps the numbers in the middle. Then it walks back from the loss and multiplies the ratios as it goes. One walk back gives the slope of every weight.

| | Nudging | Backpropagation |
|---|---|---|
| Runs for `n` weights | 2 × `n` | one forward and one back |
| Accuracy | an estimate | exact, up to rounding |
| Needs | any function you can call | the ratio of every small step |
| Used for | checking the other one | training |

**Nudging is the test suite.** When someone writes a new operation for a network, with its own slope formula, they compare the formula with nudging. The usual name is a [[gradient check|gradient-check]].

<right-now checked="2026-12-26">

**In PyTorch 2.16** the check is a function, `torch.autograd.gradcheck`. Its docs say it will "check gradients computed via small finite differences against analytical gradients". "Finite difference" is the formal name for nudging, and "analytical" means from a formula. The default nudge is `eps=1e-06`. The defaults "are designed for input of double precision", which means 64-bit numbers. That is Experiment 1. <claim-tag kind="documented"></claim-tag>

Source: [PyTorch: gradcheck](https://docs.pytorch.org/docs/2.16/generated/torch.autograd.gradcheck.gradcheck.html)

</right-now>

**Check a published answer.** The README of Karpathy's micrograd, a very small backpropagation library, shows a longer formula with two inputs and the two slopes that the library finds. The formula is copied into `readme_example`. Your `gradient` has never seen the library.

<py-cell id="m1-readme" title="Your nudging against micrograd's README" uses="nudge" needs="s3-gradient">
<script type="text/x-python" data-part="starter">
a_slope, b_slope = gradient(readme_example, [-4.0, 2.0])
print(f"nudging:    dg/da {a_slope:.4f}   dg/db {b_slope:.4f}")
print(f"the README: dg/da {README_SAYS['dg/da']}   dg/db {README_SAYS['dg/db']}")
</script>
</py-cell>

They agree in all four decimals: 138.8338 and 645.5773. The way to read `dg/da` is "how far `g` moves for each unit that `a` moves".

**What to do with this as an engineer**

1. If code computes a slope, test it by nudging, on small inputs with 64-bit numbers.
2. If training does not improve, ask whether the slope is 0. A slope of 0 can mean the best place, a flat place, or a number that is cut off from the loss.
3. If you want to train on a score, ask first: does a tiny nudge move it?

## Go deeper

### Where the 6 comes from, in three lines

For `f(x) = x²` the nudging formula can be worked out by hand.

1. The output moves by $(x + h)^2 - x^2 = 2xh + h^2$.
2. Divide by the nudge: $2x + h$.
3. Let $h$ shrink to nothing: $2x$. At 3 that is 6.

Line 2 explains the table: 7, 6.1, 6.01 and 6.001 are $6 + h$. It also explains step 2. Do the same for $x^3$ and nudging up gives $3x^2 + 3xh + h^2$, while nudging both ways gives $3x^2 + h^2$. The term with a plain $h$ has cancelled. A nudge ten times smaller then has an error a hundred times smaller, until rounding takes over. CS231n's notes give the same advice: "Use the centered formula".

Optional viewing: Karpathy's [building micrograd](https://www.youtube.com/watch?v=VMj-3S1tku0) does this lesson's nudging in two chapters, [one input at 8:08](https://www.youtube.com/watch?v=VMj-3S1tku0&t=488s) and [several inputs at 14:12](https://www.youtube.com/watch?v=VMj-3S1tku0&t=852s).

### Reading the notation

| Written | Said | In your code |
|---|---|---|
| $f'(x)$ | the derivative of f at x | `slope(f, x)` |
| $\frac{dy}{dx}$ | how far y moves for each unit of x | the same number |
| $\frac{\partial L}{\partial w}$ | the same, when L has other inputs too, and they are held still | one entry of `gradient(loss, knobs)` |
| $\nabla L$ | the gradient: the list of all of them | `gradient(loss, knobs)` |
| $\frac{dL}{dw} = \frac{dL}{dp} \cdot \frac{dp}{dw}$ | the chain rule | `chain(first, second, w)` |

The curly ∂ is called a partial derivative. It means nothing more than "one knob at a time".

### A small table of rules

Backpropagation needs the ratio of each small step. These few cover most of a network. You can confirm every line with `slope`.

| Step | Slope for `a` | Why it makes sense |
|---|---|---|
| `a + b` | 1 | a nudge passes straight through |
| `a * b` | `b` | each unit of `a` is counted `b` times |
| `a ** 2` | `2 * a` | the three lines above |
| `exp(a)` | `exp(a)` | the function that is its own slope |
| `log(a)` | `1 / a` | steep near 0, flat far out |
| `max(0, a)` | 1 if `a > 0`, 0 if `a < 0` | an open or a closed gate |

One more rule is about shape. If an input is **used twice**, its nudge travels along both paths, and the moves **add**. Take `(x + 1) * (3 * x)` at `x = 2`. The first factor is 3 and the second is 6. Through the first path the ratio is 1 × 6 = 6. Through the second it is 3 × 3 = 9. Together 15, and `slope` gives 15. Forgetting to add is a classic bug in hand-written backpropagation. Karpathy's video has [a chapter on it at 1:22:28](https://www.youtube.com/watch?v=VMj-3S1tku0&t=4948s).

### The slope that trains language models

A language model ends in scores, one for each token. Softmax turns them into probabilities, and the loss is `-log(probability of the token that came)`. What is the slope of that loss for each score? Measure first, and look for a pattern.

<py-cell id="d1-ce" title="Exercise · find the formula" uses="nudge" needs="s3-gradient">
<script type="text/x-python" data-part="starter">
import math

def ce_loss(scores, target):
    return -math.log(softmax(scores)[target])

def ce_slopes(scores, target):
    probs = softmax(scores)
    return [____ for i in range(len(scores))]      # a formula, no nudging. Look at the output of the two lines below first

scores, target = [2.0, 1.0, 0.0], 2
print("probabilities", [round(p, 4) for p in softmax(scores)], "  the right answer is number", target)
print("nudging      ", [round(s, 4) for s in gradient(lambda k: ce_loss(k, target), scores)])
print("your formula ", [round(s, 4) for s in ce_slopes(scores, target)])
</script>
<script type="text/x-python" data-part="solution">
import math

def ce_loss(scores, target):
    return -math.log(softmax(scores)[target])

def ce_slopes(scores, target):
    probs = softmax(scores)
    return [probs[i] - (1 if i == target else 0) for i in range(len(scores))]

scores, target = [2.0, 1.0, 0.0], 2
print("probabilities", [round(p, 4) for p in softmax(scores)], "  the right answer is number", target)
print("nudging      ", [round(s, 4) for s in gradient(lambda k: ce_loss(k, target), scores)])
print("your formula ", [round(s, 4) for s in ce_slopes(scores, target)])
</script>
<script type="text/x-python" data-part="check">
_g = ce_slopes([2.0, 1.0, 0.0], 2)
assert len(_g) == 3, f"Three scores need three slopes. You returned {len(_g)}."
assert abs(_g[2] - 0.0900) > 1e-3, "You returned the probabilities themselves. That fits the wrong answers, 0 and 1. For the right answer, nudging gives -0.91, which is 0.09 - 1."
assert abs(_g[2] - 0.91) > 1e-3, "The signs are flipped. Raising the right answer's score must lower the loss, so its slope is negative: probability - 1."
for _scores, _t in [([2.0, 1.0, 0.0], 2), ([0.5, -1.0, 3.0, 0.0], 1)]:
    for _a, _b in zip(ce_slopes(_scores, _t), gradient(lambda k: ce_loss(k, _t), _scores)):
        assert abs(_a - _b) < 1e-6, f"For scores {_scores} and target {_t} nudging gives {_b:.4f} where your formula gives {_a:.4f}. Compare the nudged slopes with the probabilities: which one differs, and by how much?"
</script>
<div data-hint>To see the measured slopes before you have a formula, put <code>0</code> in the gap and run. Compare that line with the probabilities.</div>
<div data-hint>Two of the three slopes are the probabilities. The third is its probability minus 1.</div>
</py-cell>

The slopes are 0.6652, 0.2447 and −0.91. **The slope for each score is the probability the model gave, minus the probability it should have given**: 1 for the token that came and 0 for the rest. So every wrong token's score is pushed down in proportion to the belief it got, and the right one is pushed up. When the model is right and sure, all slopes are near 0 and it is left alone. This is the starting point of the walk back in every language model trained with this loss.

### A gradient checker

How close is close enough? A difference of 0.001 is large when the slope is 0.002 and small when it is 5,000. So divide the gap by the larger of the two slopes. CS231n calls it the relative error. It says that more than 1e-2 "usually means the gradient is probably wrong", and "1e-7 and less you should be happy". In the code below, `X` is the input, 2, and `Y` is the right answer, 10.

<py-cell id="d2-check" title="Exercise · catch a wrong formula" uses="nudge" needs="s3-gradient">
<script type="text/x-python" data-part="starter">
def check_gradient(f, claimed, knobs):
    # claimed(knobs) returns the slopes from a formula. Return the worst relative gap to nudging.
    worst = 0.0
    for a, b in zip(claimed(knobs), gradient(f, knobs)):
        if a != b:
            worst = max(worst, ____ / ____)
    return worst

def formula_1(knobs):
    error = predict(*knobs) - Y
    return [2 * error * X, 2 * error]

def formula_2(knobs):
    error = predict(*knobs) - Y
    return [2 * error * X, error]

for f in [formula_1, formula_2]:
    print(f.__name__, f([3.0, 1.0]), f"worst gap {check_gradient(loss, f, [3.0, 1.0]):.0e}")
</script>
<script type="text/x-python" data-part="solution">
def check_gradient(f, claimed, knobs):
    # claimed(knobs) returns the slopes from a formula. Return the worst relative gap to nudging.
    worst = 0.0
    for a, b in zip(claimed(knobs), gradient(f, knobs)):
        if a != b:
            worst = max(worst, abs(a - b) / max(abs(a), abs(b)))
    return worst

def formula_1(knobs):
    error = predict(*knobs) - Y
    return [2 * error * X, 2 * error]

def formula_2(knobs):
    error = predict(*knobs) - Y
    return [2 * error * X, error]

for f in [formula_1, formula_2]:
    print(f.__name__, f([3.0, 1.0]), f"worst gap {check_gradient(loss, f, [3.0, 1.0]):.0e}")
</script>
<script type="text/x-python" data-part="check">
_ok = check_gradient(loss, formula_1, [3.0, 1.0])
_bad = check_gradient(loss, formula_2, [3.0, 1.0])
assert _ok < 1e-7, f"formula_1 is right, so its gap should be tiny. Yours is {_ok}."
assert abs(_bad - 3) > 1e-3, "formula_2 gives 3, which is the plain difference between -3 and -6. Divide it by the larger of the two sizes."
assert _bad > 0, "formula_2 is wrong and your checker did not notice. A gap can be negative, and so can a slope: use abs() on the difference and on both sizes."
assert abs(_bad - 0.5) < 1e-3, f"formula_2 says -3 where nudging says -6. The relative gap is 3 / 6 = 0.5. Yours is {_bad}. Divide abs(a - b) by max(abs(a), abs(b))."
assert abs(check_gradient(lambda k: 1000 * k[0], lambda k: [999.0], [2.0]) - 1 / 1000) < 1e-6, "A formula that says 999 where nudging says 1000 has a relative gap of 1 / 1000. Yours says something else. The difference can be negative, so use abs(a - b)."
</script>
<div data-hint>The gap is <code>abs(a - b)</code>. Slopes can be negative, so take sizes with <code>abs</code> too.</div>
<div data-hint><code>abs(a - b) / max(abs(a), abs(b))</code></div>
</py-cell>

`formula_2` lost its factor 2 for `b`. The model would still train with it, because the sign is right. It would only train worse, with no error and no crash. That is what makes such bugs expensive, and a check like this cheap.

### Corners

`max(0, x)` is a common step in networks and is called [[ReLU|relu]]. At exactly 0 it has a corner. Nudging up gives a slope of 1, nudging down gives 0, and both ways gives 0.5. None is wrong: there is no single slope at a corner. PyTorch's docs warn that `gradcheck` may fail at such points, "not necessarily because either is incorrect". Move the test input a little away from the corner.

### Common bugs

| Symptom | Usual cause | How to check |
|---|---|---|
| Loss rises at every step | Moving with the slope instead of against it | Take one tiny step. The loss must fall |
| Loss jumps up and down or explodes | The step is too large for the slope | With our model, a step size of 0.25 takes the loss from 9 to 20.25. Try a size ten times smaller |
| Chain rule gives the wrong size | The second slope was measured at the first step's input | Print the number in the middle, and measure there |
| All later slopes are slightly off | A knob was nudged and not put back | Compare the knobs before and after |
| A measured slope is exactly 0 | The nudge vanished in rounding, or the output is a staircase | Try a nudge 1,000 times larger |
| Gradient check fails with a correct formula | 32-bit numbers, or a corner | Use 64 bits, and another input |
| Slope too small when an input is used twice | Only one path was counted | Add the slopes of all paths |

### In production

- **Check a sample, not everything.** CS231n: with millions of parameters "it is only practical to check some of the dimensions of the gradient". Take a few from every group of weights.
- **Turn randomness off while you check.** If the function gives another answer on each call, the difference between two calls measures the noise.
- **Nudging works on systems with no formula.** Raise a cache size by 10% and look at latency: that is a slope. It has the same limits. It holds near the place where you measured, and you change one thing at a time.
- **Where that comparison stops.** Your service has noise and a handful of knobs. A network's loss on fixed data can be repeated exactly, or nearly, and has millions of knobs. That is why it needs a method that gets all slopes at once.

### Harder exercises

1. Repeat step 3 for 50 steps with size 0.01. You should reach `w` ≈ 4.194 and `b` ≈ 1.597, and a loss of 0.00024. Many pairs of `w` and `b` give a loss of 0. Why did training stop near this one?
2. Write `slope_down(f, x, h)`. Show that the average of `slope_up` and `slope_down` is `slope`.
3. Extend `chain` to a list of functions of any length. Keep the numbers in the middle in a list. You have then written most of the next two lessons.
4. Measure the slope of the slope: `slope(lambda x: slope(cube, x, 1e-3), 2.0, 1e-3)`. What does this number say? Why is `1e-5` a bad nudge here?

### Interview questions

**What is a derivative, without calculus?**
How far the output moves for each unit you move the input, measured with a very small move. The sign gives the direction and the size gives the importance. It holds only near the place where you measured.

**Why do we not train networks with finite differences?**
Cost. It takes two runs of the model for each weight at every step. Backpropagation gets all slopes from one forward run and one walk back. Finite differences remain the way to test it.

**Explain the chain rule with an example.**
If the prediction moves 2 for every unit of the weight, and the loss moves −6 for every unit of the prediction, the loss moves −12 for every unit of the weight. The second rate must be taken at the prediction, not at the weight.

**Why train on cross-entropy when the business wants accuracy?**
A small change in a weight does not change accuracy at all, so its slope is 0 nearly everywhere. Cross-entropy moves with every small change. Train on it, and report accuracy.

**Your gradient check fails. What do you look at?**
The precision first: 64-bit numbers. Then the nudge size, randomness in the function, and corners such as ReLU at 0. Then the formula: a missing factor gives a relative error near 0.5, and a flipped sign gives one of 2.

## Summary note

<summary-note></summary-note>

## Recall

<recall-set>
<recall-q id="r1">

How do you measure the slope of a function at a point with code, and what do its sign and size tell you about a weight?

<div slot="answer">

`(f(x + h) - f(x - h)) / (2 * h)` with a small `h` such as `1e-5`. The sign says which way the loss goes when the weight rises, so you move the weight the other way. The size says how much this weight matters here.

</div>
</recall-q>
<recall-q id="r2" answer="-15">

A first step has slope 3 at `x`. A second step has slope −5 at the output of the first. What is the slope of the two together, and where was the second one measured?

<div slot="answer">

3 × −5 = −15. The second slope is measured at the number that comes out of the first step, not at `x`. So that number has to be kept.

</div>
</recall-q>
<recall-q id="r3">

Give two reasons why a measured slope can be exactly 0 although the weight matters.

<div slot="answer">

The nudge was so small that rounding removed it, as with `1e-16` at 2.0. Or the score is a staircase, as accuracy is, and a small nudge does not reach the next stair.

</div>
</recall-q>
</recall-set>

## Resources

<res-list ids="karpathy-micrograd-nudging,karpathy-micrograd-readme,cs231n-gradient-checks,goodfellow-dl-gradient,pytorch-gradcheck-nudging"></res-list>
